#!/usr/bin/env node
/* pinn. – commit message convention (.github/scripts/check-commitmsg.js, since 2.9.9.1)

   Usage:  node .github/scripts/check-commitmsg.js              check the last commit (git log -1)
           node .github/scripts/check-commitmsg.js <file>       check the given message file (git commit-msg hook)
           node .github/scripts/check-commitmsg.js --range <a>..<b>   check every commit of the range

   Rule: the first line is one of the two styles this repository already uses
     type(scope): summary   type one of feat, fix, perf, refactor, docs, test, ci, chore, build, style,
                             scope optional and lower case (web, hooks, addons, ci, docs, build …)
     Sentence style          starts with a capital letter, like the upstream commits
   Either way: at most 100 characters, not ending with a full stop. Merge, revert and fixup commits are let
   through, and upstream release commits titled vX.Y.Z (e.g. v2.9.1) are allowed so a pull request merging
   main into china-dev is not rejected for upstream's own titles. The check only runs where .git exists (GitHub Actions, a local clone) and is not part of check-all.js,
   which also runs on plain release ZIPs without history. */

'use strict';
const path = require('path');
const { spawnSync } = require('child_process');

const TYPES = ['feat', 'fix', 'perf', 'refactor', 'docs', 'test', 'ci', 'chore', 'build', 'style'];
const RE = new RegExp('^(' + TYPES.join('|') + ')(\\([a-z0-9][a-z0-9.,/-]*\\))?: \\S.+$');
const MAX = 100;

function checkMessage(msg) {
  const first = (msg || '').split('\n')[0].trim();
  if (!first) return 'empty commit message';
  if (/^(Merge |Revert |fixup! |squash! )/.test(first)) return null;
  if (/^v\d+\.\d+(\.\d+)*(-[0-9A-Za-z.]+)?$/.test(first)) return null;
  if (first.length > MAX) return 'first line is ' + first.length + ' characters (max ' + MAX + ')';
  if (!RE.test(first) && !/^[A-Z][^\n]{9,}$/.test(first)) return 'first line "' + first + '" is neither  type(scope): summary  (type one of ' + TYPES.join(', ') + ')  nor a sentence starting with a capital letter';
  if (/[.]$/.test(first)) return 'first line ends with a full stop';
  return null;
}

function git(args) {
  const r = spawnSync('git', args, { encoding: 'utf8' });
  if (r.status !== 0) return null;
  return r.stdout;
}

const args = process.argv.slice(2);
let messages = [];
if (args[0] === '--range' && args[1]) {
  const out = git(['log', '--format=%H%x00%B%x1e', args[1]]);
  if (out === null) { console.log('! commit message check skipped: not a git repository or unknown range'); process.exit(0); }
  messages = out.split('\x1e').map(s => s.trim()).filter(Boolean).map(s => ({ sha: s.split('\x00')[0].slice(0, 7), text: s.slice(s.indexOf('\x00') + 1) }));
} else if (args[0] && !args[0].startsWith('--')) {
  require('fs').readFileSync(args[0], 'utf8').split('\n').forEach(l => { if (!l.startsWith('#')) messages.push(l); });
  messages = [{ sha: 'message', text: messages.join('\n') }];
} else {
  const out = git(['log', '-1', '--format=%H%x00%B']);
  if (out === null) { console.log('! commit message check skipped: not a git repository'); process.exit(0); }
  messages = [{ sha: out.split('\x00')[0].slice(0, 7), text: out.slice(out.indexOf('\x00') + 1) }];
}

const bad = [];
for (const m of messages) {
  const err = checkMessage(m.text);
  if (err) bad.push(m.sha + ': ' + err);
}
if (bad.length) {
  console.error('✗ Commit message convention – ' + bad.length + ' problem(s):');
  bad.slice(0, 20).forEach(b => console.error('  ' + b));
  console.error('  Expected:  type(scope): summary  or a sentence starting with a capital letter, at most 100 characters, no full stop at the end');
  process.exit(1);
}
console.log('✓ Commit messages (' + messages.length + ' checked)');
