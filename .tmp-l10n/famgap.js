// Temporary helper for l10n-audit: how many zh base keys mention family words but have no #wg variant?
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

const file = path.resolve(process.argv[2]);
const d = load(file);
const bases = Object.keys(d).filter(k => !k.includes('#'));
const WORDS = /家庭|家人|家里|家中|全家/;
let withWords = 0, withWg = 0, missing = 0, noChange = 0;
const miss = [], noc = [];
for (const b of bases) {
  const v = d[b];
  const text = typeof v === 'string' ? v : Object.values(v).join(' ');
  if (!WORDS.test(text)) continue;
  withWords++;
  if (Object.prototype.hasOwnProperty.call(d, b + '#wg')) { withWg++; continue; }
  missing++;
  // would the current zh TERMS table change it?
  const { wgEntry } = require(path.join(__dirname, '..', '.github', 'scripts', 'i18n-keys.js'));
  const gen = wgEntry('zh', v);
  if (gen === null) { noChange++; noc.push(b); } else miss.push(b);
}
console.log('file: ' + file);
console.log('  base keys with family words: ' + withWords);
console.log('    with #wg stored  : ' + withWg);
console.log('    without #wg      : ' + missing);
console.log('      generator would produce a variant : ' + miss.length);
console.log('      generator would produce NOTHING    : ' + noChange + '   (zh TERMS table misses 家人/家里/家中)');
console.log('\n-- keys the generator can already fix (would get #wg):');
miss.forEach(k => console.log('   ' + k));
console.log('\n-- sample of keys the generator cannot fix (need the TERMS table extended):');
noc.slice(0, 25).forEach(k => console.log('   ' + k));
if (noc.length > 25) console.log('   … and ' + (noc.length - 25) + ' more');
