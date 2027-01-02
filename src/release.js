#!/usr/bin/env node
/* pinn. – release helper (fork 0uzu0/pinn)

   One command for the steps that always have to happen together. Without --write it only checks, so a
   wrong version number is caught before anything is touched.

     node src/release.js 2.9.9.2            dry run: is the tree clean, is the version usable, do the checks pass?
     node src/release.js 2.9.9.2 --write    bump the version, build, run every check, commit, tag v2.9.9.2

   Version rule of this fork: since 3.0.0 the fork releases its own semantic versions (3.0.0, 3.0.1,
   3.1.0 ...), independent of upstream's three numbers. In the 2.x series the first three numbers followed
   upstream and the fourth was our own release count (2.9.9.1, 2.9.9.2 ...), which always ranked above the
   upstream version it was based on - no "-cn" suffix, because a suffix ranks *below* the plain version
   (compareVersions in pb_hooks/pinn-system.js) and would make the app think it is older than upstream.
   Both shapes (X.Y.Z and X.Y.Z.N) are accepted here, and the new version must always be strictly greater
   than the installed one.

   Two files carry the version and must never drift apart: src/version.txt (APP_VERSION in index.html) and
   the FILE_VERSION constant in pb_public/js/languages.js (cache buster for the i18n file). check-keys.js
   fails when they differ – that is why the bump happens here and not by hand.

   The in-app changelog lives in pb_public/i18n/versionlog.zh.js (window.PINN_CHANGELOG, newest entry first).
   Before the version number is touched – in a dry run as well as with --write – the target version must already
   have an entry there; otherwise the script stops and names the missing version and the file to edit.

   The tags the add-on installer looks for (addon-<id>-<version>) are printed at the end; pushing them is
   left to you, the script never talks to GitHub. */

'use strict';

const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const VERSION_FILE = path.join(ROOT, 'src', 'version.txt');
const LANGS_FILE = path.join(ROOT, 'pb_public', 'js', 'languages.js');
const CATALOG = path.join(ROOT, 'addons', 'catalog.json');
const VERSIONLOG_FILE = path.join(ROOT, 'pb_public', 'i18n', 'versionlog.zh.js');
const VERSIONLOG_REL = 'pb_public/i18n/versionlog.zh.js';

// four numbers, or three plus a suffix – the same shape src/build.js accepts
const VERSION_RE = /^\d+\.\d+\.\d+(\.\d+)?(-[0-9A-Za-z.]+)?$/;

const args = process.argv.slice(2);
const version = args.find(a => !a.startsWith('--'));
const WRITE = args.includes('--write');

function fail(text) { console.error('✗ ' + text); process.exit(1); }
function ok(text) { console.log('✓ ' + text); }
function run(cmd, argv, quiet) {
  try {
    return execFileSync(cmd, argv, { cwd: ROOT, encoding: 'utf8', stdio: quiet ? ['ignore', 'pipe', 'pipe'] : 'inherit' });
  } catch (e) {
    if (e.stderr) console.error(String(e.stderr).trim());
    fail(cmd + ' ' + argv.join(' ') + ' failed');
  }
}
function gitList(argv) {
  try { return execFileSync('git', argv, { cwd: ROOT, encoding: 'utf8' }).split('\n').map(s => s.trim()).filter(Boolean); } catch (e) { return []; }
}
function currentVersion() { return fs.readFileSync(VERSION_FILE, 'utf8').trim(); }

// Every release must show up in the in-app changelog before the version number moves.
function requireVersionlogEntry(v) {
  const how = '  先在 ' + VERSIONLOG_REL + ' 顶部的 window.PINN_CHANGELOG 中加入条目（新版本在前）：\n' +
    '    { v: \'' + v + '\', date: \'YYYY-MM-DD\', title: \'…\', points: [[\'new\', \'…\']] },\n' +
    '  Add the entry for ' + v + ' at the top of window.PINN_CHANGELOG in ' + VERSIONLOG_REL + ' first.';
  let entries;
  try {
    const code = fs.readFileSync(VERSIONLOG_FILE, 'utf8');
    const sandbox = { window: {} };
    vm.runInNewContext(code, sandbox, { filename: VERSIONLOG_FILE, timeout: 2000 });
    entries = sandbox.window && sandbox.window.PINN_CHANGELOG;
  } catch (e) {
    fail('cannot load the changelog from ' + VERSIONLOG_REL + ' – ' + e.message + '\n' + how);
  }
  if (!Array.isArray(entries)) fail('no window.PINN_CHANGELOG array found in ' + VERSIONLOG_REL + '\n' + how);
  if (!entries.some(e => e && e.v === v)) {
    fail(VERSIONLOG_REL + ' has no changelog entry for ' + v + ' – refusing to release without it.\n' + how);
  }
  ok(VERSIONLOG_REL + ' has an entry for ' + v);
}

if (!version) fail('usage: node src/release.js <version> [--write]   e.g. node src/release.js ' + nextVersion(currentVersion()));
if (!VERSION_RE.test(version)) fail('"' + version + '" is not a version like 3.0.0 or 2.9.9.1 (three numbers, or four in the 2.x series)');

function nextVersion(v) {
  const p = v.split('-')[0].split('.').map(Number);
  if (p.length === 4) { p[3] += 1; return p.join('.'); }
  return p.join('.') + '.1';
}

// 1. the new version has to be newer than the installed one, otherwise the update banner never fires
const old = currentVersion();
const cmp = (a, b) => {
  const pa = a.split('-')[0].split('.').map(Number), pb = b.split('-')[0].split('.').map(Number);
  for (let i = 0; i < 4; i++) { const d = (pa[i] || 0) - (pb[i] || 0); if (d) return d > 0 ? 1 : -1; }
  return 0;
};
if (cmp(version, old) <= 0) fail(version + ' is not newer than the installed ' + old + ' – the fork count goes up, never down');
ok('version ' + old + ' → ' + version);

// 2. the target version must already be documented in the in-app changelog (dry run and --write alike)
requireVersionlogEntry(version);

// 3. a release must be made from a clean tree, otherwise the commit contains half a change
if (!WRITE) {
  const dirty = run('git', ['status', '--porcelain'], true).trim();
  if (dirty) fail('working tree is not clean:\n' + dirty);
  ok('working tree is clean');
} else {
  const branch = run('git', ['rev-parse', '--abbrev-ref', 'HEAD'], true).trim();
  if (branch === 'main') fail('do not release from main – main only mirrors upstream pinn-shost/pinn; switch to china-dev');
  // a missing git identity only fails at the very end otherwise – check it before anything is written
  for (const k of ['user.name', 'user.email']) {
    let have = '';
    try { have = execFileSync('git', ['config', '--get', k], { cwd: ROOT, encoding: 'utf8' }).trim(); } catch (e) { have = ''; }
    if (!have) fail('git ' + k + ' is not set – run: git config ' + k + ' "..."');
  }
  console.log('   branch: ' + branch + '  (release branch; tags point to commits on china-dev)');
}

// 4. bump both places that carry the version
function bump() {
  fs.writeFileSync(VERSION_FILE, version + '\n');
  const langs = fs.readFileSync(LANGS_FILE, 'utf8');
  const next = langs.replace(/(var FILE_VERSION = ')[^']+(')/, (m, a, b) => a + version + b);
  if (next === langs) fail('FILE_VERSION not found in pb_public/js/languages.js');
  fs.writeFileSync(LANGS_FILE, next);
  ok('src/version.txt and FILE_VERSION = ' + version);
}

if (WRITE) bump();

// 5. build, refresh the add-on checksums, then let every check run
if (WRITE) {
  run('node', ['src/build.js']);
  run('node', [path.join(ROOT, '.github', 'scripts', 'check-addons.js'), '--write']);
  run('node', ['src/build.js']);                       // the --write run can change files the bundle reads
}
const check = run('node', ['src/build.js', '--check'], true);
if (!/ok: \d+ file\(s\) match/.test(check)) fail('build --check did not confirm the build:\n' + check);
ok('build is reproducible (build --check)');
const all = execFileSync('node', [path.join(ROOT, '.github', 'scripts', 'check-all.js')], { cwd: ROOT, encoding: 'utf8' });
if (!/✓ all checks passed/.test(all)) { console.error(all.slice(-2000)); fail('check-all did not pass'); }
ok('check-all passed');

// 6. commit and tag
if (WRITE) {
  run('git', ['add', '-A']);
  run('git', ['commit', '-m', 'Release ' + version]);
  run('git', ['tag', '-a', 'v' + version, '-m', 'pinn. ' + version + ' (fork 0uzu0/pinn)']);
  ok('committed and tagged v' + version);
}

// 7. the add-on tags the installer expects: addon-<id>-<version>. Every tag in catalog.json must exist on
// origin (the installer downloads each file from raw.githubusercontent.com/<repo>/<tag>/…), even for add-ons
// that did not change in this release. Print only what is still missing on origin.
console.log('\nAdd-on tags (every tag in catalog.json must exist on origin – the installer downloads from them):');
let tags = [];
try {
  const cat = JSON.parse(fs.readFileSync(CATALOG, 'utf8'));
  tags = (cat.addons || []).map(a => a.tag || ('addon-' + a.id + '-' + a.version));
} catch (e) { tags = []; }
const remoteTags = new Set();
try {
  const ls = execFileSync('git', ['ls-remote', '--tags', 'origin'], { cwd: ROOT, encoding: 'utf8' });
  ls.split('\n').forEach(line => {
    const m = line.match(/\trefs\/tags\/([^\^]+)$/);
    if (m) remoteTags.add(m[1]);
  });
} catch (e) { console.log('   (could not reach origin to check existing tags – showing all ' + tags.length + ')'); remoteTags.clear(); }
const missingRemote = remoteTags.size ? tags.filter(t => !remoteTags.has(t)) : tags;
const localTags = new Set(gitList(['tag', '--list']));
const needLocal = missingRemote.filter(t => !localTags.has(t));
if (!missingRemote.length) {
  console.log('   ✓ all ' + tags.length + ' add-on tags already exist on origin');
} else {
  if (needLocal.length) console.log('   git tag ' + needLocal.join(' '));
  console.log('   git push origin ' + missingRemote.join(' '));
}
console.log('\nPush:  git push origin china-dev   (plus the tag: git push origin v' + version + ')');
if (WRITE) console.log('Then:  GitHub → Releases → draft a new release for tag v' + version + ' (target branch china-dev; image.yml builds :' + version + ' and :latest for a non-prerelease).');
else console.log('Dry run – nothing was written. Add --write to do it.');
