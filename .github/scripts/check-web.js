#!/usr/bin/env node
/* pinn. – unit tests for pure frontend functions (.github/scripts/check-web.js, since 2.9.9.1)

   Loads single files of pb_public/js/ into a sandbox (node:vm) with a tiny window/document stub and
   checks the functions that have no UI side effects. This closes a gap: the server hooks have had unit
   tests for a long time (check-hooks.js), the frontend had none – the helpers of the sync merge
   (js/merge.js), the ingredient quantities (js/recipeamounts.js) and the calendar file parser
   (js/icsparser.js) were only ever looked at by hand.

   Deliberately small stubs: a file is loaded exactly as it is, so a new top-level DOM access makes the
   test fail loudly instead of silently working on a fake page. Run:  node .github/scripts/check-web.js */

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { ROOT, reporter } = require('./common');

const r = reporter('Frontend unit tests');
let count = 0;

// numDec is a helper of another app file (js/format.js); for the test it only has to turn a number into text
function load(file, extra) {
  const ctx = Object.assign({ window: {}, console, numDec: s => String(s) }, extra || {});
  vm.createContext(ctx);
  vm.runInContext(fs.readFileSync(path.join(ROOT, 'pb_public', 'js', file), 'utf8'), ctx, { filename: file });
  return ctx;
}
function eq(label, got, want) {
  count++;
  const a = JSON.stringify(got), b = JSON.stringify(want);
  if (a !== b) r.fail(label, 'got ' + a + ', expected ' + b);
}
function ok(label, cond) {
  count++;
  if (!cond) r.fail(label, 'expected true');
}

// ---------- 1. js/merge.js – sync merge of two devices ----------
(function mergeTests() {
  let m;
  try { m = load('merge.js'); } catch (e) { r.fail('js/merge.js', 'cannot be loaded: ' + e.message); return; }
  eq('merge: identical values stay', m.pinnMergeValue({ a: 1 }, { a: 1 }, { a: 1 }), { a: 1 });
  eq('merge: local unchanged -> remote wins', m.pinnMergeValue({ a: 1 }, { a: 1 }, { a: 5 }), { a: 5 });
  eq('merge: remote unchanged -> local wins', m.pinnMergeValue({ a: 1 }, { a: 5 }, { a: 1 }), { a: 5 });
  eq('merge: same field changed on both -> own change wins', m.pinnMergeValue({ a: 1 }, { a: 2 }, { a: 3 }), { a: 2 });
  eq('merge: two different fields are combined', m.pinnMergeValue({ a: 1, b: 2 }, { a: 1, b: 9 }, { a: 5, b: 2 }), { a: 5, b: 9 });
  eq('merge: new key on one side is kept', m.pinnMergeValue({}, { x: 1 }, {}), { x: 1 });
  eq('merge: deleted on remote, unchanged locally -> stays deleted', m.pinnMergeValue({ a: 1 }, { a: 1 }, {}), {});
  eq('merge: deleted on remote, edited locally -> keeps the edit', m.pinnMergeValue({ a: 1 }, { a: 9 }, {}), { a: 9 });
  eq('merge: id list, edit beats remote delete', m.pinnMergeIdList([{ id: '1', x: 1 }], [{ id: '1', x: 2 }], []), [{ id: '1', x: 2 }]);
  eq('merge: id list, new entries from both sides are kept (remote keeps its position)',
    m.pinnMergeIdList([], [{ id: 'a', v: 1 }], [{ id: 'b', v: 2 }]).map(x => x.id).sort(), ['a', 'b']);
  eq('merge: id list, a new remote entry takes its place from the remote list',
    m.pinnMergeIdList([{ id: '1' }], [{ id: '1' }, { id: 'b' }], [{ id: '1' }, { id: 'b' }]).map(x => x.id), ['1', 'b']);
  eq('merge: id list, unchanged entry deleted on both sides is gone',
    m.pinnMergeIdList([{ id: '1' }, { id: '2' }], [{ id: '2' }], [{ id: '2' }]), [{ id: '2' }]);
})();

// ---------- 2. js/recipeamounts.js – quantities and scaling ----------
(function recipeTests() {
  const el = { textContent: '2', addEventListener() {} };
  let q;
  try { q = load('recipeamounts.js', { document: { getElementById: () => el } }); }
  catch (e) { r.fail('js/recipeamounts.js', 'cannot be loaded: ' + e.message); return; }
  const p = line => { const x = q.parseLeadingQuantity(line); return x && [x.min, x.max, x.rest]; };
  eq('recipe: "200 g Butter"', p('200 g Butter'), [200, 200, 'g Butter']);
  eq('recipe: "200-250 g Mehl" is a range', p('200-250 g Mehl'), [200, 250, 'g Mehl']);
  eq('recipe: "½ Zwiebel" unicode fraction', p('½ Zwiebel'), [0.5, 0.5, 'Zwiebel']);
  eq('recipe: "1/2 TL Salz" fraction is converted to ml', p('1/2 TL Salz'), [2.5, 2.5, 'ml Salz']);
  eq('recipe: "1/2 TL Salz" doubled keeps the written unit', q.scaleIngredientLine('1/2 TL Salz', 2), '1 TL Salz');
  eq('recipe: "2 EL Zucker" stays 2 in the original unit', q.scaleIngredientLine('2 EL Zucker', 2), '4 EL Zucker');
  eq('recipe: "200 g Butter" doubled', q.scaleIngredientLine('200 g Butter', 2), '400 g Butter');
  eq('recipe: "200-250 g Mehl" doubled', q.scaleIngredientLine('200-250 g Mehl', 2), '400-500 g Mehl');
  eq('recipe: line without quantity stays as it is', q.scaleIngredientLine('no quantity here', 2), 'no quantity here');
  eq('recipe: 1.5 is shown with one decimal', q.formatScaledNumber(1.5), '1.5');
  eq('recipe: whole numbers have no decimal', q.formatScaledNumber(2), '2');
})();

// ---------- 3. js/icsparser.js – calendar files ----------
(function icsTests() {
  let i;
  try { i = load('icsparser.js'); } catch (e) { r.fail('js/icsparser.js', 'cannot be loaded: ' + e.message); return; }
  eq('ics: all-day date', i.parseICSDateField('DTSTART;VALUE=DATE:20260105'), { date: '2026-01-05', time: null });
  eq('ics: floating time is taken as written', i.parseICSDateField('DTSTART:20260105T090000'), { date: '2026-01-05', time: '09:00' });
  // A UTC time is converted to the local zone: compute the expectation the same way in this process
  {
    const d = new Date(Date.UTC(2026, 0, 5, 9, 0, 0));
    const pad = n => String(n).padStart(2, '0');
    eq('ics: UTC time becomes local time', i.parseICSDateField('DTSTART:20260105T090000Z'),
      { date: d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()), time: pad(d.getHours()) + ':' + pad(d.getMinutes()) });
  }
  eq('ics: duration PT1H30M', i.parseICSDuration('PT1H30M'), 90);
  eq('ics: duration P1D', i.parseICSDuration('P1D'), 1440);
  eq('ics: broken duration falls back to 60', i.parseICSDuration('garbage'), 60);
  eq('ics: "01:30" -> 90 minutes', i.toMinutes('01:30'), 90);
  eq('ics: pad2', i.pad2(7), '07');
  eq('ics: add a day over the end of February', i.addDaysToDateStr('2026-02-28', 1), '2026-03-01');
  eq('ics: add a day over New Year', i.addDaysToDateStr('2026-12-31', 1), '2027-01-01');
  eq('ics: days between two dates', i.daysBetweenDateStrs('2026-12-30', '2027-01-02'), 3);
  eq('ics: parse RRULE', i.parseRRule('FREQ=WEEKLY;INTERVAL=2;COUNT=5'), { FREQ: 'WEEKLY', INTERVAL: '2', COUNT: '5' });
  eq('ics: multi-day appointment keeps the start time and fills the middle days',
    i.expandMultiDaySpan({ startDate: '2026-05-01', time: '10:00' }, 2, '12:00').map(x => [x.startDate, x.time, x.endTime, x.fullDayFiller]),
    [['2026-05-01', '10:00', '23:59', false], ['2026-05-02', '06:00', '22:00', true], ['2026-05-03', '00:00', '12:00', false]]);
  eq('ics: all-day multi-day appointment without an end time fills both days',
    i.expandMultiDaySpan({ startDate: '2026-05-01', time: null }, 1, null).map(x => [x.startDate, x.time, x.endTime, x.fullDayFiller]),
    [['2026-05-01', '06:00', '22:00', true], ['2026-05-02', '06:00', '22:00', true]]);
  // expandRecurrence only keeps occurrences inside a window of -1 to +2 years around today, so a fixed
  // start date would drop out of it as time passes. Counting starts today: 3 occurrences on 3 days.
  {
    const t = new Date();
    const p2 = n => String(n).padStart(2, '0');
    const iso = d => d.getFullYear() + '-' + p2(d.getMonth() + 1) + '-' + p2(d.getDate());
    const start = new Date(t.getFullYear(), t.getMonth(), t.getDate());
    const occ = i.expandRecurrence({ startDate: iso(start), rrule: 'FREQ=DAILY;COUNT=3' });
    eq('ics: daily rule with COUNT=3 gives 3 occurrences', occ.length, 3);
    eq('ics: daily rule with COUNT=3 gives three consecutive days', occ.map(x => x.startDate),
      [0, 1, 2].map(k => { const d = new Date(start); d.setDate(d.getDate() + k); return iso(d); }));
  }
  eq('ics: unknown FREQ returns the base appointment', i.expandRecurrence({ startDate: '2026-01-01', rrule: 'FREQ=HOURLY' }).length, 1);
})();

// ---------- 4. js/toast.js – shared short toast ----------
(function toastTests() {
  const cls = new Set(['hidden']);
  const el = { textContent: '', style: {}, classList: {
    remove(c) { cls.delete(c); }, add(c) { cls.add(c); }, contains(c) { return cls.has(c); } } };
  let timerFn = null, timerMs = 0;
  let t;
  try {
    t = load('toast.js', {
      FIN_RED: '#D94A45', document: { getElementById: () => el },
      setTimeout: (fn, ms) => { timerFn = fn; timerMs = ms; return 1; }, clearTimeout: () => {}
    });
  } catch (e) { r.fail('js/toast.js', 'cannot be loaded: ' + e.message); return; }
  ok('toast: shared handle window.PinnToast.show', typeof t.window.PinnToast === 'object' && typeof t.window.PinnToast.show === 'function');
  t.finShowToast('hello', true);
  eq('toast: text is set', el.textContent, 'hello');
  ok('toast: shown (hidden class removed)', !cls.has('hidden'));
  eq('toast: error colour', el.style.background, '#D94A45');
  eq('toast: error stays 5 s', timerMs, 5000);
  timerFn();
  ok('toast: timer hides it again', cls.has('hidden'));
  t.finShowToast('ok');
  eq('toast: normal toast has no error colour', el.style.background, '');
  eq('toast: normal toast stays 3.5 s', timerMs, 3500);
})();

// ---------- 5. js/routeparams.js – single reader/writer for address parameters (A7) ----------
(function routeTests() {
  const calls = [];
  const loc = { search: '?fund=f9&extra=1', pathname: '/', hash: '#top' };
  const win = {
    PINN_VOCAB: { dropParam(q, name) { q.delete(name); if (name === 'fund') q.delete('kasse'); } },
    location: loc,
    history: { replaceState(state, title, url) { calls.push([state, title, url]); } }
  };
  let m;
  try {
    m = load('routeparams.js', { URLSearchParams, window: win, location: loc, history: win.history,
      viewNew: v => (v === 'finanzen' ? 'finance' : v) });
  } catch (e) { r.fail('js/routeparams.js', 'cannot be loaded: ' + e.message); return; }
  const R = m.window.PinnRoute;
  ok('route: handle window.PinnRoute with query/get/view/url/clear', typeof R === 'object' &&
    ['query', 'get', 'view', 'url', 'clear'].every(k => typeof R[k] === 'function'));
  eq('route: reads a parameter', R.get('fund'), 'f9');
  eq('route: missing parameter gives the fallback', R.get('missing', 'x'), 'x');
  eq('route: registers its PINN part', win.PINN_PARTS, ['routeparams']);
  loc.search = '?view=finanzen&sub=contracts&id=c1';
  eq('route: view resolves old names (viewNew)', R.view(), 'finance');
  loc.search = '?view=Finance';
  eq('route: view is lowercase', R.view(), 'finance');
  loc.search = '?page=tasks';
  eq('route: legacy ?page= is understood as view', R.view(), 'tasks');
  loc.search = '?page=&view=calendar';
  eq('route: empty ?page= does not hide ?view=', R.view(), 'calendar');
  loc.search = '';
  eq('route: no target gives empty view', R.view(), '');
  eq('route: canonical link with all parts', R.url({ view: 'finance', sub: 'contracts', id: 'c1', other: 'x' }),
    '?view=finance&sub=contracts&id=c1');
  eq('route: canonical link with only a view', R.url({ view: 'tasks' }), '?view=tasks');
  eq('route: empty link for no parts', R.url({}), '');
  eq('route: values are URL-encoded', R.url({ id: 'a b' }), '?id=a+b');
  loc.search = '?fund=f9&extra=1';
  R.clear('fund');
  eq('route: clear removes the parameter, keeps the rest and the hash', calls[0] && calls[0][2], '/?extra=1#top');
  eq('route: clear keeps history state empty', calls[0] && calls[0][0], null);
  loc.search = '?kasse=k1&extra=1';
  R.clear('fund');
  eq('route: clear also removes the former parameter name (PINN_VOCAB)', calls[1] && calls[1][2], '/?extra=1#top');
  loc.search = '?view=finance&page=tasks&extra=1';
  R.clear(['view', 'page']);
  eq('route: clear accepts a list of parameters', calls[2] && calls[2][2], '/?extra=1#top');
  loc.search = '?view=finance&extra=1';
  R.clear();
  eq('route: clear without names removes every parameter', calls[3] && calls[3][2], '/#top');
  eq('route: query returns the current parameters', R.query().get('extra'), '1');
})();

// ---------- 6. js/pantry.js – booking purchases back into the pantry ----------
(function pantryTests() {
  const el = { addEventListener() {}, value: '', textContent: '' };
  const ctx = Object.assign({ window: {}, console, numDec: s => String(s),
    document: { getElementById: () => el, querySelectorAll: () => [] },
    wireModalOutsideClick: () => {},
    PINN_VOCAB: { value: (k, id) => id },
    // js/shopping.js cannot be loaded in the sandbox (top-level DOM wiring); this is its parser (shopping.js:698)
    parseShoppingQtyParts: q => {
      const m = String(q || '').trim().match(/^(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?\s*(.*)$/);
      if (!m) return null;
      const min = parseFloat(m[1].replace(',', '.'));
      const max = m[2] ? parseFloat(m[2].replace(',', '.')) : min;
      if (isNaN(min) || isNaN(max)) return null;
      return { min, max, unit: m[3].trim() };
    } });
  try {
    vm.createContext(ctx);
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'pb_public', 'js', 'recipeamounts.js'), 'utf8'), ctx, { filename: 'recipeamounts.js' });
    vm.runInContext(fs.readFileSync(path.join(ROOT, 'pb_public', 'js', 'pantry.js'), 'utf8'), ctx, { filename: 'pantry.js' });
  } catch (e) { r.fail('js/pantry.js', 'cannot be loaded: ' + e.message); return; }
  const parts = s => ctx.parseShoppingQtyParts(s);
  const qty = (s, unit) => { const x = ctx.pantryQtyFromShopping(parts(s), unit); return x ? x.amount : null; };
  eq('pantry: 500 g booked into a kg item', qty('500 g', 'kg'), 0.5);
  eq('pantry: 1 kg booked into a g item', qty('1 kg', 'g'), 1000);
  eq('pantry: number without a unit counts in the pantry unit', qty('2', 'kg'), 2);
  eq('pantry: 2-3 Dosen into Dose takes the upper bound', qty('2-3 Dosen', 'Dose'), 3);
  eq('pantry: 1 EL into ml', qty('1 EL', 'ml'), 15);
  eq('pantry: 2 袋 cannot go into g', qty('2 袋', 'g'), null);
  eq('pantry: 2 袋 cannot go into 个', qty('2 袋', '个'), null);
  eq('pantry: no quantity counts as 1', qty('', 'kg'), 1);
  vm.runInContext("pantryItems = [{ id: 'p1', name: '面粉', qty: 0, unit: 'kg', minQty: null, category: 'baking', location: '', stores: [], note: '', bestBefore: '', barcodes: [], updatedAt: 0 },"
    + " { id: 'p2', name: '大米', qty: 1, unit: 'kg', minQty: null, category: 'pasta_rice', location: '', stores: [], note: '', bestBefore: '', barcodes: [], updatedAt: 0 }];"
    + " shoppingItems = []; pantryCategories = []; currentView = '';", ctx);
  const r1 = ctx.bookPurchasedIntoPantry([{ id: 's1', name: '面粉', qty: '500 g' }]);
  eq('pantry: booking returns booked and skipped', r1, { booked: 1, skipped: 0 });
  eq('pantry: 0 kg + 500 g becomes 0.5 kg', vm.runInContext('pantryItems[0].qty', ctx), 0.5);
  const r2 = ctx.bookPurchasedIntoPantry([{ id: 's2', name: '燕麦奶', qty: '2 盒' }, { id: 's3', name: '大米', qty: '2 袋' }]);
  eq('pantry: new item is booked, mismatched unit is skipped', r2, { booked: 1, skipped: 1 });
  eq('pantry: unknown item is created with name, quantity and unit', vm.runInContext('pantryItems.filter(p => p.name === "燕麦奶").map(p => [p.qty, p.unit])', ctx), [[2, '盒']]);
  eq('pantry: mismatched unit leaves the stock untouched', vm.runInContext('pantryItems.find(p => p.id === "p2").qty', ctx), 1);
  eq('pantry: nothing bought gives zeros', ctx.bookPurchasedIntoPantry([]), { booked: 0, skipped: 0 });
})();

// ---------- 7. js/pantryref.js – reference storage times ----------
(function pantryRefTests() {
  const words = { 'pantry.ref.title': '参考保存时间：', 'pantry.ref.fridge': '冷藏', 'pantry.ref.freezer': '冷冻', 'pantry.ref.room': '常温',
    'pantry.ref.d': '{n} 天', 'pantry.ref.w': '{n} 周', 'pantry.ref.m': '{n} 个月', 'pantry.ref.y': '{n} 年', 'pantry.ref.generic': '（按分类估算）' };
  let m;
  try {
    m = load('pantryref.js', { document: { getElementById: () => null }, tk: (k, v) => words[k].replace('{n}', (v && v.n) || ''), escapeHtml: s => String(s) });
  } catch (e) { r.fail('js/pantryref.js', 'cannot be loaded: ' + e.message); return; }
  eq('pantry ref: 鸡蛋 is eggs, not poultry', m.pantryRefFor('鸡蛋'), { fridge: '3-5w', freezer: '', room: '' });
  eq('pantry ref: 猪里脊 is red meat', m.pantryRefFor('猪里脊').fridge, '1-3d');
  eq('pantry ref: 黄油 is butter, not oil', m.pantryRefFor('黄油'), { fridge: '1-2m', freezer: '6-9m', room: '' });
  eq('pantry ref: 酱油 is a condiment, not oil', m.pantryRefFor('酱油').room, '1-2y');
  eq('pantry ref: 牛油果 is not red meat', m.pantryRefFor('牛油果').fridge, '3-5d');
  eq('pantry ref: 玉米油 is oil, not corn', m.pantryRefFor('玉米油').room, '1-2y');
  eq('pantry ref: 玉米面 is a dry good, not corn', m.pantryRefFor('玉米面').room, '6-12m');
  eq('pantry ref: 牛奶 is milk', m.pantryRefFor('牛奶').fridge, '3-5d');
  eq('pantry ref: 菠菜 is leafy greens', m.pantryRefFor('菠菜').freezer, '8-12m');
  eq('pantry ref: unknown name has no row', m.pantryRefFor('不存在的物品xyz'), null);
  eq('pantry ref: category fallback dairy', m.pantryRefForCategory('dairy'), { fridge: '3-7d', freezer: '1-3m', room: '', generic: true });
  eq('pantry ref: category fallback other is empty', m.pantryRefForCategory('other'), null);
  eq('pantry ref: non-food category gets no hint', m.pantryRefLookup('食用油', 'household'), null);
  eq('pantry ref: unknown name falls back to the category', m.pantryRefLookup('某某牌神秘食品', 'dairy').generic, true);
  eq('pantry ref: freezer location uses the freezer column', m.pantryRefStorage('freezer'), 'freezer');
  eq('pantry ref: cellar counts as room temperature', m.pantryRefStorage('cellar'), 'room');
  eq('pantry ref: bathroom has no storage column', m.pantryRefStorage('bathroom'), null);
  eq('pantry ref: lower bound in days', [m.pantryRefDays('3-5d'), m.pantryRefDays('2-4w'), m.pantryRefDays('8-12m'), m.pantryRefDays('1-2y'), m.pantryRefDays('')], [3, 14, 240, 365, null]);
  eq('pantry ref: span of a range', m.pantryRefSpan('3-5d'), '3–5 天');
  eq('pantry ref: span of a single value', m.pantryRefSpan('1y'), '1 年');
  eq('pantry ref: hint lists fridge and freezer', m.pantryRefText({ fridge: '3-5d', freezer: '8-12m', room: '' }), '参考保存时间：冷藏 3–5 天 · 冷冻 8–12 个月');
  eq('pantry ref: category hint is marked as an estimate', m.pantryRefText({ fridge: '3-7d', freezer: '1-3m', room: '', generic: true }), '参考保存时间：（按分类估算）冷藏 3–7 天 · 冷冻 1–3 个月');
})();

// ---------- 8. js/state.js – everyday finance & pantry groups and their migration (3.0.7) ----------
(function financeCategoryTests() {
  const pv = { finCategory: { groceries: 'food', fruits: 'food', staples: 'food', snacks: 'food', drinks: 'food', dining_out: 'food', household: 'home_daily', diy: 'home_daily', drugstore: 'clothing', housing: 'fixed', subscriptions: 'telecom', education: 'learning', leisure: 'learning', gifts: 'social', insurance: 'fixed', income: 'salary' },
    pantryCategory: { fruit_veg: 'fruit', meat_fish: 'fresh', bread: 'staples', pasta_rice: 'staples', baking: 'staples', spices: 'staples', breakfast: 'staples', sweets: 'snacks', drinks: 'snacks', frozen: 'instant', toiletries: 'nonfood', household: 'nonfood' } };
  const stdMap = { 'Groceries': 'std.finCat.groceries', 'Drugstore': 'std.finCat.drugstore', 'Car & mobility': 'std.finCat.transport', 'Household & living': 'std.finCat.household', 'Eating out': 'std.finCat.diningOut', 'Housing & utilities': 'std.finCat.housing', 'Income': 'std.finCat.income', 'Fruits': 'std.pantryCat.fruit', 'Fruit & vegetables': 'std.pantryCat.fruitVeg', 'Milk & cheese': 'std.pantryCat.dairy', 'Meat & fish': 'std.pantryCat.meatFish', 'Pasta, rice & co.': 'std.pantryCat.pastaRice', 'Baking': 'std.pantryCat.baking', 'Breakfast': 'std.recipeCat.breakfast', 'Frozen': 'std.pantryCat.frozen', 'Canned food': 'std.pantryCat.canned', 'Drugstore & hygiene': 'std.pantryCat.toiletries', 'Household & cleaning': 'std.pantryCat.household' };
  let c;
  try { c = load('state.js', { PINN_VOCAB: { value: (k, id) => (pv[k] && pv[k][id]) || id }, stdNameKey: n => stdMap[n] || '' }); } catch (e) { r.fail('js/state.js', 'cannot be loaded: ' + e.message); return; }
  const ev = expr => vm.runInContext(expr, c);
  const ids = ev('FIN_DEFAULT_CATEGORIES.map(x => x.id)');
  eq('fin categories: everyday order – expense groups, income groups, "other" last', ids,
    ['food', 'home_daily', 'transport', 'telecom', 'clothing', 'health', 'learning', 'social', 'fixed', 'savings', 'children', 'salary', 'subsidy', 'investment_income', 'other_income', 'other']);
  eq('fin categories: income categories carry income: true', ev('FIN_DEFAULT_CATEGORIES.filter(x => x.income).map(x => x.id)'), ['salary', 'subsidy', 'investment_income', 'other_income']);
  eq('fin categories: "other" stays last', ids[ids.length - 1], 'other');
  eq('fin categories: untouched old default names (known standard names) move to the new group default, symbols stay',
    ev("finUpgradeCategoryDefaults([{ id: 'food', label: 'Groceries', icon: '🛒' }, { id: 'clothing', label: 'Drugstore', icon: '🧴' }, { id: 'transport', label: 'Car & mobility', icon: '🚗' }, { id: 'home_daily', label: 'Household & living', icon: '🧺' }, { id: 'food', label: 'Eating out', icon: '🍜' }, { id: 'fixed', label: 'Housing & utilities', icon: '🏠' }, { id: 'salary', label: 'Income', icon: '💰' }]).map(x => [x.label, x.icon])"),
    [['Food & dining', '🛒'], ['Clothing & beauty', '🧴'], ['Transport', '🚗'], ['Home & daily', '🧺'], ['Food & dining', '🍜'], ['Fixed costs', '🏠'], ['Salary', '💰']]);
  eq('fin categories: own names stay untouched',
    ev("finUpgradeCategoryDefaults([{ id: 'home_daily', label: '装修', icon: '🔨' }, { id: 'food', label: 'Ferien', icon: '🛒' }]).map(x => [x.label, x.icon])"),
    [['装修', '🔨'], ['Ferien', '🛒']]);
  eq('fin categories: order puts standard categories first, own ones after them, "Other" last',
    ev("finCategoriesInOrder([{ id: 'other' }, { id: 'k1', label: '宠物' }, { id: 'food' }, { id: 'k2', label: '咖啡' }, { id: 'other_income', income: true }, { id: 'health' }]).map(x => x.id)"),
    ['food', 'health', 'other_income', 'k1', 'k2', 'other']);
  eq('fin categories: store suggestions use the everyday groups',
    ev("['fruits', 'bakery', 'drinks_market', 'miniso', 'ikea', 'sam', 'watsons', 'pharmacy'].map(k => FIN_STORE_CATEGORY[k])"),
    ['food', 'food', 'food', 'home_daily', 'home_daily', 'food', 'clothing', 'health']);
  eq('fin categories: contracts book electricity, gas and housing under fixed costs',
    ev("VT_DEFAULT_CATEGORIES.filter(x => x.id === 'energy' || x.id === 'housing').map(x => x.finCat)"), ['fixed', 'fixed']);
  eq('fin categories: income group carries income flags, default income category is salary',
    ev("[FIN_INCOME_CATEGORY, FIN_DEFAULT_CATEGORIES.filter(x => x.income).map(x => x.id), FIN_DEFAULT_CATEGORIES[0].income === undefined]"),
    ['salary', ['salary', 'subsidy', 'investment_income', 'other_income'], true]);
  eq('pantry categories: nine everyday groups and Other',
    ev('PANTRY_DEFAULT_CATEGORIES.map(x => x.id)'), ['fresh', 'dairy', 'veg', 'fruit', 'staples', 'instant', 'snacks', 'canned', 'nonfood', 'other']);
  eq('pantry categories: stored old IDs merge into their group, untouched default names move, missing groups are added, custom ones stay',
    ev("normalizePantryCategories([{ id: 'meat_fish', label: 'Meat & fish', icon: '🥩' }, { id: 'household', label: 'Household & cleaning', icon: '🧽' }, { id: 'baking', label: 'Baking', icon: '🧁' }, { id: 'canned', label: 'Canned food', icon: '🥫' }, { id: 'k1', label: '宠物', icon: '🐾' }]).map(x => [x.id, x.label, x.icon])"),
    [['fresh', 'Fresh meat & eggs', '🥩'], ['dairy', 'Dairy & soy', '🥛'], ['veg', 'Vegetables', '🥬'], ['fruit', 'Fruits', '🍎'], ['staples', 'Grains, oil & seasoning', '🧁'], ['instant', 'Frozen & instant food', '🧊'], ['snacks', 'Snacks & drinks', '🍿'], ['canned', 'Canned & pickled food', '🥫'], ['nonfood', 'Non-food & other', '🧽'], ['k1', '宠物', '🐾'], ['other', 'Other', '📦']]);
  eq('pantry categories: merged old groups upgrade standard names, custom names stay, symbols are kept',
    ev("normalizePantryCategories([{ id: 'fruit_veg', label: 'Fruit & vegetables', icon: '🥕' }, { id: 'dairy', label: '牛奶与奶酪', icon: '🧀' }, { id: 'pasta_rice', label: 'Pasta, rice & co.', icon: '🍝' }, { id: 'frozen', label: '冷冻', icon: '🧊' }, { id: 'toiletries', label: 'Drugstore & hygiene', icon: '🧴' }, { id: 'custom', label: '烘焙', icon: '🍞' }]).filter(x => ['fruit', 'dairy', 'staples', 'instant', 'nonfood', 'custom'].includes(x.id)).map(x => [x.id, x.label, x.icon])"),
    [['dairy', '牛奶与奶酪', '🧀'], ['fruit', 'Fruits', '🥕'], ['staples', 'Grains, oil & seasoning', '🍝'], ['instant', '冷冻', '🧊'], ['nonfood', 'Non-food & other', '🧴'], ['custom', '烘焙', '🍞']]);
})();

r.info(count + ' assertions in 8 frontend files');
r.done();
