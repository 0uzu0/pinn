/* pinn. – shared generator for the DATA block of addons/pinn-addon.js

   Used by check-addons.js (compare / --write) and src/build.js (normal build), so adding or removing a core
   app file updates the reserved IDs in the community add-on kit without a separate manual step. */

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// Text keys of a language file (pinn.: PINN_I18N.keys, add-on: PINN_I18N.addKeys)
function loadKeys(file) {
  let out = null;
  try { vm.runInNewContext(fs.readFileSync(file, 'utf8'), { window: { PINN_I18N: { keys: (c, d) => { out = d; }, addKeys: (c, d) => { out = d; } } } }); } catch (e) { return null; }
  return out;
}

// Emoji that have a line symbol (keys of SYM_MAP in pb_public/js/symbols*.js), without the variation selector
const SYMBOL_CACHE = new Map();
function symbolKeys(root) {
  if (SYMBOL_CACHE.has(root)) return SYMBOL_CACHE.get(root);
  const keys = new Set();
  const dir = path.join(root, 'pb_public', 'js');
  fs.readdirSync(dir).filter(f => /^symbols\d*\.js$/.test(f)).forEach(f => {
    const src = fs.readFileSync(path.join(dir, f), 'utf8');
    const re = /(['"])([^'"\x00-\x7F][^'"]{0,30})\1\s*:/g;
    let m;
    while ((m = re.exec(src))) keys.add(m[2].replace(/\uFE0F/g, ''));
  });
  SYMBOL_CACHE.set(root, keys);
  return keys;
}

function kitData(root) {
  const dir = path.join(root, 'addons');
  const src = (...p) => fs.readFileSync(path.join(root, ...p), 'utf8');
  const all = (text, re) => { const out = []; let m; while ((m = re.exec(text))) out.push(m[1]); return out; };
  const uniq = a => a.filter((x, i) => x && a.indexOf(x) === i).sort();
  const addonIds = fs.readdirSync(dir).filter(n => fs.statSync(path.join(dir, n)).isDirectory()).sort();
  const coreRef = loadKeys(path.join(root, 'src', 'i18n', 'zh.i18n.js')) || {};
  const addonVocab = require(path.join(root, 'pb_hooks', 'pinn-vocab.js')).VOCAB.addon;
  const textPrefixes = uniq(Object.keys(coreRef).map(k => k.split('.')[0]));
  // IDs nobody else may take: add-ons (also the former IDs), pages, text areas and routes of pinn., texts of the add-ons
  const hooks = fs.readdirSync(path.join(root, 'pb_hooks')).filter(f => f.endsWith('.js')).map(f => src('pb_hooks', f)).join('\n');
  const pages = src('pb_public', 'js', 'state.js').split('const ALL_MENU_TABS')[1].split('];')[0];
  const addonTexts = addonIds.flatMap(id => { const d = path.join(dir, id, 'pb_public', 'i18n'); return fs.existsSync(d) ? fs.readdirSync(d).filter(f => /\.i18n\.js$|^[a-z][a-z0-9-]*\.js$/.test(f)).flatMap(f => Object.keys(loadKeys(path.join(d, f)) || {}).map(k => k.split('.')[0])) : []; });
  const coreFiles = ['js', 'css'].flatMap(d => fs.readdirSync(path.join(root, 'pb_public', d))).map(f => f.split('.')[0]);
  const reservedIds = uniq(addonIds.concat(Object.keys(addonVocab), ['pinn', 'core', 'addon', 'addons', 'business', 'settings', 'account'], textPrefixes, addonTexts, coreFiles,
    all(pages, /id: '([a-z]+)'/g), all(hooks, /\/api\/pinn\/([a-z0-9]+)/g)).filter(x => /^[a-z][a-z0-9]{1,23}$/.test(x)));
  const names = new Intl.DisplayNames(['en'], { type: 'language' });
  const languages = {};
  all(src('pb_public', 'js', 'languages.js').split('window.PINN_LANGUAGES = [')[1].split('\n];')[0], /(\{ code: '[a-z]{2}', name: '[^']*'[^\n]*)/g).filter(l => !/hidden:\s*true/.test(l)).forEach(l => {
    const m = /code: '([a-z]{2})', name: '([^']*)'/.exec(l);
    languages[m[1]] = { name: m[2], en: m[1] === 'nb' ? 'Norwegian' : names.of(m[1]) };
  });
  const forms = {}, core = require(path.join(root, 'pb_hooks', 'pinn-textcore.js'));
  Object.keys(languages).forEach(l => { forms[l] = core.forms(l); });
  const regionBlock = src('pb_public', 'js', 'region.js');
  return { languages, forms, regions: all(regionBlock, /^\s+\['([A-Z]{2})', '[a-z]{2}-[A-Z]{2}'/gm), permissions: all(src('pb_hooks', 'pinn-addons.js').split('const PERMS = [')[1].split(']')[0], /"([a-z]+)"/g),
    icons: Array.from(symbolKeys(root)), addonIds, textPrefixes, reservedIds };
}

function renderKitText(text, data) {
  const lines = Object.keys(data).map(k => '    ' + k + ': ' + JSON.stringify(data[k]) + ',');
  const block = '/* DATA-START */\n  const DATA = {\n' + lines.join('\n') + '\n  };\n  /* DATA-END */';
  return text.replace(/\/\* DATA-START \*\/[\s\S]*?\/\* DATA-END \*\//, () => block);
}

function kitFileState(root) {
  const file = path.join(root, 'addons', 'pinn-addon.js');
  const text = fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
  return { file, text, next: renderKitText(text, kitData(root)) };
}

module.exports = { loadKeys, symbolKeys, kitData, renderKitText, kitFileState };
