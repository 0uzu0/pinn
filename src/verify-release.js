#!/usr/bin/env node
/* pinn. – post-release check of the online state (src/verify-release.js)

   Usage:  node src/verify-release.js [--repo owner/name]

   Run it after  git push origin HEAD --tags  and after the GitHub release is published. It only reads
   public data and tells you what is still missing before the release really works for users:
     1. the tag v<version> exists on origin and points at HEAD
     2. the GitHub release v<version> is published (not a draft, not a pre-release)
     3. every add-on tag of addons/catalog.json exists on origin – the installer loads the add-on files
        from raw.githubusercontent.com/<repo>/<tag>/…, without the tag installing an add-on fails with 404
     4. the main branch carries the local addons/catalog.json – the app reads the catalogue from main
     5. ghcr.io/<repo> has the image tags :<version>, :<major>.<minor>, :latest and :sha-<short sha>
        (a published, non-prerelease release makes .github/workflows/image.yml push them)

   Exit code 0 when everything is in place, 1 when something is missing. GITHUB_TOKEN is sent when set
   (without it the GitHub API allows 60 requests per hour and IP address). */

'use strict';

const fs = require('fs');
const path = require('path');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT, 'src', 'version.txt');
const CATALOG = path.join(ROOT, 'addons', 'catalog.json');
const repoArg = process.argv.indexOf('--repo');
const TOKEN = process.env.GITHUB_TOKEN || process.env.GH_TOKEN || '';

function git(argv) {
  try {
    return execFileSync('git', argv, { cwd: ROOT, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();
  } catch (e) {
    return '';
  }
}
function remoteRepo() {
  const url = git(['remote', 'get-url', 'origin']);
  const m = url.match(/github\.com[:/]([A-Za-z0-9_.-]+)\/([A-Za-z0-9_.-]+?)(?:\.git)?$/);
  return m ? m[1] + '/' + m[2] : '';
}
function ghHeaders(extra) {
  const h = Object.assign({ 'User-Agent': 'pinn-verify-release', Accept: 'application/vnd.github+json' }, extra || {});
  if (TOKEN) h.Authorization = 'Bearer ' + TOKEN;
  return h;
}

const repo = repoArg > 1 ? process.argv[repoArg + 1] : remoteRepo();
if (!repo) { console.error('verify-release: cannot read the repository from git remote origin – pass --repo owner/name'); process.exit(2); }
const version = fs.readFileSync(VERSION_FILE, 'utf8').trim();
const head = git(['rev-parse', 'HEAD']);
const shortSha = git(['rev-parse', '--short=7', 'HEAD']);
const vtag = 'v' + version;
const parts = version.split('-')[0].split('.');
const majorMinor = parts.slice(0, 2).join('.');

const results = [];
const ok = (label, detail) => results.push({ state: 'ok', label, detail: detail || '' });
const fail = (label, detail, hint) => results.push({ state: 'fail', label, detail: detail || '', hint: hint || '' });
const warn = (label, detail, hint) => results.push({ state: 'warn', label, detail: detail || '', hint: hint || '' });

// ---------- 1 + 3: tags on origin ----------
const ls = git(['ls-remote', '--tags', 'origin']);
if (!ls && !git(['ls-remote', 'origin', 'HEAD'])) {
  console.error('verify-release: cannot reach origin (' + repo + ') – offline?');
  process.exit(2);
}
const tags = new Map();
if (ls) {
  ls.split('\n').forEach(line => {
    const m = line.match(/^([0-9a-f]{40})\trefs\/tags\/(.+)$/);
    if (!m) return;
    if (m[2].endsWith('^{}')) tags.set('peeled:' + m[2].slice(0, -3), m[1]);
    else tags.set(m[2], m[1]);
  });
}
const tagCommit = t => tags.get('peeled:' + t) || tags.get(t) || '';
if (!tagCommit(vtag)) {
  fail('tag ' + vtag + ' on origin', 'missing',
    'git tag -a ' + vtag + ' -m "pinn. ' + version + '" && git push origin ' + vtag);
} else if (tagCommit(vtag) !== head) {
  warn('tag ' + vtag + ' on origin', 'points at ' + tagCommit(vtag).slice(0, 7) + ', HEAD is ' + head.slice(0, 7) +
    ' – the release must be built from the tagged commit, not from a later one',
    'git checkout ' + vtag + ' (or move the tag) before publishing the release');
} else {
  ok('tag ' + vtag + ' on origin → ' + shortSha);
}

let catalog = { addons: [] };
try { catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8')); } catch (e) { /* reported below */ }
const addonTags = (catalog.addons || []).map(a => a.tag || 'addon-' + a.id + '-' + a.version);
const missingAddonTags = addonTags.filter(t => !tagCommit(t));
if (!addonTags.length) {
  warn('add-on tags', 'addons/catalog.json could not be read');
} else if (missingAddonTags.length) {
  const shown = missingAddonTags.slice(0, 6).join(' ') + (missingAddonTags.length > 6 ? ' …' : '');
  fail(missingAddonTags.length + ' of ' + addonTags.length + ' add-on tags missing on origin', shown,
    'git tag ' + missingAddonTags.join(' ') + ' && git push origin --tags   (installing an add-on from the list needs its tag)');
} else {
  ok('all ' + addonTags.length + ' add-on tags on origin');
}

// ---------- 2: the GitHub release ----------
async function checkRelease() {
  let res;
  try {
    res = await fetch('https://api.github.com/repos/' + repo + '/releases/latest', { headers: ghHeaders() });
  } catch (e) {
    warn('GitHub release', 'cannot reach api.github.com: ' + e.message);
    return;
  }
  if (res.status === 404) {
    fail('GitHub release ' + vtag, 'no published release found',
      'GitHub → Releases → Draft a new release → tag ' + vtag + ' → Publish release (not pre-release)');
    return;
  }
  if (res.status === 403 || res.status === 429) {
    warn('GitHub release', 'API rate limit of this IP is used up – set GITHUB_TOKEN and run again');
    return;
  }
  if (!res.ok) { warn('GitHub release', 'GitHub API answered HTTP ' + res.status); return; }
  const rel = await res.json();
  if (rel.tag_name !== vtag) {
    fail('GitHub release ' + vtag, 'latest release is ' + (rel.tag_name || '?') + ' – it is older or has another tag', '');
  } else if (rel.prerelease) {
    warn('GitHub release ' + vtag, 'published as pre-release → :latest and :' + majorMinor + ' are not moved');
  } else {
    ok('GitHub release ' + vtag + ' published (' + String(rel.published_at || '').slice(0, 10) + ')');
  }
}

// ---------- 4: main carries the local catalogue ----------
async function checkMain() {
  try {
    const res = await fetch('https://raw.githubusercontent.com/' + repo + '/main/addons/catalog.json', { headers: { 'User-Agent': 'pinn-verify-release' } });
    if (!res.ok) { fail('main branch catalogue', 'HTTP ' + res.status); return; }
    const text = (await res.text()).replace(/\r\n/g, '\n');
    const local = fs.readFileSync(CATALOG, 'utf8').replace(/\r\n/g, '\n');
    let same = false;
    try { same = JSON.stringify(JSON.parse(text)) === JSON.stringify(JSON.parse(local)); } catch (e) { same = text.trim() === local.trim(); }
    const ver = await (await fetch('https://raw.githubusercontent.com/' + repo + '/main/src/version.txt', { headers: { 'User-Agent': 'pinn-verify-release' } })).text();
    if (same) ok('main branch carries the local addons/catalog.json');
    else fail('main branch catalogue is outdated', 'main is at version ' + (ver.trim() || '?') + ', local is ' + version,
      'git checkout main && git merge --no-ff china-dev && git push origin main   (the app reads the catalogue from main)');
  } catch (e) {
    warn('main branch catalogue', 'cannot reach raw.githubusercontent.com: ' + e.message);
  }
}

// ---------- 5: image tags on ghcr.io ----------
async function checkImage() {
  try {
    const tres = await fetch('https://ghcr.io/token?scope=repository:' + repo + ':pull&service=ghcr.io');
    const tok = (await tres.json()).token;
    const res = await fetch('https://ghcr.io/v2/' + repo + '/tags/list', { headers: { Authorization: 'Bearer ' + tok } });
    if (!res.ok) { warn('ghcr.io/' + repo, 'registry answered HTTP ' + res.status); return; }
    const list = (await res.json()).tags || [];
    const want = [version, majorMinor, 'latest', 'sha-' + shortSha];
    const missing = want.filter(t => list.indexOf(t) < 0);
    if (missing.length) {
      fail('ghcr.io/' + repo + ' tags missing: ' + missing.join(', '), 'present: ' + (list.slice(-8).join(', ') || 'none'),
        'publish the GitHub release ' + vtag + ' (non-pre-release) – .github/workflows/image.yml pushes the tags');
    } else {
      ok('ghcr.io/' + repo + ' has :' + want.join(', :'));
    }
  } catch (e) {
    warn('ghcr.io/' + repo, 'cannot reach ghcr.io: ' + e.message);
  }
}

(async () => {
  console.log('verify-release: ' + repo + ' – local version ' + version + ' (HEAD ' + shortSha + ')\n');
  await checkRelease();
  await checkMain();
  await checkImage();
  for (const r of results) {
    console.log((r.state === 'ok' ? '✓ ' : r.state === 'warn' ? '! ' : '✗ ') + r.label + (r.detail ? ' – ' + r.detail : ''));
    if (r.hint) console.log('    → ' + r.hint);
  }
  const bad = results.filter(r => r.state === 'fail').length;
  console.log('\n' + (bad ? bad + ' point(s) missing – the online release is not complete yet' : 'online release complete'));
  process.exit(bad ? 1 : 0);
})();
