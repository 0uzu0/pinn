// Temporary helper for l10n-audit: computes #wg gaps between a reference language file and others.
// Usage: node .tmp-l10n/gaps2.js <langfile...>
'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

function load(file) {
  const calls = [];
  const window = { PINN_I18N: { keys: (c, data) => calls.push({ code: c, data }), addKeys: (c, data) => calls.push({ code: c, data }) } };
  const ctx = { window, console };
  ctx.SL_I18N = { keys: (c, data) => calls.push({ code: c, data }), addKeys: (c, data) => calls.push({ code: c, data }) };
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file, timeout: 10000 });
  if (calls.length !== 1) throw new Error(path.basename(file) + ': needs exactly one keys(...) call, found ' + calls.length);
  return calls[0].data;
}

const files = process.argv.slice(2);
const ref = load(files[0]);
const refWg = Object.keys(ref).filter(k => k.endsWith('#wg'));
for (const f of files.slice(1)) {
  const d = load(f);
  const missing = refWg.filter(k => !Object.prototype.hasOwnProperty.call(d, k));
  const extra = Object.keys(d).filter(k => k.endsWith('#wg') && !Object.prototype.hasOwnProperty.call(ref, k));
  console.log('\n=== ' + f);
  console.log('  keys=' + Object.keys(d).length + ' missing#wg=' + missing.length + ' extra#wg=' + extra.length);
  missing.forEach(k => console.log('  MISSING ' + k));
  extra.forEach(k => console.log('  EXTRA   ' + k));
}
