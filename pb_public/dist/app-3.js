/* js/calendarsources.js */




function unfoldICS(text) {
if (!text) return '';

return text.replace(/\r\n/g, '\n').replace(/\n[ \t]/g, '');
}
function unescapeICSText(s) {
return (s || '').replace(/\\n/gi, ' ').replace(/\\,/g, ',').replace(/\\;/g, ';').replace(/\\\\/g, '\\');
}
const ICS_EVENT_COLOR = '#3E7CA6'; 


function hexToRgba(hex, alpha) {
const clean = hex.replace('#', '');
const r = parseInt(clean.substring(0, 2), 16);
const g = parseInt(clean.substring(2, 4), 16);
const b = parseInt(clean.substring(4, 6), 16);
return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}


const PINN_CAL_PREFIX = 'pinn:';
const PINN_CAL_COLORS = ['#2F4B41', '#3E7CA6', '#7A5C8E', '#B85C5C', '#B9842E', '#5C8A3E', '#2A9D8F', '#C0567A', '#D9822B', '#546E7A'];
let pinnCals = [];
function isPinnCalName(n) { return typeof n === 'string' && /^pinn:[a-z0-9]{15}$/.test(n); }
function pinnCalByName(n) { return isPinnCalName(n) ? (pinnCals.find(c => PINN_CAL_PREFIX + c.id === n) || null) : null; }
function readPinnCalsFromIcs(text) {
const list = [];
String(text || '').split(/\r?\n/).forEach(line => {
if (line.indexOf('X-PINN-KALENDER:') !== 0) return;
try { const c = JSON.parse(line.slice(16)); if (c && c.id) list.push(c); } catch (e) {   }
});
return list;
}
function setPinnCals(list) {

const next = (Array.isArray(list) ? list : []).map(c => (window.PINN_API_KEYS ? PINN_API_KEYS.toNew(c) : c));
const changed = JSON.stringify(next) !== JSON.stringify(pinnCals);
pinnCals = next;
if (changed) { try { renderPinnCalSettings(); } catch (e) {   } }
}


function pinnCalForSelected(c) { return !!(c && !c.shared && Array.isArray(c.members) && c.members.length); }
function pinnCalMark(c) { return c.shared ? '' : pinnCalForSelected(c) ? '👥' : '🔒'; }

function pinnCalViewOnly(name) { const c = pinnCalByName(name); return !!(c && c.viewOnly); }

function calendarLabel(name) {
const c = pinnCalByName(name);
if (c) return c.name + (pinnCalMark(c) ? ' ' + pinnCalMark(c) : '') + (c.source === 'apple' ? ' · iCloud' : c.source === 'google' ? ' · Google' : '');
return isPinnCalName(name) ? tk('cal.ownCalendar') : (name || '');
}
function calendarCount() { return appleCalendar.selectedCalendars.length + pinnCals.length; }

function isMinorCalEvent(ev) { return !!(ev && (ev.pinnHoliday === 'schoolHoliday' || ev.pinnHoliday === 'school' || ev.pinnHoliday === 'schule')); }

function calTopRank(ev) { return isMinorCalEvent(ev) || (ev && ev.pinnHoliday === 'trip') ? 1 : 0; }
function minorSortWeight(a, b) { return calTopRank(b) - calTopRank(a); }

function calEventStartMin(ev) {
if (!ev || ev.fullDayFiller || !ev.time) return -1;
const m = String(ev.time).match(/(\d{1,2})\D?(\d{2})/);
return m ? (+m[1]) * 60 + (+m[2]) : -1;
}
function calEventEndMin(ev) {
if (!ev || !ev.endTime) return 24 * 60;
const m = String(ev.endTime).match(/(\d{1,2})\D?(\d{2})/);
return m ? (+m[1]) * 60 + (+m[2]) : 24 * 60;
}



function calListCompare(a, b) {
const w = minorSortWeight(a, b);
if (w) return w;
const sa = calEventStartMin(a), sb = calEventStartMin(b);
if (sa !== sb) return sa - sb;
const ea = calEventEndMin(a), eb = calEventEndMin(b);
if (ea !== eb) return ea - eb;
return String(a.title || '').localeCompare(String(b.title || ''));
}


function colorForCalendarEvent(ev) {
if (ev && (ev.pinnHoliday === 'school' || ev.pinnHoliday === 'schule')) return ev.pinnColor || '#8E5BB5'; 
if (ev && ev.pinnHoliday === 'trip') return ev.pinnColor || '#D9822B'; 
if (ev && ev.pinnHoliday === 'addon') return ev.pinnColor || ICS_EVENT_COLOR; 
if (ev && ev.pinnHoliday) return ev.pinnHoliday === 'schoolHoliday' ? '#2E9C7A' : '#C0392B'; 
const pc = ev && pinnCalByName(ev.pinnCalName); 
if (pc) return pc.color || ICS_EVENT_COLOR;
if (ev && ev.pinnCalName && appleCalendar.calendarColors[ev.pinnCalName]) {
return appleCalendar.calendarColors[ev.pinnCalName];
}
return ICS_EVENT_COLOR;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarsources');

;/* js/icsparser.js */


function parseICSDateField(line) {
const idx = line.indexOf(':');
if (idx === -1) return null;
const params = line.slice(0, idx);
const value = line.slice(idx + 1).trim();
const m = value.match(/^(\d{4})(\d{2})(\d{2})(?:T(\d{2})(\d{2})(\d{2})?(Z)?)?$/);
if (!m) return null;
const [, y, mo, d, hh, mi, ss, isUtc] = m;
if (hh === undefined || /VALUE=DATE(?!-TIME)/.test(params)) {
return { date: `${y}-${mo}-${d}`, time: null };
}
if (isUtc) {

const dt = new Date(Date.UTC(+y, +mo - 1, +d, +hh, +mi, +(ss || 0)));
const pad = n => String(n).padStart(2, '0');
return { date: `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`, time: `${pad(dt.getHours())}:${pad(dt.getMinutes())}` };
}



return { date: `${y}-${mo}-${d}`, time: `${hh}:${mi}` };
}
function parseICSDuration(str) {

const m = (str || '').match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/);
if (!m) return 60;
const days = parseInt(m[1] || '0', 10), hours = parseInt(m[2] || '0', 10), mins = parseInt(m[3] || '0', 10);
return days * 1440 + hours * 60 + mins;
}
function toMinutes(hhmm) { const [h, m] = hhmm.split(':').map(Number); return h * 60 + m; }
function pad2(n) { return String(n).padStart(2, '0'); }
function parseRRule(str) {
const rule = {};
str.split(';').forEach(kv => { const [k, v] = kv.split('='); if (k) rule[k] = v; });
return rule;
}






function expandRecurrence(base) {
const rule = parseRRule(base.rrule);
const freq = rule.FREQ;
if (!['DAILY', 'WEEKLY', 'MONTHLY', 'YEARLY'].includes(freq)) return [base];
const interval = parseInt(rule.INTERVAL || '1', 10) || 1;
const count = rule.COUNT ? parseInt(rule.COUNT, 10) : null;
let untilDate = null;
if (rule.UNTIL) { const u = parseICSDateField('X:' + rule.UNTIL); if (u) untilDate = u.date; }
const windowStart = new Date(); windowStart.setFullYear(windowStart.getFullYear() - 1);
const windowEnd = new Date(); windowEnd.setFullYear(windowEnd.getFullYear() + 2);
const [y, mo, d] = base.startDate.split('-').map(Number);
let cur = new Date(y, mo - 1, d);
const results = [];
let n = 0;
while (cur <= windowEnd && n < 500 && (!count || n < count)) {
const curISO = `${cur.getFullYear()}-${pad2(cur.getMonth() + 1)}-${pad2(cur.getDate())}`;
if (untilDate && curISO > untilDate) break;
const isExcluded = base.exdates && base.exdates.has(curISO);
if (cur >= windowStart && !isExcluded) results.push({ ...base, startDate: curISO });
n++;
if (freq === 'DAILY') cur.setDate(cur.getDate() + interval);
else if (freq === 'WEEKLY') cur.setDate(cur.getDate() + 7 * interval);
else if (freq === 'MONTHLY') cur.setMonth(cur.getMonth() + interval);
else if (freq === 'YEARLY') cur.setFullYear(cur.getFullYear() + interval);
}
return results;
}
function daysBetweenDateStrs(d1, d2) {
const a = new Date(d1 + 'T00:00:00');
const b = new Date(d2 + 'T00:00:00');
return Math.round((b - a) / 86400000);
}
function addDaysToDateStr(dateStr, n) {
const d = new Date(dateStr + 'T00:00:00');
d.setDate(d.getDate() + n);
return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;
}


function expandMultiDaySpan(occ, spanDays, lastDayEndTime) {
if (spanDays <= 0) return [occ];
const results = [];
for (let i = 0; i <= spanDays; i++) {
const date = addDaysToDateStr(occ.startDate, i);
let time, endTime, fullDayFiller = false;
if (i === 0) {


if (occ.time) { time = occ.time; endTime = '23:59'; }
else { time = '06:00'; endTime = '22:00'; fullDayFiller = true; } 
} else if (i === spanDays) {
if (lastDayEndTime) { time = '00:00'; endTime = lastDayEndTime; }
else { time = '06:00'; endTime = '22:00'; fullDayFiller = true; } 
} else {





time = '06:00';
endTime = '22:00';
fullDayFiller = true;
}
results.push({ ...occ, startDate: date, time, endTime, fullDayFiller });
}
return results;
}
function parseICS(icsText) {
const lines = unfoldICS(icsText).split('\n');
const bases = [];
let cur = null;
let inAlarm = false; 
for (const rawLine of lines) {
const line = rawLine.trim();
if (line === 'BEGIN:VEVENT') { cur = {}; inAlarm = false; continue; }
if (line === 'BEGIN:VALARM') { inAlarm = true; continue; }
if (line === 'END:VALARM') { inAlarm = false; continue; }
if (line === 'END:VEVENT') {
if (cur && cur.dt) {
const startMin = cur.dt.time ? toMinutes(cur.dt.time) : null;
const startDateStr = cur.dt.date;
const isAllDay = !cur.dt.time;
let endDateStr = cur.dtend ? cur.dtend.date : startDateStr;



if (isAllDay && cur.dtend && !cur.dtend.time && endDateStr !== startDateStr) {
endDateStr = addDaysToDateStr(endDateStr, -1);
}

const spanDays = Math.max(0, Math.min(daysBetweenDateStrs(startDateStr, endDateStr), 13));
const lastDayEndTime = (cur.dtend && cur.dtend.time) ? cur.dtend.time : null;
let endTime = null;
if (spanDays === 0) {
if (cur.dtend && cur.dtend.time) endTime = cur.dtend.time;
else if (cur.durationMin != null && startMin != null) {
const endMin = Math.min(startMin + cur.durationMin, 1439);
endTime = `${pad2(Math.floor(endMin / 60))}:${pad2(endMin % 60)}`;
}
}
const base = {
uid: cur.uid || (startDateStr + '-' + (cur.summary || '')),
startDate: startDateStr,
time: cur.dt.time,
endTime,
title: cur.summary || tk('common.untitled'),
rrule: cur.rrule || null,
exdates: cur.exdates || null,
location: cur.location || '',
description: cur.description || '',
pinnHref: cur.pinnHref || '',
pinnCalName: cur.pinnCalName || '',
};
const recurrences = base.rrule ? expandRecurrence(base) : [base];
recurrences.forEach(occ => {
expandMultiDaySpan(occ, spanDays, lastDayEndTime).forEach(o => {
bases.push({
id: 'ics-' + o.uid + '-' + o.startDate,
date: o.startDate,
time: o.time || '',
endTime: o.endTime || null,
title: o.title,
memberId: null,
location: o.location || '',
description: o.description || '',
fullDayFiller: o.fullDayFiller || false,
pinnHref: o.pinnHref || '',
pinnCalName: o.pinnCalName || '',
isRecurring: !!o.rrule,
});
});
});
}
cur = null;
continue;
}
if (!cur) continue;
if (inAlarm) continue; 
if (line.startsWith('SUMMARY')) cur.summary = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('UID')) cur.uid = line.slice(line.indexOf(':') + 1);
else if (line.startsWith('DTSTART')) cur.dt = parseICSDateField(line);
else if (line.startsWith('DTEND')) cur.dtend = parseICSDateField(line);
else if (line.startsWith('DURATION')) cur.durationMin = parseICSDuration(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('RRULE')) cur.rrule = line.slice(line.indexOf(':') + 1);
else if (line.startsWith('EXDATE')) {
const idx = line.indexOf(':');
if (idx !== -1) {
const paramsPart = line.slice(0, idx);
const valuesPart = line.slice(idx + 1);
if (!cur.exdates) cur.exdates = new Set();
valuesPart.split(',').forEach(v => {
const parsed = parseICSDateField(paramsPart + ':' + v.trim());
if (parsed) cur.exdates.add(parsed.date);
});
}
}
else if (line.startsWith('LOCATION')) cur.location = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('DESCRIPTION')) cur.description = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('X-PINN-HREF')) cur.pinnHref = line.slice(line.indexOf(':') + 1).trim();
else if (line.startsWith('X-PINN-CALNAME')) cur.pinnCalName = line.slice(line.indexOf(':') + 1).trim();
}


return bases;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('icsparser');

;/* js/timelayout.js */


const CAL_STACK_STEP = 14; 
const CAL_STACK_SPAN = 56; 
let calLayoutSeq = 0; 
 
function computeEventLayout(dayEvents) {
const timed = dayEvents.filter(e => e.time).map(e => ({
...e, startMin: toMinutes(e.time), endMin: e.endTime ? toMinutes(e.endTime) : Math.min(toMinutes(e.time) + 60, 1439),
})).sort((a, b) => (a.startMin - b.startMin) || ((b.endMin - b.startMin) - (a.endMin - a.startMin)));
const clusters = [];
let current = [], currentEnd = -1;
timed.forEach(ev => {
ev._key = 'c' + (++calLayoutSeq);
if (current.length === 0 || ev.startMin < currentEnd) {
current.push(ev);
currentEnd = Math.max(currentEnd, ev.endMin);
} else {
clusters.push(current);
current = [ev];
currentEnd = ev.endMin;
}
});
if (current.length) clusters.push(current);
clusters.forEach(cluster => {
const placed = [];
cluster.forEach(ev => {
const under = placed.filter(p => p.startMin < ev.endMin && ev.startMin < p.endMin);
ev._lvl = under.length ? Math.max(...under.map(p => p._lvl)) + 1 : 0;
ev._under = under.map(p => p._key);
placed.push(ev);
});
const depth = placed.reduce((n, ev) => Math.max(n, ev._lvl + 1), 1);

cluster.forEach(ev => { ev._lvlCount = depth; ev._col = ev._lvl; ev._colCount = depth; });
});
return timed;
}

function calStackBox(ev) {
const n = ev._lvlCount || 1;
const step = n > 1 ? Math.min(CAL_STACK_STEP, CAL_STACK_SPAN / (n - 1)) : 0;
const left = (ev._lvl || 0) * step;
return { left, width: 100 - left };
}

function calStackCss(ev, gapPx, tint, line) {
const box = calStackBox(ev);
let css = `left:${box.left}%;width:calc(${box.width}% - ${gapPx}px);z-index:${1 + (ev._lvl || 0)};`;
if (ev._lvl) css += `--cal-tint:${tint};--cal-line:${line};`;
return css;
}
function calStackAttrs(ev) {
return `data-cal-key="${ev._key}" data-cal-lvl="${ev._lvl || 0}" data-cal-under="${(ev._under || []).join(' ')}"`;
}

function calStackApply(block, ev, gapPx, tint, line) {
block.style.cssText += ';' + calStackCss(ev, gapPx, tint, line);
block.dataset.calKey = ev._key;
block.dataset.calLvl = String(ev._lvl || 0);
block.dataset.calUnder = (ev._under || []).join(' ');
if (ev._lvl) block.classList.add('cal-stack');
}



function calStackTexts(root) {
if (!root || !root.offsetHeight) return;
const blocks = Array.from(root.querySelectorAll('[data-cal-key]'));
if (!blocks.some(b => b.dataset.calUnder)) return;
const byKey = new Map(blocks.map(b => [b.dataset.calKey, b]));
const textBottom = (b) => {
let max = 0;
b.querySelectorAll('.cal-ev-txt').forEach(t => { max = Math.max(max, t.offsetTop + t.offsetHeight); });
return max;
};
blocks
.filter(b => b.dataset.calUnder)
.sort((a, b) => Number(a.dataset.calLvl) - Number(b.dataset.calLvl))
.forEach(b => {
if (b.offsetParent === null) return;
let need = 0;
b.dataset.calUnder.split(' ').forEach(k => {
const a = byKey.get(k);
if (!a || a.offsetParent !== b.offsetParent) return;
need = Math.max(need, a.offsetTop + textBottom(a) - b.offsetTop);
});
if (need <= 1) return;
const cs = getComputedStyle(b);
const pad = parseFloat(cs.paddingTop) || 0;
const radius = parseFloat(cs.borderTopLeftRadius) || 6;
const cut = Math.ceil(need + 1);
b.style.paddingTop = (cut + pad) + 'px';
b.style.clipPath = `inset(${cut}px 0 0 0 round ${radius}px)`;
b.style.setProperty('--cal-push', cut + 'px');
b.classList.add('cal-pushed');

const want = textBottom(b) + (parseFloat(cs.paddingBottom) || 0) + 1;
if (b.offsetHeight < want) b.style.height = want + 'px';
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('timelayout');

;/* js/eventdetails.js */




let expandedEventEl = null;
function attachLongPress(el, getEvent) {
let timer = null;
let startX = 0, startY = 0, moved = false;
let fired = false;
let ended = false; 
const HOLD_MS = 480;
const TOLERANCE = 12;
el.addEventListener('pointerdown', (e) => {
moved = false;
fired = false;
ended = false;
startX = e.clientX; startY = e.clientY;
clearTimeout(timer);
ctArm(getEvent, el, e, () => { ended = true; fired = false; moved = true; clearTimeout(timer); });
timer = setTimeout(() => {
if (!moved) {
fired = true;
showEventDetail(getEvent(), el);
ctHold(getEvent(), el, e);
}
}, HOLD_MS);
});
el.addEventListener('pointermove', (e) => {
if (ended) return;
if (Math.abs(e.clientX - startX) > TOLERANCE || Math.abs(e.clientY - startY) > TOLERANCE) {
if (ctTryDrag(getEvent(), el, e, fired)) { ended = true; fired = false; }
moved = true;
clearTimeout(timer);
}
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(type => {
el.addEventListener(type, () => {
clearTimeout(timer);



if (fired) { armCloseOnNextInteraction(); fired = false; }
});
});

el.addEventListener('contextmenu', (e) => e.preventDefault());
}
function outsidePopoverPointerDown(e) {


if (e.target.closest('#eventDetailPopover')) return;
document.removeEventListener('pointerdown', outsidePopoverPointerDown, true);
closeEventDetail();
}
function armCloseOnNextInteraction() {
document.removeEventListener('pointerdown', outsidePopoverPointerDown, true);
setTimeout(() => {
document.addEventListener('pointerdown', outsidePopoverPointerDown, { capture: true });
}, 80);
}
let eventDetailHideTimer = null;
let currentDetailEvent = null;
function showEventDetail(ev, anchorEl) {
currentDetailEvent = ev;


clearTimeout(eventDetailHideTimer);
if (expandedEventEl && expandedEventEl !== anchorEl) expandedEventEl.classList.remove('event-expanded');
expandedEventEl = anchorEl;
anchorEl.classList.add('event-expanded');
document.getElementById('eventDetailTitle').textContent = ev.title;
const dateObj = new Date(ev.date + 'T00:00:00');
const dateStr = dateObj.toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
const timeStr = ev.fullDayFiller || !ev.time ? tk('cal.allDay')
: (ev.endTime ? tk('cal.timeRange', { from: ev.time, to: ev.endTime }) : tk('cal.timeAt', { time: ev.time }));
document.getElementById('eventDetailWhen').textContent = `${dateStr} · ${timeStr}`;
const locEl = document.getElementById('eventDetailLocation');
if (ev.location) { locEl.textContent = '📍 ' + ev.location; locEl.classList.remove('hidden'); }
else locEl.classList.add('hidden');
const calNameEl = document.getElementById('eventDetailCalName');
const viewOnly = pinnCalViewOnly(ev.pinnCalName); 
if (ev.pinnCalName && (calendarCount() > 1 || viewOnly)) {
calNameEl.textContent = '🗓 ' + calendarLabel(ev.pinnCalName) + (viewOnly ? ' · ' + tk('calForm.viewOnly') : '');
calNameEl.classList.remove('hidden');
} else {
calNameEl.classList.add('hidden');
}
const descEl = document.getElementById('eventDetailDescription');
if (ev.description) { descEl.textContent = localizeNotes(ev.description); descEl.classList.remove('hidden'); }
else descEl.classList.add('hidden');


const calDate = new Date(ev.date + 'T' + (ev.time || '00:00') + ':00');
const coreDataSeconds = Math.floor(calDate.getTime() / 1000) - 978307200;
document.getElementById('eventDetailCalendarLink').href = 'calshow:' + coreDataSeconds;
const deleteBtn = document.getElementById('eventDetailDeleteBtn');
const deleteStatus = document.getElementById('eventDetailDeleteStatus');
deleteStatus.textContent = '';
deleteBtn.disabled = false;
deleteBtn.textContent = tk('event.delete');
deleteBtn.classList.toggle('hidden', !ev.pinnHref || viewOnly);

const isHoliday = !!ev.pinnHoliday;
if (isHoliday) {
calNameEl.textContent = ev.pinnBadge ? String(ev.pinnBadge) : ev.pinnHoliday === 'schoolHoliday' ? tk('event.badge.schoolHolidays') : ev.pinnHoliday === 'schule' ? tk('event.badge.school') : ev.pinnHoliday === 'trip' ? tk('event.badge.trip') : tk('event.badge.holiday');
calNameEl.classList.remove('hidden');
}
renderEventDetailLinks(ev);
const linkedApple = !!(pinnCalByName(ev.pinnCalName) && pinnCalByName(ev.pinnCalName).source === 'apple');
document.getElementById('eventDetailCalendarLink').classList.toggle('hidden', isHoliday || (isPinnCalName(ev.pinnCalName) && !linkedApple)); 
const editBtn = document.getElementById('eventDetailEditBtn');

let evChatBtn = document.getElementById('eventDetailChatBtn');
if (!evChatBtn && editBtn.parentElement) {
evChatBtn = document.createElement('button'); evChatBtn.id = 'eventDetailChatBtn'; evChatBtn.type = 'button';
evChatBtn.className = 'text-xs text-pine hover:underline font-medium mr-3';
editBtn.parentElement.insertBefore(evChatBtn, editBtn);
}
if (evChatBtn) {
evChatBtn.textContent = '💬 ' + tk('chat.discuss');
evChatBtn.classList.toggle('hidden', isHoliday || !(typeof paCanShare === 'function' && paCanShare()));
evChatBtn.onclick = () => paShare({ k: 'event', id: ev.date + '|' + (ev.title || ''), ti: (ev.title || '') + ' · ' + dateStr }, closeEventDetail);
}
editBtn.classList.toggle('hidden', isHoliday || viewOnly);
const noButtons = isHoliday || (viewOnly && (!evChatBtn || evChatBtn.classList.contains('hidden')));
if (editBtn.parentElement) editBtn.parentElement.classList.toggle('hidden', noButtons);
const popover = document.getElementById('eventDetailPopover');
popover.classList.remove('hidden');
popover.scrollTop = 0;
const rect = anchorEl.getBoundingClientRect();
const popW = 288;
let left = rect.left + rect.width / 2 - popW / 2;
left = Math.max(8, Math.min(left, window.innerWidth - popW - 8));
let top = rect.bottom + 10;

const height = popover.offsetHeight;
if (top + height > window.innerHeight - 8) top = rect.top - 10 - height; 
top = Math.max(8, Math.min(top, window.innerHeight - height - 8));
popover.style.left = left + 'px';
popover.style.top = top + 'px';
requestAnimationFrame(() => popover.classList.add('open'));
}


function renderEventDetailLinks(ev) {
const box = document.getElementById('eventDetailLinks');
if (!box) return;
const links = [];
const canLists = isViewAllowed('lists') && !isCurrentUserGuest();
if (ev.pinnHoliday === 'trip' && ev.pinnTripList) {
if (canLists) links.push(['list', tk('event.link.packList'), ev.pinnTripList]);
links.push(['wx', tk('event.link.tripWeather'), ev.pinnTripList]);
} else if (!ev.pinnHoliday && canLists && calTravelKind(ev.title)) {
const r = calEventRange(ev);
const have = calPackListForRange(r.from, r.to);
if (have) links.push(['list', tk('event.link.packList'), have.id]);
else links.push(['new', tk('event.link.newPackList'), '']);
}

const own = typeof paCallAll === 'function' ? paCallAll('event.links', ev).flat().filter(x => x && x.label && (x.href || typeof x.run === 'function')) : [];
box.innerHTML = links.map(([k, label, id]) => `<button type="button" class="ev-link-btn" data-evlink="${k}" data-id="${escapeHtml(id)}">${escapeHtml(label)}</button>`).join('')
+ own.map((x, i) => (x.href ? `<a class="ev-link-btn" href="${famAttr(x.href)}" target="_blank" rel="noopener noreferrer">${escapeHtml(x.label)}</a>` : `<button type="button" class="ev-link-btn" data-evown="${i}">${escapeHtml(x.label)}</button>`)).join('');
box.classList.toggle('hidden', !links.length && !own.length);
box.querySelectorAll('[data-evown]').forEach(b => b.addEventListener('click', () => { closeEventDetail(); own[Number(b.dataset.evown)].run(); }));
box.querySelectorAll('[data-evlink]').forEach(b => b.addEventListener('click', () => {
const k = b.dataset.evlink, id = b.dataset.id;
closeEventDetail();
if (k === 'list') { setView('lists'); lsOpenList(id); }
else if (k === 'wx') wxOpen(id);
else if (k === 'new') {
const r = calEventRange(ev);
lsStartPackFromEvent({ title: ev.title, from: r.from, until: r.to, place: ev.location || '', kind: calTravelKind(ev.title) });
}
}));
}
function closeEventDetail() {
const popover = document.getElementById('eventDetailPopover');
popover.classList.remove('open');
document.removeEventListener('pointerdown', outsidePopoverPointerDown, true);
clearTimeout(eventDetailHideTimer);
eventDetailHideTimer = setTimeout(() => popover.classList.add('hidden'), 160);
if (expandedEventEl) { expandedEventEl.classList.remove('event-expanded'); expandedEventEl = null; }
}
document.getElementById('closeEventDetailBtn').addEventListener('click', (e) => {
e.stopPropagation();
closeEventDetail();
});
document.getElementById('eventDetailDeleteBtn').addEventListener('click', async (e) => {
e.stopPropagation();
const ev = currentDetailEvent;
if (!ev || !ev.pinnHref || pinnCalViewOnly(ev.pinnCalName)) return;

if (ev.isRecurring && !confirm(tk('event.confirmDeleteSeries', { title: ev.title }))) return;
undoBegin(ev.title);



queueEventDelete(ev.pinnHref);
closeEventDetail();
rebuildEvents();
renderCalendar();
renderTasks();
await flushOutbox();
notifyIfQueuedOffline();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('eventdetails');

;/* js/calendarfile.js */


var icsLastParsedAt = 0;
async function syncAppleCalendarFile(showErrors) {
try {
const res = await apiFetch(ICS_URL + '?t=' + Date.now(), { cache: 'no-store' });
if (!res.ok) throw new Error('HTTP ' + res.status);
const text = await res.text();


if (!showErrors && text === icsCacheText && icsLastParsedAt && Date.now() - icsLastParsedAt < 10 * 60 * 1000) {
lastIcsSync = new Date();
updateCalendarSyncStatus();
return;
}
eventsServer = parseICS(text);
setPinnCals(readPinnCalsFromIcs(text));
icsLastParsedAt = Date.now();
if (text !== icsCacheText) { icsCacheText = text; writeIcsCache(text); }
rebuildEvents();
lastIcsSync = new Date();
updateCalendarSyncStatus();
renderCalendar();
renderTasks();
} catch (err) {
console.error('Import of the Apple calendar failed', err);

if (!icsCacheText) {
const cached = await readIcsCache();
if (cached) {
icsCacheText = cached;
try { eventsServer = parseICS(cached); } catch (e) { eventsServer = []; }
setPinnCals(readPinnCalsFromIcs(cached));
}
}
rebuildEvents();
renderCalendar();
renderTasks();
if (showErrors) updateCalendarSyncStatus(err);
}
}


var calOpenSyncAt = 0;
async function calSyncOnOpen() {
if (document.visibilityState !== 'visible' || navigator.onLine === false || Date.now() - calOpenSyncAt < 3 * 60 * 1000) return;
calOpenSyncAt = Date.now();
try {
const res = await apiFetch('/api/pinn/calendar/opened', { method: 'POST' });
const body = res.ok ? await res.json() : {};
if (body.synced) await syncAppleCalendarFile(false);
} catch (err) {   }
}
function updateCalendarSyncStatus(err) {
const el = document.getElementById('icsSyncStatus');
if (!el) return;
if (err) {
el.textContent = tk('cal.icsFailed', { error: err.message });
el.classList.add('text-red-500');
} else {
el.textContent = lastIcsSync
? tk('cal.icsLoaded', { time: lastIcsSync.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }), n: events.length })
: tk('common.notLoadedYet');
el.classList.remove('text-red-500');
}
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarfile');

;/* js/weather.js */


var weatherLoading = false;

var LS_WX_PLACES = 'pinn.weatherPlaces';
var wxPlaces = []; 
var wxCityWeather = {}; 


var WX_FORMER_ROW_KEYS = { auf: 'sunrise', unter: 'sunset', tag: 'isDay' };
function wxDataNew(v) {
const K = window.PINN_API_KEYS;
const fix = (x) => {
if (Array.isArray(x)) return x.map(fix);
if (!x || typeof x !== 'object') return x;
const out = {};
Object.keys(x).forEach(k => { const n = Object.prototype.hasOwnProperty.call(WX_FORMER_ROW_KEYS, k) ? WX_FORMER_ROW_KEYS[k] : k; out[n] = fix(x[k]); });
return out;
};
try { return fix(K ? K.deepNew(v) : v); } catch (e) { return v; }
}
async function fetchWeather() {
if (weatherLoading) return;
const loggedIn = !!(pb && pb.authStore && pb.authStore.token);
const payload = {};
if (!loggedIn) {
const dash = readDashboardConfig();
if (!dash) return;
payload.key = dash.key;
}
let fallback = null;
try { fallback = weatherLocation; } catch (e) { fallback = null; }
if (!homeInfo && fallback && fallback.lat != null && fallback.lon != null) {
payload.lat = fallback.lat;
payload.lon = fallback.lon;
}
weatherLoading = true;
try {
const opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) };
const res = loggedIn ? await apiFetch('/api/pinn/residence/weather', opts) : await fetch('/api/pinn/residence/weather', opts);
if (res.status === 404) throw new Error(tk('weather.hookMissing'));
const data = await res.json();

if (data.noPlace) {
weatherNoLocation = true;
weatherData = null;
} else if (data.error || !data.current) {
throw new Error(data.error || tk('weather.noWeatherData'));
} else {
const c = data.current;
weatherData = c.temp != null ? { temp: c.temp, code: c.code, uv: c.uv, feels: c.feels, wind: c.wind, humidity: c.humidity } : null;

weatherDaily = wxBuildDaily(data, (fallback && fallback.label) || '');
paCall('house.weatherChanged'); 
try { localStorage.setItem(LS_WEATHER_DAILY, JSON.stringify(weatherDaily)); } catch (e) {   }
weatherNoLocation = false;
}
} catch (err) {
console.error('Weather request failed', err);
} finally {
weatherLoading = false;
}
tickClock();
if (dashClockTimer) tickDashboardClock();
renderWeatherTile();
try { const ov = document.getElementById('wxOverlay'); if (ov && !ov.classList.contains('hidden') && wxState.place === 'home') wxRender(); } catch (e) {   }
}





function wxBuildDaily(data, label) {
const d = data || {};
const c = d.current || null;
return {
label: d.city || label || '',
ts: Date.now(),
source: 'qweather',
current: c ? { temp: c.temp, code: c.code, uv: c.uv, feels: c.feels, wind: c.wind, humidity: c.humidity } : null,
days: (Array.isArray(d.days) ? d.days : []).map(x => Object.assign({}, x, { date: String(x.date) })),
past: (Array.isArray(d.past) ? d.past : []).map(x => ({ date: String(x.date), mm: x.mm, max: x.max, min: x.min })),
aqi: (d.aqi && typeof d.aqi === 'object') ? d.aqi : null,
warnings: (Array.isArray(d.warnings) ? d.warnings : []).filter(w => w && (w.title || w.text || w.headline || w.description || w.instruction)).slice(0, 4),
pastSince: d.pastSince || '',
attribution: d.attribution || 'QWeather',
};
}

function wxNormalizeDaily(d) {
if (!d) return d;
if (!Array.isArray(d.days)) d.days = [];
if (!Array.isArray(d.past)) d.past = [];
d.aqi = (d.aqi && typeof d.aqi === 'object') ? d.aqi : null;
d.warnings = (Array.isArray(d.warnings) ? d.warnings : []).filter(w => w && (w.title || w.text || w.headline || w.description || w.instruction)).slice(0, 4);
d.pastSince = d.pastSince || '';
d.attribution = d.attribution || 'QWeather';
d.source = 'qweather';
return d;
}
 
async function fetchWeatherCity(place) {
if (!place || place.lat == null || place.lon == null) return null;
const id = String(place.id != null ? place.id : (place.lat + ',' + place.lon));
const old = wxCityWeather[id];
if (old && Date.now() - (Number(old.ts) || 0) < 30 * 60 * 1000) return old;
const res = await apiFetch('/api/pinn/residence/weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: place.lat, lon: place.lon }) });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error || !body.current) throw new Error(body.error || tk('weather.noWeatherData'));
const daily = wxBuildDaily(body, place.title || '');
daily.label = daily.label || place.title || '';
wxCityWeather[id] = daily;
return daily;
}


function wxPlacesRead() {
try {
const c = JSON.parse(localStorage.getItem(LS_WX_PLACES) || 'null');
if (Array.isArray(c)) wxPlaces = c.filter(p => p && p.title);
} catch (e) { wxPlaces = []; }
return wxPlaces;
}
function wxPlacesWrite(list) {
wxPlaces = (Array.isArray(list) ? list : []).filter(p => p && p.title).map(p => Object.assign({}, p, {
id: String(p.id != null ? p.id : (p.lat + ',' + p.lon)),
}));
try { localStorage.setItem(LS_WX_PLACES, JSON.stringify(wxPlaces)); } catch (e) {   }
return wxPlaces;
}
async function wxPlacesLoad() {
wxPlacesRead();
try {
const res = await apiFetch('/api/pinn/residence/weather-places', { cache: 'no-store' });
if (res.status === 404) return wxPlaces; 
const body = await res.json().catch(() => ({}));
if (Array.isArray(body.places)) wxPlacesWrite(body.places);
} catch (e) {   }
return wxPlaces;
}
async function wxPlacesAdd(place) {
const res = await apiFetch('/api/pinn/residence/weather-places', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: place.title, addition: place.addition || '', lat: place.lat, lon: place.lon, country: place.country || '' }) });
const body = await res.json().catch(() => ({}));

if (res.status === 404) {
const id = String(place.id != null ? place.id : (place.lat + ',' + place.lon));
const list = wxPlacesRead().filter(p => String(p.id) !== id);
list.push(Object.assign({}, place, { id: id }));
wxPlacesWrite(list);
return wxPlaces;
}
if (!res.ok || body.error) throw new Error(body.error || tk('common.saveFailed'));
if (Array.isArray(body.places)) wxPlacesWrite(body.places);
else await wxPlacesLoad();
return wxPlaces;
}
async function wxPlacesRemove(id) {
const res = await apiFetch('/api/pinn/residence/weather-places/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) });
const body = await res.json().catch(() => ({}));
if (res.status === 404) return wxPlacesWrite(wxPlacesRead().filter(p => String(p.id) !== String(id)));
if (!res.ok || body.error) throw new Error(body.error || tk('common.removeFailed'));
if (Array.isArray(body.places)) wxPlacesWrite(body.places);
else await wxPlacesLoad();
return wxPlaces;
}

function initWeather() {
fetchWeather();
wxPlacesLoad();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('weather');

;/* js/residence.js */




var LS_HOME = 'pinn.home'; 
var LS_HOME_STATE = 'pinn.homeState'; 
var homeInfo = null; 
var homeOptions = null; 
var homeCanEdit = false;
var homeServerMissing = false;
var homeLoading = false;

var HOME_STATES_CN = {
'CN-AH': ['安徽省', 'Anhui'], 'CN-BJ': ['北京市', 'Beijing'], 'CN-CQ': ['重庆市', 'Chongqing'], 'CN-FJ': ['福建省', 'Fujian'],
'CN-GD': ['广东省', 'Guangdong'], 'CN-GS': ['甘肃省', 'Gansu'], 'CN-GX': ['广西壮族自治区', 'Guangxi'], 'CN-GZ': ['贵州省', 'Guizhou'],
'CN-HA': ['河南省', 'Henan'], 'CN-HB': ['湖北省', 'Hubei'], 'CN-HE': ['河北省', 'Hebei'], 'CN-HI': ['海南省', 'Hainan'],
'CN-HK': ['香港特别行政区', 'Hong Kong'], 'CN-HL': ['黑龙江省', 'Heilongjiang'], 'CN-HN': ['湖南省', 'Hunan'],
'CN-JL': ['吉林省', 'Jilin'], 'CN-JS': ['江苏省', 'Jiangsu'], 'CN-JX': ['江西省', 'Jiangxi'], 'CN-LN': ['辽宁省', 'Liaoning'],
'CN-MO': ['澳门特别行政区', 'Macao'], 'CN-NM': ['内蒙古自治区', 'Inner Mongolia'], 'CN-NX': ['宁夏回族自治区', 'Ningxia'],
'CN-QH': ['青海省', 'Qinghai'], 'CN-SC': ['四川省', 'Sichuan'], 'CN-SD': ['山东省', 'Shandong'], 'CN-SH': ['上海市', 'Shanghai'],
'CN-SN': ['陕西省', 'Shaanxi'], 'CN-SX': ['山西省', 'Shanxi'], 'CN-TJ': ['天津市', 'Tianjin'], 'CN-TW': ['台湾省', 'Taiwan'],
'CN-XJ': ['新疆维吾尔自治区', 'Xinjiang'], 'CN-XZ': ['西藏自治区', 'Tibet'], 'CN-YN': ['云南省', 'Yunnan'], 'CN-ZJ': ['浙江省', 'Zhejiang'],
};


function homeStatesOfCountry() {
return homeCountry() === 'CN' ? HOME_STATES_CN : {};
}

var HOME_COUNTRIES = (function () {
var all = {};
Object.keys(HOME_STATES_CN).forEach(function (k) { all[k] = HOME_STATES_CN[k][0]; });
if (typeof Proxy !== 'function') return all;

return new Proxy(all, {
ownKeys: function () { return Object.keys(homeStatesOfCountry()); },
getOwnPropertyDescriptor: function (t, k) {
if (Object.prototype.hasOwnProperty.call(all, k)) return { value: all[k], enumerable: true, configurable: true, writable: true };
return undefined;
},
get: function (t, k) { return all[k]; },
});
})();

function homeCountry() {
const c = String((homeInfo && homeInfo.country) || '').toUpperCase();
if (c) return c;
try { if (window.PINN_REGION && PINN_REGION.countryCode) return String(PINN_REGION.countryCode).toUpperCase(); } catch (e) {   }
return '';
}

var HOME_FORMER_KEYS = { calendar: 'kalender' };

function homeWithFormer(o) {
try { if (o && window.PINN_API_KEYS) PINN_API_KEYS.formerGetters(o, 0, HOME_FORMER_KEYS); } catch (e) {   }
return o;
}

function homeCacheNew(c) {
if (!c || typeof c !== 'object' || c.family !== undefined || c.familie === undefined) return c;
const K = window.PINN_API_KEYS;
const conv = (o) => {
if (!o || !K) return o || null;

const c = Object.assign({}, o);
if (c.kalender && !c.calendar) { c.calendar = c.kalender; delete c.kalender; }
return K.deepNew(c);
};
return { family: c.familie, home: conv(c.zuhause), options: conv(c.optionen), canEdit: !!c.darf, ts: c.ts };
}
function homeLoadCache(familyId) {
homeInfo = null;
homeOptions = null;
if (!familyId) return;
try {
const c = homeCacheNew(JSON.parse(localStorage.getItem(LS_HOME) || 'null'));
if (c && c.family === familyId) {
homeInfo = homeWithFormer(c.home || null);
homeOptions = homeWithFormer(c.options || null);
homeCanEdit = !!c.canEdit;
}
} catch (e) {   }
}
function homeWriteCache(familyId) {
try { localStorage.setItem(LS_HOME, JSON.stringify({ family: familyId, home: homeInfo, options: homeOptions, canEdit: homeCanEdit, ts: Date.now() })); } catch (e) {   }
}
function homeState() {
const s = (homeOptions && homeOptions.state) || (homeInfo && homeInfo.state) || '';
if (s) return s;

return homeLocalState();
}

function homeLocalState() {
try {
const o = JSON.parse(localStorage.getItem(LS_HOME_STATE) || 'null');
if (o && typeof o.state === 'string' && o.state) return o.state;
} catch (e) {   }
return '';
}
function homeSaveLocalState(code) {
try {
if (code) localStorage.setItem(LS_HOME_STATE, JSON.stringify({ state: code, ts: Date.now() }));
else localStorage.removeItem(LS_HOME_STATE);
} catch (e) {   }
}

function homeApply(body, familyId) {
const before = JSON.stringify([homeInfo, homeOptions]);
homeInfo = homeWithFormer(body && body.home ? body.home : null);
homeOptions = homeWithFormer(body && body.options ? body.options : null);
if (body && typeof body.canEdit === 'boolean') homeCanEdit = body.canEdit;

const st = (homeOptions && homeOptions.state) || (homeInfo && homeInfo.state) || '';
if (st) homeSaveLocalState(st);
homeWriteCache(familyId);
if (before !== JSON.stringify([homeInfo, homeOptions])) homeChanged();
else { try { renderHomeSettings(); } catch (e) {   } }
}

document.addEventListener('change', (ev) => {
const el = ev.target;
if (!el || el.id !== 'homeStateSelect') return;
homeSaveLocalState(String(el.value || ''));
hcInvalidate();
try { rebuildEvents(); renderCalendar(); } catch (e) {   }
});
function homeChanged() {
initWeather();
hcInvalidate();
hcLoadSchoolHolidays(false);
try { rebuildEvents(); renderCalendar(); } catch (e) {   }
try { renderHomeSettings(); } catch (e) {   }
try { renderWeatherTile(); } catch (e) {   }
try { if (kidPageMemberId) renderKidPage(); } catch (e) {   }
try { paCall('location.homeChanged'); } catch (e) {   }
}
async function loadHome() {
const fam = outboxFamily();
if (!fam || homeLoading) return;
homeLoading = true;
try {
const res = await apiFetch('/api/pinn/residence', { cache: 'no-store' });
if (res.status === 404) { homeServerMissing = true; try { renderHomeSettings(); } catch (e) {   } return; }
if (!res.ok) return;
const body = await res.json();
homeServerMissing = false;
homeApply(body, fam);
} catch (e) {
 
} finally {
homeLoading = false;
}
}
 
function sunTimesFor(date, lat, lon) {
const rad = Math.PI / 180;
const noonMs = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate(), 12);
const n = Math.round(noonMs / 86400000 + 2440587.5 - 2451545.0);
const jStar = n - lon / 360;
const M = ((357.5291 + 0.98560028 * jStar) % 360 + 360) % 360;
const Mr = M * rad;
const C = 1.9148 * Math.sin(Mr) + 0.02 * Math.sin(2 * Mr) + 0.0003 * Math.sin(3 * Mr);
const L = (M + C + 180 + 102.9372) % 360;
const Lr = L * rad;
const jTransit = 2451545.0 + jStar + 0.0053 * Math.sin(Mr) - 0.0069 * Math.sin(2 * Lr);
const sinD = Math.sin(Lr) * Math.sin(23.4397 * rad);
const cosD = Math.cos(Math.asin(sinD));
const cosW = (Math.sin(-0.833 * rad) - Math.sin(lat * rad) * sinD) / (Math.cos(lat * rad) * cosD);
if (cosW > 1 || cosW < -1) return { sunrise: null, sunset: null, polar: cosW > 1 ? 'night' : 'day' };
const w = Math.acos(cosW) / rad;
const toDate = (J) => new Date((J - 2440587.5) * 86400000);
return { sunrise: toDate(jTransit - w / 360), sunset: toDate(jTransit + w / 360) };
}
function homeSunTimes(date) {
if (!homeInfo || !isFinite(homeInfo.lat) || !isFinite(homeInfo.lon)) return null;
const st = sunTimesFor(date || new Date(), Number(homeInfo.lat), Number(homeInfo.lon));

Object.defineProperties(st, { auf: { get() { return this.sunrise; } }, unter: { get() { return this.sunset; } } });
return st;
}
function homeFmtTime(d) { return d ? d.toLocaleTimeString(PINN_I18N.language.locale, { hour: '2-digit', minute: '2-digit' }) : '–'; }
function homeSunLine(date) {
const st = homeSunTimes(date);
if (!st || !st.sunrise) return '';
return `🌅 ${homeFmtTime(st.sunrise)} · 🌇 ${homeFmtTime(st.sunset)}`;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('residence');

;/* js/holidays.js */


 
var hcSig = '';
var hcList = [];
var hcLoadingSchool = false;
function hcInvalidate() { hcSig = ''; }
 

var HC_LUNAR = [
0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,
0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,0x0d520,
];

var HC_TERMS = [0,21208,42467,63836,85337,107014,128867,150921,173149,195551,218072,240693,263343,285989,308563,331033,353350,375494,397447,419210,440795,462224,483532,504758];
function hcLunarLeapMonth(y) { return HC_LUNAR[y - 1900] & 0xf; }
function hcLunarLeapDays(y) { return hcLunarLeapMonth(y) ? ((HC_LUNAR[y - 1900] & 0x10000) ? 30 : 29) : 0; }
function hcLunarMonthDays(y, m) { return (HC_LUNAR[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
function hcLunarYearDays(y) {
let sum = 348;
for (let i = 0x8000; i > 0x8; i >>= 1) sum += (HC_LUNAR[y - 1900] & i) ? 1 : 0;
return sum + hcLunarLeapDays(y);
}

function hcLunarToSolar(y, m, d, leap) {
if (y < 1900 || y > 2100) return '';
let offset = 0;
for (let i = 1900; i < y; i++) offset += hcLunarYearDays(i);
const lm = hcLunarLeapMonth(y);
for (let i = 1; i < m; i++) {
offset += hcLunarMonthDays(y, i);
if (lm > 0 && i === lm) offset += hcLunarLeapDays(y);
}
if (leap) offset += hcLunarMonthDays(y, m);
offset += d - 1;
const t = new Date(Date.UTC(1900, 0, 31) + offset * 86400000);
return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
}

function hcTermDay(y, n) {
const t = new Date((31556925974.7 * (y - 1900) + HC_TERMS[n] * 60000) + Date.UTC(1900, 0, 6, 2, 5));
return t.getUTCDate();
}

function hcShift(iso, n) {
const p = String(iso).split('-');
const t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]) + n * 86400000);
return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
}

function hcAppIsZh() {
try { return !!(window.PINN_I18N && PINN_I18N.current === 'zh'); } catch (e) { return false; }
}


function hcCnPublicHolidays(y) {
if (y < 1901 || y > 2100) return [];
const zh = hcAppIsZh();
const nm = (a, b) => (zh ? a : b);
const cny = hcLunarToSolar(y, 1, 1, false);
if (!cny) return [];
const rows = [
[y + '-01-01', nm('元旦', "New Year's Day")],
[hcShift(cny, -1), nm('除夕', "Chinese New Year's Eve")],
[cny, nm('春节', 'Spring Festival')],
[hcShift(cny, 1), nm('春节', 'Spring Festival')],
[hcShift(cny, 2), nm('春节', 'Spring Festival')],
[y + '-04-' + pad2(hcTermDay(y, 6)), nm('清明节', 'Qingming Festival')],
[y + '-05-01', nm('劳动节', 'Labour Day')],
[y + '-05-02', nm('劳动节', 'Labour Day')],
[hcLunarToSolar(y, 5, 5, false), nm('端午节', 'Dragon Boat Festival')],
[hcLunarToSolar(y, 8, 15, false), nm('中秋节', 'Mid-Autumn Festival')],
[y + '-10-01', nm('国庆节', 'National Day')],
[y + '-10-02', nm('国庆节', 'National Day')],
[y + '-10-03', nm('国庆节', 'National Day')],
];

const byDate = new Map();
rows.filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r[0])).forEach(r => {
const old = byDate.get(r[0]);
byDate.set(r[0], old ? { date: r[0], name: old.name + ' · ' + r[1], regional: false } : { date: r[0], name: r[1], regional: false });
});
return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? -1 : (a.date > b.date ? 1 : 0)));
}

function hcHolidayData(y) {
try {
const list = typeof paCall === 'function' ? paCall('cnfest.holidays', y) : undefined;
if (Array.isArray(list) && list.length) {

return list.filter(h => h && /^\d{4}-\d{2}-\d{2}$/.test(String(h.date || '')) && h.isOff !== false)
.map(h => ({ date: h.date, name: String(h.name || ''), regional: false }));
}
} catch (e) {   }
return hcCnPublicHolidays(y);
}
function hcPublicHolidays(y) {
return hcHolidayData(y);
}

function hcMakeupWorkdays(y) {
try {
const list = typeof paCall === 'function' ? paCall('cnfest.makeupWorkdays', y) : undefined;
if (Array.isArray(list)) return list.filter(d => /^\d{4}-\d{2}-\d{2}$/.test(String(d)));
} catch (e) {   }
return [];
}



function hcSchoolBreaks(y) {
const zh = hcAppIsZh();
return [
{ name: zh ? '寒假（估算）' : 'Winter break (est.)', from: y + '-01-15', until: y + '-02-15' },
{ name: zh ? '暑假（估算）' : 'Summer break (est.)', from: y + '-07-01', until: y + '-08-31' },
];
}



async function hcLoadSchoolHolidays(force) {
hcLoadingSchool = false;
hcInvalidate();
return undefined;
}
function hcFmtDate(d) {
const p = String(d).split('-');
if (p.length !== 3) return d;
try { return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return `${p[2]}.${p[1]}.${p[0]}`; }
}

function homeStateLabel(bl) {

if (typeof HOME_STATES_CN !== 'undefined' && HOME_STATES_CN[bl]) {
return hcAppIsZh() ? HOME_STATES_CN[bl][0] : HOME_STATES_CN[bl][1];
}
return ((typeof HOME_COUNTRIES !== 'undefined' && HOME_COUNTRIES[bl]) || bl);
}

function hcCountry() {
if (typeof homeCountry === 'function') { const c = homeCountry(); if (c) return c; }

const bl = homeState();
if (bl && /^CN-/.test(bl)) return 'CN';
try { if (window.PINN_REGION && PINN_REGION.countryCode) return String(PINN_REGION.countryCode).toUpperCase(); } catch (e) {   }
return '';
}

function homeCalendarEvents() {
const bl = homeState();
const country = hcCountry();
const isCn = country === 'CN';

if (!bl && !isCn) return [];
const o = homeOptions || {};
const showHol = o.holidays !== false, showSchool = o.schoolHolidays !== false;
if (!showHol && !showSchool) return [];
const y = new Date().getFullYear();
const sig = [bl, country, showHol, showSchool, y].join('|');
if (sig === hcSig) return hcList;
const land = homeStateLabel(bl);

const descHol = isCn
? (hcAppIsZh() ? '中国法定假日' : 'Statutory holidays of China')
: '';
const descSchool = isCn
? (hcAppIsZh() ? '寒暑假估算，非官方校历' : 'Estimated winter/summer break, not an official school calendar')
: '';
const mk = (id, date, title, desc, kind) => ({
id, date, time: '', endTime: null, title, memberId: null, location: '', description: desc,
fullDayFiller: false, pinnHref: '', pinnCalName: '', isRecurring: false, pinnHoliday: kind,
});
const out = [];
if (showHol) {
for (let yy = y - 1; yy <= y + 2; yy++) {
const list = isCn ? hcPublicHolidays(yy) : [];
list.forEach(h => out.push(mk('pinn-ft-' + h.date, h.date, h.name, descHol, 'publicHoliday')));
}
}
if (showSchool && isCn) {
const seen = new Set();
for (let yy = y - 1; yy <= y + 2; yy++) {
hcSchoolBreaks(yy).forEach(f => {
const sk = f.from + '|' + f.name;
if (seen.has(sk) || !f.from || !f.until) return;
seen.add(sk);
const desc = tk('holiday.school', { state: land, from: hcFmtDate(f.from), to: hcFmtDate(f.until) });
let d = f.from, guard = 0;
while (d <= f.until && guard++ < 120) {
out.push(mk('pinn-sf-' + d + '-' + sk, d, f.name, desc, 'schoolHoliday'));
d = addDaysToDateStr(d, 1);
}
});
}
}
hcSig = sig;
hcList = out;
return out;
}



document.addEventListener('pinn-cnfest-updated', function () {
hcSig = '';
try { rebuildEvents(); renderCalendar(); } catch (e) {   }
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('holidays');

;/* js/members.js */




function memberById(id) { return members.find(m => m.id === id); }


function assignLang() { try { return (PINN_I18N.language && PINN_I18N.language.code) || 'zh'; } catch (e) { return 'zh'; } }
function parseAssignLine(text) { return PINN_TEXTKERN.assign.parse(text); }

function buildAssignLine(names) { return PINN_TEXTKERN.assign.line(assignLang(), names); }

function membersOfAssignLine(text) {
const a = parseAssignLine(text);
if (!a.found) return [];
if (a.all) return members;
return members.filter(m => a.names.includes(String(memberLabelRaw(m) || '').toLowerCase()) || a.names.includes(String(m.name || '').toLowerCase()));
}


function getAssignedMembersForEvent(ev) {
if (!ev || !ev.description) return [];
return membersOfAssignLine(ev.description);
}


function localizeNotes(text) {
const raw = String(text || '');
const a = parseAssignLine(raw);
let out = raw;
if (a.found) {
const shown = a.raw.split(/[,\uFF0C\u3001]/).map(n => n.trim()).filter(Boolean)
.map(n => PINN_TEXTKERN.assign.isAllWord(n) ? tk('tasks.everyone') : localizeOwnName(n)).join(', ');
const rest = PINN_TEXTKERN.assign.strip(raw);
out = (rest ? rest + '\n\n' : '') + tk('event.assignedLine', { names: shown });
}

const rides = PINN_TEXTKERN.rides.parse(out);
['bring', 'pickup'].forEach(k => {
if (!rides[k]) return;
const mark = PINN_TEXTKERN.rides.line(k, '', '').split(' ')[0];
out = out.split('\n').map(l => (l.trim().startsWith(mark) ? PINN_TEXTKERN.rides.line(k, tk('ride.' + k), localizeOwnName(rides[k])) : l)).join('\n');
});
return out
.replace(/^Aus pinn\. → Fahrzeuge → (.+)$/m, (m, name) => tk('vehicle.task.fromStamp', { name }))
.replace(/^Eingelagert:\s*(.+)$/m, (m, place) => tk('vehicle.task.storedAt', { place }));
}

function localizeOwnName(n) {
let me = null;
try { me = currentMember(); } catch (e) { me = null; }
return me && n.toLowerCase() === String(memberLabelRaw(me) || '').toLowerCase() ? tk('member.me') : n;
}

function stripAssignedLine(text) {
return PINN_TEXTKERN.assign.strip(text);
}



function assignedMembersBarHtml(ev) {
const assigned = getAssignedMembersForEvent(ev);
if (!assigned.length) return '';
const segments = assigned.map(m => `<span class="flex-1" style="background:${escapeHtml(m.color)}"></span>`).join('');
return `<div class="absolute left-0 top-0 bottom-0 w-1 flex flex-col overflow-hidden">${segments}</div>`;
}

function memberLabelRaw(m) { return (m.displayMode === 'role' && m.role) ? m.role : m.name; }

function memberIsMe(m) {
try { const me = currentMember(); return !!(m && me && me.id === m.id); } catch (e) { return false; }
}


function memberLabel(m) { return memberIsMe(m) ? tk('member.me') : memberLabelRaw(m); }


function memberSelfTk(m, key, vals) {
return memberIsMe(m) ? tk(key + 'Me', vals || {}) : tk(key, Object.assign({}, vals || {}, { name: memberLabelRaw(m) }));
}
function memberAvatarInnerHTML(m) {
if (m.photo) return `<img src="${escapeHtml(m.photo)}" class="w-full h-full object-cover" alt="" />`;
if (m.avatar) return `<span class="flex items-center justify-center w-full h-full text-base leading-none">${escapeHtml(m.avatar)}</span>`;
const bg = (!m.color || m.color === 'transparent') ? '#9A9A92' : m.color;
const initial = (m.name || '?').trim().charAt(0).toUpperCase() || '?';
return `<span class="flex items-center justify-center w-full h-full text-white text-xs font-semibold" style="background:${escapeHtml(bg)}">${escapeHtml(initial)}</span>`;
}
function memberBorderColor(m) { return (!m.color || m.color === 'transparent') ? 'transparent' : m.color; }
function renderMemberChips() {
['memberChips', 'memberChipsTasks'].forEach(containerId => {
const wrap = document.getElementById(containerId);
if (!wrap) return;
wrap.innerHTML = '';
members.forEach(m => {
const isDimmed = activeMemberFilter.size > 0 && !activeMemberFilter.has(m.id);
const isActive = activeMemberFilter.has(m.id);
const chip = document.createElement('button');
chip.type = 'button';
chip.className = 'inline-flex items-center gap-1.5 pl-0.5 pr-2.5 py-0.5 rounded-full text-xs font-medium bg-ink/5 transition ' + (isDimmed ? 'opacity-35' : '') + (isActive ? ' ring-2 ring-offset-1 ring-ink/70' : '');
const avatarHtml = `<span class="w-6 h-6 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span>`;

chip.innerHTML = `${avatarHtml}<span>${escapeHtml(memberLabel(m))}</span>`;
chip.title = tk('member.clickHighlightOnlyPersons');
chip.addEventListener('click', () => {
if (activeMemberFilter.has(m.id)) activeMemberFilter.delete(m.id);
else activeMemberFilter.add(m.id);
renderMemberChips();
renderCalendar();
renderTasks();
});
wrap.appendChild(chip);
});
});
try { renderFamilyTile(); } catch (e) {   }
}
function passesMemberFilter(memberId) {
if (!memberId) return true; 
return activeMemberFilter.size === 0 || activeMemberFilter.has(memberId);
}



function matchesActiveMemberFilter(item) {
if (activeMemberFilter.size === 0) return true;
return getAssignedMembersForEvent(item).some(m => activeMemberFilter.has(m.id));
}


function memberFilterSortWeight(item) {
return matchesActiveMemberFilter(item) ? 0 : 1;
}



function isEventVisibleAsCalendarEntry(ev) {
if (appleCalendar.taskCalendarName && ev.pinnCalName === appleCalendar.taskCalendarName && !appleCalendar.showTaskCalendarAsEvents) {
return false;
}
return true;
}
function renderMemberAvatarPreview() {
const el = document.getElementById('memberAvatarPreview');
el.style.borderColor = memberBorderColor({ color: selectedMemberColor });
el.innerHTML = memberAvatarInnerHTML({ photo: pendingMemberPhoto, avatar: pendingMemberAvatar, color: selectedMemberColor, name: document.getElementById('newMemberName').value });
}
function buildAvatarGrids() {
Object.keys(AVATARS).forEach(group => {
const wrap = document.querySelector(`.avatar-group[data-group="${group}"]`);
wrap.innerHTML = '';
AVATARS[group].forEach(([emoji, label]) => {
const btn = document.createElement('button');
btn.type = 'button';
btn.title = tk(label);
btn.className = 'avatar-option w-9 h-9 rounded-full border-2 border-transparent bg-ink/5 grid place-items-center text-lg hover:border-pine transition';
btn.textContent = emoji;
btn.addEventListener('click', () => {
pendingMemberAvatar = emoji;
pendingMemberPhoto = null;
document.getElementById('memberPhotoFile').value = '';
document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('border-pine'));
btn.classList.add('border-pine');
renderMemberAvatarPreview();
});
wrap.appendChild(btn);
});
});
}
buildAvatarGrids();

(window.PINN_PARTS = window.PINN_PARTS || []).push('members');

;/* js/profilepicture.js */




const AVATAR_MAX_PX = 320;
const AVATAR_MAX_CHARS = 120000; 
function shrinkAvatarImage(src) {
return new Promise((resolve, reject) => {
const img = new Image();
img.onload = () => {
const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
if (!w0 || !h0) { reject(new Error(tk('account.dashBg.unreadable'))); return; }
let max = AVATAR_MAX_PX, quality = 0.82;
for (let i = 0; i < 6; i++) {
const scale = Math.min(1, max / Math.max(w0, h0));
const w = Math.max(1, Math.round(w0 * scale)), h = Math.max(1, Math.round(h0 * scale));
const canvas = document.createElement('canvas');
canvas.width = w; canvas.height = h;
const ctx = canvas.getContext('2d');
ctx.fillStyle = '#ffffff';
ctx.fillRect(0, 0, w, h);
ctx.drawImage(img, 0, 0, w, h);
const data = canvas.toDataURL('image/jpeg', quality);
canvas.width = 0; canvas.height = 0; 
if (/^data:image\/jpeg;base64,/.test(data) && data.length <= AVATAR_MAX_CHARS) { resolve(data); return; }
if (quality > 0.6) quality -= 0.1; else max = Math.round(max * 0.8);
}
reject(new Error(tk('account.dashBg.unreadable')));
};
img.onerror = () => reject(new Error(tk('account.dashBg.unreadable')));
img.src = src;
});
}



function readAvatarPhotoFile(file) {
if (!file || !/^image\//.test(file.type || 'image/')) return Promise.reject(new Error(tk('account.dashBg.notAnImage')));
const url = URL.createObjectURL(file);
return openAvatarCropper(url).then(data => shrinkAvatarImage(data)).finally(() => URL.revokeObjectURL(url));
}


const AVATAR_CROP_SRC_PX = 1600;
const AVATAR_CROP_CIRCLE = 0.84; 
let avatarCropOpen = false;
function openAvatarCropper(src) {
return new Promise((resolve, reject) => {
const img = new Image();
img.onerror = () => reject(new Error(tk('account.dashBg.unreadable')));
img.onload = () => {
const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
if (!w0 || !h0) { reject(new Error(tk('account.dashBg.unreadable'))); return; }
const k = Math.min(1, AVATAR_CROP_SRC_PX / Math.max(w0, h0));
const W = Math.max(1, Math.round(w0 * k)), H = Math.max(1, Math.round(h0 * k));
const srcCanvas = document.createElement('canvas');
srcCanvas.width = W; srcCanvas.height = H;
const sctx = srcCanvas.getContext('2d');
sctx.fillStyle = '#ffffff';
sctx.fillRect(0, 0, W, H);
sctx.drawImage(img, 0, 0, W, H);
avatarCropUi(srcCanvas, resolve, reject);
};
img.src = src;
});
}
function avatarCropUi(srcCanvas, resolve, reject) {
const W = srcCanvas.width, H = srcCanvas.height;
const wrap = document.createElement('div');
wrap.id = 'avatarCropModal';
wrap.className = 'fixed inset-0 bg-ink/30 backdrop-blur-sm grid place-items-center p-4';
wrap.style.zIndex = '600'; 
wrap.setAttribute('role', 'dialog');
wrap.setAttribute('aria-modal', 'true');
wrap.innerHTML = `
    <div class="bg-white rounded-2xl p-5 w-full max-w-sm max-h-[90vh] overflow-y-auto fade-in">
      <div class="flex items-center justify-between gap-2 mb-3">
        <h3 class="font-head text-lg">${tk('recipe.edit.crop')}</h3>
        <button type="button" data-avc="reset" class="text-xs text-ink/40 hover:text-pine transition">${tk('common.reset')}</button>
      </div>
      <div class="avc-stage" tabindex="0" aria-label="${escapeHtml(tk('recipe.edit.cropLabel'))}"><div class="avc-ring" aria-hidden="true"></div></div>
      <div class="flex items-center gap-3 mt-3">
        <span class="text-xs text-ink/40" aria-hidden="true">−</span>
        <input data-avc="zoom" type="range" min="100" max="500" step="1" value="100" class="flex-1" style="accent-color: var(--c-pine);" aria-label="${escapeHtml(tk('recipe.edit.zoom'))}" />
        <span class="text-sm text-ink/40" aria-hidden="true">+</span>
      </div>
      <p class="text-[11px] text-ink/40 mt-1.5">${tk('avatar.dragPictureMoveZoom')}</p>
      <div class="flex justify-end gap-2 mt-4">
        <button type="button" data-avc="cancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${tk('common.cancel')}</button>
        <button type="button" data-avc="ok" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium transition">${tk('common.apply')}</button>
      </div>
    </div>`;
const stage = wrap.querySelector('.avc-stage');
stage.insertBefore(srcCanvas, stage.firstChild);
const zoomEl = wrap.querySelector('[data-avc="zoom"]');
document.body.appendChild(wrap);
avatarCropOpen = true;

let cx = W / 2, cy = H / 2, zoom = 1;
const ZMIN = 1, ZMAX = 5;
const stageSize = () => stage.clientWidth || 280;
const scale = () => (stageSize() * AVATAR_CROP_CIRCLE / Math.min(W, H)) * zoom; 
function clamp() {
const half = (stageSize() * AVATAR_CROP_CIRCLE / 2) / scale(); 
cx = Math.min(W - half, Math.max(half, cx));
cy = Math.min(H - half, Math.max(half, cy));
}
function draw() {
clamp();
const s = scale(), size = stageSize();
const left = size / 2 - cx * s, top = size / 2 - cy * s;
srcCanvas.style.width = W + 'px';
srcCanvas.style.height = H + 'px';
srcCanvas.style.transform = `translate(${left}px, ${top}px) scale(${s})`;
zoomEl.value = String(Math.round(zoom * 100));
}
function setZoom(z) { zoom = Math.min(ZMAX, Math.max(ZMIN, z)); draw(); }
function moveBy(dx, dy) { const s = scale(); cx -= dx / s; cy -= dy / s; draw(); }

const pts = new Map();
let pinch = null;
stage.addEventListener('pointerdown', (e) => {
stage.setPointerCapture && stage.setPointerCapture(e.pointerId);
pts.set(e.pointerId, { x: e.clientX, y: e.clientY });
stage.classList.add('is-dragging');
if (pts.size === 2) {
const [a, b] = Array.from(pts.values());
pinch = { d: Math.hypot(a.x - b.x, a.y - b.y) || 1, z: zoom };
}
e.preventDefault();
});
stage.addEventListener('pointermove', (e) => {
const prev = pts.get(e.pointerId);
if (!prev) return;
const cur = { x: e.clientX, y: e.clientY };
pts.set(e.pointerId, cur);
if (pts.size >= 2 && pinch) {
const [a, b] = Array.from(pts.values());
setZoom(pinch.z * (Math.hypot(a.x - b.x, a.y - b.y) || 1) / pinch.d);
moveBy((cur.x - prev.x) / 2, (cur.y - prev.y) / 2);
} else if (pts.size === 1) {
moveBy(cur.x - prev.x, cur.y - prev.y);
}
e.preventDefault();
});
const up = (e) => {
pts.delete(e.pointerId);
if (pts.size < 2) pinch = null;
if (!pts.size) stage.classList.remove('is-dragging');
};
stage.addEventListener('pointerup', up);
stage.addEventListener('pointercancel', up);
stage.addEventListener('wheel', (e) => {
e.preventDefault();
setZoom(zoom * Math.exp(-(e.deltaY || 0) * (e.ctrlKey ? 0.01 : 0.002)));
}, { passive: false });

let gz = 1;
stage.addEventListener('gesturestart', (e) => { e.preventDefault(); gz = zoom; });
stage.addEventListener('gesturechange', (e) => { e.preventDefault(); setZoom(gz * (e.scale || 1)); });
stage.addEventListener('keydown', (e) => {
const step = e.shiftKey ? 30 : 10;
if (e.key === 'ArrowLeft') moveBy(step, 0);
else if (e.key === 'ArrowRight') moveBy(-step, 0);
else if (e.key === 'ArrowUp') moveBy(0, step);
else if (e.key === 'ArrowDown') moveBy(0, -step);
else if (e.key === '+' || e.key === '=') setZoom(zoom * 1.1);
else if (e.key === '-' || e.key === '_') setZoom(zoom / 1.1);
else return;
e.preventDefault();
});
zoomEl.addEventListener('input', () => setZoom((Number(zoomEl.value) || 100) / 100));
function close() {
avatarCropOpen = false;
window.removeEventListener('keydown', onKey, true);
window.removeEventListener('resize', draw);
wrap.remove();
}
function cancel() {
close();
srcCanvas.width = 0; srcCanvas.height = 0; 
const err = new Error('');
err.cancelled = true;
reject(err);
}
function finish() {
clamp();
const side = (stageSize() * AVATAR_CROP_CIRCLE) / scale();
const out = document.createElement('canvas');
out.width = AVATAR_MAX_PX; out.height = AVATAR_MAX_PX;
const octx = out.getContext('2d');
octx.fillStyle = '#ffffff';
octx.fillRect(0, 0, out.width, out.height);
octx.imageSmoothingQuality = 'high';
octx.drawImage(srcCanvas, cx - side / 2, cy - side / 2, side, side, 0, 0, out.width, out.height);
const data = out.toDataURL('image/jpeg', 0.88);
out.width = 0; out.height = 0;
close();
srcCanvas.width = 0; srcCanvas.height = 0;
if (/^data:image\/jpeg;base64,/.test(data)) resolve(data);
else reject(new Error(tk('account.dashBg.unreadable')));
}

function onKey(e) {
if (e.key !== 'Escape') return;
e.stopImmediatePropagation();
e.preventDefault();
cancel();
}
window.addEventListener('keydown', onKey, true);
window.addEventListener('resize', draw);
wrap.addEventListener('click', (e) => {
const b = e.target.closest('[data-avc]');
if (e.target === wrap) { cancel(); return; }
if (!b) return;
if (b.dataset.avc === 'cancel') cancel();
else if (b.dataset.avc === 'ok') finish();
else if (b.dataset.avc === 'reset') { cx = W / 2; cy = H / 2; setZoom(1); }
});
requestAnimationFrame(() => { draw(); try { stage.focus({ preventScroll: true }); } catch (e) {   } });
}

let avatarShrinkRunning = false;
async function shrinkOversizedMemberPhotos() {
if (avatarShrinkRunning || !Array.isArray(members)) return;
const big = members.filter(m => m && typeof m.photo === 'string' && m.photo.startsWith('data:') && m.photo.length > AVATAR_MAX_CHARS);
if (!big.length) return;
avatarShrinkRunning = true;
try {
let changed = false;
for (const m of big) {
try { m.photo = await shrinkAvatarImage(m.photo); changed = true; }
catch (e) { m.photo = null; changed = true; } 
}
if (changed) {
try { renderMemberChips(); } catch (e) {   }
await saveMembers();
}
} finally { avatarShrinkRunning = false; }
}
document.getElementById('memberPhotoFile').addEventListener('change', async (e) => {
const input = e.target;
const file = input.files[0];
if (!file) return;
const preview = document.getElementById('memberAvatarPreview');
preview.style.opacity = '0.5';
try {
const data = await readAvatarPhotoFile(file);
pendingMemberPhoto = data;
pendingMemberAvatar = null;
document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('border-pine'));
} catch (err) {
if (!(err && err.cancelled)) alert(err && err.message ? err.message : tk('account.dashBg.unreadable'));
} finally {
preview.style.opacity = '';
input.value = '';
renderMemberAvatarPreview();
}
});
document.getElementById('memberRemoveImage').addEventListener('click', () => {
pendingMemberPhoto = null;
pendingMemberAvatar = null;
document.getElementById('memberPhotoFile').value = '';
document.querySelectorAll('.avatar-option').forEach(b => b.classList.remove('border-pine'));
renderMemberAvatarPreview();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('profilepicture');

;/* js/member.js */




function canEditMember(m) {
if (!m || isCurrentUserGuest()) return false;
if (isCurrentUserAdmin()) return true;
const me = currentMember();
return !!(me && me.id === m.id && !m.childLock && !memberKidsOnly(m));
}
function openMemberModal(existingId = null) {
if (isCurrentUserGuest()) return; 
if (existingId && !canEditMember(memberById(existingId))) {
const target = memberById(existingId);
alert(target && (target.childLock || memberKidsOnly(target)) && currentMember() && currentMember().id === target.id
? tk('member.onlyAdminCanEdit')
: tk('member.canOnlyEditOwn'));
return;
}
if (!existingId && !isCurrentUserAdmin()) {
alert(tk('member.onlyAdminCanCreate'));
return;
}
editingMemberId = existingId;
const existing = existingId ? memberById(existingId) : null;
document.getElementById('memberModalTitle').textContent = existing ? tk('member.editFamilyMember') : tk('member.addFamilyMember');
document.getElementById('saveMember').textContent = existing ? tk('common.save') : tk('common.add');
document.getElementById('newMemberName').value = existing ? existing.name : '';
document.getElementById('newMemberRole').value = existing ? (existing.role || '') : '';
document.getElementById('memberPhotoFile').value = '';
selectedDisplayMode = existing ? existing.displayMode : 'name';
document.querySelectorAll('.display-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.display === selectedDisplayMode));
pendingMemberPhoto = existing ? (existing.photo || null) : null;
pendingMemberAvatar = existing ? (existing.avatar || null) : null;
document.querySelectorAll('.avatar-option').forEach(b => b.classList.toggle('border-pine', pendingMemberAvatar && b.textContent === pendingMemberAvatar));
selectedMemberColor = existing ? (existing.color || PALETTE[0]) : PALETTE[members.length % PALETTE.length];
const picker = document.getElementById('colorPicker');
const customInput = document.getElementById('customColorInput');
picker.innerHTML = '';
PALETTE.forEach(c => {
const dot = document.createElement('button');
dot.type = 'button';
dot.className = 'w-7 h-7 rounded-full border-2';
dot.style.backgroundColor = c;
dot.style.borderColor = c === selectedMemberColor ? '#25231F' : 'transparent';
dot.addEventListener('click', () => {
selectedMemberColor = c;
[...picker.children].forEach(ch => ch.style.borderColor = 'transparent');
dot.style.borderColor = '#25231F';
customInput.style.borderColor = 'transparent';
renderMemberAvatarPreview();
});
picker.appendChild(dot);
});
const transparentDot = document.createElement('button');
transparentDot.type = 'button';
transparentDot.title = tk('member.transparent');
transparentDot.className = 'w-7 h-7 rounded-full border-2 bg-white relative overflow-hidden';
transparentDot.style.backgroundImage = 'linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%), linear-gradient(45deg, #ddd 25%, transparent 25%, transparent 75%, #ddd 75%)';
transparentDot.style.backgroundSize = '8px 8px';
transparentDot.style.backgroundPosition = '0 0, 4px 4px';
transparentDot.style.borderColor = selectedMemberColor === 'transparent' ? '#25231F' : 'transparent';
transparentDot.addEventListener('click', () => {
selectedMemberColor = 'transparent';
[...picker.children].forEach(ch => ch.style.borderColor = 'transparent');
transparentDot.style.borderColor = '#25231F';
customInput.style.borderColor = 'transparent';
renderMemberAvatarPreview();
});
picker.appendChild(transparentDot);
const isCustomColor = selectedMemberColor !== 'transparent' && !PALETTE.includes(selectedMemberColor);
customInput.value = isCustomColor ? selectedMemberColor : selectedMemberColor === 'transparent' ? '#2F4B41' : selectedMemberColor;
customInput.style.borderColor = isCustomColor ? '#25231F' : 'transparent';
renderMemberAvatarPreview();
renderMemberLoginSection(existing);
initMemberKidSection(existing);
document.getElementById('memberModal').classList.remove('hidden');
document.getElementById('newMemberName').focus();
armModalSnapshot('memberModal');
}
 
let memberLoginMode = 'new';
let memberUsernameTouched = false;
function applyMemberLoginMode() {
document.querySelectorAll('.member-login-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.loginMode === memberLoginMode));

document.getElementById('memberLoginNew').classList.toggle('hidden', memberLoginMode === 'existing');
document.getElementById('memberLoginPasswordWrap').classList.toggle('hidden', memberLoginMode !== 'new');
document.getElementById('memberLoginStartHint').classList.toggle('hidden', memberLoginMode !== 'new');
document.getElementById('memberLoginInviteHint').classList.toggle('hidden', memberLoginMode !== 'invite');
document.getElementById('memberLoginExisting').classList.toggle('hidden', memberLoginMode !== 'existing');
}
function renderMemberLoginSection(existing) {
const section = document.getElementById('memberLoginSection');
const linkedBox = document.getElementById('memberLoginLinked');
const setupBox = document.getElementById('memberLoginSetup');
const noAdmin = document.getElementById('memberLoginNoAdmin');
const linked = existing ? profileForMember(existing.id) : null;
document.getElementById('memberLoginStatus').textContent = '';
linkedBox.classList.add('hidden');
setupBox.classList.add('hidden');
noAdmin.classList.add('hidden');
section.classList.remove('hidden');
if (linked) {
document.getElementById('memberLoginLinkedName').textContent = linked.username + (linked.role === 'admin' ? (' ' + tk('member.admin')) : '');
linkedBox.classList.remove('hidden');
return;
}
if (!isCurrentUserAdmin()) {
noAdmin.classList.remove('hidden');
return;
}
setupBox.classList.remove('hidden');
const free = unlinkedProfiles();
const select = document.getElementById('memberLoginExistingSelect');
select.innerHTML = free.length
? free.map(p => `<option value="${p.id}">${escapeHtml(p.username)}${p.role === 'admin' ? (' ' + tk('member.admin')) : ''}</option>`).join('')
: ('<option value="">' + tk('member.noFreeProfileAvailable') + '</option>');
document.querySelector('.member-login-mode-btn[data-login-mode="existing"]').disabled = !free.length;
document.querySelector('.member-login-mode-btn[data-login-mode="existing"]').classList.toggle('opacity-40', !free.length);
memberUsernameTouched = false;
document.getElementById('memberLoginUsername').value = existing ? existing.name : '';
document.getElementById('memberLoginPassword').value = '';
document.getElementById('memberLoginRole').value = 'member';
memberLoginMode = 'invite';
applyMemberLoginMode();
}
document.querySelectorAll('.member-login-mode-btn').forEach(btn => btn.addEventListener('click', () => {
if (btn.disabled) return;
memberLoginMode = btn.dataset.loginMode;
applyMemberLoginMode();
}));
document.getElementById('memberLoginUsername').addEventListener('input', () => { memberUsernameTouched = true; });
document.getElementById('newMemberName').addEventListener('input', (e) => {
if (!memberUsernameTouched && !document.getElementById('memberLoginSetup').classList.contains('hidden')) {
document.getElementById('memberLoginUsername').value = e.target.value.trim();
}
});
document.getElementById('customColorInput').addEventListener('input', (e) => {
selectedMemberColor = e.target.value;
document.querySelectorAll('#colorPicker button').forEach(b => b.style.borderColor = 'transparent');
e.target.style.borderColor = '#25231F';
renderMemberAvatarPreview();
});
document.querySelectorAll('.display-mode-btn').forEach(btn => {
btn.addEventListener('click', () => {
selectedDisplayMode = btn.dataset.display;
document.querySelectorAll('.display-mode-btn').forEach(b => b.classList.toggle('active', b === btn));
});
});
document.getElementById('settingsAddMember').addEventListener('click', () => openMemberModal(null));
function closeMemberModal() { document.getElementById('memberModal').classList.add('hidden'); }
document.getElementById('cancelMember').addEventListener('click', () => attemptCloseModal('memberModal', closeMemberModal));
wireModalOutsideClick('memberModal', closeMemberModal);
document.getElementById('saveMember').addEventListener('click', async () => {
const name = document.getElementById('newMemberName').value.trim();
if (!name) return;
const role = document.getElementById('newMemberRole').value.trim();
const status = document.getElementById('memberLoginStatus');
const btn = document.getElementById('saveMember');
status.textContent = '';
const existing = editingMemberId ? memberById(editingMemberId) : null;
if (!existing && !isCurrentUserAdmin()) {
status.textContent = tk('member.onlyAdminCanCreate2');
return;
}
if (existing && !canEditMember(existing)) {
status.textContent = tk('member.onlyAdminCanEdit2');
return;
}
const memberId = existing ? existing.id : 'm' + Date.now();
let inviteFor = '';

if (isCurrentUserAdmin() && !profileForMember(memberId)) {
btn.disabled = true;
try {
if (memberLoginMode === 'existing') {
const profileId = document.getElementById('memberLoginExistingSelect').value;
if (!profileId) throw new Error(tk('member.pleaseSelectProfile'));
await postJson('/api/pinn/users/link', { id: profileId, member: memberId });
} else {
const username = document.getElementById('memberLoginUsername').value.trim();
const invite = memberLoginMode === 'invite';
const password = invite ? newRecordId() + newRecordId() : document.getElementById('memberLoginPassword').value; 
const role = document.getElementById('memberLoginRole').value;
if (!username) throw new Error(tk('member.pleaseEnterUsernameProfile'));
if (password.length < 8) throw new Error(tk('member.startPasswordMustLeast'));
const made = await postJson('/api/pinn/users/create', { username, password, role: role, member: memberId });
if (invite) inviteFor = made.id;
}
await loadFamilyProfiles();
} catch (e) {
status.textContent = e.message;
btn.disabled = false;
return;
}
btn.disabled = false;
}
if (existing) {
Object.assign(existing, { name, role, color: selectedMemberColor, displayMode: selectedDisplayMode, photo: pendingMemberPhoto, avatar: pendingMemberAvatar });
if (pendingKidConfig) existing.kid = JSON.parse(JSON.stringify(pendingKidConfig));
} else {
const newMember = { id: memberId, name, role, color: selectedMemberColor, displayMode: selectedDisplayMode, photo: pendingMemberPhoto, avatar: pendingMemberAvatar };
if (pendingKidConfig && (pendingKidConfig.enabled || pendingKidConfig.tasks.length)) newMember.kid = JSON.parse(JSON.stringify(pendingKidConfig));
members.push(newMember);
}
saveMembers();
renderMemberChips();
renderCalendar();
if (currentView === 'settings' || currentView === 'account') renderSettings();
document.getElementById('memberModal').classList.add('hidden');
if (inviteFor) openInvite(inviteFor);
if (kidPageMemberId) renderKidPage();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('member');

;/* js/kidsdata.js */




const KID_PERIODS = [
{ id: 'morning', get label() { return tk('kid.morning'); }, icon: '🌅' },
{ id: 'midday', get label() { return tk('kid.midday'); }, icon: '☀️' },
{ id: 'afternoon', get label() { return tk('kid.afternoon'); }, icon: '🌤️' },
{ id: 'evening', get label() { return tk('kid.evening'); }, icon: '🌙' },
];
const KID_TASK_GROUPS = [{ id: 'allday', get label() { return tk('kid.allDay'); }, icon: '⭐' }, ...KID_PERIODS];
const KID_TIME_KEYS = ['morning', 'midday', 'afternoon', 'evening', 'night'];

const KID_PERIOD_TIME = { morgens: 'morning', mittags: 'midday', nachmittags: 'afternoon', abends: 'evening', nacht: 'night' };

function kidPeriodOf(v) { return PINN_VOCAB.value('kidPeriod', String(v || '')); }

function kidFormerTimeKeys(o) {
Object.keys(KID_PERIOD_TIME).forEach(f => {
if (Object.prototype.hasOwnProperty.call(o, f)) return;
try { Object.defineProperty(o, f, { configurable: true, enumerable: false, get() { return this[KID_PERIOD_TIME[f]]; }, set(v) { this[KID_PERIOD_TIME[f]] = v; } }); } catch (e) {   }
});
return o;
}
const KID_TIME_LABELS = kidFormerTimeKeys({
get morning() { return tk('kid.morningFrom'); }, get midday() { return tk('kid.middayFrom'); }, get afternoon() { return tk('kid.afternoonFrom'); },
get evening() { return tk('kid.eveningFrom'); }, get night() { return tk('kid.bedtimeFrom'); },
});
const KID_DEFAULT_TIMES = kidFormerTimeKeys({ morning: '05:00', midday: '11:00', afternoon: '14:00', evening: '17:30', night: '21:00' });
const LS_KID_SOUND = 'pinn.kidSound';


let kidPendingConfig = null;
Object.defineProperty(window, 'pendingKidConfig', {
configurable: true,
get() { return kidPendingConfig; },
set(v) { kidPendingConfig = v && typeof v === 'object' ? normalizeKidConfig(v) : null; },
});
let kidPageMemberId = null; 
let kidAudioCtx = null;
function kidAttr(s) { return escapeHtml(s).replace(/"/g, '&quot;'); }
function kidUid() { return 'k' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function kidToMin(hhmm) {
const match = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || '').trim());
if (!match) return null;
const h = Number(match[1]), m = Number(match[2]);
if (h > 23 || m > 59) return null;
return h * 60 + m;
}
function kidDefaultTasks() {
return [
['morning', '🪥', tk('kid.brushTeeth')],
['morning', '💧', tk('kid.washFace')],
['morning', '👕', tk('kid.getDressed')],
['morning', '💇‍♀️', tk('kid.combHair')],
['morning', '🥣', tk('kid.haveBreakfast')],
['midday', '🧼', tk('kid.washHands')],
['midday', '🍽️', tk('meal.type.lunchLong')],
['afternoon', '🧸', tk('kid.tidyUpToys')],
['afternoon', '🍎', tk('kid.eatFruit')],
['evening', '🍽️', tk('meal.type.dinnerLong')],
['evening', '🛁', tk('kid.wash')],
['evening', '🪥', tk('kid.brushTeeth')],
['evening', '👚', tk('kid.putPyjamas')],
['evening', '📖', tk('kid.bedtimeStory')],
['evening', '🛏️', tk('kid.goBed')],
].map(([period, emoji, title]) => ({ id: kidUid(), emoji, title, period }));
}
function normalizeKidConfig(kid) {
const k = (kid && typeof kid === 'object') ? kid : {};
const times = kidFormerTimeKeys({ ...KID_DEFAULT_TIMES });
const own = (o, key) => !!o && Object.prototype.propertyIsEnumerable.call(o, key);
Object.keys(KID_PERIOD_TIME).forEach(f => {
const key = KID_PERIOD_TIME[f];

const v = own(k.times, f) ? k.times[f] : (k.times ? k.times[key] : undefined);
if (kidToMin(v) !== null) times[key] = v;
});
const valid = new Set(KID_TASK_GROUPS.map(g => g.id));
const tasks = Array.isArray(k.tasks)
? k.tasks.filter(t => t && t.id && t.title).map(t => ({
id: String(t.id), emoji: t.emoji || '⭐', title: String(t.title), period: valid.has(kidPeriodOf(t.period)) ? kidPeriodOf(t.period) : 'allday',
stars: Math.max(1, Math.min(3, Number(t.stars) || 1)),
}))
: [];
const out = { enabled: !!k.enabled, showAllowance: !!k.showAllowance, sunset: !!(own(k, 'sonne') ? k.sonne : k.sunset), times, tasks, stars: normalizeKidStars(k.stars) };

try { Object.defineProperty(out, 'sonne', { configurable: true, enumerable: false, get() { return this.sunset; }, set(v) { this.sunset = v; } }); } catch (e) {   }
return out;
}

function kidMinToTime(min) { return String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0'); }
function kidEffectiveTimes(cfg, now) {
const times = kidFormerTimeKeys({ ...cfg.times });
if (!cfg.sunset) return times;
const st = homeSunTimes(now || new Date());
if (!st || !st.sunset) return times;
const setMin = st.sunset.getHours() * 60 + st.sunset.getMinutes();
const latest = kidToMin(times.evening), earliest = kidToMin(times.afternoon) + 15;
if (latest !== null && earliest !== null && setMin < latest) times.evening = kidMinToTime(Math.max(earliest, setMin));
return times;
}
function isKidPageEnabled(m) { return !!(m && m.kid && m.kid.enabled); }
function kidCurrentPeriod(cfg, now) {
const t = now.getHours() * 60 + now.getMinutes();
const times = kidEffectiveTimes(cfg, now);
const at = period => kidToMin(times[period]);
if (t < at('morning') || t >= at('night')) return 'night';
if (t >= at('evening')) return 'evening';
if (t >= at('afternoon')) return 'afternoon';
if (t >= at('midday')) return 'midday';
return 'morning';
}
function kidTasksForPeriod(cfg, period) {
const p = kidPeriodOf(period);
if (p === 'night') return [];
return cfg.tasks.filter(t => kidPeriodOf(t.period) === 'allday' || kidPeriodOf(t.period) === p);
}
function kidIsDone(m, taskId, today) { return !!(m.kidDone && m.kidDone[taskId] === today); }
 



const KID_REWARD_TYPES = [
{ id: 'money', get label() { return tk('depot.pocketMoney'); }, icon: '💶' },
{ id: 'screen', get label() { return tk('stars.screenTime'); }, icon: '📺' },
{ id: 'wish', get label() { return tk('stars.wish'); }, icon: '🎁' },
];
function kidStarIs(e, field, kind, value) { return !!e && PINN_VOCAB.value(kind, e[field]) === value; }
function normalizeKidStars(s) {
const x = (s && typeof s === 'object') ? s : {};
const types = new Set(KID_REWARD_TYPES.map(t => t.id));
const rewards = Array.isArray(x.rewards) ? x.rewards.filter(r => r && r.id && r.title).map(r => ({
id: String(r.id),
emoji: r.emoji || '🎁',
title: String(r.title).slice(0, 60),
type: types.has(PINN_VOCAB.value('rewardType', r.type)) ? PINN_VOCAB.value('rewardType', r.type) : 'wish',
value: Math.max(0, Math.min(100000, Number(r.value) || 0)),
cost: Math.max(1, Math.min(9999, Math.round(Number(r.cost) || 1))),
})) : [];
return { on: !!x.on, bonus: Math.max(0, Math.min(5, Math.round(Number(x.bonus) || 0))), rewards };
}
function kidStarsOn(m) { return !!(m && m.kid && m.kid.enabled && m.kid.stars && m.kid.stars.on); }
function kidStarLog(m) { return Array.isArray(m && m.kidStarLog) ? m.kidStarLog.filter(e => e && e.id) : []; }
function kidStarBalance(m) {
const base = (m && m.kidStarBase && Number(m.kidStarBase.n)) || 0;
return base + kidStarLog(m).reduce((s, e) => s + (kidStarIs(e, 's', 'starState', 'declined') ? 0 : (Number(e.n) || 0)), 0);
}
function kidStarPending(m) { return kidStarLog(m).filter(e => kidStarIs(e, 'k', 'starKind', 'exchange') && kidStarIs(e, 's', 'starState', 'open')); }
 
function kidSoundOn() {
try { return localStorage.getItem(LS_KID_SOUND) !== 'off'; } catch (e) { return true; }
}
function kidPlaySound(kind) {
if (!kidSoundOn()) return;
try {
const AC = window.AudioContext || window.webkitAudioContext;
if (!AC) return;
if (!kidAudioCtx) kidAudioCtx = new AC();
const ctx = kidAudioCtx;
if (ctx.state === 'suspended') ctx.resume();
const notes = kind === 'win' ? [523.25, 659.25, 783.99, 1046.5, 1318.5]
: kind === 'undo' ? [392, 311.13]
: [659.25, 987.77];
notes.forEach((freq, i) => {
const osc = ctx.createOscillator();
const gain = ctx.createGain();
osc.type = 'triangle';
osc.frequency.value = freq;
const t0 = ctx.currentTime + i * (kind === 'win' ? 0.11 : 0.09);
gain.gain.setValueAtTime(0.0001, t0);
gain.gain.exponentialRampToValueAtTime(0.16, t0 + 0.02);
gain.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.32);
osc.connect(gain);
gain.connect(ctx.destination);
osc.start(t0);
osc.stop(t0 + 0.35);
});
} catch (e) {   }
}
function kidConfettiBurst(x, y, count) {
const bits = ['⭐', '✨', '🎉', '💛', '🌟', '🎈', '💚', '💜'];
for (let i = 0; i < count; i++) {
const el = document.createElement('span');
el.className = 'kid-confetti';
el.textContent = bits[i % bits.length];
el.style.left = x + 'px';
el.style.top = y + 'px';
document.body.appendChild(el);
const angle = Math.random() * Math.PI * 2;
const dist = 70 + Math.random() * 120;
const dx = Math.cos(angle) * dist, dy = Math.sin(angle) * dist - 50;
const rot = (Math.random() - 0.5) * 540;
if (!el.animate) { setTimeout(() => el.remove(), 50); continue; }
const anim = el.animate([
{ transform: 'translate(0, 0) scale(.3) rotate(0deg)', opacity: 1 },
{ transform: `translate(${dx}px, ${dy}px) scale(1.15) rotate(${rot}deg)`, opacity: 1, offset: 0.6 },
{ transform: `translate(${dx * 1.1}px, ${dy + 90}px) scale(.8) rotate(${rot * 1.4}deg)`, opacity: 0 },
], { duration: 950 + Math.random() * 450, easing: 'cubic-bezier(.2,.7,.3,1)' });
anim.onfinish = () => el.remove();
}
}
function kidConfettiRain() {
const bits = ['🎉', '⭐', '🎈', '🌟', '💖', '🏆', '✨', '🎊'];
const w = window.innerWidth, h = window.innerHeight;
for (let i = 0; i < 46; i++) {
const el = document.createElement('span');
el.className = 'kid-confetti';
el.textContent = bits[i % bits.length];
el.style.left = (Math.random() * w) + 'px';
el.style.top = '-30px';
el.style.fontSize = (20 + Math.random() * 18) + 'px';
document.body.appendChild(el);
if (!el.animate) { setTimeout(() => el.remove(), 50); continue; }
const drift = (Math.random() - 0.5) * 160;
const anim = el.animate([
{ transform: 'translate(0, 0) rotate(0deg)', opacity: 1 },
{ transform: `translate(${drift}px, ${h + 80}px) rotate(${(Math.random() - 0.5) * 720}deg)`, opacity: 0.9 },
], { duration: 2200 + Math.random() * 1600, delay: Math.random() * 700, easing: 'cubic-bezier(.3,.2,.6,1)', fill: 'backwards' });
anim.onfinish = () => el.remove();
}
}


var delayedPushTimer = null;
function scheduleDelayedPush() {
clearTimeout(delayedPushTimer);
delayedPushTimer = setTimeout(() => {
delayedPushTimer = null;
apiFetch('/api/pinn/push/due', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}',
}).catch(() => {   });
}, 10500);
}
 

function kidsAddonOn() { try { return paHas('kids.open'); } catch (e) { return false; } }


function kidPageAvailable(m) { return isKidPageEnabled(m) && kidsAddonOn(); }




function kidPageAddonTakes(memberId) {
try { return !!memberId && typeof paCall === 'function' && paCall('kidpage.has', memberId) === true; } catch (e) { return false; }
}
function openKidPage(memberId) {
if (kidPageAddonTakes(memberId)) { try { paCall('kidpage.open', memberId); } catch (e) {   } kidGateUpdate(); return; }
if (kidsAddonOn()) { paCall('kids.open', memberId); kidGateUpdate(); return; }
kidGateUpdate();
}
function renderKidPage() {
if (kidsAddonOn()) paCall('kids.render');
kidGateUpdate();
}


function initMemberKidSection(existing) {
pendingKidConfig = normalizeKidConfig(existing && existing.kid);
paCall('kids.memberSection', existing);
}


let kidGateTimer = null;
function kidGateNeeded() {
try { if (typeof paCall === 'function' && paCall('kidpage.keepOpen') === true) return false; } catch (e) {   } 
try { return !kidPageMemberId && (isDashboardKidSession() || kidsOnlyActive()); } catch (e) { return false; }
}
function kidGateUpdate() {
clearTimeout(kidGateTimer);
let el = document.getElementById('kidGate');
if (!kidGateNeeded()) { if (el) el.remove(); return; }

const waiting = kidsAddonOn() || (!!(window.pinnAddon && window.pinnAddon.isOn('kids')) && typeof paAwaiting === 'function' && paAwaiting());
if (!el) {
el = document.createElement('div');
el.id = 'kidGate';
el.setAttribute('role', 'dialog');
el.setAttribute('aria-modal', 'true');
document.body.appendChild(el);
}
const dash = isDashboardSession();
const btn = dash ? ['🏠', tk('dashboard.backToProfiles')] : ['🚪', tk('common.logOut')];
el.innerHTML = `<div class="kid-gate-box">
      <div class="kid-gate-icon">${waiting ? '⏳' : '⭐'}</div>
      <div class="kid-gate-title">${escapeHtml(tk(waiting ? 'kid.gate.loading' : 'kid.gate.off'))}</div>
      ${waiting ? '' : `<div class="kid-gate-sub">${escapeHtml(tk('kid.gate.ask'))}</div>`}
      <button type="button" class="kid-gate-btn" data-kid-gate-leave aria-label="${kidAttr(btn[1])}">${btn[0]} <span>${escapeHtml(btn[1])}</span></button>
    </div>`;
el.querySelector('[data-kid-gate-leave]').addEventListener('click', () => {
if (isDashboardSession()) { returnToDashboard(); return; }
if (confirm(tk('kid.logOutQ'))) logout();
});

if (waiting) kidGateTimer = setTimeout(() => { if (kidsAddonOn()) openDashboardKidPageIfNeeded(); else kidGateUpdate(); }, 1500);


else kidGateTimer = setTimeout(() => { try { if (typeof paFetch === 'function') paFetch(); } catch (e) {   } kidGateUpdate(); }, 60000);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('kidsdata');

;/* js/calendarview.js */






function isCompactOverviewCalendarList() {
return currentView === 'overview' && isMobile() && calendarMode === 'day' && dayViewDisplayMode === 'list';
}
function applyOverviewCalendarHeight() {
const sec = document.getElementById('calendarSection');
const body = document.getElementById('calendarBody');
if (!sec || !body) return;
const stacked = currentView === 'overview' && (isMobile() || isPortraitOrientation());
const compact = isCompactOverviewCalendarList();
if (stacked) sec.style.height = compact ? 'auto' : '65vh';
body.style.flex = compact ? '0 0 auto' : '';
body.style.overflowY = compact ? 'visible' : '';
}

function calIsEventsPage() { return currentView === 'calendar' || (typeof paIsCalendarView === 'function' && paIsCalendarView(currentView)); }

function calHasLongViews() { return calIsEventsPage() || currentView === 'overview'; }
function calIsHostPage() { return typeof paIsCalendarView === 'function' && paIsCalendarView(currentView); }

function calShowMeals() { return !calIsHostPage(); }



function calLayerList() {
if (calIsHostPage() || typeof paCallAll !== 'function') return [];
let out = [];
try { paCallAll('calendar.layers').forEach(l => { if (Array.isArray(l)) out = out.concat(l); }); } catch (e) { out = []; }
return out.filter(l => l && /^[a-z][a-z0-9_-]{1,30}$/.test(String(l.id || '')) && typeof l.on === 'function' && typeof l.toggle === 'function');
}
function calRenderLayerBtns() {
const slot = document.getElementById('calLayerSlot');
if (!slot) return;
const layers = calLayerList();
const label = l => { try { return String(l.label() || l.id); } catch (e) { return l.id; } };
const sig = layers.map(l => l.id + ':' + (l.on() ? 1 : 0) + ':' + l.icon + ':' + label(l)).join('|');
if (slot.dataset.sig === sig) return;
slot.dataset.sig = sig;
slot.innerHTML = layers.map(l => {
const on = !!l.on();
const t = tk(on ? 'cal.layer.hide' : 'cal.layer.show', { name: label(l) });
return `<button type="button" class="cal-layerbtn w-9 h-9 rounded-full border border-ink/15 transition grid place-items-center text-sm${on ? ' is-on' : ''}" data-cal-layer="${escapeHtml(l.id)}" aria-pressed="${on}" title="${escapeHtml(t)}" aria-label="${escapeHtml(t)}">${escapeHtml(String(l.icon || '🧩').slice(0, 8))}</button>`;
}).join('');
}
document.addEventListener('click', (e) => {
const btn = e.target.closest && e.target.closest('#calLayerSlot [data-cal-layer]');
if (!btn) return;
const l = calLayerList().find(x => x.id === btn.dataset.calLayer);
if (!l) return;
try { l.toggle(); } catch (err) {   }
rebuildEvents();
renderCalendar();
});
function renderCalendar() {
try {

if (typeof clnSyncModeBtn === 'function') clnSyncModeBtn();
calRenderLayerBtns();
if (typeof clnSaveScroll === 'function') clnSaveScroll(document.getElementById('calendarBody'));
applyOverviewCalendarHeight();
calSyncPeriodBtn();
if (calHasLongViews()) {
if (calendarMode === 'day') { renderDayView(); return; }
if (calendarMode === 'month') { renderMonthGrid(); return; }
if (calendarMode === 'year') { renderYearGrid(); return; }
}
renderWeekGrid();
} finally {

if (typeof paCallAll === 'function') paCallAll('calendar.rendered');
}
}
 
const CAL_PERIODS = [['day', 'cal.day'], ['week', 'cal.week'], ['month', 'cal.month'], ['year', 'cal.year']];

function calPeriodIcon(mode) {
const n = { day: '1', week: '7', month: '31' }[mode];
const inner = n
? `<rect x="3" y="4.5" width="18" height="16.5" rx="3"/><path d="M3 9.2h18M8 2.6v3.6M16 2.6v3.6"/><text x="12" y="18.4" text-anchor="middle">${n}</text>`
: [0, 1, 2].map(y => [0, 1, 2, 3].map(x => `<rect x="${2.6 + x * 5.1}" y="${4.4 + y * 5.6}" width="3.6" height="4" rx="1"/>`).join('')).join('');
return `<svg class="cal-period-ico" viewBox="0 0 24 24" aria-hidden="true">${inner}</svg>`;
}
function calSyncPeriodBtn() {
const sec = document.getElementById('calendarSection');
const btn = document.getElementById('calPeriodBtn');
if (!sec || !btn) return;
const inOverview = currentView === 'overview';
sec.classList.toggle('cal-ov', inOverview);
btn.classList.toggle('hidden', !inOverview);
if (btn.dataset.mode !== calendarMode) { btn.dataset.mode = calendarMode; btn.innerHTML = calPeriodIcon(calendarMode); }
const label = tk('cal.view.switch', { name: tk((CAL_PERIODS.find(x => x[0] === calendarMode) || CAL_PERIODS[0])[1]) });
btn.title = label;
btn.setAttribute('aria-label', label);
}

function calSetMode(mode) {
calendarMode = mode;
calViewRemember('mode', calendarMode);
weekOffset = 0; monthOffset = 0; dayOffset = 0; yearOffset = 0;
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
}

function calOverviewDayLabel(d) {
const o = { weekday: 'long', day: 'numeric', month: 'long' };
if (d.getFullYear() !== new Date().getFullYear()) o.year = 'numeric';
return d.toLocaleDateString(sysLocale(), o);
}
function calOverviewWeekLabel(monday, sunday) {
const o = { day: 'numeric', month: 'long' };
if (monday.getFullYear() !== new Date().getFullYear() || sunday.getFullYear() !== monday.getFullYear()) o.year = 'numeric';
try { return new Intl.DateTimeFormat(sysLocale(), o).formatRange(monday, sunday); } catch (e) { return fmtWeekLabel(monday, sunday); }
}
function calShortWeekLabel(monday, sunday) {
const o = { day: 'numeric', month: 'short' }, f = d => d.toLocaleDateString(sysLocale(), o).replace(/ /g, '\u00a0');
if (monday.getMonth() !== sunday.getMonth()) return f(monday) + ' – ' + f(sunday);
try { return new Intl.DateTimeFormat(sysLocale(), o).formatRange(monday, sunday); } catch (e) { return f(monday) + ' – ' + f(sunday); }
}

function calWeekendCls(d) { const n = d.getDay(); return n === 6 ? ' cal-sat' : (n === 0 ? ' cal-sun' : ''); }
function currentWeekRange() {
const base = new Date();
base.setDate(base.getDate() + weekOffset * 7);
const monday = startOfWeek(base);
const sunday = new Date(monday);
sunday.setDate(monday.getDate() + 6);
return { monday, sunday };
}
 
function attachMealDragSource(el, mealId) {
el.draggable = true;
el.addEventListener('dragstart', (e) => {
e.dataTransfer.setData('text/plain', mealId);
e.dataTransfer.effectAllowed = 'move';
});
}
function attachDayDropTarget(el, dayISO, mealTypeOverride) {
el.addEventListener('dragover', (e) => { e.preventDefault(); el.classList.add('ring-2', 'ring-mustard'); });
el.addEventListener('dragleave', () => el.classList.remove('ring-2', 'ring-mustard'));
el.addEventListener('drop', (e) => {
e.preventDefault();
el.classList.remove('ring-2', 'ring-mustard');
const mealId = e.dataTransfer.getData('text/plain');
const entry = mealPlan.find(p => p.id === mealId);
if (!entry) return;
if (entry.date !== dayISO) { delete entry.cooked; delete entry.cookedAt; }
entry.date = dayISO;
if (mealTypeOverride) entry.mealType = mealTypeOverride;
saveMealPlan();
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});
}




function computeTimeRange(eventsList) {
const timed = eventsList.filter(e => e.time);
if (timed.length === 0) return { start: 8 * 60, end: 20 * 60 }; 
let minStart = Infinity, maxEnd = -Infinity;
timed.forEach(e => {
const s = toMinutes(e.time);
const en = e.endTime ? toMinutes(e.endTime) : Math.min(s + 60, 1439);
if (s < minStart) minStart = s;
if (en > maxEnd) maxEnd = en;
});
const PAD = 30; 
let start = Math.max(0, minStart - PAD);
let end = Math.min(1440, maxEnd + PAD);
const MIN_SPAN = 120; 
if (end - start < MIN_SPAN) {
const mid = (start + end) / 2;
start = Math.max(0, mid - MIN_SPAN / 2);
end = Math.min(1440, start + MIN_SPAN);
start = Math.max(0, end - MIN_SPAN);
}
return { start, end };
}



function calMealTitle(p) {
const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
return recipe ? recipe.title : (p.title || tk('common.untitled'));
}
function calMealsOfDay(dISO) {
return mealPlan.filter(p => p.date === dISO).sort((a, b) => mealTypeRank(a.mealType) - mealTypeRank(b.mealType));
}

function calMealBarHtml(p, small) {
return `<div class="cal-meal${small ? ' is-small' : ''} fade-in" data-meal-id="${escapeHtml(p.id)}" data-meal-type="${escapeHtml(mealTypeInfo(p.mealType).id)}" title="${escapeHtml(mealTypeLabel(p.mealType, true))}">
    <span class="cal-meal-ico">${mealTypeIcon(p.mealType)}</span>
    <span class="cal-meal-txt">${small ? '' : `<small>${escapeHtml(mealTypeLabel(p.mealType, true))}</small>`}<b>${escapeHtml(calMealTitle(p))}</b></span>
    <button type="button" class="del-meal cal-meal-del" data-id="${escapeHtml(p.id)}" aria-label="${escapeHtml(tk('cal.deleteMeal'))}">×</button>
  </div>`;
}

function calMealSlotNow() {
const n = new Date();
const m = n.getHours() * 60 + n.getMinutes();
return m < 630 ? 0 : (m < 870 ? 1 : 2);
}


function calMealsScroll(list) {
if (!list) return;
const bars = Array.from(list.querySelectorAll('.cal-meal'));
list.dataset.slot = String(calMealSlotNow());
if (!bars.length || list.dataset.today !== '1') return;
const slot = calMealSlotNow();
const i = Math.max(0, bars.findIndex(b => mealTypeRank(b.dataset.mealType) >= slot));
const target = bars.find(b => mealTypeRank(b.dataset.mealType) >= slot) || bars[bars.length - 1];
const row = list.classList.contains('is-row');
const peek = i > 0 ? (row ? 28 : Math.round(target.offsetHeight * 0.35)) : 0;
if (row) list.scrollLeft = Math.max(0, target.offsetLeft - bars[0].offsetLeft - peek);
else list.scrollTop = Math.max(0, target.offsetTop - bars[0].offsetTop - peek);
}
let calMealsTimer = 0;
function calMealsWatch() {
if (calMealsTimer) return;
calMealsTimer = viewPoll('calendar', () => {
const slot = String(calMealSlotNow());
document.querySelectorAll('#calendarBody .cal-meals-list[data-today="1"]').forEach(l => { if (l.dataset.slot !== slot) calMealsScroll(l); });
}, 60000);
}

function calMealsBlockHtml(dISO) {
const meals = calMealsOfDay(dISO);
const today = dISO === isoDate(new Date());
return `<div class="cal-meals" data-day="${dISO}">
    <div class="cal-meals-head"><h3>${tk('cal.meals')}</h3><button type="button" id="dayAddMealBtn" class="cal-meals-add">${tk('cal.addMeal')}</button></div>
    <div id="dayMealsWrap" class="cal-meals-list is-row" data-today="${today ? 1 : 0}">${meals.length ? meals.map(p => calMealBarHtml(p, false)).join('') : `<p class="cal-meals-empty">${tk('cal.noMealsPlanned')}</p>`}</div>
  </div>`;
}

function calMealsCellHtml(dISO, todayISO) {
const meals = calMealsOfDay(dISO);
return `<div class="cal-meals-list is-cell${meals.length > 2 ? ' is-long' : ''}" data-today="${dISO === todayISO ? 1 : 0}">${meals.map(p => calMealBarHtml(p, true)).join('')}</div>
    <button type="button" class="add-meal-btn cal-meals-add is-cell" data-day="${dISO}">${tk('cal.addMeal')}</button>`;
}

function calWireMeals(root) {
root.querySelectorAll('.add-meal-btn').forEach(btn => btn.addEventListener('click', () => openMealModal(btn.dataset.day, null)));
root.querySelectorAll('.cal-meal').forEach(el => attachMealDragSource(el, el.dataset.mealId));
root.querySelectorAll('.del-meal').forEach(btn => btn.addEventListener('click', (e) => {
e.stopPropagation();
mealPlan = mealPlan.filter(p => p.id !== btn.dataset.id);
saveMealPlan();
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
}));
root.querySelectorAll('.cal-meals-list').forEach(calMealsScroll);
calMealsWatch();
}
function renderWeekGrid() {
const { monday, sunday } = currentWeekRange();
const days = [...Array(7)].map((_, i) => { const d = new Date(monday); d.setDate(monday.getDate() + i); return d; });
const label = document.getElementById('periodLabel');
const short = isMobile() && currentView !== 'overview'; 
label.classList.toggle('truncate', !short);
label.textContent = currentView === 'overview' ? calOverviewWeekLabel(monday, sunday) : (short ? calShortWeekLabel(monday, sunday) : fmtWeekLabel(monday, sunday));
const todayISO = isoDate(new Date());
const dayISOs = days.map(isoDate);

if (dayViewDisplayMode === 'rows' || dayViewDisplayMode === 'split') { clnRenderWeek(days, todayISO); return; }

if (isMobile()) { renderWeekAgenda(days, todayISO); return; }
if (dayViewDisplayMode === 'list') { renderWeekListGrid(days, todayISO); return; }


const weekEvents = events.filter(e => dayISOs.includes(e.date) && isEventVisibleAsCalendarEntry(e));
const { start: rangeStart, end: rangeEnd } = computeTimeRange(weekEvents);
const rangeSpan = rangeEnd - rangeStart;
const hourStepPercent = (60 / rangeSpan) * 100;
const body = document.getElementById('calendarBody');
body.innerHTML = `
    <div class="flex flex-col flex-1 min-h-0">
      <div class="flex shrink-0 bg-paper/95 backdrop-blur z-20">
        <div class="w-10 shrink-0"></div>
        <div id="weekHeaderRow" class="grid grid-cols-7 flex-1 min-w-0"></div>
      </div>
      <div class="flex shrink-0 border-b border-ink/10">
        <div class="w-10 shrink-0 pt-1.5 pl-0.5"><div class="cal-allday-label text-ink/40">${tk('cal.allDay')}</div></div>
        <div id="weekAllDayRow" class="grid grid-cols-7 flex-1 min-w-0"></div>
      </div>
      <div class="flex-1 min-h-0 flex">
        <div id="weekHourGutter" class="relative w-10 shrink-0">${buildHourGutterHtml(rangeStart, rangeEnd)}</div>
        <div id="weekTimelineRow" class="grid grid-cols-7 h-full flex-1 min-w-0"></div>
      </div>
      <div class="flex shrink-0 border-t border-ink/10">
        <div class="w-10 shrink-0"></div>
        <div id="weekMealsRow" class="grid grid-cols-7 flex-1 min-w-0"></div>
      </div>
    </div>
  `;
const headerRow = document.getElementById('weekHeaderRow');
const allDayRow = document.getElementById('weekAllDayRow');
const timelineRow = document.getElementById('weekTimelineRow');
const mealsRow = document.getElementById('weekMealsRow');
days.forEach(d => {
const dISO = isoDate(d);
const isToday = dISO === todayISO;
const allDayEvents = events.filter(e => e.date === dISO && !e.time && isEventVisibleAsCalendarEntry(e))
.sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b))
.sort(minorSortWeight);
const timedEvents = computeEventLayout(events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e)));

const header = document.createElement('div');
header.className = 'day-col px-2 pt-3 pb-2 text-center cursor-pointer hover:bg-pine/5 transition' + calWeekendCls(d);
header.title = tk('cal.openDayView');
header.innerHTML = `
      <div class="text-[11px] uppercase tracking-wide text-ink/40">${fmtDay(d)}</div>
      <div class="mt-1 inline-flex items-center justify-center w-8 h-8 rounded-full text-sm ${isToday ? 'bg-pine text-white' : 'text-ink/80'}">${d.getDate()}</div>
    `;
header.addEventListener('click', () => jumpToDayView(dISO));
headerRow.appendChild(header);

const allDayCell = document.createElement('div');
allDayCell.className = 'day-col px-2 py-1 flex flex-col gap-1 min-h-[8px]' + calWeekendCls(d);
allDayCell.dataset.day = dISO; 
allDayEvents.forEach(ev => {
const chip = document.createElement('div');
const minor = isMinorCalEvent(ev);
chip.className = 'rounded-md px-1.5 py-1 text-[10px] text-ink truncate' + (minor ? ' cal-minor' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
const calColor1 = colorForCalendarEvent(ev);
chip.style.backgroundColor = hexToRgba(calColor1, minor ? 0.16 : 0.26);
chip.style.border = `1px solid ${hexToRgba(calColor1, minor ? 0.4 : 0.55)}`;
chip.textContent = (minor ? '' : '📅 ') + ev.title;
attachLongPress(chip, () => ev);
allDayCell.appendChild(chip);
});
allDayRow.appendChild(allDayCell);

const timelineCell = document.createElement('div');
timelineCell.className = 'day-col relative' + calWeekendCls(d);
timelineCell.dataset.day = dISO;
ctMark(timelineCell, dISO, rangeStart, rangeEnd, 'y'); 
timelineCell.style.backgroundImage = `repeating-linear-gradient(to bottom, rgba(37,35,31,0.06) 0, rgba(37,35,31,0.06) 1px, transparent 1px, transparent ${hourStepPercent}%)`;
attachDayDropTarget(timelineCell, dISO);
timedEvents.forEach(ev => {




const top = ev.fullDayFiller ? 0 : Math.min(Math.max((ev.startMin - rangeStart) / rangeSpan * 100, 0), 100);
const bottom = ev.fullDayFiller ? 100 : Math.min(Math.max((ev.endMin - rangeStart) / rangeSpan * 100, 0), 100);
const block = document.createElement('div');
block.className = 'absolute rounded-md px-1.5 py-1 text-[10px] leading-tight text-ink overflow-hidden fade-in' + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
block.style.top = top + '%';
block.style.height = Math.max(bottom - top, 3) + '%';
const calColor = colorForCalendarEvent(ev);
block.style.backgroundColor = hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26);
block.style.border = `1px solid ${hexToRgba(calColor, 0.55)}`;

calStackApply(block, ev, 2, hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26), hexToRgba(calColor, 0.55));
const assignedBar = assignedMembersBarHtml(ev);
if (assignedBar) block.style.paddingLeft = '0.5rem';
block.innerHTML = assignedBar + `<div class="cal-ev-txt font-medium truncate">${escapeHtml(ev.title)}</div>`;
block.dataset.ctEv = '1';
attachLongPress(block, () => ev);
timelineCell.appendChild(block);
});
timelineRow.appendChild(timelineCell);

const mealsCell = document.createElement('div');
mealsCell.className = 'day-col cal-meals-cell' + calWeekendCls(d);
attachDayDropTarget(mealsCell, dISO);
mealsCell.innerHTML = calMealsCellHtml(dISO, todayISO);
mealsRow.appendChild(mealsCell);
});
calWireMeals(body);
calStackTexts(timelineRow);
}





function renderWeekAgenda(days, todayISO) {
const body = document.getElementById('calendarBody');
body.innerHTML = `<div class="cal-agenda">${days.map(d => {
    const dISO = isoDate(d);
    const isToday = dISO === todayISO;
    const items = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e))
      .sort(calListCompare);
    const meals = (calShowMeals() ? mealPlan : []).filter(p => p.date === dISO)
      .sort((a, b) => mealTypeRank(a.mealType) - mealTypeRank(b.mealType));
    const evHtml = items.map(ev => {
      const c = colorForCalendarEvent(ev);
      const t = (ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
      return `<div class="cal-agenda-ev${isMinorCalEvent(ev) ? ' cal-minor-ag' : ''}${matchesActiveMemberFilter(ev) ? '' : ' is-dim'}" data-ev="${escapeHtml(ev.id)}" style="border-left-color:${c};background:${hexToRgba(c, isMinorCalEvent(ev) ? 0.08 : 0.13)}">
        <span class="cal-agenda-time">${t}</span><span class="cal-agenda-title">${escapeHtml(ev.title)}</span></div>`;
    }).join('');
    const mealHtml = meals.map(p => {
      const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
      const title = recipe ? recipe.title : (p.title || tk('common.untitled'));
      return `<div class="cal-agenda-meal" title="${mealTypeLabel(p.mealType, true)}">${mealTypeIcon(p.mealType)} ${escapeHtml(title)}</div>`;
    }).join('');
    return `<div class="cal-agenda-day${isToday ? ' is-today' : ''}${calWeekendCls(d)}" data-day="${dISO}">
      <button type="button" class="cal-agenda-head" data-open-day="${dISO}">
        <span class="cal-agenda-num">${d.getDate()}</span>
        <span class="cal-agenda-wd">${d.toLocaleDateString(sysLocale(), { weekday: 'long' })}<small>${d.toLocaleDateString(sysLocale(), { month: 'long', year: 'numeric' })}</small></span>
        ${isToday ? '<span class="cal-agenda-badge">' + tk('common.today') + '</span>' : ''}
      </button>
      <div class="cal-agenda-items">${evHtml || (mealHtml ? '' : '<p class="cal-agenda-empty">' + tk('cal.noEventsLabel') + '</p>')}${mealHtml}</div>
    </div>`;
  }).join('')}</div>`;
body.querySelectorAll('[data-open-day]').forEach(btn => btn.addEventListener('click', () => jumpToDayView(btn.dataset.openDay)));
body.querySelectorAll('[data-ev]').forEach(el => {
const ev = events.find(x => x.id === el.dataset.ev);
if (ev) attachLongPress(el, () => ev);
});
body.querySelectorAll('.cal-agenda-day').forEach(el => attachDayDropTarget(el, el.dataset.day));
}
function renderWeekListGrid(days, todayISO) {
const body = document.getElementById('calendarBody');
body.innerHTML = `
    <div class="flex flex-col flex-1 min-h-0">
      <div id="weekListHeaderRow" class="grid grid-cols-7 shrink-0 bg-paper/95 backdrop-blur z-20"></div>
      <div id="weekListBodyRow" class="grid grid-cols-7 flex-1 min-h-0"></div>
      <div id="weekListMealsRow" class="grid grid-cols-7 min-w-0 shrink-0 border-t border-ink/10"></div>
    </div>
  `;
const headerRow = document.getElementById('weekListHeaderRow');
const listBodyRow = document.getElementById('weekListBodyRow');
const mealsRow = document.getElementById('weekListMealsRow');
days.forEach(d => {
const dISO = isoDate(d);
const isToday = dISO === todayISO;
const allDayEvents = events.filter(e => e.date === dISO && !e.time && isEventVisibleAsCalendarEntry(e))
.sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b));
const dayEventsRaw = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e));

const header = document.createElement('div');
header.className = 'day-col px-2 pt-3 pb-2 text-center cursor-pointer hover:bg-pine/5 transition' + calWeekendCls(d);
header.title = tk('cal.openDayView');
header.innerHTML = `
      <div class="text-[11px] uppercase tracking-wide text-ink/40">${fmtDay(d)}</div>
      <div class="mt-1 inline-flex items-center justify-center w-8 h-8 rounded-full text-sm ${isToday ? 'bg-pine text-white' : 'text-ink/80'}">${d.getDate()}</div>
    `;
header.addEventListener('click', () => jumpToDayView(dISO));
headerRow.appendChild(header);

const listCell = document.createElement('div');
listCell.className = 'day-col px-1.5 py-2 flex flex-col gap-1.5 overflow-y-auto min-h-0' + calWeekendCls(d);
listCell.dataset.day = dISO;
attachDayDropTarget(listCell, dISO);

const allItems = [...new Set([...allDayEvents, ...dayEventsRaw])].sort(calListCompare);
if (allItems.length === 0) {
listCell.innerHTML = '<p class="text-[11px] text-ink/30 italic px-0.5">' + tk('cal.noEvents') + '</p>';
}
allItems.forEach(ev => {
const calColor = colorForCalendarEvent(ev);
const timeLabel = (ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
const card = document.createElement('div');
card.className = 'rounded-lg border overflow-hidden fade-in px-1.5 py-1' + (isMinorCalEvent(ev) ? ' cal-minor-wl' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
card.style.backgroundColor = hexToRgba(calColor, 0.16);
card.style.borderColor = hexToRgba(calColor, 0.55);
card.innerHTML = `
        <div class="text-[9px] text-ink/50 font-medium">${timeLabel}</div>
        <div class="text-[11px] font-head truncate text-ink leading-tight">${escapeHtml(ev.title)}</div>
      `;
attachLongPress(card, () => ev);
listCell.appendChild(card);
});
listBodyRow.appendChild(listCell);

const mealsCell = document.createElement('div');
mealsCell.className = 'day-col cal-meals-cell' + calWeekendCls(d);
attachDayDropTarget(mealsCell, dISO);
mealsCell.innerHTML = calMealsCellHtml(dISO, todayISO);
mealsRow.appendChild(mealsCell);
});
calWireMeals(body);
}
function jumpToDayView(dISO) {
const d = new Date(dISO);
dayOffset = Math.round((d - new Date(new Date().toDateString())) / 86400000);
calendarMode = 'day';

if (calIsHostPage()) { renderCalendar(); } else { currentView = 'calendar'; setView('calendar'); }
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'day'));
}



function calWeekdayLabels(width) {
const out = [];
for (let i = 0; i < 7; i++) {
const d = new Date(2024, 0, 1 + i); 
let s;
try { s = d.toLocaleDateString(sysLocale(), { weekday: width }); } catch (e) { s = ''; }
out.push(s.replace(/\.$/, ''));
}
return out;
}
function buildHourGutterHtml(rangeStart, rangeEnd) {
const rangeSpan = rangeEnd - rangeStart;
if (rangeSpan <= 0) return '';
const firstHour = Math.ceil(rangeStart / 60);
const lastHour = Math.floor(rangeEnd / 60);
let html = '';
for (let h = firstHour; h <= lastHour; h++) {
const pct = (h * 60 - rangeStart) / rangeSpan * 100;
const label = String(h % 24).padStart(2, '0') + ':00';
html += `<div class="absolute right-1 -translate-y-1/2 text-[10px] text-ink/40 whitespace-nowrap" style="top:${pct}%">${label}</div>`;
}
return html;
}
function renderDayView() {
const d = new Date();
d.setDate(d.getDate() + dayOffset);
const dISO = isoDate(d);



const showInlineMeals = !(isMobile() && currentView === 'overview') && calShowMeals();

const periodLabelEl = document.getElementById('periodLabel');
if (currentView === 'overview') {
periodLabelEl.textContent = calOverviewDayLabel(d);
} else if (isMobile()) {

const weekdayShort = d.toLocaleDateString(sysLocale(), { weekday: 'short' });
const monthShort = d.toLocaleDateString(sysLocale(), { month: 'short' });
periodLabelEl.classList.remove('truncate');
periodLabelEl.innerHTML = `<span class="block leading-tight">${weekdayShort} ${d.getDate()}.</span><span class="block leading-tight">${monthShort}</span>`;
} else {
periodLabelEl.classList.add('truncate');
periodLabelEl.textContent = d.toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
}
const allDayEvents = events.filter(e => e.date === dISO && !e.time && isEventVisibleAsCalendarEntry(e))
.sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b))
.sort(minorSortWeight);
const dayEventsRaw = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e));
const timedEvents = computeEventLayout(dayEventsRaw);
const { start: rangeStart, end: rangeEnd } = computeTimeRange(dayEventsRaw);
const rangeSpan = rangeEnd - rangeStart;
const hourStepPercent = (60 / rangeSpan) * 100;
const body = document.getElementById('calendarBody');
const mealsBlockHtml = showInlineMeals ? calMealsBlockHtml(dISO) : '';
if (dayViewDisplayMode === 'rows' || dayViewDisplayMode === 'split') {

body.innerHTML = `<div class="flex flex-col flex-1 min-h-0 w-full"><div id="dayLanesWrap" class="flex-1 min-h-0 flex flex-col"></div>${mealsBlockHtml}</div>`;
clnRenderDay(document.getElementById('dayLanesWrap'), dISO, dayEventsRaw);
} else if (dayViewDisplayMode === 'list') {
const compactList = isCompactOverviewCalendarList();
body.innerHTML = `
      <div class="flex flex-col w-full${compactList ? '' : ' flex-1 min-h-0'}">
        <div id="dayListWrap" class="${compactList ? '' : 'flex-1 min-h-0 overflow-y-auto '}px-4 py-3 flex flex-col gap-2"></div>
        ${mealsBlockHtml}
      </div>
    `;
const listWrap = document.getElementById('dayListWrap');

const allItems = [...new Set([...allDayEvents, ...dayEventsRaw])].sort(calListCompare);
if (allItems.length === 0) {
listWrap.innerHTML = '<p class="text-sm text-ink/30 italic px-1">' + tk('cal.noEvents') + '</p>';
}
allItems.forEach(ev => {
const calColor = colorForCalendarEvent(ev);
const timeLabel = (ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
const assignedBar = assignedMembersBarHtml(ev);
const card = document.createElement('div');
card.className = 'rounded-xl border overflow-hidden fade-in flex relative' + (isMinorCalEvent(ev) ? ' cal-minor-card' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
card.style.backgroundColor = hexToRgba(calColor, 0.16);
card.style.borderColor = hexToRgba(calColor, 0.55);
card.innerHTML = `
        ${assignedBar}
        <div class="flex-1 min-w-0 px-3 py-2.5" style="${assignedBar ? 'padding-left:0.75rem' : ''}">
          <div class="text-[11px] text-ink/50 font-medium">${timeLabel}</div>
          <div class="font-head text-base truncate text-ink">${escapeHtml(ev.title)}</div>
          ${ev.location ? `<div class="text-xs text-ink/60 mt-0.5">📍 ${escapeHtml(ev.location)}</div>` : ''}
        </div>
      `;
attachLongPress(card, () => ev);
listWrap.appendChild(card);
});
} else {
body.innerHTML = `
    <div class="flex flex-col flex-1 min-h-0 w-full">
      <div class="flex px-4 pt-3">
        <div class="w-10 shrink-0 pt-0.5"><div class="cal-allday-label text-ink/40">${tk('cal.allDay')}</div></div>
        <div id="dayAllDayWrap" class="flex-1 min-w-0 flex flex-col gap-1.5"></div>
      </div>
      <div class="flex-1 min-h-0 px-4 py-2 flex">
        <div id="dayHourGutter" class="relative w-10 shrink-0">${buildHourGutterHtml(rangeStart, rangeEnd)}</div>
        <div id="dayTimeline" class="relative flex-1 min-w-0" style="background-image: repeating-linear-gradient(to bottom, rgba(37,35,31,0.08) 0, rgba(37,35,31,0.08) 1px, transparent 1px, transparent ${hourStepPercent}%);"></div>
      </div>
      ${mealsBlockHtml}
    </div>
  `;
const allDayWrap = document.getElementById('dayAllDayWrap');
allDayEvents.forEach(ev => {
const row = document.createElement('div');
const minor = isMinorCalEvent(ev);
row.className = 'rounded-lg px-3 py-2 text-sm text-ink fade-in' + (minor ? ' cal-minor-row' : '') + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
const calColor2 = colorForCalendarEvent(ev);
row.style.backgroundColor = hexToRgba(calColor2, minor ? 0.16 : 0.26);
row.style.border = `1px solid ${hexToRgba(calColor2, minor ? 0.4 : 0.55)}`;
row.textContent = (minor ? '' : '📅 ') + ev.title;
attachLongPress(row, () => ev);
allDayWrap.appendChild(row);
});
const timeline = document.getElementById('dayTimeline');
ctMark(timeline, dISO, rangeStart, rangeEnd, 'y'); 
attachDayDropTarget(timeline, dISO);
if (timedEvents.length === 0 && allDayEvents.length === 0) {
const hint = document.createElement('p');
hint.className = 'absolute top-2 left-2 text-sm text-ink/30 italic';
hint.textContent = tk('cal.noEvents');
timeline.appendChild(hint);
}
timedEvents.forEach(ev => {
const top = ev.fullDayFiller ? 0 : Math.min(Math.max((ev.startMin - rangeStart) / rangeSpan * 100, 0), 100);
const bottom = ev.fullDayFiller ? 100 : Math.min(Math.max((ev.endMin - rangeStart) / rangeSpan * 100, 0), 100);
const block = document.createElement('div');
block.className = 'absolute rounded-lg px-2 py-1.5 text-xs text-ink overflow-hidden fade-in' + (matchesActiveMemberFilter(ev) ? '' : ' opacity-30');
block.style.top = top + '%';
block.style.height = Math.max(bottom - top, 3) + '%';
const calColor = colorForCalendarEvent(ev);
block.style.backgroundColor = hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26);
block.style.border = `1px solid ${hexToRgba(calColor, 0.55)}`;

calStackApply(block, ev, 4, hexToRgba(calColor, ev._lvl % 2 === 1 ? 0.16 : 0.26), hexToRgba(calColor, 0.55));
const assignedBar = assignedMembersBarHtml(ev);
if (assignedBar) block.style.paddingLeft = '0.75rem';
block.innerHTML = assignedBar + `<div class="cal-ev-txt font-medium truncate">${escapeHtml(ev.title)}</div>`;
block.dataset.ctEv = '1';
attachLongPress(block, () => ev);
timeline.appendChild(block);
});
calStackTexts(timeline);
}
if (showInlineMeals) {
attachDayDropTarget(document.getElementById('dayMealsWrap'), dISO);
document.getElementById('dayAddMealBtn').addEventListener('click', () => openMealModal(dISO, null));
}
calWireMeals(body);
}
function renderMonthGrid() {
const base = new Date();
base.setMonth(base.getMonth() + monthOffset);
const year = base.getFullYear(), monthIndex = base.getMonth();
document.getElementById('periodLabel').classList.add('truncate');
document.getElementById('periodLabel').textContent = base.toLocaleDateString(sysLocale(), { month: 'long', year: 'numeric' });
const todayISO = isoDate(new Date());

if (dayViewDisplayMode === 'rows' || dayViewDisplayMode === 'split') {
const n = new Date(year, monthIndex + 1, 0).getDate();
clnRenderWeek([...Array(n)].map((_, i) => new Date(year, monthIndex, i + 1)), todayISO, { month: true });
return;
}
const cells = monthGridDays(year, monthIndex);
const weekdayLabels = calWeekdayLabels('short');
const mobileMonth = isMobile();
const mealDates = calShowMeals() ? new Set(mealPlan.map(p => p.date)) : null;
const body = document.getElementById('calendarBody');
body.innerHTML = `
    <div class="grid grid-cols-7 text-center text-[11px] uppercase tracking-wide text-ink/40 px-2 pt-2">
      ${weekdayLabels.map(l => `<div class="py-1">${l}</div>`).join('')}
    </div>
    <div class="grid grid-cols-7 flex-1 gap-px bg-ink/10 px-2 pb-2 mt-1 rounded-lg overflow-hidden">
      ${cells.map(d => {
        const dISO = isoDate(d);
        const inMonth = d.getMonth() === monthIndex;
        const isToday = dISO === todayISO;
        const dayEvents = events.filter(e => e.date === dISO && isEventVisibleAsCalendarEntry(e))
          .sort(calListCompare);
        const shown = dayEvents.slice(0, mobileMonth ? 4 : 2);
        const more = dayEvents.length - shown.length;
        const hasMeals = mealDates ? mealDates.has(dISO) : false;
        return `<button class="month-cell text-left p-1.5 bg-paper hover:bg-pine/5 transition flex flex-col gap-1 min-h-[76px]${mobileMonth ? ' cal-month-cell-m' : ''}${calWeekendCls(d)} ${inMonth ? '' : 'opacity-35'}" data-day="${dISO}">
          <span class="text-xs flex items-center justify-between">
            <span class="${isToday ? 'inline-flex w-5 h-5 rounded-full bg-pine text-white items-center justify-center' : ''}">${d.getDate()}</span>
            ${hasMeals ? '<span title="' + tk('cal.mealPlanned') + '" class="inline-flex items-center justify-center w-4 h-4 rounded-full bg-mustard-50 shadow-sm shrink-0 leading-none">🍽</span>' : ''}
          </span>
          ${mobileMonth
            ? `<span class="cal-month-dots">${shown.map(ev => `<i${isMinorCalEvent(ev) ? ' class="minor"' : ''} style="background:${colorForCalendarEvent(ev)}${matchesActiveMemberFilter(ev) ? '' : ';opacity:.3'}"></i>`).join('')}${more > 0 ? `<em>+${more}</em>` : ''}</span>`
            : `${shown.map(ev => `<span class="block truncate text-[10px] rounded px-1 py-0.5 text-ink${isMinorCalEvent(ev) ? ' cal-minor' : ''}${matchesActiveMemberFilter(ev) ? '' : ' opacity-30'}" style="background:${hexToRgba(colorForCalendarEvent(ev), isMinorCalEvent(ev) ? 0.16 : 0.26)};border:1px solid ${hexToRgba(colorForCalendarEvent(ev), 0.55)}">${escapeHtml(ev.title)}</span>`).join('')}${more > 0 ? `<span class="text-[10px] text-ink/40">${tk('cal.lanes.more', { n: more })}</span>` : ''}`}
        </button>`;
      }).join('')}
    </div>
  `;
body.querySelectorAll('.month-cell').forEach(btn => {
btn.addEventListener('click', () => jumpToDayView(btn.dataset.day));
attachDayDropTarget(btn, btn.dataset.day);
});
}


function calYearMarks(year) {
const out = {};
const ok = (c) => /^#[0-9a-fA-F]{6}$/.test(String(c || ''));
let all = [];
try { all = typeof paCallAll === 'function' ? paCallAll('calendar.yearMarks', year) : []; } catch (e) { all = []; }
(all || []).forEach(m => {
if (!m || typeof m !== 'object') return;
Object.keys(m).forEach(iso => {
if (!/^\d{4}-\d{2}-\d{2}$/.test(iso) || !m[iso] || typeof m[iso] !== 'object') return;
const o = out[iso] || (out[iso] = { fill: [], dots: [] });
if (Array.isArray(m[iso].fill)) m[iso].fill.filter(ok).forEach(c => { if (o.fill.length < 6) o.fill.push(c); });
if (Array.isArray(m[iso].dots)) m[iso].dots.filter(ok).forEach(c => { if (o.dots.length < 3) o.dots.push(c); });
});
});
return out;
}

function calPie(cols) {
if (cols.length === 1) return cols[0];
const step = 100 / cols.length;
return 'conic-gradient(' + cols.map((c, i) => c + ' ' + (i * step).toFixed(2) + '% ' + ((i + 1) * step).toFixed(2) + '%').join(', ') + ')';
}
function renderYearGrid() {
const base = new Date();
base.setFullYear(base.getFullYear() + yearOffset);
const year = base.getFullYear();
document.getElementById('periodLabel').classList.add('truncate');
document.getElementById('periodLabel').textContent = String(year);
const todayISO = isoDate(new Date());
const weekdayLabels = calWeekdayLabels('narrow');
const body = document.getElementById('calendarBody');
const marks = calYearMarks(year);
const meals = calShowMeals();


const eventDates = new Set(events.map(e => e.date));
const mealDates = meals ? new Set(mealPlan.map(p => p.date)) : null;
body.innerHTML = `<div class="${isMobile() ? 'grid grid-cols-2 gap-2 p-2' : currentView === 'overview' ? 'cal-year-ov' : 'grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 gap-4 p-4'}">${
    [...Array(12)].map((_, monthIndex) => {
      const cells = monthGridDays(year, monthIndex);
      const monthLabel = new Date(year, monthIndex, 1).toLocaleDateString(sysLocale(), { month: 'long' });
      return `
        <div class="rounded-xl border border-ink/10 bg-white p-3">
          <button class="year-month-label font-head text-sm mb-2 hover:text-pine transition" data-month="${monthIndex}">${monthLabel}</button>
          <div class="grid grid-cols-7 gap-[2px] text-center text-[9px] text-ink/30 mb-1">
            ${weekdayLabels.map(l => `<div>${l}</div>`).join('')}
          </div>
          <div class="grid grid-cols-7 gap-[2px]">
            ${cells.map(d => {
              const dISO = isoDate(d);
              const inMonth = d.getMonth() === monthIndex;
              const isToday = dISO === todayISO;
              const hasItems = eventDates.has(dISO) || (mealDates && mealDates.has(dISO));
              const mk = inMonth ? marks[dISO] : null;
              if (mk && (mk.fill.length || mk.dots.length)) {
                // marks of an add-on (since 1.189.0): round background in the colours, dots under the number
                const fill = mk.fill.length ? `background:${calPie(mk.fill)};color:#fff;` : '';
                return `<button class="year-day cal-ymark text-[10px] w-full aspect-square grid place-items-center relative${mk.fill.length ? ' is-filled' : ''}${isToday ? ' is-today' : ''}" style="${fill}" data-day="${dISO}">
                  <span class="cal-ymark-n">${d.getDate()}</span>
                  ${mk.dots.length ? `<span class="cal-ydots">${mk.dots.map(c => `<i style="background:${c}"></i>`).join('')}</span>` : ''}
                </button>`;
              }
              return `<button class="year-day text-[10px] w-full aspect-square rounded grid place-items-center relative ${inMonth ? 'text-ink/70 hover:bg-pine/10' : 'text-ink/20'} ${isToday ? 'bg-pine text-white' : (inMonth ? calWeekendCls(d) : '')}" data-day="${dISO}">
                ${d.getDate()}
                ${hasItems && !isToday ? '<span class="absolute bottom-0.5 w-1 h-1 rounded-full bg-mustard"></span>' : ''}
              </button>`;
            }).join('')}
          </div>
        </div>
      `;
    }).join('')
  }</div>`;
body.querySelectorAll('.year-day').forEach(btn => btn.addEventListener('click', () => {
if (currentView === 'overview') { jumpToDayView(btn.dataset.day); return; } 
const d = new Date(btn.dataset.day);
dayOffset = Math.round((d - new Date(new Date().toDateString())) / 86400000);
calendarMode = 'day';
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'day'));
renderCalendar();
}));
body.querySelectorAll('.year-month-label').forEach(btn => btn.addEventListener('click', () => {
const base2 = new Date(year, parseInt(btn.dataset.month, 10), 1);
monthOffset = (base2.getFullYear() - new Date().getFullYear()) * 12 + (base2.getMonth() - new Date().getMonth());
calendarMode = 'month';
if (currentView === 'overview') calViewRemember('mode', 'month'); 
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'month'));
renderCalendar();
}));
}
 



const LS_CAL_VIEW = 'pinn.calendarView';
function calViewPlace() { return currentView === 'overview' ? 'overview' : 'calendar'; }
function calViewReadAll() {
try { const all = JSON.parse(localStorage.getItem(LS_CAL_VIEW) || '{}'); return all && typeof all === 'object' && !Array.isArray(all) ? all : {}; } catch (e) { return {}; }
}
function calViewProfile() { const u = currentUser(); return u && u.id ? String(u.id) : ''; }
function calViewRemember(what, value) {
const id = calViewProfile();
if (!id || (what === 'mode' && calIsHostPage())) return; 
const all = calViewReadAll(), place = calViewPlace();
const mine = all[id] && typeof all[id] === 'object' ? all[id] : (all[id] = {});
mine[place] = Object.assign({}, mine[place], { [what]: value });
try { localStorage.setItem(LS_CAL_VIEW, JSON.stringify(all)); } catch (e) {   }
}
function calViewMemory(place) {
const mine = calViewReadAll()[calViewProfile()], m = (mine && mine[place]) || {};
const phone = isMobile();
const modes = CAL_PERIODS.map(x => x[0]);
const dayFirst = phone || (place === 'overview' && isPortraitOrientation());

const scope = phone ? defaultViewScopeMobile : defaultViewScopeDesktop;
const former = scope === 'both' || scope === place ? (phone ? defaultViewModeMobile : defaultViewModeDesktop) : 'timeline';
return {
mode: modes.includes(m.mode) ? m.mode : (dayFirst ? 'day' : 'week'),
display: ['timeline', 'list', 'rows', 'split'].includes(m.display) ? m.display : former,
};
}
 
document.querySelectorAll('.mode-btn').forEach(btn => {
btn.addEventListener('click', () => calSetMode(btn.dataset.mode));
});
document.getElementById('calPeriodBtn').addEventListener('click', () => {
const i = CAL_PERIODS.findIndex(x => x[0] === calendarMode);
calSetMode(CAL_PERIODS[(i + 1) % CAL_PERIODS.length][0]);
});
document.getElementById('prevPeriod').addEventListener('click', () => {
if (calendarMode === 'day') dayOffset--;
else if (calHasLongViews() && calendarMode === 'month') monthOffset--;
else if (calHasLongViews() && calendarMode === 'year') yearOffset--;
else weekOffset--;
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});
document.getElementById('nextPeriod').addEventListener('click', () => {
if (calendarMode === 'day') dayOffset++;
else if (calHasLongViews() && calendarMode === 'month') monthOffset++;
else if (calHasLongViews() && calendarMode === 'year') yearOffset++;
else weekOffset++;
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});
document.getElementById('todayBtn').addEventListener('click', () => {
weekOffset = 0; monthOffset = 0; dayOffset = 0; yearOffset = 0;
renderCalendar();
if (currentView === 'overview') renderRecipesForCurrentView();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarview');

;/* js/calendartouch.js */


const CT_STEP = 15;
let ctDrag = null; 
let ctNoClick = false; 
function ctMark(el, day, start, end, axis, lane) {
if (!el) return;
Object.assign(el.dataset, { ctDay: day, ctStart: String(start), ctEnd: String(end), ctAxis: axis });
if (lane) el.dataset.ctLane = lane;
}
function ctFmt(min) { return pad2(Math.floor(min / 60)) + ':' + pad2(Math.round(min % 60)); }
function ctAllowed() {
try { return !isCurrentUserGuest() && !childLockActive() && !calIsHostPage(); } catch (e) { return false; }
}

function ctMinute(box, x, y, free) {
const r = box.getBoundingClientRect();
const f = box.dataset.ctAxis === 'x' ? (x - r.left) / r.width : (y - r.top) / r.height;
const a = Number(box.dataset.ctStart), b = Number(box.dataset.ctEnd);
return a + (free ? f : Math.min(1, Math.max(0, f))) * (b - a);
}
 
function ctNewAt(day, min, lane) {
const start = Math.min(Math.floor(min / 30) * 30, 23 * 60 + 30);
const end = Math.min(start + 60, 23 * 60 + 55);
openAddEventModal();
if (document.getElementById('addEventModal').classList.contains('hidden')) return;
fillEventForm({ startDate: day, startTime: ctFmt(start), endDate: day, endTime: ctFmt(end), assigneeIds: lane && memberById(lane) ? [lane] : [] });
armModalSnapshot('addEventModal');
}
document.addEventListener('pointerdown', () => {
ctNoClick = !document.getElementById('eventDetailPopover').classList.contains('hidden');
}, true);
document.getElementById('calendarBody').addEventListener('click', (e) => {
if (ctNoClick || !ctAllowed()) return;
if (e.target.closest('[data-ct-ev], [data-cln-ev], button, a, input')) return;
const box = e.target.closest('[data-ct-start]');
if (box) ctNewAt(box.dataset.ctDay, ctMinute(box, e.clientX, e.clientY), box.dataset.ctLane);
});
 
function ctCanDrag(ev, el) {
if (!ev || !ev.pinnHref || ev.pinnHoliday || ev.pinnPending || ev.isRecurring || !ev.time || ev.fullDayFiller || !el.closest('[data-ct-start]') || !ctAllowed()) return false;
if (pinnCalViewOnly(ev.pinnCalName)) return false;
const cal = pinnCalByName(ev.pinnCalName);
if (cal && cal.readOnly) return false;
const r = calEventRange(ev);
return r.from === r.to;
}
function ctBegin(ev, el, x, y) {
const box = el.closest('[data-ct-start]');
const s = toMinutes(ev.time);
const e = ev.endTime ? toMinutes(ev.endTime) : s + 60;
if (!document.getElementById('eventDetailPopover').classList.contains('hidden')) closeEventDetail();
const ghost = document.createElement('div');
ghost.className = 'ct-ghost';
document.body.append(ghost);
ctDrag = { ev, el, ghost, box, home: box, min: s, dur: Math.max(15, e - s), grab: ctMinute(box, x, y) - s };
ctNoClick = true;
el.classList.add('ct-moving');
document.body.classList.add('ct-on');
try { if (navigator.vibrate) navigator.vibrate(12); } catch (err) {   }
ctMove(x, y);
}
function ctMove(x, y) {
const d = ctDrag;
const under = document.elementsFromPoint(x, y).find(n => n.dataset && n.dataset.ctStart !== undefined);
if (under) d.box = under;
const min = Math.round((ctMinute(d.box, x, y, true) - d.grab) / CT_STEP) * CT_STEP;
d.min = Math.max(0, Math.min(1440 - Math.min(d.dur, 1425), min));
const box = d.box, r = box.getBoundingClientRect();
const a = Number(box.dataset.ctStart), span = Number(box.dataset.ctEnd) - a;
const p = Math.max(0, Math.min(0.94, (d.min - a) / span)), len = Math.min(1 - p, d.dur / span);
const st = d.ghost.style;
if (box.dataset.ctAxis === 'x') { st.left = r.left + p * r.width + 'px'; st.top = r.top + 4 + 'px'; st.width = Math.max(40, len * r.width) + 'px'; st.height = '34px'; }
else { st.left = r.left + 'px'; st.top = r.top + p * r.height + 'px'; st.width = r.width + 'px'; st.height = Math.max(22, len * r.height) + 'px'; }
const bits = [ctFmt(d.min) + '–' + ctFmt(Math.min(1439, d.min + d.dur))];
if (box.dataset.ctDay !== d.ev.date) bits.unshift(new Date(box.dataset.ctDay + 'T00:00:00').toLocaleDateString(sysLocale(), { weekday: 'short' }));
const lane = box.dataset.ctLane;
if (lane && lane !== d.home.dataset.ctLane && memberById(lane)) bits.push(memberLabel(memberById(lane)));
d.ghost.textContent = bits.join(' · ');
}
function ctStop() {
if (!ctDrag) return null;
const d = ctDrag;
ctDrag = null;
d.ghost.remove();
d.el.classList.remove('ct-moving');
document.body.classList.remove('ct-on');
return d;
}
async function ctDrop() {
const d = ctStop();
if (!d) return;
const ev = d.ev, day = d.box.dataset.ctDay;
const from = d.home.dataset.ctLane || '', to = d.box.dataset.ctLane || '';
const person = to && to !== from && memberById(to) ? to : '';
if (d.min === toMinutes(ev.time) && day === ev.date && !person) return;
let parsed;
try { parsed = parseRawEventForEdit(await loadEventIcsForEdit(ev.pinnHref)); } catch (e) { finShowToast(tk('event.loadFailed', { error: e.message }), true); return; }
const before = evPayload(parsed, ev.pinnCalName);
const end = d.min + d.dur;
const next = { ...parsed, startDate: day, startTime: ctFmt(d.min), endDate: end >= 1440 ? addDaysToDateStr(day, 1) : day, endTime: ctFmt(end % 1440) };
if (person) next.assigneeIds = [...new Set([...parsed.assigneeIds.filter(id => id !== from), person])];
const save = (payload, old) => {
queueEventUpdate(ev.pinnHref, parsed.uid, { ...payload, ridesBefore: old.notes });
rebuildEvents();
renderCalendar();
renderTasks();
flushOutbox().then(() => notifyIfQueuedOffline());
};
const after = evPayload(next, ev.pinnCalName);
save(after, before);
const clash = evClashes(after, ev.pinnHref)[0];
undoOffer(clash ? '⚠️ ' + clash.text : tk('cal.moved', { title: ev.title, time: after.startTime }), () => save(before, after));
}

function ctTryDrag(ev, el, e, opened) {
if (ctDrag || !ctCanDrag(ev, el) || e.pointerType === 'mouse' || !opened) return false;
ctBegin(ev, el, e.clientX, e.clientY);
return true;
}

let ctArmed = null;
function ctArm(getEvent, el, e, done) { ctArmed = e.pointerType === 'mouse' && e.button === 0 ? { getEvent, el, done, x: e.clientX, y: e.clientY } : null; }
document.addEventListener('pointermove', (e) => {
const a = ctArmed;
if (!a || ctDrag || (Math.abs(e.clientX - a.x) <= 5 && Math.abs(e.clientY - a.y) <= 5)) return;
ctArmed = null;
const ev = a.getEvent();
if (e.buttons !== 1 || !ctCanDrag(ev, a.el)) return;
a.done();
ctBegin(ev, a.el, a.x, a.y);
});
document.addEventListener('pointermove', (e) => { if (ctDrag) { e.preventDefault(); ctMove(e.clientX, e.clientY); } }, { passive: false });
document.addEventListener('touchmove', (e) => { if (ctDrag || ctHeld) e.preventDefault(); }, { passive: false });
document.addEventListener('pointerup', () => { ctHeld = false; ctArmed = null; if (ctDrag) ctDrop(); });
document.addEventListener('pointercancel', () => { ctHeld = false; ctStop(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') ctStop(); });

var ctHeld = false;
function ctHold(ev, el, e) { ctHeld = e.pointerType !== 'mouse' && ctCanDrag(ev, el); }

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendartouch');

;/* js/mealplan.js */


 
function setMealTypeChoice(mealType) {
pendingMealType = mealType;
document.querySelectorAll('.meal-type-btn').forEach(b => b.classList.toggle('active', b.dataset.meal === mealType));
}
document.querySelectorAll('.meal-type-btn').forEach(btn => btn.addEventListener('click', () => setMealTypeChoice(btn.dataset.meal)));



let pendingMealRecipeId = null;
function renderMealRecipeSuggestions(query) {
const box = document.getElementById('mealRecipeSuggestions');
const q = query.trim().toLowerCase();
let matches;
if (q) {
matches = recipes.filter(r => r.title.toLowerCase().includes(q));
matches.sort((a, b) => {
const aStarts = a.title.toLowerCase().startsWith(q) ? 0 : 1;
const bStarts = b.title.toLowerCase().startsWith(q) ? 0 : 1;
return aStarts - bStarts || a.title.localeCompare(b.title);
});
} else {
matches = [...recipes].sort((a, b) => a.title.localeCompare(b.title));
}
matches = matches.slice(0, 8);
if (!matches.length) {
box.innerHTML = '<p class="px-3 py-2 text-xs text-ink/40 italic">' + escapeHtml(tk('meal.noHits')) + '</p>';
} else {
box.innerHTML = matches.map(r => `
      <button type="button" class="meal-recipe-suggestion w-full text-left px-3 py-2 text-sm hover:bg-mustard/10 transition flex items-center gap-2" data-id="${r.id}">
        <div class="w-6 h-6 rounded overflow-hidden shrink-0 bg-ink/5" style="position: relative;">${r.image ? `<img src="${recipeImageSrc(r.image, true, r.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt=""${recipeImgStyleAttr(r)} />` : ''}</div>
        <span class="truncate">${escapeHtml(r.title)}</span>
      </button>
    `).join('');
box.querySelectorAll('.meal-recipe-suggestion').forEach(btn => {


btn.addEventListener('mousedown', (e) => {
e.preventDefault();
const r = recipes.find(x => x.id === btn.dataset.id);
if (!r) return;
pendingMealRecipeId = r.id;
document.getElementById('mealRecipeSearch').value = r.title;
document.getElementById('clearMealRecipeBtn').classList.remove('hidden');
setMealServings(r.servings || 2);
box.classList.add('hidden');
});
});
}
box.classList.remove('hidden');
}
document.getElementById('mealRecipeSearch').addEventListener('input', (e) => {
pendingMealRecipeId = null; 
document.getElementById('clearMealRecipeBtn').classList.toggle('hidden', !e.target.value);
renderMealRecipeSuggestions(e.target.value);
});
document.getElementById('mealRecipeSearch').addEventListener('focus', (e) => renderMealRecipeSuggestions(e.target.value));
document.getElementById('mealRecipeSearch').addEventListener('blur', () => {
setTimeout(() => document.getElementById('mealRecipeSuggestions').classList.add('hidden'), 120);
});
document.getElementById('clearMealRecipeBtn').addEventListener('click', () => {
pendingMealRecipeId = null;
const input = document.getElementById('mealRecipeSearch');
input.value = '';
document.getElementById('clearMealRecipeBtn').classList.add('hidden');
input.focus();
renderMealRecipeSuggestions('');
});
function getMealServings() { return parseInt(document.getElementById('mealServingsValue').textContent, 10) || 2; }
function setMealServings(n) { document.getElementById('mealServingsValue').textContent = Math.max(1, n); }
document.getElementById('mealServingsMinusBtn').addEventListener('click', () => setMealServings(getMealServings() - 1));
document.getElementById('mealServingsPlusBtn').addEventListener('click', () => setMealServings(getMealServings() + 1));

let pendingMealEditId = null;
function openMealModal(dayISO, mealType, presetRecipeId, editMealId) {
const editing = editMealId ? mealPlan.find(p => String(p.id) === String(editMealId)) : null;
pendingMealEditId = editing ? editing.id : null;
document.getElementById('mealModalTitle').textContent = tk(editing ? 'meal.editTitle' : 'meal.title');
pendingMealDay = dayISO;
setMealTypeChoice(mealType || 'lunch');
document.getElementById('mealModalDate').value = dayISO;
const presetRecipe = presetRecipeId ? recipes.find(r => r.id === presetRecipeId) : null;
pendingMealRecipeId = presetRecipe ? presetRecipe.id : null;
document.getElementById('mealRecipeSearch').value = presetRecipe ? presetRecipe.title : '';
document.getElementById('clearMealRecipeBtn').classList.toggle('hidden', !presetRecipe);
document.getElementById('mealRecipeSuggestions').classList.add('hidden');
document.getElementById('mealFreeTitle').value = editing && !presetRecipe ? (editing.title || '') : '';
setMealServings(editing && editing.servings ? editing.servings : (presetRecipe ? (presetRecipe.servings || 2) : 2));
document.getElementById('mealModal').classList.remove('hidden');
armModalSnapshot('mealModal');
}
function closeMealModal() { document.getElementById('mealModal').classList.add('hidden'); }
document.getElementById('cancelMeal').addEventListener('click', () => attemptCloseModal('mealModal', closeMealModal));
wireModalOutsideClick('mealModal', closeMealModal);
document.getElementById('saveMeal').addEventListener('click', () => {
const recipeId = pendingMealRecipeId;
const freeTitle = document.getElementById('mealFreeTitle').value.trim();
const chosenDate = document.getElementById('mealModalDate').value || pendingMealDay;
if (!recipeId && !freeTitle) return;
const editing = pendingMealEditId ? mealPlan.find(p => String(p.id) === String(pendingMealEditId)) : null;
pendingMealEditId = null;
if (editing) {

if (editing.date !== chosenDate || (editing.recipeId || null) !== (recipeId || null)) { delete editing.cooked; delete editing.cookedAt; }
editing.date = chosenDate;
editing.mealType = pendingMealType;
editing.recipeId = recipeId;
editing.title = recipeId ? null : (freeTitle || null);
editing.servings = getMealServings();
} else {
mealPlan.push({ id: 'p' + Date.now(), date: chosenDate, mealType: pendingMealType, recipeId, title: freeTitle || null, servings: getMealServings() });
}
saveMealPlan();
document.getElementById('mealModal').classList.add('hidden');
renderCalendar();

if (currentView === 'overview' || (currentView === 'recipes' && document.getElementById('recipeDetailView').classList.contains('hidden'))) renderRecipesForCurrentView();
});
document.getElementById('addMealOverviewBtn').addEventListener('click', () => openMealModal(isoDate(new Date()), 'lunch'));


const MEAL_PP_BASICS = /^(salz|pfeffer|wasser|\u00f6l|oliven\u00f6l|zucker|mehl|salt|pepper|water|oil|olive oil|sugar|flour)\b/i;


const mealIngredientNameCache = new Map();
function mealIngredientName(line) {
const key = String(line || '');
const cached = mealIngredientNameCache.get(key);
if (cached !== undefined) return cached;
let rest = key.trim();
const q = typeof parseLeadingQuantity === 'function' ? parseLeadingQuantity(rest) : null;
if (q && typeof q.rest === 'string') rest = q.rest;
else rest = rest.replace(/^[\d.,/\s-]+/, '');
const unit = typeof extractUnitFromRest === 'function' ? extractUnitFromRest(rest) : '';
if (unit) {
rest = rest.slice(unit.length).replace(/^[\s.]+/, '');
if (typeof RECIPE_UNIT_OF !== 'undefined') rest = rest.replace(RECIPE_UNIT_OF, '');
}
const name = rest.replace(/\(.*?\)/g, '').replace(/（.*?）/g, '').split(/[,，、]/)[0].trim().toLowerCase();
if (mealIngredientNameCache.size >= 3000) mealIngredientNameCache.clear();
mealIngredientNameCache.set(key, name);
return name;
}
function mealPantryScore(r, today) {
const lines = (r.ingredients || []).filter(l => l && !(typeof isLikelyGroupHeader === 'function' && isLikelyGroupHeader(l)));
const names = lines.map(mealIngredientName).filter(n => n && !MEAL_PP_BASICS.test(n));
if (!names.length) return null;
const stock = (pantryItems || []).filter(p => (pantryNum(p.qty) || 0) > 0);
const soonDays = (typeof pantrySettings !== 'undefined' && pantrySettings && Number(pantrySettings.mhdDays)) || 3;
let have = 0;
const soon = [];
names.forEach(n => {
const p = stock.find(x => { const k = String(x.name || '').trim().toLowerCase(); return k && (n === k || n.includes(k) || k.includes(n)); });
if (!p) return;
have++;
if (p.bestBefore && /^\d{4}-\d{2}-\d{2}$/.test(p.bestBefore)) {
const d = Math.round((new Date(p.bestBefore + 'T12:00:00') - new Date(today + 'T12:00:00')) / 86400000);
if (d >= 0 && d <= soonDays && !soon.includes(p.name)) soon.push(p.name);
}
});
if (!have) return null;

const liked = typeof rpRatingBonus === 'function' ? rpRatingBonus(r.id) : 0;
return { recipe: r, have, total: names.length, soon, score: have / names.length + Math.min(soon.length, 3) * 0.25 + liked };
}
function openPantryWeekSuggest() {
if (typeof fzOpenModal2 !== 'function') return;
const today = isoDate(new Date());
const ranked = recipes.map(r => mealPantryScore(r, today)).filter(x => x && (x.have / x.total >= 0.4 || x.soon.length))
.sort((a, b) => b.score - a.score || a.recipe.title.localeCompare(b.recipe.title));
const st = { type: 'dinner', pick: {}, off: {} };
const freeDays = () => Array.from({ length: 7 }, (_, i) => addDaysToDateStr(today, i))
.filter(d => !mealPlan.some(m => m.date === d && (m.mealType || 'lunch') === st.type));
const assign = () => {
st.pick = {};
const used = new Set();
freeDays().forEach(d => { const c = ranked.findIndex(x => !used.has(x.recipe.id)); if (c >= 0) { st.pick[d] = c; used.add(ranked[c].recipe.id); } });
};
const draw = () => {
const box = document.getElementById('ppDays');
const days = freeDays();
if (!ranked.length) { box.innerHTML = `<p class="text-sm text-ink/50 py-2">${escapeHtml(tk('qdone.ppNone'))}</p>`; return; }
if (!days.length) { box.innerHTML = `<p class="text-sm text-ink/50 py-2">${escapeHtml(tk('qdone.ppFull'))}</p>`; return; }
box.innerHTML = days.map(d => {
const c = ranked[st.pick[d]];
if (!c) return '';
const label = new Date(d + 'T12:00:00').toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'numeric' });
const sub = [tk('qdone.ppHave', { n: c.have, total: c.total }), c.soon.length ? '⏳ ' + tk('qdone.ppSoon', { names: c.soon.slice(0, 2).join(', ') }) : ''].filter(Boolean).join(' · ');
return `<div class="flex items-center gap-2 py-1.5 border-b border-ink/5">
        <input type="checkbox" data-ppday="${d}" ${st.off[d] ? '' : 'checked'} class="shrink-0 w-4 h-4" />
        <span class="w-16 shrink-0 text-xs text-ink/50">${escapeHtml(label)}</span>
        <span class="min-w-0 flex-1"><span class="block text-sm truncate">${escapeHtml(c.recipe.title)}</span><span class="block text-[11px] ${c.soon.length ? 'text-amber-700' : 'text-ink/45'} truncate">${escapeHtml(sub)}</span></span>
        <button type="button" data-ppswap="${d}" class="shrink-0 w-7 h-7 rounded-full border border-ink/15 text-ink/60 hover:border-pine" title="${escapeHtml(tk('qdone.ppSwap'))}" aria-label="${escapeHtml(tk('qdone.ppSwap'))}">↻</button>
      </div>`;
}).join('');
};
fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">🥫 ${escapeHtml(tk('qdone.ppTitle'))}</h3>
    <p class="text-[11px] text-ink/45 mb-3">${escapeHtml(tk('qdone.ppIntro'))}</p>
    <div class="flex items-center gap-1 bg-ink/5 rounded-full p-1 text-xs w-fit mb-3" id="ppType">
      ${MEAL_TYPES.filter(t => t.id !== 'breakfast').map(t => `<button type="button" data-pptype="${t.id}" class="meal-type-btn px-3 py-1.5 rounded-full transition${t.id === st.type ? ' active' : ''}">${t.icon} ${escapeHtml(t.label)}</button>`).join('')}
    </div>
    <div id="ppDays" class="mb-2"></div>
    <div class="flex items-center gap-2 mt-3">
      <div class="flex-1"></div>
      <button type="button" id="ppCancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${tk('common.cancel')}</button>
      <button type="button" id="ppSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90">${escapeHtml(tk('qdone.ppPlan'))}</button>
    </div>`, (body) => {
assign(); draw();
body.addEventListener('click', (e) => {
const tb = e.target.closest('[data-pptype]');
if (tb) { st.type = tb.dataset.pptype; body.querySelectorAll('[data-pptype]').forEach(x => x.classList.toggle('active', x === tb)); st.off = {}; assign(); draw(); return; }
const sw = e.target.closest('[data-ppswap]');
if (sw) {
const d = sw.dataset.ppswap;
const taken = new Set(Object.keys(st.pick).filter(x => x !== d).map(x => ranked[st.pick[x]].recipe.id));
for (let k = 1; k <= ranked.length; k++) {
const c = (st.pick[d] + k) % ranked.length;
if (!taken.has(ranked[c].recipe.id)) { st.pick[d] = c; break; }
}
draw();
}
});
body.addEventListener('change', (e) => { const cb = e.target.closest('[data-ppday]'); if (cb) st.off[cb.dataset.ppday] = !cb.checked; });
document.getElementById('ppCancel').addEventListener('click', fzCloseModal2);
document.getElementById('ppSave').addEventListener('click', () => {
let n = 0;
Object.keys(st.pick).forEach(d => {
if (st.off[d]) return;
const r = ranked[st.pick[d]].recipe;
mealPlan.push({ id: 'p' + Date.now() + n, date: d, mealType: st.type, recipeId: r.id, title: null, servings: r.servings || 2 });
n++;
});
fzCloseModal2();
if (!n) return;
saveMealPlan();
renderCalendar();
if (currentView === 'overview' || (currentView === 'recipes' && document.getElementById('recipeDetailView').classList.contains('hidden'))) renderRecipesForCurrentView();
finShowToast(tk('qdone.ppPlanned', { n }));
});
});
}
document.getElementById('mealPantrySuggestBtn').addEventListener('click', () => { closeMealModal(); openPantryWeekSuggest(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('mealplan');

;/* js/recipeparser.js */




function parseRecipeText(raw) {
const rawLines = raw.split('\n').map(l => l.trim());
const lines = rawLines.filter(l => l.length > 0);
if (lines.length === 0) return { title: '', ingredients: [], steps: [] };

const ingredientsHeaderRE = /^(zutaten|ingredients|ingrédients|ingredientes|ingredienti|材料|재료)\s*[:：]?\s*$/i;
const stepsHeaderRE = /^(zubereitung|zubereitungsschritte|anleitung|schritte|method|directions|instructions|preparation|steps|préparation|étapes|preparación|instrucciones|pasos|preparazione|procedimento|preparação|modo de preparo|做法|步骤|作り方|手順|만드는 법|조리법)\s*[:：]?\s*$/i;
const bulletRE = /^[-*•]\s*/;
const numberedRE = /^\d+[.)]\s*/;
const quantityRE = /^\d+([.,]\d+)?\s*(g|kg|ml|l|el|tl|st\u00fcck|stk|prise|pck|dose|bund|zehe|scheibe[n]?|cups?|tbsp|tsp|oz|lb)\b/i;
const clean = (l) => l.replace(bulletRE, '').replace(numberedRE, '').trim();
let title = lines[0];
let bodyStart = 1;
if (bulletRE.test(title) || numberedRE.test(title) || quantityRE.test(clean(title))) {
title = tk('recipe.imported');
bodyStart = 0;
}
const body = lines.slice(bodyStart);
const ingIdx = body.findIndex(l => ingredientsHeaderRE.test(l));
const stepIdx = body.findIndex(l => stepsHeaderRE.test(l));
let ingredients = [];
let steps = [];
if (ingIdx !== -1 || stepIdx !== -1) {
if (ingIdx !== -1 && stepIdx !== -1) {
const from = Math.min(ingIdx, stepIdx);
const to = Math.max(ingIdx, stepIdx);
const firstBlock = body.slice(from + 1, to).map(clean).filter(Boolean);
const secondBlock = body.slice(to + 1).map(clean).filter(Boolean);
if (ingIdx < stepIdx) { ingredients = firstBlock; steps = secondBlock; }
else { steps = firstBlock; ingredients = secondBlock; }
} else if (ingIdx !== -1) {
ingredients = body.slice(ingIdx + 1).map(clean).filter(Boolean);
} else {
steps = body.slice(stepIdx + 1).map(clean).filter(Boolean);
}
} else {
body.forEach(l => {
const c = clean(l);
if (!c) return;
const looksLikeIngredient = bulletRE.test(l) || numberedRE.test(l) || quantityRE.test(c) || c.split(' ').length <= 4;
if (looksLikeIngredient) ingredients.push(c); else steps.push(c);
});
}
return { title: title.trim(), ingredients, steps };
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipeparser');

;/* js/recipedialog.js */




function setRecipeInputMode(mode) {
recipeInputMode = mode;
document.querySelectorAll('.recipe-input-mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === mode));
document.getElementById('freeTextBlock').classList.toggle('hidden', mode !== 'freetext');
document.getElementById('structuredFieldsBlock').classList.toggle('hidden', mode !== 'structured');
}
document.querySelectorAll('.recipe-input-mode-btn').forEach(btn => {
btn.addEventListener('click', () => setRecipeInputMode(btn.dataset.mode));
});




const TO_TASTE_BASICS = /^(?:(?:etwas|wenig|ein wenig|reichlich|ggf\.?|evtl\.?)\s+)?(?:(?:schwarzer|wei\u00dfer|weisser|bunter|frisch(?:er)? gemahlener|gemahlener|grobes|grober|feines|jod-?)\s+)*(?:Salz|Meersalz|Jodsalz|Steinsalz|Kr\u00e4utersalz|Pfeffer|Muskat(?:nuss)?|Wasser|Eisw\u00fcrfel)(?:\s*(?:,|und|&|\+|\/)\s*(?:(?:schwarzer|wei\u00dfer|weisser|bunter|frisch(?:er)? gemahlener|gemahlener)\s+)*(?:Salz|Pfeffer|Muskat(?:nuss)?|Zucker))*(?:\s*[,(].*)?$/i;
const TO_TASTE_PHRASES = /(?:^|[\s,(])(?:nach\s+(?:Geschmack|Belieben|Bedarf|Wahl)|n\.\s?B\.|n\.\s?G\.|zum\s+(?:Abschmecken|W\u00fcrzen|Bestreuen|Best\u00e4uben|Braten|Anbraten|Ausbacken|Frittieren|Einfetten|Fetten|Garnieren|Servieren|Dekorieren|Verzieren|Betr\u00e4ufeln|Bepinseln|Bestreichen|Kochen)|f\u00fcr\s+die\s+(?:Form|Arbeitsfl\u00e4che|Pfanne)|optional|etwas)(?=$|[\s,.)])/i;


const TO_TASTE_INTL = /(?:^|[\s,(（])(?:to taste|as needed|as required|for frying|for garnish|for serving|au go\u00fbt|selon (?:le )?go\u00fbt|\u00e0 volont\u00e9|facultatif|pour la friture|al gusto|a gusto|c\/s|cantidad necesaria|para fre\u00edr|q\.\s?b\.?|quanto basta|a gosto|naar smaak|naar wens|om te bakken|do smaku|wed\u0142ug uznania|do sma\u017cenia|по вкусу|по желанию|для жарки|damak zevkine g\u00f6re|iste\u011fe g\u00f6re|yeteri kadar|za smakiem|\u0437\u0430 \u0441\u043c\u0430\u043a\u043e\u043c|\u0437\u0430 \u0431\u0430\u0436\u0430\u043d\u043d\u044f\u043c|\u0434\u043b\u044f \u0441\u043c\u0430\u0436\u0435\u043d\u043d\u044f|podle chuti|dle chuti|na sma\u017e\u00ed|efter smak|efter behov|till stekning|efter smag|til stegning|etter smak|etter behov|til steking|maun mukaan|tarpeen mukaan|paistamiseen|\u00edzl\u00e9s szerint|tetsz\u00e9s szerint|s\u00fct\u00e9shez)(?=$|[\s,.)）])|\u9002\u91cf|\u9069\u91cf|\u5c11\u8bb8|\u5c11\u3005|\u304a\u597d\u307f\u3067|\uc57d\uac04|\uc801\ub2f9\ub7c9|\uc870\uae08|\uae30\ud638\uc5d0 \ub530\ub77c/i;
const TO_TASTE_WORDS = new Set(['salz', 'pfeffer', 'wasser', 'salt', 'pepper', 'water', 'sel', 'poivre', 'eau', 'sal', 'pimienta', 'agua', 'sale', 'pepe', 'acqua',
'pimenta', 'água', 'zout', 'peper', 'sól', 'pieprz', 'woda', 'соль', 'перец', 'вода', 'tuz', 'karabiber', 'su', 'сіль', 'перець', 'sůl', 'pepř', 'voda', 'peppar',
'vatten', 'peber', 'vand', 'vann', 'suola', 'pippuri', 'vesi', 'só', 'bors', 'víz', 'black', 'schwarzer', 'noir', 'negra', 'nero', 'preta', 'zwarte', 'czarny',
'чёрный', 'черный', 'чорний', 'černý', 'svartpeppar', 'sort', 'svart', 'musta', 'fekete', 'and', 'und', 'et', 'y', 'e', 'en', 'i', 'и', 'і', 've', 'a', 'och', 'og',
'ja', 'és', '&', '+', '/']);
function isToTasteIngredient(line) {
const t = line.trim();
if (TO_TASTE_BASICS.test(t) || TO_TASTE_PHRASES.test(t) || TO_TASTE_INTL.test(t)) return true;
const words = t.toLowerCase().replace(/[,;.()（）、]/g, ' ').split(/\s+/).filter(Boolean);
if (words.length && words.length <= 5 && words.every(w => TO_TASTE_WORDS.has(w))) return true;
return /^(?:[塩盐水胡椒こしょうコショウ和と・、]|소금|후추|물|및)+$/.test(t.replace(/\s+/g, ''));
}
function hasUnquantifiedIngredients(lines) {
return lines.some(line => line.trim() && !isLikelyGroupHeader(line) && !parseLeadingQuantity(line) && !isToTasteIngredient(line));
}


function checkIngredientsQuantityWarning() {
const lines = document.getElementById('rIngredients').value.split('\n');
const hasWarning = hasUnquantifiedIngredients(lines);
const textarea = document.getElementById('rIngredients');
textarea.classList.toggle('border-red-500', hasWarning);
textarea.classList.toggle('border-ink/15', !hasWarning);
document.getElementById('ingredientsQuantityWarning').classList.toggle('hidden', !hasWarning);
return hasWarning;
}

function analyzeRecipeTextLocal(raw) {
const parsed = parseRecipeText(raw);
document.getElementById('rTitle').value = parsed.title;
document.getElementById('rIngredients').value = parsed.ingredients.join('\n');
document.getElementById('rSteps').value = parsed.steps.join('\n');
setRecipeInputMode('structured'); 
checkIngredientsQuantityWarning();
}


async function analyzeRecipeText() {
const raw = document.getElementById('importText').value;
if (!raw.trim()) return false;
const isLink = /^https?:\/\/\S+$/i.test(raw.trim());

if (isLink && !recipeAiStatus && navigator.onLine) { try { await recipeAiLoadStatus(); } catch (e) {   } }
if (recipeAiEnabled()) {
const ok = await recipeAiImport({ text: raw.trim() }, isLink ? tk('recipe.ai.page') : tk('recipe.ai.text'));
if (ok) return true;

if (isLink) return false;
}
if (isLink) {
let msg;
if (!navigator.onLine) msg = tk('recipe.link.offline');
else if (!recipeAiStatus) msg = tk('recipe.link.serverDown');
else if (!recipeAiStatus.active) msg = tk('recipe.link.notSetUp');
else if (!recipeAiWanted()) msg = tk('recipe.link.tickAi');
else msg = tk('recipe.link.onlyAi');
recipeAiShowInfo(msg, true);
return false;
}
analyzeRecipeTextLocal(raw);
return true;
}
document.getElementById('analyzeBtn').addEventListener('click', () => { analyzeRecipeText(); });
function handleRecipeImageFile(file) {
if (!file) return;
const reader = new FileReader();
reader.onload = () => { pendingRecipeImage = reader.result; renderRecipeImagePreview(); };
reader.readAsDataURL(file);
}
document.getElementById('rImageFile').addEventListener('change', (e) => handleRecipeImageFile(e.target.files[0]));
document.getElementById('rImageCapture').addEventListener('change', (e) => handleRecipeImageFile(e.target.files[0]));
document.getElementById('rRemoveImage').addEventListener('click', () => {
pendingRecipeImage = null;
document.getElementById('rImageFile').value = '';
document.getElementById('rImageCapture').value = '';
renderRecipeImagePreview();
});



function renderRecipeToolsPicker() {
const wrap = document.getElementById('rToolsPicker');
wrap.innerHTML = '';
const visible = kitchenTools.filter(t => t.active !== false || pendingRecipeTools.includes(t.id));
if (!visible.length) {
wrap.innerHTML = '<p class="text-xs text-ink/30 italic">' + escapeHtml(tk('recipe.edit.noTools')) + '</p>';
return;
}
visible.forEach(tool => {
const isSelected = pendingRecipeTools.includes(tool.id);
const chip = document.createElement('button');
chip.type = 'button';
chip.className = 'px-3 py-1.5 rounded-full text-xs font-medium border transition ' + (isSelected ? 'bg-pine text-white border-pine' : 'bg-white text-ink/60 border-ink/15 hover:border-pine hover:text-pine');
chip.textContent = i18nT(tool.label);
chip.addEventListener('click', () => {
if (pendingRecipeTools.includes(tool.id)) pendingRecipeTools = pendingRecipeTools.filter(id => id !== tool.id);
else pendingRecipeTools.push(tool.id);
renderRecipeToolsPicker();
});
wrap.appendChild(chip);
});
}


function renderRecipeCategoriesPicker() {
const wrap = document.getElementById('rCategoriesPicker');
wrap.innerHTML = '';
const visible = recipeCategories.filter(c => categoryActive[c] !== false || pendingRecipeCategories.includes(c));
if (!visible.length) {
wrap.innerHTML = '<p class="text-xs text-ink/30 italic">' + escapeHtml(tk('recipe.edit.noCats')) + '</p>';
return;
}
visible.forEach(cat => {
const isSelected = pendingRecipeCategories.includes(cat);
const chip = document.createElement('button');
chip.type = 'button';
chip.className = 'px-3 py-1.5 rounded-full text-xs font-medium border transition ' + (isSelected ? 'bg-pine text-white border-pine' : 'bg-white text-ink/60 border-ink/15 hover:border-pine hover:text-pine');
chip.textContent = i18nT(cat);
chip.addEventListener('click', () => {
if (pendingRecipeCategories.includes(cat)) pendingRecipeCategories = pendingRecipeCategories.filter(c => c !== cat);
else pendingRecipeCategories.push(cat);
renderRecipeCategoriesPicker();
});
wrap.appendChild(chip);
});
}
function openRecipeModal(existingId = null) {
const pdfInfo = document.getElementById('recipePdfInfo');
if (pdfInfo) pdfInfo.classList.add('hidden');
recipeAiLoadStatus();
editingRecipeId = existingId;
const r = existingId ? recipes.find(x => x.id === existingId) : null;
document.getElementById('recipeModalTitle').textContent = r ? tk('recipe.edit.editTitle') : tk('recipe.edit.newTitle');
document.getElementById('importText').value = '';
document.getElementById('rTitle').value = r ? r.title : '';
document.getElementById('rIngredients').value = r ? r.ingredients.join('\n') : '';
document.getElementById('rSteps').value = r ? r.steps.join('\n') : '';
setFormServings(r && r.servings ? r.servings : 2);
document.getElementById('rPrep').value = r && r.prepTime ? r.prepTime : '';
document.getElementById('rCook').value = r && r.cookTime ? r.cookTime : '';
pendingRecipeCategories = r ? [...(r.categories || (r.category ? [r.category] : []))] : [activeCategories()[0]].filter(Boolean);
renderRecipeCategoriesPicker();
pendingRecipeImage = r ? (r.image || null) : null;
pendingRecipeImageFrame = { ...RECIPE_FRAME_DEFAULT, ...((r && normRecipeImageFrame(r.imageFrame)) || {}) };
pendingRecipeImageFrameFor = pendingRecipeImage;
renderRecipeImagePreview();
pendingRecipeTools = r ? [...(r.tools || [])] : [];
renderRecipeToolsPicker();

document.getElementById('rPublic').checked = r ? !!r.public : true;

setRecipeInputMode(r ? 'structured' : 'freetext');
document.getElementById('ingredientsQuantityWarning').classList.add('hidden');
document.getElementById('rIngredients').classList.remove('border-red-500');
document.getElementById('rIngredients').classList.add('border-ink/15');
document.getElementById('recipeModal').classList.remove('hidden');
armModalSnapshot('recipeModal');
}
document.getElementById('openRecipeModalBtn').addEventListener('click', () => openRecipeModal(null));
function closeRecipeModal() { document.getElementById('recipeModal').classList.add('hidden'); }
document.getElementById('cancelRecipe').addEventListener('click', () => attemptCloseModal('recipeModal', closeRecipeModal));
wireModalOutsideClick('recipeModal', closeRecipeModal);
document.getElementById('saveRecipeBtn').addEventListener('click', async () => {


if (recipeInputMode === 'freetext' && document.getElementById('importText').value.trim()) {
if (recipeAiBusy) return;
const ok = await analyzeRecipeText();
if (!ok) return;
}
const title = document.getElementById('rTitle').value.trim() || tk('recipe.untitled');
const ingredients = document.getElementById('rIngredients').value.split('\n').map(s => s.trim()).filter(Boolean);
const steps = document.getElementById('rSteps').value.split('\n').map(s => s.trim()).filter(Boolean);
const servings = getFormServings();
const prepTime = parseInt(document.getElementById('rPrep').value, 10) || 0;
const cookTime = parseInt(document.getElementById('rCook').value, 10) || 0;
const categories = [...pendingRecipeCategories];
const isPublic = document.getElementById('rPublic').checked;
if (checkIngredientsQuantityWarning()) {
if (!confirm(tk('recipe.edit.confirmNoQty'))) return;
}


const existing = editingRecipeId ? recipes.find(x => x.id === editingRecipeId) : null;
const oldRecordId = existing ? existing.imageRecordId : null;
let image = pendingRecipeImage;
let imageRecordId = (existing && pendingRecipeImage === existing.image) ? oldRecordId : null;
if (typeof image === 'string' && image.startsWith('data:')) {
const btn = document.getElementById('saveRecipeBtn');
const btnLabel = btn.textContent;
btn.disabled = true;
btn.textContent = tk('recipe.edit.savingImage');
try {
const up = await uploadRecipeImage(image);
image = up.path;
imageRecordId = up.recordId;
} catch (err) {
console.warn('Image upload failed, storing a smaller embedded copy:', err);
try {
const blob = await compressImageDataUrl(image);
image = await new Promise(res => { const fr = new FileReader(); fr.onload = () => res(fr.result); fr.readAsDataURL(blob); });
} catch (e2) {   }
imageRecordId = null;
} finally {
btn.disabled = false;
btn.textContent = btnLabel;
}
}

if (oldRecordId && oldRecordId !== imageRecordId) deleteRecipeImageRecord(oldRecordId);

const imageFrame = image ? normRecipeImageFrame(pendingRecipeImageFrame) : null;
if (existing) {
Object.assign(existing, { title, ingredients, steps, servings, prepTime, cookTime, categories, image, imageRecordId, tools: [...pendingRecipeTools], public: isPublic });
delete existing.category;
if (imageFrame) existing.imageFrame = imageFrame;
else delete existing.imageFrame;
} else {
const fresh = { id: 'r' + Date.now(), title, ingredients, steps, servings, prepTime, cookTime, categories, image, imageRecordId, tools: [...pendingRecipeTools], createdAt: Date.now(), public: isPublic };
if (imageFrame) fresh.imageFrame = imageFrame;
recipes.unshift(fresh);
}

publicRecipesLoadedAt = 0;
saveRecipes().finally(() => { publicRecipesLoadedAt = 0; });
document.getElementById('recipeModal').classList.add('hidden');
renderRecipesForCurrentView();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipedialog');

;/* js/recipeframe.js */




const RECIPE_FRAME_DEFAULT = { x: 50, y: 50, z: 1 };
let pendingRecipeImageFrame = { ...RECIPE_FRAME_DEFAULT };
let pendingRecipeImageFrameFor = null;
function renderRecipeImagePreview() {
if (pendingRecipeImage !== pendingRecipeImageFrameFor) {
pendingRecipeImageFrame = { ...RECIPE_FRAME_DEFAULT };
pendingRecipeImageFrameFor = pendingRecipeImage;
}
const el = document.getElementById('rImagePreview');
const wrap = document.getElementById('rImageFrameWrap');
const frameImg = document.getElementById('rImageFrameImg');
if (pendingRecipeImage) {

const src = recipeImageSrc(pendingRecipeImage, false);
el.innerHTML = `<img id="rImagePreviewImg" src="${src}" class="w-full h-full object-cover" alt="" draggable="false" />`;
if (frameImg.getAttribute('src') !== src) frameImg.setAttribute('src', src);
wrap.classList.remove('hidden');
} else {
el.textContent = tk('recipe.noImage');
frameImg.removeAttribute('src');
wrap.classList.add('hidden');
}
applyRecipeFrameEditor();
}
function applyRecipeFrameEditor() {
const f = pendingRecipeImageFrame;
applyRecipeImageFrame(document.getElementById('rImageFrameImg'), f);
applyRecipeImageFrame(document.getElementById('rImagePreviewImg'), f);
document.getElementById('rImageFrameX').value = String(Math.round(f.x * 10) / 10);
document.getElementById('rImageFrameY').value = String(Math.round(f.y * 10) / 10);
document.getElementById('rImageFrameZoom').value = String(Math.round(f.z * 100));
}

function recipeFrameTravel() {
const frame = document.getElementById('rImageFrame');
const img = document.getElementById('rImageFrameImg');
const box = frame.getBoundingClientRect();
const nw = img.naturalWidth, nh = img.naturalHeight;
if (!nw || !nh || !box.width || !box.height) return null;
const cover = Math.max(box.width / nw, box.height / nh);
const z = pendingRecipeImageFrame.z;
return { x: z * nw * cover - box.width, y: z * nh * cover - box.height };
}
function panRecipeFrame(dx, dy) {
const t = recipeFrameTravel();
if (!t) return;
const f = pendingRecipeImageFrame;
if (t.x > 0.5) f.x = Math.min(100, Math.max(0, f.x - dx * 100 / t.x));
if (t.y > 0.5) f.y = Math.min(100, Math.max(0, f.y - dy * 100 / t.y));
applyRecipeFrameEditor();
}
function zoomRecipeFrame(z) {
pendingRecipeImageFrame.z = Math.min(RECIPE_FRAME_MAX_ZOOM, Math.max(1, z));
applyRecipeFrameEditor();
}
(function wireRecipeFrameEditor() {
const frame = document.getElementById('rImageFrame');
const pointers = new Map();
let pinch = null;
const dist = () => {
const p = [...pointers.values()];
return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y) || 1;
};
frame.addEventListener('pointerdown', (e) => {
if (!pendingRecipeImage || (e.pointerType === 'mouse' && e.button !== 0)) return;
e.preventDefault();
try { frame.setPointerCapture(e.pointerId); } catch (err) {   }
pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
if (pointers.size === 2) pinch = { d: dist(), z: pendingRecipeImageFrame.z };
frame.classList.add('is-dragging');
});
frame.addEventListener('pointermove', (e) => {
const prev = pointers.get(e.pointerId);
if (!prev) return;
e.preventDefault();
const now = { x: e.clientX, y: e.clientY };
pointers.set(e.pointerId, now);
if (pointers.size === 1) panRecipeFrame(now.x - prev.x, now.y - prev.y);
else if (pinch) zoomRecipeFrame(pinch.z * dist() / pinch.d);
});
const end = (e) => {
if (!pointers.has(e.pointerId)) return;
pointers.delete(e.pointerId);
if (pointers.size < 2) pinch = null;
if (!pointers.size) frame.classList.remove('is-dragging');
};
frame.addEventListener('pointerup', end);
frame.addEventListener('pointercancel', end);
frame.addEventListener('lostpointercapture', end);

frame.addEventListener('wheel', (e) => {
if (!pendingRecipeImage || !e.ctrlKey) return;
e.preventDefault();
zoomRecipeFrame(pendingRecipeImageFrame.z * Math.exp(-e.deltaY * 0.01));
}, { passive: false });
let gestureStartZ = 1;
frame.addEventListener('gesturestart', (e) => { e.preventDefault(); gestureStartZ = pendingRecipeImageFrame.z; });
frame.addEventListener('gesturechange', (e) => {
e.preventDefault();
if (pointers.size >= 2 || !pendingRecipeImage) return; 
zoomRecipeFrame(gestureStartZ * (e.scale || 1));
});
frame.addEventListener('gestureend', (e) => e.preventDefault());

frame.addEventListener('keydown', (e) => {
if (!pendingRecipeImage) return;
const step = e.shiftKey ? 40 : 10;
const map = { ArrowLeft: [step, 0], ArrowRight: [-step, 0], ArrowUp: [0, step], ArrowDown: [0, -step] };
if (map[e.key]) { e.preventDefault(); panRecipeFrame(map[e.key][0], map[e.key][1]); }
else if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomRecipeFrame(pendingRecipeImageFrame.z + 0.1); }
else if (e.key === '-') { e.preventDefault(); zoomRecipeFrame(pendingRecipeImageFrame.z - 0.1); }
});
document.getElementById('rImageFrameZoom').addEventListener('input', (e) => {
zoomRecipeFrame((parseInt(e.target.value, 10) || 100) / 100);
});
document.getElementById('rImageFrameReset').addEventListener('click', () => {
pendingRecipeImageFrame = { ...RECIPE_FRAME_DEFAULT };
applyRecipeFrameEditor();
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipeframe');

;/* js/recipeamounts.js */


function totalTime(r) { return (r.prepTime || 0) + (r.cookTime || 0); }


function formatRecipeDuration(totalMinutes) {
if (!totalMinutes) return null;
if (totalMinutes < 60) return tk('recipe.minutes', { n: totalMinutes });
const rounded = Math.round(totalMinutes / 15) * 15;
const hours = Math.floor(rounded / 60);
const mins = rounded % 60;
const timeStr = mins === 0 ? tk('recipe.hours', { n: hours }) : tk('recipe.hours', { n: hours }) + ' ' + tk('recipe.minutes', { n: mins });
return (rounded !== totalMinutes ? '~' : '') + timeStr;
}


const RECIPE_UNITS = [
{ unit: 'g', w: ['g', 'gr', 'gr.', 'gramm', 'gram', 'grams', 'gramme', 'grammes', 'gramo', 'gramos', 'grammo', 'grammi', 'grama', 'gramas', 'gramy', 'gramów',
'грамм', 'грамма', 'граммов', 'гр', 'г', 'грам', 'грами', 'gramů', 'grammaa', 'gramma', '克', 'グラム', '그램'] },
{ unit: 'kg', w: ['kg', 'kilo', 'kilos', 'kilogramm', 'kilogram', 'kilograms', 'kilogramme', 'kilogramo', 'chilo', 'chilogrammo', 'quilo', 'кг', 'килограмм', 'кілограм', 'kilogramů', 'kiloa', '公斤', '千克', 'キロ', '킬로그램', '킬로'] },
{ unit: 'mg', w: ['mg'] },
{ unit: 'ml', w: ['ml', 'mL', 'milliliter', 'millilitre', 'millilitres', 'mililitro', 'mililitros', 'millilitro', 'millilitri', 'mililitr', 'мл', 'миллилитр', 'мілілітр', 'mililitrů', 'millilitraa', '毫升', 'ミリリットル', '밀리리터', 'cc'] },
{ unit: 'l', w: ['l', 'L', 'ltr', 'liter', 'litre', 'litres', 'liters', 'litro', 'litros', 'litri', 'litr', 'litry', 'litrów', 'литр', 'литра', 'литров', 'л', 'літр', 'літра', 'litrů', 'litraa', 'litra', '升', '公升', 'リットル', '리터'] },
{ unit: 'ml', to: 10, w: ['cl', 'centiliter', 'centilitre', 'cL', 'сл'] },
{ unit: 'ml', to: 100, w: ['dl', 'dL', 'deciliter', 'decilitre', 'децилитр', 'дл'] },
{ unit: 'ml', to: 15, w: ['EL', 'Essl\u00f6ffel', 'Essl.', 'tbsp', 'tbs', 'tblsp', 'tablespoon', 'tablespoons', 'c. à s.', 'c.à.s.', 'càs', 'cuillère à soupe', 'cuillères à soupe',
'cuil. à soupe', 'cucharada', 'cucharadas', 'cda', 'cdas', 'cucchiaio', 'cucchiai', 'colher de sopa', 'colheres de sopa', 'c. de sopa', 'eetlepel', 'eetlepels', 'el',
'łyżka', 'łyżki', 'łyżek', 'ст. л.', 'ст.л.', 'ст л', 'столовая ложка', 'столовые ложки', 'столовых ложек', 'yemek kaşığı', 'yk', 'столова ложка', 'столові ложки',
'lžíce', 'lžíci', 'msk', 'matsked', 'matskedar', 'spsk', 'spiseskefuld', 'spiseskefulde', 'ss', 'spiseskje', 'spiseskjeer', 'rkl', 'ruokalusikka', 'ruokalusikallista',
'ek', 'evőkanál', 'evőkanálnyi', '大さじ', '大匙', '汤匙', '大勺', '큰술', '큰스푼', '밥숟가락'], cs: ['T', 'Tbsp', 'Tbs', 'EL', 'El'] },
{ unit: 'ml', to: 5, w: ['TL', 'Teel\u00f6ffel', 'Teel.', 'tsp', 'teaspoon', 'teaspoons', 'c. à c.', 'c.à.c.', 'càc', 'cuillère à café', 'cuillères à café', 'cuil. à café',
'cucharadita', 'cucharaditas', 'cdta', 'cdtas', 'cucchiaino', 'cucchiaini', 'colher de chá', 'colheres de chá', 'c. de chá', 'theelepel', 'theelepels', 'tl',
'łyżeczka', 'łyżeczki', 'łyżeczek', 'ч. л.', 'ч.л.', 'ч л', 'чайная ложка', 'чайные ложки', 'чайных ложек', 'çay kaşığı', 'çk', 'чайна ложка', 'чайні ложки',
'lžička', 'lžičky', 'lžiček', 'tsk', 'tesked', 'teskedar', 'teskefuld', 'teskefulde', 'ts', 'teskje', 'teskjeer', 'tl', 'teelusikka', 'teelusikallista',
'kk', 'kávéskanál', 'kávéskanálnyi', 'mk', 'mokkáskanál', '小さじ', '小匙', '茶匙', '小勺', '작은술', '작은스푼', '티스푼'], cs: ['t', 'TL', 'Tl'] },
{ unit: 'ml', to: 240, w: ['cup', 'cups', 'Tasse', 'Tassen', 'tasse', 'tasses', 'taza', 'tazas', 'tazza', 'tazze', 'xícara', 'xícaras', 'chávena', 'chávenas', 'kopje', 'kopjes',
'szklanka', 'szklanki', 'szklanek', 'стакан', 'стакана', 'стаканов', 'su bardağı', 'sb', 'склянка', 'склянки', 'hrnek', 'hrnky', 'hrnku', 'kopp', 'koppar', 'kop',
'kopper', 'kuppi', 'kupillinen', 'b\u00f6gre', 'b\u00f6gr\u00e9nyi', '杯'] },
{ unit: 'ml', to: 200, w: ['カップ', '컵'] },
{ unit: 'ml', to: 29.57, w: ['fl oz', 'fl. oz.', 'fl.oz.', 'floz', 'fluid ounce', 'fluid ounces'] },
{ unit: 'ml', to: 568, w: ['pint', 'pints', 'pt'] },
{ unit: 'g', to: 28.35, w: ['oz', 'ounce', 'ounces', 'onza', 'onzas', 'oncia', 'once', 'унция'] },
{ unit: 'g', to: 453.6, w: ['lb', 'lbs', 'pound', 'pounds', 'libra', 'libras', 'фунт'] },
{ unit: 'g', to: 1, pinch: true, w: ['Prise', 'Prisen', 'Msp', 'Msp.', 'Messerspitze', 'Messerspitzen', 'pinch', 'pinches', 'dash', 'pincée', 'pincées', 'pizca', 'pizcas',
'pizzico', 'pizzichi', 'pitada', 'pitadas', 'snufje', 'snufjes', 'mespuntje', 'szczypta', 'szczypty', 'щепотка', 'щепотки', 'щепоть', 'tutam', 'дрібка', 'дрібки',
'špetka', 'špetky', 'nypa', 'nypor', 'knivsudd', 'knivspids', 'knivspidser', 'klype', 'knivsodd', 'ripaus', 'hyppysellinen', 'csipet', 'csipetnyi', 'késhegynyi',
'ひとつまみ', '一撮', '꼬집'] },
{ unit: 'pc', w: ['St\u00fcck', 'Stk', 'Stk.', 'St.', 'piece', 'pieces', 'pc', 'pcs', 'pièce', 'pièces', 'pieza', 'piezas', 'pezzo', 'pezzi', 'peça', 'peças', 'stuk', 'stuks',
'sztuka', 'sztuki', 'sztuk', 'szt', 'szt.', 'штука', 'штуки', 'штук', 'шт', 'шт.', 'adet', 'ad.', 'kus', 'kusy', 'kusů', 'ks', 'styck', 'st', 'stk', 'stykke', 'stykker',
'kpl', 'kappale', 'kappaletta', 'db', 'darab', '個', '个', '只', '颗', '枚', '本', '개', '알'] },
{ unit: 'pc', w: ['Dose', 'Dosen', 'can', 'cans', 'tin', 'tins', 'boîte', 'boîtes', 'lata', 'latas', 'lattina', 'barattolo', 'blik', 'blikken', 'puszka', 'puszki',
'банка', 'банки', 'kutu', 'konserve', 'plechovka', 'plechovky', 'burk', 'burkar', 'd\u00e5se', 'd\u00e5ser', 'boks', 'bokser', 't\u00f6lkki', 'purkki', 'doboz', 'konzerv', '罐', '缶', '캔'] },
{ unit: 'pc', w: ['Pck', 'Pck.', 'Pkg', 'P\u00e4ckchen', 'Packung', 'Packungen', 'Beutel', 'pack', 'packs', 'packet', 'packets', 'package', 'sachet', 'sachets', 'paquet',
'paquets', 'sobre', 'sobres', 'paquete', 'paquetes', 'bustina', 'bustine', 'confezione', 'pacote', 'pacotes', 'saqueta', 'zakje', 'zakjes', 'pak', 'pakje', 'opakowanie',
'torebka', 'paczka', 'пакет', 'пакетик', 'пакета', 'упаковка', 'paket', 'пакетика', 'balení', 's\u00e1\u010dek', 's\u00e1\u010dky', 'bal\u00ed\u010dek', 'f\u00f6rpackning', 'p\u00e5se', 'pakke', 'pakker',
'brev', 'pose', 'pakkaus', 'pussi', 'pussia', 'csomag', 'tasak', '袋', '包', 'パック', '봉지', '팩'] },
{ unit: 'pc', w: ['Bund', 'bunch', 'bunches', 'botte', 'bottes', 'manojo', 'manojos', 'mazzo', 'mazzetto', 'maço', 'maços', 'bos', 'bosje', 'pęczek', 'pęczki', 'пучок',
'пучка', 'demet', 'svazek', 'svazky', 'knippe', 'bundt', 'bunt', 'nippu', 'csokor', '把', '束', '단'] },
{ unit: 'pc', w: ['Zehe', 'Zehen', 'clove', 'cloves', 'gousse', 'gousses', 'diente', 'dientes', 'spicchio', 'spicchi', 'dente', 'dentes', 'teen', 'teentje', 'teentjes',
'z\u0105bek', 'z\u0105bki', 'z\u0105bk\u00f3w', 'зубчик', 'зубчика', 'зубчиков', 'di\u015f', 'зубчики', 'strou\u017eek', 'strou\u017eky', 'klyfta', 'klyftor', 'fed', 'b\u00e5t', 'fedd', 'kynsi', 'kyntt\u00e4',
'gerezd', 'gerezdet', '瓣', '片', '쪽'] },
{ unit: 'pc', w: ['Scheibe', 'Scheiben', 'slice', 'slices', 'tranche', 'tranches', 'rebanada', 'rebanadas', 'loncha', 'lonchas', 'fetta', 'fette', 'fatia', 'fatias',
'plak', 'plakje', 'plakjes', 'plaster', 'plastry', 'plasterek', 'plasterki', 'ломтик', 'ломтика', 'ломтиков', 'dilim', 'скибка', 'скибки', 'plátek', 'plátky',
'skiva', 'skivor', 'skive', 'skiver', 'viipale', 'viipaletta', 'szelet', '장'] },
{ unit: 'pc', w: ['Stange', 'Stangen', 'St\u00e4ngel', 'Stiel', 'Stiele', 'Zweig', 'Zweige', 'stalk', 'stalks', 'stick', 'sticks', 'sprig', 'sprigs', 'branche', 'branches',
'brin', 'brins', 'rama', 'ramas', 'ramita', 'ramitas', 'tallo', 'tallos', 'gambo', 'gambi', 'rametto', 'rametti', 'talo', 'talos', 'raminho', 'stengel', 'stengels',
'takje', 'takjes', 'łodyga', 'łodygi', 'gałązka', 'gałązki', 'стебель', 'стебля', 'веточка', 'веточки', 'sap', 'dal', 'стебло', 'гілочка', 'stonek', 'snítka',
'sn\u00edtky', 'stj\u00e4lk', 'stj\u00e4lkar', 'kvist', 'kvistar', 'stilk', 'stilke', 'kvister', 'varsi', 'vartta', 'oksa', 'oksaa', 'sz\u00e1r', '\u00e1gacska', '根', '대', '줄기'] },
{ unit: 'pc', w: ['Handvoll', 'handful', 'handfuls', 'poignée', 'poignées', 'puñado', 'puñados', 'manciata', 'manciate', 'punhado', 'punhados', 'handvol', 'garść',
'gar\u015bcie', 'горсть', 'горсти', 'avu\u00e7', 'жменя', 'жмені', 'hrst', 'hrsti', 'n\u00e4ve', 'n\u00e4var', 'h\u00e5ndfuld', 'neve', 'kourallinen', 'kourallista', 'mar\u00e9k', 'mar\u00e9knyi', '一握り', '줌'] },
{ unit: 'pc', w: ['Glas', 'Gl\u00e4ser', 'Becher', 'Flasche', 'Flaschen', 'Tropfen', 'Schuss', 'Spritzer', 'W\u00fcrfel', 'Blatt', 'Bl\u00e4tter', 'Kopf', 'K\u00f6pfe', 'Knolle', 'Knollen',
'T\u00fcte', 'T\u00fcten', 'jar', 'jars', 'bottle', 'bottles', 'drop', 'drops', 'leaf', 'leaves', 'head', 'heads', 'cube', 'cubes', 'pot', 'bocal', 'bouteille', 'goutte', 'gouttes',
'feuille', 'feuilles', 'tête', 'cube', 'frasco', 'botella', 'gota', 'gotas', 'hoja', 'hojas', 'cabeza', 'vasetto', 'bottiglia', 'goccia', 'gocce', 'foglia', 'foglie',
'testa', 'cespo', 'frasco', 'garrafa', 'folha', 'folhas', 'cabeça', 'pot', 'potje', 'fles', 'druppel', 'druppels', 'blad', 'blaadjes', 'krop', 'słoik', 'butelka',
'kropla', 'krople', 'liść', 'liście', 'główka', 'kostka', 'банка', 'бутылка', 'капля', 'капли', 'лист', 'листа', 'листья', 'кочан', 'головка', 'кубик', 'kavanoz',
'\u015fi\u015fe', 'damla', 'yaprak', 'ba\u015f', 'k\u00fcp', 'пляшка', 'крапля', 'краплі', 'листок', 'головка', 'kub\u00edk', 'sklenice', 'l\u00e1hev', 'kapka', 'kapky', 'list', 'listy', 'hl\u00e1vka',
'burk', 'flaska', 'droppe', 'droppar', 'blad', 'huvud', 'glas', 'flaske', 'dråbe', 'dråber', 'hoved', 'flaske', 'dråpe', 'dråper', 'hode', 'lasi', 'pullo', 'tippa',
'tippaa', 'lehti', 'lehte\u00e4', 'ker\u00e4', '\u00fcveg', 'csepp', 'lev\u00e9l', 'fej', 'kocka', '瓶', '滴', '叶', '頭', '玉', '병', '방울', '잎', '포기'] },
];

let recipeUnitIdx = null;
const RECIPE_CJK = /[぀-ヿ㐀-鿿가-힯]/;
function recipeUnitIndex() {
if (recipeUnitIdx) return recipeUnitIdx;
const rows = [];
RECIPE_UNITS.forEach(u => {
(u.w || []).forEach(w => rows.push({ w, low: w.toLowerCase(), u, cs: false }));
(u.cs || []).forEach(w => rows.push({ w, low: w, u, cs: true }));
});
rows.sort((a, b) => b.w.length - a.w.length);
recipeUnitIdx = rows;
return rows;
}



let recipeUnitPosIdx = null;
function recipeUnitPosIndex() {
if (recipeUnitPosIdx) return recipeUnitPosIdx;
const first = new Map(), last = new Map();
const add = (map, key, r) => { let arr = map.get(key); if (!arr) { arr = []; map.set(key, arr); } arr.push(r); };
recipeUnitIndex().forEach((r, i) => {
r.idx = i;
const k1 = r.cs ? r.w.charAt(0) : r.low.charAt(0);
const k2 = r.cs ? r.w.charAt(r.w.length - 1) : r.low.charAt(r.low.length - 1);
add(first, k1, r);
add(last, k2, r);
});
recipeUnitPosIdx = { first, last };
return recipeUnitPosIdx;
}


function recipeUnitCandidates(idx, side, low, s) {
const map = idx[side];
const k1 = side === 'first' ? low.charAt(0) : low.charAt(low.length - 1);
const k2 = side === 'first' ? s.charAt(0) : s.charAt(s.length - 1);
const a = map.get(k1) || [];
if (k2 === k1) return a;
const b = map.get(k2) || [];
if (!a.length) return b;
if (!b.length) return a;
const out = [];
let i = 0, j = 0;
while (i < a.length && j < b.length) out.push(a[i].idx < b[j].idx ? a[i++] : b[j++]);
while (i < a.length) out.push(a[i++]);
while (j < b.length) out.push(b[j++]);
return out;
}


function recipeUnitAt(rest) {
const s = String(rest || '');
if (!s) return null;
const low = s.toLowerCase();
for (const r of recipeUnitCandidates(recipeUnitPosIndex(), 'first', low, s)) {
if (r.cs ? !s.startsWith(r.w) : !low.startsWith(r.low)) continue;
const next = s.charAt(r.w.length);
if (next && !RECIPE_CJK.test(r.w) && !/[\s.,;:()/]/.test(next)) continue;
let len = r.w.length;
if (s.charAt(len) === '.' && !r.w.endsWith('.')) len++;
len += (/^\s*/.exec(s.slice(len)) || [''])[0].length;
return { text: s.slice(0, r.w.length), unit: r.u.unit, to: r.u.to || 0, pinch: !!r.u.pinch, len };
}
return null;
}

function recipeUnitAtEnd(text) {
const s = String(text || '');
const low = s.toLowerCase();
for (const r of recipeUnitCandidates(recipeUnitPosIndex(), 'last', low, s)) {
if (r.cs ? !s.endsWith(r.w) : !low.endsWith(r.low)) continue;
const i = s.length - r.w.length;
const prev = s.charAt(i - 1);
if (i <= 0 || (!RECIPE_CJK.test(r.w) && !/\s/.test(prev))) continue;
return { text: s.slice(i), unit: r.u.unit, to: r.u.to || 0, pinch: !!r.u.pinch, index: i };
}
return null;
}

const RECIPE_UNIT_OF = /^(?:(?:of|de|di|del|della|dello|da|do|van|av|af|ze|z)\s+|d['’]\s*|l['’]\s*)/i;


function applyUnitConversion(min, max, rest) {
const u = recipeUnitAt(rest);
if (!u || !u.to) return { min, max, rest };
const name = rest.slice(u.len).replace(RECIPE_UNIT_OF, '');
return { min: min * u.to, max: max * u.to, rest: u.unit + ' ' + name };
}







const RECIPE_OR = /^(?:oder|or|ou|o|of|lub|albo|или|veya|ya da|або|nebo|eller|tai|vagy|或|または|또는)\s+/i;
const RECIPE_RANGE = '(?:-|~|〜|～|bis|to|à|a|tot|till|til|do|до|ile|až)';
const RECIPE_ARTICLE = '(?:eine|ein|einer|a|an|one|une|un|una|uma|um|een|ett|en|et|egy|bir|jedna|jeden|одна|одну|одна)';
let recipePinchRe = null;
function recipePinchPattern() {
if (recipePinchRe) return recipePinchRe;
const words = recipeUnitIndex().filter(r => r.u.pinch).map(r => r.w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&'));
recipePinchRe = new RegExp(`^(?:(\\d+)\\s+)?(?:${RECIPE_ARTICLE}\\s+)?(${words.join('|')})(?![\\p{L}])\\.?\\s*(?:(?:of|de|d'|di|van|av|af)\\s+)?(.*)$`, 'iu');
return recipePinchRe;
}
function parseLeadingQuantityUncached(rawLine) {


let line = String(rawLine || '').replace(RECIPE_OR, '');



line = line.replace(/[‒–—−]/g, '-');

line = line.replace(/[０-９]/g, d => String.fromCharCode(d.charCodeAt(0) - 0xfee0)).replace(/[．]/g, '.').replace(/[／]/g, '/');



const UNICODE_FRACTIONS = { '¼': 0.25, '½': 0.5, '¾': 0.75, '⅓': 1/3, '⅔': 2/3, '⅕': 0.2, '⅖': 0.4, '⅗': 0.6, '⅘': 0.8, '⅙': 1/6, '⅚': 5/6, '⅛': 0.125, '⅜': 0.375, '⅝': 0.625, '⅞': 0.875 };
line = line.replace(/(\d+)?\s?([¼½¾⅓⅔⅕⅖⅗⅘⅙⅚⅛⅜⅝⅞])/g, (match, whole, frac) => {
const value = (whole ? parseInt(whole, 10) : 0) + UNICODE_FRACTIONS[frac];
return String(Math.round(value * 1000) / 1000);
});
const num = s => parseFloat(String(s).replace(',', '.'));
const done = (min, max, rest, pre, post) => ({ ...applyUnitConversion(min, max, rest.trim()), pre, post, omin: min, omax: max });
let m;

m = line.match(recipePinchPattern());
if (m) {
const count = m[1] ? parseInt(m[1], 10) : 1;
return { min: count, max: count, rest: 'g ' + m[3] };
}

m = line.match(new RegExp(`^(\\d+(?:[.,]\\d+)?)\\s*${RECIPE_RANGE}\\s*(\\d+(?:[.,]\\d+)?)(\\s*)(.*)$`, 'i'));
if (m) {
let min = num(m[1]), max = num(m[2]);
if (!isNaN(min) && !isNaN(max)) {
if (min > max) { const t = min; min = max; max = t; } 
return done(min, max, m[4], '', m[3] + m[4]);
}
}

m = line.match(/^(\d+)\s+(\d+)\/(\d+)(\s*)(.*)$/);
if (m && parseInt(m[3], 10)) {
const value = parseInt(m[1], 10) + parseInt(m[2], 10) / parseInt(m[3], 10);
return done(value, value, m[5], '', m[4] + m[5]);
}

m = line.match(/^(\d+)\/(\d+)(\s*)(.*)$/);
if (m && parseInt(m[2], 10)) {
const value = parseInt(m[1], 10) / parseInt(m[2], 10);
return done(value, value, m[4], '', m[3] + m[4]);
}

m = line.match(/^(\d+(?:[.,]\d+)?)(\s*)(.*)$/);
if (m) {
const value = num(m[1]);
if (!isNaN(value)) return done(value, value, m[3], '', m[2] + m[3]);
}

m = line.match(new RegExp(`^(.*?\\S)([\\s:：]*)(\\d+(?:[.,]\\d+)?(?:\\/\\d+)?)(?:\\s*${RECIPE_RANGE}\\s*(\\d+(?:[.,]\\d+)?))?(\\s*)([^\\d]*?)\\s*$`, 'iu'));
if (m && /\p{L}/u.test(m[1])) {
const cjk = RECIPE_CJK.test(line);
const after = m[6] ? recipeUnitAt(m[6]) : null;
const afterOk = !m[6] || (after && after.len >= m[6].trim().length);
const before = !m[2] || cjk ? recipeUnitAtEnd(m[1]) : null;
if (afterOk && (after || before || (cjk && !m[6]))) {
const frac = /^(\d+)\/(\d+)$/.exec(m[3]);
let min = frac ? parseInt(frac[1], 10) / (parseInt(frac[2], 10) || 1) : num(m[3]);
let max = m[4] ? num(m[4]) : min;
if (min > max) { const t = min; min = max; max = t; }
if (!isNaN(min) && !isNaN(max)) {
const name = (before ? m[1].slice(0, before.index) : m[1]).trim();
const unitText = before ? before.text : (after ? after.text : '');
return done(min, max, (unitText ? unitText + ' ' : '') + name, m[1] + m[2], m[5] + m[6]);
}
}
}
return null;
}

const parseLeadingQtyCache = new Map();
function parseLeadingQuantity(rawLine) {
const key = String(rawLine || '');
if (parseLeadingQtyCache.has(key)) return parseLeadingQtyCache.get(key);
const val = parseLeadingQuantityUncached(rawLine);
if (val && typeof val === 'object') Object.freeze(val);
if (parseLeadingQtyCache.size >= 4000) {
let drop = 800;
for (const k of parseLeadingQtyCache.keys()) { parseLeadingQtyCache.delete(k); if (--drop <= 0) break; }
}
parseLeadingQtyCache.set(key, val);
return val;
}
function formatScaledNumber(n) {
const oneDecimal = Math.round(n * 10) / 10;
return Number.isInteger(oneDecimal) ? String(oneDecimal) : numDec(String(oneDecimal));
}







const RECIPE_HEAD_FOR = /^(?:f\u00fcr|for|pour|para|per|voor|na|do|для|till|til|f\u00f6r|kohteeseen)\s+(?:den|die|das|der|einen|eine|ein|the|a|le|la|les|l'|l’|el|los|las|il|lo|i|gli|o|os|as|de|het|den|det)?\s*\S+(?:\s+\S+){0,3}$/i;
const RECIPE_HEAD_SUFFIX = /^\S+(?:\s+\S+){0,3}\s+(?:i\u00e7in|\u00fc\u00e7\u00fcn)$|^a\s+\S+(?:hoz|hez|h\u00f6z)$/i;
const RECIPE_HEAD_MARK = /^(?:[【\[［〔〈《「『<＜(（][^\]］】〕〉》」』>＞)）]{1,30}[\]］】〕〉》」』>＞)）]|[■□◆◇●○★☆▼▽▶▷※♦]\s*\S.{0,30})$/;
function isLikelyGroupHeader(line) {
const t = String(line || '').trim();
if (!t) return false;
if (/[:：]\s*$/.test(t) && t.split(/\s+/).length <= 6) return true;
if (RECIPE_HEAD_MARK.test(t) && !/\d/.test(t)) return true;


return (RECIPE_HEAD_FOR.test(t) || RECIPE_HEAD_SUFFIX.test(t)) && !/\d/.test(t);
}



function renderRecipeItemsHtml(items, numbered, transformLine) {
if (!items || !items.length) return `<p class="rp-empty-note">${escapeHtml(tk('recipe.noDetails'))}</p>`;
let n = 0;
return '<div class="rp-items ' + (numbered ? 'rp-items-steps' : 'rp-items-ing') + '">' + items.map(line => {
if (isLikelyGroupHeader(line)) {
return `<div class="rp-item-group">${escapeHtml(line)}</div>`;
}
n++;
const displayText = transformLine ? transformLine(line) : line;
return numbered
? `<div class="rp-step-row"><span class="rp-step-num">${n}</span><span class="rp-step-text">${escapeHtml(displayText)}</span></div>`
: `<div class="rp-ing-row"><span class="rp-ing-dot"></span><span class="rp-ing-text">${escapeHtml(displayText)}</span></div>`;
}).join('') + '</div>';
}
function scaleIngredientLine(line, factor) {
const parsed = parseLeadingQuantity(line);
if (!parsed) return line;

const keep = typeof parsed.post === 'string';
const min = (keep ? parsed.omin : parsed.min) * factor;
const max = (keep ? parsed.omax : parsed.max) * factor;
const scaledText = min === max ? formatScaledNumber(min) : `${formatScaledNumber(min)}-${formatScaledNumber(max)}`;
if (keep) return `${parsed.pre || ''}${scaledText}${parsed.post}`;
return parsed.rest ? `${scaledText} ${parsed.rest}` : scaledText;
}




function getFormServings() { return parseInt(document.getElementById('rServingsValue').textContent, 10) || 2; }
function setFormServings(n) { document.getElementById('rServingsValue').textContent = Math.max(1, n); }
document.getElementById('rServingsMinusBtn').addEventListener('click', () => setFormServings(getFormServings() - 1));
document.getElementById('rServingsPlusBtn').addEventListener('click', () => setFormServings(getFormServings() + 1));

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipeamounts');

;/* js/shopping.js */

















function normalizeForGrouping(text) {
let n = text.trim().toLowerCase();
if (n.endsWith('en') && n.length > 5) n = n.slice(0, -2);
else if (n.endsWith('n') && n.length > 4) n = n.slice(0, -1);
else if (n.endsWith('e') && n.length > 4) n = n.slice(0, -1);
return n;
}


function shoppingRelevantMeals(fromISO, toISO) {
const transferred = new Set(shoppingTransferred.map(x => String(x.id)));
return mealPlan.filter(p => p.recipeId && p.date >= fromISO && p.date <= toISO && !transferred.has(String(p.id)));
}

function shoppingTransferredMealsInRange(fromISO, toISO) {
const transferred = new Set(shoppingTransferred.map(x => String(x.id)));
return mealPlan.filter(p => p.recipeId && p.date >= fromISO && p.date <= toISO && transferred.has(String(p.id)));
}
function computeShoppingList(fromISO, toISO) {
const relevantMeals = shoppingRelevantMeals(fromISO, toISO);
const grouped = new Map(); 
const unquantified = new Map(); 
const recipeIdsUsed = new Set();



relevantMeals.forEach(p => {
const r = recipes.find(x => x.id === p.recipeId);
if (!r) return;
recipeIdsUsed.add(r.id);
const baseServings = r.servings || 2;
const plannedServings = p.servings || baseServings; 
const factor = plannedServings / baseServings;
(r.ingredients || []).forEach(line => {
if (isLikelyGroupHeader(line)) return;
const parsed = parseLeadingQuantity(line);
if (parsed) {
const key = normalizeForGrouping(parsed.rest);
const entry = grouped.get(key) || { totalMin: 0, totalMax: 0, restText: parsed.rest.trim() };
entry.totalMin += parsed.min * factor;
entry.totalMax += parsed.max * factor;
grouped.set(key, entry);
} else {
const key = line.trim().toLowerCase();
if (!unquantified.has(key)) unquantified.set(key, line.trim());
}
});
});



const routeOf = (text) => { const r = shoppingIngredientRuleFor(text); return r ? r.listId : ''; };
const quantifiedItems = [...grouped.entries()]
.map(([key, e]) => ({ key: 'q:' + key, hasQuantity: true, minValue: e.totalMin, maxValue: e.totalMax, unitName: e.restText, groupKey: key, sortKey: e.restText.toLowerCase(), route: routeOf(e.restText) }));
const unquantifiedItems = [...unquantified.entries()]
.map(([key, text]) => ({ key: 'u:' + key, hasQuantity: false, text, groupKey: text.toLowerCase(), sortKey: text.toLowerCase(), route: routeOf(text) }));
const items = [...quantifiedItems, ...unquantifiedItems].sort((a, b) => a.sortKey.localeCompare(b.sortKey, 'de'));
return { items, mealCount: relevantMeals.length, recipeCount: recipeIdsUsed.size };
}


function computeIngredientBreakdown(item, fromISO, toISO) {
const relevantMeals = shoppingRelevantMeals(fromISO, toISO);
const contributions = [];
relevantMeals.forEach(p => {
const r = recipes.find(x => x.id === p.recipeId);
if (!r) return;
const baseServings = r.servings || 2;
const plannedServings = p.servings || baseServings;
const factor = plannedServings / baseServings;
(r.ingredients || []).forEach(line => {
if (isLikelyGroupHeader(line)) return;
if (item.hasQuantity) {
const parsed = parseLeadingQuantity(line);
if (parsed && normalizeForGrouping(parsed.rest) === item.groupKey) {
contributions.push({ recipeTitle: r.title, min: parsed.min * factor, max: parsed.max * factor });
}
} else if (!parseLeadingQuantity(line) && line.trim().toLowerCase() === item.groupKey) {
contributions.push({ recipeTitle: r.title, min: null, max: null });
}
});
});
return contributions;
}
function truncateTitle(title, maxLen) {
return title.length > maxLen ? title.slice(0, maxLen - 1) + '…' : title;
}


function formatQuantityRange(min, max) {
return min === max ? formatScaledNumber(min) : `${formatScaledNumber(min)}-${formatScaledNumber(max)}`;
}






function extractUnitFromRest(rest) {

const u = typeof recipeUnitAt === 'function' ? recipeUnitAt(rest) : null;
return u ? u.text : '';
}
function showIngredientBreakdown(item, fromISO, toISO) {
const contributions = computeIngredientBreakdown(item, fromISO, toISO);
document.getElementById('ingredientBreakdownTitle').textContent = item.hasQuantity ? item.unitName : item.text;
const rowsEl = document.getElementById('ingredientBreakdownRows');
if (!contributions.length) {
rowsEl.innerHTML = '<p class="text-ink/40 italic font-sans">' + escapeHtml(tk('shop.noRecipeSource')) + '</p>';
} else if (!item.hasQuantity) {

rowsEl.innerHTML = contributions.map(c => `<div class="truncate">${escapeHtml(truncateTitle(c.recipeTitle, 26))}</div>`).join('');
} else {
const unit = extractUnitFromRest(item.unitName);
const unitSuffix = unit ? ' ' + unit : '';
const sumMin = contributions.reduce((s, c) => s + c.min, 0);
const sumMax = contributions.reduce((s, c) => s + c.max, 0);
const rowsHtml = contributions.map((c, i) => `
      <div class="flex items-baseline gap-2">
        <span class="flex-1 min-w-0 truncate">${escapeHtml(truncateTitle(c.recipeTitle, 18))}</span>
        <span class="shrink-0 text-right">${i > 0 ? '+ ' : ''}${formatQuantityRange(c.min, c.max)}${unitSuffix}</span>
      </div>
    `).join('');
rowsEl.innerHTML = rowsHtml + `
      <div class="flex items-baseline gap-2 border-t border-ink/30 mt-1 pt-1">
        <span class="flex-1 min-w-0"></span>
        <span class="shrink-0 text-right font-bold">${formatQuantityRange(sumMin, sumMax)}${unitSuffix}</span>
      </div>
    `;
}
renderIngredientCategorySelect(item);
document.getElementById('ingredientBreakdownModal').classList.remove('hidden');
}

let ingredientBreakdownName = '';
function renderIngredientCategorySelect(item) {
ingredientBreakdownName = shoppingRecipeLabelQty(item).label;
const sel = document.getElementById('ingredientCategorySelect');
fillShoppingCategorySelect(sel, shoppingAutoCategory(ingredientBreakdownName), shoppingRememberedCategory(ingredientBreakdownName));
}
document.getElementById('ingredientCategorySelect').addEventListener('change', (e) => {
if (!ingredientBreakdownName) return;
rememberShoppingCategory(ingredientBreakdownName, e.target.value);
persistState();
renderShoppingList();
});
function closeIngredientBreakdownModal() {
document.getElementById('ingredientBreakdownModal').classList.add('hidden');
}
document.getElementById('closeIngredientBreakdownBtn').addEventListener('click', closeIngredientBreakdownModal);
document.getElementById('ingredientBreakdownModal').addEventListener('click', (e) => {
if (e.target.id === 'ingredientBreakdownModal') closeIngredientBreakdownModal();
});


function attachIngredientLongPress(el, onLongPress) {
let timer = null;
let startX = 0, startY = 0, moved = false;
const HOLD_MS = 480;
const TOLERANCE = 12;
el.addEventListener('pointerdown', (e) => {
moved = false;
startX = e.clientX; startY = e.clientY;
clearTimeout(timer);
timer = setTimeout(() => { if (!moved) onLongPress(); }, HOLD_MS);
});
el.addEventListener('pointermove', (e) => {
if (Math.abs(e.clientX - startX) > TOLERANCE || Math.abs(e.clientY - startY) > TOLERANCE) {
moved = true;
clearTimeout(timer);
}
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(type => {
el.addEventListener(type, () => clearTimeout(timer));
});
}
function initShoppingListDatesIfEmpty() {
const fromEl = document.getElementById('shoppingListFrom');
const toEl = document.getElementById('shoppingListTo');
if (fromEl.value && toEl.value) return;
const { monday, sunday } = actualCurrentWeekRange();
fromEl.value = isoDate(monday);
toEl.value = isoDate(sunday);
}


let shoppingListAdjustments = new Map();
function getShoppingItemAdjustment(key) {
return shoppingListAdjustments.get(key) || { excluded: false };
}
function displayTextFor(item) {
if (!item.hasQuantity) return item.text;
return `${formatQuantityRange(item.minValue, item.maxValue)} ${item.unitName}`;
}


const SHOPPING_SEPARATOR_TEXT = '—————';
function manualItemQtyNote(it) {
return { qty: (it.qty || '').trim(), note: (it.note || '').trim() };
}


const SHOPPING_CATEGORIES = PANTRY_DEFAULT_CATEGORIES;

const SHOPPING_CATEGORY_PRIORITY = ['instant', 'nonfood', 'snacks', 'canned', 'fresh', 'dairy', 'staples', 'veg', 'fruit'];
function shoppingCategoryById(id) { id = PINN_VOCAB.value('pantryCategory', id); return SHOPPING_CATEGORIES.find(c => c.id === id) || null; }

function shoppingFoldWord(text) {
return String(text || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').normalize('NFC')
.replace(/ı/g, 'i').replace(/[’ʼ`´]/g, "'");
}

function shoppingMatchCategory(text, words, keywords) {
let best = '', bestLen = 0;
SHOPPING_CATEGORY_PRIORITY.forEach(cat => {
(keywords[cat] || []).forEach(kw => {
const whole = kw.charAt(0) === '=';
const k = whole ? kw.slice(1) : kw;
const hit = whole ? words.has(k) : text.includes(k);
if (hit && k.length > bestLen) { best = cat; bestLen = k.length; }
});
});
return best;
}

let shoppingLanguageWords = null;
function shoppingWordsOfLanguage() {
if (shoppingLanguageWords) return shoppingLanguageWords;
const out = {};
SHOPPING_CATEGORY_PRIORITY.forEach(cat => {
out[cat] = tk('shop.words.' + cat).split(',').map(w => shoppingFoldWord(w.trim())).filter(Boolean);
});
shoppingLanguageWords = out;
return out;
}
function shoppingAutoCategory(name) {
const text = String(name || '').toLowerCase().replace(/\s+/g, ' ').trim();
if (!text) return 'other';
const split = t => new Set(t.split(/[^\p{L}\p{M}\p{N}]+/u).filter(Boolean));
const folded = shoppingFoldWord(text);
return shoppingMatchCategory(folded, split(folded), shoppingWordsOfLanguage()) || 'other';
}
function shoppingRememberedCategory(name) {
const h = shoppingHistory.find(x => x.id === shoppingHistoryKey(name || ''));
const cat = h && h.cat ? shoppingCategoryById(h.cat) : null;
return cat ? cat.id : '';
}

function shoppingRecipeCategory(item) {
const name = shoppingRecipeLabelQty(item).label;
return shoppingRememberedCategory(name) || shoppingAutoCategory(name);
}

function shoppingItemCategory(it) {
if (it && it.cat) { const own = shoppingCategoryById(it.cat); if (own) return own.id; }
const p = it && it.pantryId && typeof pantryItems !== 'undefined' ? pantryItems.find(x => x.id === it.pantryId) : null;
const fromPantry = p && p.category ? shoppingCategoryById(p.category) : null;
if (fromPantry) return fromPantry.id;
return shoppingAutoCategory(it ? it.name : '');
}

function shoppingListCategoryOrder(listId) {
const list = listId ? getShoppingList(listId) : null;
return list && Array.isArray(list.catOrder) ? list.catOrder.filter(x => typeof x === 'string' && x) : [];
}


function shoppingCategoriesOrdered(listId, own) {
const ids = SHOPPING_CATEGORIES.map(c => c.id);
const shop = Array.isArray(own) && own.length ? own : shoppingListCategoryOrder(listId);
const order = (shop.length ? shop : shoppingCategoryOrder || []).map(id => PINN_VOCAB.value('pantryCategory', id)).filter((id, i, arr) => ids.includes(id) && arr.indexOf(id) === i);
ids.forEach(id => { if (!order.includes(id)) order.push(id); });
return order.map(shoppingCategoryById);
}





function shoppingQtyStepSize(unitText, value) {
const unit = String(unitText || '').trim().toLowerCase();
const v = Number(value);
if (/^(g|gr|gramm|ml)\b/.test(unit)) return !isFinite(v) || v >= 100 ? 50 : v >= 20 ? 10 : 5;
if (/^(kg|l|liter)\b/.test(unit)) return !isFinite(v) || v >= 1 ? 0.5 : 0.25;
return 1;
}
function shoppingStepValue(value, unitText, direction) {
const v = Number(value) || 0;
const step = direction > 0 ? shoppingQtyStepSize(unitText, v) : shoppingQtyStepSize(unitText, v - 1e-9);
const next = Math.round((direction > 0 ? v + step : v - step) * 100) / 100;
return next > 0 ? next : v;
}
function shoppingStepQtyText(raw, direction) {
raw = String(raw || '').trim();
const m = raw.match(/^(\d+(?:[.,]\d+)?)\s*(.*)$/);
const value = m ? parseFloat(m[1].replace(',', '.')) : (raw ? 0 : 1);
const rest = m ? m[2].trim() : raw;
const next = value > 0 ? shoppingStepValue(value, rest, direction) : (direction > 0 ? shoppingQtyStepSize(rest, 0) : shoppingQtyStepSize(rest, 0));
const numText = numDec(String(next));
return rest ? `${numText} ${rest}` : numText;
}

function shoppingRecipeLabelQty(item) {
if (!item.hasQuantity) return { label: item.text, qtyText: '', unit: '' };
const unit = extractUnitFromRest(item.unitName);
const label = unit ? item.unitName.slice(unit.length).trim() : item.unitName;
const delta = Number(getShoppingItemAdjustment(item.key).delta) || 0;
let min = item.minValue, max = item.maxValue;
if (delta) {

let v = min;
for (let i = 0; i < Math.min(Math.abs(delta), 200); i++) v = shoppingStepValue(v, unit, delta > 0 ? 1 : -1);
const d = v - min;
min = Math.round((min + d) * 100) / 100;
max = Math.round((max + d) * 100) / 100;
}
return { label, qtyText: formatQuantityRange(min, max) + (unit ? ' ' + unit : ''), unit };
}


const SHOPPING_MEAL_LIST_ID = 'meal_planning'; 


const SHOPPING_STORES = [
{ key: 'sam', name: '山姆会员店', abbr: '山姆', color: '#005A8D' },
{ key: 'hema', name: '盒马鲜生', abbr: '盒马', color: '#00A0E9' },
{ key: 'yonghui', name: '永辉超市', abbr: '永辉', color: '#C8161D' },
{ key: 'rtmart', name: '大润发', abbr: '大润发', color: '#F26522' },
{ key: 'walmart', name: '沃尔玛', abbr: '沃尔玛', color: '#0071CE' },
{ key: 'costco', name: '开市客', abbr: '开市客', color: '#E31837' },
{ key: 'suguo', name: '苏果超市', abbr: '苏果', color: '#00843D' },
{ key: 'fruits', name: '水果店', abbr: '水果', color: '#E67E22' },
{ key: 'lawson', name: '罗森', abbr: '罗森', color: '#0067B1' },
{ key: 'familymart', name: '全家', abbr: '全家', color: '#009944' },
{ key: 'jd', name: '京东超市', abbr: '京东', color: '#E1251B' },
{ key: 'tmall', name: '天猫超市', abbr: '天猫', color: '#FF5000' },
{ key: 'meituan', name: '美团闪购', abbr: '美团', color: '#D99A00' },
{ key: 'dingdong', name: '叮咚买菜', abbr: '叮咚', color: '#00B578' },
{ key: 'pdd', name: '拼多多', abbr: '拼多多', color: '#E02E24' },
{ key: 'watsons', name: '屈臣氏', abbr: '屈臣氏', color: '#00A89D' },
{ key: 'miniso', name: '名创优品', abbr: '名创', color: '#C7000B' },
{ key: 'ikea', name: '宜家', abbr: '宜家', color: '#0058A3' },
{ key: 'hardware', name: '五金建材', abbr: '五金', color: '#B86B1B' },
{ key: 'pharmacy', tk: 'shop.store.pharmacy', name: 'Pharmacy', emoji: '💊', color: '#D6001C' },
{ key: 'bakery', tk: 'shop.store.bakery', name: 'Bakery', emoji: '🥖', color: '#B9842E' },
{ key: 'butcher', tk: 'shop.store.butcher', name: 'Butcher', emoji: '🥩', color: '#A33B3B' },
{ key: 'market', tk: 'shop.store.market', name: 'Market', emoji: '🧺', color: '#4E7A3A' },
{ key: 'drinks_market', tk: 'shop.store.drinks', name: 'Drinks', emoji: '🍺', color: '#C98A1A' },
{ key: 'custom', tk: 'shop.store.own', name: 'Own shop', emoji: '🏪', color: '#00374A', custom: true },
];

const DEFAULT_SHOPPING_STORE_KEY = 'sam';


const SHOPPING_STORES_LEGACY = [
{ key: 'rewe', name: 'REWE', domain: 'rewe.de', color: '#CC071E' },
{ key: 'edeka', name: 'EDEKA', domain: 'edeka.de', color: '#1A4A9C' },
{ key: 'aldisued', name: 'ALDI Sued', domain: 'aldi-sued.de', color: '#00005F' },
{ key: 'aldinord', name: 'ALDI Nord', domain: 'aldi-nord.de', color: '#00A5E6' },
{ key: 'lidl', name: 'Lidl', domain: 'lidl.de', color: '#0050AA' },
{ key: 'kaufland', name: 'Kaufland', domain: 'kaufland.de', color: '#E10915' },
{ key: 'netto', name: 'Netto', domain: 'netto-online.de', color: '#E8B800' },
{ key: 'penny', name: 'PENNY', domain: 'penny.de', color: '#CD1414' },
{ key: 'tegut', name: 'tegut', domain: 'tegut.com', color: '#E30613' },
{ key: 'globus', name: 'Globus', domain: 'globus.de', color: '#00843D' },
{ key: 'norma', name: 'NORMA', domain: 'norma-online.de', color: '#D5001C' },
{ key: 'dm', name: 'dm', domain: 'dm.de', color: '#1F3F8A' },
{ key: 'rossmann', name: 'Rossmann', domain: 'rossmann.de', color: '#C3002F' },
{ key: 'mueller', name: 'Mueller', domain: 'mueller.de', color: '#F39200' },
{ key: 'metro', name: 'METRO', domain: 'metro.de', color: '#003D7C' },
{ key: 'obi', name: 'OBI', domain: 'obi.de', color: '#FF7E21' },
{ key: 'hornbach', name: 'Hornbach', domain: 'hornbach.de', color: '#F7931E' },
{ key: 'bauhaus', name: 'BAUHAUS', domain: 'bauhaus.info', color: '#D6001C' },
];
let currentShoppingListId = null; 



let currentShoppingPlanTaskId = null;

let shoppingBackToPlanTaskId = null;
function shoppingCombinedListIds() {
if (!currentShoppingPlanTaskId) return [];
const plan = shoppingPlans.find(p => p.id === currentShoppingPlanTaskId);
return plan ? plan.listIds.filter(id => getShoppingList(id)) : [];
}

function activeShoppingListId() {
return currentShoppingListId || shoppingCombinedListIds()[0] || SHOPPING_MEAL_LIST_ID;
}
function shoppingStoreByKey(key) { key = PINN_VOCAB.value('store', key); return SHOPPING_STORES.find(st => st.key === key) || SHOPPING_STORES_LEGACY.find(st => st.key === key) || null; }

function shoppingStoreName(st) { return st ? (st.tk ? tk(st.tk) : st.name) : ''; }
function mealShoppingList() { return { id: SHOPPING_MEAL_LIST_ID, name: tk('shop.mealPlan'), builtIn: true }; }


function allShoppingLists() {
const lists = [mealShoppingList(), ...shoppingLists];
if (!shoppingListOrder.length) return lists;
const pos = new Map(shoppingListOrder.map((id, i) => [id, i]));
return lists
.map((l, i) => ({ l, key: pos.has(l.id) ? pos.get(l.id) : 100000 + i }))
.sort((a, b) => a.key - b.key)
.map(x => x.l);
}
function getShoppingList(id) { return allShoppingLists().find(l => l.id === id) || null; }


const SHOPPING_MEAL_MODES = [
{ key: 'manual', icon: '✋', get label() { return tk('shop.mode.manual'); }, get desc() { return tk('shop.mode.manualDesc'); } },
{ key: 'mirror', icon: '🔗', get label() { return tk('shop.mode.mirror'); }, get desc() { return tk('shop.mode.mirrorDesc'); } },
{ key: 'direct', icon: '➜', get label() { return tk('shop.mode.direct'); }, get desc() { return tk('shop.mode.directDesc'); } },
];
function normalizeShoppingMealTarget(raw) {
const t = raw && typeof raw === 'object' ? raw : {};
return {
listId: typeof t.listId === 'string' ? t.listId : '',
mode: ['manual', 'mirror', 'direct'].includes(t.mode) ? t.mode : 'mirror',
};
}
function shoppingMainShopId() {
const id = shoppingMealTarget && shoppingMealTarget.listId;
return id && shoppingLists.some(l => l.id === id) ? id : '';
}

function shoppingMealMode() {
if (!shoppingMainShopId()) return 'off';
return shoppingMealTarget.mode;
}
function shoppingMealModeInfo(mode) { return SHOPPING_MEAL_MODES.find(m => m.key === mode) || null; }

function listShowsRecipes(listId) {
const mode = shoppingMealMode();
if (listId === SHOPPING_MEAL_LIST_ID) return mode !== 'direct';
return (mode === 'mirror' || mode === 'direct') && listId === shoppingMainShopId();
}

function shoppingMealListHidden() {
return shoppingMealMode() === 'direct' && !shoppingItemsOfList(SHOPPING_MEAL_LIST_ID).length;
}


const SHOPPING_RULE_PRESETS = {
butcher: {
get name() { return tk('shop.rule.meatName'); }, icon: '🥩',
keywords: ['猪肉', '五花肉', '里脊', '排骨', '肉馅', '肉末', '牛肉', '牛腩', '牛腱', '肥牛', '牛排', '羊肉', '羊排', '肥羊', '鸡肉', '鸡腿', '鸡翅', '鸡胸', '鸭肉', '鸭腿', '火腿', '香肠', '腊肠', '腊肉', '培根', '猪肝', '猪蹄', '虾仁'],
exclude: ['豆腐', '豆干', '素鸡', '素肉', '面筋', '鸡蛋', '鸭蛋', '酱油', '蚝油', '豆豉'],
},
};


const SHOPPING_RULE_LEGACY_BUTCHER = {
keywords: ['mince', 'ground beef', 'ground pork', 'beef', 'veal', 'pork', 'lamb', 'chicken', 'hen', 'turkey', 'duck', 'goose', 'bacon', 'ham', 'sausage', 'salami', 'chorizo', 'steak', 'cutlet', 'goulash', 'roast', 'fillet', 'loin', 'rump'],
exclude: ['broth', 'stock', 'bouillon', 'soy', 'vegan', 'vegetarian', 'veggie', 'tofu', 'seitan', 'sauce', 'seasoning', 'eggs', 'trail mix'],
};
function splitRuleWords(v) {
const arr = Array.isArray(v) ? v : String(v || '').split(/[,;\n]+/);
return [...new Set(arr.map(w => String(w || '').trim().toLowerCase()).filter(Boolean))];
}
function normalizeShoppingIngredientRules(raw) {
if (!Array.isArray(raw)) return [];
return raw.filter(r => r && r.id).map(r => {
const preset = r.preset || '';
const legacy = preset === 'butcher' ? SHOPPING_RULE_LEGACY_BUTCHER : null;
const clean = (words, old) => legacy ? words.filter(w => !old.includes(w)) : words;
return {
id: String(r.id),
preset,
name: String(r.name || tk('shop.rule.name')),
icon: String(r.icon || '🏷️'),
listId: typeof r.listId === 'string' ? r.listId : '',
keywords: clean(splitRuleWords(r.keywords), legacy ? legacy.keywords : []),
exclude: clean(splitRuleWords(r.exclude), legacy ? legacy.exclude : []),
active: r.active !== false,
};
});
}
function shoppingActiveRules() {
return shoppingIngredientRules.filter(r => r.active && r.listId && shoppingLists.some(l => l.id === r.listId) && r.keywords.length);
}

function shoppingIngredientRuleFor(text) {
const t = String(text || '').toLowerCase();
for (const r of shoppingActiveRules()) {
if (r.exclude.some(w => t.includes(w))) continue;
if (r.keywords.some(w => t.includes(w))) return r;
}
return null;
}
function shoppingRuleListIds() { return new Set(shoppingActiveRules().map(r => r.listId)); }

function listHasRecipeItems(listId) {
return listShowsRecipes(listId) || shoppingRuleListIds().has(listId);
}

function recipeItemVisibleOn(listId, item) {
if (listId === SHOPPING_MEAL_LIST_ID) return listShowsRecipes(listId);
if (item.route) return item.route === listId;
return listShowsRecipes(listId);
}
function recipeItemsForList(listId, items) { return (items || []).filter(i => recipeItemVisibleOn(listId, i)); }

function recipeItemHomeListId(item) {
if (item.route) return item.route;
const mode = shoppingMealMode();
return (mode === 'mirror' || mode === 'direct') ? shoppingMainShopId() : SHOPPING_MEAL_LIST_ID;
}

function renderShoppingMealModeOptions(containerId, current, onPick) {
const el = document.getElementById(containerId);
if (!el) return;
el.innerHTML = SHOPPING_MEAL_MODES.map(m => {
const active = m.key === current;
return `
      <button type="button" class="shopping-meal-mode w-full flex items-start gap-2.5 rounded-xl border px-3 py-2 text-left transition ${active ? 'border-pine bg-pine/10 ring-1 ring-pine' : 'border-ink/10 bg-white hover:border-pine/50'}" data-mode="${m.key}">
        <span class="shrink-0 w-6 text-center text-base leading-6">${m.icon}</span>
        <span class="min-w-0">
          <span class="block text-sm font-medium ${active ? 'text-pine' : ''}">${escapeHtml(i18nT(m.label))}</span>
          <span class="block text-[11px] text-ink/50 leading-snug">${escapeHtml(m.desc)}</span>
        </span>
      </button>`;
}).join('');
el.querySelectorAll('.shopping-meal-mode').forEach(btn => {
btn.addEventListener('click', () => onPick(btn.dataset.mode));
});
}


function applyShoppingMealTarget(listId, mode) {
const before = shoppingMealMode();
shoppingMealTarget = normalizeShoppingMealTarget({ listId: listId || '', mode: mode || shoppingMealTarget.mode });
const after = shoppingMealMode();
if (after === 'direct' && before !== 'direct') {
moveShoppingListContent(SHOPPING_MEAL_LIST_ID, shoppingMainShopId(), { manualOnly: true, skipPersist: true });
}
syncPantryToShopping();
persistState();
}


function itemListId(it) {
const id = it && it.listId;
if (!id || id === SHOPPING_MEAL_LIST_ID) return SHOPPING_MEAL_LIST_ID;
return shoppingLists.some(l => l.id === id) ? id : SHOPPING_MEAL_LIST_ID;
}
function shoppingItemsOfList(listId) { return shoppingItems.filter(it => itemListId(it) === listId); }
function normalizeShoppingDomain(raw) {
return String(raw || '').trim().toLowerCase()
.replace(/^[a-z]+:\/\//, '').replace(/^www\./, '').replace(/[\/?#].*$/, '').replace(/\s+/g, '');
}
function shoppingDomainFor(list) {
if (!list) return '';
if (list.domain) return normalizeShoppingDomain(list.domain);
const store = shoppingStoreByKey(list.store);
return store && store.domain ? store.domain : '';
}
function shoppingListColor(list) {
if (!list || list.id === SHOPPING_MEAL_LIST_ID) return 'var(--c-pine)';
const store = shoppingStoreByKey(list.store);
return (store && store.color) || '#00374A';
}
function shoppingListInitials(name) {
const words = String(name || '?').trim().split(/[\s\-]+/).filter(Boolean);
const letters = words.length > 1 ? words[0][0] + words[1][0] : (words[0] || '?').slice(0, 2);
return letters.toUpperCase();
}



function shoppingListLogoHtml(list, size = 44) {
const radius = Math.round(size * 0.26);
const box = `position:relative;overflow:hidden;display:grid;place-items:center;flex-shrink:0;width:${size}px;height:${size}px;border-radius:${radius}px;`;
if (!list || list.id === SHOPPING_MEAL_LIST_ID) {
return `<div style="${box}background:var(--c-pine);"><span style="font-size:${Math.round(size * 0.5)}px;line-height:1;color:#fff;">🍽️</span></div>`;
}
const store = shoppingStoreByKey(list.store);
const color = shoppingListColor(list);
const domain = shoppingDomainFor(list);
const badgeText = (store && store.abbr) ? store.abbr : shoppingListInitials(list.name);
const badgeFont = badgeText.length >= 3 ? size * 0.24 : (badgeText.length === 2 ? size * 0.32 : size * 0.44);
const fallback = (store && store.emoji && !domain)
? `<div style="${box}background:#fff;border:1px solid rgba(37,35,31,0.1);"><span style="font-size:${Math.round(size * 0.5)}px;line-height:1;color:#00374A;">${store.emoji}</span>`
: `<div style="${box}background:${color};"><span style="color:#fff;font-weight:700;font-family:Inter,system-ui,sans-serif;font-size:${Math.round(badgeFont)}px;line-height:1;">${escapeHtml(badgeText)}</span>`;
let img = '';
const imgStyle = `position:absolute;inset:0;width:100%;height:100%;object-fit:contain;background:#fff;padding:${Math.round(size * 0.1)}px;box-sizing:border-box;`;
if (list.logo) {
img = `<img src="${escapeHtml(list.logo)}" alt="" style="${imgStyle}" />`;
} else if (domain) {
const url = 'https://www.google.com/s2/favicons?sz=128&domain=' + encodeURIComponent(domain);
img = `<img src="${url}" alt="" loading="lazy" referrerpolicy="no-referrer" style="${imgStyle}" data-pinn-rm-on-error data-pinn-rm-narrow />`;
}
return fallback + img + '</div>';
}
function shoppingRangeValues() {
const from = document.getElementById('shoppingListFrom').value;
const to = document.getElementById('shoppingListTo').value;
return { from, to, valid: !!(from && to && from <= to) };
}


function recipeShoppingEntries(from, to) {
return computeShoppingList(from, to).items
.filter(item => !getShoppingItemAdjustment(item.key).excluded)
.map(item => {
if (!item.hasQuantity) return { name: item.text.trim(), qty: '', route: item.route || '' };
const { label, qtyText } = shoppingRecipeLabelQty(item);
const name = String(label || '').trim() || item.unitName.trim();
return { name, qty: qtyText, route: item.route || '' };
});
}

function collectOpenShoppingEntries(listId) {
const manual = shoppingItemsOfList(listId).filter(it => !it.done);
let recipe = [], allRecipe = [], mealIds = [];
if (listHasRecipeItems(listId)) {
const { from, to, valid } = shoppingRangeValues();
if (valid) {
allRecipe = recipeShoppingEntries(from, to);
recipe = recipeItemsForList(listId, allRecipe);
mealIds = shoppingRelevantMeals(from, to).map(p => p.id);
}
}
return { manual, recipe, allRecipe, mealIds };
}
function shoppingListSummary(listId) {
const { manual, recipe } = collectOpenShoppingEntries(listId);
const names = [...manual.map(it => it.name || ''), ...recipe.map(r => r.name)].filter(Boolean);
return { count: names.length, preview: names.slice(0, 4) };
}
 
function parseShoppingQtyParts(q) {
const m = String(q || '').trim().match(/^(\d+(?:[.,]\d+)?)(?:\s*-\s*(\d+(?:[.,]\d+)?))?\s*(.*)$/);
if (!m) return null;
const min = parseFloat(m[1].replace(',', '.'));
const max = m[2] ? parseFloat(m[2].replace(',', '.')) : min;
if (isNaN(min) || isNaN(max)) return null;
return { min, max, unit: m[3].trim() };
}


function mergeShoppingQty(a, b) {
a = String(a || '').trim(); b = String(b || '').trim();
if (!a) return b;
if (!b) return a;
const pa = parseShoppingQtyParts(a), pb = parseShoppingQtyParts(b);
if (pa && pb) {
const ua = pa.unit.toLowerCase(), ub = pb.unit.toLowerCase();
if (ua === ub || unitKey(ua) === unitKey(ub)) {
const txt = formatQuantityRange(pa.min + pb.min, pa.max + pb.max);
return pa.unit ? `${txt} ${pa.unit}` : txt;
}
const conv = { g: ['g', 1], kg: ['g', 1000], ml: ['ml', 1], l: ['ml', 1000] };
if (conv[ua] && conv[ub] && conv[ua][0] === conv[ub][0]) {
const base = conv[ua][0];
const min = pa.min * conv[ua][1] + pb.min * conv[ub][1];
const max = pa.max * conv[ua][1] + pb.max * conv[ub][1];
return `${formatQuantityRange(min, max)} ${base}`;
}
}
return `${a} + ${b}`;
}
function mergeShoppingNote(a, b) {
const parts = [a, b].map(x => String(x || '').trim()).filter(Boolean);
return [...new Set(parts)].join(', ');
}



function moveShoppingListContent(fromId, toId, opts = {}) {
if (!fromId || !toId || fromId === toId || !getShoppingList(toId)) return 0;
const collected = collectOpenShoppingEntries(fromId);

const manual = opts.manualOnly ? collected.manual.filter(it => !it.auto) : collected.manual;
const allRecipe = opts.manualOnly ? [] : collected.allRecipe;
const mealIds = opts.manualOnly ? [] : collected.mealIds;
let list = [...shoppingItems];
const sameName = (x, name) => normalizeForGrouping(x.name || '') === normalizeForGrouping(name || '');
const findTarget = (name, exceptId) => list.find(x => x.id !== exceptId && itemListId(x) === toId && !x.done && sameName(x, name));
let moved = 0;
manual.forEach(it => {
const target = findTarget(it.name, it.id);
if (target) {
list = list
.map(x => x.id === target.id ? { ...x, qty: mergeShoppingQty(x.qty, it.qty), note: mergeShoppingNote(x.note, it.note) } : x)
.filter(x => x.id !== it.id);
} else {
list = list.map(x => x.id === it.id ? { ...x, listId: toId } : x);
}
moved++;
});



allRecipe.forEach(r => {
const visibleHere = recipeItemVisibleOn(fromId, r);
const dest = (visibleHere && !(fromId === SHOPPING_MEAL_LIST_ID && r.route)) ? toId : recipeItemHomeListId(r);
const target = list.find(x => itemListId(x) === dest && !x.done && sameName(x, r.name));
if (target) {
list = list.map(x => x.id === target.id ? { ...x, qty: mergeShoppingQty(x.qty, r.qty) } : x);
} else {
list.push({ id: 'si' + Date.now() + Math.random().toString(36).slice(2, 8), name: r.name, qty: r.qty, note: '', done: false, createdAt: Date.now(), listId: dest });
}
if (dest === toId) moved++;
});
shoppingItems = list;
if (mealIds.length) {
const known = new Set(shoppingTransferred.map(x => String(x.id)));
const now = Date.now();
mealIds.forEach(id => { if (!known.has(String(id))) shoppingTransferred.push({ id, at: now }); });

const existing = new Set(mealPlan.map(p => String(p.id)));
shoppingTransferred = shoppingTransferred.filter(x => existing.has(String(x.id)));
shoppingListAdjustments = new Map();
}
if (!opts.skipPersist) persistState();
return moved;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('shopping');

;/* js/shoppinglists.js */




let shoppingFilter = '';
let shoppingFilterOpen = false;
const SHOPPING_FILTERS = ['important', 'low', 'pantry', 'meal'];
function shoppingFilterReset() { shoppingFilter = ''; shoppingFilterOpen = false; }

function shoppingItemIsLow(it) {
const p = pantryItemForShopping(it);
if (!p) return false;
return pantryIsLow(p) || !((pantryNum(p.qty) || 0) > 0);
}
function shoppingManualMatchesFilter(it, f) {
if (!f) return true;
if (f === 'important') return !!it.important;
if (f === 'low') return shoppingItemIsLow(it);
if (f === 'pantry') return !!pantryItemForShopping(it);
return false; 
}
function shoppingRecipeMatchesFilter(f) { return !f || f === 'meal'; }
 
function openShoppingList(id, opts = {}) {
if (!getShoppingList(id)) return;
if (currentShoppingListId !== id) shoppingFilterReset();
currentShoppingListId = id;
shoppingBackToPlanTaskId = opts.backToPlanTaskId || null;
currentShoppingPlanTaskId = null;
const input = document.getElementById('shoppingAddInput');
input.value = '';
hideShoppingSuggestions();
renderShoppingList();
const scroller = document.querySelector('#shoppingDetail .overflow-y-auto');
if (scroller) scroller.scrollTop = 0;
}

function openShoppingPlanView(taskId) {
shoppingFilterReset();
currentShoppingListId = null;
shoppingBackToPlanTaskId = null;
currentShoppingPlanTaskId = taskId;
const input = document.getElementById('shoppingAddInput');
input.value = '';
hideShoppingSuggestions();
renderShoppingList();
const scroller = document.querySelector('#shoppingDetail .overflow-y-auto');
if (scroller) scroller.scrollTop = 0;
}

function openShoppingForTask(taskId) {
const plan = shoppingPlanForTask(taskId);
const ids = plan ? plan.listIds.filter(id => getShoppingList(id)) : [];
if (!ids.length || !isViewAllowed('lists')) return;
setView('lists');
if (ids.length === 1) openShoppingList(ids[0]);
else openShoppingPlanView(taskId);
}
function showShoppingOverview() {

if (currentShoppingListId && shoppingBackToPlanTaskId && shoppingPlanForTask(shoppingBackToPlanTaskId)) {
openShoppingPlanView(shoppingBackToPlanTaskId);
return;
}
shoppingFilterReset();
currentShoppingListId = null;
currentShoppingPlanTaskId = null;
shoppingBackToPlanTaskId = null;
const input = document.getElementById('shoppingAddInput');
input.value = '';
input.blur();
hideShoppingSuggestions();
renderShoppingList();
}
function renderShoppingList() {
const overviewEl = document.getElementById('shoppingOverview');
const detailEl = document.getElementById('shoppingDetail');


if (currentShoppingListId || currentShoppingPlanTaskId) { listsTab = 'shopping'; listsDetailId = null; }

if (listsTab !== 'shopping' && !lsTypes().some(t => t.id === listsTab)) { listsTab = 'shopping'; listsDetailId = null; }
if (lsPendingTab && typeof paAwaiting === 'function' && !paAwaiting()) lsPendingTab = ''; 
renderListsTabs();
if (listsTab !== 'shopping') {
overviewEl.classList.add('hidden'); overviewEl.classList.remove('flex');
detailEl.classList.add('hidden'); detailEl.classList.remove('flex');
renderGenericLists();
return;
}
lsHideGenericViews();
if (currentShoppingListId && !getShoppingList(currentShoppingListId)) currentShoppingListId = null;
if (currentShoppingPlanTaskId && !shoppingCombinedListIds().length) currentShoppingPlanTaskId = null;
const inDetail = !!currentShoppingListId || !!currentShoppingPlanTaskId;
overviewEl.classList.toggle('hidden', inDetail);
overviewEl.classList.toggle('flex', !inDetail);
detailEl.classList.toggle('hidden', !inDetail);
detailEl.classList.toggle('flex', inDetail);
if (inDetail) renderShoppingDetail();
else renderShoppingOverview();
}
function renderShoppingOverview() {


if (shoppingDrag) { shoppingDragRenderPending = true; return; }
initShoppingListDatesIfEmpty();
const grid = document.getElementById('shoppingListGrid');
const mode = shoppingMealMode();
const mainShopId = shoppingMainShopId();
const mainShopList = mainShopId ? getShoppingList(mainShopId) : null;
const hideMeal = shoppingMealListHidden();
const cards = allShoppingLists().filter(list => !(hideMeal && list.id === SHOPPING_MEAL_LIST_ID)).map(list => {
const { count, preview } = shoppingListSummary(list.id);
const impCount = shoppingItemsOfList(list.id).filter(it => !it.done && it.important).length;
const color = shoppingListColor(list);
const isMain = list.id === mainShopId;
const previewHtml = preview.length
? preview.map(n => `<span class="block truncate">${escapeHtml(n)}</span>`).join('') + (count > preview.length ? `<span class="block text-ink/35">${escapeHtml(tk('shop.moreItems', { n: count - preview.length }))}</span>` : '')
: `<span class="block italic text-ink/35">${listHasRecipeItems(list.id) ? tk('shop.nothingPlanned') : tk('shop.empty')}</span>`;
let subtitle = '';
if (list.id === SHOPPING_MEAL_LIST_ID) {
if (mode === 'mirror' && mainShopList) subtitle = escapeHtml(tk('shop.mirroredTo', { name: mainShopList.name || '' }));
else if (mode === 'direct' && mainShopList) subtitle = escapeHtml(tk('shop.ownEntriesIngredientsTo', { name: mainShopList.name || '' }));
else subtitle = escapeHtml(tk('shop.recipesOwnEntries'));
} else if (isMain) {
subtitle = mode === 'mirror' ? tk('shop.mainMealMirrored')
: mode === 'direct' ? tk('shop.mainInclMeal')
: tk('shop.mainShop');
} else {
const rules = shoppingActiveRules().filter(r => r.listId === list.id);
if (rules.length) subtitle = rules.map(r => r.icon).join('') + ' ' + escapeHtml(tk('shop.rule.name')) + ' · ' + escapeHtml(rules.map(r => r.name).join(', '));
}
return `
      <button type="button" class="shopping-list-card relative text-left rounded-2xl bg-white border border-ink/10 shadow-sm hover:shadow-md hover:border-pine/40 transition p-4 pt-5 flex flex-col gap-3 min-h-[11rem] overflow-hidden select-none" data-list-id="${escapeHtml(list.id)}">
        <span class="absolute top-0 left-0 right-0 h-1.5" style="background:${color}"></span>
        <div class="flex items-start justify-between gap-2">
          ${shoppingListLogoHtml(list, 52)}
          <span class="shrink-0 flex items-center gap-1.5">
            ${impCount ? `<span class="shop-imp-badge" title="${escapeHtml(tk('shop.importantHint'))}">${wxIcon('alert', 'shop-imp-badge-i')}${impCount}</span>` : ''}
            ${count ? `<span class="min-w-[1.75rem] h-7 px-2 rounded-full bg-pine text-white text-xs font-semibold grid place-items-center">${count}</span>` : ''}
          </span>
        </div>
        <div class="min-w-0">
          <div class="font-head text-base leading-tight truncate">${escapeHtml(list.name || '')}</div>
          ${subtitle ? `<div class="text-[11px] ${isMain ? 'text-mustard' : 'text-ink/40'} truncate">${subtitle}</div>` : ''}
        </div>
        <div class="text-xs text-ink/55 leading-snug min-w-0 mt-auto">${previewHtml}</div>
      </button>
    `;
}).join('');
grid.innerHTML = cards + ('\n    <button type="button" id="shoppingNewListCard" class="rounded-2xl border-2 border-dashed border-ink/15 text-ink/40 hover:text-pine hover:border-pine transition p-4 min-h-[11rem] flex flex-col items-center justify-center gap-2 select-none">\n      <span class="text-3xl leading-none">+</span>\n      <span class="text-sm">' + tk('lists.modal.newTitle') + '</span>\n    </button>\n  ');
if (typeof kbRenderPending === 'function') kbRenderPending(); 
}

(function attachShoppingOverviewClicks() {
const grid = document.getElementById('shoppingListGrid');
if (!grid) return;
grid.addEventListener('click', e => {
if (shoppingDragSuppressClick) return;
const t = e.target;
if (!(t instanceof Element)) return;
const card = t.closest('.shopping-list-card');
if (card && grid.contains(card)) { openShoppingList(card.dataset.listId); return; }
if (t.closest('#shoppingNewListCard')) openShoppingListModal();
});
})();


const SHOPPING_DRAG_LONGPRESS_MS = 380;
const SHOPPING_DRAG_ANIM_MS = 230;
(function attachShoppingListDrag() {
const grid = document.getElementById('shoppingListGrid');
if (!grid) return;
let press = null; 
const cardsOf = () => [...grid.querySelectorAll('.shopping-list-card')];
const inRect = (x, y, r) => x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
function cancelPress() {
if (press && press.timer) clearTimeout(press.timer);
press = null;
}
function suppressNextClick() {
shoppingDragSuppressClick = true;
setTimeout(() => { shoppingDragSuppressClick = false; }, 450);
}
function startDrag(card, x, y, mode) {
if (shoppingDrag || !grid.contains(card)) return;
const rect = card.getBoundingClientRect();
const ghost = card.cloneNode(true);
ghost.removeAttribute('data-list-id');
ghost.classList.add('shopping-drag-ghost');
Object.assign(ghost.style, {
position: 'fixed', left: rect.left + 'px', top: rect.top + 'px',
width: rect.width + 'px', height: rect.height + 'px', margin: '0',
zIndex: '400', pointerEvents: 'none',
transition: `transform ${SHOPPING_DRAG_ANIM_MS}ms cubic-bezier(.2,.8,.2,1)`,
transform: 'scale(1)',
});
document.body.appendChild(ghost);
ghost.offsetWidth; 
ghost.style.transform = 'scale(1.07)';
card.classList.add('shopping-drag-slot');
grid.classList.add('shopping-reordering');
document.body.classList.add('shopping-dragging');
shoppingDrag = { card, ghost, mode, offX: x - rect.left, offY: y - rect.top, x, y, lockUntil: 0, raf: null, ending: false };
try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {   }
shoppingDrag.raf = requestAnimationFrame(autoScrollLoop);
}

function flipMove(cards, mutate) {
const first = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
mutate();
cards.forEach(c => { c.style.transition = 'none'; c.style.transform = ''; });
const last = new Map(cards.map(c => [c, c.getBoundingClientRect()]));
cards.forEach(c => {
if (c === shoppingDrag.card) return;
const a = first.get(c), b = last.get(c);
const dx = a.left - b.left, dy = a.top - b.top;
if (!dx && !dy) return;
c.style.transform = `translate(${dx}px, ${dy}px)`;
});
grid.offsetWidth;
cards.forEach(c => {
if (c === shoppingDrag.card) return;
c.style.transition = `transform ${SHOPPING_DRAG_ANIM_MS}ms cubic-bezier(.2,.8,.2,1)`;
c.style.transform = '';
});
}
function reorderAt(x, y) {
const d = shoppingDrag;
if (!d || d.ending || performance.now() < d.lockUntil) return;
const cards = cardsOf();
let target = cards.find(c => c !== d.card && inRect(x, y, c.getBoundingClientRect()));

const newCard = document.getElementById('shoppingNewListCard');
if (!target && newCard && inRect(x, y, newCard.getBoundingClientRect())) {
target = cards[cards.length - 1];
if (target === d.card) return;
}
if (!target) return;
const from = cards.indexOf(d.card), to = cards.indexOf(target);
if (from === to) return;
flipMove(cards, () => { if (to > from) target.after(d.card); else target.before(d.card); });
d.lockUntil = performance.now() + SHOPPING_DRAG_ANIM_MS * 0.7;
}
function moveDrag(x, y) {
const d = shoppingDrag;
if (!d || d.ending) return;
d.x = x; d.y = y;
d.ghost.style.left = (x - d.offX) + 'px';
d.ghost.style.top = (y - d.offY) + 'px';
reorderAt(x, y);
}

function autoScrollLoop() {
const d = shoppingDrag;
if (!d || d.ending) return;
const sc = grid.parentElement;
if (sc) {
const r = sc.getBoundingClientRect();
const edge = 70;
let v = 0;
if (d.y < r.top + edge) v = -Math.min(18, Math.ceil((r.top + edge - d.y) / 5));
else if (d.y > r.bottom - edge) v = Math.min(18, Math.ceil((d.y - (r.bottom - edge)) / 5));
if (v) {
const before = sc.scrollTop;
sc.scrollTop += v;
if (sc.scrollTop !== before) reorderAt(d.x, d.y);
}
}
d.raf = requestAnimationFrame(autoScrollLoop);
}
function endDrag() {
const d = shoppingDrag;
if (!d || d.ending) return;
d.ending = true;
cancelAnimationFrame(d.raf);
suppressNextClick();
grid.classList.remove('shopping-reordering');
document.body.classList.remove('shopping-dragging');
const r = d.card.getBoundingClientRect();
d.ghost.style.transition = `left ${SHOPPING_DRAG_ANIM_MS}ms cubic-bezier(.2,.8,.2,1), top ${SHOPPING_DRAG_ANIM_MS}ms cubic-bezier(.2,.8,.2,1), transform ${SHOPPING_DRAG_ANIM_MS}ms cubic-bezier(.2,.8,.2,1)`;
d.ghost.style.left = r.left + 'px';
d.ghost.style.top = r.top + 'px';
d.ghost.style.transform = 'scale(1)';
setTimeout(() => {
d.ghost.remove();
d.card.classList.remove('shopping-drag-slot');
cardsOf().forEach(c => { c.style.transition = ''; c.style.transform = ''; });
shoppingDrag = null;
const current = allShoppingLists().map(l => l.id);
let ids = cardsOf().map(c => c.dataset.listId).filter(Boolean);

current.forEach((id, i) => {
if (ids.includes(id)) return;
const prev = current.slice(0, i).reverse().find(x => ids.includes(x));
const pos = prev ? ids.indexOf(prev) + 1 : 0;
ids = [...ids.slice(0, pos), id, ...ids.slice(pos)];
});
if (ids.length && JSON.stringify(ids) !== JSON.stringify(current)) {
shoppingListOrder = ids;
persistState();
}
if (shoppingDragRenderPending) {
shoppingDragRenderPending = false;
if (currentView === 'lists') renderShoppingList();
}
}, SHOPPING_DRAG_ANIM_MS + 20);
}

grid.addEventListener('touchstart', (e) => {
if (shoppingDrag) return;
if (e.touches.length !== 1) { cancelPress(); return; }
const card = e.target.closest('.shopping-list-card');
if (!card || !grid.contains(card)) return;
const t = e.touches[0];
cancelPress();
const p = { card, x: t.clientX, y: t.clientY, mode: 'touch', timer: null };
p.timer = setTimeout(() => {
if (press !== p) return;
press = null;
startDrag(p.card, p.x, p.y, 'touch');
}, SHOPPING_DRAG_LONGPRESS_MS);
press = p;
}, { passive: true });
grid.addEventListener('touchmove', (e) => {
const t = e.touches[0];
if (!t) return;
if (press && press.mode === 'touch') {

if (Math.hypot(t.clientX - press.x, t.clientY - press.y) > 8) cancelPress();
return;
}
if (shoppingDrag && shoppingDrag.mode === 'touch') {
if (e.cancelable) e.preventDefault();
moveDrag(t.clientX, t.clientY);
}
}, { passive: false });
const touchFinish = (e) => {
if (press && press.mode === 'touch') cancelPress();
if (shoppingDrag && shoppingDrag.mode === 'touch') {
if (e.cancelable) e.preventDefault();
endDrag();
}
};
grid.addEventListener('touchend', touchFinish, { passive: false });
grid.addEventListener('touchcancel', touchFinish, { passive: false });

grid.addEventListener('contextmenu', (e) => {
if (press || shoppingDrag || e.target.closest('.shopping-list-card')) e.preventDefault();
});
grid.addEventListener('dragstart', (e) => e.preventDefault());

grid.addEventListener('mousedown', (e) => {
if (e.button !== 0 || shoppingDrag || (press && press.mode === 'touch')) return;
const card = e.target.closest('.shopping-list-card');
if (!card || !grid.contains(card)) return;
press = { card, x: e.clientX, y: e.clientY, mode: 'mouse', timer: null };
});
document.addEventListener('mousemove', (e) => {
if (press && press.mode === 'mouse') {
if (Math.hypot(e.clientX - press.x, e.clientY - press.y) > 6) {
const p = press;
press = null;
startDrag(p.card, p.x, p.y, 'mouse');
moveDrag(e.clientX, e.clientY);
}
return;
}
if (shoppingDrag && shoppingDrag.mode === 'mouse') {
e.preventDefault();
moveDrag(e.clientX, e.clientY);
}
});
document.addEventListener('mouseup', () => {
if (press && press.mode === 'mouse') cancelPress();
if (shoppingDrag && shoppingDrag.mode === 'mouse') endDrag();
});
})();
 


let shoppingJustToggledKey = '';
function shoppingQtyControlsHtml(kind, id, qtyText, muted, pantry = false) {
const q = qtyPretty(qtyText);

const inner = q.unit
? `<span>${escapeHtml(q.num)}</span><span class="${pantry && !q.measure ? 'sq-u-hide' : ''}"> ${escapeHtml(q.unit)}</span>`
: escapeHtml(q.num || '1');
const title = q.full ? ` title="${escapeHtml(q.full)}"` : '';
if (muted) return qtyText ? `<span class="shop-qty-val shrink-0 text-sm text-ink/30 line-through px-2"${title}>${inner}</span>` : '';
return `
        <div class="shop-qty flex items-center gap-1 pr-2 shrink-0">
          <button type="button" class="shop-qty-btn shop-qty-minus" data-kind="${kind}" data-id="${escapeHtml(id)}" data-dir="-1" aria-label="${escapeHtml(tk('shop.oneLess'))}">−</button>
          <span class="shop-qty-val text-center text-sm font-semibold ${qtyText ? '' : 'text-ink/35 font-normal'}"${title}>${inner}</span>
          <button type="button" class="shop-qty-btn shop-qty-plus" data-kind="${kind}" data-id="${escapeHtml(id)}" data-dir="1" aria-label="${escapeHtml(tk('shop.oneMore'))}">+</button>
        </div>`;
}
function shoppingManualRowHtml(it) {
const { qty, note } = manualItemQtyNote(it);
const muted = !!it.done;
const pItem = pantryItemForShopping(it);
const fresh = shoppingJustToggledKey === 'm:' + it.id;
const imp = !!it.important && !muted;
return `
    <div class="shop-row ${muted ? 'is-done' : ''} ${imp ? 'is-important' : ''} ${fresh ? 'shop-row-fresh' : ''}">
      <button type="button" class="shopping-manual-row shop-row-main flex-1 min-w-0 flex items-center gap-3 text-left select-none" data-manual-id="${escapeHtml(it.id)}">
        <span class="shop-check" aria-hidden="true">${muted ? '✓' : ''}</span>
        <span class="flex-1 min-w-0">
          <span class="flex items-center gap-1.5 min-w-0">${imp ? `<span class="shop-imp-ico" role="img" aria-label="${escapeHtml(tk('shop.filter.important'))}">${wxIcon('alert')}</span>` : ''}<span class="shop-name truncate">${escapeHtml(truncateTitle(it.name || '', 40))}</span></span>
          ${note ? `<span class="shop-note block truncate">${escapeHtml(note)}</span>` : ''}
          ${pItem ? `<span class="shop-note block truncate">🥫 <span>${escapeHtml(tk('shop.fromPantry', { stock: pantryStockText(pItem) }))}</span></span>` : ''}
        </span>
      </button>
      ${shoppingQtyControlsHtml('m', it.id, qty, muted, !!pItem)}
    </div>`;
}
function shoppingRecipeRouteTagHtml(item, muted) {
if (!item.route) return '';
const list = getShoppingList(item.route);
const rule = shoppingActiveRules().find(r => r.listId === item.route);
if (!list) return '';
return `<span class="shrink-0 max-w-[45%] truncate text-[10px] font-sans px-1.5 py-0.5 rounded-full bg-mustard/15 text-mustard ${muted ? 'opacity-40' : ''}" title="${escapeHtml(tk('shop.onListNamed', { name: list.name || '' }))}">${rule ? rule.icon : '➜'} ${escapeHtml(list.name || '')}</span>`;
}
function shoppingRecipeRowHtml(item, showRoute = false) {
const adj = getShoppingItemAdjustment(item.key);
const muted = adj.excluded;
const { label, qtyText } = shoppingRecipeLabelQty(item);
const fresh = shoppingJustToggledKey === 'r:' + item.key;
const qtyHtml = item.hasQuantity
? shoppingQtyControlsHtml('r', item.key, qtyText, muted)
: '';
return `
    <div class="shop-row ${muted ? 'is-done' : ''} ${fresh ? 'shop-row-fresh' : ''}">
      <button type="button" class="shopping-item-row shop-row-main flex-1 min-w-0 flex items-center gap-3 text-left select-none" data-item-key="${escapeHtml(item.key)}">
        <span class="shop-check" aria-hidden="true">${muted ? '✓' : ''}</span>
        <span class="flex-1 min-w-0">
          <span class="flex items-center gap-1.5 min-w-0"><span class="shop-name truncate">${escapeHtml(truncateTitle(label, 40))}</span>${showRoute ? shoppingRecipeRouteTagHtml(item, muted) : ''}</span>
          <span class="shop-note block truncate">🍽️ <span>${escapeHtml(muted ? tk('shop.stillAtHome') : tk('shop.fromMealPlan'))}</span></span>
        </span>
      </button>
      ${qtyHtml}
    </div>`;
}


function shoppingGroupedBodyHtml(manual, recipeItems, showRoute, listId) {
let openManual = manual.filter(it => !it.done);
const doneManual = manual.filter(it => it.done);

const impManual = typeof lsImpTop === 'function' && lsImpTop() ? openManual.filter(it => it.important) : [];
if (impManual.length) openManual = openManual.filter(it => !it.important);
const openRecipe = [], doneRecipe = [];
(recipeItems || []).forEach(i => (getShoppingItemAdjustment(i.key).excluded ? doneRecipe : openRecipe).push(i));
const groups = shoppingCategoriesOrdered(listId).map(c => ({
cat: c,
manual: openManual.filter(it => shoppingItemCategory(it) === c.id),
recipe: openRecipe.filter(i => shoppingRecipeCategory(i) === c.id),
})).filter(g => g.manual.length || g.recipe.length);
const impHtml = impManual.length ? `
    <div class="shop-group">
      <h3 class="shop-group-head shop-group-imp"><span class="text-sm">❗</span>${escapeHtml(tk('lists.filter.important'))}<span class="text-ink/30 normal-case tracking-normal">· ${impManual.length}</span></h3>
      <div class="flex flex-col gap-1.5">${impManual.map(shoppingManualRowHtml).join('')}</div>
    </div>` : '';
const groupHtml = impHtml + groups.map(g => `
    <div class="shop-group">
      <h3 class="shop-group-head"><span class="text-sm">${escapeHtml(g.cat.icon || '')}</span>${escapeHtml(i18nT(g.cat.label))}<span class="text-ink/30 normal-case tracking-normal">· ${g.manual.length + g.recipe.length}</span></h3>
      <div class="flex flex-col gap-1.5">${g.manual.map(shoppingManualRowHtml).join('')}${g.recipe.map(i => shoppingRecipeRowHtml(i, showRoute)).join('')}</div>
    </div>`).join('');
const doneCount = doneManual.length + doneRecipe.length;
const doneHtml = doneCount ? `
    <div class="shop-group shop-group-done">
      <h3 class="shop-group-head"><span class="text-sm">✓</span>${tk('shop.checkedOff')}<span class="text-ink/30 normal-case tracking-normal">· ${doneCount}</span></h3>
      <div class="flex flex-col gap-1.5">${doneManual.map(shoppingManualRowHtml).join('')}${doneRecipe.map(i => shoppingRecipeRowHtml(i, showRoute)).join('')}</div>
    </div>` : '';
if (!groupHtml && doneCount) return ('<p class="text-sm text-pine text-center py-1">' + tk('shop.allChecked') + '</p>') + doneHtml;
return groupHtml + doneHtml;
}

function toggleAllShoppingItemsOfList(listId, onlyIds = null) {
const manual = shoppingItemsOfList(listId).filter(it => !onlyIds || onlyIds.has(it.id));
if (!manual.length) return;
const allDone = manual.every(it => it.done);
const ids = new Set(manual.map(it => it.id));
shoppingItems = shoppingItems.map(x => ids.has(x.id) ? { ...x, done: !allDone } : x);
if (!allDone) removePantrySiblings(manual.filter(it => it.pantryId));
else syncPantryToShopping();
persistState();
renderShoppingList();
}



function wireShoppingRows(rootEl, recipeItems, from, to) {
rootEl.querySelectorAll('.shopping-manual-row').forEach(row => {
const id = row.dataset.manualId;
let suppressClick = false;
attachIngredientLongPress(row, () => {
suppressClick = true;
const it = shoppingItems.find(x => x.id === id);
if (!it) return;
lsQuickSheet(it.name, !!it.important, () => {
shoppingItems = shoppingItems.map(x => {
if (x.id !== id) return x;
const n = { ...x };
if (n.important) delete n.important; else n.important = true;
return n;
});
persistState();
renderShoppingList();
}, () => openShoppingItemModal({ editId: it.id }));
});
row.addEventListener('pointerdown', () => { suppressClick = false; });
row.addEventListener('click', () => {
if (suppressClick) { suppressClick = false; return; }
const it = shoppingItems.find(x => x.id === id);
if (!it) return;
shoppingItems = shoppingItems.map(x => x.id === id ? { ...x, done: !x.done } : x);
if (!it.done && it.pantryId) removePantrySiblings([it]); 
else if (it.done && it.pantryId) syncPantryToShopping(); 
shoppingJustToggledKey = 'm:' + id;
persistState();
renderShoppingList();
if (typeof paEmit === 'function') paEmit('shopping.checked', { id: id, name: it.name, done: !it.done, listId: itemListId(it) }); 
});
});
rootEl.querySelectorAll('.shopping-item-row').forEach(row => {
const item = (recipeItems || []).find(i => i.key === row.dataset.itemKey);
if (!item) return;
let suppressClick = false;
attachIngredientLongPress(row, () => { suppressClick = true; showIngredientBreakdown(item, from, to); });
row.addEventListener('pointerdown', () => { suppressClick = false; });
row.addEventListener('click', () => {
if (suppressClick) { suppressClick = false; return; }
const adj = getShoppingItemAdjustment(item.key);
shoppingListAdjustments.set(item.key, { ...adj, excluded: !adj.excluded });
shoppingJustToggledKey = 'r:' + item.key;
renderShoppingList();
});
});
rootEl.querySelectorAll('.shop-qty-btn').forEach(btn => {
btn.addEventListener('click', (e) => {
e.stopPropagation();
const dir = Number(btn.dataset.dir) || 1;
const id = btn.dataset.id;
shoppingJustToggledKey = '';
if (btn.dataset.kind === 'm') {
const it = shoppingItems.find(x => x.id === id);
if (!it) return;
const next = shoppingStepQtyText(it.qty, dir);
if (next === String(it.qty || '').trim()) return;
shoppingItems = shoppingItems.map(x => x.id === id ? { ...x, qty: next } : x);
persistState();
} else {
const item = (recipeItems || []).find(i => i.key === id);
if (!item) return;
const adj = getShoppingItemAdjustment(id);
const before = shoppingRecipeLabelQty(item).qtyText;
const delta = (Number(adj.delta) || 0) + dir;
shoppingListAdjustments.set(id, { ...adj, delta });
if (shoppingRecipeLabelQty(item).qtyText === before) { shoppingListAdjustments.set(id, adj); return; }
}
renderShoppingList();
});
});
shoppingJustToggledKey = '';
}

function shoppingPlanTask(taskId) {
const t = deriveTasks().find(x => x.id === taskId);
if (t && taskDoneOverrides.has(t.id)) t.done = taskDoneOverrides.get(t.id);
return t || null;
}


function renderShoppingCombinedDetail() {
const taskId = currentShoppingPlanTaskId;
const listIds = shoppingCombinedListIds();
const lists = listIds.map(id => getShoppingList(id));
const task = shoppingPlanTask(taskId);
const plan = shoppingPlanForTask(taskId);
const hasMeal = listIds.some(listHasRecipeItems);
const contentEl = document.getElementById('shoppingListContent');
const metaEl = document.getElementById('shoppingListMeta');
const emptyEl = document.getElementById('emptyShoppingList');
const actionsEl = document.getElementById('shoppingListActions');
document.getElementById('shoppingDetailLogo').innerHTML =
`<div class="shopping-combined-logos">${lists.slice(0, 3).map(l => shoppingListLogoHtml(l, 30)).join('')}</div>`;
document.getElementById('shoppingDetailTitle').textContent = (task && task.title) || tk('shop.shoppingAt', { names: lists.map(l => l.name || '').join(', ') });
document.getElementById('editShoppingListBtn').classList.add('hidden');
document.getElementById('openShoppingMoveBtn').classList.add('hidden');
document.getElementById('shoppingDateRangeBlock').classList.toggle('hidden', !hasMeal);
document.getElementById('clearDoneShoppingItemsBtn').classList.add('hidden');
const { from, to, valid: rangeValid } = shoppingRangeValues();
let recipeItems = [];
if (hasMeal && rangeValid) recipeItems = computeShoppingList(from, to).items;
const totalOpen = listIds.reduce((sum, id) => sum + shoppingListSummary(id).count, 0);
const metaParts = [tk('shop.listsMerged', { n: lists.length }), tk('shop.itemsOpen', { n: totalOpen })];
if (task && task.dueDate) metaParts.push((tk('shop.due') + ' ') + fmtDateTime(task.dueDate, null));
metaEl.textContent = metaParts.join(' · ');
emptyEl.classList.add('hidden');

const perList = lists.map(list => {
const isMeal = listHasRecipeItems(list.id);
return { list, isMeal, manual: shoppingItemsOfList(list.id), items: isMeal ? recipeItemsForList(list.id, recipeItems) : [] };
});
const counts = {};
SHOPPING_FILTERS.forEach(f => {
counts[f] = perList.reduce((n, p) => n + p.manual.filter(it => !it.done && shoppingManualMatchesFilter(it, f)).length
+ (shoppingRecipeMatchesFilter(f) ? p.items.filter(i => !getShoppingItemAdjustment(i.key).excluded).length : 0), 0);
});
if (shoppingFilter && !SHOPPING_FILTERS.includes(shoppingFilter)) shoppingFilter = '';
const filter = shoppingFilter;
const filterChoices = SHOPPING_FILTERS.filter(f => counts[f] > 0 || f === filter);
const impOpen = counts.important;
const hintHtml = impOpen && filter !== 'important' ? `
    <button type="button" id="shoppingImportantHint" class="shop-imp-hint mx-auto w-full mb-2.5">
      <span class="shop-imp-hint-ico">${wxIcon('alert')}</span>
      <span class="flex-1 min-w-0 text-left">${escapeHtml(tk('shop.importantHint'))}</span>
      <span class="shop-imp-hint-n">${impOpen}</span>
      <span class="shop-imp-hint-go">${escapeHtml(tk('shop.importantShow'))}</span>
    </button>` : '';
const toolbarHtml = filterChoices.length ? `
    <div class="mx-auto w-full flex justify-end items-center gap-2 mb-2">
      <button type="button" id="shoppingFilterBtn" class="shop-filter-btn ${filter ? 'is-active' : ''}" aria-expanded="${shoppingFilterOpen ? 'true' : 'false'}">${wxIcon('filter')}<span>${escapeHtml(filter ? tk('shop.filter.' + filter) : tk('shop.filter.button'))}</span></button>
    </div>
    ${shoppingFilterOpen || filter ? `
    <div class="mx-auto w-full flex justify-end mb-3">
      <div class="ls-tabs shop-filter-chips">
        <button type="button" class="ls-tab ${filter ? '' : 'active'}" data-shop-filter="">${escapeHtml(tk('lists.filterAll'))}</button>
        ${filterChoices.map(f => `<button type="button" class="ls-tab ${f === filter ? 'active' : ''} ${f === 'important' ? 'is-imp' : ''}" data-shop-filter="${f}">${escapeHtml(tk('shop.filter.' + f))}<b>${counts[f]}</b></button>`).join('')}
      </div>
    </div>
    ${impOpen ? `<div class="mx-auto w-full flex justify-end mb-3 -mt-1"><button type="button" class="ls-imp-top${lsImpTop() ? ' is-on' : ''}" data-shop-imptop="1" aria-pressed="${lsImpTop() ? 'true' : 'false'}">⬆ ${escapeHtml(tk('lists.importantTop'))}</button></div>` : ''}` : ''}` : '';
const sectionsHtml = perList.map(({ list, isMeal, manual: allManual, items: allItems }) => {
const manual = allManual.filter(it => shoppingManualMatchesFilter(it, filter));
const items = shoppingRecipeMatchesFilter(filter) ? allItems : [];
if (filter && !manual.length && !items.length) return ''; 
const showRoute = list.id === SHOPPING_MEAL_LIST_ID;
const { count } = shoppingListSummary(list.id);
const color = shoppingListColor(list);
const allDone = manual.length > 0 && manual.every(it => it.done);
const body = (manual.length || items.length)
? shoppingGroupedBodyHtml(manual, items, showRoute, list.id)
: `<p class="text-sm text-ink/35 italic text-center py-2">${isMeal ? tk('shop.nothingPlannedPeriod') : tk('shop.listEmpty')}</p>`;
return `
      <section class="shopping-combined-section mx-auto w-full" style="--list-color:${color}">
        <div class="shopping-combined-head">
          ${shoppingListLogoHtml(list, 30)}
          <div class="flex-1 min-w-0">
            <div class="font-head text-base leading-tight truncate">${escapeHtml(list.name || '')}</div>
            <div class="text-[11px] text-ink/50 leading-tight">${count ? escapeHtml(tk('shop.nOpen', { n: count })) : escapeHtml(tk('shop.nothingOpen'))}</div>
          </div>
          ${manual.length ? `<button type="button" class="shopping-section-all shrink-0 px-2.5 py-1 rounded-lg border border-ink/15 bg-white text-[11px] text-ink/60 hover:text-pine hover:border-pine transition" data-list-id="${escapeHtml(list.id)}"${filter ? ` data-ids="${escapeHtml(manual.map(it => it.id).join(','))}"` : ''}>${allDone ? tk('shop.selectNone') : tk('shop.selectAll')}</button>` : ''}
          <button type="button" class="shopping-section-open shrink-0 px-2.5 py-1 rounded-lg text-[11px] font-medium hover:bg-white/60 transition" style="color:${color}" data-list-id="${escapeHtml(list.id)}">${escapeHtml(tk('shop.open'))}</button>
        </div>
        <div class="shopping-combined-paper shop-list-body px-3 py-3">
          ${body}
        </div>
      </section>`;
}).join('');
const filteredEmpty = filter && !sectionsHtml.trim()
? `<div class="text-center py-6"><p class="text-sm text-ink/45 mb-2">${escapeHtml(tk('shop.filter.empty'))}</p><button type="button" class="shop-filter-reset text-sm text-pine underline">${escapeHtml(tk('shop.filter.reset'))}</button></div>` : '';
contentEl.innerHTML = hintHtml + toolbarHtml + filteredEmpty + `<div class="flex flex-col gap-5">${sectionsHtml}</div>`;
actionsEl.classList.remove('hidden');
actionsEl.classList.add('flex');
const finishBtn = document.getElementById('finishShoppingPlanBtn');
finishBtn.classList.toggle('hidden', !task || !!task.done || !!(plan && plan.bookedAt));
contentEl.querySelectorAll('.shopping-section-all').forEach(btn => {
btn.addEventListener('click', () => toggleAllShoppingItemsOfList(btn.dataset.listId, btn.dataset.ids ? new Set(btn.dataset.ids.split(',')) : null));
});
const setFilter = (f) => { shoppingFilter = f; if (!f) shoppingFilterOpen = false; renderShoppingList(); };
const filterBtn = document.getElementById('shoppingFilterBtn');
if (filterBtn) filterBtn.addEventListener('click', () => {
if (shoppingFilter) { setFilter(''); return; }
shoppingFilterOpen = !shoppingFilterOpen;
renderShoppingList();
});
contentEl.querySelectorAll('[data-shop-filter]').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.shopFilter)));
contentEl.querySelectorAll('[data-shop-imptop]').forEach(b => b.addEventListener('click', () => { lsSetImpTop(!lsImpTop()); renderShoppingList(); }));
contentEl.querySelectorAll('.shop-filter-reset').forEach(b => b.addEventListener('click', () => setFilter('')));
const hintBtn = document.getElementById('shoppingImportantHint');
if (hintBtn) hintBtn.addEventListener('click', () => {
shoppingFilterOpen = true;
setFilter('important');
const scroller = document.querySelector('#shoppingDetail .overflow-y-auto');
if (scroller) scroller.scrollTop = 0;
});
contentEl.querySelectorAll('.shopping-section-open').forEach(btn => {
btn.addEventListener('click', () => openShoppingList(btn.dataset.listId, { backToPlanTaskId: taskId }));
});
wireShoppingRows(contentEl, recipeItems, from, to);
}
function renderShoppingDetail() {
if (currentShoppingPlanTaskId) { renderShoppingCombinedDetail(); return; }
document.getElementById('finishShoppingPlanBtn').classList.add('hidden');
const listId = currentShoppingListId;
const list = getShoppingList(listId);
const isMeal = listId === SHOPPING_MEAL_LIST_ID;
const contentEl = document.getElementById('shoppingListContent');
const metaEl = document.getElementById('shoppingListMeta');
const emptyEl = document.getElementById('emptyShoppingList');
const actionsEl = document.getElementById('shoppingListActions');
const clearDoneBtn = document.getElementById('clearDoneShoppingItemsBtn');
document.getElementById('shoppingDetailLogo').innerHTML = shoppingListLogoHtml(list, 34);
document.getElementById('shoppingDetailTitle').textContent = list.name || '';
const showsRecipes = listHasRecipeItems(listId);
const mealMode = shoppingMealMode();
const mainShopId = shoppingMainShopId();
const mainShopList = mainShopId ? getShoppingList(mainShopId) : null;
const editBtn = document.getElementById('editShoppingListBtn');
editBtn.classList.remove('hidden');
editBtn.textContent = isMeal ? '⭐' : '✎';
editBtn.setAttribute('aria-label', isMeal ? tk('shop.setMainShop') : tk('lists.editList'));
editBtn.title = isMeal ? tk('shop.setMainShop') : tk('lists.editList');
document.getElementById('shoppingDateRangeBlock').classList.toggle('hidden', !showsRecipes);


const { from, to, valid: rangeValid } = shoppingRangeValues();
let items = [], mealCount = 0, recipeCount = 0, transferredCount = 0;
let routedAway = []; 
if (showsRecipes && rangeValid) {
let allItems;
({ items: allItems, mealCount, recipeCount } = computeShoppingList(from, to));
items = recipeItemsForList(listId, allItems);
if (!isMeal && listShowsRecipes(listId)) routedAway = allItems.filter(i => i.route && i.route !== listId && !getShoppingItemAdjustment(i.key).excluded);
transferredCount = shoppingTransferredMealsInRange(from, to).length;
}

let linkNote = '';
if (isMeal && mainShopList && mealMode === 'mirror') linkNote = escapeHtml(tk('shop.autoMirroredTo', { name: mainShopList.name || '' }));
else if (isMeal && mainShopList && mealMode === 'direct') linkNote = escapeHtml(tk('shop.ingredientsDirectlyOn', { name: mainShopList.name || '' }));
else if (!isMeal && listId === mainShopId && mealMode === 'mirror') linkNote = tk('shop.mainIngredientsMirrored');
else if (!isMeal && listId === mainShopId && mealMode === 'direct') linkNote = tk('shop.mainIngredients');
else if (!isMeal && listId === mainShopId) linkNote = tk('shop.mainShop');
const ruleHere = shoppingActiveRules().filter(r => r.listId === listId);
if (!isMeal && ruleHere.length) {
const ruleNote = ruleHere.map(r => r.icon).join('') + ' ' + escapeHtml(tk('shop.ruleFromMeal', { names: ruleHere.map(r => r.name).join(', ') }));
linkNote = linkNote ? linkNote + ' · ' + ruleNote : ruleNote;
}
if (routedAway.length) {
const byList = new Map();
routedAway.forEach(i => byList.set(i.route, (byList.get(i.route) || 0) + 1));
const notes = [...byList.entries()].map(([id, n]) => {
const l = getShoppingList(id); const r = shoppingActiveRules().find(x => x.listId === id);
return `${r ? r.icon : '➜'} ${escapeHtml(tk('shop.ingredientsTo', { n, name: (l && l.name) || '' }))}`;
});
linkNote = (linkNote ? linkNote + ' · ' : '') + notes.join(' · ');
}
if (!showsRecipes) {
metaEl.innerHTML = linkNote;
} else if (!rangeValid) {
metaEl.innerHTML = (linkNote ? linkNote + ' · ' : '') + (from && to ? tk('shop.endBeforeStart') : '');
} else {
const parts = [];
if (linkNote) parts.push(linkNote);
if (mealCount) parts.push(escapeHtml(tk('shop.plannedMeals', { n: mealCount }) + ' ' + tk('shop.fromRecipes', { n: recipeCount })));
if (transferredCount) parts.push(`${escapeHtml(tk('shop.mealsTransferred', { n: transferredCount }))} – <button type="button" id="restoreTransferredMealsBtn" class="underline hover:text-pine">${escapeHtml(tk('shop.showAgain'))}</button>`);
metaEl.innerHTML = parts.join(' · ');
const restoreBtn = document.getElementById('restoreTransferredMealsBtn');
if (restoreBtn) restoreBtn.addEventListener('click', () => {
const ids = new Set(shoppingTransferredMealsInRange(from, to).map(p => String(p.id)));
shoppingTransferred = shoppingTransferred.filter(x => !ids.has(String(x.id)));
persistState();
renderShoppingList();
});
}
const manual = shoppingItemsOfList(listId);
const hasAny = manual.length > 0 || items.length > 0;
const hasOpen = manual.some(it => !it.done) || items.some(item => !getShoppingItemAdjustment(item.key).excluded);
document.getElementById('openShoppingMoveBtn').classList.toggle('hidden', !hasOpen);
if (showsRecipes) {
emptyEl.innerHTML = PinnUI.state({ icon: '🛒', text: escapeHtml(transferredCount && !mealCount
? tk('shop.ingredientsElsewhere')
: (!listShowsRecipes(listId) && mealCount)
? tk('shop.noRuleIngredient')
: tk('shop.noRecipeMeal')) });
emptyEl.classList.toggle('hidden', !rangeValid || items.length > 0 || (!isMeal && manual.length > 0));
} else if (isMeal && mealMode === 'direct' && mainShopList) {
emptyEl.innerHTML = PinnUI.state({ icon: '🛒', text: escapeHtml(tk('shop.directOnlyOwn', { name: mainShopList.name || '' })) });
emptyEl.classList.toggle('hidden', manual.length > 0);
} else {
emptyEl.innerHTML = PinnUI.state({ icon: '🛒', text: escapeHtml(tk('shop.listStillEmpty')) });
emptyEl.classList.toggle('hidden', manual.length > 0);
}
actionsEl.classList.toggle('hidden', !hasAny);
actionsEl.classList.toggle('flex', hasAny);
clearDoneBtn.classList.toggle('hidden', !manual.some(it => it.done));
if (!hasAny) { contentEl.innerHTML = ''; return; }

const openRecipeItems = items.filter(i => !getShoppingItemAdjustment(i.key).excluded);
const filterCount = (f) => manual.filter(it => !it.done && shoppingManualMatchesFilter(it, f)).length
+ (shoppingRecipeMatchesFilter(f) ? openRecipeItems.length : 0);
const counts = {};
SHOPPING_FILTERS.forEach(f => { counts[f] = filterCount(f); });
if (shoppingFilter && !SHOPPING_FILTERS.includes(shoppingFilter)) shoppingFilter = '';
const filter = shoppingFilter;
const shownManual = manual.filter(it => shoppingManualMatchesFilter(it, filter));
const shownItems = shoppingRecipeMatchesFilter(filter) ? items : [];
const filterChoices = SHOPPING_FILTERS.filter(f => counts[f] > 0 || f === filter);
const impOpen = counts.important;
const hintHtml = impOpen && filter !== 'important' ? `
    <button type="button" id="shoppingImportantHint" class="shop-imp-hint mx-auto w-full mb-2.5">
      <span class="shop-imp-hint-ico">${wxIcon('alert')}</span>
      <span class="flex-1 min-w-0 text-left">${escapeHtml(tk('shop.importantHint'))}</span>
      <span class="shop-imp-hint-n">${impOpen}</span>
      <span class="shop-imp-hint-go">${escapeHtml(tk('shop.importantShow'))}</span>
    </button>` : '';
const allShownDone = shownManual.length > 0 && shownManual.every(it => it.done);
const filterBtnLabel = filter ? tk('shop.filter.' + filter) : tk('shop.filter.button');
const showFilterBtn = filterChoices.length > 0;
const toolbarHtml = (shownManual.length || showFilterBtn) ? `
    <div class="mx-auto w-full flex justify-end items-center gap-2 mb-2">
      ${showFilterBtn ? `<button type="button" id="shoppingFilterBtn" class="shop-filter-btn ${filter ? 'is-active' : ''}" aria-expanded="${shoppingFilterOpen ? 'true' : 'false'}">${wxIcon('filter')}<span>${escapeHtml(filterBtnLabel)}</span></button>` : ''}
      ${shownManual.length ? `<button type="button" id="shoppingSelectAllBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 bg-white text-xs text-ink/60 hover:text-pine hover:border-pine transition">${allShownDone ? tk('shop.checkNone') : tk('shop.checkAll')}</button>` : ''}
    </div>
    ${showFilterBtn && (shoppingFilterOpen || filter) ? `
    <div class="mx-auto w-full flex justify-end mb-3">
      <div class="ls-tabs shop-filter-chips">
        <button type="button" class="ls-tab ${filter ? '' : 'active'}" data-shop-filter="">${escapeHtml(tk('lists.filterAll'))}</button>
        ${filterChoices.map(f => `<button type="button" class="ls-tab ${f === filter ? 'active' : ''} ${f === 'important' ? 'is-imp' : ''}" data-shop-filter="${f}">${escapeHtml(tk('shop.filter.' + f))}<b>${counts[f]}</b></button>`).join('')}
      </div>
    </div>
    ${impOpen ? `<div class="mx-auto w-full flex justify-end mb-3 -mt-1"><button type="button" class="ls-imp-top${lsImpTop() ? ' is-on' : ''}" data-shop-imptop="1" aria-pressed="${lsImpTop() ? 'true' : 'false'}">⬆ ${escapeHtml(tk('lists.importantTop'))}</button></div>` : ''}` : ''}` : '';
const bodyHtml = (shownManual.length || shownItems.length)
? shoppingGroupedBodyHtml(shownManual, shownItems, isMeal, listId)
: `<div class="text-center py-6"><p class="text-sm text-ink/45 mb-2">${escapeHtml(tk('shop.filter.empty'))}</p><button type="button" class="shop-filter-reset text-sm text-pine underline">${escapeHtml(tk('shop.filter.reset'))}</button></div>`;
contentEl.innerHTML = hintHtml + toolbarHtml + `
    <div id="shoppingListPaper" class="shop-list-body mx-auto w-full">
      ${bodyHtml}
    </div>
  `;

const selectAllBtn = document.getElementById('shoppingSelectAllBtn');
if (selectAllBtn) selectAllBtn.addEventListener('click', () => toggleAllShoppingItemsOfList(listId, filter ? new Set(shownManual.map(it => it.id)) : null));
const setFilter = (f) => { shoppingFilter = f; if (!f) shoppingFilterOpen = false; renderShoppingList(); };
const filterBtn = document.getElementById('shoppingFilterBtn');
if (filterBtn) filterBtn.addEventListener('click', () => {
if (shoppingFilter) { setFilter(''); return; } 
shoppingFilterOpen = !shoppingFilterOpen;
renderShoppingList();
});
contentEl.querySelectorAll('[data-shop-filter]').forEach(b => b.addEventListener('click', () => setFilter(b.dataset.shopFilter)));
contentEl.querySelectorAll('[data-shop-imptop]').forEach(b => b.addEventListener('click', () => { lsSetImpTop(!lsImpTop()); renderShoppingList(); }));
contentEl.querySelectorAll('.shop-filter-reset').forEach(b => b.addEventListener('click', () => setFilter('')));
const hintBtn = document.getElementById('shoppingImportantHint');
if (hintBtn) hintBtn.addEventListener('click', () => {
shoppingFilterOpen = true;
setFilter('important');
const scroller = document.querySelector('#shoppingDetail .overflow-y-auto');
if (scroller) scroller.scrollTop = 0;
});
wireShoppingRows(contentEl, items, from, to);
}
 
function openShoppingMoveModal() {
const src = getShoppingList(currentShoppingListId);
if (!src) return;
const { manual, recipe } = collectOpenShoppingEntries(src.id);
const total = manual.length + recipe.length;

const mainShopId = shoppingMainShopId();
const targets = allShoppingLists().filter(l => l.id !== src.id)
.sort((a, b) => (b.id === mainShopId) - (a.id === mainShopId));
const infoEl = document.getElementById('shoppingMoveInfo');
const targetsEl = document.getElementById('shoppingMoveTargets');
const emptyEl = document.getElementById('shoppingMoveEmpty');
infoEl.textContent = tk('shop.moveInfo', { n: total, name: src.name })
+ (listHasRecipeItems(src.id) ? (' ' + tk('shop.moveNotHome')) : '')
+ (src.id === SHOPPING_MEAL_LIST_ID && shoppingActiveRules().length ? (' ' + tk('shop.moveRulesStay')) : '');
targetsEl.innerHTML = '';
emptyEl.classList.add('hidden');
if (!total) {
emptyEl.textContent = tk('shop.moveNothingOpen');
emptyEl.classList.remove('hidden');
} else if (!targets.length) {
emptyEl.innerHTML = (tk('shop.moveNoOther') + ' <button type="button" id="shoppingMoveNewListBtn" class="underline text-pine">' + tk('shop.main.createOne') + '</button>');
emptyEl.classList.remove('hidden');
document.getElementById('shoppingMoveNewListBtn').addEventListener('click', () => {
closeShoppingMoveModal();
openShoppingListModal(null, { reopenMove: true });
});
} else {
targetsEl.innerHTML = targets.map(l => {
const { count } = shoppingListSummary(l.id);
const isMain = l.id === mainShopId;
return `
        <button type="button" class="shopping-move-target w-full flex items-center gap-3 rounded-xl border ${isMain ? 'border-pine bg-pine/5 ring-1 ring-pine' : 'border-ink/10'} hover:border-pine hover:bg-pine/5 transition px-3 py-2.5 text-left" data-list-id="${escapeHtml(l.id)}">
          ${shoppingListLogoHtml(l, 36)}
          <span class="flex-1 min-w-0">
            <span class="block truncate text-sm font-medium">${escapeHtml(l.name || '')}</span>
            ${isMain ? ('<span class="block text-[11px] text-mustard">' + tk('shop.mainShop') + '</span>') : ''}
          </span>
          <span class="shrink-0 text-xs text-ink/40">${count ? count + ' offen' : 'leer'}</span>
        </button>
      `;
}).join('') + ('\n      <button type="button" id="shoppingMoveNewListBtn" class="w-full rounded-xl border-2 border-dashed border-ink/15 text-ink/40 hover:text-pine hover:border-pine transition px-3 py-2.5 text-sm">' + tk('shop.createNewList') + '</button>\n    ');
targetsEl.querySelectorAll('.shopping-move-target').forEach(btn => {
btn.addEventListener('click', () => {
const toId = btn.dataset.listId;
moveShoppingListContent(src.id, toId);
closeShoppingMoveModal();
openShoppingList(toId);
});
});
document.getElementById('shoppingMoveNewListBtn').addEventListener('click', () => {
closeShoppingMoveModal();
openShoppingListModal(null, { reopenMove: true });
});
}
document.getElementById('shoppingMoveModal').classList.remove('hidden');
}
function closeShoppingMoveModal() {
document.getElementById('shoppingMoveModal').classList.add('hidden');
}
 
let shoppingListModalEditId = null;
let shoppingListModalStore = DEFAULT_SHOPPING_STORE_KEY;
let shoppingListModalLogo = '';
let shoppingListModalReopenMove = false;
let shoppingListModalMain = false; 
let shoppingListModalMainMode = 'mirror'; 
let shoppingListModalCats = []; 
function shoppingListModalDraft() {
return {
id: shoppingListModalEditId || 'draft',
name: document.getElementById('shoppingListNameInput').value.trim() || shoppingStoreName(shoppingStoreByKey(shoppingListModalStore)) || '',
store: shoppingListModalStore,
domain: shoppingListModalStore === 'custom' ? normalizeShoppingDomain(document.getElementById('shoppingListDomainInput').value) : '',
logo: shoppingListModalLogo,
};
}
function renderShoppingListModalMain() {
document.getElementById('shoppingListMainShopCheck').checked = shoppingListModalMain;
document.getElementById('shoppingListMainShopModeBlock').classList.toggle('hidden', !shoppingListModalMain);
renderShoppingMealModeOptions('shoppingListMainShopModes', shoppingListModalMainMode, (mode) => {
shoppingListModalMainMode = mode;
renderShoppingListModalMain();
});
}

function renderShoppingListModalCats() {
const own = shoppingListModalCats.length > 0;
document.getElementById('shoppingListOwnOrderCheck').checked = own;
const wrap = document.getElementById('shoppingListOwnOrder');
wrap.classList.toggle('hidden', !own);
if (!own) { wrap.replaceChildren(); return; }
renderShoppingCategoryRows(wrap, shoppingCategoriesOrdered('', shoppingListModalCats), (order) => {
shoppingListModalCats = order;
renderShoppingListModalCats();
});
}
function updateShoppingListModalPreview() {
document.getElementById('shoppingListLogoPreview').innerHTML = shoppingListLogoHtml(shoppingListModalDraft(), 52);
document.getElementById('removeShoppingListLogoBtn').classList.toggle('hidden', !shoppingListModalLogo);
document.getElementById('shoppingListDomainBlock').classList.toggle('hidden', shoppingListModalStore !== 'custom');
}
function renderShoppingStorePicker() {
const el = document.getElementById('shoppingStorePicker');
el.innerHTML = SHOPPING_STORES.map(st => {
const active = st.key === shoppingListModalStore;
return `
      <button type="button" class="shopping-store-option flex flex-col items-center gap-1 rounded-xl p-1.5 transition ${active ? 'bg-pine/10 ring-2 ring-pine' : 'hover:bg-ink/5'}" data-store="${st.key}">
        ${shoppingListLogoHtml({ id: 'store-' + st.key, name: shoppingStoreName(st), store: st.key }, 40)}
        <span class="text-[10px] leading-tight text-ink/60 text-center w-full truncate">${escapeHtml(shoppingStoreName(st))}</span>
      </button>
    `;
}).join('');
el.querySelectorAll('.shopping-store-option').forEach(btn => {
btn.addEventListener('click', () => {
const nameInput = document.getElementById('shoppingListNameInput');
const prev = shoppingStoreByKey(shoppingListModalStore);
const next = shoppingStoreByKey(btn.dataset.store);


const current = nameInput.value.trim();
if (!current || (prev && (current === prev.name || current === shoppingStoreName(prev)))) nameInput.value = next.custom ? '' : shoppingStoreName(next);
shoppingListModalStore = next.key;
renderShoppingStorePicker();
updateShoppingListModalPreview();
if (next.custom) nameInput.focus();
});
});
}
function openShoppingListModal(editId = null, opts = {}) {
const existing = editId ? shoppingLists.find(l => l.id === editId) : null;
shoppingListModalEditId = existing ? existing.id : null;
shoppingListModalReopenMove = !!opts.reopenMove;
shoppingListModalStore = existing ? (existing.store || 'custom') : DEFAULT_SHOPPING_STORE_KEY;
shoppingListModalLogo = existing ? (existing.logo || '') : '';
document.getElementById('shoppingListModalTitle').textContent = existing ? tk('lists.editList') : tk('shop.list.newTitle');
document.getElementById('shoppingListNameInput').value = existing ? (existing.name || '') : (shoppingStoreName(shoppingStoreByKey(DEFAULT_SHOPPING_STORE_KEY)));
document.getElementById('shoppingListDomainInput').value = existing ? (existing.domain || '') : '';
document.getElementById('saveShoppingListBtn').textContent = existing ? tk('common.save') : tk('common.create');
document.getElementById('deleteShoppingListBtn').classList.toggle('hidden', !existing);
shoppingListModalMain = !!existing && existing.id === shoppingMainShopId();
shoppingListModalMainMode = shoppingMealTarget.mode || 'mirror';
shoppingListModalCats = existing ? shoppingListCategoryOrder(existing.id) : [];
renderShoppingListModalMain();
renderShoppingListModalCats();
renderShoppingStorePicker();
updateShoppingListModalPreview();
paCall('shops.editOpen', existing ? existing.id : ''); 
fundListModalSetup(existing);
document.getElementById('shoppingListModal').classList.remove('hidden');
}
function closeShoppingListModal(afterSave = false) {
document.getElementById('shoppingListModal').classList.add('hidden');
const reopen = shoppingListModalReopenMove;
shoppingListModalEditId = null;
shoppingListModalReopenMove = false;
document.getElementById('shoppingListLogoFile').value = '';
if (reopen && afterSave && currentShoppingListId) openShoppingMoveModal();
}
function saveShoppingListFromModal() {
const draft = shoppingListModalDraft();
if (!draft.name) { document.getElementById('shoppingListNameInput').focus(); return; }
let savedId = shoppingListModalEditId;
if (shoppingListModalEditId) {
const id = shoppingListModalEditId;
shoppingLists = shoppingLists.map(l => l.id === id ? { ...l, name: draft.name, store: draft.store, domain: draft.domain, logo: draft.logo, fund: fundListModalValue(l.fund), catOrder: shoppingListModalCats.slice() } : l);
} else {
savedId = 'sl' + Date.now() + Math.random().toString(36).slice(2, 6);
shoppingLists = [...shoppingLists, { id: savedId, name: draft.name, store: draft.store, domain: draft.domain, logo: draft.logo, fund: fundListModalValue(''), catOrder: shoppingListModalCats.slice(), createdAt: Date.now() }];
}
paCall('shops.editSave', savedId, draft.name);
const wasMain = savedId === shoppingMainShopId();
if (shoppingListModalMain) {
if (!wasMain || shoppingListModalMainMode !== shoppingMealTarget.mode) applyShoppingMealTarget(savedId, shoppingListModalMainMode);
else persistState();
} else if (wasMain) {
applyShoppingMealTarget('', shoppingMealTarget.mode);
} else {
persistState();
}
closeShoppingListModal(true);
renderShoppingList();
renderShoppingSettings();
}
function deleteShoppingListFromModal() {
const id = shoppingListModalEditId;
const list = shoppingLists.find(l => l.id === id);
if (!list) return;
const count = shoppingItemsOfList(id).length;

if (count && !confirm(tk('shop.confirmDeleteList', { name: list.name }) + ' ' + tk('shop.entriesDeletedToo', { n: count }))) return;
undoBegin(list.name);
shoppingItems = shoppingItems.filter(it => it.listId !== id);
shoppingLists = shoppingLists.filter(l => l.id !== id);
undoLater(() => paCall('shops.delete', id)); 
if (shoppingMealTarget.listId === id) {
shoppingMealTarget = { ...shoppingMealTarget, listId: '' };
syncPantryToShopping();
}
shoppingIngredientRules = shoppingIngredientRules.map(r => r.listId === id ? { ...r, listId: '' } : r);
persistState();
shoppingListModalReopenMove = false;
closeShoppingListModal();
if (currentShoppingListId === id) currentShoppingListId = null;
renderShoppingList();
renderShoppingSettings();
}


function readShoppingLogoFile(file) {
return new Promise((resolve, reject) => {
const reader = new FileReader();
reader.onerror = () => reject(new Error(tk('shop.fileUnreadable')));
reader.onload = () => {
const img = new Image();
img.onerror = () => reject(new Error(tk('shop.invalidImage')));
img.onload = () => {
const MAX = 128;
const scale = Math.min(1, MAX / Math.max(img.width, img.height));
const w = Math.max(1, Math.round(img.width * scale));
const h = Math.max(1, Math.round(img.height * scale));
const canvas = document.createElement('canvas');
canvas.width = w; canvas.height = h;
const ctx = canvas.getContext('2d');
ctx.drawImage(img, 0, 0, w, h);
let data = canvas.toDataURL('image/png');
if (data.length > 60000) {
const c2 = document.createElement('canvas');
c2.width = w; c2.height = h;
const ctx2 = c2.getContext('2d');
ctx2.fillStyle = '#fff'; ctx2.fillRect(0, 0, w, h);
ctx2.drawImage(img, 0, 0, w, h);
data = c2.toDataURL('image/jpeg', 0.85);
}
resolve(data);
};
img.src = reader.result;
};
reader.readAsDataURL(file);
});
}
 

let shopCatFreshId = '';
function renderShoppingCategoryRows(wrap, cats, onChange) {
wrap.innerHTML = cats.map((c, i) => `
    <div class="shop-cat-row ${c.id === shopCatFreshId ? 'shop-cat-fresh' : ''}" data-cat="${escapeHtml(c.id)}">
      <span class="w-6 text-center text-[11px] text-ink/35 shrink-0">${i + 1}.</span>
      <span class="text-base shrink-0">${escapeHtml(c.icon || '')}</span>
      <span class="flex-1 min-w-0 text-sm truncate">${escapeHtml(i18nT(c.label))}</span>
      <button type="button" class="shop-cat-move" data-move="-1" ${i === 0 ? 'disabled' : ''} aria-label="${escapeHtml(tk('common.moveUp'))}">▲</button>
      <button type="button" class="shop-cat-move" data-move="1" ${i === cats.length - 1 ? 'disabled' : ''} aria-label="${escapeHtml(tk('common.moveDown'))}">▼</button>
    </div>`).join('');
shopCatFreshId = '';
wrap.querySelectorAll('.shop-cat-move').forEach(btn => btn.addEventListener('click', () => {
const id = btn.closest('.shop-cat-row').dataset.cat;
const order = cats.map(c => c.id);
const i = order.indexOf(id);
const j = i + Number(btn.dataset.move);
if (i < 0 || j < 0 || j >= order.length) return;
[order[i], order[j]] = [order[j], order[i]];
shopCatFreshId = id;
onChange(order);
}));
}

function renderShoppingCategorySettings() {
const wrap = document.getElementById('settingsShopCategories');
if (!wrap) return;
renderShoppingCategoryRows(wrap, shoppingCategoriesOrdered(), (order) => {
shoppingCategoryOrder = order;
persistState();
renderShoppingCategorySettings();
if (currentView === 'lists') renderShoppingList();
});
}
function resetShoppingCategoryOrder() {
if (!shoppingCategoryOrder.length) return;
shoppingCategoryOrder = [];
persistState();
renderShoppingCategorySettings();
if (currentView === 'lists') renderShoppingList();
}
function renderShoppingSettings() {
renderShoppingCategorySettings();
const wrap = document.getElementById('settingsIngredientRules');
if (!wrap) return;

const mainShopId = shoppingMainShopId();
const mainShop = mainShopId ? getShoppingList(mainShopId) : null;
const modeInfo = shoppingMealModeInfo(shoppingMealMode());
document.getElementById('settingsMainShopLogo').innerHTML = mainShop
? shoppingListLogoHtml(mainShop, 34)
: '<div class="w-[34px] h-[34px] rounded-[9px] border-2 border-dashed border-ink/20 grid place-items-center text-ink/35">–</div>';
document.getElementById('settingsMainShopName').textContent = mainShop ? '⭐ ' + (mainShop.name || '') : tk('shop.noMainShop');
document.getElementById('settingsMainShopMode').textContent = mainShop && modeInfo ? modeInfo.icon + ' ' + modeInfo.label : tk('shop.mealOwnList');

document.getElementById('settingsAddMeatRuleBtn').classList.toggle('hidden', shoppingIngredientRules.some(r => r.preset === 'butcher'));
if (!shoppingIngredientRules.length) {
wrap.innerHTML = ('<p class="text-sm text-ink/40 italic">' + tk('shop.rule.none') + '</p>');
return;
}
const listOptions = (sel) => ('<option value="">' + tk('shop.rule.chooseList') + '</option>') + shoppingLists.map(l =>
`<option value="${escapeHtml(l.id)}" ${l.id === sel ? 'selected' : ''}>${escapeHtml(l.name || '')}${l.id === mainShopId ? (' ' + tk('shop.rule.mainSuffix')) : ''}</option>`).join('');
wrap.innerHTML = shoppingIngredientRules.map(r => {
const list = r.listId ? getShoppingList(r.listId) : null;
const warn = !shoppingLists.length
? ('<p class="text-[11px] text-mustard mt-1">' + tk('shop.rule.createListFirst') + '</p>')
: (!list ? ('<p class="text-[11px] text-mustard mt-1">' + tk('shop.rule.chooseListHint') + '</p>') : '');
return `
      <div class="rounded-xl border border-ink/10 bg-white px-3 py-3 ${r.active ? '' : 'opacity-70'}" data-rule-id="${escapeHtml(r.id)}">
        <div class="flex items-center gap-2 mb-2.5">
          <span class="text-xl leading-none shrink-0">${escapeHtml(r.icon)}</span>
          <input type="text" class="rule-name flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm font-medium" value="${escapeHtml(r.name)}" maxlength="40" />
          <label class="shrink-0 flex items-center gap-1.5 text-xs text-ink/60 cursor-pointer select-none">
            <input type="checkbox" class="rule-active w-4 h-4" ${r.active ? 'checked' : ''} /> ${escapeHtml(tk('shop.rule.active'))}
          </label>
        </div>
        <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1">${tk('shop.rule.toList')}</label>
        <div class="flex items-center gap-2">
          ${list ? `<div class="shrink-0">${shoppingListLogoHtml(list, 30)}</div>` : ''}
          <select class="rule-list flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm bg-white">${listOptions(r.listId)}</select>
        </div>
        ${warn}
        <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1 mt-3">${tk('shop.rule.keywords')}</label>
        <textarea class="rule-keywords w-full rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm leading-snug" rows="3" placeholder="${escapeHtml(tk('shop.rule.keywordsPlaceholder'))}">${escapeHtml(r.keywords.join(', '))}</textarea>
        <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1 mt-2">${tk('shop.rule.exclude')}</label>
        <textarea class="rule-exclude w-full rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm leading-snug" rows="2" placeholder="${escapeHtml(tk('shop.rule.excludePlaceholder'))}">${escapeHtml(r.exclude.join(', '))}</textarea>
        <p class="text-[11px] text-ink/40 mt-1">${tk('shop.rule.partWord')}</p>
        <div class="flex flex-wrap items-center gap-2 mt-3">
          ${r.preset && SHOPPING_RULE_PRESETS[r.preset] ? ('<button type="button" class="rule-reset px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">' + tk('shop.rule.defaultKeywords') + '</button>') : ''}
          <div class="flex-1"></div>
          <button type="button" class="rule-delete px-2.5 py-1.5 rounded-lg border border-red-300 text-xs text-red-500 hover:bg-red-50 transition">${tk('common.remove')}</button>
        </div>
      </div>`;
}).join('');

const fitRuleBox = (el) => {
el.style.height = 'auto';
el.style.height = (el.scrollHeight + 2) + 'px';
};
wrap.querySelectorAll('.rule-keywords, .rule-exclude').forEach(fitRuleBox);
const update = (id, patch, rerender) => {
shoppingIngredientRules = shoppingIngredientRules.map(r => r.id === id ? { ...r, ...patch } : r);
persistState();
if (currentView === 'lists') renderShoppingList();
if (rerender) renderShoppingSettings();
};
wrap.querySelectorAll('[data-rule-id]').forEach(card => {
const id = card.dataset.ruleId;
card.querySelector('.rule-name').addEventListener('change', (e) => update(id, { name: e.target.value.trim() || tk('shop.rule.name') }, false));
card.querySelector('.rule-active').addEventListener('change', (e) => update(id, { active: e.target.checked }, true));
card.querySelector('.rule-list').addEventListener('change', (e) => update(id, { listId: e.target.value }, true));
card.querySelector('.rule-keywords').addEventListener('change', (e) => update(id, { keywords: splitRuleWords(e.target.value) }, false));
card.querySelector('.rule-exclude').addEventListener('change', (e) => update(id, { exclude: splitRuleWords(e.target.value) }, false));
card.querySelector('.rule-keywords').addEventListener('input', (e) => fitRuleBox(e.target));
card.querySelector('.rule-exclude').addEventListener('input', (e) => fitRuleBox(e.target));
const resetBtn = card.querySelector('.rule-reset');
if (resetBtn) resetBtn.addEventListener('click', () => {
const r = shoppingIngredientRules.find(x => x.id === id);
const preset = r && SHOPPING_RULE_PRESETS[r.preset];
if (!preset || !confirm(tk('shop.rule.confirmReset'))) return;
update(id, { keywords: [...preset.keywords], exclude: [...preset.exclude] }, true);
});
card.querySelector('.rule-delete').addEventListener('click', () => {
const r = shoppingIngredientRules.find(x => x.id === id);
if (!r) return;
undoBegin(r.name);
shoppingIngredientRules = shoppingIngredientRules.filter(x => x.id !== id);
persistState();
if (currentView === 'lists') renderShoppingList();
renderShoppingSettings();
});
});
}
function addShoppingIngredientRule(presetKey) {
const preset = presetKey ? SHOPPING_RULE_PRESETS[presetKey] : null;

const guess = presetKey === 'butcher' ? shoppingLists.find(l => l.store === 'butcher') : null;
shoppingIngredientRules = [...shoppingIngredientRules, {
id: 'ir' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
preset: presetKey || '',
name: preset ? preset.name : tk('shop.rule.customName'),
icon: preset ? preset.icon : '🏷️',
listId: guess ? guess.id : '',
keywords: preset ? [...preset.keywords] : [],
exclude: preset ? [...preset.exclude] : [],
active: true,
}];
persistState();
if (currentView === 'lists') renderShoppingList();
renderShoppingSettings();
}
document.getElementById('settingsMainShopBtn').addEventListener('click', openShoppingMainModal);
document.getElementById('settingsAddMeatRuleBtn').addEventListener('click', () => addShoppingIngredientRule('butcher'));
document.getElementById('settingsAddCustomRuleBtn').addEventListener('click', () => addShoppingIngredientRule(''));
document.getElementById('settingsShopCatReset').addEventListener('click', resetShoppingCategoryOrder);
document.getElementById('shoppingListOwnOrderCheck').addEventListener('change', (e) => {
shoppingListModalCats = e.target.checked ? shoppingCategoriesOrdered().map(c => c.id) : [];
renderShoppingListModalCats();
});
 
let shoppingMainModalListId = '';
let shoppingMainModalMode = 'mirror';
function renderShoppingMainModal() {
const picker = document.getElementById('shoppingMainShopListPicker');
const noLists = document.getElementById('shoppingMainShopNoLists');
const modeWrap = document.getElementById('shoppingMainShopModeWrap');
noLists.classList.toggle('hidden', shoppingLists.length > 0);
picker.classList.toggle('hidden', !shoppingLists.length);
const off = !shoppingMainModalListId;
const lists = allShoppingLists().filter(l => l.id !== SHOPPING_MEAL_LIST_ID);
picker.innerHTML = `
    <button type="button" class="shopping-main-shop-option flex flex-col items-center justify-center gap-1 rounded-xl p-2 transition ${off ? 'bg-pine/10 ring-2 ring-pine' : 'border border-ink/10 hover:bg-ink/5'}" data-list-id="">
      <div class="w-10 h-10 rounded-[10px] border-2 border-dashed border-ink/20 grid place-items-center text-ink/40 text-lg leading-none">–</div>
      <span class="text-[10px] leading-tight text-ink/60 text-center w-full truncate">${tk('shop.noMainShop')}</span>
    </button>` + lists.map(l => {
const active = l.id === shoppingMainModalListId;
return `
        <button type="button" class="shopping-main-shop-option flex flex-col items-center gap-1 rounded-xl p-2 transition ${active ? 'bg-pine/10 ring-2 ring-pine' : 'border border-ink/10 hover:bg-ink/5'}" data-list-id="${escapeHtml(l.id)}">
          ${shoppingListLogoHtml(l, 40)}
          <span class="text-[10px] leading-tight text-ink/60 text-center w-full truncate">${active ? '⭐ ' : ''}${escapeHtml(l.name || '')}</span>
        </button>`;
}).join('');
picker.querySelectorAll('.shopping-main-shop-option').forEach(btn => {
btn.addEventListener('click', () => {
shoppingMainModalListId = btn.dataset.listId || '';
renderShoppingMainModal();
});
});
modeWrap.classList.toggle('hidden', off);
renderShoppingMealModeOptions('shoppingMainShopModes', shoppingMainModalMode, (mode) => {
shoppingMainModalMode = mode;
renderShoppingMainModal();
});
}
function openShoppingMainModal() {
shoppingMainModalListId = shoppingMainShopId();
shoppingMainModalMode = shoppingMealTarget.mode || 'mirror';
renderShoppingMainModal();
document.getElementById('shoppingMainShopModal').classList.remove('hidden');
}
function closeShoppingMainModal() {
document.getElementById('shoppingMainShopModal').classList.add('hidden');
}
function saveShoppingMainModal() {
const changed = shoppingMainModalListId !== shoppingMainShopId() || shoppingMainModalMode !== shoppingMealTarget.mode;
if (changed) applyShoppingMealTarget(shoppingMainModalListId, shoppingMainModalMode);
closeShoppingMainModal();
renderShoppingSettings();

if (currentShoppingListId === SHOPPING_MEAL_LIST_ID && shoppingMealListHidden()) openShoppingList(shoppingMainShopId());
else renderShoppingList();
}
(function initShoppingLists() {
document.getElementById('openNewShoppingListBtn').addEventListener('click', () => openShoppingListModal());
document.getElementById('shoppingBackBtn').addEventListener('click', showShoppingOverview);
document.getElementById('editShoppingListBtn').addEventListener('click', () => {
if (currentShoppingListId === SHOPPING_MEAL_LIST_ID) openShoppingMainModal();
else if (currentShoppingListId) openShoppingListModal(currentShoppingListId);
});
document.getElementById('shoppingListMainShopCheck').addEventListener('change', (e) => {
shoppingListModalMain = e.target.checked;
renderShoppingListModalMain();
});
document.getElementById('saveShoppingMainShopBtn').addEventListener('click', saveShoppingMainModal);
document.getElementById('cancelShoppingMainShopBtn').addEventListener('click', closeShoppingMainModal);
document.getElementById('closeShoppingMainShopModalBtn').addEventListener('click', closeShoppingMainModal);
document.getElementById('shoppingMainShopModal').addEventListener('click', (e) => {
if (e.target.id === 'shoppingMainShopModal') closeShoppingMainModal();
});
document.getElementById('shoppingMainShopNewListBtn').addEventListener('click', () => {
closeShoppingMainModal();
openShoppingListModal();
shoppingListModalMain = true;
renderShoppingListModalMain();
});
document.getElementById('openShoppingMoveBtn').addEventListener('click', openShoppingMoveModal);
document.getElementById('closeShoppingMoveModalBtn').addEventListener('click', closeShoppingMoveModal);
document.getElementById('shoppingMoveModal').addEventListener('click', (e) => {
if (e.target.id === 'shoppingMoveModal') closeShoppingMoveModal();
});
document.getElementById('saveShoppingListBtn').addEventListener('click', saveShoppingListFromModal);
document.getElementById('cancelShoppingListBtn').addEventListener('click', () => closeShoppingListModal());
document.getElementById('closeShoppingListModalBtn').addEventListener('click', () => closeShoppingListModal());
document.getElementById('deleteShoppingListBtn').addEventListener('click', deleteShoppingListFromModal);
document.getElementById('shoppingListModal').addEventListener('click', (e) => {
if (e.target.id === 'shoppingListModal') closeShoppingListModal();
});
document.getElementById('shoppingListNameInput').addEventListener('input', updateShoppingListModalPreview);
document.getElementById('shoppingListNameInput').addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveShoppingListFromModal(); }
if (e.key === 'Escape') closeShoppingListModal();
});
document.getElementById('shoppingListDomainInput').addEventListener('change', updateShoppingListModalPreview);
document.getElementById('shoppingListDomainInput').addEventListener('blur', updateShoppingListModalPreview);
document.getElementById('uploadShoppingListLogoBtn').addEventListener('click', () => document.getElementById('shoppingListLogoFile').click());
document.getElementById('removeShoppingListLogoBtn').addEventListener('click', () => {
shoppingListModalLogo = '';
updateShoppingListModalPreview();
});
document.getElementById('shoppingListLogoFile').addEventListener('change', async (e) => {
const file = e.target.files && e.target.files[0];
if (!file) return;
try {
shoppingListModalLogo = await readShoppingLogoFile(file);
updateShoppingListModalPreview();
} catch (err) {
alert(tk('shop.imageLoadFailed'));
}
e.target.value = '';
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('shoppinglists');

;/* js/shoppinginput.js */


 
function shoppingHistoryKey(name) {
return 'h:' + name.trim().toLowerCase().replace(/\s+/g, ' ');
}


function getShoppingSuggestions(query) {
const q = query.trim().toLowerCase();
if (!q) return [];
const openNames = new Set(shoppingItemsOfList(activeShoppingListId()).filter(it => !it.done).map(it => (it.name || '').trim().toLowerCase()));
return shoppingHistory
.filter(h => h && h.name && !openNames.has(h.name.trim().toLowerCase()))
.map(h => {
const n = h.name.toLowerCase();
let rank = -1;
if (n.startsWith(q)) rank = 0;
else if (n.split(/[\s\-]+/).some(w => w.startsWith(q))) rank = 1;
else if (n.includes(q)) rank = 2;
return { h, rank };
})
.filter(x => x.rank >= 0 && x.h.name.toLowerCase() !== q)
.sort((a, b) => a.rank - b.rank || (b.h.count || 0) - (a.h.count || 0) || (b.h.lastUsed || 0) - (a.h.lastUsed || 0))
.slice(0, 5)
.map(x => x.h);
}
function hideShoppingSuggestions() {
const el = document.getElementById('shoppingSuggestions');
el.classList.add('hidden');
el.classList.remove('flex');
el.innerHTML = '';
}
function renderShoppingSuggestions() {
const input = document.getElementById('shoppingAddInput');
const el = document.getElementById('shoppingSuggestions');
const list = getShoppingSuggestions(input.value);
if (!list.length) { hideShoppingSuggestions(); return; }

el.innerHTML = list.map(h => `
    <div class="flex items-center gap-1 rounded-xl border border-ink/10 bg-white shadow-md">
      <button type="button" class="shopping-suggestion flex-1 min-w-0 text-left px-3 py-2 text-sm text-ink/80 truncate" data-hid="${escapeHtml(h.id)}">
        ${escapeHtml(h.name)}${h.lastQty ? `<span class="text-ink/40"> · ${escapeHtml(h.lastQty)}</span>` : ''}
      </button>
      <button type="button" class="shopping-suggestion-remove shrink-0 w-8 h-8 mr-1 rounded-full text-ink/30 hover:text-ink hover:bg-ink/5 grid place-items-center text-base leading-none" data-hid="${escapeHtml(h.id)}" aria-label="${escapeHtml(tk('shop.removeFromSuggestions'))}">×</button>
    </div>
  `).join('');
el.classList.remove('hidden');
el.classList.add('flex');
if (typeof syncShoppingKeyboardLayout === 'function') syncShoppingKeyboardLayout();
el.querySelectorAll('.shopping-suggestion').forEach(btn => {
btn.addEventListener('click', () => {
const h = shoppingHistory.find(x => x.id === btn.dataset.hid);
if (!h) return;
input.value = h.name;
hideShoppingSuggestions();
openShoppingItemModal({ name: h.name });
});
});
el.querySelectorAll('.shopping-suggestion-remove').forEach(btn => {
btn.addEventListener('click', () => {
shoppingHistory = shoppingHistory.filter(x => x.id !== btn.dataset.hid);
persistState();
renderShoppingSuggestions();
input.focus();
});
});
}

let shoppingModalEditId = null;
function openShoppingItemModal({ name = '', editId = null } = {}) {
const modal = document.getElementById('shoppingItemModal');
const nameInput = document.getElementById('shoppingItemNameInput');
const qtyInput = document.getElementById('shoppingQtyInput');
const noteInput = document.getElementById('shoppingNoteInput');
const titleEl = document.getElementById('shoppingItemModalTitle');
const hintEl = document.getElementById('shoppingItemModalHint');
const confirmBtn = document.getElementById('confirmShoppingItemBtn');
const deleteBtn = document.getElementById('deleteShoppingItemBtn');
const listSelect = document.getElementById('shoppingItemListSelect');
const activeListId = activeShoppingListId();
let existing = editId ? shoppingItems.find(x => x.id === editId) : null;

let isDuplicate = false;
if (!existing && name) {
const dup = shoppingItemsOfList(activeListId).find(x => !x.done && (x.name || '').trim().toLowerCase() === name.trim().toLowerCase());
if (dup) { existing = dup; isDuplicate = true; }
}
shoppingModalEditId = existing ? existing.id : null;

const impCheck = document.getElementById('shoppingImportantCheck');
impCheck.checked = !!(existing && existing.important);
syncShoppingImportantRow();
if (existing) {
nameInput.value = existing.name || '';
qtyInput.value = existing.qty || '';
noteInput.value = existing.note || '';
} else {
const hist = shoppingHistory.find(x => x.id === shoppingHistoryKey(name));
nameInput.value = hist ? hist.name : name.trim();
qtyInput.value = (hist && hist.lastQty) || '1';
noteInput.value = '';
}

const histCat = shoppingRememberedCategory(nameInput.value);
const catSel = document.getElementById('shoppingItemCategorySelect');
catSel.dataset.cat = existing ? (existing.cat && shoppingCategoryById(existing.cat) ? existing.cat : '') : histCat;
renderShoppingItemCategorySelect();

listSelect.innerHTML = allShoppingLists().map(l => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name || '')}</option>`).join('');
listSelect.value = existing ? itemListId(existing) : activeListId;
titleEl.textContent = editId ? tk('lists.item.editTitle') : tk('shop.entry.onList');
hintEl.classList.toggle('hidden', !isDuplicate);
confirmBtn.textContent = existing ? tk('common.save') : tk('common.add');
deleteBtn.classList.toggle('hidden', !editId);
modal.classList.remove('hidden');
document.getElementById('shoppingAddInput').blur();
}

function syncShoppingImportantRow() {
const row = document.getElementById('shoppingImportantRow');
const check = document.getElementById('shoppingImportantCheck');
if (row && check) row.classList.toggle('is-on', check.checked);
}

function renderShoppingItemCategorySelect() {
const sel = document.getElementById('shoppingItemCategorySelect');
if (!sel) return;
const chosen = sel.dataset.cat || '';
const it = shoppingModalEditId ? shoppingItems.find(x => x.id === shoppingModalEditId) : null;
const auto = shoppingItemCategory({ name: document.getElementById('shoppingItemNameInput').value, pantryId: it ? it.pantryId : '' });
fillShoppingCategorySelect(sel, auto, chosen);
}

function fillShoppingCategorySelect(sel, auto, chosen) {
const autoCat = shoppingCategoryById(auto);
sel.innerHTML = `<option value="">${escapeHtml(tk('shop.entry.auto'))}${autoCat ? ' · ' + escapeHtml(i18nT(autoCat.label)) : ''}</option>` +
shoppingCategoriesOrdered().map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('');
sel.value = chosen;
}
function closeShoppingItemModal() {
document.getElementById('shoppingItemModal').classList.add('hidden');
shoppingModalEditId = null;
syncShoppingKeyboardLayout();
}


let shoppingBarFloating = false;
function syncShoppingKeyboardLayout() {
const vv = window.visualViewport;
const bar = document.getElementById('shoppingAddBar');
const spacer = document.getElementById('shoppingAddBarSpacer');
const input = document.getElementById('shoppingAddInput');
const modal = document.getElementById('shoppingItemModal');
if (!bar || !spacer || !input) return;
const layoutHeight = Math.max(window.innerHeight, document.documentElement.clientHeight);
const keyboardOpen = !!vv && (layoutHeight - (vv.height + vv.offsetTop) > 80 || layoutHeight - vv.height > 120);
const visibleBottom = vv ? vv.offsetTop + vv.height : layoutHeight;

const barShouldFloat = keyboardOpen && document.activeElement === input && modal.classList.contains('hidden');
if (barShouldFloat) {
if (!shoppingBarFloating) {
const rect = bar.getBoundingClientRect();
spacer.style.height = rect.height + 'px';
spacer.classList.remove('hidden');
bar.style.position = 'fixed';
bar.style.left = rect.left + 'px';
bar.style.width = rect.width + 'px';
bar.style.zIndex = '250';
bar.style.transform = 'translateY(-100%)';
bar.style.paddingBottom = '0.5rem'; 
shoppingBarFloating = true;
}
bar.style.top = visibleBottom + 'px';
} else if (shoppingBarFloating) {
['position', 'left', 'width', 'zIndex', 'transform', 'paddingBottom', 'top'].forEach(k => { bar.style[k] = ''; });
bar.style.paddingBottom = 'calc(env(safe-area-inset-bottom, 0px) + 0.75rem)';
spacer.classList.add('hidden');
spacer.style.height = '';
shoppingBarFloating = false;
}

if (modal && !modal.classList.contains('hidden') && keyboardOpen && vv) {
modal.style.top = vv.offsetTop + 'px';
modal.style.height = vv.height + 'px';
modal.style.bottom = 'auto';
} else if (modal) {
modal.style.top = '';
modal.style.height = '';
modal.style.bottom = '';
}
}
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', syncShoppingKeyboardLayout);
window.visualViewport.addEventListener('scroll', syncShoppingKeyboardLayout);
}
window.addEventListener('resize', syncShoppingKeyboardLayout);
document.getElementById('shoppingItemNameInput').addEventListener('input', renderShoppingItemCategorySelect);
document.getElementById('shoppingItemCategorySelect').addEventListener('change', (e) => { e.target.dataset.cat = e.target.value; });
document.getElementById('shoppingImportantCheck').addEventListener('change', syncShoppingImportantRow);
['shoppingItemNameInput', 'shoppingQtyInput', 'shoppingNoteInput'].forEach(id => {
const el = document.getElementById(id);
el.addEventListener('focus', () => [0, 100, 300, 600].forEach(ms => setTimeout(syncShoppingKeyboardLayout, ms)));
el.addEventListener('blur', () => setTimeout(syncShoppingKeyboardLayout, 150));
});
function rememberShoppingInput(name, qty, cat) {
const id = shoppingHistoryKey(name);
const existing = shoppingHistory.find(x => x.id === id);
const catPart = cat === undefined ? {} : { cat: cat || '' };
if (existing) {
shoppingHistory = shoppingHistory.map(x => x.id === id
? { ...x, name, count: (x.count || 0) + 1, lastUsed: Date.now(), lastQty: qty, ...catPart }
: x);
} else {
shoppingHistory = [...shoppingHistory, { id, name, count: 1, lastUsed: Date.now(), lastQty: qty, ...catPart }];
}


const MAX_HISTORY = 300;
if (shoppingHistory.length > MAX_HISTORY) {
const keep = new Set([...shoppingHistory]
.sort((a, b) => (b.lastUsed || 0) - (a.lastUsed || 0))
.slice(0, MAX_HISTORY)
.map(x => x.id));
shoppingHistory = shoppingHistory.filter(x => keep.has(x.id));
}
}

function rememberShoppingCategory(name, cat) {
const id = shoppingHistoryKey(name);
const value = shoppingCategoryById(cat) ? cat : '';
if (shoppingHistory.some(x => x.id === id)) {
shoppingHistory = shoppingHistory.map(x => x.id === id ? { ...x, cat: value, lastUsed: Date.now() } : x);
} else if (value) {
shoppingHistory = [...shoppingHistory, { id, name, count: 0, lastUsed: Date.now(), lastQty: '', cat: value }];
}
}
function confirmShoppingItem() {
const name = document.getElementById('shoppingItemNameInput').value.trim().replace(/\s+/g, ' ');
const qty = document.getElementById('shoppingQtyInput').value.trim();
const note = document.getElementById('shoppingNoteInput').value.trim();
if (!name) { document.getElementById('shoppingItemNameInput').focus(); return; }
const selectedListId = document.getElementById('shoppingItemListSelect').value;
const listId = getShoppingList(selectedListId) ? selectedListId : activeShoppingListId();
const catVal = document.getElementById('shoppingItemCategorySelect').value;
const cat = shoppingCategoryById(catVal) ? catVal : '';
const important = document.getElementById('shoppingImportantCheck').checked;
if (shoppingModalEditId) {
const editId = shoppingModalEditId;
shoppingItems = shoppingItems.map(x => {
if (x.id !== editId) return x;
const next = { ...x, name, qty, note, cat, done: false, listId };
if (important) next.important = true; else delete next.important;
return next;
});
} else {

const fresh = { id: 'si' + Date.now() + Math.random().toString(36).slice(2, 6), name, qty, note, cat, done: false, createdAt: Date.now(), listId };
if (important) fresh.important = true;
shoppingItems = [fresh, ...shoppingItems];
if (typeof paEmit === 'function') paEmit('shopping.added', { id: fresh.id, name: name, qty: qty, listId: listId }); 
}
rememberShoppingInput(name, qty, cat);
persistState();
closeShoppingItemModal();
const input = document.getElementById('shoppingAddInput');
input.value = '';
hideShoppingSuggestions();
renderShoppingList();
}
function deleteShoppingItemFromModal() {
if (!shoppingModalEditId) return;
const id = shoppingModalEditId;
shoppingItems = shoppingItems.filter(x => x.id !== id);
persistState();
closeShoppingItemModal();
renderShoppingList();
}


function stepShoppingQty(direction) {
const input = document.getElementById('shoppingQtyInput');
input.value = shoppingStepQtyText(input.value, direction);
}
function submitShoppingAddInput() {
const input = document.getElementById('shoppingAddInput');
const name = input.value.trim();
if (!name) { input.focus(); return; }
hideShoppingSuggestions();

if (shopPasteSplit(name).length >= 2) { openShopPaste(name); return; }
openShoppingItemModal({ name });
}


const SHOP_PASTE_NUMWORDS = {
ein: 1, eine: 1, einen: 1, einem: 1, zwei: 2, drei: 3, vier: 4, f\u00fcnf: 5, sechs: 6, sieben: 7, acht: 8, neun: 9, zehn: 10, zw\u00f6lf: 12, paar: 2,
a: 1, an: 1, one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, ten: 10, dozen: 12,
un: 1, une: 1, deux: 2, trois: 3, uno: 1, una: 1, dos: 2, tres: 3, due: 2, tre: 3, um: 1, uma: 1, dois: 2, duas: 2, três: 3,
};
const SHOP_PASTE_UNITS = 'g|gr|gramm|kg|kilo|mg|ml|cl|l|liter|litre|stk|st\u00fcck|st|pck|pkg|packung|packungen|packs?|p\u00e4ckchen|dose|dosen|can|cans|flasche|flaschen|bottles?|glas|gl\u00e4ser|becher|bund|bunch|t\u00fcte|t\u00fcten|beutel|bags?|kiste|kisten|netz|rolle|rollen|tafel|tafeln|scheiben|kopf|k\u00f6pfe|x';
const SHOP_PASTE_FILLER = [
/\b(kauf|kaufe|kaufst|besorg|besorge|besorgst|hol|hole|holst|bring|bringe|bringst)\b(\s+(du|mir|uns))?(\s+(?:bitte|noch|auch|mal))*\b/gi,
/\b(kannst du|k\u00f6nntest du|wir brauchen|ich brauche|es fehlt|es fehlen|fehlt|fehlen|brauchen noch|wir haben kein(e|en)?)\b/gi,
/\b(mitbringen|mitnehmen|einkaufen|besorgen|kaufen|holen)\b/gi,
/\b(mit|ein|mal)\s*$/gi,
/\b(bitte|noch|auch|danke|dankesch\u00f6n|lg|liebe gr\u00fc\u00dfe|bussi|kuss)\b/gi,
/\b(please|could you|can you|pick up|get us|grab|buy|we need|we're out of|thanks|thank you)\b/gi,
/\b(s'il te plaît|stp|peux-tu|achète|achète-moi|merci|il faut|por favor|compra|puedes comprar|gracias|per favore|compra|grazie|por favor|compre|obrigad[oa])\b/gi,
];
function shopPasteLooksLikeList(text) {
const t = String(text || '').trim();
if (!t) return false;
if (/\n/.test(t)) return true;
const parts = t.split(/,|;|\s+und\s+|\s+and\s+|\s+et\s+|\s+y\s+|\s+e\s+/i).filter(x => x.trim());
return parts.length >= 2 || t.length > 40;
}
function shopPasteSplit(text) {
let t = String(text || '').replace(/\r/g, '');

t = t.replace(/^\s*\[?\d{1,2}[./]\d{1,2}[./]?\d{0,4},?\s+\d{1,2}:\d{2}(:\d{2})?\]?\s*(-\s*)?[^:\n]{1,40}:\s*/gm, '');
const pieces = [];
t.split(/\n+/).forEach(line => {
let l = line.replace(/^\s*([-*•·▪►✓☐□+]|\d+[.)])\s*/, '').trim();
if (!l) return;

l = l.replace(/^[^:]{0,40}:\s*(?=\S)/, m => (/\d/.test(m) ? m : ''));
if (/^[^:]{0,40}:$/.test(l)) return; 
l.split(/\s*[,;]\s*|\s+(?:und|sowie|and|et|y|e)\s+|\s+&\s+/i).forEach(x => { if (x && x.trim()) pieces.push(x.trim()); });
});
return pieces;
}
function shopPasteParsePiece(raw) {
let t = ' ' + String(raw || '') + ' ';
t = t.replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0F}]/gu, ' ');
SHOP_PASTE_FILLER.forEach(re => { t = t.replace(re, ' '); });
t = t.replace(/[!?.…]+\s*$/g, '').replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, '').replace(/\s+/g, ' ').trim();
if (!t || !/[A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df\u00c0-\u00ff\u3040-\u30ff\u4e00-\u9fff\uac00-\ud7af]/.test(t)) return null;
let qty = '';
const U = SHOP_PASTE_UNITS;
let m = new RegExp('^(\\d+(?:[.,]\\d+)?)\\s*(' + U + ')?\\.?\\s+(.+)$', 'i').exec(t)
|| new RegExp('^(\\d+(?:[.,]\\d+)?)(' + U + ')\\b\\.?\\s*(.+)$', 'i').exec(t);
if (m) {
const unit = (m[2] || '').toLowerCase() === 'x' ? '' : (m[2] || '');
qty = (m[1] + (unit ? ' ' + unit : '')).trim();
t = m[3];
} else if ((m = new RegExp('^(.+?)\\s+(?:x\\s*)?(\\d+(?:[.,]\\d+)?)\\s*(' + U + ')?\\.?$', 'i').exec(t))) {
const unit = (m[3] || '').toLowerCase() === 'x' ? '' : (m[3] || '');
qty = (m[2] + (unit ? ' ' + unit : '')).trim();
t = m[1];
} else if ((m = /^(\S+)\s+(.+)$/.exec(t)) && SHOP_PASTE_NUMWORDS[m[1].toLowerCase()] && m[2].length > 1) {
const n = SHOP_PASTE_NUMWORDS[m[1].toLowerCase()];
const u = new RegExp('^(' + U + ')\\s+(.+)$', 'i').exec(m[2]);
qty = u ? n + ' ' + u[1] : (n > 1 ? String(n) : '');
t = u ? u[2] : m[2];
}
t = t.replace(/^(x|st\u00fcck|stk|of|de|d'|di|da|do)\s+/i, '').replace(/\s+(x)$/i, '').trim();
if (!t || t.length < 2) return null;
const name = t.length > 60 ? t.slice(0, 60).trim() : t;
return { name: name.charAt(0).toUpperCase() + name.slice(1), qty };
}

function shopPasteAnalyse(text, listId) {
const out = [], seen = new Set();
shopPasteSplit(text).forEach(p => {
const x = shopPasteParsePiece(p);
if (!x) return;
const key = x.name.toLowerCase();
if (seen.has(key)) return;
seen.add(key);
out.push(x);
});
let meal = [];
try {
const { from, to, valid } = shoppingRangeValues();
if (valid) meal = recipeShoppingEntries(from, to).map(r => normalizeForGrouping(r.name));
} catch (e) { meal = []; }
return out.slice(0, 60).map((x, i) => {
const pItem = typeof pantryItemForShopping === 'function' ? pantryItemForShopping({ name: x.name }) : null;
const norm = normalizeForGrouping(x.name);
const dup = shoppingItemsOfList(listId).find(it => !it.done && (it.name || '').trim().toLowerCase() === x.name.toLowerCase());
return { id: 'p' + i, name: x.name, qty: x.qty, on: true, pantry: pItem, dup: !!dup, meal: !!norm && meal.some(n => n && (n === norm || n.includes(norm) || norm.includes(n))) };
});
}
let shopPasteRows = [];
function shopPasteTagsHtml(r) {
const tags = [];
if (r.pantry) tags.push('🥫 ' + tk('shop.fromPantry', { stock: pantryStockText(r.pantry) }));
if (r.meal) tags.push('🍽️ ' + tk('shop.paste.inMealPlan'));
if (r.dup) tags.push('✓ ' + tk('shop.paste.alreadyOnList'));
return tags.length ? `<div class="shop-paste-tags">${tags.map(t => `<span>${escapeHtml(t)}</span>`).join('')}</div>` : '';
}
function renderShopPaste() {
const box = document.getElementById('shopPasteList');
box.innerHTML = shopPasteRows.map(r => `
    <div class="shop-paste-row${r.on ? '' : ' is-off'}" data-pid="${r.id}">
      <input type="checkbox" class="w-5 h-5 shrink-0 mt-2" data-pfield="on" ${r.on ? 'checked' : ''} aria-label="${escapeHtml(r.name)}" />
      <div class="flex-1 min-w-0">
        <div class="flex gap-2">
          <input type="text" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1.5 text-base" data-pfield="name" value="${escapeHtml(r.name)}" autocomplete="off" />
          <input type="text" class="w-24 shrink-0 rounded-lg border border-ink/15 px-2 py-1.5 text-base text-center" data-pfield="qty" value="${escapeHtml(r.qty)}" placeholder="${escapeHtml(tk('shop.entry.quantity'))}" autocomplete="off" />
        </div>
        ${shopPasteTagsHtml(r)}
      </div>
    </div>`).join('') || `<p class="text-sm text-ink/50">${escapeHtml(tk('shop.paste.nothing'))}</p>`;
const n = shopPasteRows.filter(r => r.on && r.name.trim()).length;
const btn = document.getElementById('shopPasteAddBtn');
btn.textContent = tk('shop.paste.addN', { n });
btn.disabled = !n;
btn.classList.toggle('opacity-40', !n);
}
function openShopPaste(text) {
const listId = activeShoppingListId();
shopPasteRows = shopPasteAnalyse(text, listId);
const sel = document.getElementById('shopPasteListSelect');
sel.innerHTML = allShoppingLists().map(l => `<option value="${escapeHtml(l.id)}">${escapeHtml(l.name || '')}</option>`).join('');
sel.value = listId;
renderShopPaste();
document.getElementById('shopPasteModal').classList.remove('hidden');
document.getElementById('shoppingAddInput').blur();
}
function closeShopPaste() {
document.getElementById('shopPasteModal').classList.add('hidden');
shopPasteRows = [];
}
function confirmShopPaste() {
const sel = document.getElementById('shopPasteListSelect').value;
const listId = getShoppingList(sel) ? sel : activeShoppingListId();
const now = Date.now();
let added = 0;
const fresh = [];
shopPasteRows.filter(r => r.on && r.name.trim()).forEach((r, i) => {
const name = r.name.trim().replace(/\s+/g, ' ');
const qty = r.qty.trim();
const dup = shoppingItemsOfList(listId).find(it => !it.done && (it.name || '').trim().toLowerCase() === name.toLowerCase());
const pItem = typeof pantryItemForShopping === 'function' ? pantryItemForShopping({ name }) : null;
if (dup) {
shoppingItems = shoppingItems.map(x => x.id === dup.id ? { ...x, qty: qty ? mergeShoppingQty(x.qty, qty) : x.qty } : x);
} else {
const hist = shoppingHistory.find(x => x.id === shoppingHistoryKey(name));
const item = { id: 'si' + (now + i) + Math.random().toString(36).slice(2, 6), name, qty: qty || (hist && hist.lastQty) || '', note: '', cat: (hist && hist.cat) || '', done: false, createdAt: now + i, listId };
if (pItem) item.pantryId = pItem.id;
fresh.push(item);
}
rememberShoppingInput(name, qty, undefined);
added++;
});
if (!added) return;

if (fresh.length) shoppingItems = [...fresh, ...shoppingItems];
persistState();
closeShopPaste();
const input = document.getElementById('shoppingAddInput');
input.value = '';
hideShoppingSuggestions();
renderShoppingList();
try { if (typeof finShowToast === 'function') finShowToast(tk('shop.paste.added', { n: added })); } catch (e) {   }
}
(function initShopPaste() {
const input = document.getElementById('shoppingAddInput');
input.addEventListener('paste', (e) => {
const text = (e.clipboardData || window.clipboardData) ? (e.clipboardData || window.clipboardData).getData('text') : '';
if (!shopPasteLooksLikeList(text)) return;
e.preventDefault();
openShopPaste(text);
});
const box = document.getElementById('shopPasteList');
const onEdit = (e) => {
const row = e.target.closest('[data-pid]');
const f = e.target.dataset.pfield;
if (!row || !f) return;
const r = shopPasteRows.find(x => x.id === row.dataset.pid);
if (!r) return;
if (f === 'on') { r.on = e.target.checked; row.classList.toggle('is-off', !r.on); }
else r[f] = e.target.value;
const n = shopPasteRows.filter(x => x.on && x.name.trim()).length;
const btn = document.getElementById('shopPasteAddBtn');
btn.textContent = tk('shop.paste.addN', { n });
btn.disabled = !n;
btn.classList.toggle('opacity-40', !n);
};
box.addEventListener('input', onEdit);
box.addEventListener('change', (e) => { if (e.target.dataset.pfield === 'on') onEdit(e); });
document.getElementById('shopPasteAddBtn').addEventListener('click', confirmShopPaste);
document.getElementById('shopPasteCancelBtn').addEventListener('click', closeShopPaste);
document.getElementById('shopPasteCloseBtn').addEventListener('click', closeShopPaste);
document.getElementById('shopPasteModal').addEventListener('click', (e) => { if (e.target.id === 'shopPasteModal') closeShopPaste(); });
})();
(function initShoppingAddBar() {
const input = document.getElementById('shoppingAddInput');
input.addEventListener('input', renderShoppingSuggestions);
input.addEventListener('focus', renderShoppingSuggestions);
input.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); submitShoppingAddInput(); }
if (e.key === 'Escape') hideShoppingSuggestions();
});


input.addEventListener('blur', () => {
setTimeout(() => {
if (document.activeElement !== input) {
hideShoppingSuggestions();
syncShoppingKeyboardLayout();
}
}, 250);
});
input.addEventListener('focus', () => {
syncShoppingKeyboardLayout();

[100, 300, 600].forEach(ms => setTimeout(syncShoppingKeyboardLayout, ms));
});
document.getElementById('shoppingAddBtn').addEventListener('click', submitShoppingAddInput);
document.getElementById('shoppingQtyMinusBtn').addEventListener('click', () => stepShoppingQty(-1));
document.getElementById('shoppingQtyPlusBtn').addEventListener('click', () => stepShoppingQty(1));
document.getElementById('confirmShoppingItemBtn').addEventListener('click', confirmShoppingItem);
document.getElementById('cancelShoppingItemBtn').addEventListener('click', closeShoppingItemModal);
document.getElementById('closeShoppingItemModalBtn').addEventListener('click', closeShoppingItemModal);
document.getElementById('deleteShoppingItemBtn').addEventListener('click', () => {
undoBegin(document.getElementById('shoppingItemNameInput').value);
deleteShoppingItemFromModal();
});
document.getElementById('shoppingItemModal').addEventListener('click', (e) => {
if (e.target.id === 'shoppingItemModal') closeShoppingItemModal();
});
['shoppingItemNameInput', 'shoppingQtyInput', 'shoppingNoteInput'].forEach(id => {
document.getElementById(id).addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); confirmShoppingItem(); }
if (e.key === 'Escape') closeShoppingItemModal();
});
});


document.getElementById('clearDoneShoppingItemsBtn').addEventListener('click', () => {
openShoppingCheckout(currentShoppingListId || SHOPPING_MEAL_LIST_ID);
});

document.getElementById('finishShoppingPlanBtn').addEventListener('click', () => {
const task = currentShoppingPlanTaskId ? shoppingPlanTask(currentShoppingPlanTaskId) : null;
if (!task || task.done) return;
toggleTaskDone(task).finally(() => { if (currentView === 'lists') renderShoppingList(); });
renderShoppingList();
});
})();
document.getElementById('shoppingListFrom').addEventListener('change', renderShoppingList);
document.getElementById('shoppingListTo').addEventListener('change', renderShoppingList);
document.getElementById('shoppingListThisWeekBtn').addEventListener('click', () => {
const { monday, sunday } = actualCurrentWeekRange();
document.getElementById('shoppingListFrom').value = isoDate(monday);
document.getElementById('shoppingListTo').value = isoDate(sunday);
renderShoppingList();
});
document.getElementById('shoppingListNextWeekBtn').addEventListener('click', () => {
const { monday, sunday } = actualCurrentWeekRange();
const nextMonday = new Date(monday); nextMonday.setDate(nextMonday.getDate() + 7);
const nextSunday = new Date(sunday); nextSunday.setDate(nextSunday.getDate() + 7);
document.getElementById('shoppingListFrom').value = isoDate(nextMonday);
document.getElementById('shoppingListTo').value = isoDate(nextSunday);
renderShoppingList();
});




function buildShoppingListText(from, to) {

if (!currentShoppingListId && currentShoppingPlanTaskId) {
return shoppingCombinedListIds().map(id => {
const list = getShoppingList(id);
const body = buildShoppingListTextFor(id, from, to);
return '== ' + (list.name || '') + ' ==\n' + (body || '(' + tk('shop.nothingOpen') + ')');
}).join('\n\n');
}
return buildShoppingListTextFor(activeShoppingListId(), from, to);
}
function buildShoppingListTextFor(listId, from, to) {
const manualLines = shoppingItemsOfList(listId)
.filter(it => !it.done)
.map(it => {
const { qty, note } = manualItemQtyNote(it);
return '- ' + (qty ? qty + ' ' : '') + it.name + (note ? ' (' + note + ')' : '');
});
const recipeLines = (listHasRecipeItems(listId) && from && to && from <= to)
? recipeItemsForList(listId, computeShoppingList(from, to).items)
.filter(item => !getShoppingItemAdjustment(item.key).excluded)
.map(item => { const lq = shoppingRecipeLabelQty(item); return '- ' + (item.hasQuantity ? lq.qtyText + ' ' + lq.label : item.text); })
: [];
const parts = [];
if (manualLines.length) parts.push(manualLines.join('\n'));
if (recipeLines.length) parts.push(recipeLines.join('\n'));
return parts.join('\n' + SHOPPING_SEPARATOR_TEXT + '\n');
}



async function copyTextRobust(text) {
if (window.isSecureContext && navigator.clipboard && navigator.clipboard.writeText) {
try {
await navigator.clipboard.writeText(text);
return true;
} catch (e) {   }
}
try {
const textarea = document.createElement('textarea');
textarea.value = text;
textarea.style.position = 'fixed';
textarea.style.left = '-9999px';
textarea.style.top = '0';
document.body.appendChild(textarea);
textarea.focus();
textarea.select();
const ok = document.execCommand('copy');
document.body.removeChild(textarea);
return ok;
} catch (e) {
return false;
}
}
document.getElementById('copyShoppingListBtn').addEventListener('click', async () => {
const from = document.getElementById('shoppingListFrom').value;
const to = document.getElementById('shoppingListTo').value;
const text = buildShoppingListText(from, to);
const btn = document.getElementById('copyShoppingListBtn');
const original = btn.textContent;
const success = await copyTextRobust(text);
btn.textContent = success ? tk('shop.copiedCheck') : tk('shop.copyFailed');
setTimeout(() => { btn.textContent = original; }, success ? 1600 : 3000);
});
if (navigator.share) {
document.getElementById('shareShoppingListBtn').classList.remove('hidden');
document.getElementById('shareShoppingListBtn').addEventListener('click', async () => {
const from = document.getElementById('shoppingListFrom').value;
const to = document.getElementById('shoppingListTo').value;
const text = buildShoppingListText(from, to);
const combined = !currentShoppingListId && currentShoppingPlanTaskId;
const list = getShoppingList(activeShoppingListId());
const title = combined
? tk('shop.shareTitle') + ' – ' + shoppingCombinedListIds().map(id => getShoppingList(id).name || '').join(', ')
: tk('shop.shareTitle') + (list ? ' – ' + list.name : '');
try { await navigator.share({ title, text }); } catch (e) {   }
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('shoppinginput');

;/* js/recipes.js */


function isPlannedThisWeek(recipeId) {
const { monday, sunday } = actualCurrentWeekRange();
const from = isoDate(monday), to = isoDate(sunday);
return mealPlan.some(p => p.recipeId === recipeId && p.date >= from && p.date <= to);
}

function plannedRecipeIdsThisWeek() {
const { monday, sunday } = actualCurrentWeekRange();
const from = isoDate(monday), to = isoDate(sunday);
const ids = new Set();
(mealPlan || []).forEach(p => { if (p && p.recipeId && p.date >= from && p.date <= to) ids.add(String(p.recipeId)); });
return ids;
}


let recipeFilterCategory = '';
let recipeFilterTool = '';
let recipeSearch = '';
let recipeSearchDebounce = null;

let recipeFavoritesFilterActive = false;


const RECIPE_HEART_SVG = '<svg viewBox="0 0 24 24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M20.84 4.61a5.5 5.5 0 0 0-7.78 0L12 5.67l-1.06-1.06a5.5 5.5 0 0 0-7.78 7.78l1.06 1.06L12 21.23l7.78-7.78 1.06-1.06a5.5 5.5 0 0 0 0-7.78z"/></svg>';
function recipeFavKey(r) {
if (!r) return '';
const p = r.publicEntry;
if (p) return p.own && p.recipeId ? String(p.recipeId) : 'pub:' + p.id;
return String(r.id);
}
let recipeFavSetCache = null;
function recipeFavSet() {
const arr = Array.isArray(recipeFavorites) ? recipeFavorites : [];
if (!recipeFavSetCache || recipeFavSetCache.arr !== arr || recipeFavSetCache.len !== arr.length) {
const set = new Set();
arr.forEach(f => { if (f && f.id != null) set.add(f.id); });
recipeFavSetCache = { arr, len: arr.length, set };
}
return recipeFavSetCache.set;
}
function isRecipeFavorite(key) {
return !!key && recipeFavSet().has(key);
}
function setRecipeFavorite(key, on) {
if (!key) return;
const has = isRecipeFavorite(key);
if (on && !has) recipeFavorites.push({ id: key, at: Date.now() });
else if (!on && has) recipeFavorites = recipeFavorites.filter(f => f.id !== key);
}
function recipeFavButtonHtml(key, extraClass = '') {
const fav = isRecipeFavorite(key);
return `<span role="button" tabindex="0" class="recipe-fav-btn ${extraClass} ${fav ? 'is-fav' : ''}" data-fav-key="${escapeHtml(key)}" aria-pressed="${fav}" aria-label="${escapeHtml(fav ? tk('recipe.unfavourite') : tk('recipe.markFavourite'))}" title="${escapeHtml(fav ? tk('recipe.favourite') : tk('recipe.markFavourite'))}">${RECIPE_HEART_SVG}</span>`;
}
function refreshRecipeFavButtons(key) {
const fav = isRecipeFavorite(key);
document.querySelectorAll('.recipe-fav-btn[data-fav-key]').forEach(el => {
if (el.dataset.favKey !== key) return;
el.classList.toggle('is-fav', fav);
el.setAttribute('aria-pressed', String(fav));
el.setAttribute('aria-label', fav ? tk('recipe.unfavourite') : tk('recipe.markFavourite'));
el.title = fav ? tk('recipe.favourite') : tk('recipe.markFavourite');
});
}
function toggleRecipeFavorite(key) {
if (!key) return;
setRecipeFavorite(key, !isRecipeFavorite(key));
persistState();
refreshRecipeFavButtons(key);

const detail = document.getElementById('recipeDetailView');
const detailOpen = detail && !detail.classList.contains('hidden');
if (!detailOpen && (recipeFavoritesFilterActive || currentView === 'overview')) renderRecipesForCurrentView();
else if (!detailOpen && currentView === 'recipes') renderRecipeFavSlider();
}

function wireRecipeFavButtons(container) {
if (!container || container.dataset.rfWired === '1') return;
container.dataset.rfWired = '1';
const favBtnOf = (e) => {
const btn = e.target && e.target.closest ? e.target.closest('.recipe-fav-btn[data-fav-key]') : null;
if (!btn || !container.contains(btn) || btn.classList.contains('recipe-fav-badge') || btn.id === 'recipeDetailFavBtn') return null;
return btn;
};
container.addEventListener('click', (e) => {
const btn = favBtnOf(e);
if (!btn) return;
e.preventDefault(); e.stopPropagation();
toggleRecipeFavorite(btn.dataset.favKey);
});
container.addEventListener('keydown', (e) => {
if (e.key !== 'Enter' && e.key !== ' ') return;
const btn = favBtnOf(e);
if (!btn) return;
e.preventDefault(); e.stopPropagation();
toggleRecipeFavorite(btn.dataset.favKey);
});
}
function sortedRecipes(source = recipes) {
let arr = [...source];
if (recipeFavoritesFilterActive) arr = arr.filter(r => isRecipeFavorite(recipeFavKey(r)));
if (recipeFilterCategory) arr = arr.filter(r => (r.categories || []).includes(recipeFilterCategory));
if (recipeFilterTool) arr = arr.filter(r => (r.tools || []).includes(recipeFilterTool));
const q = recipeSearch.trim().toLowerCase();
if (q) arr = arr.filter(r => recipeSearchText(r).includes(q));
if (typeof rpFilterRecipes === 'function') arr = rpFilterRecipes(arr); 
const sortEl = document.getElementById('recipeSort');
const how = sortEl ? sortEl.value : '';

if (typeof rpSortRecipes === 'function' && (how === 'rated' || how === 'longAgo' || how === 'cheapest')) return rpSortRecipes(arr, how);
const coll = new Intl.Collator(sysLocale());
switch (how) {
case 'title': arr.sort((a, b) => coll.compare(a.title, b.title)); break;
case 'fastest': arr.sort((a, b) => totalTime(a) - totalTime(b)); break;
case 'planned': {
const plannedIds = plannedRecipeIdsThisWeek();
arr.sort((a, b) => (plannedIds.has(String(b.id)) ? 1 : 0) - (plannedIds.has(String(a.id)) ? 1 : 0) || coll.compare(a.title, b.title));
break;
}
default: arr.sort((a, b) => (b.createdAt || 0) - (a.createdAt || 0));
}
return arr;
}


let recipeListSource = 'own'; 
let publicRecipes = []; 
let publicRecipesLoadedAt = 0;
let publicRecipesLoading = false;
let publicRecipesError = '';
const PUBLIC_RECIPES_MAX_AGE_MS = 60 * 1000;
function setRecipeListSource(source) {
recipeListSource = source === 'public' ? 'public' : 'own';
document.querySelectorAll('.recipe-source-btn').forEach(b => b.classList.toggle('active', b.dataset.source === recipeListSource));
if (recipeListSource === 'public') loadPublicRecipes(false);
renderRecipesForCurrentView();
}
document.querySelectorAll('.recipe-source-btn').forEach(btn => {
btn.addEventListener('click', () => setRecipeListSource(btn.dataset.source));
});
async function loadPublicRecipes(force) {
if (publicRecipesLoading) return;
if (!force && publicRecipesLoadedAt && Date.now() - publicRecipesLoadedAt < PUBLIC_RECIPES_MAX_AGE_MS) return;
publicRecipesLoading = true;
publicRecipesError = '';
try {
const res = await apiFetch('/api/pinn/recipes/public', { cache: 'no-store' });
const body = await res.json().catch(() => ({}));
if (res.status === 404) {
publicRecipesError = tk('recipe.pub.noHook');
} else {
publicRecipes = Array.isArray(body.recipes) ? body.recipes : [];
if (body.error) publicRecipesError = tk('recipe.pub.loadFailedMsg', { msg: body.error });
}
publicRecipesLoadedAt = Date.now();
} catch (err) {
publicRecipesError = tk('recipe.pub.offline');
publicRecipesLoadedAt = Date.now(); 
} finally {
publicRecipesLoading = false;
}
const detail = document.getElementById('recipeDetailView');
if (currentView === 'recipes' && recipeListSource === 'public' && detail && detail.classList.contains('hidden')) {
renderRecipesForCurrentView();
} else if (currentView === 'recipes' && detail && detail.classList.contains('hidden')) {
renderRecipeFavSlider();
}
}

function publicEntryToRecipe(p) {
const d = (p && p.data) || {};
return {
id: 'pub:' + p.id,
title: d.title || tk('recipe.untitled'),
ingredients: Array.isArray(d.ingredients) ? d.ingredients : [],
steps: Array.isArray(d.steps) ? d.steps : [],
servings: d.servings || 2,
prepTime: d.prepTime || 0,
cookTime: d.cookTime || 0,
categories: Array.isArray(d.categories) ? d.categories : [],
tools: Array.isArray(d.tools) ? d.tools : [], 
image: d.image || null,
imageFrame: normRecipeImageFrame(d.imageFrame),
createdAt: d.createdAt || Date.parse(p.updated) || 0,
publicEntry: p,
};
}


function publicRecipeOriginLabel(p) {
if (!p) return '';
if (p.orphaned) return tk('recipe.pub.poolFamily') + (p.origin ? ' ' + tk('recipe.pub.originally', { name: p.origin }) : '');
return tk('recipe.pub.family', { name: p.family || '' });
}
function adoptedCopyOf(p) {
return recipes.find(r => r.source && r.source.publicId === p.id) || null;
}
function blobToDataUrl(blob) {
return new Promise((resolve, reject) => {
const fr = new FileReader();
fr.onload = () => resolve(fr.result);
fr.onerror = () => reject(new Error(tk('recipe.imageUnreadable')));
fr.readAsDataURL(blob);
});
}



async function adoptPublicRecipe(p, btn) {
const already = adoptedCopyOf(p);
if (already) return already;
const d = p.data || {};
const btnLabel = btn ? btn.textContent : '';
if (btn) { btn.disabled = true; btn.textContent = tk('recipe.pub.adopting'); }
try {
let image = null;
let imageRecordId = null;
if (d.image) {
try {
const res = await fetch(d.image, { cache: 'no-store' });
if (!res.ok) throw new Error('HTTP ' + res.status);
const up = await uploadRecipeImage(await blobToDataUrl(await res.blob()));
image = up.path;
imageRecordId = up.recordId;
} catch (err) {
console.warn('Could not copy the image of the public recipe:', err);
}
}
const lower = v => String(v || '').trim().toLowerCase();
const tools = [];
(Array.isArray(d.tools) ? d.tools : []).forEach(label => {
const t = kitchenTools.find(k => lower(k.label) === lower(label));
if (t && !tools.includes(t.id)) tools.push(t.id);
});
const categories = [];
(Array.isArray(d.categories) ? d.categories : []).forEach(c => {
const own = recipeCategories.find(x => lower(x) === lower(c));
if (own && !categories.includes(own)) categories.push(own);
});
const copy = {
id: 'r' + Date.now(),
title: d.title || tk('recipe.untitled'),
ingredients: Array.isArray(d.ingredients) ? [...d.ingredients] : [],
steps: Array.isArray(d.steps) ? [...d.steps] : [],
servings: d.servings || 2,
prepTime: d.prepTime || 0,
cookTime: d.cookTime || 0,
categories,
image,
imageRecordId,
tools,
createdAt: Date.now(),
public: false,
source: { publicId: p.id, family: p.orphaned ? 'Rezepte Familie' : (p.family || '') },
};
const adoptedFrame = image ? normRecipeImageFrame(d.imageFrame) : null;
if (adoptedFrame) copy.imageFrame = adoptedFrame;
recipes.unshift(copy);

if (isRecipeFavorite('pub:' + p.id)) setRecipeFavorite(copy.id, true);
saveRecipes();
return copy;
} finally {
if (btn) { btn.disabled = false; btn.textContent = btnLabel; }
}
}

const recipeSearchCache = typeof WeakMap !== 'undefined' ? new WeakMap() : null;
function recipeSearchText(r) {
if (recipeSearchCache) {
const hit = recipeSearchCache.get(r);
if (hit && hit.title === r.title && Date.now() - hit.at < 5000) return hit.text;
}
const text = [r.title || '', ...(r.categories || []), ...(r.ingredients || []).map(i => typeof i === 'string' ? i : '')].join(' ').toLowerCase();
if (recipeSearchCache) recipeSearchCache.set(r, { title: r.title, at: Date.now(), text });
return text;
}
function recipeIsFiltered() {
return !!(recipeFilterCategory || recipeFilterTool || recipeSearch.trim() || recipeFavoritesFilterActive || (typeof rpFilterActive === 'function' && rpFilterActive()));
}
function recipeOnlyFavoritesFilter() {
return recipeFavoritesFilterActive && !recipeFilterCategory && !recipeFilterTool && !recipeSearch.trim();
}

function renderRecipeFilters() {
const catSel = document.getElementById('recipeCategoryFilter');
const toolSel = document.getElementById('recipeToolFilter');
const cats = activeCategories();
const tools = kitchenTools.filter(t => t.active !== false);
if (recipeFilterCategory && !cats.includes(recipeFilterCategory)) recipeFilterCategory = '';
if (recipeFilterTool && !tools.some(t => t.id === recipeFilterTool)) recipeFilterTool = '';
catSel.innerHTML = '<option value="">' + escapeHtml(tk('pantry.allCategories')) + '</option>' + cats.map(c => `<option value="${escapeHtml(c)}">${escapeHtml(i18nT(c))}</option>`).join('');
toolSel.innerHTML = '<option value="">' + escapeHtml(tk('recipe.allTools')) + '</option>' + tools.map(t => `<option value="${escapeHtml(t.id)}">${escapeHtml(i18nT(t.label))}</option>`).join('');
catSel.value = recipeFilterCategory;
toolSel.value = recipeFilterTool;
toolSel.classList.toggle('hidden', !tools.length);
const fav = document.getElementById('recipeFavoritesToggle');
fav.classList.toggle('active', recipeFavoritesFilterActive);
fav.setAttribute('aria-pressed', String(recipeFavoritesFilterActive));
fav.textContent = (recipeFavoritesFilterActive ? '♥' : '♡') + ' ' + tk('recipe.favourites');
const search = document.getElementById('recipeSearchInput');
if (document.activeElement !== search && search.value !== recipeSearch) search.value = recipeSearch;
if (typeof rpRenderFilters === 'function') rpRenderFilters();
}
function renderRecipesForCurrentView() {
const titleEl = document.getElementById('recipeSectionTitle');
closeRecipeDetailPage();
const sourceToggle = document.getElementById('recipeSourceToggle');
sourceToggle.classList.toggle('hidden', currentView === 'overview');
sourceToggle.classList.toggle('flex', currentView !== 'overview');
document.querySelectorAll('.recipe-source-btn').forEach(b => b.classList.toggle('active', b.dataset.source === recipeListSource));
document.getElementById('recipeFilterBar').classList.toggle('hidden', currentView === 'overview');
if (currentView === 'overview') {
titleEl.textContent = tk('recipe.plannedThisWeek');
document.getElementById('recipeFavSliderWrap').classList.add('hidden');
document.getElementById('recipeCookSliderWrap').classList.add('hidden');
document.getElementById('recipeList').innerHTML = '';
renderRecipeWeekSlider();
const noneThisWeek = document.getElementById('recipeWeekSliderWrap').classList.contains('hidden');
document.getElementById('emptyRecipes').innerHTML = PinnUI.state({ icon: '🍽️', text: escapeHtml(tk('recipe.nothingThisWeek')) });
document.getElementById('emptyRecipes').classList.toggle('hidden', !noneThisWeek);
document.getElementById('recipeCount').textContent = '';
} else if (recipeListSource === 'public') {
titleEl.textContent = tk('recipe.publicTitle');
renderRecipeFilters();
renderPublicRecipeList();
} else {
titleEl.textContent = tk('recipe.title');
renderRecipeFilters();
renderFullRecipeList();
}
renderRecipeTrashButton(); 
}


function renderPublicRecipeList() {
const list = document.getElementById('recipeList');
lastRecipeListHtml = null;
const empty = document.getElementById('emptyRecipes');
const count = document.getElementById('recipeCount');
document.getElementById('recipeWeekSliderWrap').classList.add('hidden');
document.getElementById('recipeCookSliderWrap').classList.add('hidden');
document.getElementById('recipeFavSliderWrap').classList.add('hidden');
list.innerHTML = '';
if (!publicRecipesLoadedAt) {
count.textContent = '';
empty.innerHTML = PinnUI.loading(tk('recipe.pub.loading'));
empty.classList.remove('hidden');
loadPublicRecipes(false);
return;
}
loadPublicRecipes(false); 
const all = publicRecipes.map(publicEntryToRecipe);
const visible = sortedRecipes(all);
const isFiltered = recipeIsFiltered();
count.textContent = visible.length
? tk('recipe.pub.count', { n: visible.length }) + (isFiltered ? ' ' + tk('recipe.filteredOf', { total: all.length }) : '')
: '';
if (publicRecipesError) {
empty.innerHTML = PinnUI.state({ kind: 'error', icon: '⚠️', text: escapeHtml(publicRecipesError), actionLabel: escapeHtml(tk('common.retry')) });
empty.querySelector('.ui-state-action').onclick = () => { publicRecipesLoadedAt = 0; publicRecipesError = ''; renderPublicRecipeList(); };
} else if (visible.length) {
empty.innerHTML = '';
} else {
empty.innerHTML = PinnUI.state({ icon: '🍽️', text: escapeHtml(recipeOnlyFavoritesFilter() ? tk('recipe.pub.noFav') : isFiltered ? tk('recipe.pub.noneMatch') : tk('recipe.pub.none')) });
}
empty.classList.toggle('hidden', visible.length > 0 && !publicRecipesError);
visible.forEach(r => {
const p = r.publicEntry;
const copy = p.own ? null : adoptedCopyOf(p);
const card = document.createElement('div');
card.setAttribute('role', 'button');
card.tabIndex = 0;
card.className = 'recipe-card rp-list-card w-full text-left rounded-xl border border-ink/10 bg-white overflow-hidden px-4 py-3 flex items-start gap-3 cursor-pointer';
const timeLabel = totalTime(r) ? `🕐 ${formatRecipeDuration(totalTime(r))}` : null;
const sourceBadge = p.own
? '<span class="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-pine/10 text-pine">' + escapeHtml(tk('recipe.pub.yours')) + '</span>'
: `<span class="inline-block mt-1 text-[11px] text-ink/50">${escapeHtml(tk('lists.ofPerson', { name: publicRecipeOriginLabel(p) }))}</span>`;
let action = '';
if (!p.own) {
action = copy
? '<span class="px-2.5 py-1 rounded-lg text-[11px] text-pine bg-pine/10">' + escapeHtml(tk('recipe.pub.adopted')) + '</span>'
: '<button type="button" class="adopt-recipe px-2.5 py-1 rounded-lg border border-ink/15 text-[11px] text-ink/60 hover:text-pine hover:border-pine transition">' + escapeHtml(tk('recipe.pub.adopt')) + '</button>';
}
card.innerHTML = `
      <div class="recipe-thumb w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-ink/5">${r.image ? `<img src="${recipeImageSrc(r.image, true, r.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt="" data-pinn-rm-on-error${recipeImgStyleAttr(r)} />` : '<div class="w-full h-full grid place-items-center text-2xl opacity-30">🍽️</div>'}${recipeFavButtonHtml(recipeFavKey(r))}</div>
      <div class="flex-1 min-w-0">
        <div class="font-head text-base font-bold truncate">${escapeHtml(r.title)}</div>
        <div class="text-xs text-ink/40 mt-0.5">${escapeHtml(timeLabel || tk('recipe.ingredientsN', { n: r.ingredients.length }) + ' · ' + tk('recipe.stepsN', { n: r.steps.length }))}</div>
        ${sourceBadge}
        ${action ? `<div class="flex items-center gap-1.5 mt-2 flex-wrap">${action}</div>` : ''}
      </div>
    `;
const open = () => {
if (p.own) {
const own = recipes.find(x => x.id === p.recipeId);
if (own) { openRecipeDetailPage(own.id); return; }
}
openRecipeDetailPage(null, p);
};
card.addEventListener('click', (e) => {
if (e.target.closest('.adopt-recipe') || e.target.closest('.recipe-fav-btn')) return;
open();
});
wireRecipeFavButtons(card);
card.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.target.closest('.recipe-fav-btn')) open(); });
const adoptBtn = card.querySelector('.adopt-recipe');
if (adoptBtn) adoptBtn.addEventListener('click', async () => {
await adoptPublicRecipe(p, adoptBtn);
renderRecipesForCurrentView();
});
list.appendChild(card);
});
}


let lastRecipeListHtml = null;
function renderFullRecipeList() {
const list = document.getElementById('recipeList');
const empty = document.getElementById('emptyRecipes');
const count = document.getElementById('recipeCount');
const visible = sortedRecipes();
const isFiltered = recipeIsFiltered();
count.textContent = visible.length
? tk('recipe.count', { n: visible.length }) + (isFiltered ? ' ' + tk('recipe.filteredOf', { total: recipes.length }) : '')
: '';
empty.innerHTML = PinnUI.state({ icon: '🍽️', text: escapeHtml(!recipes.length ? tk('recipe.empty')
: recipeOnlyFavoritesFilter() ? tk('recipe.noFav')
: isFiltered ? tk('recipe.noneMatch') : tk('recipe.empty')) });
empty.classList.toggle('hidden', visible.length > 0);

const plannedIds = plannedRecipeIdsThisWeek();
const showBadges = typeof rpCardBadgesHtml === 'function';
const editLabel = escapeHtml(tk('common.edit'));
const unquantTitle = escapeHtml(tk('recipe.hasUnquantified'));
const plannedBadgeHtml = '<span class="inline-block mt-1 mr-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-mustard-50 text-mustard border border-mustard/30">' + escapeHtml(tk('recipe.plannedThisWeek')) + '</span>';
const publicBadgeHtml = '<span class="inline-block mt-1 px-1.5 py-0.5 rounded text-[10px] font-medium bg-pine/10 text-pine">' + escapeHtml(tk('recipe.public')) + '</span>';
const planTitle = escapeHtml(tk('recipe.planForDay'));
const planLabel = escapeHtml(tk('recipe.planShort'));
const html = visible.map(r => {
const timeLabel = totalTime(r) ? '\u23f1 ' + escapeHtml(formatRecipeDuration(totalTime(r))) : escapeHtml(tk('recipe.ingredientsN', { n: r.ingredients.length }) + ' \u00b7 ' + tk('recipe.stepsN', { n: r.steps.length }));
const plannedBadge = (plannedIds.has(String(r.id)) ? plannedBadgeHtml : '') + (r.public ? publicBadgeHtml : '');
const badges = showBadges ? rpCardBadgesHtml(r) : '';
const unquant = hasUnquantifiedIngredients(r.ingredients);
const thumb = r.image
? '<img src="' + recipeImageSrc(r.image, true, r.imageFrame) + '" loading="lazy" decoding="async" class="w-full h-full object-cover" alt=""' + recipeImgStyleAttr(r) + ' />'
: '<div class="w-full h-full grid place-items-center text-2xl opacity-30">\ud83c\udf7d\ufe0f</div>';
return '<div role="button" tabindex="0" class="recipe-card rp-list-card w-full cursor-pointer text-left rounded-xl border border-ink/10 bg-white overflow-hidden px-4 py-3 flex items-start gap-3" data-recipe-id="' + escapeHtml(String(r.id)) + '">'
+ '<div class="recipe-thumb w-20 h-20 rounded-lg overflow-hidden shrink-0 bg-ink/5">' + thumb + recipeFavButtonHtml(recipeFavKey(r)) + '</div>'
+ '<div class="flex-1 min-w-0">'
+ '<div class="font-head text-base font-bold truncate">' + escapeHtml(r.title) + '</div>'
+ '<div class="text-xs text-ink/50 mt-0.5">' + timeLabel + '</div>'
+ badges + plannedBadge
+ '<div class="flex items-center gap-1.5 mt-2 flex-wrap">'
+ '<button type="button" class="plan-recipe px-2.5 py-1 rounded-lg border border-ink/15 text-[11px] text-ink/60 hover:text-mustard hover:border-mustard transition" data-id="' + escapeHtml(String(r.id)) + '" title="' + planTitle + '">' + planLabel + '</button>'
+ '<button type="button" class="edit-recipe px-2.5 py-1 rounded-lg border border-ink/15 text-[11px] text-ink/60 hover:text-pine hover:border-pine transition" data-id="' + escapeHtml(String(r.id)) + '" title="' + (unquant ? unquantTitle : '') + '">' + (unquant ? '\u26a0\ufe0f ' : '') + editLabel + '</button>'
+ '</div>'
+ '</div>'
+ '</div>';
}).join('');
if (html !== lastRecipeListHtml || !list.firstElementChild) {
list.innerHTML = html;
lastRecipeListHtml = html;
wireRecipeFavButtons(list);
}

renderRecipeWeekSlider();
renderRecipeCookSlider();
renderRecipeFavSlider();
}

(function wireOwnRecipeList() {
const list = document.getElementById('recipeList');
list.addEventListener('click', (e) => {
const card = e.target.closest('.recipe-card');
if (!card || !card.dataset.recipeId) return;
if (e.target.closest('.edit-recipe')) { openRecipeModal(card.dataset.recipeId); return; }
if (e.target.closest('.plan-recipe')) { openMealModal(isoDate(new Date()), 'lunch', card.dataset.recipeId); return; }
if (e.target.closest('.recipe-fav-btn')) return;
openRecipeDetailPage(card.dataset.recipeId);
});
list.addEventListener('keydown', (e) => {
if (e.key !== 'Enter' && e.key !== ' ') return;
const card = e.target && e.target.closest ? e.target.closest('.recipe-card') : null;
if (!card || !card.dataset.recipeId || e.target !== card || e.target.closest('.recipe-fav-btn')) return;
e.preventDefault();
openRecipeDetailPage(card.dataset.recipeId);
});
})();



function renderRecipeFavSlider() {
const wrap = document.getElementById('recipeFavSliderWrap');
const slider = document.getElementById('recipeFavSlider');
if (currentView !== 'recipes' || recipeListSource !== 'own' || recipeIsFiltered()) {
wrap.classList.add('hidden');
return;
}
const favs = [...recipeFavorites].sort((a, b) => (b.at || 0) - (a.at || 0));
if (favs.some(f => String(f.id).startsWith('pub:')) && !publicRecipesLoadedAt) loadPublicRecipes(false);
const items = [];
const pubByKey = new Map(publicRecipes.map(x => ['pub:' + x.id, x]));
const ownById = new Map(recipes.map(x => [String(x.id), x]));
favs.forEach(f => {
const key = String(f.id);
if (key.startsWith('pub:')) {
const p = pubByKey.get(key);
if (p) items.push({ recipe: publicEntryToRecipe(p), publicEntry: p, key });
} else {
const r = ownById.get(key);
if (r) items.push({ recipe: r, publicEntry: null, key });
}
});
if (!items.length) {
wrap.classList.add('hidden');
slider.innerHTML = '';
return;
}
wrap.classList.remove('hidden');
const edgeSpacer = `<div class="shrink-0" style="width:${WEEK_SLIDER_PEEK_PX}px" aria-hidden="true"></div>`;
slider.innerHTML = edgeSpacer + items.map((it, i) => {
const r = it.recipe;
const time = totalTime(r) ? `🕐 ${formatRecipeDuration(totalTime(r))}` : tk('recipe.ingredientsN', { n: r.ingredients.length });
return `
      <button type="button" class="fav-slider-card shrink-0 w-32 text-left rounded-xl border border-ink/10 bg-white p-2" data-index="${i}" style="scroll-snap-align: start;">
        <div class="recipe-thumb w-full aspect-square rounded-lg overflow-hidden bg-ink/5">${recipeFavButtonHtml(it.key, 'recipe-fav-badge')}${r.image ? `<img src="${recipeImageSrc(r.image, true, r.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt="" data-pinn-rm-on-error${recipeImgStyleAttr(r)} />` : '<div class="w-full h-full grid place-items-center text-2xl opacity-30">🍽️</div>'}</div>
        <div class="font-head text-sm font-bold mt-1.5 line-clamp-2 leading-tight min-h-[2.25rem]">${escapeHtml(r.title)}</div>
        <div class="text-[11px] text-ink/40 mt-0.5 min-h-[1rem]">${time}</div>
      </button>
    `;
}).join('') + edgeSpacer;
slider.querySelectorAll('.fav-slider-card').forEach(btn => {
btn.addEventListener('click', () => {
const it = items[Number(btn.dataset.index)];
if (!it) return;
if (it.publicEntry) openRecipeDetailPage(null, it.publicEntry);
else openRecipeDetailPage(it.recipe.id);
});
});
}








let weekSliderNeedsAutoScroll = true;



let weekSliderLastPositionedDate = null;
const WEEK_SLIDER_PEEK_PX = 28; 


const MEAL_COOKED_SVG = '<svg viewBox="0 0 24 24" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"/></svg>';
function mealCookedButtonHtml(mealId) {
return `<span role="button" tabindex="0" class="meal-cooked-btn" data-meal-id="${escapeHtml(String(mealId))}" aria-label="${escapeHtml(tk('meal.markCooked'))}" title="${escapeHtml(tk('meal.cookedQ'))}">${MEAL_COOKED_SVG}</span>`;
}
function markMealCooked(mealId, btnEl) {
const entry = mealPlan.find(p => String(p.id) === String(mealId));
if (!entry) return;
const recipe = entry.recipeId ? recipes.find(r => r.id === entry.recipeId) : null;
const title = recipe ? recipe.title : (entry.title || tk('meal.thisMeal'));
if (btnEl) btnEl.classList.add('is-cooking');
if (!confirm(tk('meal.alreadyCooked', { name: title }))) {
if (btnEl) btnEl.classList.remove('is-cooking');
return;
}
entry.cooked = true;
entry.cookedAt = Date.now();
saveMealPlan();
const card = btnEl ? btnEl.closest('.week-slider-card') : null;
const rerender = () => renderRecipeWeekSlider();
if (card && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
card.classList.add('is-leaving');
setTimeout(rerender, 250);
} else rerender();
}
function renderRecipeWeekSlider() {
const wrap = document.getElementById('recipeWeekSliderWrap');
const slider = document.getElementById('recipeWeekSlider');
const { monday, sunday } = actualCurrentWeekRange();
const from = isoDate(monday), to = isoDate(sunday);



const refDate = new Date(); refDate.setDate(refDate.getDate() + dayOffset);
const refISO = isoDate(refDate);

const compactSlider = currentView === 'overview' && !isMobile();

const entries = mealPlan
.filter(p => p.date >= from && p.date <= to && !p.cooked)
.sort((a, b) => a.date === b.date
? (mealTypeRank(a.mealType) - mealTypeRank(b.mealType))
: a.date.localeCompare(b.date));
if (!entries.length || (currentView === 'recipes' && (recipeListSource !== 'own' || recipeIsFiltered()))) {
wrap.classList.add('hidden');
return;
}
wrap.classList.remove('hidden');



const edgeSpacer = `<div class="shrink-0" style="width:${WEEK_SLIDER_PEEK_PX}px" aria-hidden="true"></div>`;
const recipeById = new Map(recipes.map(r => [String(r.id), r]));
const weekLoc = sysLocale();
slider.innerHTML = edgeSpacer + entries.map(p => {
const recipe = p.recipeId ? (recipeById.get(String(p.recipeId)) || null) : null;
const title = recipe ? recipe.title : (p.title || tk('meal.noTitle'));
const dayLabel = new Date(p.date).toLocaleDateString(weekLoc, { weekday: 'short' });
return `
      <button type="button" class="week-slider-card shrink-0 ${compactSlider ? 'is-compact' : 'w-32 p-2'} text-left rounded-xl border border-ink/10 bg-white" data-recipe-id="${recipe ? recipe.id : ''}" data-meal-id="${escapeHtml(String(p.id))}" title="${escapeHtml(tk('meal.longPressHint'))}" style="scroll-snap-align: start;">
        <div class="recipe-thumb w-full aspect-square rounded-lg overflow-hidden bg-ink/5">${mealCookedButtonHtml(p.id)}${recipe && isRecipeFavorite(recipe.id) ? recipeFavButtonHtml(recipe.id, 'recipe-fav-badge') : ''}${recipe && recipe.image ? `<img src="${recipeImageSrc(recipe.image, true, recipe.imageFrame)}" loading="lazy" draggable="false" class="w-full h-full object-cover" alt=""${recipeImgStyleAttr(recipe)} />` : recipe ? '<div class="w-full h-full grid place-items-center text-2xl opacity-30">🍽️</div>' : `<img src="${NO_RECIPE_MEAL_IMAGE}" draggable="false" class="w-full h-full object-cover opacity-70" alt="" />`}</div>
        <div class="wsc-title font-head text-sm font-bold mt-1.5 line-clamp-2 leading-tight min-h-[2.25rem]">${escapeHtml(title)}</div>
        <div class="wsc-meta text-[11px] text-ink/40 mt-0.5 min-h-[1rem]" title="${mealTypeLabel(p.mealType, true)}">${dayLabel} · ${mealTypeIcon(p.mealType)}</div>
      </button>
    `;
}).join('') + edgeSpacer;
slider.querySelectorAll('.week-slider-card').forEach(btn => {

attachMealLongPress(btn, () => openMealActions(btn.dataset.mealId, btn));
btn.addEventListener('click', (e) => {
if (mealLongPressConsumed(btn)) { e.preventDefault(); return; }
if (e.target.closest('.meal-cooked-btn')) return;
if (btn.dataset.recipeId) openRecipeDetailPage(btn.dataset.recipeId);
else openMealActions(btn.dataset.mealId, btn); 
});
});
slider.querySelectorAll('.meal-cooked-btn[data-meal-id]').forEach(el => {
el.addEventListener('click', (e) => { e.preventDefault(); e.stopPropagation(); markMealCooked(el.dataset.mealId, el); });
el.addEventListener('keydown', (e) => {
if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); markMealCooked(el.dataset.mealId, el); }
});
});


if (currentView !== 'overview') return;




if (weekSliderNeedsAutoScroll || weekSliderLastPositionedDate !== refISO) {
weekSliderNeedsAutoScroll = false;
weekSliderLastPositionedDate = refISO;
const refIndex = entries.findIndex(p => p.date >= refISO);
const scrollToIndex = refIndex === -1 ? 0 : refIndex;
requestAnimationFrame(() => {

const targetCard = slider.children[scrollToIndex + 1];
if (!targetCard) return;


slider.scrollLeft = targetCard.offsetLeft - slider.offsetLeft - WEEK_SLIDER_PEEK_PX;
});
}
}
 
let recipeDetailCurrentServings = 2;


let recipeDetailCurrent = null;
let recipeDetailSetServings = null;

function openRecipeDetailPage(recipeId, publicEntry = null) {
const r = publicEntry ? publicEntryToRecipe(publicEntry) : recipes.find(x => x.id === recipeId);
if (!r) return;
const isForeign = !!publicEntry;
recipeDetailCurrent = isForeign ? { pub: publicEntry.id } : { id: r.id };
document.getElementById('recipeListHeader').classList.add('hidden');
document.getElementById('recipeListContainer').classList.add('hidden');
document.getElementById('recipeDetailView').classList.remove('hidden');
document.getElementById('recipeDetailBackLabel').textContent = currentView === 'overview' ? tk('recipe.backOverview') : tk('recipe.title');



recipeDetailOpenedFromOverview = currentView === 'overview';
if (recipeDetailOpenedFromOverview) {

Object.keys(OVERVIEW_SECTION_IDS).filter(k => k !== 'meals').forEach(k => { const el = document.getElementById(OVERVIEW_SECTION_IDS[k]); if (el) el.classList.add('hidden'); });

overviewUndock();
const mainGrid = document.getElementById('mainGrid');
const recipeSection = document.getElementById('recipeSection');
mainGrid.classList.remove('grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
mainGrid.style.gridTemplateRows = '';
mainGrid.style.gridTemplateColumns = '';

recipeSection.classList.remove('hidden', 'border-t');
recipeSection.style.gridColumn = '';
recipeSection.style.gridRow = '';
recipeSection.style.order = '';
}
const heroImg = document.getElementById('recipeDetailHeroImg');
const heroPlaceholder = document.getElementById('recipeDetailHeroPlaceholder');
if (r.image) {
heroImg.onerror = () => { heroImg.classList.add('hidden'); heroPlaceholder.classList.remove('hidden'); };
heroImg.src = r.image;
applyRecipeImageFrame(heroImg, r.imageFrame);
heroImg.classList.remove('hidden');
heroPlaceholder.classList.add('hidden');
} else {
heroImg.classList.add('hidden');
heroPlaceholder.classList.remove('hidden');
}
document.getElementById('recipeDetailTitle').textContent = r.title;

const detailFavBtn = document.getElementById('recipeDetailFavBtn');
const detailFavKey = recipeFavKey(r);
detailFavBtn.dataset.favKey = detailFavKey;
refreshRecipeFavButtons(detailFavKey);
detailFavBtn.onclick = (e) => { e.stopPropagation(); toggleRecipeFavorite(detailFavKey); };
detailFavBtn.onkeydown = (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); toggleRecipeFavorite(detailFavKey); } };
const metaParts = [];
if (totalTime(r)) metaParts.push(`🕐 ${formatRecipeDuration(totalTime(r))}`);
metaParts.push(escapeHtml(tk('recipe.ingredientsN', { n: r.ingredients.length })));
if (isPlannedThisWeek(r.id)) metaParts.push('<span class="text-mustard font-medium">' + escapeHtml(tk('recipe.plannedThisWeek')) + '</span>');
document.getElementById('recipeDetailMeta').innerHTML = metaParts.map(p => `<span>${p}</span>`).join('');
const catWrap = document.getElementById('recipeDetailCategories');
catWrap.innerHTML = (r.categories || []).map(c => `<span class="px-2.5 py-1 rounded-full text-[11px] font-medium bg-pine/10 text-pine">${escapeHtml(i18nT(c))}</span>`).join('');
const toolLabels = isForeign
? (r.tools || []).filter(Boolean)
: (r.tools || []).map(id => kitchenToolById(id)).filter(Boolean).map(t => t.label);
const sourceEl = document.getElementById('recipeDetailSource');
let sourceText = '';
if (isForeign) sourceText = tk('recipe.pub.from', { name: publicRecipeOriginLabel(publicEntry) });
else if (r.public) sourceText = tk('recipe.pub.shared');
else if (r.source && r.source.family) sourceText = r.source.family === 'Rezepte Familie' ? tk('recipe.pub.adoptedPool') : tk('recipe.pub.adoptedFrom', { name: r.source.family });
sourceEl.textContent = sourceText;
sourceEl.classList.toggle('hidden', !sourceText);
document.getElementById('recipeDetailToolsWrap').classList.toggle('hidden', !toolLabels.length);
document.getElementById('recipeDetailTools').textContent = toolLabels.join(', ');
document.getElementById('recipeDetailSteps').innerHTML = renderRecipeItemsHtml(r.steps, true);
const baseServings = r.servings || 2;
recipeDetailCurrentServings = baseServings;
function renderDetailServings() {
document.getElementById('recipeDetailServingsLabel').textContent = tk('recipe.persons', { n: recipeDetailCurrentServings });
const factor = recipeDetailCurrentServings / baseServings;
document.getElementById('recipeDetailIngredients').innerHTML =
renderRecipeItemsHtml(r.ingredients, false, (line) => scaleIngredientLine(line, factor));
}
renderDetailServings();
recipeDetailSetServings = (n) => { recipeDetailCurrentServings = Math.max(1, Math.round(n) || baseServings); renderDetailServings(); };
document.getElementById('recipeDetailServingsMinus').onclick = () => {
recipeDetailCurrentServings = Math.max(1, recipeDetailCurrentServings - 1);
renderDetailServings();
};
document.getElementById('recipeDetailServingsPlus').onclick = () => {
recipeDetailCurrentServings++;
renderDetailServings();
};
const planBtn = document.getElementById('recipeDetailPlanBtn');
const editBtn = document.getElementById('recipeDetailEditBtn');
const deleteBtn = document.getElementById('recipeDetailDeleteBtn');
const adoptBtn = document.getElementById('recipeDetailAdoptBtn');
planBtn.classList.toggle('hidden', isForeign);
editBtn.classList.toggle('hidden', isForeign);
deleteBtn.classList.toggle('hidden', isForeign);
adoptBtn.classList.toggle('hidden', !isForeign);
if (isForeign) {
const copy = adoptedCopyOf(publicEntry);
adoptBtn.textContent = copy ? tk('recipe.pub.inMine') : tk('recipe.addToMine');
adoptBtn.disabled = false;
adoptBtn.onclick = async () => {
const own = adoptedCopyOf(publicEntry) || await adoptPublicRecipe(publicEntry, adoptBtn);
if (!own) return;
renderRecipesForCurrentView(); 
openRecipeDetailPage(own.id);
};
if (typeof rpDetailExtras === 'function') rpDetailExtras(r, publicEntry); 
ensureRecipeDetailExtras(r, publicEntry);
scrollRecipeDetailToTop();
return;
}
planBtn.onclick = () => openMealModal(isoDate(new Date()), 'lunch', r.id);
const detailEditBtn = document.getElementById('recipeDetailEditBtn');
const missingQty = hasUnquantifiedIngredients(r.ingredients);
detailEditBtn.textContent = (missingQty ? '⚠️ ' : '') + tk('common.edit');
detailEditBtn.title = missingQty ? tk('recipe.hasUnquantified') : '';
detailEditBtn.onclick = () => openRecipeModal(r.id);

document.getElementById('recipeDetailDeleteBtn').onclick = () => {
if (!r) return;
undoBegin(r.title);
if (!moveRecipeToTrash(r.id)) return;
closeRecipeDetailPage();
renderRecipesForCurrentView();
};
if (typeof rpDetailExtras === 'function') rpDetailExtras(r, null); 
ensureRecipeDetailExtras(r, null);
scrollRecipeDetailToTop();
}



function ensureRecipeDetailExtras(r, publicEntry) {
if (typeof rpDetailExtras === 'function' || typeof lazyEnsureGroup !== 'function') return;
lazyEnsureGroup('cooking').then(() => {
if (typeof rpDetailExtras !== 'function') return;
const cur = recipeDetailCurrent;
const same = publicEntry ? (cur && cur.pub === publicEntry.id) : (cur && cur.id === r.id);
const view = document.getElementById('recipeDetailView');
if (!same || !view || view.classList.contains('hidden')) return;
rpDetailExtras(r, publicEntry || null);
}).catch(() => { if (typeof lazyLoadFailed === 'function') lazyLoadFailed(); });
}





function scrollRecipeDetailToTop() {
const detail = document.getElementById('recipeDetailView');
if (!detail) return;
const active = document.activeElement;
if (active && active !== document.body && !detail.contains(active) && active.closest && active.closest('#recipeSection')) {
try { active.blur(); } catch (e) {   }
}
let userMoved = false;
const stop = () => { userMoved = true; };
const evts = ['touchstart', 'wheel', 'mousedown', 'keydown'];
evts.forEach(t => window.addEventListener(t, stop, { passive: true, capture: true }));
const reset = () => {
if (userMoved || detail.classList.contains('hidden')) return;
let el = detail;
while (el && el !== document.documentElement) {
if (el.scrollTop) el.scrollTop = 0;
el = el.parentElement;
}
const se = document.scrollingElement || document.documentElement;
if (se && se.scrollTop) se.scrollTop = 0;
if (window.scrollY) window.scrollTo(0, 0);
};
reset();
requestAnimationFrame(() => { reset(); requestAnimationFrame(reset); });
setTimeout(reset, 120);
setTimeout(reset, 350);
setTimeout(() => evts.forEach(t => window.removeEventListener(t, stop, { capture: true })), 600);
}
let recipeDetailOpenedFromOverview = false;
function closeRecipeDetailPage() {
recipeDetailCurrent = null;
recipeDetailSetServings = null;
document.getElementById('recipeDetailView').classList.add('hidden');
document.getElementById('recipeListHeader').classList.remove('hidden');
document.getElementById('recipeListContainer').classList.remove('hidden');
if (recipeDetailOpenedFromOverview) {
recipeDetailOpenedFromOverview = false;

if (currentView === 'overview') {
applyOverviewLayout();
applyMealCardLayout();
}
}
}
document.getElementById('recipeDetailBackBtn').addEventListener('click', () => {
closeRecipeDetailPage();

renderRecipesForCurrentView();
});
let expandedMealCardId = null;
function applyMealCardLayout() {
const mainGrid = document.getElementById('mainGrid');
if (!mainGrid) return;



if (currentView !== 'overview') {
mainGrid.style.gridTemplateColumns = '';
return;
}
let detailOpen = false;
try { detailOpen = recipeDetailOpenedFromOverview; } catch (e) { detailOpen = false; }
if (detailOpen || isMobile() || isPortraitOrientation()) return;

if (expandedMealCardId && overviewCalendarSide) {
mainGrid.style.gridTemplateColumns = overviewCalendarSide === 'links' ? '0.6fr minmax(0, 1.4fr)' : 'minmax(0, 1.4fr) 0.6fr';
} else {
mainGrid.style.gridTemplateColumns = overviewGridColumns;
}
}
function renderOverviewMealList() {
const list = document.getElementById('recipeList');
lastRecipeListHtml = null;
const empty = document.getElementById('emptyRecipes');
const count = document.getElementById('recipeCount');
list.innerHTML = '';
const { monday, sunday } = currentWeekRange();
let from, to, emptyText;
if (calendarMode === 'day') {
const d = new Date(); d.setDate(d.getDate() + dayOffset);
from = to = isoDate(d);
emptyText = tk('meal.noneDay');
} else {
from = isoDate(monday); to = isoDate(sunday);
emptyText = tk('meal.noneWeek');
}
empty.innerHTML = PinnUI.state({ icon: '🍽️', text: escapeHtml(emptyText) });
const entries = mealPlan
.filter(p => p.date >= from && p.date <= to)
.sort((a, b) => a.date === b.date ? (mealTypeRank(a.mealType) - mealTypeRank(b.mealType)) : a.date.localeCompare(b.date));
count.textContent = entries.length ? tk('shop.plannedMeals', { n: entries.length }) + ' · ' + tk('meal.dragHint') : '';
empty.classList.toggle('hidden', entries.length > 0);


if (expandedMealCardId && !entries.some(p => p.id === expandedMealCardId)) {
expandedMealCardId = null;
}
applyMealCardLayout();
entries.forEach(p => {
const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
const title = recipe ? recipe.title : (p.title || tk('meal.noTitle'));
const mealLabel = mealTypeLabel(p.mealType, true);
const dayLabel = new Date(p.date).toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'short' });
const isExpanded = expandedMealCardId === p.id;
const card = document.createElement('div');
card.className = 'recipe-card rounded-xl border border-ink/10 bg-white overflow-hidden fade-in cursor-grab active:cursor-grabbing';
card.innerHTML = `
      <button class="recipe-toggle w-full text-left px-3 py-2 flex items-center gap-2.5">
        <span class="text-ink/20 text-xs shrink-0" title="${escapeHtml(tk('meal.dragTitle'))}">⠿</span>
        <div class="w-9 h-9 rounded-lg overflow-hidden shrink-0 bg-ink/5" style="position: relative;">${recipe && recipe.image ? `<img src="${recipeImageSrc(recipe.image, true, recipe.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt=""${recipeImgStyleAttr(recipe)} />` : ''}</div>
        <div class="flex-1 min-w-0">
          <div class="font-head text-sm truncate">${escapeHtml(title)}</div>
        </div>
        <span class="chevron text-ink/30 text-xs shrink-0">${isExpanded ? '⌃' : '⌄'}</span>
      </button>
      <div class="recipe-body ${isExpanded ? '' : 'hidden'} px-4 pb-4 border-t border-ink/10 pt-3">
        <div class="text-xs text-ink/40 mb-3">${dayLabel} · ${mealLabel}</div>
        <h4 class="text-xs uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('cat.reassign.move'))}</h4>
        <div class="flex flex-wrap items-center gap-2 mb-4">
          <input type="date" class="move-day-select text-sm rounded-lg border border-ink/15 px-2 py-1.5" value="${p.date}" />
          <div class="flex items-center gap-1 bg-ink/5 rounded-full p-1 text-xs">
            ${MEAL_TYPES.map(t => `<button type="button" class="move-meal-btn px-3 py-1 rounded-full transition ${mealTypeInfo(p.mealType).id === t.id ? 'active' : ''}" data-meal="${t.id}">${t.icon} ${t.label}</button>`).join('')}
          </div>
          <button class="apply-move-btn px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90 transition">${escapeHtml(tk('cat.reassign.move'))}</button>
        </div>
        ${recipe ? `<div class="grid grid-cols-2 gap-4 mb-4">
          <div>
            <h4 class="text-xs uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('recipe.ingredients'))}</h4>
            ${renderRecipeItemsHtml(recipe.ingredients, false)}
          </div>
          <div>
            <h4 class="text-xs uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('recipe.method'))}</h4>
            ${renderRecipeItemsHtml(recipe.steps, true)}
          </div>
        </div>` : ''}
        <button class="del-planned-meal text-xs text-ink/40 hover:text-red-500 transition" data-id="${p.id}">${escapeHtml(tk('meal.remove'))}</button>
      </div>
    `;
attachMealDragSource(card, p.id);
let localMealType = p.mealType;
card.querySelectorAll('.move-meal-btn').forEach(btn => {
btn.addEventListener('click', () => {
localMealType = btn.dataset.meal;
card.querySelectorAll('.move-meal-btn').forEach(b => b.classList.toggle('active', b === btn));
});
});
card.querySelector('.recipe-toggle').addEventListener('click', () => {
expandedMealCardId = (expandedMealCardId === p.id) ? null : p.id;
renderOverviewMealList();
});
card.querySelector('.apply-move-btn').addEventListener('click', () => {
const newDate = card.querySelector('.move-day-select').value;
if (p.date !== newDate) { delete p.cooked; delete p.cookedAt; }
p.date = newDate;
p.mealType = localMealType;
saveMealPlan();
renderCalendar();
renderOverviewMealList();
});
card.querySelector('.del-planned-meal').addEventListener('click', (e) => {
e.stopPropagation();
undoBegin(title);
mealPlan = mealPlan.filter(x => x.id !== p.id);
saveMealPlan();
expandedMealCardId = null;
renderCalendar();
renderOverviewMealList();
});
list.appendChild(card);
});
}
document.getElementById('recipeSort').addEventListener('change', () => renderRecipesForCurrentView());
document.getElementById('recipeSearchInput').addEventListener('input', (e) => {
recipeSearch = e.target.value;
clearTimeout(recipeSearchDebounce);

recipeSearchDebounce = setTimeout(renderRecipesForCurrentView, 220);
});
document.getElementById('recipeFavoritesToggle').addEventListener('click', () => { recipeFavoritesFilterActive = !recipeFavoritesFilterActive; renderRecipesForCurrentView(); });
document.getElementById('recipeCategoryFilter').addEventListener('change', (e) => { recipeFilterCategory = e.target.value; renderRecipesForCurrentView(); });
document.getElementById('recipeToolFilter').addEventListener('change', (e) => { recipeFilterTool = e.target.value; renderRecipesForCurrentView(); });
document.getElementById('openRecipeSettingsBtn').addEventListener('click', () => openCategorySettingsModal('recipeSettingsModal'));

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipes');

;/* js/recipeactions.js */


const RECIPE_TRASH_DAYS = 30; 
const RECIPE_TRASH_MS = RECIPE_TRASH_DAYS * 24 * 60 * 60 * 1000;
const RECIPE_TRASH_DAY_MS = 24 * 60 * 60 * 1000;
 

function recipeTrashEntries() {
const now = Date.now();
return (Array.isArray(recipeTrash) ? recipeTrash : [])
.filter(x => x && x.id && x.recipe && (Number(x.deletedAt) || 0) + RECIPE_TRASH_MS > now)
.sort((a, b) => (Number(b.deletedAt) || 0) - (Number(a.deletedAt) || 0));
}

function moveRecipeToTrash(recipeId) {
const r = recipes.find(x => String(x.id) === String(recipeId));
if (!r) return false;
const clone = (v) => JSON.parse(JSON.stringify(v));
const meals = mealPlan.filter(p => p.recipeId === r.id);
const u = currentUser();
recipeTrash = (Array.isArray(recipeTrash) ? recipeTrash : []).filter(x => x && String(x.id) !== String(r.id));
recipeTrash.push({
id: r.id,
recipe: clone(r),
meals: clone(meals),
favorite: isRecipeFavorite(String(r.id)),
deletedAt: Date.now(),
by: (u && u.username) || '',
});
recipes = recipes.filter(x => x.id !== r.id);
setRecipeFavorite(String(r.id), false);
mealPlan = mealPlan.filter(p => p.recipeId !== r.id);
saveRecipes(); 
try { renderCalendar(); } catch (e) {   }
return true;
}

function restoreRecipeFromTrash(id) {
const entry = recipeTrash.find(x => x && String(x.id) === String(id));
if (!entry) return;
if (!recipes.some(r => String(r.id) === String(entry.id))) recipes.push(entry.recipe);
(Array.isArray(entry.meals) ? entry.meals : []).forEach(m => {
if (m && m.id && !mealPlan.some(p => String(p.id) === String(m.id))) mealPlan.push(m);
});
if (entry.favorite) setRecipeFavorite(String(entry.id), true);
recipeTrash = recipeTrash.filter(x => x !== entry);
saveRecipes();
try { renderCalendar(); } catch (e) {   }
renderRecipesForCurrentView();
renderRecipeTrashList();
}

function deleteTrashImage(entry) {
const recId = entry && entry.recipe && entry.recipe.imageRecordId;
if (!recId) return;
const usedElsewhere = recipes.some(r => r.imageRecordId === recId)
|| recipeTrash.some(x => x !== entry && x && x.recipe && x.recipe.imageRecordId === recId);
if (!usedElsewhere) deleteRecipeImageRecord(recId);
}
function deleteRecipeForever(id) {
const entry = recipeTrash.find(x => x && String(x.id) === String(id));
if (!entry) return;
if (!confirm(tk('recipe.trash.confirmForever', { name: entry.recipe.title || tk('meal.noTitle') }))) return;
removeRecipeForever(id);
}

function removeRecipeForever(id) {
const entry = recipeTrash.find(x => x && String(x.id) === String(id));
if (!entry) return;
deleteTrashImage(entry);
recipeTrash = recipeTrash.filter(x => x !== entry);
saveRecipes();
renderRecipeTrashButton();
renderRecipeTrashList();
}
function emptyRecipeTrash() {
const all = recipeTrash.filter(x => x && x.recipe);
if (!all.length) return;
if (!confirm(tk('recipe.trash.confirmEmpty', { n: all.length }))) return;
all.forEach(deleteTrashImage);
recipeTrash = [];
saveRecipes();
renderRecipeTrashButton();
renderRecipeTrashList();
}


function purgeRecipeTrash() {
try {
if (!familyRecordId || !Array.isArray(recipeTrash) || !recipeTrash.length) return;
if (isCurrentUserGuest() || childLockActive()) return;
if (navigator.onLine === false) return;
} catch (e) { return; }
const now = Date.now();
const expired = recipeTrash.filter(x => !x || !x.recipe || (Number(x.deletedAt) || 0) + RECIPE_TRASH_MS <= now);
if (!expired.length) return;
expired.forEach(x => { if (x && x.recipe) deleteTrashImage(x); });
recipeTrash = recipeTrash.filter(x => !expired.includes(x));
saveRecipes();
renderRecipeTrashButton();
}
setTimeout(() => {
purgeRecipeTrash();
setInterval(purgeRecipeTrash, 60 * 60 * 1000);
}, 20 * 1000);

function renderRecipeTrashButton() {
const btn = document.getElementById('recipeTrashBtn');
if (!btn) return;
const n = recipeTrashEntries().length;
const show = currentView === 'recipes' && recipeListSource === 'own' && n > 0;
btn.classList.toggle('hidden', !show);
if (show) btn.textContent = tk('recipe.trash.button', { n });
}
function renderRecipeTrashList() {
const modal = document.getElementById('recipeTrashModal');
if (!modal || modal.classList.contains('hidden')) return;
const list = document.getElementById('recipeTrashList');
const entries = recipeTrashEntries();
const locked = childLockActive();
document.getElementById('recipeTrashEmpty').classList.toggle('hidden', entries.length > 0);
document.getElementById('recipeTrashEmptyAllBtn').classList.toggle('hidden', !entries.length || locked);
const now = Date.now();
list.innerHTML = entries.map(x => {
const r = x.recipe;
const date = new Date(Number(x.deletedAt) || now).toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
const daysLeft = Math.max(1, Math.ceil(((Number(x.deletedAt) || now) + RECIPE_TRASH_MS - now) / RECIPE_TRASH_DAY_MS));
const when = x.by ? tk('recipe.trash.deletedBy', { date, name: x.by }) : tk('recipe.trash.deletedOn', { date });
const thumb = r.image
? `<img src="${recipeImageSrc(r.image, true, r.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt=""${recipeImgStyleAttr(r)} />`
: '<div class="w-full h-full grid place-items-center text-lg opacity-30">🍽️</div>';
return `<div class="recipe-trash-row" data-id="${escapeHtml(String(x.id))}">
      <div class="w-12 h-12 rounded-lg overflow-hidden shrink-0 bg-ink/5" style="position: relative;">${thumb}</div>
      <div class="flex-1 min-w-0">
        <div class="font-head text-sm font-bold truncate">${escapeHtml(r.title || tk('meal.noTitle'))}</div>
        <div class="text-[11px] text-ink/40">${escapeHtml(when)} · ${escapeHtml(tk('recipe.trash.daysLeft', { n: daysLeft }))}</div>
      </div>
      ${locked ? '' : `<div class="flex flex-col items-end gap-1 shrink-0">
        <button type="button" class="trash-restore px-2.5 py-1 rounded-lg bg-pine text-white text-[11px] font-medium hover:bg-pine/90 transition">${escapeHtml(tk('recipe.trash.restore'))}</button>
        <button type="button" class="trash-forever text-[11px] text-ink/40 hover:text-red-500 transition">${escapeHtml(tk('recipe.trash.deleteForever'))}</button>
      </div>`}
    </div>`;
}).join('');
list.querySelectorAll('.recipe-trash-row').forEach(row => {
const id = row.dataset.id;
const restore = row.querySelector('.trash-restore');
const forever = row.querySelector('.trash-forever');
if (restore) restore.addEventListener('click', () => restoreRecipeFromTrash(id));
if (forever) forever.addEventListener('click', () => deleteRecipeForever(id));
});
}
function openRecipeTrashModal() {
document.getElementById('recipeTrashModal').classList.remove('hidden');
renderRecipeTrashList();
}
function closeRecipeTrashModal() {
document.getElementById('recipeTrashModal').classList.add('hidden');
renderRecipeTrashButton();
}
document.getElementById('recipeTrashBtn').addEventListener('click', openRecipeTrashModal);
document.getElementById('closeRecipeTrashBtn').addEventListener('click', closeRecipeTrashModal);
document.getElementById('recipeTrashDoneBtn').addEventListener('click', closeRecipeTrashModal);
document.getElementById('recipeTrashEmptyAllBtn').addEventListener('click', emptyRecipeTrash);
document.getElementById('recipeTrashModal').addEventListener('click', (e) => {
if (e.target.id === 'recipeTrashModal') closeRecipeTrashModal();
});
 
const MEAL_HOLD_MS = 480;
const MEAL_HOLD_TOLERANCE = 10;


function attachMealLongPress(el, onLongPress) {
let timer = null;
let startX = 0, startY = 0;
const cancel = () => {
clearTimeout(timer);
timer = null;
el.classList.remove('is-pressing');
};
const fire = () => {
cancel();
el._mealLongPress = true;
try { if (navigator.vibrate) navigator.vibrate(12); } catch (e) {   }
onLongPress();
};
el.addEventListener('pointerdown', (e) => {
if (e.pointerType === 'mouse' && e.button !== 0) return;
el._mealLongPress = false;
startX = e.clientX; startY = e.clientY;
cancel();
el.classList.add('is-pressing');
timer = setTimeout(fire, MEAL_HOLD_MS);
});
el.addEventListener('pointermove', (e) => {
if (!timer) return;
if (Math.abs(e.clientX - startX) > MEAL_HOLD_TOLERANCE || Math.abs(e.clientY - startY) > MEAL_HOLD_TOLERANCE) cancel();
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(type => el.addEventListener(type, cancel));
el.addEventListener('contextmenu', (e) => {
e.preventDefault();
if (el._mealLongPress || !document.getElementById('mealActionsModal').classList.contains('hidden')) return;
fire();
});
}

function mealLongPressConsumed(el) {
if (!el._mealLongPress) return false;
el._mealLongPress = false;
return true;
}
 
function closeMealActions() {
document.getElementById('mealActionsModal').classList.add('hidden');
}
function openMealActions(mealId, cardEl) {
const p = mealPlan.find(x => String(x.id) === String(mealId));
if (!p) return;
const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
const title = recipe ? recipe.title : (p.title || tk('meal.noTitle'));
const dayLabel = new Date(p.date).toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'short' });
const mealLabel = mealTypeLabel(p.mealType, true);
document.getElementById('mealActionsThumb').innerHTML = recipe && recipe.image
? `<img src="${recipeImageSrc(recipe.image, true, recipe.imageFrame)}" class="w-full h-full object-cover" alt=""${recipeImgStyleAttr(recipe)} />`
: recipe ? '<div class="w-full h-full grid place-items-center text-xl opacity-30">🍽️</div>'
: `<img src="${NO_RECIPE_MEAL_IMAGE}" class="w-full h-full object-cover opacity-70" alt="" />`;
document.getElementById('mealActionsTitle').textContent = title;
document.getElementById('mealActionsMeta').textContent = dayLabel + ' · ' + mealLabel
+ (p.servings ? ' · ' + tk('recipe.persons', { n: p.servings }) : '');
const locked = childLockActive();
const actions = [];
if (recipe) actions.push({ icon: '👁️', label: tk('meal.act.view'), run: () => openRecipeDetailPage(recipe.id) });
if (recipe && typeof kmOpen === 'function') actions.push({ icon: '👩‍🍳', label: tk('cook.start'), run: () => kmOpen(recipe, { servings: p.servings || recipe.servings, mealId: p.id }) });
if (!locked) {
if (recipe) actions.push({ icon: '✏️', label: tk('meal.act.edit'), run: () => openRecipeModal(recipe.id) });
actions.push({ icon: '📅', label: tk('meal.act.move'), run: () => openMealModal(p.date, p.mealType, p.recipeId || null, p.id) });
if (recipe) actions.push({ icon: '➕', label: tk('meal.act.again'), run: () => openMealModal(isoDate(new Date()), p.mealType, recipe.id) });
if (!p.cooked) actions.push({ icon: '✓', label: tk('meal.markCooked'), run: () => markMealCookedNow(p.id, cardEl) });
if (recipe && typeof rpPlanLeftovers === 'function') actions.push({ icon: '🍲', label: tk('rp.leftovers.plan'), run: () => rpPlanLeftovers(recipe.id, p.date, p.mealType) });
actions.push({
icon: '🗑️', label: tk('meal.remove'), danger: true,
run: () => {
undoBegin(title);
mealPlan = mealPlan.filter(x => x.id !== p.id);
saveMealPlan();
renderCalendar();
renderRecipesForCurrentView();
},
});
}
const list = document.getElementById('mealActionsList');
list.innerHTML = actions.map((a, i) => `<button type="button" class="meal-action-btn${a.danger ? ' is-danger' : ''}" data-act="${i}">
      <span class="mab-ico" aria-hidden="true">${a.icon}</span><span>${escapeHtml(a.label)}</span>
    </button>`).join('');
list.querySelectorAll('.meal-action-btn').forEach(btn => btn.addEventListener('click', () => {
const a = actions[Number(btn.dataset.act)];
closeMealActions();
if (a) a.run();
}));
document.getElementById('mealActionsModal').classList.remove('hidden');


if (typeof kmOpen !== 'function' && typeof lazyEnsureGroup === 'function') {
lazyEnsureGroup('cooking').then(() => {
const modal = document.getElementById('mealActionsModal');
if (typeof kmOpen === 'function' && modal && !modal.classList.contains('hidden')) openMealActions(mealId, cardEl);
}).catch(() => {   });
}
}

function markMealCookedNow(mealId, cardEl) {
const entry = mealPlan.find(p => String(p.id) === String(mealId));
if (!entry) return;
entry.cooked = true;
entry.cookedAt = Date.now();
saveMealPlan();
const rerender = () => renderRecipeWeekSlider();
if (cardEl && cardEl.isConnected && !window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
cardEl.classList.add('is-leaving');
setTimeout(rerender, 250);
} else rerender();
}
document.getElementById('mealActionsCancel').addEventListener('click', closeMealActions);
document.getElementById('mealActionsModal').addEventListener('click', (e) => {
if (e.target.id === 'mealActionsModal') closeMealActions();
});
document.addEventListener('keydown', (e) => {
if (e.key === 'Escape' && !document.getElementById('mealActionsModal').classList.contains('hidden')) closeMealActions();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('recipeactions');
