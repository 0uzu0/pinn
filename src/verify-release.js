#!/usr/bin/env node
/* pinn. – post-release check of the online state (src/verify-release.js)

   Usage:  node src/verify-release.js [--repo owner/name]

   Run it after pushing china-dev and the tags and publishing the GitHub release. It only reads public
   data and tells you what is still missing before the release really works for users:
     1. the tag v<version> exists on origin and points at HEAD (or at a commit on china-dev)
     2. the GitHub release v<version> is published (not a draft, not a pre-release)
     3. every add-on tag of addons/catalog.json exists on origin, AND its manifest addon.json at
        raw.githubusercontent.com/<repo>/<tag>/addons/<id>/addon.json downloads with the sha256 and
        version listed in catalog.json (the exact check the installer performs before installing)
     4. the china-dev branch on GitHub carries the local addons/catalog.json – the app reads the
        catalogue from china-dev (main only mirrors upstream pinn-shost/pinn)
     5. ghcr.io/<repo> has the image tags :<version>, :<major>.<minor>, :latest and :sha-<short sha>
        (a published, non-prerelease release makes .github/workflows/image.yml push them)

   Exit code 0 when everything is in place, 1 when something is missing. GITHUB_TOKEN is sent when set
   (without it the GitHub API allows 60 requests per hour and IP address). */

'use strict';

const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT, 'src', 'version.txt');
const CATALOG = path.join(ROOT, 'addons', 'catalog.json');
const DEV_BRANCH = 'china-dev';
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
function sha256Lf(text) {
  return crypto.createHash('sha256').update(String(text).replace(/\r\n/g, '\n'), 'utf8').digest('hex');
}
async function fetchText(url) {
  const ctrl = new AbortController();
  const t = setTimeout(() => ctrl.abort(), 20000);
  try {
    const res = await fetch(url, { headers: { 'User-Agent': 'pinn-verify-release' }, signal: ctrl.signal });
    return { status: res.status, text: res.ok ? await res.text() : '' };
  } finally {
    clearTimeout(t);
  }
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

// ---------- tags on origin ----------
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
const remoteDevSha = (git(['ls-remote', 'origin', 'refs/heads/' + DEV_BRANCH]).split(/\s+/)[0] || '');

if (!tagCommit(vtag)) {
  fail('tag ' + vtag + ' on origin', 'missing',
    'git tag -a ' + vtag + ' -m "pinn. ' + version + '" && git push origin ' + vtag + '   (tag a commit on ' + DEV_BRANCH + ')');
} else if (tagCommit(vtag) === head) {
  ok('tag ' + vtag + ' on origin → ' + shortSha);
} else {
  // Tag exists but is not this local HEAD: fine when it still points at a commit on china-dev (checked via merge-base if present locally)
  let onDev = false;
  if (remoteDevSha) {
    git(['fetch', '--no-tags', 'origin', 'refs/tags/' + vtag, 'refs/heads/' + DEV_BRANCH]);
    onDev = (() => {
      try {
        execFileSync('git', ['merge-base', '--is-ancestor', tagCommit(vtag), 'FETCH_HEAD'], { cwd: ROOT, stdio: 'ignore' });
        return true;
      } catch (e) { return false; }
    })();
  }
  if (onDev) ok('tag ' + vtag + ' on origin → ' + tagCommit(vtag).slice(0, 7) + ' (on ' + DEV_BRANCH + '; local HEAD is ' + shortSha + ')');
  else warn('tag ' + vtag + ' on origin', 'points at ' + tagCommit(vtag).slice(0, 7) + ', local HEAD is ' + head.slice(0, 7) +
    ' – the image is built from the tagged commit, not from later commits');
}

let catalog = { addons: [] };
try { catalog = JSON.parse(fs.readFileSync(CATALOG, 'utf8')); } catch (e) { /* reported below */ }
const entries = catalog.addons || [];
const missingAddonTags = entries.filter(a => !tagCommit(a.tag || 'addon-' + a.id + '-' + a.version)).map(a => a.tag || 'addon-' + a.id + '-' + a.version);

async function checkAddons() {
  if (!entries.length) {
    warn('add-on tags', 'addons/catalog.json could not be read');
    return;
  }
  if (missingAddonTags.length) {
    const shown = missingAddonTags.slice(0, 6).join(' ') + (missingAddonTags.length > 6 ? ' …' : '');
    const localTags = new Set(git(['tag', '--list']).split('\n').filter(Boolean));
    const needLocal = missingAddonTags.filter(t => !localTags.has(t));
    const cmd = (needLocal.length ? 'git tag ' + needLocal.join(' ') + ' && ' : '') +
      'git push origin ' + missingAddonTags.join(' ');
    fail(missingAddonTags.length + ' of ' + entries.length + ' add-on tags missing on origin', shown, cmd);
  } else {
    ok('all ' + entries.length + ' add-on tags on origin');
  }
  // For tags that exist on origin, download the manifest from that tag and verify sha256 + version like install() does
  const present = entries.filter(a => tagCommit(a.tag || 'addon-' + a.id + '-' + a.version));
  if (!present.length) return;
  const bad = await Promise.all(present.map(async a => {
    const tag = a.tag || 'addon-' + a.id + '-' + a.version;
    const url = 'https://raw.githubusercontent.com/' + repo + '/' + tag + '/addons/' + a.id + '/addon.json';
    try {
      const r = await fetchText(url);
      if (r.status !== 200) return a.id + ' (HTTP ' + r.status + ' at ' + tag + ')';
      if (a.sha256 && sha256Lf(r.text) !== String(a.sha256).toLowerCase()) return a.id + ' (manifest sha256 differs from catalog at ' + tag + ')';
      const man = JSON.parse(r.text);
      if (String(man.version) !== String(a.version)) return a.id + ' (manifest version ' + man.version + ' != catalog ' + a.version + ' at ' + tag + ')';
      return '';
    } catch (e) {
      return a.id + ' (' + e.message + ')';
    }
  }));
  const badList = bad.filter(Boolean);
  if (badList.length) {
    fail(badList.length + ' add-on manifest(s) cannot be installed from their tags', badList.slice(0, 5).join('; '),
      'the tag points at a commit whose files do not match catalog.json – create the tag on the commit that has this exact add-on version');
  } else if (present.length === entries.length) {
    ok('all ' + entries.length + ' add-on manifests download from their tags (sha256 + version match catalog)');
  }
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
      'GitHub → Releases → Draft a new release → tag ' + vtag + ' (target branch ' + DEV_BRANCH + ') → Publish release (not pre-release)');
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

// ---------- 4: china-dev carries the local catalogue ----------
async function checkDevBranch() {
  try {
    const res = await fetchText('https://raw.githubusercontent.com/' + repo + '/' + DEV_BRANCH + '/addons/catalog.json');
    if (res.status !== 200) { fail(DEV_BRANCH + ' branch catalogue', 'HTTP ' + res.status, 'git push origin ' + DEV_BRANCH); return; }
    const local = fs.readFileSync(CATALOG, 'utf8').replace(/\r\n/g, '\n');
    let same = false;
    try { same = JSON.stringify(JSON.parse(res.text)) === JSON.stringify(JSON.parse(local)); } catch (e) { same = res.text.trim() === local.trim(); }
    if (same) ok(DEV_BRANCH + ' branch on GitHub carries the local addons/catalog.json (default source of the add-on list)');
    else {
      let ver = '';
      try { ver = (await fetchText('https://raw.githubusercontent.com/' + repo + '/' + DEV_BRANCH + '/src/version.txt')).text.trim(); } catch (e) { /* ignore */ }
      fail(DEV_BRANCH + ' branch catalogue on GitHub differs from local', DEV_BRANCH + ' is at version ' + (ver || '?') + ', local is ' + version,
        'git push origin ' + DEV_BRANCH + '   (the app reads the catalogue from ' + DEV_BRANCH + '; main only mirrors upstream)');
    }
  } catch (e) {
    warn(DEV_BRANCH + ' branch catalogue', 'cannot reach raw.githubusercontent.com: ' + e.message);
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
        'publish the GitHub release ' + vtag + ' (non-pre-release) – .github/workflows/image.yml pushes the tags. Until then set PINN_IMAGE_TAG=' + DEV_BRANCH + ' in the stack');
    } else {
      ok('ghcr.io/' + repo + ' has :' + want.join(', :'));
    }
  } catch (e) {
    warn('ghcr.io/' + repo, 'cannot reach ghcr.io: ' + e.message);
  }
}

(async () => {
  console.log('verify-release: ' + repo + ' – local version ' + version + ' (HEAD ' + shortSha + ')\n');
  await Promise.all([checkRelease(), checkAddons(), checkDevBranch(), checkImage()]);
  const order = [
    r => r.label.startsWith('tag ') || r.label.startsWith('GitHub release'),
    r => r.label.includes('add-on'),
    r => r.label.startsWith(DEV_BRANCH + ' branch'),
    r => r.label.startsWith('ghcr.io'),
  ];
  const sorted = [];
  for (const f of order) for (const r of results) if (f(r) && !sorted.includes(r)) sorted.push(r);
  for (const r of results) if (!sorted.includes(r)) sorted.push(r);
  for (const r of sorted) {
    console.log((r.state === 'ok' ? '✓ ' : r.state === 'warn' ? '! ' : '✗ ') + r.label + (r.detail ? ' – ' + r.detail : ''));
    if (r.hint) console.log('    → ' + r.hint);
  }
  const bad = sorted.filter(r => r.state === 'fail').length;
  console.log('\n' + (bad ? bad + ' point(s) missing – the online release is not complete yet' : 'online release complete'));
  process.exit(bad ? 1 : 0);
})();
