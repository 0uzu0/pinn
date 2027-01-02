/* js/timewheel.js */


const ZR_ITEM = 44; 
const ZR_COPIES = 5; 
const ZR_TYPES = ['date', 'time', 'datetime-local'];
let zrState = null; 
function zrPad(n) { return String(n).padStart(2, '0'); }
function zrIsTarget(el) {
return !!el && el.nodeType === 1 && el.tagName === 'INPUT' && ZR_TYPES.includes(el.type) && !el.disabled && !el.closest('[data-no-wheel]');
}
function zrLocale() { try { return sysLocale(); } catch (e) { return undefined; } }

function zrDateFormat() {
try {
const parts = new Intl.DateTimeFormat(zrLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }).formatToParts(new Date(2026, 10, 25));
const order = parts.filter(p => p.type === 'day' || p.type === 'month' || p.type === 'year').map(p => p.type[0]);
const lit = parts.find(p => p.type === 'literal');
if (order.length === 3) return { order, sep: lit ? lit.value.trim().slice(0, 1) || lit.value.slice(0, 1) : '.' };
} catch (e) {   }
return { order: ['d', 'm', 'y'], sep: '.' };
}
function zrFmtDate(o, f) {
const map = { d: zrPad(o.d), m: zrPad(o.m), y: String(o.y) };
return f.order.map(k => map[k]).join(f.sep);
}
function zrFmtTime(o) { return zrPad(o.h) + ':' + zrPad(o.min); }
function zrDaysIn(y, m) { return new Date(y, m, 0).getDate(); }

function zrParseDate(text, f) {
const nums = String(text || '').match(/\d+/g);
if (!nums || nums.length < 3) return null;
const o = {};
f.order.forEach((k, i) => { o[k] = Number(nums[i]); });
if (o.y < 100) o.y += 2000;
if (o.m < 1 || o.m > 12 || o.y < 1000 || o.y > 9999 || o.d < 1 || o.d > zrDaysIn(o.y, o.m)) return null;
return { d: o.d, m: o.m, y: o.y };
}
function zrParseTime(text) {
const s = String(text || '').trim();
let h, min;
const m1 = s.match(/^(\d{1,2})\s*[:.h]\s*(\d{1,2})$/);
const m2 = s.match(/^(\d{3,4})$/);
if (m1) { h = Number(m1[1]); min = Number(m1[2]); } else if (m2) { h = Number(m2[1].slice(0, -2)); min = Number(m2[1].slice(-2)); } else return null;
if (h > 23 || min > 59) return null;
return { h, min };
}

function zrNowRounded(step) {
const d = new Date();
const s = Math.max(1, Number(step) || 5) * 60000;
d.setSeconds(0, 0);
return new Date(Math.ceil(d.getTime() / s) * s);
}

function zrNewSlot(dayIso, minutes) {
const r = zrNowRounded(5);

let h = r.getHours(), m = r.getMinutes();
if (r.getDate() !== new Date().getDate()) { h = 23; m = 55; }
const base = /^\d{4}-\d{2}-\d{2}$/.test(String(dayIso || '')) ? dayIso.split('-').map(Number) : null;
const start = base ? new Date(base[0], base[1] - 1, base[2], h, m) : new Date(new Date().setHours(h, m, 0, 0));
const end = new Date(start.getTime() + (Number(minutes) || 60) * 60000);
const iso = d => d.getFullYear() + '-' + zrPad(d.getMonth() + 1) + '-' + zrPad(d.getDate());
return { startDate: iso(start), startTime: zrPad(start.getHours()) + ':' + zrPad(start.getMinutes()), endDate: iso(end), endTime: zrPad(end.getHours()) + ':' + zrPad(end.getMinutes()) };
}

function zrFromValue(kind, v, exact) {
const now = exact || String(v || '') ? new Date() : zrNowRounded(5);
const out = { d: now.getDate(), m: now.getMonth() + 1, y: now.getFullYear(), h: now.getHours(), min: now.getMinutes() };
const dm = String(v || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
if (dm) { out.y = Number(dm[1]); out.m = Number(dm[2]); out.d = Number(dm[3]); }
const tm = String(v || '').match(/(?:^|T)(\d{2}):(\d{2})/);
if (tm && kind !== 'date') { out.h = Number(tm[1]); out.min = Number(tm[2]); }
return out;
}
function zrFmtDur(o) { return o.h + ':' + zrPad(o.min) + ':' + zrPad(o.s); }

function zrParseDur(text) {
const nums = String(text || '').trim().match(/\d+/g);
if (!nums || nums.length > 3) return null;
const n = nums.map(Number);
const o = n.length === 1 ? { h: Math.floor(n[0] / 60), min: n[0] % 60, s: 0 } : (n.length === 2 ? { h: n[0], min: n[1], s: 0 } : { h: n[0], min: n[1], s: n[2] });
if (o.h > 23 || o.min > 59 || o.s > 59 || (o.h + o.min + o.s) === 0) return null;
return o;
}
function zrToValue(kind, o) {
const date = o.y + '-' + zrPad(o.m) + '-' + zrPad(o.d);
const time = zrFmtTime(o);
return kind === 'date' ? date : (kind === 'time' ? time : date + 'T' + time);
}
 
function zrColHtml(key, values, loop, label) {
let items = '';
const copies = loop ? ZR_COPIES : 1;
for (let c = 0; c < copies; c++) values.forEach((x, i) => { items += `<div class="zr-item" data-i="${i}">${escapeHtml(x)}</div>`; });
return `<div class="zr-col zr-col-${key}" data-key="${key}" data-n="${values.length}" data-loop="${loop ? 1 : 0}" tabindex="0" role="spinbutton" aria-label="${escapeHtml(label)}" aria-valuemin="0" aria-valuemax="${values.length - 1}">${items}</div>`;
}
function zrColIndex(col) {
const n = Number(col.dataset.n);
const i = Math.round(col.scrollTop / ZR_ITEM);
return col.dataset.loop === '1' ? ((i % n) + n) % n : Math.max(0, Math.min(n - 1, i));
}
function zrColSet(col, i, smooth) {
const n = Number(col.dataset.n);
const top = ((col.dataset.loop === '1' ? Math.floor(ZR_COPIES / 2) * n : 0) + i) * ZR_ITEM;
if (smooth && col.scrollTo) col.scrollTo({ top, behavior: 'smooth' }); else col.scrollTop = top;
}

function zrPaint(col) {
const pad = (col.clientHeight - ZR_ITEM) / 2;
const mid = col.scrollTop + col.clientHeight / 2;
const items = col.children;
col.querySelectorAll('.zr-item.on').forEach(x => x.classList.remove('on'));
const first = Math.max(0, Math.floor(col.scrollTop / ZR_ITEM) - 2), last = Math.min(items.length - 1, first + 9);
for (let i = first; i <= last; i++) {
const dist = (pad + (i + 0.5) * ZR_ITEM - mid) / ZR_ITEM;
const a = Math.max(-1, Math.min(1, dist / 3));
items[i].style.transform = 'rotateX(' + (-a * 62).toFixed(1) + 'deg) scale(' + (1 - Math.abs(a) * 0.12).toFixed(3) + ')';
items[i].style.opacity = (1 - Math.min(0.8, Math.abs(dist) * 0.3)).toFixed(2);
items[i].classList.toggle('on', Math.abs(dist) < 0.5);
}
col.setAttribute('aria-valuenow', zrColIndex(col));
}
 
function zrEnsureModal() {
let m = document.getElementById('zrModal');
if (m) return m;
m = document.createElement('div');
m.id = 'zrModal';
m.className = 'zr-modal fixed inset-0 hidden';
m.setAttribute('data-keep-scroll', '');
m.setAttribute('data-no-wheel', '');
m.innerHTML = `<div class="zr-dialog" role="dialog" aria-modal="true" aria-labelledby="zrTitle">
      <div id="zrTitle" class="zr-title"></div>
      <input id="zrText" class="zr-text" type="text" inputmode="numeric" autocomplete="off" spellcheck="false" />
      <p id="zrErr" class="zr-err" aria-live="polite"></p>
      <div id="zrWheels" class="zr-wheels"></div>
      <div class="zr-foot">
        <button type="button" id="zrClear" class="zr-btn zr-link"></button>
        <button type="button" id="zrNow" class="zr-btn zr-link"></button>
        <span class="zr-fill"></span>
        <button type="button" id="zrCancel" class="zr-btn"></button>
        <button type="button" id="zrOk" class="zr-btn zr-primary"></button>
      </div>
    </div>`;
document.body.appendChild(m);
m.addEventListener('click', (e) => { if (e.target === m) zrClose(); });
m.addEventListener('keydown', (e) => {
if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); zrClose(); }
});
document.getElementById('zrCancel').addEventListener('click', zrClose);
document.getElementById('zrOk').addEventListener('click', zrConfirm);
document.getElementById('zrClear').addEventListener('click', () => zrCommit(''));
document.getElementById('zrNow').addEventListener('click', () => { zrSetParts(zrFromValue(zrState.kind, '', true), true); zrSyncText(); });
const text = document.getElementById('zrText');

document.getElementById('zrWheels').addEventListener('pointerdown', () => { if (document.activeElement === text) text.blur(); });
text.addEventListener('blur', () => { if (zrState && zrReadText()) zrSyncText(); });
text.addEventListener('input', () => {
const o = zrReadText();
document.getElementById('zrErr').textContent = '';
if (o) zrSetParts(o, true);
});
text.addEventListener('keydown', (e) => { if (e.key === 'Enter') { e.preventDefault(); zrConfirm(); } });
return m;
}

function zrReadText() {
if (!zrState) return null;
const t = document.getElementById('zrText').value;
if (zrState.kind === 'duration') return zrParseDur(t);
const cur = zrCurrent();
if (zrState.kind === 'time') { const x = zrParseTime(t); return x ? Object.assign(cur, x) : null; }
if (zrState.kind === 'date') { const x = zrParseDate(t, zrState.fmt); return x ? Object.assign(cur, x) : null; }
const parts = t.trim().split(/\s+/);
const d = zrParseDate(parts[0], zrState.fmt);
const tm = zrParseTime(parts.slice(1).join(''));
return d && tm ? Object.assign(cur, d, tm) : null;
}
function zrCurrent() {
const c = zrState.cols;
if (zrState.kind === 'duration') return { h: zrColIndex(c.h), min: zrColIndex(c.min), s: zrColIndex(c.s) };
const o = zrFromValue(zrState.kind, '');
if (c.d) { o.d = zrColIndex(c.d) + 1; o.m = zrColIndex(c.m) + 1; o.y = zrState.years[zrColIndex(c.y)]; }
if (c.h) { o.h = zrColIndex(c.h); o.min = zrColIndex(c.min); }
if (c.d) o.d = Math.min(o.d, zrDaysIn(o.y, o.m));
return o;
}
function zrSetParts(o, smooth) {
const c = zrState.cols;
if (c.s) zrColSet(c.s, o.s || 0, smooth);
if (c.d) {
const yi = zrState.years.indexOf(o.y);
zrColSet(c.d, o.d - 1, smooth); zrColSet(c.m, o.m - 1, smooth); zrColSet(c.y, yi < 0 ? 0 : yi, smooth);
}
if (c.h) { zrColSet(c.h, o.h, smooth); zrColSet(c.min, o.min, smooth); }
if (!smooth) Object.values(c).forEach(zrPaint);
}
function zrText(o) {
if (zrState.kind === 'duration') return zrFmtDur(o);
if (zrState.kind === 'time') return zrFmtTime(o);
if (zrState.kind === 'date') return zrFmtDate(o, zrState.fmt);
return zrFmtDate(o, zrState.fmt) + ' ' + zrFmtTime(o);
}

function zrSyncText() {
const t = document.getElementById('zrText');
if (document.activeElement === t) return;
t.value = zrText(zrCurrent());
}
function zrTitleOf(input, kind) {
let label = '';
if (input.id) { const l = document.querySelector('label[for="' + CSS.escape(input.id) + '"]'); if (l) label = l.textContent; }
if (!label) label = input.getAttribute('aria-label') || input.title || '';
if (!label) { const l = input.closest('label'); if (l) label = l.textContent; }
if (!label) {
const box = input.parentElement;
const prev = box && box.querySelector('label');
if (prev && prev.compareDocumentPosition(input) & Node.DOCUMENT_POSITION_FOLLOWING) label = prev.textContent;
}
label = String(label || '').replace(/\s+/g, ' ').trim().slice(0, 60);
return label || tk(kind === 'time' ? 'zr.time' : (kind === 'date' ? 'zr.date' : 'zr.dateTime'));
}
function zrOpen(input) {
if (!zrIsTarget(input)) return;
const m = zrEnsureModal();
const kind = input.type === 'datetime-local' ? 'datetime' : input.type;
const fmt = zrDateFormat();
const o = zrFromValue(kind, input.value);
const minY = /^\d{4}/.test(input.min || '') ? Number(input.min.slice(0, 4)) : Math.min(o.y, new Date().getFullYear() - 110);
const maxY = /^\d{4}/.test(input.max || '') ? Number(input.max.slice(0, 4)) : Math.max(o.y, new Date().getFullYear() + 15);
const years = [];
for (let y = minY; y <= maxY; y++) years.push(y);
zrState = { input, kind, fmt, years, cols: {} };
const months = [];
for (let i = 0; i < 12; i++) months.push(new Date(2026, i, 1).toLocaleDateString(zrLocale(), { month: 'short' }).replace(/\.$/, ''));
const days = [];
for (let i = 1; i <= 31; i++) days.push(String(i));
const hours = [], mins = [];
for (let i = 0; i < 24; i++) hours.push(zrPad(i));
for (let i = 0; i < 60; i++) mins.push(zrPad(i));

const dateCols = { d: zrColHtml('d', days, true, tk('zr.day')), m: zrColHtml('m', months, true, tk('zr.month')), y: zrColHtml('y', years.map(String), false, tk('zr.year')) };
let html = '<div class="zr-band" aria-hidden="true"></div>';
if (kind !== 'time') html += '<div class="zr-group">' + fmt.order.map(k => dateCols[k]).join('') + '</div>';
if (kind !== 'date') html += '<div class="zr-group">' + zrColHtml('h', hours, true, tk('zr.hour')) + '<span class="zr-sep" aria-hidden="true">:</span>' + zrColHtml('min', mins, true, tk('zr.minute')) + '</div>';
const wheels = document.getElementById('zrWheels');
wheels.innerHTML = html;
wheels.className = 'zr-wheels is-' + kind;
wheels.querySelectorAll('.zr-col').forEach(col => { zrState.cols[col.dataset.key] = col; zrWireCol(col); });
document.getElementById('zrTitle').textContent = zrTitleOf(input, kind);
const text = document.getElementById('zrText');
text.placeholder = kind === 'time' ? '18:30' : (kind === 'date' ? zrFmtDate({ d: 24, m: 12, y: 2026 }, fmt) : zrFmtDate({ d: 24, m: 12, y: 2026 }, fmt) + ' 18:30');
text.setAttribute('aria-label', tk('zr.typeHint'));
document.getElementById('zrErr').textContent = '';
const clear = document.getElementById('zrClear');
clear.textContent = tk('zr.clear');
clear.classList.toggle('hidden', !!input.required);
const nowBtn = document.getElementById('zrNow');
nowBtn.textContent = tk(kind === 'date' ? 'common.today' : 'zr.now');
nowBtn.classList.remove('hidden');
document.getElementById('zrCancel').textContent = tk('common.cancel');
document.getElementById('zrOk').textContent = tk('zr.ok');
m.classList.remove('hidden');
zrSetParts(o, false);
text.value = zrText(o);

if (zrFinePointer()) { text.focus(); text.select(); } else (document.getElementById('zrOk')).focus({ preventScroll: true });
}
function zrWireCol(col) {
let frame = 0, settle = 0;
col.addEventListener('scroll', () => {
if (!frame) frame = requestAnimationFrame(() => { frame = 0; zrPaint(col); if (zrState) zrSyncText(); });
clearTimeout(settle);
settle = setTimeout(() => {
if (!zrState) return;

if (col.dataset.loop === '1') {
const n = Number(col.dataset.n), i = zrColIndex(col);
if (Math.abs(col.scrollTop - (Math.floor(ZR_COPIES / 2) * n + i) * ZR_ITEM) > n * ZR_ITEM / 2) zrColSet(col, i, false);
}

const c = zrState.cols;
if (c.d) {
const o = zrCurrent();
const di = zrColIndex(c.d) + 1;
if (di > zrDaysIn(o.y, o.m)) zrColSet(c.d, zrDaysIn(o.y, o.m) - 1, true);
}
}, 160);
}, { passive: true });
col.addEventListener('click', (ev) => {
const it = ev.target.closest('.zr-item');
if (it) col.scrollTo({ top: Array.prototype.indexOf.call(col.children, it) * ZR_ITEM, behavior: 'smooth' });
});
col.addEventListener('keydown', (ev) => {
if (ev.key === 'Enter') { ev.preventDefault(); zrConfirm(); return; }
if (ev.key !== 'ArrowUp' && ev.key !== 'ArrowDown') return;
ev.preventDefault();
const n = Number(col.dataset.n);
let i = zrColIndex(col) + (ev.key === 'ArrowUp' ? -1 : 1);
i = col.dataset.loop === '1' ? (i + n) % n : Math.max(0, Math.min(n - 1, i));
zrColSet(col, i, true);
});
}
function zrClose() {
const m = document.getElementById('zrModal');
if (m) m.classList.add('hidden');
const input = zrState && zrState.input;
zrState = null;

if (input && document.contains(input) && zrFinePointer()) { try { input.focus({ preventScroll: true }); } catch (e) {   } }
}
function zrFinePointer() { return !!(window.matchMedia && window.matchMedia('(pointer: fine)').matches); }

function zrOpenDuration(opts) {
opts = opts || {};
zrEnsureModal();
const m = document.getElementById('zrModal');
const secs = Math.max(0, Math.round(Number(opts.secs) || 600));
const o = { h: Math.min(23, Math.floor(secs / 3600)), min: Math.floor(secs / 60) % 60, s: secs % 60 };
zrState = { input: null, kind: 'duration', cols: {}, onDone: typeof opts.onDone === 'function' ? opts.onDone : null };
const hours = [], sixty = [];
for (let i = 0; i < 24; i++) hours.push(String(i));
for (let i = 0; i < 60; i++) sixty.push(zrPad(i));
const wheels = document.getElementById('zrWheels');
wheels.innerHTML = '<div class="zr-band" aria-hidden="true"></div><div class="zr-group">' + zrColHtml('h', hours, true, tk('zr.hour'))
+ '<span class="zr-sep" aria-hidden="true">:</span>' + zrColHtml('min', sixty, true, tk('zr.minute'))
+ '<span class="zr-sep" aria-hidden="true">:</span>' + zrColHtml('s', sixty, true, tk('zr.second')) + '</div>';
wheels.className = 'zr-wheels is-duration';
wheels.querySelectorAll('.zr-col').forEach(col => { zrState.cols[col.dataset.key] = col; zrWireCol(col); });
document.getElementById('zrTitle').textContent = String(opts.title || tk('zr.duration')).slice(0, 60);
const text = document.getElementById('zrText');
text.placeholder = '0:10:00';
text.setAttribute('aria-label', tk('zr.typeHint'));
document.getElementById('zrErr').textContent = '';
document.getElementById('zrClear').classList.add('hidden');
document.getElementById('zrNow').classList.add('hidden');
document.getElementById('zrCancel').textContent = tk('common.cancel');
document.getElementById('zrOk').textContent = tk('zr.ok');
m.classList.remove('hidden');
zrSetParts(o, false);
text.value = zrText(o);
if (zrFinePointer()) { text.focus(); text.select(); } else document.getElementById('zrOk').focus({ preventScroll: true });
}
function zrConfirm() {
if (!zrState) return;
const text = document.getElementById('zrText');
let o = zrCurrent();

if (text.value.trim() && text.value !== zrText(o)) {
const t = zrReadText();
if (!t) {
document.getElementById('zrErr').textContent = tk('zr.invalid', { example: text.placeholder });
return;
}
o = t;
}
if (zrState.kind === 'duration') {
const done = zrState.onDone;
const secs = o.h * 3600 + o.min * 60 + o.s;
if (!secs) { document.getElementById('zrErr').textContent = tk('zr.invalid', { example: text.placeholder }); return; }
zrClose();
if (done) done(secs);
return;
}
let v = zrToValue(zrState.kind, o);
const input = zrState.input;

if (input.min && v < input.min) v = input.min;
if (input.max && v > input.max) v = input.max;
zrCommit(v);
}
function zrCommit(v) {
if (!zrState) return;
const input = zrState.input;
const changed = input.value !== v;
input.value = v;
zrClose();
if (changed) {
input.dispatchEvent(new Event('input', { bubbles: true }));
input.dispatchEvent(new Event('change', { bubbles: true }));
}
}
 
function zrPrepare(root) {
const list = root && root.nodeType === 1 ? (zrIsTarget(root) ? [root] : Array.from(root.querySelectorAll('input[type="date"], input[type="time"], input[type="datetime-local"]'))) : [];
list.forEach(el => {
if (el.dataset.zr === '1' || !zrIsTarget(el)) return;
el.dataset.zr = '1';
el.readOnly = true; 
el.classList.add('zr-field');
});
}
function zrFromEvent(e) {
const el = e.target && e.target.closest ? e.target.closest('input') : null;
return el && el.dataset.zr === '1' && zrIsTarget(el) ? el : null;
}
document.addEventListener('click', (e) => {
const el = zrFromEvent(e);
if (!el) return;
e.preventDefault();
zrOpen(el);
}, true);

let zrTouch = null;
document.addEventListener('touchstart', (e) => {
const el = zrFromEvent(e);
const t = e.touches && e.touches[0];
zrTouch = el && t ? { el, x: t.clientX, y: t.clientY } : null;
}, { capture: true, passive: true });
document.addEventListener('touchend', (e) => {
if (!zrTouch) return;
const start = zrTouch;
zrTouch = null;
const t = e.changedTouches && e.changedTouches[0];
if (!t || zrFromEvent(e) !== start.el || Math.abs(t.clientX - start.x) > 10 || Math.abs(t.clientY - start.y) > 10) return;
e.preventDefault();
zrOpen(start.el);
}, { capture: true, passive: false });

document.addEventListener('focusin', (e) => {
const el = zrFromEvent(e);
if (el && !zrFinePointer()) el.blur();
}, true);
document.addEventListener('keydown', (e) => {
const el = zrFromEvent(e);
if (!el || !['Enter', ' ', 'ArrowDown'].includes(e.key)) return;
e.preventDefault();
zrOpen(el);
}, true);
if (document.body) {
zrPrepare(document.body);
new MutationObserver((list) => {
list.forEach(m => {
if (m.type === 'childList') m.addedNodes.forEach(n => zrPrepare(n));
else if (m.type === 'attributes' && zrIsTarget(m.target)) zrPrepare(m.target);
});
}).observe(document.body, { childList: true, subtree: true, attributes: true, attributeFilter: ['type', 'disabled'] });
}
window.pinnTimeWheel = {
isOn: () => true,
open: (input) => zrOpen(input),
duration: (opts) => zrOpenDuration(opts),
newSlot: (dayIso, minutes) => zrNewSlot(dayIso, minutes),
};

(window.PINN_PARTS = window.PINN_PARTS || []).push('timewheel');

;/* js/tabarrows.js */


(function () {
var SELECTOR = '[role="tablist"], .ls-tabs, .wx-tabs, .fz-type-row, .pw-chips, .fam-chip-row';
var SIZE = 28; 
var EDGE = 4; 
var state = new WeakMap(); 
var scanTimer = null;
function makeArrow(dir) {
var b = document.createElement('button');
b.type = 'button';
b.className = 'tp-arrow tp-' + dir + ' tp-hide';
b.tabIndex = -1;
b.setAttribute('aria-hidden', 'true');
b.textContent = dir === 'l' ? '‹' : '›';
return b;
}

function update(bar) {
var s = state.get(bar);
if (!s) return;
var max = bar.scrollWidth - bar.clientWidth;
var visible = bar.offsetWidth > 0 && bar.offsetHeight > 0 && max > 4;
if (!visible && !s.l) return; 
if (!s.l) {
var parent = bar.parentNode;
if (!parent) return;
if (getComputedStyle(parent).position === 'static') parent.style.position = 'relative';
s.l = makeArrow('l'); s.r = makeArrow('r');
s.l.addEventListener('click', function (e) { e.preventDefault(); scrollBar(bar, -1); });
s.r.addEventListener('click', function (e) { e.preventDefault(); scrollBar(bar, 1); });
parent.appendChild(s.l); parent.appendChild(s.r);
}
if (!s.l.isConnected && bar.parentNode) { bar.parentNode.appendChild(s.l); bar.parentNode.appendChild(s.r); }
var top = bar.offsetTop + Math.max(0, (bar.offsetHeight - SIZE) / 2);
s.l.style.top = s.r.style.top = top + 'px';
s.l.style.left = (bar.offsetLeft + EDGE) + 'px';
s.r.style.left = (bar.offsetLeft + bar.offsetWidth - SIZE - EDGE) + 'px';
s.l.classList.toggle('tp-hide', !(visible && bar.scrollLeft > 2));
s.r.classList.toggle('tp-hide', !(visible && bar.scrollLeft < max - 2));
}

function scrollBar(bar, dir) {
var kids = Array.prototype.filter.call(bar.children, function (c) { return c.offsetWidth > 0 && !c.classList.contains('tp-arrow'); });
var br = bar.getBoundingClientRect(), cur = bar.scrollLeft, pad = 6;
var target;
if (kids.length) {
var pos = kids.map(function (c) { var r = c.getBoundingClientRect(); return { l: r.left - br.left + cur, r: r.right - br.left + cur }; });
var padL = parseFloat(getComputedStyle(bar).paddingLeft) || 0;
var lo = pos[0].l - padL - 12 <= 0 ? 0 : pos[0].l - pad;
var hi = Math.max(lo, Math.min(bar.scrollWidth - bar.clientWidth, pos[pos.length - 1].r - bar.clientWidth + pad + 12));
if (dir > 0) {
var next = pos.filter(function (q) { return q.r > cur + bar.clientWidth + 1; })[0];
target = next ? next.l - pad : hi;
} else {
var prev = pos.filter(function (q) { return q.l < cur - 1; });
var last = prev[prev.length - 1];
target = last ? last.r - bar.clientWidth + pad : lo;
}
target = Math.min(hi, Math.max(lo, target));
} else {
target = cur + dir * Math.max(80, Math.round(bar.clientWidth * 0.66));
}
try { bar.scrollTo({ left: target, behavior: 'smooth' }); } catch (e) { bar.scrollLeft = target; }
}

function keepActiveVisible(bar) {
var a = bar.querySelector('[aria-selected="true"], .active, .is-active, .on');
if (!a || a.parentNode !== bar) return;
var br = bar.getBoundingClientRect(), ar = a.getBoundingClientRect();
var left = ar.left - br.left + bar.scrollLeft, right = left + ar.width;
var pad = SIZE + EDGE + 4;
if (left < bar.scrollLeft + pad) bar.scrollTo({ left: Math.max(0, left - pad), behavior: 'smooth' });
else if (right > bar.scrollLeft + bar.clientWidth - pad) bar.scrollTo({ left: right - bar.clientWidth + pad, behavior: 'smooth' });
}
function enhance(bar) {
if (state.has(bar)) return;

if (bar.matches('.biz-tabs, [data-no-tab-arrows]')) return;
state.set(bar, { l: null, r: null });
bar.classList.add('tp-bar');
var upd = function () { update(bar); };
bar.addEventListener('scroll', upd, { passive: true });
bar.addEventListener('click', function () { setTimeout(function () { keepActiveVisible(bar); upd(); }, 60); });
if (window.ResizeObserver) new ResizeObserver(upd).observe(bar);
new MutationObserver(function () { requestAnimationFrame(upd); }).observe(bar, { childList: true, subtree: true, characterData: true });
upd();
setTimeout(upd, 400); 
}



var BLEED_SELECTOR = SELECTOR + ', .pw-tile-strip, .kz-grid.one-row, .ov-fam-row, #recipeWeekSlider, #recipeCookSlider, #recipeFavSlider';
function bleedOne(el, force) {
var on = el.classList.contains('tp-bleed');
if (on && !force && el.getAttribute('data-bleed-w') === String(window.innerWidth)) return;
if (on) el.classList.remove('tp-bleed');
var r = el.getBoundingClientRect();
if (r.width < 50) return;
var l = r.left, rt = window.innerWidth - r.right;
if (l < 0.5 || rt < 0.5 || l > 40 || rt > 40) return;
el.style.setProperty('--bl', Math.round(l) + 'px');
el.style.setProperty('--br', Math.round(rt) + 'px');
el.setAttribute('data-bleed-w', String(window.innerWidth));
el.classList.add('tp-bleed');
}


var bleedWatch = window.ResizeObserver ? new ResizeObserver(function (entries) {
if (!document.body.classList.contains('mobile-mode')) return;
for (var k = 0; k < entries.length; k++) bleedOne(entries[k].target, false);
}) : null;
var bleedWatched = new WeakSet();
function bleedAll(force) {
var els = document.querySelectorAll(BLEED_SELECTOR);
var phone = document.body.classList.contains('mobile-mode');
for (var i = 0; i < els.length; i++) {
if (bleedWatch && !bleedWatched.has(els[i])) { bleedWatched.add(els[i]); bleedWatch.observe(els[i]); }
if (phone) bleedOne(els[i], force);
else if (els[i].classList.contains('tp-bleed')) els[i].classList.remove('tp-bleed');
}
}
function scan() {
scanTimer = null;
var bars = document.querySelectorAll(SELECTOR);
for (var i = 0; i < bars.length; i++) enhance(bars[i]);
bleedAll(false);
}
function scheduleScan() { if (!scanTimer) scanTimer = setTimeout(scan, 200); }
function start() {
scan();
new MutationObserver(scheduleScan).observe(document.body, { childList: true, subtree: true });
window.addEventListener('resize', function () {
var bars = document.querySelectorAll('.tp-bar');
for (var i = 0; i < bars.length; i++) update(bars[i]);
bleedAll(true);
for (var j = 0; j < bars.length; j++) update(bars[j]);
});
}
if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', start); else start();
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('tabarrows');

;/* js/winterlook.js */


var seasonFx = true; 
var SEASON_PARTS = ['snow', 'flurry', 'land', 'lights', 'deco', 'santa'];
var SEASON_DEFAULT = { winter: '12-01|01-06', xmas: '12-01|12-26' };
var seasonOff = {}; 
var seasonRange = { winter: SEASON_DEFAULT.winter, xmas: SEASON_DEFAULT.xmas };
var seasonPreviewUntil = 0; 
var seasonPreviewTimer = null;
var seasonSantaTimer = null;
var seasonDayTimer = null;
var seasonLiveTimer = null;
var seasonLayer = null;
var seasonHiddenAt = 0;
var seasonStarted = false; 
var seasonLastFlurry = 0;
var SEASON_DEVICE_KEY = 'pinn.season'; 
var SEASON_SANTA_KEY = 'pinn.season.santa'; 
var SEASON_PARTS_KEY = 'pinn.season.parts'; 
var SEASON_FLURRY_MS = 32000; 
var SEASON_BREAK_MS = 20 * 60 * 1000; 

function seasonCleanRange(v, fallback) {
var m = /^(\d{2})-(\d{2})\|(\d{2})-(\d{2})$/.exec(String(v || ''));
if (!m) return fallback;
var ok = function (mo, d) { return mo >= 1 && mo <= 12 && d >= 1 && d <= 31; };
return ok(+m[1], +m[2]) && ok(+m[3], +m[4]) ? String(v) : fallback;
}
function seasonInRange(md, range) {
var p = range.split('|');
return p[0] <= p[1] ? (md >= p[0] && md <= p[1]) : (md >= p[0] || md <= p[1]);
}

function seasonPhase(now) {
var md = ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
var xmas = seasonInRange(md, seasonRange.xmas);
return {
winter: seasonInRange(md, seasonRange.winter),
xmas: xmas,
eve: xmas && md === '12-24',
};
}
function seasonPreviewing() { return Date.now() < seasonPreviewUntil; }

function seasonOn(part) { return seasonPreviewing() || !seasonOff[part]; }
function seasonSnowOn() { return seasonOn('snow'); }

function seasonCurrent() {
if (seasonPreviewing()) return { winter: true, xmas: true, eve: false };
if (!seasonFx) return { winter: false, xmas: false, eve: false };
return seasonPhase(new Date());
}
function seasonReduceMotion() {
return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function seasonIdle() { return document.documentElement.classList.contains('pinn-idle'); }
function seasonCanMove() { return !document.hidden && !seasonIdle() && !seasonReduceMotion(); }

function seasonApply() {
var p = seasonCurrent();
var root = document.documentElement;
root.classList.toggle('pinn-winter', p.winter);
root.classList.toggle('pinn-xmas', p.xmas);
root.classList.toggle('pinn-nosnow', p.winter && !seasonOn('snow'));
root.classList.toggle('pinn-noland', p.winter && !seasonOn('land'));
root.classList.toggle('pinn-nolights', p.xmas && !seasonOn('lights'));
root.classList.toggle('pinn-nodeco', p.xmas && !seasonOn('deco'));
if (!p.winter) {
seasonStopMotion();
seasonSnowStop();
} else {
if (seasonSnowOn()) seasonSnowStart();
else seasonSnowStop();
if (!seasonStarted) {
seasonStarted = true;
setTimeout(function () { seasonFlurry(); }, 1200);
}
seasonScheduleSanta();
}
seasonScheduleDayChange();
}
function seasonStopMotion() {
if (seasonSantaTimer) { clearTimeout(seasonSantaTimer); seasonSantaTimer = null; }
if (seasonLiveTimer) { clearTimeout(seasonLiveTimer); seasonLiveTimer = null; }
document.documentElement.classList.remove('pinn-season-live');
if (seasonLayer) { seasonLayer.remove(); seasonLayer = null; }
}

function seasonScheduleDayChange() {
if (seasonDayTimer) clearTimeout(seasonDayTimer);
var now = new Date();
var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
seasonDayTimer = setTimeout(function () { seasonDayTimer = null; seasonApply(); }, Math.min(next - now, 24 * 3600 * 1000));
}

function seasonGetLayer() {
if (!seasonLayer || !seasonLayer.isConnected) {
seasonLayer = document.createElement('div');
seasonLayer.className = 'pinn-season-layer';
seasonLayer.setAttribute('aria-hidden', 'true');
document.body.appendChild(seasonLayer);
}
var front = ['loginScreen', 'dashboardScreen'].some(function (id) {
var el = document.getElementById(id);
return el && !el.classList.contains('hidden');
});
seasonLayer.style.zIndex = front ? '401' : '150';
return seasonLayer;
}
function seasonLayerTidy() {
if (seasonLayer && !seasonLayer.firstChild) { seasonLayer.remove(); seasonLayer = null; }
}

function seasonFlurry() {
if (!seasonCurrent().winter || !seasonOn('flurry') || !seasonCanMove()) return;
var now = Date.now();
if (now - seasonLastFlurry < 4000) return;
seasonLastFlurry = now;
var layer = seasonGetLayer();
var narrow = window.innerWidth < 640;
var count = narrow ? 16 : 28;
for (var i = 0; i < count; i++) {
var flake = document.createElement('span');
flake.className = 'pinn-season-flake';
var dur = 7 + Math.random() * 6;
var wait = Math.random() * 6;
var rounds = Math.max(1, Math.round((SEASON_FLURRY_MS / 1000 - wait) / dur));
flake.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
flake.style.setProperty('--s', (3 + Math.random() * 4).toFixed(1) + 'px');
flake.style.setProperty('--o', (0.55 + Math.random() * 0.4).toFixed(2));
flake.style.setProperty('--d', dur.toFixed(2) + 's');
flake.style.setProperty('--w', wait.toFixed(2) + 's');
flake.style.setProperty('--n', String(rounds));
flake.style.setProperty('--dx', ((Math.random() - 0.5) * 70).toFixed(0) + 'px');
flake.addEventListener('animationend', function (e) { e.target.remove(); seasonLayerTidy(); });
layer.appendChild(flake);
}

document.documentElement.classList.add('pinn-season-live');
if (seasonLiveTimer) clearTimeout(seasonLiveTimer);
seasonLiveTimer = setTimeout(function () {
seasonLiveTimer = null;
document.documentElement.classList.remove('pinn-season-live');
}, SEASON_FLURRY_MS);
}

var SEASON_SANTA_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 62">'
+ '<g fill="none" stroke="#8a6a3c" stroke-width="1"><path d="M70 38 Q100 30 128 33 Q150 30 172 28"/><path d="M70 41 Q105 40 136 39"/></g>'

+ '<g fill="#8b5a2b" stroke="#6d4420" stroke-width=".6">'
+ '<ellipse cx="112" cy="36" rx="12" ry="5.5"/><path d="M121 33 L126 26 L129 27 L126 34Z"/><ellipse cx="129" cy="25" rx="4.2" ry="2.8"/>'
+ '<ellipse cx="150" cy="33" rx="12" ry="5.5"/><path d="M159 30 L164 23 L167 24 L164 31Z"/><ellipse cx="167" cy="22" rx="4.2" ry="2.8"/>'
+ '<ellipse cx="186" cy="30" rx="12" ry="5.5"/><path d="M195 27 L200 20 L203 21 L200 28Z"/><ellipse cx="203" cy="19" rx="4.2" ry="2.8"/>'
+ '</g>'
+ '<g stroke="#6d4420" stroke-width="1.6" stroke-linecap="round">'
+ '<path d="M104 40 L99 47 M108 41 L106 48 M118 40 L123 46 M121 39 L127 44"/>'
+ '<path d="M142 37 L137 44 M146 38 L144 45 M156 37 L161 43 M159 36 L165 41"/>'
+ '<path d="M178 34 L173 41 M182 35 L180 42 M192 34 L197 40 M195 33 L201 38"/>'
+ '</g>'
+ '<g fill="none" stroke="#c9a46a" stroke-width="1.1" stroke-linecap="round">'
+ '<path d="M127 23 L125 17 M125 19 L122 17 M129 23 L131 17 M131 19 L134 17"/>'
+ '<path d="M165 20 L163 14 M163 16 L160 14 M167 20 L169 14 M169 16 L172 14"/>'
+ '<path d="M201 17 L199 11 M199 13 L196 11 M203 17 L205 11 M205 13 L208 11"/>'
+ '</g>'
+ '<circle cx="207.4" cy="19.4" r="1.9" fill="#ff2a2a"/><circle cx="207.4" cy="19.4" r="3.4" fill="#ff2a2a" opacity=".25"/>'

+ '<path d="M16 34 Q30 30 46 33" fill="#7a4a24"/><ellipse cx="22" cy="31" rx="9" ry="7" fill="#8a5a2e"/>'
+ '<circle cx="51" cy="22" r="5" fill="#f3d2b5"/><path d="M45 21 Q51 9 58 17 L56 21Z" fill="#c8102e"/><circle cx="58.5" cy="17" r="1.8" fill="#fff"/>'
+ '<path d="M45.5 21.5 H57" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'
+ '<path d="M51 24 Q55 33 59 26 Q57 24 51 24Z" fill="#fff"/>'
+ '<path d="M42 27 Q50 22 58 27 L60 38 H42Z" fill="#c8102e"/><path d="M57 29 L66 31" stroke="#c8102e" stroke-width="3.2" stroke-linecap="round"/>'
+ '<path d="M10 33 Q12 45 24 46 H64 Q74 46 74 36 Q70 40 64 40 H30 Q22 40 20 33Z" fill="#b5122b"/>'
+ '<path d="M14 40 Q20 44 28 44 H66" fill="none" stroke="#f2c94c" stroke-width="1.2"/>'
+ '<path d="M14 50 H70 Q78 50 80 44" fill="none" stroke="#d4a43a" stroke-width="2.2" stroke-linecap="round"/>'
+ '<path d="M26 46 V50 M58 46 V50" stroke="#d4a43a" stroke-width="1.6"/>'
+ '</svg>';
function seasonSanta() {
if (!seasonCurrent().xmas || !seasonOn('santa') || !seasonCanMove()) return false;
var layer = seasonGetLayer();
if (layer.querySelector('.pinn-santa')) return false;
var santa = document.createElement('div');
santa.className = 'pinn-santa' + (Math.random() < 0.5 ? ' rtl' : '');
santa.style.setProperty('--y', 'calc(env(safe-area-inset-top, 0px) + ' + Math.round(14 + Math.random() * 46) + 'px)');
santa.style.setProperty('--d', (window.innerWidth < 640 ? 8 : 12) + 's');
santa.innerHTML = SEASON_SANTA_SVG; 
santa.addEventListener('animationend', function (e) {
if (e.target !== santa) return;
santa.remove();
seasonLayerTidy();
});
layer.appendChild(santa);
try { localStorage.setItem(SEASON_SANTA_KEY, String(Date.now())); } catch (e) {   }
return true;
}

function seasonScheduleSanta() {
if (seasonSantaTimer) { clearTimeout(seasonSantaTimer); seasonSantaTimer = null; }
var p = seasonCurrent();
if (!p.xmas || !seasonOn('santa') || seasonReduceMotion()) return;
var last = 0;
try { last = Number(localStorage.getItem(SEASON_SANTA_KEY)) || 0; } catch (e) { last = 0; }
var gap = p.eve ? (4 + Math.random() * 2) * 60000 : (10 + Math.random() * 8) * 60000;
var wait = Math.max(9000, last + gap - Date.now());
seasonSantaTimer = setTimeout(function () {
seasonSantaTimer = null;
seasonSanta();
seasonScheduleSanta();
}, wait);
}

var SEASON_TEXT_SNOW = '#mainGrid h2.font-head:not(.truncate), #mainGrid h3.font-head:not(.truncate), .nt-famname, '
+ '#dashboardScreen .dash-head h1, #dashClock';
var SEASON_TILE_SNOW = '#dashTiles .dash-tile';
var SEASON_NO_HOLLY = '.nt-famname, #dashClock'; 
var seasonSnowKeys = new WeakMap(); 
var seasonSnowMO = null;
var seasonSnowIO = null;
var seasonSnowTimer = null;
var seasonSnowCanvas = null;

var SEASON_SNOW_LETTER = (function () {
try { return new RegExp('[\\p{L}\\p{N}]', 'u'); } catch (e) { return /[0-9A-Za-z\u00C0-\u024F\u0370-\u052F\u0590-\u06FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/; }
})();

var SEASON_CJK_TEXT = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
function seasonSnowStart() {
if (seasonSnowMO || typeof MutationObserver !== 'function') { seasonSnowScanSoon(); return; }
seasonSnowMO = new MutationObserver(function (records) {
for (var i = 0; i < records.length; i++) {
var rec = records[i], t = rec.target;
if (rec.type === 'attributes') { seasonSnowScanSoon(); return; }

if (seasonLayer && (t === seasonLayer || seasonLayer.contains(t))) continue;
var changed = Array.prototype.slice.call(rec.addedNodes).concat(Array.prototype.slice.call(rec.removedNodes));
if (t === document.body && changed.length && changed.every(function (nd) {
return nd.classList && nd.classList.contains('pinn-season-layer');
})) continue;
seasonSnowScanSoon();
return;
}
});
seasonSnowMO.observe(document.body, { childList: true, subtree: true, characterData: true });

seasonSnowMO.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
if (typeof IntersectionObserver === 'function') {
seasonSnowIO = new IntersectionObserver(function (entries) {
entries.forEach(function (e) { if (e.isIntersecting) seasonSnowUpdate(e.target); });
});
}
window.addEventListener('resize', seasonSnowScanSoon);
if (document.fonts) {
if (document.fonts.ready) document.fonts.ready.then(seasonSnowRedoAll);
if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', seasonSnowRedoAll);
}
seasonSnowScanSoon();
}
function seasonSnowStop() {
if (seasonSnowMO) { seasonSnowMO.disconnect(); seasonSnowMO = null; }
if (seasonSnowIO) { seasonSnowIO.disconnect(); seasonSnowIO = null; }
if (seasonSnowTimer) { clearTimeout(seasonSnowTimer); seasonSnowTimer = null; }
window.removeEventListener('resize', seasonSnowScanSoon);
if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener('loadingdone', seasonSnowRedoAll);
document.querySelectorAll('.pinn-snowy').forEach(function (el) {
el.classList.remove('pinn-snowy');
['--pinn-snow', '--pinn-snow-pad', '--pinn-snow-w', '--pinn-snow-h'].forEach(function (v) { el.style.removeProperty(v); });
});
seasonSnowKeys = new WeakMap();
}
function seasonSnowRedoAll() {
seasonSnowKeys = new WeakMap();
seasonSnowScanSoon();
}
function seasonSnowScanSoon() {
if (seasonSnowTimer) clearTimeout(seasonSnowTimer);
seasonSnowTimer = setTimeout(seasonSnowScan, 250);
}
function seasonSnowScan() {
seasonSnowTimer = null;
if (!seasonCurrent().winter || !seasonSnowOn()) return;
document.querySelectorAll(SEASON_TEXT_SNOW + ', ' + SEASON_TILE_SNOW).forEach(function (el) {
if (seasonSnowIO) seasonSnowIO.observe(el); 
seasonSnowUpdate(el);
});
}

function seasonRandom(text) {
var h = 2166136261;
for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
return function () {
h += 0x6D2B79F5;
var t = h;
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function seasonSnowUpdate(el) {
if (!seasonCurrent().winter || !seasonSnowOn() || !el.isConnected) return;
var tile = el.matches(SEASON_TILE_SNOW);

if (!tile && SEASON_CJK_TEXT.test(el.textContent || '')) {
if (el.classList.contains('pinn-snowy') || el.style.getPropertyValue('--pinn-snow')) {
el.classList.remove('pinn-snowy');
['--pinn-snow', '--pinn-snow-pad', '--pinn-snow-w', '--pinn-snow-h'].forEach(function (v) { el.style.removeProperty(v); });
}
return;
}
var box = el.getBoundingClientRect();
if (box.width < 2 || box.height < 2) return; 
var dark = document.documentElement.classList.contains('dark');
var xmas = seasonCurrent().xmas && seasonOn('deco');
var key = [tile ? 'tile' : el.textContent, Math.round(box.width), Math.round(box.height), dark, xmas,
tile ? '' : getComputedStyle(el).font].join('|');
if (seasonSnowKeys.get(el) === key && el.classList.contains('pinn-snowy')) return;
seasonSnowKeys.set(el, key);
var res = tile ? seasonTileSnow(el, box, dark) : seasonTextSnow(el, box, dark, xmas && !el.matches(SEASON_NO_HOLLY));
if (!res) {
el.classList.remove('pinn-snowy');
return;
}
el.style.setProperty('--pinn-snow', 'url("data:image/svg+xml,' + encodeURIComponent(res.svg) + '")');
el.style.setProperty('--pinn-snow-pad', res.pad + 'px');
el.style.setProperty('--pinn-snow-w', res.w + 'px');
el.style.setProperty('--pinn-snow-h', res.h + 'px');
el.classList.add('pinn-snowy');
}



function seasonSnowPath(tops, step, hMax, rnd, sink) {
var n = tops.length, h = new Array(n).fill(0), i, j;
var ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, f1 = 0.55 + rnd() * 0.5, f2 = 1.6 + rnd() * 0.9;
var k = Math.max(1, Math.round(1.2 / step));
for (i = 0; i < n; i++) {
if (tops[i] === null) continue;
var l = i, r = i;
for (j = 1; j <= k; j++) { if (i - j >= 0 && tops[i - j] !== null) l = i - j; else break; }
for (j = 1; j <= k; j++) { if (i + j < n && tops[i + j] !== null) r = i + j; else break; }
var slope = r > l ? Math.abs(tops[r] - tops[l]) / ((r - l) * step) : 1;
var flat = Math.max(0, 1 - slope / 0.9);
flat = flat * flat * (3 - 2 * flat);
var x = i * step / Math.max(hMax, 1);
var bump = 0.8 + 0.2 * Math.sin(x * f1 + ph1) + 0.12 * Math.sin(x * f2 + ph2);
h[i] = hMax * flat * bump;
}

var rad = Math.max(1, Math.round(hMax * 0.7 / step)), soft = h.slice();
for (i = 0; i < n; i++) {
if (tops[i] === null) continue;
var sum = 0, cnt = 0;
for (j = -rad; j <= rad; j++) {
var q = i + j;
if (q < 0 || q >= n || tops[q] === null) continue;
sum += h[q]; cnt++;
}
soft[i] = Math.min(h[i] * 1.15 + 0.2, sum / cnt);
}

var minH = Math.max(0.35, hMax * 0.12), d = '', edge = '';
i = 0;
while (i < n) {
if (tops[i] === null || soft[i] < minH) { i++; continue; }
var a = i;
while (i < n && tops[i] !== null && soft[i] >= minH * 0.6) i++;
var b = i - 1;
var pts = [];
var over = function (from, dir) {
var m = Math.round(Math.min(soft[from] * 0.5, 1.6) / step);
var res = [];
for (var s2 = 1; s2 <= m; s2++) {
var q2 = from + dir * s2;
if (q2 < 0 || q2 >= n || tops[q2] !== null) break;
res.push({ x: q2, t: tops[from] + s2 * step * 0.6, h: soft[from] * (1 - s2 / (m + 1)) });
}
return res;
};
var left = over(a, -1).reverse(), right = over(b, 1);
left.forEach(function (p) { pts.push(p); });
for (j = a; j <= b; j++) pts.push({ x: j, t: tops[j], h: soft[j] });
right.forEach(function (p) { pts.push(p); });
if (pts.length < 2) continue;
var every = Math.max(1, Math.round(1 / step)), top = [], bottom = [];
for (j = 0; j < pts.length; j++) {
if (j % every && j !== pts.length - 1) continue;
var px = (pts[j].x * step + step / 2).toFixed(1);
top.push(px + ' ' + (pts[j].t - pts[j].h).toFixed(1));
bottom.push(px + ' ' + (pts[j].t + sink).toFixed(1));
}
d += 'M' + top.join('L') + 'L' + bottom.reverse().join('L') + 'Z';
edge += 'M' + top.join('L');
}
return { d: d, edge: edge, h: soft };
}
var SEASON_HOLLY = '<path d="M12 11C9 7 4 6 1 8C3 9 3 11 2 13C5 12 6 14 7 15C9 13 11 13 12 11Z" fill="#2f7a43"/>'
+ '<path d="M12 11C15 7 20 6 23 8C21 9 21 11 22 13C19 12 18 14 17 15C15 13 13 13 12 11Z" fill="#276b39"/>'
+ '<circle cx="10" cy="7" r="2.6" fill="#d1263b"/><circle cx="14.2" cy="6.4" r="2.6" fill="#e23447"/>'
+ '<circle cx="12.2" cy="3.4" r="2.4" fill="#c41d33"/><circle cx="13" cy="2.7" r=".7" fill="#fff" opacity=".7"/>';



function seasonSnowSvg(w, h, paths, edge, extra, dark, fill) {
var line = '<path d="' + paths + '" fill="none" stroke="' + (dark ? '#9fb6ca' : '#8aa6bf') + '" stroke-width=".75" stroke-linejoin="round"/>';
var shade = fill ? '' : '<path d="' + paths + '" fill="url(#ps)"/>';
var defs = fill ? '' : '<defs><linearGradient id="ps" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/>'
+ '<stop offset="1" stop-color="#c9dae9"/></linearGradient></defs>';
return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + defs
+ '<path d="' + paths + '" fill="' + (fill || '#ffffff') + '"/>' + shade + line + (extra || '') + '</svg>';
}

function seasonTextSnow(el, box, dark, holly) {
var cs = getComputedStyle(el);
var size = parseFloat(cs.fontSize) || 16;
var pad = Math.ceil(size * 0.45);
var w = Math.ceil(box.width) + 2, h = Math.ceil(box.height) + pad;
if (w > 2400 || h > 600) return null;
var S = 2;
if (!seasonSnowCanvas) seasonSnowCanvas = document.createElement('canvas');
var cv = seasonSnowCanvas;
cv.width = w * S; cv.height = h * S;
var ctx = cv.getContext('2d', { willReadFrequently: true });
if (!ctx) return null;
ctx.setTransform(S, 0, 0, S, 0, 0);
ctx.clearRect(0, 0, w, h);
ctx.fillStyle = '#000';
ctx.textBaseline = 'alphabetic';
var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
var range = document.createRange();
var lines = [], node, count = 0;
while ((node = walker.nextNode()) && count < 120) {
var pcs = getComputedStyle(node.parentElement);
if (pcs.visibility === 'hidden') continue;
ctx.font = pcs.fontStyle + ' ' + pcs.fontWeight + ' ' + pcs.fontSize + ' ' + pcs.fontFamily;
var upper = pcs.textTransform === 'uppercase';
var text = node.data;
for (var i = 0; i < text.length && count < 120; i++) {
var code = text.charCodeAt(i);
var len = (code >= 0xD800 && code <= 0xDBFF) ? 2 : 1;
var ch = text.substr(i, len);
i += len - 1;
if (/\s/.test(ch) || !SEASON_SNOW_LETTER.test(ch)) continue;
range.setStart(node, i - len + 1); range.setEnd(node, i + 1);
var rects = range.getClientRects();
if (!rects.length || rects[0].width < 0.5) continue;
var rc = rects[0];
var m = ctx.measureText(upper ? ch.toUpperCase() : ch);
var asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
var base = (asc && desc) ? rc.top + rc.height * asc / (asc + desc) : rc.top + rc.height * 0.8;
var x = rc.left - box.left, y = base - box.top + pad;
ctx.fillText(upper ? ch.toUpperCase() : ch, x, y);
count++;

var line = null;
for (var L = 0; L < lines.length; L++) if (Math.abs(lines[L].base - y) < size * 0.4) { line = lines[L]; break; }
if (!line) { line = { base: y, top: rc.top - box.top + pad, x0: x, x1: x + rc.width, glyphs: [] }; lines.push(line); }
line.glyphs.push([x, x + rc.width]);
line.top = Math.min(line.top, rc.top - box.top + pad);
line.x0 = Math.min(line.x0, x); line.x1 = Math.max(line.x1, x + rc.width);
}
}
if (!count) return null;
var img = ctx.getImageData(0, 0, cv.width, cv.height).data;
var cols = w * S, step = 1 / S, rnd = seasonRandom(el.textContent);
var hMax = size * 0.2, d = '', edge = '', extra = '';
lines.forEach(function (line, li) {
var tops = new Array(cols).fill(null);
var y0 = Math.max(0, Math.floor(line.top * S)), y1 = Math.min(cv.height, Math.ceil((line.base + size * 0.35) * S));
var c0 = Math.max(0, Math.floor(line.x0 * S) - 2), c1 = Math.min(cols, Math.ceil(line.x1 * S) + 2);
for (var c = c0; c < c1; c++) {
for (var y = y0; y < y1; y++) {
if (img[(y * cols + c) * 4 + 3] > 110) { tops[c] = y / S; break; }
}
}


line.glyphs.forEach(function (g) {
var a = Math.max(c0, Math.floor(g[0] * S)), b = Math.min(c1, Math.ceil(g[1] * S));
var hi = Infinity, q;
for (q = a; q < b; q++) if (tops[q] !== null && tops[q] < hi) hi = tops[q];
if (hi === Infinity) return;
for (q = a; q < b; q++) if (tops[q] !== null && tops[q] > hi + size * 0.3) tops[q] = null;
});
var res = seasonSnowPath(tops, step, hMax, rnd, 0.6);
d += res.d;
edge += res.edge;
if (holly && li === 0) {

var best = -1, bh = 0, lim = c0 + (c1 - c0) * 0.6;
for (var q = c0; q < lim; q++) if (tops[q] !== null && res.h[q] > bh) { bh = res.h[q]; best = q; }
if (best >= 0 && bh > hMax * 0.4) {
var hs = size * 0.55 / 24;
var hx = best * step - 12 * hs, hy = tops[best] - res.h[best] - 12 * hs;
extra = '<g transform="translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ') scale(' + hs.toFixed(3) + ')">' + SEASON_HOLLY + '</g>';
}
}
});
if (!d) return null;
return { svg: seasonSnowSvg(w, h, d, edge, extra, dark), pad: pad, w: w, h: h };
}

function seasonTileSnow(el, box, dark) {
var w = Math.round(box.width), radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
var pad = 22, h = pad + Math.min(radius, 30) + 12, step = 0.5;
var idx = Array.prototype.indexOf.call(el.parentNode ? el.parentNode.children : [], el);
var rnd = seasonRandom('tile' + idx + (el.textContent || '').trim().slice(0, 20));
var n = Math.round(w / step), tops = new Array(n);
for (var i = 0; i < n; i++) {
var x = i * step + step / 2, t = 0;
if (x < radius) t = radius - Math.sqrt(Math.max(0, radius * radius - (radius - x) * (radius - x)));
else if (x > w - radius) t = radius - Math.sqrt(Math.max(0, radius * radius - (x - (w - radius)) * (x - (w - radius))));
tops[i] = t + pad;
}
var res = seasonSnowPath(tops, step, 10 + rnd() * 7, rnd, 1.5);
if (!res.d) return null;

var drops = '', count = 1 + Math.floor(rnd() * 3);
for (var k = 0; k < count; k++) {
var dx = radius + rnd() * Math.max(10, w - 2 * radius);
var len = 3 + rnd() * 6, y = pad + 1;
drops += 'M' + (dx - 2.6).toFixed(1) + ' ' + y + 'Q' + (dx - 2.4).toFixed(1) + ' ' + (y + len).toFixed(1) + ' ' + dx.toFixed(1)
+ ' ' + (y + len + 1.8).toFixed(1) + 'Q' + (dx + 2.4).toFixed(1) + ' ' + (y + len).toFixed(1) + ' ' + (dx + 2.6).toFixed(1) + ' ' + y + 'Z';
}
var defs = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (dark ? '#ffffff' : '#f2f7fb') + '"/>'
+ '<stop offset=".55" stop-color="' + (dark ? '#ffffff' : '#eaf1f7') + '"/><stop offset="1" stop-color="#d5e2ee"/></linearGradient></defs>';
var dropsSvg = '<path d="' + drops + '" fill="#ffffff" stroke="#a9bfd1" stroke-width=".7"/>';
var svg = seasonSnowSvg(w, h, res.d, res.edge, dropsSvg, dark, 'url(#g)').replace('<path', defs + '<path');
return { svg: svg, pad: pad, w: w, h: h };
}

function seasonReadParts(off, winter, xmas) {
seasonOff = {};
String(off || '').split(',').forEach(function (k) { if (SEASON_PARTS.indexOf(k) >= 0) seasonOff[k] = true; });
seasonRange = { winter: seasonCleanRange(winter, SEASON_DEFAULT.winter), xmas: seasonCleanRange(xmas, SEASON_DEFAULT.xmas) };
}
function seasonOffText() { return SEASON_PARTS.filter(function (k) { return seasonOff[k]; }).join(','); }
function seasonStoreDevice() {
try {
localStorage.setItem(SEASON_DEVICE_KEY, seasonFx ? '1' : '0');
localStorage.setItem(SEASON_PARTS_KEY, JSON.stringify({ off: seasonOffText(), winter: seasonRange.winter, xmas: seasonRange.xmas }));
} catch (e) {   }
}

function seasonLoad(w) {
seasonFx = !(w && w.seasonFx === false);
seasonReadParts(w && w.seasonOff, w && w.seasonWinter, w && w.seasonXmas);
seasonStoreDevice();
seasonApply();
seasonSyncInputs();
}

function seasonDesignValues() {
return { seasonFx: seasonFx, seasonOff: seasonOffText(), seasonWinter: seasonRange.winter, seasonXmas: seasonRange.xmas };
}
function seasonSyncInputs() {
var t = document.getElementById('seasonFxToggle');
if (t) t.checked = seasonFx;
var box = document.getElementById('seasonBtns');
if (box) box.style.opacity = seasonFx ? '' : '0.5';

var fmt = function (range) {
var p = range.split('|');
var d = function (md) {
var x = new Date(2000, Number(md.slice(0, 2)) - 1, Number(md.slice(3, 5)));
try { return x.toLocaleDateString(typeof sysLocale === 'function' ? sysLocale() : undefined, { day: 'numeric', month: 'short' }); }
catch (e) { return md.slice(3, 5) + '.' + md.slice(0, 2) + '.'; }
};
return d(p[0]) + ' – ' + d(p[1]);
};
var w = document.getElementById('seasonWinterRange');
if (w) w.textContent = fmt(seasonRange.winter);
var x = document.getElementById('seasonXmasRange');
if (x) x.textContent = fmt(seasonRange.xmas);
}
 
var seasonModalKind = '';
var SEASON_MODAL_PARTS = { winter: ['snow', 'flurry', 'land'], xmas: ['lights', 'deco', 'santa'] };

function seasonFillSelects() {
var monthSel = ['seasonFromM', 'seasonToM'], daySel = ['seasonFromD', 'seasonToD'];
daySel.forEach(function (id) {
var el = document.getElementById(id);
if (!el || el.options.length) return;
for (var d = 1; d <= 31; d++) el.add(new Option(String(d), ('0' + d).slice(-2)));
});
monthSel.forEach(function (id) {
var el = document.getElementById(id);
if (!el || el.options.length) return;
for (var m = 1; m <= 12; m++) {
var name = String(m);
try { name = new Date(2000, m - 1, 1).toLocaleDateString(typeof sysLocale === 'function' ? sysLocale() : undefined, { month: 'long' }); } catch (e) { name = String(m); }
el.add(new Option(name, ('0' + m).slice(-2)));
}
});
}
function seasonOpenModal(kind) {
seasonModalKind = kind;
seasonFillSelects();
var range = seasonRange[kind].split('|');
document.getElementById('seasonModalTitle').textContent = tk(kind === 'winter' ? 'settings.season.winter' : 'settings.season.xmas');
document.getElementById('seasonFromM').value = range[0].slice(0, 2);
document.getElementById('seasonFromD').value = range[0].slice(3, 5);
document.getElementById('seasonToM').value = range[1].slice(0, 2);
document.getElementById('seasonToD').value = range[1].slice(3, 5);
document.querySelectorAll('#seasonModal [data-season-part]').forEach(function (row) {
var part = row.getAttribute('data-season-part');
var mine = SEASON_MODAL_PARTS[kind].indexOf(part) >= 0;
row.classList.toggle('hidden', !mine);
var input = row.querySelector('input');
if (input) input.checked = !seasonOff[part];
});
pinnModalToTop('seasonModal').classList.remove('hidden');
}
function seasonCloseModal() {
var m = document.getElementById('seasonModal');
if (m) m.classList.add('hidden');
seasonModalKind = '';
}
function seasonSaveModal() {
var kind = seasonModalKind;
if (!kind) return;
var v = function (id) { return document.getElementById(id).value; };
seasonRange[kind] = seasonCleanRange(v('seasonFromM') + '-' + v('seasonFromD') + '|' + v('seasonToM') + '-' + v('seasonToD'), SEASON_DEFAULT[kind]);
SEASON_MODAL_PARTS[kind].forEach(function (part) {
var input = document.querySelector('#seasonModal [data-season-part="' + part + '"] input');
if (!input) return;
if (input.checked) delete seasonOff[part];
else seasonOff[part] = true;
});
seasonStoreDevice();
seasonLastFlurry = 0;
seasonSnowRedoAll();
seasonApply();
seasonSyncInputs();
if (typeof savePersonalDesign === 'function') savePersonalDesign();
seasonCloseModal();
}
function seasonResetModal() {
var kind = seasonModalKind;
if (!kind) return;
var range = SEASON_DEFAULT[kind].split('|');
document.getElementById('seasonFromM').value = range[0].slice(0, 2);
document.getElementById('seasonFromD').value = range[0].slice(3, 5);
document.getElementById('seasonToM').value = range[1].slice(0, 2);
document.getElementById('seasonToD').value = range[1].slice(3, 5);
document.querySelectorAll('#seasonModal [data-season-part] input').forEach(function (input) { input.checked = true; });
}
function seasonPreview() {
seasonPreviewUntil = Date.now() + 60000;
seasonLastFlurry = 0;
seasonApply();
seasonFlurry();
setTimeout(seasonSanta, 1500);
if (seasonPreviewTimer) clearTimeout(seasonPreviewTimer);
seasonPreviewTimer = setTimeout(function () {
seasonPreviewTimer = null;
seasonPreviewUntil = 0;
seasonApply();
}, 60500);
}

function seasonLogoTap() {
if (!seasonCurrent().winter) return;
seasonLastFlurry = 0;
seasonFlurry();
if (seasonCurrent().xmas && seasonOn('santa') && Math.random() < 0.5) setTimeout(seasonSanta, 900);
}
(function seasonInit() {
try { seasonFx = localStorage.getItem(SEASON_DEVICE_KEY) !== '0'; } catch (e) { seasonFx = true; }
try {
var dev = JSON.parse(localStorage.getItem(SEASON_PARTS_KEY) || 'null') || {};
seasonReadParts(dev.off, dev.winter, dev.xmas);
} catch (e) { seasonReadParts('', '', ''); }
var toggle = document.getElementById('seasonFxToggle');
if (toggle) {
toggle.addEventListener('change', function () {
seasonFx = !!toggle.checked;
seasonStoreDevice();
seasonLastFlurry = 0;
seasonStarted = false;
seasonApply();
seasonSyncInputs();
if (typeof savePersonalDesign === 'function') savePersonalDesign();
});
}
var wBtn = document.getElementById('seasonWinterBtn');
if (wBtn) wBtn.addEventListener('click', function () { seasonOpenModal('winter'); });
var xBtn = document.getElementById('seasonXmasBtn');
if (xBtn) xBtn.addEventListener('click', function () { seasonOpenModal('xmas'); });
var save = document.getElementById('seasonModalSave');
if (save) save.addEventListener('click', seasonSaveModal);
var cancel = document.getElementById('seasonModalCancel');
if (cancel) cancel.addEventListener('click', seasonCloseModal);
var reset = document.getElementById('seasonModalReset');
if (reset) reset.addEventListener('click', seasonResetModal);
var modal = document.getElementById('seasonModal');
if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) seasonCloseModal(); });
var btn = document.getElementById('seasonPreviewBtn');
if (btn) btn.addEventListener('click', seasonPreview);
document.querySelectorAll('.pinn-logo-wrap').forEach(function (el) { el.addEventListener('click', seasonLogoTap); });
document.addEventListener('visibilitychange', function () {
if (document.hidden) { seasonHiddenAt = Date.now(); return; }
var away = seasonHiddenAt ? Date.now() - seasonHiddenAt : 0;
seasonHiddenAt = 0;
seasonApply();
if (away >= SEASON_BREAK_MS) seasonFlurry();
});
seasonApply();
seasonSyncInputs();
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('winterlook');

;/* js/streaks.js */


const SR_STORE = 'pinn.streaks';
const SR_FIXED = [3, 7, 30, 100, 200, 300, 365];
let srState = {};
let srOff = [];
let srQueue = [];
let srShowing = false;
let srCheckTimer = 0;
let srLoaded = false;
 

function srMedalsUpTo(n) {
const out = SR_FIXED.filter(t => t <= n);
for (let t = 400; t <= n; t += 100) out.push(t);
return out;
}
function srNextMedal(n) {
const f = SR_FIXED.find(t => t > n);
if (f) return f;
return Math.max(400, (Math.floor(n / 100) + 1) * 100);
}
function srDaysText(n) {
if (n === 365) return tk('sr.year');
return tk('sr.days', { n: n });
}
 
function srToday() { return isoDate(new Date()); }
function srShift(day, delta) {
const d = new Date(day + 'T12:00:00');
d.setDate(d.getDate() + delta);
return isoDate(d);
}
function srDiff(a, b) { 
return Math.round((new Date(b + 'T12:00:00') - new Date(a + 'T12:00:00')) / 86400000);
}
 
function srValid(id) { return typeof id === 'string' && /^[a-z][a-z0-9_]{0,23}(:[A-Za-z0-9_-]{1,40})?$/.test(id); }
function srParse(list) {
const out = {};
(Array.isArray(list) ? list : []).forEach(line => {
const p = String(line || '').split('|');
if (p.length < 5 || !srValid(p[0]) || !/^\d{4}-\d{2}-\d{2}$/.test(p[2])) return;
const n = x => Math.max(0, Math.min(100000, parseInt(x, 10) || 0));
out[p[0]] = { c: n(p[1]), l: p[2], b: n(p[3]), s: n(p[4]) };
});
return out;
}
function srPack(state) {
return Object.keys(state).sort((a, b) => (state[b].l || '').localeCompare(state[a].l || '')).slice(0, 30).map(id => {
const s = state[id];
return [id, s.c, s.l, s.b, s.s].join('|');
});
}
function srReadLocal() {
try {
const raw = JSON.parse(localStorage.getItem(SR_STORE + '.' + srWho()) || 'null');
return raw && typeof raw === 'object' ? { state: srParse(raw.state), off: Array.isArray(raw.off) ? raw.off : [] } : null;
} catch (e) { return null; }
}
function srWriteLocal() {
try { localStorage.setItem(SR_STORE + '.' + srWho(), JSON.stringify({ state: srPack(srState), off: srOff })); } catch (e) {   }
}
function srWho() {
try { const u = currentUser(); return u && u.id ? u.id : 'device'; } catch (e) { return 'device'; }
}

function srMerge(a, b) {
const out = Object.assign({}, a);
Object.keys(b).forEach(id => {
const x = out[id], y = b[id];
if (!x || y.l > x.l || (y.l === x.l && y.c > x.c)) out[id] = Object.assign({}, y, { b: Math.max(y.b, x ? x.b : 0) });
else out[id].b = Math.max(x.b, y.b);
});
return out;
}

function srApplyPrefs(w) {
w = w || {};
const local = srReadLocal();
srLoaded = true;
srState = srMerge(local ? local.state : {}, srParse(w.srState));
const off = Array.isArray(w.srOff) ? w.srOff : (local ? local.off : []);
srOff = off.filter((a, i, all) => typeof a === 'string' && /^[a-z][a-z0-9_]{0,23}$/.test(a) && all.indexOf(a) === i).slice(0, 20);
srWriteLocal();
srRenderSettings();
srCheckSoon(1500);
}
function srDesignValues() {
return { srState: srPack(srState), srOff: srOff.slice(0, 20) };
}
function srSave() {
srWriteLocal();
try { if (typeof savePersonalDesign === 'function' && currentUser()) savePersonalDesign(); } catch (e) {   }
}
 

function srTasksMet(day) {
if (day !== srToday()) return null;
const me = typeof currentMember === 'function' ? currentMember() : null;
if (!me || typeof deriveTasks !== 'function') return null;
const mine = deriveTasks().filter(t => {
if (typeof taskDoneOverrides !== 'undefined' && taskDoneOverrides.has(t.id)) t.done = taskDoneOverrides.get(t.id);
return t.dueDate === day && assigneesForTask(t).some(m => m.id === me.id);
});
return mine.length > 0 && mine.every(t => t.done);
}
function srSources() {
const out = [];
try {
if (typeof currentMember === 'function' && currentMember() && !(typeof isCurrentUserGuest === 'function' && isCurrentUserGuest())) {
out.push({ id: 'tasks', area: 'tasks', icon: '✅', label: tk('sr.a.tasks'), met: srTasksMet, lookback: 0, mine: true });
}
} catch (e) {   }
try {
if (typeof paCallAll === 'function') {
paCallAll('streak.sources').forEach(list => (Array.isArray(list) ? list : []).forEach(s => {
if (s && srValid(s.id) && typeof s.met === 'function' && /^[a-z][a-z0-9_]{0,23}$/.test(s.area || '')) out.push(s);
}));
}
} catch (e) {   }
return out;
}
function srAreaOn(area) { return !srOff.includes(area); }
 
function srMet(src, day) {
try { return src.met(day) === true; } catch (e) { return false; }
}
function srCount(src) {
const today = srToday();
let changed = false;
[srShift(today, -1), today].forEach(day => {
if (!srMet(src, day)) return;
const st = srState[src.id] || { c: 0, l: '', b: 0, s: 0 };
if (st.l && st.l >= day) return;

let run = 1;
const back = Math.max(0, Math.min(400, Number(src.lookback) || 0));
for (let k = 1; k <= back; k++) { if (srMet(src, srShift(day, -k))) run++; else break; }
let c, keep = false;
if (st.l && srDiff(st.l, day) === 1) { c = st.c + 1; keep = true; }
else if (st.l && srDiff(st.l, day) <= run) { c = st.c + srDiff(st.l, day); keep = true; }
else c = run;
srState[src.id] = { c: c, l: day, b: Math.max(st.b || 0, c), s: keep ? (st.s || 0) : 0 };
changed = true;
});
return changed;
}

function srCurrent(id) {
const st = srState[id];
if (!st || !st.l) return 0;
return srDiff(st.l, srToday()) <= 1 ? st.c : 0;
}
function srCheck() {
clearTimeout(srCheckTimer);
if (!(typeof currentUser === 'function' && currentUser()) && !(typeof isDashboardDevice === 'function' && isDashboardDevice())) return;
if (!srLoaded) {
const local = srReadLocal();
if (local) { srState = local.state; srOff = local.off; }
srLoaded = true;
}
let changed = false;
srSources().forEach(src => {
if (srCount(src)) changed = true;
const st = srState[src.id];
if (!st || srCurrent(src.id) === 0) return;
const medals = srMedalsUpTo(st.c).filter(t => t > (st.s || 0));
if (!medals.length) return;
st.s = medals[medals.length - 1];
changed = true;
if (srAreaOn(src.area) && src.mine !== false) srQueue.push({ icon: String(src.icon || '🏅'), label: String(src.label || ''), n: st.s });
});
if (changed) { srSave(); srRenderSettings(); }
srNext();
}
function srCheckSoon(ms) {
clearTimeout(srCheckTimer);
srCheckTimer = setTimeout(srCheck, ms == null ? 400 : ms);
}
 
function srNext() {
if (srShowing || !srQueue.length) return;

if (document.getElementById('allDoneCelebrate') || document.querySelector('.kid-celebrate')) { setTimeout(srNext, 1200); return; }
srShowing = true;
srShow(srQueue.shift());
}
function srShow(m) {
const box = document.createElement('div');
box.className = 'sr-celebrate';
box.setAttribute('role', 'dialog');
const inner = document.createElement('div');
inner.className = 'sr-box';
const medal = document.createElement('div');
medal.className = 'sr-medal ' + srTier(m.n);
medal.innerHTML = '<span class="sr-ribbon sr-ribbon-l"></span><span class="sr-ribbon sr-ribbon-r"></span><span class="sr-disc"><span class="sr-shine"></span><span class="sr-ico"></span><span class="sr-num"></span></span>';
medal.querySelector('.sr-ico').textContent = m.icon;
medal.querySelector('.sr-num').textContent = String(m.n);
const title = document.createElement('div');
title.className = 'font-head text-2xl mt-3';
title.textContent = tk('sr.medalTitle', { days: srDaysText(m.n) });
const sub = document.createElement('div');
sub.className = 'text-sm text-ink/60 mt-1';
sub.textContent = m.label;
const next = document.createElement('div');
next.className = 'sr-next';
next.textContent = tk('sr.next', { days: srDaysText(srNextMedal(m.n)) });
inner.append(medal, title, sub, next);
box.appendChild(inner);
const dismiss = () => {
if (!box.isConnected) return;
box.classList.add('out');
setTimeout(() => { box.remove(); srShowing = false; srNext(); }, 260);
};
box.addEventListener('click', dismiss);
document.body.appendChild(box);
setTimeout(dismiss, 5200);
if (navigator.vibrate) { try { navigator.vibrate([40, 70, 40, 70, 120]); } catch (e) {   } }
try { if (typeof kidConfettiRain === 'function') kidConfettiRain(); } catch (e) {   }
try { if (typeof kidPlaySound === 'function') kidPlaySound('win'); } catch (e) {   }
}

function srTier(n) {
if (n <= 7) return 'sr-bronze';
if (n <= 100) return 'sr-silver';
if (n <= 300) return 'sr-gold';
if (n === 365) return 'sr-year';
return 'sr-diamond';
}
 
function srRenderSettings() {
const box = document.getElementById('srSettingsBox');
if (!box) return;
const card = document.getElementById('settingsStreakAccordion');
const guest = typeof isCurrentUserGuest === 'function' && isCurrentUserGuest();
if (card) card.classList.toggle('hidden', guest || !(typeof currentUser === 'function' && currentUser()));
box.textContent = '';
const intro = document.createElement('p');
intro.className = 'text-xs text-ink/50 mb-3';
intro.textContent = tk('sr.intro');
box.appendChild(intro);

const areas = {};
srSources().forEach(s => {
const a = areas[s.area] || (areas[s.area] = { area: s.area, icon: s.icon, label: s.areaLabel || s.label, cur: 0, best: 0 });
a.cur = Math.max(a.cur, srCurrent(s.id));
a.best = Math.max(a.best, (srState[s.id] || {}).b || 0);
});
const list = Object.values(areas);
if (!list.length) {
const p = document.createElement('p');
p.className = 'text-sm text-ink/50';
p.textContent = tk('sr.none');
box.appendChild(p);
return;
}
list.forEach(a => {
const row = document.createElement('label');
row.className = 'sr-row';
const ico = document.createElement('span');
ico.className = 'sr-row-ico';
ico.textContent = String(a.icon || '🏅');
const txt = document.createElement('span');
txt.className = 'sr-row-txt';
const name = document.createElement('span');
name.className = 'sr-row-name';
name.textContent = String(a.label || '');
const info = document.createElement('small');
info.textContent = a.cur ? tk('sr.current', { days: srDaysText(a.cur) }) : tk('sr.noRun');
if (a.best) info.textContent += ' · ' + tk('sr.best', { days: srDaysText(a.best) });
txt.append(name, info);
const medals = document.createElement('span');
medals.className = 'sr-row-medals';
srMedalsUpTo(a.best).slice(-4).forEach(t => {
const mm = document.createElement('span');
mm.className = 'sr-mini ' + srTier(t);
mm.textContent = String(t);
medals.appendChild(mm);
});
const sw = document.createElement('input');
sw.type = 'checkbox';
sw.className = 'sr-switch';
sw.checked = srAreaOn(a.area);
sw.setAttribute('aria-label', String(a.label || ''));
sw.addEventListener('change', () => {
srOff = srOff.filter(x => x !== a.area);
if (!sw.checked) srOff.push(a.area);
srSave();
});
row.append(ico, txt, medals, sw);
box.appendChild(row);
});
}
 
window.pinnStreak = { check: () => srCheckSoon(600), medals: srMedalsUpTo };
document.addEventListener('visibilitychange', () => { if (!document.hidden) srCheckSoon(1200); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('streaks');

;/* js/returnkey.js */


const ZT_MARK = 'pinnBack';
const ZT_CLOSERS = '[data-tk="common.cancel"], [data-tk="common.close"], [aria-label="Close"], [aria-label="Schlie\u00dfen"]';
const ZT_CLOSE_TEXTS = ['✕', '×', '✖'];
const ZT_NOT_POPUP = '#kidGate, #bioLockScreen, [data-no-back]';
let ztHere = ''; 
let ztReturning = false; 
let ztAt = 0; 
let ztTimer = 0;
const ztSources = []; 
function ztAddLevels(src) {
if (src && typeof src.depth === 'function' && typeof src.step === 'function') ztSources.push(src);
}

function ztActive() {
try { return !!currentUser() && !isDashboardSession(); } catch (e) { return false; }
}
function ztHome() {
try { return isViewAllowed('overview') ? 'overview' : firstAllowedView(); } catch (e) { return 'overview'; }
}

function ztPosition() {
try { const n = history.state && history.state[ZT_MARK]; return typeof n === 'number' && n >= 0 ? n : -1; } catch (e) { return -1; }
}
 
function ztIsOpen(el) {
if (!el.isConnected || el.matches(ZT_NOT_POPUP) || el.closest(ZT_NOT_POPUP)) return false;
const popup = (typeof isPopupOverlay === 'function' && isPopupOverlay(el)) || el.matches('.hp-overlay:not(.hidden)');
if (!popup || !el.getClientRects().length) return false;
const s = getComputedStyle(el);
return s.visibility !== 'hidden' && s.pointerEvents !== 'none' && Number(s.opacity) > 0.01;
}

function ztPopups() {
try {
const z = (el) => Number(getComputedStyle(el).zIndex) || 0;

return Array.from(document.querySelectorAll('.fixed.inset-0, .hp-overlay')).filter(ztIsOpen).sort((a, b) => z(a) - z(b));
} catch (e) { return []; }
}
function ztCloseButton(popup) {
return Array.from(popup.querySelectorAll('button')).find(b => b.getClientRects().length && !b.disabled
&& (b.matches(ZT_CLOSERS) || ZT_CLOSE_TEXTS.includes(b.textContent.trim()))) || null;
}

function ztClosePopup(popup) {
let asked = false;
const confirmOfBrowser = window.confirm;
window.confirm = (...args) => { asked = true; return confirmOfBrowser.apply(window, args); };
try {
popup.click();
if (!asked && ztIsOpen(popup)) { const b = ztCloseButton(popup); if (b) b.click(); }
if (!asked && ztIsOpen(popup)) popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
} finally { window.confirm = confirmOfBrowser; }
}
 
function ztMenuOpen() { try { return !!sidebarOpen; } catch (e) { return false; } }
function ztCount(n) { n = Number(n); return n > 0 ? Math.floor(n) : 0; }
function ztInside() {
let sum = 0;
ztSources.forEach(s => { try { sum += ztCount(s.depth()); } catch (e) {   } });
try { if (typeof paCallAll === 'function') paCallAll('back.depth').forEach(n => { sum += ztCount(n); }); } catch (e) {   }
return sum;
}
function ztLevels() {
return ztActive() ? ztPageDepth() + ztInside() + ztPopups().length + (ztMenuOpen() ? 1 : 0) : 0;
}

function ztPageDepth() {
const home = ztHome();
return ztHere && ztHere !== home ? 1 : 0;
}
function ztStep() {
const open = ztPopups();
if (open.length) { ztClosePopup(open[open.length - 1]); return; }
if (ztMenuOpen()) { setSidebar(false); return; }
for (const s of ztSources) {
try { if (ztCount(s.depth())) { s.step(); return; } } catch (e) {   }
}
try {
if (typeof paCallAll === 'function' && paCallAll('back.depth').some(n => ztCount(n))) { paCallAll('back.step'); return; }
} catch (e) {   }

const home = ztHome();
if (ztHere && ztHere !== home) setView(home);
}

function ztSync() {
ztTimer = 0;
if (ztReturning) return; 
try {
const want = ztLevels();
for (let n = ztAt + 1; n <= want; n++) history.pushState({ [ZT_MARK]: n }, '');
if (want > ztAt) ztAt = want;
else if (want < ztAt) ztGoBack(ztAt - want);
else if (ztAt && ztPosition() < 0) history.replaceState({ [ZT_MARK]: ztAt }, ''); 
} catch (e) { console.warn('[back]', e); }
}
function ztGoBack(n) {
ztReturning = true;
ztAt = Math.max(0, ztAt - n);
history.go(-n);
setTimeout(() => { if (ztReturning) { ztReturning = false; ztLater(); } }, 1000); 
}
function ztLater(ms) { if (!ztTimer) ztTimer = setTimeout(ztSync, ms || 60); }
window.addEventListener('popstate', () => {
const pos = ztPosition();
if (ztReturning) { ztReturning = false; if (pos >= 0) ztAt = pos; ztLater(); return; }
const was = ztAt;
ztAt = pos >= 0 ? pos : Math.max(0, ztAt - 1);
if (!ztActive()) return;
try { if (ztAt < was && ztAt < ztLevels()) ztStep(); } catch (e) { console.warn('[back]', e); }
clearTimeout(ztTimer); ztTimer = 0;
ztLater(120); 
});
 
function ztOnView(name) {
ztHere = name;
ztLater();
}

function ztRefresh() { ztLater(); }


function ztCoreDepth() {
try {
if (currentView === 'household') return 1; 
if (currentView === 'family') {
let d = famTab !== 'overview' ? 1 : 0;
if (famDetailId) d += 1 + (famDetailMode === 'pass' && famPassFrom === 'profile' ? 1 : 0);
return d;
}
if (currentView === 'recipes' || currentView === 'overview') {

let d = recipeDetailCurrent ? 1 : 0;
if (currentView === 'recipes' && recipeListSource !== 'own') d += 1;
if (currentView === 'overview' && mobileOverviewTab !== 'calendar' && typeof isMobile === 'function' && isMobile()) d += 1;
return d;
}
if (currentView === 'lists') {
let d = listsTab !== 'shopping' ? 1 : 0;
if (listsDetailId) d += 1;
if (currentShoppingListId || currentShoppingPlanTaskId) {
d += 1;

if (currentShoppingListId && shoppingBackToPlanTaskId && shoppingPlanForTask(shoppingBackToPlanTaskId)) d += 1;
}
return d;
}
if (currentView === 'finance') {
let d = finTab !== 'expenses' ? 1 : 0;
if (finTab === 'savings' && finSavingsDepot) d += 1;
return d;
}
} catch (e) {   }
return 0;
}
function ztCoreStep() {
if (currentView === 'household') { setView('tasks'); return; }
if (currentView === 'family') {
if (famDetailId) {
if (famDetailMode === 'pass' && famPassFrom === 'profile') famDetailMode = 'profile';
else famDetailId = null;
renderFamily();
if (famPollWanted()) famStartPolling();
const sc = document.getElementById('famScroll');
if (sc) sc.scrollTop = 0;
return;
}
if (famTab !== 'overview') { famSetTab('overview'); return; }
return;
}
if (currentView === 'recipes' || currentView === 'overview') {
if (recipeDetailCurrent) { closeRecipeDetailPage(); renderRecipesForCurrentView(); return; }
if (currentView === 'recipes' && recipeListSource !== 'own') { setRecipeListSource('own'); return; }
if (currentView === 'overview' && mobileOverviewTab !== 'calendar' && typeof isMobile === 'function' && isMobile()) { mobileOverviewTab = 'calendar'; applyMobileOverviewTab(); return; }
return;
}
if (currentView === 'lists') {
if (currentShoppingListId || currentShoppingPlanTaskId) { showShoppingOverview(); return; }
if (listsDetailId) { lsBackToOverview(); return; }
if (listsTab !== 'shopping') { listsSetTab('shopping'); return; }
return;
}
if (currentView === 'finance') {
if (finTab === 'savings' && finSavingsDepot) { finOpenDepot(null); return; }
if (finTab !== 'expenses') { finSetTab('expenses'); return; }
}
}
ztAddLevels({ depth: ztCoreDepth, step: ztCoreStep });
window.pinnBack = Object.freeze({ isOn: () => ztActive(), refresh: ztRefresh });
(function ztStart() {

try {
const s = history.state || {};
const n = s[ZT_MARK] || s.zurueckTaste || s.meEinstellungen || 0;
if (n > 0) { ztReturning = true; history.go(-n); setTimeout(() => { ztReturning = false; ztLater(); }, 1000); }
} catch (e) {   }
const watch = () => {

new MutationObserver(() => ztLater()).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
window.addEventListener('resize', () => ztLater());
};
if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('returnkey');

;/* js/oldnames.js */


(function () {
'use strict';
function def(name, get, set) {
if (Object.prototype.hasOwnProperty.call(window, name)) return;
try { Object.defineProperty(window, name, { get: get, set: set, configurable: true }); } catch (e) {   }
}
def('abForEachKasse', () => abForEachFund, v => { abForEachFund = v; });
def('abOpenArt', () => abOpenKind, v => { abOpenKind = v; });
def('activeKasse', () => activeFund, v => { activeFund = v; });
def('activeKasseId', () => activeFundId, v => { activeFundId = v; });
def('aufgaben', () => taskRecords, v => { taskRecords = v; });
def('aufgabenLastRaw', () => taskRecordsLastRaw, v => { taskRecordsLastRaw = v; });
def('aufgabenLastRenderAt', () => taskRecordsLastRenderAt, v => { taskRecordsLastRenderAt = v; });
def('aufgabenLoaded', () => taskRecordsLoaded, v => { taskRecordsLoaded = v; });
def('aufgabenServer', () => taskRecordsServer, v => { taskRecordsServer = v; });
def('ausgaben', () => expenses, v => { expenses = v; });
def('ausgabenLoaded', () => expensesLoaded, v => { expensesLoaded = v; });
def('checkoutKasseId', () => checkoutFundId, v => { checkoutFundId = v; });
def('closeKasseEdit', () => closeFundEdit, v => { closeFundEdit = v; });
def('closeKassenModal', () => closeFundsModal, v => { closeFundsModal = v; });
def('closeKasseSettle', () => closeFundSettle, v => { closeFundSettle = v; });
def('closeShoppingStammModal', () => closeShoppingMainModal, v => { closeShoppingMainModal = v; });
def('deleteKasseFromEdit', () => deleteFundFromEdit, v => { deleteFundFromEdit = v; });
def('docKasseInfo', () => docFundInfo, v => { docFundInfo = v; });
def('docKasseInit', () => docFundInit, v => { docFundInit = v; });
def('docKasseName', () => docFundName, v => { docFundName = v; });
def('docKasseStart', () => docFundStart, v => { docFundStart = v; });
def('docKasseValue', () => docFundValue, v => { docFundValue = v; });
def('ERRLOG_BEREICHE', () => ERRLOG_AREAS);
def('errLogBereich', () => errLogArea, v => { errLogArea = v; });
def('famOrtungAllowed', () => famLocationAllowed, v => { famLocationAllowed = v; });
def('finIsKasseTab', () => finIsFundTab, v => { finIsFundTab = v; });
def('HOME_LAENDER', () => HOME_COUNTRIES, v => { HOME_COUNTRIES = v; });
def('homeBundesland', () => homeState, v => { homeState = v; });
def('KASSE_GUEST_COLORS', () => FUND_GUEST_COLORS);
def('KASSE_ICONS', () => FUND_ICONS);
def('kasseBalances', () => fundBalances, v => { fundBalances = v; });
def('kasseBookPurchase', () => fundBookPurchase, v => { fundBookPurchase = v; });
def('kasseById', () => fundById, v => { fundById = v; });
def('kasseCheckoutSetup', () => fundCheckoutSetup, v => { fundCheckoutSetup = v; });
def('kasseCheckoutSplitUi', () => fundCheckoutSplitUi, v => { fundCheckoutSplitUi = v; });
def('kasseDefaultId', () => fundDefaultId, v => { fundDefaultId = v; });
def('kasseDescribe', () => fundDescribe, v => { fundDescribe = v; });
def('kasseDisplayName', () => fundDisplayName, v => { fundDisplayName = v; });
def('kasseEditDraft', () => fundEditDraft, v => { fundEditDraft = v; });
def('kasseEditGuestsBind', () => fundEditGuestsBind, v => { fundEditGuestsBind = v; });
def('kasseEditGuestsHtml', () => fundEditGuestsHtml, v => { fundEditGuestsHtml = v; });
def('kasseFamilie', () => fundFamily, v => { fundFamily = v; });
def('kasseForList', () => fundForList, v => { fundForList = v; });
def('kasseGuestAvatar', () => fundGuestAvatar, v => { fundGuestAvatar = v; });
def('kasseGuestById', () => fundGuestById, v => { fundGuestById = v; });
def('kasseGuests', () => fundGuests, v => { fundGuests = v; });
def('kasseGuestUsed', () => fundGuestUsed, v => { fundGuestUsed = v; });
def('kasseHandleUrl', () => fundHandleUrl, v => { fundHandleUrl = v; });
def('kasseHaushalt', () => fundHousehold, v => { fundHousehold = v; });
def('kasseHaushaltId', () => fundHouseholdId, v => { fundHouseholdId = v; });
def('kasseIsGuestId', () => fundIsGuestId, v => { fundIsGuestId = v; });
def('kasseIsReal', () => fundIsReal, v => { fundIsReal = v; });
def('kasseIsShared', () => fundIsShared, v => { fundIsShared = v; });
def('kasseListModalSetup', () => fundListModalSetup, v => { fundListModalSetup = v; });
def('kasseListModalValue', () => fundListModalValue, v => { fundListModalValue = v; });
def('kasseMemberChip', () => fundMemberChip, v => { fundMemberChip = v; });
def('kasseMemberIds', () => fundMemberIds, v => { fundMemberIds = v; });
def('kassen', () => funds, v => { funds = v; });
def('KASSEN_RESCUE_STUFE', () => FUNDS_RESCUE_LEVEL);
def('kassenActiveMode', () => fundsActiveMode, v => { fundsActiveMode = v; });
def('kassenApplyActive', () => fundsApplyActive, v => { fundsApplyActive = v; });
def('kassenCacheRead', () => fundsCacheRead, v => { fundsCacheRead = v; });
def('kassenCacheWrite', () => fundsCacheWrite, v => { fundsCacheWrite = v; });
def('kassenCapture', () => fundsCapture, v => { fundsCapture = v; });
def('kassenErrorRender', () => fundsErrorRender, v => { fundsErrorRender = v; });
def('kasseNetError', () => fundNetError, v => { fundNetError = v; });
def('kasseNewGuestId', () => fundNewGuestId, v => { fundNewGuestId = v; });
def('kassenFilterEntries', () => fundsFilterEntries, v => { fundsFilterEntries = v; });
def('kassenFinanceHasContent', () => fundsFinanceHasContent, v => { fundsFinanceHasContent = v; });
def('kassenFlush', () => fundsFlush, v => { fundsFlush = v; });
def('kassenFlushing', () => fundsFlushing, v => { fundsFlushing = v; });
def('kassenFlushTimer', () => fundsFlushTimer, v => { fundsFlushTimer = v; });
def('kassenLastError', () => fundsLastError, v => { fundsLastError = v; });
def('kassenLoad', () => fundsLoad, v => { fundsLoad = v; });
def('kassenLoadedAt', () => fundsLoadedAt, v => { fundsLoadedAt = v; });
def('kassenLoading', () => fundsLoading, v => { fundsLoading = v; });
def('kassenOnFamilyData', () => fundsOnFamilyData, v => { fundsOnFamilyData = v; });
def('kassenPendingMemory', () => fundsPendingMemory, v => { fundsPendingMemory = v; });
def('kassenPendingRead', () => fundsPendingRead, v => { fundsPendingRead = v; });
def('kassenPendingWrite', () => fundsPendingWrite, v => { fundsPendingWrite = v; });
def('kassenReal', () => fundsReal, v => { fundsReal = v; });
def('kassenRealSorted', () => fundsRealSorted, v => { fundsRealSorted = v; });
def('kassenRerender', () => fundsRerender, v => { fundsRerender = v; });
def('kassenRescueKey', () => fundsRescueKey, v => { fundsRescueKey = v; });
def('kassenRescueRunning', () => fundsRescueRunning, v => { fundsRescueRunning = v; });
def('kassenRetryLater', () => fundsRetryLater, v => { fundsRetryLater = v; });
def('kassenRetryTimer', () => fundsRetryTimer, v => { fundsRetryTimer = v; });
def('kassenSendRescue', () => fundsSendRescue, v => { fundsSendRescue = v; });
def('kassenSeq', () => fundsSeq, v => { fundsSeq = v; });
def('kassenServer', () => fundsServer, v => { fundsServer = v; });
def('kassenSetActive', () => fundsSetActive, v => { fundsSetActive = v; });
def('kassenSorted', () => fundsSorted, v => { fundsSorted = v; });
def('kassenStashRescue', () => fundsStashRescue, v => { fundsStashRescue = v; });
def('kassenUserTag', () => fundsUserTag, v => { fundsUserTag = v; });
def('kasseOpenFromUrl', () => fundOpenFromUrl, v => { fundOpenFromUrl = v; });
def('kasseOwn', () => fundOwn, v => { fundOwn = v; });
def('kassePartById', () => fundPartById, v => { fundPartById = v; });
def('kassePendingOpen', () => fundPendingOpen, v => { fundPendingOpen = v; });
def('kassePeople', () => fundPeople, v => { fundPeople = v; });
def('kassePlanRowHtml', () => fundPlanRowHtml, v => { fundPlanRowHtml = v; });
def('kasseProfileAvatar', () => fundProfileAvatar, v => { fundProfileAvatar = v; });
def('kasseProfileName', () => fundProfileName, v => { fundProfileName = v; });
def('kasseRemoveLocal', () => fundRemoveLocal, v => { fundRemoveLocal = v; });
def('kasseSplitHint', () => fundSplitHint, v => { fundSplitHint = v; });
def('kasseSplitKasse', () => fundSplitFund);
def('kasseSplitLabel', () => fundSplitLabel, v => { fundSplitLabel = v; });
def('kasseSplitSetupExpense', () => fundSplitSetupExpense, v => { fundSplitSetupExpense = v; });
def('kasseSplitState', () => fundSplitState);
def('kasseSplitValue', () => fundSplitValue, v => { fundSplitValue = v; });
def('kasseStandard', () => fundDefault, v => { fundDefault = v; });
def('kasseUserIds', () => fundUserIds, v => { fundUserIds = v; });
def('kasseWorkingData', () => fundWorkingData, v => { fundWorkingData = v; });
def('kasseWorkingJson', () => fundWorkingJson, v => { fundWorkingJson = v; });
def('leaveKasseFromEdit', () => leaveFundFromEdit, v => { leaveFundFromEdit = v; });
def('loadAufgaben', () => loadTaskRecords, v => { loadTaskRecords = v; });
def('loadAusgaben', () => loadExpenses, v => { loadExpenses = v; });
def('loadPinnCalKonten', () => loadPinnCalAccounts, v => { loadPinnCalAccounts = v; });
def('LS_AUFGABEN_CACHE', () => LS_TASK_RECORDS_CACHE);
def('LS_KASSEN', () => LS_FUNDS);
def('LS_KASSEN_PENDING', () => LS_FUNDS_PENDING);
def('ntKasseBalanceHtml', () => ntFundBalanceHtml, v => { ntFundBalanceHtml = v; });
def('ntKasseName', () => ntFundName, v => { ntFundName = v; });
def('ntSwitchKasse', () => ntSwitchFund, v => { ntSwitchFund = v; });
def('ntTerminZ', () => ntEventZ, v => { ntEventZ = v; });
def('OFS_POLL_RUHE_MS', () => OFS_POLL_QUIET_MS, v => { OFS_POLL_QUIET_MS = v; });
def('onVtKasseChanged', () => onVtFundChanged, v => { onVtFundChanged = v; });
def('openKasseEdit', () => openFundEdit, v => { openFundEdit = v; });
def('openKassenModal', () => openFundsModal, v => { openFundsModal = v; });
def('openKasseSettle', () => openFundSettle, v => { openFundSettle = v; });
def('openShoppingStammModal', () => openShoppingMainModal, v => { openShoppingMainModal = v; });
def('PINN_EXPORT_TEXTE', () => PINN_EXPORT_TEXTS);
def('PINN_SETUP_TEXTE', () => PINN_SETUP_TEXTS);
def('pinnCalKonten', () => pinnCalAccounts, v => { pinnCalAccounts = v; });
def('pinnCalKontenErr', () => pinnCalAccountsErr, v => { pinnCalAccountsErr = v; });
def('pnReptilArt', () => pnReptileKind, v => { pnReptileKind = v; });
def('readAufgabenCache', () => readTaskRecordsCache, v => { readTaskRecordsCache = v; });
def('rebuildAufgaben', () => rebuildTaskRecords, v => { rebuildTaskRecords = v; });
def('rebuildAusgaben', () => rebuildExpenses, v => { rebuildExpenses = v; });
def('recipeDetailOpenedFromUebersicht', () => recipeDetailOpenedFromOverview, v => { recipeDetailOpenedFromOverview = v; });
def('regionNotruf', () => regionEmergencyCall, v => { regionEmergencyCall = v; });
def('regionNotrufText', () => regionEmergencyCallText, v => { regionEmergencyCallText = v; });
def('renderKasseEdit', () => renderFundEdit, v => { renderFundEdit = v; });
def('renderKassenModal', () => renderFundsModal, v => { renderFundsModal = v; });
def('renderKassePills', () => renderFundPills, v => { renderFundPills = v; });
def('renderKasseSplitCard', () => renderFundSplitCard, v => { renderFundSplitCard = v; });
def('renderKasseSplitPicker', () => renderFundSplitPicker, v => { renderFundSplitPicker = v; });
def('renderShoppingListModalStamm', () => renderShoppingListModalMain, v => { renderShoppingListModalMain = v; });
def('renderShoppingStammModal', () => renderShoppingMainModal, v => { renderShoppingMainModal = v; });
def('runKassenDiagnose', () => runFundsDiagnose, v => { runFundsDiagnose = v; });
def('saveKasseEdit', () => saveFundEdit, v => { saveFundEdit = v; });
def('saveKasseSettle', () => saveFundSettle, v => { saveFundSettle = v; });
def('saveShoppingStammModal', () => saveShoppingMainModal, v => { saveShoppingMainModal = v; });
def('shoppingListModalStamm', () => shoppingListModalMain, v => { shoppingListModalMain = v; });
def('shoppingListModalStammMode', () => shoppingListModalMainMode, v => { shoppingListModalMainMode = v; });
def('shoppingStammladenId', () => shoppingMainShopId, v => { shoppingMainShopId = v; });
def('shoppingStammModalListId', () => shoppingMainModalListId, v => { shoppingMainModalListId = v; });
def('shoppingStammModalMode', () => shoppingMainModalMode, v => { shoppingMainModalMode = v; });
def('SYS_FEHLER', () => SYS_ERROR);
def('VT_ABGABE_RE', () => VT_SUBMISSION_RE);
def('vtKasseInfo', () => vtFundInfo, v => { vtFundInfo = v; });
def('vtSetupKasse', () => vtSetupFund, v => { vtSetupFund = v; });
def('writeAufgabenCache', () => writeTaskRecordsCache, v => { writeTaskRecordsCache = v; });
def('ZEIT_KEY', () => TIME_KEY);
def('ZEIT_RENEW_MS', () => TIME_RENEW_MS);
def('zeitSync', () => timeSync, v => { timeSync = v; });
def('zeitSyncing', () => timeSyncing, v => { timeSyncing = v; });

def('LS_RECIPE_KI', () => LS_RECIPE_AI);
def('RECIPE_KI_MAX_PDF', () => RECIPE_AI_MAX_PDF);
def('recipeKiStatus', () => recipeAiStatus, v => { recipeAiStatus = v; });
def('recipeKiStatusPromise', () => recipeAiStatusPromise, v => { recipeAiStatusPromise = v; });
def('recipeKiBusy', () => recipeAiBusy, v => { recipeAiBusy = v; });
def('recipeKiLoadStatus', () => recipeAiLoadStatus, v => { recipeAiLoadStatus = v; });
def('recipeKiWanted', () => recipeAiWanted, v => { recipeAiWanted = v; });
def('recipeKiEnabled', () => recipeAiEnabled, v => { recipeAiEnabled = v; });
def('recipeKiUpdateToggle', () => recipeAiUpdateToggle, v => { recipeAiUpdateToggle = v; });
def('recipeKiShowInfo', () => recipeAiShowInfo, v => { recipeAiShowInfo = v; });
def('recipeKiReadBase64', () => recipeAiReadBase64, v => { recipeAiReadBase64 = v; });
def('recipeKiFilePart', () => recipeAiFilePart, v => { recipeAiFilePart = v; });
def('recipeKiImagePart', () => recipeAiImagePart, v => { recipeAiImagePart = v; });
def('recipeKiApply', () => recipeAiApply, v => { recipeAiApply = v; });
def('recipeKiLocale', () => recipeAiLocale, v => { recipeAiLocale = v; });
def('recipeKiImport', () => recipeAiImport, v => { recipeAiImport = v; });
def('skKiOn', () => skAiOn, v => { skAiOn = v; });
})();
(window.PINN_PARTS = window.PINN_PARTS || []).push('oldnames');

;/* js/pullrefresh.js */


const PR_ARM = 60; 
const PR_MAX = 92; 
const PR_HOLD_MS = 400; 
const PR_MIN_SHOW_MS = 700; 
const PR_LIMIT_MS = 25 * 1000; 
let prBusy = false;
 

async function pullRefreshCalendars() {
calOpenSyncAt = Date.now();
await apiFetch('/api/pinn/calendar/opened', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ now: true }),
});
await syncAppleCalendarFile(false);
}

async function pullRefreshPage(view) {
if (navigator.onLine === false) return false;
const guest = isCurrentUserGuest();
let reached = true;
const jobs = [];
const add = (fn) => { jobs.push(Promise.resolve().then(fn).catch(e => { console.warn('Refresh: a part failed', e); })); };

jobs.push(pullRefreshCalendars().catch(() => { reached = false; }));
add(() => areasRefresh());
add(() => loadTaskRecords());
add(() => ntActFetch(true));

if (view === 'overview') {
add(() => fetchWeather());
add(() => loadBirthdays(true));
}
if (view === 'overview' || view === 'recipes') add(() => loadPublicRecipes(true));
if (view === 'household') add(() => loadSmartStatus());
if (view === 'overview' || view === 'family') add(() => paCall('location.refresh'));
if (!guest) {
const addonPage = !!paViewInfo(view); 
if (view === 'overview' || view === 'finance' || addonPage) {
add(() => fundsLoad(true).then(() => loadExpenses()));
add(() => loadFinDocs(true));
}
if (view === 'finance') add(() => loadEtfQuotes(false));
if (view === PinnViews.byId.documents.id || addonPage) add(() => loadDocuments(true));
}
paCallAll('page.refresh', view).forEach(p => add(() => p));
try { window.dispatchEvent(new Event('online')); } catch (e) {   }
await Promise.all(jobs);
if (areaLoadFailed) reached = false;
if (reached && view === 'overview') refreshOverviewTiles();
return reached;
}
 
let prEls = null;
function prBuild() {
if (prEls) return prEls;
const make = (tag, cls) => { const el = document.createElement(tag); el.className = cls; return el; };
const box = make('div', 'pr-box'), chip = make('div', 'pr-chip'), disc = make('span', 'pr-disc');
box.setAttribute('role', 'status');
['pr-sym pr-back', 'pr-sym pr-fill'].forEach(cls => {
[['pinn-symbol.png', 'pr-light'], ['pinn-symbol-dark.png', 'pr-dark']].forEach(([src, tone]) => {
const img = make('img', cls + ' ' + tone);
img.src = src + '?v=2.5.0';
img.alt = '';
disc.appendChild(img);
});
});
const flake = make('span', 'pr-flake'); 
flake.textContent = '❄\uFE0E';
flake.setAttribute('aria-hidden', 'true');
const ring = make('span', 'pr-ring');
const text = make('span', 'pr-text');
disc.append(flake, ring);
chip.append(disc, text);
box.appendChild(chip);
document.body.appendChild(box);
prEls = { box, chip, text };
return prEls;
}
function prPlace() {
const header = document.querySelector('#appShell > header');
prBuild().box.style.top = Math.max(0, Math.round(header ? header.getBoundingClientRect().bottom : 0)) + 'px';
}

function prShow(state, distance) {
const { box, chip, text } = prBuild();
box.dataset.state = state;
const y = state === 'pull' || state === 'ready' ? distance : state ? PR_ARM : 0;
chip.style.setProperty('--pr-y', y + 'px');
chip.style.setProperty('--pr-p', String(Math.min(1, y / PR_ARM)));
text.textContent = state === 'done' ? tk('refresh.done') : state === 'offline' ? tk('refresh.offline') : '';
chip.setAttribute('aria-label', state === 'load' ? tk('refresh.loading') : '');
}
async function pullRefreshRun() {
if (prBusy) return;
prBusy = true;
prPlace();
prShow('load');
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let result = null; 
try {
[result] = await Promise.all([Promise.race([pullRefreshPage(currentView), wait(PR_LIMIT_MS).then(() => null)]), wait(PR_MIN_SHOW_MS)]);
} catch (e) { console.warn('Refresh failed', e); }
if (result !== null) {
prShow(result ? 'done' : 'offline');
await wait(result ? 1100 : 2200);
}
prShow('');
prBusy = false;
}
 
(function pullRefreshGesture() {
const shell = document.getElementById('appShell');
if (!shell) return;
let pull = null; 
function mayStart(target) {
if (prBusy || !familyRecordId || currentView === 'settings' || sidebarOpen || isTypingField(document.activeElement)) return false;
if (!target || !target.closest || target.closest('input[type="range"], select, textarea')) return false;
for (let el = target; el && el !== shell; el = el.parentElement) {
if (el.scrollTop > 0) return false;
const st = getComputedStyle(el);
if (st.position === 'fixed' || st.touchAction === 'none') return false;
}
return true;
}
function stop() {
if (pull && pull.on) prShow('');
pull = null;
}
shell.addEventListener('touchstart', (e) => {
if (e.touches.length !== 1) { stop(); return; }
const t = e.touches[0];
pull = mayStart(e.target) ? { x: t.clientX, y: t.clientY, t: Date.now(), on: false, d: 0 } : null;
}, { passive: true });

shell.addEventListener('touchmove', (e) => {
if (!pull) return;
const t = e.touches[0], dx = t.clientX - pull.x, dy = t.clientY - pull.y;
if (!pull.on) {
if (dy <= 0 || Math.abs(dx) > dy || Date.now() - pull.t > PR_HOLD_MS || e.defaultPrevented) { pull = null; return; }
if (e.cancelable) e.preventDefault();
if (dy < 8) return;
pull.on = true;
pull.y += 8;
prPlace();
return;
}
if (e.cancelable) e.preventDefault();
pull.d = Math.min(PR_MAX, Math.max(0, dy * 0.5));
prShow(pull.d >= PR_ARM ? 'ready' : 'pull', pull.d);
}, { passive: false });
shell.addEventListener('touchend', () => {
const go = !!(pull && pull.on && pull.d >= PR_ARM);
if (go) { pull = null; pullRefreshRun(); } else stop();
}, { passive: true });
shell.addEventListener('touchcancel', stop, { passive: true });
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('pullrefresh');
