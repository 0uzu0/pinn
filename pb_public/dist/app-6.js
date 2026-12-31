/* js/pantry2.js */




function pantryIsoValid(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function pantryDaysUntil(iso) {
if (!pantryIsoValid(iso)) return null;
const [y, m, d] = iso.split('-').map(Number);
const now = new Date();
const a = new Date(y, m - 1, d);
const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
return Math.round((a - b) / 86400000);
}
function pantryExpiryDays(p) {
if (!p || !pantryIsoValid(p.bestBefore) || (pantryNum(p.qty) || 0) <= 0) return null;
return pantryDaysUntil(p.bestBefore);
}
function pantryIsExpiring(p) { const d = pantryExpiryDays(p); return d !== null && d <= pantrySettings.mhdDays; }
function pantryExpiryLabel(d) {
if (d === null) return '';
if (d < -1) return tk('pantry.exp.since', { n: -d });
if (d === -1) return tk('pantry.exp.sinceYesterday');
if (d === 0) return tk('pantry.exp.today');
if (d === 1) return tk('pantry.exp.tomorrow');
return tk('pantry.exp.left', { n: d });
}
function pantryShortDate(iso) {
if (!pantryIsoValid(iso)) return '';
const [y, m, d] = iso.split('-').map(Number);
return new Date(y, m - 1, d).toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' });
}
function pantryExpiryPillHtml(p) {
const d = pantryExpiryDays(p);
if (d === null || d > pantrySettings.mhdDays) return '';
const cls = d < 0 ? 'pantry-exp-bad' : 'pantry-exp-soon';
return `<span class="pantry-exp-pill ${cls} shrink-0">⏳ ${escapeHtml(pantryExpiryLabel(d))}</span>`;
}

function pantryMergeBestBefore(p, iso) {
if (!pantryIsoValid(iso)) return (pantryNum(p.qty) || 0) > 0 ? (p.bestBefore || '') : '';
if ((pantryNum(p.qty) || 0) <= 0 || !pantryIsoValid(p.bestBefore)) return iso;
return iso < p.bestBefore ? iso : p.bestBefore;
}

let pantryCheckTimer = 0;
function pantryScheduleExpiryCheck() {
if (!pantryItems.some(pantryIsExpiring)) return;
clearTimeout(pantryCheckTimer);
pantryCheckTimer = setTimeout(() => {
if (!navigator.onLine || (typeof isCurrentUserGuest === 'function' && isCurrentUserGuest())) return;
apiFetch('/api/pinn/pantry/check', { method: 'POST' }).catch(() => {   });
}, 6000);
}
 
const PCOOK_UNITS = new Set(['g', 'gr', 'gramm', 'kg', 'kilo', 'mg', 'ml', 'l', 'liter', 'cl', 'dl', 'el', 'tl', 'msp', 'messerspitze', 'messerspitzen', 'prise', 'prisen', 'pck', 'p\u00e4ckchen', 'packung', 'packungen', 'pkg', 'dose', 'dosen', 'glas', 'gl\u00e4ser', 'becher', 'bund', 'st\u00fcck', 'stk', 'st', 'zehe', 'zehen', 'scheibe', 'scheiben', 'tasse', 'tassen', 'tropfen', 'handvoll', 'zweig', 'zweige', 'stiel', 'stiele', 'blatt', 'bl\u00e4tter', 'w\u00fcrfel', 'beutel', 'flasche', 'flaschen', 'kopf', 'k\u00f6pfe', 'stange', 'stangen', 'knolle', 'knollen', 't\u00fcte', 't\u00fcten', 'schuss', 'spritzer', 'cup', 'cups', 'tbsp', 'tsp', 'oz', 'lb', 'can', 'cans', 'pinch', 'clove', 'cloves']);
const PCOOK_STOP = new Set(['frisch', 'frische', 'frischer', 'frisches', 'gross', 'grosse', 'grosser', 'grosses', 'klein', 'kleine', 'kleiner', 'kleines', 'mittelgross', 'mittelgrosse', 'gehackt', 'gehackte', 'gehackter', 'gerieben', 'geriebene', 'geriebener', 'gewurfelt', 'gewurfelte', 'weich', 'weiche', 'kalt', 'kalte', 'kaltes', 'warm', 'warme', 'reif', 'reife', 'fein', 'feine', 'grob', 'grobe', 'getrocknet', 'getrocknete', 'gemahlen', 'gemahlene', 'geschalt', 'geschalte', 'zimmerwarm', 'zimmerwarme', 'etwas', 'evtl', 'und', 'oder', 'mit', 'vom', 'von', 'der', 'die', 'das', 'den', 'fur', 'zum', 'zur', 'nach', 'belieben', 'bio', 'tiefgekuhlt', 'tiefgekuhlte', 'ca', 'circa', 'gut', 'nicht', 'ohne', 'aus', 'dem', 'ein', 'eine', 'einer', 'fresh', 'large', 'small', 'chopped']);
const PCOOK_BASICS = new Set(['salz', 'pfeffer', 'wasser', 'leitungswasser', 'eiswurfel', 'salt', 'pepper', 'water']);

const PCOOK_CJK_BASICS = new Set(['\u76d0', '\u98df\u76d0', '\u6d77\u76d0', '\u767d\u7cd6', '\u7cd6', '\u7ec6\u7802\u7cd6', '\u767d\u7802\u7cd6', '\u51b0\u7cd6', '\u7ea2\u7cd6', '\u9171\u6cb9', '\u751f\u62bd', '\u8001\u62bd', '\u918b', '\u9999\u918b', '\u9648\u918b', '\u7c73\u918b', '\u767d\u918b', '\u6599\u9152', '\u9ec4\u9152', '\u8764\u6cb9', '\u98df\u7528\u6cb9', '\u6cb9', '\u690d\u7269\u6cb9', '\u83dc\u7c7d\u6cb9', '\u82b1\u751f\u6cb9', '\u7389\u7c73\u6cb9', '\u8272\u62c9\u6cb9', '\u9999\u6cb9', '\u829d\u9ebb\u6cb9', '\u9ebb\u6cb9', '\u6a44\u6984\u6cb9', '\u6c34', '\u6e05\u6c34', '\u6e29\u6c34', '\u5f00\u6c34', '\u996e\u7528\u6c34', '\u59dc', '\u751f\u59dc', '\u59dc\u7247', '\u8471', '\u5c0f\u8471', '\u8471\u82b1', '\u849c', '\u5927\u849c', '\u849c\u672b', '\u849c\u74e3', '\u80e1\u6912\u7c89', '\u767d\u80e1\u6912\u7c89', '\u9ed1\u80e1\u6912\u7c89', '\u82b1\u6912', '\u82b1\u6912\u7c89', '\u4e94\u9999\u7c89', '\u9e21\u7cbe', '\u5473\u7cbe', '\u9e21\u7c89', '\u6dc0\u7c89', '\u751f\u7c89', '\u7389\u7c73\u6dc0\u7c89', '\u5c0f\u82cf\u6253', '\u6ce1\u6253\u7c89']);
const PCOOK_CJK_TEST = /[\u3400-\u9fff]/;
const PCOOK_FORMS = ['zeh', 'zehe', 'zehen', 'wurfel', 'scheib', 'scheibe', 'scheiben', 'streifen', 'stuck', 'stucke', 'blatt', 'blatter', 'knoll', 'knolle'];
const PCOOK_SYN = { ei: 'eier' };
const PCOOK_OPTIONAL = /nach belieben|optional|zum garnieren|zum bestreuen|zum servieren|zum anbraten|zum braten|evtl\.?|n\. ?b\.|\u53ef\u9009|\u53ef\u4e0d\u653e|\u53ef\u7701\u7565|\u88c5\u9970\u7528|\u70b9\u7f00/i;
let pcookOnlyExpiring = false;
let pcookOnlyFav = false;
let pcookOnlyQuick = false; 
let pcookShowAll = false;
let pcookResults = [];
function pcookStem(w) {
if (PCOOK_SYN[w]) return PCOOK_SYN[w];
for (const suf of ['ern', 'en', 'er', 'n', 'e', 's']) {
if (w.endsWith(suf) && w.length - suf.length >= 3) return w.slice(0, -suf.length);
}
return w;
}
function pcookWords(text) {

return gsNorm(text).replace(/[^a-z0-9\u3400-\u9fff ]+/g, ' ').split(/\s+/)
.filter(w => (w.length >= 2 || PCOOK_CJK_TEST.test(w)) && w.length <= 24 && !PCOOK_STOP.has(w) && !/\d/.test(w))
.map(w => PCOOK_CJK_TEST.test(w) ? w : pcookStem(w));
}
function pcookWordMatch(a, b) {
if (a === b) return true;
if (PCOOK_CJK_TEST.test(a) || PCOOK_CJK_TEST.test(b)) {
return a.length >= 2 && b.length >= 2 && (a.indexOf(b) !== -1 || b.indexOf(a) !== -1);
}
const short = a.length <= b.length ? a : b, long = a.length <= b.length ? b : a;
if (short.length < 4) return false;
if (long.endsWith(short)) return true; 
if (long.startsWith(short) && PCOOK_FORMS.includes(long.slice(short.length))) return true; 
return false;
}

const pcookLineCache = new Map();
const pcookUnitDimCache = new Map();
const PCOOK_CJK_UNITS = { '\u514b': ['g', 1], '\u5343\u514b': ['g', 1000], '\u516c\u65a4': ['g', 1000], '\u6beb\u5347': ['ml', 1], '\u5347': ['ml', 1000], '\u516c\u5347': ['ml', 1000] };
function pcookParseLine(line) {
const raw = String(line || '').trim();
if (!raw || isLikelyGroupHeader(raw)) return null;
if (pcookLineCache.has(raw)) return pcookLineCache.get(raw);
const optional = PCOOK_OPTIONAL.test(raw);
let s = raw, qty = null, unit = '';
const q = parseLeadingQuantity(raw);
if (q) { s = q.rest; qty = q.max; }
const ru = typeof recipeUnitAt === 'function' ? recipeUnitAt(s) : null;
const um = ru ? null : s.match(/^([A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]+)\.?(?:\s+|$)/);
if (ru) { unit = ru.unit; s = s.slice(ru.len).replace(RECIPE_UNIT_OF, ''); }
else if (um && PCOOK_UNITS.has(um[1].toLowerCase())) { unit = um[1].toLowerCase(); s = s.slice(um[0].length); }

s = s.split(/[\uff08(\u3010\[;,\uff1b]| oder | or | \u6216\u8005 | \u6216\s|– | - /)[0]
.replace(/(\u5c11\u8bb8|\u9002\u91cf|\u914c\u60c5|\u6309\u9700|\u82e5\u5e72|\u5927\u7ea6|\u7ea6|\u5c11\u91cf|\u8803\u88c5\u9970)+$/u, '')
.replace(/\s+/g, ' ').trim();
if (!s) return null;
const words = pcookWords(s);
const allWords = gsNorm(raw).replace(/[^a-z ]+/g, ' ').split(/\s+/).filter(w => w && !PCOOK_STOP.has(w) && !PCOOK_UNITS.has(w));
const compactCore = s.toLowerCase().replace(/\s+/g, '');
const basic = (!!allWords.length && allWords.every(w => PCOOK_BASICS.has(w))) || PCOOK_CJK_BASICS.has(compactCore);
const parsed = { raw, core: s, words, qty, unit, optional, basic };
if (pcookLineCache.size > 4000) pcookLineCache.clear();
pcookLineCache.set(raw, parsed);
return parsed;
}
function pcookUnitDim(u) {
const key = String(u || '').trim();
if (pcookUnitDimCache.has(key)) return pcookUnitDimCache.get(key);
const low = key.toLowerCase().replace(/\.$/, '');
let out = null;
if (PCOOK_CJK_UNITS[low]) out = PCOOK_CJK_UNITS[low];
else if (low === 'g' || low === 'gr' || low === 'gramm') out = ['g', 1];
else if (low === 'kg' || low === 'kilo') out = ['g', 1000];
else if (low === 'ml') out = ['ml', 1];
else if (low === 'l' || low === 'liter') out = ['ml', 1000];
else if (low === 'cl') out = ['ml', 10];
else if (low === 'mg') out = ['g', 0.001];
else if (low === 'pc') out = ['stk', 1];
else if (low === 'dl') out = ['ml', 100];
else if (!low || low === 'st\u00fcck' || low === 'stk' || low === 'st') out = ['stk', 1];
if (pcookUnitDimCache.size < 500) pcookUnitDimCache.set(key, out);
return out;
}

function pcookFindPantry(words, avail, byWordMin) {
if (!words.length) return null;
if (byWordMin) {
let best = avail.length;
for (let i = 0; i < words.length; i++) {
const idx = byWordMin.get(words[i]);
if (idx !== undefined && idx < best) best = idx;
}
if (best < avail.length) return { p: avail[best].p, exact: true };
} else {
const ex = avail.find(a => words.some(w => a.words.includes(w)));
if (ex) return { p: ex.p, exact: true };
}
const longWords = words.filter(w => w.length >= 4 || (PCOOK_CJK_TEST.test(w) && w.length >= 2));
if (!longWords.length) return null;
const part = avail.find(a => longWords.some(w => a.words.some(pw => pcookWordMatch(w, pw))));
return part ? { p: part.p, exact: false } : null;
}
const PCOOK_QUICK_MIN = 30;
function pcookCompute() {

const avail = [];
const byWordMin = new Map();
pantryItems.forEach(p => {
const qtyNum = pantryNum(p.qty) || 0;
if (qtyNum <= 0) return;
const expDays = pantryExpiryDays(p);
avail.push({ p, words: pcookWords(p.name), qtyNum, unitDim: pcookUnitDim(p.unit), expDays, isExp: expDays !== null && expDays <= pantrySettings.mhdDays });
});
avail.forEach((a, idx) => {
for (let i = 0; i < a.words.length; i++) {
const w = a.words[i];
if (!byWordMin.has(w)) byWordMin.set(w, idx);
}
});
const byEntry = new Map(avail.map(a => [a.p, a]));
const matchMemo = new Map();
const matchFor = (words) => {
const key = words.join('|');
if (matchMemo.has(key)) return matchMemo.get(key);
const hit = pcookFindPantry(words, avail, byWordMin);
matchMemo.set(key, hit);
return hit;
};
const out = [];
const todayIso = isoDate(new Date());
const plannedIds = typeof plannedRecipeIdsThisWeek === 'function' ? plannedRecipeIdsThisWeek() : null;

const cooked = {};
mealPlan.forEach(m => { if (m && m.cooked && m.recipeId && m.date && m.date <= todayIso && (!cooked[String(m.recipeId)] || m.date > cooked[String(m.recipeId)])) cooked[String(m.recipeId)] = m.date; });
recipes.forEach(r => {
const lines = (r.ingredients || []).map(pcookParseLine).filter(Boolean);
const counted = lines.filter(l => !l.optional && !l.basic);
if (!counted.length) return;
const have = [], short = [], missing = [], expiring = [];
counted.forEach(l => {
const hit = matchFor(l.words);
if (!hit) { missing.push(l); return; }
const p = hit.p;
const info = byEntry.get(p);
if (info && info.isExp && !expiring.includes(p)) expiring.push(p);
const du = l.qty !== null ? pcookUnitDim(l.unit) : null;
const pu = info ? info.unitDim : pcookUnitDim(p.unit);

if (du && pu && du[0] === pu[0] && (du[0] !== 'stk' || hit.exact)) {
const need = l.qty * du[1];
const got = (info ? info.qtyNum : (pantryNum(p.qty) || 0)) * pu[1];
if (got + 1e-9 < need) { short.push({ line: l, p }); return; }
}
have.push({ line: l, p });
});
const urgency = expiring.length ? Math.min(...expiring.map(p => byEntry.get(p).expDays)) : null;
const lastCooked = cooked[String(r.id)] || '';
const sinceCooked = lastCooked ? Math.max(0, pantryDaysUntil(lastCooked) - pantryDaysUntil(todayIso)) : null;
const minutes = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
out.push({
r, total: counted.length, have, short, missing, expiring, fav: isRecipeFavorite(String(r.id)),
urgency, sinceCooked, planned: plannedIds ? plannedIds.has(String(r.id)) : isPlannedThisWeek(r.id), quick: minutes > 0 && minutes <= PCOOK_QUICK_MIN,
});
});


const lacks = x => x.missing.length + x.short.length;
const recent = x => x.sinceCooked !== null && x.sinceCooked <= 7 ? 2 : (x.sinceCooked !== null && x.sinceCooked <= 14 ? 1 : 0);
const coll = new Intl.Collator(typeof sysLocale === 'function' ? sysLocale() : 'zh-CN', { sensitivity: 'base' });
out.sort((a, b) => lacks(a) - lacks(b)
|| (a.urgency === null ? 999 : a.urgency) - (b.urgency === null ? 999 : b.urgency)
|| (a.planned ? 1 : 0) - (b.planned ? 1 : 0)
|| recent(a) - recent(b)
|| (b.fav ? 1 : 0) - (a.fav ? 1 : 0)
|| (b.quick ? 1 : 0) - (a.quick ? 1 : 0)
|| b.have.length / b.total - a.have.length / a.total
|| coll.compare(String(a.r.title || ''), String(b.r.title || '')));
return out;
}
function pcookTimeText(r) {
const t = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
return t > 0 ? '⏱ ' + tk('recipe.minutes', { n: t }) : '';
}
function pcookCardHtml(x, idx) {
const r = x.r;
const ok = x.have.length;
const pct = Math.round(ok / x.total * 100);
const lack = [...x.missing.map(l => ({ t: l.core, cls: 'pcook-miss' })), ...x.short.map(s => ({ t: s.line.core, cls: 'pcook-short' }))];
const meta = [tk('pantry.cook.have', { n: ok, total: x.total }), pcookTimeText(r),
x.planned ? '📅 ' + tk('recipe.plannedThisWeek') : '',
x.sinceCooked !== null && x.sinceCooked <= 14 ? tk('pantry.cook.cookedDaysAgo', { n: x.sinceCooked }) : '',
].filter(Boolean).join(' · ');
return `
    <div class="pcook-card" data-idx="${idx}">
      <div class="flex items-start gap-3">
        <div class="pcook-ring shrink-0" style="--p:${pct}"><span>${ok}/${x.total}</span></div>
        <div class="flex-1 min-w-0">
          <div class="font-medium text-sm leading-snug">${x.fav ? '❤️ ' : ''}${escapeHtml(r.title || tk('recipe.untitled'))}</div>
          <div class="text-[11px] text-ink/50 mt-0.5">${escapeHtml(meta)}</div>
          ${x.expiring.length ? `<div class="pcook-exp mt-1">⏳ ${escapeHtml(tk('pantry.cook.usesUp'))} ${escapeHtml(x.expiring.map(p => p.name).join(', '))}</div>` : ''}
          ${lack.length ? `<div class="flex flex-wrap gap-1 mt-1.5">${lack.map(l => `<span class="pcook-chip ${l.cls}">${escapeHtml(l.t)}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="flex flex-wrap gap-2 mt-2.5 justify-end">
        <button type="button" data-pc="open" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:border-pine hover:text-pine">${escapeHtml(tk('pantry.cook.view'))}</button>
        <button type="button" data-pc="plan" class="pcook-act px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:border-pine hover:text-pine">${escapeHtml(tk('pantry.cook.plan'))}</button>
        ${lack.length ? '<button type="button" data-pc="shop" class="pcook-act px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium">' + escapeHtml(tk('pantry.cook.missing')) + '</button>' : ''}
      </div>
      <div class="pcook-shop hidden mt-2.5"></div>
    </div>`;
}
function openPantryCook(opts = {}) {
pcookOnlyExpiring = !!opts.expiring;
pcookOnlyFav = false;
pcookOnlyQuick = false;
pcookShowAll = false;
renderPantryCook();
document.getElementById('pantryCookModal').classList.remove('hidden');
}
function closePantryCook() { document.getElementById('pantryCookModal').classList.add('hidden'); }
function renderPantryCook() {
const list = document.getElementById('pantryCookList');
const sub = document.getElementById('pantryCookSub');
document.getElementById('pantryCookExpOnly').classList.toggle('active', pcookOnlyExpiring);
document.getElementById('pantryCookFavOnly').classList.toggle('active', pcookOnlyFav);
document.getElementById('pantryCookQuickOnly').classList.toggle('active', pcookOnlyQuick);
const stock = pantryItems.filter(p => (pantryNum(p.qty) || 0) > 0).length;
if (!recipes.length) {
sub.textContent = '';
list.innerHTML = '<p class="text-sm text-ink/45 italic text-center py-6">' + escapeHtml(tk('pantry.cook.noRecipes')) + '</p>';
return;
}
if (!stock) {
sub.textContent = '';
list.innerHTML = '<p class="text-sm text-ink/45 italic text-center py-6">' + escapeHtml(tk('pantry.cook.noStock')) + '</p>';
return;
}
pcookResults = pcookCompute();
let rows = pcookResults;
if (pcookOnlyExpiring) rows = rows.filter(x => x.expiring.length);
if (pcookOnlyFav) rows = rows.filter(x => x.fav);
if (pcookOnlyQuick) rows = rows.filter(x => x.quick);
sub.textContent = tk('pantry.cook.stock', { n: stock }) + ' · ' + tk('pantry.cook.checked', { n: pcookResults.length });
if (!rows.length) {
list.innerHTML = `<p class="text-sm text-ink/45 italic text-center py-6">${escapeHtml(pcookOnlyExpiring ? tk('pantry.cook.noneExpiring') : tk('pantry.cook.noneMatch'))}</p>`;
return;
}


const urgent = !pcookOnlyExpiring && !pcookOnlyFav && !pcookOnlyQuick
? rows.filter(x => x.expiring.length && x.missing.length + x.short.length <= 2)
.sort((a, b) => a.urgency - b.urgency || (a.missing.length + a.short.length) - (b.missing.length + b.short.length)).slice(0, 3)
: [];
const rest0 = rows.filter(x => !urgent.includes(x));
const all = rest0.filter(x => !x.missing.length && !x.short.length);
const near = rest0.filter(x => (x.missing.length || x.short.length) && x.missing.length + x.short.length <= 2);
const rest = rest0.filter(x => x.missing.length + x.short.length > 2);
const sec = (title, items) => items.length ? `
    <div>
      <h4 class="text-xs uppercase tracking-wide text-ink/40 mb-2">${escapeHtml(title)} <span class="normal-case tracking-normal text-ink/30">· ${items.length}</span></h4>
      <div class="flex flex-col gap-2">${items.map(x => pcookCardHtml(x, pcookResults.indexOf(x))).join('')}</div>
    </div>` : '';
let html = sec(tk('pantry.cook.useFirst'), urgent) + sec(tk('pantry.cook.allThere'), all) + sec(tk('pantry.cook.nearly'), near);
if (rest.length) {
html += pcookShowAll || (!all.length && !near.length && !urgent.length)
? sec(tk('pantry.cook.more'), rest.slice(0, 30))
: `<button type="button" id="pcookMoreBtn" class="self-center px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine">${escapeHtml(tk('pantry.cook.showMore', { n: rest.length }))}</button>`;
}
list.innerHTML = html;
const more = document.getElementById('pcookMoreBtn');
if (more) more.addEventListener('click', () => { pcookShowAll = true; renderPantryCook(); });
list.querySelectorAll('.pcook-card').forEach(card => {
const x = pcookResults[Number(card.dataset.idx)];
if (!x) return;
card.querySelectorAll('[data-pc]').forEach(b => b.addEventListener('click', () => pcookAction(b.dataset.pc, x, card)));
});
}



function renderRecipeCookSlider() {
const wrap = document.getElementById('recipeCookSliderWrap');
const slider = document.getElementById('recipeCookSlider');
if (!wrap || !slider) return;
if (currentView !== 'recipes' || recipeListSource !== 'own' || recipeIsFiltered() || !recipes.length
|| !pantryItems.some(p => (pantryNum(p.qty) || 0) > 0)) {
wrap.classList.add('hidden');
return;
}
const lacks = x => x.missing.length + x.short.length;
const best = pcookCompute().filter(x => lacks(x) <= 2 && x.have.length > 0);

const items = [...best.filter(x => x.expiring.length), ...best.filter(x => !x.expiring.length)].slice(0, 8);
if (!items.length) {
wrap.classList.add('hidden');
slider.innerHTML = '';
return;
}
wrap.classList.remove('hidden');
const edgeSpacer = `<div class="shrink-0" style="width:${WEEK_SLIDER_PEEK_PX}px" aria-hidden="true"></div>`;
slider.innerHTML = edgeSpacer + items.map((x, i) => {
const r = x.r;
const lack = [...x.missing.map(l => l.core), ...x.short.map(s => s.line.core)];
const status = lack.length
? `<span class="pcook-chip pcook-miss">${escapeHtml(tk('pantry.cook.lacks', { name: lack.slice(0, 2).join(', ') }))}</span>`
: `<span class="pcook-ok">${escapeHtml(tk('pantry.cook.allThere'))}</span>`;
return `
      <button type="button" class="fav-slider-card shrink-0 w-32 text-left rounded-xl border border-ink/10 bg-white p-2" data-index="${i}" style="scroll-snap-align: start;">
        <div class="recipe-thumb w-full aspect-square rounded-lg overflow-hidden bg-ink/5">${r.image ? `<img src="${recipeImageSrc(r.image, true, r.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt="" data-pinn-rm-on-error${recipeImgStyleAttr(r)} />` : '<div class="w-full h-full grid place-items-center text-2xl opacity-30">🍽️</div>'}</div>
        <div class="font-head text-sm font-bold mt-1.5 line-clamp-2 leading-tight min-h-[2.25rem]">${escapeHtml(r.title)}</div>
        <div class="text-[11px] mt-0.5 min-h-[1rem]">${status}</div>
        ${x.expiring.length ? `<div class="pcook-exp mt-0.5">⏳ ${escapeHtml(tk('pantry.cook.usesUp'))}</div>` : ''}
      </button>`;
}).join('') + edgeSpacer;
slider.querySelectorAll('.fav-slider-card').forEach(btn => {
btn.addEventListener('click', () => {
const x = items[Number(btn.dataset.index)];
if (x) openRecipeDetailPage(x.r.id);
});
});
}
function pcookAction(act, x, card) {
if (act === 'open') {
closePantryCook();
setView('recipes');
openRecipeDetailPage(x.r.id);
return;
}
if (act === 'plan') {
closePantryCook();
const hour = new Date().getHours();
openMealModal(isoDate(new Date()), hour < 10 ? 'breakfast' : hour < 14 ? 'lunch' : 'dinner', x.r.id);
return;
}
if (act === 'shop') {
const box = card.querySelector('.pcook-shop');
if (!box.classList.contains('hidden')) { box.classList.add('hidden'); return; }
const hideMeal = typeof shoppingMealListHidden === 'function' && shoppingMealListHidden();
const lists = allShoppingLists().filter(sl => !(hideMeal && sl.id === SHOPPING_MEAL_LIST_ID));
const mainShop = shoppingMainShopId();
box.innerHTML = `<div class="text-[11px] text-ink/50 mb-1.5">${escapeHtml(tk('lists.shop.title'))}</div><div class="ls-shop-grid">${lists.map(sl => `<button type="button" class="ls-shop-btn${sl.id === mainShop ? ' border-pine' : ''}" data-sl="${escapeHtml(sl.id)}">${shoppingListLogoHtml(sl, 28)}<span>${escapeHtml(sl.name || tk('shop.shareTitle'))}${sl.id === mainShop ? ' ⭐' : ''}</span></button>`).join('') || '<p class="text-sm text-ink/40">' + escapeHtml(tk('lists.shop.none')) + '</p>'}</div>`;
box.classList.remove('hidden');
box.querySelectorAll('[data-sl]').forEach(b => b.addEventListener('click', () => pcookToShopping(x, b.dataset.sl)));
}
}
function pcookToShopping(x, listId) {
const target = listId === SHOPPING_MEAL_LIST_ID ? '' : listId;
const lines = [...x.missing, ...x.short.map(s => s.line)];
let added = 0;
lines.forEach(l => {
const name = l.core.charAt(0).toUpperCase() + l.core.slice(1);
const exists = shoppingItems.some(it => !it.done && (it.listId || '') === target && normalizeForGrouping(it.name || '') === normalizeForGrouping(name));
if (exists) return;
const qty = l.qty !== null ? (formatScaledNumber(l.qty) + (l.unit ? ' ' + l.unit : '')) : '';
shoppingItems = [...shoppingItems, {
id: 'si' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
name, qty, note: tk('lists.forPerson', { name: x.r.title || tk('search.type.recipe') }), done: false, createdAt: Date.now(), listId: target,
}];
added++;
});
persistState();
if (currentView === 'lists') renderShoppingList();
const list = getShoppingList(listId);
const lname = list ? list.name : tk('shop.shareTitle');
finShowToast(added ? tk('pantry.cook.added', { n: added, name: lname }) : tk('pantry.cook.alreadyAll'));
renderPantryCook();
}
 
document.getElementById('openPantryScanBtn').addEventListener('click', openPantryScan);
document.getElementById('openPantryCookBtn').addEventListener('click', () => openPantryCook());
document.getElementById('openRecipeCookBtn').addEventListener('click', () => openPantryCook());
document.getElementById('recipeCookAllBtn').addEventListener('click', () => openPantryCook());
document.getElementById('pantryExpCookBtn').addEventListener('click', () => openPantryCook({ expiring: true }));
document.getElementById('pantryExpToggle').addEventListener('click', () => { pantryOnlyExpiring = !pantryOnlyExpiring; renderPantry(); });
document.getElementById('pantryBestBeforeClear').addEventListener('click', () => { document.getElementById('pantryBestBeforeInput').value = ''; });
document.getElementById('pantryScanClose').addEventListener('click', closePantryScan);
document.getElementById('pantryScanDone').addEventListener('click', closePantryScan);
document.getElementById('pantryScanModal').addEventListener('click', (e) => { if (e.target.id === 'pantryScanModal') closePantryScan(); });
document.querySelectorAll('.pscan-mode').forEach(b => b.addEventListener('click', () => {
pantryScan.mode = b.dataset.scanmode === 'out' ? 'out' : 'in';
pantryScanRenderMode();
const cur = pantryScan.current;
if (cur && cur.kind === 'known') { const p = pantryItems.find(x => x.id === cur.id); if (p) pantryScanShowKnown(p, cur.code); }
else if (cur && cur.kind === 'new') pantryScanHandleCode(cur.code);
}));
document.getElementById('pantryScanTorch').addEventListener('click', async () => {
const track = pantryScan.track;
const btn = document.getElementById('pantryScanTorch');
if (!track) return;
const want = !pantryScan.torch;
const isOn = () => { try { const s = track.getSettings ? track.getSettings() : {}; return typeof s.torch === 'boolean' ? s.torch : null; } catch (e) { return null; } };
let ok = false;
for (const c of [{ advanced: [{ torch: want }] }, { torch: want }, { advanced: [{ fillLightMode: want ? 'flash' : 'off' }] }]) {
try {
await track.applyConstraints(c);
const s = isOn();
if (s === null || s === want) { ok = true; break; }
} catch (e) {   }
}
if (ok) {
pantryScan.torch = want;
btn.classList.toggle('on', want);
btn.setAttribute('aria-pressed', want ? 'true' : 'false');
} else {
pantryScan.torch = false;
btn.classList.remove('on');
pantryScanSetStatus(tk('pantry.scan.torchFailed'), true);
}
});
document.getElementById('pantryScanCodeBtn').addEventListener('click', pantryScanManualLookup);
document.getElementById('pantryScanPhotoInput').addEventListener('change', (e) => {
const file = e.target.files && e.target.files[0];
e.target.value = '';
pantryScanFromPhoto(file);
});
document.getElementById('pantryScanCodeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); pantryScanManualLookup(); } });
document.getElementById('pantryCookClose').addEventListener('click', closePantryCook);
document.getElementById('pantryCookModal').addEventListener('click', (e) => { if (e.target.id === 'pantryCookModal') closePantryCook(); });
document.getElementById('pantryCookExpOnly').addEventListener('click', () => { pcookOnlyExpiring = !pcookOnlyExpiring; renderPantryCook(); });
document.getElementById('pantryCookFavOnly').addEventListener('click', () => { pcookOnlyFav = !pcookOnlyFav; renderPantryCook(); });
document.getElementById('pantryCookQuickOnly').addEventListener('click', () => { pcookOnlyQuick = !pcookOnlyQuick; renderPantryCook(); });

document.addEventListener('visibilitychange', () => {
if (!pantryScanModalOpen()) return;
if (document.hidden) pantryScanStopCamera();
else if (!pantryScan.paused) pantryScanStartCamera();
});
document.addEventListener('keydown', (e) => {
if (e.key !== 'Escape') return;
if (pantryScanModalOpen()) { closePantryScan(); return; }
if (!document.getElementById('pantryCookModal').classList.contains('hidden')) closePantryCook();
});


let taskShoppingMode = false;
let pendingTaskShoppingLists = [];
let taskTitleAuto = false; 
function shoppingPlanForTask(taskId) { return shoppingPlans.find(p => p.id === taskId) || null; }
function saveShoppingPlan(taskId, listIds) {
const existing = shoppingPlanForTask(taskId);
if (existing) {
shoppingPlans = shoppingPlans.map(p => p.id === taskId ? { ...p, listIds: [...listIds] } : p);
} else {
shoppingPlans = [...shoppingPlans, { id: taskId, listIds: [...listIds], createdAt: Date.now(), bookedAt: '' }];
}
persistState();
paCall('shops.sync', false); 
}
function removeShoppingPlan(taskId) {
if (!shoppingPlanForTask(taskId)) return;
shoppingPlans = shoppingPlans.filter(p => p.id !== taskId);
persistState();
paCall('shops.sync', false); 
ntRefresh();
}


function pruneShoppingPlans() {
if (!shoppingPlans.length) return;
const known = new Set(taskRecordsServer.map(a => a.id));
outboxRead().forEach(op => { if (op.kind === 'task-save' && op.data) known.add(op.data.id); });
const cutoff = Date.now() - 24 * 60 * 60 * 1000;
const keep = shoppingPlans.filter(p => known.has(p.id) || (p.createdAt || 0) > cutoff);
if (keep.length !== shoppingPlans.length) { shoppingPlans = keep; persistState(); }
}
function shoppingPlanBadgeHtml(task) {
const plan = shoppingPlanForTask(task.id);
if (!plan) return '';
const lists = plan.listIds.map(id => getShoppingList(id)).filter(Boolean);
if (!lists.length) return '';
return `<div class="flex flex-wrap items-center gap-1.5 mt-1.5">${lists.map(l => `
    <span class="inline-flex items-center gap-1 pl-0.5 pr-2 py-0.5 rounded-full border border-ink/10 text-[11px] text-ink/60">
      ${shoppingListLogoHtml(l, 18)}<span class="truncate max-w-[7rem]">${escapeHtml(l.name || '')}</span>
    </span>`).join('')}${plan.bookedAt ? '<span class="text-[10px] text-ink/40">· ' + escapeHtml(tk('shop.plan.booked')) + '</span>' : ''}${isViewAllowed('lists') ? `<span class="task-shopping-open">${escapeHtml(tk('shop.plan.openLists', { n: lists.length }))}</span>` : ''}</div>`;
}
function shoppingPlanAutoTitle() {
const names = pendingTaskShoppingLists.map(id => getShoppingList(id)).filter(Boolean).map(l => l.name || '');
return names.length ? tk('shop.shoppingAt', { names: names.join(', ') }) : tk('shop.plan.shopping');
}
function setTaskShoppingMode(on, selectedIds = []) {
taskShoppingMode = !!on;
pendingTaskShoppingLists = on ? [...selectedIds] : [];
document.getElementById('taskShoppingBlock').classList.toggle('hidden', !on);
if (on) renderTaskShoppingListPicker();
else document.getElementById('taskShoppingListPicker').innerHTML = '';
}
function renderTaskShoppingListPicker() {
const wrap = document.getElementById('taskShoppingListPicker');
wrap.innerHTML = allShoppingLists().map(list => {
const active = pendingTaskShoppingLists.includes(list.id);
const { count } = shoppingListSummary(list.id);
return `
      <label class="plan-list-chip relative flex flex-col items-center gap-1 rounded-xl border border-ink/10 px-1.5 py-2.5 text-center cursor-pointer select-none ${active ? 'active' : ''}" data-list-id="${escapeHtml(list.id)}">
        <input type="checkbox" class="plan-list-cb" value="${escapeHtml(list.id)}" ${active ? 'checked' : ''} style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" />
        <span class="plan-check absolute top-1 right-1 w-4 h-4 rounded-full bg-pine text-white grid place-items-center text-[10px] leading-none">✓</span>
        ${shoppingListLogoHtml(list, 34)}
        <span class="text-[11px] leading-tight w-full truncate">${escapeHtml(list.name || '')}</span>
        <span class="text-[10px] leading-none text-ink/40">${escapeHtml(count ? tk('shop.nOpen', { n: count }) : tk('lists.emptySmall'))}</span>
      </label>`;
}).join('');
wrap.querySelectorAll('.plan-list-cb').forEach(cb => cb.addEventListener('change', () => {
const id = cb.value;
if (cb.checked) { if (!pendingTaskShoppingLists.includes(id)) pendingTaskShoppingLists.push(id); }
else pendingTaskShoppingLists = pendingTaskShoppingLists.filter(x => x !== id);
cb.closest('.plan-list-chip').classList.toggle('active', cb.checked);
if (taskTitleAuto) document.getElementById('taskTitleInput').value = shoppingPlanAutoTitle();
document.getElementById('taskFormStatus').textContent = '';
}));
}
function openShoppingPlanModal() {
openTaskModal();

const preselect = allShoppingLists().filter(l => shoppingListSummary(l.id).count > 0).map(l => l.id);
setTaskShoppingMode(true, preselect);
taskTitleAuto = true;
document.getElementById('taskModalTitle').textContent = tk('shop.plan.title');
document.getElementById('saveTask').textContent = tk('shop.plan.title');
document.getElementById('taskTitleInput').value = shoppingPlanAutoTitle();
if (isMobile()) document.getElementById('taskTitleInput').blur();
armModalSnapshot('taskModal');
}
document.getElementById('openShoppingPlanBtn').addEventListener('click', () => openShoppingPlanModal());
document.getElementById('taskTitleInput').addEventListener('input', () => { taskTitleAuto = false; });


let planDoneTaskId = null;
let planDoneRows = []; 
function planDefaultTitle(list) {
if (!list || list.id === SHOPPING_MEAL_LIST_ID) return tk('shop.plan.mealExpense');
return tk('shop.plan.expenseAt', { name: list.name || tk('shop.list.shop') });
}
function planItemsOfList(listId) { return shoppingItemsOfList(listId); }
function openShoppingPlanDone(taskId, taskTitle) {
const plan = shoppingPlanForTask(taskId);
if (!plan) return;
const lists = plan.listIds.map(id => getShoppingList(id)).filter(Boolean);
if (!lists.length) return;
planDoneTaskId = taskId;
planDoneRows = lists.map(l => {
const items = planItemsOfList(l.id);
const done = items.filter(it => it.done);
return {
listId: l.id,
category: finDefaultCategoryForList(l.id),
pickerOpen: false,

answered: !items.length || done.length > 0,
itemsOpen: false,
bought: new Set(done.map(it => it.id)),
};
});
document.getElementById('planDoneTaskTitle').textContent = taskTitle || tk('lists.type.shop');
document.getElementById('planDoneDateInput').value = finTodayIso();
fillFinPaidBySelect('planDonePaidBySelect', currentMember() ? currentMember().id : '');
document.getElementById('planDoneError').classList.add('hidden');
document.getElementById('planDoneLists').innerHTML = '';
renderPlanDoneRows();
updatePlanDoneTotals();
document.getElementById('shoppingPlanDoneModal').classList.remove('hidden');
const first = document.querySelector('#planDoneLists .plan-amount');
if (first) finAutoFocusAmount(first);
}
function closeShoppingPlanDone() {
document.getElementById('shoppingPlanDoneModal').classList.add('hidden');
planDoneTaskId = null;
planDoneRows = [];
ntRefresh(); 
}
function planItemsHtml(row, i) {
const items = planItemsOfList(row.listId);
if (!items.length) {
return listHasRecipeItems(row.listId)
? '<p class="text-[11px] text-ink/40 mb-2">' + escapeHtml(tk('shop.done.noOwn')) + '</p>'
: '<p class="text-[11px] text-ink/40 mb-2">' + escapeHtml(tk('shop.done.noItems')) + '</p>';
}
const boughtCount = items.filter(it => row.bought.has(it.id)).length;
const allSelected = boughtCount === items.length;

if (!row.answered) {
return `
      <div class="rounded-xl bg-mustard/10 border border-mustard/25 px-3 py-2.5 mb-2">
        <div class="text-sm font-medium mb-2">${escapeHtml(tk('shop.done.allBought'))} <span class="text-xs font-normal text-ink/50">(${escapeHtml(tk('shop.done.itemsOnList', { n: items.length }))})</span></div>
        <div class="flex gap-2">
          <button type="button" class="plan-ans-all flex-1 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90 transition">${escapeHtml(tk('shop.done.yesAll'))}</button>
          <button type="button" class="plan-ans-some flex-1 px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:border-pine hover:text-pine transition">${escapeHtml(tk('shop.done.some'))}</button>
        </div>
      </div>`;
}
const summary = allSelected
? tk('shop.done.allBoughtN', { n: items.length })
: boughtCount
? tk('shop.done.someBought', { done: boughtCount, total: items.length }) + ' – ' + tk('shop.done.stay', { n: items.length - boughtCount })
: tk('shop.done.noneBought', { n: items.length });
const listHtml = row.itemsOpen ? `
    <div class="rounded-xl border border-ink/10 mt-2 overflow-hidden">
      <div class="flex items-center justify-between gap-2 px-3 py-2 bg-ink/5">
        <span class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('shop.done.whatGot'))}</span>
        <button type="button" class="plan-select-all px-2.5 py-1 rounded-lg border border-ink/15 bg-white text-xs text-ink/70 hover:border-pine hover:text-pine transition">${escapeHtml(allSelected ? tk('shop.done.selectNone') : tk('shop.done.selectAll'))}</button>
      </div>
      <div class="max-h-60 overflow-y-auto px-3">
        ${items.map(it => {
          const { qty } = manualItemQtyNote(it);
          const on = row.bought.has(it.id);
          return `
          <button type="button" class="plan-item-row w-full flex items-center gap-2.5 py-2 border-b border-dashed border-ink/10 last:border-0 text-left select-none" data-item-id="${escapeHtml(it.id)}">
            <span class="plan-item-dot shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center ${on ? 'bg-pine border-pine' : 'border-ink/30'}">${on ? '<span class="text-white text-[11px] leading-none">✓</span>' : ''}</span>
            <span class="flex-1 min-w-0 flex items-center gap-1.5"><span class="truncate text-sm ${on ? 'text-ink/80' : 'text-ink/50'}">${escapeHtml(it.name || '')}</span>${pantryItemForShopping(it) ? '<span class="pantry-tag shrink-0">' + escapeHtml(tk('shop.pantryTag')) + '</span>' : ''}</span>
            ${qty ? `<span class="shrink-0 text-xs text-ink/40">${escapeHtml(qty)}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </div>` : '';
return `
    <div class="mb-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs ${allSelected ? 'text-pine' : 'text-ink/60'} min-w-0">${escapeHtml(summary)}</span>
        <button type="button" class="plan-items-toggle shrink-0 px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:border-pine hover:text-pine transition">${escapeHtml(row.itemsOpen ? tk('shop.done.closeItems') : tk('shop.done.chooseItems'))}</button>
      </div>
      ${listHtml}
    </div>`;
}
function renderPlanDoneRows() {
const wrap = document.getElementById('planDoneLists');

const keep = {};
wrap.querySelectorAll('.plan-done-card').forEach(card => {
keep[card.dataset.idx] = {
amount: card.querySelector('.plan-amount').value,
title: card.querySelector('.plan-title').value,
priv: card.querySelector('.plan-private') ? card.querySelector('.plan-private').value : '',
};
});
const scroller = wrap.closest('.overflow-y-auto');
const scrollTop = scroller ? scroller.scrollTop : 0;
wrap.innerHTML = planDoneRows.map((row, i) => {
const list = getShoppingList(row.listId);
const cat = finCategory(row.category);
const k = keep[i] || {};
const titleVal = k.title !== undefined ? k.title : planDefaultTitle(list);
return `
      <div class="plan-done-card rounded-xl border border-ink/10 p-3" data-idx="${i}">
        <div class="flex items-center gap-2.5 mb-2.5">
          ${shoppingListLogoHtml(list, 36)}
          <div class="min-w-0 flex-1">
            <div class="font-head text-base leading-tight truncate">${escapeHtml(list ? list.name || '' : '')}</div>
          </div>
          <div class="fin-amount-field flex items-baseline gap-1 rounded-xl border border-ink/15 px-3 py-2 w-32 shrink-0">
            <input type="text" inputmode="decimal" autocomplete="off" placeholder="${curZero()}" class="plan-amount w-full min-w-0 bg-transparent border-0 p-0 text-xl font-semibold tracking-tight text-right" value="${escapeHtml(k.amount || '')}" />
            <span class="cur-sym text-base text-ink/40">${curSym()}</span>
          </div>
        </div>
        ${planItemsHtml(row, i)}
        ${fundPlanRowHtml(row, k)}
        <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1">${escapeHtml(tk('shop.done.expenseName'))}</label>
        <input type="text" autocomplete="off" maxlength="200" class="plan-title w-full rounded-lg border border-ink/15 px-3 py-2 text-base mb-2" value="${escapeHtml(titleVal)}" />
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('shop.entry.category'))}</span>
          <button type="button" class="plan-cat-toggle inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs hover:border-pine transition" style="--cat:${cat.color}">
            <span class="text-base leading-none">${escapeHtml(cat.icon || '')}</span>
            <span class="font-medium">${escapeHtml(i18nT(cat.label))}</span>
            <span class="text-ink/40">${row.pickerOpen ? '▴' : '▾'}</span>
          </button>
        </div>
        <div id="planCatPicker${i}" class="${row.pickerOpen ? '' : 'hidden'} grid grid-cols-4 gap-1.5 mt-2.5"></div>
      </div>`;
}).join('');
if (scroller) scroller.scrollTop = scrollTop;
wrap.querySelectorAll('.plan-done-card').forEach(card => {
const i = Number(card.dataset.idx);
const row = planDoneRows[i];
const allIds = () => planItemsOfList(row.listId).map(it => it.id);
card.querySelector('.plan-amount').addEventListener('input', updatePlanDoneTotals);
card.querySelector('.plan-amount').addEventListener('keydown', (e) => {
if (e.key !== 'Enter' || e.isComposing) return;
e.preventDefault();
const next = wrap.querySelector(`.plan-done-card[data-idx="${i + 1}"] .plan-amount`);
if (next) next.focus(); else e.target.blur();
});
const ansAll = card.querySelector('.plan-ans-all');
if (ansAll) ansAll.addEventListener('click', () => {
row.answered = true; row.itemsOpen = false; row.bought = new Set(allIds());
document.getElementById('planDoneError').classList.add('hidden');
renderPlanDoneRows();
});
const ansSome = card.querySelector('.plan-ans-some');
if (ansSome) ansSome.addEventListener('click', () => {
row.answered = true; row.itemsOpen = true; row.bought = new Set();
document.getElementById('planDoneError').classList.add('hidden');
renderPlanDoneRows();
});
const itemsToggle = card.querySelector('.plan-items-toggle');
if (itemsToggle) itemsToggle.addEventListener('click', () => { row.itemsOpen = !row.itemsOpen; renderPlanDoneRows(); });
const selAll = card.querySelector('.plan-select-all');
if (selAll) selAll.addEventListener('click', () => {
const ids = allIds();
row.bought = ids.every(id => row.bought.has(id)) ? new Set() : new Set(ids);
renderPlanDoneRows();
});
card.querySelectorAll('.plan-item-row').forEach(btn => btn.addEventListener('click', () => {
const id = btn.dataset.itemId;
if (row.bought.has(id)) row.bought.delete(id); else row.bought.add(id);
renderPlanDoneRows();
}));
card.querySelector('.plan-cat-toggle').addEventListener('click', () => {
row.pickerOpen = !row.pickerOpen;
renderPlanDoneRows();
});
if (row.pickerOpen) {
renderFinCategoryPicker(`planCatPicker${i}`, row.category, id => {
row.category = id;
row.pickerOpen = false;
renderPlanDoneRows();
updatePlanDoneTotals();
});
}
});
}
function planDoneAmounts() {
return [...document.querySelectorAll('#planDoneLists .plan-done-card')].map(card => ({
idx: Number(card.dataset.idx),
amount: parseEuro(card.querySelector('.plan-amount').value) || 0,
title: card.querySelector('.plan-title').value.trim(),
priv: card.querySelector('.plan-private') ? (parseEuro(card.querySelector('.plan-private').value) || 0) : 0,
}));
}
function updatePlanDoneTotals() {
const rows = planDoneAmounts();
const total = rows.reduce((s, r) => s + (r.amount > 0 ? r.amount : 0), 0);
document.getElementById('planDoneTotal').textContent = fmtEur(total);
document.getElementById('planDoneError').classList.add('hidden');
const hint = document.getElementById('planDoneBudgetHint');
const date = document.getElementById('planDoneDateInput').value || finTodayIso();
const monthRange = finPeriodRange('month', 0);
const inMonth = date >= monthRange.startIso && date <= monthRange.endIso;
const parts = [];
const monthBudget = finBudgetInfo('month', monthRange).budget;
if (monthBudget && inMonth && total > 0) {
const rest = monthBudget - finStats(monthRange).total - total;
parts.push(rest >= 0
? tk('shop.budget.left', { amount: `<b style="color:${FIN_GREEN}">${fmtEur(rest)}</b>`, period: escapeHtml(monthRange.longShort) })
: tk('shop.budget.over', { amount: `<b style="color:${FIN_RED}">${fmtEur(-rest)}</b>`, period: escapeHtml(monthRange.longShort) }));
}
hint.innerHTML = parts.join(' ');
hint.classList.toggle('hidden', !parts.length);
}
function finishShoppingPlanDone(withAmounts) {
const taskId = planDoneTaskId;
if (!taskId) { closeShoppingPlanDone(); return; }
const errEl = document.getElementById('planDoneError');
const rows = planDoneAmounts();
const date = document.getElementById('planDoneDateInput').value || finTodayIso();
const paidBy = document.getElementById('planDonePaidBySelect').value;
let toast = tk('shop.done.finished');
const itemLabel = it => { const { qty } = manualItemQtyNote(it); return (qty ? qty + ' ' : '') + (it.name || ''); };
if (withAmounts) {
const booked = rows.filter(r => r.amount > 0);
if (!booked.length) {
errEl.textContent = tk('shop.done.needAmount');
errEl.classList.remove('hidden');
return;
}

const unanswered = booked.map(r => planDoneRows[r.idx]).find(row => !row.answered);
if (unanswered) {
const l = getShoppingList(unanswered.listId);
errEl.textContent = l ? tk('shop.done.answerFor', { name: l.name }) : tk('shop.done.answer');
errEl.classList.remove('hidden');
return;
}
const tooMuch = booked.find(r => r.priv < 0 || r.priv > r.amount);
if (tooMuch) {
errEl.textContent = tk('shop.done.privateTooBig');
errEl.classList.remove('hidden');
return;
}
const listCats = { ...finance.listCategories };
let sum = 0;
let fundNote = '';
booked.forEach(r => {
const row = planDoneRows[r.idx];
const list = getShoppingList(row.listId);
if (!list) return;
const isMeal = row.listId === SHOPPING_MEAL_LIST_ID;
const items = planItemsOfList(row.listId).filter(it => row.bought.has(it.id)).map(itemLabel).filter(Boolean);
const res = fundBookPurchase({
id: newRecordId(), amount: r.amount, date, category: row.category,
title: r.title || planDefaultTitle(list),
store: isMeal ? '' : (list.name || ''),
listId: row.listId, items,
paidBy,
note: '',
taskId,
createdBy: (currentUser() && currentUser().id) || '',
created: new Date().toISOString(),
}, fundForList(row.listId), [], r.priv);
if (res.note && booked.length === 1) fundNote = res.note;
listCats[row.listId] = row.category;
sum += r.amount;
});
finance.listCategories = listCats;
toast = booked.length === 1
? tk('shop.done.bookedUnder', { amount: fmtEur(sum), cat: i18nT(finCategory(planDoneRows[booked[0].idx].category).label) }) + (fundNote || finBudgetToastSuffix(date))
: tk('shop.done.bookedMany', { n: booked.length, amount: fmtEur(sum) }) + finBudgetToastSuffix(date);
}


let removed = 0, kept = 0;
const answeredRows = planDoneRows.filter(r => r.answered);
const boughtIds = new Set();
const keepIds = new Set();
answeredRows.forEach(row => planItemsOfList(row.listId).forEach(it => {
if (row.bought.has(it.id)) boughtIds.add(it.id); else keepIds.add(it.id);
}));
const pantryBooked = bookPurchasedIntoPantry(shoppingItems.filter(it => boughtIds.has(it.id)));
shoppingItems = shoppingItems
.filter(it => { if (boughtIds.has(it.id)) { removed++; return false; } return true; })
.map(it => { if (keepIds.has(it.id)) { kept++; return it.done ? { ...it, done: false } : it; } return it; });
if (kept) toast += ' ' + tk('shop.done.keptToast', { n: kept });
if (pantryBooked) toast += ' ' + tk('shop.done.pantryBooked', { n: pantryBooked });
syncPantryToShopping();
shoppingPlans = shoppingPlans.map(p => p.id === taskId ? { ...p, bookedAt: new Date().toISOString() } : p);
persistState();
closeShoppingPlanDone();
renderTasks();
if (currentView === 'lists') renderShoppingList();
if (currentView === 'finance') renderFinance();
finShowToast(toast.trim());
}
document.getElementById('closePlanDoneBtn').addEventListener('click', closeShoppingPlanDone);
document.getElementById('planDoneSaveBtn').addEventListener('click', () => finishShoppingPlanDone(true));
document.getElementById('planDoneSkipBtn').addEventListener('click', () => finishShoppingPlanDone(false));
document.getElementById('planDoneDateInput').addEventListener('change', updatePlanDoneTotals);
document.getElementById('shoppingPlanDoneModal').addEventListener('click', (e) => {
if (e.target.id !== 'shoppingPlanDoneModal') return;
const typed = planDoneAmounts().some(r => r.amount > 0);
if (typed && !confirm(tk('shop.done.confirmClose'))) return;
closeShoppingPlanDone();
});
 
let checkoutListId = null;
let checkoutCategory = 'groceries';
function openShoppingCheckout(listId) {
checkoutListId = listId;
const list = getShoppingList(listId);
const doneItems = shoppingItemsOfList(listId).filter(it => it.done);
if (!list || !doneItems.length) return;
if (isCurrentUserGuest()) {

if (confirm(tk('shop.complete.confirmClear', { n: doneItems.length }))) finishShoppingCheckout(false);
else checkoutListId = null;
return;
}
document.getElementById('checkoutLogo').innerHTML = shoppingListLogoHtml(list, 40);
document.getElementById('checkoutListName').textContent = list.name + ' · ' + tk('shop.complete.checkedN', { n: doneItems.length });
const preview = doneItems.slice(0, 12).map(it => `<span class="inline-block px-2 py-0.5 rounded-full bg-ink/5 text-xs text-ink/60">${escapeHtml(it.name || '')}</span>`).join(' ');
document.getElementById('checkoutItems').innerHTML = preview + (doneItems.length > 12 ? ` <span class="text-xs text-ink/40">${escapeHtml(tk('shop.moreItems', { n: doneItems.length - 12 }))}</span>` : '');
document.getElementById('checkoutAmountInput').value = '';
document.getElementById('checkoutDateInput').value = finTodayIso();
fillFinPaidBySelect('checkoutPaidBySelect', currentMember() ? currentMember().id : '');
fundCheckoutSetup(listId);
checkoutCategory = finDefaultCategoryForList(listId);
renderFinCategoryPicker('checkoutCategoryPicker', checkoutCategory, id => { checkoutCategory = id; updateCheckoutBudgetHint(); });
finHideNewCategoryForm('checkoutCategoryPicker');
document.getElementById('checkoutError').classList.add('hidden');
updateCheckoutBudgetHint();
document.getElementById('shoppingCheckoutModal').classList.remove('hidden');
finAutoFocusAmount(document.getElementById('checkoutAmountInput'));
}
function closeShoppingCheckout() {
document.getElementById('shoppingCheckoutModal').classList.add('hidden');
checkoutListId = null;
}
function updateCheckoutBudgetHint() {
const hint = document.getElementById('checkoutBudgetHint');

if (fundsActiveMode() && checkoutFundId && checkoutFundId !== activeFundId) { hint.classList.add('hidden'); return; }
const date = document.getElementById('checkoutDateInput').value || finTodayIso();
const amount = parseEuro(document.getElementById('checkoutAmountInput').value) || 0;
const monthRange = finPeriodRange('month', 0);
const inMonth = date >= monthRange.startIso && date <= monthRange.endIso;
const parts = [];
const monthBudget = finBudgetInfo('month', monthRange).budget;
if (monthBudget && inMonth) {
const rest = monthBudget - finStats(monthRange).total - amount;
parts.push(rest >= 0
? tk('shop.budget.left', { amount: `<b style="color:${FIN_GREEN}">${fmtEur(rest)}</b>`, period: escapeHtml(monthRange.longShort) })
: tk('shop.budget.over', { amount: `<b style="color:${FIN_RED}">${fmtEur(-rest)}</b>`, period: escapeHtml(monthRange.longShort) }));
}
const cat = finCategory(checkoutCategory);
const catBudget = cat.budget;
if (catBudget && inMonth) {
const spentCat = finStats(monthRange).byCat.find(c => c.cat.id === cat.id);
const restCat = catBudget - (spentCat ? spentCat.total : 0) - amount;
parts.push(`${escapeHtml(i18nT(cat.label))}: ${escapeHtml(restCat >= 0 ? tk('shop.budget.catLeft', { amount: fmtEur(restCat) }) : tk('shop.budget.catOver', { amount: fmtEur(-restCat) }))}.`);
}
hint.innerHTML = parts.join(' ');
hint.classList.toggle('hidden', !parts.length);
}
function finishShoppingCheckout(withAmount) {
const listId = checkoutListId;
const list = getShoppingList(listId);
if (!list) { closeShoppingCheckout(); return; }
const doneItems = shoppingItemsOfList(listId).filter(it => it.done);
let toast = tk('shop.complete.removed');
if (withAmount) {
const errEl = document.getElementById('checkoutError');
const amount = parseEuro(document.getElementById('checkoutAmountInput').value);
if (!(amount > 0)) { errEl.textContent = tk('shop.complete.needAmount'); errEl.classList.remove('hidden'); return; }
const date = document.getElementById('checkoutDateInput').value || finTodayIso();
const isMeal = listId === SHOPPING_MEAL_LIST_ID;
const items = doneItems.map(it => {
const { qty } = manualItemQtyNote(it);
return (qty ? qty + ' ' : '') + (it.name || '');
}).filter(Boolean);
const booked = fundBookPurchase({
id: newRecordId(), amount, date, category: checkoutCategory,
title: isMeal ? tk('shop.plan.mealExpense') : '',
store: isMeal ? '' : (list.name || ''),
listId, items,
paidBy: document.getElementById('checkoutPaidBySelect').value,
note: '',
createdBy: (currentUser() && currentUser().id) || '',
created: new Date().toISOString(),
}, checkoutFundId, fundSplitValue('checkout'), parseEuro(document.getElementById('checkoutPrivateInput').value) || 0);
if (booked.error) { errEl.textContent = booked.error; errEl.classList.remove('hidden'); return; }
finance.listCategories = { ...finance.listCategories, [listId]: checkoutCategory };
toast = tk('shop.done.bookedUnder', { amount: fmtEur(amount), cat: i18nT(finCategory(checkoutCategory).label) }) + (booked.note || finBudgetToastSuffix(date));
}
const doneIds = new Set(doneItems.map(it => it.id));
const pantryBooked = bookPurchasedIntoPantry(doneItems);
shoppingItems = shoppingItems.filter(x => !doneIds.has(x.id));
if (pantryBooked) toast += ' ' + tk('shop.done.pantryBooked', { n: pantryBooked });
persistState();
closeShoppingCheckout();
renderShoppingList();
finShowToast(toast);
}
 
let finSettingsDraft = null;
function openFinanceSettings(focusBudget = false) {
finSettingsDraft = finance.categories.map(c => ({ ...c }));
document.getElementById('finBudgetInput').value = finance.budgetAdjust ? euroInputValue(finance.budgetAdjust) : '';
updateFinBudgetInfo();
renderFinCategoryEditor();
renderFinRecurringEditor();
const years = new Set([new Date().getFullYear()]);
expenses.forEach(a => a.date && years.add(Number(a.date.slice(0, 4))));
finance.recurring.forEach(r => { const st = finRecStart(r); if (st) years.add(Number(st.slice(0, 4))); });
const selYear = finPeriodRange(finPeriod, finOffset).start.getFullYear();
years.add(selYear);
const yearSel = document.getElementById('finExportYear');
yearSel.innerHTML = [...years].sort((a, b) => b - a).map(y => `<option value="${y}">${y}</option>`).join('');
yearSel.value = String(selYear);
document.getElementById('financeSettingsModal').classList.remove('hidden');
if (focusBudget) setTimeout(() => document.getElementById('finBudgetInput').focus(), 50);
}
function closeFinanceSettings() {
document.getElementById('financeSettingsModal').classList.add('hidden');
finSettingsDraft = null;
}
function updateFinBudgetInfo() {
const raw = String(document.getElementById('finBudgetInput').value || '').replace(/^[-−–—]\s*$/, '').trim();
const parsed = raw ? parseEuro(raw) : 0;
const adj = isFinite(parsed) ? parsed : 0;
const info = document.getElementById('finBudgetInfo');
const range = finPeriodRange('month', 0);
const income = finBudgetIncomeIn(range.startIso, range.endIso);
const total = Math.round((income + adj) * 100) / 100;
let text = tk('fin.settings.incomeOf', { period: range.longShort, amount: fmtEur(income) });
if (adj) text += ` ${adj > 0 ? '+' : '−'} ${fmtEur(Math.abs(adj))}`;
text += total > 0 ? ' = ' + tk('fin.settings.budgetIs', { amount: fmtEur(total) }) : ' ' + tk('fin.settings.noBudget');
if (raw && !isFinite(parsed)) text = tk('fin.settings.invalidAdjust');
info.textContent = text;
info.style.color = adj < 0 ? FIN_RED : '';
}

function toggleFinBudgetSign() {
const inp = document.getElementById('finBudgetInput');
const raw = String(inp.value || '').trim();
inp.value = /^[-−–—]/.test(raw) ? raw.replace(/^[-−–—]\s*/, '') : '-' + raw;
updateFinBudgetInfo();
}
function renderFinCategoryEditor() {
const wrap = document.getElementById('finCategoryEditor');
if (!finSettingsDraft) return;
wrap.innerHTML = finSettingsDraft.map((c, i) => {
const isDefault = FIN_DEFAULT_CATEGORIES.some(d => d.id === c.id);
const inactive = c.active === false;
return `
      <div class="fin-cat-edit rounded-xl border border-ink/10 p-2.5 ${inactive ? 'opacity-50' : ''}" data-idx="${i}">
        <div class="flex items-center gap-2">
          ${sympInput(c.icon, tk('household.icon'))}
          <input type="color" data-field="color" value="${escapeHtml(c.color || '#9A9A9A')}" class="w-9 h-9 shrink-0 rounded-lg border border-ink/15 p-0.5 bg-white cursor-pointer" aria-label="${escapeHtml(tk('account.dashBg.color'))}" />
          <input type="text" data-field="label" value="${escapeHtml(i18nT(c.label || ''))}" maxlength="40" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm" aria-label="${escapeHtml(tk('common.name'))}" />
          ${c.id === 'other' ? '' : `<button type="button" data-action="toggle" class="shrink-0 px-2 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:border-pine transition">${escapeHtml(inactive ? tk('fin.settings.show') : tk('fin.settings.hide'))}</button>`}
          ${isDefault ? '' : `<button type="button" data-action="delete" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('fin.settings.deleteCat'))}">×</button>`}
        </div>
        <div class="flex items-center gap-2 mt-2 pl-[3.25rem]">
          <span class="text-[11px] text-ink/45 shrink-0">${escapeHtml(tk('fin.settings.monthlyBudget'))}</span>
          <div class="fin-amount-field flex items-center rounded-lg border border-ink/15 px-2 py-1 w-28">
            <input type="text" inputmode="decimal" data-field="budget" value="${escapeHtml(euroInputValue(c.budget))}" placeholder="${escapeHtml(tk('common.optional'))}" class="w-full min-w-0 bg-transparent border-0 p-0 text-sm text-right" />
            <span class="cur-sym text-xs text-ink/40 ml-1">${curSym()}</span>
          </div>
        </div>
      </div>`;
}).join('');
wrap.querySelectorAll('.fin-cat-edit').forEach(row => {
const idx = Number(row.dataset.idx);
row.querySelectorAll('input[data-field]').forEach(inp => {
inp.addEventListener('input', () => {
const f = inp.dataset.field;
if (f === 'budget') { const v = parseEuro(inp.value); finSettingsDraft[idx].budget = v > 0 ? v : null; }
else finSettingsDraft[idx][f] = inp.value;
});
});
const toggle = row.querySelector('[data-action="toggle"]');
if (toggle) toggle.addEventListener('click', () => { finSettingsDraft[idx].active = finSettingsDraft[idx].active === false; renderFinCategoryEditor(); });
const del = row.querySelector('[data-action="delete"]');
if (del) del.addEventListener('click', () => {
const cat = finSettingsDraft[idx];
const used = expenses.some(a => a.category === cat.id) || finance.recurring.some(r => r.category === cat.id);
if (used && !confirm(tk('fin.settings.catInUse', { name: i18nT(cat.label) }))) return;
finSettingsDraft.splice(idx, 1);
renderFinCategoryEditor();
});
});
}
function renderFinRecurringEditor() {
const wrap = document.getElementById('finRecurringList');
if (!wrap) return;
const todayIso = finTodayIso();
const list = finance.recurring.slice().sort((a, b) =>
(finRecIsRunning(a, todayIso) ? 0 : 1) - (finRecIsRunning(b, todayIso) ? 0 : 1)
|| (finRecNext(a, todayIso) || '9999').localeCompare(finRecNext(b, todayIso) || '9999'));
if (!list.length) {
wrap.innerHTML = '<p class="text-xs text-ink/40 italic">' + escapeHtml(tk('fin.settings.noRecurring')) + '</p>';
return;
}
const running = list.filter(r => finRecIsRunning(r, todayIso));
const monthlyOut = running.reduce((s, r) => { const a = finRecMonthly(r, todayIso); return a > 0 ? s + a : s; }, 0);
const monthlyIn = running.reduce((s, r) => { const a = finRecMonthly(r, todayIso); return a < 0 ? s - a : s; }, 0);
wrap.innerHTML = list.map(r => {
const cat = finCategory(r.category);
const ended = !finRecIsRunning(r, todayIso);
const linkLabel = finLinkLabel(r.link);
return `
      <button type="button" class="fin-rec-row w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-ink/5 transition text-left ${ended ? 'opacity-50' : ''}" data-id="${escapeHtml(r.id)}">
        <span class="shrink-0 w-9 h-9 rounded-full grid place-items-center text-lg" style="background:${cat.color}22">${escapeHtml(cat.icon || '')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(r.title || i18nT(cat.label))}</span>
          <span class="block text-xs text-ink/45 truncate">${ended ? escapeHtml(tk('contract.endedLower')) : escapeHtml(finRecDescribe(r))} · ${escapeHtml(i18nT(cat.label))}${linkLabel ? ' · ' + escapeHtml(linkLabel) : ''}</span>
        </span>
        ${(() => { const a = finRecurringAmountFor(r, todayIso); return a < 0 ? `<span class="shrink-0 text-sm font-semibold" style="color:${FIN_GREEN}">+ ${fmtEur(-a)}</span>` : `<span class="shrink-0 text-sm font-semibold">${fmtEur(a)}</span>`; })()}
      </button>`;
}).join('') + `<p class="text-xs text-ink/50 text-right mt-1 pr-2">${escapeHtml(tk('fin.settings.perMonthOut', { amount: fmtEur(monthlyOut) }))}${monthlyIn > 0 ? ` · <span style="color:${FIN_GREEN}">${escapeHtml(tk('fin.stat.incomePlus', { amount: fmtEur(monthlyIn) }))}</span>` : ''}</p>`;
wrap.querySelectorAll('.fin-rec-row').forEach(btn => btn.addEventListener('click', () => {
const r = finance.recurring.find(x => x.id === btn.dataset.id);
if (r) openExpenseModal({ recurring: r });
}));
}
function saveFinanceSettings() {
const budgetRaw = String(document.getElementById('finBudgetInput').value || '').replace(/^[-−–—]\s*$/, '').trim();
const budgetAdjust = budgetRaw ? parseEuro(budgetRaw) : 0;
if (!isFinite(budgetAdjust) || Math.abs(budgetAdjust) > 1000000) {
updateFinBudgetInfo();
document.getElementById('finBudgetInput').focus();
return;
}
const prevById = new Map(finance.categories.map(c => [c.id, c]));
const cats = (finSettingsDraft || finance.categories).map(c => {
const prev = prevById.get(c.id) || {};
return {
...c,
label: String(c.label || '').trim() || prev.label || tk('fin.settings.category'),
icon: String(c.icon || '').trim() || prev.icon || '📦',
color: /^#[0-9a-fA-F]{6}$/.test(c.color || '') ? c.color : (prev.color || '#9A9A9A'),
budget: (typeof c.budget === 'number' && c.budget > 0) ? c.budget : null,
active: c.id === 'other' ? true : c.active !== false,
};
});
finance = normalizeFinance({ ...finance, budgetAdjust: Math.round(budgetAdjust * 100) / 100, categories: cats });
persistState();
closeFinanceSettings();
renderFinance();
finShowToast(tk('fin.settings.saved'));
}
function addFinCategory() {
if (!finSettingsDraft) return;
const palette = FIN_CUSTOM_PALETTE;
const newCat = { id: 'k' + newRecordId().slice(0, 10), label: tk('fin.settings.newCategory'), icon: '🏷️', color: palette[finSettingsDraft.length % palette.length], active: true, budget: null };
const idx = finSettingsDraft.findIndex(c => c.id === 'other');
if (idx >= 0) finSettingsDraft.splice(idx, 0, newCat); else finSettingsDraft.push(newCat);
renderFinCategoryEditor();
const last = document.querySelector(`#finCategoryEditor .fin-cat-edit[data-idx="${finSettingsDraft.indexOf(newCat)}"]`);
if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); const inp = last.querySelector('input[data-field="label"]'); inp.focus(); inp.select(); }
}
 
function exportFinanceCsv(year) {
const entries = finEntriesInRange(year + '-01-01', year + '-12-31').sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
const cell = v => {
const s = String(v == null ? '' : v);
return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const rows = [[tk('fin.csv.date'), tk('fin.csv.kind'), tk('fin.csv.amount'), tk('fin.csv.category'), tk('fin.csv.link'), tk('fin.csv.description'), tk('fin.csv.store'), tk('fin.csv.paidBy'), tk('fin.csv.note'), tk('fin.csv.items'), tk('fin.csv.recurring')]];
entries.forEach(e => {
const m = e.paidBy ? fundPartById(e.paidBy) : null;
const [y, mo, d] = e.date.split('-');
rows.push([
`${d}.${mo}.${y}`, finIsIncome(e) ? tk('fin.csv.income') : tk('fin.csv.expense'), numDec(Number(e.amount || 0).toFixed(2)), i18nT(finCategory(e.category).label),
finLinkLabel(e.link), e.title || '', e.store || '', m ? memberLabelRaw(m) : '', e.note || '', (e.items || []).join(', '),
e.recurringId ? (() => { const r = finance.recurring.find(x => x.id === e.recurringId); return r ? finIntervalInfo(finRecInterval(r)).label : tk('fin.csv.yes'); })() : '',
]);
});
const csv = '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n');
const name = `pinn-finanzen-${year}.csv`;
let file = null;
try { file = new File([csv], name, { type: 'text/csv' }); } catch (e) { file = null; }
if (file && isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) {
navigator.share({ files: [file], title: name }).catch(() => {});
return;
}
const blob = file || new Blob([csv], { type: 'text/csv' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = name;
document.body.appendChild(a);
a.click();
setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('pantry2');

;
/* js/savings.js */




const FIN_GOAL_ICONS = ['🎯', '📈', '🏢', '🎲', '🏖️', '✈️', '🚗', '🏠', '🛋️', '🎓', '💻', '📱', '🚲', '🎁', '🎄', '💍', '👶', '🐶', '🛟', '🌱', '🐷'];


const FIN_GOAL_KINDS = [
{ id: 'etf', label: 'ETF', icon: '📈' },
{ id: 'share', get label() { return tk('depot.kind.share'); }, icon: '🏢' },
{ id: 'fund', get label() { return tk('depot.kind.fund'); }, icon: '🧺' },
{ id: 'derivative', get label() { return tk('depot.kind.derivative'); }, icon: '🎲' },
{ id: 'bond', get label() { return tk('depot.kind.bond'); }, icon: '📜' },
{ id: 'security', get label() { return tk('depot.kind.other'); }, icon: '📄' },
{ id: 'goal', get label() { return tk('depot.kind.goal'); }, icon: '🎯' },
];
const FIN_DEPOT_ICONS = ['💼', '🏦', '📈', '💰', '🐷', '🌱', '🧒', '👧', '👦', '🐣', '🎓', '🛟', '🏠', '⭐'];
const FIN_DEPOT_COLORS = ['#3D5A80', '#2F9E5B', '#E07A5F', '#8E6BBF', '#2A9D8F', '#D4A017', '#C0567A', '#4A6FA5'];
const FIN_GOAL_COLORS = ['#2F9E5B', '#3D5A80', '#E07A5F', '#D4A017', '#8E6BBF', '#2A9D8F', '#C0567A', '#4A6FA5'];
const FIN_KID_RHYTHM = {
get weekly() { return tk('pocket.rhythm.weekly'); }, get biweekly() { return tk('pocket.rhythm.biweekly'); },
get monthly() { return tk('pocket.rhythm.monthly'); }, get quarterly() { return tk('pocket.rhythm.quarterly'); },
get yearly() { return tk('pocket.rhythm.yearly'); },
};
function finRound(v) { return Math.round((Number(v) || 0) * 100) / 100; }


function finLinkParse(link) {
const m = /^(position|child|depot|vehicle|spar|kind|fahrzeug):([A-Za-z0-9_-]{1,50})$/.exec(String(link || ''));
return m ? { type: PINN_VOCAB.value('refPrefix', m[1]), id: m[2] } : null;
}
function finGoal(id) { return (finance && finance.savingsGoals.find(g => g.id === id)) || null; }
function finLinkLabel(link) {
const l = finLinkParse(link);
if (!l) return '';
if (l.type === 'position') {
const g = finGoal(l.id);
if (!g) return '';
const name = (g.icon ? g.icon + ' ' : '') + (g.name || tk('depot.position'));
const d = finDepots().length > 1 ? finDepot(finGoalDepotId(g)) : null;
return d ? name + ' · ' + (d.name || tk('depot.mainName')) : name;
}
if (l.type === 'depot') {
const d = finDepot(l.id);
return d ? finDepotLabel(d) : '';
}
if (l.type === 'vehicle') return paCall('vehicles.linkLabel', l.id) || ''; 
const m = memberById(l.id);
return m ? memberSelfTk(m, 'depot.forName') : '';
}


let finSavingsDepot = null; 
let finDepotPickerOpen = false; 
function finDepots() { return (finance && Array.isArray(finance.depots)) ? finance.depots : []; }
function finDepot(id) { return finDepots().find(d => d.id === id) || null; }
function finFallbackDepotId() {
const ds = finDepots();
if (ds.some(d => d.id === FIN_MAIN_DEPOT)) return FIN_MAIN_DEPOT;
return ds.length ? ds[0].id : '';
}
function finGoalDepotId(g) { return (g && g.depot && finDepot(g.depot)) ? g.depot : finFallbackDepotId(); }
function finGoalsInDepot(depotId) { return finance.savingsGoals.filter(g => finGoalDepotId(g) === depotId); }

function finLinkDepotId(link) {
const l = finLinkParse(link);
if (l && l.type === 'position') { const g = finGoal(l.id); if (g) return finGoalDepotId(g); }
if (l && l.type === 'depot' && finDepot(l.id)) return l.id;
return finFallbackDepotId();
}
function finDepotIncluded(id) { return !finDepotsOut.includes(id); }
function finIncludedDepotIds() { return finDepots().filter(d => finDepotIncluded(d.id)).map(d => d.id); }
function finDepotColor(d) { return d && /^#[0-9a-fA-F]{6}$/.test(d.color || '') ? d.color : '#3D5A80'; }
function finDepotLabel(d) { return d ? (d.icon ? d.icon + ' ' : '') + (d.name || tk('depot.mainName')) : ''; }
function finDepotSub(d) {
if (!d) return '';
const parts = [];
if (d.type === 'junior') {
const m = d.kid ? memberById(d.kid) : null;
parts.push(tk('depot.juniorDepot') + (m ? ' · ' + memberSelfTk(m, 'depot.forName') : ''));
} else parts.push(tk('depot.mainName'));
if (d.bank) parts.push(d.bank);
return parts.join(' · ');
}
function finSetDepotIncluded(id, on) {
const set = new Set(finDepotsOut);
if (on) set.delete(id); else set.add(id);
finDepotsOut = [...set].filter(x => finDepot(x)).slice(0, 30);
savePersonalDesign();
}
function finOpenDepot(id) {
finSavingsDepot = id && finDepot(id) ? id : null;
finEtfChartSel = 'all';
const sc = document.getElementById('financeScroll');
if (sc) sc.scrollTop = 0;
renderSavings();
}
function finGoalKind(g) {
const kind = g ? PINN_VOCAB.value('goalKind', g.kind) : '';
if (g && FIN_GOAL_KINDS.some(k => k.id === kind)) return kind;
return g && finValidIsin(g.isin) ? 'etf' : 'goal';
}
function finKindInfo(kind) { return FIN_GOAL_KINDS.find(k => k.id === kind) || FIN_GOAL_KINDS[0]; }
function finGoalOptionLabel(g) {
const kind = finGoalKind(g);
return (g.icon ? g.icon + ' ' : '') + (g.name || tk('depot.position')) + (kind !== 'goal' ? ' · ' + finKindInfo(kind).label : '');
}
function finSignedEur(v) {
const r = finRound(v);
return (r > 0 ? '+ ' : r < 0 ? '− ' : '') + fmtEur(Math.abs(r));
}
function finSetTab(tab) {
if (typeof tab === 'string') tab = PINN_VOCAB.value('finTab', tab); 
if (!['expenses', 'savings', 'allowance', 'contracts'].includes(tab)) return;
if (tab === 'allowance' && !wgShowAllowanceTab()) tab = 'expenses';
if (tab === 'savings' && finTab === 'savings') finSavingsDepot = null; 
finTab = tab;
try { localStorage.setItem(LS_FIN_TAB, tab); } catch (e) {   }
const sc = document.getElementById('financeScroll');
if (sc) sc.scrollTop = 0;
renderFinance();
}

function finDefaultGoalLink(depotId = null) {
const ds = finDepots();
const did = (depotId && finDepot(depotId)) ? depotId : (ds.length === 1 ? ds[0].id : '');
if (did) {
const goals = finGoalsInDepot(did);
return goals.length === 1 ? 'position:' + goals[0].id : 'depot:' + did;
}
const goals = finance.savingsGoals;
return goals.length === 1 ? 'position:' + goals[0].id : '';
}
function finTile(label, value, sub = '') {
return `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-ink/40 truncate">${label}</div>
      <div class="text-base font-semibold leading-tight mt-0.5">${value}</div>
      ${sub ? `<div class="text-[11px] text-ink/50 truncate">${sub}</div>` : ''}
    </div>`;
}
function finMonthsUntil(iso) {
const now = new Date();
const d = new Date(iso + 'T00:00:00');
return Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + (d.getMonth() - now.getMonth()));
}
 



function finSavingsEntries(toIso = finTodayIso()) {
const real = expenses.filter(e => e.category === FIN_SAVINGS_CATEGORY && e.date && e.date <= toIso);
const rec = finRecurringEntries('1970-01-01', toIso).filter(e => e.category === FIN_SAVINGS_CATEGORY);
const out = [];
real.concat(rec).forEach(e => {
const link = finResolveSavingsLink(e);
const l = finLinkParse(link);
const g = l && l.type === 'position' ? finGoal(l.id) : null;
if (g && g.importedUntil && e.date <= g.importedUntil) return; 
out.push(link === e.link ? e : { ...e, link });
});
finance.etfTrades.forEach(t => {
if (t.date > toIso || !finGoal(t.goal)) return;
const sign = t.type === 'sell' ? -1 : 1;
out.push({
id: t.id, trade: true, date: t.date, category: FIN_SAVINGS_CATEGORY, link: 'position:' + t.goal,
amount: sign * (Number(t.amount) || 0), shares: Number(t.shares) > 0 ? sign * Number(t.shares) : null,
title: t.type === 'sell' ? tk('depot.saleImport') : tk('depot.purchaseImport'), created: '',
});
});
return out;
}

function finSavingsOverview(depotIds = null, allEntries = null) {
const todayIso = finTodayIso();
const inSet = id => !depotIds || depotIds.includes(id);
const entries = (allEntries || finSavingsEntries(todayIso)).filter(e => inSet(finLinkDepotId(e.link)));
const sixAgo = finPeriodRange('month', -6).startIso;
const goals = finance.savingsGoals.filter(g => inSet(finGoalDepotId(g)))
.map(g => ({ goal: g, balance: Number(g.startBalance) || 0, recent: 0, rate: 0, entries: [], etf: null }));
const byId = new Map(goals.map(x => [x.goal.id, x]));
let unassigned = 0, unassignedCount = 0;
const loose = [];
entries.forEach(e => {
const amt = Number(e.amount) || 0;
const l = finLinkParse(e.link);
const slot = (l && l.type === 'position') ? byId.get(l.id) : null;
if (slot) {
slot.balance += amt;
slot.entries.push(e);
if (e.date >= sixAgo) slot.recent += amt;
} else {
unassigned += amt;
unassignedCount++;
loose.push(e);
}
});

finance.recurring.filter(r => r.category === FIN_SAVINGS_CATEGORY && finRecIsRunning(r, todayIso)).forEach(r => {
const l = finLinkParse(finResolveSavingsLink(r));
const slot = (l && l.type === 'position') ? byId.get(l.id) : null;
if (slot) slot.rate += finRecMonthly(r, todayIso);
});
goals.forEach(x => {
x.balance = finRound(x.balance);
x.invested = x.balance;
if (x.rate <= 0 && x.recent > 0) x.rate = x.recent / 6;

if (finIsEtfGoal(x.goal)) {
x.etf = finEtfState(x.goal, x.entries, todayIso);
x.balance = x.etf.value;
x.invested = x.etf.invested;
}
});
const total = finRound(goals.reduce((s, x) => s + x.balance, 0) + unassigned);
const invested = finRound(goals.reduce((s, x) => s + x.invested, 0) + unassigned);
return { entries, goals, loose, unassigned: finRound(unassigned), unassignedCount, total, invested, gain: finRound(total - invested) };
}

function finSavingsRate(depotIds = null) {
const todayIso = finTodayIso();
const recs = finance.recurring.filter(r => r.category === FIN_SAVINGS_CATEGORY && finRecIsRunning(r, todayIso)
&& (!depotIds || depotIds.includes(finLinkDepotId(finResolveSavingsLink(r)))));
return { rate: recs.reduce((s, r) => s + finRecMonthly(r, todayIso), 0), count: recs.length };
}

function finValueTimeline(ov, maxPoints = 48) {
const todayIso = finTodayIso();
let start = todayIso;
ov.goals.forEach(x => {
if ((Number(x.goal.startBalance) || Number(x.goal.startShares)) && finGoalStartDate(x.goal) < start) start = finGoalStartDate(x.goal);
x.entries.forEach(e => { if (e.date < start) start = e.date; });
});
ov.loose.forEach(e => { if (e.date < start) start = e.date; });
if (start >= todayIso) return [];
const s = new Date(start + 'T00:00:00');
const now = new Date();
const months = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth());
const step = Math.max(1, Math.ceil(months / maxPoints));
const dates = [start];
for (let k = step; k < months + 1; k += step) {
const iso = isoDate(new Date(s.getFullYear(), s.getMonth() + k, 0)); 
if (iso > start && iso < todayIso) dates.push(iso);
}
dates.push(todayIso);
return dates.map(date => {
let value = 0, invested = 0;
ov.goals.forEach(x => {
if (x.etf) {
const st = finEtfState(x.goal, x.entries, date);
value += st.value; invested += st.invested;
return;
}
let b = finGoalStartDate(x.goal) <= date ? (Number(x.goal.startBalance) || 0) : 0;
x.entries.forEach(e => { if (e.date <= date) b += Number(e.amount) || 0; });
value += b; invested += b;
});
ov.loose.forEach(e => { if (e.date <= date) { const a = Number(e.amount) || 0; value += a; invested += a; } });
return { date, value: finRound(value), invested: finRound(invested) };
});
}
function finGoalForecast(x) {
const g = x.goal;
const target = Number(g.target) || 0;
if (!target) return (x.rate > 0 && !finGoalRatePlans(g.id).length) ? tk('depot.savingsPlanPerMonth', { amount: fmtEur0(x.rate) }) : '';
const rest = finRound(target - x.balance);
if (rest <= 0) return tk('depot.goalReached');
const parts = [tk('depot.goalLeft', { amount: fmtEur(rest) })];
const todayIso = finTodayIso();
if (g.targetDate && g.targetDate > todayIso) {
const need = rest / finMonthsUntil(g.targetDate);
const until = new Date(g.targetDate + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' });
parts.push(tk('depot.monthUntil', { amount: fmtEur0(Math.ceil(need)), until }));
} else if (g.targetDate) {
parts.push(tk('depot.targetDatePassed'));
}
if (x.rate > 0) {
const d = new Date();
d.setDate(1);
d.setMonth(d.getMonth() + Math.ceil(rest / x.rate));
parts.push(tk('depot.atMonthApprox', { amount: fmtEur0(x.rate), date: d.toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' }) }));
}
return parts.join(' · ');
}


function renderSavings() {
const pane = document.getElementById('finPaneSavings');
if (!pane) return;
const emptyKind = finEmptyKind();
if (emptyKind) { pane.innerHTML = finEmptyStateHtml(emptyKind); return; }
if (!finance) return;
if (finSavingsDepot && !finDepot(finSavingsDepot)) finSavingsDepot = null;
const allEntries = finSavingsEntries(finTodayIso());
if (finSavingsDepot) renderSavingsDepot(pane, finDepot(finSavingsDepot), allEntries);
else renderSavingsOverview(pane, allEntries);
if (finEtfGoals().length) loadEtfQuotes(false);
}
function finSavingsMonthStats(ov) {
const monthRange = finPeriodRange('month', 0);
let monthIn = 0, monthOut = 0;
ov.entries.forEach(e => {
if (e.date < monthRange.startIso || e.date > monthRange.endIso) return;
const a = Number(e.amount) || 0;
if (a >= 0) monthIn += a; else monthOut -= a;
});
return { monthRange, monthIn, monthOut, monthNet: finRound(monthIn - monthOut) };
}
function finSavingsMonthLine(ms) {
return `${escapeHtml(ms.monthRange.longShort)}: <span style="color:${FIN_GREEN}">${escapeHtml(tk('depot.paidInPlus', { amount: fmtEur(ms.monthIn) }))}</span>${ms.monthOut > 0 ? ` · <span style="color:${FIN_RED}">${escapeHtml(tk('depot.withdrawnMinus', { amount: fmtEur(ms.monthOut) }))}</span>` : ''}`;
}
function finSavingsGainLine(ov) {
if (Math.abs(ov.total - ov.invested) < 0.005) return '';
const pct = ov.invested > 0 ? ' (' + finFmtPct(ov.gain / ov.invested * 100) + ')' : '';
return `${escapeHtml(tk('depot.paidInTotal', { amount: fmtEur(ov.invested) }))} · <b style="color:${ov.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(ov.gain)}${pct}</b>`;
}

function finSavingsBars(ov) {
const months = [];
for (let off = -11; off <= 0; off++) {
const r = finPeriodRange('month', off);
let net = 0;
ov.entries.forEach(e => { if (e.date >= r.startIso && e.date <= r.endIso) net += Number(e.amount) || 0; });
months.push({ off, range: r, net: finRound(net) });
}
const past6 = months.filter(m => m.off < 0 && m.off >= -6);
const avg6 = past6.reduce((t, m) => t + m.net, 0) / 6;
const maxAbs = Math.max(1, ...months.map(m => Math.abs(m.net)));
const H = 110;
const html = months.map(m => {
const h = Math.max(m.net ? 3 : 0, Math.abs(m.net) / maxAbs * H);
const color = m.net >= 0 ? FIN_GREEN : FIN_RED;
const cur = m.off === 0;
let label = m.range.short;

label += `<span class="block text-[9px] leading-tight text-ink/35">${(m.range.start.getMonth() === 0 || m.off === -11) ? m.range.start.getFullYear() : '&nbsp;'}</span>`;
return `
      <div class="flex-1 min-w-0 flex flex-col items-center gap-1" title="${escapeHtml(m.range.label + ': ' + finSignedEur(m.net))}">
        <span class="text-[10px] ${cur ? 'font-semibold text-ink' : 'text-ink/45'} whitespace-nowrap leading-none h-3" style="display:block;height:12px">${m.net ? (m.net < 0 ? '−' : '') + curPlain0(Math.abs(m.net)) : ''}</span>
        <span class="w-full flex items-end justify-center" style="height:${H}px">
          <span class="block rounded-t-md" style="width:68%;max-width:26px;height:${h}px;background:${color};opacity:${cur ? 1 : 0.7}"></span>
        </span>
        <span class="text-[10px] leading-tight text-center ${cur ? 'font-semibold text-pine' : 'text-ink/45'}">${label}</span>
      </div>`;
}).join('');
return { html, avg6 };
}
function finSavingsBarsCard(bars) {
return `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-baseline justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('fin.trend.title'))}</h3>
        <span class="text-xs text-ink/45">${escapeHtml(tk('depot.netPerMonth'))}</span>
      </div>
      <div class="flex items-start gap-1 sm:gap-2">${bars.html}</div>
      <div class="flex items-center gap-4 mt-3 text-[11px] text-ink/50">
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:${FIN_GREEN}"></span>${escapeHtml(tk('depot.legendMoreIn'))}</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:${FIN_RED}"></span>${escapeHtml(tk('depot.legendMoreOut'))}</span>
      </div>
    </div>`;
}
function finValueChartHtml(points) {
if (points.length < 2) return '';
const last = points[points.length - 1];
const firstDate = new Date(points[0].date + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' });
return `
    <div class="mt-3 text-ink">${finEtfChartSvg(points)}</div>
    <div class="flex justify-between text-[10px] text-ink/40 mt-1"><span>${escapeHtml(firstDate)}</span><span>${tk('bell.today')}</span></div>
    <div class="flex items-center gap-4 mt-2 text-[11px] text-ink/50">
      <span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 rounded" style="background:${last.value >= last.invested ? FIN_GREEN : FIN_RED}"></span>${escapeHtml(tk('depot.value'))}</span>
      <span class="inline-flex items-center gap-1.5"><span class="w-3 border-t-2 border-dashed border-ink/40"></span>${escapeHtml(tk('depot.paid'))}</span>
    </div>`;
}

function finSavingsRecentCard(ov, showDepot) {
const recent = ov.entries.slice().sort((a, b) => (a.date === b.date ? String(b.created || '').localeCompare(String(a.created || '')) : (a.date < b.date ? 1 : -1))).slice(0, 25);
const html = recent.map(e => {
const amt = Number(e.amount) || 0;
const l = finLinkParse(e.link);
const g = l && l.type === 'position' ? finGoal(l.id) : null;
const d = showDepot ? finDepot(finLinkDepotId(e.link)) : null;
const color = g && /^#[0-9a-fA-F]{6}$/.test(g.color || '') ? g.color : finCategory(FIN_SAVINGS_CATEGORY).color;
const title = finLegacyTitle(e.title) || (amt < 0 ? tk('depot.withdrawal') : tk('depot.deposit'));
const where = (g ? (g.name || tk('depot.position')) : tk('depot.withoutPosition')) + (d ? ' · ' + (d.name || tk('depot.mainName')) : '');
return `
      <button type="button" class="fin-save-row w-full flex items-center gap-3 px-1 py-2 rounded-xl hover:bg-ink/5 transition text-left" data-id="${escapeHtml(e.id)}" data-rec="${escapeHtml(e.recurringId || '')}" data-goal="${e.trade && g ? escapeHtml(g.id) : ''}">
        <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-lg" style="background:${color}22">${escapeHtml(g ? (g.icon || '🎯') : (d && d.icon) || '🐷')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${e.recurringId ? '🔁 ' : e.trade ? '⤓ ' : ''}${escapeHtml(title)}${e.trade && e.shares ? ` <span class="text-xs text-ink/45 font-normal">${escapeHtml(tk('depot.shares2', { v: finFmtShares(Math.abs(e.shares)) }))}</span>` : ''}</span>
          <span class="block text-xs text-ink/45 truncate">${escapeHtml(finDayLabel(e.date))} · ${escapeHtml(where)}</span>
        </span>
        <span class="shrink-0 text-sm font-semibold" style="color:${amt >= 0 ? FIN_GREEN : FIN_RED}">${e.pending ? ('<span title="' + escapeHtml(tk('fin.notSynced')) + '">⏳</span> ') : ''}${finSignedEur(amt)}</span>
      </button>`;
}).join('');
return `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-2">
        <h3 class="font-head text-base">${escapeHtml(tk('depot.savingsTransactions'))}</h3>
        <button type="button" id="finSaveAllBtn" class="text-xs text-pine">${escapeHtml(tk('depot.expenses'))}</button>
      </div>
      ${recent.length ? html : ('<p class="text-sm text-ink/40 italic">' + escapeHtml(tk('depot.noTransactionsUnderSavings')) + '</p>')}
      <p class="text-[11px] text-ink/40 mt-3">${escapeHtml(tk('depot.allTransactionsCategorySavings'))}</p>
    </div>`;
}
function finSavingsButtonsHtml() {
return `
      <div class="flex flex-wrap gap-2 mt-4">
        <button type="button" id="finSaveDepositBtn" class="px-3 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('fin.add.deposit'))}</button>
        <button type="button" id="finSaveWithdrawBtn" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.withdraw'))}</button>
        <button type="button" id="finSaveRateBtn" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.savingsPlan'))}</button>
      </div>`;
}

function finWireSavingsPane(pane, depotId) {
const on = (sel, fn) => { const el = pane.querySelector(sel); if (el) el.addEventListener('click', fn); };
const deposit = (goalId) => openExpenseModal({ preset: { category: FIN_SAVINGS_CATEGORY, link: goalId ? 'position:' + goalId : finDefaultGoalLink(depotId) } });
const withdraw = (goalId) => openExpenseModal({ preset: { category: FIN_SAVINGS_CATEGORY, link: goalId ? 'position:' + goalId : finDefaultGoalLink(depotId), amountText: '-' } });
on('#finSaveDepositBtn', () => deposit(null));
on('#finSaveWithdrawBtn', () => withdraw(null));
on('#finSaveRateBtn', () => openExpenseModal({ asRecurring: true, preset: { category: FIN_SAVINGS_CATEGORY, link: finDefaultGoalLink(depotId), title: tk('depot.savingsPlan2') } }));
on('#finSaveAllBtn', () => { finCategoryFilter = FIN_SAVINGS_CATEGORY; finSetTab('expenses'); });
on('#finSaveUnassigned', () => { finCategoryFilter = FIN_SAVINGS_CATEGORY; finSetTab('expenses'); });
pane.querySelectorAll('.fin-goal').forEach(card => {
const id = card.dataset.goal;
card.addEventListener('click', (e) => {
const act = e.target.closest('[data-goal-act]');
if (act) { e.stopPropagation(); if (act.dataset.goalAct === 'in') deposit(id); else withdraw(id); return; }
openGoalModal(id);
});
card.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); openGoalModal(id); } });
});
pane.querySelectorAll('.fin-save-row').forEach(btn => btn.addEventListener('click', () => {
if (btn.dataset.goal) { openGoalModal(btn.dataset.goal); return; }
if (btn.dataset.rec) {
const r = finance.recurring.find(x => x.id === btn.dataset.rec);
if (r) openExpenseModal({ recurring: r });
return;
}
const e = expenses.find(x => x.id === btn.dataset.id);
if (e) openExpenseModal({ expense: e });
}));
}
 
function renderSavingsOverview(pane, allEntries) {
const depots = finDepots();
const inc = finIncludedDepotIds();
const ov = finSavingsOverview(inc, allEntries);
const ms = finSavingsMonthStats(ov);
const rt = finSavingsRate(inc);

const income = finStats(ms.monthRange).byIncomeCat.filter(c => c.cat.id !== FIN_SAVINGS_CATEGORY).reduce((t, c) => t + c.total, 0);
const quote = income > 0 ? Math.round(ms.monthNet / income * 100) : null;
const bars = finSavingsBars(ov);
const gainLine = finSavingsGainLine(ov);
const chart = ov.goals.some(x => x.etf) ? finValueChartHtml(finValueTimeline(ov, 48)) : '';
const cards = depots.map(d => {
const dov = finSavingsOverview([d.id], allEntries);
const pts = finValueTimeline(dov, 24);
const incl = finDepotIncluded(d.id);
const color = finDepotColor(d);
const n = dov.goals.length;
const perf = Math.abs(dov.gain) >= 0.005
? `<span style="color:${dov.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(dov.gain)}${dov.invested > 0 ? ' · ' + finFmtPct(dov.gain / dov.invested * 100) : ''}</span>`
: `<span class="text-ink/45">${escapeHtml(tk('depot.positionsN', { n }))}</span>`;
return `
      <button type="button" class="fin-depot-card ${incl ? '' : 'is-out'} w-full rounded-xl border border-ink/10 p-3 text-left hover:bg-ink/5" data-depot="${escapeHtml(d.id)}" aria-label="${escapeHtml((tk('depot.mainName') + ' ') + (d.name || '') + (' ' + tk('depot.open')))}">
        <span class="flex items-center gap-3">
          <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl" style="background:${color}22">${escapeHtml(d.icon || '💼')}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(d.name || tk('depot.mainName'))}</span>
            <span class="block text-xs text-ink/50 truncate">${escapeHtml(finDepotSub(d))}</span>
          </span>
          <span class="shrink-0 text-right">
            <span class="block text-sm font-semibold">${fmtEur(dov.total)}</span>
            <span class="block text-xs">${perf}</span>
          </span>
        </span>
        ${pts.length >= 2 ? `<span class="block mt-2 text-ink">${finEtfChartSvg(pts, 44)}</span>` : ''}
        ${incl ? '' : ('<span class="block mt-2"><span class="fin-depot-tag out">' + escapeHtml(tk('depot.notYourTotalOverview')) + '</span></span>')}
      </button>`;
}).join('');
const picker = (finDepotPickerOpen && depots.length > 1) ? `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 mb-3">
      <div class="text-[11px] uppercase tracking-wide text-ink/40 mb-1">${escapeHtml(tk('depot.myTotalOverview'))}</div>
      ${depots.map(d => `
        <label class="fin-depot-incl-row flex items-center gap-2 py-1.5 text-sm cursor-pointer select-none">
          <input type="checkbox" class="fin-depot-incl w-4 h-4 shrink-0" data-depot="${escapeHtml(d.id)}" ${finDepotIncluded(d.id) ? 'checked' : ''} />
          <span class="truncate">${escapeHtml(finDepotLabel(d))}</span>
        </label>`).join('')}
      <p class="text-[11px] text-ink/45 mt-1">${escapeHtml(tk('depot.appliesOnlyYourProfile'))}</p>
    </div>` : '';
pane.innerHTML = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.savedTotalTitle'))}${depots.length > 1 ? ' · ' + escapeHtml(tk('depot.ofDepotsN', { k: inc.length, n: depots.length })) : ''}</div>
          <div class="font-head text-3xl" style="color:${ov.total >= 0 ? FIN_GREEN : FIN_RED}">${fmtEur(ov.total)}</div>
          ${gainLine ? `<div class="text-xs text-ink/50 mt-0.5">${gainLine}</div>` : ''}
          <div class="text-xs text-ink/50 mt-0.5">${finSavingsMonthLine(ms)}</div>
        </div>
        <span class="fin-piggy shrink-0" aria-hidden="true">🐷</span>
      </div>
      ${!inc.length ? `<p class="text-xs mt-2" style="color:${FIN_RED}">${escapeHtml(tk('depot.noDepotYourTotal'))}</p>` : ''}
      ${chart}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        ${finTile(tk('depot.savingsPlan2'), rt.rate ? fmtEur(rt.rate) : '–', rt.rate ? tk('depot.perMonthRecurring', { v: rt.count }) : tk('depot.noRecurring'))}
        ${finTile(tk('depot.month'), `<span style="color:${ms.monthNet >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(ms.monthNet)}</span>`, 'netto')}
        ${finTile(tk('depot.savingsRate'), quote !== null ? quote + ' %' : '–', quote !== null ? tk('depot.income') : tk('depot.noIncomeBooked'))}
        ${finTile(tk('depot.6Months'), fmtEur0(bars.avg6), tk('depot.perMonth'))}
      </div>
      ${finSavingsButtonsHtml()}
    </div>

    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('depot.depots'))}</h3>
        <div class="flex items-center gap-2">
          ${depots.length > 1 ? `<button type="button" id="finDepotPickBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${finDepotPickerOpen ? tk('common.done') : tk('depot.selection')}</button>` : ''}
          <button type="button" id="finAddDepotBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.depot'))}</button>
        </div>
      </div>
      ${picker}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${cards}</div>
      <p class="text-[11px] text-ink/40 mt-3">${escapeHtml(tk('depot.tapDepotPositionsPrices'))}</p>
    </div>

    ${finSavingsBarsCard(bars)}
    ${finSavingsRecentCard(ov, depots.length > 1)}`;
finWireSavingsPane(pane, null);
pane.querySelectorAll('.fin-depot-card').forEach(b => b.addEventListener('click', () => finOpenDepot(b.dataset.depot)));
const addBtn = pane.querySelector('#finAddDepotBtn');
if (addBtn) addBtn.addEventListener('click', () => openDepotModal(null));
const pickBtn = pane.querySelector('#finDepotPickBtn');
if (pickBtn) pickBtn.addEventListener('click', () => { finDepotPickerOpen = !finDepotPickerOpen; renderSavings(); });
pane.querySelectorAll('.fin-depot-incl').forEach(cb => cb.addEventListener('change', () => {
finSetDepotIncluded(cb.dataset.depot, cb.checked);
renderSavings();
}));
}
 
function renderSavingsDepot(pane, d, allEntries) {
const ov = finSavingsOverview([d.id], allEntries);
const ms = finSavingsMonthStats(ov);
const rt = finSavingsRate([d.id]);
const bars = finSavingsBars(ov);
const gainLine = finSavingsGainLine(ov);
const color = finDepotColor(d);
const incl = finDepotIncluded(d.id);

const goalCards = ov.goals.map(x => {
const g = x.goal;
const gColor = /^#[0-9a-fA-F]{6}$/.test(g.color || '') ? g.color : FIN_GREEN;
const target = Number(g.target) || 0;
const pct = target ? Math.max(0, Math.min(100, Math.round(x.balance / target * 100))) : 0;
const reached = target && x.balance >= target;
const forecast = finGoalForecast(x);
const kind = finGoalKind(g);
return `
      <div class="fin-goal rounded-xl border border-ink/10 p-3 cursor-pointer hover:bg-ink/5 transition" data-goal="${escapeHtml(g.id)}" role="button" tabindex="0" aria-label="${escapeHtml((tk('depot.position') + ' ') + (g.name || '') + ' bearbeiten')}">
        <div class="flex items-center gap-3">
          <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl" style="background:${gColor}22">${escapeHtml(g.icon || finKindInfo(kind).icon)}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(g.name || tk('depot.position'))}</span>
            <span class="block text-xs text-ink/50 truncate">${target ? tk('depot.ofTarget', { amount: fmtEur(x.balance), target: fmtEur0(target) }) : `${fmtEur(x.balance)} ${x.etf ? tk('depot.value') : tk('depot.saved')}`}${kind !== 'goal' ? ' · ' + escapeHtml(finKindInfo(kind).label) : ''}</span>
            ${x.etf ? `<span class="block text-[11px] truncate"><span class="text-ink/45">${escapeHtml(tk('depot.paidInLower', { amount: fmtEur(x.etf.invested) }))} · </span><span style="color:${x.etf.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(x.etf.gain)}${x.etf.invested > 0 ? ' (' + finFmtPct(x.etf.gainPct) + ')' : ''}</span></span>` : ''}
          </span>
          ${target ? `<span class="shrink-0 text-sm font-semibold" style="color:${gColor}">${reached ? '✓' : pct + ' %'}</span>` : ''}
        </div>
        ${target ? `<div class="fin-goal-bar mt-2.5"><span class="${reached ? 'fin-goal-reached' : ''}" style="width:${pct}%;background:${gColor}"></span></div>` : ''}
        ${forecast ? `<div class="text-[11px] text-ink/50 mt-1.5">${escapeHtml(forecast)}</div>` : ''}
        ${(() => { const rl = finGoalRateLine(g.id); return rl ? `<div class="text-[11px] mt-1.5" style="color:${FIN_GREEN}">${escapeHtml(rl)}</div>` : ''; })()}
        <div class="flex gap-2 mt-2.5">
          <button type="button" data-goal-act="in" class="flex-1 px-2 py-1.5 rounded-lg bg-ink/5 text-xs hover:text-pine transition">${escapeHtml(tk('fin.add.deposit'))}</button>
          <button type="button" data-goal-act="out" class="flex-1 px-2 py-1.5 rounded-lg bg-ink/5 text-xs hover:text-pine transition">${escapeHtml(tk('depot.withdraw'))}</button>
        </div>
      </div>`;
}).join('');
const unassignedHtml = (ov.unassigned !== 0 || (!ov.goals.length && ov.unassignedCount)) ? `
    <button type="button" id="finSaveUnassigned" class="w-full flex items-center gap-3 mt-3 pt-3 border-t border-ink/10 text-left">
      <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl bg-ink/5">🐷</span>
      <span class="flex-1 min-w-0">
        <span class="block text-sm font-medium">${escapeHtml(tk('depot.withoutPosition'))}</span>
        <span class="block text-xs text-ink/50">${ov.goals.length ? tk('depot.assignPositionWhenEditing') : tk('depot.transactionsAssignedOnlyDepot')}</span>
      </span>
      <span class="shrink-0 text-sm font-semibold">${fmtEur(ov.unassigned)}</span>
    </button>` : '';
pane.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <button type="button" id="finDepotBack" class="fin-depot-back px-2.5 py-1.5 rounded-lg text-sm text-ink/60 hover:text-pine hover:bg-ink/5 transition">${escapeHtml(tk('depot.allDepots'))}</button>
      <button type="button" id="finDepotEdit" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.editDepot'))}</button>
    </div>

    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40 truncate">${escapeHtml(finDepotSub(d))}</div>
          <div class="font-head text-lg truncate">${escapeHtml(d.name || tk('depot.mainName'))}</div>
          <div class="font-head text-3xl" style="color:${ov.total >= 0 ? FIN_GREEN : FIN_RED}">${fmtEur(ov.total)}</div>
          ${gainLine ? `<div class="text-xs text-ink/50 mt-0.5">${gainLine}</div>` : ''}
          <div class="text-xs text-ink/50 mt-0.5">${finSavingsMonthLine(ms)}</div>
          ${incl ? '' : ('<div class="mt-1.5"><span class="fin-depot-tag out">' + escapeHtml(tk('depot.notYourTotalOverview')) + '</span></div>')}
        </div>
        <span class="shrink-0 w-12 h-12 rounded-full grid place-items-center text-2xl" style="background:${color}22" aria-hidden="true">${escapeHtml(d.icon || '💼')}</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        ${finTile(tk('depot.savingsPlan2'), rt.rate ? fmtEur(rt.rate) : '–', rt.rate ? tk('depot.perMonthRecurring', { v: rt.count }) : tk('depot.noRecurring'))}
        ${finTile(tk('depot.month'), `<span style="color:${ms.monthNet >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(ms.monthNet)}</span>`, 'netto')}
        ${finTile(tk('depot.6Months'), fmtEur0(bars.avg6), tk('depot.perMonth'))}
        ${finTile(tk('depot.positions'), String(ov.goals.length), ov.goals.filter(x => x.etf).length ? tk('depot.withPrice', { v: ov.goals.filter(x => x.etf).length }) : tk('depot.withoutPrice'))}
      </div>
      ${finSavingsButtonsHtml()}
    </div>

    ${finEtfDepotHtml(ov)}

    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('depot.positions'))}</h3>
        <div class="flex items-center gap-2">
          <button type="button" id="finImportBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" title="${escapeHtml(tk('depot.importDepotTransactionsFrom'))}">${escapeHtml(tk('depot.import2'))}</button>
          <button type="button" id="finAddGoalBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.position2'))}</button>
        </div>
      </div>
      ${ov.goals.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${goalCards}</div>`
        : ('<p class="text-sm text-ink/45">' + escapeHtml(tk('depot.createPositionEtfShare')) + '</p>')}
      ${unassignedHtml}
    </div>

    ${finSavingsBarsCard(bars)}
    ${finSavingsRecentCard(ov, false)}`;
finWireSavingsPane(pane, d.id);
pane.querySelector('#finDepotBack').addEventListener('click', () => finOpenDepot(null));
pane.querySelector('#finDepotEdit').addEventListener('click', () => openDepotModal(d.id));
pane.querySelector('#finAddGoalBtn').addEventListener('click', () => openGoalModal(null, d.id));
pane.querySelector('#finImportBtn').addEventListener('click', () => openImportModal(d.id));
finWireEtfDepot(pane);
}
 
let editingGoalId = null;
let goalSaving = false;

function finGoalRatePlans(goalId, todayIso = finTodayIso()) {
if (!goalId) return [];
return finance.recurring.filter(r => r.category === FIN_SAVINGS_CATEGORY && !r.allowanceFor
&& finRecIsRunning(r, todayIso) && finResolveSavingsLink(r) === 'position:' + goalId);
}

function finGoalRateLine(goalId) {
const todayIso = finTodayIso();
const plans = finGoalRatePlans(goalId, todayIso);
if (!plans.length) return '';
return plans.map(r => {
const next = finRecNext(r, todayIso);
const iv = finIntervalInfo(finRecInterval(r)).label;
return `🔁 ${fmtEur(finRecurringAmountFor(r, next || todayIso))} ${iv.charAt(0).toLowerCase() + iv.slice(1)}${next ? ' · ' + tk('depot.nextLower', { date: finDayLabel(next) }) : ''}`;
}).join(' · ');
}
function updateGoalRateInfo() {
const info = document.getElementById('finGoalRateInfo');
const raw = String(document.getElementById('finGoalRateAmount').value || '').trim();
const amount = raw ? parseEuro(raw) : 0;
const interval = document.getElementById('finGoalRateInterval').value || 'monthly';
const start = document.getElementById('finGoalRateStart').value;
const plan = editingGoalId ? finGoalRatePlans(editingGoalId)[0] : null;
info.style.color = '';
if (!raw) {
info.textContent = plan
? tk('depot.leavingEmptyEndsSavings')
: tk('depot.planHint', { amount: fmtEur0(250) });
return;
}
if (!(amount > 0)) {
info.textContent = tk('depot.pleaseEnterPositiveAmount');
info.style.color = FIN_RED;
return;
}
if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) { info.textContent = tk('depot.pleaseChooseDayFirst'); return; }
const probe = { start, interval };
const next = finRecNext(probe);
info.textContent = tk('depot.planInfo', { amount: fmtEur(amount), rhythm: finRecDescribe(probe) }) + (next ? ' ' + tk('fin.rec.next', { date: finDayLabel(next) }) : '');
info.style.color = FIN_GREEN;
}
function openGoalModal(goalId = null, depotId = null) {
const g = goalId ? finGoal(goalId) : null;
editingGoalId = g ? g.id : null;
const kind = g ? finGoalKind(g) : 'etf';
document.getElementById('finGoalTitle').textContent = g ? tk('depot.editPosition') : tk('depot.newPosition2');

const ds = finDepots();
const depotSel = document.getElementById('finGoalDepot');
depotSel.innerHTML = ds.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(finDepotLabel(d) + (d.type === 'junior' ? ' (Junior)' : ''))}</option>`).join('');
depotSel.value = g ? finGoalDepotId(g) : ((depotId && finDepot(depotId)) ? depotId : (finSavingsDepot || finFallbackDepotId()));
document.getElementById('finGoalDepotWrap').classList.toggle('hidden', ds.length < 2);

document.getElementById('finGoalKind').innerHTML = FIN_GOAL_KINDS.map(k => `<option value="${k.id}">${escapeHtml(k.icon + ' ' + k.label)}</option>`).join('');
document.getElementById('finGoalKind').value = kind;
document.getElementById('finGoalName').value = g ? (g.name || '') : '';
document.getElementById('finGoalIcon').value = g ? (g.icon || finKindInfo(kind).icon) : finKindInfo(kind).icon;
document.getElementById('finGoalColor').value = (g && /^#[0-9a-fA-F]{6}$/.test(g.color || '')) ? g.color : FIN_GOAL_COLORS[finance.savingsGoals.length % FIN_GOAL_COLORS.length];
document.getElementById('finGoalTarget').value = g ? euroInputValue(g.target) : '';
document.getElementById('finGoalDate').value = g && g.targetDate ? g.targetDate : '';
document.getElementById('finGoalStart').value = g && Number(g.startBalance) ? euroInputValue(g.startBalance) : '';
document.getElementById('finGoalIsin').value = g && g.isin ? g.isin : '';
document.getElementById('finGoalShares').value = g && Number(g.startShares) ? numDec(String(g.startShares)) : '';
document.getElementById('finGoalIsinInfo').classList.add('hidden');
updateGoalEtfUi();
if (g && finIsEtfGoal(g)) finShowIsinInfo(finQuotes[g.isin]);
const trades = g ? finance.etfTrades.filter(t => t.goal === g.id) : [];
document.getElementById('finGoalImportBox').classList.toggle('hidden', !trades.length);
if (trades.length) {
const buys = trades.filter(t => t.type !== 'sell');
const sum = buys.reduce((t, x) => t + (Number(x.amount) || 0), 0);
const until = g.importedUntil ? new Date(g.importedUntil + 'T00:00:00').toLocaleDateString(sysLocale()) : '';
document.getElementById('finGoalImportInfo').textContent =
tk('depot.importedTransactionsPurchasesSavings', { v: trades.length, v2: buys.length, amount: fmtEur(sum), v3: until ? ' ' + tk('depot.untilDate', { date: until }) : '' });
}

const plans = g ? finGoalRatePlans(g.id) : [];
const plan = plans[0] || null;
const todayIso = finTodayIso();
document.getElementById('finGoalRateAmount').value = plan ? euroInputValue(finRecurringAmountFor(plan, todayIso)) : '';
document.getElementById('finGoalRateInterval').value = plan ? finRecInterval(plan) : 'monthly';
document.getElementById('finGoalRateStart').value = plan ? (finRecStart(plan) || todayIso) : todayIso;
document.getElementById('finGoalRateStartLabel').textContent = plan ? tk('depot.runningSinceFirstExecution') : tk('depot.firstExecution');
document.getElementById('finGoalRateState').textContent = plans.length > 1 ? tk('depot.runningHereFirst', { v: plans.length }) : (plan ? tk('depot.running') : '');
updateGoalRateInfo();
document.getElementById('finGoalError').classList.add('hidden');
document.getElementById('deleteFinGoalBtn').classList.toggle('hidden', !g);
document.getElementById('chatFinGoalBtn').classList.toggle('hidden', !(g && typeof paCanShare === 'function' && paCanShare()));
renderGoalIconPicker();
document.getElementById('finGoalModal').classList.remove('hidden');
armModalSnapshot('finGoalModal');
if (!g && !isMobile()) setTimeout(() => document.getElementById('finGoalName').focus(), 50);
}
function updateGoalEtfUi() {
const kind = document.getElementById('finGoalKind').value;
const etf = kind !== 'goal';
const word = etf ? finKindInfo(kind).label.split(' / ')[0] : tk('depot.savingsGoal');
document.getElementById('finGoalEtfOpts').classList.toggle('hidden', !etf);
document.getElementById('finGoalKindHint').textContent = etf
? tk('depot.depositsAreConvertedInto')
: tk('depot.classicSavingsGoalWithout');
document.getElementById('finGoalName').placeholder = etf ? tk('depot.eGMsciWorld') : tk('depot.eGHolidayEmergency');
document.getElementById('finGoalSharesLabel').textContent = kind === 'share' ? tk('depot.unitsAlreadyDepot') : tk('depot.sharesAlreadyDepot');
document.getElementById('finGoalStartLabel').textContent = etf ? tk('depot.alreadyPaid') : tk('depot.alreadySaved');
document.getElementById('finGoalStartHint').textContent = etf
? tk('depot.alreadyPaidWhatYou', { word })
: tk('depot.alreadySavedMoneyThat');
}
function finShowIsinInfo(q, errText) {
const el = document.getElementById('finGoalIsinInfo');
if (errText) { el.textContent = errText; el.style.color = FIN_RED; el.classList.remove('hidden'); return; }
if (!q) { el.classList.add('hidden'); return; }
if (q.price > 0) {
const d = q.priceDate ? new Date(q.priceDate + 'T00:00:00').toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
el.textContent = `✓ ${q.name ? q.name + ' · ' : ''}${tk('depot.priceIs', { amount: fmtEur(q.price) })}${q.currency && q.currency !== 'EUR' ? ' (' + q.currency + ')' : ''}${d ? ' · ' + tk('depot.asOfDate', { date: d }) : ''}`;
el.style.color = FIN_GREEN;
} else {
el.textContent = q.error ? tk('depot.noPriceFoundErr', { error: q.error }) : tk('depot.noPriceFound');
el.style.color = FIN_RED;
}
el.classList.remove('hidden');
}
async function checkGoalIsin() {
const inp = document.getElementById('finGoalIsin');
const isin = finNormIsin(inp.value);
inp.value = isin;
if (!finValidIsin(isin)) { finShowIsinInfo(null, tk('depot.thatNotValidIsin')); return; }
const btn = document.getElementById('finGoalIsinCheck');
btn.disabled = true;
btn.textContent = tk('settings.system.checking');
try {
const r = await finPost('/api/pinn/quotes', { isins: [{ isin, from: finIsoAddDays(finTodayIso(), -30) }], fresh: true });
const k = (r.quotes || {})[isin];
if (k && k.price > 0) {
const old = finQuotes[isin];

if (!old || !old.histFrom || old.histFrom > k.histFrom) finQuotes[isin] = { ...k, loadedAt: Date.now() };
else finQuotes[isin] = { ...old, price: k.price, prev: k.prev, priceDate: k.priceDate, fetchedAt: k.fetchedAt, name: k.name || old.name, source: k.source, error: '' };
finQuotesSave();
const nameInp = document.getElementById('finGoalName');
if (!nameInp.value.trim() && k.name) nameInp.value = k.name.slice(0, 40);
const iconInp = document.getElementById('finGoalIcon');
if (iconInp.value.trim() === '🎯') { iconInp.value = finKindInfo(document.getElementById('finGoalKind').value).icon; renderGoalIconPicker(); }
}
finShowIsinInfo(k || { error: tk('depot.noAnswer') });
} catch (err) {
finShowIsinInfo(null, (err instanceof TypeError || err.retry) ? tk('common.noConnection') : err.message);
} finally {
btn.disabled = false;
btn.textContent = tk('depot.checkPrice');
}
}
function renderGoalIconPicker() {
const cur = document.getElementById('finGoalIcon').value.trim();
const wrap = document.getElementById('finGoalIconPicker');
wrap.innerHTML = FIN_GOAL_ICONS.map(ic => `<button type="button" class="fin-icon-pick w-9 h-9 rounded-lg border border-ink/10 grid place-items-center text-lg hover:border-pine transition ${ic === cur ? 'active' : ''}" data-icon="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`).join('');
wrap.querySelectorAll('.fin-icon-pick').forEach(b => b.addEventListener('click', () => {
document.getElementById('finGoalIcon').value = b.dataset.icon;
renderGoalIconPicker();
}));
}

function finOpenGoalRef(id) {
const g = finGoal(id);
setView('finance');
finSetTab('savings');
if (!g) return false;
openGoalModal(g.id);
return true;
}
function closeGoalModal() {
document.getElementById('finGoalModal').classList.add('hidden');
editingGoalId = null;
}
async function saveGoalFromModal() {
if (goalSaving) return;
const errEl = document.getElementById('finGoalError');
const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
const name = document.getElementById('finGoalName').value.replace(/\s+/g, ' ').trim().slice(0, 40);
if (!name) return showErr(tk('common.needName'));
const targetRaw = document.getElementById('finGoalTarget').value.trim();
const target = targetRaw ? parseEuro(targetRaw) : null;
if (targetRaw && !(target > 0)) return showErr(tk('depot.pleaseEnterValidTarget'));
const startRaw = document.getElementById('finGoalStart').value.trim();
const startBalance = startRaw ? parseEuro(startRaw) : 0;
if (startRaw && (!isFinite(startBalance) || startBalance < 0)) return showErr(tk('depot.pleaseEnterValidAmount'));
const targetDate = document.getElementById('finGoalDate').value;
const kind = document.getElementById('finGoalKind').value;
const isEtf = kind !== 'goal';
const depotSel = document.getElementById('finGoalDepot').value;
const depot = finDepot(depotSel) ? depotSel : finFallbackDepotId();
const isin = finNormIsin(document.getElementById('finGoalIsin').value);
if (isEtf && !finValidIsin(isin)) return showErr(tk('depot.pleaseEnterValidIsin'));
const startShares = isEtf ? finParseShares(document.getElementById('finGoalShares').value) : 0;
if (isEtf && !isFinite(startShares)) return showErr(tk('depot.pleaseEnterValidNumber'));

const rateRaw = document.getElementById('finGoalRateAmount').value.trim();
const rate = rateRaw ? parseEuro(rateRaw) : 0;
if (rateRaw && !(rate > 0)) return showErr(tk('depot.pleaseEnterPositiveAmount2'));
if (rate > 1000000) return showErr(tk('depot.savingsPlanTooLarge'));
const rateInterval = FIN_INTERVALS.some(i => i.id === document.getElementById('finGoalRateInterval').value) ? document.getElementById('finGoalRateInterval').value : 'monthly';
const rateStart = document.getElementById('finGoalRateStart').value;
if (rate > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(rateStart)) return showErr(tk('depot.pleaseChooseDayFirst2'));
const oldGoal = editingGoalId ? finGoal(editingGoalId) : null;
const ratePlan = oldGoal ? (finGoalRatePlans(oldGoal.id)[0] || null) : null;
let rateApplyFrom = null;
if (ratePlan && !(rate > 0)) {
if (!confirm(tk('depot.savingsPlanWillEnded'))) return;
} else if (ratePlan) {
const scope = finScopeNeeded(ratePlan, rate, rateStart, rateInterval);
if (scope) {
goalSaving = true;
let answer = null;
try {
answer = await finAskChangeScope({ ...scope, newAmount: rate, start: rateStart, saving: true, title: ratePlan.title || name });
} finally {
goalSaving = false;
}
if (!answer) return; 
rateApplyFrom = answer.from;
}
}
const data = {
depot,
kind: FIN_GOAL_KINDS.some(k => k.id === kind) ? kind : 'goal',
isin: isEtf ? isin : '',
startShares: isEtf ? startShares : 0,
name,
icon: document.getElementById('finGoalIcon').value.trim() || '🎯',
color: /^#[0-9a-fA-F]{6}$/.test(document.getElementById('finGoalColor').value) ? document.getElementById('finGoalColor').value : FIN_GREEN,
target: target > 0 ? target : null,
targetDate: /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : '',
startBalance: finRound(startBalance),
};
let goalId = editingGoalId;
if (goalId) {
finance.savingsGoals = finance.savingsGoals.map(g => g.id === goalId ? { ...g, ...data } : g);
} else {
goalId = 'g' + newRecordId().slice(0, 12);
finance.savingsGoals = [...finance.savingsGoals, { id: goalId, created: finTodayIso(), ...data }];
}


let rateToast = '';
if (rate > 0) {
const keepTitle = ratePlan && ratePlan.title && ratePlan.title !== tk('depot.savingsPlan2') && !(oldGoal && ratePlan.title === oldGoal.name);
finUpsertRecurring(ratePlan ? ratePlan.id : null, {
title: keepTitle ? ratePlan.title : name,
amount: finRound(rate),
category: FIN_SAVINGS_CATEGORY,
paidBy: ratePlan ? (ratePlan.paidBy || '') : ((currentMember() && currentMember().id) || ''),
note: ratePlan ? (ratePlan.note || '') : '',
link: 'position:' + goalId,
interval: rateInterval,
start: rateStart,
}, rateApplyFrom);
rateToast = ` ${tk('depot.savingsPlan3', { amount: fmtEur(rate), v: finRecDescribe({ start: rateStart, interval: rateInterval }) })}`;
} else if (ratePlan) {
finEndRecurring(ratePlan.id);
rateToast = (' ' + tk('depot.savingsPlanEnded'));
}
persistState();
closeGoalModal();
renderFinance();
renderFinRecurringEditor();
if (data.isin) loadEtfQuotes(true, [data.isin]);
finShowToast(tk('depot.positionSaved', { name, rateToast }));
}
function deleteGoalFromModal() {
const g = finGoal(editingGoalId);
if (!g) return;
const extra = Number(g.startBalance) > 0 ? ` ${tk('depot.startingBalanceDropped', { amount: fmtEur(g.startBalance) })}` : '';
const nTrades = finance.etfTrades.filter(t => t.goal === g.id).length;
const extraTrades = nTrades ? ` ${tk('depot.importedDepotTransactionsWill', { nTrades })}` : '';
if (!confirm(tk('depot.deletePositionAssociatedTransactions', { name: g.name, extra, extraTrades }))) return;

finRelinkSavings('position:' + g.id, 'depot:' + finGoalDepotId(g));
finance.savingsGoals = finance.savingsGoals.filter(x => x.id !== g.id);
finance.etfTrades = finance.etfTrades.filter(t => t.goal !== g.id);
persistState();
closeGoalModal();
renderFinance();
finShowToast(tk('depot.positionDeleted'));
}

function finRelinkSavings(fromLink, toLink) {
finance.recurring = finance.recurring.map(r => r.link === fromLink ? { ...r, link: toLink } : r);
expenses.filter(e => e.link === fromLink && e.category === FIN_SAVINGS_CATEGORY).forEach(e => {
const { pending, ...rest } = e;
finQueueSave({ ...rest, link: toLink });
});
}
 
let editingDepotId = null;
let depotModalType = 'depot';
function openDepotModal(depotId = null) {
const d = depotId ? finDepot(depotId) : null;
editingDepotId = d ? d.id : null;
depotModalType = d && d.type === 'junior' ? 'junior' : 'depot';
document.getElementById('finDepotTitle').textContent = d ? tk('depot.editDepot2') : tk('depot.newDepot');
document.getElementById('finDepotName').value = d ? (d.name || '') : '';
document.getElementById('finDepotIcon').value = d ? (d.icon || '💼') : '💼';
document.getElementById('finDepotColor').value = d ? finDepotColor(d) : FIN_DEPOT_COLORS[finDepots().length % FIN_DEPOT_COLORS.length];
document.getElementById('finDepotBank').value = d ? (d.bank || '') : '';
document.getElementById('finDepotIncluded').checked = d ? finDepotIncluded(d.id) : true;
const kidSel = document.getElementById('finDepotKid');
kidSel.innerHTML = ('<option value="">' + escapeHtml(tk('depot.notAssignedChildYet')) + '</option>')
+ finKidCandidates().map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('');
kidSel.value = d && d.kid && memberById(d.kid) ? d.kid : '';
document.getElementById('finDepotError').classList.add('hidden');
document.getElementById('deleteFinDepotBtn').classList.toggle('hidden', !d);

document.getElementById('finDepotTypeJuniorBtn').classList.toggle('hidden', wgHidesKids() && depotModalType !== 'junior');
updateDepotModalUi();
document.getElementById('finDepotModal').classList.remove('hidden');
armModalSnapshot('finDepotModal');
if (!d && !isMobile()) setTimeout(() => document.getElementById('finDepotName').focus(), 50);
}
function updateDepotModalUi() {
const junior = depotModalType === 'junior';
document.querySelectorAll('.fin-depot-type-btn').forEach(b => {
const on = b.dataset.depotType === depotModalType;
b.classList.toggle('active', on);
b.setAttribute('aria-selected', on ? 'true' : 'false');
});
document.getElementById('finDepotKidWrap').classList.toggle('hidden', !junior);
const kid = junior ? memberById(document.getElementById('finDepotKid').value) : null;
document.getElementById('finDepotName').placeholder = junior ? (kid ? tk('depot.juniorPhKid', { name: memberLabelRaw(kid) }) : tk('depot.juniorPh')) : tk('depot.eGMyDepot');
renderDepotIconPicker();
}
function setDepotModalType(type) {
if (type !== 'depot' && type !== 'junior') return;
depotModalType = type;
const icon = document.getElementById('finDepotIcon');
if (type === 'junior' && ['💼', '🏦', ''].includes(icon.value.trim())) icon.value = '🧒';
if (type === 'depot' && ['🧒', '👧', '👦', '🐣', ''].includes(icon.value.trim())) icon.value = '💼';
updateDepotModalUi();
}
function renderDepotIconPicker() {
const cur = document.getElementById('finDepotIcon').value.trim();
const wrap = document.getElementById('finDepotIconPicker');
wrap.innerHTML = FIN_DEPOT_ICONS.map(ic => `<button type="button" class="fin-icon-pick w-9 h-9 rounded-lg border border-ink/10 grid place-items-center text-lg hover:border-pine transition ${ic === cur ? 'active' : ''}" data-icon="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`).join('');
wrap.querySelectorAll('.fin-icon-pick').forEach(b => b.addEventListener('click', () => {
document.getElementById('finDepotIcon').value = b.dataset.icon;
renderDepotIconPicker();
}));
}
function closeDepotModal() {
document.getElementById('finDepotModal').classList.add('hidden');
editingDepotId = null;
}
function saveDepotFromModal() {
const errEl = document.getElementById('finDepotError');
const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
const junior = depotModalType === 'junior';
const kidId = junior ? document.getElementById('finDepotKid').value : '';
const kid = kidId ? memberById(kidId) : null;
let name = document.getElementById('finDepotName').value.replace(/\s+/g, ' ').trim().slice(0, 40);
if (!name && junior) name = (tk('depot.juniorDepot') + (kid ? ' ' + memberLabelRaw(kid) : '')).slice(0, 40);
if (!name) return showErr(tk('common.needName'));
const color = document.getElementById('finDepotColor').value;
const data = {
name,
icon: document.getElementById('finDepotIcon').value.trim() || (junior ? '🧒' : '💼'),
color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#3D5A80',
type: junior ? 'junior' : 'depot',
kid: kid ? kid.id : '',
bank: document.getElementById('finDepotBank').value.replace(/\s+/g, ' ').trim().slice(0, 40),
};
let id = editingDepotId;
if (id) {
finance.depots = finance.depots.map(d => d.id === id ? { ...d, ...data } : d);
} else {
id = 'd' + newRecordId().slice(0, 12);
finance.depots = [...finance.depots, { id, created: finTodayIso(), ...data }];
}


finance.savingsGoals = finance.savingsGoals.map(g => (g.depot && finDepot(g.depot)) ? g : { ...g, depot: finGoalDepotId(g) });
persistState();
const wantIncl = document.getElementById('finDepotIncluded').checked;
if (wantIncl !== finDepotIncluded(id)) finSetDepotIncluded(id, wantIncl);
const isNew = !editingDepotId;
closeDepotModal();
if (isNew) finSavingsDepot = id; 
renderFinance();
finShowToast(junior ? tk('depot.juniorSaved', { name }) : tk('depot.depotSaved', { name }));
}
function deleteDepotFromModal() {
const d = finDepot(editingDepotId);
if (!d) return;
const others = finDepots().filter(x => x.id !== d.id);
if (!others.length) {
const errEl = document.getElementById('finDepotError');
errEl.textContent = tk('depot.lastDepotCannotDeleted');
errEl.classList.remove('hidden');
return;
}
const target = others.find(x => x.id === FIN_MAIN_DEPOT) || others[0];
const goals = finGoalsInDepot(d.id);
const moveTxt = ' ' + (goals.length ? tk('depot.movePositionsN', { n: goals.length, name: target.name || tk('depot.mainName') }) : tk('depot.moveEntries', { name: target.name || tk('depot.mainName') }));
if (!confirm(tk('depot.deleteDepot', { name: d.name || tk('depot.mainName'), moveTxt }))) return;
finance.savingsGoals = finance.savingsGoals.map(g => finGoalDepotId(g) === d.id ? { ...g, depot: target.id } : g);
finRelinkSavings('depot:' + d.id, 'depot:' + target.id);
finance.depots = finance.depots.filter(x => x.id !== d.id);

finance.savingsGoals = finance.savingsGoals.map(g => (g.depot && finDepot(g.depot)) ? g : { ...g, depot: target.id });
persistState();
if (finDepotsOut.includes(d.id)) finSetDepotIncluded(d.id, true);
closeDepotModal();
if (finSavingsDepot === d.id) finSavingsDepot = null;
renderFinance();
finShowToast(tk('depot.depotDeleted'));
}
 
function initSavingsAndAllowanceUi() {

document.getElementById('closeFinGoalBtn').addEventListener('click', () => attemptCloseModal('finGoalModal', closeGoalModal));
document.getElementById('cancelFinGoalBtn').addEventListener('click', () => attemptCloseModal('finGoalModal', closeGoalModal));
document.getElementById('saveFinGoalBtn').addEventListener('click', saveGoalFromModal);
document.getElementById('finGoalRateAmount').addEventListener('input', updateGoalRateInfo);
document.getElementById('finGoalRateInterval').addEventListener('change', updateGoalRateInfo);
document.getElementById('finGoalRateStart').addEventListener('change', updateGoalRateInfo);
document.getElementById('deleteFinGoalBtn').addEventListener('click', deleteGoalFromModal);
document.getElementById('chatFinGoalBtn').addEventListener('click', () => {
const g = editingGoalId ? finGoal(editingGoalId) : null;
if (g) paShare({ k: 'goal', id: g.id, ti: String(g.name || '').trim() }, closeGoalModal);
});
document.getElementById('finGoalIcon').addEventListener('input', renderGoalIconPicker);
document.getElementById('finGoalKind').addEventListener('change', () => {
updateGoalEtfUi();

const icon = document.getElementById('finGoalIcon');
if (FIN_GOAL_KINDS.some(k => k.icon === icon.value.trim())) {
icon.value = finKindInfo(document.getElementById('finGoalKind').value).icon;
renderGoalIconPicker();
}
});
document.getElementById('finGoalIsinCheck').addEventListener('click', checkGoalIsin);
document.getElementById('finGoalIsin').addEventListener('input', (e) => {
const v = finNormIsin(e.target.value);
if (v !== e.target.value) e.target.value = v;
document.getElementById('finGoalIsinInfo').classList.add('hidden');
});
document.getElementById('finGoalIsin').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); checkGoalIsin(); } });
document.getElementById('finGoalName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveGoalFromModal(); } });
wireModalOutsideClick('finGoalModal', closeGoalModal);
document.getElementById('finGoalImportClear').addEventListener('click', () => { if (editingGoalId) removeGoalImports(editingGoalId); });

document.getElementById('closeFinDepotBtn').addEventListener('click', () => attemptCloseModal('finDepotModal', closeDepotModal));
document.getElementById('cancelFinDepotBtn').addEventListener('click', () => attemptCloseModal('finDepotModal', closeDepotModal));
document.getElementById('saveFinDepotBtn').addEventListener('click', saveDepotFromModal);
document.getElementById('deleteFinDepotBtn').addEventListener('click', deleteDepotFromModal);
document.querySelectorAll('.fin-depot-type-btn').forEach(b => b.addEventListener('click', () => setDepotModalType(b.dataset.depotType)));
document.getElementById('finDepotKid').addEventListener('change', updateDepotModalUi);
document.getElementById('finDepotIcon').addEventListener('input', renderDepotIconPicker);
document.getElementById('finDepotName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveDepotFromModal(); } });
wireModalOutsideClick('finDepotModal', closeDepotModal);

document.getElementById('finImportFile').addEventListener('change', (e) => {
finImportReadFile(e.target.files && e.target.files[0]).catch(err => {
const el = document.getElementById('finImportError');
el.textContent = (tk('depot.fileCouldNotRead') + ' ') + err.message;
el.classList.remove('hidden');
});
});
document.getElementById('finImportDepot').addEventListener('change', finImportDepotChanged);
document.getElementById('closeFinImportBtn').addEventListener('click', closeImportModal);
document.getElementById('cancelFinImportBtn').addEventListener('click', closeImportModal);
document.getElementById('saveFinImportBtn').addEventListener('click', saveImportFromModal);
document.getElementById('finImportModal').addEventListener('click', (e) => {
if (e.target.id !== 'finImportModal') return;
if (finImport && !confirm(tk('depot.cancelImport'))) return;
closeImportModal();
});


document.getElementById('expenseTitleInput').addEventListener('input', (e) => {
if (expenseModalCategory !== FIN_SAVINGS_CATEGORY || expenseLinkTouched) return;
const did = expenseDepotTouched ? finLinkDepotId(expenseModalLink) : null;
const g = finMatchGoalByText(e.target.value, did);
let want;
if (g) want = 'position:' + g.id;
else if (expenseLinkAuto) want = 'depot:' + (did || finLinkDepotId(expenseModalLink));
else return;
if (want === expenseModalLink) return;
expenseModalLink = want;
expenseLinkAuto = !!g;
updateExpenseLinkUi();
});
document.getElementById('expenseDepotSelect').addEventListener('change', onExpenseDepotChanged);

document.getElementById('closeFinAllowanceBtn').addEventListener('click', () => attemptCloseModal('finAllowanceModal', closeAllowanceModal));
document.getElementById('cancelFinAllowanceBtn').addEventListener('click', () => attemptCloseModal('finAllowanceModal', closeAllowanceModal));
document.getElementById('saveFinAllowanceBtn').addEventListener('click', saveAllowanceFromModal);
document.getElementById('endFinAllowanceBtn').addEventListener('click', endAllowanceFromModal);
document.getElementById('deleteFinAllowanceBtn').addEventListener('click', deleteAllowanceFromModal);
document.getElementById('finAllowanceInterval').addEventListener('change', updateAllowanceModalUi);
document.getElementById('finAllowanceStart').addEventListener('change', updateAllowanceModalUi);
document.getElementById('finAllowanceTrack').addEventListener('change', updateAllowanceModalUi);
document.getElementById('finAllowanceKidSelect').addEventListener('change', () => { setAllowanceShowCheckbox(); updateAllowanceModalUi(); });
document.getElementById('finAllowanceAmount').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveAllowanceFromModal(); } });
wireModalOutsideClick('finAllowanceModal', closeAllowanceModal);

document.querySelectorAll('.fin-pocket-kind-btn').forEach(b => b.addEventListener('click', () => { pocketKind = b.dataset.kind; updatePocketModalUi(); }));
document.getElementById('closeFinPocketBtn').addEventListener('click', () => attemptCloseModal('finPocketModal', closePocketModal));
document.getElementById('cancelFinPocketBtn').addEventListener('click', () => attemptCloseModal('finPocketModal', closePocketModal));
document.getElementById('saveFinPocketBtn').addEventListener('click', savePocketFromModal);
document.getElementById('finPocketAmount').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); savePocketFromModal(); } });
wireModalOutsideClick('finPocketModal', closePocketModal);
}
 
function finShowToast(text, isError = false) {
const el = document.getElementById('finToast');
if (!el) return;
el.textContent = text;
el.style.background = isError ? FIN_RED : '';
el.classList.remove('hidden');
clearTimeout(finToastTimer);
finToastTimer = setTimeout(() => el.classList.add('hidden'), isError ? 5000 : 3500);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('savings');

;
/* js/savingsetf.js */




const LS_FIN_QUOTES = 'pinn.quotes.cache';
let finQuotes = (() => {
try { const c = JSON.parse(localStorage.getItem(LS_FIN_QUOTES) || '{}'); return (c && typeof c === 'object') ? c : {}; } catch (e) { return {}; }
})();
let finQuotesLoading = false;
let finQuotesLastLoad = 0;
let finQuotesError = '';
let finEtfChartSel = 'all';
function finNormIsin(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function finValidIsin(s) {
s = String(s || '');
if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(s)) return false;
let digits = '';
for (const c of s) digits += /[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c;
let sum = 0, dbl = false;
for (let i = digits.length - 1; i >= 0; i--) {
let d = Number(digits[i]);
if (dbl) { d *= 2; if (d > 9) d -= 9; }
sum += d;
dbl = !dbl;
}
return sum % 10 === 0;
}
function finParseShares(str) {
let s = String(str == null ? '' : str).replace(/\s/g, '');
if (!s) return 0;
if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
const v = Number(s);
return isFinite(v) && v >= 0 ? Math.round(v * 1e6) / 1e6 : NaN;
}

function finNumLocale() { return (window.PINN_REGION && window.PINN_REGION.locale) || 'en-GB'; }
function finFmtShares(v) { return (Number(v) || 0).toLocaleString(finNumLocale(), { maximumFractionDigits: 4 }); }
function finFmtPct(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString(finNumLocale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' %'; }
function finIsEtfGoal(g) { return !!(g && finValidIsin(g.isin)); }
function finEtfGoals() { return finance.savingsGoals.filter(finIsEtfGoal); }
function finMergeHistory(a, b) {
const map = new Map();
(a || []).forEach(x => map.set(x[0], x[1]));
(b || []).forEach(x => map.set(x[0], x[1]));
return [...map.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1));
}
function finQuotesSave() {
try { localStorage.setItem(LS_FIN_QUOTES, JSON.stringify(finQuotes)); } catch (e) {   }
}

function finPriceAt(q, iso) {
if (!q) return 0;
const h = Array.isArray(q.history) ? q.history : [];
if (!h.length) return q.price > 0 ? q.price : 0;
if (iso > h[h.length - 1][0]) return q.price > 0 ? q.price : h[h.length - 1][1];
let lo = 0, hi = h.length - 1, idx = -1;
while (lo <= hi) {
const mid = (lo + hi) >> 1;
if (h[mid][0] <= iso) { idx = mid; lo = mid + 1; } else hi = mid - 1;
}
if (idx >= 0) return h[idx][1];

const gap = Math.round((new Date(h[0][0] + 'T00:00:00') - new Date(iso + 'T00:00:00')) / 86400000);
return gap <= 10 ? h[0][1] : 0;
}
function finGoalStartDate(g) { return /^\d{4}-\d{2}-\d{2}$/.test(g.created || '') ? g.created : finTodayIso(); }

function finEtfState(g, entries, atIso = finTodayIso()) {
const q = finQuotes[g.isin] || null;
let shares = 0, invested = 0, unpriced = 0;
const startCost = Number(g.startBalance) || 0;
const startShares = Number(g.startShares) || 0;
const startDate = finGoalStartDate(g);
const withStart = startDate <= atIso || atIso === finTodayIso();
if (withStart) {
invested += startCost;
if (startShares > 0) shares += startShares;
else if (startCost) {
const p = finPriceAt(q, startDate);
if (p) shares += startCost / p; else unpriced += startCost;
}
}
entries.forEach(e => {
if (e.date > atIso) return;
const a = Number(e.amount) || 0;
invested += a;
if (e.shares) { shares += e.shares; return; } 
const p = finPriceAt(q, e.date);
if (p) shares += a / p; else unpriced += a;
});
if (shares < 0 && shares > -1e-6) shares = 0;
const today = finTodayIso();
const price = atIso >= today ? ((q && q.price > 0) ? q.price : finPriceAt(q, atIso)) : finPriceAt(q, atIso);
const value = price ? shares * price + unpriced : invested;
const gain = value - invested;
return {
q, price, shares, unpriced,
invested: finRound(invested), value: finRound(value), gain: finRound(gain),
gainPct: invested > 0 ? gain / invested * 100 : 0,
hasPrice: !!price,
dayPct: (q && q.price > 0 && q.prev > 0) ? (q.price / q.prev - 1) * 100 : null,
};
}

function finEtfTimeline(slots) {
const todayIso = finTodayIso();
let start = todayIso;
slots.forEach(x => {
if ((Number(x.goal.startBalance) || Number(x.goal.startShares)) && finGoalStartDate(x.goal) < start) start = finGoalStartDate(x.goal);
x.entries.forEach(e => { if (e.date < start) start = e.date; });
});
if (start >= todayIso) return [];
const s = new Date(start + 'T00:00:00');
const now = new Date();
const months = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth());
const step = Math.max(1, Math.ceil(months / 48));
const dates = [start];
for (let k = step; k < months + 1; k += step) {
const d = new Date(s.getFullYear(), s.getMonth() + k, 0); 
const iso = isoDate(d);
if (iso > start && iso < todayIso) dates.push(iso);
}
dates.push(todayIso);
return dates.map(date => {
let value = 0, invested = 0;
slots.forEach(x => {
const st = finEtfState(x.goal, x.entries, date);
value += st.value; invested += st.invested;
});
return { date, value: finRound(value), invested: finRound(invested) };
});
}
function finEtfChartSvg(points, heightPx = 150) {
if (points.length < 2) return '';
const W = 320, H = 130;
const max = Math.max(1, ...points.map(p => Math.max(p.value, p.invested))) * 1.06;
const x = i => (i / (points.length - 1) * W).toFixed(1);
const y = v => (H - Math.max(0, v) / max * (H - 6)).toFixed(1);
const line = key => points.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p[key])).join(' ');
const last = points[points.length - 1];
const color = last.value >= last.invested ? FIN_GREEN : FIN_RED;
return `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="block w-full" style="height:${heightPx}px" role="img" aria-label="${escapeHtml(tk('depot.valueDepositsOverTime'))}">
      <path d="${line('value')} L${W} ${H} L0 ${H} Z" fill="${color}" fill-opacity="0.12"></path>
      <path d="${line('invested')}" fill="none" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"></path>
      <path d="${line('value')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>
    </svg>`;
}

async function loadEtfQuotes(force = false, onlyIsins = null) {
if (finQuotesLoading || isCurrentUserGuest()) return;
const goals = finEtfGoals();
const isins = onlyIsins || [...new Set(goals.map(g => g.isin))];
if (!isins.length) return;
if (!force && !onlyIsins && Date.now() - finQuotesLastLoad < 10 * 60 * 1000) return;
const entries = finSavingsEntries();
const todayIso = finTodayIso();
const req = isins.map(isin => {
let ab = finIsoAddDays(todayIso, -30);
goals.filter(g => g.isin === isin).forEach(g => {
const link = 'position:' + g.id;
entries.forEach(e => { if (e.link === link && e.date < ab) ab = e.date; });
if (Number(g.startBalance) && finGoalStartDate(g) < ab) ab = finGoalStartDate(g);
});
ab = finIsoAddDays(ab, -7);
const c = finQuotes[isin];
const hasHist = c && Array.isArray(c.history) && c.history.length && c.histFrom && c.histFrom <= ab;
return { isin, from: ab, until: hasHist ? c.history[c.history.length - 1][0] : '' };
});
finQuotesLoading = true;
if (currentView === 'finance' && finTab === 'savings') finUpdateEtfRefreshBtn();
try {
const r = await finPost('/api/pinn/quotes', { isins: req, fresh: !!force });
Object.values(r.quotes || {}).forEach(k => {
if (!k || !k.isin) return;
if (k.error && typeof serverMessageText === 'function') k.error = serverMessageText(k.error); 
const old = finQuotes[k.isin] || {};
if (!(k.price > 0) && old.price > 0) { finQuotes[k.isin] = { ...old, error: k.error || '' }; return; }
const incoming = Array.isArray(k.history) ? k.history : [];
const history = k.delta ? finMergeHistory(old.history, incoming) : incoming;
const histFrom = k.delta ? (old.histFrom || k.histFrom) : k.histFrom;
finQuotes[k.isin] = { ...k, history, histFrom, loadedAt: Date.now() };
});
finQuotesError = '';
finQuotesSave();
} catch (err) {
finQuotesError = (err instanceof TypeError || err.retry) ? tk('depot.noConnectionServerLast') : err.message;
} finally {
finQuotesLoading = false;
finQuotesLastLoad = Date.now();
if (currentView === 'finance' && finTab === 'savings') renderSavings();
}
}
function finUpdateEtfRefreshBtn() {
const b = document.getElementById('finEtfRefresh');
if (b) b.innerHTML = finQuotesLoading ? '<span class="fin-etf-spin">↻</span>' : '↻';
}
function finEtfDepotHtml(ov) {
const slots = ov.goals.filter(x => x.etf);
if (!slots.length) return '';
const tot = slots.reduce((a, x) => ({ value: a.value + x.etf.value, invested: a.invested + x.etf.invested }), { value: 0, invested: 0 });
const gain = finRound(tot.value - tot.invested);
const gainPct = tot.invested > 0 ? gain / tot.invested * 100 : 0;
const gColor = gain >= 0 ? FIN_GREEN : FIN_RED;
if (finEtfChartSel !== 'all' && !slots.some(x => x.goal.id === finEtfChartSel)) finEtfChartSel = 'all';
const chartSlots = finEtfChartSel === 'all' ? slots : slots.filter(x => x.goal.id === finEtfChartSel);
const points = finEtfTimeline(chartSlots);
const chips = slots.length > 1 ? `<div class="flex flex-wrap gap-1.5 mt-4">
      <button type="button" class="fin-etf-chip px-2.5 py-1 rounded-full border border-ink/15 text-xs ${finEtfChartSel === 'all' ? 'active' : ''}" data-sel="all">${escapeHtml(tk('errorLog.all'))}</button>
      ${slots.map(x => `<button type="button" class="fin-etf-chip px-2.5 py-1 rounded-full border border-ink/15 text-xs ${finEtfChartSel === x.goal.id ? 'active' : ''}" data-sel="${escapeHtml(x.goal.id)}">${escapeHtml((x.goal.icon ? x.goal.icon + ' ' : '') + (x.goal.name || x.goal.isin))}</button>`).join('')}
    </div>` : '';
const firstDate = points.length ? new Date(points[0].date + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' }) : '';
const chart = points.length >= 2 ? `
    <div class="mt-3 text-ink">${finEtfChartSvg(points)}</div>
    <div class="flex justify-between text-[10px] text-ink/40 mt-1"><span>${escapeHtml(firstDate)}</span><span>${tk('bell.today')}</span></div>
    <div class="flex items-center gap-4 mt-2 text-[11px] text-ink/50">
      <span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 rounded" style="background:${points[points.length - 1].value >= points[points.length - 1].invested ? FIN_GREEN : FIN_RED}"></span>${escapeHtml(tk('depot.value'))}</span>
      <span class="inline-flex items-center gap-1.5"><span class="w-3 border-t-2 border-dashed border-ink/40"></span>${escapeHtml(tk('depot.paid'))}</span>
    </div>`
: ('<p class="text-xs text-ink/45 mt-3">' + escapeHtml(tk('depot.historyAppearsAsSoon')) + '</p>');
const rows = slots.map(x => {
const g = x.goal, st = x.etf, q = st.q;
const color = /^#[0-9a-fA-F]{6}$/.test(g.color || '') ? g.color : FIN_GREEN;
let sub = `${escapeHtml(finKindInfo(finGoalKind(g)).label)} · ${escapeHtml(g.isin)} · ${escapeHtml(tk('depot.sharesN', { n: finFmtShares(st.shares) }))}`;
if (st.hasPrice) {
sub += ` ${tk('depot.price', { amount: fmtEur(st.price) })}`;
if (st.dayPct !== null) sub += ` <span style="color:${st.dayPct >= 0 ? FIN_GREEN : FIN_RED}">${st.dayPct >= 0 ? '▲' : '▼'} ${finFmtPct(st.dayPct).replace(/^[+−]/, '')}</span>`;
}
const warn = !st.hasPrice ? `<span class="block text-[11px]" style="color:${FIN_RED}">${escapeHtml(tk('depot.noPriceAtCost'))}${q && q.error ? ' (' + escapeHtml(q.error.slice(0, 80)) + ')' : ''}</span>`
: (q && q.currency && q.currency !== 'EUR') ? `<span class="block text-[11px] text-mustard">${escapeHtml(tk('depot.priceNotConvertedEuros', { v: q.currency }))}</span>` : '';
const imported = g.importedUntil ? `<span class="block text-[11px] text-ink/40 truncate">${escapeHtml(tk('depot.importUntilAfterwardsSavings', { date: new Date(g.importedUntil + 'T00:00:00').toLocaleDateString(sysLocale()) }))}</span>` : '';
return `
      <button type="button" class="fin-etf-row w-full flex items-center gap-3 py-2.5 border-t border-ink/10 first:border-t-0 text-left" data-goal="${escapeHtml(g.id)}">
        <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl" style="background:${color}22">${escapeHtml(g.icon || '📈')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(g.name || (q && q.name) || g.isin)}</span>
          <span class="block text-xs text-ink/50 truncate">${sub}</span>
          ${imported}
          ${warn}
        </span>
        <span class="shrink-0 text-right">
          <span class="block text-sm font-semibold">${fmtEur(st.value)}</span>
          <span class="block text-xs" style="color:${st.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(st.gain)}${st.invested > 0 ? ' · ' + finFmtPct(st.gainPct) : ''}</span>
        </span>
      </button>`;
}).join('');
const fetched = slots.map(x => x.etf.q && x.etf.q.fetchedAt).filter(Boolean).sort().pop();
const priceDates = slots.map(x => x.etf.q && x.etf.q.priceDate).filter(Boolean).sort();
const stand = fetched
? tk('depot.pricesFetched', { time: new Date(fetched).toLocaleString(sysLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }) + (priceDates.length ? ' ' + tk('depot.priceDate', { date: new Date(priceDates[0] + 'T00:00:00').toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' }) }) : '')
: tk('depot.noPricesLoadedYet');
return `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.securities'))}</div>
          <div class="font-head text-3xl">${fmtEur(tot.value)}</div>
          <div class="text-xs text-ink/50 mt-0.5">${escapeHtml(tk('depot.paidIn', { amount: fmtEur(tot.invested) }))} · <b style="color:${gColor}">${finSignedEur(gain)}${tot.invested > 0 ? ' (' + finFmtPct(gainPct) + ')' : ''}</b></div>
        </div>
        <div class="shrink-0 flex items-center gap-2">
        <button type="button" id="finEtfImport" class="w-9 h-9 rounded-lg border border-ink/15 text-ink/60 hover:text-pine hover:border-pine transition grid place-items-center text-base leading-none" aria-label="${escapeHtml(tk('depot.importTransactions'))}" title="${escapeHtml(tk('depot.importTransactions'))}">⤓</button>
        <button type="button" id="finEtfRefresh" class="shrink-0 w-9 h-9 rounded-lg border border-ink/15 text-ink/60 hover:text-pine hover:border-pine transition grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('depot.updatePrices'))}" title="${escapeHtml(tk('depot.updatePrices'))}">${finQuotesLoading ? '<span class="fin-etf-spin">↻</span>' : '↻'}</button>
        </div>
      </div>
      ${chips}
      ${chart}
      <div class="mt-3">${rows}</div>
      ${finQuotesError ? `<p class="text-xs mt-2" style="color:${FIN_RED}">${escapeHtml(finQuotesError)}</p>` : ''}
      <p class="text-[11px] text-ink/40 mt-2">${escapeHtml(stand)}. ${escapeHtml(tk('depot.priceNote'))}</p>
    </div>`;
}
function finWireEtfDepot(pane) {
const btn = pane.querySelector('#finEtfRefresh');
if (btn) btn.addEventListener('click', () => loadEtfQuotes(true));
const impBtn = pane.querySelector('#finEtfImport');
if (impBtn) impBtn.addEventListener('click', () => openImportModal(finSavingsDepot));
pane.querySelectorAll('.fin-etf-chip').forEach(b => b.addEventListener('click', () => { finEtfChartSel = b.dataset.sel; renderSavings(); }));
pane.querySelectorAll('.fin-etf-row').forEach(b => b.addEventListener('click', () => openGoalModal(b.dataset.goal)));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('savingsetf');

;
/* js/allowance.js */


const finOpenKidMoves = new Set(); 
 
function finAllowancePlans(kidId) { return finance.recurring.filter(r => r.allowanceFor === kidId); }
function finCurrentAllowance(kidId, todayIso = finTodayIso()) {
const plans = finAllowancePlans(kidId).filter(r => finRecIsRunning(r, todayIso));
plans.sort((a, b) => (finRecStart(b) || '').localeCompare(finRecStart(a) || ''));
return plans[0] || null;
}
function finPocket(kidId) { return finance.pocketMoney.find(p => p.id === kidId) || null; }

function finPocketState(kidId, todayIso = finTodayIso()) {
const p = finPocket(kidId);
if (!p || !p.track) return null;
const start = /^\d{4}-\d{2}-\d{2}$/.test(p.start || '') ? p.start : '1970-01-01';
const moves = [];
finAllowancePlans(kidId).forEach(r => finRecDates(r, start, todayIso).forEach(d => {
moves.push({ date: d, amount: finRecurringAmountFor(r, d), note: tk('depot.pocketMoney'), auto: true });
}));
finance.pocketLedger.filter(l => l.kid === kidId && l.date >= start && l.date <= todayIso).forEach(l => {
moves.push({ id: l.id, date: l.date, amount: Number(l.amount) || 0, note: l.note || '', expenseId: l.expenseId || '' });
});
moves.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
const balance = finRound((Number(p.startBalance) || 0) + moves.reduce((s, m) => s + m.amount, 0));
return { start, balance, moves };
}

function finIsKidish(m) {
return isKidPageEnabled(m) || finance.recurring.some(r => r.allowanceFor === m.id) || finance.pocketMoney.some(p => p.id === m.id);
}
function finAllowanceKids() { return members.filter(finIsKidish); }
function finKidCandidates() { return members.filter(finIsKidish).concat(members.filter(m => !finIsKidish(m))); }
 
function renderAllowances() {
const pane = document.getElementById('finPaneAllowance');
if (!pane) return;
const todayIso = finTodayIso();
const year = todayIso.slice(0, 4);
const kids = finAllowanceKids();
const monthRange = finPeriodRange('month', 0);
const monthStats = finStats(monthRange);
const kidsCat = monthStats.byCat.find(c => c.cat.id === FIN_KIDS_CATEGORY);
const kidsMonth = kidsCat ? kidsCat.total : 0;
const allowanceMonth = monthStats.entries.reduce((s, e) => {
const r = e.recurringId ? finance.recurring.find(x => x.id === e.recurringId) : null;
return r && r.allowanceFor ? s + (Number(e.amount) || 0) : s;
}, 0);
const perMonth = kids.reduce((s, m) => { const p = finCurrentAllowance(m.id, todayIso); return p ? s + finRecMonthly(p, todayIso) : s; }, 0);
const summary = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.pocketMoneyPerMonth'))}</div>
          <div class="font-head text-2xl">${fmtEur(perMonth)}</div>
          <div class="text-xs text-ink/50">${escapeHtml(tk('depot.convertedAllChildren'))}</div>
        </div>
        <div class="text-right min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('pocket.catKids'))} · ${escapeHtml(monthRange.longShort)}</div>
          <div class="font-head text-2xl" style="color:${kidsMonth > 0 ? FIN_RED : 'inherit'}">${fmtEur(kidsMonth)}</div>
          <div class="text-xs text-ink/50">${escapeHtml(tk('pocket.ofWhich', { amount: fmtEur(allowanceMonth) }))}</div>
        </div>
      </div>
      <button type="button" id="finKidsShowExpenses" class="mt-3 text-xs text-pine">${escapeHtml(tk('depot.seeAllExpensesUnder'))}</button>
    </div>`;
const cards = kids.map(m => {
const plan = finCurrentAllowance(m.id, todayIso);
const pocket = finPocketState(m.id, todayIso);
const name = escapeHtml(memberLabel(m));
let tiles = '';
if (plan) {
const next = finRecNext(plan, todayIso);
const paidYear = finAllowancePlans(m.id).reduce((s, r) => s + finRecDates(r, year + '-01-01', todayIso).reduce((t, d) => t + finRecurringAmountFor(r, d), 0), 0);
tiles = `<div class="grid grid-cols-3 gap-2 mt-3">
        ${finTile(tk('depot.next'), next ? escapeHtml(finDayLabel(next)) : '–', next ? fmtEur(finRecurringAmountFor(plan, next)) : '')}
        ${finTile(tk('depot.perMonth2'), fmtEur(finRecMonthly(plan, todayIso)), tk('depot.converted'))}
        ${finTile(tk('depot.sinceJan'), fmtEur(finRound(paidYear)), tk('depot.paidOut'))}
      </div>`;
}
const others = expenses.filter(e => e.category === FIN_KIDS_CATEGORY && e.link === 'child:' + m.id && e.date && e.date.slice(0, 4) === year && e.date <= todayIso)
.concat(finRecurringEntries(year + '-01-01', todayIso).filter(e => e.link === 'child:' + m.id && e.category === FIN_KIDS_CATEGORY && !(finance.recurring.find(r => r.id === e.recurringId) || {}).allowanceFor))
.reduce((s, e) => s + (Number(e.amount) || 0), 0);
let pocketHtml = '';
if (pocket) {
const open = finOpenKidMoves.has(m.id);
const moves = pocket.moves.slice(0, 10).map(mv => {
const inner = `<span class="truncate">${escapeHtml(finDayLabel(mv.date))} · ${escapeHtml(mv.note || (mv.amount < 0 ? tk('fin.stat.spent') : tk('depot.received')))}${mv.auto ? '' : ' <span class="text-ink/35">✕</span>'}</span><span class="shrink-0 font-semibold" style="color:${mv.amount >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(mv.amount)}</span>`;
return mv.auto
? `<div class="fin-move-row flex items-center justify-between gap-2 text-xs py-1 px-1">${inner}</div>`
: `<button type="button" class="fin-move-row w-full flex items-center justify-between gap-2 text-xs py-1 px-1 rounded-lg hover:bg-white/70 text-left" data-move="${escapeHtml(mv.id)}" title="${escapeHtml(tk('depot.deleteEntry'))}">${inner}</button>`;
}).join('');
pocketHtml = `
        <div class="mt-3 rounded-xl bg-ink/5 p-3">
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div class="text-[10px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.balance'))}</div>
              <div class="text-xl font-semibold" style="color:${pocket.balance >= 0 ? FIN_GREEN : FIN_RED}">${fmtEur(pocket.balance)}</div>
            </div>
            <div class="flex gap-2">
              <button type="button" data-act="out" class="px-2.5 py-1.5 rounded-lg border border-ink/15 bg-white text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.spent'))}</button>
              <button type="button" data-act="in" class="px-2.5 py-1.5 rounded-lg border border-ink/15 bg-white text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.received2'))}</button>
            </div>
          </div>
          ${pocket.moves.length ? `<details class="fin-kid-moves mt-2"${open ? ' open' : ''}><summary class="text-xs text-ink/50 cursor-pointer select-none">${escapeHtml(tk('depot.recentMovements'))}</summary><div class="mt-1">${moves}</div></details>` : ''}
        </div>`;
}
const kidPage = isKidPageEnabled(m);
const visible = kidPage && m.kid && m.kid.showAllowance;
const visText = visible ? tk('depot.visibleKidsPage')
: kidPage ? tk('depot.notVisibleKidsPage')
: tk('depot.noKidsPageActivated');
return `
      <div class="fin-kid-card rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5" data-kid="${escapeHtml(m.id)}">
        <div class="flex items-center gap-3">
          <span class="w-12 h-12 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span>
          <div class="flex-1 min-w-0">
            <div class="font-head text-lg leading-tight truncate">${name}</div>
            <div class="text-xs text-ink/50 truncate">${plan ? `${fmtEur(finRecurringAmountFor(plan, todayIso))} · ${escapeHtml(finRecDescribe(plan))}` : tk('depot.noPocketMoneySet')}</div>
          </div>
          <button type="button" data-act="edit" class="shrink-0 px-3 py-1.5 rounded-lg ${plan ? 'border border-ink/15 text-ink/60' : 'bg-pine text-white'} text-xs hover:opacity-90 transition">${plan ? tk('common.edit') : tk('depot.set')}</button>
        </div>
        ${tiles}
        ${pocketHtml}
        ${paCall('kids.finHtml', m) || ''}
        ${others > 0 ? `<p class="text-xs text-ink/50 mt-3">${escapeHtml(tk('depot.moreExpenses', { name, year }))} <b>${fmtEur(finRound(others))}</b></p>` : ''}
        <p class="text-[11px] text-ink/45 mt-3">${visText}</p>
      </div>`;
}).join('');
const empty = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-5 text-center">
      <div class="text-4xl mb-2">🪙</div>
      <p class="text-sm text-ink/60 mb-3">${escapeHtml(tk('depot.noPocketMoneySet2'))}</p>
      <button type="button" id="finKidsEmptyAdd" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('depot.setPocketMoney'))}</button>
    </div>`;
const addMore = kids.length && members.some(m => !finIsKidish(m))
? `<button type="button" id="finKidsAddOther" class="self-start text-xs text-pine px-1">${escapeHtml(tk('depot.pocketMoneyAnotherFamily'))}</button>` : '';
pane.innerHTML = summary + (kids.length ? cards + addMore : empty);
pane.querySelector('#finKidsShowExpenses').addEventListener('click', () => { finCategoryFilter = FIN_KIDS_CATEGORY; finSetTab('expenses'); });
const emptyBtn = pane.querySelector('#finKidsEmptyAdd');
if (emptyBtn) emptyBtn.addEventListener('click', () => openAllowanceModal(null));
const addOther = pane.querySelector('#finKidsAddOther');
if (addOther) addOther.addEventListener('click', () => openAllowanceModal(null));
pane.querySelectorAll('.fin-kid-card').forEach(card => {
const kidId = card.dataset.kid;
card.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
if (b.dataset.act === 'edit') openAllowanceModal(kidId);
else openPocketModal(kidId, b.dataset.act);
}));
card.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => deletePocketMove(b.dataset.move)));
card.querySelectorAll('[data-star-act]').forEach(b => b.addEventListener('click', () => paCall('kids.finAction', kidId, b.dataset.starAct, b.dataset.id)));
const det = card.querySelector('.fin-kid-moves');
if (det) det.addEventListener('toggle', () => { if (det.open) finOpenKidMoves.add(kidId); else finOpenKidMoves.delete(kidId); });
});
}
 
let allowanceKidId = null; 
let allowancePlanId = null; 
function allowanceModalKid() {
return allowanceKidId ? memberById(allowanceKidId) : memberById(document.getElementById('finAllowanceKidSelect').value);
}
function openAllowanceModal(kidId) {
if (!members.length) { finShowToast(tk('depot.firstCreateFamilyMembers'), true); return; }
const kid = kidId ? memberById(kidId) : null;
allowanceKidId = kid ? kid.id : null;
const todayIso = finTodayIso();
const kidSel = document.getElementById('finAllowanceKidSelect');
if (!kid) {
const free = finKidCandidates().filter(m => !finCurrentAllowance(m.id, todayIso));
const list = free.length ? free : finKidCandidates();
kidSel.innerHTML = list.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}${isKidPageEnabled(m) ? ' ⭐' : ''}</option>`).join('');
}
document.getElementById('finAllowanceKidWrap').classList.toggle('hidden', !!kid);
const target = allowanceModalKid();
const plan = target ? finCurrentAllowance(target.id, todayIso) : null;
allowancePlanId = plan ? plan.id : null;
document.getElementById('finAllowanceTitle').textContent = kid ? tk('depot.pocketMoney2', { name: memberLabelRaw(kid) }) : tk('depot.setPocketMoney');
document.getElementById('finAllowanceAmount').value = plan ? euroInputValue(finRecurringAmountFor(plan, todayIso)) : '';
document.getElementById('finAllowanceInterval').value = plan ? finRecInterval(plan) : 'weekly';
document.getElementById('finAllowanceStart').value = plan ? (finRecStart(plan) || todayIso) : todayIso;
fillFinPaidBySelect('finAllowancePaidBy', plan ? plan.paidBy : (currentMember() ? currentMember().id : ''));
const pocket = target ? finPocket(target.id) : null;
document.getElementById('finAllowanceTrack').checked = !!(pocket && pocket.track);
document.getElementById('finAllowanceTrackStart').value = (pocket && pocket.start) || todayIso;
document.getElementById('finAllowanceTrackBalance').value = pocket && Number(pocket.startBalance) ? euroInputValue(pocket.startBalance) : '';
setAllowanceShowCheckbox();
updateAllowanceModalUi();
const hasAny = target && (finAllowancePlans(target.id).length || pocket || finance.pocketLedger.some(l => l.kid === target.id));
document.getElementById('deleteFinAllowanceBtn').classList.toggle('hidden', !kid || !hasAny);
document.getElementById('endFinAllowanceBtn').classList.toggle('hidden', !plan);
document.getElementById('finAllowanceError').classList.add('hidden');
document.getElementById('finAllowanceModal').classList.remove('hidden');
armModalSnapshot('finAllowanceModal');
finAutoFocusAmount(document.getElementById('finAllowanceAmount'));
}
function setAllowanceShowCheckbox() {
const kid = allowanceModalKid();
const box = document.getElementById('finAllowanceShowKid');
const hint = document.getElementById('finAllowanceShowHint');
const enabled = !!(kid && isKidPageEnabled(kid));
box.disabled = !enabled;
box.checked = enabled && !!(kid.kid && kid.kid.showAllowance);
document.getElementById('finAllowanceShowWrap').classList.toggle('opacity-50', !enabled);
hint.textContent = enabled
? tk('depot.childSeesAmountWhen')
: tk('depot.noKidsPageActivated2', { name: kid ? memberLabelRaw(kid) : tk('depot.member') });
}
function updateAllowanceModalUi() {
const start = document.getElementById('finAllowanceStart').value;
const interval = document.getElementById('finAllowanceInterval').value;
const info = document.getElementById('finAllowanceInfo');
if (/^\d{4}-\d{2}-\d{2}$/.test(start)) {
const probe = { start, interval };
const next = finRecNext(probe);
info.textContent = tk('pocket.bookedInfo', { rhythm: finRecDescribe(probe) }) + (next ? ' ' + tk('pocket.nextPayout', { date: finDayLabel(next) }) : '');
} else {
info.textContent = '';
}
document.getElementById('finAllowanceTrackOpts').classList.toggle('hidden', !document.getElementById('finAllowanceTrack').checked);
}
function closeAllowanceModal() {
document.getElementById('finAllowanceModal').classList.add('hidden');
allowanceKidId = null;
allowancePlanId = null;
}
function saveAllowanceFromModal() {
const errEl = document.getElementById('finAllowanceError');
const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
const kid = allowanceModalKid();
if (!kid) return showErr(tk('depot.pleaseSelectChild'));
const amount = parseEuro(document.getElementById('finAllowanceAmount').value);
if (!(amount > 0)) return showErr(tk('fund.pleaseEnterAmount'));
if (amount > 100000) return showErr(tk('fin.err.tooBig'));
const interval = document.getElementById('finAllowanceInterval').value || 'weekly';
const start = document.getElementById('finAllowanceStart').value;
if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return showErr(tk('depot.pleaseChooseDateFirst'));
const track = document.getElementById('finAllowanceTrack').checked;
const trackStart = document.getElementById('finAllowanceTrackStart').value;
const trackRaw = document.getElementById('finAllowanceTrackBalance').value.trim();
const trackBalance = trackRaw ? parseEuro(trackRaw) : 0;
if (track && !/^\d{4}-\d{2}-\d{2}$/.test(trackStart)) return showErr(tk('depot.pleaseSpecifyFromWhen'));
if (track && trackRaw && !isFinite(trackBalance)) return showErr(tk('depot.pleaseEnterValidBalance'));
const todayIso = finTodayIso();
const fields = {
title: (tk('depot.pocketMoney') + ' ') + (kid.name || memberLabelRaw(kid)), amount, category: FIN_KIDS_CATEGORY,
paidBy: document.getElementById('finAllowancePaidBy').value, note: '', link: 'child:' + kid.id,
interval, start, allowanceFor: kid.id,
};
let plan = allowancePlanId ? finance.recurring.find(r => r.id === allowancePlanId) : finCurrentAllowance(kid.id, todayIso);
if (plan && (finRecInterval(plan) !== interval || finRecStart(plan) !== start)) {

const oldStart = finRecStart(plan);
const paid = start > oldStart ? finRecDates(plan, oldStart, finIsoAddDays(start, -1)).filter(d => d <= todayIso) : [];
if (paid.length) {
finance.recurring = finance.recurring.map(r => r.id === plan.id ? { ...r, until: paid[paid.length - 1] } : r);
plan = null;
}
}
finUpsertRecurring(plan ? plan.id : null, fields);
const pocket = finPocket(kid.id);
const others = finance.pocketMoney.filter(p => p.id !== kid.id);
if (track) finance.pocketMoney = [...others, { id: kid.id, track: true, start: trackStart, startBalance: finRound(trackBalance) }];
else if (pocket) finance.pocketMoney = [...others, { ...pocket, track: false }];
const showBox = document.getElementById('finAllowanceShowKid');
if (isKidPageEnabled(kid) && !!kid.kid.showAllowance !== showBox.checked) {
kid.kid = { ...kid.kid, showAllowance: showBox.checked };
}
persistState();
closeAllowanceModal();
renderFinance();
if (kidPageMemberId) renderKidPage();
finShowToast(tk('depot.pocketMoneySaved', { name: memberLabelRaw(kid) }));
}
function endAllowanceFromModal() {
const kid = allowanceModalKid();
const plan = allowancePlanId ? finance.recurring.find(r => r.id === allowancePlanId) : null;
if (!kid || !plan) return;
if (!confirm(tk('depot.endPocketMoneyPrevious', { name: memberLabelRaw(kid) }))) return;
finEndRecurring(plan.id);
persistState();
closeAllowanceModal();
renderFinance();
if (kidPageMemberId) renderKidPage();
finShowToast(tk('depot.pocketMoneyEnded'));
}
function deleteAllowanceFromModal() {
const kid = allowanceModalKid();
if (!kid) return;
if (!confirm(tk('depot.completelyDeletePocketMoney', { name: memberLabelRaw(kid) }))) return;
undoBegin(memberLabelRaw(kid));
finance.recurring = finance.recurring.filter(r => r.allowanceFor !== kid.id);
finance.pocketMoney = finance.pocketMoney.filter(p => p.id !== kid.id);
finance.pocketLedger = finance.pocketLedger.filter(l => l.kid !== kid.id);
persistState();
closeAllowanceModal();
renderFinance();
if (kidPageMemberId) renderKidPage();
}
 
let pocketKidId = null;
let pocketKind = 'out';
function openPocketModal(kidId, kind) {
const kid = memberById(kidId);
if (!kid) return;
pocketKidId = kid.id;
pocketKind = kind === 'in' ? 'in' : 'out';
document.getElementById('finPocketAmount').value = '';
document.getElementById('finPocketNote').value = '';
document.getElementById('finPocketDate').value = finTodayIso();
document.getElementById('finPocketBook').checked = false;
document.getElementById('finPocketError').classList.add('hidden');
updatePocketModalUi();
document.getElementById('finPocketModal').classList.remove('hidden');
armModalSnapshot('finPocketModal');
finAutoFocusAmount(document.getElementById('finPocketAmount'));
}
function updatePocketModalUi() {
const kid = memberById(pocketKidId);
const name = kid ? memberLabelRaw(kid) : '';
document.querySelectorAll('.fin-pocket-kind-btn').forEach(b => b.classList.toggle('active', b.dataset.kind === pocketKind));
document.getElementById('finPocketTitle').textContent = pocketKind === 'out' ? tk('pocket.spentTitle', { name }) : tk('pocket.receivedTitle', { name });
document.getElementById('finPocketBookWrap').classList.toggle('hidden', pocketKind !== 'in');
}
function closePocketModal() {
document.getElementById('finPocketModal').classList.add('hidden');
pocketKidId = null;
}
function savePocketFromModal() {
const errEl = document.getElementById('finPocketError');
const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
const kid = memberById(pocketKidId);
if (!kid) return closePocketModal();
const amount = Math.abs(parseEuro(document.getElementById('finPocketAmount').value));
if (!(amount > 0)) return showErr(tk('fund.pleaseEnterAmount'));
if (amount > 100000) return showErr(tk('fin.err.tooBig'));
const date = document.getElementById('finPocketDate').value;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showErr(tk('fin.err.needDate'));
const note = document.getElementById('finPocketNote').value.replace(/\s+/g, ' ').trim().slice(0, 120);
const entry = { id: 'p' + newRecordId(), kid: kid.id, date, amount: pocketKind === 'out' ? -amount : amount, note, expenseId: '' };
if (pocketKind === 'in' && document.getElementById('finPocketBook').checked) {
const expId = newRecordId();
finQueueSave({
id: expId, amount, date, category: FIN_KIDS_CATEGORY, title: note || tk('pocket.extraFor', { name: kid.name || memberLabelRaw(kid) }),
note: '', paidBy: currentMember() ? currentMember().id : '', link: 'child:' + kid.id,
store: '', listId: '', items: [], createdBy: (currentUser() && currentUser().id) || '', created: new Date().toISOString(),
});
entry.expenseId = expId;
}
finance.pocketLedger = [...finance.pocketLedger, entry].slice(-1500);
persistState();
closePocketModal();
renderFinance();
if (kidPageMemberId) renderKidPage();
finShowToast(pocketKind === 'out' ? tk('pocket.spentEntered', { amount: fmtEur(amount) }) : tk('pocket.receivedEntered', { amount: fmtEur(amount) }));
}
function deletePocketMove(id) {
const l = finance.pocketLedger.find(x => x.id === id);
if (!l) return;
const linked = l.expenseId && expenses.some(x => x.id === l.expenseId);
undoBegin(l.note);
if (linked) finQueueDelete(l.expenseId);
finance.pocketLedger = finance.pocketLedger.filter(x => x.id !== id);
persistState();
renderFinance();
if (kidPageMemberId) renderKidPage();
}
 
function kidMoney(v) {
const r = finRound(v);
return Number.isInteger(r) ? fmtEur0(r) : fmtEur(r);
}
function kidNextPayLabel(next, todayIso) {
if (next === todayIso) return tk('pocket.kid.today');
if (next === finIsoAddDays(todayIso, 1)) return tk('pocket.kid.tomorrow');
const d = new Date(next + 'T00:00:00');
const days = Math.round((d - new Date(todayIso + 'T00:00:00')) / 86400000);
if (days < 7) return tk('pocket.kid.nextOn', { date: finWeekdayName(d.getDay()) });
return tk('pocket.kid.nextOn', { date: d.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long' }) });
}
function kidAllowanceHtmlInner(m) {
try {
if (!finance || !m || !m.kid || !m.kid.showAllowance) return '';
const todayIso = finTodayIso();
const plan = finCurrentAllowance(m.id, todayIso);
const pocket = finPocketState(m.id, todayIso);
if (!plan && !pocket) return '';
let lines = '';
if (plan) {
const next = finRecNext(plan, todayIso);
lines += `<div class="kid-money-line">${escapeHtml(tk('pocket.kid.yours', { amount: kidMoney(finRecurringAmountFor(plan, next || todayIso)) }))}</div>`;
lines += `<div class="kid-money-sub">${escapeHtml(FIN_KID_RHYTHM[finRecInterval(plan)] || '')}${next ? ' · ' + escapeHtml(kidNextPayLabel(next, todayIso)) : ''}</div>`;
}
if (pocket) lines += `<div class="kid-money-bal">${tk('pocket.kid.inYourBox', { amount: '<b>' + escapeHtml(kidMoney(pocket.balance)) + '</b>' })}</div>`;
return `<div class="kid-money"><span class="kid-money-pig" aria-hidden="true">🐷</span><div style="min-width:0">${lines}</div></div>`;
} catch (e) {
return '';
}
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('allowance');

;
/* js/financeimport.js */




const FIN_IMPORT_FIELDS = [
{ id: 'date', label: tk('fin.date'), re: /^(datum|date|buchungstag|buchungsdatum|handelstag|handelsdatum|ausf(\u00fc|ue)hrungs(tag|datum)|schlusstag|valuta|zeit|time|timestamp|ausf(\u00fc|ue)hrung)/ },
{ id: 'isin', label: 'ISIN', re: /isin/ },
{ id: 'shares', label: tk('depot.shares'), re: /(st(\u00fc|ue)ck|anzahl|anteile|shares|quantity|menge|nominal)/ },
{ id: 'amount', label: tk('depot.amount'), re: /(betrag|value|amount|kurswert|gesamt|total|summe|umsatz|^wert$|endbetrag|investiert)/ },
{ id: 'fee', label: tk('depot.fees'), re: /(geb(\u00fc|ue)hr|fee|provision|entgelt|kosten|commission)/ },
{ id: 'price', label: tk('depot.price2'), re: /(kurs|preis|price)/ },
{ id: 'type', label: tk('contract.kind'), re: /(typ|type|^art|gesch(\u00e4|ae)ftsart|buchungsart|transaktion|vorgang|kategorie|category|richtung|action)/ },
{ id: 'name', label: tk('common.name'), re: /(name|wertpapier|bezeichnung|instrument|titel|security|asset|beschreibung|description|note|notiz|verwendungszweck)/ },
];
let finImport = null;
function finImportNum(v) {
let s = String(v == null ? '' : v).replace(/，/g, ',').replace(/．/g, '.').replace(/[€$£¥￥元\s\u00a0\u3000]/g, '').replace(/[−–—]/g, '-').replace(/[A-Za-z]/g, '');
if (!s || s === '-') return NaN;
const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
else if (lc >= 0) s = (s.match(/,/g) || []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
const n = Number(s);
return isFinite(n) ? n : NaN;
}
function finImportDate(v) {
const s = String(v || '').trim();
let m = /(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})/.exec(s) || /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/.exec(s);
if (m) { const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]); if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return `${y}-${pad2(mo)}-${pad2(d)}`; }
m = /(\d{1,2})[./](\d{1,2})[./](\d{2,4})/.exec(s);
if (m) {
let y = Number(m[3]); if (y < 100) y += 2000;
const mo = Number(m[2]), d = Number(m[1]);
if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return `${y}-${pad2(mo)}-${pad2(d)}`;
}
return '';
}
function finCsvParse(text, delim) {
const rows = [];
let row = [], cell = '', q = false;
for (let i = 0; i < text.length; i++) {
const c = text[i];
if (q) {
if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
else cell += c;
} else if (c === '"') q = true;
else if (c === delim) { row.push(cell); cell = ''; }
else if (c === '\n' || c === '\r') {
if (c === '\r' && text[i + 1] === '\n') i++;
row.push(cell); rows.push(row); row = []; cell = '';
} else cell += c;
}
if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
return rows.map(r => r.map(x => x.trim())).filter(r => r.some(x => x !== ''));
}
function finDetectDelim(text) {
const lines = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 40);
let best = ';', bestScore = -1;
[';', ',', '\t', '|'].forEach(d => {
const counts = lines.map(l => l.split(d).length - 1);
const max = Math.max(0, ...counts);
const consistent = counts.filter(c => c === max).length;
const score = max > 0 ? consistent * 10 + max : 0;
if (score > bestScore) { bestScore = score; best = d; }
});
return best;
}
function finNormHeader(h) { return String(h || '').toLowerCase().replace(/["']/g, '').replace(/\s+/g, ' ').trim(); }
function finImportAutoMap(header) {
const map = {};
const used = new Set();
const norm = header.map(finNormHeader);
FIN_IMPORT_FIELDS.forEach(f => {
let idx = norm.findIndex((h, i) => !used.has(i) && h && f.re.test(h) && !(f.id === 'price' && /kurswert/.test(h)) && !(f.id === 'amount' && /wertpapier/.test(h)));
if (idx >= 0) { map[f.id] = idx; used.add(idx); } else map[f.id] = -1;
});
return map;
}
function finImportFindHeader(rows) {
for (let i = 0; i < Math.min(rows.length, 40); i++) {
const norm = rows[i].map(finNormHeader);
const hits = FIN_IMPORT_FIELDS.filter(f => norm.some(h => h && h.length < 60 && f.re.test(h))).length;
if (hits >= 2 && !rows[i].some(c => finImportDate(c) && /\d/.test(c) && c.length < 30 && /\d{4}/.test(c))) return i;
}
return -1;
}
function finImportClassify(typeText, shares, amount) {
const t = String(typeText || '').toLowerCase();
if (/(dividend|aussch(\u00fc|ue)ttung|distribution|ertrag|aussch)/.test(t)) return 'div';
if (/(verkauf|sell|sale|ver\u00e4u\u00dferung)/.test(t)) return 'sell';
if (/(steuer|tax|vorabpauschale|zins|interest|einzahlung|deposit|auszahlung|withdraw|transfer|(\u00fc|ue)bertrag|split|kapitalma(\u00df|ss)nahme|corporate)/.test(t)) return 'skip';
if (/(kauf|buy|sparplan|savings ?plan|purchase|order|ausf(\u00fc|ue)hrung|erwerb)/.test(t)) return 'buy';
if (shares < 0) return 'sell';
return 'buy';
}
function finHashId(str) {
let h1 = 5381, h2 = 52711;
for (let i = 0; i < str.length; i++) {
const c = str.charCodeAt(i);
h1 = (h1 * 33) ^ c; h2 = (h2 * 33) ^ c;
}
return 't' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}

function finImportBuild() {
const imp = finImport;
const m = imp.map;
const col = (r, k) => (m[k] >= 0 ? (r[m[k]] || '') : '');
const existing = new Set(finance.etfTrades.map(t => t.id));
const seen = {};
const out = [];
let skipped = 0;
imp.rows.slice(imp.headerIdx + 1).forEach((r, i) => {
let isin = finNormIsin(col(r, 'isin'));
if (!finValidIsin(isin)) {
isin = '';
for (const c of r) {
const mm = String(c).toUpperCase().match(/\b[A-Z]{2}[A-Z0-9]{9}[0-9]\b/g) || [];
const ok = mm.find(finValidIsin);
if (ok) { isin = ok; break; }
}
}
const date = finImportDate(col(r, 'date'));
if (!isin || !date) { skipped++; return; }
let shares = finImportNum(col(r, 'shares'));
let amount = finImportNum(col(r, 'amount'));
let price = finImportNum(col(r, 'price'));
let fee = Math.abs(finImportNum(col(r, 'fee'))) || 0;
const kind = finImportClassify(col(r, 'type'), isFinite(shares) ? shares : 0, amount);
shares = Math.abs(shares); amount = Math.abs(amount); price = Math.abs(price);
if (!(amount > 0) && shares > 0 && price > 0) amount = shares * price;
if (!(shares > 0) && amount > 0 && price > 0) shares = amount / price;
if (!(price > 0) && shares > 0 && amount > 0) price = amount / shares;
let net = amount;
if (imp.feeAdd && fee) net = kind === 'sell' ? amount - fee : amount + fee;
const keyBase = [isin, date, kind, (Math.round((amount || 0) * 100) / 100).toFixed(2), (Math.round((shares || 0) * 1e4) / 1e4).toFixed(4)].join('|');
seen[keyBase] = (seen[keyBase] || 0) + 1;
const id = finHashId(keyBase + '#' + seen[keyBase]);
const usable = (kind === 'buy' || kind === 'sell') && net > 0;
out.push({
idx: i, id, isin, date, kind, name: String(col(r, 'name')).slice(0, 80),
shares: shares > 0 ? Math.round(shares * 1e6) / 1e6 : 0,
price: price > 0 ? Math.round(price * 1e4) / 1e4 : 0,
amount: finRound(net), fee: finRound(fee),
dup: existing.has(id), usable,
});
});
imp.items = out;
imp.skipped = skipped;

const groups = imp.groups || {};
const next = {};
out.forEach(it => {
const g = next[it.isin] || { isin: it.isin, name: '', buy: 0, buySum: 0, sell: 0, sellSum: 0, div: 0, dup: 0 };
if (!g.name && it.name && !finValidIsin(finNormIsin(it.name))) g.name = it.name;
if (it.dup) g.dup++;
else if (it.kind === 'buy' && it.usable) { g.buy++; g.buySum += it.amount; }
else if (it.kind === 'sell' && it.usable) { g.sell++; g.sellSum += it.amount; }
else if (it.kind === 'div') g.div++;
next[it.isin] = g;
});
Object.values(next).forEach(g => {
const prev = groups[g.isin];
const goal = finance.savingsGoals.find(x => x.isin === g.isin && finGoalDepotId(x) === finImportDepotId);
g.target = prev ? prev.target : (goal ? goal.id : 'new');
const q = finQuotes[g.isin];
if (!g.name && q && q.name) g.name = q.name;
});
imp.groups = next;
}


let finPdfJsPromise = null;
function finLoadScript(src) {
return new Promise((resolve, reject) => {
const s = document.createElement('script');
s.src = src;
s.onload = () => resolve();
s.onerror = () => { s.remove(); reject(new Error('Nicht gefunden: ' + src)); };
document.head.appendChild(s);
});
}
function finLoadPdfJs() {
if (window.pdfjsLib && window.pdfjsLib.getDocument) return Promise.resolve(window.pdfjsLib);
if (finPdfJsPromise) return finPdfJsPromise;
finPdfJsPromise = (async () => {

for (const v of [['vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'], ['vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs']]) {
try {
const lib = await import(new URL(v[0], location.href).href);
if (lib && lib.getDocument) { lib.GlobalWorkerOptions.workerSrc = new URL(v[1], location.href).href; return lib; }
} catch (e) {   }
}

for (const v of [['vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js'], ['vendor/pdf.min.js', 'vendor/pdf.worker.min.js']]) {
try {
await finLoadScript(v[0]);
const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
if (lib && lib.getDocument) { lib.GlobalWorkerOptions.workerSrc = v[1]; return lib; }
} catch (e) {   }
}
const err = new Error('pdf.js fehlt');
err.code = 'nopdfjs';
throw err;
})();
finPdfJsPromise.catch(() => { finPdfJsPromise = null; });
return finPdfJsPromise;
}

async function finPdfToLines(buf) {
const lib = await finLoadPdfJs();
const doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
const lines = [];
for (let p = 1; p <= doc.numPages; p++) {
const page = await doc.getPage(p);
const tc = await page.getTextContent();
const rows = [];
tc.items.forEach(it => {
const str = String(it.str || '').trim();
if (!str || !it.transform) return;
const x = it.transform[4], y = it.transform[5];
let row = rows.find(r => Math.abs(r.y - y) < 3);
if (!row) { row = { y, parts: [] }; rows.push(row); }
row.parts.push({ x, str });
});
rows.sort((a, b) => b.y - a.y);
rows.forEach(r => {
const line = r.parts.sort((a, b) => a.x - b.x).map(q => q.str).join(' ').replace(/\s+/g, ' ').trim();
if (line) lines.push(line);
});
}
try { doc.destroy(); } catch (e) {   }
return lines;
}
const FIN_PDF_DATE_RE = /\b\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})\b/;
const FIN_PDF_TYPE_RE = /(sparplan\S*|wertpapierkauf|verkauf|kauf|aussch(?:\u00fc|ue)ttung|dividende|ertrag\S*|vorabpauschale|thesaurierung|steuer\S*|einlieferung|auslieferung|depot(?:\u00fc|ue)bertrag|(?:\u00fc|ue)bertrag|zinsen?)/i;
const FIN_PDF_NUM = '-?\\d{1,3}(?:\\.\\d{3})*,\\d{2,6}|-?\\d+,\\d{2,6}';
function finPdfFindIsin(text) {
const all = String(text).toUpperCase().match(/\b[A-Z]{2}[A-Z0-9]{9}[0-9]\b/g) || [];
return all.find(finValidIsin) || '';
}

function finPdfLooksLikeTrade(text) {
return FIN_PDF_TYPE_RE.test(text) || /(st(?:\u00fc|ue)ck|stk\.?|anteile)/i.test(text);
}
function finPdfLinesToRows(lines) {


const records = [];
let cur = null, sectionIsin = '', sectionName = '';
lines.forEach(line => {
const dm = line.match(FIN_PDF_DATE_RE);
const isin = finPdfFindIsin(line);
if (dm && finImportDate(dm[0])) {
if (cur) records.push(cur);
cur = { lines: [line], sectionIsin, sectionName };
} else if (isin && (!cur || !finPdfLooksLikeTrade(cur.lines.join(' ')) || finPdfFindIsin(cur.lines.join(' ')))) {
if (cur) { records.push(cur); cur = null; }
sectionIsin = isin;
sectionName = line.replace(new RegExp(isin, 'i'), ' ').replace(/\b(ISIN|WKN)\b[:\s]*([A-Z0-9]{6}\b)?/gi, ' ').replace(/[|:/]+/g, ' ').replace(/\s+/g, ' ').trim();
} else if (cur && cur.lines.length < 8) {
cur.lines.push(line);
}
});
if (cur) records.push(cur);

const rows = [[tk('fin.date'), 'ISIN', tk('contract.kind'), tk('pantry.item.unitPlaceholder'), tk('depot.price2'), tk('depot.amount'), tk('common.name')]];
const numRe = () => new RegExp('(' + FIN_PDF_NUM + ')', 'g');
records.forEach(rec => {
const text = rec.lines.join(' ');
const date = finImportDate(text.match(FIN_PDF_DATE_RE)[0]);
const ownIsin = finPdfFindIsin(text);
const isin = ownIsin || rec.sectionIsin;
const sectionName = (!ownIsin || ownIsin === rec.sectionIsin) ? rec.sectionName : '';
if (!date || !isin) return;
const typeM = text.match(FIN_PDF_TYPE_RE);

let shares = NaN;
const sm = text.match(/(?<![\w,.])(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:,\d+)?)\s*(?:st(?:\u00fc|ue)ck|stk\.?|anteile)(?![a-z\u00e4\u00f6\u00fc])/i)
|| text.match(/(?:st(?:\u00fc|ue)ck|stk\.?|anteile|nominale?)\s*:?\s*(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:,\d+)?)(?![\d])/i);
if (sm) shares = Math.abs(finImportNum(sm[1]));
if (!typeM && !(shares > 0)) return; 

const eur = [];
const eurRe = new RegExp('(' + FIN_PDF_NUM + ')\\s*(?:EUR|€)|(?:EUR|€)\\s*(' + FIN_PDF_NUM + ')', 'gi');
let m;
while ((m = eurRe.exec(text))) { const v = Math.abs(finImportNum(m[1] || m[2])); if (v > 0) eur.push(v); }
if (!eur.length) {
const re = numRe();
while ((m = re.exec(text))) {
const v = Math.abs(finImportNum(m[1]));
if (v > 0 && !(shares > 0 && Math.abs(v - shares) < 1e-9)) eur.push(v);
}
}
if (!eur.length) return;
const amount = Math.max(...eur);
let price = NaN;
const pm = text.match(new RegExp('kurs\\s*:?\\s*(?:EUR|€)?\\s*(' + FIN_PDF_NUM + ')', 'i'));
if (pm) price = Math.abs(finImportNum(pm[1]));
if (!(price > 0) && shares > 0 && eur.length > 1) {
const target = amount / shares;
const cand = eur.filter(v => v !== amount).sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
if (cand && Math.abs(cand - target) / target < 0.1) price = cand;
}
let type = typeM ? typeM[0] : tk('depot.purchase');
if (/thesaurierung/i.test(type)) type = tk('depot.accumulationTax');
const name = (sectionName || text
.replace(new RegExp(FIN_PDF_DATE_RE.source, 'g'), ' ')
.replace(new RegExp(isin, 'gi'), ' ')
.replace(numRe(), ' ')
.replace(/\b(EUR|€|st(\u00fc|ue)ck|stk\.?|kurs|betrag|ISIN|WKN)\b/gi, ' ')
.replace(FIN_PDF_TYPE_RE, ' ')
.replace(/[:|]+/g, ' ')
.replace(/\s+/g, ' ')).trim().slice(0, 80);
rows.push([
date, isin, type,
shares > 0 ? String(shares) : '',
price > 0 ? String(price) : '',
String(amount),
name,
]);
});
return rows;
}
let finImportDepotId = ''; 
function finImportFillDepotSelect() {
const ds = finDepots();
if (!finDepot(finImportDepotId)) finImportDepotId = finFallbackDepotId();
const sel = document.getElementById('finImportDepot');
sel.innerHTML = ds.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(finDepotLabel(d) + (d.type === 'junior' ? ' (Junior)' : ''))}</option>`).join('');
sel.value = finImportDepotId;
document.getElementById('finImportDepotWrap').classList.toggle('hidden', ds.length < 2);
}

function finImportDepotChanged() {
const did = document.getElementById('finImportDepot').value;
if (!finDepot(did)) return;
finImportDepotId = did;
if (!finImport || !finImport.groups) return;
Object.values(finImport.groups).forEach(g => {
if (g.target === 'skip') return;
const goal = finance.savingsGoals.find(x => x.isin === g.isin && finGoalDepotId(x) === did);
g.target = goal ? goal.id : 'new';
});
renderImportBody();
}
function openImportModal(depotId = null) {
finImportDepotId = (typeof depotId === 'string' && finDepot(depotId)) ? depotId : (finSavingsDepot || finFallbackDepotId());
finImportFillDepotSelect();
finImport = null;
document.getElementById('finImportFile').value = '';
document.getElementById('finImportFileLabel').textContent = tk('depot.selectCsvPdfFile');
document.getElementById('finImportError').classList.add('hidden');
document.getElementById('finImportBody').classList.add('hidden');
document.getElementById('finImportBody').innerHTML = '';
finImportUpdateButton();
document.getElementById('finImportModal').classList.remove('hidden');
}
function closeImportModal() {
document.getElementById('finImportModal').classList.add('hidden');
finImport = null;
}
async function finImportReadFile(file) {
const errEl = document.getElementById('finImportError');
errEl.classList.add('hidden');
if (!file) return;
if (file.size > 5 * 1024 * 1024) { errEl.textContent = tk('depot.fileTooLargeMax'); errEl.classList.remove('hidden'); return; }
if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
const labelEl = document.getElementById('finImportFileLabel');
labelEl.textContent = tk('depot.fileReading', { name: file.name });
let rows = [];
try {
rows = finPdfLinesToRows(await finPdfToLines(await file.arrayBuffer()));
} catch (err) {
labelEl.textContent = tk('depot.selectCsvPdfFile');
errEl.textContent = err && err.code === 'nopdfjs'
? tk('depot.pdfImportNotPossible')
: (err && err.name === 'PasswordException' ? tk('depot.pdfReadFailedPw') : tk('depot.pdfReadFailed'));
errEl.classList.remove('hidden');
return;
}
labelEl.textContent = file.name;
if (rows.length < 2) {
errEl.textContent = tk('depot.noSecurityTransactionsWere');
errEl.classList.remove('hidden');
return;
}
finImport = { fileName: file.name, rows, headerIdx: 0, header: rows[0], map: finImportAutoMap(rows[0]), feeAdd: true, groups: null, excluded: new Set(), pdf: true };
finImportBuild();
renderImportBody();
return;
}
document.getElementById('finImportFileLabel').textContent = file.name;
const buf = await file.arrayBuffer();
let text = '';
try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
catch (e) { text = new TextDecoder('windows-1252').decode(buf); }
text = text.replace(/^\ufeff/, '');
const delim = finDetectDelim(text);
const rows = finCsvParse(text, delim);
if (rows.length < 2) { errEl.textContent = tk('depot.noTableRowsWere'); errEl.classList.remove('hidden'); return; }
let headerIdx = finImportFindHeader(rows);
if (headerIdx < 0) headerIdx = 0;
const header = rows[headerIdx];
finImport = { fileName: file.name, rows, headerIdx, header, map: finImportAutoMap(header), feeAdd: true, groups: null, excluded: new Set() };
finImportBuild();
renderImportBody();
}
function renderImportBody() {
const imp = finImport;
const body = document.getElementById('finImportBody');
if (!imp) { body.classList.add('hidden'); return; }
const colOpts = (sel) => `<option value="-1">${escapeHtml(tk('depot.none'))}</option>` + imp.header.map((h, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${escapeHtml(h || ((tk('depot.column') + ' ') + (i + 1)))}</option>`).join('');
const missing = imp.map.date < 0 || (imp.map.amount < 0 && imp.map.shares < 0);
const items = imp.items;
const usable = items.filter(it => it.usable && !it.dup);
const groups = Object.values(imp.groups);
const multi = finDepots().length > 1;
const depotSuffix = x => {
if (!multi) return '';
const d = finDepot(finGoalDepotId(x));
return d ? ' – ' + (d.name || tk('depot.mainName')) : '';
};
const goalOpts = (g) => {
const inDepot = x => finGoalDepotId(x) === finImportDepotId;
const same = finance.savingsGoals.filter(x => x.isin === g.isin && inDepot(x));
const sameElsewhere = finance.savingsGoals.filter(x => x.isin === g.isin && !inDepot(x));
const others = finance.savingsGoals.filter(x => x.isin !== g.isin && inDepot(x));
return [
...same.map(x => [x.id, `${x.icon || '📈'} ${x.name || x.isin} (${tk('depot.sameIsin')})`]),
['new', tk('depot.newPosition', { name: (g.name || g.isin).slice(0, 40) })],
...others.map(x => [x.id, `${x.icon || '🎯'} ${x.name || tk('depot.position')}${x.isin ? ' · ' + x.isin : ''}`]),
...sameElsewhere.map(x => [x.id, `${x.icon || '📈'} ${x.name || x.isin} (${tk('depot.sameIsin')}${depotSuffix(x)})`]),
['skip', tk('depot.donTImport')],
].map(([v, t]) => `<option value="${escapeHtml(v)}" ${g.target === v ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('');
};
const kindLabel = { buy: tk('depot.purchase'), sell: tk('depot.sale'), div: tk('depot.distribution'), skip: tk('depot.skipped') };
const rowsHtml = items.slice(0, 600).map(it => {
const selectable = it.usable && !it.dup && (imp.groups[it.isin] || {}).target !== 'skip';
const checked = selectable && !imp.excluded.has(it.id);
return `
      <label class="flex items-center gap-2 py-1 text-xs border-t border-ink/5 first:border-t-0 ${selectable ? 'cursor-pointer' : 'opacity-45'}">
        <input type="checkbox" class="fin-imp-row w-4 h-4 shrink-0" data-id="${escapeHtml(it.id)}" ${checked ? 'checked' : ''} ${selectable ? '' : 'disabled'} />
        <span class="shrink-0 w-20">${escapeHtml(new Date(it.date + 'T00:00:00').toLocaleDateString(sysLocale()))}</span>
        <span class="shrink-0 w-20">${escapeHtml(it.dup ? tk('depot.alreadyThere') : kindLabel[it.kind])}</span>
        <span class="flex-1 min-w-0 truncate font-mono">${escapeHtml(it.isin)}</span>
        <span class="shrink-0 w-20 text-right">${it.shares ? finFmtShares(it.shares) : '–'}</span>
        <span class="shrink-0 w-20 text-right font-semibold">${it.amount ? fmtEur(it.amount) : '–'}</span>
      </label>`;
}).join('');
body.innerHTML = `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 text-sm">
      ${tk('depot.tradesFound', { n: '<b>' + usable.length + '</b>' })} · ${escapeHtml(tk('depot.isinsN', { n: groups.length }))}
      ${items.filter(i => i.dup).length ? ` ${tk('depot.alreadyImported', { v: items.filter(i => i.dup).length })}` : ''}
      ${imp.skipped ? `<span class="block text-xs text-ink/50 mt-0.5">${escapeHtml(tk('depot.rowsWithoutIsinDate', { v: imp.skipped }))}</span>` : ''}
    </div>

    <details class="mt-3 rounded-xl border border-ink/10 px-3 py-2" ${missing ? 'open' : ''}>
      <summary class="text-sm cursor-pointer select-none">${escapeHtml(tk('depot.mapColumns'))} ${missing ? '<span class="text-xs" style="color:' + FIN_RED + ('">' + escapeHtml(tk('depot.pleaseCheck')) + '</span>') : ('<span class="text-xs text-ink/45">' + escapeHtml(tk('depot.recognisedAutomatically')) + '</span>')}</summary>
      <div class="grid grid-cols-2 gap-2 mt-3">
        ${FIN_IMPORT_FIELDS.map(f => `
          <label class="block min-w-0">
            <span class="block text-[11px] uppercase tracking-wide text-ink/40 mb-0.5">${f.label}</span>
            <select class="fin-imp-map w-full rounded-lg border border-ink/15 px-2 py-1.5 text-sm bg-white" data-field="${f.id}">${colOpts(imp.map[f.id])}</select>
          </label>`).join('')}
      </div>
      <label class="flex items-center gap-2 text-xs mt-3 cursor-pointer select-none">
        <input id="finImpFeeAdd" type="checkbox" class="w-4 h-4" ${imp.feeAdd ? 'checked' : ''} ${imp.map.fee < 0 ? 'disabled' : ''} />
        <span>${escapeHtml(tk('depot.addFeesAmountOnly'))}</span>
      </label>
      <p class="text-[11px] text-ink/45 mt-2">${escapeHtml(tk('depot.headerRow', { row: imp.headerIdx + 1 }))}</p>
    </details>

    ${groups.length ? `<h4 class="text-xs uppercase tracking-wide text-ink/40 mt-4 mb-2">${escapeHtml(tk('depot.assignmentPerSecurity', { name: multi ? ' · ' + tk('depot.newPositionsInto', { name: (finDepot(finImportDepotId) || {}).name || tk('depot.mainName') }) : '' }))}</h4>
    <div class="flex flex-col gap-2">
      ${groups.map(g => `
        <div class="rounded-xl border border-ink/10 p-3">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-sm font-medium truncate">${escapeHtml(g.name || g.isin)}</span>
            <span class="shrink-0 text-xs font-mono text-ink/50">${escapeHtml(g.isin)}</span>
          </div>
          <div class="text-xs text-ink/50 mt-0.5">${escapeHtml(tk('depot.buysN', { n: g.buy }))} ${g.buy ? fmtEur(g.buySum) : ''}${g.sell ? ` ${tk('depot.sales', { v: g.sell, amount: fmtEur(g.sellSum) })}` : ''}${g.div ? ` ${tk('depot.distributionsNotCounted', { v: g.div })}` : ''}${g.dup ? ` ${tk('depot.alreadyImported', { v: g.dup })}` : ''}</div>
          <select class="fin-imp-goal w-full rounded-lg border border-ink/15 px-2 py-1.5 text-sm bg-white mt-2" data-isin="${escapeHtml(g.isin)}">${goalOpts(g)}</select>
        </div>`).join('')}
    </div>` : ('<p class="text-sm text-ink/50 mt-4">' + escapeHtml(tk('depot.noTransactionsWithIsin')) + '</p>')}

    ${items.length ? `<details class="mt-3 rounded-xl border border-ink/10 px-3 py-2">
      <summary class="text-sm cursor-pointer select-none">${escapeHtml(tk('depot.checkIndividualTransactions', { v: items.length }))}</summary>
      <div class="mt-2 max-h-72 overflow-y-auto">${rowsHtml}</div>
      ${items.length > 600 ? ('<p class="text-[11px] text-ink/45 mt-1">' + escapeHtml(tk('depot.first600RowsAre')) + '</p>') : ''}
    </details>` : ''}
    <p class="text-[11px] text-ink/45 mt-3">${escapeHtml(tk('depot.afterImportSavingsTransactions'))}</p>`;
body.classList.remove('hidden');
body.querySelectorAll('.fin-imp-map').forEach(sel => sel.addEventListener('change', () => {
imp.map[sel.dataset.field] = Number(sel.value);
finImportBuild(); renderImportBody();
}));
const feeBox = body.querySelector('#finImpFeeAdd');
if (feeBox) feeBox.addEventListener('change', () => { imp.feeAdd = feeBox.checked; finImportBuild(); renderImportBody(); });
body.querySelectorAll('.fin-imp-goal').forEach(sel => sel.addEventListener('change', () => {
imp.groups[sel.dataset.isin].target = sel.value;
renderImportBody();
}));
body.querySelectorAll('.fin-imp-row').forEach(cb => cb.addEventListener('change', () => {
if (cb.checked) imp.excluded.delete(cb.dataset.id); else imp.excluded.add(cb.dataset.id);
finImportUpdateButton();
}));
finImportUpdateButton();
}
function finImportSelected() {
if (!finImport || !finImport.items) return [];
return finImport.items.filter(it => it.usable && !it.dup && !finImport.excluded.has(it.id)
&& finImport.groups[it.isin] && finImport.groups[it.isin].target !== 'skip');
}
function finImportUpdateButton() {
const btn = document.getElementById('saveFinImportBtn');
const n = finImportSelected().length;
btn.disabled = !n;
btn.textContent = n ? tk('depot.importTransactions2', { n }) : tk('depot.import');
}
function saveImportFromModal() {
const sel = finImportSelected();
if (!sel.length) return;
const goalFor = {};
let goals = finance.savingsGoals.slice();
const newGoals = [];
Object.values(finImport.groups).forEach(g => {
if (g.target === 'skip') return;
const rows = sel.filter(it => it.isin === g.isin);
if (!rows.length) return;
if (g.target === 'new' || !goals.some(x => x.id === g.target)) {
const first = rows.reduce((m, it) => (it.date < m ? it.date : m), rows[0].date);
const goal = {
id: 'g' + newRecordId().slice(0, 12), depot: finDepot(finImportDepotId) ? finImportDepotId : finFallbackDepotId(),
created: first, name: (g.name || g.isin).slice(0, 40), icon: '📈',
color: FIN_GOAL_COLORS[(goals.length + newGoals.length) % FIN_GOAL_COLORS.length],
target: null, targetDate: '', startBalance: 0, isin: g.isin, startShares: 0,
};
newGoals.push(goal);
goalFor[g.isin] = goal.id;
} else {
goalFor[g.isin] = g.target;
}
});
goals = goals.concat(newGoals);
const trades = sel.filter(it => goalFor[it.isin]).map(it => ({
id: it.id, goal: goalFor[it.isin], isin: it.isin, date: it.date, type: it.kind,
amount: it.amount, shares: it.shares, price: it.price, fee: it.fee, source: String(finImport.fileName || '').slice(0, 60),
}));
const maxByGoal = {};
trades.forEach(t => { if (!maxByGoal[t.goal] || t.date > maxByGoal[t.goal]) maxByGoal[t.goal] = t.date; });
goals = goals.map(g => {
const mx = maxByGoal[g.id];
if (!mx) return g;
const upd = { ...g, importedUntil: (g.importedUntil && g.importedUntil > mx) ? g.importedUntil : mx };
if (!upd.isin) { const t = trades.find(x => x.goal === g.id); if (t) upd.isin = t.isin; }
const firstTrade = trades.filter(x => x.goal === g.id).reduce((m, x) => (x.date < m ? x.date : m), mx);
if (!upd.created || firstTrade < upd.created) upd.created = firstTrade;
return upd;
});
const existing = new Set(finance.etfTrades.map(t => t.id));
finance.savingsGoals = goals;
finance.etfTrades = finance.etfTrades.concat(trades.filter(t => !existing.has(t.id))).slice(-5000);
persistState();
closeImportModal();
renderFinance();
loadEtfQuotes(true, [...new Set(trades.map(t => t.isin))]);
finShowToast(tk('depot.transactionsImported', { v: trades.length, v2: newGoals.length ? ', ' + tk('depot.positionsCreatedN', { n: newGoals.length }) : '' }));
}
function removeGoalImports(goalId) {
const g = finGoal(goalId);
const n = finance.etfTrades.filter(t => t.goal === goalId).length;
if (!g || !n) return;
if (!confirm(tk('depot.removeImportedTransactionsAfterwards', { n, name: g.name }))) return;
finance.etfTrades = finance.etfTrades.filter(t => t.goal !== goalId);
finance.savingsGoals = finance.savingsGoals.map(x => {
if (x.id !== goalId) return x;
const { importedUntil, ...rest } = x;
return rest;
});
persistState();
closeGoalModal();
renderFinance();
finShowToast(tk('depot.importedTransactionsRemoved'));
}

function finMatchGoalByText(text, depotId = null) {
const raw = String(text || '').trim();
if (!raw) return null;
const goals = depotId ? finGoalsInDepot(depotId) : finance.savingsGoals;
const isins = raw.toUpperCase().match(/[A-Z]{2}[A-Z0-9]{9}[0-9]/g) || [];
for (const i of isins) { const g = goals.find(x => x.isin === i); if (g) return g; }

const STOP = new Set(['sparrate', 'sparplan', 'spar', 'rate', 'etf', 'etfs', 'monatlich', 'monatliche', 'einzahlung', 'kauf', 'ucits', 'acc', 'dist', 'thes', 'aussch', 'f\u00fcr', 'fuer', 'den', 'die', 'der', 'und', 'in', 'auf']);
const clean = str => String(str || '').toLowerCase().replace(/[^a-z0-9\u00e4\u00f6\u00fc\u00df]+/g, ' ').split(' ').filter(w => w && !STOP.has(w));
const tWords = clean(raw);
if (!tWords.length) return null;
const t = tWords.join(' ');
let best = null, bestScore = 0;
goals.forEach(g => {
const nWords = clean(g.name);
if (!nWords.length) return;
const n = nWords.join(' ');
let score = 0;
if (n.length >= 3 && (t.includes(n) || (t.length >= 4 && n.includes(t)))) score = 100 + n.length;
else {
const shared = nWords.filter(w => w.length >= 3 && tWords.includes(w)).length;
if (shared >= 2 || (shared === 1 && nWords.length === 1)) score = shared * 10;
}
if (score > bestScore) { best = g; bestScore = score; }
});
return best;
}
function finResolveSavingsLink(e) {
const l = finLinkParse(e.link);
if (l && l.type === 'position' && finGoal(l.id)) return e.link;
if (l && l.type === 'depot' && finDepot(l.id)) return e.link; 
const g = finMatchGoalByText(e.title) || finMatchGoalByText(e.note);
return g ? 'position:' + g.id : (e.link || '');
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('financeimport');

;
/* js/contractdocs.js */


 
let finDocs = []; 
let finDocsLoaded = false;
let finDocsLoadedAt = 0;
let finDocsError = ''; 
let finDocsLoading = null;
let finDocToken = '';
let finDocTokenAt = 0;
const finDocUploading = {}; 
let finDocPick = null; 



const FIN_DOC_FORMER_KEYS = { reference: 'bezug', type: 'typ', date: 'datum', size: 'groesse', file: 'datei' };
function finDocFromRecord(rec) {
const r = rec || {};
const pick = k => (r[k] !== undefined ? r[k] : r[FIN_DOC_FORMER_KEYS[k]]);
const d = { id: r.id, reference: PINN_VOCAB.ref(pick('reference') || ''), name: r.name || '', type: PINN_VOCAB.value('finDocType', pick('type') || 'other'),
date: pick('date') || '', size: Number(pick('size')) || 0, file: pick('file') || '', created: r.created || '' };
Object.keys(FIN_DOC_FORMER_KEYS).forEach(k => {
try { Object.defineProperty(d, FIN_DOC_FORMER_KEYS[k], { configurable: true, enumerable: false, get() { return this[k]; } }); } catch (e) {   }
});
return d;
}
function finDocsCacheWrite() {
try { localStorage.setItem(LS_FIN_DOCS, JSON.stringify({ family: finFamilyKey(), list: finDocs })); } catch (e) {   }
}
function finDocsFor(ref) { ref = PINN_VOCAB.ref(ref); return finDocs.filter(d => d.reference === ref); }
function finDocType(id) { id = PINN_VOCAB.value('finDocType', id); return FIN_DOC_TYPES.find(t => t.id === id) || FIN_DOC_TYPES[FIN_DOC_TYPES.length - 1]; }
async function loadFinDocs(force = false) {
if (isCurrentUserGuest() || !finFamilyKey()) return;
if (finDocsLoading) return finDocsLoading;
if (!force && Date.now() - finDocsLoadedAt < 60 * 1000) return;
if (!finDocsLoaded && !finDocs.length) {
try {
const c = JSON.parse(localStorage.getItem(LS_FIN_DOCS) || 'null');
if (c && c.family === finFamilyKey() && Array.isArray(c.list)) finDocs = c.list.map(finDocFromRecord);
} catch (e) {   }
}
finDocsLoading = (async () => {
try {
const list = await pb.collection(FIN_DOC_COLLECTION).getFullList({ filter: pb.filter('family = {:f}', { f: finFamilyKey() }), sort: '-created', requestKey: null });
finDocs = list.map(finDocFromRecord);
finDocsLoaded = true;
finDocsError = '';
finDocsCacheWrite();
} catch (err) {
finDocsError = (err && err.status === 404) ? 'missing' : 'offline';
} finally {
finDocsLoadedAt = Date.now();
finDocsLoading = null;
}
finDocsChanged();
})();
return finDocsLoading;
}
function finDocsChanged() {
try {
if (currentView === 'finance' && finTab === 'contracts') renderContracts();
if (currentView === 'finance' && finTab === 'expenses') renderFinance();
const dm = document.getElementById('contractDetailModal');
if (vtDetailId && dm && !dm.classList.contains('hidden')) renderContractDetail();
const em = document.getElementById('expenseModal');
if (em && !em.classList.contains('hidden')) renderExpenseDocs();
paCall('vehicles.docsChanged'); 
} catch (e) {   }
}
function finDocBaseUrl(path) {
if (typeof pb.buildURL === 'function') return pb.buildURL(path);
if (typeof pb.buildUrl === 'function') return pb.buildUrl(path);
return String(PB_URL || '').replace(/\/$/, '') + path;
}
function finDocUrl(d) {
const url = finDocBaseUrl(`/api/files/${FIN_DOC_COLLECTION}/${encodeURIComponent(d.id)}/${encodeURIComponent(d.file)}`);
return finDocToken ? url + '?token=' + encodeURIComponent(finDocToken) : url;
}

async function ensureFinDocToken(force = false) {
if (!force && finDocToken && Date.now() - finDocTokenAt < 90 * 1000) return finDocToken;
try {
const res = await apiFetch('/api/files/token', { method: 'POST' });
if (res.ok) {
const j = await res.json().catch(() => ({}));
if (j && j.token) { finDocToken = j.token; finDocTokenAt = Date.now(); }
}
} catch (e) {   }
return finDocToken;
}
function refreshDocLinks() {
document.querySelectorAll('a.fin-doc-link[data-doc]').forEach(a => {
const d = finDocs.find(x => x.id === a.dataset.doc);
if (d) a.href = finDocUrl(d);
});
}
function finDocRowsHtml(docs, ref) {
const rows = docs.map(d => {
const t = finDocType(d.type);
const isPdf = /\.pdf$/i.test(d.file);
const isImg = /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(d.file);
const icon = isImg ? '🖼️' : isPdf ? t.icon : '📎';
const meta = [t.label, vtFmt(d.date), vtFileSize(d.size)].filter(Boolean).join(' · ');
return `
      <div class="fin-doc-row flex items-center gap-1.5 rounded-xl border border-ink/10 pl-2.5 pr-1 py-1.5">
        <a class="fin-doc-link flex-1 min-w-0 flex items-center gap-2.5 py-0.5" data-doc="${escapeHtml(d.id)}" href="${escapeHtml(finDocUrl(d))}" target="_blank" rel="noopener">
          <span class="text-xl leading-none shrink-0">${icon}</span>
          <span class="min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(d.name || d.file || tk('search.type.doc'))}</span>
            <span class="block text-[11px] text-ink/45 truncate">${escapeHtml(meta)}</span>
          </span>
        </a>
        <button type="button" data-doc-edit="${escapeHtml(d.id)}" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-pine hover:bg-ink/5 grid place-items-center text-sm" aria-label="${escapeHtml(tk('contract.rename'))}" title="${escapeHtml(tk('contract.rename'))}">✎</button>
        <button type="button" data-doc-del="${escapeHtml(d.id)}" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('common.delete'))}" title="${escapeHtml(tk('common.delete'))}">×</button>
      </div>`;
}).join('');
const up = finDocUploading[ref] || 0;
const upHtml = up ? `<div class="flex items-center gap-2 rounded-xl border border-dashed border-ink/20 px-3 py-2 text-xs text-ink/50"><span class="fin-etf-spin">⏳</span> ${escapeHtml(tk('contract.uploadingN', { n: up }))}</div>` : '';
return rows + upHtml;
}
function finDocStatusHint() {
if (finDocsError === 'missing') return ('<p class="text-xs text-red-500">' + escapeHtml(tk('contract.hookFilesMissing')) + '</p>');
if (finDocsError === 'offline' && !finDocsLoaded) return ('<p class="text-xs text-ink/45">' + escapeHtml(tk('contract.offlineDocumentsAreOnly')) + '</p>');
return '';
}
function finSafeFileName(name) {
const clean = String(name || 'document').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
return (clean || 'document').slice(-120);
}

function finCompressDocImage(file) {
return new Promise(resolve => {
if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type || '')) { resolve(null); return; }
let url = '';
try { url = URL.createObjectURL(file); } catch (e) { resolve(null); return; }
const img = new Image();
img.onload = () => {
try {
const w = img.naturalWidth, h = img.naturalHeight;
const max = Math.max(w, h);
if (!max || (max <= FIN_DOC_IMAGE_MAX_PX && file.size < 1.5 * 1024 * 1024 && /jpeg|png|webp/i.test(file.type))) { URL.revokeObjectURL(url); resolve(null); return; }
const scale = Math.min(1, FIN_DOC_IMAGE_MAX_PX / max);
const canvas = document.createElement('canvas');
canvas.width = Math.round(w * scale);
canvas.height = Math.round(h * scale);
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, canvas.width, canvas.height);
ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
URL.revokeObjectURL(url);
canvas.toBlob(b => resolve(b && b.size < file.size * 1.1 ? b : null), 'image/jpeg', 0.85);
} catch (e) { URL.revokeObjectURL(url); resolve(null); }
};
img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
img.src = url;
});
}
async function finUploadDoc(file, ref, type) {
let blob = file;
let fileName = file.name || 'document';
const small = await finCompressDocImage(file).catch(() => null);
if (small) { blob = small; fileName = fileName.replace(/\.[^.]+$/, '') + '.jpg'; }
if (blob.size > FIN_DOC_MAX_BYTES) { const e = new Error(tk('contract.tooLargeMax25', { name: file.name })); e.local = true; throw e; }
const display = String(file.name || tk('search.type.doc')).replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 200) || tk('search.type.doc');
const form = new FormData();
form.append('file', blob, finSafeFileName(fileName));
form.append('reference', ref);
form.append('name', display);
form.append('type', PINN_VOCAB.value('finDocType', type || 'other'));
form.append('date', finTodayIso());
form.append('size', String(blob.size || 0));
form.append('created_by', (currentUser() && currentUser().id) || '');
form.append('family', finFamilyKey());
if (fundsServer === true && activeFundId) form.append('fund', activeFundId);
const rec = await pb.collection(FIN_DOC_COLLECTION).create(form, { requestKey: null });
const doc = finDocFromRecord(rec);
finDocs = [doc, ...finDocs.filter(d => d.id !== doc.id)];
finDocsLoaded = true;
finDocsError = '';
finDocsCacheWrite();
return doc;
}
function finDocErrorText(err, file) {
if (err && err.local) return err.message;
const st = err && err.status;
if (st === 404) return tk('contract.hookMissing');
if (st === 400) return tk('contract.wasNotAcceptedPdf', { name: (file && file.name) || tk('contract.file') });
if (st === 403) return tk('contract.noPermissionDocuments');
if (!st) return tk('contract.noConnectionNasPlease');
return tk('contract.uploadFailed', { error: (err && err.message) || tk('common.unknownError') });
}
async function finUploadMany(files, ref, type) {
ref = PINN_VOCAB.ref(ref || ''); 
type = PINN_VOCAB.value('finDocType', type || '');
const list = Array.from(files || []).filter(Boolean);
if (!list.length) return;
if (!navigator.onLine) { finShowToast(tk('contract.noConnectionDocumentsCan'), true); return; }
finDocUploading[ref] = (finDocUploading[ref] || 0) + list.length;
finDocsChanged();
let ok = 0;
const errors = [];
for (const f of list) {
try {
await finUploadDoc(f, ref, type);
ok++;
} catch (err) {
errors.push(finDocErrorText(err, f));
} finally {
finDocUploading[ref] = Math.max(0, (finDocUploading[ref] || 1) - 1);
finDocsChanged();
}
}
let extra = '';
if (ok && type === 'confirmation' && /^contract:/.test(ref)) {
const c = vtContract(ref.slice(9));
if (c && c.cancel && !c.cancel.confirmed) {
finance.contracts = finance.contracts.map(x => x.id === c.id ? { ...x, cancel: { ...x.cancel, confirmed: true } } : x);
vtAfterChange();
extra = ' ' + tk('contract.cancelMarkedConfirmed');
}
}
if (errors.length) finShowToast(errors[0], true);
else finShowToast(tk('contract.docsSavedN', { n: ok }) + extra);
}
async function finDeleteDoc(id) {
await pb.collection(FIN_DOC_COLLECTION).delete(id, { requestKey: null });
finDocs = finDocs.filter(d => d.id !== id);
finDocsCacheWrite();
}


function finDeleteDocsFor(ref) { undoLater(() => finDeleteDocsNow(ref)); }
async function finDeleteDocsNow(ref) {
ref = PINN_VOCAB.ref(ref || '');
if (isCurrentUserGuest()) return;
if (!finDocsLoaded) await loadFinDocs(true);
const docs = finDocsFor(ref);
if (!docs.length) return;
let failed = 0;
for (const d of docs) {
try { await finDeleteDoc(d.id); } catch (e) { failed++; }
}
finDocsChanged();
if (failed) finShowToast(tk('contract.docsDeleteFailedN', { n: failed }), true);
}
function finPickDocs(target) {
if (isCurrentUserGuest()) return;
finDocPick = target;
const inp = document.getElementById('finDocFileInput');
inp.value = '';
inp.click();
}
async function onFinDocFilesChosen(e) {
const files = Array.from(e.target.files || []);
e.target.value = '';
const target = finDocPick;
finDocPick = null;
if (!target || !files.length) return;
if (target.mode === 'fzlog-new') {

paCall('vehicles.pendingDocs', files);
return;
}
if (target.mode === 'expense' && !(editingExpenseId && expenseModalMode.existing)) {

expenseDocPending = expenseDocPending.concat(files).slice(0, 10);
renderExpenseDocs();
const pdf = files.find(pinnIsPdfFile);
if (pdf) expenseAutofillFromPdf(pdf); 
return;
}
await finUploadMany(files, target.reference, target.type);
}

document.addEventListener('click', async (ev) => {
const link = ev.target.closest('a.fin-doc-link[data-doc]');
if (link) {
const d = finDocs.find(x => x.id === link.dataset.doc);
if (!d) return;

if (docIsPdfName(d.file) || docIsImageName(d.file)) {
ev.preventDefault();
const ready = (finDocToken && Date.now() - finDocTokenAt < 100 * 1000) ? Promise.resolve() : ensureFinDocToken(true).then(refreshDocLinks);
openFileViewer(ready.then(() => finDocUrl(d)), { name: d.file });
return;
}
if (!finDocToken || Date.now() - finDocTokenAt > 100 * 1000) {

ev.preventDefault();
const w = window.open('', '_blank');
await ensureFinDocToken(true);
refreshDocLinks();
if (w) w.location.href = finDocUrl(d);
else finShowToast(tk('contract.pleaseTapAgain'));
}
return;
}
const del = ev.target.closest('[data-doc-del]');
if (del) {
const d = finDocs.find(x => x.id === del.dataset.docDel);
if (!d || !confirm(tk('contract.deleteDocument', { name: d.name || d.file }))) return;
try { await finDeleteDoc(d.id); finDocsChanged(); finShowToast(tk('contract.documentDeleted')); }
catch (err) { finShowToast(tk('contract.deletingFailedNoConnection'), true); }
return;
}
const edit = ev.target.closest('[data-doc-edit]');
if (edit) {
const d = finDocs.find(x => x.id === edit.dataset.docEdit);
if (!d) return;
const name = prompt(tk('contract.nameDocument'), d.name || '');
if (name == null) return;
const clean = name.replace(/\s+/g, ' ').trim().slice(0, 200);
if (!clean || clean === d.name) return;
try {
await pb.collection(FIN_DOC_COLLECTION).update(d.id, { name: clean }, { requestKey: null });
finDocs = finDocs.map(x => x.id === d.id ? finDocFromRecord({ ...x, name: clean }) : x);
finDocsCacheWrite();
finDocsChanged();
} catch (err) { finShowToast(tk('contract.renamingFailedNoConnection'), true); }
return;
}
const pend = ev.target.closest('[data-pending-del]');
if (pend) {
expenseDocPending.splice(Number(pend.dataset.pendingDel), 1);
renderExpenseDocs();
}
});

setInterval(() => {
if (document.visibilityState !== 'visible' || !document.querySelector('a.fin-doc-link')) return;
ensureFinDocToken(true).then(refreshDocLinks);
}, 60 * 1000);
 
let expenseDocPending = []; 
function finExpenseDocsSetup(expense, isRec) {
expenseDocPending = [];
const wrap = document.getElementById('expenseDocsWrap');
if (!wrap) return;
wrap.classList.toggle('hidden', !!isRec || isCurrentUserGuest());
renderExpenseDocs();
if (expense && !isCurrentUserGuest()) {
loadFinDocs();
if (finDocsFor('expense:' + expense.id).length) ensureFinDocToken().then(refreshDocLinks);
}
}
function renderExpenseDocs() {
const list = document.getElementById('expenseDocsList');
if (!list) return;
const id = editingExpenseId;
const ref = id ? 'expense:' + id : '';
const docs = ref ? finDocsFor(ref) : [];
const pending = expenseDocPending.map((f, i) => `
    <div class="flex items-center gap-2 rounded-xl border border-dashed border-ink/20 pl-2.5 pr-1 py-1.5">
      <span class="text-lg shrink-0">📎</span>
      <span class="flex-1 min-w-0">
        <span class="block text-sm truncate">${escapeHtml(f.name || tk('contract.file'))}</span>
        <span class="block text-[11px] text-ink/45">${escapeHtml(tk('contract.uploadOnSave'))} · ${escapeHtml(vtFileSize(f.size))}</span>
      </span>
      <button type="button" data-pending-del="${i}" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('common.remove'))}">×</button>
    </div>`).join('');
const rows = finDocRowsHtml(docs, ref);
list.innerHTML = (rows + pending) || ('<p class="text-xs text-ink/40 italic">' + escapeHtml(tk('contract.receiptInvoiceWarrantyDocument')) + '</p>');
if (docs.length) list.insertAdjacentHTML('beforeend', finDocStatusHint());
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('contractdocs');

;
/* js/contractdialogs.js */


 
let vtCancelId = null;
let vtCancelEffTouched = false;
let vtLetterTouched = false;
function openContractCancel(id) {
const c = vtContract(id);
if (!c) return;
vtCancelId = id;
const today = finTodayIso();
const cancelled = !!(c.cancel && vtIsIso(c.cancel.effective));
const sent = cancelled && vtIsIso(c.cancel.sent) ? c.cancel.sent : today;
vtSet('ccSent', sent);
vtSet('ccEffective', cancelled ? c.cancel.effective : vtEarliestEnd(c, sent));
vtCancelEffTouched = cancelled;
vtLetterTouched = false;
document.getElementById('ccConfirmed').checked = !!(cancelled && c.cancel.confirmed);
document.getElementById('contractCancelTitle').textContent = cancelled ? tk('contract.cancellation', { name: c.name }) : tk('contract.cancel2', { name: c.name });
document.getElementById('ccRevokeBtn').classList.toggle('hidden', !cancelled);
document.getElementById('ccSaveBtn').textContent = cancelled ? tk('common.save') : tk('contract.saveAsCancelled');
document.getElementById('ccMailBtn').classList.toggle('hidden', !(c.contact && c.contact.email));
updateContractCancelUi(true);
document.getElementById('contractCancelModal').classList.remove('hidden');
armModalSnapshot('contractCancelModal');
}
function closeContractCancel() {
document.getElementById('contractCancelModal').classList.add('hidden');
vtCancelId = null;
}
function updateContractCancelUi(regenLetter) {
const c = vtContract(vtCancelId);
if (!c) return;
const sent = vtVal('ccSent');
if (!vtCancelEffTouched && vtIsIso(sent)) vtSet('ccEffective', vtEarliestEnd(c, sent));
const eff = vtVal('ccEffective');
const info = document.getElementById('ccInfo');
const kind = vtTermType(c);
const earliest = vtIsIso(sent) ? vtEarliestEnd(c, sent) : '';
let text = '';
if (kind === 'open') text = tk('contract.cc.open', { notice: vtNoticeText(c), sent: vtFmt(sent), date: vtFmt(earliest) });
else if (earliest) {
const dl = vtMinusNotice(earliest, vtNotice(c));
text = tk('contract.cc.fixed', { notice: vtNoticeText(c), until: vtFmt(dl), date: vtFmt(earliest) });
} else text = tk('contract.withoutEndTermEnd');
const rec = vtRec(c);
if (rec && vtIsIso(eff)) text += ` ${tk('contract.debitEnds', { date: vtFmt(eff) })}`;
info.textContent = text;
if (regenLetter || !vtLetterTouched) vtSet('ccLetter', vtLetter(c, eff));
}
function vtLetter(c, effIso) {
const holder = (c.holder && memberById(c.holder)) || currentMember();
const holderName = vtFullName(holder);
const ct = c.contact || {};
const lines = [];
if (holderName) lines.push(holderName, '');
lines.push(c.provider || c.name || '');
if (ct.address) ct.address.split(/\r?\n/).forEach(l => lines.push(l));
lines.push('', vtFmt(finTodayIso()), '');
lines.push(c.name ? tk('contract.letter.subjectNamed', { name: c.name }) : tk('contract.letter.subject'));
if (c.customerNo) lines.push(tk('contract.letter.customerNo', { no: c.customerNo }));
if (c.contractNo) lines.push(tk('contract.letter.contractNo', { no: c.contractNo }));
lines.push('', tk('contract.dearSirMadam'), '');
lines.push(vtIsIso(effIso)
? tk('contract.iHerebyGiveNotice', { date: vtFmt(effIso) })
: tk('contract.iHerebyGiveNotice2'));
lines.push('', tk('contract.pleaseConfirmWritingReceipt'));
if (vtRec(c)) lines.push(tk('contract.iRevokeDirectDebit'));
lines.push(tk('contract.iObjectBeingContacted'));
lines.push('', tk('contract.kindRegards'), '', holderName || '');
return lines.join('\n');
}
function saveContractCancel() {
const c = vtContract(vtCancelId);
if (!c) return;
const sent = vtVal('ccSent');
const eff = vtVal('ccEffective');
if (!vtIsIso(eff)) { document.getElementById('ccEffective').focus(); finShowToast(tk('contract.pleaseEnterWhenCancellation'), true); return; }
const upd = { ...c, cancel: { sent: vtIsIso(sent) ? sent : finTodayIso(), effective: eff, confirmed: document.getElementById('ccConfirmed').checked } };
finance.contracts = finance.contracts.map(x => x.id === c.id ? upd : x);
vtApplyCancelToRecurring(upd);
closeContractCancel();
vtAfterChange();
if (vtDetailId === c.id) renderContractDetail();
finShowToast((vtRec(upd) ? tk('contract.cancelledDebitEnds', { date: vtFmt(eff) }) : tk('contract.cancelledAsOfToast', { date: vtFmt(eff) })) + ' ' + tk('contract.cancelTip'));
}
function revokeContractCancel() {
const c = vtContract(vtCancelId);
if (!c || !confirm(tk('contract.withdrawCancellationContractThen'))) return;
const upd = { ...c, cancel: null };
finance.contracts = finance.contracts.map(x => x.id === c.id ? upd : x);
vtApplyCancelToRecurring(upd);
closeContractCancel();
vtAfterChange();
if (vtDetailId === c.id) renderContractDetail();
finShowToast(tk('contract.cancellationWithdrawn'));
}
function mailContractCancel() {
const c = vtContract(vtCancelId);
if (!c || !c.contact || !c.contact.email) return;
const subject = c.customerNo ? tk('contract.mail.subjectNo', { name: c.name, no: c.customerNo }) : tk('contract.mail.subject', { name: c.name });
location.href = `mailto:${encodeURIComponent(c.contact.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(vtVal('ccLetter'))}`;
}
 
let vtCatDraft = null;
function openContractCategories() {
vtCatDraft = vtCategories().map(c => ({ ...c }));
renderContractCategoryEditor();
document.getElementById('contractCategoryModal').classList.remove('hidden');
armModalSnapshot('contractCategoryModal');
}
function closeContractCategories() {
document.getElementById('contractCategoryModal').classList.add('hidden');
vtCatDraft = null;
}
function renderContractCategoryEditor() {
const wrap = document.getElementById('contractCategoryEditor');
const finCats = finance.categories.filter(c => c.id !== FIN_INCOME_CATEGORY && c.id !== FIN_SAVINGS_CATEGORY);
wrap.innerHTML = vtCatDraft.map((c, i) => `
    <div class="rounded-xl border border-ink/10 p-2" data-idx="${i}">
      <div class="flex items-center gap-2">
        ${sympInput(c.icon, tk('household.icon'))}
        <input type="text" data-field="label" value="${escapeHtml(i18nT(c.label || ''))}" maxlength="40" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('common.name'))}" />
        ${c.id === 'other' ? '<span class="w-8 shrink-0"></span>' : ('<button type="button" data-action="delete" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="' + escapeHtml(tk('common.delete')) + '">×</button>')}
      </div>
      <div class="flex items-center gap-2 mt-1.5">
        <span class="text-[11px] text-ink/45 shrink-0 w-11 text-center">💶</span>
        <select data-field="finCat" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1.5 text-xs bg-white" aria-label="${escapeHtml(tk('contract.expenseCategory'))}">
          ${finCats.map(f => `<option value="${escapeHtml(f.id)}"${f.id === (c.finCat || 'other') ? ' selected' : ''}>${escapeHtml(tk('contract.expensesCat', { cat: (f.icon ? f.icon + ' ' : '') + i18nT(f.label) }))}</option>`).join('')}
        </select>
      </div>
    </div>`).join('');
wrap.querySelectorAll('[data-idx]').forEach(row => {
const i = Number(row.dataset.idx);
row.querySelectorAll('[data-field]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { vtCatDraft[i][inp.dataset.field] = inp.value; }));
const del = row.querySelector('[data-action="delete"]');
if (del) del.addEventListener('click', () => {
const item = vtCatDraft[i];
const used = vtContracts().filter(c => c.category === item.id).length;
if (used && !confirm(tk('contract.catUsedN', { name: i18nT(item.label), n: used }))) return;
vtCatDraft.splice(i, 1);
renderContractCategoryEditor();
});
});
}
function addContractCategory() {
vtCatDraft.push({ id: 'vk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: '', icon: '🏷️', color: FIN_CUSTOM_PALETTE[vtCatDraft.length % FIN_CUSTOM_PALETTE.length], finCat: 'other' });
renderContractCategoryEditor();
const inputs = document.querySelectorAll('#contractCategoryEditor input[data-field="label"]');
const last = inputs[inputs.length - 1];
if (last) setTimeout(() => last.focus(), 30);
}
function saveContractCategories() {
const cats = vtCatDraft.map(c => ({ ...c, label: String(c.label || '').trim().slice(0, 40), icon: String(c.icon || '').trim().slice(0, 4) })).filter(c => c.label);
if (!cats.some(c => c.id === 'other')) cats.push({ ...VT_DEFAULT_CATEGORIES[VT_DEFAULT_CATEGORIES.length - 1] });
const ids = new Set(cats.map(c => c.id));
finance.contractCategories = cats;
finance.contracts = finance.contracts.map(c => ids.has(c.category) ? c : { ...c, category: 'other' });
closeContractCategories();
vtAfterChange();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('contractdialogs');

;
/* js/contractform.js */


 
function openContractDetail(id) {
const c = vtContract(id);
if (!c) { finShowToast(tk('contract.contractNoLongerExists'), true); return; }
vtDetailId = id;
renderContractDetail();
document.getElementById('contractDetailModal').classList.remove('hidden');
loadFinDocs(true);
ensureFinDocToken().then(refreshDocLinks);
}
function closeContractDetail() {
document.getElementById('contractDetailModal').classList.add('hidden');
vtDetailId = null;
}
function renderContractDetail() {
const body = document.getElementById('contractDetailBody');
if (!body) return;
const c = vtContract(vtDetailId);
if (!c) { closeContractDetail(); return; }
const today = finTodayIso();
const v = vtStatusView(c, today);
const s = v.s;
const cat = vtCategory(c.category);
const cost = vtCost(c, today);
const rem = vtReminder(c);
const holder = c.holder ? memberById(c.holder) : null;
let costHtml = ('<p class="text-xs text-ink/45">' + escapeHtml(tk('contract.noRunningCostsStored')) + '</p>');
if (cost) {
const startRec = finRecStart(cost.r);
const dates = startRec ? finRecDates(cost.r, startRec, today) : [];
const paid = dates.reduce((t, d) => t + Math.max(0, finRecurringAmountFor(cost.r, d)), 0);
const yearStart = today.slice(0, 4) + '-01-01';
const paidYear = dates.filter(d => d >= yearStart).reduce((t, d) => t + Math.max(0, finRecurringAmountFor(cost.r, d)), 0);
const fcat = finCategory(cost.r.category);
const hist = (Array.isArray(cost.r.history) ? cost.r.history : []).filter(h => h && h.from).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
const histHtml = hist.length > 1 ? `
      <details class="mt-2"><summary class="text-xs text-ink/50 cursor-pointer select-none">${escapeHtml(tk('contract.priceHistoryN', { n: hist.length - 1 }))}</summary>
        <div class="mt-1">${hist.map((h, i) => {
          const prev = i ? Number(hist[i - 1].amount) || 0 : null;
          const diff = prev != null ? (Number(h.amount) || 0) - prev : 0;
          return `<div class="vt-row"><span>${escapeHtml(tk('contract.fromDate', { date: vtFmt(h.from) }))}</span><span>${fmtEur(h.amount)}${prev != null && Math.abs(diff) > 0.001 ? ` <span style="color:${diff > 0 ? FIN_RED : FIN_GREEN}">(${diff > 0 ? '+' : '−'}${fmtEur(Math.abs(diff))})</span>` : ''}</span></div>`;
        }).join('')}</div>
      </details>` : '';
costHtml = `
      <div class="vt-tiles">
        ${vtCostTile(escapeHtml(tk('contract.costs')), fmtEur(cost.amount), escapeHtml(vtIntervalLabel(cost.interval)))}
        ${vtCostTile(escapeHtml(tk('contract.perYear')), fmtEur(cost.running ? cost.monthly * 12 : 0), escapeHtml(cost.running ? tk('contract.converted') : tk('contract.endedLower')))}
        ${vtCostTile(escapeHtml(tk('contract.paid')), fmtEur(paid), escapeHtml(tk('contract.ofWhichInYear', { amount: fmtEur(paidYear), year: today.slice(0, 4) })))}
      </div>
      <p class="text-xs text-ink/50 mt-2">${cost.next ? `${escapeHtml(tk('contract.nextDebit'))} <b>${escapeHtml(finDayLabel(cost.next))}</b> · ` : (cost.running ? '' : escapeHtml(tk('contract.debitEnded')) + ' · ')}${escapeHtml(tk('contract.expenseCatLabel', { cat: (fcat.icon ? fcat.icon + ' ' : '') + i18nT(fcat.label) }))}${cost.r.paidBy && memberById(cost.r.paidBy) ? ' · ' + escapeHtml(memberSelfTk(memberById(cost.r.paidBy), 'contract.paidByName')) : ''}</p>
      ${histHtml}
      ${cost.parts && cost.parts.length > 1 ? `<div class="mt-2">${cost.parts.map(p => `<div class="vt-row"><span>${escapeHtml(p.title || i18nT(finCategory(p.category).label))}</span><span><span class="vt-amt">${fmtEur(finRecurringAmountFor(p, today))}</span> <span class="text-ink/45">${escapeHtml(vtIntervalLabel(finRecInterval(p)))}${finRecIsRunning(p, today) ? '' : (' ' + tk('contract.ended'))}</span></span></div>`).join('')}</div>` : ''}`;
}
const rows = [];
const kind = vtTermType(c);
if (vtIsIso(c.start)) rows.push([tk('event.start'), vtFmt(c.start)]);
if (kind === 'fixed') {
const mm = parseInt(c.minMonths, 10) || 0;
rows.push([tk('contract.term'), mm ? tk('contract.termFixedMin', { min: vtMonthsText(mm), renew: vtMonthsText(vtRenew(c)) }) : tk('contract.termFixed', { renew: vtMonthsText(vtRenew(c)) })]);
rows.push([tk('contract.noticePeriod'), tk('contract.noticeToTermEnd', { notice: vtNoticeText(c) })]);
if (s.state === 'active' && s.termEnd) rows.push([tk('contract.currentTermEnd'), vtFmt(s.termEnd)]);
} else if (c.fixedCosts) {
rows.push([tk('contract.kind'), tk('contract.fixedCostsLong')]);
} else if (kind === 'open') {
rows.push([tk('contract.term'), tk('contract.termOpen')]);
rows.push([tk('contract.noticePeriod'), c.noticeMonthEnd ? tk('contract.noticeToMonthEnd', { notice: vtNoticeText(c) }) : vtNoticeText(c)]);
} else {
rows.push([tk('contract.term'), tk('contract.termOnce')]);
if (vtFirstEnd(c)) rows.push([tk('event.endsOn'), vtFmt(vtFirstEnd(c))]);
}
if (c.cancel && vtIsIso(c.cancel.effective)) {
if (vtIsIso(c.cancel.sent)) rows.push([tk('contract.cancelledOn'), vtFmt(c.cancel.sent)]);
rows.push([tk('contract.effectiveAs'), vtFmt(c.cancel.effective)]);
rows.push([tk('contract.confirmation'), c.cancel.confirmed ? tk('contract.receivedCheck') : tk('contract.stillPending')]);
} else if (kind !== 'open') {
rows.push([tk('event.reminder'), rem.on ? (rem.last && rem.days > 3 ? tk('contract.remindDaysPlus3', { n: rem.days, to: vtReminderTargetsLabel(c) }) : tk('contract.remindDays', { n: rem.days, to: vtReminderTargetsLabel(c) })) : tk('contract.off')]);
}
if (c.extraReminder && vtIsIso(c.extraReminder.date)) rows.push([tk('contract.ownReminder'), vtFmt(c.extraReminder.date) + (c.extraReminder.text ? ' · ' + c.extraReminder.text : '')]);
const contact = c.contact || {};
const infoRows = [];
if (holder) infoRows.push([tk('contract.contractHolder'), memberLabel(holder)]);
if (c.customerNo) infoRows.push([tk('contract.customerNumber'), c.customerNo, true]);
if (c.contractNo) infoRows.push([tk('contract.contractNumber'), c.contractNo, true]);
const webUrl = contact.web ? (/^https?:\/\//i.test(contact.web) ? contact.web : 'https://' + contact.web) : '';
const contactBtns = [
contact.phone ? `<a href="tel:${escapeHtml(String(contact.phone).replace(/[^\d+]/g, ''))}" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">📞 ${escapeHtml(contact.phone)}</a>` : '',
contact.email ? `<a href="mailto:${escapeHtml(contact.email)}" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition truncate">✉️ ${escapeHtml(contact.email)}</a>` : '',
webUrl ? `<a href="${escapeHtml(webUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition truncate">${escapeHtml(tk('contract.customerPortal'))}</a>` : '',
].filter(Boolean).join('');
const docs = finDocsFor('contract:' + c.id);
const ref = 'contract:' + c.id;
let defType = docs.length ? 'invoice' : 'contract';
if (c.cancel && !docs.some(d => d.type === 'cancellation')) defType = 'cancellation';
if (c.cancel && !c.cancel.confirmed) defType = 'confirmation';
const docTypeOpts = FIN_DOC_TYPES.filter(t => t.id !== 'receipt' && !t.fz).map(t => `<option value="${t.id}"${t.id === defType ? ' selected' : ''}>${escapeHtml(t.icon + ' ' + i18nT(t.label))}</option>`).join('');
const docRows = finDocRowsHtml(docs, ref);
const canCancel = s.state === 'active' && kind !== 'once' && !c.fixedCosts;
const isCancelled = !!(c.cancel && vtIsIso(c.cancel.effective));
body.innerHTML = `
    <div class="flex items-start gap-3 mb-3 pr-6">
      <span class="shrink-0 w-12 h-12 rounded-full grid place-items-center text-2xl" style="background:${vtCatColor(cat)}22">${escapeHtml(cat.icon || '📄')}</span>
      <div class="flex-1 min-w-0">
        <h3 class="font-head text-lg leading-tight">${escapeHtml(c.name || tk('contract.docType.doc'))}</h3>
        <div class="text-xs text-ink/50 truncate">${escapeHtml([c.provider, i18nT(cat.label)].filter(Boolean).join(' · '))}</div>
      </div>
    </div>
    ${c.vehicle && paCall('vehicles.get', c.vehicle) ? `<button type="button" data-act="fz-open" class="mb-3 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(paCall('vehicles.icon', paCall('vehicles.get', c.vehicle)) || '🚗')} ${escapeHtml(paCall('vehicles.shortName', paCall('vehicles.get', c.vehicle)) || '')} ›</button>` : ''}
    <div class="vt-status-box ${v.tone} mb-4">
      <div class="text-sm font-semibold">${escapeHtml(i18nT(v.label))}</div>
      ${v.sub ? `<div class="text-xs opacity-80">${escapeHtml(v.sub)}</div>` : ''}
      ${s.state === 'active' && kind === 'fixed' && s.missed ? `<div class="text-xs opacity-80 mt-1">${escapeHtml(tk('contract.missedExtends', { date: vtFmt(s.termEnd), end: vtFmt(s.nextEnd) }))}</div>` : ''}
    </div>

    <h4 class="vt-detail-h">${escapeHtml(tk('contract.costs2'))}</h4>
    ${costHtml}

    <h4 class="vt-detail-h">📅 ${escapeHtml(tk('contract.termAndCancel'))}</h4>
    <div>${rows.map(r => `<div class="vt-row"><span>${escapeHtml(r[0])}</span><span>${escapeHtml(r[1])}</span></div>`).join('')}</div>
    <div class="flex flex-wrap gap-2 mt-3">
      ${canCancel ? ('<button type="button" data-act="cancel" class="px-3 py-1.5 rounded-lg border border-red-300 text-xs text-red-500 hover:bg-red-50 transition">' + escapeHtml(tk('contract.cancel')) + '</button>') : ''}
      ${isCancelled ? '<button type="button" data-act="cancel" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">✉️ ' + escapeHtml(tk('contract.cancelAndLetter')) + '</button>' : ''}
      ${(typeof paCanShare === 'function' && paCanShare()) ? '<button type="button" data-act="chat" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">💬 ' + escapeHtml(tk('chat.discuss')) + '</button>' : ''}
    </div>

    ${(infoRows.length || contactBtns || contact.address) ? `
      <h4 class="vt-detail-h">${tk('contract.contractDetailsContact')}</h4>
      <div>${infoRows.map(r => `<div class="vt-row"><span>${escapeHtml(r[0])}</span><span>${r[2] ? `<button type="button" class="font-mono text-ink/80 hover:text-pine" data-copy="${escapeHtml(r[1])}" title="${escapeHtml(tk('common.copy'))}">${escapeHtml(r[1])} ⧉</button>` : escapeHtml(r[1])}</span></div>`).join('')}</div>
      ${contactBtns ? `<div class="flex flex-wrap gap-2 mt-2">${contactBtns}</div>` : ''}
      ${contact.address ? `<p class="text-xs text-ink/55 mt-2" style="white-space:pre-line">${escapeHtml(contact.address)}</p>` : ''}` : ''}

    <h4 class="vt-detail-h">${escapeHtml(tk('contract.documents'))} <span class="text-ink/40 font-normal normal-case">${docs.length || ''}</span></h4>
    <div class="flex items-center gap-2 mb-2">
      <select id="vtDocTypeSelect" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1.5 text-xs bg-white" aria-label="${escapeHtml(tk('contract.typeDocument'))}">${docTypeOpts}</select>
      <button type="button" data-act="doc-add" class="shrink-0 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90 transition whitespace-nowrap">${escapeHtml(tk('contract.upload'))}</button>
    </div>
    <div class="flex flex-col gap-1.5">${docRows || ('<p class="text-xs text-ink/40 italic">' + escapeHtml(tk('contract.contractInvoicesCancellationConfirmation')) + '</p>')}</div>
    ${finDocStatusHint()}

    ${c.note ? `<h4 class="vt-detail-h">${escapeHtml(tk('contract.note'))}</h4><p class="text-sm text-ink/70" style="white-space:pre-line">${escapeHtml(c.note)}</p>` : ''}

    <div class="flex items-center gap-2 mt-5">
      <div class="flex-1"></div>
      <button type="button" data-act="close" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/60 hover:bg-ink/5 transition">${escapeHtml(tk('common.close'))}</button>
      <button type="button" data-act="edit" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('common.edit'))}</button>
    </div>`;
body.querySelectorAll('[data-act="cancel"]').forEach(b => b.addEventListener('click', () => openContractCancel(c.id)));
body.querySelector('[data-act="edit"]').addEventListener('click', () => openContractModal({ contract: c }));
const chatBtn = body.querySelector('[data-act="chat"]');
if (chatBtn) chatBtn.addEventListener('click', () => paShare({ k: 'contract', id: c.id, ti: [c.name, i18nT(v.label)].filter(Boolean).join(' · ') }, closeContractDetail));
body.querySelector('[data-act="close"]').addEventListener('click', closeContractDetail);
const fzBtn = body.querySelector('[data-act="fz-open"]');
if (fzBtn) fzBtn.addEventListener('click', () => { const vid = c.vehicle; closeContractDetail(); paCall('vehicles.open', vid); });
body.querySelector('[data-act="doc-add"]').addEventListener('click', () => {
if (!navigator.onLine) { finShowToast(tk('contract.noConnectionDocumentsCan'), true); return; }
finPickDocs({ mode: 'contract', reference: ref, type: document.getElementById('vtDocTypeSelect').value || 'other' });
});
body.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => vtCopyText(b.dataset.copy, tk('common.copied'))));
}
function vtCopyText(text, okMsg) {
const done = () => finShowToast(okMsg || tk('common.copied'));
if (navigator.clipboard && navigator.clipboard.writeText) {
navigator.clipboard.writeText(text).then(done).catch(() => vtCopyFallback(text, done));
} else vtCopyFallback(text, done);
}
function vtCopyFallback(text, done) {
const ta = document.createElement('textarea');
ta.value = text;
ta.setAttribute('readonly', '');
ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
document.body.appendChild(ta);
ta.select();
try { document.execCommand('copy'); done(); } catch (e) { finShowToast(tk('contract.copyingNotPossible'), true); }
ta.remove();
}
 
let vtDraftCategory = 'other';
let vtDraftRemindTo = [];
let vtFinCatTouched = false;
let vtFirstEndTouched = false;
let vtLinkRecId = '';
let vtPresetHome = ''; 
function vtVal(id) { const el = document.getElementById(id); return el ? String(el.value || '') : ''; }
function vtSet(id, v) { const el = document.getElementById(id); if (el) el.value = v == null ? '' : v; }




function vtSetupFund(isEdit) {
const wrap = document.getElementById('cfFundWrap');
const sel = document.getElementById('cfFund');
if (!fundsActiveMode() || !funds.length || !activeFund()) { wrap.classList.add('hidden'); return; }
const list = fundsSorted().slice().sort((a, b) => (a.kind === 'family' ? 0 : 1) - (b.kind === 'family' ? 0 : 1));
sel.innerHTML = list.map(k => `<option value="${escapeHtml(k.id)}">${escapeHtml((k.icon || '💶') + ' ' + fundDisplayName(k) + (k.kind === 'family' ? (' ' + tk('contract.withoutOwnFund')) : ''))}</option>`).join('');
sel.value = activeFundId;
sel.disabled = !!isEdit;
wrap.classList.remove('hidden');
vtFundInfo(isEdit);
}
function vtFundInfo(isEdit) {
const el = document.getElementById('cfFundInfo');
const k = activeFund();
if (!el) return;
if (!k) { el.textContent = ''; return; }
const n = fundUserIds(k).length;
el.textContent = (k.kind === 'family'
? tk('contract.allProfilesFamilySee')
: tk('contract.onlyFundMembersN', { n }))
+ (isEdit ? (' ' + tk('contract.fundExistingContractCannot')) : '');
}
function onVtFundChanged() {
const id = vtVal('cfFund');
if (!id || id === activeFundId || vtEditId || !fundById(id)) return;
const keepFinCat = vtVal('cfFinCat');
const keepPaid = vtVal('cfPaidBy');
fundsSetActive(id);
vtLinkRecId = '';
vtDraftCategory = vtCategory(vtDraftCategory).id;
renderVtCategoryPicker();
vtFillFinCatSelect(keepFinCat);
vtFillLinkRecSelect(null);
fillFinPaidBySelect('cfPaidBy', keepPaid);
const fzVehList = (paCall('vehicles.list') || []).filter(x => !paCall('vehicles.isArchived', x));
const fzSelEl = document.getElementById('cfVehicle');
fzSelEl.innerHTML = ('<option value="">' + escapeHtml(tk('contract.noVehicle')) + '</option>') + fzVehList.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(paCall('vehicles.label', x))}</option>`).join('');
fzSelEl.value = '';
document.getElementById('cfVehicleWrap').classList.toggle('hidden', !fzVehList.length);
vtFundInfo(false);
updateContractFormUi();
finShowToast((tk('fund.fund') + ' ') + fundDisplayName(activeFund()));
}
document.getElementById('cfFund').addEventListener('change', onVtFundChanged);
function openContractModal({ contract = null, fromRecurring = null, preset = null } = {}) {
if (isCurrentUserGuest()) return;
const today = finTodayIso();
vtEditId = contract ? contract.id : null;
const c = contract || {};
const rec = contract ? vtRec(contract) : fromRecurring;
vtLinkRecId = (!contract && fromRecurring) ? fromRecurring.id : '';
vtPresetHome = (!contract && preset && preset.home) ? String(preset.home) : '';
document.getElementById('contractModalTitle').textContent = contract ? tk('contract.editContract') : tk('contract.newContract');
vtSetupFund(!!contract);
vtSet('cfName', c.name || (fromRecurring ? fromRecurring.title || '' : '') || (preset && preset.name) || '');
vtSet('cfProvider', c.provider || '');
vtDraftCategory = vtCategory(c.category || (fromRecurring ? vtGuessCategory(fromRecurring) : ((preset && preset.category) || 'other'))).id;

const fzVehList = (paCall('vehicles.list') || []).filter(x => !paCall('vehicles.isArchived', x) || x.id === c.vehicle);
const fzSelEl = document.getElementById('cfVehicle');
fzSelEl.innerHTML = ('<option value="">' + escapeHtml(tk('contract.noVehicle')) + '</option>') + fzVehList.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(paCall('vehicles.label', x))}</option>`).join('');
fzSelEl.value = (c.vehicle && paCall('vehicles.get', c.vehicle)) ? c.vehicle : ((preset && preset.vehicle && paCall('vehicles.get', preset.vehicle)) ? preset.vehicle : '');
document.getElementById('cfVehicleWrap').classList.toggle('hidden', !fzVehList.length);
renderVtCategoryPicker();

vtSet('cfAmount', rec ? euroInputValue(finRecurringAmountFor(rec, today)) : '');
vtSet('cfInterval', rec ? finRecInterval(rec) : 'monthly');
vtSet('cfCostStart', rec ? (finRecStart(rec) || today) : (vtIsIso(c.start) && c.start > today ? c.start : today));
fillFinPaidBySelect('cfPaidBy', rec ? rec.paidBy : (currentMember() ? currentMember().id : ''));
vtFillFinCatSelect(rec ? rec.category : (vtCategory(vtDraftCategory).finCat || 'subscriptions'));
vtFinCatTouched = !!rec;
vtFillLinkRecSelect(contract);

vtSet('cfTermType', vtTermType(c));
vtSet('cfStart', vtIsIso(c.start) ? c.start : '');
const mm = parseInt(c.minMonths, 10) || 0;
const computed = vtIsIso(c.start) && mm ? vtAddDays(vtAddMonths(c.start, mm, false), -1) : '';
vtFirstEndTouched = !!(vtIsIso(c.firstEnd) && c.firstEnd !== computed);
vtSet('cfMinTerm', vtFirstEndTouched ? 'x' : (mm && [1, 3, 6, 12, 24, 36].includes(mm) ? String(mm) : (contract ? (vtIsIso(c.firstEnd) ? 'x' : '') : '12')));
vtSet('cfFirstEnd', vtIsIso(c.firstEnd) ? c.firstEnd : computed);
vtSet('cfRenew', String(contract ? vtRenew(c) : 12));
const n = contract ? vtNotice(c) : { value: 1, unit: 'months' };
vtSet('cfNoticeValue', String(n.value));
vtSet('cfNoticeUnit', n.unit);
document.getElementById('cfNoticeMonthEnd').checked = !!c.noticeMonthEnd;

const rem = vtReminder(c);
document.getElementById('cfRemindOn').checked = rem.on;
vtSet('cfRemindDays', String(rem.days));
document.getElementById('cfRemindLast').checked = rem.last;
vtDraftRemindTo = rem.to.filter(id => memberById(id));
renderVtRemindTo();
const x = c.extraReminder || {};
vtSet('cfExtraDate', vtIsIso(x.date) ? x.date : '');
vtSet('cfExtraText', x.text || '');

const holderSel = document.getElementById('cfHolder');
holderSel.innerHTML = '<option value="">–</option>' + members.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('');
holderSel.value = (c.holder && memberById(c.holder)) ? c.holder : (!contract && currentMember() ? currentMember().id : '');
vtSet('cfCustomerNo', c.customerNo || '');
vtSet('cfContractNo', c.contractNo || '');
const ct = c.contact || {};
vtSet('cfPhone', ct.phone || '');
vtSet('cfEmail', ct.email || '');
vtSet('cfWeb', ct.web || '');
vtSet('cfAddress', ct.address || '');
document.getElementById('cfMoreBlock').open = !!(c.customerNo || c.contractNo || ct.phone || ct.email || ct.web || ct.address);
vtSet('cfNote', c.note || '');
document.getElementById('deleteContractBtn').classList.toggle('hidden', !contract);
document.getElementById('contractModalError').classList.add('hidden');
updateContractFormUi();
document.getElementById('contractModal').classList.remove('hidden');
armModalSnapshot('contractModal');
if (!isMobile()) setTimeout(() => document.getElementById('cfName').focus(), 50);
}
function closeContractModal() {
document.getElementById('contractModal').classList.add('hidden');
vtEditId = null;
vtLinkRecId = '';
}

function vtGuessCategory(r) {
const t = String((r && r.title) || '').toLowerCase();
const rules = [
[/steuer|rundfunk|beitragsservice|\bgez\b|abgabe|geb\u00fchr|kurtaxe/, 'taxes'],
[/versicher|haftpflicht|hausrat|kasko|allianz|huk|debeka|ergo|axa|generali|r\+v|devk|lebensvers|rechtsschutz/, 'insurance'],
[/strom|gas|energie|stadtwerke|eon|e\.on|vattenfall|enbw|rwe|fernwa\u00e4rme|wasser/, 'energy'],
[/internet|dsl|glasfaser|telekom|vodafone|1&1|o2|kabel|festnetz/, 'internet'],
[/handy|mobil|smartphone|congstar|aldi talk|simyo|fraenk|winsim/, 'mobile'],
[/netflix|spotify|disney|prime|dazn|sky|youtube|apple|icloud|audible|abo|streaming|rtl\+|joyn|paramount|wow/, 'streaming'],
[/miete|nebenkosten|wohn|hausgeld|rundfunk|gez/, 'housing'],
[/auto|kfz|leasing|tankkarte|adac|deutschlandticket|bahncard|carsharing/, 'car'],
[/fitness|gym|verein|mitglied|urban sports|mcfit|sport/, 'leisure'],
[/kredit|darlehen|finanzierung|raten/, 'loans'],
[/zeitung|zeitschrift|magazin|spiegel|zeit|faz|s\u00fcdddeutsche/, 'press'],
];
for (const [re, id] of rules) if (re.test(t) && vtCategories().some(c => c.id === id)) return id;
const byFin = vtCategories().find(c => c.finCat && c.finCat === (r && r.category) && c.id !== 'other');
return byFin ? byFin.id : 'other';
}
function renderVtCategoryPicker() {
const wrap = document.getElementById('cfCategoryPicker');
wrap.innerHTML = vtCategories().map(c => `
    <button type="button" class="pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${c.id === vtDraftCategory ? 'active' : ''}" data-id="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</button>`).join('');
wrap.querySelectorAll('.pantry-chip').forEach(b => b.addEventListener('click', () => {
vtDraftCategory = b.dataset.id;
wrap.querySelectorAll('.pantry-chip').forEach(x => x.classList.toggle('active', x === b));
if (!vtFinCatTouched) {
const fc = vtCategory(vtDraftCategory).finCat;
if (fc && finance.categories.some(k => k.id === fc)) vtSet('cfFinCat', fc);
}
}));
}
function vtFillFinCatSelect(selected) {
const sel = document.getElementById('cfFinCat');
const cats = finActiveCategories().filter(c => c.id !== FIN_INCOME_CATEGORY && c.id !== FIN_SAVINGS_CATEGORY);
const cur = finCategory(selected);
if (cur && !cats.some(c => c.id === cur.id)) cats.push(cur);
sel.innerHTML = cats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('');
sel.value = cur ? cur.id : (cats[0] ? cats[0].id : 'other');
}
function vtFillLinkRecSelect(contract) {
const wrap = document.getElementById('cfLinkRecWrap');
const sel = document.getElementById('cfLinkRec');
const hasRec = contract && vtRec(contract);
const options = hasRec ? [] : vtUnlinkedRecurring();
if (vtLinkRecId && !options.some(r => r.id === vtLinkRecId)) {
const r = finance.recurring.find(x => x.id === vtLinkRecId);
if (r) options.unshift(r);
}
if (!options.length) { wrap.classList.add('hidden'); sel.innerHTML = ''; return; }
const today = finTodayIso();
sel.innerHTML = ('<option value="">' + escapeHtml(tk('contract.createNew')) + '</option>') + options.map(r => {
const cat = finCategory(r.category);
return `<option value="${escapeHtml(r.id)}">${escapeHtml((r.title || i18nT(cat.label)) + ' · ' + fmtEur(finRecurringAmountFor(r, today)) + ' ' + vtIntervalLabel(finRecInterval(r)))}</option>`;
}).join('');
sel.value = vtLinkRecId || '';
wrap.classList.remove('hidden');
}
function onVtLinkRecChanged() {
vtLinkRecId = vtVal('cfLinkRec');
const r = vtLinkRecId ? finance.recurring.find(x => x.id === vtLinkRecId) : null;
const today = finTodayIso();
if (r) {
vtSet('cfAmount', euroInputValue(finRecurringAmountFor(r, today)));
vtSet('cfInterval', finRecInterval(r));
vtSet('cfCostStart', finRecStart(r) || today);
vtFillFinCatSelect(r.category);
vtFinCatTouched = true;
fillFinPaidBySelect('cfPaidBy', r.paidBy || '');
if (!vtVal('cfName').trim()) vtSet('cfName', r.title || '');
} else {
vtFinCatTouched = false;
}
updateContractFormUi();
}
function renderVtRemindTo() {
const wrap = document.getElementById('cfRemindTo');
const adults = members.filter(m => !vtIsChildMember(m));
if (!adults.length) { wrap.innerHTML = ('<span class="text-xs text-ink/40">' + escapeHtml(tk('lists.noMembers')) + '</span>'); return; }
wrap.innerHTML = adults.map(m => `
    <button type="button" class="vt-remind-chip pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${vtDraftRemindTo.includes(m.id) ? 'active' : ''}" data-id="${escapeHtml(m.id)}">${vtDraftRemindTo.includes(m.id) ? '✓ ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
wrap.querySelectorAll('.vt-remind-chip').forEach(b => b.addEventListener('click', () => {
const id = b.dataset.id;
vtDraftRemindTo = vtDraftRemindTo.includes(id) ? vtDraftRemindTo.filter(x => x !== id) : [...vtDraftRemindTo, id];
renderVtRemindTo();
}));
}

function vtDraftTerm() {
const minSel = vtVal('cfMinTerm');
return {
termType: vtVal('cfTermType') || 'fixed',
start: vtVal('cfStart'),
minMonths: /^\d+$/.test(minSel) ? Number(minSel) : 0,
firstEnd: vtVal('cfFirstEnd'),
renewMonths: Number(vtVal('cfRenew')) || 12,
notice: { value: Math.max(0, Math.min(120, parseInt(vtVal('cfNoticeValue'), 10) || 0)), unit: vtVal('cfNoticeUnit') || 'months' },
noticeMonthEnd: document.getElementById('cfNoticeMonthEnd').checked,
reminder: { on: document.getElementById('cfRemindOn').checked, days: Number(vtVal('cfRemindDays')) || 30 },
};
}
function updateContractFormUi() {
const d = vtDraftTerm();
const kind = d.termType;
document.getElementById('cfMinTermWrap').classList.toggle('hidden', kind !== 'fixed');
document.getElementById('cfRenewWrap').classList.toggle('hidden', kind !== 'fixed');
document.getElementById('cfFirstEndWrap').classList.toggle('hidden', kind === 'open');
document.getElementById('cfFirstEndLabel').textContent = kind === 'once' ? tk('event.endsOn') : tk('contract.termEnds');
document.getElementById('cfNoticeWrap').classList.toggle('hidden', kind === 'once');
document.getElementById('cfNoticeMonthEndWrap').classList.toggle('hidden', kind !== 'open');
document.getElementById('cfNoticeSuffix').textContent = kind === 'open' ? '' : tk('contract.atEndTerm');
document.getElementById('cfRemindOnLabel').textContent = kind === 'once' ? tk('contract.remindGoodTimeBefore') : tk('contract.remindGoodTimeBefore2');
const remOn = document.getElementById('cfRemindOn').checked;
document.getElementById('cfRemindBlock').classList.toggle('hidden', !remOn || kind === 'open');
document.getElementById('cfRemindOn').closest('label').classList.toggle('hidden', kind === 'open');
document.getElementById('cfRemindLastWrap').classList.toggle('hidden', (Number(vtVal('cfRemindDays')) || 30) <= 3);

const info = document.getElementById('cfTermInfo');
const today = finTodayIso();
const s = vtStatus(d, today);
let text = '';
let warn = false;
if (kind === 'open') text = tk('contract.info.open', { date: vtFmt(s.earliestEnd) });
else if (s.unknown) text = kind === 'once' ? tk('contract.info.enterEnd') : tk('contract.info.enterStart');
else if (kind === 'once') text = s.state === 'ended' ? tk('contract.info.ended', { date: vtFmt(s.end) }) : tk('contract.info.endsAuto', { date: vtFmt(s.end), when: vtInDays(s.daysLeft) });
else {
text = tk('contract.info.cancellable', { date: vtFmt(s.deadline), when: vtInDays(s.daysLeft), end: vtFmt(s.nextEnd), renew: vtMonthsText(s.renew) });
if (s.missed) text += ' ' + tk('contract.info.missed', { date: vtFmt(s.termEnd) });
warn = s.daysLeft <= (d.reminder.on ? d.reminder.days : 14);
if (d.reminder.on && !warn) text += ' ' + tk('contract.info.remindOn', { date: vtFmt(vtAddDays(s.deadline, -d.reminder.days)) });
}
info.textContent = text;
info.classList.toggle('warn', warn);

const costInfo = document.getElementById('cfCostInfo');
const amountRaw = vtVal('cfAmount').trim();
const amount = amountRaw ? parseEuro(amountRaw) : NaN;
const cs = vtVal('cfCostStart');
if (amountRaw && isFinite(amount) && amount > 0 && vtIsIso(cs)) {
const probe = { start: cs, interval: vtVal('cfInterval') || 'monthly' };
const next = finRecNext(probe, today);
const monthly = amount * finIntervalInfo(probe.interval).perYear / 12;
costInfo.textContent = (next ? tk('contract.cost.bookedNext', { rhythm: finRecDescribe(probe), date: finDayLabel(next) }) : tk('contract.cost.booked', { rhythm: finRecDescribe(probe) }))
+ ' ' + tk('contract.cost.perMonth', { amount: fmtEur(monthly) })
+ (cs < today && !vtLinkRecId && !(vtEditId && vtRec(vtContract(vtEditId))) ? ' ' + tk('contract.cost.backfill', { date: vtFmt(cs) }) : '');
} else if (!amountRaw) {
costInfo.textContent = tk('contract.withoutAmountNoTransactions');
} else costInfo.textContent = '';
}
function onVtStartOrMinChanged() {
const minSel = vtVal('cfMinTerm');
const start = vtVal('cfStart');
if (/^\d+$/.test(minSel) && vtIsIso(start)) {
vtSet('cfFirstEnd', vtAddDays(vtAddMonths(start, Number(minSel), false), -1));
vtFirstEndTouched = false;
}
updateContractFormUi();
}
function onVtFirstEndChanged() {
vtFirstEndTouched = true;
const minSel = vtVal('cfMinTerm');
const start = vtVal('cfStart');
if (/^\d+$/.test(minSel) && vtIsIso(start) && vtAddDays(vtAddMonths(start, Number(minSel), false), -1) !== vtVal('cfFirstEnd')) vtSet('cfMinTerm', 'x');
updateContractFormUi();
}
async function saveContractFromModal() {
if (vtSaving) return;
const errEl = document.getElementById('contractModalError');
const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); errEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
errEl.classList.add('hidden');
const today = finTodayIso();
const name = vtVal('cfName').replace(/\s+/g, ' ').trim().slice(0, 120);
if (!name) return showErr(tk('contract.pleaseEnterNameContract'));
const existing = vtEditId ? vtContract(vtEditId) : null;
const id = existing ? existing.id : 'v' + newRecordId().slice(0, 14);
const term = vtDraftTerm();
if (term.termType !== 'open' && vtIsIso(term.firstEnd) && vtIsIso(term.start) && term.firstEnd < term.start) return showErr(tk('contract.endTermBeforeStart'));
const extraDate = vtVal('cfExtraDate');
const email = vtVal('cfEmail').trim();
if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr(tk('contract.emailAddressDoesnT'));

const amountRaw = vtVal('cfAmount').trim();
const hasCost = amountRaw !== '';
const amount = hasCost ? parseEuro(amountRaw) : NaN;
if (hasCost && (!isFinite(amount) || amount <= 0)) return showErr(tk('contract.pleaseEnterValidAmount'));
if (hasCost && amount > 1000000) return showErr(tk('fin.err.tooBig'));
const interval = vtVal('cfInterval') || 'monthly';
const costStart = vtVal('cfCostStart');
if (hasCost && !vtIsIso(costStart)) return showErr(tk('contract.pleaseSpecifyFromWhen'));
const finCat = vtVal('cfFinCat') || 'other';
const paidBy = vtVal('cfPaidBy');
const contract = {
...(existing || {}),
id, name,
provider: vtVal('cfProvider').replace(/\s+/g, ' ').trim().slice(0, 120),
category: vtDraftCategory,
holder: vtVal('cfHolder'),
customerNo: vtVal('cfCustomerNo').trim().slice(0, 80),
contractNo: vtVal('cfContractNo').trim().slice(0, 80),
start: vtIsIso(term.start) ? term.start : '',
termType: term.termType,
minMonths: term.termType === 'fixed' ? term.minMonths : 0,
firstEnd: term.termType === 'open' ? '' : (vtIsIso(term.firstEnd) ? term.firstEnd : ''),
renewMonths: term.renewMonths,
notice: term.notice,
noticeMonthEnd: term.termType === 'open' && term.noticeMonthEnd,
reminder: { on: term.reminder.on, days: term.reminder.days, last: document.getElementById('cfRemindLast').checked, to: vtDraftRemindTo.filter(x => memberById(x)) },
extraReminder: { date: vtIsIso(extraDate) ? extraDate : '', text: vtVal('cfExtraText').trim().slice(0, 200) },
contact: { phone: vtVal('cfPhone').trim().slice(0, 60), email: email.slice(0, 120), web: vtVal('cfWeb').trim().slice(0, 300), address: vtVal('cfAddress').trim().slice(0, 500) },
note: vtVal('cfNote').trim().slice(0, 2000),
vehicle: paCall('vehicles.get', vtVal('cfVehicle')) ? vtVal('cfVehicle') : '',
created: (existing && existing.created) || today,
updated: today,
};
if (!contract.cancel) contract.cancel = null;
if (!existing && vtPresetHome) contract.home = vtPresetHome;
let recId = (existing && existing.recurringId && finance.recurring.some(r => r.id === existing.recurringId)) ? existing.recurringId : '';
if (!recId && vtLinkRecId && finance.recurring.some(r => r.id === vtLinkRecId)) recId = vtLinkRecId;
let applyFrom = null;
if (hasCost) {
if (recId) {
const r = finance.recurring.find(x => x.id === recId);
const scope = finScopeNeeded(r, amount, costStart, interval);
if (scope) {
vtSaving = true;
let answer = null;
try { answer = await finAskChangeScope({ ...scope, newAmount: amount, start: costStart, title: name }); }
finally { vtSaving = false; }
if (!answer) return; 
applyFrom = answer.from;
}
finUpsertRecurring(recId, { title: name, amount, category: finCat, paidBy, note: r.note || '', link: r.link || '', interval, start: costStart, contract: id }, applyFrom);
} else {
const r = finUpsertRecurring(null, { title: name, amount, category: finCat, paidBy, note: '', link: '', interval, start: costStart, contract: id });
recId = r.id;
}
contract.recurringId = recId;
} else if (recId && existing && existing.recurringId === recId) {
const r = finance.recurring.find(x => x.id === recId);
if (!confirm(tk('contract.noMoreRunningCosts', { name: (r && r.title) || name }))) return;
if (r && finRecIsRunning(r, today)) finEndRecurring(recId);
finance.recurring = finance.recurring.map(x => x.id === recId ? { ...x, contract: '' } : x);
contract.recurringId = '';
} else {
contract.recurringId = '';
}
vtApplyCancelToRecurring(contract);
finance.contracts = existing ? finance.contracts.map(x => x.id === id ? contract : x) : [...finance.contracts, contract];
closeContractModal();
vtAfterChange();
if (existing) {
if (vtDetailId === id) renderContractDetail();
finShowToast(tk('contract.saved') + (applyFrom ? ' ' + tk('contract.newAmountFrom', { date: vtFmt(applyFrom) }) : ''));
} else {
openContractDetail(id);
finShowToast(hasCost ? tk('contract.createdWithCost', { amount: fmtEur(amount), interval: vtIntervalLabel(interval), cat: i18nT(finCategory(finCat).label) }) : tk('contract.created'));
}
}
async function deleteContractFromModal() {
const c = vtContract(vtEditId);
if (!c) return;
if (!finDocsLoaded) await loadFinDocs(true);
const nDocs = finDocsFor('contract:' + c.id).length;
const rec = vtRec(c);
const today = finTodayIso();
let msg = tk('contract.deleteContract', { name: c.name });
if (rec && finRecIsRunning(rec, today)) msg += (' ' + tk('contract.recurringTransactionEndsToday'));
if (nDocs) msg += ' ' + tk('contract.docsAlsoDeletedN', { n: nDocs });

if (!confirm(msg)) return;
undoBegin(c.name);
if (rec) {
if (finRecIsRunning(rec, today)) finEndRecurring(rec.id);
finance.recurring = finance.recurring.map(r => r.id === rec.id ? { ...r, contract: '', untilByContract: false } : r);
}
finance.contracts = finance.contracts.filter(x => x.id !== c.id);
finance.recurring = finance.recurring.map(r => r.contract === c.id ? { ...r, contract: '', untilByContract: false } : r);
if (c.auto) finance.contractAutoSkip = [...new Set([...(finance.contractAutoSkip || []), c.auto])];
closeContractModal();
closeContractDetail();
vtAfterChange();
finDeleteDocsFor('contract:' + c.id);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('contractform');

;
/* js/contracts.js */




const FIN_DOC_COLLECTION = 'finance_documents';
const FIN_DOC_MAX_BYTES = 25 * 1024 * 1024;
const FIN_DOC_IMAGE_MAX_PX = 2400;
const LS_FIN_DOCS = 'pinn.finance.documents';
const FIN_DOC_TYPES = [
{ id: 'contract', get label() { return tk('contract.docType.doc'); }, icon: '📄' },
{ id: 'invoice', get label() { return tk('contract.docType.invoice'); }, icon: '🧾' },
{ id: 'receipt', get label() { return tk('contract.docType.receipt'); }, icon: '🧾' },
{ id: 'cancellation', get label() { return tk('contract.docType.cancellation'); }, icon: '✉️' },
{ id: 'confirmation', get label() { return tk('contract.docType.confirmation'); }, icon: '✅' },
{ id: 'letter', get label() { return tk('contract.docType.correspondence'); }, icon: '📨' },
{ id: 'registration', get label() { return tk('contract.docType.registration'); }, icon: '🪪', fz: true },
{ id: 'inspection', get label() { return tk('contract.docType.inspection'); }, icon: '🔍', fz: true },
{ id: 'workshop', get label() { return tk('contract.docType.workshop'); }, icon: '🔧', fz: true },
{ id: 'warranty', get label() { return tk('contract.docType.warranty'); }, icon: '🛡️', fz: true },
{ id: 'other', get label() { return tk('contract.docType.other'); }, icon: '📎' },
];
const VT_REMIND_DAYS = [7, 14, 30, 60, 90];
const VT_RENEW_MONTHS = [1, 3, 6, 12, 24, 36];
let vtFilterStatus = 'active'; 
let vtFilterCategory = '';
let vtSearch = '';
let vtOnlyDue = false;
let vtSort = 'deadline'; 
let vtDetailId = null;
let vtEditId = null;
let vtSaving = false;
let vtCheckTimer = null;
 
function vtIsIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function vtParts(iso) { return [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10))]; }
function vtIso(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
function vtDim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function vtAddDays(iso, n) {
const p = vtParts(iso);
const t = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
return vtIso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}

function vtAddMonths(iso, n, keepEom) {
const p = vtParts(iso);
const eom = keepEom && p[2] === vtDim(p[0], p[1]);
const idx = p[0] * 12 + (p[1] - 1) + n;
const ny = Math.floor(idx / 12), nm = idx - ny * 12 + 1;
const dim = vtDim(ny, nm);
return vtIso(ny, nm, eom ? dim : Math.min(p[2], dim));
}
function vtMonthEnd(iso) { const p = vtParts(iso); return vtIso(p[0], p[1], vtDim(p[0], p[1])); }
function vtDiffDays(a, b) {
const pa = vtParts(a), pb2 = vtParts(b);
return Math.round((Date.UTC(pb2[0], pb2[1] - 1, pb2[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}
function vtNotice(c) {
const n = (c && c.notice && typeof c.notice === 'object') ? c.notice : {};
const v = Math.max(0, Math.min(120, parseInt(n.value, 10) || 0));
return { value: v, unit: ['days', 'weeks', 'months'].includes(n.unit) ? n.unit : 'months' };
}
function vtMinusNotice(iso, notice) {
if (!notice.value) return iso;
if (notice.unit === 'days') return vtAddDays(iso, -notice.value);
if (notice.unit === 'weeks') return vtAddDays(iso, -7 * notice.value);
return vtAddMonths(iso, -notice.value, true);
}
function vtPlusNotice(iso, notice) {
if (!notice.value) return iso;
if (notice.unit === 'days') return vtAddDays(iso, notice.value);
if (notice.unit === 'weeks') return vtAddDays(iso, 7 * notice.value);
return vtAddMonths(iso, notice.value, false);
}
function vtTermType(c) { return ['fixed', 'open', 'once'].includes(c && c.termType) ? c.termType : 'fixed'; }
function vtFirstEnd(c) {
if (vtIsIso(c.firstEnd)) return c.firstEnd;
const m = parseInt(c.minMonths, 10) || 0;
if (vtIsIso(c.start) && m > 0) return vtAddDays(vtAddMonths(c.start, m, false), -1);
return '';
}
function vtRenew(c) {
const r = parseInt(c.renewMonths, 10);
return VT_RENEW_MONTHS.includes(r) ? r : 12;
}

function vtStatus(c, today) {
const kind = vtTermType(c);
const cancel = c && c.cancel && vtIsIso(c.cancel.effective) ? c.cancel : null;
if (cancel) return { kind, state: cancel.effective < today ? 'ended' : 'cancelled', end: cancel.effective, daysLeft: vtDiffDays(today, cancel.effective) };
const notice = vtNotice(c);
if (kind === 'once') {
const end = vtFirstEnd(c);
if (!end) return { kind, state: 'active', unknown: true };
return { kind, state: end < today ? 'ended' : 'active', end, daysLeft: vtDiffDays(today, end) };
}
if (kind === 'open') {
let earliest = vtPlusNotice(today, notice);
if (c.noticeMonthEnd) earliest = vtMonthEnd(earliest);
return { kind, state: 'active', earliestEnd: earliest };
}
const first = vtFirstEnd(c);
if (!first) return { kind, state: 'active', unknown: true };
const R = vtRenew(c);
let k = 0;
let end = first;
if (end < today) {
const p1 = vtParts(first), p2 = vtParts(today);
k = Math.max(0, Math.floor(((p2[0] - p1[0]) * 12 + (p2[1] - p1[1])) / R) - 1);
end = vtAddMonths(first, k * R, true);
for (let g = 0; g < 400 && end < today; g++) { k++; end = vtAddMonths(first, k * R, true); }
}
const termEnd = end;
let kk = k, nextEnd = end, deadline = vtMinusNotice(end, notice);
for (let g = 0; g < 400 && deadline < today; g++) { kk++; nextEnd = vtAddMonths(first, kk * R, true); deadline = vtMinusNotice(nextEnd, notice); }
return { kind, state: 'active', termEnd, nextEnd, deadline, daysLeft: vtDiffDays(today, deadline), renew: R, missed: nextEnd !== termEnd };
}
function vtReminder(c) {
const r = (c && c.reminder && typeof c.reminder === 'object') ? c.reminder : {};
const days = VT_REMIND_DAYS.includes(parseInt(r.days, 10)) ? parseInt(r.days, 10) : 30;
return { on: r.on !== false, days, last: r.last !== false, to: Array.isArray(r.to) ? r.to.filter(x => typeof x === 'string') : [] };
}

function vtEarliestEnd(c, sentIso) {
const s = vtStatus({ ...c, cancel: null }, sentIso);
if (s.kind === 'open') return s.earliestEnd || '';
if (s.kind === 'once') return s.end || '';
return s.nextEnd || '';
}
 
function vtFmt(iso) { return vtIsIso(iso) ? new Date(iso + 'T00:00:00').toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : ''; }
function vtInDays(n) { return n <= 0 ? tk('contract.today') : n === 1 ? tk('contract.tomorrow') : tk('contract.daysLeftN', { n }); }
function vtMonthsText(n) { return tk('contract.monthsN', { n }); }
function vtNoticeText(c) {
const n = vtNotice(c);
if (!n.value) return tk('contract.noDeadline');
return n.unit === 'days' ? tk('contract.daysN', { n: n.value }) : n.unit === 'weeks' ? tk('contract.weeksN', { n: n.value }) : tk('contract.monthsN', { n: n.value });
}
function vtIntervalLabel(id) {
const L = { weekly: 'contract.interval.weekly', biweekly: 'contract.interval.biweekly', monthly: 'contract.interval.monthly', quarterly: 'contract.interval.quarterly', yearly: 'contract.interval.yearly' };
return tk(L[id] || 'contract.interval.monthly');
}
function vtFileSize(bytes) {
const b = Number(bytes) || 0;
if (!b) return '';
if (b < 1024 * 1024) return Math.max(1, Math.round(b / 1024)) + ' KB';
return numDec((b / 1024 / 1024).toFixed(1)) + ' MB';
}
function vtIsChildMember(m) { return !!m && (isKidPageEnabled(m) || /^(kind|tochter|sohn|孩子|女儿|儿子)$/i.test(String(m.role || '').trim())); }
function vtFullName(m) {
if (!m) return '';
const n = String(m.name || '').trim();

return (lastName && n && !/\s/.test(n) && householdType !== 'shared_flat') ? n + ' ' + lastName : n;
}
 
function vtNormalizeCategories(list) {
const cats = (Array.isArray(list) && list.length)
? list.filter(c => c && typeof c.id === 'string' && c.id).map(c => ({ ...c }))
: VT_DEFAULT_CATEGORIES.map(c => ({ ...c }));
if (!cats.some(c => c.id === 'other')) cats.push({ ...VT_DEFAULT_CATEGORIES[VT_DEFAULT_CATEGORIES.length - 1] });
if (!cats.some(c => c.id === 'taxes')) {
const ab = VT_DEFAULT_CATEGORIES.find(c => c.id === 'taxes');
const idx = cats.findIndex(c => c.id === 'other');
if (idx >= 0) cats.splice(idx, 0, { ...ab }); else cats.push({ ...ab });
}
return catIconUpgrade(cats, CAT_ICON_UPGRADE.vt);
}
function vtCategories() { return (finance && Array.isArray(finance.contractCategories) && finance.contractCategories.length) ? finance.contractCategories : VT_DEFAULT_CATEGORIES; }
function vtCategory(id) {
id = PINN_VOCAB.value('contractCategory', id); 
const cats = vtCategories();
return cats.find(c => c.id === id) || cats.find(c => c.id === 'other') || VT_DEFAULT_CATEGORIES[VT_DEFAULT_CATEGORIES.length - 1];
}
function vtCatColor(cat) { return /^#[0-9a-fA-F]{6}$/.test((cat && cat.color) || '') ? cat.color : '#9A9A9A'; }
 
function vtContracts() { return (finance && Array.isArray(finance.contracts)) ? finance.contracts : []; }
function vtContract(id) { return vtContracts().find(c => c.id === id) || null; }
function vtRec(c) { return (c && c.recurringId && finance) ? (finance.recurring.find(r => r.id === c.recurringId) || null) : null; }
function vtCost(c, today = finTodayIso()) {
const r = vtRec(c);
if (!r) return null;
const running = finRecIsRunning(r, today) && !!finRecStart(r);
const out = { r, running, amount: finRecurringAmountFor(r, today), interval: finRecInterval(r), monthly: running ? finRecMonthly(r, today) : 0, next: running ? finRecNext(r, today) : '', parts: [r] };

const extra = finance.recurring.filter(x => x.id !== r.id && x.contract === c.id);
if (!extra.length) return out;
out.parts = [r, ...extra];
const run = out.parts.filter(x => finRecIsRunning(x, today) && !!finRecStart(x));
out.running = run.length > 0;
out.monthly = run.reduce((s, x) => s + finRecMonthly(x, today), 0);
const sameIv = run.length && run.every(x => finRecInterval(x) === finRecInterval(run[0]));
out.interval = sameIv ? finRecInterval(run[0]) : 'monthly';
out.amount = sameIv ? run.reduce((s, x) => s + finRecurringAmountFor(x, today), 0) : Math.round(out.monthly * 100) / 100;
out.next = run.map(x => finRecNext(x, today)).filter(Boolean).sort()[0] || '';
return out;
}
function vtStatusView(c, today = finTodayIso()) {
const s = vtStatus(c, today);
const rem = vtReminder(c);
const out = { s, tone: 'ok', label: '', sub: '', sortKey: '9999' };
if (c && c.fixedCosts && s.state === 'active') { out.label = tk('contract.fixedCosts'); out.sub = tk('contract.notCancellable'); out.sortKey = '9999'; return out; }
if (s.state === 'ended') { out.tone = 'muted'; out.label = tk('contract.endedOn', { date: vtFmt(s.end) }); out.sortKey = 'z' + s.end; return out; }
if (s.state === 'cancelled') {
const conf = !!(c.cancel && c.cancel.confirmed);
out.tone = conf ? 'muted' : 'warn';
out.label = tk('contract.cancelledAsOf', { date: vtFmt(s.end) });
out.sub = conf ? tk('contract.confirmationReceived') : tk('contract.confirmationPending');
out.sortKey = s.end;
return out;
}
if (s.unknown) { out.tone = 'muted'; out.label = tk('contract.termMissing'); out.sub = tk('contract.addForNotice'); out.sortKey = '9997'; return out; }
if (s.kind === 'open') { out.label = tk('contract.cancelAnytime'); out.sub = tk('contract.earliestAsOf', { date: vtFmt(s.earliestEnd) }); out.sortKey = '9998'; return out; }
if (s.kind === 'once') {
out.label = tk('contract.endsOn', { date: vtFmt(s.end) });
out.sub = vtInDays(s.daysLeft);
out.sortKey = s.end;
if (s.daysLeft <= rem.days) out.tone = 'warn';
return out;
}
out.label = tk('contract.cancellableUntil', { date: vtFmt(s.deadline) });
out.sub = vtInDays(s.daysLeft) + ' · ' + tk('contract.asOf', { date: vtFmt(s.nextEnd) });
out.sortKey = s.deadline;
if (s.daysLeft <= 7) out.tone = 'urgent';
else if (s.daysLeft <= rem.days) out.tone = 'warn';
return out;
}

function vtDueList(today = finTodayIso()) {
if (!finance) return [];
const out = [];
vtContracts().forEach(c => {
const s = vtStatus(c, today);
const rem = vtReminder(c);
const window = rem.on ? rem.days : 14;
if (s.state === 'active' && s.kind === 'fixed' && !s.unknown && s.daysLeft <= window) {
out.push({ c, dk: 'deadline', date: s.deadline, tone: s.daysLeft <= 7 ? 'urgent' : 'warn', title: c.name, sub: tk('contract.dueSub', { date: vtFmt(s.deadline), renew: vtMonthsText(s.renew) }), when: vtInDays(s.daysLeft), days: s.daysLeft });
} else if (s.state === 'active' && s.kind === 'once' && !s.unknown && s.daysLeft <= window) {
out.push({ c, date: s.end, tone: 'warn', title: c.name, sub: tk('contract.endsOnLower', { date: vtFmt(s.end) }), when: vtInDays(s.daysLeft), days: s.daysLeft });
}
const x = c.extraReminder || {};
if (vtIsIso(x.date) && s.state !== 'ended') {
const d = vtDiffDays(today, x.date);
if (d <= 7 && d >= -3) out.push({ c, date: x.date, tone: d <= 0 ? 'warn' : 'ok', title: c.name, sub: '🔔 ' + (x.text || tk('event.reminder')), when: d < 0 ? tk('contract.sinceDaysN', { n: -d }) : vtInDays(d), days: d });
}
});
return out.sort((a, b) => a.date.localeCompare(b.date));
}

function vtUnlinkedRecurring() {
const today = finTodayIso();
return finance.recurring.filter(r => !r.allowanceFor && !(r.contract && vtContract(r.contract))
&& r.category !== FIN_SAVINGS_CATEGORY && r.category !== FIN_INCOME_CATEGORY
&& finRecIsRunning(r, today) && finRecurringAmountFor(r, today) > 0);
}
function vtReminderTargetsLabel(c) {
const rem = vtReminder(c);
const names = rem.to.map(id => memberById(id)).filter(Boolean).map(memberLabel);
if (names.length) return names.join(', ');
const h = c.holder ? memberById(c.holder) : null;
return h ? memberLabel(h) : tk('contract.allAdults');
}
function vtApplyCancelToRecurring(c) {
if (!c || !c.recurringId) return;
const eff = c.cancel && vtIsIso(c.cancel.effective) ? c.cancel.effective : '';
finance.recurring = finance.recurring.map(r => {
if (r.id !== c.recurringId && r.contract !== c.id) return r;
if (eff) return { ...r, until: eff, untilByContract: true, contract: c.id };
if (r.untilByContract) return { ...r, until: '', untilByContract: false };
return r;
});
}

function vtAfterChange() {
Promise.resolve(persistState()).then(vtScheduleServerCheck).catch(() => {   });
if (currentView === 'finance') renderFinance();
paCall('vehicles.render'); 
if (currentView === 'home') paCall('house.render'); 
renderFinRecurringEditor();
refreshOverviewTiles();
}
function vtScheduleServerCheck() {
clearTimeout(vtCheckTimer);
vtCheckTimer = setTimeout(() => {
if (!navigator.onLine || isCurrentUserGuest()) return;
apiFetch('/api/pinn/contracts/check', { method: 'POST' }).catch(() => {   });
}, 5000);
}
 



function vtHomeName(h) { return (h && String(h.name || '').trim()) || tk(h && (h.mode === 'owned' || h.mode === 'let') ? 'home.ourHome' : 'home.ourFlat'); }
const VT_SUBMISSION_RE = /(kfz[- ]?steuer|grundsteuer|hundesteuer|zweitwohnungssteuer|rundfunk|beitragsservice|\bgez\b|kurtaxe|stra\u00dfenreinigung|abwassergeb\u00fchr|m\u00fcllgeb\u00fchr|abfallgeb\u00fchr|kirchensteuer)/i;
function vtAutoLink() {
if (!finance || !Array.isArray(finance.recurring) || isCurrentUserGuest()) return false;
try { if (typeof childLockActive === 'function' && childLockActive()) return false; } catch (e) {   }

const today = finTodayIso();
const skip = new Set(finance.contractAutoSkip || []);
let contracts = vtContracts().slice();
let recurring = finance.recurring.slice();
let changed = false;
const free = r => r && !r.allowanceFor && !(r.contract && contracts.some(c => c.id === r.contract)) && finRecIsRunning(r, today);
const recById = id => (id ? recurring.find(r => r.id === id) : null) || null;
const base = (key, f) => ({
id: 'v' + newRecordId().slice(0, 14), auto: key, name: f.name, provider: f.provider || '', category: f.category,
holder: '', customerNo: '', contractNo: '', start: vtIsIso(f.start) ? f.start : '',
termType: f.termType || 'open', minMonths: 0, firstEnd: vtIsIso(f.firstEnd) ? f.firstEnd : '', renewMonths: 12,
notice: f.notice || { value: 0, unit: 'months' }, noticeMonthEnd: false,
reminder: { on: !!f.remind, days: f.remindDays || 30, last: !!f.remind, to: [] },
extraReminder: f.extra && vtIsIso(f.extra.date) && f.extra.date > today ? f.extra : { date: '', text: '' },
contact: f.contact || { phone: '', email: '', web: '', address: '' }, note: '', vehicle: f.vehicle || '',
home: f.home || '', fixedCosts: !!f.fixedCosts, cancel: null, recurringId: '', created: today, updated: today,
});

const attach = (key, recs, make) => {
recs = recs.filter(free);
if (!recs.length) return;
let c = contracts.find(x => x.auto === key);
if (!c) {
if (skip.has(key)) return;
c = base(key, make());
contracts.push(c);
}
const ids = new Set(recs.map(r => r.id));
recurring = recurring.map(r => ids.has(r.id) ? { ...r, contract: c.id } : r);
if (!c.recurringId || !recurring.some(r => r.id === c.recurringId)) {
const main = recs[0].id;
contracts = contracts.map(x => x.id === c.id ? { ...x, recurringId: main } : x);
}
changed = true;
};


(Array.isArray(finance.homes) ? finance.homes : []).filter(h => h && h.id).forEach(h => {
const fix = h.fix || {};
const rec = k => recById(fix[k] && fix[k].recId);
const name = vtHomeName(h);
const ll = h.landlord || {};
const contact = { phone: ll.phone || '', email: ll.email || '', web: '', address: ll.address || '' };
if (h.mode !== 'owned' && h.mode !== 'let') {
attach('home-rent:' + h.id, ['rent', 'utilities', 'heat', 'parking'].map(rec).filter(Boolean), () => ({
name: tk('home.docType.tenancy') + ' · ' + name, provider: ll.name || '', category: 'housing', termType: 'open',
notice: { value: Math.max(0, Math.min(24, Number(h.rent && h.rent.notice) || 3)), unit: 'months' },
start: h.moveIn, contact, home: h.id,
}));
} else {
const loan = (h.own && h.own.loan) || {};
attach('home-loan:' + h.id, [rec('loan')].filter(Boolean), () => {
const f = { name: tk('home.group.loan') + ' · ' + name, provider: loan.bank || '', category: 'loans', fixedCosts: true, start: loan.start, home: h.id };

if (vtIsIso(loan.fixedUntil)) f.extra = { date: vtAddDays(loan.fixedUntil, -180), text: tk('home.fixedInterestPeriodEnds') + ': ' + vtFmt(loan.fixedUntil) + ' – ' + tk('contract.compareFollowUpFinancing') };
return f;
});
attach('home-building:' + h.id, [rec('building_insurance')].filter(Boolean), () => ({
name: tk('home.fix.buildingInsurance') + ' · ' + name, category: 'insurance', termType: 'fixed', notice: { value: 3, unit: 'months' }, remind: true, home: h.id,
}));
attach('home-service-charge:' + h.id, [rec('service_charge')].filter(Boolean), () => ({
name: tk('home.fix.serviceCharge') + ' · ' + name, provider: ll.name || '', category: 'housing', fixedCosts: true, contact, home: h.id,
}));
attach('home-property-tax:' + h.id, [rec('property_tax')].filter(Boolean), () => ({
name: tk('home.fix.propertyTax') + ' · ' + name, category: 'taxes', fixedCosts: true, home: h.id,
}));
attach('home-levies:' + h.id, [rec('levies')].filter(Boolean), () => ({
name: tk('home.fix.levies') + ' · ' + name, category: 'taxes', fixedCosts: true, home: h.id,
}));
}
});

(paCall('vehicles.list') || []).forEach(v => {
const r = recById(v.taxRecId);
if (!r) return;
attach('vehicle-tax:' + v.id, [r], () => ({ name: tk('vehicle.vehicleTax') + ' · ' + paCall('vehicles.name', v), provider: tk('vehicle.customsOffice'), category: 'taxes', fixedCosts: true, vehicle: v.id }));
});

recurring.filter(r => free(r) && r.category !== FIN_SAVINGS_CATEGORY && finRecurringAmountFor(r, today) > 0 && VT_SUBMISSION_RE.test(String(r.title || '')))
.forEach(r => attach('rec:' + r.id, [r], () => ({ name: r.title, category: 'taxes', fixedCosts: true })));
if (!changed) return false;
finance.contracts = contracts;
finance.recurring = recurring;
return true;
}
function renderContracts() {
const pane = document.getElementById('finPaneContracts');
if (!pane || !finance) return;
loadFinDocs(); 
const today = finTodayIso();
document.querySelectorAll('.contract-status-btn').forEach(b => b.classList.toggle('active', b.dataset.cstatus === vtFilterStatus));
document.getElementById('contractDueToggle').classList.toggle('active', vtOnlyDue);
const catSel = document.getElementById('contractCategoryFilter');
const cats = vtCategories();
if (vtFilterCategory && !cats.some(c => c.id === vtFilterCategory)) vtFilterCategory = '';
catSel.innerHTML = ('<option value="">' + escapeHtml(tk('household.allCategories')) + '</option>') + cats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('');
catSel.value = vtFilterCategory;
document.getElementById('contractSortSelect').value = vtSort;
const searchInp = document.getElementById('contractSearchInput');
if (searchInp.value !== vtSearch && document.activeElement !== searchInp) searchInp.value = vtSearch;
const all = vtContracts().map(c => ({ c, v: vtStatusView(c, today), cost: vtCost(c, today), cat: vtCategory(c.category) }));
const monthly = all.reduce((s, x) => (x.cost && x.cost.running && x.cost.amount > 0) ? s + x.cost.monthly : s, 0);
const activeCount = all.filter(x => x.v.s.state === 'active').length;
const cancelledCount = all.filter(x => x.v.s.state === 'cancelled').length;
const byCat = new Map();
all.forEach(x => {
if (!(x.cost && x.cost.running && x.cost.amount > 0)) return;
const e = byCat.get(x.cat.id) || { cat: x.cat, total: 0, n: 0 };
e.total += x.cost.monthly; e.n++;
byCat.set(x.cat.id, e);
});
const catRows = [...byCat.values()].sort((a, b) => b.total - a.total);
const maxCat = catRows.length ? catRows[0].total : 0;
const summary = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('contract.fixedFromContracts'))}</div>
          <div class="font-head text-2xl">${fmtEur(monthly)} <span class="text-sm text-ink/45 font-sans">${escapeHtml(tk('contract.perMonthSlash'))}</span></div>
          <div class="text-xs text-ink/50">${escapeHtml(tk('contract.perYearConverted', { amount: fmtEur(monthly * 12) }))}</div>
        </div>
        <div class="text-right shrink-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('contract.contracts'))}</div>
          <div class="font-head text-2xl">${activeCount}</div>
          <div class="text-xs text-ink/50">${escapeHtml(cancelledCount ? tk('contract.cancelledN', { n: cancelledCount }) : tk('contract.running'))}</div>
        </div>
      </div>
      ${catRows.length ? `<div class="flex flex-col gap-2 mt-4">${catRows.map(e => `
        <button type="button" class="vt-cat-row w-full text-left" data-vtcat="${escapeHtml(e.cat.id)}">
          <div class="flex items-center justify-between gap-2 text-xs mb-1">
            <span class="truncate">${escapeHtml((e.cat.icon ? e.cat.icon + ' ' : '') + i18nT(e.cat.label))} <span class="text-ink/40">· ${e.n}</span></span>
            <span class="shrink-0 font-medium">${fmtEur(e.total)}</span>
          </div>
          <div class="vt-bar"><span style="width:${maxCat ? Math.max(4, Math.round(e.total / maxCat * 100)) : 0}%;background:${vtCatColor(e.cat)}"></span></div>
        </button>`).join('')}</div>` : ''}
    </div>`;
const due = vtDueList(today);
const dueHtml = due.length ? `
    <div class="rounded-2xl border border-mustard/40 bg-mustard/10 p-4">
      <div class="text-sm font-medium mb-2">${escapeHtml(tk('contract.takeCareNow'))}</div>
      <div class="flex flex-col gap-1.5">${due.map(d => `
        <button type="button" class="vt-due-row w-full flex items-center gap-3 rounded-xl bg-white/70 px-3 py-2 text-left" data-vtopen="${escapeHtml(d.c.id)}">
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(d.title)}</span>
            <span class="block text-xs text-ink/55 truncate">${escapeHtml(d.sub)}</span>
          </span>
          <span class="vt-chip ${d.tone}">${escapeHtml(d.when)}</span>
        </button>`).join('')}</div>
    </div>` : '';
const unlinked = vtUnlinkedRecurring();
const suggestHtml = unlinked.length ? `
    <details class="vt-suggest rounded-2xl bg-white border border-ink/10 shadow-sm px-4 py-3">
      <summary class="text-sm cursor-pointer select-none">💡 ${escapeHtml(tk('contract.unlinkedN', { n: unlinked.length }))}</summary>
      <p class="text-xs text-ink/50 mt-2 mb-2">${escapeHtml(tk('contract.tappingCreatesContractFrom'))}</p>
      <div class="flex flex-wrap gap-1.5">${unlinked.slice(0, 20).map(r => {
        const cat = finCategory(r.category);
        return `<button type="button" class="pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition" data-vtfromrec="${escapeHtml(r.id)}">${escapeHtml((cat.icon ? cat.icon + ' ' : '') + (r.title || i18nT(cat.label)))} · ${fmtEur(finRecurringAmountFor(r, today))}</button>`;
      }).join('')}</div>
    </details>` : '';
const q = vtSearch.trim().toLowerCase();
let list = all.filter(x => {
const st = x.v.s.state;
if (vtFilterStatus === 'active' && st !== 'active') return false;
if (vtFilterStatus === 'cancelled' && st === 'active') return false;
if (vtFilterCategory && x.cat.id !== vtFilterCategory) return false;
if (vtOnlyDue && !(x.v.tone === 'warn' || x.v.tone === 'urgent')) return false;
if (q) {
const hay = [x.c.name, x.c.provider, x.c.customerNo, x.c.contractNo, x.c.note, x.cat.label].join(' ').toLowerCase();
if (!hay.includes(q)) return false;
}
return true;
});
const byName = (a, b) => String(a.c.name || '').localeCompare(String(b.c.name || ''), 'de');
if (vtSort === 'name') list.sort(byName);
else if (vtSort === 'cost') list.sort((a, b) => ((b.cost && b.cost.monthly) || 0) - ((a.cost && a.cost.monthly) || 0) || byName(a, b));
else list.sort((a, b) => a.v.sortKey.localeCompare(b.v.sortKey) || byName(a, b));
const cards = list.map(x => {
const c = x.c;
const holder = c.holder ? memberById(c.holder) : null;
const sub = [c.provider, x.cat.label, holder ? memberLabel(holder) : ''].filter(Boolean).map(escapeHtml).join(' · ');
const nDocs = finDocsFor('contract:' + c.id).length;
const costHtml = x.cost
? `<span class="block text-sm font-semibold${x.cost.running ? '' : ' text-ink/40'}">${fmtEur(x.cost.amount)}</span><span class="block text-[11px] text-ink/45">${x.cost.running ? escapeHtml(vtIntervalLabel(x.cost.interval)) : escapeHtml(tk('contract.endedLower'))}</span>`
: '<span class="block text-[11px] text-ink/40">' + escapeHtml(tk('contract.noCosts')) + '</span>';
return `
      <button type="button" class="vt-card w-full flex items-start gap-3 rounded-2xl bg-white border border-ink/10 shadow-sm p-3.5 text-left transition${x.v.s.state === 'ended' ? ' opacity-60' : ''}" data-vtopen="${escapeHtml(c.id)}">
        <span class="shrink-0 w-11 h-11 rounded-full grid place-items-center text-xl" style="background:${vtCatColor(x.cat)}22">${escapeHtml(x.cat.icon || '📄')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(c.name || tk('contract.docType.doc'))}</span>
          <span class="block text-xs text-ink/45 truncate">${sub || '&nbsp;'}</span>
          <span class="flex items-center gap-1.5 mt-1.5 flex-wrap">
            <span class="vt-chip ${x.v.tone}">${escapeHtml(i18nT(x.v.label))}</span>
            ${x.v.sub ? `<span class="text-[11px] text-ink/45 truncate">${escapeHtml(x.v.sub)}</span>` : ''}
          </span>
        </span>
        <span class="shrink-0 text-right">
          ${costHtml}
          ${nDocs ? `<span class="block text-[11px] text-ink/45 mt-1">📎 ${nDocs}</span>` : ''}
        </span>
      </button>`;
}).join('');
const filtered = !!(q || vtFilterCategory || vtOnlyDue || vtFilterStatus !== 'active');
let empty = '';
if (!list.length) {
empty = vtContracts().length
? `<p class="text-sm text-ink/40 italic text-center py-6">${filtered ? tk('contract.noContractsSelection') : tk('contract.noRunningContracts')}</p>`
: `<div class="rounded-2xl bg-white border border-dashed border-ink/20 p-6 text-center">
          <div class="text-3xl mb-2">📄</div>
          <div class="font-head text-lg mb-1">${escapeHtml(tk('contract.noContractsYet'))}</div>
          <p class="text-xs text-ink/50 mb-4">${escapeHtml(tk('contract.insuranceElectricityPhoneStreaming'))}</p>
          <button type="button" id="vtEmptyAddBtn" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('contract.createFirstContract'))}</button>
        </div>`;
}
pane.innerHTML = summary + dueHtml + suggestHtml + (list.length ? `<div class="flex flex-col gap-2">${cards}</div>` : empty);
pane.querySelectorAll('[data-vtopen]').forEach(b => b.addEventListener('click', () => openContractDetail(b.dataset.vtopen)));
pane.querySelectorAll('[data-vtcat]').forEach(b => b.addEventListener('click', () => {
vtFilterCategory = vtFilterCategory === b.dataset.vtcat ? '' : b.dataset.vtcat;
renderContracts();
}));
pane.querySelectorAll('[data-vtfromrec]').forEach(b => b.addEventListener('click', () => {
const r = finance.recurring.find(x => x.id === b.dataset.vtfromrec);
if (r) openContractModal({ fromRecurring: r });
}));
const emptyBtn = document.getElementById('vtEmptyAddBtn');
if (emptyBtn) emptyBtn.addEventListener('click', () => openContractModal());
}
 
function renderContractTile() {
const body = document.getElementById('contractTileBody');
const range = document.getElementById('contractTileRange');
if (!body || !range) return;
if (!finance || isCurrentUserGuest()) { body.innerHTML = ''; range.textContent = ''; return; }
const list = vtTileList();
range.textContent = list.length ? tk('contract.tile.dueN', { n: list.length }) : '';
if (!list.length) { body.innerHTML = ('<p class="text-sm text-ink/40 italic">' + escapeHtml(tk('contract.noCancellationDeadlineDue')) + '</p>'); return; }
body.innerHTML = `<div class="ov-bday-list">${list.slice(0, 6).map(d => {
    const month = new Date(d.date + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short' }).replace('.', '');
    const key = vtTileKey(d);
    return `
      <div class="ov-bday-swipe" data-bday-key="${key}">
      <button type="button" class="ov-bday-action" data-vt-hide="${key}">${escapeHtml(tk('overview.hide'))}</button>
      <button type="button" class="ov-bday-row vt-tile-row w-full text-left${d.tone === 'urgent' ? ' is-urgent' : ''}" data-vtopen="${escapeHtml(d.c.id)}"${d.dk === 'deadline' ? ` data-vtdl="${key}"` : ''}>
        <div class="ov-bday-date"><b>${Number(d.date.slice(8, 10))}</b><span>${escapeHtml(month)}</span></div>
        <div class="ov-bday-text">
          <div class="ov-bday-name">${escapeHtml(d.title)}</div>
          <div class="ov-bday-sub">${escapeHtml(d.sub)}</div>
        </div>
        <div class="ov-bday-when"${d.tone === 'urgent' ? ' style="color:#B3302B"' : ''}>${escapeHtml(d.when)}</div>
        <span class="ov-bday-x" role="button" tabindex="0" data-vt-hide="${key}" aria-label="${escapeHtml(tk('overview.hide'))}" title="${escapeHtml(tk('overview.hide'))}">×</span>
      </button>
      </div>`;
  }).join('')}</div>`;
}

function vtTileKey(d) { return bdayKey({ n: d.c.id + '|' + (d.sub || '').slice(0, 2), m: d.date.slice(0, 7), d: d.date.slice(8) }); }
function vtTileList() { return vtDueList(finTodayIso()).filter(d => !(overviewVtHidden && overviewVtHidden.has(vtTileKey(d)))); }
function vtHideTileItem(key) {
if (!key) return;
const finish = () => {
if (!overviewVtHidden) overviewVtHidden = new Set();
overviewVtHidden.add(key);
saveOverviewPrefs();
};
const wrap = document.querySelector(`#contractTileBody .ov-bday-swipe[data-bday-key="${key}"]`);
if (!wrap) { finish(); return; }
wrap.classList.add('is-gone');
setTimeout(finish, 230);
}
attachOverviewSwipe(document.getElementById('contractTileBody'), vtHideTileItem);
document.getElementById('contractTileBody').addEventListener('click', (e) => {
const hide = e.target.closest('[data-vt-hide]');
if (hide) { e.stopPropagation(); vtHideTileItem(hide.dataset.vtHide); return; }
if (e.target.closest('.ov-bday-swipe.is-open')) return;
const row = e.target.closest('[data-vtopen]');
if (!row) return;

if (row.dataset.vtdl && typeof fzOpenModal2 === 'function') { vtOpenDeadlineQuick(row.dataset.vtopen, row.dataset.vtdl); return; }
setView('finance');
finSetTab('contracts');
openContractDetail(row.dataset.vtopen);
});
function vtOpenDeadlineQuick(id, key) {
const d = vtTileList().find(x => x.c.id === id && x.dk === 'deadline');
if (!d) return;
const btn = 'w-full px-4 py-2.5 rounded-xl text-sm font-medium transition';
fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">📄 ${escapeHtml(d.c.name)}</h3>
    <div class="text-xs text-ink/50 mb-2">${escapeHtml(d.sub)} · ${escapeHtml(d.when)}</div>
    <p class="text-sm text-ink/70 mb-4">${escapeHtml(tk('qdone.vtIntro'))}</p>
    <div class="flex flex-col gap-2">
      <button type="button" id="vtqCancel" class="${btn} bg-pine text-white hover:bg-pine/90">✉️ ${escapeHtml(tk('qdone.vtCancel'))}</button>
      <button type="button" id="vtqKeep" class="${btn} border border-ink/15 hover:border-pine">↻ ${escapeHtml(tk('qdone.vtKeep'))}</button>
      <button type="button" id="vtqOpen" class="${btn} text-ink/60 hover:text-ink">${escapeHtml(tk('qdone.vtOpen'))}</button>
    </div>`, () => {
const go = (fn) => { fzCloseModal2(); setView('finance'); finSetTab('contracts'); fn(); };
document.getElementById('vtqCancel').addEventListener('click', () => go(() => openContractCancel(id)));
document.getElementById('vtqOpen').addEventListener('click', () => go(() => openContractDetail(id)));
document.getElementById('vtqKeep').addEventListener('click', () => { fzCloseModal2(); vtHideTileItem(key); finShowToast(tk('qdone.vtKept')); });
});
}

function vtOpenContract(id) {
if (isCurrentUserGuest()) return false;
setView('finance');
finSetTab('contracts');
if (!vtContract(id)) return false;
openContractDetail(id);
return true;
}

function vtOpenFromUrl() {
let id = '';
try { id = new URLSearchParams(location.search).get('contract') || ''; } catch (e) { id = ''; }
if (!id) return;
try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {   }
if (isCurrentUserGuest() || !vtContract(id)) return;
setView('finance');
finSetTab('contracts');
openContractDetail(id);
}
 
(function initContractsUi() {
document.getElementById('finDocFileInput').addEventListener('change', onFinDocFilesChosen);
document.getElementById('contractSearchInput').addEventListener('input', (e) => { vtSearch = e.target.value; renderContracts(); });
document.getElementById('contractDueToggle').addEventListener('click', () => { vtOnlyDue = !vtOnlyDue; renderContracts(); });
document.querySelectorAll('.contract-status-btn').forEach(b => b.addEventListener('click', () => { vtFilterStatus = b.dataset.cstatus; renderContracts(); }));
document.getElementById('contractCategoryFilter').addEventListener('change', (e) => { vtFilterCategory = e.target.value; renderContracts(); });
document.getElementById('contractSortSelect').addEventListener('change', (e) => { vtSort = e.target.value; renderContracts(); });

document.getElementById('closeContractDetailBtn').addEventListener('click', closeContractDetail);
document.getElementById('contractDetailModal').addEventListener('click', (e) => { if (e.target.id === 'contractDetailModal') closeContractDetail(); });

document.getElementById('closeContractModalBtn').addEventListener('click', () => attemptCloseModal('contractModal', closeContractModal));
document.getElementById('cancelContractBtn').addEventListener('click', () => attemptCloseModal('contractModal', closeContractModal));
wireModalOutsideClick('contractModal', closeContractModal);
document.getElementById('saveContractBtn').addEventListener('click', saveContractFromModal);
document.getElementById('deleteContractBtn').addEventListener('click', deleteContractFromModal);
document.getElementById('cfLinkRec').addEventListener('change', onVtLinkRecChanged);
document.getElementById('cfFinCat').addEventListener('change', () => { vtFinCatTouched = true; });
['cfAmount'].forEach(id => document.getElementById(id).addEventListener('input', updateContractFormUi));
['cfInterval', 'cfCostStart', 'cfTermType', 'cfRenew', 'cfNoticeUnit', 'cfNoticeMonthEnd', 'cfRemindOn', 'cfRemindDays'].forEach(id => document.getElementById(id).addEventListener('change', updateContractFormUi));
document.getElementById('cfNoticeValue').addEventListener('input', updateContractFormUi);
document.getElementById('cfStart').addEventListener('change', onVtStartOrMinChanged);
document.getElementById('cfMinTerm').addEventListener('change', onVtStartOrMinChanged);
document.getElementById('cfFirstEnd').addEventListener('change', onVtFirstEndChanged);
document.getElementById('cfName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); document.getElementById('cfProvider').focus(); } });

document.getElementById('closeContractCancelBtn').addEventListener('click', () => attemptCloseModal('contractCancelModal', closeContractCancel));
document.getElementById('ccCancelBtn').addEventListener('click', () => attemptCloseModal('contractCancelModal', closeContractCancel));
wireModalOutsideClick('contractCancelModal', closeContractCancel);
document.getElementById('ccSaveBtn').addEventListener('click', saveContractCancel);
document.getElementById('ccRevokeBtn').addEventListener('click', revokeContractCancel);
document.getElementById('ccSent').addEventListener('change', () => updateContractCancelUi(false));
document.getElementById('ccEffective').addEventListener('change', () => { vtCancelEffTouched = true; updateContractCancelUi(false); });
document.getElementById('ccLetter').addEventListener('input', () => { vtLetterTouched = true; });
document.getElementById('ccCopyBtn').addEventListener('click', () => vtCopyText(vtVal('ccLetter'), tk('contract.cancellationLetterCopied')));
document.getElementById('ccMailBtn').addEventListener('click', mailContractCancel);

document.getElementById('closeContractCategoryBtn').addEventListener('click', () => attemptCloseModal('contractCategoryModal', closeContractCategories));
document.getElementById('cancelContractCategoryBtn').addEventListener('click', () => attemptCloseModal('contractCategoryModal', closeContractCategories));
wireModalOutsideClick('contractCategoryModal', closeContractCategories);
document.getElementById('saveContractCategoryBtn').addEventListener('click', saveContractCategories);
document.getElementById('addContractCategoryBtn').addEventListener('click', addContractCategory);

document.getElementById('expenseDocAddBtn').addEventListener('click', () => {
finPickDocs({ mode: 'expense', reference: editingExpenseId ? 'expense:' + editingExpenseId : '', type: 'receipt' });
});
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'visible' && currentView === 'finance' && finTab === 'contracts') { loadFinDocs(); renderContracts(); }
});
})();
 
(function initFinanceUi() {
document.querySelectorAll('.fin-period-btn').forEach(btn => btn.addEventListener('click', () => {
if (finPeriod === btn.dataset.period) return;

const cur = finPeriodRange(finPeriod, finOffset);
const today = new Date(); today.setHours(0, 0, 0, 0);
const anchor = (today >= cur.start && today <= cur.end) ? isoDate(today) : cur.startIso;
finPeriod = btn.dataset.period;
finOffset = 0;
finJumpToDate(anchor);
renderFinance();
}));
document.getElementById('finPrevBtn').addEventListener('click', () => { finOffset--; renderFinance(); });
document.getElementById('finNextBtn').addEventListener('click', () => { finOffset++; renderFinance(); });
document.getElementById('finTodayBtn').addEventListener('click', () => { finOffset = 0; renderFinance(); });
document.getElementById('openExpenseModalBtn').addEventListener('click', () => {
if (finTab === 'savings') openExpenseModal({ preset: { category: FIN_SAVINGS_CATEGORY, link: finDefaultGoalLink(finSavingsDepot) } });
else if (finTab === 'allowance') openAllowanceModal(null);
else if (finTab === 'contracts') openContractModal();
else openExpenseModal();
});
document.querySelectorAll('.fin-tab-btn').forEach(btn => btn.addEventListener('click', () => finSetTab(btn.dataset.fintab)));
document.getElementById('openFinanceSettingsBtn').addEventListener('click', () => { if (finTab === 'contracts') openContractCategories(); else openFinanceSettings(); });

const card = document.getElementById('finBudgetCard');
let sx = null, sy = null;
card.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
card.addEventListener('touchend', (e) => {
if (sx === null) return;
const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
sx = null; sy = null;
if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { finOffset += dx < 0 ? 1 : -1; renderFinance(); }
}, { passive: true });

document.getElementById('closeExpenseModalBtn').addEventListener('click', closeExpenseModal);
document.getElementById('cancelExpenseBtn').addEventListener('click', closeExpenseModal);
document.getElementById('saveExpenseBtn').addEventListener('click', saveExpenseFromModal);
document.getElementById('deleteExpenseBtn').addEventListener('click', deleteFromExpenseModal);
document.getElementById('chatExpenseBtn').addEventListener('click', () => { const ref = finChatRef(); if (ref) paShare(ref, closeExpenseModal); });
document.getElementById('endRecurringBtn').addEventListener('click', endRecurringFromModal);
document.getElementById('expenseRepeatSelect').addEventListener('change', updateExpenseRecurringUi);
document.getElementById('expenseLinkSelect').addEventListener('change', (e) => { expenseModalLink = e.target.value; expenseLinkAuto = false; expenseLinkTouched = true; expenseDepotTouched = true; });
document.getElementById('expenseDateInput').addEventListener('change', updateExpenseRecurringUi);
document.getElementById('expenseModal').addEventListener('click', (e) => { if (e.target.id === 'expenseModal') closeExpenseModal(); });
document.getElementById('expenseAmountInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveExpenseFromModal(); } });
document.getElementById('expenseAmountInput').addEventListener('input', updateExpenseSignUi);
const signBtn = document.getElementById('expenseSignBtn');
signBtn.addEventListener('pointerdown', (e) => e.preventDefault()); 
signBtn.addEventListener('mousedown', (e) => e.preventDefault());
signBtn.addEventListener('click', toggleExpenseSign);

document.querySelectorAll('#finScopeModal input[name="finScope"]').forEach(inp => inp.addEventListener('change', () => finScopeSelect(inp.value)));
document.getElementById('finScopeDate').addEventListener('focus', () => { if (finScopeValue() !== 'date') finScopeSelect('date'); });
document.getElementById('finScopeDate').addEventListener('change', () => { if (finScopeValue() !== 'date') finScopeSelect('date'); else updateFinScopeDateSub(); });
document.getElementById('finScopeDate').addEventListener('input', updateFinScopeDateSub);
document.getElementById('closeFinScopeBtn').addEventListener('click', () => finScopeFinish(null));
document.getElementById('cancelFinScopeBtn').addEventListener('click', () => finScopeFinish(null));
document.getElementById('saveFinScopeBtn').addEventListener('click', confirmFinScope);
document.getElementById('finScopeModal').addEventListener('click', (e) => { if (e.target.id === 'finScopeModal') finScopeFinish(null); });

document.getElementById('closeCheckoutBtn').addEventListener('click', closeShoppingCheckout);
document.getElementById('checkoutSaveBtn').addEventListener('click', () => finishShoppingCheckout(true));
document.getElementById('checkoutSkipBtn').addEventListener('click', () => finishShoppingCheckout(false));
document.getElementById('checkoutAmountInput').addEventListener('input', updateCheckoutBudgetHint);
document.getElementById('checkoutDateInput').addEventListener('change', updateCheckoutBudgetHint);
document.getElementById('checkoutAmountInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finishShoppingCheckout(true); } });
document.getElementById('shoppingCheckoutModal').addEventListener('click', (e) => { if (e.target.id === 'shoppingCheckoutModal') closeShoppingCheckout(); });

document.getElementById('closeFinanceSettingsBtn').addEventListener('click', closeFinanceSettings);
document.getElementById('cancelFinanceSettingsBtn').addEventListener('click', closeFinanceSettings);
document.getElementById('saveFinanceSettingsBtn').addEventListener('click', saveFinanceSettings);
document.getElementById('finBudgetInput').addEventListener('input', updateFinBudgetInfo);
const budgetSignBtn = document.getElementById('finBudgetSignBtn');
budgetSignBtn.addEventListener('pointerdown', (e) => e.preventDefault()); 
budgetSignBtn.addEventListener('mousedown', (e) => e.preventDefault());
budgetSignBtn.addEventListener('click', toggleFinBudgetSign);
document.getElementById('finAddCategoryBtn').addEventListener('click', addFinCategory);
document.getElementById('finAddRecurringBtn').addEventListener('click', () => openExpenseModal({ asRecurring: true }));
document.getElementById('finExportBtn').addEventListener('click', () => exportFinanceCsv(Number(document.getElementById('finExportYear').value)));
document.getElementById('financeSettingsModal').addEventListener('click', (e) => { if (e.target.id === 'financeSettingsModal') closeFinanceSettings(); });
initSavingsAndAllowanceUi();
window.addEventListener('online', () => finFlushQueue());
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'visible' && familyRecordId) {
if (currentView === 'finance') loadExpenses(); else finFlushQueue();
}
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('contracts');

function vtCostTile(label, value, sub) {
return `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-ink/40 truncate">${label}</div>
      <div class="vt-tile-v">${value}</div>
      ${sub ? `<div class="text-[11px] text-ink/50 leading-snug">${sub}</div>` : ''}
    </div>`;
}

;
/* js/formwindow.js */


function fzMonthName(i, style) {
return new Date(Date.UTC(2020, i, 15)).toLocaleDateString(sysLocale(), { month: style || 'long', timeZone: 'UTC' });
}

function tkPair(id, key, pre) {
return Object.defineProperty([id], 1, { get: () => (pre || '') + tk(key), enumerable: true });
}
let fzModalState = null; 

function fzU(s) {
if (s === 'km' && fzImp()) return 'mi';
return window.PINN_REGION && PINN_REGION.unit ? PINN_REGION.unit(s) : String(s);
}

const FZ_MI = 1.609344;
function fzImp() { return !!(window.PINN_REGION && PINN_REGION.imperial && PINN_REGION.imperial()); }

function fzDL(t) { return fzImp() ? String(t).split(PINN_REGION.unit('km')).join('mi').replace(/\bkm\b/g, 'mi') : t; }

function fzTaskId(seed) {
const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
let out = '';
for (let round = 0; out.length < 15; round++) {
const str = seed + '#' + round;
let h = 2166136261 >>> 0;
for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
for (let j = 0; j < 5 && out.length < 15; j++) { out += chars[h % 36]; h = Math.floor(h / 36); }
}
return out;
}
function fzCard(inner, extra = '') { return `<div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5 ${extra}">${inner}</div>`; }
function fzTile(label, value, sub = '') { return finTile(escapeHtml(label), value, sub ? escapeHtml(sub) : ''); }
function fzBarsHtml(values, labels, color, opts = {}) {
const H = opts.height || 110;
const max = Math.max(1e-9, ...values, opts.avg || 0);
const avgLine = opts.avg ? `<span class="fz-avg-line" style="bottom:${opts.avg / max * H + 16}px"><span class="fz-avg-tag">Ø ${escapeHtml(opts.avgLabel || '')}</span></span>` : '';
const cols = values.map((val, i) => `
    <span class="fz-bar-col" title="${escapeHtml((labels[i] || '') + ': ' + (opts.fmt ? opts.fmt(val) : val))}">
      <span class="text-[9px] text-ink/45 whitespace-nowrap">${val > 0 ? escapeHtml(opts.short ? opts.short(val) : '') : ''}</span>
      <span class="fz-bar-track" style="height:${H}px"><span style="height:${val > 0 ? Math.max(3, val / max * H) : 0}px;background:${opts.colors ? opts.colors[i] : color}"></span></span>
      <span class="text-[9px] text-ink/45 leading-tight text-center">${escapeHtml(labels[i] || '')}</span>
    </span>`).join('');
return `<div class="relative"><div class="fz-bars">${cols}</div>${avgLine}</div>`;
}
function fzOpenModal(html, onReady) {
document.getElementById('fzModalBody').innerHTML = html;
document.getElementById('fzModal').classList.remove('hidden');
if (onReady) onReady(document.getElementById('fzModalBody'));
armModalSnapshot('fzModal');
}
function fzCloseModal() {
document.getElementById('fzModal').classList.add('hidden');
document.getElementById('fzModalBody').innerHTML = '';
fzModalState = null;
}
function fzOpenModal2(html, onReady) {
document.getElementById('fzModal2Body').innerHTML = html;
document.getElementById('fzModal2').classList.remove('hidden');
if (onReady) onReady(document.getElementById('fzModal2Body'));
armModalSnapshot('fzModal2');
}
function fzCloseModal2() {
document.getElementById('fzModal2').classList.add('hidden');
document.getElementById('fzModal2Body').innerHTML = '';
}
function fzVal(id) { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
function fzChecked(id) { const el = document.getElementById(id); return !!(el && el.checked); }
function fzShowErr(id, msg) {
const el = document.getElementById(id);
if (!el) return;
el.textContent = msg;
el.classList.remove('hidden');
el.scrollIntoView({ block: 'nearest', behavior: 'smooth' });
}
function fzIn(id, label, value, opts = {}) {
const type = opts.type || 'text';
const mode = opts.mode ? ` inputmode="${opts.mode}"` : '';
const input = `<input id="${id}" type="${type}"${mode} autocomplete="off" ${opts.max ? `maxlength="${opts.max}"` : ''} placeholder="${escapeHtml(opts.ph || '')}" value="${escapeHtml(value == null ? '' : value)}" class="fz-in" />`;
return `<div class="fz-field${opts.cls ? ' ' + opts.cls : ''}"${opts.wrapId ? ` id="${opts.wrapId}"` : ''}><label class="fz-lbl" for="${id}">${escapeHtml(label)}</label>${opts.unit ? `<div class="fz-unit">${input}<span${opts.unit === curSym() ? ' class="cur-sym"' : ''}>${escapeHtml(opts.unit === curSym() ? opts.unit : fzDL(fzU(opts.unit)))}</span></div>` : input}</div>`;
}
function fzSel(id, label, options, value, opts = {}) {
return `<div class="fz-field${opts.cls ? ' ' + opts.cls : ''}"${opts.wrapId ? ` id="${opts.wrapId}"` : ''}><label class="fz-lbl" for="${id}">${escapeHtml(label)}</label><select id="${id}" class="fz-in">${options.map(o => `<option value="${escapeHtml(o[0])}"${String(o[0]) === String(value) ? ' selected' : ''}>${escapeHtml(o[1])}</option>`).join('')}</select></div>`;
}
function fzMemberOptions(empty = '–') { return [['', empty]].concat(members.map(m => [m.id, memberLabel(m)])); }

(function initFormPopups() {
document.getElementById('fzModalClose').addEventListener('click', () => attemptCloseModal('fzModal', fzCloseModal));
document.getElementById('fzModal2Close').addEventListener('click', fzCloseModal2);
wireModalOutsideClick('fzModal', fzCloseModal);
wireModalOutsideClick('fzModal2', fzCloseModal2);
})();

function hsDec(s) { const v = window.PINN_REGION ? PINN_REGION.parse(String(s || '')) : parseFloat(String(s || '').replace(',', '.')); return isFinite(v) ? v : NaN; }
function hsDecInput(v, dec = 2) { if (v === '' || v == null || !isFinite(Number(v))) return ''; return window.PINN_REGION ? PINN_REGION.input(Number(v), dec) : String(Number(v)).replace('.', ','); }

(window.PINN_PARTS = window.PINN_PARTS || []).push('formwindow');

;
/* js/docoutbox.js */


 
function docIdbOpen() {
return new Promise((resolve, reject) => {
if (!window.indexedDB) { reject(new Error(tk('doc.noIndexeddb'))); return; }
const req = indexedDB.open(DOC_IDB, 1);
req.onupgradeneeded = () => {
try { req.result.createObjectStore(DOC_IDB_STORE, { keyPath: 'key' }); } catch (e) {   }
};
req.onsuccess = () => resolve(req.result);
req.onerror = () => reject(req.error || new Error(tk('doc.indexeddbNotAvailable')));
});
}
async function docIdbRun(mode, fn) {
const db = await docIdbOpen();
return new Promise((resolve, reject) => {
let req = null;
let tx = null;
try {
tx = db.transaction(DOC_IDB_STORE, mode);
req = fn(tx.objectStore(DOC_IDB_STORE));
} catch (e) { db.close(); reject(e); return; }
tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
tx.onerror = () => { db.close(); reject(tx.error || new Error(tk('doc.indexeddbError'))); };
tx.onabort = () => { db.close(); reject(tx.error || new Error('IndexedDB aborted')); };
});
}


function docIdbAdoptFormer() {
return new Promise(resolve => {
if (!window.indexedDB) { resolve([]); return; }
let req;
try { req = indexedDB.open(DOC_IDB_FORMER, 1); } catch (e) { resolve([]); return; }
let missing = false;
req.onupgradeneeded = () => { missing = true; try { req.transaction.abort(); } catch (e) {   } };
req.onerror = () => { if (missing) { try { indexedDB.deleteDatabase(DOC_IDB_FORMER); } catch (e) {   } } resolve([]); };
req.onblocked = () => resolve([]);
req.onsuccess = () => {
const db = req.result;
if (!db.objectStoreNames.contains(DOC_IDB_FORMER_STORE)) { db.close(); try { indexedDB.deleteDatabase(DOC_IDB_FORMER); } catch (e) {   } resolve([]); return; }
let all = [];
try {
const g = db.transaction(DOC_IDB_FORMER_STORE, 'readonly').objectStore(DOC_IDB_FORMER_STORE).getAll();
g.onsuccess = () => { all = g.result || []; };
g.transaction.oncomplete = async () => {
db.close();
const ops = all.filter(op => op && op.key).map(op => {
if (op.family === undefined && op.familie !== undefined) op.family = op.familie;
delete op.familie;
return op;
});
try {
if (ops.length) await docIdbRun('readwrite', st => { ops.forEach(op => st.put(op)); return null; });
indexedDB.deleteDatabase(DOC_IDB_FORMER);
} catch (e) {   }
resolve(ops);
};
g.transaction.onerror = () => { db.close(); resolve([]); };
} catch (e) { db.close(); resolve([]); }
};
});
}
async function docOutboxLoad() {
if (docOutboxReady) return;
try { await docIdbAdoptFormer(); } catch (e) {   }
try {
const all = await docIdbRun('readonly', s => s.getAll());
const known = new Set(docOutbox.map(o => o.key));
docOutbox = [...docOutbox, ...(all || []).filter(op => op && op.key && !known.has(op.key))];
} catch (e) { docIdbBroken = true; }
docOutboxReady = true;
}
async function docOutboxPut(op) {
op.at = Date.now();
docOutbox = [...docOutbox.filter(o => o.key !== op.key), op];
if (docIdbBroken) return false;
try { await docIdbRun('readwrite', s => s.put(op)); return true; }
catch (e) { docIdbBroken = true; return false; }
}
async function docOutboxRemove(key) {
docOutbox = docOutbox.filter(o => o.key !== key);
if (docIdbBroken) return;
try { await docIdbRun('readwrite', s => s.delete(key)); } catch (e) {   }
}
function docOutboxOp(id) { return docOutbox.find(o => o.key === id && o.family === finFamilyKey()) || null; }
function docBlobUrl(f) {
if (!f || !f.blob) return '';
if (!docBlobUrls.has(f.id)) {
try { docBlobUrls.set(f.id, URL.createObjectURL(f.blob)); } catch (e) { return ''; }
}
return docBlobUrls.get(f.id);
}
function docReleaseBlobUrls() {
const alive = new Set();
docOutbox.forEach(op => (op.add || []).forEach(f => alive.add(f.id)));
if (docDraft) docDraft.files.forEach(f => { if (f.id) alive.add(f.id); });
[...docBlobUrls.keys()].forEach(id => {
if (alive.has(id)) return;
try { URL.revokeObjectURL(docBlobUrls.get(id)); } catch (e) {   }
docBlobUrls.delete(id);
});
}

async function docEnqueueSave(id, isNew, fields, addFiles, removeNames, removePendingIds) {
const fam = finFamilyKey();
const cur = docOutboxOp(id);
const op = cur
? { ...cur, fields: { ...(cur.fields || {}) }, add: [...(cur.add || [])], remove: [...(cur.remove || [])] }
: { key: id, docId: id, isNew: !!isNew, family: fam, fields: {}, add: [], remove: [], by: (currentUser() && currentUser().id) || '', createdAt: Date.now() };
op.del = false;
Object.assign(op.fields, fields || {});
if (removePendingIds && removePendingIds.length) op.add = op.add.filter(f => !removePendingIds.includes(f.id));
op.add = op.add.concat(addFiles || []);
(removeNames || []).forEach(n => { if (!op.remove.includes(n)) op.remove.push(n); });
const stored = await docOutboxPut(op);
if (!stored && (addFiles || []).length) finShowToast(tk('doc.noteFilesCannotCached'), true);
}
async function docEnqueueDelete(d) {
const op = docOutboxOp(d.id);

const hold = undoHold(() => { (op ? docOutboxPut(op) : docOutboxRemove(d.id)).then(() => { renderDocuments(); docFlush(); }); });
if (op && op.isNew) { await docOutboxRemove(d.id); return; } 
await docOutboxPut({ key: d.id, docId: d.id, isNew: false, family: finFamilyKey(), del: true, fields: {}, add: [], remove: [], ...(hold ? { holdUntil: hold } : {}) });
}
function docErrorText(err, fileName) {
if (err && err.local) return err.message;
const st = err && err.status;
if (st === 404) return tk('doc.hookMissing');
if (st === 400) return fileName ? `${tk('doc.wasNotAcceptedPhotos', { fileName })}` : tk('doc.serverDidNotAccept');
if (st === 403) return tk('contract.noPermissionDocuments');
return tk('doc.transferFailed', { msg: (err && err.message) || tk('doc.unknownError') });
}
function docIsPermanentError(err) {
const st = err && err.status;
return !!st && st >= 400 && st < 500 && st !== 408 && st !== 429;
}
async function docExistsOnServer(id) {
try { return await pb.collection(DOC_COLLECTION).getOne(id, { requestKey: null }); } catch (e) { return null; }
}

async function docFlush() {
if (docFlushing || isCurrentUserGuest()) return;
const fam = finFamilyKey();
if (!fam) return;
await docOutboxLoad();
const ops = docOutbox.filter(o => o.family === fam && !(o.holdUntil > Date.now())).sort((a, b) => (a.at || 0) - (b.at || 0));
if (!ops.length || !navigator.onLine) return;
docFlushing = true;
clearTimeout(docFlushTimer);
let changed = false;
let retry = false;
let remindCheck = false;
try {
for (const op0 of ops) {
if (!docOutbox.some(o => o.key === op0.key)) continue;
const op = { ...op0, fields: { ...(op0.fields || {}) }, add: [...(op0.add || [])], remove: [...(op0.remove || [])] };
docUploadingKey = op.key;
let step = '';
let stepFile = null;
try {
if (op.del) {
step = 'delete';
try { await pb.collection(DOC_COLLECTION).delete(op.docId, { requestKey: null }); }
catch (err) { if (!(err && err.status === 404)) throw err; }
docServer = docServer.filter(d => d.id !== op.docId);
await docOutboxRemove(op.key);
changed = true;
continue;
}
if (op.isNew) {
step = 'create';
const f0 = op.add[0] || null;
stepFile = f0;
const form = new FormData();
form.append('id', op.docId);
const fields = docServerFields(op.fields);
Object.keys(fields).forEach(k => form.append(k, fields[k] == null ? '' : String(fields[k])));
form.append('family', fam);
form.append('created_by', op.by || '');
form.append('size', String(f0 ? f0.size || 0 : 0));
if (f0) form.append('files', f0.blob, f0.name);
let rec = null;
try {
rec = await pb.collection(DOC_COLLECTION).create(form, { requestKey: null });
} catch (err) {

rec = (err && err.status === 400) ? await docExistsOnServer(op.docId) : null;
if (!rec) throw err;
}
docUpsertServer(rec);
op.isNew = false;
op.fields = {};
if (f0 && (rec.files || []).length) op.add = op.add.slice(1);
await docOutboxPut(op);
changed = true;
docsChanged();
if (Number(fields.remind) > 0) remindCheck = true;
}
while (op.add.length) {
step = 'add';
const f = op.add[0];
stepFile = f;
const known = docServer.find(d => d.id === op.docId);
const form = new FormData();
form.append('files+', f.blob, f.name);
form.append('size', String(((known && known.size) || 0) + (f.size || 0)));
const rec = await pb.collection(DOC_COLLECTION).update(op.docId, form, { requestKey: null });
docUpsertServer(rec);
op.add = op.add.slice(1);
await docOutboxPut(op);
changed = true;
docsChanged();
}
stepFile = null;
if (op.remove.length) {
step = 'remove';
const rec = await pb.collection(DOC_COLLECTION).update(op.docId, { 'files-': op.remove }, { requestKey: null });
docUpsertServer(rec);
op.remove = [];
await docOutboxPut(op);
changed = true;
}
const fields = docServerFields(op.fields);
if (Object.keys(fields).length) {
step = 'fields';
const rec = await pb.collection(DOC_COLLECTION).update(op.docId, fields, { requestKey: null });
docUpsertServer(rec);
if ('remind' in fields || 'valid_until' in fields || 'warranty_until' in fields || 'statutory_warranty_until' in fields) remindCheck = true;
}
await docOutboxRemove(op.key);
changed = true;
} catch (err) {
if (!docIsPermanentError(err)) { retry = true; break; }

finShowToast(docErrorText(err, stepFile && stepFile.name), true);
if (err.status === 404 && step !== 'create') { await docOutboxRemove(op.key); }
else if ((step === 'create' || step === 'add') && stepFile && op.add.length) {
op.add = op.add.filter(f => f.id !== stepFile.id);
if (step === 'create' && !op.add.length) await docOutboxRemove(op.key);
else { await docOutboxPut(op); retry = true; }
} else if (step === 'remove') { op.remove = []; await docOutboxPut(op); retry = true; }
else await docOutboxRemove(op.key);
changed = true;
}
}
} finally {
docFlushing = false;
docUploadingKey = '';
}
if (changed) { docsCacheWrite(); docReleaseBlobUrls(); docsChanged(); }
if (remindCheck) docScheduleServerCheck();
if (retry) docFlushTimer = setTimeout(docFlush, 30 * 1000);
}
function docScheduleServerCheck() {
clearTimeout(docCheckTimer);
docCheckTimer = setTimeout(() => {
if (!navigator.onLine || isCurrentUserGuest()) return;
apiFetch('/api/pinn/documents/check', { method: 'POST' }).catch(() => {   });
}, 5000);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('docoutbox');

;
/* js/documents.js */




const DOC_COLLECTION = 'documents';
const DOC_MAX_BYTES = 25 * 1024 * 1024;
const DOC_MAX_FILES = 20;
const DOC_REMIND_DAYS = [7, 14, 30, 60, 90];
const LS_DOCS = 'pinn.documents';
const DOC_IDB = 'pinn-documents';
const DOC_IDB_STORE = 'outbox';

const DOC_IDB_FORMER = 'pinn-dokumente';
const DOC_IDB_FORMER_STORE = 'ausgang';
const DOC_FIN_FILTER = '__finanzen';


const DOC_DEFAULT_CATEGORIES = [
{ id: 'health', label: 'Gesundheit', icon: '🩺', fields: '' },
{ id: 'purchases', label: 'Kaufbelege & Garantie', icon: '🧾', fields: 'purchase' },
{ id: 'ids', label: 'Ausweise & Urkunden', icon: '🪪', fields: 'expiry' },
{ id: 'insurance', label: 'Versicherungen', icon: '🛡️', fields: '' },
{ id: 'housing', label: 'Wohnen & Nebenkosten', icon: '🏠', fields: '' },
{ id: 'vehicles', label: 'Auto & Fahrzeuge', icon: '🚗', fields: 'expiry' },
{ id: 'work', label: 'Arbeit & Gehalt', icon: '💼', fields: '' },
{ id: 'taxes', label: 'Steuern & Beh\u00f6rden', icon: '\ud83c\udfdb\ufe0f', fields: '' },
{ id: 'bank', label: 'Bank & Finanzen', icon: '🏦', fields: '' },
{ id: 'school', label: 'Schule & Zeugnisse', icon: '🎓', fields: '' },
{ id: 'manuals', label: 'Bedienungsanleitungen', icon: '📖', fields: '' },
{ id: 'pets', label: 'Haustiere', icon: '🐾', fields: '' },
{ id: 'other', label: 'Sonstiges', icon: '📦', fields: '' },
];

const DOC_ISSUER_HINTS = {
get health() { return [tk('doc.practiceClinic'), tk('doc.optionalEGGp')]; },
get purchases() { return [tk('doc.dealer'), tk('doc.optionalEGElectronics')]; },
get ids() { return [tk('doc.issued'), tk('doc.optionalEGCity')]; },
get insurance() { return [tk('family.insurance'), tk('contract.optionalEGInsurer')]; },
get vehicles() { return [tk('pdf.field.issuer'), tk('doc.optionalEGMot')]; },
get work() { return [tk('doc.employer'), tk('doc.optional')]; },
get taxes() { return [tk('doc.authority'), tk('doc.optionalEGTax')]; },
get bank() { return [tk('home.bank'), tk('doc.optional')]; },
get school() { return [tk('doc.schoolInstitution'), tk('doc.optional')]; },
get pets() { return [tk('doc.vetIssuer'), tk('doc.optional')]; },
};
let docServer = []; 
let docsLoaded = false;
let docsLoadedAt = 0;
let docsError = ''; 
let docsLoading = null;
let docsCacheChecked = false;
let docOutbox = []; 
let docOutboxReady = false;
let docIdbBroken = false;
let docFlushing = false;
let docFlushTimer = null;
let docUploadingKey = '';
let docCheckTimer = null;
let docFilterCategory = '';
let docFilterMember = '';
let docSearch = '';
let docOnlyDue = false;
let docGroupMode = 'category'; 
let docDetailId = null;
let docEditId = null;
let docDraft = null; 
let docPickTarget = null;
let docShareReady = null; 
let docViewerState = null; 
const docBlobUrls = new Map();
 
function docNormalizeCategories(list) {
const cats = (Array.isArray(list) && list.length ? list : DOC_DEFAULT_CATEGORIES)
.filter(c => c && c.id)
.map(c => ({ id: PINN_VOCAB.value('docCategory', String(c.id)), label: String(c.label || '').slice(0, 40) || tk('account.manage.category'), icon: String(c.icon || '').slice(0, 4),
fields: ['purchase', 'expiry'].includes(PINN_VOCAB.value('docFields', c.fields)) ? PINN_VOCAB.value('docFields', c.fields) : '' }));
if (!cats.some(c => c.id === 'other')) cats.push({ ...DOC_DEFAULT_CATEGORIES[DOC_DEFAULT_CATEGORIES.length - 1] });
return cats;
}
function docCategories() {
if (!documentCategories || !documentCategories.length) documentCategories = docNormalizeCategories([]);
return documentCategories;
}
function docCategory(id) {
id = PINN_VOCAB.value('docCategory', id); 
const cats = docCategories();
return cats.find(c => c.id === id) || cats.find(c => c.id === 'other') || { id: 'other', label: tk('contract.docType.other'), icon: '📦', fields: '' };
}
 



const DOC_FORMER_KEYS = { title: 'titel', category: 'kategorie', member: 'mitglied', date: 'datum', issuer: 'aussteller', amount: 'betrag',
purchase_date: 'kaufdatum', statutory_warranty_until: 'gewaehrleistung_bis', warranty_until: 'garantie_bis', valid_until: 'gueltig_bis',
remind: 'erinnern', note: 'notiz', size: 'groesse', created_by: 'erstellt_von', files: 'dateien', visible: 'sichtbar', fund: 'kasse' };
const DOC_FROM_FORMER = Object.keys(DOC_FORMER_KEYS).reduce((o, k) => { o[DOC_FORMER_KEYS[k]] = k; return o; }, {});

function docNew(o) {
if (!o || typeof o !== 'object' || Array.isArray(o)) return o;
const out = {};
Object.keys(o).forEach(k => { if (!DOC_FROM_FORMER[k]) out[k] = o[k]; });
Object.keys(o).forEach(k => { const n = DOC_FROM_FORMER[k]; if (n && !(n in out)) out[n] = o[k]; });
if (out.category !== undefined) out.category = PINN_VOCAB.value('docCategory', out.category);
return out;
}

function docWithFormer(d) {
if (!d || typeof d !== 'object') return d;
Object.keys(DOC_FORMER_KEYS).forEach(k => {
const f = DOC_FORMER_KEYS[k];
if (Object.prototype.hasOwnProperty.call(d, f)) return;
try { Object.defineProperty(d, f, { configurable: true, enumerable: false, get() { return this[k]; }, set(v) { this[k] = v; } }); } catch (e) {   }
});
return d;
}
function docFromRecord(rec) {
const r = docNew(rec && typeof rec.toJSON === 'function' ? rec.toJSON() : rec);
const files = Array.isArray(r.files) ? r.files.filter(Boolean) : (r.files ? [r.files] : []);
return docWithFormer({
id: r.id, title: r.title || '', category: PINN_VOCAB.value('docCategory', r.category || 'other'), member: r.member || '',
date: r.date || '', issuer: r.issuer || '', amount: Number(r.amount) || 0,
purchase_date: r.purchase_date || '', statutory_warranty_until: r.statutory_warranty_until || '', warranty_until: r.warranty_until || '',
valid_until: r.valid_until || '', remind: Number(r.remind) || 0, note: r.note || '',
size: Number(r.size) || 0, created_by: r.created_by || '', files: files, visible: r.visible || '', fund: r.fund || '',
created: r.created || '', updated: r.updated || '',
});
}
const DOC_FIELD_KEYS = ['title', 'category', 'member', 'date', 'issuer', 'amount', 'purchase_date', 'statutory_warranty_until', 'warranty_until', 'valid_until', 'remind', 'note', 'visible', 'fund'];
function docServerFields(f) {
const out = {};
const g = docNew(f);
DOC_FIELD_KEYS.forEach(k => { if (g && k in g) out[k] = g[k]; });
return out;
}
function docsCacheWrite() {
try { localStorage.setItem(LS_DOCS, JSON.stringify({ family: finFamilyKey(), list: docServer })); } catch (e) {   }
}
function docsCacheReadOnce() {
if (docsCacheChecked) return;
docsCacheChecked = true;
if (docsLoaded || docServer.length) return;
try {
const c = JSON.parse(localStorage.getItem(LS_DOCS) || 'null');
if (c && c.family === finFamilyKey() && Array.isArray(c.list)) docServer = c.list.map(docFromRecord); 
} catch (e) {   }
}
function docUpsertServer(rec) {
const d = docFromRecord(rec);
docServer = [d, ...docServer.filter(x => x.id !== d.id)];
docsLoaded = true;
return d;
}
async function loadDocuments(force = false) {
if (isCurrentUserGuest() || !finFamilyKey()) return;
docsCacheReadOnce();
if (docsLoading) return docsLoading;
if (!force && Date.now() - docsLoadedAt < 60 * 1000) return;
docsLoading = (async () => {
try {
const list = await pb.collection(DOC_COLLECTION).getFullList({ filter: pb.filter('family = {:f}', { f: finFamilyKey() }), sort: '-created', requestKey: null });
docServer = list.map(docFromRecord);
docsLoaded = true;
docsError = '';
docsCacheWrite();
} catch (err) {
docsError = (err && err.status === 404) ? 'missing' : 'offline';
} finally {
docsLoadedAt = Date.now();
docsLoading = null;
}
docsChanged();
})();
return docsLoading;
}

function docAll() {
const fam = finFamilyKey();
const map = new Map(docServer.map(d => [d.id, d]));
docOutbox.filter(op => op.family === fam).forEach(op => {
if (op.del) { map.delete(op.docId); return; }
const base = map.get(op.docId) || { id: op.docId, category: 'other', files: [], created: new Date(op.createdAt || Date.now()).toISOString() };
const merged = docWithFormer({ ...base, ...docNew(op.fields || {}) });
merged.files = (base.files || []).filter(n => !(op.remove || []).includes(n));
merged.pendingFiles = op.add || [];
merged.pending = true;
map.set(op.docId, merged);
});
return [...map.values()];
}
function docById(id) { return id ? (docAll().find(d => d.id === id) || null) : null; }


function docUnlinkHome(docId) {
if (!docId || !finance) return false;
let changed = false;
['homes', 'homeLog', 'homeDefects', 'homeProjects'].forEach(k => {
const list = Array.isArray(finance[k]) ? finance[k] : [];
if (!list.some(x => x && Array.isArray(x.docLinks) && x.docLinks.includes(docId))) return;
changed = true;
finance[k] = list.map(x => x && Array.isArray(x.docLinks) && x.docLinks.includes(docId) ? { ...x, docLinks: x.docLinks.filter(y => y !== docId) } : x);
});
return changed;
}
function docsChanged() {
try {
if (currentView === 'documents') renderDocuments();
const dm = document.getElementById('docDetailModal');
if (docDetailId && dm && !dm.classList.contains('hidden')) renderDocDetail();
paCall('vehicles.docsChanged'); 
if (currentView === 'home') paCall('house.render'); 
} catch (e) {   }
}
 
const DOC_DEADLINES = [
{ field: 'valid_until', get name() { return tk('doc.deadline.validUntil'); }, get long() { return tk('doc.deadline.validUntilLong'); } },
{ field: 'warranty_until', get name() { return tk('doc.deadline.warrantyUntil'); }, get long() { return tk('doc.deadline.warrantyUntilLong'); } },
{ field: 'statutory_warranty_until', get name() { return tk('doc.deadline.statutoryWarrantyUntil'); }, get long() { return tk('doc.deadline.statutoryWarrantyUntilLong'); } },
];
function docDaysBetween(a, b) {
const pa = vtParts(a), pb2 = vtParts(b);
return Math.round((Date.UTC(pb2[0], pb2[1] - 1, pb2[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / 86400000);
}
function docInText(n) {
if (n <= 0) return tk('contract.today');
if (n === 1) return tk('contract.tomorrow');
if (n < 60) return tk('lists.when.inDays', { n });
const m = Math.round(n / 30.4);
if (m < 24) return tk('vehicle.inMonthsN', { n: m });
return tk('vehicle.inYearsN', { n: Math.round(n / 365) });
}

function docDeadline(d, today) {
const list = DOC_DEADLINES.filter(x => vtIsIso(d[x.field])).map(x => ({ ...x, date: d[x.field], days: docDaysBetween(today, d[x.field]) }));
if (!list.length) return null;
const open = list.filter(x => x.days >= 0).sort((a, b) => a.days - b.days);
const x = open.length ? open[0] : list.sort((a, b) => b.days - a.days)[0];
const warnDays = Math.max(30, Number(d.remind) || 0);
let tone = 'ok';
let label = tk('doc.dl.until', { name: x.name, date: vtFmt(x.date) });
if (x.days < 0) { tone = 'muted'; label = x.field === 'valid_until' ? tk('doc.dl.expired') : tk('doc.dl.nameExpired', { name: x.name }); }
else if (x.days <= 14) { tone = 'urgent'; label = x.field === 'valid_until' ? tk('doc.dl.expires', { when: docInText(x.days) }) : tk('doc.dl.ends', { name: x.name, when: docInText(x.days) }); }
else if (x.days <= warnDays) { tone = 'warn'; label = x.field === 'valid_until' ? tk('doc.dl.expires', { when: docInText(x.days) }) : tk('doc.dl.ends', { name: x.name, when: docInText(x.days) }); }
return { ...x, tone, label };
}
function docDueList(today) {
return docAll()
.map(d => ({ d, dl: docDeadline(d, today) }))
.filter(x => x.dl && (x.dl.tone === 'warn' || x.dl.tone === 'urgent'))
.sort((a, b) => a.dl.days - b.dl.days);
}
 
function docIsImageName(n) { return /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(String(n || '')); }
function docIsPdfName(n) { return /\.pdf$/i.test(String(n || '')); }
function docFileUrl(docId, name, thumb) {
const url = finDocBaseUrl(`/api/files/${DOC_COLLECTION}/${encodeURIComponent(docId)}/${encodeURIComponent(name)}`);
const q = [];
if (thumb && /\.(jpe?g|png|webp|gif)$/i.test(name)) q.push('thumb=400x400');
if (finDocToken) q.push('token=' + encodeURIComponent(finDocToken));
return q.length ? url + '?' + q.join('&') : url;
}
function docFileLabel(name) {

return String(name || '').replace(/_[a-z0-9]{10}(\.[^.]+)$/i, '$1');
}
function docExt(name) { const m = String(name || '').match(/\.([a-z0-9]+)$/i); return m ? m[1].toUpperCase().slice(0, 4) : ''; }

function docHydrateMedia(root) {
const imgs = [...(root || document).querySelectorAll('img[data-docimg]')];
if (!imgs.length) return;
const apply = () => imgs.forEach(img => {
if (img.dataset.loaded === '1') return;
const [id, name, thumb] = img.dataset.docimg.split('|');
img.dataset.loaded = '1';
img.onerror = () => {
if (img.dataset.retried === '1') { img.remove(); return; }
img.dataset.retried = '1';
ensureFinDocToken(true).then(() => { img.src = docFileUrl(id, name, thumb === '1'); });
};
img.src = docFileUrl(id, name, thumb === '1');
});
if (finDocToken && Date.now() - finDocTokenAt < 100 * 1000) apply();
else ensureFinDocToken().then(apply);
}
function docThumbHtml(d) {
const cat = docCategory(d.category);
const files = d.files || [];
const pend = d.pendingFiles || [];
const total = files.length + pend.length;
const count = total > 1 ? `<span class="doc-thumb-count">${total}</span>` : '';
const firstImg = files.find(docIsImageName);
if (firstImg) return `<span class="doc-thumb"><span>${escapeHtml(cat.icon || '📄')}</span><img data-docimg="${escapeHtml(d.id)}|${escapeHtml(firstImg)}|1" alt="" loading="lazy" />${count}</span>`;
const pImg = pend.find(f => /^image\//.test(f.type || '') || docIsImageName(f.name));
if (pImg && docBlobUrl(pImg)) return `<span class="doc-thumb"><img src="${escapeHtml(docBlobUrl(pImg))}" alt="" />${count}</span>`;
const first = files[0] || (pend[0] && pend[0].name) || '';
const ext = first && !docIsImageName(first) ? `<span class="doc-thumb-ext">${escapeHtml(docExt(first) || tk('doc.fileUpper'))}</span>` : '';
return `<span class="doc-thumb">${escapeHtml(cat.icon || '📄')}${ext}${count}</span>`;
}
function docMemberName(id) {
const m = id ? memberById(id) : null;
return m ? memberLabel(m) : '';
}
function docRowHtml(d, today) {
const cat = docCategory(d.category);
const dl = docDeadline(d, today);
const meta = [];
if (docGroupMode !== 'category') meta.push(`${cat.icon || ''} ${i18nT(cat.label)}`.trim());
const who = docMemberName(d.member);
if (who) meta.push(who);
const veh = docVehicleNames(d.id);
if (veh) meta.push(veh);
if (d.issuer) meta.push(d.issuer);
if (vtIsIso(d.date)) meta.push(vtFmt(d.date));
const chips = [];
if (dl) chips.push(`<span class="vt-chip ${dl.tone}">${escapeHtml(i18nT(dl.label))}</span>`);
if (d.amount > 0) chips.push(`<span class="text-[11px] text-ink/45">${escapeHtml(fmtEur(d.amount))}</span>`);
if (d.pending) chips.push(`<span class="vt-chip muted">${docUploadingKey === d.id ? tk('home.transferring') : (navigator.onLine ? tk('doc.waiting') : tk('home.willSubmitted'))}</span>`);
return `
    <button type="button" class="doc-row w-full flex items-center gap-3 rounded-2xl bg-white border border-ink/10 shadow-sm p-2.5 text-left transition${d.pending ? ' is-pending' : ''}" data-docopen="${escapeHtml(d.id)}">
      ${docThumbHtml(d)}
      <span class="flex-1 min-w-0">
        <span class="block text-sm font-medium truncate">${d.visible ? ('<span title="' + escapeHtml(tk('doc.notVisibleWholeFamily')) + '">🔒 </span>') : ''}${escapeHtml(d.title || tk('search.type.doc'))}</span>
        <span class="block text-[11px] text-ink/45 truncate">${escapeHtml(meta.join(' · ')) || '&nbsp;'}</span>
        ${chips.length ? `<span class="flex items-center gap-1.5 mt-1 flex-wrap">${chips.join('')}</span>` : ''}
      </span>
    </button>`;
}

function docFinRowsHtml(list) {
return list.map(fd => {
const t = finDocType(fd.type);
let ref = '';
if (/^vertrag:/.test(fd.reference)) { const c = vtContract(fd.reference.slice(8)); ref = c ? (tk('doc.contract') + ' ') + (c.name || '') : tk('contract.docType.doc'); }
else if (/^fahrzeug:/.test(fd.reference)) { const fv = docVehGet(fd.reference.slice(9)); ref = fv ? (tk('vehicle.vehicle2') + ' ') + docVehName(fv) : tk('search.type.vehicle'); }
else if (/^ausgabe:/.test(fd.reference)) { const e = expenses.find(x => x.id === fd.reference.slice(8)); ref = e ? (tk('doc.expense') + ' ') + (e.title || fmtEur(e.amount)) : tk('doc.receiptExpense'); }
const meta = [t.label, ref, vtFmt(fd.date)].filter(Boolean).join(' · ');
const icon = docIsImageName(fd.file) ? '🖼️' : t.icon;
return `
      <a class="fin-doc-link doc-row w-full flex items-center gap-3 rounded-2xl bg-white border border-ink/10 shadow-sm p-2.5 text-left transition" data-doc="${escapeHtml(fd.id)}" href="${escapeHtml(finDocUrl(fd))}" target="_blank" rel="noopener">
        <span class="doc-thumb">${escapeHtml(icon)}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(fd.name || fd.file || tk('search.type.doc'))}</span>
          <span class="block text-[11px] text-ink/45 truncate">${escapeHtml(meta)}</span>
        </span>
        <span class="shrink-0 text-ink/30 text-sm">↗</span>
      </a>`;
}).join('');
}


function docVehList() { return paCall('vehicles.list') || []; }
function docVehGet(id) { return id ? (paCall('vehicles.get', id) || null) : null; }
function docVehForDoc(docId) { return paCall('vehicles.forDoc', docId) || []; }
function docVehName(v) { return paCall('vehicles.name', v) || ''; }
function docVehIcon(v) { return paCall('vehicles.icon', v) || '🚗'; }
function docVehPlate(p) { return paCall('vehicles.plateText', p) || String(p || '').toUpperCase().trim(); }
function docVehArchived(v) { return !!paCall('vehicles.isArchived', v); }

function docVehicleNames(docId) {
if (isCurrentUserGuest()) return '';
return docVehForDoc(docId).map(v => docVehIcon(v) + ' ' + docVehName(v)).join(', ');
}
function docMatchesSearch(d, q) {
if (!q) return true;
const cat = docCategory(d.category);
const veh = isCurrentUserGuest() ? [] : docVehForDoc(d.id).flatMap(v => [docVehName(v), docVehPlate(v.plate), v.make, v.model]);
const hay = [d.title, d.issuer, d.note, i18nT(cat.label), docMemberName(d.member), vtFmt(d.date), ...veh, ...(d.files || []).map(docFileLabel)].join(' ').toLowerCase();
return q.split(/\s+/).filter(Boolean).every(w => hay.includes(w));
}
function renderDocFilters() {
const catSel = document.getElementById('docCategoryFilter');
const memSel = document.getElementById('docMemberFilter');
const cats = docCategories();
const finCount = (!isCurrentUserGuest() && typeof finDocs !== 'undefined') ? finDocs.length : 0;
if (docFilterCategory && docFilterCategory !== DOC_FIN_FILTER && !cats.some(c => c.id === docFilterCategory)) docFilterCategory = '';
catSel.innerHTML = ('<option value="">' + tk('household.allCategories') + '</option>')
+ cats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('')
+ (finCount ? `<option value="${DOC_FIN_FILTER}">${tk('doc.fromFinanceContractsReceipts')}</option>` : '');
catSel.value = docFilterCategory;
if (docFilterMember && docFilterMember !== '__familie' && !memberById(docFilterMember)) docFilterMember = '';
memSel.innerHTML = ('<option value="">' + tk('doc.allPeople') + '</option><option value="__familie">' + tk('doc.wholeFamily') + '</option>')
+ members.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('');
memSel.value = docFilterMember;
document.querySelectorAll('.doc-group-btn').forEach(b => b.classList.toggle('active', b.dataset.dgroup === docGroupMode));
document.getElementById('docDueToggle').classList.toggle('active', docOnlyDue);
const searchInp = document.getElementById('docSearchInput');
if (searchInp.value !== docSearch && document.activeElement !== searchInp) searchInp.value = docSearch;
}
function renderDocuments() {
const section = document.getElementById('documentsSection');
if (!section) return;
docsCacheReadOnce();
if (typeof loadFinDocs === 'function') loadFinDocs(); 
renderDocFilters();
const today = finTodayIso();
const listEl = document.getElementById('docList');
const emptyEl = document.getElementById('docEmpty');
const dueEl = document.getElementById('docDueBox');
const statusEl = document.getElementById('docStatusInfo');

const pendingCount = docOutbox.filter(o => o.family === finFamilyKey()).length;
let status = '';
if (docsError === 'missing') status = ('<p class="vt-info warn">' + tk('doc.hookMissing') + '</p>');
else if (pendingCount) status = `<p class="vt-info">${navigator.onLine ? '⏳' : '📴'} ${escapeHtml(tk(navigator.onLine ? 'doc.pendingOnline' : 'doc.pendingOffline', { n: pendingCount }))}</p>`;
else if (docsError === 'offline' && !docsLoaded && !docServer.length) status = ('<p class="vt-info">' + tk('doc.offlineDocumentsAppearSoon') + '</p>');
statusEl.innerHTML = status;
statusEl.classList.toggle('hidden', !status);
const all = docAll();
const q = docSearch.trim().toLowerCase();
const finOnly = docFilterCategory === DOC_FIN_FILTER;

const due = (!q && !docFilterCategory && !docFilterMember && !docOnlyDue) ? docDueList(today) : [];
dueEl.innerHTML = due.length ? `
    <div class="rounded-2xl border border-mustard/40 bg-mustard/10 p-4 mb-4">
      <div class="text-sm font-medium mb-2">${tk('doc.deadlinesGlance')}</div>
      <div class="flex flex-col gap-1.5">${due.slice(0, 5).map(x => `
        <button type="button" class="doc-due-row w-full flex items-center gap-3 rounded-xl bg-white/70 px-3 py-2 text-left" data-docopen="${escapeHtml(x.d.id)}">
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(x.d.title || tk('search.type.doc'))}</span>
            <span class="block text-xs text-ink/55 truncate">${escapeHtml(x.dl.long + ' ' + vtFmt(x.dl.date))}</span>
          </span>
          <span class="vt-chip ${x.dl.tone}">${escapeHtml(docInText(x.dl.days))}</span>
        </button>`).join('')}</div>
    </div>` : '';
let items = finOnly ? [] : all.filter(d =>
(!docFilterCategory || docCategory(d.category).id === docFilterCategory) &&
(!docFilterMember || (docFilterMember === '__familie' ? !memberById(d.member) : d.member === docFilterMember)) &&
(!docOnlyDue || (docDeadline(d, today) && docDeadline(d, today).days >= 0)) &&
docMatchesSearch(d, q));
const byTitle = (a, b) => String(a.title || '').localeCompare(String(b.title || ''), 'de', { sensitivity: 'base' });
const dateKey = d => (vtIsIso(d.date) ? d.date : String(d.created || '').slice(0, 10)) || '';
let groups = [];
if (docOnlyDue) {
items.sort((a, b) => docDeadline(a, today).days - docDeadline(b, today).days || byTitle(a, b));
groups = items.length ? [{ title: tk('doc.sortedDeadline'), icon: '⏰', items }] : [];
} else if (docGroupMode === 'alpha') {
const map = new Map();
items.slice().sort(byTitle).forEach(d => {
const letter = (d.title || '#').trim().charAt(0).toUpperCase().replace(/[\u00c4\u00d6\u00dc]/, m => ({ '\u00c4': 'A', '\u00d6': 'O', '\u00dc': 'U' })[m]) || '#';
const key = /[A-Z]/.test(letter) ? letter : '#';
if (!map.has(key)) map.set(key, []);
map.get(key).push(d);
});
groups = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ title: k, icon: '', items: v }));
} else if (docGroupMode === 'date') {
const map = new Map();
items.slice().sort((a, b) => dateKey(b).localeCompare(dateKey(a)) || byTitle(a, b)).forEach(d => {
const key = dateKey(d).slice(0, 4) || tk('doc.withoutDate');
if (!map.has(key)) map.set(key, []);
map.get(key).push(d);
});
groups = [...map.entries()].map(([k, v]) => ({ title: k, icon: '📅', items: v }));
} else {
groups = docCategories()
.map(c => ({ title: i18nT(c.label), icon: c.icon, items: items.filter(d => docCategory(d.category).id === c.id).sort((a, b) => dateKey(b).localeCompare(dateKey(a)) || byTitle(a, b)) }))
.filter(g => g.items.length);
}

let finList = [];
if (!isCurrentUserGuest() && typeof finDocs !== 'undefined' && (finOnly || (!docFilterCategory && !docFilterMember && !docOnlyDue))) {
finList = finDocs.filter(fd => !q || [fd.name, fd.file, finDocType(fd.type).label].join(' ').toLowerCase().includes(q));
if (!finOnly && !q) finList = []; 
}
const today2 = today;
let html = groups.map(g => `
    <div>
      <h3 class="text-xs uppercase tracking-wide text-ink/40 mb-2 flex items-center gap-1.5">${g.icon ? `<span class="text-sm">${escapeHtml(g.icon)}</span>` : ''}${escapeHtml(g.title)}<span class="text-ink/30 normal-case tracking-normal">· ${g.items.length}</span></h3>
      <div class="flex flex-col gap-1.5">${g.items.map(d => docRowHtml(d, today2)).join('')}</div>
    </div>`).join('');
if (finList.length) {
html += `
      <div>
        <h3 class="text-xs uppercase tracking-wide text-ink/40 mb-2 flex items-center gap-1.5"><span class="text-sm">💶</span>${tk('doc.fromFinance')}<span class="text-ink/30 normal-case tracking-normal">· ${finList.length}</span></h3>
        <div class="flex flex-col gap-1.5">${docFinRowsHtml(finList)}</div>
        <p class="text-[11px] text-ink/40 mt-1.5">${tk('doc.contractDocumentsReceiptsManaged')}</p>
      </div>`;
}
if (!html) {
listEl.innerHTML = '';
const filtered = !!(q || docFilterCategory || docFilterMember || docOnlyDue);
emptyEl.innerHTML = (all.length || filtered)
? ('<p class="text-sm text-ink/40 italic text-center py-6">' + tk('doc.noDocumentsSelection') + '</p>')
: `<div class="rounded-2xl bg-white border border-dashed border-ink/20 p-6 text-center">
          <div class="text-3xl mb-2">🗂️</div>
          <div class="font-head text-lg mb-1">${tk('doc.noDocumentsYet')}</div>
          <p class="text-xs text-ink/50 mb-4">${tk('doc.doctorsLettersReceiptsWarranty')}</p>
          <button type="button" id="docEmptyAddBtn" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${tk('doc.addFirstDocument')}</button>
        </div>`;
emptyEl.classList.remove('hidden');
const b = document.getElementById('docEmptyAddBtn');
if (b) b.addEventListener('click', () => openDocEditModal());
} else {
emptyEl.classList.add('hidden');
emptyEl.innerHTML = '';
listEl.innerHTML = html;
docHydrateMedia(listEl);
}
}
 
function openDocDetail(id) {
const d = docById(id);
if (!d) { finShowToast(tk('doc.documentNoLongerExists'), true); return; }
docDetailId = id;
docShareReady = null;
renderDocDetail();
document.getElementById('docDetailModal').classList.remove('hidden');
}
function closeDocDetail() {
document.getElementById('docDetailModal').classList.add('hidden');
docDetailId = null;
docShareReady = null;
}
function docTileHtml(docId, f, opts = {}) {
const del = opts.removable ? `<span class="doc-tile-del" role="button" aria-label="${escapeHtml(tk('common.remove'))}" data-docfiledel="${escapeHtml(opts.key)}">×</span>` : '';
const state = opts.state ? `<span class="doc-tile-state">${escapeHtml(opts.state)}</span>` : '';
if (f.kind === 'server') {
const isImg = docIsImageName(f.name);
const label = docFileLabel(f.name);
return `
      <button type="button" class="doc-tile${isImg ? '' : ' no-img'}" data-docfile="${escapeHtml(opts.key)}" title="${escapeHtml(label)}">
        ${isImg ? `<img data-docimg="${escapeHtml(docId)}|${escapeHtml(f.name)}|1" alt="" loading="lazy" />` : `<span class="doc-tile-icon">${docIsPdfName(f.name) ? '📄' : '📎'}</span><span class="doc-tile-ext">${escapeHtml(docExt(f.name))}</span>`}
        <span class="doc-tile-name">${escapeHtml(label)}</span>${state}${del}
      </button>`;
}
const isImg = /^image\//.test(f.type || '') || docIsImageName(f.name);
const url = isImg ? docBlobUrl(f) : '';
return `
    <button type="button" class="doc-tile${url ? '' : ' no-img'}" data-docfile="${escapeHtml(opts.key)}" title="${escapeHtml(f.name || '')}">
      ${url ? `<img src="${escapeHtml(url)}" alt="" />` : `<span class="doc-tile-icon">${/pdf/i.test(f.type || '') || docIsPdfName(f.name) ? '📄' : '📎'}</span><span class="doc-tile-ext">${escapeHtml(docExt(f.name))}</span>`}
      <span class="doc-tile-name">${escapeHtml(f.name || tk('contract.file'))}</span>${state}${del}
    </button>`;
}


function docOpenRenew(id) {
const d = docById(id);
if (!d || typeof fzOpenModal2 !== 'function') { if (d) openDocEditModal(id); return; }
const cat = docCategory(d.category);
fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">🔄 ${escapeHtml(d.title || tk('search.type.doc'))}</h3>
    <div class="text-xs text-ink/50 mb-3">${escapeHtml(i18nT(cat.label))}${d.valid_until ? ' · ' + escapeHtml(tk('qdone.docOld', { date: vtFmt(d.valid_until) })) : ''}</div>
    ${fzIn('docqDate', tk('qdone.docNewDate'), '', { type: 'date' })}
    ${fzIn('docqNote', tk('fin.csv.note'), '', { ph: tk('qdone.docNotePh'), max: 200 })}
    <p class="text-[11px] text-ink/45 -mt-1 mb-2">${escapeHtml(tk('qdone.docHint'))}</p>
    <p id="docqError" class="hidden text-xs text-red-500 mt-2"></p>
    <div class="flex items-center gap-2 mt-3">
      <div class="flex-1"></div>
      <button type="button" id="docqCancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${tk('common.cancel')}</button>
      <button type="button" id="docqSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90">${escapeHtml(tk('common.save'))}</button>
    </div>`, () => {
document.getElementById('docqCancel').addEventListener('click', () => { fzCloseModal2(); openDocDetail(id); });
document.getElementById('docqSave').addEventListener('click', async () => {
const date = fzVal('docqDate');
if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || date <= finTodayIso()) { fzShowErr('docqError', tk('qdone.docNeedFuture')); return; }
const note = fzVal('docqNote').slice(0, 200);
const fields = { valid_until: date };
if (note) fields.note = [d.note || '', note].filter(Boolean).join('\n').slice(0, 2000);
fzCloseModal2();
await docEnqueueSave(id, false, fields, [], [], []);
renderDocuments();
docFlush();
finShowToast(tk('qdone.docRenewed', { date: vtFmt(date) }));
openDocDetail(id);
});
});
}
function renderDocDetail() {
const body = document.getElementById('docDetailBody');
const d = docById(docDetailId);
if (!body) return;
if (!d) { closeDocDetail(); return; }
const today = finTodayIso();
const cat = docCategory(d.category);
const dl = docDeadline(d, today);
const who = docMemberName(d.member);
const sub = [i18nT(cat.label), who ? tk('doc.forWho', { name: who }) : tk('doc.wholeFamily2'), vtIsIso(d.date) ? vtFmt(d.date) : ''].filter(Boolean).join(' · ');
const files = [
...(d.files || []).map((name, i) => ({ kind: 'server', name, key: 's' + i })),
...(d.pendingFiles || []).map((f, i) => ({ kind: 'pending', ...f, key: 'p' + i })),
];
const tiles = files.map(f => docTileHtml(d.id, f, { key: f.key, state: f.kind === 'pending' ? (docUploadingKey === d.id ? '⏳' : '📴') : '' })).join('');
const rows = [];
if (d.issuer) rows.push([DOC_ISSUER_HINTS[cat.id] ? DOC_ISSUER_HINTS[cat.id][0] : tk('pdf.field.issuer'), d.issuer]);
if (vtIsIso(d.purchase_date)) rows.push([tk('pdf.field.purchaseDate'), vtFmt(d.purchase_date)]);
if (d.amount > 0) rows.push([tk('lists.item.price'), fmtEur(d.amount)]);
DOC_DEADLINES.forEach(x => {
if (!vtIsIso(d[x.field])) return;
const n = docDaysBetween(today, d[x.field]);
rows.push([x.long, vtFmt(d[x.field]) + (n >= 0 ? ` (${docInText(n)})` : ' (' + tk('doc.expiredLower') + ')')]);
});
if (DOC_DEADLINES.some(x => vtIsIso(d[x.field]))) rows.push([tk('doc.reminder'), d.remind > 0 ? tk('doc.daysBeforePushN', { n: d.remind }) : tk('doc.off')]);
const size = vtFileSize(d.size);
const dateCount = files.length;
rows.push([tk('doc.files'), `${dateCount} ${dateCount === 1 ? tk('contract.file') : tk('doc.files')}${size ? ' · ' + size : ''}`]);
let hint = '';
if (dl && (d.statutory_warranty_until || d.warranty_until) && vtIsIso(d.purchase_date) && dl.days >= 0) {
const sinceBuy = docDaysBetween(d.purchase_date, today);
hint = sinceBuy <= 365
? ('<p class="vt-info mt-3">' + tk('doc.foundDefectFirstYear') + '</p>')
: ('<p class="vt-info mt-3">' + tk('doc.foundDefectStatutoryWarranty') + '</p>');
}

const vlinks = isCurrentUserGuest() ? [] : docVehForDoc(d.id);
const vehHtml = vlinks.length ? `
    <h4 class="vt-detail-h">${tk('contract.vehicle')}</h4>
    <div class="flex flex-col gap-1.5">${vlinks.map(v => `
      <button type="button" class="fin-doc-row flex items-center gap-2.5 rounded-xl border border-ink/10 px-2.5 py-2 text-left w-full" data-docveh="${escapeHtml(v.id)}">
        <span class="text-xl leading-none shrink-0">${escapeHtml(docVehIcon(v))}</span>
        <span class="min-w-0 flex-1"><span class="block text-sm font-medium truncate">${escapeHtml(docVehName(v))}</span><span class="block text-[11px] text-ink/45 truncate">${escapeHtml([v.plate ? docVehPlate(v.plate) : '', docVehArchived(v) ? tk('doc.archived') : '', tk('doc.openVehicle')].filter(Boolean).join(' · '))}</span></span>
        <span class="shrink-0 text-ink/30 text-sm">›</span>
      </button>`).join('')}</div>` : '';
const canShare = !!(navigator.share && d.files && d.files.length && !d.pending);
const shareLabel = docShareReady && docShareReady.id === d.id ? tk('doc.shareNow') : tk('doc.share');
body.innerHTML = `
    <div class="flex items-start gap-3 mb-3 pr-6">
      <span class="shrink-0 w-12 h-12 rounded-full grid place-items-center text-2xl bg-pine/10">${escapeHtml(cat.icon || '📄')}</span>
      <div class="flex-1 min-w-0">
        <h3 class="font-head text-lg leading-tight">${escapeHtml(d.title || tk('search.type.doc'))}</h3>
        <div class="text-xs text-ink/50 truncate">${escapeHtml(sub)}</div>
        ${d.visible ? `<div class="text-[11px] text-ink/50 mt-0.5">🔒 ${escapeHtml(docVisLabel(d.visible))}</div>` : ''}
        ${d.fund ? `<div class="text-[11px] text-ink/50 mt-0.5">${tk('doc.fund', { fund: escapeHtml(docFundName(d.fund)) })}</div>` : ''}
      </div>
    </div>
    ${dl ? `<div class="vt-status-box ${dl.tone === 'ok' ? '' : dl.tone} mb-3"><div class="text-sm font-semibold">${escapeHtml(i18nT(dl.label))}</div><div class="text-xs opacity-80">${escapeHtml(dl.tone === 'ok' ? (dl.field === 'valid_until' ? tk('doc.dl.expiresLower', { when: docInText(dl.days) }) : tk('doc.dl.endsLower', { when: docInText(dl.days) })) : dl.long + ' ' + vtFmt(dl.date))}</div>${dl.field === 'valid_until' && dl.tone !== 'ok' ? `<button type="button" id="docRenewBtn" class="mt-2 px-3 py-1.5 rounded-lg bg-white/80 border border-ink/15 text-xs font-medium hover:border-pine">🔄 ${escapeHtml(tk('qdone.docRenew'))}</button>` : ''}</div>` : ''}
    ${d.pending ? `<p class="vt-info mb-3">${navigator.onLine ? tk('doc.beingTransferredNas') : tk('doc.notNasYetWill')}</p>` : ''}
    <div class="doc-file-grid mb-1">${tiles}</div>
    ${files.length ? '' : ('<p class="text-xs text-ink/45 italic">' + tk('doc.noFiles') + '</p>')}
    <h4 class="vt-detail-h">${tk('doc.details')}</h4>
    <div>${rows.map(r => `<div class="vt-row"><span>${escapeHtml(r[0])}</span><span>${escapeHtml(r[1])}</span></div>`).join('')}</div>
    ${vehHtml}
    ${d.note ? `<h4 class="vt-detail-h">${tk('contract.note')}</h4><div class="doc-note">${escapeHtml(d.note)}</div>` : ''}
    ${hint}
    <div class="flex items-center gap-2 mt-5">
      ${canShare ? `<button type="button" id="docShareBtn" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">${shareLabel}</button>` : ''}
      ${(typeof paCanShare === 'function' && paCanShare() && !d.pending) ? `<button type="button" id="docChatBtn" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">💬 ${escapeHtml(tk('chat.discuss'))}</button>` : ''}
      <div class="flex-1"></div>
      <button type="button" id="docDetailEditBtn" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${tk('home.edit')}</button>
    </div>`;
docHydrateMedia(body);
body.querySelectorAll('[data-docfile]').forEach(b => b.addEventListener('click', () => {
const f = files.find(x => x.key === b.dataset.docfile);
if (f) docOpenFile(d, f, files);
}));
document.getElementById('docDetailEditBtn').addEventListener('click', () => { const id = d.id; closeDocDetail(); openDocEditModal(id); });
const renew = document.getElementById('docRenewBtn');
if (renew) renew.addEventListener('click', () => { const id = d.id; closeDocDetail(); docOpenRenew(id); });
body.querySelectorAll('[data-docveh]').forEach(b => b.addEventListener('click', () => { const vid = b.dataset.docveh; closeDocDetail(); paCall('vehicles.open', vid); }));
const shareBtn = document.getElementById('docShareBtn');
if (shareBtn) shareBtn.addEventListener('click', () => docShare(d, shareBtn));
const docChatBtn = document.getElementById('docChatBtn');
if (docChatBtn) docChatBtn.addEventListener('click', () => paShare({ k: 'doc', id: d.id, ti: d.title || tk('search.type.doc') }, closeDocDetail));
}

async function docOpenFile(d, f, files) {
if (f.kind !== 'server') {
const url = docBlobUrl(f);
if (url) openFileViewer(url, { name: f.name, pdf: f.blob ? /pdf/i.test(f.blob.type || '') || docIsPdfName(f.name) : undefined });
return;
}
const images = files.filter(x => x.kind === 'server' && docIsImageName(x.name)).map(x => x.name);
if (docIsImageName(f.name)) { openDocViewer(d, images, images.indexOf(f.name)); return; }
docOpenOriginal(d.id, f.name);
}
async function docOpenOriginal(docId, name) {
const ready = (finDocToken && Date.now() - finDocTokenAt < 100 * 1000) ? Promise.resolve() : ensureFinDocToken(true);
openFileViewer(ready.then(() => docFileUrl(docId, name, false)), { name });
}


async function docShare(d, btn) {
if (docShareReady && docShareReady.id === d.id) {
const files = docShareReady.files;
try {
if (navigator.canShare && !navigator.canShare({ files })) throw new Error(tk('doc.notShareable'));
await navigator.share({ files, title: d.title || tk('search.type.doc') });
} catch (err) {
if (err && err.name === 'AbortError') return;
finShowToast(tk('doc.sharingNotSupportedDevice'), true);
}
return;
}
btn.disabled = true;
btn.textContent = tk('doc.loading');
try {
await ensureFinDocToken(true);
const files = [];
for (const name of (d.files || []).slice(0, 10)) {
const res = await fetch(docFileUrl(d.id, name, false));
if (!res.ok) throw new Error('HTTP ' + res.status);
const blob = await res.blob();
files.push(new File([blob], docFileLabel(name), { type: blob.type || (docIsPdfName(name) ? 'application/pdf' : 'image/jpeg') }));
}
docShareReady = { id: d.id, files };
btn.textContent = tk('doc.shareNow');
} catch (err) {
btn.textContent = tk('doc.share');
finShowToast(tk('doc.filesCouldNotLoaded'), true);
} finally {
btn.disabled = false;
}
}
 


let fileViewerSeq = 0;
async function openFileViewer(src, opts = {}) {
const box = document.getElementById('fileViewer');
const stage = document.getElementById('fileViewerStage');
const seq = ++fileViewerSeq;
const msg = (t) => { const el = document.createElement('div'); el.className = 'file-viewer-msg'; el.textContent = t; stage.replaceChildren(el); };
stage.classList.remove('img-mode');
msg(tk('doc.loading2'));
box.classList.remove('hidden');
stage.scrollTop = 0;
let url = null;
try { url = await src; } catch (e) { url = null; }
if (seq !== fileViewerSeq) return;
if (!url) { msg(tk('doc.fileCouldNotLoaded')); return; }
const isPdf = opts.pdf != null ? !!opts.pdf : docIsPdfName(opts.name || String(url).split('?')[0]);
if (!isPdf) {
stage.classList.add('img-mode');
const img = new Image();
img.alt = '';
img.onerror = () => { if (seq === fileViewerSeq) msg(tk('doc.imageCouldNotLoaded')); };
img.src = url;
stage.replaceChildren(img);
return;
}
try {
const lib = await finLoadPdfJs();
const res = await fetch(url);
if (!res.ok) throw new Error('HTTP ' + res.status);
const buf = await res.arrayBuffer();
if (seq !== fileViewerSeq) return;
const pdf = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
stage.replaceChildren();
const cssWidth = Math.max(240, Math.min(stage.clientWidth - 16, 1000));
const dpr = Math.min(window.devicePixelRatio || 1, 2);
for (let i = 1; i <= pdf.numPages; i++) {
if (seq !== fileViewerSeq) { pdf.destroy && pdf.destroy(); return; }
const page = await pdf.getPage(i);
const vp = page.getViewport({ scale: cssWidth / page.getViewport({ scale: 1 }).width * dpr });
const c = document.createElement('canvas');
c.width = Math.floor(vp.width);
c.height = Math.floor(vp.height);
c.style.width = Math.floor(vp.width / dpr) + 'px';
stage.appendChild(c);
await page.render({ canvasContext: c.getContext('2d'), viewport: vp }).promise;
}
} catch (err) {
if (seq !== fileViewerSeq) return;
const f = document.createElement('iframe');
f.title = 'PDF';
f.src = url;
stage.replaceChildren(f);
}
}
function closeFileViewer() {
fileViewerSeq++;
document.getElementById('fileViewer').classList.add('hidden');
document.getElementById('fileViewerStage').replaceChildren();
}
function fileViewerOpen() { return !document.getElementById('fileViewer').classList.contains('hidden'); }
 
function openDocViewer(d, names, index) {
if (!names.length) return;
docViewerState = { docId: d.id, title: d.title || tk('search.type.doc'), names, index: Math.max(0, index) };
document.getElementById('docViewer').classList.remove('hidden');
renderDocViewer();
}
function closeDocViewer() {
document.getElementById('docViewer').classList.add('hidden');
document.getElementById('docViewerImg').removeAttribute('src');
docViewerState = null;
}
async function renderDocViewer() {
const s = docViewerState;
if (!s) return;
const img = document.getElementById('docViewerImg');
const n = s.names.length;
document.getElementById('docViewerTitle').textContent = s.title;
document.getElementById('docViewerCount').textContent = n > 1 ? `${tk('doc.pageSwipeTurnPages', { v: s.index + 1, n })}` : docFileLabel(s.names[s.index]);
document.getElementById('docViewerPrev').classList.toggle('hidden', n < 2);
document.getElementById('docViewerNext').classList.toggle('hidden', n < 2);
if (!finDocToken || Date.now() - finDocTokenAt > 100 * 1000) await ensureFinDocToken(true);
if (docViewerState !== s) return;
img.onerror = () => { if (!img.dataset.retried) { img.dataset.retried = '1'; ensureFinDocToken(true).then(() => { img.src = docFileUrl(s.docId, s.names[s.index], false); }); } };
img.dataset.retried = '';
img.src = docFileUrl(s.docId, s.names[s.index], false);
}
function docViewerStep(dir) {
const s = docViewerState;
if (!s || s.names.length < 2) return;
s.index = (s.index + dir + s.names.length) % s.names.length;
renderDocViewer();
}
 
function docVal(id) { return document.getElementById(id).value; }

function openDocEditModal(id = null, opts = {}) {
if (isCurrentUserGuest()) return;
const d = id ? docById(id) : null;
const pre = !d && opts && opts.preset ? docNew(opts.preset) : null; 
docEditId = d ? d.id : null;
const catId = d ? docCategory(d.category).id
: pre ? docCategory(pre.catId).id
: ((docFilterCategory && docFilterCategory !== DOC_FIN_FILTER) ? docFilterCategory : (docCategories()[0] || { id: 'other' }).id);
const vehIds = d ? docVehForDoc(d.id).map(v => v.id) : (pre ? (pre.vehicles || []).filter(x => docVehGet(x)) : []);
docDraft = {
isNew: !d,
catId,
files: d ? [
...(d.files || []).map(name => ({ kind: 'server', name })),
...(d.pendingFiles || []).map(f => ({ kind: 'pending', ...f })),
] : [],
removed: [],
removedPending: [],
filesChanged: false,
lawTouched: !!(d && d.statutory_warranty_until) || !!(pre && pre.lawFixed),
catTouched: !!d || !!pre,
dateTouched: !!d,
pdfRead: false,
autoTitle: '',
vehicles: vehIds,
vehStart: vehIds.slice().sort().join(','),
vehTouched: !!d || !!pre,
vehicleDocType: pre ? (pre.docType || pre.typ || '') : '', 
fzTitle: pre ? pre.title : '',
buyFields: !!(pre && pre.buy),
autoBuy: pre ? (pre.purchase_date || '') : '',
autoExpiry: pre ? (pre.valid_until || '') : '',
hsRef: pre && pre.hsRef ? String(pre.hsRef) : '', 
};
const preVeh = pre && vehIds.length ? docVehGet(vehIds[0]) : null;
document.getElementById('docPdfInfo').classList.add('hidden');
document.getElementById('docEditTitle').textContent = d ? tk('doc.editDocument') : (preVeh ? (tk('home.newDocument') + ' ') + docVehName(preVeh) : tk('doc.newDocument'));
document.getElementById('docTitleInput').value = d ? d.title : (pre ? pre.title : '');
const memSel = document.getElementById('docMemberSelect');
memSel.innerHTML = ('<option value="">' + tk('doc.wholeFamily3') + '</option>') + members.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('');
memSel.value = d && memberById(d.member) ? d.member
: (pre ? (memberById(pre.member) ? pre.member : '') : ((docFilterMember && docFilterMember !== '__familie' && memberById(docFilterMember)) ? docFilterMember : ''));
document.getElementById('docDateInput').value = d ? (d.date || '') : (pre && vtIsIso(pre.date) ? pre.date : finTodayIso());
document.getElementById('docIssuerInput').value = d ? d.issuer : (pre ? pre.issuer : '');
document.getElementById('docBuyDateInput').value = d ? (d.purchase_date || '') : (pre ? pre.purchase_date : '');
document.getElementById('docPriceInput').value = d && d.amount > 0 ? euroInputValue(d.amount) : (pre && pre.amount > 0 ? euroInputValue(pre.amount) : '');
document.getElementById('docWarrantyLawInput').value = d ? (d.statutory_warranty_until || '') : (pre ? pre.statutory_warranty_until : '');

let gSel = '';
if (d && vtIsIso(d.warranty_until)) {
gSel = 'x';
if (vtIsIso(d.purchase_date)) {
const y = ['1', '2', '3', '5', '10'].find(n => vtAddMonths(d.purchase_date, Number(n) * 12, false) === d.warranty_until);
if (y) gSel = y;
}
}
document.getElementById('docGuaranteeSelect').value = gSel;
document.getElementById('docGuaranteeDateInput').value = d && gSel === 'x' ? d.warranty_until : '';
document.getElementById('docExpiryInput').value = d ? (d.valid_until || '') : (pre ? pre.valid_until : '');
const remind = d ? (DOC_REMIND_DAYS.includes(Number(d.remind)) ? String(d.remind) : '0')
: pre ? (DOC_REMIND_DAYS.includes(Number(pre.remind)) ? String(pre.remind) : '0') : '30';
document.getElementById('docRemindSelect').value = remind;
document.getElementById('docNoteInput').value = d ? d.note : (pre ? pre.note : '');
document.getElementById('docEditError').classList.add('hidden');
document.getElementById('deleteDocBtn').classList.toggle('hidden', !d);
document.getElementById('saveDocBtn').textContent = d ? tk('common.save') : tk('doc.file');
const cat = docCategory(catId);
document.getElementById('docBuyBlock').open = cat.fields === 'purchase' || !!(d && (d.purchase_date || d.amount > 0 || d.statutory_warranty_until || d.warranty_until)) || !!(pre && pre.buy);
document.getElementById('docExpiryBlock').open = (cat.fields === 'expiry' && !(pre && pre.buy)) || !!(d && d.valid_until) || !!(pre && pre.valid_until);
docVisInit(d ? (d.visible || '') : (pre && pre.visible ? pre.visible : ''));
docFundInit(d ? (d.fund || '') : (pre && pre.fund ? pre.fund : ''));
renderDocCategoryPicker();
renderDocVehiclePicker();
renderDocEditFiles();
updateDocEditUi();
document.getElementById('docEditModal').classList.remove('hidden');
armModalSnapshot('docEditModal');
}
function closeDocEditModal() {
document.getElementById('docEditModal').classList.add('hidden');
docEditId = null;
docDraft = null;
docReleaseBlobUrls();
}
function docVehiclesChanged() {
return !!docDraft && docDraft.vehicles.slice().sort().join(',') !== docDraft.vehStart;
}
function attemptCloseDocEdit() {
if (docDraft && (docDraft.filesChanged || docVehiclesChanged()) && !isModalDirty('docEditModal')) {
if (!confirm(tk('doc.reallyCancelEntriesWill'))) return;
closeDocEditModal();
return;
}
attemptCloseModal('docEditModal', closeDocEditModal);
}
function renderDocCategoryPicker() {
const wrap = document.getElementById('docCategoryPicker');
wrap.innerHTML = docCategories().map(c => `
    <button type="button" class="pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${c.id === docDraft.catId ? 'active' : ''}" data-id="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</button>`).join('');
wrap.querySelectorAll('.pantry-chip').forEach(b => b.addEventListener('click', () => {
docDraft.catId = b.dataset.id;
docDraft.catTouched = true;
wrap.querySelectorAll('.pantry-chip').forEach(x => x.classList.toggle('active', x === b));
const cat = docCategory(docDraft.catId);
if (cat.fields === 'purchase') document.getElementById('docBuyBlock').open = true;
if (cat.fields === 'expiry') document.getElementById('docExpiryBlock').open = true;
docSuggestVehicle();
updateDocEditUi();
}));
}

function docSuggestVehicle() {
if (!docDraft || docDraft.vehTouched || docDraft.vehicles.length || docDraft.catId !== 'vehicles') return;
const act = docVehList().filter(v => !docVehArchived(v));
if (act.length !== 1) return;
docDraft.vehicles = [act[0].id];
renderDocVehiclePicker();
}

function renderDocVehiclePicker() {
const wrap = document.getElementById('docVehicleWrap');
const box = document.getElementById('docVehiclePicker');
const info = document.getElementById('docVehicleInfo');
if (!wrap || !docDraft) return;
const list = (finance && !isCurrentUserGuest()) ? docVehList().filter(v => !docVehArchived(v) || docDraft.vehicles.includes(v.id)) : [];
wrap.classList.toggle('hidden', !list.length);
if (!list.length) { box.innerHTML = ''; return; }
box.innerHTML = list.map(v => `
    <button type="button" class="pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${docDraft.vehicles.includes(v.id) ? 'active' : ''}" data-veh="${escapeHtml(v.id)}">${escapeHtml(docVehIcon(v) + ' ' + docVehName(v) + (v.plate ? ' · ' + docVehPlate(v.plate) : '') + (docVehArchived(v) ? ' (' + tk('doc.archived') + ')' : ''))}</button>`).join('');
box.querySelectorAll('[data-veh]').forEach(b => b.addEventListener('click', () => {
const vid = b.dataset.veh;
docDraft.vehTouched = true;
docDraft.vehicles = docDraft.vehicles.includes(vid) ? docDraft.vehicles.filter(x => x !== vid) : [...docDraft.vehicles, vid];
renderDocVehiclePicker();
}));
info.textContent = docDraft.vehicles.length
? tk('doc.additionallyAppearsVehicleAssignment')
: tk('doc.optionalAssignVehicleDocument');
}
function renderDocEditFiles() {
const wrap = document.getElementById('docEditFiles');
const docId = docEditId || '';
wrap.innerHTML = docDraft.files.map((f, i) => docTileHtml(docId, f, { key: String(i), removable: true, state: f.kind === 'server' ? '' : (f.kind === 'pending' ? '📴' : tk('bell.new')) })).join('');
docHydrateMedia(wrap);
wrap.querySelectorAll('[data-docfiledel]').forEach(x => x.addEventListener('click', (ev) => {
ev.stopPropagation();
const i = Number(x.dataset.docfiledel);
const f = docDraft.files[i];
if (!f) return;
if (f.kind === 'server') docDraft.removed.push(f.name);
else if (f.kind === 'pending') docDraft.removedPending.push(f.id);
docDraft.files.splice(i, 1);
docDraft.filesChanged = true;
renderDocEditFiles();
}));
wrap.querySelectorAll('[data-docfile]').forEach(b => b.addEventListener('click', () => {
const f = docDraft.files[Number(b.dataset.docfile)];
if (!f) return;
if (f.kind === 'server' && docEditId) docOpenOriginal(docEditId, f.name);
else { const url = docBlobUrl(f); if (url) openFileViewer(url, { name: f.name, pdf: f.blob ? /pdf/i.test(f.blob.type || '') || docIsPdfName(f.name) : undefined }); }
}));
}
function docPickFiles(camera) {
if (!docDraft) return;
const inp = document.getElementById(camera ? 'docCameraInput' : 'docFileInput');
inp.value = '';
inp.click();
}
async function onDocFilesChosen(e) {
const files = Array.from(e.target.files || []);
e.target.value = '';
if (!docDraft || !files.length) return;
const errEl = document.getElementById('docEditError');
errEl.classList.add('hidden');
const room = DOC_MAX_FILES - docDraft.files.length;
if (room <= 0) { errEl.textContent = `${tk('doc.mostFilesPerDocument', { dOC_MAX_FILES: DOC_MAX_FILES })}`; errEl.classList.remove('hidden'); return; }
const btns = ['docAddCameraBtn', 'docAddFileBtn'].map(id => document.getElementById(id));
btns.forEach(b => { b.disabled = true; });
const errors = [];
try {
for (const file of files.slice(0, room)) {
let blob = file;
let name = file.name || ('foto-' + finTodayIso() + '.jpg');
const small = await finCompressDocImage(file).catch(() => null);
if (small) { blob = small; name = name.replace(/\.[^.]+$/, '') + '.jpg'; }
if (blob.size > DOC_MAX_BYTES) { errors.push(`${tk('doc.tooLargeMax25', { name: file.name })}`); continue; }
docDraft.files.push({ kind: 'new', id: 'f' + newRecordId(), blob, name: finSafeFileName(name), size: blob.size || 0, type: blob.type || file.type || '' });
docDraft.filesChanged = true;
}
} finally {
btns.forEach(b => { b.disabled = false; });
}
if (files.length > room) errors.push(tk('doc.onlyNMoreFiles', { n: room, max: DOC_MAX_FILES }));
if (errors.length) { errEl.textContent = errors[0]; errEl.classList.remove('hidden'); }

const titleInp = document.getElementById('docTitleInput');
if (!titleInp.value.trim()) {
const first = files[0] && files[0].name ? files[0].name.replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim() : '';
if (first && !/^(image|img|photo|foto|scan|dsc|pxl)[\s_-]?\d*$/i.test(first) && !/^[0-9a-f-]{16,}$/i.test(first)) { titleInp.value = first.slice(0, 200); docDraft.autoTitle = titleInp.value; }
}
renderDocEditFiles();

const pdf = files.slice(0, room).find(pinnIsPdfFile);
if (pdf && !docDraft.pdfRead && pdf.size <= DOC_MAX_BYTES) { docDraft.pdfRead = true; docAutofillFromPdf(pdf); }
}
function docGuaranteeDate() {
const sel = docVal('docGuaranteeSelect');
if (!sel) return '';
if (sel === 'x') return vtIsIso(docVal('docGuaranteeDateInput')) ? docVal('docGuaranteeDateInput') : '';
const base = vtIsIso(docVal('docBuyDateInput')) ? docVal('docBuyDateInput') : '';
return base ? vtAddMonths(base, Number(sel) * 12, false) : '';
}
function updateDocEditUi() {
if (!docDraft) return;
const cat = docCategory(docDraft.catId);
const hint = DOC_ISSUER_HINTS[cat.id] || [tk('pdf.field.issuer'), tk('doc.optionalEGPractice')];
document.getElementById('docIssuerLabel').textContent = hint[0];
document.getElementById('docIssuerInput').placeholder = hint[1];
const sel = docVal('docGuaranteeSelect');
document.getElementById('docGuaranteeDateWrap').classList.toggle('hidden', sel !== 'x');

const today = finTodayIso();
const buy = docVal('docBuyDateInput');
const law = docVal('docWarrantyLawInput');
const gar = docGuaranteeDate();
const info = document.getElementById('docBuyInfo');
const parts = [];
if (vtIsIso(law)) {
const n = docDaysBetween(today, law);
parts.push(n >= 0 ? `${tk('doc.warrantyStillUntil', { vtFmt: vtFmt(law), docInText: docInText(n) })}` : `${tk('doc.warrantyExpiredSince', { vtFmt: vtFmt(law) })}`);
}
if (sel && sel !== 'x' && !vtIsIso(buy)) parts.push(tk('doc.manufacturersWarrantyPleaseEnter'));
else if (vtIsIso(gar)) {
const n = docDaysBetween(today, gar);
parts.push(n >= 0 ? `${tk('doc.manufacturersWarrantyUntil', { vtFmt: vtFmt(gar), docInText: docInText(n) })}` : `${tk('doc.manufacturersWarrantyExpiredSince', { vtFmt: vtFmt(gar) })}`);
}
if (vtIsIso(buy)) {
parts.push(tk('doc.statutoryWarranty2Years'));
} else if (!parts.length) {
parts.push(tk('doc.purchaseDatePinnAutomatically'));
}
info.textContent = parts.join(' ');
info.classList.toggle('warn', sel && sel !== 'x' && !vtIsIso(buy));

const hasDate = vtIsIso(docVal('docExpiryInput')) || vtIsIso(law) || vtIsIso(gar);
const rem = Number(docVal('docRemindSelect')) || 0;
const remInfo = document.getElementById('docRemindInfo');
if (!hasDate) remInfo.textContent = tk('doc.appliesSoonExpiryDate');
else if (!rem) remInfo.textContent = tk('doc.noPushReminder');
else {
const m = memberById(docVal('docMemberSelect'));
remInfo.textContent = m && !vtIsChildMember(m) ? tk('doc.remindsPerson', { name: memberLabelRaw(m), n: rem }) : tk('doc.remindsAdults', { n: rem });
}
}
function onDocBuyDateChanged() {
const buy = docVal('docBuyDateInput');
if (vtIsIso(buy) && !docDraft.lawTouched) document.getElementById('docWarrantyLawInput').value = vtAddMonths(buy, 24, false);
updateDocEditUi();
}
async function saveDocFromModal() {
if (!docDraft) return;
const errEl = document.getElementById('docEditError');
const showErr = (t) => { errEl.textContent = t; errEl.classList.remove('hidden'); };
errEl.classList.add('hidden');
if (!docDraft.files.length) { showErr(tk('doc.pleaseAddLeastOne')); return; }
const sel = docVal('docGuaranteeSelect');
if (sel && sel !== 'x' && !vtIsIso(docVal('docBuyDateInput'))) { document.getElementById('docBuyBlock').open = true; showErr(tk('doc.manufacturersWarrantyPleaseEnter')); return; }
const priceRaw = docVal('docPriceInput').trim();
const price = priceRaw ? parseEuro(priceRaw) : 0;
if (priceRaw && (!isFinite(price) || price < 0)) { document.getElementById('docBuyBlock').open = true; showErr(tk('vehicle.pleaseEnterValidPrice')); return; }
const cat = docCategory(docDraft.catId);
let title = docVal('docTitleInput').replace(/\s+/g, ' ').trim().slice(0, 200);
const date = vtIsIso(docVal('docDateInput')) ? docVal('docDateInput') : '';
if (!title) title = date ? tk('doc.titleDated', { cat: i18nT(cat.label), date: vtFmt(date) }) : i18nT(cat.label);
const fields = {
title: title,
category: cat.id,
member: docVal('docMemberSelect') || '',
date: date,
issuer: docVal('docIssuerInput').replace(/\s+/g, ' ').trim().slice(0, 200),
amount: price > 0 ? price : 0,
purchase_date: vtIsIso(docVal('docBuyDateInput')) ? docVal('docBuyDateInput') : '',
statutory_warranty_until: vtIsIso(docVal('docWarrantyLawInput')) ? docVal('docWarrantyLawInput') : '',
warranty_until: docGuaranteeDate(),
valid_until: vtIsIso(docVal('docExpiryInput')) ? docVal('docExpiryInput') : '',
remind: Number(docVal('docRemindSelect')) || 0,
note: docVal('docNoteInput').trim().slice(0, 4000),
visible: docVisValue(),
fund: docFundValue(),
};
const isNew = docDraft.isNew;
const id = isNew ? newRecordId() : docEditId;
const existing = isNew ? null : docById(id);

const changed = {};
Object.keys(fields).forEach(k => { if (!existing || String(existing[k] ?? '') !== String(fields[k] ?? '')) changed[k] = fields[k]; });
const addFiles = docDraft.files.filter(f => f.kind === 'new').map(({ id: fid, blob, name, size, type }) => ({ id: fid, blob, name, size, type }));
const btn = document.getElementById('saveDocBtn');
btn.disabled = true;
try {
if (isNew || Object.keys(changed).length || addFiles.length || docDraft.removed.length || docDraft.removedPending.length) {
await docEnqueueSave(id, isNew, isNew ? fields : changed, addFiles, docDraft.removed, docDraft.removedPending);
}
} finally {
btn.disabled = false;
}

const vehIds = docDraft.vehicles.filter(x => docVehGet(x));
const fzType = docDraft.vehicleDocType;
const docHsRef = docDraft.hsRef;
let fzNotes = [];
let fzChanged = false;
if (finance) {
fzChanged = !!paCall('vehicles.setDocVehicles', id, vehIds);
if (fzType && vehIds.length) fzNotes = paCall('vehicles.applyDoc', vehIds[0], fzType, docWithFormer({ ...fields })) || [];
if (fzChanged || fzNotes.length) paCall('vehicles.afterChange');


if (docDraft.hsRef && paCall('house.linkDoc', docDraft.hsRef, id)) paCall('house.afterChange');
}
if (isNew) { docFilterCategory = (docFilterCategory && docFilterCategory !== cat.id) ? '' : docFilterCategory; docOnlyDue = false; }
closeDocEditModal();
renderDocuments();
const extra = fzNotes.length ? ' ' + tk('doc.vehicleUpdated', { notes: fzNotes.join(', ') }) : '';
if (!navigator.onLine) finShowToast(tk('doc.savedOffline') + extra);
else if (isNew && fzType) finShowToast(tk('doc.filedVehicle', { label: i18nT(cat.label) }) + extra);
else if (isNew && docHsRef) finShowToast(`${tk('doc.filedUnderDocumentsHome', { label: i18nT(cat.label) })}`);
else finShowToast((isNew ? tk('doc.documentFiled') : tk('doc.documentSaved')) + extra);
docFlush();
}
async function deleteDocFromModal() {
const d = docById(docEditId);
if (!d) return;
undoBegin(d.title || tk('search.type.doc'));
await docEnqueueDelete(d);
if (finance && paCall('vehicles.setDocVehicles', d.id, [])) paCall('vehicles.afterChange');
if (finance && docUnlinkHome(d.id)) { if (!paCall('house.afterChange')) persistState(); }
closeDocEditModal();
renderDocuments();
docFlush();
}
 
let docCatDraft = [];
function openDocCategories() {
docCatDraft = docCategories().map(c => ({ ...c }));
renderDocCategoryEditor();
document.getElementById('docCategoryModal').classList.remove('hidden');
armModalSnapshot('docCategoryModal');
}
function closeDocCategories() {
document.getElementById('docCategoryModal').classList.add('hidden');
docCatDraft = [];
}
function renderDocCategoryEditor() {
const wrap = document.getElementById('docCategoryEditor');
const used = new Map();
docAll().forEach(d => used.set(d.category, (used.get(d.category) || 0) + 1));
wrap.innerHTML = docCatDraft.map((c, i) => `
    <div class="doc-cat-row flex items-center gap-2" data-idx="${i}">
      ${sympInput(c.icon, tk('household.icon'))}
      <input type="text" data-field="label" value="${escapeHtml(i18nT(c.label || ''))}" maxlength="40" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('common.name'))}" />
      <select data-field="fields" class="w-20 shrink-0 rounded-lg border border-ink/15 px-1.5 py-2 text-xs bg-white" aria-label="${escapeHtml(tk('doc.additionalFields'))}">
        <option value=""${c.fields ? '' : ' selected'}>–</option>
        <option value="purchase"${c.fields === 'purchase' ? ' selected' : ''}>${tk('doc.purchase')}</option>
        <option value="expiry"${c.fields === 'expiry' ? ' selected' : ''}>${tk('doc.deadline')}</option>
      </select>
      ${c.id === 'other' ? '<span class="w-8 shrink-0"></span>' : `<button type="button" data-action="delete" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('home.delete'))}">×</button>`}
    </div>`).join('');
wrap.querySelectorAll('[data-idx]').forEach(row => {
const i = Number(row.dataset.idx);
row.querySelectorAll('[data-field]').forEach(inp => {
const ev = inp.tagName === 'SELECT' ? 'change' : 'input';
inp.addEventListener(ev, () => { docCatDraft[i][inp.dataset.field] = inp.value; });
});
const del = row.querySelector('[data-action="delete"]');
if (del) del.addEventListener('click', () => {
const c = docCatDraft[i];
const n = used.get(c.id) || 0;
if (n && !confirm(tk('doc.confirmDeleteCat', { name: i18nT(c.label), n }))) return;
docCatDraft.splice(i, 1);
renderDocCategoryEditor();
});
});
}
function addDocCategory() {
docCatDraft.push({ id: 'dk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: '', icon: '🏷️', fields: '' });
renderDocCategoryEditor();
const inputs = document.querySelectorAll('#docCategoryEditor input[data-field="label"]');
const last = inputs[inputs.length - 1];
if (last) setTimeout(() => last.focus(), 30);
}
function saveDocCategories() {
const cats = docCatDraft
.map(c => ({ ...c, label: String(c.label || '').replace(/\s+/g, ' ').trim().slice(0, 40), icon: String(c.icon || '').trim().slice(0, 4) }))
.filter(c => c.label);
documentCategories = docNormalizeCategories(cats);
if (docFilterCategory && docFilterCategory !== DOC_FIN_FILTER && !documentCategories.some(c => c.id === docFilterCategory)) docFilterCategory = '';
closeDocCategories();
persistState();
renderDocuments();
}
 

async function docStart() {
if (isCurrentUserGuest()) return;
docsCacheReadOnce();
await docOutboxLoad();
if (docOutbox.some(o => o.family === finFamilyKey())) docFlush();
if (currentView === 'documents') renderDocuments();
}

function docOpenFromUrl() {
let id = '';
try { id = new URLSearchParams(location.search).get('document') || ''; } catch (e) { id = ''; }
if (!id) return;
try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {   }
if (isCurrentUserGuest()) return;
setView('documents');
const open = () => { if (docById(id)) openDocDetail(id); };
if (docById(id)) open();
else loadDocuments(true).then(open);
}
(function initDocumentsUi() {
document.getElementById('openDocAddBtn').addEventListener('click', () => openDocEditModal());
document.getElementById('openDocCategoriesBtn').addEventListener('click', openDocCategories);
document.getElementById('docSearchInput').addEventListener('input', (e) => { docSearch = e.target.value; renderDocuments(); });
document.getElementById('docDueToggle').addEventListener('click', () => { docOnlyDue = !docOnlyDue; renderDocuments(); });
document.getElementById('docCategoryFilter').addEventListener('change', (e) => { docFilterCategory = e.target.value; renderDocuments(); });
document.getElementById('docMemberFilter').addEventListener('change', (e) => { docFilterMember = e.target.value; renderDocuments(); });
document.querySelectorAll('.doc-group-btn').forEach(b => b.addEventListener('click', () => { docGroupMode = b.dataset.dgroup; docOnlyDue = false; renderDocuments(); }));

['docList', 'docDueBox'].forEach(id => document.getElementById(id).addEventListener('click', (e) => {
const row = e.target.closest('[data-docopen]');
if (row) openDocDetail(row.dataset.docopen);
}));

document.getElementById('closeDocDetailBtn').addEventListener('click', closeDocDetail);
document.getElementById('docDetailModal').addEventListener('click', (e) => { if (e.target.id === 'docDetailModal') closeDocDetail(); });

document.getElementById('closeDocEditBtn').addEventListener('click', attemptCloseDocEdit);
document.getElementById('cancelDocEditBtn').addEventListener('click', attemptCloseDocEdit);
document.getElementById('docEditModal').addEventListener('click', (e) => { if (e.target.id === 'docEditModal') attemptCloseDocEdit(); });
document.getElementById('saveDocBtn').addEventListener('click', saveDocFromModal);
document.getElementById('deleteDocBtn').addEventListener('click', deleteDocFromModal);
document.getElementById('docAddCameraBtn').addEventListener('click', () => docPickFiles(true));
document.getElementById('docAddFileBtn').addEventListener('click', () => docPickFiles(false));
document.getElementById('docFileInput').addEventListener('change', onDocFilesChosen);
document.getElementById('docCameraInput').addEventListener('change', onDocFilesChosen);
document.getElementById('docBuyDateInput').addEventListener('change', onDocBuyDateChanged);
document.getElementById('docDateInput').addEventListener('input', () => { if (docDraft) docDraft.dateTouched = true; });
document.getElementById('docDateInput').addEventListener('change', () => { if (docDraft) docDraft.dateTouched = true; });
document.getElementById('docWarrantyLawInput').addEventListener('change', () => { if (docDraft) docDraft.lawTouched = !!docVal('docWarrantyLawInput'); updateDocEditUi(); });
['docGuaranteeSelect', 'docGuaranteeDateInput', 'docExpiryInput', 'docRemindSelect', 'docMemberSelect'].forEach(id => document.getElementById(id).addEventListener('change', updateDocEditUi));
document.getElementById('docTitleInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); document.getElementById('docIssuerInput').focus(); } });

document.getElementById('closeDocCategoryBtn').addEventListener('click', () => attemptCloseModal('docCategoryModal', closeDocCategories));
document.getElementById('cancelDocCategoryBtn').addEventListener('click', () => attemptCloseModal('docCategoryModal', closeDocCategories));
wireModalOutsideClick('docCategoryModal', closeDocCategories);
document.getElementById('saveDocCategoryBtn').addEventListener('click', saveDocCategories);
document.getElementById('addDocCategoryBtn').addEventListener('click', addDocCategory);

document.getElementById('docViewerCloseBtn').addEventListener('click', closeDocViewer);
document.getElementById('fileViewerCloseBtn').addEventListener('click', (e) => { e.stopPropagation(); closeFileViewer(); });
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape' && fileViewerOpen()) { e.preventDefault(); e.stopImmediatePropagation(); closeFileViewer(); }
}, true);
document.getElementById('docViewerPrev').addEventListener('click', (e) => { e.stopPropagation(); docViewerStep(-1); });
document.getElementById('docViewerNext').addEventListener('click', (e) => { e.stopPropagation(); docViewerStep(1); });
document.getElementById('docViewerOpenBtn').addEventListener('click', () => {
const s = docViewerState;
if (s) docOpenOriginal(s.docId, s.names[s.index]);
});
const stage = document.getElementById('docViewerStage');
let touchX = null, touchY = null, touchN = 0;
stage.addEventListener('touchstart', (e) => { touchN = e.touches.length; if (touchN === 1) { touchX = e.touches[0].clientX; touchY = e.touches[0].clientY; } }, { passive: true });
stage.addEventListener('touchend', (e) => {
if (touchX === null || touchN !== 1 || !e.changedTouches.length) { touchX = null; return; }
const dx = e.changedTouches[0].clientX - touchX;
const dy = e.changedTouches[0].clientY - touchY;
touchX = null;
if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3) docViewerStep(dx < 0 ? 1 : -1);
else if (dy > 90 && Math.abs(dy) > Math.abs(dx) * 1.5) closeDocViewer(); 
}, { passive: true });
stage.addEventListener('click', (e) => { if (e.target === stage) closeDocViewer(); });
document.addEventListener('keydown', (e) => {
if (!docViewerState) return;
if (e.key === 'Escape') closeDocViewer();
else if (e.key === 'ArrowLeft') docViewerStep(-1);
else if (e.key === 'ArrowRight') docViewerStep(1);
});
window.addEventListener('online', () => { docFlush(); if (currentView === 'documents') { loadDocuments(true); renderDocuments(); } });
window.addEventListener('offline', () => { if (currentView === 'documents') renderDocuments(); });
document.addEventListener('visibilitychange', () => {
if (document.visibilityState !== 'visible' || !familyRecordId || isCurrentUserGuest()) return;
docFlush();
if (currentView === 'documents') loadDocuments();
});

setInterval(() => {
if (document.visibilityState === 'visible' && currentView === 'documents' && familyRecordId) loadDocuments(true);
}, 60 * 1000);
})();



let docFundStart = '';
function docFundName(id) {
const k = fundById(id);
return k ? (k.icon || '💶') + ' ' + fundDisplayName(k) : tk('contract.fund');
}
function docFundInit(v) {
docFundStart = v || '';
const wrap = document.getElementById('docFundWrap');
const sel = document.getElementById('docFundSelect');
const real = fundsActiveMode() ? fundsRealSorted() : [];
if (!real.length && !docFundStart) { wrap.classList.add('hidden'); sel.innerHTML = ''; return; }
const opts = [('<option value="">' + tk('doc.familyAllDefault') + '</option>')]
.concat(real.map(k => `<option value="${escapeHtml(k.id)}">${escapeHtml((k.icon || '💶') + ' ' + fundDisplayName(k))}</option>`));
if (docFundStart && !real.some(k => k.id === docFundStart)) opts.push(`<option value="${escapeHtml(docFundStart)}">${escapeHtml(docFundName(docFundStart))}</option>`);
sel.innerHTML = opts.join('');
sel.value = docFundStart;
wrap.classList.remove('hidden');
docFundInfo();
}
function docFundInfo() {
const el = document.getElementById('docFundInfo');
const id = document.getElementById('docFundSelect').value || '';
const k = id ? fundById(id) : null;
if (!id) { el.textContent = tk('doc.allProfilesFamilySee'); return; }
if (!k) { el.textContent = tk('doc.belongsFundNoLonger'); return; }
const n = fundUserIds(k).length;
el.textContent = tk('doc.onlyFundMembers', { name: fundDisplayName(k), n });
}
function docFundValue() {
const wrap = document.getElementById('docFundWrap');
if (!wrap || wrap.classList.contains('hidden')) return docFundStart;
return document.getElementById('docFundSelect').value || '';
}
document.getElementById('docFundSelect').addEventListener('change', docFundInfo);
let docVisMode = 'family'; 
let docVisSet = new Set();
function docVisIds(v) { return String(v || '').split(',').map(x => x.trim()).filter(Boolean); }
function docVisLabel(v) {
const ids = docVisIds(v);
const me = currentUser() ? currentUser().id : '';
if (!ids.length) return tk('doc.wholeFamily3');
if (ids.length === 1 && ids[0] === me) return tk('doc.onlyVisible');
return tk('doc.visibleFor', { names: ids.map(id => id === me ? tk('doc.you') : fundProfileName(id)).join(', ') });
}
function docVisInit(v) {
const me = currentUser() ? currentUser().id : '';
const ids = docVisIds(v);
docVisSet = new Set(ids.length ? ids : [me]);
docVisSet.add(me);
docVisMode = !ids.length ? 'family' : (ids.length === 1 && ids[0] === me) ? 'me' : 'selection';
renderDocVis();
}
function renderDocVis() {
const me = currentUser() ? currentUser().id : '';
document.querySelectorAll('.doc-vis-btn').forEach(b => b.classList.toggle('active', b.dataset.docvis === docVisMode));
const box = document.getElementById('docVisPeople');
box.classList.toggle('hidden', docVisMode !== 'selection');
if (docVisMode === 'selection') {
box.innerHTML = fundPeople().map(p => `
      <label class="flex items-center gap-2.5 py-1.5 ${p.id === me ? '' : 'cursor-pointer'} select-none">
        <input type="checkbox" class="doc-vis-cb w-4 h-4 shrink-0" value="${escapeHtml(p.id)}" ${docVisSet.has(p.id) || p.id === me ? 'checked' : ''} ${p.id === me ? 'disabled' : ''} />
        ${fundProfileAvatar(p.id, 24)}
        <span class="flex-1 min-w-0 text-sm truncate">${escapeHtml(fundProfileName(p.id))}${p.id === me ? ' <span class="text-ink/40">(' + escapeHtml(tk('doc.youParen')) + ')</span>' : ''}</span>
      </label>`).join('');
box.querySelectorAll('.doc-vis-cb').forEach(cb => cb.addEventListener('change', () => {
if (cb.checked) docVisSet.add(cb.value); else docVisSet.delete(cb.value);
renderDocVisInfo();
}));
}
renderDocVisInfo();
}
function renderDocVisInfo() {
const el = document.getElementById('docVisInfo');
el.textContent = docVisMode === 'family'
? tk('doc.allProfilesFamilySee')
: docVisMode === 'me' ? tk('doc.onlySeeDocumentNot') : docVisLabel(docVisValue()) + '. ' + tk('doc.othersCantSee');
}
function docVisValue() {
const me = currentUser() ? currentUser().id : '';
if (docVisMode === 'family') return '';
if (docVisMode === 'me') return me;
const valid = new Set(fundPeople().map(p => p.id));
const ids = [me, ...[...docVisSet].filter(id => id !== me && valid.has(id))];
return ids.join(',');
}
document.querySelectorAll('.doc-vis-btn').forEach(b => b.addEventListener('click', () => { docVisMode = b.dataset.docvis; renderDocVis(); }));

(window.PINN_PARTS = window.PINN_PARTS || []).push('documents');
