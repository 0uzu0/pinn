#!/usr/bin/env node
/* pinn. – HTML injection fence for the frontend (.github/scripts/check-html-safety.js, since 2.9.9.1)

   Usage:  node .github/scripts/check-html-safety.js            compare with the baseline (GitHub Actions, check-all.js)
           node .github/scripts/check-html-safety.js --write    freeze the current numbers into html-safety-baseline.json

   The app builds its HTML in strings and assigns them with innerHTML. Most of the ~500 places escape their
   values (escapeHtml / esc / escAttr / the esc( helpers) or interpolate numbers only. Rewriting all of them
   in one go is not what this check is for – it stops NEW risky ones from slipping in:

     a line that assigns .innerHTML / .outerHTML (also with +=) or calls insertAdjacentHTML,
     interpolates a value with ${…} and calls none of the escape helpers on that line.

   Per file the number may stay the same or go down, never up. A file that was not in the baseline starts at
   zero. When a flagged place is in fact safe, add one of the helpers (esc(value)) or move the text into a
   textContent assignment, and lower the baseline with --write. */

'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, reporter } = require('./common');

const WRITE = process.argv.includes('--write');
const DIR = path.join(ROOT, 'pb_public', 'js');
const BASELINE = path.join(ROOT, '.github', 'html-safety-baseline.json');
const ASSIGN = /\.(innerHTML|outerHTML)\s*\+?=|insertAdjacentHTML\(/;
// Known escaping helpers of the app (see pb_public/js/core: esc, escapeHtml, escAttr, h …)
const ESCAPES = /\b(escapeHtml|escHtml|escAttr|escAttrHtml|esc|h)\s*\(/;

function scan() {
  const out = {};
  for (const name of fs.readdirSync(DIR).sort()) {
    if (!name.endsWith('.js')) continue;
    const lines = fs.readFileSync(path.join(DIR, name), 'utf8').split('\n');
    let n = 0;
    lines.forEach(line => {
      if (!ASSIGN.test(line)) return;
      if (line.indexOf('${') < 0) return;
      if (ESCAPES.test(line)) return;
      n++;
    });
    if (n) out[name] = n;
  }
  return out;
}

const r = reporter('HTML safety');
const now = scan();
const total = Object.values(now).reduce((a, b) => a + b, 0);

if (WRITE) {
  fs.writeFileSync(BASELINE, JSON.stringify({
    note: 'Written by .github/scripts/check-html-safety.js --write – flagged innerHTML lines per file. May only go down; new files start at zero.',
    total,
    files: now,
  }, null, 1) + '\n');
  console.log('  html-safety-baseline.json written: ' + total + ' line(s) in ' + Object.keys(now).length + ' file(s)');
  r.done();
  process.exit(0);
}

let base;
try { base = JSON.parse(fs.readFileSync(BASELINE, 'utf8')); }
catch (e) { r.fail('.github/html-safety-baseline.json', 'missing or invalid – run  node .github/scripts/check-html-safety.js --write'); base = { files: {}, total: 0 }; }
const before = base.files || {};
let over = 0;
for (const [name, n] of Object.entries(now)) {
  const was = before[name] || 0;
  if (n > was) { over++; r.fail('pb_public/js/' + name, n + ' innerHTML line(s) with ${…} and no escape helper (baseline ' + was + ') – wrap the value in esc(…) or use textContent'); }
}
const baseTotal = Object.values(before).reduce((a, b) => a + b, 0);
r.info(total + ' flagged line(s) in ' + Object.keys(now).length + ' file(s), baseline ' + baseTotal + ', ' + over + ' file(s) above the baseline' +
  (baseTotal > total ? ' – ' + (baseTotal - total) + ' fewer than the baseline, run --write to freeze the gain' : ''));
r.done();
