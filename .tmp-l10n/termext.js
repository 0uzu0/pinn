// Temporary helper for l10n-audit: would extending the zh TERMS table change any STORED #wg value?
// Usage: node .tmp-l10n/termext.js <file> [<file> ...]
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const M = require(path.join(__dirname, '..', '.github', 'scripts', 'i18n-keys.js'));

function load(file) {
  const calls = [];
  const window = { PINN_I18N: { keys: (c, data) => calls.push({ code: c, data }), addKeys: (c, data) => calls.push({ code: c, data }) } };
  vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window }, { filename: file, timeout: 10000 });
  if (calls.length !== 1) throw new Error(path.basename(file) + ': needs exactly one PINN_I18N.keys/addKeys call, found ' + calls.length);
  return calls[0].data;
}

// candidate extended zh rules: 家人 / 家里 / 家中 -> 合租
const EXT = {
  keep: /家庭医生/g,
  rules: [
    [/家庭成员/g, '室友'],
    [/全家/g, '整个合租'],
    [/家庭/g, '合租'],
    [/家人/g, '合租'],
    [/家里/g, '合租'],
    [/家中/g, '合租'],
  ],
};
// same emoji swap as the real generator (i18n-keys.js:92-93, 396)
const FAM_EMOJI = /\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67(?:\u200D\uD83D\uDC66)?/g;
const WG_EMOJI = '\uD83E\uDDD1\u200D\uD83E\uDD1D\u200D\uD83E\uDDD1';
function wgTextExt(s) {
  const t = EXT;
  const kept = [];
  s = s.replace(t.keep, m => { kept.push(m); return '\u0001' + (kept.length - 1) + '\u0002'; });
  for (const [re, rep] of t.rules) s = s.replace(re, rep);
  s = s.replace(FAM_EMOJI, WG_EMOJI);
  if (kept.length) s = s.replace(/\u0001(\d+)\u0002/g, (m, i) => kept[+i]);
  return s;
}
function wgEntryExt(e) {
  if (typeof e === 'string') { const w = wgTextExt(e); return w !== e ? w : null; }
  const out = {}; let changed = false;
  for (const f of Object.keys(e)) { out[f] = wgTextExt(e[f]); if (out[f] !== e[f]) changed = true; }
  return changed ? out : null;
}

for (const f of process.argv.slice(2)) {
  const file = path.resolve(f);
  const d = load(file);
  let conflict = 0, wouldAdd = 0;
  const conflicts = [], adds = [];
  for (const b of Object.keys(d)) {
    if (b.includes('#')) continue;
    const stored = d[b + '#wg'];
    const gen = wgEntryExt(d[b]);
    if (stored === undefined) { if (gen !== null) { wouldAdd++; adds.push(b); } continue; }
    const genS = gen === null ? null : JSON.stringify(gen);
    const stS = JSON.stringify(stored);
    if (genS !== stS) { conflict++; conflicts.push({ b, stS, genS }); }
  }
  console.log('\n=== ' + f);
  console.log('  stored #wg that the EXTENDED table would CHANGE : ' + conflict);
  conflicts.forEach(c => console.log('    ' + c.b + '\n      stored: ' + c.stS + '\n      ext   : ' + (c.genS === null ? '<would be deleted>' : c.genS)));
  console.log('  new #wg the extended table would ADD            : ' + wouldAdd);
  adds.forEach(a => console.log('    + ' + a));
}
