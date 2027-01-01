/* js/calendarview.js */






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
const _t0 = performance.now();
const base = new Date();
base.setFullYear(base.getFullYear() + yearOffset);
const year = base.getFullYear();
document.getElementById('periodLabel').classList.add('truncate');
document.getElementById('periodLabel').textContent = String(year);
const todayISO = isoDate(new Date());
const weekdayLabels = calWeekdayLabels('narrow');
const body = document.getElementById('calendarBody');
const _tMarks = performance.now();
const marks = calYearMarks(year);
const _tLayers = performance.now();
const meals = calShowMeals();


const eventDates = new Set(events.map(e => e.date));
const mealDates = meals ? new Set(mealPlan.map(p => p.date)) : null;
const _t1 = performance.now();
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
const _t2 = performance.now();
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
console.info('[pinn-prof] year view: setup ' + Math.round(_tMarks - _t0) + 'ms, yearMarks ' + Math.round(_tLayers - _tMarks) + 'ms, sets ' + Math.round(_t1 - _tLayers) + 'ms, html ' + Math.round(_t2 - _t1) + 'ms, listeners ' + Math.round(performance.now() - _t2) + 'ms (' + events.length + ' events, ' + Object.keys(marks).length + ' marked days)');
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

;
/* js/calendarlanes.js */



const CLN_MODES = [
['timeline', '🗓', 'cal.view.calendar'],
['list', '📋', 'cal.view.list'],
['rows', '🛤', 'cal.view.rows'],
['split', '🎛', 'cal.view.split'],
];
const CLN_LANE_ALL = '__all__';
let clnScrollMem = { key: '', left: 0, top: 0 }; 
let clnTimer = 0;
function clnIsLaneMode(mode) { return mode === 'rows' || mode === 'split'; }
function clnModeInfo(mode) { return CLN_MODES.find(x => x[0] === mode) || CLN_MODES[0]; }

function clnSyncModeBtn() {
const btn = document.getElementById('dayListToggleBtn');
if (!btn) return;
if (!CLN_MODES.some(x => x[0] === dayViewDisplayMode)) dayViewDisplayMode = 'timeline';
const info = clnModeInfo(dayViewDisplayMode);
if (btn.dataset.clnMode !== info[0]) {
btn.dataset.clnMode = info[0];
btn.textContent = info[1];
}
const label = tk('cal.view.switch', { name: tk(info[2]) });
btn.title = label;
btn.setAttribute('aria-label', label);
}
function clnCycleMode() {
const i = CLN_MODES.findIndex(x => x[0] === dayViewDisplayMode);
dayViewDisplayMode = CLN_MODES[(i + 1) % CLN_MODES.length][0];
calViewRemember('display', dayViewDisplayMode);
clnSyncModeBtn();
renderCalendar();
}

function clnLaneMembers() {
const all = Array.isArray(members) ? members : [];
return activeMemberFilter.size ? all.filter(m => activeMemberFilter.has(m.id)) : all.slice();
}

function clnLanesOf(ev, laneIds) {
const assigned = getAssignedMembersForEvent(ev);
const total = Array.isArray(members) ? members.length : 0;
if (!assigned.length || (total > 1 && assigned.length >= total)) return [CLN_LANE_ALL];
return assigned.map(m => m.id).filter(id => laneIds.has(id));
}
function clnIsAllDay(ev) { return !ev.time || !!ev.fullDayFiller; }

function clnBuildLanes(list) {
const ms = clnLaneMembers();
const laneIds = new Set(ms.map(m => m.id));
const lanes = [{ id: CLN_LANE_ALL, member: null, label: tk('tasks.everyone'), items: [] }]
.concat(ms.map(m => ({ id: m.id, member: m, label: memberLabel(m), items: [] })));
const byId = new Map(lanes.map(l => [l.id, l]));
list.forEach(ev => clnLanesOf(ev, laneIds).forEach(id => { const l = byId.get(id); if (l) l.items.push(ev); }));
if (!lanes[0].items.length && ms.length) lanes.shift();
return lanes;
}
function clnAvatarHtml(lane, cls) {
if (!lane.member) {
const ico = (window.PINN_I18N && PINN_I18N.famIcon) ? PINN_I18N.famIcon() : '👪';
return `<span class="cln-ava cln-ava-all ${cls || ''}">${escapeHtml(ico)}</span>`;
}
return `<span class="cln-ava ${cls || ''}" style="border-color:${escapeHtml(memberBorderColor(lane.member))}">${memberAvatarInnerHTML(lane.member)}</span>`;
}
function clnNowMin() { const n = new Date(); return n.getHours() * 60 + n.getMinutes() + n.getSeconds() / 60; }
function clnFmtMin(min) { const m = Math.round(min); return String(Math.floor(m / 60) % 24).padStart(2, '0') + ':' + String(m % 60).padStart(2, '0'); }

function clnRange(dayEvents, isToday) {
let { start, end } = computeTimeRange(dayEvents);
if (isToday) {
const now = clnNowMin();
start = Math.min(start, now - 60);
end = Math.max(end, now + 60);
}
start = Math.max(0, Math.floor(start / 60) * 60);
end = Math.min(1440, Math.ceil(end / 60) * 60);
if (end - start < 180) end = Math.min(1440, start + 180);
if (end - start < 180) start = Math.max(0, end - 180);
return { start, end };
}
function clnEventStyle(ev, strong) {
const c = colorForCalendarEvent(ev);
return `background:${hexToRgba(c, strong ? 0.3 : 0.2)};border-color:${hexToRgba(c, 0.6)}`;
}
function clnTimeLabel(ev) {
return clnIsAllDay(ev) ? tk('cal.allDay') : `${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
}

function clnTimedLayout(items) {
const timed = computeEventLayout(items.filter(e => !clnIsAllDay(e)));
const lanesUsed = timed.reduce((n, e) => Math.max(n, e._colCount || 1), 1);
return { timed, lanesUsed };
}

function clnUpcoming() {
const now = clnNowMin();
const todayISO = isoDate(new Date());
const ok = ev => isEventVisibleAsCalendarEntry(ev) && matchesActiveMemberFilter(ev) && ev.time && !ev.fullDayFiller;
const endOf = ev => ev.endTime ? toMinutes(ev.endTime) : Math.min(toMinutes(ev.time) + 60, 1439);
const running = events.filter(ev => ev.date === todayISO && ok(ev) && toMinutes(ev.time) <= now && endOf(ev) > now)
.sort((a, b) => toMinutes(a.time) - toMinutes(b.time));

const limit = new Date(); limit.setDate(limit.getDate() + 14);
const limitISO = isoDate(limit);
const later = events.filter(ev => ok(ev) && ev.date >= todayISO && ev.date <= limitISO && (ev.date > todayISO || toMinutes(ev.time) > now))
.sort((a, b) => (a.date === b.date ? toMinutes(a.time) - toMinutes(b.time) : (a.date < b.date ? -1 : 1)));
const next = later.length ? later.filter(ev => ev.date === later[0].date && ev.time === later[0].time) : [];
return { running, next, now, todayISO };
}
function clnRelative(ev, info) {
let rtf = null;
try { rtf = new Intl.RelativeTimeFormat(sysLocale(), { numeric: 'auto', style: 'short' }); } catch (e) { rtf = null; }
if (ev.date === info.todayISO) {
const diff = toMinutes(ev.time) - info.now;
if (!rtf) return '';
return diff < 60 ? rtf.format(Math.max(1, Math.round(diff)), 'minute') : rtf.format(Math.round(diff / 60), 'hour');
}
const d0 = new Date(info.todayISO + 'T00:00:00');
const d1 = new Date(ev.date + 'T00:00:00');
const days = Math.round((d1 - d0) / 86400000);
const day = days <= 6 && rtf ? rtf.format(days, 'day')
: d1.toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short' });
return day;
}
function clnNextItemHtml(ev, kind, info) {
const c = colorForCalendarEvent(ev);
const people = getAssignedMembersForEvent(ev).slice(0, 3)
.map(m => `<span class="cln-ava cln-ava-s" style="border-color:${escapeHtml(memberBorderColor(m))}">${memberAvatarInnerHTML(m)}</span>`).join('');
const meta = kind === 'now'
? (ev.endTime ? tk('cal.lanes.until', { time: ev.endTime }) : ev.time)
: `${escapeHtml(clnRelative(ev, info))} · ${ev.time}${ev.endTime ? '–' + ev.endTime : ''}`;
return `<div class="cln-next-item" data-cln-ev="${escapeHtml(ev.id)}" style="border-left-color:${escapeHtml(c)};background:${hexToRgba(c, 0.12)}">
    <span class="cln-next-badge ${kind === 'now' ? 'is-now' : ''}">${tk(kind === 'now' ? 'cal.lanes.now' : 'cal.lanes.next')}</span>
    <span class="cln-next-main"><span class="cln-next-title">${escapeHtml(ev.title)}</span>
      <span class="cln-next-meta">${meta}${ev.location ? ' · 📍 ' + escapeHtml(ev.location) : ''}</span></span>
    ${people ? `<span class="cln-next-people">${people}</span>` : ''}
  </div>`;
}

function clnNextMax() { return isMobile() ? 2 : 3; }
function clnNextBoxHtml() {
const info = clnUpcoming();
const all = info.running.map(ev => [ev, 'now']).concat(info.next.map(ev => [ev, 'next']));
if (!all.length) return `<div class="cln-next cln-next-empty">${tk('cal.lanes.nothingLeft')}</div>`;
const shown = all.slice(0, clnNextMax());
const rest = all.length - shown.length;
return `<div class="cln-next">${shown.map(x => clnNextItemHtml(x[0], x[1], info)).join('')}
    ${rest > 0 ? `<div class="cln-next-more">${tk('cal.lanes.more', { n: rest })}</div>` : ''}</div>`;
}
function clnNextSignature() {
const info = clnUpcoming();
return info.running.map(e => e.id).join(',') + '|' + info.next.map(e => e.id).join(',');
}
function clnWireNext(root) {
root.querySelectorAll('[data-cln-ev]').forEach(el => {
const ev = events.find(x => x.id === el.dataset.clnEv);
if (ev) attachLongPress(el, () => ev);
});
}

function clnAllDayStripHtml(list) {
const items = list.filter(clnIsAllDay).sort(minorSortWeight);
if (!items.length) return '';
return `<div class="cln-allday"><span class="cln-allday-label">${tk('cal.allDay')}</span><div class="cln-allday-items">${items.map(ev => {
    const people = getAssignedMembersForEvent(ev).slice(0, 3)
      .map(m => `<i style="background:${escapeHtml(memberBorderColor(m) === 'transparent' ? '#9A9A92' : m.color)}"></i>`).join('');
    return `<span class="cln-allday-chip${isMinorCalEvent(ev) ? ' is-minor' : ''}" data-cln-ev="${escapeHtml(ev.id)}" style="${clnEventStyle(ev, false)}">${people ? `<span class="cln-dots">${people}</span>` : ''}${escapeHtml(ev.title)}</span>`;
  }).join('')}</div></div>`;
}

function clnSaveScroll(body) {
const sc = body && body.querySelector('.cln-scroll');
if (sc && sc.dataset.key) clnScrollMem = { key: sc.dataset.key, left: sc.scrollLeft, top: sc.scrollTop };
}
function clnRestoreScroll(sc, autoLeft, autoTop) {
if (sc.dataset.key === clnScrollMem.key) { sc.scrollLeft = clnScrollMem.left; sc.scrollTop = clnScrollMem.top; return; }
if (autoLeft != null) sc.scrollLeft = Math.max(0, autoLeft);
if (autoTop != null) sc.scrollTop = Math.max(0, autoTop);
clnScrollMem = { key: sc.dataset.key, left: sc.scrollLeft, top: sc.scrollTop };
}
function clnHourMarks(start, end) {
const out = [];
for (let h = Math.ceil(start / 60); h <= Math.floor(end / 60); h++) out.push(h);
return out;
}


function clnRenderDay(wrap, dISO, dayEvents) {
const isToday = dISO === isoDate(new Date());
const list = dayEvents.filter(isEventVisibleAsCalendarEntry);
const lanes = clnBuildLanes(list);
const { start, end } = clnRange(list.filter(e => !clnIsAllDay(e)), isToday);
const span = end - start;
const hours = clnHourMarks(start, end);
const now = clnNowMin();
const nowFrac = isToday && now >= start && now <= end ? (now - start) / span : -1;
const mode = dayViewDisplayMode;
const key = mode + ':' + dISO;
let html = '';
if (mode === 'rows') {
const pxPerMin = isMobile() ? 1.6 : 1.2;



const rowsHtml = lanes.map(lane => {
const timed = lane.items.filter(e => !clnIsAllDay(e)).map(ev => {
const st = toMinutes(ev.time);
const en = ev.endTime ? toMinutes(ev.endTime) : st + 60;
return { ev, st, en: en > st ? en : st + 30 };
}).sort((a, b) => a.st - b.st || b.en - a.en);
const blocks = timed.map(({ ev, st, en }) => {
const c = colorForCalendarEvent(ev);
const l = Math.max(0, (st - start) / span * 100);
const r = Math.min(100, (en - start) / span * 100);
const w = Math.max(r - l, 0.8);
return `<div class="cln-ev-bar" data-bar="${escapeHtml(ev.id)}" style="left:${l}%;width:calc(${w}% - 2px);background:${hexToRgba(c, 0.3)}"></div>
          <div class="cln-ev" data-cln-ev="${escapeHtml(ev.id)}" title="${escapeHtml(ev.title + ' · ' + clnTimeLabel(ev))}"
          style="left:${l}%;min-width:calc(${w}% - 2px);border-color:${hexToRgba(c, 0.65)}">
          <span class="cln-ev-time">${ev.time}</span><span class="cln-ev-t">${escapeHtml(ev.title)}</span></div>`;
}).join('');
return `<div class="cln-row" data-lane="${escapeHtml(lane.id)}">
        <div class="cln-name">${clnAvatarHtml(lane)}<span class="cln-name-t">${escapeHtml(lane.label)}</span></div>
        <div class="cln-track" style="height:48px">${blocks}</div></div>`;
}).join('');

const inner = hours.filter(h => h * 60 > start && h * 60 < end);
const axis = inner.map(h => `<span class="cln-hour" style="left:${(h * 60 - start) / span * 100}%">${String(h % 24).padStart(2, '0')}</span>`).join('');
const grid = inner.map(h => `<i style="left:${(h * 60 - start) / span * 100}%"></i>`).join('');
html = `<div class="cln-root cln-rows" data-day="${dISO}" data-today="${isToday ? 1 : 0}" data-start="${start}" data-end="${end}">
      ${isToday ? `<div class="cln-next-wrap" data-sig="${escapeHtml(clnNextSignature())}">${clnNextBoxHtml()}</div>` : ''}
      ${clnAllDayStripHtml(list)}
      <div class="cln-scroll" data-key="${escapeHtml(key)}">
        <div class="cln-grid" style="min-width:calc(var(--cln-name) + ${Math.round(span * pxPerMin)}px)">
          <div class="cln-axis"><div class="cln-name cln-name-head"></div><div class="cln-axis-track">${axis}<span class="cln-now-t${nowFrac < 0 ? ' hidden' : ''}" style="left:${Math.max(nowFrac, 0) * 100}%">${clnFmtMin(now)}</span></div></div>
          <div class="cln-body">
            <div class="cln-lines">${grid}</div>
            ${rowsHtml}
            <div class="cln-now${nowFrac < 0 ? ' hidden' : ''}" style="left:calc(var(--cln-name) + (100% - var(--cln-name)) * ${Math.max(nowFrac, 0)})"></div>
          </div>
        </div>
      </div>
    </div>`;
} else {
const minCol = isMobile() ? 84 : 150; 
const cols = lanes.map(lane => {
const { timed } = clnTimedLayout(lane.items);
const blocks = timed.map(ev => {
const t = Math.max(0, (ev.startMin - start) / span * 100);
const b = Math.min(100, (ev.endMin - start) / span * 100);
const c = colorForCalendarEvent(ev);
const strong = (ev._lvl || 0) % 2 === 0;

return `<div class="cln-ev cln-ev-v${ev._lvl ? ' cal-stack' : ''}" data-cln-ev="${escapeHtml(ev.id)}" ${calStackAttrs(ev)} title="${escapeHtml(ev.title + ' · ' + clnTimeLabel(ev))}"
          style="top:${t}%;height:${Math.max(b - t, 2.5)}%;${calStackCss(ev, 3, hexToRgba(c, strong ? 0.3 : 0.2), hexToRgba(c, 0.6))}${clnEventStyle(ev, strong)}">
          <span class="cln-ev-t cal-ev-txt">${escapeHtml(ev.title)}</span><span class="cln-ev-time cal-ev-txt">${clnTimeLabel(ev)}</span></div>`;
}).join('');
return `<div class="cln-col" data-lane="${escapeHtml(lane.id)}">${blocks}</div>`;
}).join('');
const heads = lanes.map(lane => `<div class="cln-colhead">${clnAvatarHtml(lane)}<span class="cln-name-t">${escapeHtml(lane.label)}</span></div>`).join('');
const allDayCells = lanes.map(lane => {
const ad = lane.items.filter(clnIsAllDay);
return `<div class="cln-colday">${ad.map(ev => `<span class="cln-allday-chip${isMinorCalEvent(ev) ? ' is-minor' : ''}" data-cln-ev="${escapeHtml(ev.id)}" style="${clnEventStyle(ev, false)}">${escapeHtml(ev.title)}</span>`).join('')}</div>`;
}).join('');
const hasAllDay = list.some(clnIsAllDay);
const gutter = hours.map(h => `<span class="cln-hour" style="top:${(h * 60 - start) / span * 100}%">${String(h % 24).padStart(2, '0')}:00</span>`).join('');
const grid = hours.map(h => `<i style="top:${(h * 60 - start) / span * 100}%"></i>`).join('');
html = `<div class="cln-root cln-split" data-day="${dISO}" data-today="${isToday ? 1 : 0}" data-start="${start}" data-end="${end}">
      <div class="cln-scroll" data-key="${escapeHtml(key)}">
        <div class="cln-sgrid" style="--cln-cols:${lanes.length};min-width:calc(var(--cln-gutter) + ${lanes.length * minCol}px)">
          <div class="cln-shead"><div class="cln-gutter-head"></div>${heads}</div>
          ${hasAllDay ? `<div class="cln-sday" title="${escapeHtml(tk('cal.allDay'))}"><div class="cln-gutter-head"></div>${allDayCells}</div>` : ''}
          <div class="cln-sbody" style="min-height:${Math.round(span / 60 * 44)}px">
            <div class="cln-gutter"><div class="cln-gutter-in">${gutter}<span class="cln-now-t${nowFrac < 0 ? ' hidden' : ''}" style="top:${Math.max(nowFrac, 0) * 100}%">${clnFmtMin(now)}</span></div></div>
            <div class="cln-cols"><div class="cln-lines">${grid}</div>${cols}
              <div class="cln-now${nowFrac < 0 ? ' hidden' : ''}" style="top:${Math.max(nowFrac, 0) * 100}%"></div>
            </div>
          </div>
        </div>
      </div>
    </div>`;
}
wrap.innerHTML = html;
const root = wrap.querySelector('.cln-root');

root.querySelectorAll('.cln-row').forEach(r => ctMark(r.querySelector('.cln-track'), dISO, start, end, 'x', r.dataset.lane));
root.querySelectorAll('.cln-col').forEach(c => ctMark(c, dISO, start, end, 'y', c.dataset.lane));
if (mode === 'rows') clnLayoutRows(root);
else calStackTexts(root);
clnWireNext(root);
attachDayDropTarget(root.querySelector('.cln-scroll'), dISO);
if (!list.length) {
const p = document.createElement('p');
p.className = 'cln-empty';
p.textContent = tk('cal.noEvents');
root.querySelector('.cln-scroll').prepend(p);
}
const sc = root.querySelector('.cln-scroll');
let autoLeft = null;
if (mode === 'rows' && nowFrac >= 0) {
const nameW = (root.querySelector('.cln-name') || {}).offsetWidth || 0;
const trackW = sc.scrollWidth - nameW;
autoLeft = nameW + trackW * nowFrac - (sc.clientWidth - nameW) / 3 - nameW;
}
clnRestoreScroll(sc, autoLeft, null);
clnStartTimer();
}



const CLN_LINE = 26;
function clnLayoutRows(root) {
if (!root) return;
root.querySelectorAll('.cln-track').forEach(track => {
const labels = Array.from(track.querySelectorAll('.cln-ev'));
const ends = [];
labels.sort((a, b) => a.offsetLeft - b.offsetLeft).forEach(el => {
const left = el.offsetLeft;
const right = left + el.offsetWidth + 4;
let line = ends.findIndex(e => e <= left);
if (line < 0) { line = ends.length; ends.push(right); } else ends[line] = right;
const top = 5 + line * CLN_LINE;
el.style.top = top + 'px';
const bar = track.querySelector('[data-bar="' + CSS.escape(el.dataset.clnEv) + '"]');
if (bar) bar.style.top = top + 'px';
});
track.style.height = Math.max(48, ends.length * CLN_LINE + 10) + 'px';
});
if (!root.__clnRo && typeof ResizeObserver === 'function') {
let w = 0;
root.__clnRo = new ResizeObserver(entries => {
const nw = Math.round(entries[0].contentRect.width);
if (w && nw !== w) clnLayoutRows(root);
w = nw;
});
const grid = root.querySelector('.cln-grid');
if (grid) root.__clnRo.observe(grid);
}
}

function clnCellHtml(items) {
if (!items.length) return '';
return items.sort(calListCompare).map(ev => `<div class="cln-chip${isMinorCalEvent(ev) ? ' is-minor' : ''}${clnIsAllDay(ev) ? ' is-allday' : ''}" data-cln-ev="${escapeHtml(ev.id)}" style="${clnEventStyle(ev, false)}">
    <span class="cln-chip-time">${clnIsAllDay(ev) ? tk('cal.allDay') : ev.time}</span><span class="cln-chip-t">${escapeHtml(ev.title)}</span></div>`).join('');
}




function clnRenderWeek(days, todayISO, opts) {
opts = opts || {};
const month = !!opts.month;
const body = document.getElementById('calendarBody');
const isos = days.map(isoDate);
const isoSet = new Set(isos);
const list = events.filter(e => isoSet.has(e.date) && isEventVisibleAsCalendarEntry(e));
const lanes = clnBuildLanes(list);
const loc = sysLocale();
const dayHead = (d, iso) => {
const we = d.getDay() === 0 || d.getDay() === 6;
return `<button type="button" class="cln-dayhead${iso === todayISO ? ' is-today' : ''}${month && we ? ' is-weekend' : ''}${calWeekendCls(d)}" data-open-day="${iso}" title="${escapeHtml(tk('cal.openDayView'))}">
    <span class="cln-dayhead-wd">${d.toLocaleDateString(loc, { weekday: 'short' }).replace(/\.$/, '')}</span><span class="cln-dayhead-n">${d.getDate()}</span></button>`;
};

const mealHead = `<div class="cln-wname cln-wmeal-head"><span class="cln-ava cln-ava-all">🍽</span><span class="cln-name-t">${escapeHtml(tk('cal.meals'))}</span></div>`;
const laneHead = lane => `<div class="cln-wname">${clnAvatarHtml(lane)}<span class="cln-name-t">${escapeHtml(lane.label)}</span></div>`;
const cellCls = iso => 'cln-wcell' + (iso === todayISO ? ' is-today' : '') + calWeekendCls(days[isos.indexOf(iso)]);
const meals = typeof calShowMeals !== 'function' || calShowMeals(); 
const n = days.length;
let html;
if (dayViewDisplayMode === 'rows') {

const colMin = month ? '6.5rem' : '7.5rem';

html = `<div class="cln-week cln-week-rows${month ? ' cln-month' : ''}" style="min-width:calc(var(--cln-name) + ${n} * ${colMin});grid-template-columns:var(--cln-name) repeat(${n}, minmax(${colMin}, 1fr));grid-template-rows:max-content repeat(${lanes.length}, minmax(3.2rem, auto))${meals ? ' max-content' : ''}">
      <div class="cln-wcorner"></div>${days.map((d, i) => dayHead(d, isos[i])).join('')}
      ${lanes.map(lane => laneHead(lane) + isos.map(iso => `<div class="${cellCls(iso)}" data-cell-day="${iso}">${clnCellHtml(lane.items.filter(e => e.date === iso))}</div>`).join('')).join('')}
      ${meals ? mealHead + isos.map(iso => `<div class="${cellCls(iso)} cln-wmeal cal-meals-cell" data-meal-day="${iso}">${calMealsCellHtml(iso, todayISO)}</div>`).join('') : ''}
    </div>`;
} else {

const colMin = isMobile() ? '4.6rem' : '9rem';
const colW = 'minmax(' + colMin + ', 1fr)';
const gutter = isMobile() ? '2.6rem' : '4.5rem';
html = `<div class="cln-week cln-week-split${month ? ' cln-month' : ''}" style="min-width:calc(${gutter} + ${lanes.length + (meals ? 1 : 0)} * ${colMin});grid-template-columns:${gutter} repeat(${lanes.length}, ${colW})${meals ? ' ' + colW : ''};grid-template-rows:max-content repeat(${n}, minmax(3.2rem, auto))">
      <div class="cln-wcorner"></div>${lanes.map(laneHead).join('')}${meals ? mealHead : ''}
      ${days.map((d, i) => dayHead(d, isos[i]) + lanes.map(lane => `<div class="${cellCls(isos[i])}" data-cell-day="${isos[i]}">${clnCellHtml(lane.items.filter(e => e.date === isos[i]))}</div>`).join('')
        + (meals ? `<div class="${cellCls(isos[i])} cln-wmeal cal-meals-cell" data-meal-day="${isos[i]}">${calMealsCellHtml(isos[i], todayISO)}</div>` : '')).join('')}
    </div>`;
}
body.innerHTML = `<div class="cln-root cln-weekwrap${month ? ' cln-monthwrap' : ''}"><div class="cln-scroll">${html}</div></div>`;

body.querySelectorAll('[data-open-day]').forEach(btn => btn.addEventListener('click', () => {
const mode = dayViewDisplayMode;
jumpToDayView(btn.dataset.openDay);
if (dayViewDisplayMode !== mode) { dayViewDisplayMode = mode; renderCalendar(); }
}));
clnWireNext(body);
body.querySelectorAll('.cln-dayhead').forEach(el => attachDayDropTarget(el, el.dataset.openDay));
body.querySelectorAll('[data-meal-day]').forEach(el => attachDayDropTarget(el, el.dataset.mealDay));
calWireMeals(body);
if (month || isMobile()) clnMonthScroll(body, todayISO, isos); 
}

function clnMonthScroll(body, todayISO, isos) {
const sc = body.querySelector('.cln-scroll');
if (!sc) return;
const key = 'days:' + isos.length + ':' + dayViewDisplayMode + ':' + isos[0];
if (clnScrollMem.key === key) {
sc.scrollLeft = clnScrollMem.left;
sc.scrollTop = clnScrollMem.top;
} else {
const target = isos.includes(todayISO) ? todayISO : isos[0];
const head = sc.querySelector('.cln-dayhead[data-open-day="' + target + '"]');
if (head && dayViewDisplayMode === 'rows') {
const nameW = (sc.querySelector('.cln-wcorner') || {}).offsetWidth || 0;
sc.scrollLeft = Math.max(0, head.offsetLeft - nameW - 8);
} else if (head) {
const top = (sc.querySelector('.cln-wname') || {}).offsetHeight || 0;
sc.scrollTop = Math.max(0, head.offsetTop - top - 4);
}
}
clnScrollMem = { key, left: sc.scrollLeft, top: sc.scrollTop };
sc.dataset.key = key; 
}

function clnTick() {
if (document.hidden) return;
const root = document.querySelector('#calendarBody .cln-root[data-today]');
if (!root || !clnIsLaneMode(dayViewDisplayMode)) return;
const todayISO = isoDate(new Date());

if (root.dataset.today === '1' && root.dataset.day !== todayISO) { renderCalendar(); return; }
if (root.dataset.today !== '1') return;
const start = Number(root.dataset.start), end = Number(root.dataset.end);
const now = clnNowMin();
if (now > end || now < start) { renderCalendar(); return; }
const frac = (now - start) / (end - start);
const rows = root.classList.contains('cln-rows');
const line = root.querySelector('.cln-now');
if (line) {
if (rows) line.style.left = `calc(var(--cln-name) + (100% - var(--cln-name)) * ${frac})`;
else line.style.top = (frac * 100) + '%';
line.classList.remove('hidden');
}
const label = root.querySelector('.cln-now-t');
if (label) {
if (rows) label.style.left = (frac * 100) + '%';
else label.style.top = (frac * 100) + '%';
label.textContent = clnFmtMin(now);
label.classList.remove('hidden');
}
const box = root.querySelector('.cln-next-wrap');
if (box) {
const sig = clnNextSignature();
if (box.dataset.sig !== sig) {
box.dataset.sig = sig;
box.innerHTML = clnNextBoxHtml();
clnWireNext(box);
}
}
}
function clnStartTimer() {
if (clnTimer) return;
clnTimer = viewPoll('calendar', clnTick, 30000);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarlanes');

;
/* js/calendartouch.js */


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

;
/* js/mealplan.js */


 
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

;
/* js/recipeparser.js */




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

;
/* js/recipedialog.js */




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

;
/* js/recipeframe.js */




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

;
/* js/recipeamounts.js */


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

;
/* js/shopping.js */

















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

const SHOPPING_CATEGORY_PRIORITY = ['frozen', 'toiletries', 'household', 'drinks', 'canned', 'meat_fish', 'dairy', 'bread', 'baking', 'breakfast', 'sweets', 'spices', 'pasta_rice', 'fruit_veg'];
function shoppingCategoryById(id) { return SHOPPING_CATEGORIES.find(c => c.id === id) || null; }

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
return h && h.cat && shoppingCategoryById(h.cat) ? h.cat : '';
}

function shoppingRecipeCategory(item) {
const name = shoppingRecipeLabelQty(item).label;
return shoppingRememberedCategory(name) || shoppingAutoCategory(name);
}

function shoppingItemCategory(it) {
if (it && it.cat && shoppingCategoryById(it.cat)) return it.cat;
const p = it && it.pantryId && typeof pantryItems !== 'undefined' ? pantryItems.find(x => x.id === it.pantryId) : null;
if (p && p.category && shoppingCategoryById(p.category)) return p.category;
return shoppingAutoCategory(it ? it.name : '');
}

function shoppingListCategoryOrder(listId) {
const list = listId ? getShoppingList(listId) : null;
return list && Array.isArray(list.catOrder) ? list.catOrder.filter(x => typeof x === 'string' && x) : [];
}


function shoppingCategoriesOrdered(listId, own) {
const ids = SHOPPING_CATEGORIES.map(c => c.id);
const shop = Array.isArray(own) && own.length ? own : shoppingListCategoryOrder(listId);
const order = (shop.length ? shop : shoppingCategoryOrder || []).filter((id, i, arr) => ids.includes(id) && arr.indexOf(id) === i);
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
keywords: ['mince', 'ground beef', 'ground pork', 'beef', 'veal', 'pork', 'lamb', 'chicken', 'hen', 'turkey', 'duck', 'goose', 'bacon', 'ham', 'sausage', 'salami', 'chorizo', 'steak', 'cutlet', 'goulash', 'roast', 'fillet', 'loin', 'rump', '猪肉', '五花肉', '里脊', '排骨', '肉馅', '肉末', '牛肉', '牛腩', '牛腱', '肥牛', '牛排', '羊肉', '羊排', '肥羊', '鸡肉', '鸡腿', '鸡翅', '鸡胸', '鸭肉', '鸭腿', '火腿', '香肠', '腊肠', '腊肉', '培根', '猪肝', '猪蹄', '虾仁'],
exclude: ['broth', 'stock', 'bouillon', 'soy', 'vegan', 'vegetarian', 'veggie', 'tofu', 'seitan', 'sauce', 'seasoning', 'eggs', 'trail mix', '豆腐', '豆干', '素鸡', '素肉', '面筋', '鸡蛋', '鸭蛋', '酱油', '蚝油', '豆豉'],
},
};
function splitRuleWords(v) {
const arr = Array.isArray(v) ? v : String(v || '').split(/[,;\n]+/);
return [...new Set(arr.map(w => String(w || '').trim().toLowerCase()).filter(Boolean))];
}
function normalizeShoppingIngredientRules(raw) {
if (!Array.isArray(raw)) return [];
return raw.filter(r => r && r.id).map(r => ({
id: String(r.id),
preset: r.preset || '',
name: String(r.name || tk('shop.rule.name')),
icon: String(r.icon || '🏷️'),
listId: typeof r.listId === 'string' ? r.listId : '',
keywords: splitRuleWords(r.keywords),
exclude: splitRuleWords(r.exclude),
active: r.active !== false,
}));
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

;
/* js/shoppinglists.js */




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

;
/* js/shoppinginput.js */


 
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

;
/* js/recipes.js */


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

;
/* js/recipeactions.js */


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

;
/* js/trash.js */


let trashList = [];
let trashFilter = ''; 
let trashBusy = false;

const TRASH_GROUPS = {
task: ['✅', 'nav.tasks'], event: ['📅', 'nav.calendar'], expense: ['💶', 'nav.finance'], document: ['📄', 'nav.documents'],
receipt: ['🧾', 'nav.finance'], recipe: ['🍽️', 'nav.recipes'], recipeCollections: ['🍽️', 'nav.recipes'], mealPlan: ['🍝', 'nav.recipes'],
shoppingItems: ['🛒', 'nav.lists'], shoppingLists: ['🛒', 'nav.lists'], shoppingPlans: ['🛒', 'nav.lists'], shoppingIngredientRules: ['🛒', 'nav.lists'],
familyLists: ['📝', 'nav.lists'], listTemplates: ['📝', 'nav.lists'], loans: ['🤝', 'nav.lists'],
pantryItems: ['🥫', 'nav.pantry'], pantryCategories: ['🥫', 'nav.pantry'], pantryLocations: ['🥫', 'nav.pantry'],
pinboard: ['📌', 'nav.board'], eventPolls: ['📊', 'nav.calendar'], houseMaintenance: ['🏠', 'nav.home'],
rooms: ['🧹', 'nav.tasks'], roomSchedules: ['🧹', 'nav.tasks'], trashBins: ['🗑️', 'nav.tasks'], smartDevices: ['💡', 'nav.tasks'],
schoolProfiles: ['🎒', 'nav.family'], schoolHomework: ['📚', 'nav.family'], schoolLetters: ['✉️', 'nav.family'], schoolClosures: ['🏫', 'nav.family'],
pets: ['🐾', 'nav.family'], petLog: ['🐾', 'nav.family'], homes: ['🏠', 'nav.home'],
};
function trashGroup(x) { return TRASH_GROUPS[String(x.kind).split('.')[0]] || (x.source === 'fund' ? ['💶', 'nav.finance'] : ['📦', 'contract.docType.other']); }
function trashAllowed() { try { return !!currentUser() && !isCurrentUserGuest() && !childLockActive(); } catch (e) { return false; } }
async function trashLoad() {
const body = document.getElementById('trashBody');
try {
const res = await apiFetch('/api/pinn/trash', { cache: 'no-store' });
const r = await res.json().catch(() => ({}));
if (!res.ok || !Array.isArray(r.entries)) throw new Error(r.error || tk('common.error'));
trashList = r.entries;
} catch (e) {
trashList = [];
if (body) { body.textContent = tk('common.noConnection'); body.dataset.state = 'error'; }
return;
}
const me = currentUser();
recipeTrashEntries().forEach(x => {
if (x.by !== me.username && !isCurrentUserAdmin()) return;
trashList.push({ id: 'recipe:' + x.id, kind: 'recipe', title: x.recipe.title || tk('meal.noTitle'), source: 'recipe', by: x.by || '', mine: x.by === me.username, at: Number(x.deletedAt) || 0, files: 0, parent: '' });
});
trashList.sort((a, b) => b.at - a.at);
trashDraw();
}
function trashEl(tag, cls, text) {
const el = document.createElement(tag);
if (cls) el.className = cls;
if (text !== undefined) el.textContent = text;
return el;
}
function trashButton(cls, label, run) {
const b = trashEl('button', cls, label);
b.type = 'button';
b.addEventListener('click', run);
return b;
}
function trashDraw() {
const body = document.getElementById('trashBody');
const chips = document.getElementById('trashChips');
if (!body) return;
delete body.dataset.state;
const groups = [...new Set(trashList.map(x => trashGroup(x)[1]))];
if (!groups.includes(trashFilter)) trashFilter = '';
chips.replaceChildren();
if (groups.length > 1) ['', ...groups].forEach(g => {
chips.append(trashButton('trash-chip' + (trashFilter === g ? ' is-on' : ''), g ? tk(g) : tk('lists.filterAll'), () => { trashFilter = g; trashDraw(); }));
});
document.getElementById('trashEmptyBtn').classList.toggle('hidden', !trashList.length);
const list = trashList.filter(x => !trashFilter || trashGroup(x)[1] === trashFilter);
body.replaceChildren();
if (!list.length) { body.append(trashEl('p', 'trash-none', tk('recipe.trash.empty'))); return; }
const now = Date.now();
let day = '';
list.forEach(x => {
const d = new Date(x.at);
const label = d.toLocaleDateString(sysLocale(), { weekday: 'long', day: 'numeric', month: 'long' });
if (label !== day) { day = label; body.append(trashEl('h4', 'trash-day', label)); }
const g = trashGroup(x);
const row = trashEl('div', 'trash-row');
const text = trashEl('div', 'trash-text');
text.append(trashEl('div', 'trash-title', x.title || tk('trash.unnamed')));
const sub = [tk(g[1])];
if (x.parent) sub.push(x.parent);
if (!x.mine && x.by) sub.push(x.by);
sub.push(tk('recipe.trash.daysLeft', { n: Math.max(1, Math.ceil((x.at + RECIPE_TRASH_MS - now) / RECIPE_TRASH_DAY_MS)) }));
text.append(trashEl('div', 'trash-sub', sub.join(' · ')));
const del = trashButton('trash-x', '×', () => trashDelete(x));
del.setAttribute('aria-label', tk('recipe.trash.deleteForever'));
del.title = tk('recipe.trash.deleteForever');
row.append(trashEl('span', 'trash-ico', g[0]), text, trashButton('trash-back', tk('recipe.trash.restore'), () => trashRestore(x)), del);
body.append(row);
});
}
async function trashCall(url, payload) {
const res = await apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
const r = await res.json().catch(() => ({}));
if (!res.ok || r.error) throw new Error(r.error || tk('common.error'));
return r;
}
async function trashRestore(x) {
if (trashBusy) return;
trashBusy = true;
try {
if (x.kind === 'recipe') restoreRecipeFromTrash(x.id.slice(7));
else {
await areasSettle();
const r = await trashCall('/api/pinn/trash/restore', { id: x.id });
if (r.event) trashEventBack(r.event);
await trashReload(x);
}
trashList = trashList.filter(y => y !== x);
trashDraw();
finShowToast(tk('trash.restored', { name: x.title || tk('trash.unnamed') }));
} catch (e) { finShowToast(e.message, true); }
finally { trashBusy = false; }
}

function trashEventBack(ev) {
const p = parseRawEventForEdit(ev.ics);
const known = calWritableCalendars().filter(c => c.group !== 'viewOnly').map(c => c.value);
const calendarName = known.includes(ev.calendarName) ? ev.calendarName : known[0];
if (!calendarName) throw new Error(tk('event.setupCalendarFirst'));
const names = p.assigneeIds.map(id => memberLabelRaw(memberById(id))).filter(Boolean);
queueEventCreate({ title: p.title, calendarName, allDay: p.allDay, startDate: p.startDate, startTime: p.startTime, endDate: p.endDate || p.startDate, endTime: p.endTime,
location: p.location, notes: names.length ? (p.notes ? p.notes + '\n\n' : '') + buildAssignLine(names) : p.notes, url: p.url,
repeat: p.repeat, repeatInterval: p.repeatInterval, repeatEnd: p.repeatEnd, repeatCount: p.repeatCount, repeatUntil: p.repeatUntil, alert: p.alert });
rebuildEvents();
renderCalendar();
flushOutbox();
}

async function trashReload(x) {
if (x.source === 'area') { areaLoadedAt = 0; await areasRefresh(); }
else if (x.source === 'fund') { fundsLoadedAt = 0; await fundsLoad(true); }
else if (x.kind === 'task') await loadTaskRecords();
else if (x.kind === 'event') { await syncAppleCalendarFile(false); }
else if (x.kind === 'expense') await loadExpenses();
else if (x.kind === 'document') await loadDocuments(true);
else if (x.kind === 'receipt') { await loadFinDocs(true); finDocsChanged(); }
}
async function trashDelete(x) {
if (!confirm(tk('recipe.trash.confirmForever', { name: x.title || tk('trash.unnamed') }))) return;
try {
if (x.kind === 'recipe') removeRecipeForever(x.id.slice(7));
else await trashCall('/api/pinn/trash/delete', { id: x.id });
trashList = trashList.filter(y => y !== x);
trashDraw();
} catch (e) { finShowToast(e.message, true); }
}
async function trashEmptyAll() {
if (!confirm(tk('trash.confirmEmpty'))) return;
try {
await trashCall('/api/pinn/trash/empty', {});
trashList.filter(x => x.kind === 'recipe').forEach(x => removeRecipeForever(x.id.slice(7)));
trashList = [];
trashDraw();
} catch (e) { finShowToast(e.message, true); }
}
function openTrash() {
if (!trashAllowed()) return;
undoCommit();
document.getElementById('trashModal').classList.remove('hidden');
document.getElementById('trashBody').textContent = tk('common.loading');

Promise.all([areasSettle(), flushOutbox()]).catch(() => {}).then(trashLoad);
}
function closeTrash() { document.getElementById('trashModal').classList.add('hidden'); }
document.getElementById('openTrashBtn').addEventListener('click', openTrash);
document.getElementById('closeTrashBtn').addEventListener('click', closeTrash);
document.getElementById('trashEmptyBtn').addEventListener('click', trashEmptyAll);
document.getElementById('trashModal').addEventListener('click', (e) => { if (e.target.id === 'trashModal') closeTrash(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('trash');

;
/* js/offline.js */




const LS_OUTBOX = 'pinn.outbox';
const LS_TASK_RECORDS_CACHE = 'pinn.taskCache';
const LS_ICS_CACHE = 'pinn.icsCache';
const LS_PROFILE_CACHE = 'pinn.profileCache';
const OFFLINE_DATA_CACHE = 'pinn-data';
const OFFLINE_DATA_CACHE_FORMER = 'pinn-daten'; 
const OFFLINE_EVENT_PREFIX = 'pinn-offline:';
const PENDING_MARK = '\u23F3 ';
let outboxMemory = [];
let outboxFlushing = false;
let outboxRerun = false;
let outboxRetryTimer = null;
let outboxBlocked = false; 
let taskRecordsServer = []; 
let eventsServer = []; 
let icsCacheText = '';
function outboxFamily() { return (currentUser() && currentUser().family) || ''; }
function outboxReadAll() {
try {
const raw = localStorage.getItem(LS_OUTBOX);
if (raw) { const list = JSON.parse(raw); if (Array.isArray(list)) return list; }
} catch (e) {   }
return outboxMemory;
}
function outboxWriteAll(list) {
outboxMemory = list;
try {
if (list.length) localStorage.setItem(LS_OUTBOX, JSON.stringify(list));
else localStorage.removeItem(LS_OUTBOX);
} catch (e) {   }
}

function outboxRead() { const f = outboxFamily(); return outboxReadAll().filter(op => op.family === f); }
function outboxReplaceOwn(list) {
const f = outboxFamily();
outboxWriteAll([...outboxReadAll().filter(op => op.family !== f), ...list]);
}
function outboxNewOp(op) {
return { opId: newRecordId(), family: outboxFamily(), at: Date.now(), tries: 0, ...op };
}
function outboxHasPending() { try { return outboxRead().length > 0; } catch (e) { return false; } }
function refreshOfflineBadge() {
const badge = document.getElementById('offlineBadge');
if (!badge) return;
const familyOffline = familySyncState === 'offline' || familySyncState === 'error';
badge.classList.toggle('hidden', !(familyOffline || (outboxBlocked && outboxHasPending())));
}

function notifyIfQueuedOffline() {
if (outboxBlocked && outboxHasPending()) finShowToast(tk('offline.savedWithoutConnectionWill'));
}
 
function queueTaskSave(data, isNew) {
const list = outboxRead();
const prev = list.find(op => op.kind === 'task-save' && op.data && op.data.id === data.id);
if (prev) {
prev.data = { ...data, new: !!(isNew || prev.data.new) }; 
prev.tries = 0;
} else {
list.push(outboxNewOp({ kind: 'task-save', data: { ...data, new: !!isNew } }));
}
outboxReplaceOwn(list);
}
function queueTaskDone(id, done) {
const list = outboxRead().filter(op => !(op.kind === 'task-done' && op.id === id));
list.push(outboxNewOp({ kind: 'task-done', id, done: !!done }));
outboxReplaceOwn(list);
}

function queueTaskStep(id, step, done) {
const list = outboxRead().filter(op => !(op.kind === 'task-step' && op.id === id && op.step === step));
list.push(outboxNewOp({ kind: 'task-step', id, step, done: !!done }));
outboxReplaceOwn(list);
}
function queueTaskPhoto(id, data) {
const list = outboxRead().filter(op => !(op.kind === 'task-photo' && op.id === id));
list.push(outboxNewOp({ kind: 'task-photo', id, data: data || '' }));
outboxReplaceOwn(list);
}
function queueTaskDelete(id) {
const all = outboxRead();
const wasOnlyLocal = all.some(op => op.kind === 'task-save' && op.data && op.data.id === id && op.data.new);
const mine = op => (op.kind === 'task-save' && op.data && op.data.id === id) || (['task-done', 'task-delete', 'task-step', 'task-photo'].includes(op.kind) && op.id === id);
const dropped = all.filter(mine);
const del = wasOnlyLocal ? null : outboxNewOp({ kind: 'task-delete', id });

const hold = undoHold(() => outboxReplaceOwn([...outboxRead().filter(op => !del || op.opId !== del.opId), ...dropped]));
if (del && hold) del.holdUntil = hold;
outboxReplaceOwn([...all.filter(op => !mine(op)), ...(del ? [del] : [])]);
}

function rebuildTaskRecords() {
const map = new Map(taskRecordsServer.map(a => [a.id, { ...a }]));
outboxRead().forEach(op => {
if (op.kind === 'task-save' && op.data) {
const d = op.data;
const old = map.get(d.id);
if (!old && !d.new) return; 
map.set(d.id, {
...(old || { done: false, doneAt: '', household: '', missed: 0 }),
id: d.id, title: d.title, notes: d.notes, dueDate: d.dueDate, fromTime: d.fromTime || '', toTime: d.toTime || '',
remindAt: d.remindAt !== undefined ? (d.remindAt || '') : ((old && old.remindAt) || ''),
steps: Array.isArray(d.steps) ? d.steps : ((old && old.steps) || []),
photo: (old && old.photo) || '',
pending: true,
});
} else if (op.kind === 'task-done') {
const old = map.get(op.id);
if (old) map.set(op.id, { ...old, done: !!op.done, doneAt: op.done ? new Date(op.at).toISOString() : '', pending: true });
} else if (op.kind === 'task-step') {
const old = map.get(op.id);
if (old) map.set(op.id, { ...old, steps: (old.steps || []).map(s => (s.id === op.step ? { ...s, d: !!op.done } : s)), pending: true });
} else if (op.kind === 'task-photo') {
const old = map.get(op.id);
if (old) map.set(op.id, { ...old, photo: op.data ? 'local' : '', pending: true });
} else if (op.kind === 'task-delete') {
map.delete(op.id);
}
});
childLockTasksState = childLockActive();
taskRecords = [...map.values()].filter(childLockTaskVisible);
updateAppBadge();
}
function writeTaskRecordsCache() {
try { localStorage.setItem(LS_TASK_RECORDS_CACHE, JSON.stringify({ family: outboxFamily(), list: taskRecordsServer })); } catch (e) {   }
}
function readTaskRecordsCache() {
try {
const c = JSON.parse(localStorage.getItem(LS_TASK_RECORDS_CACHE) || 'null');
if (c && c.family === outboxFamily() && Array.isArray(c.list)) return c.list;
} catch (e) {   }
return null;
}
 
function newOfflineEventUid() {
return 'pinn-' + Date.now() + '-' + newRecordId().slice(0, 8);
}


function queueEventCreate(payload, uid, byAddon) {
const list = outboxRead();
const own = typeof uid === 'string' && /^pinn-[A-Za-z0-9-]{4,80}$/.test(uid) ? uid : '';
list.push(outboxNewOp({ kind: 'event-create', uid: own || newOfflineEventUid(), payload, byAddon: !!byAddon }));
outboxReplaceOwn(list);
}
function queueEventUpdate(href, uid, payload, byAddon) {
const list = outboxRead();
if (href.startsWith(OFFLINE_EVENT_PREFIX)) {

const localUid = href.slice(OFFLINE_EVENT_PREFIX.length);
const create = list.find(op => op.kind === 'event-create' && op.uid === localUid);
if (create) { create.payload = payload; create.tries = 0; create.byAddon = !!byAddon; }
else list.push(outboxNewOp({ kind: 'event-create', uid: localUid, payload, byAddon: !!byAddon }));
} else {
const prev = list.find(op => op.kind === 'event-update' && op.href === href);
if (prev) { prev.payload = payload; prev.uid = uid || prev.uid; prev.tries = 0; prev.byAddon = !!byAddon; }
else list.push(outboxNewOp({ kind: 'event-update', href, uid, payload, byAddon: !!byAddon }));
}
outboxReplaceOwn(list);
}
function queueEventDelete(href, byAddon) {
let list = outboxRead();
if (href.startsWith(OFFLINE_EVENT_PREFIX)) {
const localUid = href.slice(OFFLINE_EVENT_PREFIX.length);
const dropped = list.filter(op => op.kind === 'event-create' && op.uid === localUid);
list = list.filter(op => !dropped.includes(op));
undoHold(() => outboxReplaceOwn([...outboxRead(), ...dropped]));
} else {
const dropped = list.filter(op => (op.kind === 'event-update' || op.kind === 'event-delete') && op.href === href);
const ev = (Array.isArray(events) ? events : []).find(e => e && e.pinnHref === href);

const del = outboxNewOp({ kind: 'event-delete', href, byAddon: !!byAddon, ics: cachedRawEventIcs(href), calendarName: (ev && ev.pinnCalName) || '' });
const hold = undoHold(() => outboxReplaceOwn([...outboxRead().filter(op => op.opId !== del.opId), ...dropped]));
if (hold) del.holdUntil = hold;
list = list.filter(op => !dropped.includes(op));
list.push(del);
}
outboxReplaceOwn(list);
}


function calEventHrefByUid(uid) {
if (!uid) return '';
if (outboxRead().some(op => op.kind === 'event-create' && op.uid === uid)) return OFFLINE_EVENT_PREFIX + uid;
const ev = (Array.isArray(events) ? events : []).find(e => e && e.pinnHref && String(e.id || '').indexOf('ics-' + uid + '-') === 0);
return ev ? ev.pinnHref : '';
}

function calAddonEventSave(uid, payload) {
if (typeof uid !== 'string' || !/^pinn-[A-Za-z0-9-]{4,80}$/.test(uid) || !payload || !payload.calendarName) return false;
const href = calEventHrefByUid(uid);
const full = Object.assign({ allDay: false, location: '', notes: '', url: '', repeat: 'none', repeatInterval: 1, repeatEnd: 'never', repeatCount: 1, repeatUntil: '', alert: 'none' }, payload);

const known = href && !href.startsWith(OFFLINE_EVENT_PREFIX) ? (events || []).find(e => e.pinnHref === href) : null;
if (known && known.pinnCalName && known.pinnCalName !== full.calendarName) { queueEventDelete(href, true); queueEventCreate(full, uid, true); }
else if (href) queueEventUpdate(href, uid, full, true);
else queueEventCreate(full, uid, true);
calAddonEventsChanged();
return true;
}

function calAddonEventDelete(uid) {
const href = calEventHrefByUid(uid);
if (!href) return false;
queueEventDelete(href, true);
calAddonEventsChanged();
return true;
}
function calAddonEventsChanged() {
try { rebuildEvents(); if (calIsEventsPage()) renderCalendar(); } catch (e) {   }
flushOutbox().catch(() => {   });
}


function calWritableCalendars() {
const out = [];
const srcTag = c => c.source === 'apple' ? ' · iCloud' : c.source === 'google' ? ' · Google' : '';
try { (appleCalendar.selectedCalendars || []).forEach(n => out.push({ value: n, label: n, group: 'family' })); } catch (e) {   }
try {
const list = (pinnCals || []).filter(c => !c.readOnly);
list.filter(c => !c.viewOnly).concat(list.filter(c => c.viewOnly)).forEach(c => out.push({ value: PINN_CAL_PREFIX + c.id,
label: (c.viewOnly ? '👁 ' : '') + (pinnCalMark(c) ? pinnCalMark(c) + ' ' : '') + c.name + srcTag(c), group: c.viewOnly ? 'viewOnly' : c.shared ? 'shared' : 'mine' }));
} catch (e) {   }
return out;
}
function pendingEventOpForHref(href) {
const ops = outboxRead();
if (href.startsWith(OFFLINE_EVENT_PREFIX)) {
const localUid = href.slice(OFFLINE_EVENT_PREFIX.length);
return ops.find(op => op.kind === 'event-create' && op.uid === localUid) || null;
}
return ops.find(op => op.kind === 'event-update' && op.href === href) || null;
}


function escapeLocalICSText(v) {
return String(v == null ? '' : v).replace(/\\/g, '\\\\').replace(/;/g, '\\;').replace(/,/g, '\\,').replace(/\n/g, '\\n');
}
function buildLocalEventIcs(ev, uid, href) {
const lines = ['BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//pinn//DE', 'BEGIN:VEVENT'];
lines.push('X-PINN-HREF:' + href);
lines.push('X-PINN-CALNAME:' + (ev.calendarName || ''));
lines.push('UID:' + uid);
lines.push('SUMMARY:' + escapeLocalICSText(ev.title));
const d = (x) => String(x || '').replace(/-/g, '');
if (ev.allDay) {
lines.push('DTSTART;VALUE=DATE:' + d(ev.startDate));
lines.push('DTEND;VALUE=DATE:' + d(addDaysToDateStr(ev.endDate || ev.startDate, 1)));
} else {
lines.push('DTSTART:' + d(ev.startDate) + 'T' + String(ev.startTime || '00:00').replace(':', '') + '00');
lines.push('DTEND:' + d(ev.endDate) + 'T' + String(ev.endTime || ev.startTime || '00:00').replace(':', '') + '00');
}
if (ev.location) lines.push('LOCATION:' + escapeLocalICSText(ev.location));
if (ev.notes) lines.push('DESCRIPTION:' + escapeLocalICSText(ev.notes));
if (ev.url) lines.push('URL:' + ev.url);
if (ev.repeat && ev.repeat !== 'none') {
let rrule = 'FREQ=' + String(ev.repeat).toUpperCase();
if (ev.repeatInterval && ev.repeatInterval > 1) rrule += ';INTERVAL=' + ev.repeatInterval;
if (ev.repeatEnd === 'count' && ev.repeatCount) rrule += ';COUNT=' + ev.repeatCount;
if (ev.repeatEnd === 'until' && ev.repeatUntil) rrule += ';UNTIL=' + d(ev.repeatUntil) + 'T000000Z';
lines.push('RRULE:' + rrule);
}
if (ev.alert && ev.alert !== 'none') {
lines.push('BEGIN:VALARM', 'ACTION:DISPLAY', 'DESCRIPTION:Erinnerung', 'TRIGGER:-PT' + parseInt(ev.alert, 10) + 'M', 'END:VALARM');
}
lines.push('END:VEVENT', 'END:VCALENDAR');
return lines.join('\r\n');
}
function pendingEventsFromPayload(payload, uid, href) {
const mark = outboxBlocked ? PENDING_MARK : '';
try {
return parseICS(buildLocalEventIcs(payload, uid, href)).map(e => ({ ...e, title: mark + e.title, pinnPending: true }));
} catch (e) { return []; }
}

function rebuildEvents() {
let school = [];
try { school = paCall('school.calendarEvents') || []; } catch (e) { school = []; } 
try { school = school.concat(tripCalendarEvents()); } catch (e) {   }


let addonEvents = [], hides = [];
if (typeof paCallAll === 'function') {
try { paCallAll('calendar.events').forEach(l => { if (Array.isArray(l)) addonEvents = addonEvents.concat(l.filter(x => x && x.id && x.date)); }); } catch (e) { addonEvents = []; }
try { hides = paCallAll('calendar.hide').filter(f => typeof f === 'function'); } catch (e) { hides = []; }
}
const visible = (list) => hides.length ? list.filter(ev => !hides.some(h => { try { return h(ev); } catch (e) { return false; } })) : list;
const extra = homeCalendarEvents().concat(school, addonEvents); 
const ops = outboxRead().filter(op => op.kind === 'event-create' || op.kind === 'event-update' || op.kind === 'event-delete');
if (!ops.length) { events = visible(extra.length ? eventsServer.concat(extra) : eventsServer); return; }
const replaced = new Set(ops.filter(op => op.kind !== 'event-create').map(op => op.href));
let list = eventsServer.filter(e => !replaced.has(e.pinnHref));
ops.forEach(op => {
if (op.kind === 'event-create') list = list.concat(pendingEventsFromPayload(op.payload, op.uid, OFFLINE_EVENT_PREFIX + op.uid));
else if (op.kind === 'event-update') list = list.concat(pendingEventsFromPayload(op.payload, op.uid, op.href));
});
events = visible(extra.length ? list.concat(extra) : list);
}

function icsCacheKey() { return '/__pinn-offline/calendar/' + encodeURIComponent(outboxFamily()); }
async function writeIcsCache(text) {
try {
if (window.caches) {
const c = await caches.open(OFFLINE_DATA_CACHE);
await c.put(icsCacheKey(), new Response(text, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } }));
return;
}
} catch (e) {   }
try { localStorage.setItem(LS_ICS_CACHE, JSON.stringify({ family: outboxFamily(), text })); } catch (e) {   }
}
async function readIcsCache() {
try {
if (window.caches) {
const c = await caches.open(OFFLINE_DATA_CACHE);
const r = await c.match(icsCacheKey());
if (r) return await r.text();

if (await caches.has(OFFLINE_DATA_CACHE_FORMER)) {
const old = await caches.open(OFFLINE_DATA_CACHE_FORMER);
const o = await old.match('/__pinn-offline/kalender/' + encodeURIComponent(outboxFamily()));
const text = o ? await o.text() : '';
if (text) await c.put(icsCacheKey(), new Response(text, { headers: { 'Content-Type': 'text/calendar; charset=utf-8' } }));
await caches.delete(OFFLINE_DATA_CACHE_FORMER);
if (text) return text;
}
}
} catch (e) {   }
try {
const c = JSON.parse(localStorage.getItem(LS_ICS_CACHE) || 'null');
if (c && c.family === outboxFamily() && typeof c.text === 'string') return c.text;
} catch (e) {   }
return '';
}

function cachedRawEventIcs(href) {
if (!icsCacheText || !href) return '';
const blocks = unfoldICS(icsCacheText).split('BEGIN:VEVENT').slice(1).map(b => 'BEGIN:VEVENT' + b.split('END:VEVENT')[0] + 'END:VEVENT');
const mine = blocks.filter(b => b.split('\n').some(l => l.trim() === 'X-PINN-HREF:' + href));
if (!mine.length) return '';
const master = mine.find(b => !/\nRECURRENCE-ID/.test(b)) || mine[0];
return 'BEGIN:VCALENDAR\nVERSION:2.0\n' + master + '\nEND:VCALENDAR';
}

async function loadEventIcsForEdit(href) {
const op = pendingEventOpForHref(href);
if (op) return buildLocalEventIcs(op.payload, op.uid, href);
let res = null, result = null;
try {
res = await apiFetch('/api/get-calendar-event-raw', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ href }),
});
if (res.ok) result = await res.json().catch(() => null);
} catch (e) { res = null; }
if (result && result.error) throw new Error(result.error);
if (result && result.ics) return result.ics;
const cached = cachedRawEventIcs(href); 
if (cached) return cached;
throw new Error(tk('offline.withoutConnectionDetailsEvent'));
}
 
async function outboxPost(url, payload) {
const res = await apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload || {}) });
const body = await res.json().catch(() => ({}));
if (res.status === 400 && body.error) return { error: body.error, code: body.code || '' };
if (!res.ok) { const err = new Error('HTTP ' + res.status); err.retry = true; throw err; } 
if (body.error) return { error: body.error, code: body.code || '' };
return body;
}
async function sendOutboxOp(op) {
if (op.kind === 'task-save') {
const r = await outboxPost('/api/pinn/tasks/save', op.data);
if (r.error) return r;
if (r.task) taskRecordsServer = [...taskRecordsServer.filter(a => a.id !== r.task.id), r.task];
return { ok: true, task: true };
}
if (op.kind === 'task-done') {
const r = await outboxPost('/api/pinn/tasks/done', { id: op.id, done: op.done });
if (r.error) return r;
if (r.task) taskRecordsServer = taskRecordsServer.map(a => (a.id === r.task.id ? r.task : a));
if (op.done) scheduleDelayedPush(); 
return { ok: true, task: true };
}
if (op.kind === 'task-step' || op.kind === 'task-photo') {
const r = await outboxPost(op.kind === 'task-step' ? '/api/pinn/tasks/step' : '/api/pinn/tasks/photo', op.kind === 'task-step' ? { id: op.id, step: op.step, done: op.done } : { id: op.id, data: op.data });
if (r.error) return r;
if (r.task) taskRecordsServer = taskRecordsServer.map(a => (a.id === r.task.id ? r.task : a));
return { ok: true, task: true };
}
if (op.kind === 'task-delete') {
const r = await outboxPost('/api/pinn/tasks/delete', { id: op.id });
if (r.error) return r;
taskRecordsServer = taskRecordsServer.filter(a => a.id !== op.id);
return { ok: true, task: true };
}
if (op.kind === 'event-create') {
const r = await outboxPost('/api/create-calendar-event', { ...op.payload, clientUid: op.uid, byAddon: !!op.byAddon });
return r.error ? { ...r, event: true } : { ok: true, event: true };
}
if (op.kind === 'event-update') {
const r = await outboxPost('/api/update-calendar-event', { ...op.payload, href: op.href, uid: op.uid, byAddon: !!op.byAddon });
return r.error ? { ...r, event: true } : { ok: true, event: true };
}
if (op.kind === 'event-delete') {
const r = await outboxPost('/api/delete-calendar-event', { href: op.href, byAddon: !!op.byAddon, ics: op.ics || '', calendarName: op.calendarName || '' });
return r.error ? { ...r, event: true } : { ok: true, event: true };
}
return { ok: true }; 
}
function outboxOpLabel(op) {
if (op.kind.startsWith('task-')) {
const title = op.data ? op.data.title : ((taskRecords.find(a => a.id === op.id) || {}).title || '');
return title ? tk('offline.taskNamed', { title }) : tk('offline.task');
}
const title = op.payload ? op.payload.title : '';
return title ? tk('offline.eventNamed', { title }) : tk('offline.event');
}
async function flushOutbox() {
if (outboxFlushing) { outboxRerun = true; return; }
if (!pb.authStore.isValid || !outboxFamily() || !familyRecordId) return;
if (!outboxRead().length) { outboxBlocked = false; refreshOfflineBadge(); return; }
outboxFlushing = true;
let taskChanged = false, eventChanged = false, blocked = false;
try {
for (let guard = 0; guard < 300; guard++) {
const op = outboxRead().find(o => !(o.holdUntil > Date.now())); 
if (!op) break;
let r;
try {
r = await sendOutboxOp(op);
} catch (err) {
blocked = true; 
break;
}
if (r.task) taskChanged = true;
if (r.event) eventChanged = true;
if (r.error) {


const isEvent = op.kind.startsWith('event-');
const tries = (op.tries || 0) + 1;
if (isEvent && tries < 3 && r.code !== 'calendar_view_only') {
outboxReplaceOwn(outboxRead().map(o => (o.opId === op.opId ? { ...o, tries } : o)));
blocked = true;
break;
}
finShowToast(tk('offline.notSent', { what: outboxOpLabel(op), error: r.error }), true);
taskChanged = taskChanged || !isEvent;
eventChanged = eventChanged || isEvent;
}
outboxReplaceOwn(outboxRead().filter(o => o.opId !== op.opId));
}
} finally {
outboxFlushing = false;
}
outboxBlocked = blocked;
refreshOfflineBadge();
if (taskChanged) writeTaskRecordsCache();
rebuildTaskRecords();
renderTasks();
if (eventChanged) await syncAppleCalendarFile(false); 
else { rebuildEvents(); renderCalendar(); }
clearTimeout(outboxRetryTimer);
if (blocked && outboxRead().length) outboxRetryTimer = setTimeout(flushOutbox, 20 * 1000);
if (outboxRerun) { outboxRerun = false; flushOutbox(); }
}
window.addEventListener('online', () => flushOutbox());
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') flushOutbox(); });


function registerOfflineWorker() {
try {
if (!('serviceWorker' in navigator) || !window.isSecureContext) return;
navigator.serviceWorker.getRegistration('/')
.then(reg => reg || navigator.serviceWorker.register('/sw.js', { scope: '/', updateViaCache: 'none' }))
.then(reg => { if (reg && navigator.onLine) reg.update().catch(() => {   }); })
.catch(() => {   });
} catch (e) {   }
}



if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', registerOfflineWorker, { once: true });
else registerOfflineWorker();

(window.PINN_PARTS = window.PINN_PARTS || []).push('offline');
