#!/usr/bin/env node
/* pinn. – checks the download weight of the app shell against .github/perf-budget.json (since 2.9.10.0)

   The page is one HTML file with inline styles plus a handful of deferred script chunks. Nothing here is
   measured in a browser: the check only gzips the finished files (zlib level 9) and compares the sizes
   with the budget. That keeps it deterministic and fast enough for every pull request.

   What is checked:
     - pb_public/index.html (the shell: inline styles, inline head scripts, markup)     ≤ indexHtmlKiB
     - pb_public/i18n/zh.i18n.js (the core reference language pack, on every start)   ≤ zhI18nKiB
     - every startup chunk named in index.html (dist/app-N.js)                           ≤ startupChunkKiB
     - the sum of all startup chunks                                                     ≤ startupTotalKiB
   Lazy chunks (dist/lazy-*.js), on-demand view styles and i18n packs (i18n/zh-*.i18n.js) are not
   part of the start and are not counted. The startup total may
   only go down: startupTotalKiB must never be set above baselineTotalKiB, and when a change leaves the
   measured total clearly below the budget the check reminds you to lower the number.

   Usage: node .github/scripts/check-perf-budget.js [folder with pb_public] */

'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');
const { ROOT, rel, reporter } = require('./common');

const r = reporter('Performance budget');
const pub = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, 'pb_public');
const budgetFile = path.join(ROOT, '.github', 'perf-budget.json');
const budget = JSON.parse(fs.readFileSync(budgetFile, 'utf8'));

const gzipBytes = file => zlib.gzipSync(fs.readFileSync(file), { level: 9 }).length;
const kib = bytes => Math.round(bytes / 1024 * 10) / 10;
const where = rel(budgetFile);

if (!(budget.startupTotalKiB <= budget.baselineTotalKiB)) {
  r.fail(where, 'startupTotalKiB (' + budget.startupTotalKiB + ') is above baselineTotalKiB (' + budget.baselineTotalKiB + ') – the startup budget may only go down');
}

const htmlFile = path.join(pub, 'index.html');
if (!fs.existsSync(htmlFile)) {
  r.fail(rel(htmlFile), 'missing – run  node src/build.js  first');
  r.done();
  process.exit();
}
const html = fs.readFileSync(htmlFile, 'utf8');

// The deferred startup chunks, in document order (dist/lazy-*.js are loaded later and not counted)
const chunks = [];
const re = /<script[^>]*\bsrc="(dist\/app-[0-9]+\.js)(?:\?[^"]*)?"><\/script>/g;
let m;
while ((m = re.exec(html))) chunks.push(m[1]);
if (!chunks.length) r.fail(rel(htmlFile), 'no startup chunks (dist/app-N.js) found in the page');

const report = [];
function limit(label, file, bytes, maxKiB, what) {
  const size = kib(bytes);
  report.push([label, size, maxKiB]);
  if (size > maxKiB) r.fail(label, what + ' is ' + size + ' KiB gzip, budget is ' + maxKiB + ' KiB (+' + Math.round((size - maxKiB) * 10) / 10 + ' KiB)');
}

const htmlBytes = gzipBytes(htmlFile);
limit('index.html', htmlFile, htmlBytes, budget.indexHtmlKiB, rel(htmlFile));
const i18nFile = path.join(pub, 'i18n', 'zh.i18n.js');
if (!fs.existsSync(i18nFile)) r.fail(rel(i18nFile), 'missing');
else limit('zh.i18n.js', i18nFile, gzipBytes(i18nFile), budget.zhI18nKiB, rel(i18nFile));

let total = 0;
let largest = 0;
for (const chunk of chunks) {
  const file = path.join(pub, chunk);
  if (!fs.existsSync(file)) { r.fail(rel(file), 'named in the page but missing on disk'); continue; }
  const bytes = gzipBytes(file);
  total += bytes;
  largest = Math.max(largest, bytes);
  limit(chunk, file, bytes, budget.startupChunkKiB, 'startup chunk ' + chunk);
}
const totalKiB = kib(total);
report.push(['startup total (' + chunks.length + ' chunks)', totalKiB, budget.startupTotalKiB]);
if (totalKiB > budget.startupTotalKiB) {
  r.fail('startup chunks', 'total is ' + totalKiB + ' KiB gzip, budget is ' + budget.startupTotalKiB + ' KiB (+' + Math.round((totalKiB - budget.startupTotalKiB) * 10) / 10 + ' KiB)');
}
// Reminder only: a large unused margin means the budget file was not lowered after a real saving
if (totalKiB < budget.startupTotalKiB * 0.95) {
  r.info('note: startup total ' + totalKiB + ' KiB is well below the budget of ' + budget.startupTotalKiB + ' KiB – lower startupTotalKiB in .github/perf-budget.json');
}

r.info('gzip (level 9), KiB:');
report.forEach(([label, size, max]) => r.info('  ' + label.padEnd(36) + String(size).padStart(8) + '  /  ' + max));
r.info('  largest startup chunk: ' + kib(largest) + ' KiB');
r.done(chunks.length + ' startup chunks, ' + totalKiB + ' KiB total');
