#!/usr/bin/env node
/* pinn. – family data fields table and generated copies (.github/scripts/check-areas.js)

   Usage:  node .github/scripts/check-areas.js

   Single source: src/family-fields.js. It describes every family data field (area, default and
   normalisation rule). src/build.js generates:
   pb_public/js/familyfields.js   browser table + defaults()/apply()
     pb_hooks/pinn-familyfields.js  server AREAS
     docs/family-fields.md          field reference
   pb_hooks/pinn-areas.js re-exports the generated AREAS; pb_public/js/state.js
   defaultFamilyData() returns the generated defaults; pb_public/js/persist.js applyFamilyData()
   uses the generated table-driven apply().

   This check verifies that the source table is valid, both generated copies match it, the server
   module's exported AREAS is the generated one, and the keys/defaults returned by
   defaultFamilyData() match the table. The client-only legacy key (finance) is declared in the
   source table itself, so there is no second whitelist to maintain here. Counts in the success
   message are derived from the table, not hard-coded, so adding one table entry updates both
   sides without touching this check. */

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');
const { ROOT, rel, reporter } = require('./common');

const SOURCE_FILE = path.join(ROOT, 'src', 'family-fields.js');
const CLIENT_GENERATED = path.join(ROOT, 'pb_public', 'js', 'familyfields.js');
const SERVER_GENERATED = path.join(ROOT, 'pb_hooks', 'pinn-familyfields.js');
const AREAS_FILE = path.join(ROOT, 'pb_hooks', 'pinn-areas.js');
const STATE_FILE = path.join(ROOT, 'pb_public', 'js', 'state.js');

function plain(value) { return JSON.parse(JSON.stringify(value)); }

function loadSource(r) {
  let src;
  try { src = require(SOURCE_FILE); } catch (err) {
    r.fail(rel(SOURCE_FILE), 'cannot be loaded: ' + err.message);
    return null;
  }
  const problems = typeof src.validate === 'function' ? src.validate() : ['does not export validate()'];
  if (problems.length) {
    problems.forEach(p => r.fail(rel(SOURCE_FILE), p));
    return null;
  }
  if (!Array.isArray(src.FIELDS) || !src.FIELDS.length || !src.AREAS || typeof src.AREAS !== 'object') {
    r.fail(rel(SOURCE_FILE), 'does not export a non-empty FIELDS array and AREAS object');
    return null;
  }
  return src;
}

function expectedClientFields(src) {
  return src.FIELDS.map(f => {
    const out = { key: f.key, rule: f.rule, default: Object.prototype.hasOwnProperty.call(f, 'default') ? f.default : null };
    if (f.hook) out.hook = f.hook;
    return out;
  });
}

function compareAreas(r, label, actual, expected) {
  try {
    assert.deepStrictEqual(actual, expected);
  } catch (err) {
    r.fail(label, 'AREAS does not match ' + rel(SOURCE_FILE) + ': ' + err.message.split('\n').slice(0, 4).join(' '));
  }
}

function loadServer(r) {
  let generated = null;
  let areas = null;
  try {
    const mod = require(SERVER_GENERATED);
    if (!mod || !mod.AREAS || typeof mod.AREAS !== 'object' || Array.isArray(mod.AREAS)) {
      r.fail(rel(SERVER_GENERATED), 'does not export an AREAS object');
    } else {
      generated = mod.AREAS;
    }
  } catch (err) {
    r.fail(rel(SERVER_GENERATED), 'cannot be loaded: ' + err.message);
  }
  try {
    const mod = require(AREAS_FILE);
    if (!mod || !mod.AREAS || typeof mod.AREAS !== 'object' || Array.isArray(mod.AREAS)) {
      r.fail(rel(AREAS_FILE), 'does not export an AREAS object');
    } else {
      areas = mod.AREAS;
    }
  } catch (err) {
    r.fail(rel(AREAS_FILE), 'cannot be loaded: ' + err.message);
  }
  return { generated, areas };
}

function loadClient(r, src) {
  const financeStub = { __financeStub: true };
  // state.js touches window at the bottom (PINN_PARTS) and defaultFamilyData() calls
  // window.PINNFamilyFields.defaults(); neither touches the DOM here.
  const sandbox = {
    window: {},
    defaultFinance: () => financeStub,
    console,
  };
  vm.createContext(sandbox);
  try {
    vm.runInContext(fs.readFileSync(CLIENT_GENERATED, 'utf8'), sandbox, { filename: rel(CLIENT_GENERATED), timeout: 2000 });
    const runtime = sandbox.window.PINNFamilyFields;
    if (!runtime || typeof runtime !== 'object') {
      r.fail(rel(CLIENT_GENERATED), 'does not define window.PINNFamilyFields');
      return null;
    }
    try {
      assert.deepStrictEqual(plain(runtime.FIELDS), plain(expectedClientFields(src)));
    } catch (err) {
      r.fail(rel(CLIENT_GENERATED), 'FIELDS does not match ' + rel(SOURCE_FILE) + ': ' + err.message.split('\n').slice(0, 4).join(' '));
    }

    vm.runInContext(fs.readFileSync(STATE_FILE, 'utf8'), sandbox, { filename: rel(STATE_FILE), timeout: 2000 });
    if (typeof sandbox.defaultFamilyData !== 'function') {
      r.fail(rel(STATE_FILE), 'does not define defaultFamilyData()');
      return null;
    }
    const data = sandbox.defaultFamilyData();
    if (!data || typeof data !== 'object' || Array.isArray(data)) {
      r.fail(rel(STATE_FILE) + ' defaultFamilyData()', 'does not return a key/value object');
      return null;
    }
    const dataKeys = Object.keys(data);
    const tableKeys = src.FIELDS.map(f => f.key);
    try {
      assert.deepStrictEqual(dataKeys, tableKeys);
    } catch (err) {
      r.fail(rel(STATE_FILE) + ' defaultFamilyData()', 'keys do not match ' + rel(SOURCE_FILE) + ': ' + err.message.split('\n').slice(0, 4).join(' '));
    }

    const categories = vm.runInContext('typeof CATEGORIES !== "undefined" ? CATEGORIES : null', sandbox);
    src.FIELDS.forEach(f => {
      const actual = data[f.key];
      let wanted;
      if (f.defaultKind === 'finance') wanted = financeStub;
      else if (f.defaultKind === 'categoryActive') wanted = Object.fromEntries((categories || []).map(c => [c, true]));
      else if (f.defaultKind === 'categories') wanted = (categories || []).slice();
      else wanted = f.default;
      try {
        assert.deepStrictEqual(plain(actual), plain(wanted));
      } catch (err) {
        r.fail(rel(STATE_FILE) + ' defaultFamilyData().' + f.key,
          'default does not match ' + rel(SOURCE_FILE) + ': ' + err.message.split('\n').slice(0, 4).join(' '));
      }
    });
    const second = sandbox.defaultFamilyData();
    const sample = src.FIELDS.find(f => f.default && typeof f.default === 'object');
    if (sample && data[sample.key] === second[sample.key]) {
      r.fail(rel(STATE_FILE) + ' defaultFamilyData()', 'returns shared nested objects instead of fresh defaults');
    }
    return { runtime, dataKeys };
  } catch (err) {
    r.fail(rel(CLIENT_GENERATED) + ' / ' + rel(STATE_FILE), 'cannot be evaluated: ' + err.message);
    return null;
  }
}

function main() {
  const r = reporter('Family data keys');
  const src = loadSource(r);
  if (!src) { r.done(''); return; }
  const server = loadServer(r);
  if (server.generated) compareAreas(r, rel(SERVER_GENERATED), server.generated, src.AREAS);
  if (server.areas) compareAreas(r, rel(AREAS_FILE), server.areas, src.AREAS);
  const client = loadClient(r, src);

  const serverFields = src.FIELDS.filter(f => f.area !== null);
  const legacy = src.FIELDS.filter(f => f.area === null);
  const areaCount = Object.keys(src.AREAS).length;
  const legacyText = legacy.length
    ? legacy.length + ' legacy client-only field' + (legacy.length === 1 ? '' : 's') + ' (' +
      legacy.map(f => f.key).join(', ') + ': declared in ' + rel(SOURCE_FILE) + ')'
    : 'no legacy exceptions';
  const okMsg = src.FIELDS.length + ' fields: ' + serverFields.length + ' keys in ' + areaCount +
    ' areas match on client and server, ' + legacyText + '; generated copies and defaults match ' + rel(SOURCE_FILE);
  r.done(okMsg);
}

main();
