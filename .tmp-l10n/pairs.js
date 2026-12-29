// Temporary helper for l10n-audit: per-file en vs zh comparison for every i18n file pair.
// Usage: node .tmp-l10n/pairs.js <dir1> <dir2> ...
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

const dirs = process.argv.slice(2);
for (const dir of dirs) {
  const files = fs.readdirSync(dir).filter(f => /\.([a-z]{2})\.js$/.test(f) && !/^versionlog\./.test(f));
  const byLang = {};
  files.forEach(f => { byLang[f.match(/\.([a-z]{2})\.js$/)[1]] = path.join(dir, f); });
  if (!byLang.en || !byLang.zh) { console.log('\n=== ' + dir + ': needs en+zh, has ' + Object.keys(byLang).join(',')); continue; }
  const en = load(byLang.en);
  const zh = load(byLang.zh);
  const enK = Object.keys(en), zhK = Object.keys(zh);
  const missing = enK.filter(k => !Object.prototype.hasOwnProperty.call(zh, k));
  const extra = zhK.filter(k => !Object.prototype.hasOwnProperty.call(en, k));
  console.log('\n=== ' + dir);
  console.log('  en=' + enK.length + ' zh=' + zhK.length + ' missing=' + missing.length + ' extra=' + extra.length);
  missing.forEach(k => console.log('  MISSING ' + k + '  EN=' + JSON.stringify(en[k])));
  extra.forEach(k => console.log('  EXTRA   ' + k + '  ZH=' + JSON.stringify(zh[k])));
}
