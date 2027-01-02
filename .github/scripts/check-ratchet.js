#!/usr/bin/env node
/* pinn. – ratchet for the 3.0 frontend conventions (.github/scripts/check-ratchet.js)

   Usage:  node .github/scripts/check-ratchet.js            compare with the baseline (GitHub Actions, check-all.js)
           node .github/scripts/check-ratchet.js --write    lower the baseline to the current numbers

   The 3.0 design rules are documented, but three of them need a machine guard while the old code is migrated:
   - !important in pb_public/css may not increase (total occurrences; existing rules are grandfathered).
   - Hardcoded hex colours in pb_public/css may not increase. tokens.css is the place for colour tokens and is
     excluded from the count.
   - A file in pb_public/js that calls setInterval() without calling clearInterval() in the same file may not be
     added. The three permanent timers that predate the ratchet are listed below with their reason.
   The numbers live in .github/ratchet-baseline.json and may only go down. --write updates the file only when at
   least one total is lower and no total is higher; an increase is reported like a normal check failure and the
   baseline is left untouched. New code should use tokens, avoid new !important, and use PinnPoll.every() /
   viewPoll() or clearInterval() in the same file. */

'use strict';
const fs = require('fs');
const path = require('path');
const { ROOT, reporter, scan } = require('./common');

const WRITE = process.argv.includes('--write');
const CSS_DIR = path.join(ROOT, 'pb_public', 'css');
const JS_DIR = path.join(ROOT, 'pb_public', 'js');
const BASELINE = path.join(ROOT, '.github', 'ratchet-baseline.json');
const TOKENS = 'tokens.css';
const IMPORTANT_RE = /!important/g;
// Hex colour literal: #rgb, #rgba, #rrggbb or #rrggbbaa. The word boundary keeps CSS IDs such as #addButton out.
const HEX_RE = /#[0-9a-fA-F]{3,8}\b/g;
const SET_INTERVAL_RE = /\bsetInterval\s*\(/g;
const CLEAR_INTERVAL_RE = /\bclearInterval\s*\(/g;

// Existing permanent timers (one per file). Everything else must use PinnPoll.every()/viewPoll() or pair
// setInterval() with clearInterval() in the same file. Do not extend this list for new code.
const TIMER_WHITELIST = {
  'appbadge.js': 'permanent timer: refreshes the app badge every 60 s while the page is visible',
  'recipeactions.js': 'permanent timer: purges the recipe trash hourly for the lifetime of the app',
  'versioncheck.js': 'permanent timer: checks for app updates every 3 minutes in the background',
};

const r = reporter('Ratchet');

function occurrences(text, re) {
  const hits = [];
  re.lastIndex = 0;
  let m;
  while ((m = re.exec(text))) {
    const line = text.slice(0, m.index).split('\n').length;
    const start = text.lastIndexOf('\n', m.index - 1) + 1;
    let end = text.indexOf('\n', m.index);
    if (end < 0) end = text.length;
    hits.push({ line, text: text.slice(start, end).trim().slice(0, 160) });
  }
  return hits;
}

function scanCss() {
  const important = { total: 0, files: {}, hits: {} };
  const hex = { total: 0, files: {}, hits: {} };
  for (const name of fs.readdirSync(CSS_DIR).sort()) {
    if (!name.endsWith('.css')) continue;
    const src = fs.readFileSync(path.join(CSS_DIR, name), 'utf8').replace(/\r\n/g, '\n');
    const imp = occurrences(src, IMPORTANT_RE);
    if (imp.length) {
      important.files[name] = imp.length;
      important.hits[name] = imp;
      important.total += imp.length;
    }
    if (name === TOKENS) continue;
    const hx = occurrences(src, HEX_RE);
    if (hx.length) {
      hex.files[name] = hx.length;
      hex.hits[name] = hx;
      hex.total += hx.length;
    }
  }
  return { important, hex };
}

function scanJsTimers() {
  const timers = { total: 0, files: {}, hits: {} };
  for (const name of fs.readdirSync(JS_DIR).sort()) {
    if (!name.endsWith('.js')) continue;
    const src = fs.readFileSync(path.join(JS_DIR, name), 'utf8').replace(/\r\n/g, '\n');
    // bare keeps code (including template expressions) and blanks comments, strings and regex bodies.
    const code = scan(src).bare;
    const sets = occurrences(code, SET_INTERVAL_RE);
    if (!sets.length) continue;
    CLEAR_INTERVAL_RE.lastIndex = 0;
    if (CLEAR_INTERVAL_RE.test(code)) continue;
    timers.files[name] = sets.length;
    timers.hits[name] = sets;
    timers.total++;
  }
  return timers;
}

function formatHits(hits, onlyNew) {
  const chosen = onlyNew > 0 && onlyNew < hits.length ? hits.slice(-onlyNew) : hits;
  const shown = chosen.slice(0, 8).map(h => 'line ' + h.line + ': ' + h.text).join(' | ');
  return shown + (chosen.length > 8 ? ' | …' : '');
}

function reportCssIncrease(now, baseSection, label, fix) {
  const baseTotal = Number.isFinite(baseSection.total) ? baseSection.total : 0;
  if (now.total <= baseTotal) return false;
  const baseFiles = baseSection.files && typeof baseSection.files === 'object' ? baseSection.files : {};
  r.fail('pb_public/css', label + ' total ' + now.total + ' exceeds baseline ' + baseTotal +
    ' (+' + (now.total - baseTotal) + ') – ' + fix + '; the baseline may only go down');
  let named = 0;
  for (const [name, hits] of Object.entries(now.hits)) {
    const was = Number(baseFiles[name] || 0);
    if (hits.length <= was) continue;
    named++;
    const added = hits.length - was;
    r.fail('pb_public/css/' + name, label + ' ' + hits.length + ' occurrence(s), baseline ' + was + ' (+' + added +
      ') – ' + fix + ' (most recent occurrence(s): ' + formatHits(hits, added) + '); the baseline may only go down');
  }
  if (!named) r.fail('pb_public/css', 'no single file is above its stored count; inspect the CSS files and lower the total first');
  return true;
}

function reportTimerWhitelist(now) {
  let bad = 0;
  for (const [name, hits] of Object.entries(now.hits)) {
    if (Object.prototype.hasOwnProperty.call(TIMER_WHITELIST, name)) continue;
    bad++;
    r.fail('pb_public/js/' + name, 'setInterval() without clearInterval() in the same file (' +
      formatHits(hits, 0) + ') – use PinnPoll.every(fn, ms) / viewPoll(views, fn, ms), or store the timer id and ' +
      'call clearInterval(id) here; new timer files are not whitelisted');
  }
  return bad;
}

function reportTimerIncrease(now, baseSection) {
  const baseTotal = Number.isFinite(baseSection.total) ? baseSection.total : 0;
  if (now.total <= baseTotal) return false;
  const baseFiles = baseSection.files && typeof baseSection.files === 'object' ? baseSection.files : {};
  r.fail('pb_public/js', now.total + ' file(s) use setInterval() without clearInterval(), baseline ' + baseTotal +
    ' (+' + (now.total - baseTotal) + ') – use PinnPoll.every(fn, ms) / viewPoll(views, fn, ms), or clear every timer ' +
    'in the same file; the baseline may only go down');
  let named = 0;
  for (const [name, hits] of Object.entries(now.hits)) {
    if (Object.prototype.hasOwnProperty.call(baseFiles, name)) continue;
    // Files outside the whitelist already have their own failure from reportTimerWhitelist().
    if (!Object.prototype.hasOwnProperty.call(TIMER_WHITELIST, name)) continue;
    named++;
    const reason = TIMER_WHITELIST[name];
    r.fail('pb_public/js/' + name, 'setInterval() without clearInterval() (' + formatHits(hits, 0) + ') – ' +
      (reason ? 'whitelisted permanent timer (' + reason + '), but it is above the lowered baseline; restore its cleanup'
        : 'not in the explicit permanent-timer whitelist; use PinnPoll.every(fn, ms) / viewPoll(views, fn, ms) or clearInterval(id) in the same file'));
  }
  const outsideWhitelist = Object.keys(now.hits).some(name => !Object.prototype.hasOwnProperty.call(TIMER_WHITELIST, name));
  if (!named && !outsideWhitelist) r.fail('pb_public/js', 'the timer file count grew without a new filename; inspect the listed files and lower the total first');
  return true;
}

function baselineData(now) {
  return {
    note: 'Written by .github/scripts/check-ratchet.js --write – frozen 3.0 frontend ratchet totals. May only go down; --write refuses increases.',
    important: { total: now.important.total, files: now.important.files },
    hex: { total: now.hex.total, files: now.hex.files, excluded: ['pb_public/css/' + TOKENS] },
    timers: { total: now.timers.total, files: now.timers.files },
  };
}

function readBaseline() {
  let base;
  try {
    base = JSON.parse(fs.readFileSync(BASELINE, 'utf8'));
  } catch (e) {
    return { base: null, error: 'missing or invalid JSON' };
  }
  const ok = base && typeof base === 'object' &&
    ['important', 'hex', 'timers'].every(k => base[k] && typeof base[k] === 'object' &&
      Number.isFinite(base[k].total) && base[k].files && typeof base[k].files === 'object');
  return ok ? { base, error: null } : { base: null, error: 'invalid structure' };
}

function main() {
  const css = scanCss();
  const now = { important: css.important, hex: css.hex, timers: scanJsTimers() };
  const loaded = readBaseline();
  const base = loaded.base;
  const timerViolations = reportTimerWhitelist(now.timers);

  if (WRITE) {
    if (base) {
      const over = [
        reportCssIncrease(now.important, base.important, '!important', 'remove the new !important or use a more specific selector/token'),
        reportCssIncrease(now.hex, base.hex, 'hardcoded hex colour', 'replace the new hex colour with a var(--…) token from tokens.css'),
        reportTimerIncrease(now.timers, base.timers),
      ].some(Boolean);
      if (over || timerViolations) {
        r.info('ratchet-baseline.json was not changed – --write only updates when totals go down and never accepts an increase');
        r.done();
        return;
      }
      const lower = now.important.total < base.important.total || now.hex.total < base.hex.total || now.timers.total < base.timers.total;
      if (!lower) {
        r.info('no ratchet total decreased – baseline left unchanged');
        r.done();
        return;
      }
      fs.writeFileSync(BASELINE, JSON.stringify(baselineData(now), null, 1) + '\n');
      r.info('ratchet-baseline.json lowered: !important ' + base.important.total + ' → ' + now.important.total +
        ', hardcoded hex ' + base.hex.total + ' → ' + now.hex.total + ', timer files ' + base.timers.total + ' → ' + now.timers.total);
      r.done();
      return;
    }
    if (timerViolations) {
      r.info('ratchet-baseline.json was not created – fix the timer files above first');
      r.done();
      return;
    }
    fs.writeFileSync(BASELINE, JSON.stringify(baselineData(now), null, 1) + '\n');
    console.log('  ratchet-baseline.json written: !important ' + now.important.total + ', hardcoded hex ' + now.hex.total +
      ', timer files ' + now.timers.total);
    r.done();
    return;
  }

  if (!base) {
    r.fail('.github/ratchet-baseline.json', loaded.error + ' – run  node .github/scripts/check-ratchet.js --write');
    r.done();
    return;
  }
  reportCssIncrease(now.important, base.important, '!important', 'remove the new !important or use a more specific selector/token');
  reportCssIncrease(now.hex, base.hex, 'hardcoded hex colour', 'replace the new hex colour with a var(--…) token from tokens.css');
  reportTimerIncrease(now.timers, base.timers);
  const lower = (nowVal, baseVal) => baseVal > nowVal ? ' (' + (baseVal - nowVal) + ' fewer – run --write to freeze the gain)' : '';
  r.info('!important: ' + now.important.total + ' in ' + Object.keys(now.important.files).length + ' CSS file(s), baseline ' +
    base.important.total + lower(now.important.total, base.important.total));
  r.info('hardcoded hex colours: ' + now.hex.total + ' in ' + Object.keys(now.hex.files).length + ' CSS file(s) (tokens.css excluded), baseline ' +
    base.hex.total + lower(now.hex.total, base.hex.total));
  r.info('setInterval() without clearInterval(): ' + now.timers.total + ' JS file(s) [' + Object.keys(now.timers.files).join(', ') +
    '], baseline ' + base.timers.total + lower(now.timers.total, base.timers.total));
  r.done();
}

main();
