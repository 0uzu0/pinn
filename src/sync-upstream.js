#!/usr/bin/env node
/* pinn. – bring upstream into this fork (fork 0uzu0/pinn, src/sync-upstream.js, since 2.9.9.1)

   Branch model of this fork: main is the mirror of upstream pinn-shost/pinn main (kept fast-forwarded by
   .github/workflows/sync-upstream.yml), china-dev is the fork's integration and release branch.
   Catching up always goes main -> china-dev, never china-dev -> main. This script tests or performs
   the merge of upstream/main (from pinn-shost/pinn) into china-dev:

     node src/sync-upstream.js --dry-run            fetch upstream/main from pinn-shost/pinn, test the merge, list conflicts
     node src/sync-upstream.js --apply              merge upstream/main into a new branch sync/upstream-<date>
     node src/sync-upstream.js --dry-run --offline  do not fetch; use the upstream/main ref that is already fetched
     node src/sync-upstream.js --dry-run --against origin/main   compare against the local main mirror instead (CI)

   It never pushes and never touches the current branch in --dry-run. The merge test uses
   git merge-tree --write-tree --name-only on git >= 2.38; on older git (2.30–2.37, e.g. NAS boxes with
   git 2.34) it falls back to git merge-tree <base> <ours> <theirs> plus git merge-file on the three
   blobs of each section, so clean auto-merges and modify/delete conflicts are told apart exactly.
   --apply is the authority and aborts the merge on any conflict.

   Exit codes (CI in sync-upstream.yml relies on these):
     0  merge is possible without conflicts, or nothing to catch up (china-dev already contains target)
     1  dry-run found conflicting files (or, with --apply, merge/build/check failed)
     2  setup or ref error – the merge could not be tested (bad ref, no common ancestor, not a git repo)
     3  this git cannot run an in-memory merge test

   What the fork still has to do by hand afterwards: look at the listed conflicts, run node src/build.js
   and node .github/scripts/check-all.js, commit the result, open a pull request. */

'use strict';

const fs = require('fs');
const path = require('path');
const { spawnSync, execFileSync } = require('child_process');

const ROOT = path.resolve(__dirname, '..');
const UPSTREAM_REPO = 'https://github.com/pinn-shost/pinn.git';
const UPSTREAM_BRANCH = 'main';
const UPSTREAM_REMOTE = 'upstream';
const OWN_BRANCH = 'china-dev';

const args = process.argv.slice(2);
const OFFLINE = args.includes('--offline');
const APPLY = args.includes('--apply');
const argValue = name => { const i = args.indexOf(name); return i >= 0 ? args[i + 1] : null; };

function git(list, opts) {
  return spawnSync('git', list, Object.assign({ cwd: ROOT, encoding: 'utf8' }, opts || {}));
}
function die(msg, code) { console.error('sync-upstream: ' + msg); process.exit(code || 1); }

// ---------- 1. prerequisites ----------
const inside = git(['rev-parse', '--is-inside-work-tree']);
if (inside.status !== 0) die('not inside a git working copy', 2);
const branch = (git(['rev-parse', '--abbrev-ref', 'HEAD']).stdout || '').trim();
if (APPLY && branch !== OWN_BRANCH) die('--apply only runs on ' + OWN_BRANCH + ' (current branch: ' + branch + ')');
if (APPLY && (git(['status', '--porcelain']).stdout || '').trim()) die('working copy is not clean – commit or stash first');

// ---------- 2. which ref to compare with ----------
let target = argValue('--against');
if (!target) {
  target = UPSTREAM_REMOTE + '/' + UPSTREAM_BRANCH;
  if (!OFFLINE) {
    const hasRemote = git(['remote', 'get-url', UPSTREAM_REMOTE]);
    if (hasRemote.status !== 0) {
      console.log('sync-upstream: no remote "' + UPSTREAM_REMOTE + '" yet – adding ' + UPSTREAM_REPO);
      const add = git(['remote', 'add', UPSTREAM_REMOTE, UPSTREAM_REPO]);
      if (add.status !== 0) die('could not add the upstream remote: ' + (add.stderr || '').trim(), 2);
    }
    console.log('sync-upstream: fetching ' + UPSTREAM_REMOTE + ' ' + UPSTREAM_BRANCH + ' …');
    const fetch = git(['fetch', '--no-tags', UPSTREAM_REMOTE,
      '+refs/heads/' + UPSTREAM_BRANCH + ':refs/remotes/' + UPSTREAM_REMOTE + '/' + UPSTREAM_BRANCH]);
    if (fetch.status !== 0) die('git fetch failed (offline? then try --offline): ' + (fetch.stderr || '').trim(), 2);
  }
}
const targetSha = git(['rev-parse', '--verify', target + '^{commit}']);
if (targetSha.status !== 0) {
  die('cannot resolve ' + target + ' – run once without --offline so the upstream remote is fetched,' +
      ' or pass --against <ref>', 2);
}
const targetCommit = targetSha.stdout.trim();
const headCommit = git(['rev-parse', 'HEAD']).stdout.trim();
const baseCommit = git(['merge-base', 'HEAD', targetCommit]).stdout.trim();
if (!baseCommit) die('no common ancestor with ' + target + ' – upstream may have rewritten its history', 2);

// ---------- 3. what is new on either side ----------
const count = range => { const r = git(['rev-list', '--count', range]); return r.status === 0 ? parseInt(r.stdout, 10) : 0; };
const behind = count(baseCommit + '..' + targetCommit);
const ahead = count(baseCommit + '..HEAD');
const incoming = git(['log', '--format=%h %s', '-n', '10', baseCommit + '..' + targetCommit]).stdout.trim();
console.log('sync-upstream: ' + OWN_BRANCH + ' is ' + ahead + ' commit(s) ahead and ' + behind + ' behind ' + target +
  ' (' + targetCommit.slice(0, 7) + ', merge base ' + baseCommit.slice(0, 7) + ')');
if (behind === 0) {
  console.log('sync-upstream: nothing to catch up – already up to date');
  process.exit(0);
}
console.log('sync-upstream: incoming commits' + (behind > 10 ? ' (latest 10 of ' + behind + ')' : '') + ':');
console.log(incoming);
const changed = git(['diff', '--name-only', baseCommit + '..' + targetCommit]).stdout.trim().split('\n').filter(Boolean);
console.log('sync-upstream: ' + changed.length + ' file(s) changed upstream');

// ---------- 4. dry run: let git test the merge in memory ----------
// Trivial same-side resolutions need no merge-file run (also keeps identical binary edits clean).
function triviallyResolved(meta) {
  const same = (a, b) => a && b && a[0] === b[0] && a[1] === b[1];
  if (same(meta.our, meta.their)) return true;
  if (same(meta.our, meta.base) || same(meta.their, meta.base)) return true;
  return false;
}

function conflictFilesLegacy() {
  const r = git(['-c', 'core.quotepath=false', 'merge-tree', baseCommit, 'HEAD', targetCommit], { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 });
  if (r.status !== 0 || !r.stdout) return null;
  const out = r.stdout.toString('utf8');
  const parts = out.split(/\n(?=(?:changed in both|added in [^\n]+|removed in [^\n]+|merged)\n)/);
  const tmp = fs.mkdtempSync(path.join(require('os').tmpdir(), 'pinn-merge-test-'));
  const files = new Set();
  try {
    for (const p of parts) {
      if (!p.trim()) continue;
      const lines = p.split('\n');
      const hdr = lines[0];
      const meta = {};
      for (let i = 1; i < lines.length; i++) {
        const l = lines[i];
        if (l.indexOf('@@') === 0 || l.indexOf('diff ') === 0) break;
        const m = l.match(/^\s+(base|our|their)\s+(\d+)\s+([0-9a-f]{7,40})\s+(.+)$/);
        if (m) meta[m[1]] = [m[2], m[3], m[4]];
      }
      if (!meta.our && !meta.their) continue;
      if (!triviallyResolved(meta)) {
        if (!meta.our && meta.their) {
          // removed locally: conflict when the other side changed the file from base
          if (meta.base && (meta.their[1] !== meta.base[1] || meta.their[0] !== meta.base[0])) files.add(meta.their[2]);
        } else if (!meta.their && meta.our) {
          if (meta.base && (meta.our[1] !== meta.base[1] || meta.our[0] !== meta.base[0])) files.add(meta.our[2]);
        } else {
          const paths = ['base', 'our', 'their'].filter(k => meta[k]).map(k => meta[k][2]);
          if (hdr.indexOf('changed in both') === 0 && new Set(paths).size > 1) {
            files.add(meta.our[2]);
            continue;
          }
          const blobs = {};
          for (const k of ['base', 'our', 'their']) {
            if (!meta[k]) { blobs[k] = Buffer.alloc(0); continue; }
            const b = git(['cat-file', 'blob', meta[k][1]], { encoding: 'buffer', maxBuffer: 256 * 1024 * 1024 });
            if (b.status !== 0 || !b.stdout) return null;
            blobs[k] = b.stdout;
          }
          const fOur = path.join(tmp, 'our'), fBase = path.join(tmp, 'base'), fTheir = path.join(tmp, 'their');
          fs.writeFileSync(fOur, blobs.our);
          fs.writeFileSync(fBase, blobs.base);
          fs.writeFileSync(fTheir, blobs.their);
          const mf = spawnSync('git', ['merge-file', '-p', '-q', '--marker-size=7', fOur, fBase, fTheir], { encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 });
          if (mf.error || mf.status === null || mf.status === undefined) return null;
          const err = (mf.stderr || '') + (typeof mf.stdout === 'string' ? mf.stdout : '');
          if (mf.status !== 0 || err.indexOf('Cannot merge binary files') >= 0 || err.indexOf('CONFLICT') >= 0) {
            files.add(meta.our[2]);
          }
        }
      }
    }
  } finally {
    try { fs.rmSync(tmp, { recursive: true, force: true }); } catch (e) { /* temp dir cleanup best effort */ }
  }
  return Array.from(files).sort();
}

function conflictFiles() {
  // git >= 2.38: exact built-in merge engine, exit 0 clean, exit 1 conflicted, 129 unsupported
  const nw = git(['-c', 'core.quotepath=false', 'merge-tree', '--write-tree', '--name-only', 'HEAD', targetCommit]);
  if (nw.status === 0) return [];
  if (nw.status === 1) {
    const lines = (nw.stdout || '').split('\n');
    const blank = lines.indexOf('');
    const list = (blank >= 0 ? lines.slice(blank + 1) : lines.slice(1)).map(s => s.trim()).filter(Boolean);
    if (list.length) return list;
  }
  if (nw.status !== 129 && nw.status !== 128) return null;
  return conflictFilesLegacy();
}

if (!APPLY) {
  const conflicts = conflictFiles();
  if (conflicts === null) {
    console.log('sync-upstream: this git cannot run an in-memory merge test – run with --apply and let git merge decide');
    process.exit(3);
  }
  if (!conflicts.length) {
    console.log('sync-upstream: dry run – the merge can be done without conflicts. Use --apply to try it for real.');
    process.exit(0);
  }
  console.log('sync-upstream: dry run – ' + conflicts.length + ' file(s) would conflict:');
  conflicts.forEach(f => console.log('  ' + f));
  console.log('sync-upstream: resolve them by hand (run --apply), look at the upstream side first:');
  console.log('  git diff ' + baseCommit.slice(0, 7) + '..' + targetCommit.slice(0, 7) + ' -- <file>');
  process.exit(1);
}

// ---------- 5. apply: merge into a fresh branch, run the fork's own checks ----------
const stamp = new Date().toISOString().slice(0, 10).replace(/-/g, '');
const name = 'sync/upstream-' + stamp;
const exists = git(['rev-parse', '--verify', 'refs/heads/' + name]);
if (exists.status === 0) die('branch ' + name + ' already exists – delete it or merge it first');
const sw = git(['checkout', '-b', name]);
if (sw.status !== 0) die('could not create ' + name + ': ' + (sw.stderr || '').trim());
const merge = git(['merge', '--no-ff', '--no-edit', targetCommit]);
if (merge.status !== 0) {
  const list = (git(['diff', '--name-only', '--diff-filter=U']).stdout || '').trim().split('\n').filter(Boolean);
  git(['merge', '--abort']);
  git(['checkout', OWN_BRANCH]);
  git(['branch', '-D', name]);
  console.log('sync-upstream: the merge conflicts in ' + list.length + ' file(s):');
  list.forEach(f => console.log('  ' + f));
  console.log('sync-upstream: the branch ' + name + ' was removed again – resolve on a normal  git merge ' + target + '  by hand.');
  process.exit(1);
}
console.log('sync-upstream: merged ' + targetCommit.slice(0, 7) + ' into ' + name + ' – running build and checks');
try {
  execFileSync(process.execPath, [path.join(ROOT, 'src', 'build.js')], { cwd: ROOT, stdio: 'inherit' });
  execFileSync(process.execPath, [path.join(ROOT, '.github', 'scripts', 'check-all.js')], { cwd: ROOT, stdio: 'inherit' });
} catch (e) {
  console.error('sync-upstream: build or checks failed on ' + name + '. Fix it there; the branch is left checked out.');
  process.exit(1);
}
const dirty = (git(['status', '--porcelain']).stdout || '').trim();
if (dirty) {
  git(['add', '-A']);
  const c = git(['commit', '-m', 'build: rebuild the page after merging upstream ' + targetCommit.slice(0, 7)]);
  if (c.status !== 0) console.error('sync-upstream: could not commit the rebuilt files: ' + (c.stderr || '').trim());
  else console.log('sync-upstream: rebuilt files committed');
}
console.log('sync-upstream: done on branch ' + name + '. Next:  git push -u origin ' + name +
  '  and open a pull request against ' + OWN_BRANCH + '.');
console.log('sync-upstream: if the page changed a lot, re-check the load numbers and the service worker cache.');
