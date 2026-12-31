#!/usr/bin/env node
/* pinn. – keeps new add-ons on the add-on API (.github/scripts/check-addonapi.js, since 2.9.9.1)

   Usage:  node .github/scripts/check-addonapi.js            check against the baseline (GitHub Actions, check-all.js)
           node .github/scripts/check-addonapi.js --write    write the current numbers to addon-api-baseline.json

   pb_hooks/pinn-addonapi.js is the documented interface between pinn. and an add-on:
       const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("garten");
   Many of the built-in add-ons were written before that interface existed and still pull internal modules
   straight in:  require(`${__hooks}/pinn-users.js`)  and so on. Moving those ~350 call sites over in one
   go would be a large change with a real risk of regressions, so this check FROZEN the current state:
   - the number of direct requires per add-on may stay the same or go down, never up
   - a new add-on starts at zero – add-ons from now on use pinn-addonapi.js
   The baseline lives in .github/addon-api-baseline.json and only changes downwards (or with a reason in the
   commit message when an add-on needs an exception). */

'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, reporter } = require('./common');

const WRITE = process.argv.includes('--write');
const ADDONS = path.join(ROOT, 'addons');
const BASELINE = path.join(ROOT, '.github', 'addon-api-baseline.json');
// require(`${__hooks}/pinn-xyz.js`) – the add-on API module itself is the one allowed target
const DIRECT = /require\(\s*[`'"]\$\{__hooks\}\/pinn-([a-z0-9-]+)\.js[`'"]\s*\)/g;
// Only modules that really live in the core pb_hooks/ count: pinn-sleep.js, pinn-polls.js … are files of the
// add-ons themselves (their own helpers) and are not part of the core interface.
const CORE = new Set(fs.readdirSync(path.join(ROOT, 'pb_hooks')).filter(n => n.endsWith('.js')));

function scan() {
  const out = {};
  const perAddon = {};
  for (const id of fs.readdirSync(ADDONS).sort()) {
    const hooks = path.join(ADDONS, id, 'pb_hooks');
    if (!fs.existsSync(hooks)) continue;
    let n = 0;
    for (const name of fs.readdirSync(hooks).sort()) {
      if (!name.endsWith('.js')) continue;
      const src = fs.readFileSync(path.join(hooks, name), 'utf8');
      let m;
      DIRECT.lastIndex = 0;
      while ((m = DIRECT.exec(src))) {
        if (m[1] === 'addonapi' || !CORE.has('pinn-' + m[1] + '.js')) continue;
        n++;
        const mod = 'pinn-' + m[1] + '.js';
        perAddon[mod] = (perAddon[mod] || 0) + 1;
      }
    }
    out[id] = n;
  }
  return { counts: out, modules: perAddon };
}

const r = reporter('Add-on API');
const now = scan();
const total = Object.values(now.counts).reduce((a, b) => a + b, 0);

if (WRITE) {
  const data = {
    note: 'Written by .github/scripts/check-addonapi.js --write – the frozen number of direct requires of internal pinn. modules per add-on. May only go down.',
    total,
    modules: now.modules,
    addons: now.counts,
  };
  fs.writeFileSync(BASELINE, JSON.stringify(data, null, 1) + '\n');
  console.log('  addon-api-baseline.json written: ' + total + ' direct require(s) in ' + Object.keys(now.counts).length + ' add-on(s)');
  console.log("✓ Add-on API");
  process.exit(0);
}

let base;
try { base = JSON.parse(fs.readFileSync(BASELINE, 'utf8')); }
catch (e) { r.fail('.github/addon-api-baseline.json', 'missing or invalid – run  node .github/scripts/check-addonapi.js --write'); base = { addons: {}, total }; }

let increased = 0;
for (const [id, n] of Object.entries(now.counts)) {
  const was = base.addons[id] === undefined ? 0 : base.addons[id];
  if (n > was) {
    increased++;
    r.fail('addons/' + id, n + ' direct require(s) of internal pinn. modules (was ' + was + ') – use pinn-addonapi.js forAddon("' + id + '") instead');
  }
}
for (const [id, was] of Object.entries(base.addons)) if (!(id in now.counts) && was > 0) r.info('add-on "' + id + '" is gone – the baseline can be lowered with --write');
const removed = Object.values(base.addons).reduce((a, b) => a + b, 0) - total;
r.info(total + ' direct require(s) in ' + Object.keys(now.counts).length + ' add-on(s), baseline ' + Object.values(base.addons).reduce((a, b) => a + b, 0) +
  (removed > 0 ? ' (' + removed + ' fewer than the baseline – run --write to freeze the gain)' : '') + ', ' + increased + ' add-on(s) above the baseline');
r.done();
