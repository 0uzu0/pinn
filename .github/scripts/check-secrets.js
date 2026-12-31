#!/usr/bin/env node
/* pinn. – looks for secrets accidentally committed (.github/scripts/check-secrets.js, since 2.9.9.1)

   Usage:  node .github/scripts/check-secrets.js        scan every file git tracks (or the tree without .git)
           node .github/scripts/check-secrets.js <dir>  scan another folder (used by the self-test)

   gitleaks would do more, but it is a downloaded binary, and this repository's checks are meant to run with
   Node.js alone. The patterns below cover the keys that realistically end up in a household project: tokens
   of GitHub, OpenAI-style keys, AWS access keys, private keys, Google service account keys and JWT-like
   bearer tokens. Placeholders such as  ghp_xxxxxxxx  or  sk-...  are ignored when the body is repetitive.

   If a finding is a false alarm, add  // secrets-ok: <reason>  to the same line. */

'use strict';
const fs = require('fs');
const path = require('path');
const { spawnSync } = require('child_process');
const { ROOT, reporter } = require('./common');

const SKIP_DIRS = new Set(['.git', 'node_modules']);
const SKIP_EXT = /\.(png|jpe?g|gif|webp|ico|woff2?|ttf|otf|mp3|mp4|wav|zip|gz|pdf|wasm|traineddata)$/i;
const MAX_BYTES = 2 * 1024 * 1024;

const RULES = [
  ['GitHub token', /\b(gh[pousr]_[A-Za-z0-9]{36,}|github_pat_[A-Za-z0-9_]{40,})\b/],
  ['OpenAI-style key', /\bsk-(?:proj-)?[A-Za-z0-9_-]{32,}\b/],
  ['AWS access key', /\bAKIA[0-9A-Z]{16}\b/],
  ['private key block', /-----BEGIN (?:RSA |EC |DSA |OPENSSH |ENCRYPTED )?PRIVATE KEY-----/],
  ['Google service account', /"type"\s*:\s*"service_account"[\s\S]{0,400}"private_key"\s*:/],
  ['JWT bearer token', /\beyJ[A-Za-z0-9_-]{10,}\.eyJ[A-Za-z0-9_-]{10,}\.[A-Za-z0-9_-]{10,}\b/],
];

function listFiles(root) {
  const git = spawnSync('git', ['ls-files', '-z'], { cwd: root, encoding: 'utf8' });
  if (git.status === 0 && git.stdout) return git.stdout.split('\0').filter(Boolean);
  const out = [];
  (function walk(dir) {
    for (const name of fs.readdirSync(dir)) {
      if (SKIP_DIRS.has(name)) continue;
      const full = path.join(dir, name);
      const st = fs.statSync(full);
      if (st.isDirectory()) walk(full);
      else out.push(path.relative(root, full).split(path.sep).join('/'));
    }
  })(root);
  return out;
}

// Looks like a placeholder: one repeated character or the word example / dummy / xxxx
function placeholder(s) {
  const body = s.replace(/[^A-Za-z0-9]/g, '');
  return /(.)\1{7,}/.test(body) || /example|dummy|placeholder|your[_-]?/i.test(s);
}

const r = reporter('Secrets');
const root = process.argv[2] ? path.resolve(process.argv[2]) : ROOT;
let scanned = 0;
for (const rel of listFiles(root)) {
  if (SKIP_EXT.test(rel)) continue;
  const full = path.join(root, rel);
  let st;
  try { st = fs.statSync(full); } catch (e) { continue; }
  if (!st.isFile() || st.size > MAX_BYTES) continue;
  let src;
  try { src = fs.readFileSync(full, 'utf8'); } catch (e) { continue; }
  if (src.indexOf('\u0000') >= 0) continue;   // binary
  scanned++;
  const lines = src.split('\n');
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    if (/secrets-ok:/.test(line)) continue;
    for (const [name, re] of RULES) {
      const m = re.exec(line);
      if (m && !placeholder(m[0])) r.fail(rel + ':' + (i + 1), name + ' looks committed (' + m[0].slice(0, 12) + '…) – remove it and rotate the key');
    }
  }
}
r.info(scanned + ' text file(s) scanned, ' + RULES.length + ' pattern(s)');
r.done();
