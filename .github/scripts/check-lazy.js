#!/usr/bin/env node
/* pinn. – guards the lazy script groups (.github/scripts/check-lazy.js, since 2.9.10.0)

   Some feature modules are no longer part of the startup bundle: src/frame.html declares them with
   <!-- @lazy group: file.js … views=… deps=… --> and src/bundle.js builds dist/lazy-<group>.js from them.
   Startup code must never call a function of such a module without a guard, because the module may not be
   loaded yet. This check reads the built page (window.PINN_LAZY), collects the top-level names every lazy
   file defines and scans the startup scripts and the add-on scripts for uses of those names.

   A use counts as guarded when it is the operand of typeof (the usual `typeof fn === 'function'` pattern).
   Every other use is an error unless it is listed in LAZY_CROSS_OK below with the entry point that loads the
   group first. An entry that no longer matches any use is an error too, so the list cannot go stale.

   Usage:  node .github/scripts/check-lazy.js */
'use strict';
const path = require('path');
const { ROOT, rel, read, exists, filesIn, walk, scan, reporter } = require('./common');

const r = reporter('Lazy script groups');
const pub = path.join(ROOT, 'pb_public');

// Startup references that are allowed, key = "<startup file>:<name defined in a lazy file>".
// Only for uses that are safe without the module: guarded by another check, unreachable before the group is
// loaded, or an explicit entry point that calls lazyEnsureGroup first.
const LAZY_CROSS_OK = {
  'pb_public/js/recipes.js:rpCardBadgesHtml': 'guarded by showBadges = typeof rpCardBadgesHtml === "function" in the same render function',
  'pb_public/js/recipes.js:rpDetailExtras': 'ensureRecipeDetailExtras is the explicit lazyEnsureGroup("cooking") entry for a recipe opened from the overview; the call only runs after the typeof check in the then callback',
  'pb_public/js/extensions.js:paCard': 'add-on admin card only renders inside settings, after the settingsmenu group has loaded',
  'pb_public/js/extensions.js:paCardRender': 'add-on admin card only renders inside settings, after the settingsmenu group has loaded',
  'pb_public/js/extensionapi.js:paCardAsk': 'add-on card dialogs are opened from the settings page, after the settingsmenu group has loaded',
  'pb_public/js/invites.js:qrSvg': 'invite dialogs render inside settings, after the settingsmenu group has loaded',
  'addons/contacts/pb_public/js/contactssetup.js:paCardAsk': 'the contacts setup card opens only inside settings, after the settingsmenu group has loaded',
  'addons/contacts/pb_public/js/contactssync.js:paCardAsk': 'the contacts outbox card opens only inside settings, after the settingsmenu group has loaded',
  'pb_public/js/calendarview.js:clnRenderWeek': 'views.js loads the calendarviews group before setView renders the calendar',
  'pb_public/js/calendarview.js:clnRenderDay': 'views.js loads the calendarviews group before setView renders the calendar',
  'pb_public/js/events.js:clnCycleMode': 'click handler on the calendar page, which is only rendered after the calendarviews group has loaded',
  'pb_public/js/tasks.js:pinnStreak': 'task completion runs after views.js loaded the globalextras group for the current page',
  'pb_public/js/events.js:zrNewSlot': 'event form interaction runs after views.js loaded the globalextras group for the current page',
  'pb_public/js/events.js:zrPad': 'event form interaction runs after views.js loaded the globalextras group for the current page',
  'pb_public/js/taskextras.js:zrNewSlot': 'task time-field interaction runs after views.js loaded the globalextras group for the current page',
  // familypage.js (lazy group "familypage", views=family, since 3.2.0): only reachable inside the family page, which views.js
  // loads the group for before setView draws it; the pass card and the map render inside that page only
  'pb_public/js/emergencycard.js:fmpHeroHtml': 'family view only: views.js loads the familypage group before setView renders the family page',
  'pb_public/js/family.js:fmpLocked': 'family view only: views.js loads the familypage group before setView renders the family page',
  'pb_public/js/family.js:fmpBack': 'family view only: click handler of the family page, after views.js loaded the familypage group',
  'pb_public/js/familymap.js:fmpRefreshLive': 'family view only: views.js loads the familypage group before setView renders the family page',
  'pb_public/js/familymap.js:fmpPersonHtml': 'family view only: views.js loads the familypage group before setView renders the family page',
  'pb_public/js/familymap.js:fmpAllHtml': 'family view only: views.js loads the familypage group before setView renders the family page',
  'pb_public/js/familymap.js:fmpSwipeRestore': 'family view only: views.js loads the familypage group before setView renders the family page',
  // add-ons/health (2.1.0): its family tiles and the health pane render only inside the family page, after views.js loaded the familypage group
  'addons/health/pb_public/js/health.js:famShowTab': 'family view only: called from tiles/sheets rendered after views.js loaded the familypage group',
  'addons/health/pb_public/js/health.js:fmpCloseSheet': 'family view only: sheet callbacks run after views.js loaded the familypage group',
  'addons/health/pb_public/js/health.js:fmpSheet': 'family view only: sheet DOM and helpers are used after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:famShowTab': 'family view only: tile click handler runs after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:fmpCloseSheet': 'family view only: sheet callbacks run after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:fmpIcon': 'family view only: rendered inside the health pane/tile html after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:fmpPeople': 'family view only: rendered inside the health pane html after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:fmpSetRow': 'family view only: rendered inside the health pane/sheet html after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:fmpSheet': 'family view only: rendered inside the health pane after views.js loaded the familypage group',
  'addons/health/pb_public/js/healthpage.js:fmpSwipeHtml': 'family view only: rendered inside the health tile html after views.js loaded the familypage group',
};

// --- 1. the lazy groups of the built page ---
const htmlFile = path.join(pub, 'index.html');
if (!exists(htmlFile)) { r.fail('pb_public/index.html', 'missing – run  node src/build.js  first'); r.done(); process.exit(); }
const html = read(htmlFile);
const m = html.match(/var PINN_LAZY = (\{[^\n]*\});/);
let cfg = null;
if (!m) r.fail('pb_public/index.html', 'window.PINN_LAZY not found – run  node src/build.js');
else { try { cfg = JSON.parse(m[1]); } catch (e) { r.fail('pb_public/index.html', 'PINN_LAZY is not valid JSON: ' + e.message); } }
if (!cfg) { r.done(); process.exit(); }
const groups = Object.keys(cfg);
if (!groups.length) r.fail('pb_public/index.html', 'no lazy groups configured');
for (const g of groups) {
  const def = cfg[g];
  const chunk = path.join(pub, String(def.src || '').split('?')[0]);
  if (!def.src || !exists(chunk)) r.fail('pb_public/index.html', 'lazy group "' + g + '" names a chunk that is missing on disk: ' + def.src);
  if (!Array.isArray(def.files) || !def.files.length) r.fail('pb_public/index.html', 'lazy group "' + g + '" lists no files');
  for (const d of def.deps || []) if (!cfg[d]) r.fail('pb_public/index.html', 'lazy group "' + g + '" depends on unknown group "' + d + '"');
  if (!(def.views || []).length && !groups.some(o => (cfg[o].deps || []).includes(g))) {
    r.fail('pb_public/index.html', 'lazy group "' + g + '" has no view that loads it and is no dependency of another group');
  }
}

// --- 2. top-level names of the lazy files ---
function definedNames(code) {
  const s = scan(code);
  const lines = s.masked.split('\n');
  const names = new Set();
  const add = n => { if (n && !/^PINN_/.test(n)) names.add(n); };
  // Only declarations at the start of a top-level line: one-line function bodies also sit on such a line,
  // their local variables (const k = …) are not globals.
  for (const idx of s.topLines) {
    const line = lines[idx] || '';
    let mm;
    if ((mm = line.match(/^\s*(?:async\s+)?function\s+([A-Za-z_$][\w$]*)\s*\(/))) add(mm[1]);
    else if ((mm = line.match(/^\s*(?:const|let|var)\s+([A-Za-z_$][\w$]*)\b/))) add(mm[1]);
    else if ((mm = line.match(/^\s*(?:window|globalThis|self)\.([A-Za-z_$][\w$]*)\s*=(?!=)/))) add(mm[1]);
  }
  return names;
}

const lazyFiles = new Set();
const symbols = new Map(); // name -> { group, file }
for (const g of groups) {
  for (const f of cfg[g].files || []) {
    lazyFiles.add(f);
    const file = path.join(pub, 'js', f + '.js');
    if (!exists(file)) { r.fail('pb_public/js/' + f + '.js', 'listed in lazy group "' + g + '" but missing'); continue; }
    for (const n of definedNames(read(file))) {
      if (symbols.has(n)) {
        const other = symbols.get(n);
        r.fail('pb_public/js/' + f + '.js', 'top-level name "' + n + '" is also defined by js/' + other.file + '.js (group "' + other.group + '")');
        continue;
      }
      symbols.set(n, { group: g, file: f });
    }
  }
}
if (!symbols.size) r.fail('pb_public/js', 'no top-level names found in the lazy files');

// --- 3. uses in startup scripts and add-on scripts ---
function uses(code, names) {
  const s = scan(code);
  const lines = s.masked.split('\n');
  const out = [];
  for (let i = 0; i < lines.length; i++) {
    const line = lines[i];
    const re = /[A-Za-z_$][\w$]*/g;
    let mm;
    const guarded = new Map();
    while ((mm = re.exec(line))) {
      const name = mm[0];
      if (!names.has(name)) continue;
      const before = line.slice(0, mm.index);
      if (before.replace(/\s+$/, '').slice(-1) === '.') continue; // property access, not the global function
      // typeof guard: the operand itself, or the usual same-line form `if (typeof fn === 'function') fn(…)`
      if (/\btypeof\s+$/.test(before)) continue;
      if (!guarded.has(name)) guarded.set(name, new RegExp('\\btypeof\\s+' + name.replace(/\$/g, '\\$') + '\\b').test(line));
      if (guarded.get(name)) continue;
      out.push({ name, line: i + 1, text: line.trim().slice(0, 150) });
    }
  }
  return out;
}

const startup = filesIn('pb_public/js', n => n.endsWith('.js') && !lazyFiles.has(n.replace(/\.js$/, '')));
const addonScripts = walk(path.join(ROOT, 'addons'), (name, full) => name.endsWith('.js') && full.includes(path.sep + 'pb_public' + path.sep + 'js' + path.sep));
const targets = startup.concat(addonScripts);
const allowed = new Map(Object.keys(LAZY_CROSS_OK).map(k => [k, { reason: LAZY_CROSS_OK[k], hits: 0 }]));
let unguarded = 0;
for (const file of targets) {
  const relFile = rel(file);
  for (const u of uses(read(file), symbols)) {
    const key = relFile + ':' + u.name;
    if (allowed.has(key)) { allowed.get(key).hits++; continue; }
    unguarded++;
    r.fail(relFile + ':' + u.line, 'uses "' + u.name + '" from lazy group "' + symbols.get(u.name).group + '" (js/' + symbols.get(u.name).file + '.js) without a typeof guard – load the group first or add it to LAZY_CROSS_OK: ' + u.text);
  }
}
for (const [key, a] of allowed) {
  if (!a.hits) r.fail('.github/scripts/check-lazy.js', 'LAZY_CROSS_OK entry "' + key + '" matches no use any more – remove it');
}

r.info(groups.length + ' lazy group(s), ' + lazyFiles.size + ' file(s), ' + symbols.size + ' top-level name(s)');
r.info('scanned ' + startup.length + ' startup script(s) and ' + addonScripts.length + ' add-on script(s); ' + allowed.size + ' allowed reference(s), ' + unguarded + ' unguarded');
r.done(groups.map(g => g + ' [' + (cfg[g].files || []).join(', ') + ']').join(' · '));
