// Temporary helper for l10n-audit: experiment - does the generator's zh TERMS table reproduce
// the #wg variants? Simulates wgEntry('zh', base) for every base key of the zh file and compares
// with the #wg value that is actually stored.
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { wgText, wgEntry } = require(path.join(__dirname, '..', '.github', 'scripts', 'i18n-keys.js'));

function load(file) {
  const calls = [];
  const window = { PINN_I18N: { keys: (c, data) => calls.push({ code: c, data }), addKeys: (c, data) => calls.push({ code: c, data }) } };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file, timeout: 10000 });
  if (calls.length !== 1) throw new Error(path.basename(file) + ': needs exactly one PINN_I18N.keys/addKeys call, found ' + calls.length);
  return calls[0].data;
}

const file = path.resolve(process.argv[2]);
const d = load(file);
const codes = ['en', 'zh'];
const bases = Object.keys(d).filter(k => !k.includes('#'));
let same = 0, diff = 0, none = 0;
const diffs = [];
for (const b of bases) {
  const stored = d[b + '#wg'];
  if (stored === undefined) { none++; continue; }
  const gen = wgEntry('zh', d[b]);
  const genS = gen === null ? null : JSON.stringify(gen);
  const stS = JSON.stringify(stored);
  if (genS === stS) same++;
  else { diff++; diffs.push({ key: b, stored: stS, gen: genS === null ? '<NONE - generator would DELETE>' : genS }); }
}
console.log('file: ' + file);
console.log('  base keys=' + bases.length + '  #wg stored=' + (same + diff) + ' (identical=' + same + ' different=' + diff + ')  no #wg=' + none);
diffs.forEach(x => console.log('  DIFF ' + x.key + '\n     stored: ' + x.stored + '\n     gen   : ' + x.gen));
