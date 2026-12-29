// Temporary helper for l10n-audit: list every zh base key whose text contains a family word,
// with the exact word occurrences, so the TERMS table can be extended safely.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(file) {
  const calls = [];
  const window = { PINN_I18N: { keys: (c, data) => calls.push({ code: c, data }), addKeys: (c, data) => calls.push({ code: c, data }) } };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file, timeout: 10000 });
  if (calls.length !== 1) throw new Error(path.basename(file) + ': needs exactly one PINN_I18N.keys/addKeys call, found ' + calls.length);
  return calls[0].data;
}

const WORDS = ['家庭', '家人', '家里', '家中', '全家'];
const only = process.argv[3];
for (const f of process.argv.slice(2)) {
  const file = path.resolve(f);
  const d = load(file);
  const count = {};
  console.log('\n=== ' + f);
  for (const b of Object.keys(d)) {
    if (b.includes('#')) continue;
    const v = d[b];
    const text = typeof v === 'string' ? v : Object.values(v).join(' ');
    const found = WORDS.filter(w => text.includes(w));
    if (!found.length) continue;
    found.forEach(w => { count[w] = (count[w] || 0) + 1; });
    if (only && !found.includes(only)) continue;
    // show the context of every occurrence
    const ctx = [];
    for (const w of found) {
      let i = -1;
      while ((i = text.indexOf(w, i + 1)) >= 0) {
        ctx.push(w + ' ⇒ …' + text.slice(Math.max(0, i - 8), i + w.length + 8).replace(/\n/g, '⏎') + '…');
      }
    }
    console.log('  ' + b + '  [' + found.join(',') + ']');
    ctx.forEach(c => console.log('      ' + c));
  }
  console.log('  --- occurrences: ' + JSON.stringify(count));
}
