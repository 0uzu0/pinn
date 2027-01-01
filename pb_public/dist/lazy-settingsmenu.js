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

let setmRefreshHold = 0; 
function setmRefresh() {
setmDrawnOnce = true;
if (setmRefreshHold > 0) return;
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
