// Temporary helper for l10n-audit: prints the base + #wg texts of keys from a language file.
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

const [file, ...keys] = process.argv.slice(2);
const d = load(path.resolve(file));
for (const k of keys) {
  const v = d[k];
  console.log('--- ' + k);
  console.log('  ' + (v === undefined ? '<ABSENT>' : JSON.stringify(v)));
}
