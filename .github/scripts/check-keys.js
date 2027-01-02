#!/usr/bin/env node
/* pinn. – checks the key-based texts (.github/scripts/check-keys.js, since 1.111.0)

   Usage:  node .github/scripts/check-keys.js

   Errors (exit code 1):
   1. pb_public/js/textcore.js and pb_hooks/pinn-textcore.js are not byte-identical, or the plural rules disagree
      with the rules of Node.js (Intl.PluralRules) for 0 … 2000 and decimals.
   2. FILE_VERSION in js/languages.js differs from src/version.txt (devices would keep old language files).
   3. A language of PINN_LANGUAGES has no pb_public/i18n/<code>.i18n.js, a file cannot be loaded,
      has not exactly one PINN_I18N.keys("<code>", {…}) call or names the wrong language.
   4. Compared with Chinese (zh.i18n.js, the reference): a key is missing, a text
      is empty or no string/plural object, a plural text lacks a form its language needs (js/textcore.js → FORMS)
      or has an unknown form, a placeholder {name} is missing or unknown, a "<key>#wg" variant has no plain key.
   5. A key used in the code – tk('key') in pb_public/js/ and pb_public/*.js (abT('id') of the outlook = outlook.<id>), data-tk="key", data-tk-html="key",
      data-tk-attr="name:key" in src/, key literals ("push.…") in pb_hooks/ (since 1.117.0: push texts of the
      server, pinn-pushtext.js) and the keys of the main dictionary used in add-ons (tk('…') in addons/<id>/pb_public/js,
      "push.…" and "srv.…" in addons/<id>/pb_hooks) – does not exist in Chinese; the text written inside an element
      with data-tk in src/ differs from zh.i18n.js (the HTML keeps the reference text, so it stays readable).
   6. js/languages.js does not work as expected in a small simulated page (tk, data-tk, flat share variants,
      every language loads only its i18n file – the old dictionaries in lang/ are gone since 1.119.3).
   7. Server messages (since 2.0.0): pb_public/js/servermessages.js and pb_hooks/pinn-messages.js are not exactly what
      i18n-keys.js writes from the keys srv.* of zh.i18n.js (run  node .github/scripts/i18n-keys.js format), or a hook
      calls srvMsg("srv.…") with a key that does not exist. srvMsg keys count as used.
   8. A key of zh.i18n.js that no code uses (since 2.9.9.1; was a warning before – every key either has a use or goes).
   Warnings: texts of the reference. Keys the code builds from a literal prefix
   (tk('ride.' + kind), T.tk(lang, "push.ride." + kind), memberSelfTk(m, 'clash.busy') → clash.busy / clash.busyMe)
   count as used. abT() is excluded from the prefix rule: outlook.* keeps its own rules, so keys nobody asks for stay visible. */

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, rel, read, exists, walk, reporter } = require('./common');
const { languages, loadKeys, loadPack, I18N_DIR, SOURCE_DIR, serverMessagesSource, MSG_APP, MSG_HOOK } = require('./i18n-keys');

const r = reporter('Text keys');
const warnings = [];
const CORE_APP = path.join(ROOT, 'pb_public', 'js', 'textcore.js');
const CORE_HOOK = path.join(ROOT, 'pb_hooks', 'pinn-textcore.js');
const LANGUAGES_FILE = path.join(ROOT, 'pb_public', 'js', 'languages.js');
const CATS = ['zero', 'one', 'two', 'few', 'many', 'other'];

/* 1a. key table of the API (since 2.0.0): app and server use the same file */
{
  const appKeys = path.join(ROOT, 'pb_public', 'js', 'apikeys.js'), hookKeys = path.join(ROOT, 'pb_hooks', 'pinn-apikeys.js');
  if (exists(appKeys) && exists(hookKeys) && fs.readFileSync(appKeys, 'utf8') !== fs.readFileSync(hookKeys, 'utf8')) {
    r.fail(rel(hookKeys), 'differs from pb_public/js/apikeys.js – copy the file over');
  }
  /* stored vocabulary (since 2.0.0 stage F2): app and server use the same file */
  const appVocab = path.join(ROOT, 'pb_public', 'js', 'vocab.js'), hookVocab = path.join(ROOT, 'pb_hooks', 'pinn-vocab.js');
  if (exists(appVocab) && exists(hookVocab) && fs.readFileSync(appVocab, 'utf8') !== fs.readFileSync(hookVocab, 'utf8')) {
    r.fail(rel(hookVocab), 'differs from pb_public/js/vocab.js – copy the file over');
  }
}

/* 1. text core */
let K = null;
if (!exists(CORE_APP) || !exists(CORE_HOOK)) r.fail('textkern', 'pb_public/js/textcore.js or pb_hooks/pinn-textcore.js is missing');
else {
  if (fs.readFileSync(CORE_APP, 'utf8') !== fs.readFileSync(CORE_HOOK, 'utf8')) r.fail(rel(CORE_HOOK), 'differs from pb_public/js/textcore.js – copy the file over');
  K = require(CORE_HOOK);
  let bad = 0;
  for (const code of Object.keys(K.RULES)) {
    let pr, prDec;
    try { pr = new Intl.PluralRules(code === 'pt' ? 'pt-BR' : code); prDec = new Intl.PluralRules(code === 'pt' ? 'pt-BR' : code, { minimumFractionDigits: 1 }); } catch (e) { continue; }
    for (let n = 0; n <= 2000; n++) {
      for (const s of [String(n), n + '.5', n + '.0']) {
        let want = (s.endsWith('.0') ? prDec : pr).select(Number(s));
        if (want === 'many' && code !== 'ru' && code !== 'pl' && code !== 'uk') want = 'other';   // round millions, left out on purpose (ru, pl and uk really use "many")
        if (K.plural(code, s) !== want && ++bad <= 5) r.fail('textkern', code + ' ' + s + ': ' + K.plural(code, s) + ', expected ' + want);
      }
    }
    if (!K.FORMS[code]) r.fail('textkern', 'FORMS has no entry for ' + code);
  }
}

/* 2. file version */
const version = exists(path.join(ROOT, 'src', 'version.txt')) ? read(path.join(ROOT, 'src', 'version.txt')).trim() : '';
const fv = (/var FILE_VERSION = '([^']+)'/.exec(read(LANGUAGES_FILE)) || [])[1];
if (!fv) r.fail('js/languages.js', 'FILE_VERSION not found');
else if (version && fv !== version) r.fail('js/languages.js', "FILE_VERSION is '" + fv + "', src/version.txt says '" + version + "'");

/* 3. files */
const langs = languages();
const data = {};
for (const lang of langs) {
  const file = lang.code === 'zh' ? path.join(SOURCE_DIR, 'zh.i18n.js') : path.join(I18N_DIR, lang.code + '.i18n.js');
  if (!exists(file)) { if (!lang.hidden) r.fail(rel(file), 'missing'); continue; }
  try {
    const got = loadKeys(lang.code);
    if (got.code !== lang.code) r.fail(rel(file), 'language code is "' + got.code + '"');
    data[lang.code] = got.data;
  } catch (e) { r.fail(rel(file), e.message); }
}
for (const f of fs.existsSync(I18N_DIR) ? fs.readdirSync(I18N_DIR) : []) {
  // Translated version logs (versionlog.<code>.js, e.g. versionlog.en.js since 1.119.1, called versionslog.en.js until 1.193) are loaded on demand by
  // js/versionlog.js – they are not text-key files and are checked by the syntax step only.
  if (/^versionlog\.[a-z]{2}\.js$/.test(f)) continue;
  const m = /^([a-z]{2})\.i18n\.js$/.exec(f);
  // zh.i18n.js is the generated core pack; zh-<name>.i18n.js are the generated on-demand packs.
  if (f === 'zh.i18n.js') continue;
  if (/^zh-[a-z0-9]+\.i18n\.js$/.test(f)) continue;
  if (!m) r.fail('pb_public/i18n/' + f, 'unexpected file name in pb_public/i18n (only <code>.i18n.js, zh-<name>.i18n.js and versionlog.<code>.js belong here)');
}

/* 4. against Chinese (the reference) */
const names = s => new Set((String(s).match(/\{(\w+)\}/g) || []).map(t => t.slice(1, -1)));
const namesOf = e => { const out = new Set(); if (typeof e === 'string') names(e).forEach(n => out.add(n)); else for (const f of Object.keys(e)) names(e[f]).forEach(n => out.add(n)); return out; };
const en = data.zh;
// The reference source is split at build time: core zh.i18n.js + all zh-*.i18n.js packs must be an exact,
// duplicate-free partition of the canonical texts, with identical values.
let zhCore = null;
{
  const coreFile = path.join(I18N_DIR, 'zh.i18n.js');
  if (!exists(coreFile)) r.fail('pb_public/i18n/zh.i18n.js', 'missing – run  node src/build.js');
  else {
    try {
      const calls = [];
      const window = { PINN_I18N: { keys: (c, d) => calls.push({ code: c, data: d }) } };
      vm.runInNewContext(read(coreFile), { window }, { filename: coreFile, timeout: 10000 });
      if (calls.length !== 1) r.fail('pb_public/i18n/zh.i18n.js', 'needs exactly one PINN_I18N.keys(…) call, found ' + calls.length);
      else if (calls[0].code !== 'zh') r.fail('pb_public/i18n/zh.i18n.js', 'language code is "' + calls[0].code + '"');
      else zhCore = calls[0].data || {};
    } catch (e) { r.fail('pb_public/i18n/zh.i18n.js', e.message); }
  }
  if (zhCore && en) {
    const merged = {};
    const where = {};
    const add = (key, value, file) => {
      if (Object.prototype.hasOwnProperty.call(merged, key)) r.fail(file, 'key ' + key + ' also appears in ' + where[key]);
      else { merged[key] = value; where[key] = file; }
    };
    for (const key of Object.keys(zhCore)) add(key, zhCore[key], 'pb_public/i18n/zh.i18n.js');
    const packFiles = fs.readdirSync(I18N_DIR).filter(f => /^zh-[a-z0-9]+\.i18n\.js$/.test(f));
    for (const f of packFiles) {
      try {
        const got = loadPack(path.join(I18N_DIR, f));
        if (got.code !== 'zh') r.fail('pb_public/i18n/' + f, 'language code is "' + got.code + '"');
        for (const key of Object.keys(got.data || {})) add(key, got.data[key], 'pb_public/i18n/' + f);
      } catch (e) { r.fail('pb_public/i18n/' + f, e.message); }
    }
    const missing = Object.keys(en).filter(k => !Object.prototype.hasOwnProperty.call(merged, k));
    const extra = Object.keys(merged).filter(k => !Object.prototype.hasOwnProperty.call(en, k));
    if (missing.length) r.fail('pb_public/i18n/zh.i18n.js', missing.length + ' canonical key(s) missing from the generated core+packs: ' + missing.slice(0, 6).join(', '));
    if (extra.length) r.fail('pb_public/i18n/zh.i18n.js', extra.length + ' generated key(s) not in src/i18n/zh.i18n.js: ' + extra.slice(0, 6).join(', '));
    for (const key of Object.keys(en)) {
      if (Object.prototype.hasOwnProperty.call(merged, key) && JSON.stringify(merged[key]) !== JSON.stringify(en[key]))
        r.fail('pb_public/i18n/zh.i18n.js', key + ': generated text differs from src/i18n/zh.i18n.js');
    }
  }
}
if (!en) r.fail('pb_public/i18n/zh.i18n.js', 'missing – Chinese is the reference');
else {
  for (const lang of langs) {
    const d = data[lang.code];
    if (!d) continue;
    const where = 'i18n/' + lang.code + '.i18n.js';
    let same = 0;
    for (const key of Object.keys(d)) {
      const v = d[key];
      const plain = key.split('#')[0];
      if (key.includes('#') && (!/#wg$/.test(key) || !Object.prototype.hasOwnProperty.call(d, plain))) r.fail(where, key + ': a variant needs "#wg" and the plain key ' + plain);
      if (typeof v === 'string') { if (!v.trim()) r.fail(where, key + ': empty'); }
      else if (v && typeof v === 'object' && !Array.isArray(v)) {
        for (const f of Object.keys(v)) {
          if (!CATS.includes(f)) r.fail(where, key + ': unknown plural form "' + f + '"');
          else if (typeof v[f] !== 'string' || !v[f].trim()) r.fail(where, key + ': form "' + f + '" is empty');
        }
        if (K) for (const f of K.forms(lang.code)) if (!(f in v)) r.fail(where, key + ': plural form "' + f + '" missing (' + lang.code + ' needs ' + K.forms(lang.code).join(', ') + ')');
      } else r.fail(where, key + ': must be a string or an object with plural forms');
      if (lang.code === 'zh') continue;
      if (!Object.prototype.hasOwnProperty.call(en, plain)) { warnings.push(where + ': ' + key + ' is not in zh.i18n.js'); continue; }
      const ref = Object.prototype.hasOwnProperty.call(en, key) ? en[key] : en[plain];
      const a = namesOf(ref), b = namesOf(v);
      for (const n of a) if (!b.has(n)) r.fail(where, key + ': placeholder {' + n + '} missing');
      for (const n of b) if (!a.has(n)) r.fail(where, key + ': unknown placeholder {' + n + '}');
      if (typeof v === 'string' && v === ref && v.split(' ').length > 2 && /[a-z]{4}/i.test(v)) same++;
    }
    if (lang.code !== 'zh') {
      const missing = [];
      for (const key of Object.keys(en)) {
        if (key.includes('#') || Object.prototype.hasOwnProperty.call(d, key)) continue;
        r.fail(where, key + ': missing');
      }
    }
    if (same) warnings.push(where + ': ' + same + ' longer texts are identical to the reference');
  }
}

/* 5. keys in the code */
const used = new Map();   // key -> first place
const note = (key, where) => { if (!used.has(key)) used.set(key, where); };
const hasKey = k => !!en && Object.prototype.hasOwnProperty.call(en, k);
// Marks every key below a prefix as used: the code builds these keys as tk('prefix.' + id)
const notePrefix = (prefix, where) => { if (en) for (const k of Object.keys(en)) if (k.indexOf('#') < 0 && k.startsWith(prefix)) note(k, where); };
const hookFiles = walk(path.join(ROOT, 'pb_hooks'), n => n.endsWith('.js'));
// The generated message tables (i18n-keys.js) list every srv.* key – they are checked below and must not count as usage
const generated = [MSG_APP, MSG_HOOK].map(f => path.resolve(f));
const scanned = list => list.filter(f => generated.indexOf(path.resolve(f)) < 0);
const codeFiles = scanned(walk(path.join(ROOT, 'pb_public', 'js'), n => n.endsWith('.js'))
  .concat(['setupwizard.js', 'dataexport.js'].map(n => path.join(ROOT, 'pb_public', n)).filter(exists))
  // Server: the hooks read the same language files (pinn-pushtext.js → tk(lang, "push.…", …))
  .concat(hookFiles));
// Add-ons bring their own texts (addons/<id>/pb_public/i18n/<name>.<lang>.js), but their pages and hooks also use the keys
// of the main dictionary: tk('home.amountPerMonth') in a page, "push.health.…" in a hook (translated by pinn-pushtext.js)
const ADDONS = path.join(ROOT, 'addons');
const addonDirs = exists(ADDONS) ? fs.readdirSync(ADDONS, { withFileTypes: true }).filter(d => d.isDirectory()).map(d => path.join(ADDONS, d.name)) : [];
const addonClient = addonDirs.reduce((out, d) => out.concat(walk(path.join(d, 'pb_public', 'js'), n => n.endsWith('.js'))), []);
const addonHooks = addonDirs.reduce((out, d) => out.concat(walk(path.join(d, 'pb_hooks'), n => n.endsWith('.js'))), []);
// 5a. tk('key') in the app, the hooks and the add-on hooks – also as receiver: T.tk(lang, "push.…", …), PT.tk(…).
// In add-ons only keys of the main dictionary are noted; their own keys live in their own i18n files.
for (const file of codeFiles.concat(addonHooks)) {
  const src = read(file);
  const addon = addonHooks.indexOf(file) >= 0;
  const re = /\btk\(\s*(['"])([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)+)\1/g;
  let m;
  while ((m = re.exec(src))) if (!addon || hasKey(m[2])) note(m[2], rel(file));
}
// 5b. Keys handed over through a helper: a string literal that is a known key in a file using tk() counts as used.
// Add-on pages and hooks count too: tk('home.…') in a page, "push.health.…" / "srv.…" passed to a text helper in a hook.
for (const file of codeFiles.concat(addonClient, addonHooks)) {
  const src = read(file);
  if (!/\btk\(/.test(src)) continue;
  let m;
  const keyLike = /(['"])([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)+)\1/g;
  while ((m = keyLike.exec(src))) if (en && Object.prototype.hasOwnProperty.call(en, m[2])) note(m[2], rel(file));
}
// 5c. Outlook (since 2.0.0): abT('id') reads tk('outlook.<id>') – a literal abT('…') must exist; in a file using abT() every
// literal that is the suffix of an outlook key counts as used (IDs handed over through chip(n, 'id', …) and ternaries).
// Add-on pages draw outlook cards too (pets: abT('petDue')).
for (const file of codeFiles.concat(addonClient)) {
  const src = read(file);
  if (!/\babT\(/.test(src)) continue;
  let m;
  const reAb = /\babT\(\s*(['"])([A-Za-z][A-Za-z0-9]*)\1/g;
  while ((m = reAb.exec(src))) note('outlook.' + m[2], rel(file));
  const reLit = /(['"])([A-Za-z][A-Za-z0-9]*)\1/g;
  while ((m = reLit.exec(src))) if (en && Object.prototype.hasOwnProperty.call(en, 'outlook.' + m[2])) note('outlook.' + m[2], rel(file));
}
// abT(mealTypeInfo(…).id): the meal types of js/uistate.js (MEAL_TYPES) reach outlook.breakfast / lunch / dinner
{
  const outlookJs = path.join(ROOT, 'pb_public', 'js', 'outlook.js'), uistateJs = path.join(ROOT, 'pb_public', 'js', 'uistate.js');
  if (exists(outlookJs) && exists(uistateJs) && /\babT\(\s*mealTypeInfo\(/.test(read(outlookJs))) {
    const table = /const MEAL_TYPES = \[([\s\S]*?)\];/.exec(read(uistateJs));
    for (const m of (table ? table[1].matchAll(/\bid:\s*(['"])([A-Za-z]+)\1/g) : [])) note('outlook.' + m[2], 'js/outlook.js');
  }
}
// 5d. Server messages (since 2.0.0): srvMsg("srv.…") in pb_hooks/; hooks also hand the key over as a constant or helper
// argument (msg("srv.…"), giveUp(…, "srv.vacErrorAbort", …)), so in a hook file every literal that is a known srv.* key counts as used.
for (const file of scanned(hookFiles).concat(addonHooks)) {
  const src = read(file);
  const re = /\bsrvMsg\(\s*(['"])(srv\.[A-Za-z0-9.]+)\1/g;
  let m;
  while ((m = re.exec(src))) note(m[2], rel(file));
  const reLit = /(['"])(srv\.[A-Za-z0-9.]+)\1/g;
  while ((m = reLit.exec(src))) if (hasKey(m[2])) note(m[2], rel(file));
}
// 5e. Keys built from a literal prefix: tk('ride.' + kind), T.tk(lang, "push.ride." + kind), tk('rp.diet.' + id) …
// Every key below the prefix counts as used. abT() is left out on purpose: outlook.* keeps its rules above and must keep
// showing keys nobody asks for. memberSelfTk(m, 'clash.busy') reads the key and the key + 'Me' (js/members.js).
for (const file of codeFiles.concat(addonClient, addonHooks)) {
  const src = read(file);
  let m;
  const rePlain = /\btk\(\s*(['"`])([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)*\.)\1\s*\+/g;
  while ((m = rePlain.exec(src))) if (m[2] !== 'outlook.') notePrefix(m[2], rel(file));
  const reRecv = /\btk\(\s*(?:[^,()]|\([^()]*\))+,\s*(['"`])([a-z][A-Za-z0-9]*(?:\.[A-Za-z0-9]+)*\.)\1\s*\+/g;
  while ((m = reRecv.exec(src))) if (m[2] !== 'outlook.') notePrefix(m[2], rel(file));
  const reSelf = /\bmemberSelfTk\(\s*(?:[^,()]|\([^()]*\))+,\s*(['"])([A-Za-z][A-Za-z0-9.]*)\1/g;
  while ((m = reSelf.exec(src))) { note(m[2], rel(file)); note(m[2] + 'Me', rel(file)); }
}
if (en) {
  const want = serverMessagesSource(en);
  for (const f of [MSG_APP, MSG_HOOK]) {
    if (!exists(f)) r.fail(rel(f), 'missing – run  node .github/scripts/i18n-keys.js format');
    else if (read(f) !== want) r.fail(rel(f), 'does not match the keys srv.* of zh.i18n.js – run  node .github/scripts/i18n-keys.js format');
  }
}
const htmlFiles = walk(path.join(ROOT, 'src'), n => n.endsWith('.html'));
const decode = s => s.replace(/&nbsp;/g, '\u00a0').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, '&');
for (const file of htmlFiles) {
  const src = read(file);
  let m;
  const reAttr = /\bdata-tk(?:-html)?="([^"]*)"/g;
  while ((m = reAttr.exec(src))) note(m[1], rel(file));
  const reList = /\bdata-tk-attr="([^"]*)"/g;
  while ((m = reList.exec(src))) m[1].split(';').forEach(p => { const k = p.slice(p.indexOf(':') + 1).trim(); if (k) note(k, rel(file)); });
  // Reference text inside simple elements with data-tk
  const reText = /<(\w+)\b[^>]*\bdata-tk="([^"]+)"[^>]*>([^<]*)<\/\1>/g;
  while ((m = reText.exec(src))) {
    const text = decode(m[3]).replace(/\s+/g, ' ').trim();
    if (!text || !en || typeof en[m[2]] !== 'string') continue;
    if (text !== en[m[2]].replace(/\s+/g, ' ').trim()) r.fail(rel(file), 'data-tk="' + m[2] + '": the text in the HTML ("' + text + '") differs from zh.i18n.js ("' + en[m[2]] + '")');
  }
}
if (en) {
  for (const [key, where] of used) if (!Object.prototype.hasOwnProperty.call(en, key)) r.fail(where, 'text key "' + key + '" is not in pb_public/i18n/zh.i18n.js');
  const unused = Object.keys(en).filter(k => !k.includes('#') && !used.has(k));
  // Rule 8: every key has to be used somewhere – an unused key is dead weight in every language file
  if (unused.length) r.fail('pb_public/i18n/zh.i18n.js', unused.length + ' key(s) not used by any code: ' + unused.slice(0, 8).join(', ') + (unused.length > 8 ? ' …' : '') + ' (remove them or use them)');
}

/* 6. js/languages.js in a simulated page */
function simulate(opts) {
  const written = [];
  const store = Object.assign({}, opts.storage || {});
  const classes = new Set();
  const listeners = {};
  const els = (opts.elements || []).map(e => ({
    attrs: Object.assign({}, e.attrs), textContent: e.text || '', innerHTML: '', nodeType: 1,
    getAttribute(n) { return Object.prototype.hasOwnProperty.call(this.attrs, n) ? this.attrs[n] : null; },
    setAttribute(n, v) { this.attrs[n] = String(v); },
  }));
  const document = {
    readyState: 'loading',
    documentElement: { lang: '', setAttribute() {}, classList: { add: c => classes.add(c), remove: c => classes.delete(c) } },
    head: { appendChild() {} },
    createElement: () => ({}),
    write: s => written.push(s),
    addEventListener: (t, fn) => { (listeners[t] = listeners[t] || []).push(fn); },
    querySelectorAll: () => els,
    nodeType: 9,
  };
  const window = {
    PINN_TEXTKERN: K,
    localStorage: { getItem: k => (k in store ? store[k] : null), setItem: (k, v) => { store[k] = String(v); } },
    sessionStorage: { getItem: () => null, setItem() {}, removeItem() {} },
    navigator: { languages: opts.device || ['en-GB'], language: (opts.device && opts.device[0]) || 'en-GB' },
    document, setTimeout: () => 0, console: { warn() {} },
    Date,
  };
  window.window = window;
  const ctx = Object.assign(window, { location: { reload() {} }, Set, Map, WeakMap, WeakSet, Object, Array, String, RegExp, JSON });
  vm.runInNewContext(read(LANGUAGES_FILE), ctx, { filename: 'languages.js', timeout: 5000 });
  const api = ctx.PINN_I18N;
  const src = written.map(w => (/src="([^"?]+)/.exec(w) || [])[1]).filter(Boolean);
  for (const s of src) {
    if (s.startsWith('i18n/') && exists(path.join(ROOT, 'pb_public', s))) vm.runInNewContext(read(path.join(ROOT, 'pb_public', s)), ctx, { filename: s });
  }
  (listeners.DOMContentLoaded || []).forEach(fn => fn());
  return { api, src, els, waiting: classes.has('pinn-i18n-wait'), ctx };
}
if (K && en && data.zh) {
  try {
    const coreData = zhCore || data.zh;
    const key = Object.keys(coreData).find(k => !k.includes('#') && typeof en[k] === 'string' && !/\{/.test(en[k]) && typeof data.zh[k] === 'string');
    const zh = simulate({ storage: { 'pinn.language': 'zh' }, elements: [{ attrs: { 'data-tk': key, 'data-tk-attr': 'title:' + key }, text: en[key] }] });
    if (zh.src[0] !== 'i18n/zh.i18n.js') r.fail('js/languages.js', 'Chinese does not load i18n/zh.i18n.js first (got ' + JSON.stringify(zh.src) + ')');
    if (zh.src.length !== 1) r.fail('js/languages.js', 'Chinese should load only its key file, got ' + JSON.stringify(zh.src));
    if (zh.ctx.tk(key) !== data.zh[key]) r.fail('js/languages.js', 'tk("' + key + '") does not return the Chinese text');
    if (zh.els[0].textContent !== data.zh[key] || zh.els[0].attrs.title !== data.zh[key]) r.fail('js/languages.js', 'data-tk / data-tk-attr not applied');
    if (zh.waiting) r.fail('js/languages.js', 'the page stays hidden after the texts are in place (Chinese)');
    if (zh.ctx.tk('no.such.key') !== 'no.such.key') r.fail('js/languages.js', 'a missing key should show the key itself');
    const packFile = fs.readdirSync(I18N_DIR).find(f => /^zh-[a-z0-9]+\.i18n\.js$/.test(f));
    if (packFile) {
      const pack = loadPack(path.join(I18N_DIR, packFile));
      const packKey = Object.keys(pack.data).find(k => !k.includes('#'));
      if (zh.ctx.PINN_I18N && typeof zh.ctx.PINN_I18N.addKeys === 'function') {
        zh.ctx.PINN_I18N.addKeys('zh', pack.data);
        if (zh.ctx.tk(packKey) !== data.zh[packKey]) r.fail('js/languages.js', 'addKeys() does not merge view pack ' + packFile);
        if (zh.ctx.tk(key) !== data.zh[key]) r.fail('js/languages.js', 'a view pack overwrote a core text (' + key + ')');
      } else r.fail('js/languages.js', 'PINN_I18N.addKeys() is missing for view packs');
    }
    const def = simulate({ elements: [{ attrs: { 'data-tk': key }, text: '' }] });
    if (def.api.current !== 'zh' || def.src[0] !== 'i18n/zh.i18n.js' || def.src.length !== 1) r.fail('js/languages.js', 'Chinese should be the default and load only i18n/zh.i18n.js (got ' + JSON.stringify(def.src) + ')');
    if (def.ctx.tk(key) !== en[key] || def.els[0].textContent !== en[key] || def.waiting) r.fail('js/languages.js', 'Chinese texts are not applied');
    const byDevice = simulate({ device: ['en-GB', 'zh-CN'] });
    if (byDevice.api.current !== 'zh' || byDevice.src[0] !== 'i18n/zh.i18n.js' || byDevice.src.length !== 1) r.fail('js/languages.js', 'a device in another language should still get Chinese (got ' + JSON.stringify(byDevice.src) + ')');
    const oldLang = simulate({ storage: { 'pinn.language': 'de' }, device: ['de-DE'] });
    if (oldLang.api.current !== 'zh' || oldLang.src[0] !== 'i18n/zh.i18n.js' || oldLang.src.length !== 1) r.fail('js/languages.js', 'a removed language should fall back to Chinese only (got ' + JSON.stringify(oldLang.src) + ')');
    if (zh.src.concat(def.src).some(s => /(^|\/)lang\//.test(s))) r.fail('js/languages.js', 'still loads an old dictionary from lang/ (removed in 1.119.3)');
    if (langs.length !== 1 || langs[0].code !== 'zh') r.fail('js/languages.js', 'PINN_LANGUAGES should offer exactly Chinese');
    const wgKey = Object.keys(data.zh).find(k => /#wg$/.test(k));
    if (wgKey) {
      const wg = simulate({ storage: { 'pinn.language': 'zh', 'pinn.livingType': 'wg' } });
      if (wg.ctx.tk(wgKey.slice(0, -3)) !== data.zh[wgKey]) r.fail('js/languages.js', 'flat share variant ' + wgKey + ' not used');
    }
  } catch (e) { r.fail('js/languages.js', 'simulation failed: ' + e.message); }
}

const keyCount = en ? Object.keys(en).filter(k => !k.includes('#')).length : 0;
r.info(Object.keys(data).length + ' language file(s), ' + keyCount + ' key(s), ' + used.size + ' used in the code');
warnings.slice(0, 20).forEach(w => console.log('  warning: ' + w));
if (warnings.length > 20) console.log('  … ' + (warnings.length - 20) + ' more warnings');
r.done();
