/* js/streaks.js */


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

;
/* js/returnkey.js */


const ZT_MARK = 'pinnBack';
const ZT_MAX_PAGES = 20;
const ZT_CLOSERS = '[data-tk="common.cancel"], [data-tk="common.close"], [aria-label="Close"], [aria-label="Schlie\u00dfen"]';
const ZT_CLOSE_TEXTS = ['✕', '×', '✖'];
const ZT_NOT_POPUP = '#kidGate, #bioLockScreen, [data-no-back]';
let ztHere = ''; 
let ztTrail = []; 
let ztGoing = false; 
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
return ztActive() ? ztTrail.length + ztInside() + ztPopups().length + (ztMenuOpen() ? 1 : 0) : 0;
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
if (!ztTrail.length) return;
const to = ztTrail.pop();
ztGoing = true;
try { setView(to); } finally { ztGoing = false; }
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
const home = ztHome();
if (name === home) ztTrail = [];
else if (!ztHere) ztTrail = [home];
else if (name !== ztHere && !ztGoing) {
const i = ztTrail.indexOf(name);
if (i >= 0) ztTrail = ztTrail.slice(0, i); 
else ztTrail.push(ztHere);
if (ztTrail[0] !== home) ztTrail.unshift(home);
if (ztTrail.length > ZT_MAX_PAGES) ztTrail.splice(1, ztTrail.length - ZT_MAX_PAGES);
}
ztHere = name;
ztLater();
}

function ztRefresh() { ztLater(); }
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

;
/* js/settingsmenu.js */




const SETM_GROUP_IDS = ['profile', 'appearance', 'start', 'notifications', 'family', 'everyday', 'tech', 'admin', 'help'];

const SETM_ADDON_HOME = { sprache: 'tech' };
function setmGroupId(g) { g = String(g || ''); try { return PINN_VOCAB.value('settingsGroup', g); } catch (e) { return g; } }
const SETM_NARROW = '(max-width: 719.98px)'; 





const SETM_DISPLAY = '[data-tk="settings.display.title"]', SETM_MEMBERS = '[data-tk="settings.members.title"]';
const SETM_TASKS = '[data-tk="settings.tasks.title"]', SETM_PUSH = '#pushSection', SETM_CAL = '#settingsCalendarAccordion';
const SETM_LANG = '#settingsLanguageAccordion', SETM_SHORT = '#settingsShortcutsAccordion', SETM_SHOP = '#settingsShoppingAccordion';
const SETM_LOCK = '#settingsLockAccordion', SETM_SYS = '#settingsSystemAccordion';
const SETM_PUSH_OPT = { stop: '#pushSettingsBox', device: true };
const SETM_GROUPS = [
['profile', '👤', 'setm.g.profile', [
['setm.s.account', [
['account.changePassword', '#accountCard', { part: 'account', click: '#openChangePasswordBtn' }],
['devices.title', '#devicesSection'],
['common.logOut', '#accountCard', { part: 'account' }],
]],
['recipe.trash.title', [
['recipe.trash.title', '#settingsTrashAccordion'],
]],
['setm.s.lock', [
['setm.e.pin', SETM_LOCK, { part: 'pin' }],
['lockc.appTitle', SETM_LOCK, { part: 'applock' }],
['mlock.title', SETM_LOCK, { part: 'menulock' }],
]],
]],
['appearance', '🎨', 'settings.display.title', [
['setm.s.dark', [
['settings.display.darkMode', SETM_DISPLAY, { part: 'dark', own: 'dark' }],
]],
['setm.s.colors', [
['settings.display.customColors', SETM_DISPLAY, { part: 'colors' }],
['setm.e.seasons', '#seasonDetails'],
['settings.tasks.animation', SETM_TASKS, { part: 'animation' }],
['sr.title', '#settingsStreakAccordion'],
]],
['setm.s.view', [
['navbar.title', '#settingsNavBarAccordion'],
]],
['settings.region.title', [
['settings.region.language', SETM_LANG, { part: 'language' }],
['setm.e.region', SETM_LANG, { part: 'region' }],
]],
]],
['start', '🏠', 'setm.g.start', [
['settings.overview.title', [
['settings.overview.subtitle', '[data-tk="settings.overview.title"]'],
]],
['settings.shortcuts.title', [
['setm.e.kzApps', SETM_SHORT, { part: 'shortcutapps' }],
['setm.e.kzLayout', SETM_SHORT, { part: 'shortcutrows' }],
]],
]],
['notifications', '🔔', 'account.push.title', [
['setm.s.device', [
['setm.e.pushDevice', SETM_PUSH, { part: 'device' }],
['quiet.title', SETM_PUSH, Object.assign({ part: 'quiet' }, SETM_PUSH_OPT)],
]],
['setm.s.eventsTasks', [
['setm.e.pushEvents', SETM_PUSH, Object.assign({ part: 'events' }, SETM_PUSH_OPT)],
['setm.e.pushAssign', SETM_PUSH, Object.assign({ part: 'assignments' }, SETM_PUSH_OPT)],
['account.push.completedTitle', SETM_PUSH, Object.assign({ part: 'tasks' }, SETM_PUSH_OPT)],
]],
['setm.s.messages', [
['nav.board', SETM_PUSH, Object.assign({ part: 'board' }, SETM_PUSH_OPT)],
['nav.chat', SETM_PUSH, Object.assign({ part: 'chat' }, SETM_PUSH_OPT)],
]],
['setm.s.household', [
['setm.e.pushPantry', SETM_PUSH, Object.assign({ part: 'pantry' }, SETM_PUSH_OPT)],
]],
['setm.s.outlook', [
['settings.outlook.title', '#settingsOutlookAccordion'],
['setm.e.pushUpdates', SETM_PUSH, Object.assign({ part: 'updates' }, SETM_PUSH_OPT)],
]],
]],
['family', '👨‍👩‍👧', 'setm.g.family', [
['setm.s.people', [
['settings.members.title', SETM_MEMBERS, { part: 'members' }],
['setm.e.household', SETM_MEMBERS, { part: 'housing' }],
]],
['settings.home.title', [
['setm.e.address', '#homeSettingsAccordion'],
]],
]],
['everyday', '📅', 'setm.g.daily', [
['settings.calendar.title', [
['setm.e.calAccounts', SETM_CAL, { part: 'calendars' }],
['settings.holidays.title', SETM_CAL, { part: 'holidays' }],
]],
['settings.shopping.title', [
['settings.shopping.mainShop', SETM_SHOP, { part: 'mainshop' }],
['settings.shopping.specialLists', SETM_SHOP, { part: 'speciallists' }],
['settings.shopping.categories', SETM_SHOP, { part: 'categories' }],
]],
['settings.tasks.title', [
['settings.tasks.householdTasks', SETM_TASKS, { part: 'household' }],
['settings.tasks.cleanup', SETM_TASKS, { part: 'cleanup' }],
]],
]],
['tech', '💡', 'setm.g.tech', [
['settings.smartHome.title', [
['setm.e.smartDevices', '#settingsSmartHomeAccordion'],
['security.title', '#settingsSecurityAccordion', { admin: true }],
]],
]],
['admin', '🛠️', 'setm.g.admin', [
['setm.s.people', [
['account.profiles.title', '#settingsProfilesNest', { admin: true }],
['guests.title', '#guestMenuWrap', { admin: true }],
]],
['dashc.title', [
['account.dashDevices.title', '#dashDevicesNest', { admin: true }],
['account.dashBg.title', '#dashBgWrap', { admin: true }],
['account.dashCount.title', '#dashCountWrap', { admin: true }],
]],
['setm.s.extensions', [
['addon.card.title', '#settingsAddonsAccordion'],
]],
['settings.system.title', [
['settings.system.sync', SETM_SYS, { admin: true, part: 'sync' }],
['setm.e.updates', SETM_SYS, { admin: true, part: 'version' }],
['settings.system.backups', SETM_SYS, { admin: true, part: 'backups' }],
['settings.system.errorLog', SETM_SYS, { admin: true, part: 'errorlog' }],
['sys.access.title', SETM_SYS, { admin: true, part: 'network' }],
['settings.system.data', SETM_SYS, { admin: true, part: 'data' }],
]],
]],
['help', '❓', 'setm.g.help', [
['help.title', [
['help.settings.title', '#settingsHelpAccordion'],
]],
['setm.s.about', [
['', '#settingsGithubAccordion', { name: 'GitHub' }],
]],
]],
];
let setmSelected = ''; 
let setmDetail = null; 
let setmQuery = '';
let setmLastView = '';
let setmReturn = ''; 


let setmGroupsCache = null;
let setmNavDrawn = null; 
let setmMarked = []; 
const setmById = (id) => document.getElementById(id);
const setmView = () => setmById('settingsView');
const setmIn = (sel) => { const r = setmView(); try { return r ? r.querySelector(sel) : null; } catch (e) { return null; } };
function setmFull() { try { return settingsFullAccess(); } catch (e) { return false; } }
function setmActive() { const v = setmView(); return !!v && v.classList.contains('setm-on'); }
function setmNarrow() { try { return window.matchMedia(SETM_NARROW).matches; } catch (e) { return true; } }
function setmChildLocked() { try { return childLockActive(); } catch (e) { return false; } }
function setmMake(tag, cls, text) {
const el = document.createElement(tag);
if (cls) el.className = cls;
if (text) el.textContent = text;
return el;
}
function setmButton(cls, run) {
const b = setmMake('button', cls);
b.type = 'button';
b.addEventListener('click', run);
return b;
}

function setmFold(s) {
return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '');
}
 
function setmPartNodes(card, part) {
if (!card || !part) return [];
const hits = Array.from(card.querySelectorAll('[data-set-part]'))
.filter(n => n.getAttribute('data-set-part').split(/\s+/).includes(part));
return hits.filter(n => !hits.some(o => o !== n && o.contains(n))); 
}
function setmNodesOf(t) {
let nodes = setmPartNodes(t.card, t.part);

if (t.device) {
const box = t.card.querySelector('#pushSettingsBox');
if (box && box.classList.contains('hidden')) nodes = setmPartNodes(t.card, 'device').concat(nodes);
}
return nodes;
}
 
const setmCardOf = (el) => el.closest('#accountCard, details');

function setmHidden(el, stop) {
for (let d = el; d && d !== stop && d.id !== 'settingsView'; d = d.parentElement) {
if (d.classList.contains('hidden') || d.classList.contains('pa-off') || getComputedStyle(d).display === 'none') return true;
}
return false;
}
function setmTarget(sel, o) {
const el = setmIn(sel);
const card = el && setmCardOf(el);
if (!card || setmHidden(card)) return null;
const t = { el: el, card: card, click: o.click, part: o.part, device: !!o.device };
if (o.part) {
const nodes = setmPartNodes(card, o.part);
const stop = o.stop ? card.querySelector(o.stop) : null;
if (!nodes.length || nodes.every(n => setmHidden(n, stop || card))) return null;
}
return t;
}
function setmNameOf(key, o) {
if (o && o.name) return o.name;
try { return tk(key); } catch (e) { return key; }
}
function setmCardTitle(card) {
const t = card.querySelector(':scope > summary .sa-title') || card.querySelector('.sa-title');
return t ? t.textContent.trim() : '';
}
function setmGroupIcon(id, icon) {
if (id === 'family') { try { return PINN_I18N.famIcon(); } catch (e) {   } }
return icon;
}

function setmBuildMenu() {
const v = setmView();
if (!v) return [];
const on = v.classList.contains('setm-on');
v.classList.remove('setm-on');
try { return setmCollect(); } finally { if (on) v.classList.add('setm-on'); }
}
function setmCollect() {
const used = [];
const groups = SETM_GROUPS.map(([id, icon, key, sections]) => ({
id: id, icon: setmGroupIcon(id, icon), label: setmNameOf(key),
sections: sections.map(([title, entries]) => ({
title: setmNameOf(title),
entries: entries.map(([name, sel, opts]) => {
const o = opts || {}, t = setmTarget(sel, o);
if (!t) return null;
used.push(t.card);
return { name: setmNameOf(name, o), admin: !!o.admin, own: o.own, keywords: '', target: t };
}).filter(Boolean),
})),
}));

const more = { id: 'more', icon: '🧩', label: setmNameOf('setm.g.more'), sections: [] };
Array.from(document.querySelectorAll('#settingsView details.pa-set-card')).forEach(card => {
if (used.includes(card) || setmHidden(card)) return;
const name = setmCardTitle(card);
if (!name) return;
const want = setmGroupId(card.dataset.setGroup) || SETM_ADDON_HOME[card.dataset.addon] || '';
const g = SETM_GROUP_IDS.includes(want) ? groups.find(x => x.id === want) : more;
const title = (card.dataset.setSection || '').trim() || (g === more ? (setmNameOf('addon.card.title')) : name);
let s = g.sections.find(x => x.title === title);
if (!s) { s = { title: title, entries: [] }; g.sections.push(s); }
const small = card.querySelector(':scope > summary .set-head small');
s.entries.push({
name: name, admin: card.dataset.setAdmin === '1', keywords: (card.dataset.setKeywords || '') + ' ' + (small ? small.textContent : ''),
target: { el: card, card: card },
});
});
groups.push(more);
return groups.map(g => Object.assign(g, { sections: g.sections.filter(x => x.entries.length) })).filter(g => g.sections.length);
}
 
function setmDarkRow(e, hint) {
const box = setmMake('div', 'setm-own set-card');
const top = setmMake('label', 'setm-line');
const head = setmMake('span', 'setm-text');
head.appendChild(setmMake('span', 'setm-name', e.name));
if (hint) head.appendChild(setmMake('small', '', hint));
top.appendChild(head);
const sw = setmMake('span', 'relative inline-block w-11 h-6');
const input = setmMake('input', 'setm-dark-on peer sr-only');
input.type = 'checkbox';
sw.appendChild(input);
sw.appendChild(setmMake('span', 'absolute inset-0 rounded-full bg-ink/20 peer-checked:bg-pine transition'));
sw.appendChild(setmMake('span', 'absolute left-0.5 top-0.5 w-5 h-5 rounded-full bg-white transition peer-checked:translate-x-5'));
top.appendChild(sw);
box.appendChild(top);
const auto = setmMake('label', 'setm-line');
auto.appendChild(setmMake('span', 'setm-text', tk('settings.display.darkAuto')));
const select = setmMake('select', 'setm-dark-auto rounded-lg border border-ink/15 bg-white px-3 py-2 text-sm');

Array.from(setmIn('#darkAutoSelect').options).forEach(o => select.appendChild(new Option(o.textContent, o.value)));
auto.appendChild(select);
box.appendChild(auto);
const times = setmMake('div', 'setm-dark-times setm-line setm-times');
[['settings.display.darkFrom', 'setm-dark-from'], ['settings.display.darkTo', 'setm-dark-to']].forEach(([key, cls]) => {
const l = setmMake('label', 'setm-time');
l.appendChild(setmMake('span', '', tk(key)));
const i = setmMake('input', cls + ' rounded-lg border border-ink/15 bg-white px-2 py-1.5 text-sm');
i.type = 'time';
l.appendChild(i);
times.appendChild(l);
});
box.appendChild(times);
box.appendChild(setmMake('p', 'setm-dark-hint setm-note'));
if (setmChildLocked()) box.appendChild(setmMake('p', 'setm-note', tk('setm.viewOnly')));
input.addEventListener('change', (ev) => { if (!setmChildLocked()) setDarkMode(ev.target.checked); setmDarkSync(box); });

const changed = () => {
if (!setmChildLocked()) {
setmIn('#darkAutoSelect').value = select.value;
setmIn('#darkFromInput').value = box.querySelector('.setm-dark-from').value;
setmIn('#darkToInput').value = box.querySelector('.setm-dark-to').value;
darkAutoChanged();
}
setmDarkSync(box);
};
box.querySelectorAll('select, input[type=time]').forEach(el => el.addEventListener('change', changed));
setmDarkSync(box);
return box;
}

function setmDarkSync(box) {
darkAutoSyncInputs();
box.querySelector('.setm-dark-on').checked = document.documentElement.classList.contains('dark');
const card = setmIn('#darkModeToggle');
if (card) card.checked = document.documentElement.classList.contains('dark');
box.querySelector('.setm-dark-auto').value = darkAuto;
box.querySelector('.setm-dark-from').value = darkFrom;
box.querySelector('.setm-dark-to').value = darkTo;
box.querySelector('.setm-dark-times').hidden = setmIn('#darkAutoTimes').classList.contains('hidden');
const hint = setmIn('#darkAutoHint'), mine = box.querySelector('.setm-dark-hint');
mine.textContent = hint.textContent;
mine.hidden = hint.classList.contains('hidden');
box.querySelectorAll('input, select').forEach(el => { el.disabled = setmChildLocked(); });
}

const SETM_OWN = {
dark: {
ok: () => typeof setDarkMode === 'function' && typeof darkAutoChanged === 'function' && typeof darkAutoSyncInputs === 'function'
&& !!(setmIn('#darkAutoSelect') && setmIn('#darkFromInput') && setmIn('#darkToInput') && setmIn('#darkAutoTimes') && setmIn('#darkAutoHint')),
row: setmDarkRow,
},
};
 
function setmUnmark() {
setmMarked.forEach(el => el.classList.remove('setm-show', 'setm-path', 'setm-cut', 'setm-keep'));
setmMarked = [];
}

function setmMark(t) {
setmUnmark();
const card = t.card;
const mark = (el, cls) => { el.classList.add(cls); setmMarked.push(el); };
mark(card, 'setm-show');
if (card.tagName === 'DETAILS') card.open = true;
for (let d = card.parentElement; d && !d.classList.contains('set-pane'); d = d.parentElement) {
mark(d, 'setm-path');
if (d.tagName === 'DETAILS') d.open = true;
}
setmNodesOf(t).forEach(n => {
mark(n, 'setm-keep');
for (let d = n.parentElement; d && card.contains(d); d = d.parentElement) mark(d, 'setm-cut');
});
}
function setmCloseCards() { const v = setmView(); if (v) v.querySelectorAll('details[open]').forEach(d => { d.open = false; }); }
function setmScrollTop() { const s = setmById('settingsScroll'); if (s) s.scrollTop = 0; }
function setmOpenDetail(name, t) {
setmScrollTop(); 
setmCloseCards();
const el = t.part ? t.card : t.el; 
setmDetail = { name: name, card: t.card, el: el, part: t.part, device: t.device };
setmClearSearch();
setmRender();

setTimeout(() => {
if (!setmDetail || setmDetail.el !== el) return;
if (el !== t.card && el.getClientRects().length) el.scrollIntoView({ block: 'start' });
else setmScrollTop();
}, 350);
if (t.click) { const b = setmIn(t.click); if (b) b.click(); }
}
function setmBack() {
if (setmDetail && setmReturn) {
const v = setmReturn;
setmReturn = '';
setmDetail = null; setmCloseCards();
setView(v);
return;
}
if (setmDetail) { setmDetail = null; setmCloseCards(); }
else if (setmQuery.trim()) {   }
else setmSelected = '';
setmClearSearch();
setmRender();
}
function setmHome() {
setmDetail = null; setmSelected = ''; setmClearSearch(); setmReturn = '';
if (setmActive()) { setmScrollTop(); setmCloseCards(); setmRender(); }
}
function setmEntryRow(e, hint) {
const own = e.own && SETM_OWN[e.own];
if (own) { try { if (own.ok()) return own.row(e, hint); } catch (err) {   } }
const row = setmButton('setm-row set-card', () => setmOpenDetail(e.name, e.target));
const head = setmMake('span', 'setm-text');
const name = setmMake('span', 'setm-name', e.name);
if (e.admin) {
const lock = setmMake('span', 'setm-admin', '🔒');
lock.title = tk('setm.adminOnly');
name.appendChild(lock);
}
head.appendChild(name);
if (hint) head.appendChild(setmMake('small', '', hint));
row.appendChild(head);
row.appendChild(setmMake('span', 'setm-arrow', '›'));
return row;
}
function setmTextOf(t) {
const n = t.part ? setmNodesOf(t) : [];
return (n.length ? n : [t.card]).map(x => x.textContent).join(' ').replace(/\s+/g, ' ');
}

function setmAll(groups) {
const all = [];
groups.forEach(g => g.sections.forEach(x => x.entries.forEach(e => all.push({ gid: g.id, path: g.label + ' › ' + x.title, e: e }))));
return all;
}

function setmSearch(groups, q) {
const words = setmFold(q).split(/\s+/).filter(Boolean);
if (!words.length) return [];
const has = (text) => { const f = setmFold(text); return words.every(w => f.includes(w)); };
const all = setmAll(groups);
const byName = all.filter(a => has(a.path + ' ' + a.e.name + ' ' + (a.e.keywords || '')));
return byName.length ? byName : all.filter(a => has(setmTextOf(a.e.target)));
}
function setmRender() {
const v = setmView();
if (!v) return;
const full = setmFull();
v.classList.toggle('setm-on', full);
if (!full) { setmUnmark(); v.classList.remove('setm-open'); return; }
const nav = setmById('setmNav'), list = setmById('setmList');
if (!nav || !list) return;
if (setmDetail && !setmDetail.card.isConnected) setmDetail = null; 
setmRenderWho();
const groups = setmMenuGroups();
const current = groups.find(g => g.id === setmSelected) || null;
const q = setmQuery.trim();
const shown = current || groups[0];

const wantOpen = !!(current || q || setmDetail);
if (setmNarrow()) v.classList.toggle('setm-open', wantOpen);
else v.classList.remove('setm-open');
if (setmNavDrawn !== groups) {
nav.textContent = '';
groups.forEach(g => {
const b = setmButton('setm-row set-card setm-group', () => {
setmScrollTop();
setmSelected = g.id; setmDetail = null; setmCloseCards(); setmClearSearch(); setmRender();
});
b.appendChild(setmMake('span', 'set-ico', g.icon));
const text = setmMake('span', 'setm-text');
text.appendChild(setmMake('span', 'setm-name', g.label));
text.appendChild(setmMake('small', '', g.sections.map(x => x.title).join(' · ')));
b.appendChild(text);
b.appendChild(setmMake('span', 'setm-arrow', '›'));
nav.appendChild(b);
});
setmNavDrawn = groups;
}
Array.from(nav.children).forEach((b, i) => b.classList.toggle('setm-active', !q && shown === groups[i]));
list.textContent = '';
list.classList.toggle('setm-detail', !!setmDetail && !q); 
const backBtn = (cls, label) => { const b = setmButton(cls, setmBack); b.textContent = '‹ ' + label; return b; };
if (q) {
setmUnmark();
list.appendChild(backBtn('setm-back', tk('setm.back')));
list.appendChild(setmMake('h3', 'setm-title', tk('setm.results')));
const hits = setmSearch(groups, q);
if (!hits.length) list.appendChild(setmMake('p', 'setm-empty', tk('setm.none')));
hits.forEach(a => list.appendChild(setmEntryRow(a.e, a.path)));
} else if (setmDetail) {
setmMark(setmDetail);
list.appendChild(backBtn('setm-back setm-always', setmReturn ? setmReturnLabel() : (shown ? shown.label : tk('setm.back'))));
list.appendChild(setmMake('h3', 'setm-title', setmDetail.name));
} else {
setmUnmark();
list.appendChild(backBtn('setm-back', tk('setm.back')));
if (shown) {
const title = setmMake('h3', 'setm-title');
title.appendChild(setmMake('span', 'setm-title-ico', shown.icon));
title.appendChild(document.createTextNode(shown.label));
list.appendChild(title);
shown.sections.forEach(x => {
list.appendChild(setmMake('h4', 'setm-sub', x.title));
x.entries.forEach(e => list.appendChild(setmEntryRow(e)));
});
}
}
if (typeof ztRefresh === 'function') ztRefresh();
}
function setmClearSearch() {
setmQuery = '';
const i = setmById('setmSearch');
if (i) i.value = '';
}

function setmMenuGroups() {
if (!setmGroupsCache) setmGroupsCache = setmBuildMenu();
return setmGroupsCache;
}
function setmRenderWho() {
const box = setmById('setmWho'), avatar = setmById('accountAvatar'), name = setmById('accountName');
if (!box || !avatar || !name) return;
const a = avatar.cloneNode(true);
a.removeAttribute('id');
a.querySelectorAll('[id]').forEach(n => n.removeAttribute('id'));
box.textContent = '';
box.appendChild(a);
box.appendChild(setmMake('span', '', name.textContent));
}
 

function setmReturnTo(view) { setmReturn = /^[a-z][a-z0-9_-]{0,40}$/.test(String(view || '')) ? view : ''; }
function setmReturnLabel() {
const n = document.querySelector('#sidebarScroll .nav-item[data-view="' + setmReturn + '"]');
const t = n ? n.textContent.replace(/\s+/g, ' ').trim() : '';
return t || tk('setm.back');
}
function setmDepth() {
if (!setmActive() || currentView !== 'settings') return 0;

return (setmDetail ? 1 : 0) + (setmQuery.trim() || (setmSelected && setmNarrow()) ? 1 : 0);
}
if (typeof ztAddLevels === 'function') ztAddLevels({ depth: setmDepth, step: () => { if (setmDepth()) setmBack(); } });
 

function setmOnView(view) {
try {
if (view !== 'settings' && view !== 'account') {
setmReturn = '';
if (setmLastView === 'settings') { setmDetail = null; setmSelected = ''; setmClearSearch(); setmUnmark(); setmCloseCards(); }
} else if (setmLastView !== 'settings') {
setmDetail = null; setmSelected = ''; setmClearSearch(); setmUnmark(); setmCloseCards();
}
setmLastView = view === 'account' ? 'settings' : view;
} catch (e) { console.warn('[settings]', e); }
}

function setmRefresh() {
setmDrawnOnce = true;
setmGroupsCache = null;
try {
const a = document.activeElement;
if (a && a.closest && a.closest('#settingsView .setm-own')) return;
setmRender();
} catch (e) { console.warn('[settings]', e); }
}

function setmOpenTarget(el) {
if (!el || !setmFull()) return false;
const v = setmView();
if (!v || !v.contains(el)) return false;
if (!setmActive()) setmRender();
const groups = setmMenuGroups();
const card = setmCardOf(el) || el;
const all = setmAll(groups).map(a => a.e).filter(e => e.target.card === card || card.contains(e.target.card));
const inPart = all.find(e => e.target.part && setmNodesOf(e.target).some(n => n === el || n.contains(el)));
const whole = all.find(e => !e.target.part && e.target.card === card);
const pick = inPart || whole || all.find(e => e.target.card !== card && (e.target.card === el || e.target.card.contains(el)));
const group = pick && groups.find(g => g.sections.some(x => x.entries.includes(pick)));
if (group) setmSelected = group.id;
if (pick) setmOpenDetail(pick.name, Object.assign({}, pick.target, { el: el === card ? pick.target.el : el }));
else setmOpenDetail(setmCardTitle(card) || tk('settings.title'), { el: el, card: card });
return true;
}



let setmDrawnOnce = false;
function setmSearchItems() {
if (!setmFull()) return [];
if (!setmDrawnOnce && typeof renderSettings === 'function') { try { renderSettings(); } catch (e) {   } }
return setmAll(setmMenuGroups()).map(a => ({
name: a.e.name, path: a.path, keywords: a.e.keywords || '', text: setmTextOf(a.e.target),
open: () => {
setView('settings');
setmSelected = a.gid;
setmOpenDetail(a.e.name, a.e.target);
},
}));
}
(function setmStart() {
const input = setmById('setmSearch');
if (input) input.addEventListener('input', (ev) => { setmQuery = String(ev.target.value || '').slice(0, 80); setmDetail = null; setmRender(); });

document.addEventListener('click', (ev) => {
const gear = ev.target && ev.target.closest ? ev.target.closest('.nav-item[data-view="settings"]') : null;
if (gear && currentView === 'settings') setTimeout(setmHome, 0);
}, true);

document.addEventListener('toggle', (ev) => {
const d = ev.target;
if (!setmActive() || !d || d.tagName !== 'DETAILS' || !d.open || !setmView().contains(d) || !d.closest('.set-pane')) return;
if (setmDetail && (setmDetail.card.contains(d) || d.contains(setmDetail.card))) return;
const name = d.querySelector(':scope > summary .sa-title');
if (!name || setmQuery.trim()) return;
setmDetail = { name: name.textContent.trim(), card: d, el: d };
setmRender();
}, true);

const box = setmById('pushSettingsBox');
if (box) {
let off = box.classList.contains('hidden');
new MutationObserver(() => {
if (off === box.classList.contains('hidden')) return;
off = !off;
setmGroupsCache = null;
if (setmActive() && setmDetail && setmDetail.card.contains(box) && !setmQuery.trim()) setmMark(setmDetail);
}).observe(box, { attributes: true, attributeFilter: ['class'] });
}

new MutationObserver(() => {
if (!setmActive()) return;
document.querySelectorAll('#settingsView .setm-dark-on').forEach(i => { i.checked = document.documentElement.classList.contains('dark'); });
}).observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });

window.addEventListener('resize', () => {
if (!setmActive()) return;

const v = setmView();
if (v) {
const wantOpen = setmNarrow() && !!(setmSelected || setmQuery.trim() || setmDetail);
if (v.classList.contains('setm-open') !== wantOpen) v.classList.toggle('setm-open', wantOpen);
}
if (typeof ztRefresh === 'function') ztRefresh();
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('settingsmenu');

;
/* js/notices.js */





function hwLayout() {
const header = document.querySelector('#appShell > header');
const top = Math.round((header ? header.getBoundingClientRect().bottom : 60) + 8);
const b = document.getElementById('hwBanner');
let next = top;
if (b && !b.classList.contains('hidden')) {
b.style.top = top + 'px';
next = top + b.offsetHeight + 8;
}

const lp = document.getElementById('lpBanner');
if (lp && !lp.classList.contains('hidden')) {
lp.style.top = next + 'px';
next = next + lp.offsetHeight + 8;
}

const ab = document.getElementById('abBanner');
if (ab && !ab.classList.contains('hidden')) {
ab.style.top = next + 'px';
next = next + ab.offsetHeight + 8;
}
const hint = document.getElementById('ntHint');
if (hint && !hint.classList.contains('hidden')) hint.style.top = next + 'px';
}
function hwBannerOffset() {
const b = document.getElementById('hwBanner');
const hw = b && !b.classList.contains('hidden') ? b.offsetHeight + 8 : 0;
const lpb = document.getElementById('lpBanner');
const lp = lpb && !lpb.classList.contains('hidden') ? lpb.offsetHeight + 8 : 0;
let ab = 0;
try { ab = abBannerOffset(); } catch (e) { ab = 0; }
return hw + lp + ab;
}
function hwSosVibrate(p) { try { if (navigator.vibrate) navigator.vibrate(p); } catch (e) {   } }

async function hwSosBrowserPos() {
try {
if (!navigator.geolocation || !navigator.permissions || !navigator.permissions.query) return null;
const st = await navigator.permissions.query({ name: 'geolocation' });
if (!st || st.state !== 'granted') return null;
return await new Promise((resolve) => {
const t = setTimeout(() => resolve(null), 2500);
navigator.geolocation.getCurrentPosition(
(p) => { clearTimeout(t); resolve({ lat: p.coords.latitude, lon: p.coords.longitude, accuracy: Math.round(p.coords.accuracy || 0) || null }); },
() => { clearTimeout(t); resolve(null); },
{ enableHighAccuracy: true, timeout: 2500, maximumAge: 60000 }
);
});
} catch (e) { return null; }
}


var LS_NT_SEEN = 'pinn.notices.seen';
var LS_NT_HIDDEN_NEWS = 'pinn.notices.hidden'; 
var LS_NT_HIDDEN_HW = 'pinn.notices.waysHomeHidden'; 
var LS_NT_ACT = 'pinn.notices.family'; 
var ntSwipe = null; 
var ntSwipeEndedAt = 0; 
var ntClearing = false; 
var ntRenderDeferred = false; 
var ntActMem = null; 
var ntActBusy = false;
var ntActLastFetch = 0;
var ntPanelSeenBefore = 0; 
var ntUrlParams = (() => { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
var ntStarted = false;
var ntPanelOpen = false;
var ntKnownPending = null; 
var ntAutoAsked = new Set(); 
var ntHiddenAt = 0;
 
function ntFamily() { return (currentUser() && currentUser().family) || ''; }
function ntReadLs(key) {
try { const v = JSON.parse(localStorage.getItem(key) || 'null'); return v && v.family === ntFamily() ? v : null; } catch (e) { return null; }
}
function ntWriteLs(key, obj) {
try { localStorage.setItem(key, JSON.stringify({ ...obj, family: ntFamily() })); } catch (e) {   }
}
function ntCmpVer(a, b) {
const pa = String(a || '0').split('.').map(Number), pb = String(b || '0').split('.').map(Number);
for (let i = 0; i < Math.max(pa.length, pb.length); i++) {
const x = pa[i] || 0, y = pb[i] || 0;
if (x !== y) return x > y ? 1 : -1;
}
return 0;
}

function ntShortAddr(name) {
const parts = String(name || '').split(',').map(x => x.trim()).filter(Boolean)
.filter(x => !/^(Deutschland|Germany|\u00d6sterreich|Schweiz)$/i.test(x))
.filter(x => !/^(Landkreis|Kreis|Regierungsbezirk|Verwaltungsgemeinschaft)\b/i.test(x))
.filter(x => !/^(Baden-W\u00fcrttemberg|Bayern|Berlin|Brandenburg|Bremen|Hamburg|Hessen|Mecklenburg-Vorpommern|Niedersachsen|Nordrhein-Westfalen|Rheinland-Pfalz|Saarland|Sachsen|Sachsen-Anhalt|Schleswig-Holstein|Th\u00fcringen)$/i.test(x));
return parts.slice(0, 5).join(', ').slice(0, 200);
}
function ntWhen(iso) {
const t = typeof iso === 'number' ? iso : Date.parse(iso || '');
if (!t) return '';
const d = new Date(t);
const today = new Date();
const yest = new Date(); yest.setDate(yest.getDate() - 1);
const hm = d.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' });
if (d.toDateString() === today.toDateString()) return tk('bell.todayAt', { time: hm });
if (d.toDateString() === yest.toDateString()) return tk('bell.yesterdayAt', { time: hm });
return tk('bell.dateAt', { date: d.toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short' }), time: hm });
}


function ntK(key, vals) {
const marks = {}, html = [];
Object.keys(vals || {}).forEach(k => {
if (k === 'n') { marks.n = vals.n; return; }
marks[k] = '\u0001' + html.length + '\u0002';
html.push(vals[k]);
});
return escapeHtml(tk(key, marks)).replace(/\u0001(\d+)\u0002/g, (m, i) => (html[+i] != null ? String(html[+i]) : ''));
}

var NT_WORDS = {
Jemand: 'lists.someone', Foto: 'bell.word.photo', Zettel: 'bell.word.note', Liste: 'bell.word.list', Umfrage: 'bell.word.poll',
Countdown: 'bell.word.countdown', Dokument: 'bell.word.document', Vertrag: 'bell.word.contract', Fahrzeug: 'bell.word.vehicle',
Buchung: 'bell.word.transaction', Einkaufsliste: 'bell.word.shoppingList', Kasse: 'bell.word.fund', Einkauf: 'bell.word.shopping',
};
function ntW(s) {
s = String(s || '');
return Object.prototype.hasOwnProperty.call(NT_WORDS, s) ? tk(NT_WORDS[s]) : s;
}

function ntClock(ms) {
if (!ms) return '';
const d = new Date(ms);
const t = tk('bell.clock', { time: d.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }) });
return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' }) + ', ' + t;
}
function ntDur(min) {
const n = Math.max(1, Math.round(Number(min) || 0));
return n >= 60 ? tk('bell.durHM', { h: Math.floor(n / 60), m: n % 60 }) : tk('loc.durMin', { n });
}

function ntEventZ(e) {
const z = String((e && e.z) || '');
if (!z) return z;
const m = String((e && e.d) || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
if (!m) return z;
const day = new Date(+m[1], +m[2] - 1, +m[3]).toLocaleDateString(sysLocale(), { weekday: 'short', day: '2-digit', month: '2-digit' });
const tm = z.match(/(\d\d:\d\d) Uhr/);
return tm ? tk('bell.dateAt', { date: day, time: tm[1] }) : day;
}

function ntApplyAuto(list) {
let changed = false;
shoppingPlans = shoppingPlans.map(p => {
if (p.auto) return p;
const x = list.find(e => e && (e.task || e.aufgabe) === p.id); 
if (!x) return p;
changed = true;
const lists = x.lists || x.listen;
return { ...p, auto: { time: Number(x.time || x.zeit) || Date.now(), memberId: x.memberId || '', who: x.who || x.wer || '', minutes: Number(x.minutes || x.minuten) || 0, lists: Array.isArray(lists) ? lists : [] } };
});
if (changed) { persistState(); ntRefresh(); }
}


function ntPurchases() {
if (isCurrentUserGuest() || !isViewAllowed('finance')) return [];
return shoppingPlans
.filter(p => !p.bookedAt)
.map(p => {
const task = taskRecords.find(a => a.id === p.id);
if (!task || !task.done) return null;
const lists = p.listIds.map(id => getShoppingList(id)).filter(Boolean);
return lists.length ? { plan: p, task, lists } : null;
})
.filter(Boolean)
.sort((a, b) => String(b.task.doneAt || '').localeCompare(String(a.task.doneAt || '')));
}
function ntSeenVersion() {
let v = '';
try { v = localStorage.getItem(LS_NT_SEEN) || ''; } catch (e) { v = ''; }
if (!v) {

const all = changelogData();
if (all.length < 2) return '';
v = all[1].v;
try { localStorage.setItem(LS_NT_SEEN, v); } catch (e) {   }
}
return v;
}
function ntHiddenRead(key) {
try { const v = JSON.parse(localStorage.getItem(key) || '[]'); return Array.isArray(v) ? v.map(String) : []; } catch (e) { return []; }
}
function ntHiddenAdd(key, id, max) {
const list = ntHiddenRead(key).filter(x => x !== id);
list.push(String(id));
try { localStorage.setItem(key, JSON.stringify(list.slice(-(max || 60)))); } catch (e) {   }
}


let ntNewsAsked = false;
function ntNewsEnsure() {
if (changelogData().length || ntNewsAsked) return;
ntNewsAsked = true;
changelogLoadTexts().then(ok => { ntNewsAsked = false; if (ok) ntRefresh(); });
}
function ntNews() {
const all = changelogData();
if (!all.length) { ntNewsEnsure(); return []; }
const seen = ntSeenVersion();
if (!seen) return [];
const hidden = new Set(ntHiddenRead(LS_NT_HIDDEN_NEWS));
return all.map(changelogEntry).filter(e => ntCmpVer(e.v, seen) > 0 && !hidden.has(e.v));
}
function ntMarkNewsRead() {
try { localStorage.setItem(LS_NT_SEEN, APP_VERSION); localStorage.removeItem(LS_NT_HIDDEN_NEWS); } catch (e) {   }
ntRefresh();
}


var NT_ACT_MAX_AGE = 3 * 24 * 60 * 60 * 1000;
function ntActKey() {
const u = currentUser();
return { family: ntFamily(), user: (u && u.id) || '' };
}
function ntActState() {
const k = ntActKey();
if (ntActMem && ntActMem.family === k.family && ntActMem.user === k.user) return ntActMem;
let st = null;
try { st = JSON.parse(localStorage.getItem(LS_NT_ACT) || 'null'); } catch (e) { st = null; }
if (!st || st.family !== k.family || st.user !== k.user || !Array.isArray(st.list)) {

st = { family: k.family, user: k.user, list: [], seenAt: Date.now(), hidden: {} };
}
if (!st.hidden || typeof st.hidden !== 'object') st.hidden = {};
if (!Number(st.seenAt)) st.seenAt = Date.now();

st.list = st.list.map(x => (x && x.kind && x.kind !== 'push' && PINN_VOCAB.changed('noticeKind', x.kind)) ? ntActNormalize(x) : x).filter(Boolean);
ntActMem = st;
return st;
}
function ntActSave() {
if (!ntActMem) return;
try { localStorage.setItem(LS_NT_ACT, JSON.stringify(ntActMem)); } catch (e) {   }
}



function ntActNormalize(raw) {
const x = PINN_API_KEYS.toNew(raw || {});
if (!x || !x.id || !x.kind) return null;
return {

id: String(x.id), kind: PINN_VOCAB.value('noticeKind', String(x.kind)),
target: x.kind === 'push' ? String(x.target || '') : PINN_VOCAB.value('noticeTarget', String(x.target || '')),
type: x.kind === 'push' ? String(x.type || '') : PINN_VOCAB.value('noticeType', PINN_VOCAB.value('listType', String(x.type || ''))),
who: String(x.who || ''), member: String(x.member || ''), name: String(x.name || ''),
title: String(x.title || ''), count: Math.max(1, Number(x.count) || 1),
text: String(x.text || ''), link: String(x.link || ''),
entries: Array.isArray(x.entries) ? x.entries.filter(e => e && e.t).slice(0, 12) : [],
time: Number(x.time) || Date.now(),
};
}



const NT_LOCK_KEYS = {
'shopping': 'lists', 'shopping-list': 'lists', 'shopping-done': 'lists', 'shopping-removed': 'lists', 'shopping-list-renamed': 'lists', 'shopping-list-removed': 'lists',
'list': 'lists', 'list-new': 'lists', 'list-done': 'lists', 'list-renamed': 'lists', 'list-removed': 'lists',
'meal': 'recipes', 'recipe': 'recipes', 'task': 'tasks', 'task-done': 'tasks', 'event': 'calendar', 'pantry': 'pantry',
'emergency-pass': ['family', 'family:gesundheit'],
'expense': ['finance', 'finance:expenses'], 'settlement': ['finance', 'finance:expenses'], 'contract': ['finance', 'finance:contracts'],
'vehicle': 'vehicles', 'vehicle-log': 'vehicles', 'document': 'documents',
};
function ntActAllowed(a) {
if (NT_LOCK_KEYS[a.kind] && typeof mlsHidden === 'function' && mlsHidden(NT_LOCK_KEYS[a.kind])) return false;
switch (a.kind) {
case 'push': return true; 
case 'shopping': case 'shopping-list': case 'shopping-done': case 'shopping-removed':
case 'shopping-list-renamed': case 'shopping-list-removed':
return isViewAllowed('lists');
case 'list': case 'list-new': case 'list-done': case 'list-renamed': case 'list-removed': {
if (!isViewAllowed('lists')) return false;
const l = familyLists.find(x => x.id === a.target);
return !l || lsVisible(l); 
}
case 'meal': return isViewAllowed('recipes') || isViewAllowed('overview');
case 'recipe': return isViewAllowed('recipes');
case 'task': case 'task-done': {
if (!isViewAllowed('tasks')) return false;
if (!childLockActive()) return true;
return a.entries.some(e => e && taskRecords.some(x => x.id === e.id)); 
}
case 'event': return isViewAllowed('calendar') || isViewAllowed('overview');
case 'pantry': return isViewAllowed('pantry');
case 'member': return true;
case 'emergency-pass': return isViewAllowed('family');
case 'expense': case 'settlement': case 'contract':
return !isCurrentUserGuest() && isViewAllowed('finance');
case 'vehicle': case 'vehicle-log':
return !isCurrentUserGuest() && (isViewAllowed('vehicles') || isViewAllowed('finance'));
case 'document': return !isCurrentUserGuest() && isViewAllowed('documents');

default: return typeof paBellAllowed === 'function' && paBellAllowed(a);
}
}
function ntActivities() {
if (!ntStarted || !ntFamily()) return [];
const st = ntActState();
const me = st.user;
const min = Date.now() - NT_ACT_MAX_AGE;
const single = st.list
.filter(a => a && a.time >= min && a.who !== me && !(st.hidden[a.id] && st.hidden[a.id] >= a.time))
.filter(a => { try { return ntActAllowed(a); } catch (e) { return false; } })
.map(a => {

if ((a.kind !== 'task' && a.kind !== 'task-done') || !childLockActive()) return a;
const entries = a.entries.filter(e => e && taskRecords.some(x => x.id === e.id));
return { ...a, entries: entries, count: Math.max(1, entries.length) };
})
.sort((a, b) => b.time - a.time);
return ntActMergeDay(single);
}


function ntActMergeDay(list) {
const groups = new Map();
list.forEach(a => {

const k = a.kind === 'push' ? 'push|' + a.id : [a.kind, a.target, a.who, new Date(a.time).toDateString()].join('|');
if (!groups.has(k)) groups.set(k, []);
groups.get(k).push(a);
});
return Array.from(groups.values()).map(g => {
if (g.length === 1) return { ...g[0], ids: [g[0].id] };
const seen = new Set();
const entries = [];
g.forEach(a => a.entries.forEach(e => {
const k = e.id ? 'i:' + e.id : 't:' + e.t;
if (seen.has(k)) return;
seen.add(k);
entries.push(e);
}));
const head = g[0]; 
return {
...head,
ids: g.map(a => a.id),
count: Math.max(entries.length, g.reduce((s, a) => s + (Number(a.count) || 1), 0) - (g.reduce((s, a) => s + a.entries.length, 0) - entries.length)),
entries: entries.slice(0, 12),
time: Math.max(...g.map(a => a.time)),
};
}).sort((a, b) => b.time - a.time);
}

function ntActHide(a) {
const st = ntActState();
(a.ids && a.ids.length ? a.ids : [a.id]).forEach(id => {
const x = st.list.find(y => y.id === id);
st.hidden[id] = Math.max(x ? x.time : 0, a.time || 0) || Date.now();
});
ntActSave();
}
function ntActUnseen() {
if (!ntStarted) return [];
const seen = ntActState().seenAt;
return ntActivities().filter(a => a.time > seen);
}
function ntActMarkSeen() {
const st = ntActState();
const newest = ntActivities().reduce((m, a) => Math.max(m, a.time), 0);
st.seenAt = Math.max(Date.now(), newest);
ntActSave();
}
async function ntActFetch(force) {
if (!ntStarted || ntActBusy || !ntFamily() || !familyRecordId) return;
if (!force && Date.now() - ntActLastFetch < 20000) return;
if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
ntActBusy = true;
ntActLastFetch = Date.now();
try {
const res = await apiFetch('/api/pinn/notices', { cache: 'no-store' });
if (!res.ok) return; 
const body = await res.json().catch(() => null);
if (!body || !Array.isArray(body.notices)) return;
const st = ntActState();
const before = new Set(ntActUnseen().map(a => a.id + ':' + a.time));
st.list = body.notices.map(ntActNormalize).filter(Boolean);
Object.keys(st.hidden).forEach(id => { if (!st.list.some(a => a.id === id)) delete st.hidden[id]; });
ntActSave();
const fresh = ntActUnseen().filter(a => !before.has(a.id + ':' + a.time));
if (fresh.length && !ntPanelOpen) ntRing();
ntRefresh();
} catch (e) {
 
} finally {
ntActBusy = false;
}
}
function ntActWho(a) {
const m = a.member && typeof memberById === 'function' ? memberById(a.member) : null;
return { m, name: m ? memberLabelRaw(m) : (a.name || tk('lists.someone')) };
}
function ntActDate(ymd) {
const m = String(ymd || '').match(/^(\d{4})-(\d{2})-(\d{2})/);
if (!m) return '';
const d = new Date(+m[1], +m[2] - 1, +m[3]);
const today = new Date(); today.setHours(0, 0, 0, 0);
const diff = Math.round((d - today) / 86400000);
if (diff === 0) return tk('bell.today');
if (diff === 1) return tk('bell.tomorrow');
return d.toLocaleDateString(sysLocale(), { weekday: 'short', day: '2-digit', month: '2-digit' });
}

function ntActQuote(t) {
const q = tk('bell.quote', { text: '\u0001' }).split('\u0001');
return escapeHtml(q[0]) + escapeHtml(ntW(t)) + escapeHtml(q[1] || '');
}


var NT_PUSH_ICONS = {
event: '⏰', daily: '☀️', assignment: '📌', child: '⭐', all: '🎉', document: '📄',
contract: '📝', fund: '💶', settlement: '💸', shopping: '🛒', task: '✅', birthday: '🎂', update: '🆕', sos: '🆘',
board: '🧷', health: '💧', security: '🛡️', poll: '📊', loan: '🤝', shop: '🛒', location: '📍', whereareyou: '📍', vehicle: '🚗', pets: '🐾', feeder: '🍽️',
pinnwand: '🧷', laden: '🛒', ortung: '📍', gesundheit: '💧', fahrzeug: '🚗',
};
function ntEuro(v) { return typeof fmtEur === 'function' ? fmtEur(v) : (Math.round((v || 0) * 100) / 100).toFixed(2) + ' ' + (typeof curSym === 'function' ? curSym() : '¥'); }
function ntFundName(a) {
const k = typeof fundById === 'function' ? fundById(a.target) : null;
return k ? i18nT(fundDisplayName(k)) : (a.title ? ntW(a.title) : tk('bell.word.fund'));
}


function ntFundBalanceHtml(fundId) {
try {
if (!fundId || fundId !== activeFundId) return '';
const k = fundById(fundId);
if (!k || !fundIsShared(k)) return '';
if (!expensesLoaded && !finServerList.length) return '';
const me = currentMember() ? currentMember().id : '';
const { bal, transfers } = fundBalances(k);
if (!me || !(me in bal)) return '';
const nm = id => { const m = fundPartById(id); return escapeHtml(m ? memberLabel(m) : '?'); };
const mine = transfers.filter(t => t.from === me || t.to === me).map(t => t.from === me
? ntK('bell.youOwe', { name: nm(t.to), amount: `<b>${escapeHtml(ntEuro(t.amount))}</b>` })
: ntK('bell.owesYou', { name: nm(t.from), amount: `<b>${escapeHtml(ntEuro(t.amount))}</b>` }));
if (mine.length) return '⚖️ ' + mine.join(' · ');
return Math.abs(bal[me] || 0) < 0.005 ? '⚖️ ' + escapeHtml(tk('bell.settled')) : '';
} catch (e) { return ''; }
}

function ntActText(a) {
const who = ntActWho(a);
const nm = `<b>${escapeHtml(who.name)}</b>`;
const n = a.count;
const first = a.entries[0] || { t: '' };
const names = a.entries.map(e => ntW(e.t));
const listNames = () => {
const shown = escapeHtml(names.slice(0, 6).join(', '));
return shown + (n > Math.min(6, names.length) ? ` … (${n})` : '');
};
const q = ntActQuote;
const t = lsTypeSafe(a.type);
const shopList = () => {
const l = getShoppingList(a.target);
return { l, name: `<b>${escapeHtml((l && l.name) || (a.title ? ntW(a.title) : tk('bell.word.shoppingList')))}</b>` };
};
const items = z => {
const m = String(z || '').match(/^(\d+) Artikel$/);
return m ? tk('bell.act.items', { n: Number(m[1]) }) : String(z || '');
};
switch (a.kind) {
case 'push': {
const text = String(a.text || '').trim();
return {
ico: NT_PUSH_ICONS[a.type] || '🔔',
main: `<b>${escapeHtml(a.title || 'pinn.')}</b>`,
sub: escapeHtml(text).replace(/\n/g, '<br>'),
long: true,
};
}
case 'shopping': {
const { l, name } = shopList();
return {
ico: l ? shoppingListLogoHtml(l, 30) : '🛒',
main: n === 1 ? ntK('bell.act.shopAdded', { name: nm, item: q(first.t), list: name }) : ntK('bell.act.shopAddedN', { name: nm, n, list: name }),
sub: n === 1 ? '' : listNames(),
};
}
case 'shopping-done': {
const { l, name } = shopList();
return {
ico: l ? shoppingListLogoHtml(l, 30) : '🛒',
main: n === 1 ? ntK('bell.act.shopChecked', { name: nm, item: q(first.t), list: name }) : ntK('bell.act.shopCheckedN', { name: nm, n, list: name }),
sub: n === 1 ? '' : listNames(),
};
}
case 'shopping-removed': {
const { l, name } = shopList();
return {
ico: l ? shoppingListLogoHtml(l, 30) : '🛒',
main: n === 1 ? ntK('bell.act.shopRemoved', { name: nm, item: q(first.t), list: name }) : ntK('bell.act.shopRemovedN', { name: nm, n, list: name }),
sub: n === 1 ? '' : listNames(),
};
}
case 'shopping-list':
return { ico: '🛒', main: ntK('bell.act.shopListCreated', { name: nm, title: q(a.title || first.t) }), sub: '' };
case 'shopping-list-renamed':
return { ico: '🛒', main: ntK('bell.act.shopListRenamed', { name: nm, old: q(first.z || '…'), title: q(first.t) }), sub: '' };
case 'shopping-list-removed':
return { ico: '🗑️', main: ntK('bell.act.shopListDeleted', { name: nm, title: q(a.title || first.t) }), sub: '' };
case 'list-new':
return { ico: t.icon, main: ntK('bell.act.listCreated', { name: nm, title: q(a.title || first.t), type: escapeHtml(t.withArticle) }), sub: '' };
case 'list-renamed':
return { ico: t.icon, main: ntK('bell.act.listRenamed', { name: nm, old: q(first.z || '…'), type: escapeHtml(t.withArticle), title: q(first.t) }), sub: '' };
case 'list-removed':
return { ico: '🗑️', main: ntK('bell.act.listDeleted', { name: nm, title: q(a.title || first.t), type: escapeHtml(t.withArticle) }), sub: '' };
case 'list': {
if (a.type === 'wish') {
return { ico: t.icon, main: n === 1 ? ntK('bell.act.wish', { name: nm, item: q(first.t) }) : ntK('bell.act.wishN', { name: nm, n }), sub: n === 1 ? escapeHtml(ntW(a.title)) : listNames() };
}
return {
ico: t.icon,
main: n === 1 ? ntK('bell.act.listAdded', { name: nm, item: q(first.t), list: q(a.title) }) : ntK('bell.act.listAddedN', { name: nm, n, list: q(a.title) }),
sub: n === 1 ? escapeHtml(i18nT(t.label)) : listNames(),
};
}
case 'list-done':
return {
ico: t.icon,
main: n === 1 ? ntK('bell.act.listChecked', { name: nm, item: q(first.t), list: q(a.title) }) : ntK('bell.act.listCheckedN', { name: nm, n, list: q(a.title) }),
sub: n === 1 ? escapeHtml(i18nT(t.label)) : listNames(),
};
case 'meal':
return {
ico: '🍽️',
main: n === 1 ? ntK('bell.act.meal', { name: nm, meal: q(first.t), when: escapeHtml(ntActDate(first.d) || tk('bell.act.theWeek')) }) : ntK('bell.act.mealN', { name: nm, n }),
sub: n === 1 ? '' : a.entries.slice(0, 6).map(e => escapeHtml(e.t) + (e.d ? ' (' + escapeHtml(ntActDate(e.d)) + ')' : '')).join(', '),
};
case 'recipe':
return { ico: '📖', main: n === 1 ? ntK('bell.act.recipe', { name: nm, title: q(first.t) }) : ntK('bell.act.recipeN', { name: nm, n }), sub: n === 1 ? '' : listNames() };
case 'task':
return {
ico: '✅',
main: n === 1 ? ntK('bell.act.task', { name: nm, title: q(first.t) }) : ntK('bell.act.taskN', { name: nm, n }),
sub: n === 1 ? (first.d ? escapeHtml(tk('bell.act.due', { when: ntActDate(first.d) })) : '') : listNames(),
};
case 'task-done':
return {
ico: '✔️',
main: n === 1 ? ntK('bell.act.taskDone', { name: nm, title: q(first.t) }) : ntK('bell.act.taskDoneN', { name: nm, n }),
sub: n === 1 ? (a.type === 'household' ? escapeHtml(tk('bell.act.household')) : '') : listNames(),
};
case 'event':
return {
ico: '📅',
main: n === 1 ? ntK('bell.act.event', { name: nm, title: q(first.t) }) : ntK('bell.act.eventN', { name: nm, n }),
sub: n === 1 ? escapeHtml(ntEventZ(first)) : a.entries.slice(0, 4).map(e => escapeHtml(e.t) + (e.z ? ' (' + escapeHtml(ntEventZ(e)) + ')' : '')).join(', '),
};
case 'pantry':
return { ico: '🥫', main: n === 1 ? ntK('bell.act.pantry', { name: nm, item: q(first.t) }) : ntK('bell.act.pantryN', { name: nm, n }), sub: n === 1 ? '' : listNames() };
case 'member': {
const m = first.id && typeof memberById === 'function' ? memberById(first.id) : null;
return {
ico: m ? `<span class="nt-act-ico nt-ava" style="border-color:${escapeHtml(memberBorderColor(m))}">${memberAvatarInnerHTML(m)}</span>` : '👋',
main: n === 1 ? ntK('bell.act.member', { name: nm, member: `<b>${escapeHtml(first.t)}</b>` }) : ntK('bell.act.memberN', { name: nm, n }),
sub: n === 1 ? escapeHtml(first.z ? i18nT(first.z) : '') : listNames(),
};
}
case 'emergency-pass':
return { ico: '🩺', main: ntK('bell.act.emergencyCard', { name: nm, member: `<b>${escapeHtml(a.title || first.t)}</b>` }), sub: '' };
case 'expense': {
const sum = a.entries.reduce((x, e) => x + (Number(e.b) || 0), 0);
const bal = ntFundBalanceHtml(a.target);
const cname = escapeHtml(ntFundName(a));
const isKind = z => /^\d+ Artikel$/.test(String(z || ''));
let main;
if (n === 1 && Number(first.b) < 0) main = ntK('bell.act.income', { name: nm, title: q(first.t), amount: `<b>${escapeHtml(ntEuro(-first.b))}</b>` });
else if (n === 1 && first.z && !isKind(first.z)) main = ntK('bell.act.wentShopping', { name: nm, shop: `<b>${escapeHtml(first.z)}</b>`, amount: `<b>${escapeHtml(ntEuro(first.b))}</b>` });
else if (n === 1) main = ntK('bell.act.booked', { name: nm, title: q(first.t), amount: `<b>${escapeHtml(ntEuro(first.b))}</b>` });
else main = ntK('bell.act.expensesN', { name: nm, n, amount: `<b>${escapeHtml(ntEuro(sum))}</b>` });
const details = n === 1 ? (isKind(first.z) ? escapeHtml(items(first.z)) : '') : a.entries.slice(0, 4).map(e => escapeHtml(isKind(e.z) ? ntW(e.t) : (e.z || ntW(e.t))) + ' ' + escapeHtml(ntEuro(e.b))).join(', ');
return { ico: '💶', main, sub: [details, cname].filter(Boolean).join(' · '), extra: bal };
}
case 'settlement': {
return { ico: '💸', main: ntK('bell.act.settlement', { name: nm, amount: `<b>${escapeHtml(ntEuro(first.b))}</b>` }), sub: escapeHtml(ntFundName(a)), extra: ntFundBalanceHtml(a.target) };
}
case 'vehicle-log': {
const v = first.f ? paCall('vehicles.get', first.f) : null; 
return {
ico: '⛽',
main: n === 1 ? ntK('bell.act.vehicleLog', { name: nm, title: q(first.t), amount: `<b>${escapeHtml(ntEuro(first.b))}</b>` }) : ntK('bell.act.vehicleLogN', { name: nm, n }),
sub: [v ? escapeHtml(ntW(paCall('vehicles.name', v) || '')) : '', escapeHtml(ntFundName(a))].filter(Boolean).join(' · '),
extra: ntFundBalanceHtml(a.target),
};
}
case 'contract':
return { ico: '📝', main: n === 1 ? ntK('bell.act.contract', { name: nm, title: q(first.t) }) : ntK('bell.act.contractN', { name: nm, n }), sub: [n === 1 ? escapeHtml(first.z || '') : listNames(), escapeHtml(ntFundName(a))].filter(Boolean).join(' · ') };
case 'vehicle':
return { ico: '🚗', main: n === 1 ? ntK('bell.act.vehicle', { name: nm, title: q(first.t) }) : ntK('bell.act.vehicleN', { name: nm, n }), sub: n === 1 ? escapeHtml(first.z || '') : listNames() };
case 'document': {
const cat = first.z && typeof docCategory === 'function' ? docCategory(first.z) : null;
return {
ico: (cat && cat.icon) || '📄',
main: n === 1 ? ntK('bell.act.document', { name: nm, title: q(first.t) }) : ntK('bell.act.documentN', { name: nm, n }),
sub: n === 1 ? escapeHtml(cat && i18nT(cat.label) ? i18nT(cat.label) : '') : listNames(),
};
}
default: {

const own = typeof paBellText === 'function' ? paBellText(a, { nm, n, first, listNames, q, k: ntK }) : null;
if (own && own.main) return { ico: own.ico || '🔔', main: own.main, sub: own.sub || '' };
return { ico: '🔔', main: nm, sub: '' };
}
}
}


var NT_LIST_TYPES = { einkauf: 'bell.listType.shop', pack: 'bell.listType.pack', gift: 'bell.listType.gift', wish: 'bell.listType.wish', check: 'bell.listType.check', idea: 'bell.listType.idea' };
function lsTypeSafe(id) {
const t = (typeof lsType === 'function' && id) ? lsType(id) : null;
const label = (t && t.one) || tk('bell.word.list');
const withArticle = tk((t && NT_LIST_TYPES[t.id]) || 'bell.listType.list');
return { icon: (t && t.icon) || '📋', label, withArticle };
}
function ntActCardHtml(a) {
const x = ntActText(a);
const isNew = a.time > ntPanelSeenBefore;
const ico = /^</.test(String(x.ico)) ? x.ico : `<span class="nt-act-ico">${x.ico}</span>`;
return `<div class="nt-card act${a.kind === 'push' ? ' push' : ''}" data-ntact="act" data-actid="${escapeHtml(a.id)}" data-ntkey="act:${escapeHtml(a.id)}" role="button" tabindex="0">
    <button type="button" class="nt-del" data-ntact="del" aria-label="${escapeHtml(tk('bell.removeNotice'))}" title="${escapeHtml(tk('common.remove'))}">×</button>
    <div class="nt-act-row">
      ${ico}
      <div class="min-w-0 flex-1"${a.kind === 'push' ? '' : ' data-no-i18n'}>
        <div class="nt-act-main">${isNew ? `<span class="nt-dot" aria-label="${escapeHtml(tk('bell.new'))}"></span>` : ''}${x.main}</div>
        ${x.sub ? `<div class="nt-act-sub${x.long ? ' long' : ''}">${x.sub}</div>` : ''}
        ${x.extra ? `<div class="nt-act-bal">${x.extra}</div>` : ''}
        <div class="nt-act-time">${escapeHtml(ntWhen(a.time))}</div>
      </div>
    </div>
  </div>`;
}

function ntActLink(a) {
const first = a.entries[0] || {};
const one = a.count === 1 && first.id;
const q = (k, v) => '/?' + k + '=' + encodeURIComponent(v || '1');
switch (a.kind) {
case 'push': return a.link || '/';
case 'shopping': case 'shopping-list': case 'shopping-done': case 'shopping-removed': case 'shopping-list-renamed':
return getShoppingList(a.target) ? q('list', a.target) : q('shopping');
case 'shopping-list-removed': case 'list-removed': return q('shopping');
case 'list': case 'list-new': case 'list-done': case 'list-renamed':
return lsGetList(a.target) ? q('lists', a.target) : q('shopping');
case 'meal': return q('meals', first.d);
case 'recipe': return q('recipe', one ? first.id : '1');
case 'task': case 'task-done': return q('task', one ? first.id : '1');
case 'event': return q('event', first.d);
case 'pantry': return q('pantry', one ? first.id : '1');
case 'member': return q('member', first.id);
case 'emergency-pass': return q('member', a.target);
case 'expense': case 'settlement':
return one ? q('expense', first.id) + '&fund=' + encodeURIComponent(a.target) : q('fund', a.target);
case 'vehicle-log':
return one && first.f ? q('vehicle', first.f) + '&fund=' + encodeURIComponent(a.target) : q('fund', a.target);
case 'contract': return (one ? q('contract', first.id) + '&' : '/?') + 'fund=' + encodeURIComponent(a.target);
case 'vehicle': return q('vehicle', one ? first.id : '1') + '&fund=' + encodeURIComponent(a.target);
case 'document': return q('document', one ? first.id : '1');
default: return (typeof paBellLink === 'function' && paBellLink(a, q)) || '/';
}
}

function ntActOpen(id) {
const a = ntActivities().find(x => x.id === id);
if (!a) return;
ntActHide(a);
ntClosePanel();
ntRefresh();
ntOpenLink(ntActLink(a));
}





function ntUseQuery(k, v) {
try { history.replaceState(null, '', location.pathname + '?' + k + '=' + encodeURIComponent(v) + location.hash); } catch (e) {   }
}
function ntSwitchFund(id) {
if (!id || typeof fundById !== 'function' || !fundById(id)) return;
if (activeFundId !== id) fundsSetActive(id);
}
function ntOpenLink(url) {
let p;

try { p = new URL(PINN_VOCAB.linkBoth(String(url || '/')), location.origin).searchParams; } catch (e) { return false; }
const g = k => p.get(k) || '';
const real = v => v && v !== '1';
try {
if (typeof paOpenLink === 'function' && paOpenLink(p)) return true; 
if (g('outlook')) { abOpen(/^[a-z]{2,20}$/.test(g('outlook')) ? g('outlook') : 'week'); return true; } 
if (g('birthday')) {
setView('overview');
if (memberById(g('birthday'))) setTimeout(() => ofsOpen(g('birthday')), 120);
return true;
}
if (g('sos')) {
if (sosEnabled()) { sosStarted = true; sosForceId = g('sos'); sosCheck(); }
return true;
}
if (g('notices')) {
const buys = ntPurchases();
if (buys.length === 1) openShoppingPlanDone(buys[0].plan.id, buys[0].task.title);
else ntOpenPanel();
return true;
}
if (g('expense')) {
if (isCurrentUserGuest() || !isViewAllowed('finance')) return true;
const id = g('expense');
const open = () => {
const x = finServerList.find(e => e.id === id) || expenses.find(e => e.id === id);
ntSwitchFund((x && x.kasse) || g('fund'));
const log = paCall('vehicles.logById', id);
if (log && isViewAllowed('vehicles')) { paCall('vehicles.open', log.vehicle); return; }
setView('finance');
finSetTab('expenses');
const y = expenses.find(e => e.id === id);
if (y) openExpenseModal({ expense: y });
};
if (!expensesLoaded) loadExpenses().then(open, open); else open();
return true;
}
if (g('vehicle')) {
if (isCurrentUserGuest()) return true;
ntSwitchFund(g('fund'));

if (typeof paEntry === 'function' && paEntry('vehicles')) return true;
if (isViewAllowed('finance')) setView('finance');
return true;
}
if (g('account')) { if (isViewAllowed('account')) setView('account'); return true; }
if (g('contract')) {
if (isCurrentUserGuest()) return true;
ntSwitchFund(g('fund'));
if (vtContract(g('contract'))) { ntUseQuery('contract', g('contract')); vtOpenFromUrl(); }
else { setView('finance'); finSetTab('contracts'); }
return true;
}
if (g('fund')) {
if (isCurrentUserGuest() || !isViewAllowed('finance')) return true;
if (fundById(g('fund'))) { ntSwitchFund(g('fund')); setView('finance'); }
else { ntUseQuery('fund', g('fund')); fundOpenFromUrl(); }
return true;
}
if (g('system')) { ntUseQuery('system', g('system')); sysOpenFromUrl(); return true; }
if (g('log')) { ntUseQuery('log', g('log')); errLogOpenFromUrl(); return true; }
if (g('document')) { ntUseQuery('document', g('document')); docOpenFromUrl(); return true; }
if (g('family')) { ntUseQuery('family', g('family')); famOpenFromUrl(); return true; }
if (g('member')) {
if (isViewAllowed('family')) famOpenPass(g('member'));
return true;
}
if (g('trip')) { setTimeout(() => wxOpen(g('trip')), 120); return true; }

if (g('packingList')) {
if (isViewAllowed('lists') && !isCurrentUserGuest()) {
const pf = { title: g('title'), from: g('from'), until: g('until'), place: g('place'), kind: g('kind'), key: g('key') };
const have = typeof calPackListForRange === 'function' && pf.from ? calPackListForRange(pf.from, pf.until || pf.from) : null;
if (have) { setView('lists'); lsOpenList(have.id); } else setTimeout(() => lsStartPackFromEvent(pf), 120);
}
return true;
}
if (g('weather')) { setTimeout(() => wxOpen('home'), 120); return true; }
if (g('task')) {
if (!isViewAllowed('tasks')) return true;
const id = g('task');
setView('tasks');

if (real(id) && taskRecords.some(t => t.id === id)) openTaskFromLink(id);
return true;
}
if (g('event')) {
if (isViewAllowed('calendar') && /^\d{4}-\d{2}-\d{2}$/.test(g('event'))) gsJumpToDay(g('event'));
else setView(isViewAllowed('calendar') ? 'calendar' : 'overview');
return true;
}
if (g('recipe')) {
if (!isViewAllowed('recipes')) return true;
setView('recipes');
if (real(g('recipe')) && recipes.some(r => r.id === g('recipe'))) openRecipeDetailPage(g('recipe'));
return true;
}
if (g('meals')) { setView(isViewAllowed('recipes') ? 'recipes' : 'overview'); return true; }
if (g('pantry')) {
if (!isViewAllowed('pantry')) return true;
if (g('pantry') === 'expiry') { pantryOnlyExpiring = true; pantryGroupMode = 'expiry'; }
setView('pantry');
return true;
}
if (g('lists')) {
if (!isViewAllowed('lists')) return true;
setView('lists');
if (lsGetList(g('lists'))) lsOpenList(g('lists'));
return true;
}
if (g('list')) {
if (!isViewAllowed('lists')) return true;
setView('lists');
if (getShoppingList(g('list'))) openShoppingList(g('list'));
return true;
}
if (g('shopping')) { if (isViewAllowed('lists')) setView('lists'); return true; }
} catch (e) { console.warn('Opening the link failed', url, e); }
return false;
}



var NT_START_LINKS = ['packingList', 'birthday', 'pet', 'trip', 'weather', 'outlook', 'expense', 'vehicle', 'member', 'task', 'event', 'recipe', 'meals', 'pantry', 'lists', 'shopping', 'account'];

function ntUpdateBadge() {
const btn = document.getElementById('ntBellBtn');
if (!btn) return { buys: [] };
const buys = ntPurchases();
const news = ntNews();
const hwN = Number(paCall('location.bellActive')) || 0; 
const actN = ntActUnseen().length;
const addN = typeof paNotices === 'function' ? paNotices().length : 0;
const n = buys.length + news.length + hwN + actN + addN;
const badge = document.getElementById('ntBellBadge');
badge.textContent = n > 9 ? '9+' : String(n);
badge.classList.toggle('hidden', !n);
badge.classList.toggle('soft', !buys.length && !hwN);
btn.classList.toggle('has', !!buys.length || !!hwN);
btn.setAttribute('aria-label', n ? tk('bell.ariaN', { n }) : tk('app.notifications'));
return { buys };
}
function ntRefresh() {
const btn = document.getElementById('ntBellBtn');
if (!btn) return;
if (!familyRecordId || !ntStarted) { btn.classList.add('hidden'); return; }
btn.classList.remove('hidden');
const { buys } = ntUpdateBadge();

const ids = buys.map(b => b.plan.id);
if (ntKnownPending) {
const fresh = ids.filter(id => !ntKnownPending.has(id) && id !== planDoneTaskId);
if (fresh.length) { ntRing(); setTimeout(ntShowHint, 450); } 
}
ntKnownPending = new Set(ids);
if (!buys.length) ntHideHint();

const ask = buys.filter(b => !b.plan.auto && !ntAutoAsked.has(b.plan.id));
if (ask.length) { ask.forEach(b => ntAutoAsked.add(b.plan.id)); paCall('shops.sync', true); }
if (ntPanelOpen) ntRenderPanel();
}
function ntRing() {
const btn = document.getElementById('ntBellBtn');
if (!btn) return;
btn.classList.remove('ring');
void btn.offsetWidth;
btn.classList.add('ring');
}
 
function ntPanelEl() {
let el = document.getElementById('ntPanel');
if (!el) {
el = document.createElement('div');
el.id = 'ntPanel';
el.className = 'nt-panel hidden';
el.setAttribute('role', 'dialog');
el.setAttribute('aria-label', tk('app.notifications'));
document.body.appendChild(el);
el.addEventListener('click', ntPanelClick);
ntWireSwipe(el);
}
return el;
}
function ntPlacePanel() {
const el = ntPanelEl();
const btn = document.getElementById('ntBellBtn');
const r = btn.getBoundingClientRect();
el.style.top = Math.round(r.bottom + 8) + 'px';
if (window.innerWidth < 520) { el.style.left = '8px'; el.style.right = '8px'; el.style.width = 'auto'; }
else {
const w = Math.min(400, window.innerWidth - 16);
el.style.width = w + 'px';
el.style.right = 'auto';
el.style.left = Math.round(Math.max(8, Math.min(r.left - 16, window.innerWidth - w - 8))) + 'px';
}
}
function ntOpenPanel() {
ntHideHint();
ntPanelOpen = true;
ntPanelSeenBefore = ntActState().seenAt;
ntRenderPanel();
ntPlacePanel();
ntPanelEl().classList.remove('hidden');

ntActMarkSeen();
ntUpdateBadge();
ntActFetch(false);
}
function ntClosePanel() {
ntPanelOpen = false;
const el = document.getElementById('ntPanel');
if (el) el.classList.add('hidden');
}
function ntBuyCardHtml(b) {
const a = b.plan.auto;
const shops = b.lists.map(l => l.name || '').filter(Boolean).join(', ');
const autoTxt = a ? escapeHtml(a.minutes ? tk('bell.buy.autoAfter', { dur: ntDur(a.minutes) }) : tk('bell.buy.auto')) + (a.who ? ' · ' + escapeHtml(a.who) : '') : '';
return `<div class="nt-card buy" data-ntplan="${escapeHtml(b.plan.id)}" data-ntkey="buy:${escapeHtml(b.plan.id)}">
    <button type="button" class="nt-del" data-ntact="del" aria-label="${escapeHtml(tk('bell.removeNotice'))}" title="${escapeHtml(tk('common.remove'))}">×</button>
    <div class="flex items-center gap-2.5">
      <div class="nt-logos">${b.lists.slice(0, 3).map(l => shoppingListLogoHtml(l, 30)).join('')}</div>
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium leading-snug truncate">${escapeHtml(b.task.title || tk('lists.type.shop'))}</div>
        <div class="text-[11px] text-ink/55 leading-snug">${escapeHtml(shops)}${b.task.doneAt || a ? ' · ' + escapeHtml(ntWhen(b.task.doneAt || (a && a.time))) : ''}</div>
        ${autoTxt ? `<div class="text-[11px] text-ink/55 leading-snug" data-no-i18n>📍 ${autoTxt}</div>` : ''}
      </div>
    </div>
    <div class="flex gap-2 mt-2.5">
      <button type="button" class="fz-mini-btn primary flex-1" data-ntact="book">💶 ${escapeHtml(tk('bell.buy.enterAmount'))}</button>
      <button type="button" class="fz-mini-btn" data-ntact="skip">${escapeHtml(tk('bell.buy.withoutAmounts'))}</button>
    </div>
  </div>`;
}

function ntAddonCardHtml(n) {
return `<div class="nt-card addon" data-ntact="addon" data-ntkey="addon:${escapeHtml(n.key)}" data-addonkey="${escapeHtml(n.key)}" role="button" tabindex="0">
    <button type="button" class="nt-del" data-ntact="del" aria-label="${escapeHtml(tk('bell.removeNotice'))}" title="${escapeHtml(tk('common.remove'))}">×</button>
    <div class="flex items-start gap-2.5">
      <span class="text-lg leading-none">${escapeHtml(n.icon)}</span>
      <div class="min-w-0 flex-1">
        <div class="text-sm font-medium leading-snug">${escapeHtml(n.title)}</div>
        ${n.text ? `<div class="text-[11px] text-ink/55 leading-snug">${escapeHtml(n.text)}</div>` : ''}
        <div class="text-[11px] text-ink/40 leading-snug">${escapeHtml(paName(n.addon))}${n.when ? ' · ' + escapeHtml(ntWhen(n.when)) : ''}</div>
      </div>
    </div>
  </div>`;
}
function ntNewsHtml(e) {
const sym = { new: '+', info: '~', fix: '*' };
const L = changelogText(e);
return `<div class="nt-card news" data-ntact="log" data-ntkey="news:${escapeHtml(e.v)}" role="button" tabindex="0" title="${escapeHtml(tk('bell.viewInLog'))}">
    <button type="button" class="nt-del" data-ntact="del" aria-label="${escapeHtml(tk('bell.removeNotice'))}" title="${escapeHtml(tk('common.remove'))}">×</button>
    <div class="flex items-baseline justify-between gap-2">
      <span class="text-sm font-medium">${escapeHtml(L.title)}</span>
      <span class="text-[11px] text-ink/40 shrink-0">v${escapeHtml(e.v)} · ${escapeHtml(changelogEntry(e).date)}</span>
    </div>
    <ul class="nt-pts">${(L.points || []).map(p => `<li class="t-${escapeHtml(p[0])}"><span>${sym[p[0]] || '·'}</span><span>${escapeHtml(p[1])}</span></li>`).join('')}</ul>
  </div>`;
}
function ntRenderPanel() {
const el = ntPanelEl();

if (ntClearing || (ntSwipe && ntSwipe.lock === 'x')) { ntRenderDeferred = true; return; }
ntRenderDeferred = false;
const buys = ntPurchases();
const news = ntNews();
const hws = String(paCall('location.bellHtml') || ''); 
const acts = ntActivities();
const adds = typeof paNotices === 'function' ? paNotices() : []; 
const any = buys.length || news.length || hws || acts.length || adds.length;
let html = `<div class="nt-head">
      <span class="font-head text-lg">${escapeHtml(tk('app.notifications'))}</span>
      <span class="flex items-center gap-1">
        ${any ? '<button type="button" class="nt-clear" data-ntact="clear">' + escapeHtml(tk('bell.deleteAll')) + '</button>' : ''}
        <button type="button" class="nt-x" data-ntact="close" aria-label="${escapeHtml(tk('common.close'))}">×</button>
      </span>
    </div>`;
if (hws) html += hws;
if (buys.length) {
html += `<div class="nt-sec">${escapeHtml(tk('bell.sec.addExpenses'))}</div>` + buys.map(ntBuyCardHtml).join('');
}
const mine = acts.filter(a => a.kind === 'push');
const family = acts.filter(a => a.kind !== 'push');
if (mine.length) {
html += `<div class="nt-sec">${escapeHtml(tk('bell.sec.forYou'))}</div>` + mine.map(ntActCardHtml).join('');
}
if (family.length) {
html += `<div class="nt-sec">${escapeHtml(tk('bell.sec.newFamily'))}</div>` + family.map(ntActCardHtml).join('');
}
if (adds.length) {
html += `<div class="nt-sec">${escapeHtml(tk('addon.bellSection'))}</div>` + adds.map(ntAddonCardHtml).join('');
}
if (news.length) {
html += `<div class="nt-sec flex items-center justify-between"><span>${escapeHtml(tk('bell.sec.newPinn'))}</span><button type="button" class="nt-link" data-ntact="read">${escapeHtml(tk('bell.read'))}</button></div>` + news.map(ntNewsHtml).join('');
}
if (!any) {
html += `<div class="nt-empty"><div class="text-3xl mb-1">✨</div><div class="text-sm">${escapeHtml(tk('bell.allDone'))}</div><div class="text-[11px] text-ink/45 mt-1">${escapeHtml(tk('bell.emptyInfo'))}</div></div>`;
}
if (any) html += `<div class="nt-swipe-tip">${escapeHtml(tk('bell.swipeTip'))}</div>`;
el.innerHTML = html;
}
function ntPanelClick(e) {
if (Date.now() - ntSwipeEndedAt < 450 || ntClearing) { e.preventDefault(); e.stopPropagation(); return; }
const b = e.target.closest('[data-ntact]');
if (!b) return;
const card = b.closest('[data-ntplan]');
const planId = card ? card.dataset.ntplan : '';
switch (b.dataset.ntact) {
case 'close': ntClosePanel(); break;
case 'del': {
e.stopPropagation();
const c = b.closest('[data-ntkey]');
if (c && ntDismissAllowed(c)) ntAnimateOut(c, 1, () => ntDismissCommit(c.dataset.ntkey));
break;
}
case 'hw': ntClosePanel(); paCall('location.openWayHome', b.dataset.hwid || ''); break;
case 'act': ntActOpen(b.dataset.actid || ''); break;
case 'addon': { const k = b.dataset.addonkey || ''; ntClosePanel(); if (typeof paNoticeOpen === 'function') paNoticeOpen(k); break; }
case 'clear': e.stopPropagation(); ntClearAll(); break;
case 'read': ntMarkNewsRead(); break;
case 'log': ntClosePanel(); ntMarkNewsRead(); openChangelogTerminal(); break;
case 'book': {
const t = taskRecords.find(a => a.id === planId);
ntClosePanel();
openShoppingPlanDone(planId, t ? t.title : tk('lists.type.shop'));
break;
}
case 'skip': {
if (!confirm(tk('bell.buy.skipConfirm'))) return;
shoppingPlans = shoppingPlans.map(p => p.id === planId ? { ...p, bookedAt: new Date().toISOString(), skipped: true } : p);
persistState();
renderTasks();
ntRefresh();
break;
}
}
}
 

function ntDismissAllowed(card) {
const key = String(card.dataset.ntkey || '');
if (!key.startsWith('buy:')) return true;
return confirm(tk('bell.buy.skipConfirm'));
}
function ntDismissCommit(key, noRefresh) {
key = String(key || '');
const i = key.indexOf(':');
const kind = key.slice(0, i), id = key.slice(i + 1);
if (!id) return;
if (kind === 'news') ntHiddenAdd(LS_NT_HIDDEN_NEWS, id, 40);
else if (kind === 'hw') id.split(',').filter(Boolean).forEach(k => ntHiddenAdd(LS_NT_HIDDEN_HW, k, 60));
else if (kind === 'act') {
const a = ntActivities().find(x => x.id === id);
if (a) ntActHide(a);
else {
const st = ntActState();
const x = st.list.find(y => y.id === id);
st.hidden[id] = x ? x.time : Date.now();
ntActSave();
}
} else if (kind === 'addon') {
if (typeof paNoticeDismiss === 'function') paNoticeDismiss(id);
} else if (kind === 'buy') {
shoppingPlans = shoppingPlans.map(p => p.id === id ? { ...p, bookedAt: new Date().toISOString(), skipped: true } : p);
if (!noRefresh) { persistState(); renderTasks(); }
}
if (!noRefresh) ntRefresh();
}

function ntAnimateOut(card, dir, done) {
if (card._ntOut) return;
card._ntOut = true;
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) { done(); return; }
card.style.transition = 'transform .2s ease-in, opacity .2s ease-in';
card.style.transform = `translateX(${dir < 0 ? '-' : ''}115%)`;
card.style.opacity = '0';
setTimeout(() => ntCollapse(card, done), 200);
}
function ntSnapBack(card) {
card.style.transition = 'transform .22s ease, opacity .22s ease';
card.style.transform = '';
card.style.opacity = '';
setTimeout(() => { if (!card._ntOut) card.style.transition = ''; }, 240);
}


function ntWireSwipe(panel) {
let s = null;
const finish = () => {
const cur = s;
s = null;
ntSwipe = null;
if (!cur || cur.lock !== 'x') return;
ntSwipeEndedAt = Date.now();
const card = cur.card;
card.classList.remove('nt-dragging');
const fast = Math.abs(cur.vx) > 0.35 && Math.abs(cur.dx) > 24 && Math.sign(cur.vx) === Math.sign(cur.dx);
if (Math.abs(cur.dx) > cur.w * 0.28 || fast) {
if (!ntDismissAllowed(card)) { ntSnapBack(card); if (ntRenderDeferred) setTimeout(ntRenderPanel, 260); return; }
const dir = cur.dx < 0 ? -1 : 1;

card.style.transition = 'transform .18s ease-out, opacity .18s ease-out';
card.style.transform = `translate3d(${dir * (cur.w + 40)}px,0,0)`;
card.style.opacity = '0';
card._ntOut = true;
setTimeout(() => ntCollapse(card, () => ntDismissCommit(card.dataset.ntkey)), 180);
} else {
ntSnapBack(card);
if (ntRenderDeferred) setTimeout(ntRenderPanel, 260);
}
};
panel.addEventListener('touchstart', (e) => {
if (ntClearing || e.touches.length !== 1) { s = null; return; }
const card = e.target.closest('.nt-card[data-ntkey]');
if (!card || card._ntOut) { s = null; return; }
const t = e.touches[0];
s = { card, x0: t.clientX, y0: t.clientY, dx: 0, lock: '', vx: 0, lastX: t.clientX, lastT: Date.now(), w: card.offsetWidth || 300 };
}, { passive: true });
panel.addEventListener('touchmove', (e) => {
if (!s) return;
const t = e.touches[0];
if (!t) return;
const dx = t.clientX - s.x0, dy = t.clientY - s.y0;
if (!s.lock) {
if (Math.abs(dx) < 6 && Math.abs(dy) < 6) return;
if (Math.abs(dx) < Math.abs(dy) * 1.1) { s = null; return; } 
s.lock = 'x';
ntSwipe = s;
s.card.classList.add('nt-dragging');
s.card.style.transition = 'none';
}
if (e.cancelable) e.preventDefault();
const now = Date.now();
const v = (t.clientX - s.lastX) / Math.max(1, now - s.lastT);
s.vx = s.vx * 0.3 + v * 0.7;
s.lastX = t.clientX; s.lastT = now;
s.dx = dx;
s.card.style.transform = `translate3d(${dx}px,0,0)`;
s.card.style.opacity = String(Math.max(0.3, 1 - Math.abs(dx) / (s.w * 1.2)));
}, { passive: false });
panel.addEventListener('touchend', finish);
panel.addEventListener('touchcancel', finish);
}

function ntCollapse(card, done) {
const h = card.offsetHeight;
card.style.height = h + 'px';
card.style.overflow = 'hidden';
void card.offsetHeight;
card.style.transition = 'height .2s ease, margin .2s ease, padding .2s ease, border-width .2s ease';
card.style.height = '0px';
card.style.marginBottom = '0px';
card.style.paddingTop = '0px';
card.style.paddingBottom = '0px';
card.style.borderWidth = '0px';
setTimeout(done, 210);
}

function ntClearAll() {
if (ntClearing) return;
const panel = ntPanelEl();
const cards = Array.from(panel.querySelectorAll('.nt-card[data-ntkey]'));
if (!cards.length) return;
const buyN = cards.filter(c => String(c.dataset.ntkey).startsWith('buy:')).length;
if (buyN && !confirm(tk('bell.clearConfirmBuys', { n: buyN }))) return;
const keys = cards.map(c => c.dataset.ntkey);
const commit = () => {
keys.forEach(k => ntDismissCommit(k, true));
if (buyN) { persistState(); renderTasks(); }
ntClearing = false;
ntRefresh();
ntRenderPanel();
};
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
if (reduce) { commit(); return; }
ntClearing = true;
const btn = panel.querySelector('[data-ntact="clear"]');
if (btn) btn.disabled = true;

panel.querySelectorAll('.nt-sec, .nt-swipe-tip').forEach(x => {
x.style.transition = 'opacity .25s ease';
x.style.opacity = '0';
});
const step = Math.max(45, Math.min(110, Math.round(900 / cards.length)));
cards.forEach((card, i) => {
card._ntOut = true;
setTimeout(() => {
card.style.transition = 'transform .34s cubic-bezier(.45,0,.75,.4), opacity .34s ease-in';
card.style.transform = 'translate3d(-115%,0,0)';
card.style.opacity = '0';
setTimeout(() => ntCollapse(card, () => {}), 300);
}, i * step);
});
setTimeout(() => {
panel.querySelectorAll('.nt-sec, .nt-swipe-tip').forEach(x => {
x.style.transition = 'max-height .2s ease, margin .2s ease';
x.style.maxHeight = x.offsetHeight + 'px';
x.style.overflow = 'hidden';
void x.offsetHeight;
x.style.maxHeight = '0px';
x.style.margin = '0px';
});
setTimeout(commit, 220);
}, (cards.length - 1) * step + 300 + 220);
}
 
function ntShowHint() {
const buys = ntPurchases();
if (!buys.length || ntPanelOpen) return;
if (!document.getElementById('shoppingPlanDoneModal').classList.contains('hidden')) return;
let el = document.getElementById('ntHint');
if (!el) {
el = document.createElement('div');
el.id = 'ntHint';
el.className = 'nt-hint hidden';
el.setAttribute('role', 'status');
document.body.appendChild(el);
el.addEventListener('click', (e) => {
const b = e.target.closest('[data-nthint]');
if (!b) return;
if (b.dataset.nthint === 'x') { ntHideHint(); return; }
const list = ntPurchases();
ntHideHint();
if (list.length === 1) openShoppingPlanDone(list[0].plan.id, list[0].task.title);
else ntOpenPanel();
});
}
const one = buys.length === 1 ? buys[0] : null;
el.innerHTML = `<span class="text-xl leading-none">🛒</span>
    <span class="min-w-0 flex-1 text-sm leading-snug">${one
      ? ntK('bell.hint.oneDone', { title: `<b>${escapeHtml(one.task.title || tk('lists.type.shop'))}</b>` })
      : ntK('bell.hint.many', { n: buys.length })}</span>
    <button type="button" class="nt-hint-btn" data-nthint="go">${escapeHtml(one ? tk('fund.enter') : tk('common.view'))}</button>
    <button type="button" class="nt-hint-x" data-nthint="x" aria-label="${escapeHtml(tk('common.close'))}">×</button>`;
const header = document.querySelector('#appShell > header');
el.style.top = Math.round((header ? header.getBoundingClientRect().bottom : 60) + 8 + hwBannerOffset()) + 'px';
el.classList.remove('hidden');
}
function ntHideHint() {
const el = document.getElementById('ntHint');
if (el) el.classList.add('hidden');
}
 
function ntStart() {
ntStarted = true;

try { abStart(); setTimeout(() => { try { abRenderBanner(); } catch (e) {   } }, 5000); } catch (e) {   }
ntActMem = null; 
ntRefresh();
ntActFetch(true);
if (!isCurrentUserGuest()) {
paCall('shops.start'); 
}

const wantPanel = ntUrlParams.get('notices');
const listId = ntUrlParams.get('list');
if (wantPanel || listId) {
try {
const q = new URLSearchParams(location.search);
PINN_VOCAB.dropParam(q, 'notices'); PINN_VOCAB.dropParam(q, 'list');
const rest = q.toString();
history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
} catch (e) {   }
}
if (listId && getShoppingList(listId) && isViewAllowed('lists')) {
setView('lists');
openShoppingList(listId);
}

const linkKey = NT_START_LINKS.find(k => ntUrlParams.get(k));
if (linkKey) {
const target = '/?' + ntUrlParams.toString();
try {
const q = new URLSearchParams(location.search);
NT_START_LINKS.concat(['fund', 'title', 'from', 'until', 'place', 'kind', 'key', 'person']).forEach(k => PINN_VOCAB.dropParam(q, k));
const rest = q.toString();
history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
} catch (e) {   }
ntUrlParams = new URLSearchParams('');
setTimeout(() => ntOpenLink(target), 50);
}
if (wantPanel) {
const buys = ntPurchases();
if (buys.length === 1) openShoppingPlanDone(buys[0].plan.id, buys[0].task.title);
else ntOpenPanel();
} else {
setTimeout(ntShowHint, 900);
}
}
(function wireBell() {
const btn = document.getElementById('ntBellBtn');
if (!btn) return;
btn.classList.add('hidden');
btn.addEventListener('click', (e) => {
e.stopPropagation();
if (ntPanelOpen) ntClosePanel(); else ntOpenPanel();
});
document.addEventListener('click', (e) => {
if (!ntPanelOpen) return;
if (!e.target.isConnected) return; 
if (e.target.closest('#ntPanel') || e.target.closest('#ntBellBtn')) return;
ntClosePanel();
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && ntPanelOpen) ntClosePanel(); });
window.addEventListener('resize', () => { if (ntPanelOpen) ntPlacePanel(); });


try {
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (ev) => {
const d = ev.data || {};
if (d.type === 'pinn-push') {
if (ntStarted) setTimeout(() => ntActFetch(true), 1200);
return;
}
if (d.type !== 'pinn-open' || !ntStarted) return;
let p = null;
try { p = new URL(PINN_VOCAB.linkBoth(String(d.url || '/')), location.origin).searchParams; } catch (e) { p = null; }
if (!p || p.get('sos') || p.get('wayHome')) return;
ntOpenLink(d.url);
ntActFetch(true);
});
} catch (e) {   }
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'hidden') { ntHiddenAt = Date.now(); return; }
if (!ntStarted) return;
paCall('shops.flush');
ntActFetch(true);

if (ntHiddenAt && Date.now() - ntHiddenAt > 10 * 60 * 1000) setTimeout(ntShowHint, 1500);
});
window.addEventListener('online', () => { if (ntStarted) { paCall('shops.flush'); paCall('shops.sync', true); ntActFetch(true); } });

setInterval(() => { if (ntStarted && document.visibilityState === 'visible') ntActFetch(false); }, 90 * 1000);
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('notices');

;
/* js/help.js */




const HLP_CHAPTERS = [
{ id: 'overview', view: 'overview', icon: '🏠', title: 'nav.overview', quick: 'help.ch.overview.quick', detail: 'help.ch.overview.detail' },
{ id: 'calendar', view: 'calendar', icon: '📅', title: 'nav.calendar', quick: 'help.ch.calendar.quick', detail: 'help.ch.calendar.detail' },
{ id: 'recipes', view: 'recipes', icon: '🍽', title: 'nav.recipes', quick: 'help.ch.recipes.quick', detail: 'help.ch.recipes.detail' },
{ id: 'pantry', view: 'pantry', icon: '🥫', title: 'nav.pantry', quick: 'help.ch.pantry.quick', detail: 'help.ch.pantry.detail' },
{ id: 'lists', view: 'lists', icon: '📝', title: 'nav.lists', quick: 'help.ch.lists.quick', detail: 'help.ch.lists.detail' },
{ id: 'tasks', view: 'tasks', icon: '✅', title: 'nav.tasks', quick: 'help.ch.tasks.quick', detail: 'help.ch.tasks.detail' },
{ id: 'family', view: 'family', icon: 'fam', title: 'nav.family', quick: 'help.ch.family.quick', detail: 'help.ch.family.detail' },
{ id: 'finance', view: 'finance', icon: '💶', title: 'nav.finance', quick: 'help.ch.finance.quick', detail: 'help.ch.finance.detail' },
{ id: 'documents', view: 'documents', icon: '🗂️', title: 'nav.documents', quick: 'help.ch.documents.quick', detail: 'help.ch.documents.detail' },
{ id: 'search', view: null, icon: '🔍', title: 'help.ch.search.title', quick: 'help.ch.search.quick', detail: 'help.ch.search.detail' },

{ id: 'addons', view: null, icon: '🧩', title: 'help.ch.addons.title', quick: 'help.ch.addons.quick', detail: 'help.ch.addons.detail' },
{ id: 'settings', view: 'settings', icon: '⚙️', title: 'nav.settings', quick: 'help.ch.settings.quick', detail: 'help.ch.settings.detail' },
];


const HLP_TOUR_STEPS = [
{ icon: '👋', view: 'overview', title: 'help.tour.s1.title', text: 'help.tour.s1.text' },
{ icon: '🧭', view: null, menu: true, title: 'help.tour.s2.title', text: 'help.tour.s2.text' },
{ icon: '🏠', view: 'overview', title: 'help.tour.s3.title', text: 'help.tour.s3.text' },
{ icon: '📅', view: 'calendar', title: 'help.tour.s4.title', text: 'help.tour.s4.text' },
{ icon: '🍽', view: 'recipes', title: 'help.tour.s5.title', text: 'help.tour.s5.text' },
{ icon: '🔍', view: null, title: 'help.tour.s6.title', text: 'help.tour.s6.text' },
{ icon: '🧩', view: null, title: 'help.tour.s8.title', text: 'help.tour.s8.text' },
{ icon: '⚙️', view: 'settings', title: 'help.tour.s7.title', text: 'help.tour.s7.text' },
];
const HLP_MODE_KEY = 'pinn.help.mode';
const HLP_TOUR_KEY = 'pinn.help.tour.';

const HLP_NEW_PROFILE_DAYS = 14;
let hlpMode = 'quick';
let hlpOpenState = false;
let hlpTourIndex = -1;
let hlpTourSteps = [];
let hlpTourMenuOpened = false; 
 
function hlpEl(tag, cls, text) {
const el = document.createElement(tag);
if (cls) el.className = cls;
if (text != null) el.textContent = text;
return el;
}
function hlpStoreGet(key) { try { return localStorage.getItem(key); } catch (e) { return null; } }
function hlpStoreSet(key, value) { try { localStorage.setItem(key, value); } catch (e) {   } }
function hlpChapterIcon(c) { return c.icon === 'fam' ? PINN_I18N.famIcon() : c.icon; }

function hlpText(c, f) {
const v = c[f];
if (typeof v === 'function') { try { return String(v() || ''); } catch (e) { return ''; } }
return tk(v);
}
function hlpChapterTitle(c) { return hlpText(c, 'title'); }
function hlpAllowed(view) { return !view || typeof isViewAllowed !== 'function' || isViewAllowed(view); }

function hlpChapters() { return HLP_CHAPTERS.filter(c => hlpAllowed(c.view)); }

function hlpQuickLines(c) { return hlpText(c, 'quick').split('\n').map(s => s.trim()).filter(Boolean); }

function hlpDetailItems(c) {
return hlpText(c, 'detail').split('\n').map(s => s.trim()).filter(Boolean).map(line => {
const i = line.indexOf('::');
return i < 0 ? { t: '', d: line } : { t: line.slice(0, i).trim(), d: line.slice(i + 2).trim() };
});
}


function hlpBuildChapter(c, open) {
const det = hlpEl('details', 'hlp-ch');
det.id = 'hlpCh-' + c.id;
if (open) det.open = true;
const sum = hlpEl('summary', 'hlp-sum');
sum.appendChild(hlpEl('span', 'hlp-ico', hlpChapterIcon(c)));
sum.appendChild(hlpEl('span', 'hlp-ch-title', hlpChapterTitle(c)));
sum.appendChild(hlpEl('span', 'hlp-chev', '›'));
det.appendChild(sum);
const body = hlpEl('div', 'hlp-ch-body');
if (hlpMode === 'quick') {
const ol = hlpEl('ol', 'hlp-quick');
hlpQuickLines(c).forEach(line => ol.appendChild(hlpEl('li', '', line)));
body.appendChild(ol);
const more = hlpEl('button', 'hlp-link', tk('help.mode.detail') + ' ›');
more.type = 'button';
more.addEventListener('click', () => hlpOpen({ chapter: c.id, mode: 'detail' }));
body.appendChild(more);
} else {
const wrap = hlpEl('div', 'hlp-detail');
hlpDetailItems(c).forEach((it, i) => {
const item = hlpEl('div', 'hlp-item');
item.id = 'hlpIt-' + c.id + '-' + i;
if (it.t) item.appendChild(hlpEl('h4', 'hlp-item-title', it.t));
item.appendChild(hlpEl('p', 'hlp-item-text', it.d));
wrap.appendChild(item);
});
body.appendChild(wrap);
}
if (c.view) {
const go = hlpEl('button', 'hlp-go', tk('help.openPage'));
go.type = 'button';
go.addEventListener('click', () => { hlpClose(); setView(c.view); });
body.appendChild(go);
}
det.appendChild(body);
return det;
}
function hlpRender(openChapter) {
const body = document.getElementById('hlpBody');
if (!body) return;
body.textContent = '';
body.appendChild(hlpEl('p', 'hlp-intro', tk('help.intro')));
hlpChapters().forEach(c => body.appendChild(hlpBuildChapter(c, c.id === openChapter)));
document.getElementById('hlpModeQuick').classList.toggle('hlp-on', hlpMode === 'quick');
document.getElementById('hlpModeDetail').classList.toggle('hlp-on', hlpMode === 'detail');
}

function hlpOpen(opts) {
opts = opts || {};
if (typeof closeGlobalSearch === 'function') closeGlobalSearch();
if (typeof setSidebar === 'function') setSidebar(false);
if (hlpTourIndex >= 0) hlpTourClose(false);
if (opts.mode === 'quick' || opts.mode === 'detail') {
hlpMode = opts.mode;
hlpStoreSet(HLP_MODE_KEY, hlpMode);
}
const overlay = document.getElementById('hlpOverlay');
hlpRender(opts.chapter);
overlay.classList.remove('hidden');
hlpOpenState = true;
document.body.classList.add('hlp-open');
const body = document.getElementById('hlpBody');
body.scrollTop = 0;
if (opts.chapter) {
const target = opts.item != null ? document.getElementById('hlpIt-' + opts.chapter + '-' + opts.item) : document.getElementById('hlpCh-' + opts.chapter);
if (target) setTimeout(() => { try { target.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { target.scrollIntoView(); } }, 60);
}
}
function hlpClose() {
if (!hlpOpenState) return;
hlpOpenState = false;
document.getElementById('hlpOverlay').classList.add('hidden');
document.body.classList.remove('hlp-open');
}
function hlpSetMode(mode) {
hlpMode = mode === 'detail' ? 'detail' : 'quick';
hlpStoreSet(HLP_MODE_KEY, hlpMode);

const openIds = Array.from(document.querySelectorAll('#hlpBody details.hlp-ch[open]')).map(d => d.id.replace('hlpCh-', ''));
hlpRender(null);
openIds.forEach(id => { const d = document.getElementById('hlpCh-' + id); if (d) d.open = true; });
}


function hlpTourKeyFor(uid) { return HLP_TOUR_KEY + uid; }
function hlpTourMarkSeen() {
const u = typeof currentUser === 'function' ? currentUser() : null;
if (u && u.id) hlpStoreSet(hlpTourKeyFor(u.id), '1');
}
function hlpTourRender() {
const step = hlpTourSteps[hlpTourIndex];
if (!step) return;
const total = hlpTourSteps.length;
const last = hlpTourIndex === total - 1;
document.getElementById('hlpTourIcon').textContent = step.icon;
document.getElementById('hlpTourTitle').textContent = tk(step.title);
document.getElementById('hlpTourText').textContent = tk(step.text);
document.getElementById('hlpTourProgress').textContent = tk('help.tour.progress', { n: hlpTourIndex + 1, total });
document.getElementById('hlpTourBack').classList.toggle('hlp-inv', hlpTourIndex === 0);
document.getElementById('hlpTourNext').textContent = last ? tk('help.tour.finish') : tk('help.tour.next');
document.getElementById('hlpTourSkip').classList.toggle('hidden', last);
document.getElementById('hlpTourShow').classList.toggle('hidden', !step.view);
const dots = document.getElementById('hlpTourDots');
dots.textContent = '';
hlpTourSteps.forEach((s, i) => dots.appendChild(hlpEl('span', 'hlp-dot' + (i === hlpTourIndex ? ' hlp-dot-on' : ''))));

if (step.view && typeof currentView !== 'undefined' && currentView !== step.view) {
try { setView(step.view); } catch (e) {   }
}

const wantMenu = !!step.menu;
if (typeof setSidebar === 'function' && (wantMenu || hlpTourMenuOpened)) {
try { setSidebar(wantMenu); } catch (e) {   }
hlpTourMenuOpened = wantMenu;
}
document.getElementById('hlpTour').classList.toggle('hlp-tour-menu', wantMenu);
}
function hlpTourOpen(index) {
if (typeof closeGlobalSearch === 'function') closeGlobalSearch();
if (typeof setSidebar === 'function') setSidebar(false);
hlpClose();

hlpTourSteps = HLP_TOUR_STEPS.filter(s => hlpAllowed(s.view));
hlpTourIndex = Math.max(0, Math.min(index || 0, hlpTourSteps.length - 1));
document.getElementById('hlpTour').classList.remove('hidden');
document.body.classList.add('hlp-open');
hlpTourRender();
}

function hlpTourClose(done) {
if (hlpTourIndex < 0) return;
hlpTourIndex = -1;
if (hlpTourMenuOpened) {
hlpTourMenuOpened = false;
try { if (typeof setSidebar === 'function') setSidebar(false); } catch (e) {   }
}
document.getElementById('hlpTour').classList.remove('hlp-tour-menu');
document.getElementById('hlpTour').classList.add('hidden');
if (!hlpOpenState) document.body.classList.remove('hlp-open');
if (done) hlpTourMarkSeen();
}
function hlpTourStep(delta) {
const next = hlpTourIndex + delta;
if (next < 0) return;
if (next >= hlpTourSteps.length) {
hlpTourClose(true);
if (typeof setView === 'function') setView('overview');
return;
}
hlpTourIndex = next;
hlpTourRender();
}

function hlpTourMaybeStart() {
try {
if (typeof isCurrentUserGuest === 'function' && isCurrentUserGuest()) return;
if (typeof isDashboardSession === 'function' && isDashboardSession()) return;
if (typeof isDashboardDevice === 'function' && isDashboardDevice()) return;
if (typeof kidsOnlyActive === 'function' && kidsOnlyActive()) return; 
const u = typeof currentUser === 'function' ? currentUser() : null;
if (!u || !u.id) return;
const key = hlpTourKeyFor(u.id);
if (hlpStoreGet(key)) return;

const created = Date.parse(String(u.created || '').replace(' ', 'T'));
if (!created || Date.now() - created > HLP_NEW_PROFILE_DAYS * 86400000) { hlpStoreSet(key, 'old'); return; }
hlpTourOpen(0);
} catch (e) {   }
}


const HLP_SEARCH_MAX = 5;
function hlpSearch(words, qn) {
if (!qn || qn.length < 2 || typeof gsScore !== 'function') return [];
const out = [];
const typeLabel = tk('search.type.help');
const add = (score, order, title, sub, icon, run) => {
if (score < 0) return;

if (score >= 6 && qn.length < 3) return;
out.push({ type: 'help', group: 'help', icon, typeLabel, title, sub, score, order, tie: 0, run });
};
hlpChapters().forEach((c, ci) => {
const title = hlpChapterTitle(c);
const icon = hlpChapterIcon(c);
add(gsScore(title, hlpQuickLines(c).join(' '), words, qn, ''), ci * 100, title, '', icon,
() => hlpOpen({ chapter: c.id }));
hlpDetailItems(c).forEach((it, ii) => {
if (!it.t) return;
add(gsScore(it.t, it.d + ' ' + title, words, qn, ''), ci * 100 + ii + 1, it.t, title, icon,
() => hlpOpen({ chapter: c.id, item: ii, mode: 'detail' }));
});
});

add(gsScore(tk('help.tourStart'), 'tutorial', words, qn, ''), 9999, tk('help.tourStart'), '', '🧭', () => hlpTourOpen(0));
out.sort((a, b) => a.score - b.score || a.order - b.order);
return out.slice(0, HLP_SEARCH_MAX);
}


(function initHelp() {
const saved = hlpStoreGet(HLP_MODE_KEY);
if (saved === 'detail' || saved === 'quick') hlpMode = saved;
const on = (id, fn) => { const el = document.getElementById(id); if (el) el.addEventListener('click', fn); };
on('hlpClose', hlpClose);
on('hlpModeQuick', () => hlpSetMode('quick'));
on('hlpModeDetail', () => hlpSetMode('detail'));
on('hlpTourBtn', () => hlpTourOpen(0));
on('hlpOpenBtn', () => hlpOpen({}));
on('hlpTourStartBtn', () => hlpTourOpen(0));
on('hlpTourNext', () => hlpTourStep(1));
on('hlpTourBack', () => hlpTourStep(-1));
on('hlpTourSkip', () => hlpTourClose(true));
on('hlpTourShow', () => hlpTourClose(true)); 
document.addEventListener('keydown', (e) => {
if (e.key !== 'Escape') return;
if (hlpTourIndex >= 0) { hlpTourClose(true); return; }
if (hlpOpenState) hlpClose();
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('help');

;
/* js/extensions.js */


const PA_LS = 'pinn.extensions';
const PA_LS_DONE = 'pinn.extensions.deleted';
const PA_LS_NOTICES = 'pinn.extensions.notices';
const PA_API = '/api/pinn/addons/load';
let paList = []; 
let paHiddenList = []; 
const PA_LS_ANYWHERE = 'pinn.extensions.anywhere';
let paAnywhere = (function () { try { return localStorage.getItem(PA_LS_ANYWHERE) === '1'; } catch (e) { return false; } })();
const paDefs = {}; 
const paViews = {}; 
const paLoaded = {}; 
let paFetchedAt = 0;
let paIsReady = false; 
const paStartedAt = Date.now();
const paReadyDone = {}; 
let paPendingResume = ''; 
const paUrlAtStart = (function () { try { return new URLSearchParams(location.search); } catch (e) { return new URLSearchParams(''); } })();
 
function paLang() { try { return PINN_I18N.language.code || 'en'; } catch (e) { return 'en'; } }
function paPick(map) {
if (!map || typeof map !== 'object') return '';
return map[paLang()] || map.en || map.de || Object.keys(map).map(k => map[k]).find(Boolean) || '';
}

function paIdNew(id) { return typeof id === 'string' && window.PINN_VOCAB ? PINN_VOCAB.value('addon', id) : id; }
function paEntry(id) { id = paIdNew(id); return paList.find(x => x.id === id) || null; }
function paName(id) {
id = paIdNew(id);
const d = paDefs[id], e = paEntry(id);
try { if (d && d.view && typeof d.view.label === 'function') { const l = d.view.label(); if (l) return String(l); } } catch (e2) {   }
return paPick(e && e.name) || id;
}

function paSafe(fn, fallback, aid, where) {
try { return fn(); } catch (e) {
if (aid && typeof paReport === 'function') paReport(aid, where || 'call', e);
return fallback;
}
}
function paReadLs(key, def) { try { const v = localStorage.getItem(key); return v ? JSON.parse(v) : def; } catch (e) { return def; } }
function paWriteLs(key, val) { try { localStorage.setItem(key, JSON.stringify(val)); } catch (e) {   } }


function paCleanList(list) {
return (Array.isArray(list) ? list : []).filter(x => x && /^[a-z][a-z0-9]{1,23}$/.test(String(x.id || '')) && x.client && typeof x.client === 'object')
.map(x => {
const id = paIdNew(x.id), v = x.client.view;
const view = v && typeof v === 'object' && typeof v.id === 'string' && viewNew(v.id) !== v.id ? Object.assign({}, v, { id: viewNew(v.id) }) : v;
if (id === x.id && view === v) return x;
return Object.assign({}, x, { id: id, client: Object.assign({}, x.client, { view: view }) });
});
}
function paViewOk(v) { return !!(v && /^[a-z][a-z0-9_]{1,30}$/.test(String(v.id || ''))); }
function paSectionId(v) { return v.section && /^[A-Za-z][A-Za-z0-9_-]{1,40}$/.test(v.section) ? v.section : 'addonPage_' + v.id; }
 

function paFits(x) {
const ls = Array.isArray(x.languages) ? x.languages : [], rs = Array.isArray(x.regions) ? x.regions : [];
const country = window.PINN_REGION ? PINN_REGION.countryCode : '';
return !(ls.length && !ls.includes(paLang())) && !(rs.length && country && !rs.includes(country));
}

function paSplit(list) {
const hidden = [];
const seen = list.filter(x => {
const ok = paAnywhere || (paFits(x) && !Object.keys(x.requires || {}).some(d => hidden.some(h => h.id === paIdNew(d))));
if (!ok) hidden.push(x);
return ok;
});
paHiddenList = hidden;
return seen;
}

function paSetAnywhere(on) {
on = !!on;
if (on === paAnywhere) return;
paAnywhere = on;
try { if (on) localStorage.setItem(PA_LS_ANYWHERE, '1'); else localStorage.removeItem(PA_LS_ANYWHERE); } catch (e) {   }
const c = paReadLs(PA_LS, null);
if (!c || !Array.isArray(c.list)) return;
const known = paList.map(x => x.id);
paApplyList(c.list);
paList.forEach(paLoadFiles);

paList.filter(x => !known.includes(x.id) && paDefs[x.id] && paIsReady).forEach(x => { paCallReady(paDefs[x.id]); paAfterRegister(paDefs[x.id]); });
paSafe(() => { if (typeof refreshOverviewTiles === 'function') refreshOverviewTiles(); });
paSafe(() => { if (currentView === 'settings') paRenderSettingsCards(); });
}


function paLimited() { return paList.concat(paHiddenList).some(x => (x.languages || []).length || (x.regions || []).length); }
function paRenderAnywhere() {
const input = document.getElementById('addonsAnywhereToggle');
if (!input) return;
if (!input.dataset.paWired) {
input.dataset.paWired = '1';
input.addEventListener('change', () => { paSetAnywhere(input.checked); savePersonalDesign(); paRenderAnywhere(); if (paCard && isCurrentUserAdmin()) paCardRender(); });
}
input.checked = paAnywhere;
const note = document.getElementById('addonsAnywhereNow');
note.textContent = paHiddenList.length ? tk('addon.anywhereHidden', { list: paHiddenList.map(x => paPick(x.name) || x.id).join(', ') }) : '';
note.classList.toggle('hidden', !note.textContent);
if (typeof paCardShow === 'function') paCardShow();
}
 
function paDeclare(entry) {
const v = entry.client && entry.client.view;
if (!paViewOk(v)) return;
paViews[v.id] = { addon: entry.id, v: v };
const label = () => paName(entry.id);
paSafe(() => {
if (!ALL_MENU_TABS.some(t => t.id === v.id)) ALL_MENU_TABS.push({ id: v.id, icon: v.icon || entry.icon || '🧩', key: 'addon.' + entry.id, addon: entry.id, get label() { return label(); } });
});
paSafe(() => { if (!v.kids && !CHILD_BLOCKED_VIEWS.includes(v.id)) CHILD_BLOCKED_VIEWS.push(v.id); });
paSafe(() => {
if (!v.guests) { if (!GUEST_BLOCKED_VIEWS.includes(v.id)) GUEST_BLOCKED_VIEWS.push(v.id); }
else if (v.guests !== 'ask' && !GUEST_SELECTABLE_VIEWS.includes(v.id)) GUEST_SELECTABLE_VIEWS.push(v.id);
});
paSafe(() => { if (!MLS_VIEWS.some(x => x[0] === v.id)) MLS_VIEWS.push([v.id, label]); });
paMountPage(v, entry.id);
paMountNav(v, entry.id);
}
function paUndeclare(id) {
Object.keys(paViews).forEach(viewId => {
if (paViews[viewId].addon !== id) return;
const v = paViews[viewId].v;
delete paViews[viewId];
paSafe(() => { const i = ALL_MENU_TABS.findIndex(t => t.id === viewId); if (i >= 0) ALL_MENU_TABS.splice(i, 1); });
paSafe(() => { const i = MLS_VIEWS.findIndex(x => x[0] === viewId); if (i >= 0) MLS_VIEWS.splice(i, 1); });
paSafe(() => { const i = GUEST_SELECTABLE_VIEWS.indexOf(viewId); if (i >= 0) GUEST_SELECTABLE_VIEWS.splice(i, 1); });
document.querySelectorAll('.nav-item[data-view="' + viewId + '"]').forEach(b => b.remove());
paSafe(() => { if (typeof navUpdateDividers === 'function') navUpdateDividers(); });
paSafe(() => { if (typeof nbRefresh === 'function') nbRefresh(); }); 
const sec = document.getElementById(paSectionId(v));
if (sec) { sec.classList.add('hidden'); sec.classList.remove('flex', 'flex-col'); }
paSafe(() => { if (currentView === viewId) setView(firstAllowedView()); });
});
}
function paMountPage(v, id) {
const sid = paSectionId(v);
if (document.getElementById(sid)) return;
const anchor = document.getElementById('settingsView');
if (!anchor || !anchor.parentNode) return;
const sec = document.createElement('div');
sec.id = sid;
sec.className = 'hidden flex-1 min-h-0 bg-white/40 pinn-addon-page';
sec.dataset.addon = id;
anchor.parentNode.insertBefore(sec, anchor.nextSibling);
}
function paMountNav(v, id) {
if (document.querySelector('.nav-item[data-view="' + v.id + '"]')) return;



let before = null;
String(v.before || '').split(',').filter(Boolean).map(viewNew).some(b => {
before = document.querySelector('.nav-item[data-view="' + b + '"]') || document.querySelector('#sidebarScroll > [data-nav-slot="' + b + '"]');
return !!before;
});
const afterList = String(v.after || '').split(',').filter(Boolean).map(viewNew); 
let ref = null;
afterList.some(a => { ref = document.querySelector('.nav-item[data-view="' + a + '"]'); return !!ref; });

if (!ref && !before) before = document.querySelector('#sidebarScroll > [data-nav-slot]');
ref = ref || document.querySelector('.nav-item[data-view]');
if (before) ref = before;
if (!ref || !ref.parentNode) return;
const btn = document.createElement('button');
btn.type = 'button';


const proto = ref.classList.contains('nav-item') ? ref : (document.querySelector('#sidebarScroll > .nav-item[data-view="documents"]') || document.querySelector('.nav-item[data-view]') || ref);
btn.className = proto.className.split(/\s+/).filter(c => c && c !== 'bg-white/10' && c !== 'border-mustard' && c !== 'border-transparent').concat('border-transparent').join(' ');
if (!/\bhover:bg-white\/10\b/.test(btn.className)) btn.className += ' hover:bg-white/10 transition';
btn.dataset.view = v.id;
btn.dataset.addon = id;

const label = document.createElement('span');
label.className = 'pa-nav-label';
label.textContent = paName(id);
btn.appendChild(label);
btn.addEventListener('click', () => setView(v.id));
ref.parentNode.insertBefore(btn, before ? ref : ref.nextSibling);
if (typeof navUpdateDividers === 'function') navUpdateDividers(); 
paSafe(() => { if (typeof nbRefresh === 'function') nbRefresh(); }); 
paSafe(() => { if (typeof paApplyBadge === 'function') paApplyBadge(id); }); 
}

function paRelabel() {
document.querySelectorAll('.nav-item[data-addon]').forEach(b => {
const l = b.querySelector('.pa-nav-label');
if (l) l.textContent = paName(b.dataset.addon); else b.textContent = paName(b.dataset.addon);
});
}

function paToggleOnly(root) {
(root || document).querySelectorAll('[data-addon-only]').forEach(el => {
el.classList.toggle('pa-off', !paEntry(el.getAttribute('data-addon-only')));
});
}
 
function paHasTag(sel, file) {
return Array.from(document.querySelectorAll(sel)).some(el => {
const u = el.getAttribute(sel.indexOf('script') === 0 ? 'src' : 'href') || '';
return u === file || u.indexOf(file + '?') === 0 || u.indexOf('/' + file) >= 0;
});
}
function paLoadFiles(entry) {
if (entry.old || entry.alt || paLoaded[entry.id]) return; 
paLoaded[entry.id] = entry.version || '1';
const q = '?v=' + encodeURIComponent(entry.version || '1');
const urls = [];

(entry.client.i18n || []).forEach(name => {
if (!/^[a-z][a-z0-9-]{1,30}$/.test(String(name))) return;
const ls = Array.isArray(entry.languages) ? entry.languages : [];
const lang = ls.length && !ls.includes(paLang()) ? 'zh' : paLang();
const file = 'i18n/' + name + '.' + lang + '.js';
if (paHasTag('script[src]', file)) return;
const add = (src, onerror) => {
const s = document.createElement('script');
s.src = src + q;
s.async = false;
if (onerror) s.onerror = onerror;
document.body.appendChild(s);
urls.push(src + q);
};
add(file, () => { console.warn('[Add-ons] ' + entry.id + ': ' + file + ' could not be loaded'); });
});
(entry.client.css || []).forEach(f => {
if (paHasTag('link[rel="stylesheet"]', f)) return;
const l = document.createElement('link');
l.rel = 'stylesheet';
l.href = f + q;
document.head.appendChild(l);
urls.push(f + q);
});
(entry.client.js || []).forEach(f => {
if (paHasTag('script[src]', f)) return;
const s = document.createElement('script');
s.src = f + q;
s.async = false; 
s.onerror = () => { console.warn('[Add-ons] ' + entry.id + ': ' + f + ' could not be loaded'); };
document.body.appendChild(s);
urls.push(f + q);
});
paWarmCache(urls);
}

function paWarmCache(urls) {
try {
if (!urls.length || !window.caches || !caches.keys) return;
caches.keys().then(names => names.filter(n => /pinn/i.test(n)).forEach(n => caches.open(n).then(c => c.addAll(urls)).catch(() => {   }))).catch(() => {   });
} catch (e) {   }
}

function paCleanDeleted(map) {
const done = paReadLs(PA_LS_DONE, {});
let changed = false;
Object.keys(map || {}).forEach(id => {
const d = map[id] || {};
const t = Number(d.t) || 0;
if (!t || Number(done[id]) >= t) return;
(Array.isArray(d.ls) ? d.ls : []).forEach(prefix => {
if (!/^pinn\.[a-z0-9.]+$/.test(prefix)) return;
try { Object.keys(localStorage).filter(k => k.indexOf(prefix) === 0).forEach(k => localStorage.removeItem(k)); } catch (e) {   }
});
done[id] = t;
changed = true;
});
if (changed) paWriteLs(PA_LS_DONE, done);
}
function paApplyList(list) {
const next = paSplit(paCleanList(list));
const ids = next.map(x => x.id);
paList.filter(x => ids.indexOf(x.id) < 0).forEach(x => paUndeclare(x.id));
paList = next;
paList.forEach(paDeclare);
paSafe(() => { if (typeof applyRoleRestrictions === 'function') applyRoleRestrictions(); });
paRelabel();
paToggleOnly();
paSafe(paRenderAnywhere);
}
async function paFetch() {
try {
const res = await fetch(PA_API, { cache: 'no-store', credentials: 'same-origin' });
if (!res.ok) throw new Error(String(res.status));
const d = await res.json();
paFetchedAt = Date.now();
paWriteLs(PA_LS, { at: paFetchedAt, core: d.core || '', list: d.list || [], deleted: d.deleted || {} });
paApplyList(d.list);
paCleanDeleted(d.deleted);
} catch (e) {   }
paList.forEach(paLoadFiles);
}
 
function paRegister(def) {
if (!def || !/^[a-z][a-z0-9]{1,23}$/.test(String(def.id || ''))) return false;
def.id = paIdNew(def.id); 
paDefs[def.id] = def;
paSafe(() => paRegisterTiles(def));
paSafe(() => paRegisterShortcuts(def));
paSafe(() => paRegisterHelp(def));
paSafe(() => { if (Array.isArray(def.lockSubs) && def.view) { const v = paViewOf(def.id); if (v) MLS_SUBS[v.id] = def.lockSubs.filter(x => Array.isArray(x) && x[0]); } });
paRelabel();
paToggleOnly();

paStartLink(def);



if (!paIsReady) return true;
paCallReady(def);
paAfterRegister(def);
return true;
}

function paAfterRegister(def) {
paSafe(() => {
if (!def.outlook || typeof abRenderBanner !== 'function') return;
abRenderBanner();
if (typeof abRenderSettings === 'function') abRenderSettings();
if (typeof abAddonOutlook === 'function') abAddonOutlook(PINN_VOCAB.value('outlookLink', String(def.outlook.kind || def.outlook.art || '')));
});

const v = paViewOf(def.id);
if (v && paPendingResume === v.id) { paPendingResume = ''; setTimeout(() => paSafe(() => setView(v.id)), 0); }
else if (v && currentView === v.id) setTimeout(() => paSafe(() => setView(v.id)), 0);
paSafe(() => { if (typeof refreshOverviewTiles === 'function') refreshOverviewTiles(); });
paSafe(() => { if (currentView === 'settings') paRenderSettingsCards(); });

paSafe(() => { if (def.provides && typeof def.provides['lists.tabs'] === 'function' && typeof lsAddonTabsChanged === 'function') lsAddonTabsChanged(); });

paSafe(() => { if (Array.isArray(def.navButtons) && def.navButtons.length && typeof nbRefresh === 'function') nbRefresh(); });
}
function paViewOf(id) {
id = paIdNew(id);
const k = Object.keys(paViews).find(x => paViews[x].addon === id);
return k ? paViews[k].v : null;
}
function paStartLink(def) {
const e = paEntry(def.id);
const params = (e && e.client && e.client.links) || [];
if (!params.length || typeof def.link !== 'function' || !params.some(p => paUrlAtStart.get(p))) return;
setTimeout(() => {
if (!paSafe(() => def.link(paUrlAtStart), false)) return;
try {
const q = new URLSearchParams(location.search);
params.forEach(p => q.delete(p));
const rest = q.toString();
history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
} catch (err) {   }
}, 600);
}
 
function paCallReady(def) {
if (!def || paReadyDone[def.id] || typeof def.ready !== 'function' || !paEntry(def.id)) return;
paReadyDone[def.id] = true;
paSafe(() => def.ready(), undefined, def.id, 'ready');
}

function paAppReady() {
if (paIsReady) return;
paIsReady = true;
Object.keys(paDefs).forEach(id => paCallReady(paDefs[id]));
Object.keys(paDefs).forEach(id => paAfterRegister(paDefs[id]));
if (typeof paEmit === 'function') paEmit('app.ready', null);
}

function paSync() {
Object.keys(paDefs).forEach(id => {
const def = paDefs[id];
if (typeof def.sync !== 'function' || !paEntry(id)) return;
paSafe(() => def.sync(), undefined, id, 'sync');
});
if (typeof paEmit === 'function') paEmit('data.synced', null);
}

function paUnknownView(view) {
view = String(view || '');
if (!view || view === 'household' || view === 'account' || view === 'settings' || paViews[view]) return false;
return !ALL_MENU_TABS.some(t => t.id === view && !t.addon);
}

function paAwaiting() {
return paList.some(e => !paDefs[e.id]) && Date.now() - paStartedAt < 20000;
}


function paProviderFormer(name) {
const m = /^(family\.pane|family\.shown|resume)\.([a-z][a-z0-9_]*)$/.exec(String(name || ''));
if (!m || !window.PINN_VOCAB) return '';
const f = PINN_VOCAB.former(m[1] === 'resume' ? 'view' : 'famTab', m[2]);
return f !== m[2] ? m[1] + '.' + f : '';
}
function paProvides(p, name) {
if (!p) return null;
if (typeof p[name] === 'function') return p[name];
const f = paProviderFormer(name);
return f && typeof p[f] === 'function' ? p[f] : null;
}
function paProvider(name) {
for (const id of Object.keys(paDefs)) {
const fn = paProvides(paDefs[id].provides, name);
if (fn && paEntry(id)) return fn;
}
return null;
}
function paHas(name) { return !!paProvider(name); }

function paCallAll(name, ...args) {
const out = [];
Object.keys(paDefs).forEach(id => {
const fn = paProvides(paDefs[id].provides, name);
if (!fn || !paEntry(id)) return;
try { out.push(fn(...args)); } catch (e) { if (typeof paReport === 'function') paReport(id, name, e); else console.warn('[Add-ons] ' + id + ' ' + name, e); }
});
return out;
}
function paCall(name, ...args) {
const fn = paProvider(name);
if (!fn) return undefined;
try { return fn(...args); } catch (e) {
const id = Object.keys(paDefs).find(x => paProvides(paDefs[x].provides, name) === fn) || '';
if (id && typeof paReport === 'function') paReport(id, name, e); else console.warn('[Add-ons] ' + name, e);
return undefined;
}
}

function paCanShare() { return paHas('share.open') && paCall('share.can') !== false; }
function paShare(ref, onDone) { return paCall('share.open', ref, onDone); }
 


function paGuestReleased(view) {
const info = paViews[view];
if (!info || !info.v || info.v.guests !== 'ask') return true;
const d = paDefs[info.addon], fn = d && d.provides && d.provides['guests.released'];
return typeof fn === 'function' && paSafe(() => fn(view) === true, false);
}

async function paWaitFor(name, ms) {
const end = Date.now() + (ms || 5000);
while (!paHas(name) && Date.now() < end) await new Promise(r => setTimeout(r, 200));
return paHas(name);
}
 
function paOutlookKinds() {
const out = [];
Object.keys(paDefs).forEach(id => {
const o = paDefs[id].outlook;

const kind = o ? PINN_VOCAB.value('outlookLink', String(o.kind || o.art || '')) : '';
if (!o || !paEntry(id) || !/^[a-z]{2,20}$/.test(kind) || kind === 'week' || kind === 'month') return;
if (typeof o.render !== 'function' || typeof o.due !== 'function') return;
out.push(Object.assign({ addon: id }, o, { kind: kind }));
});
return out;
}
function paOutlookKind(kind) { return paOutlookKinds().find(k => k.kind === kind) || null; }
 


function paBellKind(a) { return a ? (a.kind || a.art || '') : ''; }
function paBellType(kind) {
for (const id of Object.keys(paDefs)) {
const b = paDefs[id].bell;
if (b && b[kind] && paEntry(id)) return Object.assign({ addon: id }, b[kind]);
}
return null;
}

function paBellAllowed(a) {
const b = paBellType(paBellKind(a));
if (!b) return false;
const view = b.view || (paViewOf(b.addon) || {}).id;
if (view && (!isViewAllowed(view) || (typeof mlsHidden === 'function' && mlsHidden(view)))) return false;
return paSafe(() => typeof b.allowed !== 'function' || !!b.allowed(a), false);
}
function paBellText(a, h) {
const b = paBellType(paBellKind(a));
return b && typeof b.text === 'function' ? paSafe(() => b.text(a, h), null) : null;
}
function paBellLink(a, q) {
const b = paBellType(paBellKind(a));
return b && typeof b.link === 'function' ? paSafe(() => b.link(a, q), '') : '';
}
window.pinnAddon = {
version: 17,
register: paRegister,
isOn: (id) => !!paEntry(id),
lang: paLang,
text: paPick,
name: paName,
section: (id) => { const v = paViewOf(id); return v ? document.getElementById(paSectionId(v)) : null; },
has: paHas,
call: paCall,
callAll: paCallAll,
ready: () => paIsReady,

settingsGroups: Object.freeze(['profile', 'appearance', 'start', 'notifications', 'family', 'everyday', 'tech', 'admin', 'help']),

openSettings: (id) => paSafe(() => {
if (!/^[A-Za-z][A-Za-z0-9_-]{1,60}$/.test(String(id || ''))) return false;
const from = typeof currentView === 'string' && (paViewInfo(currentView) || currentView === 'family') ? currentView : '';
let el = document.getElementById(id);
if (!el && currentView !== 'settings') { setView('settings'); el = document.getElementById(id); } 
if (!el || !el.closest('#settingsView')) return false;
if (currentView !== 'settings') setView('settings');
if (from && typeof setmReturnTo === 'function') setmReturnTo(from);
openSettingsCard(el);
return true;
}, false),
backButton: () => paSafe(() => !!(window.pinnBack && window.pinnBack.isOn()), false),
};
 
function paViewInfo(view) { return paViews[view] || null; }


let paCalHostCur = '';
function paIsCalendarView(view) { const i = paViews[view]; return !!(i && i.v && i.v.calendar); }

function paCalHostMode(view) {
const host = paIsCalendarView(view) ? paViews[view] : null;
const d = host && paDefs[host.addon];
if (!d || !d.view || typeof d.view.calendarMode !== 'function') return '';
const m = paSafe(() => d.view.calendarMode());
return ['day', 'week', 'month', 'year'].includes(m) ? m : '';
}
function paCalHostSync(view) {
const bar = document.getElementById('calHostBar');
const host = paIsCalendarView(view) ? paViews[view] : null;
if (paCalHostCur && paCalHostCur !== (host ? view : '')) {
const old = paViews[paCalHostCur], d = old && paDefs[old.addon];
paSafe(() => { if (d && d.view && typeof d.view.hide === 'function') d.view.hide(bar); });
paCalHostCur = '';
}
document.body.classList.toggle('cal-host', !!host);
if (!bar) return;
bar.classList.toggle('hidden', !host);
if (!host) { bar.innerHTML = ''; delete bar.dataset.paWait; return; }
paCalHostCur = view;
const d = paDefs[host.addon];
if (d && d.view && typeof d.view.show === 'function') paSafe(() => d.view.show(bar));
else if (!bar.dataset.paWait) {
bar.dataset.paWait = '1';
bar.innerHTML = '<div class="pa-wait"><span class="pa-wait-ico">' + escapeHtml(host.v.icon || '🧩') + '</span><span>' + escapeHtml(tk('addon.loading')) + '</span></div>';
}
}
function paHidePages(except) {
Object.keys(paViews).forEach(viewId => {
if (viewId === except) return;
const info = paViews[viewId];
const sec = document.getElementById(paSectionId(info.v));
if (!sec || sec.classList.contains('hidden')) return;
sec.classList.add('hidden');
sec.classList.remove('flex', 'flex-col');
const d = paDefs[info.addon];
paSafe(() => { if (d && d.view && typeof d.view.hide === 'function') d.view.hide(sec); }, undefined, info.addon, 'view.hide');
});
}
function paShowPage(view) {
const info = paViews[view];
if (!info) return false;
const sec = document.getElementById(paSectionId(info.v));
if (!sec) return false;
sec.classList.remove('hidden');
sec.classList.add('flex', 'flex-col');
const d = paDefs[info.addon];
if (d && d.view && typeof d.view.show === 'function') paSafe(() => d.view.show(sec), undefined, info.addon, 'view.show');
else if (!sec.dataset.paWait) {

sec.dataset.paWait = '1';
sec.innerHTML = '<div class="pa-wait"><span class="pa-wait-ico">' + escapeHtml(info.v.icon || '🧩') + '</span><span>' + escapeHtml(tk('addon.loading')) + '</span></div>';
}
return true;
}

function paRememberResume(view) { if (paViews[view]) paPendingResume = view; }
 


function paTileId(def, t) { return PINN_VOCAB.value('tile', t.legacyId && /^[a-z][a-z0-9]{1,30}$/.test(String(t.legacyId)) ? String(t.legacyId) : def.id + '.' + t.id); }

function paIsAddonTile(id) {
id = String(id || '');
if (id.indexOf('.') > 0) return true;
return Object.keys(paDefs).some(aid => (paDefs[aid].tiles || []).some(t => t && paTileId(paDefs[aid], t) === id));
}
function paRegisterTiles(def) {
(Array.isArray(def.tiles) ? def.tiles : []).forEach(t => {
if (!t || !/^[a-z][a-z0-9]{0,20}$/.test(String(t.id || ''))) return;
const id = paTileId(def, t);
const secId = 'paTile_' + def.id + '_' + t.id;
if (!OVERVIEW_TILES.some(x => x.id === id)) {
OVERVIEW_TILES.push({ id: id, addon: def.id, icon: t.icon || '🧩', big: !!t.big,
get label() { return paSafe(() => String(t.label()), def.id); }, get hint() { return paSafe(() => String(t.hint ? t.hint() : ''), ''); } });
OVERVIEW_DEFAULT_ORDER.push(id);
OVERVIEW_SECTION_IDS[id] = secId;
if (!overviewOrder.includes(id)) overviewOrder.push(id);
}
if (!document.getElementById(secId)) {
const grid = document.getElementById('mainGrid');
if (!grid) return;
const sec = document.createElement('section');
sec.id = secId;
sec.className = 'hidden min-h-0 flex flex-col bg-white/40 border-ink/10 pa-tile';
sec.innerHTML = '<div class="px-6 pt-4 pb-4 min-h-0 overflow-y-auto"><div class="flex items-center justify-between gap-3 mb-2"><h2 class="font-head text-lg pa-tile-title"></h2>'
+ '<button type="button" class="pa-tile-open text-xs text-ink/50 hover:text-pine transition whitespace-nowrap hidden"></button></div><div class="pa-tile-body"></div></div>';
grid.appendChild(sec);
const open = sec.querySelector('.pa-tile-open');
open.addEventListener('click', () => { const v = paViewOf(def.id); if (v) setView(v.id); });
}
});
}
function paTileDef(id) {
id = String(id || '');
for (const aid of Object.keys(paDefs)) {
const def = paDefs[aid];
const t = (def.tiles || []).find(x => x && paTileId(def, x) === id);
if (t) return paEntry(aid) ? { def: def, t: t } : null;
}
return null;
}

function paTileAvailable(id) {
const x = paTileDef(id);
if (!x || !x.t) return false;
const v = paViewOf(x.def.id);
if (v && (!isViewAllowed(v.id) || (typeof mlsHidden === 'function' && mlsHidden(v.id)))) return false;
return paSafe(() => typeof x.t.available !== 'function' || !!x.t.available(), false);
}
function paRenderTiles() {
Object.keys(paDefs).forEach(aid => {
const def = paDefs[aid];
(def.tiles || []).forEach(t => {
const sec = t && document.getElementById('paTile_' + aid + '_' + t.id);
if (!sec) return;
sec.querySelector('.pa-tile-title').textContent = paSafe(() => String(t.label()), aid);
const open = sec.querySelector('.pa-tile-open');
open.textContent = tk('overview.viewAll');
open.classList.toggle('hidden', !paViewOf(aid));
if (sec.classList.contains('hidden')) return;
paSafe(() => t.render(sec.querySelector('.pa-tile-body')), undefined, aid, 'tile ' + t.id);
});
});
}
 
function paRegisterShortcuts(def) {
const list = Array.isArray(def.shortcuts) ? def.shortcuts : [];
if (!list.length) return;
list.forEach(s => {
if (!s || !/^[a-z][a-z0-9]{0,20}$/.test(String(s.id || ''))) return;
const id = PINN_VOCAB.value('shortcut', s.legacyId && /^[a-z][a-z0-9]{1,30}$/.test(String(s.legacyId)) ? String(s.legacyId) : def.id + '.' + s.id);
if (KZ_APPS.some(a => a.id === id)) return;
const v = paViewOf(def.id);

const group = s.group && KZ_GROUPS.includes(s.group) && s.group !== 'addons' ? s.group : 'addons';
if (group === 'addons' && !KZ_GROUPS.includes('addons')) KZ_GROUPS.push('addons');
const app = { id: id, addon: def.id, group: group, c: Array.isArray(s.c) && s.c.length === 2 ? s.c : ['#8A9BA8', '#4E5D6A'], g: String(s.g || '<circle cx="12" cy="12" r="7"/>'),
view: s.view ? viewNew(s.view) : (v ? v.id : 'overview'), label: s.label, run: s.run, available: s.available, sheet: s.sheet, sheetWire: s.sheetWire,
badge: typeof s.badge === 'function' ? s.badge : null, open: typeof s.open === 'function' ? s.open : null, notGuest: s.guests === false };

const gi = KZ_GROUPS.indexOf(group);
let at = KZ_APPS.length;
if (group !== 'addons') { const k = KZ_APPS.findIndex(a => KZ_GROUPS.indexOf(a.group) > gi); if (k >= 0) at = k; }
KZ_APPS.splice(at, 0, app);
});
}

function paShortcutOk(a) {
if (!a.addon) return true;
if (!paEntry(a.addon)) return false;
return paSafe(() => typeof a.available !== 'function' || !!a.available(), false);
}
 
function paSearch(words, q) {
const out = [];
Object.keys(paDefs).forEach(aid => {
const def = paDefs[aid];
if (typeof def.search !== 'function' || !paEntry(aid)) return;
const v = paViewOf(aid);
if (v && (!isViewAllowed(v.id) || (typeof mlsHidden === 'function' && mlsHidden(v.id)))) return;
paSafe(() => (def.search(words, q) || []).slice(0, 8).forEach(h => {
if (!h || !h.title || typeof h.run !== 'function') return;
out.push({ addon: aid, icon: h.icon || (v && v.icon) || '🧩', title: String(h.title), sub: String(h.sub || paName(aid)), hay: String(h.hay || ''), run: h.run });
}), undefined, aid, 'search');
});
return out;
}
function paNotices() {
const hidden = paReadLs(PA_LS_NOTICES, {});
const out = [];
Object.keys(paDefs).forEach(aid => {
const def = paDefs[aid];
if (typeof def.notices !== 'function' || !paEntry(aid)) return;
const v = paViewOf(aid);
if (v && (!isViewAllowed(v.id) || (typeof mlsHidden === 'function' && mlsHidden(v.id)))) return;
paSafe(() => (def.notices() || []).slice(0, 10).forEach(n => {
if (!n || !n.key || !n.title) return;
const key = aid + ':' + String(n.key).slice(0, 80);
if (hidden[key]) return;
out.push({ key: key, addon: aid, icon: n.icon || (v && v.icon) || '🧩', title: String(n.title), text: String(n.text || ''), when: Number(n.when) || 0, run: n.run });
}), undefined, aid, 'notices');
});
return out.sort((a, b) => b.when - a.when);
}
function paNoticeDismiss(key) {
const hidden = paReadLs(PA_LS_NOTICES, {});
hidden[key] = Date.now();
const keys = Object.keys(hidden).sort((a, b) => hidden[b] - hidden[a]).slice(0, 200);
const keep = {};
keys.forEach(k => { keep[k] = hidden[k]; });
paWriteLs(PA_LS_NOTICES, keep);
}
function paNoticeOpen(key) {
const n = paNotices().find(x => x.key === key);
if (n && typeof n.run === 'function') paSafe(() => n.run());
}
function paTaskAction(task) {
for (const aid of Object.keys(paDefs)) {
const def = paDefs[aid];
if (typeof def.taskAction !== 'function' || !paEntry(aid)) continue;
const a = paSafe(() => def.taskAction(task), null, aid, 'taskAction');
if (a && typeof a.run === 'function') return a;
}
return null;
}

function paOpenLink(params) {
for (const e of paList) {
const links = (e.client && e.client.links) || [];
if (!links.some(p => params.get(p))) continue;
const def = paDefs[e.id];
if (def && typeof def.link === 'function') return paSafe(() => !!def.link(params), false);
const v = e.client.view;
if (paViewOk(v)) { setView(v.id); return true; }
}
return false;
}

function paLinkParams() {
const out = [];
paList.forEach(e => ((e.client && e.client.links) || []).forEach(p => out.push(p)));
return out;
}
function paExportLabel(name) {
for (const aid of Object.keys(paDefs)) {
const map = paDefs[aid].exportLabels;
if (map && typeof map[name] === 'function') { const l = paSafe(() => String(map[name]()), ''); if (l) return l; }
}
return '';
}
 
function paRegisterHelp(def) {
const h = def.help;
if (!h || typeof h.title !== 'function') return;
const id = 'addon-' + def.id;
if (HLP_CHAPTERS.some(c => c.id === id)) return;
const v = paViewOf(def.id);
const at = HLP_CHAPTERS.findIndex(c => c.id === 'search');
const chapter = { id: id, view: v ? v.id : null, icon: h.icon || (v && v.icon) || '🧩', addon: def.id, title: h.title, quick: h.quick, detail: h.detail };
HLP_CHAPTERS.splice(at >= 0 ? at : HLP_CHAPTERS.length, 0, chapter);
}
 
function paRenderSettingsCards() {
const help = document.getElementById('settingsHelpAccordion');
if (!help || !help.parentNode) return;
const admin = paSafe(() => isCurrentUserAdmin(), false);
const full = paSafe(() => settingsFullAccess(), true);
const want = {};
Object.keys(paDefs).forEach(aid => {
const def = paDefs[aid];
if (!paEntry(aid) || !Array.isArray(def.settings)) return;
const v = paViewOf(aid);
if (v && !isViewAllowed(v.id)) return;
def.settings.forEach(c => {
if (!c || !/^[a-z][a-z0-9]{0,20}$/.test(String(c.id || '')) || typeof c.render !== 'function') return;
if (!full || (c.admin && !admin)) return;
const id = 'paSet_' + aid + '_' + c.id;
want[id] = true;
let det = document.getElementById(id);
if (!det) {
det = document.createElement('details');
det.id = id;
det.className = 'settings-accordion set-card pa-set-card';
det.dataset.addon = aid;
det.innerHTML = '<summary class="set-sum"><span class="set-ico"></span><span class="set-head"><span class="sa-title"></span><small></small></span>'
+ '<svg class="accordion-chevron w-3.5 h-3.5 text-ink/30 shrink-0" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"></polyline></svg></summary>'
+ '<div class="set-body"></div>';
const prev = c.after && /^[A-Za-z][A-Za-z0-9_-]{1,60}$/.test(String(c.after)) ? document.getElementById(c.after) : null;
if (prev && prev.parentNode === help.parentNode) prev.parentNode.insertBefore(det, prev.nextSibling);
else help.parentNode.insertBefore(det, help);
det.addEventListener('toggle', () => { if (det.open) paSafe(() => c.render(det.querySelector('.set-body')), undefined, aid, 'settings ' + c.id); });
}
det.querySelector('.set-ico').textContent = c.icon || (v && v.icon) || '🧩';
det.querySelector('.sa-title').textContent = paSafe(() => String(c.title()), aid);
det.querySelector('.set-head small').textContent = paSafe(() => String(c.subtitle ? c.subtitle() : paName(aid)), '');

det.dataset.setGroup = /^[a-z]{2,20}$/.test(String(c.group || '')) ? PINN_VOCAB.value('settingsGroup', String(c.group)) : '';
det.dataset.setSection = paSafe(() => String((typeof c.section === 'function' ? c.section() : c.section) || ''), '').slice(0, 60);
det.dataset.setKeywords = (Array.isArray(c.keywords) ? c.keywords : []).map(k => String(k)).join(' ').slice(0, 300);
det.dataset.setAdmin = c.admin ? '1' : '';
if (det.open) paSafe(() => c.render(det.querySelector('.set-body')), undefined, aid, 'settings ' + c.id);
});
});
document.querySelectorAll('details.pa-set-card').forEach(d => { if (!want[d.id]) d.remove(); });
if (typeof setmRefresh === 'function' && currentView === 'settings') paSafe(() => setmRefresh());
}
 
(function paStart() {
const c = paReadLs(PA_LS, null);
const cached = c && (Array.isArray(c.list) ? c.list : c.liste); 
if (Array.isArray(cached)) { paList = paSplit(paCleanList(cached)); paList.forEach(paDeclare); }
const go = () => { paFetch(); };
if (document.readyState === 'complete') setTimeout(go, 0); else window.addEventListener('load', () => setTimeout(go, 0));

document.addEventListener('visibilitychange', () => { if (!document.hidden && Date.now() - paFetchedAt > 10 * 60000) paFetch(); });
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('extensions');

;
/* js/extensionapi.js */


const PA_API_VERSION = 19;

const PA_PERMS = ['tasks', 'calendar', 'shopping', 'push', 'smarthome', 'location', 'network'];
const PA_PERM_KEYS = {
tasks: 'addon.perm.tasks', calendar: 'addon.perm.calendar', shopping: 'addon.perm.shopping',
push: 'addon.perm.push', smarthome: 'addon.perm.smarthome', location: 'addon.perm.location', network: 'addon.perm.network',
};

const PA_EVENTS = {
'app.ready': '', 'view.changed': '', 'data.synced': '', 'theme.changed': '',
'task.saved': 'tasks', 'task.done': 'tasks', 'event.saved': 'calendar', 'shopping.added': 'shopping', 'shopping.checked': 'shopping',
};
const paApis = {}; 
const paListeners = {}; 
const paBadges = {}; 
 
function paPermsOf(id) {
const e = paEntry(id);
return (e && Array.isArray(e.permissions) ? e.permissions : []).filter(p => PA_PERMS.includes(p));
}
function paCan(id, perm) { return paPermsOf(id).includes(perm); }
function paPermLabel(perm) { return PA_PERM_KEYS[perm] ? tk(PA_PERM_KEYS[perm]) : String(perm); }
 
const paReported = {};
let paReportCount = 0;
function paReport(id, where, err) {
try {
if (!/^[a-z][a-z0-9]{1,23}$/.test(String(id || ''))) return;
id = paIdNew(id); 
const msg = String((err && (err.message || err)) || 'error').slice(0, 300);
console.warn('[Add-ons] ' + id + ' (' + where + ')', err);
const key = id + '|' + where + '|' + msg;
if (paReported[key] || paReportCount >= 20) return;
paReported[key] = true;
paReportCount++;
if (typeof currentUser !== 'function' || !currentUser()) return;
const stack = String((err && err.stack) || '').split('\n').slice(0, 4).join('\n').slice(0, 600);
apiFetch('/api/pinn/addons/error', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ id: id, where: String(where || '').slice(0, 60), message: msg, details: stack, version: (paEntry(id) || {}).version || '' }),
}).catch(() => {   });
} catch (e) {   }
}

function paAddonOfFile(file) {
const f = String(file || '').split('?')[0];
if (!f) return '';
const hit = paList.find(e => ((e.client && e.client.js) || []).some(js => f.endsWith('/' + js) || f === js));
return hit ? hit.id : '';
}
window.addEventListener('error', (ev) => {
const id = paAddonOfFile(ev && ev.filename);
if (id) paReport(id, 'script', ev.error || ev.message);
});
window.addEventListener('unhandledrejection', (ev) => {
const r = ev && ev.reason;
const id = paAddonOfFile(r && r.stack && (String(r.stack).match(/(?:https?:\/\/[^\s)]+|\/js\/[^\s):]+)/) || [''])[0]);
if (id) paReport(id, 'promise', r);
});
 
function paCopy(v) {
if (v === undefined || v === null || typeof v !== 'object') return v;
try { return JSON.parse(JSON.stringify(v)); } catch (e) { return null; }
}
function paOn(id, name, fn) {
if (!Object.prototype.hasOwnProperty.call(PA_EVENTS, name)) throw new Error('pinn.: unknown event "' + name + '"');
if (typeof fn !== 'function') throw new Error('pinn.: a function is needed for "' + name + '"');
const perm = PA_EVENTS[name];
if (perm && !paCan(id, perm)) throw new Error('pinn.: add-on "' + id + '" needs the permission "' + perm + '" to listen to "' + name + '"');
(paListeners[name] = paListeners[name] || []).push({ id: id, fn: fn });
return () => { paListeners[name] = (paListeners[name] || []).filter(l => l.fn !== fn); };
}

function paEmit(name, payload) {
const list = paListeners[name];
if (!list || !list.length) return;
const data = paCopy(payload);
setTimeout(() => list.slice().forEach(l => {
if (!paEntry(l.id)) return;
try { l.fn(paCopy(data)); } catch (e) { paReport(l.id, 'on ' + name, e); }
}), 0);
}
 

function paNavButtonId(aid, bid) { return 'b_' + aid + '_' + bid; }
function paNavButtons() {
const out = [];
Object.keys(paDefs).forEach(aid => {
const def = paDefs[aid];
if (!Array.isArray(def.navButtons) || !paEntry(aid)) return;
def.navButtons.slice(0, 6).forEach(b => {
if (!b || !/^[a-z][a-z0-9]{0,20}$/.test(String(b.id || '')) || typeof b.run !== 'function') return;
if (b.kids === false && paSafe(() => childLockActive(), false)) return;
if (typeof b.available === 'function' && !paSafe(() => !!b.available(), false, aid, 'navButtons.available')) return;
out.push({
id: paNavButtonId(aid, b.id), addon: aid, btn: true,
icon: String(b.icon || (paViewOf(aid) || {}).icon || paEntry(aid).icon || '🧩'),
get label() { return paSafe(() => String(b.label()), paName(aid), aid, 'navButtons.label'); },
run: b.run, badge: typeof b.badge === 'function' ? b.badge : null,
});
});
});
return out;
}
function paNavButton(id) { return paNavButtons().find(b => b.id === id) || null; }
function paNavButtonRun(id) {
const b = paNavButton(id);
if (b) paSafe(() => b.run(), undefined, b.addon, 'navButtons.run');
}
function paBadgeText(v) {
if (v === true) return '•';
if (typeof v === 'number') return v > 0 ? (v > 99 ? '99+' : String(Math.floor(v))) : '';
if (typeof v === 'string') return v.trim().slice(0, 4);
return '';
}
function paNavButtonBadge(id) {
const b = paNavButton(id);
return b && b.badge ? paBadgeText(paSafe(() => b.badge(), '', b.addon, 'navButtons.badge')) : '';
}
 
function paSetBadge(aid, value) {
if (!/^[a-z][a-z0-9]{1,23}$/.test(String(aid || ''))) return false;
aid = paIdNew(aid);
paBadges[aid] = value;
return paApplyBadge(aid);
}

function paApplyBadge(aid) {
const v = paViewOf(aid);
if (!v) return false;
const btn = document.querySelector('#sidebarScroll > .nav-item[data-view="' + v.id + '"]');
if (!btn) return false;
let el = btn.querySelector('.pa-nav-badge');
const text = paBadgeText(paBadges[aid]);
if (!el) {
if (!text) return true;
el = document.createElement('span');
el.className = 'pw-nav-badge pa-nav-badge';
el.setAttribute('aria-hidden', 'true');
btn.appendChild(el);
}
const dot = paBadges[aid] === true;
el.textContent = dot ? '' : text;
el.classList.toggle('is-dot', dot);
el.classList.toggle('hidden', !text);
return true;
}
 
function paNeed(id, perm, what) {
if (!paCan(id, perm)) throw new Error('pinn.: add-on "' + id + '" needs the permission "' + perm + '" for ' + what + ' (manifest "permissions")');
}
function paNoKids(what) {
if (paSafe(() => isCurrentUserGuest() || childLockActive(), false)) throw new Error('pinn.: ' + what + ' is not allowed for guests and child-locked profiles');
}
function paTaskView(t) {
if (!t) return null;
const ids = paSafe(() => membersOfAssignLine(t.notes || t.description || '').map(m => m.id), []);
return {
id: t.id, title: String(t.title || ''), notes: paSafe(() => stripAssignedLine(t.notes || ''), String(t.notes || '')).trim(),
dueDate: t.dueDate || '', fromTime: t.fromTime || '', toTime: t.toTime || '', done: !!t.done, doneAt: t.doneAt || '',
household: !!t.household, assignees: ids, pending: !!t.pending,
};
}
function paEventView(ev) {
return {
id: String(ev.id || ev.pinnHref || ''), title: String(ev.title || ''), date: ev.date || '', time: ev.time || '', endDate: ev.endDate || ev.date || '',
endTime: ev.endTime || '', allDay: !ev.time, calendar: String(ev.calendarName || ev.pinnCalendar || ''),
notes: paSafe(() => stripAssignedLine(ev.description || ''), '').trim(),
assignees: paSafe(() => getAssignedMembersForEvent(ev).map(m => m.id), []), readOnly: !!ev.pinnHoliday,
};
}
function paIsoDay(d) {
const x = d instanceof Date ? d : new Date(d);
if (isNaN(x)) return '';
return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0');
}
function paFreeze(o) {
Object.keys(o).forEach(k => { if (o[k] && typeof o[k] === 'object' && !Object.isFrozen(o[k])) paFreeze(o[k]); });
return Object.freeze(o);
}
function paApiFor(id) {
id = String(id || '');
if (!/^[a-z][a-z0-9]{1,23}$/.test(id)) throw new Error('pinn.: pinnAddon.api needs the id of the add-on');

const base = '/api/pinn/' + id;
id = paIdNew(id);
if (paApis[base]) return paApis[base];
const serverCall = async (method, path, body) => {
path = String(path || '');
if (path && !/^\/[A-Za-z0-9/_.\-?=&%]*$/.test(path)) throw new Error('pinn.: invalid path "' + path + '"');
const opt = { method: method, cache: 'no-store' };
if (body !== undefined) { opt.headers = { 'Content-Type': 'application/json' }; opt.body = JSON.stringify(body); }
const res = await apiFetch(base + path, opt);
let d = {};
try { d = await res.json(); } catch (e) { d = {}; }
if (!res.ok || (d && d.error)) { const err = new Error(String((d && d.error) || ('HTTP ' + res.status))); err.status = res.status; err.data = d; throw err; }
return d;
};
const api = {
version: PA_API_VERSION,
addon: id,
can: (perm) => paCan(id, perm),
permissions: () => paPermsOf(id).slice(),
isOn: () => !!paEntry(id),
on: (name, fn) => paOn(id, name, fn),
t: (key, vars) => tk(key, vars),
user: {
current: () => paSafe(() => {
const u = currentUser();
if (!u) return null;
const m = currentMember();
return {
id: u.id, name: m ? memberLabelRaw(m) : String(u.username || ''), memberId: m ? m.id : '', familyId: u.family || '',
admin: !!(isCurrentUserAdmin() || isCurrentUserMainAdmin()), mainAdmin: !!isCurrentUserMainAdmin(),
guest: !!isCurrentUserGuest(), child: !!childLockActive(), kidsOnly: !!kidsOnlyActive(), lang: paLang(),
};
}, null),
},
members: {
list: () => paSafe(() => (members || []).map(m => {
const p = profileForMember(m.id);
return { id: m.id, name: memberLabelRaw(m), label: memberLabel(m), color: m.color || '', child: !!(m.childLock || (m.kid && m.kid.enabled)), userId: p ? p.id : '' };
}), []),
label: (memberId) => paSafe(() => { const m = memberById(memberId); return m ? memberLabel(m) : ''; }, ''),
},
family: {
id: () => paSafe(() => (currentUser() && currentUser().family) || '', ''),
flatShare: () => paSafe(() => isHouseholdWG(), false),
},
ui: {
toast: (text, isError) => paSafe(() => finShowToast(String(text || ''), !!isError)),
confirm: (o) => {
o = o || {};
return paCardAsk({ title: String(o.title || ''), text: String(o.text || ''), list: Array.isArray(o.list) ? o.list.map(String) : null,
buttons: [{ v: 'ok', label: String(o.ok || 'OK'), primary: !o.danger, danger: !!o.danger }] }).then(v => v === 'ok');
},
modal: (html, onReady) => fzOpenModal2(html, onReady),
closeModal: () => paSafe(() => fzCloseModal2()),
openView: (view) => paSafe(() => { if (isViewAllowed(view)) { setView(view); return true; } return false; }, false),
openSettings: (cardId) => window.pinnAddon.openSettings(cardId),
openShortcut: (sid) => paSafe(() => {
const a = KZ_APPS.find(x => x.addon === id && (x.id === id + '.' + sid || x.id === sid));
if (!a) return false;
if (typeof a.sheet === 'function') kzSheetOpen(a.id); else kzRun(a.id);
return true;
}, false),
icon: (emoji, cls) => paSafe(() => { const n = symName(String(emoji || '')); return n ? wxIcon(n, cls || '') : escapeHtml(String(emoji || '')); }, ''),
escape: (s) => escapeHtml(String(s == null ? '' : s)),
},
format: {
locale: () => paSafe(() => sysLocale(), 'en-GB'),
money: (v, dec) => paSafe(() => PINN_REGION.money(v, dec), String(v)),
num: (v, minD, maxD) => paSafe(() => PINN_REGION.num(v, minD, maxD), String(v)),
parseNumber: (s) => paSafe(() => PINN_REGION.parse(s), NaN),
date: (d, opts) => paSafe(() => new Date(d).toLocaleDateString(sysLocale(), opts || { day: 'numeric', month: 'short', year: 'numeric' }), ''),
time: (d) => paSafe(() => new Date(d).toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }), ''),
relative: (ms) => paSafe(() => {
const s = Math.round((Number(ms) - Date.now()) / 1000), a = Math.abs(s);
const rtf = new Intl.RelativeTimeFormat(sysLocale(), { numeric: 'auto' });
if (a < 60) return rtf.format(s, 'second');
if (a < 3600) return rtf.format(Math.round(s / 60), 'minute');
if (a < 86400) return rtf.format(Math.round(s / 3600), 'hour');
return rtf.format(Math.round(s / 86400), 'day');
}, ''),
today: () => paIsoDay(new Date()),
},
nav: {
badge: (value) => paSetBadge(id, value),
refresh: () => paSafe(() => nbRefresh()),
},
server: {
get: (path) => serverCall('GET', path),
post: (path, body) => serverCall('POST', path, body === undefined ? {} : body),
},
tasks: {
list: (o) => {
paNeed(id, 'tasks', 'tasks.list');
o = o || {};
const me = paSafe(() => currentMember(), null);
return paSafe(() => (taskRecords || []).map(paTaskView).filter(t => t && (!o.open || !t.done) && (!o.mine || !t.assignees.length || (me && t.assignees.includes(me.id)))), []);
},
add: async (o) => {
paNeed(id, 'tasks', 'tasks.add');
paNoKids('tasks.add');
o = o || {};
const title = String(o.title || '').trim().slice(0, 200);
if (!title) throw new Error('pinn.: tasks.add needs a title');
const due = /^\d{4}-\d{2}-\d{2}$/.test(String(o.dueDate || '')) ? String(o.dueDate) : paIsoDay(new Date());
const time = (s) => /^\d{2}:\d{2}$/.test(String(s || '')) ? String(s) : '';
const ids = o.assignees === 'all' ? [TASK_ALL] : (Array.isArray(o.assignees) ? o.assignees.filter(x => memberById(x)) : []);
const payload = {
id: newRecordId(), title: title, notes: buildAssignedNotes(String(o.notes || '').slice(0, 2000), ids),
dueDate: due, fromTime: time(o.fromTime), toTime: time(o.fromTime) ? time(o.toTime) : '', remindAt: '',
};
queueTaskSave(payload, true);
taskRecordsLoaded = true;
rebuildTaskRecords();
paSafe(() => renderTasks());
paEmit('task.saved', paTaskView(taskRecords.find(t => t.id === payload.id) || payload));
await flushOutbox();
return payload.id;
},
done: async (taskId, done) => {
paNeed(id, 'tasks', 'tasks.done');
const t = (taskRecords || []).find(x => x.id === taskId);
if (!t) return false;
if (!!t.done === (done !== false)) return true;
await toggleTaskDone(t, { plain: true });
return true;
},
},
calendar: {
calendars: () => { paNeed(id, 'calendar', 'calendar.calendars'); return paCopy(paSafe(() => calWritableCalendars(), [])) || []; },
events: (o) => {
paNeed(id, 'calendar', 'calendar.events');
o = o || {};
const from = String(o.from || ''), to = String(o.to || o.from || '');
return paSafe(() => (events || []).filter(ev => ev && ev.date && (!from || (ev.endDate || ev.date) >= from) && (!to || ev.date <= to))
.slice(0, 2000).map(paEventView), []);
},

save: (key, payload) => {
paNeed(id, 'calendar', 'calendar.save');
paNoKids('calendar.save');
if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(key || ''))) throw new Error('pinn.: calendar.save needs a key of letters, digits, "-" and "_"');
return calAddonEventSave('pinn-' + id + '-' + key, payload);
},
remove: (key) => {
paNeed(id, 'calendar', 'calendar.remove');
paNoKids('calendar.remove');
if (!/^[A-Za-z0-9_-]{1,60}$/.test(String(key || ''))) return false;
return calAddonEventDelete('pinn-' + id + '-' + key);
},
},
shopping: {
lists: () => { paNeed(id, 'shopping', 'shopping.lists'); return paSafe(() => allShoppingLists().map(l => ({ id: l.id, name: String(l.name || ''), builtIn: !!l.builtIn })), []); },
items: (listId) => {
paNeed(id, 'shopping', 'shopping.items');
return paSafe(() => shoppingItemsOfList(listId || activeShoppingListId()).map(x => ({ id: x.id, name: String(x.name || ''), qty: String(x.qty || ''), note: String(x.note || ''), done: !!x.done, important: !!x.important })), []);
},
add: (o) => {
paNeed(id, 'shopping', 'shopping.add');
paNoKids('shopping.add');
o = o || {};
const name = String(o.name || '').trim().replace(/\s+/g, ' ').slice(0, 120);
if (!name) throw new Error('pinn.: shopping.add needs a name');
const listId = o.listId && getShoppingList(o.listId) ? o.listId : activeShoppingListId();
const item = { id: 'si' + Date.now() + Math.random().toString(36).slice(2, 6), name: name, qty: String(o.qty || '').slice(0, 40), note: String(o.note || '').slice(0, 200),
cat: paSafe(() => shoppingAutoCategory(name), '') || '', done: false, createdAt: Date.now(), listId: listId };
if (o.important) item.important = true;
shoppingItems = [item, ...shoppingItems];
persistState();
paSafe(() => { if (currentView === 'lists') renderShoppingList(); });
paEmit('shopping.added', { id: item.id, name: item.name, qty: item.qty, listId: listId });
return item.id;
},
},
};
paApis[base] = paFreeze(api);
return paApis[base];
}
 
Object.assign(window.pinnAddon, {
version: PA_API_VERSION,
api: paApiFor,
badge: paSetBadge,
refreshNav: () => paSafe(() => nbRefresh()),
permissions: Object.freeze(PA_PERMS.slice()),
events: Object.freeze(Object.keys(PA_EVENTS)),
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('extensionapi');

;
/* js/extensioncard.js */


let paCard = null; 
let paCardBusy = ''; 
let paCardOpened = false;
function paCardEl() { return document.getElementById('paCardBody'); }

function paCardName(x) { return (paPick(x.name) || x.id) + (x.author && x.author.name ? ' by ' + x.author.name : ''); }

function paCardCodes(list, type) {
let names = null;
try { names = new Intl.DisplayNames([sysLocale()], { type: type }); } catch (e) {   }
return (list || []).map(c => { try { return (names && names.of(c)) || c; } catch (e) { return c; } }).sort((a, b) => a.localeCompare(b, sysLocale())).join(', ');
}

function paCardLimits(x) {
return [(x.languages || []).length ? tk('addon.languages', { list: paCardCodes(x.languages, 'language') }) : '',
(x.regions || []).length ? tk('addon.regions', { list: paCardCodes(x.regions, 'region') }) : ''].filter(Boolean).join(' · ');
}

const PA_CARD_ERRORS = {
github: 'addon.err.github', missing: 'addon.err.missing', checksum: 'addon.err.checksum', core: 'addon.err.core',
path: 'addon.err.path', rights: 'addon.err.rights', still_on: 'addon.err.stillOn', base_missing: 'addon.err.base',
manifest: 'addon.err.manifest', too_large: 'addon.err.size', no_backup: 'addon.err.noBackup',
has_data: 'addon.err.hasData', needed_by: 'addon.err.neededBy',
};
function paCardErr(d) {
let code = String((d && d.code) || '');
if (window.PINN_VOCAB) code = PINN_VOCAB.value('errorCode', code);
if (PA_CARD_ERRORS[code]) return tk(PA_CARD_ERRORS[code]);
return tk('addon.err.generic', { msg: String((d && d.error) || '?') });
}
function paCardToast(text, isError) { try { finShowToast(text, !!isError); } catch (e) { alert(text); } }
function paCardDate(iso) {
try { return new Date(iso).toLocaleString(sysLocale(), { day: 'numeric', month: 'short', year: 'numeric', hour: '2-digit', minute: '2-digit' }); } catch (e) { return String(iso || ''); }
}


function paCardShow() {
const det = document.getElementById('settingsAddonsAccordion');
if (!det) return false;
let admin = false, full = false;
try { full = settingsFullAccess(); admin = full && isCurrentUserAdmin(); } catch (e) { admin = false; }
const hide = !admin && !(full && paLimited());
const changed = det.classList.contains('hidden') !== hide;
det.classList.toggle('hidden', hide);
if (paCardEl()) paCardEl().classList.toggle('hidden', !admin);
document.getElementById('addonsAnywhereBox').classList.toggle('is-alone', !admin);
if (changed && currentView === 'settings' && typeof setmRefresh === 'function') setmRefresh();
return admin;
}

function paRenderCard() {

try { paRenderSettingsCards(); } catch (e) {   }
const det = document.getElementById('settingsAddonsAccordion');
if (!det) return;
try { paRenderAnywhere(); } catch (e) {   }
if (!paCardShow()) return;
if (!det.dataset.paWired) {
det.dataset.paWired = '1';
det.addEventListener('toggle', () => { if (det.open) paCardLoad(false); });
det.addEventListener('click', paCardClick);
det.addEventListener('change', paCardChange);
}
if (det.open) paCardLoad(false);
}
async function paCardLoad(check) {
const el = paCardEl();
if (!el) return;
if (!paCard) el.innerHTML = '<p class="text-xs text-ink/50">' + escapeHtml(tk('addon.loading')) + '</p>';
try {
const res = await apiFetch('/api/pinn/addons' + (check ? '?check=1' : ''), { cache: 'no-store' });
const d = await res.json();
if (!res.ok) throw d;
paCard = d;
} catch (e) {
el.innerHTML = '<p class="text-xs text-red-600">' + escapeHtml(paCardErr(e)) + '</p>';
return;
}
paCardOpened = true;
paCardRender();
if (paCard.restart) paCardWaitRestart();
}
function paCardRow(x) {
const on = x.installed && x.on;
const busy = paCardBusy === x.id;
const dis = !paCard.allowed || busy || (!x.installed && x.tooOld) ? ' disabled' : '';
const meta = [];
if (x.version) meta.push(tk('addon.version', { v: x.version }));
else if (x.catalog) meta.push(tk('addon.notInstalled') + ' · ' + tk('addon.version', { v: x.catalog }));
if (x.author) meta.push(tk('addon.community'));
else if (x.private) meta.push(tk('addon.private'));
const req = paCardReqList(x);
let html = '<div class="pa-row' + (on ? '' : ' is-off') + '" data-pa-id="' + escapeHtml(x.id) + '">'
+ '<div class="pa-row-top"><span class="pa-ico">' + escapeHtml(x.icon || '🧩') + '</span>'
+ '<span class="pa-txt"><span class="pa-name">' + escapeHtml(paCardName(x)) + '</span><span class="pa-meta">' + escapeHtml(meta.join(' · ')) + '</span>'
+ (paPick(x.text) ? '<span class="pa-desc">' + escapeHtml(paPick(x.text)) + '</span>' : '') + '</span>'
+ '<label class="ov-set-switch"><input type="checkbox" data-pa-switch="' + escapeHtml(x.id) + '" aria-label="' + escapeHtml(paCardName(x)) + '"' + (on ? ' checked' : '') + dis + ' /><span class="ov-track"></span><span class="ov-knob"></span></label></div>';
if (busy) html += '<p class="pa-note">' + escapeHtml(tk(x.installed ? 'addon.updating' : 'addon.installing')) + '</p>';

if (req.length) html += '<p class="pa-note' + ((x.missing || []).length && on ? ' pa-warn' : '') + '">' + escapeHtml(tk('addon.needs', { list: req.join(', ') })) + '</p>';
if ((x.usedBy || []).length) html += '<p class="pa-note">' + escapeHtml(tk('addon.usedBy', { list: x.usedBy.map(paCardNameOf).join(', ') })) + '</p>';
if ((x.permissions || []).length) html += '<p class="pa-note pa-perms">' + escapeHtml(tk('addon.mayList', { list: x.permissions.map(paPermLabel).join(' · ') })) + '</p>';

const limits = paCardLimits(x);
if (limits) html += '<p class="pa-note">' + escapeHtml(limits) + '</p>';
if (limits && on && !paAnywhere && !paFits(x)) html += '<p class="pa-note pa-warn">' + escapeHtml(tk('addon.hiddenHere', { place: tk('addon.card.title') })) + '</p>';
if (x.link) html += '<a class="pa-link" href="' + escapeHtml(x.link) + '" target="_blank" rel="noopener">' + escapeHtml(tk('addon.discussion')) + ' ↗</a>';
if (x.tooOld) html += '<p class="pa-note pa-warn">' + escapeHtml(tk('addon.coreTooOld', { v: x.minCore })) + '</p>';
if (x.old) html += '<p class="pa-note pa-warn">' + escapeHtml(tk(x.private ? 'addon.oldLocal' : 'addon.old')) + '</p>';


if (x.notAdapted && !x.old) html += '<p class="pa-note pa-warn">' + escapeHtml(tk(x.private ? 'addon.notAdaptedLocal' : 'addon.notAdapted'))
+ (x.private ? ' <a href="' + escapeHtml(PINN_GITHUB.repo) + '/blob/main/MIGRATION-2.0.md" target="_blank" rel="noopener">MIGRATION-2.0.md</a>' : '') + '</p>';
if (on && !x.private) {
html += '<label class="pa-check"><input type="checkbox" data-pa-auto="' + escapeHtml(x.id) + '"' + (x.auto ? ' checked' : '') + (paCard.allowed ? '' : ' disabled') + '><span>' + escapeHtml(tk('addon.auto')) + '</span></label>';
if (x.new) html += '<button type="button" class="pa-btn primary" data-pa-act="update" data-id="' + escapeHtml(x.id) + '"' + (paCard.allowed && !busy ? '' : ' disabled') + '>' + escapeHtml(tk('addon.updateNow', { v: x.new })) + '</button>';
}

if (x.installed && x.previous && x.previous.version && paCard.allowed) {
html += '<button type="button" class="pa-link pa-undo" data-pa-act="undo" data-id="' + escapeHtml(x.id) + '"' + (busy ? ' disabled' : '') + '>↶ ' + escapeHtml(tk('addon.undo.button', { version: x.previous.version })) + '</button>';
}
if (!on && x.data && x.data.n > 0) {
html += '<div class="pa-data"><span>' + escapeHtml(tk('addon.data', { n: x.data.n })) + '</span>'
+ (paCard.allowed ? '<button type="button" class="pa-btn danger" data-pa-act="delete" data-id="' + escapeHtml(x.id) + '">' + escapeHtml(tk('addon.deleteData')) + '</button>' : '') + '</div>';
}
if (paCard.allowed && (x.backups || []).length) {
html += '<details class="pa-backups"><summary>' + escapeHtml(tk('addon.restore')) + '</summary>' + x.backups.map(b => '<button type="button" class="pa-link" data-pa-act="restore" data-id="' + escapeHtml(x.id) + '" data-file="' + escapeHtml(b.file) + '">'
+ escapeHtml(paCardDate(b.time) + ' · ' + tk('addon.entries', { n: b.n })) + '</button>').join('') + '</details>';
}

if (x.installed && !on && paCard.allowed && !(x.data && x.data.n > 0) && !(x.usedBy || []).length) {
html += '<div class="pa-data"><button type="button" class="pa-btn danger" data-pa-act="remove" data-id="' + escapeHtml(x.id) + '"' + (busy ? ' disabled' : '') + '>' + escapeHtml(tk('addon.remove.button')) + '</button></div>';
}
return html + '</div>';
}
function paCardRender() {
const el = paCardEl();
if (!el || !paCard) return;
let html = '<p class="text-xs text-ink/55 leading-relaxed mb-3">' + escapeHtml(tk('addon.intro')) + '</p>';
if (!paCard.allowed) html += '<p class="pa-note pa-warn mb-3">' + escapeHtml(tk('addon.noRights')) + '</p>';
if (paCard.catalog && paCard.catalog.error) html += '<p class="pa-note pa-warn mb-3">' + escapeHtml(tk('addon.catalogError')) + '</p>';
if (paCard.restart) html += '<p class="pa-note mb-3" id="paRestartNote">' + escapeHtml(tk('addon.restart')) + '</p>';
const list = (paCard.list || []).slice().sort((a, b) => (b.installed && b.on) - (a.installed && a.on) || paCardName(a).localeCompare(paCardName(b)));
html += list.length ? '<div class="pa-list">' + list.map(paCardRow).join('') + '</div>' : '<p class="text-xs text-ink/50">' + escapeHtml(tk('addon.none')) + '</p>';
html += '<div class="flex justify-end mt-3"><button type="button" class="pa-link" data-pa-act="check">↻ ' + escapeHtml(tk('addon.check')) + '</button></div>';

if (paCard.allowed) {
html += '<div class="pa-zip"><button type="button" class="pa-btn" data-pa-act="zip">⬆ ' + escapeHtml(tk('addon.zip.button')) + '</button>'
+ '<p class="pa-note">' + escapeHtml(tk('addon.zip.hint')) + '</p>'
+ '<a class="pa-link" href="' + escapeHtml(PINN_GITHUB.repo) + '/discussions/categories/add-ons" target="_blank" rel="noopener">' + escapeHtml(tk('addon.findCommunity')) + ' ↗</a>'
+ '<input type="file" accept=".zip,application/zip" class="hidden" data-pa-zip></div>';
}
el.innerHTML = html;
}
function paCardItem(id) { return paCard && (paCard.list || []).find(x => x.id === id) || null; }
function paCardNameOf(id) { const x = paCardItem(id); return x ? paCardName(x) : id; }

function paCardReqList(x) {
const r = x && x.requires && typeof x.requires === 'object' ? x.requires : {};
return Object.keys(r).map(id => r[id] ? tk('addon.versionMin', { name: paCardNameOf(id), v: r[id] }) : paCardNameOf(id));
}

function paCardListNames(list) {
return (Array.isArray(list) ? list : []).map(d => {
const name = paPick(d.name) || paCardNameOf(d.id);
return d.min ? tk('addon.versionMin', { name: name, v: d.min }) : name;
});
}
async function paCardPost(path, body) {
const res = await apiFetch('/api/pinn/addons/' + path, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
let d = {};
try { d = await res.json(); } catch (e) { d = {}; }
if (!res.ok) throw d;
return d;
}

async function paCardAfter(d) {
if (d && d.restart) { paCard.restart = true; paCardRender(); paLoadStep(2); paCardWaitRestart(); return; }
paLoadClose();
await paCardLoad(false);
try { await paFetch(); } catch (e) {   }
}


const PA_LOAD_STEPS = ['addon.load.step1', 'addon.load.step2', 'addon.load.step3'];
let paLoadT0 = 0;
function paLoadOpen(name, update) {
let ov = document.getElementById('paLoadModal');
if (!ov) {
ov = document.createElement('div');
ov.id = 'paLoadModal';
ov.className = 'hidden fixed inset-0 bg-ink/30 backdrop-blur-sm z-[470] grid place-items-center';
ov.setAttribute('role', 'dialog');
ov.setAttribute('aria-modal', 'true');
ov.setAttribute('data-no-back', '');
ov.innerHTML = '<div class="pa-load-box bg-paper rounded-2xl shadow-xl fade-in" aria-live="polite">'
+ '<div id="paLoadSpin" class="sm-spin"></div><h4 id="paLoadTitle" class="font-head text-lg text-center"></h4>'
+ '<ol id="paLoadSteps" class="sm-steps"></ol><p id="paLoadMsg" class="text-xs text-ink/55 text-center leading-snug"></p></div>';
document.body.appendChild(ov);
}
document.getElementById('paLoadTitle').textContent = tk(update ? 'addon.load.titleUpdate' : 'addon.load.title', { name: name });
document.getElementById('paLoadMsg').textContent = tk('addon.load.hint');
document.getElementById('paLoadSpin').className = 'sm-spin';
const ol = document.getElementById('paLoadSteps');
ol.textContent = '';
PA_LOAD_STEPS.forEach(k => { const li = document.createElement('li'); li.textContent = tk(k); ol.appendChild(li); });
paLoadT0 = Date.now();
paLoadStep(1);
ov.classList.remove('hidden');
}
function paLoadStep(n) {
const ol = document.getElementById('paLoadSteps');
if (!ol) return;
Array.from(ol.children).forEach((li, i) => { li.className = i + 1 < n ? 'done' : i + 1 === n ? 'on' : ''; });
}
function paLoadSlow() {
const m = document.getElementById('paLoadMsg');
if (m && Date.now() - paLoadT0 > 90000) m.textContent = tk('addon.load.slow');
}
function paLoadClose() {
const ov = document.getElementById('paLoadModal');
if (ov) ov.classList.add('hidden');
}
async function paCardSwitch(id, on, input) {
const x = paCardItem(id);
if (!x) return;
if (!on && x.data && x.data.n > 0) {
const choice = await paCardAsk({
title: tk('addon.offTitle', { name: paCardName(x) }), text: tk('addon.offText', { count: tk('addon.entries', { n: x.data.n }) }),
buttons: [{ v: 'keep', label: tk('addon.keep'), primary: true }, { v: 'delete', label: tk('addon.delete'), danger: true }],
});
if (!choice) { if (input) input.checked = true; return; }
paCardBusy = id; paCardRender();
try {
await paCardPost('switch', { id: id, on: false });
if (choice === 'delete') { paCardBusy = ''; await paCardLoad(false); await paCardDelete(id); return; }
} catch (e) { paCardToast(paCardErr(e), true); }
paCardBusy = '';
await paCardAfter(null);
return;
}

let withDeps = false;
if (on) {
const perms = (x.permissions || []).map(paPermLabel);
const r = x.requires || {};
const deps = (x.missing || []).map(d => r[d] ? tk('addon.versionMin', { name: paCardNameOf(d), v: r[d] }) : paCardNameOf(d));
if (perms.length || deps.length) {
const ok = await paCardAsk({
title: tk('addon.onTitle', { name: paCardName(x) }),
sections: [perms.length ? { text: tk('addon.permsText'), list: perms } : null, deps.length ? { text: tk('addon.needsText'), list: deps } : null].filter(Boolean),
buttons: [{ v: 'on', label: tk('addon.onConfirm'), primary: true }],
});
if (ok !== 'on') { if (input) input.checked = false; return; }
withDeps = deps.length > 0;
}
} else if ((x.usedBy || []).length) {
const ok = await paCardAsk({
title: tk('addon.offDepsTitle', { name: paCardName(x) }),
sections: [{ text: tk('addon.offDepsText'), list: x.usedBy.map(paCardNameOf) }],
buttons: [{ v: 'off', label: tk('addon.offConfirm'), danger: true }],
});
if (ok !== 'off') { if (input) input.checked = true; return; }
withDeps = true;
}
paCardBusy = id; paCardRender();
if (on) paLoadOpen(paCardName(x), false);
const d = await paCardPostDeps('switch', { id: id, on: !!on, withDeps: withDeps }, x, on);
paCardBusy = '';
await paCardAfter(d);
}

async function paCardPostDeps(path, body, x, on) {
try { return await paCardPost(path, body); } catch (e) {
const code = PINN_VOCAB.value('errorCode', String((e && e.code) || '')); 
if ((code === 'needs_bases' || code === 'needed_by') && !body.withDeps) {
paLoadClose();
const off = code === 'needed_by';
const ok = await paCardAsk({
title: tk(off ? 'addon.offDepsTitle' : 'addon.onTitle', { name: paCardName(x) }),
sections: [{ text: tk(off ? 'addon.offDepsText' : 'addon.needsText'), list: paCardListNames(e.list) }],
buttons: [{ v: 'go', label: tk(off ? 'addon.offConfirm' : 'addon.onConfirm'), primary: !off, danger: off }],
});
if (ok !== 'go') return null;
if (on) paLoadOpen(paCardName(x), path === 'update');
return paCardPostDeps(path, Object.assign({}, body, { withDeps: true }), x, on);
}
paLoadClose();
paCardToast(paCardErr(e), true);
return null;
}
}
async function paCardDelete(id) {
const x = paCardItem(id);
if (!x) return;
const ok = await paCardAsk({
title: tk('addon.delTitle', { name: paCardName(x) }), text: tk('addon.delText', { count: tk('addon.entries', { n: (x.data && x.data.n) || 0 }) }),
buttons: [{ v: 'yes', label: tk('addon.delConfirm'), danger: true }],
});
if (ok !== 'yes') return;
paCardBusy = id; paCardRender();
try { await paCardPost('delete-data', { id: id, confirmed: id }); paCardToast(tk('addon.deleted')); } catch (e) { paCardToast(paCardErr(e), true); }
paCardBusy = '';
await paCardAfter(null);
}
async function paCardRestore(id, file) {
const x = paCardItem(id);
const b = x && (x.backups || []).find(s => s.file === file);
if (!b || !confirm(tk('addon.restoreConfirm', { date: paCardDate(b.time), count: tk('addon.entries', { n: b.n }) }))) return;
paCardBusy = id; paCardRender();
try { const d = await paCardPost('restore', { id: id, file: file }); paCardToast(tk('addon.restored', { n: d.restored || 0 })); } catch (e) { paCardToast(paCardErr(e), true); }
paCardBusy = '';
await paCardAfter(null);
}
async function paCardRemove(id) {
const x = paCardItem(id);
if (!x) return;
const ok = await paCardAsk({
title: tk('addon.remove.title', { name: paCardName(x) }), text: tk('addon.remove.text'),
buttons: [{ v: 'yes', label: tk('addon.remove.confirm'), danger: true }],
});
if (ok !== 'yes') return;
paCardBusy = id; paCardRender();
paLoadOpen(paCardName(x), false);
let d = null;
try { d = await paCardPost('remove', { id: id, confirmed: id }); } catch (e) { paLoadClose(); paCardToast(paCardErr(e), true); }
paCardBusy = '';
if (d && d.ok && !d.restart) paCardToast(tk('addon.remove.done', { name: paCardName(x) }));
await paCardAfter(d);
}
async function paCardUpdate(id) {
const x = paCardItem(id);
paCardBusy = id; paCardRender();
paLoadOpen(x ? paCardName(x) : id, true);
const d = await paCardPostDeps('update', { id: id }, x || { id: id }, true);
paCardBusy = '';
await paCardAfter(d);
}
function paCardClick(e) {
const b = e.target.closest('[data-pa-act]');
if (!b || b.disabled) return;
const act = b.dataset.paAct, id = b.dataset.id || '';
if (act === 'check') paCardLoad(true);
else if (act === 'update') paCardUpdate(id);
else if (act === 'undo') paCardUndo(id);
else if (act === 'delete') paCardDelete(id);
else if (act === 'remove') paCardRemove(id);
else if (act === 'restore') paCardRestore(id, b.dataset.file || '');
else if (act === 'zip') { const f = paCardEl() && paCardEl().querySelector('[data-pa-zip]'); if (f) { f.value = ''; f.click(); } }
}
async function paCardChange(e) {
const t = e.target;
if (t.matches && t.matches('[data-pa-zip]')) { if (t.files && t.files[0]) paCardZip(t.files[0]); return; }
if (t.dataset.paSwitch) { paCardSwitch(t.dataset.paSwitch, t.checked, t); return; }
if (t.dataset.paAuto) {
try { await paCardPost('auto', { id: t.dataset.paAuto, on: t.checked }); } catch (err) { t.checked = !t.checked; paCardToast(paCardErr(err), true); }
}
}

function paCardAsk(o) {
return new Promise(resolve => {
const wrap = document.createElement('div');
wrap.className = 'pa-modal fixed inset-0';
wrap.innerHTML = '<div class="pa-dialog" role="dialog" aria-modal="true"><h3></h3><p class="pa-dialog-text"></p><div class="pa-dialog-btns"></div></div>';
wrap.querySelector('h3').textContent = o.title || '';
wrap.querySelector('.pa-dialog-text').textContent = o.text || '';
if (!o.text) wrap.querySelector('.pa-dialog-text').remove();

const blocks = (o.sections || []).concat(o.list ? [{ text: '', list: o.list }] : []);
const btns = wrap.querySelector('.pa-dialog-btns');
blocks.forEach(b => {
if (b.text) { const p = document.createElement('p'); p.className = 'pa-dialog-text'; p.textContent = b.text; btns.parentNode.insertBefore(p, btns); }
if (Array.isArray(b.list) && b.list.length) {
const ul = document.createElement('ul');
ul.className = 'pa-dialog-list';
b.list.forEach(t => { const li = document.createElement('li'); li.textContent = String(t); ul.appendChild(li); });
btns.parentNode.insertBefore(ul, btns);
}
});
const done = (v) => { wrap.remove(); resolve(v); };
const cancel = document.createElement('button');
cancel.type = 'button';
cancel.className = 'pa-btn';
cancel.textContent = tk('common.cancel');
cancel.addEventListener('click', () => done(''));
btns.appendChild(cancel);
(o.buttons || []).forEach(x => {
const b = document.createElement('button');
b.type = 'button';
b.className = 'pa-btn' + (x.primary ? ' primary' : '') + (x.danger ? ' danger' : '');
b.textContent = x.label;
b.dataset.v = x.v;
b.addEventListener('click', () => done(x.v));
btns.appendChild(b);
});
wrap.addEventListener('click', (ev) => { if (ev.target === wrap) done(''); });
document.body.appendChild(wrap);
const first = btns.querySelector('.primary') || btns.lastChild;
if (first) setTimeout(() => first.focus(), 30);
});
}


async function paZipRead(file) {
if (file.size > 20 * 1024 * 1024) throw new Error('size');
const buf = new Uint8Array(await file.arrayBuffer());
const dv = new DataView(buf.buffer);
let eocd = -1;
for (let i = buf.length - 22; i >= Math.max(0, buf.length - 65557); i--) { if (dv.getUint32(i, true) === 0x06054b50) { eocd = i; break; } }
if (eocd < 0) throw new Error('zip');
const count = dv.getUint16(eocd + 10, true);
let p = dv.getUint32(eocd + 16, true);
const dec = new TextDecoder('utf-8', { fatal: true });
const out = [];
for (let n = 0; n < count && n < 400; n++) {
if (dv.getUint32(p, true) !== 0x02014b50) throw new Error('zip');
const method = dv.getUint16(p + 10, true), csize = dv.getUint32(p + 20, true), usize = dv.getUint32(p + 24, true);
const nlen = dv.getUint16(p + 28, true), elen = dv.getUint16(p + 30, true), clen = dv.getUint16(p + 32, true), off = dv.getUint32(p + 42, true);
const name = new TextDecoder().decode(buf.subarray(p + 46, p + 46 + nlen));
p += 46 + nlen + elen + clen;
if (name.endsWith('/') || /(^|\/)(__MACOSX|\.)/.test(name) || usize > 3 * 1024 * 1024) continue;
if (dv.getUint32(off, true) !== 0x04034b50) throw new Error('zip');
const start = off + 30 + dv.getUint16(off + 26, true) + dv.getUint16(off + 28, true);
const raw = buf.subarray(start, start + csize);
let data;
if (method === 0) data = raw;
else if (method === 8) {
if (typeof DecompressionStream !== 'function') throw new Error('unsupported');
const ds = new DecompressionStream('deflate-raw');
data = new Uint8Array(await new Response(new Blob([raw]).stream().pipeThrough(ds)).arrayBuffer());
} else continue;
let text;
try { text = dec.decode(data); } catch (e) { continue; } 
out.push({ name: name, text: text });
}
return out;
}
async function paCardZip(file) {
let entries;
try { entries = await paZipRead(file); } catch (e) {
paCardToast(tk(e && e.message === 'unsupported' ? 'addon.zip.unsupported' : e && e.message === 'size' ? 'addon.err.size' : 'addon.zip.bad'), true);
return;
}

const manEntry = entries.filter(x => /(^|\/)addon\.json$/.test(x.name)).sort((a, b) => a.name.length - b.name.length)[0];
let man = null;
try { man = manEntry ? JSON.parse(manEntry.text) : null; } catch (e) { man = null; }
if (!man || !/^[a-z][a-z0-9]{1,23}$/.test(String(man.id || ''))) { paCardToast(tk('addon.zip.bad'), true); return; }
const root = manEntry.name.slice(0, manEntry.name.length - 'addon.json'.length);
const files = entries.filter(x => x.name.indexOf(root) === 0).map(x => ({ path: x.name.slice(root.length), text: x.text }))
.filter(x => /^pb_hooks\/[a-z0-9][a-z0-9._-]*\.js$/.test(x.path) || /^pb_public\/(js|css|i18n|img)\/[a-z0-9][a-z0-9._-]*\.(js|css|json|svg)$/.test(x.path));
if (!files.length) { paCardToast(tk('addon.zip.bad'), true); return; }

let plan = null;
try { plan = await paCardPost('private-check', { manifest: man, files: files }); } catch (e) { paCardToast(paCardErr(e), true); return; }
const name = paCardName({ id: man.id, name: man.name, author: plan.author });
const perms = (plan.permissions || []).map(paPermLabel);
const c = plan.changes || {};
const vars = { name: name, version: plan.version || '', from: plan.installed || '', to: plan.version || '' };
if (plan.kind === 'repair' && !c.changed && !c.new && !c.removed) { paCardToast(tk('addon.zip.nothing', vars)); return; }
const kind = { new: ['addon.zip.title', 'addon.zip.confirm'], update: ['addon.zip.updateTitle', 'addon.zip.update'],
repair: ['addon.zip.repairTitle', 'addon.zip.repair'], older: ['addon.zip.olderTitle', 'addon.zip.older'] }[plan.kind] || ['addon.zip.title', 'addon.zip.confirm'];
const lines = [];
if (plan.kind === 'new') lines.push({ text: tk('addon.zip.text', { n: files.length }) });
else {
lines.push({ text: tk('addon.zip.counts', { changed: c.changed || 0, added: c.new || 0, removed: c.removed || 0, same: c.same || 0 }) });
lines.push({ text: tk('addon.zip.dataKept') });
if (plan.kind === 'older') lines.push({ text: tk('addon.zip.olderWarn') });
if (plan.kind !== 'repair') lines.push({ text: tk('addon.zip.backupNote', { version: plan.installed }) });
lines.push({ text: tk(plan.github ? 'addon.zip.github' : 'addon.zip.private') });
}

if (plan.otherAuthor) lines.unshift({ text: tk('addon.zip.otherAuthor', { author: plan.otherAuthor }) });
const limits = paCardLimits(plan);
if (limits) lines.push({ text: limits });
if (limits && !paAnywhere && !paFits(plan)) lines.push({ text: tk('addon.hiddenHere', { place: tk('addon.card.title') }) });
if (perms.length) lines.push({ text: tk('addon.permsText'), list: perms });
if (plan.author) lines.push({ text: tk('addon.zip.community', { author: plan.author.name }) });
const ok = await paCardAsk({
title: tk(kind[0], vars), sections: lines,
buttons: [{ v: 'up', label: tk(kind[1]), primary: plan.kind !== 'older' && !plan.otherAuthor, danger: plan.kind === 'older' || !!plan.otherAuthor }],
});
if (ok !== 'up') return;
paCardBusy = man.id; paCardRender();
paLoadOpen(name, plan.kind !== 'new');
const d = await paCardPostDeps('private', { manifest: man, files: files, replaceAuthor: !!plan.otherAuthor }, { id: man.id, name: man.name, author: plan.author }, true);
paCardBusy = '';
if (d && d.ok && !d.restart) paCardToast(tk(plan.kind === 'repair' ? 'addon.zip.repaired' : 'addon.zip.done', vars));
await paCardAfter(d);
}

async function paCardUndo(id) {
const x = paCardItem(id);
if (!x || !x.previous) return;
const vars = { name: paCardName(x), version: x.previous.version, current: x.version || '' };
const ok = await paCardAsk({ title: tk('addon.undo.title', vars), text: tk('addon.undo.text', vars),
buttons: [{ v: 'go', label: tk('addon.undo.confirm'), primary: true }] });
if (ok !== 'go') return;
paCardBusy = id; paCardRender();
paLoadOpen(paCardName(x), true);
let d = null;
try { d = await paCardPost('revert', { id: id }); } catch (e) { paLoadClose(); paCardToast(paCardErr(e), true); }
paCardBusy = '';
if (d && d.ok && !d.restart) paCardToast(tk('addon.undo.done', vars));
await paCardAfter(d);
}

let paRestartWaiting = false;
async function paCardWaitRestart() {
if (paRestartWaiting) return;
paRestartWaiting = true;
const t0 = Date.now();
let wentAway = false;
await new Promise(r => setTimeout(r, 4000));
for (;;) {
let ok = false;
try { ok = (await fetch('/api/health', { cache: 'no-store' })).ok; } catch (e) { ok = false; }
if (!ok) wentAway = true;
if (ok && (wentAway || Date.now() - t0 > 45000)) break;
if (Date.now() - t0 > 180000) break;
paLoadSlow();
await new Promise(r => setTimeout(r, 2000));
}
paLoadStep(3);
const spin = document.getElementById('paLoadSpin');
if (spin) spin.className = 'sm-spin ok';
await new Promise(r => setTimeout(r, 600));
location.reload();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('extensioncard');

;
/* js/oldnames.js */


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

;
/* js/outlook.js */






const AB_SERVER_KIND = { jahr: 'year' };
const AB_FORMER_KIND = { woche: 'week', monat: 'month', jahr: 'year' };
function abKind(v) { return AB_FORMER_KIND[v] || v; }

function abLocale() { return sysLocale(); }

function abT(k, vars) { return tk('outlook.' + k, vars); }

function abTx(s) { return i18nT(s); } 
function abEsc(s) { return escapeHtml(s == null ? '' : String(s)); }
function abDate(iso) { return new Date(iso + 'T00:00:00'); }
function abFmt(iso, opts) { try { return abDate(iso).toLocaleDateString(abLocale(), opts); } catch (e) { return iso; } }
function abShort(iso) { return abFmt(iso, { day: 'numeric', month: 'short' }); }
function abMonthName(key) { return new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString(abLocale(), { month: 'long' }); }
function abRange(mondayIso) {
const end = addDaysToDateStr(mondayIso, 6);
const a = abDate(mondayIso), b = abDate(end);
const same = a.getMonth() === b.getMonth();
const left = same ? a.toLocaleDateString(abLocale(), { day: 'numeric' }) : a.toLocaleDateString(abLocale(), { day: 'numeric', month: 'short' });
return left + ' – ' + b.toLocaleDateString(abLocale(), { day: 'numeric', month: 'short' });
}
 

function abWeekKey(now) {
const d = new Date(now || Date.now());
if (d.getDay() === 0 && d.getHours() >= 18) d.setDate(d.getDate() + 1);
return isoDate(startOfWeek(d));
}
function abIsMonthEnd(d) { return d.getDate() === new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate(); }

function abMonthKey(now) {
const d = new Date(now || Date.now());
if (abIsMonthEnd(d) && d.getHours() >= 18) return finMonthKey(new Date(d.getFullYear(), d.getMonth() + 1, 1));
return finMonthKey(d);
}

function abDueKey(kindValue) {
const d = new Date();
if (kindValue !== 'week' && kindValue !== 'month') {

const kind = typeof paOutlookKind === 'function' ? paOutlookKind(kindValue) : null;
try { return kind ? String(kind.due(d) || '') : ''; } catch (e) { return ''; }
}
if (kindValue === 'week') {
const wd = d.getDay();
return ((wd === 0 && d.getHours() >= 18) || wd === 1 || wd === 2) ? abWeekKey(d) : '';
}
return ((abIsMonthEnd(d) && d.getHours() >= 18) || d.getDate() <= 3) ? abMonthKey(d) : '';
}
function abFinanceOk() {
try {
if (!currentUser() || isCurrentUserGuest() || childLockActive() || !isViewAllowed('finance') || !finance) return false;
if (fundsServer === true) return fundsReal().length > 0;
return true;
} catch (e) { return false; }
}
 
let abServer = null; 
let abServerMissing = false;
let abOpenKind = '';
let abTimer = null;
function abLsKey() { const u = currentUser(); return u ? 'pinn.outlook.' + u.id : ''; }
function abLocal() {
try { const o = JSON.parse(localStorage.getItem(abLsKey()) || 'null'); if (o && typeof o === 'object') return o; } catch (e) {   }
return { week: '', month: '', open: {} };
}
function abLocalWrite(o) { try { if (abLsKey()) localStorage.setItem(abLsKey(), JSON.stringify(o)); } catch (e) {   } }
function abSeen(kind, key) {
const l = abLocal();
const s = abServer && abServer.seen ? abServer.seen[AB_SERVER_KIND[kind] || kind] || '' : '';
return (l[kind] || '') >= key || s >= key;
}
async function abMarkSeen(kind, key) {
if (!key) return;
const l = abLocal();
if (!l[kind] || l[kind] < key) l[kind] = key;
l.open = l.open || {};
l.open[kind] = key;
abLocalWrite(l);
abRenderBanner();
await abPushSeen();
}

async function abPushSeen() {
if (abServerMissing || !navigator.onLine) return;
const l = abLocal();
const open = l.open || {};
for (const kind of Object.keys(open)) {
try {
const res = await apiFetch('/api/pinn/outlook/seen', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ kind: AB_SERVER_KIND[kind] || kind, key: open[kind] }) });
if (res.status === 404) { abServerMissing = true; return; }
const body = await res.json().catch(() => ({}));
if (res.ok && !body.error) {
if (body.seen) abServer = abWithFormerCounts(body);
const now = abLocal();
if (now.open) delete now.open[kind];
abLocalWrite(now);
}
} catch (e) { return; }
}
}
async function abLoadServer() {
if (abServerMissing || !navigator.onLine) return;
try {
const res = await apiFetch('/api/pinn/outlook', { cache: 'no-store' });
if (res.status === 404) { abServerMissing = true; return; }
const body = await res.json().catch(() => null);
if (res.ok && body && !body.error && body.seen) abServer = abWithFormerCounts(body);
} catch (e) {   }
}

function abWithFormerCounts(o) {
if (o && typeof o === 'object' && !Object.prototype.hasOwnProperty.call(o, 'zaehler')) {
try {
Object.defineProperty(o, 'zaehler', { configurable: true, enumerable: false, get() { return o.counts; } });
Object.defineProperty(o, 'zaehlerSeit', { configurable: true, enumerable: false, get() { return o.countsSince; } });
} catch (e) {   }
}
return o;
}
 
function abBannerItem() {
if (!currentUser() || isCurrentUserMainAdmin() || !familyRecordId) return null;
const w = abDueKey('week');
if (w && !abSeen('week', w)) return { kind: 'week', key: w };
const m = abDueKey('month');
if (m && abFinanceOk() && !abSeen('month', m)) return { kind: 'month', key: m };

const kinds = typeof paOutlookKinds === 'function' ? paOutlookKinds() : [];
for (const kind of kinds) {
const k = abDueKey(kind.kind);
if (k && !abSeen(kind.kind, k)) return { kind: kind.kind, key: k };
}
return null;
}
function abRenderBanner() {
const b = document.getElementById('abBanner');
if (!b) return;
const it = abOpenKind ? null : abBannerItem();
if (!it) {
if (!b.classList.contains('hidden')) { b.classList.add('hidden'); try { hwLayout(); } catch (e) {   } }
return;
}
let title, sub, icon;
if (it.kind === 'week') {
title = abT('bW'); sub = abT('bWS', { range: abRange(it.key) }); icon = '🗓️';
} else if (it.kind !== 'month') {
const kind = paOutlookKind(it.kind);
let txt = null;
try { txt = kind && typeof kind.banner === 'function' ? kind.banner(it.key) : null; } catch (e) { txt = null; }
if (!txt || !txt.title) { b.classList.add('hidden'); return; }
title = txt.title; sub = txt.sub || ''; icon = kind.icon || '🔭';
} else {
const prevKey = finMonthKey(new Date(Number(it.key.slice(0, 4)), Number(it.key.slice(5, 7)) - 2, 1));
title = abT('bM', { month: abMonthName(it.key) }); sub = abT('bMS', { prev: abMonthName(prevKey) }); icon = '💶';
}
b.dataset.kind = it.kind;
b.dataset.key = it.key;
b.style.setProperty('--ab', abColor(it.kind));
b.innerHTML = `<span class="ab-b-ic" aria-hidden="true">${icon}</span>
    <span class="ab-b-txt"><span class="ab-b-t">${abEsc(title)}</span><span class="ab-b-s">${abEsc(sub)}</span></span>
    <span class="hw-chev" aria-hidden="true">›</span>
    <button type="button" class="ab-b-x" data-abx="1" aria-label="${abEsc(abT('close'))}">×</button>`;
b.classList.remove('hidden');
try { hwLayout(); } catch (e) {   }
}
function abBannerOffset() {
const b = document.getElementById('abBanner');
return b && !b.classList.contains('hidden') ? b.offsetHeight + 8 : 0;
}
(function abWireBanner() {
const b = document.getElementById('abBanner');
if (!b) return;
b.addEventListener('click', (e) => {
const kind = b.dataset.kind, key = b.dataset.key;
if (!kind) return;
if (e.target.closest('[data-abx]')) { e.stopPropagation(); abMarkSeen(kind, key); return; }
abOpen(kind);
});
})();
async function abStart() {
abRenderBanner();
await abLoadServer();
await abPushSeen();
abRenderBanner();
abRenderSettings();
clearInterval(abTimer);

abTimer = setInterval(() => { if (document.visibilityState === 'visible') abRenderBanner(); }, 10 * 60 * 1000);
}
document.addEventListener('visibilitychange', () => {
if (document.visibilityState !== 'visible' || !currentUser() || !familyRecordId) return;
abRenderBanner();
abLoadServer().then(() => abPushSeen()).then(() => abRenderBanner());
});
 

function abColor(kindValue) {
if (kindValue === 'week') return 'var(--c-pine)';
if (kindValue === 'month') return '#2F7D4F';
const kind = typeof paOutlookKind === 'function' ? paOutlookKind(kindValue) : null;
return (kind && kind.color) || 'var(--c-mustard)';
}
let abPendingOpen = null; 
async function abOpen(kindValue, key) {
kindValue = abKind(kindValue);
const kind = kindValue !== 'week' && kindValue !== 'month' && typeof paOutlookKind === 'function' ? paOutlookKind(kindValue) : null;

if (kindValue !== 'week' && kindValue !== 'month' && !kind && typeof paAwaiting === 'function' && paAwaiting()) { abPendingOpen = { kind: kindValue, key: key || '' }; return; }

if (kindValue !== 'month' && !kind) kindValue = 'week';
if (!key && kind) { try { key = String(typeof kind.defaultKey === 'function' ? kind.defaultKey() : kind.due(new Date())) || ''; } catch (e) { key = ''; } }
key = key || (kindValue === 'week' ? abWeekKey() : abMonthKey());
abOpenKind = kindValue;
const ov = document.getElementById('abOverlay');
const body = document.getElementById('abBody');
if (!ov || !body) return;
ov.classList.remove('hidden');
ov.style.setProperty('--ab', abColor(kindValue));
document.getElementById('abClose').setAttribute('aria-label', abT('close'));
body.innerHTML = `<div class="ab-empty ab-load">${abEsc(abT('loading'))}</div>`;
abRenderBanner();
try {
if (kindValue === 'week') await abRenderWeek(body, key);
else if (kind) await kind.render(body, key);
else await abRenderMonth(body, key);
} catch (e) {
console.warn('Outlook', e);
body.innerHTML = `<div class="ab-empty"><span class="i">🙈</span>${abEsc(String(e && e.message || e))}</div>`;
}
const sheet = ov.querySelector('.ab-sheet');
if (sheet) sheet.scrollTop = 0;


if (kind ? key === abDueKey(kindValue) : (kindValue === 'week' || abFinanceOk())) abMarkSeen(kindValue, key);
}

function abAddonOutlook(kind) {
if (!abPendingOpen || abPendingOpen.kind !== kind) return;
const p = abPendingOpen;
abPendingOpen = null;
abOpen(p.kind, p.key);
}
function abClose() {
const ov = document.getElementById('abOverlay');
if (ov) ov.classList.add('hidden');
const body = document.getElementById('abBody');
if (body) body.innerHTML = '';
abOpenKind = '';
abRenderBanner();
}
(function abWireOverlay() {
const ov = document.getElementById('abOverlay');
if (!ov) return;
document.getElementById('abClose').addEventListener('click', abClose);
ov.addEventListener('click', (e) => { if (e.target === ov) abClose(); });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && abOpenKind) abClose(); });
ov.addEventListener('click', (e) => {

const y = e.target.closest('[data-abkey]');
if (y && !y.disabled) { abOpen(y.dataset.abart || abOpenKind, y.dataset.abkey); return; }
const a = e.target.closest('[data-abgo]');
if (!a) return;
const go = a.dataset.abgo;
abClose();
if (go === 'calendar') setView(isViewAllowed('calendar') ? 'calendar' : 'overview');
else if (go === 'tasks') setView('tasks');
else if (go.indexOf('fin') === 0) {
const kid = go.slice(4);
if (kid && typeof fundsSetActive === 'function' && fundById(kid)) fundsSetActive(kid);
setView('finance');
try { finSetTab('expenses'); } catch (err) {   }
}
});
})();
 

function abForEachFund(fn) {
const out = [];
if (!finance) return out;
if (typeof fundsServer === 'undefined' || fundsServer !== true) {
try { out.push(fn(null)); } catch (e) { console.warn('Outlook', e); }
return out;
}
const keepF = finance, keepA = expenses, keepId = activeFundId;
try {
fundsRealSorted().forEach(k => {
activeFundId = k.id;
finance = normalizeFinance(fundWorkingData(k));
try { rebuildExpenses(); } catch (e) { expenses = []; }
try { out.push(fn(k)); } catch (e) { console.warn('Outlook', e); }
});
} finally {
activeFundId = keepId; finance = keepF; expenses = keepA;
}
return out;
}
async function abEnsureFinance() {
try { if (typeof fundsServer !== 'undefined' && fundsServer === null && typeof fundsLoad === 'function') await fundsLoad(); } catch (e) {   }
try { if (!expensesLoaded) await loadExpenses(); } catch (e) {   }
}
function abAssigned(notes) {
const ms = getAssignedMembersForEvent({ description: notes || '' });
return ms;
}
function abWhoText(ms) {
if (!ms || !ms.length) return '';
if (members.length > 1 && ms.length === members.length) return abT('everyone');
return ms.map(memberLabel).join(', ');
}
function abAvas(ms) {
if (!ms || !ms.length || (members.length > 2 && ms.length === members.length)) return '';
return `<span class="ab-avas">${ms.slice(0, 3).map(m => `<span style="border-color:${memberBorderColor(m) === 'transparent' ? '#fff' : memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span>`).join('')}</span>`;
}
function abSchedOn(s, iso) {
if (!s) return false;
if (s.scheduleType === 'weekdays') {
const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][abDate(iso).getDay()];
return Array.isArray(s.weekdays) && s.weekdays.some(x => PINN_VOCAB.value('weekday', x) === wd);
}
const n = Number(s.intervalDays) || 0;
if (n < 1) return false;
if (n === 1) return true;
const start = s.createdDate;
if (!start || iso < start) return false;
return daysBetweenDateStrs(start, iso) % n === 0;
}

function abHouseholdOn(iso, todayIso) {
if (iso <= todayIso) {
return taskRecords.filter(a => a.household && a.dueDate === iso).map(a => ({ title: a.title, ms: abAssigned(a.notes), done: !!a.done }));
}
const out = [];
roomSchedules.forEach(s => {
if (!abSchedOn(s, iso)) return;
const room = rooms.find(r => r.id === s.roomId);
const cat = cleaningCategoryById(s.category);
const ms = (s.assignedMemberIds || []).map(memberById).filter(Boolean);
out.push({ title: abTx(cat ? cat.label : 'Reinigung') + ': ' + (room ? abTx(room.name) : ''), ms: s.rotate ? [] : ms, rotate: !!s.rotate && ms.length > 1, msAll: ms });
});
trashBins.forEach(b => {
if (!b.schedule || !abSchedOn(b.schedule, iso)) return;
const ms = (b.assignedMemberIds || []).map(memberById).filter(Boolean);
out.push({ title: '🗑️ ' + abT('takeOut'), ms: b.rotate ? [] : ms, rotate: !!b.rotate && ms.length > 1, msAll: ms });
});
return out;
}
function abWeatherFor(iso) {
try {
const days = (weatherDaily && Array.isArray(weatherDaily.days)) ? weatherDaily.days : [];
return days.find(d => d.date === iso) || null;
} catch (e) { return null; }
}
 
async function abRenderWeek(body, mondayIso) {
const todayIso = isoDate(new Date());
const days = [...Array(7)].map((_, i) => addDaysToDateStr(mondayIso, i));
const endIso = days[6];
const canCal = !(typeof isCalendarHiddenForGuest === 'function' && isCalendarHiddenForGuest()) && isViewAllowed('calendar');
const canTasks = isViewAllowed('tasks');
const canMeals = isViewAllowed('recipes');
const canFin = abFinanceOk();
if (canFin) await abEnsureFinance();
const guest = isCurrentUserGuest();
const evAll = canCal ? events.filter(e => e.date >= mondayIso && e.date <= endIso && isEventVisibleAsCalendarEntry(e)) : [];
const evNormal = evAll.filter(e => !e.pinnHoliday);
const evSchool = evAll.filter(e => e.pinnHoliday === 'school' || e.pinnHoliday === 'schule'); 
const evHoliday = evAll.filter(e => e.pinnHoliday === 'publicHoliday');

const holidays = [];
if (canCal) {
const seen = new Set();
events.filter(e => e.pinnHoliday === 'schoolHoliday' && e.date >= mondayIso && e.date <= endIso).forEach(e => {
if (seen.has(e.title)) return;
seen.add(e.title);
const all = events.filter(x => x.pinnHoliday === 'schoolHoliday' && x.title === e.title).map(x => x.date).sort();

let s = e.date, t = e.date;
while (all.includes(addDaysToDateStr(s, -1))) s = addDaysToDateStr(s, -1);
while (all.includes(addDaysToDateStr(t, 1))) t = addDaysToDateStr(t, 1);
holidays.push({ title: e.title, from: s, to: t });
});
}
const tasksWeek = canTasks ? taskRecords.filter(a => !a.household && a.dueDate >= mondayIso && a.dueDate <= endIso) : [];
const overdue = canTasks ? taskRecords.filter(a => !a.household && !a.done && a.dueDate && a.dueDate < todayIso && a.dueDate < mondayIso)
.sort((a, b) => a.dueDate.localeCompare(b.dueDate)) : [];
const meals = canMeals ? mealPlan.filter(p => p.date >= mondayIso && p.date <= endIso) : [];
const bdays = guest ? [] : upcomingBirthdays(400).filter(b => { const i = isoDate(b.next); return i >= mondayIso && i <= endIso; });

const bookings = [];
const deadlines = [];
if (canFin) {
const multi = typeof fundsServer !== 'undefined' && fundsServer === true && fundsReal().length > 1;
abForEachFund(k => {
finance.recurring.forEach(r => {
finRecDates(r, mondayIso, endIso).forEach(date => {
const amt = finRecurringAmountFor(r, date);
if (!amt) return;
bookings.push({ date, title: r.title || abTx(finCategory(r.category).label), amount: amt, fund: multi && k ? k.name : '' });
});
});
expenses.filter(e => e.category !== FIN_SETTLE_CATEGORY && e.date > todayIso && e.date >= mondayIso && e.date <= endIso && Number(e.amount)).forEach(e => {
bookings.push({ date: e.date, title: e.title || e.store || abTx(finCategory(e.category).label), amount: Number(e.amount), fund: multi && k ? k.name : '' });
});
vtContracts().forEach(c => {
const s = vtStatus(c, todayIso);
if (s.state === 'active' && s.kind === 'fixed' && !s.unknown && s.deadline && s.deadline <= endIso && s.deadline >= todayIso) deadlines.push({ date: s.deadline, title: c.name, kind: 'deadline' });
else if (s.state === 'active' && s.kind === 'once' && !s.unknown && s.end && s.end >= mondayIso && s.end <= endIso) deadlines.push({ date: s.end, title: c.name, kind: 'end' });
const x = c.extraReminder || {};
if (vtIsIso(x.date) && x.date >= mondayIso && x.date <= endIso && s.state !== 'ended') deadlines.push({ date: x.date, title: c.name, kind: 'reminder', text: x.text || '' });
});
});
}
const pantry = isViewAllowed('pantry') ? pantryItems.filter(p => { const d = pantryExpiryDays(p); return d !== null && d <= daysBetweenDateStrs(todayIso, endIso); })
.sort((a, b) => String(a.bestBefore).localeCompare(String(b.bestBefore))) : [];

const hh = {};
let hhCount = 0;
if (canTasks) days.forEach(d => { hh[d] = abHouseholdOn(d, todayIso); hhCount += hh[d].length; });
const kw = finIsoWeek(abDate(mondayIso));
const nTasks = tasksWeek.length + hhCount;

const chip = (n, key, ic) => n ? `<span class="ab-chip">${ic} ${abEsc(abT(key, { n })).replace(String(n), '<b>' + n + '</b>')}</span>` : '';
let html = `<div class="ab-hero">
    <div class="ab-kicker">${abEsc(abT('wKicker'))}</div>
    <div class="ab-h1">${abEsc(abT('wTitle'))}</div>
    <div class="ab-hsub">${abEsc(abT('wSub', { week: kw, range: abRange(mondayIso) }))}</div>
    <div class="ab-chips">${chip(evNormal.length, 'chipEvents', '📅')}${chip(nTasks, 'chipTasks', '✅')}${chip(meals.length, 'chipMeals', '🍽️')}${chip(bdays.length, 'chipBirthdays', '🎂')}</div>
  </div><div class="ab-wrap">`;

const wx = days.map(abWeatherFor);
if (wx.some(Boolean)) {
html += `<div class="ab-card"><div class="ab-h2">${wxIcon('part')} ${abEsc(abT('sWeather'))}</div><div class="ab-wx">${days.map((d, i) => {
      const w = wx[i];
      const wd = abFmt(d, { weekday: 'short' });
      if (!w) return `<div class="ab-wx-d"><span>${abEsc(wd)}</span><span class="i">·</span></div>`;
      return `<div class="ab-wx-d${(w.rain || 0) >= 60 ? ' rain' : ''}"><span>${abEsc(wd)}</span><span class="i">${weatherIconForCode(w.code)}</span><b>${tDeg(w.max)}</b> <span>${tDeg(w.min)}</span></div>`;
    }).join('')}</div></div>`;
}

html += await abTripCardsHtml(mondayIso, endIso);

const hl = [];
holidays.forEach(f => {
const txt = f.from < mondayIso ? abT('holidayUntil', { d: abShort(f.to) }) : abT('holidayFrom', { d: abShort(f.from) }) + (f.to > f.from ? ' · ' + abT('until', { d: abShort(f.to) }) : '');
hl.push(`<div class="ab-hl"><span class="i">🏖️</span><span>${abEsc(f.title)}<small>${abEsc(txt)}</small></span></div>`);
});
deadlines.sort((a, b) => a.date.localeCompare(b.date)).forEach(dl => {
const lab = dl.kind === 'deadline' ? abT('contractDeadline') : dl.kind === 'end' ? abT('contractEnd') : abT('contractReminder') + (dl.text ? ': ' + dl.text : '');
hl.push(`<div class="ab-hl" style="--ab-tone:#B5651D"><span class="i">📄</span><span>${abEsc(dl.title)}<small>${abEsc(lab)}</small></span><span class="when">${abEsc(abFmt(dl.date, { weekday: 'short', day: 'numeric', month: 'short' }))}</span></div>`);
});
pantry.slice(0, 6).forEach(p => {
const d = pantryExpiryDays(p);
hl.push(`<div class="ab-hl" style="--ab-tone:${d < 0 ? '#C0392B' : '#9A6A00'}"><span class="i">⏳</span><span>${abEsc(p.name)}<small>${abEsc(d < 0 ? abT('expired') : abT('bestBefore', { d: abShort(p.bestBefore) }))}</small></span><span class="when">${abEsc(abShort(p.bestBefore))}</span></div>`);
});
if (pantry.length > 6) hl.push(`<div class="ab-hl"><span class="i"></span><span class="ab-note" style="margin:0">${abEsc(abT('mMore', { n: pantry.length - 6 }))}</span></div>`);
if (!guest && isViewAllowed('family')) (paCall('pets.outlookHighlights', mondayIso, endIso) || []).forEach(x => hl.push(x)); 
if (hl.length) html += `<div class="ab-card"><div class="ab-h2">📌 ${abEsc(abT('sRemember'))}</div>${hl.join('')}</div>`;
if (overdue.length) {
html += `<div class="ab-card"><div class="ab-h2">⏰ ${abEsc(abT('sOpen'))}<small>${overdue.length}</small></div>${overdue.slice(0, 6).map(a => {
      const ms = abAssigned(a.notes);
      return `<div class="ab-hl" style="--ab-tone:#C0392B"><span class="i">☐</span><span>${abEsc(abTx(a.title))}<small>${abEsc(abWhoText(ms))}</small></span><span class="when">${abEsc(abT('dueSince', { d: abShort(a.dueDate) }))}</span></div>`;
    }).join('')}${overdue.length > 6 ? `<p class="ab-note">${abEsc(abT('mMore', { n: overdue.length - 6 }))}</p>` : ''}</div>`;
}

if (bookings.length) {
const inc = finRound(bookings.reduce((s, x) => s + Math.max(0, -x.amount), 0));
const out = finRound(bookings.reduce((s, x) => s + Math.max(0, x.amount), 0));
const bal = finRound(inc - out);
html += `<div class="ab-card" id="abWeekMoney"><div class="ab-h2">💶 ${abEsc(abT('sMoney'))}</div><div class="ab-tiles">
      <div class="ab-tile good"><small>${abEsc(abT('mPlannedIncome'))}</small><b>${abEsc(fmtEur0(inc))}</b></div>
      <div class="ab-tile"><small>${abEsc(abT('wPlannedSpending'))}</small><b>${abEsc(fmtEur0(out))}</b></div>
      <div class="ab-tile hero ${bal >= 0 ? 'good' : 'bad'}"><small>${abEsc(abT('mBalance'))}</small><b>${bal < 0 ? '−' : ''}${abEsc(fmtEur0(Math.abs(bal)))}</b></div>
    </div><div class="ab-foot" style="margin-top:8px"><button type="button" class="ab-btn ghost" data-abgo="fin:">💶 ${abEsc(abT('toFinance'))}</button></div></div>`;
}

let dayHtml = '';
let anything = false;
days.forEach(d => {
const items = [];
const hol = evHoliday.filter(e => e.date === d).map(e => e.title);
bdays.filter(b => isoDate(b.next) === d).forEach(b => items.push(`<div class="ab-it" style="--c:#D6336C"><span class="t">🎂</span><span class="n">${abEsc(b.age ? abT('birthdayAge', { name: b.n, age: b.age }) : abT('birthday', { name: b.n }))}</span></div>`));
evNormal.filter(e => e.date === d).sort(calListCompare).forEach(e => {
const c = colorForCalendarEvent(e);
const t = (e.fullDayFiller || !e.time) ? abT('allDay') : e.time;
const ms = getAssignedMembersForEvent(e);
items.push(`<div class="ab-it" style="--c:${c}"><span class="t">${abEsc(t)}</span><span class="n">${abEsc(e.title)}</span>${abAvas(ms)}</div>`);
});
evSchool.filter(e => e.date === d).forEach(e => items.push(`<div class="ab-it minor" style="--c:${colorForCalendarEvent(e)}"><span class="t">🎒</span><span class="n">${abEsc(e.title)}</span></div>`));
tasksWeek.filter(a => a.dueDate === d).forEach(a => {
const ms = abAssigned(a.notes);
const t = a.fromTime ? a.fromTime : '✅';
items.push(`<div class="ab-it" style="--c:var(--c-mustard)"><span class="t">${abEsc(t)}</span><span class="n"${a.done ? ' style="text-decoration:line-through;opacity:.6"' : ''}>${abEsc(abTx(a.title))}</span>${ms.length ? `<span class="who">${abEsc(abWhoText(ms))}</span>` : ''}</div>`);
});
(hh[d] || []).length && items.push(`<div class="ab-it minor" style="--c:#6B8E7F;flex-wrap:wrap"><span class="t">🧹</span><span class="ab-chiprow" style="flex:1 1 auto;min-width:0">${hh[d].map(x => {
      const who = x.rotate ? abT('takingTurns') : abWhoText(x.ms);
      return `<span class="ab-mini"${x.done ? ' style="text-decoration:line-through;opacity:.6"' : ''}>${abEsc(abTx(x.title))}${who ? ' · ' + abEsc(who) : ''}</span>`;
    }).join('')}</span></div>`);
meals.filter(p => p.date === d).sort((a, b) => mealTypeRank(a.mealType) - mealTypeRank(b.mealType)).forEach(p => {
const r = p.recipeId ? recipes.find(x => x.id === p.recipeId) : null;
items.push(`<div class="ab-it" style="--c:#C2703D"><span class="t">${abEsc(abT(mealTypeInfo(p.mealType).id))}</span><span class="n">${mealTypeIcon(p.mealType)} ${abEsc(r ? r.title : (p.title || '—'))}</span></div>`);
});
bookings.filter(x => x.date === d).forEach(x => {
const inc = x.amount < 0;
items.push(`<div class="ab-it minor" style="--c:${inc ? '#2F7D4F' : '#7A6F5A'}"><span class="t">💶</span><span class="n">${abEsc(x.title)}${x.fund ? ' · ' + abEsc(x.fund) : ''}</span><span class="amt"${inc ? ' style="color:#2F7D4F"' : ''}>${inc ? '+' : '−'}${abEsc(fmtEur(Math.abs(x.amount)))}</span></div>`);
});
if (items.length) anything = true;
const w = abWeatherFor(d);
const dt = abDate(d);
const rel = d === todayIso ? abT('today') : d === addDaysToDateStr(todayIso, 1) ? abT('tomorrow') : '';
dayHtml += `<div class="ab-day${d === todayIso ? ' today' : ''}">
      <div class="ab-day-h"><span class="ab-day-n">${dt.getDate()}</span>
        <span class="ab-day-wd">${abEsc(abFmt(d, { weekday: 'long' }))}<small>${abEsc(rel || abFmt(d, { month: 'long' }))}</small></span>
        ${hol.map(h => `<span class="ab-day-tag">🎉 ${abEsc(h)}</span>`).join('')}
        ${w ? `<span class="ab-day-wx">${weatherIconForCode(w.code)} ${tDeg(w.max)}</span>` : ''}
      </div>
      ${items.length ? `<div class="ab-items">${items.join('')}</div>` : `<div class="ab-free">${abEsc(abT('nothingPlanned'))}</div>`}
    </div>`;
});
html += `<div class="ab-card"><div class="ab-h2">📆 ${abEsc(abT('sDays'))}</div>${anything ? dayHtml : `<div class="ab-empty"><span class="i">🌿</span>${abEsc(abT('weekEmpty'))}</div>`}</div>`;

html += `<div class="ab-card" id="abReview"><div class="ab-h2">↩️ ${abEsc(abT('sReview'))}</div><div class="ab-tiles" id="abReviewTiles"></div><p class="ab-note" id="abReviewNote"></p></div>`;
html += `<div class="ab-foot">${canCal ? `<button type="button" class="ab-btn ghost" data-abgo="calendar">📅 ${abEsc(abT('toCalendar'))}</button>` : ''}${canTasks ? `<button type="button" class="ab-btn ghost" data-abgo="tasks">✅ ${abEsc(abT('toTasks'))}</button>` : ''}</div>`;
html += '</div>';
body.innerHTML = html;
abFillWeekReview(mondayIso, { canCal, canMeals, canFin, canTasks });
}
async function abFillWeekReview(mondayIso, can) {
const tiles = document.getElementById('abReviewTiles');
if (!tiles) return;
const from = addDaysToDateStr(mondayIso, -7), to = addDaysToDateStr(mondayIso, -1);
const out = [];
if (can.canCal) {
const n = events.filter(e => !e.pinnHoliday && e.date >= from && e.date <= to && isEventVisibleAsCalendarEntry(e) && !e.fullDayFiller).length;
out.push(`<div class="ab-tile"><small>📅 ${abEsc(abT('rEvents'))}</small><b>${n}</b></div>`);
}
if (can.canMeals) {
const ms = mealPlan.filter(p => p.date >= from && p.date <= to);
const cooked = ms.filter(p => p.cooked).length;
out.push(`<div class="ab-tile"><small>🍽️ ${abEsc(abT(cooked ? 'rCooked' : 'rPlanned'))}</small><b>${cooked || ms.length}</b></div>`);
}
if (can.canFin) {

let spent = 0, income = 0;
abForEachFund(() => finEntriesInRange(from, to).forEach(e => { const a = Number(e.amount) || 0; if (a > 0) spent += a; else income -= a; }));
if (spent > 0) out.push(`<div class="ab-tile"><small>💶 ${abEsc(abT('rSpent'))}</small><b>${abEsc(fmtEur0(spent))}</b></div>`);
if (income > 0) out.push(`<div class="ab-tile good"><small>💶 ${abEsc(abT('mIncome'))}</small><b>${abEsc(fmtEur0(income))}</b></div>`);
}
tiles.innerHTML = out.join('');

if (!can.canTasks || (!roomSchedules.length && !trashBins.length) || isCurrentUserGuest() || !navigator.onLine) {
if (!out.length) document.getElementById('abReviewNote').textContent = abT('rEmpty');
return;
}
try {
const res = await apiFetch('/api/pinn/tasks/statistics?days=7', { cache: 'no-store' });
const b = await res.json().catch(() => ({}));
if (!res.ok || b.error || !b.members) throw new Error('-');
if (b.days != null && Number(b.days) !== 7) throw new Error('-');
const per = b.members || {};
let sum = 0, top = null, topN = 0;
Object.keys(per).forEach(id => {
const n = Number(per[id] && per[id].done) || 0;
sum += n;
if (n > topN) { topN = n; top = memberById(id); }
});
const t = document.getElementById('abReviewTiles');
if (!t) return;
t.insertAdjacentHTML('beforeend', `<div class="ab-tile"><small>🧹 ${abEsc(abT('rChores'))}</small><b>${sum}</b></div>`);
const note = document.getElementById('abReviewNote');
if (note && top && members.length > 1) note.textContent = abT('rTop', { name: memberLabelRaw(top) });
} catch (e) {
const t = document.getElementById('abReviewTiles');
if (t && !t.children.length) document.getElementById('abReviewNote').textContent = abT('rEmpty');
}
}
 
function abMonthOffset(key) {
const now = new Date();
return (Number(key.slice(0, 4)) * 12 + Number(key.slice(5, 7)) - 1) - (now.getFullYear() * 12 + now.getMonth());
}
function abRecIn(range) {
const list = [];
finance.recurring.forEach(r => {
finRecDates(r, range.startIso, range.endIso).forEach(date => {
const amount = finRecurringAmountFor(r, date);
if (amount) list.push({ r, date, amount });
});
});
return list.sort((a, b) => a.date.localeCompare(b.date) || b.amount - a.amount);
}
function abSumRec(list) {
let inc = 0, fix = 0, save = 0;
list.forEach(x => {
if (x.amount < 0) inc += -x.amount;
else if (x.r.category === FIN_SAVINGS_CATEGORY) save += x.amount;
else fix += x.amount;
});
return { inc: finRound(inc), fix: finRound(fix), save: finRound(save) };
}
async function abRenderMonth(body, key) {
const nextName = abMonthName(key);
const prevKey = finMonthKey(new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 2, 1));
const prevName = abMonthName(prevKey);
const head = `<div class="ab-hero">
    <div class="ab-kicker">${abEsc(abT('mKicker'))}</div>
    <div class="ab-h1">${abEsc(abT('mTitle', { month: nextName.charAt(0).toUpperCase() + nextName.slice(1) }))}</div>
    <div class="ab-hsub">${abEsc(new Date(Number(key.slice(0, 4)), Number(key.slice(5, 7)) - 1, 1).toLocaleDateString(abLocale(), { month: 'long', year: 'numeric' }))}</div>
    <div class="ab-chips" id="abMonthChips"></div>
  </div>`;
if (!abFinanceOk()) { body.innerHTML = head + `<div class="ab-wrap"><div class="ab-card ab-empty"><span class="i">🔒</span>${abEsc(abT('mNoAccess'))}</div></div>`; return; }
await abEnsureFinance();
const off = abMonthOffset(key);
const range = finPeriodRange('month', off);
const prev = finPeriodRange('month', off - 1);
const todayIso = finTodayIso();
const multi = typeof fundsServer !== 'undefined' && fundsServer === true && fundsReal().length > 1;
let totIn = 0, totFix = 0, totSave = 0;
const blocks = abForEachFund(k => {

const ps = finStats(prev);
const pb = finBudgetInfo('month', prev);
const savedPrev = (ps.byCat.find(c => c.cat.id === FIN_SAVINGS_CATEGORY) || {}).total || 0;
const spentPrev = finRound(ps.total - savedPrev);
const top = ps.byCat.filter(c => c.cat.id !== FIN_SAVINGS_CATEGORY).slice(0, 3);
const topMax = Math.max(1, ...top.map(c => c.total));

const rec = abRecIn(range);
const sum = abSumRec(rec);
const prevSum = abSumRec(abRecIn(prev));
const bi = finBudgetInfo('month', range);
const freeAmt = finRound(bi.income + bi.adjust - sum.fix - sum.save);
totIn += sum.inc; totFix += sum.fix; totSave += sum.save;
const rare = rec.filter(x => x.amount > 0 && ['quarterly', 'yearly'].includes(finRecInterval(x.r)));
const fr = [];
vtContracts().forEach(c => {
const s = vtStatus(c, todayIso);
if (s.state === 'active' && s.kind === 'fixed' && !s.unknown && s.deadline >= range.startIso && s.deadline <= range.endIso) fr.push({ date: s.deadline, c, kind: 'deadline' });
else if (s.state === 'active' && s.kind === 'once' && !s.unknown && s.end >= range.startIso && s.end <= range.endIso) fr.push({ date: s.end, c, kind: 'end' });
});
fr.sort((a, b) => a.date.localeCompare(b.date));
let h = '';
if (multi && k) h += `<div class="ab-fund"><i style="background:${abEsc(k.color || 'var(--c-pine)')}"></i>${abEsc((k.icon ? k.icon + ' ' : '') + (k.name || ''))}</div>`;

const hasPrev = ps.total || ps.income;
h += `<div class="ab-card"><div class="ab-h2">↩️ ${abEsc(abT('mReview', { month: prevName }))}</div>`;
if (hasPrev) {
const rest = pb.budget != null ? finRound(pb.budget - spentPrev - savedPrev) : null;
h += `<div class="ab-tiles">
        <div class="ab-tile"><small>${abEsc(abT('mIncome'))}</small><b>${abEsc(fmtEur0(ps.income))}</b></div>
        <div class="ab-tile"><small>${abEsc(abT('mSpending'))}</small><b>${abEsc(fmtEur0(spentPrev))}</b></div>
        <div class="ab-tile ${ps.balance >= 0 ? 'good' : 'bad'}"><small>${abEsc(abT('mBalance'))}</small><b>${ps.balance >= 0 ? '+' : '−'}${abEsc(fmtEur0(Math.abs(ps.balance)))}</b></div>
        ${rest != null ? `<div class="ab-tile ${rest >= 0 ? 'good' : 'bad'}"><small>${abEsc(abT(rest >= 0 ? 'mBudget' : 'mOverBudget'))}</small><b>${abEsc(fmtEur0(Math.abs(rest)))}</b></div>`
          : `<div class="ab-tile"><small>🐷 ${abEsc(abT('mSaved'))}</small><b>${abEsc(fmtEur0(savedPrev))}</b></div>`}
      </div>`;
if (top.length) h += `<div style="margin-top:10px">${top.map(c => `<div class="ab-row" style="flex-wrap:wrap"><span class="n">${abEsc((c.cat.icon ? c.cat.icon + ' ' : '') + abTx(c.cat.label))}</span><span class="a">${abEsc(fmtEur0(c.total))}</span>
        <div class="ab-bar" style="flex-basis:100%"><span style="width:${Math.round(c.total / topMax * 100)}%;background:${abEsc(c.cat.color || 'var(--c-pine)')}"></span></div></div>`).join('')}</div>`;
if (savedPrev && rest != null) h += `<p class="ab-note">🐷 ${abEsc(fmtEur0(savedPrev))} ${abEsc(abT('mSaved'))}</p>`;
} else {
h += `<p class="ab-note">${abEsc(abT('rEmpty'))}</p>`;
}
h += '</div>';

h += `<div class="ab-card"><div class="ab-h2">🔭 ${abEsc(abT('mAhead', { month: nextName }))}</div>`;
if (!rec.length && !fr.length) {
h += `<p class="ab-note">${abEsc(abT('mEmpty'))}</p>`;
} else {
h += `<div class="ab-tiles">
        <div class="ab-tile good"><small>${abEsc(abT('mPlannedIncome'))}</small><b>${abEsc(fmtEur0(Math.max(sum.inc, bi.income)))}</b></div>
        <div class="ab-tile"><small>${abEsc(abT('mFixedCosts'))}</small><b>${abEsc(fmtEur0(sum.fix))}</b></div>
        <div class="ab-tile"><small>${abEsc(abT('mSavingsPlans'))}</small><b>${abEsc(fmtEur0(sum.save))}</b></div>
        <div class="ab-tile hero ${freeAmt >= 0 ? 'good' : 'bad'}"><small>${abEsc(abT('mLeftOver'))}</small><b>${freeAmt < 0 ? '−' : ''}${abEsc(fmtEur0(Math.abs(freeAmt)))}</b></div>
      </div><p class="ab-note">${abEsc(abT('mLeftOverHint'))}</p>`;
const diff = finRound(sum.fix - prevSum.fix);
if (Math.abs(diff) >= 1 && prevSum.fix) h += `<p class="ab-note${diff > 0 ? ' warn' : ''}">${diff > 0 ? '📈' : '📉'} ${abEsc(abT(diff > 0 ? 'mHigher' : 'mLower', { d: fmtEur0(Math.abs(diff)), prev: prevName }))}</p>`;
if (rare.length) {
h += `<div class="ab-h2" style="margin-top:12px">⚠️ ${abEsc(abT('mRare'))}</div>${rare.map(x => `<div class="ab-row"><span class="d">${abEsc(abFmt(x.date, { day: 'numeric', month: 'short' }))}</span><span class="n">${abEsc(x.r.title || abTx(finCategory(x.r.category).label))}</span><span class="a">${abEsc(fmtEur(x.amount))}</span></div>`).join('')}`;
}
if (fr.length) {
h += `<div class="ab-h2" style="margin-top:12px">📄 ${abEsc(abT('mDeadlines'))}</div>${fr.map(x => `<div class="ab-row"><span class="d">${abEsc(abFmt(x.date, { day: 'numeric', month: 'short' }))}</span><span class="n">${abEsc(x.c.name)}</span><span class="a" style="font-weight:400;font-size:11.5px">${abEsc(x.kind === 'deadline' ? abT('contractDeadline') : abT('contractEnd'))}</span></div>`).join('')}`;
}
if (rec.length) {
const show = rec.slice(0, 12);
h += `<div class="ab-h2" style="margin-top:12px">🗓️ ${abEsc(abT('mPlanned'))}<small>${rec.length}</small></div>${show.map(x => {
          const inc = x.amount < 0;
          const cat = finCategory(x.r.category);
          return `<div class="ab-row"><span class="d">${abEsc(abFmt(x.date, { day: 'numeric', month: 'short' }))}</span><span class="n">${abEsc((cat.icon ? cat.icon + ' ' : '') + (x.r.title || abTx(cat.label)))}</span><span class="a${inc ? ' in' : ''}">${inc ? '+' : '−'}${abEsc(fmtEur(Math.abs(x.amount)))}</span></div>`;
        }).join('')}${rec.length > show.length ? `<p class="ab-note">${abEsc(abT('mMore', { n: rec.length - show.length }))}</p>` : ''}`;
}
}
h += `<div class="ab-foot" style="margin-top:8px"><button type="button" class="ab-btn ghost" data-abgo="fin:${abEsc(k ? k.id : '')}">💶 ${abEsc(abT('toFinance'))}</button></div></div>`;
return h;
});
body.innerHTML = head + `<div class="ab-wrap">${blocks.join('') || `<div class="ab-card ab-empty"><span class="i">💶</span>${abEsc(abT('mEmpty'))}</div>`}</div>`;
const chips = document.getElementById('abMonthChips');
if (chips) chips.innerHTML = [
totIn ? `<span class="ab-chip">⬆️ <b>${abEsc(fmtEur0(totIn))}</b></span>` : '',
totFix ? `<span class="ab-chip">⬇️ <b>${abEsc(fmtEur0(totFix))}</b></span>` : '',
totSave ? `<span class="ab-chip">🐷 <b>${abEsc(fmtEur0(totSave))}</b></span>` : '',
].join('');
}
 
function abRenderSettings() {
const acc = document.getElementById('settingsOutlookAccordion');
if (!acc) return;
const fin = abFinanceOk();
document.getElementById('abSetMonthBtn').classList.toggle('hidden', !fin);
document.getElementById('abSetPushMonthRow').classList.toggle('hidden', !fin);
const pw = document.getElementById('abSetPushWeek'), pm = document.getElementById('abSetPushMonth'), py = document.getElementById('abSetPushYear');
const push = (abServer && abServer.push) || { week: true, month: true, year: true };
pw.checked = push.week !== false;
pm.checked = push.month !== false;
py.checked = push.year !== false;
pw.disabled = pm.disabled = py.disabled = abServerMissing;
document.getElementById('abSetPushRows').classList.toggle('opacity-50', abServerMissing);
}
async function abSavePush() {
const st = document.getElementById('abSetStatus');
const body = { week: document.getElementById('abSetPushWeek').checked, month: document.getElementById('abSetPushMonth').checked, year: document.getElementById('abSetPushYear').checked };
try {
const res = await apiFetch('/api/pinn/outlook/push', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
const r = await res.json().catch(() => ({}));
if (!res.ok || r.error) throw new Error(r.error || ('HTTP ' + res.status));
abServer = abWithFormerCounts(r);
st.textContent = tk('common.saved');
} catch (e) {
st.textContent = tk('common.saveFailed');
abRenderSettings();
}
setTimeout(() => { if (st) st.textContent = ''; }, 2500);
}
(function abWireSettings() {
const acc = document.getElementById('settingsOutlookAccordion');
if (!acc) return;
document.getElementById('abSetWeekBtn').addEventListener('click', () => abOpen('week'));
document.getElementById('abSetMonthBtn').addEventListener('click', () => abOpen('month'));
document.getElementById('abSetYearBtn').addEventListener('click', () => abOpen('year'));
document.getElementById('abSetPushWeek').addEventListener('change', abSavePush);
document.getElementById('abSetPushMonth').addEventListener('change', abSavePush);
document.getElementById('abSetPushYear').addEventListener('change', abSavePush);
acc.addEventListener('toggle', () => { if (acc.open) { abRenderSettings(); abLoadServer().then(abRenderSettings); } });
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('outlook');
bootApp();

;
/* js/pullrefresh.js */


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
if (view === 'documents' || addonPage) add(() => loadDocuments(true));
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
