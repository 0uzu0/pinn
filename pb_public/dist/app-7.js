/* js/resume.js */


const SS_RESUME = 'pinn.resume'; 
const RESUME_MAX_AGE_MS = 12 * 60 * 60 * 1000; 
const RESUME_SCROLL_DELAY_MS = 700; 





const RESUME_URL_TARGETS = ['page', 'sos', 'wayHome', 'notices', 'list', 'fund', 'contract', 'document',
'family', 'system', 'stars', 'google', 'packingList', 'whereAreYou', 'health', 'gesundheit', 'birthday', 'pet', 'trip',
'weather', 'outlook', 'expense', 'vehicle', 'member', 'task', 'event', 'recipe', 'meals', 'pantry', 'lists',
'shopping', 'account', 'loan', 'poll', 'leihe', 'abstimmung'];
function resumeOnDashboard() {
try { return isDashboardDevice(); } catch (e) { return false; }
}
function resumeStore() {
try { return resumeOnDashboard() ? localStorage : sessionStorage; } catch (e) { return null; }
}
function resumeParse(store) {
try {
const all = JSON.parse((store && store.getItem(SS_RESUME)) || '{}');
return (all && typeof all === 'object' && !Array.isArray(all)) ? all : {};
} catch (e) { return {}; }
}
function resumeReadAll() {
const all = resumeParse(resumeStore());

if (resumeOnDashboard()) {
let old = {};
try { old = resumeParse(sessionStorage); } catch (e) { old = {}; }
Object.keys(old).forEach(id => {
if (old[id] && (!all[id] || Number(old[id].t) > Number(all[id].t))) all[id] = old[id];
});
}
return all;
}
function resumeWriteAll(all) {
const now = Date.now();
Object.keys(all).forEach(id => { if (!all[id] || !(now - Number(all[id].t) < RESUME_MAX_AGE_MS)) delete all[id]; });
const store = resumeStore();
try {
if (!store) return;
if (Object.keys(all).length) store.setItem(SS_RESUME, JSON.stringify(all));
else store.removeItem(SS_RESUME);
} catch (e) {   }
if (resumeOnDashboard()) { try { sessionStorage.removeItem(SS_RESUME); } catch (e) {   } }
}
function resumeUserId() {
try { const u = currentUser(); return u && u.id ? String(u.id) : ''; } catch (e) { return ''; }
}

function resumeApplies() {
try {
if (!resumeUserId() || isCurrentUserMainAdmin()) return false;
if (isDashboardKidSession() || kidsOnlyActive()) return false;
return true;
} catch (e) { return false; }
}

function resumeRecipeScroll(detail) {
let depth = 0;
for (let el = detail; el && el !== document.documentElement; el = el.parentElement, depth++) {
if (el.scrollTop > 0) return { at: depth, top: Math.round(el.scrollTop) };
}
const y = Math.round(window.scrollY || 0);
return y > 0 ? { at: -1, top: y } : null;
}
function resumeApplyRecipeScroll(detail, pos) {
if (!pos || !(pos.top > 0)) return;
if (pos.at === -1) { window.scrollTo(0, pos.top); return; }
let el = detail;
for (let i = 0; i < pos.at && el; i++) el = el.parentElement;
if (el) el.scrollTop = pos.top;
}

function resumeSnapshot() {
if (typeof currentView !== 'string' || !currentView) return null;
const s = { t: Date.now(), view: currentView };
try { s.mobileTab = mobileOverviewTab; } catch (e) {   }
try {
const detail = document.getElementById('recipeDetailView');
const open = detail && !detail.classList.contains('hidden') && recipeDetailCurrent &&
(currentView === 'recipes' || currentView === 'overview');
if (open) {
s.recipe = { id: recipeDetailCurrent.id || '', pub: recipeDetailCurrent.pub || '', servings: recipeDetailCurrentServings };
const pos = resumeRecipeScroll(detail);
if (pos) s.recipe.scroll = pos;
}
} catch (e) {   }
try {
if (currentView === 'lists') s.lists = { tab: listsTab, detail: listsDetailId || '', shop: currentShoppingListId || '' };
} catch (e) {   }

try { if (typeof paViewInfo === 'function' && paViewInfo(currentView)) { const x = paCall('resume.' + currentView); if (x && typeof x === 'object') s.addon = x; } } catch (e) {   }
return s;
}

function resumeRemember() {
if (!resumeApplies()) return;
const snap = resumeSnapshot();
if (!snap) return;
const all = resumeReadAll();
all[resumeUserId()] = snap;
resumeWriteAll(all);
}

function resumeForget() {
const id = resumeUserId();
if (id) {
const all = resumeReadAll();
if (id in all) { delete all[id]; resumeWriteAll(all); }
}

if (!resumeOnDashboard()) { try { localStorage.removeItem(SS_RESUME); } catch (e) {   } }
}

function resumeUrlHasTarget() {
try {
const q = PinnRoute.query();
const own = typeof paLinkParams === 'function' ? paLinkParams() : []; 
return RESUME_URL_TARGETS.concat(own).some(k => q.get(k));
} catch (e) { return false; }
}
async function resumeOpenRecipe(rec) {
let opened = false;
if (rec.pub) {
if (!publicRecipes.some(p => p.id === rec.pub)) { try { await loadPublicRecipes(false); } catch (e) {   } }
const entry = publicRecipes.find(p => p.id === rec.pub);
if (entry && (currentView === 'recipes' || currentView === 'overview')) { openRecipeDetailPage(null, entry); opened = true; }
} else if (rec.id && recipes.some(r => r.id === rec.id)) {
openRecipeDetailPage(rec.id);
opened = true;
}
if (!opened) return;
const n = Math.round(Number(rec.servings));
if (n >= 1 && n <= 99 && typeof recipeDetailSetServings === 'function') recipeDetailSetServings(n);
if (!rec.scroll) return;

let userMoved = false;
const stop = () => { userMoved = true; };
const evts = ['touchstart', 'wheel', 'mousedown', 'keydown'];
evts.forEach(t => window.addEventListener(t, stop, { passive: true, capture: true }));
setTimeout(() => {
evts.forEach(t => window.removeEventListener(t, stop, { capture: true }));
const detail = document.getElementById('recipeDetailView');
if (userMoved || !detail || detail.classList.contains('hidden')) return;
resumeApplyRecipeScroll(detail, rec.scroll);
}, RESUME_SCROLL_DELAY_MS);
}

function resumeRestore() {
if (!resumeApplies() || resumeUrlHasTarget()) return false;
const s = resumeReadAll()[resumeUserId()];
if (!s || typeof s.view !== 'string' || !(Date.now() - Number(s.t) < RESUME_MAX_AGE_MS)) return false;
let view = viewNew(s.view); 
try {
if (!ALL_MENU_TABS.some(t => t.id === view) && !['account', 'settings', 'household'].includes(view)) return false;
if (typeof paRememberResume === 'function') paRememberResume(view); 
if (!isViewAllowed(view)) return false;
} catch (e) { return false; }

const mobileTab = ({ kalender: 'calendar', rezepte: 'recipes', aufgaben: 'tasks' })[s.mobileTab] || s.mobileTab; 
try { if (['calendar', 'recipes', 'tasks'].includes(mobileTab)) mobileOverviewTab = mobileTab; } catch (e) {   }
try {
if (view === 'lists' && s.lists) {
const tab = PINN_VOCAB.value('listType', String(s.lists.tab || '')); 
if (lsTypes().some(t => t.id === tab)) listsTab = tab;

else if (/^[a-z]{2,20}$/.test(tab)) lsPendingTab = tab;
listsDetailId = s.lists.detail && lsGetList(s.lists.detail) ? s.lists.detail : null;
currentShoppingListId = s.lists.shop && getShoppingList(s.lists.shop) ? s.lists.shop : null;
}
} catch (e) {   }


const oldHouse = view === 'home' && typeof s.houseTab === 'string' ? { tab: s.houseTab } : null;
resumeAddonState = { view, data: s.addon || (view === 'vehicles' ? s.vehicles : null) || oldHouse || null };
const changed = view !== 'overview';
if (changed) setView(view);
else { try { applyMobileOverviewTab(); } catch (e) {   } }
if (s.recipe && (view === 'recipes' || view === 'overview')) {
resumeOpenRecipe(s.recipe).catch(() => {   });
return true;
}
return changed;
}

let resumeAddonState = null;
function resumeTake(view) {
view = viewNew(view); 
const st = resumeAddonState;
if (!st || st.view !== view) return null;
resumeAddonState = null;
return st.data && typeof st.data === 'object' ? st.data : null;
}

function resumeStart() {
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') resumeRemember(); });
window.addEventListener('pagehide', resumeRemember);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('resume');

;
/* js/appstart.js */






function openPageFromUrl() {
try {
const target = PinnRoute.view();
if (!target) return;
const legacy = !PinnRoute.get('view'); 
PinnRoute.clear(['view', 'page']);
if (legacy && ['lists', 'finance', 'tasks'].indexOf(target) < 0) return;
setView(target); 
} catch (e) {   }
}



var bootErrBox = null;
var bootRetryBusy = false;
var bootRetryTimer = null;
function bootStatusCardRemove() {
if (bootErrBox) { bootErrBox.remove(); bootErrBox = null; }
if (typeof window.pinnBootSplashSync === 'function') window.pinnBootSplashSync();
}
function bootStatusCardShow(text, canRetry, onRetry) {
hideDashboardScreen();
if (!bootErrBox || !bootErrBox.isConnected) {
bootErrBox = document.createElement('div');
bootErrBox.id = 'pinnBootErrorCard';
bootErrBox.className = 'fixed inset-0 z-[99990] bg-paper text-ink';
bootErrBox.style.cssText = 'position:fixed;inset:0;z-index:99990;background:var(--c-paper,#FFFBFB);color:var(--c-ink,#25231F);display:flex;align-items:center;justify-content:center;padding:24px';
bootErrBox.innerHTML =
'<div class="bg-white" style="max-width:380px;width:100%;border-radius:20px;padding:26px 24px;text-align:center;color:#25231F;box-shadow:0 12px 36px -16px rgba(0,0,0,.2);border:1px solid rgba(128,128,128,.22)">' +
'<div style="font-size:28px;margin-bottom:8px">pinn.</div>' +
'<p data-boot="msg" style="font-size:14px;line-height:1.6;opacity:.82;margin:0 0 18px;word-break:break-word"></p>' +
'<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
'<button type="button" data-boot="retry" style="display:none;padding:10px 20px;border-radius:10px;border:0;background:var(--c-pine,#00374A);color:#fff;font-size:14px;font-weight:600;cursor:pointer"></button>' +
'<button type="button" data-boot="reload" style="padding:10px 18px;border-radius:10px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font-size:14px;cursor:pointer"></button>' +
'</div>' +
'</div>';
bootErrBox.querySelector('[data-boot="reload"]').textContent = tk('common.reload');
bootErrBox.querySelector('[data-boot="reload"]').addEventListener('click', function () { location.href = location.pathname + '?_r=' + Date.now(); });
document.body.appendChild(bootErrBox);
}
if (typeof window.pinnBootSplashRemove === 'function') window.pinnBootSplashRemove();
var msgEl = bootErrBox.querySelector('[data-boot="msg"]');
var retryBtn = bootErrBox.querySelector('[data-boot="retry"]');
if (msgEl) msgEl.textContent = text || '';
if (retryBtn) {
var freshBtn = retryBtn.cloneNode(false);
retryBtn.parentNode.replaceChild(freshBtn, retryBtn);
freshBtn.textContent = tk('common.retry');
freshBtn.style.display = canRetry ? '' : 'none';
freshBtn.addEventListener('click', function () { if (typeof onRetry === 'function') onRetry(); });
}
if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
}




function withBootDeadline(promise, ms, label) {
let timer = null;
return Promise.race([
Promise.resolve(promise),
new Promise((_, reject) => { timer = setTimeout(() => reject(new Error((label || 'boot') + ' timeout')), ms); })
]).finally(() => { if (timer) clearTimeout(timer); });
}
async function bootLoadFamilyWithRetry() {
if (bootRetryTimer) { clearTimeout(bootRetryTimer); bootRetryTimer = null; }
var delays = [3000, 6000, 12000, 20000];
var attempt = 0;
while (true) {
try {
await withBootDeadline(loadFamilyData(), 30000, 'family data');
bootStatusCardRemove();
return true;
} catch (err) {
console.warn('Could not load the family data (attempt ' + (attempt + 1) + ')', err);
attempt++;
var note = tk('app.serverConnectFailed', { url: PB_URL }) + (attempt <= delays.length ? ' (' + tk('common.loading') + ')' : '');
bootStatusCardShow(note, true, function () { bootLoadFamilyWithRetry(); });
if (attempt > delays.length) return false;
await new Promise(function (resolve) { bootRetryTimer = setTimeout(resolve, delays[attempt - 1]); });
bootRetryTimer = null;
}
}
}
async function bootApp() {
try {
if (window.PinnPerf) PinnPerf.mark('boot:start');
registerOfflineWorker(); 
await ensureAuthenticated();
if (isCurrentUserMainAdmin()) {
showMainAdminScreen(); 
if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
return;
}
if (!currentUser() || !currentUser().family) {
bootStatusCardShow(tk('app.profileDoesntBelongAny'), true, function () { pb.authStore.clear(); location.reload(); });
return;
}
if (!(await bootLoadFamilyWithRetry())) return;
if (window.PinnPerf) PinnPerf.measure('boot:family', 'boot:start');
await bootAppReady();
} catch (err) {
console.error('bootApp failed', err);
bootStatusCardShow(tk('app.serverConnectFailed', { url: PB_URL }), true, function () { location.reload(); });
}
}
async function bootAppReady() {
try { await withBootDeadline(enforceDashboardPin(), 12000, 'dashboard PIN'); } catch (e) { console.warn('Dashboard PIN check skipped', e); }
try { await withBootDeadline(loadFamilyProfiles(), 15000, 'family profiles'); } catch (e) { console.warn('Profiles load timed out', e); }

const dashSession = isDashboardSession();
const guest = isCurrentUserGuest();
pushAutoSyncEnabled = !dashSession && !isDashboardDevice() && !guest;
if (pushAutoSyncEnabled) {
syncPushSubscription({ offer: true }).then(() => { if (!pushConfig) loadPushConfig().catch(() => {   }); });

timeSync().catch(() => {   });
}
applyRoleRestrictions();
applyDashboardChrome();
['.mode-btn[data-mode="week"]', '.recipe-input-mode-btn[data-mode="freetext"]', '.display-mode-btn[data-display="name"]'].forEach(function (sel) {
var el = document.querySelector(sel);
if (el) el.classList.add('active');
});
renderLastName();
renderMemberChips();
document.body.classList.toggle('mobile-mode', isMobile());
lastKnownPortrait = isPortraitOrientation(); 
var calBody = document.getElementById('calendarBody');
if (calBody) attachSwipeNavigation(calBody);
checkForAppUpdate(false); 
setView('overview');
if (window.PinnPerf) PinnPerf.measure('boot:first-view', 'boot:start');
try { resumeRestore(); resumeStart(); } catch (e) { console.warn('Could not continue at the last page', e); } 
setTimeout(() => { try { hlpTourMaybeStart(); } catch (e) {   } }, 1800); 
openDashboardKidPageIfNeeded(); 
setTimeout(() => { try { bdayCheck(); } catch (e) {   } }, 1500); 
vtOpenFromUrl(); 
if (!guest) fundOpenFromUrl(); 
if (typeof paAppReady === 'function') paAppReady(); 
docOpenFromUrl(); 
sysOpenFromUrl(); 
errLogOpenFromUrl(); 
famOpenFromUrl(); 
sosStart(); 
googleReturnFromUrl(); 
openPageFromUrl(); 
hideDashboardScreen();
if (typeof window !== 'undefined') window.__pinnBootSettled = true;
if (window.PinnPerf) PinnPerf.measure('boot:settled', 'boot:start');
if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
if (dashSession) startDashboardIdleWatch();


try {
await syncAppleCalendarFile(true);
} catch (e) { console.warn('Calendar sync on start failed', e); }
try {
calSyncOnOpen(); 
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') calSyncOnOpen(); });
await loadTaskRecords(); 
ntStart(); 
if (!guest) loadExpenses(); 
if (!guest) docStart(); 
} catch (e) { console.warn('Background sync on start failed', e); }
PinnPoll.every(() => syncAppleCalendarFile(false), 60 * 1000); 
PinnPoll.every(() => { if (document.visibilityState === 'visible') loadTaskRecords(); }, 60 * 1000); 
PinnPoll.every(pullRemoteChanges, 60 * 1000); 
viewPoll('finance', loadExpenses, 60 * 1000); 
var refreshBtn = document.getElementById('refreshCalendarBtn');
if (refreshBtn) refreshBtn.addEventListener('click', () => triggerFullCalendarResync());

homeLoadCache(outboxFamily());
hcInvalidate();
rebuildEvents();
renderCalendar();
initWeather();
loadHome().then(() => hcLoadSchoolHolidays(false));
PinnPoll.every(() => { initWeather(); loadHome(); hcLoadSchoolHolidays(false); }, 30 * 60 * 1000); 
migrateEmbeddedRecipeImages(); 
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('appstart');

;
/* js/listpopups.js */


 
let lsListCtx = null; 
function lsTplItemCount(tpl) {
return (tpl.sections || []).reduce((s, [, arr]) => s + (arr || []).length, 0);
}
function lsTplHasPersonal(tpl) {
return (tpl.sections || []).some(([, arr]) => (arr || []).some(x => typeof x === 'string' ? x.startsWith('@') : !!(x && x.personal)));
}
function lsTplName(tpl) {
const now = new Date();
let year = now.getFullYear();
if (tpl.date === 'xmas' && now.getMonth() === 11 && now.getDate() > 26) year++;
return lsTplText(tpl.name, { year }).replace('{jahr}', year);
}
function lsTplDate(tpl) {
if (tpl.date === 'xmas') {
const now = new Date();
let y = now.getFullYear();
if (now.getMonth() === 11 && now.getDate() > 26) y++;
return `${y}-12-24`;
}
return tpl.dateValue || '';
}
function lsBirthdayTemplates() {
if (typeof upcomingBirthdays !== 'function') return [];
try {
return upcomingBirthdays(60).slice(0, 4).map(b => ({
id: 'bday:' + b.n, icon: '🎂', name: tk('lists.birthdayOf', { name: b.n }), forName: b.n, contactId: b.c || '', dateValue: lsYmd(b.next),
hint: birthdayWhenText(b.diff) + (b.age ? ' · ' + tk('lists.turnsAge', { n: b.age }) : ''), sections: [],
}));
} catch (e) { return []; }
}
function lsOpenListModal(listId) {
const l = listId ? lsGetList(listId) : null;
const type = l ? l.type : listsTab;
const t = lsType(type);
if (t.id === 'shopping') return;
lsListCtx = { mode: l ? 'edit' : 'new', type, tpl: null, listId: l ? l.id : null, icon: l ? (l.icon || t.icon) : t.icon, owner: l ? (l.memberId || '') : '', persons: [], nameAuto: !l, hidden: l && Array.isArray(l.hiddenFrom) ? l.hiddenFrom.slice() : [],
prefill: !l && type === 'pack' ? lsPackPrefill : null };
lsPackPrefill = null;
document.getElementById('lsListError').classList.add('hidden');
document.getElementById('lsListModal').classList.remove('hidden');
if (l) {
document.getElementById('lsListTitle').textContent = tk('lists.editNamed', { name: t.one });
document.getElementById('lsListSubtitle').textContent = '';
lsShowListForm(l);
} else {
document.getElementById('lsListTitle').textContent = t.newOne;
document.getElementById('lsListSubtitle').textContent = lsListCtx.prefill ? lsPrefillLabel(lsListCtx.prefill) : (t.wish ? tk('lists.chooseKind') : tk('lists.chooseTemplate'));
lsRenderTplPane();
}
}
function lsRenderTplPane() {
const ctx = lsListCtx;
const t = lsType(ctx.type);
document.getElementById('lsTplPane').classList.remove('hidden');
document.getElementById('lsFormPane').classList.add('hidden');
const tplBtn = (tpl, own) => {
const n = lsTplItemCount(tpl);
const name = t.wish ? (tpl.occasion ? tk('lists.wishOccasion', { occasion: lsTplText(tpl.occasion) }) : t.one) : lsTplName(tpl);
const small = tpl.hint || (n ? tk('lists.nEntries', { n }) : (t.wish ? tk('lists.emptySmall') : tk('lists.forCollecting')));
return `<button type="button" class="ls-tpl" data-tpl="${escapeHtml(tpl.id)}">
      <span class="ls-tpl-ic">${escapeHtml(tpl.icon || t.icon)}</span>
      <span class="ls-tpl-tx"><span>${escapeHtml(name)}</span><small>${escapeHtml(small)}</small></span>
      ${own ? `<span class="ls-tpl-del" data-deltpl="${escapeHtml(tpl.id)}" role="button" aria-label="${escapeHtml(tk('lists.deleteTpl'))}" title="${escapeHtml(tk('lists.deleteTpl'))}">×</span>` : ''}
    </button>`;
};
let html = '';
if (!t.wish) {
html += `<div class="ls-tpl-grid"><button type="button" class="ls-tpl" data-tpl="__empty"><span class="ls-tpl-ic">✏️</span><span class="ls-tpl-tx"><span>${escapeHtml(tk('lists.emptyList'))}</span><small>${escapeHtml(tk('lists.fillYourself'))}</small></span></button></div>`;
}
const own = listTemplates.filter(x => x.type === ctx.type);
if (own.length) html += `<div class="ls-tpl-head">${escapeHtml(tk('lists.ownTemplates'))}</div><div class="ls-tpl-grid">${own.map(x => tplBtn(x, true)).join('')}</div>`;
if (t.gift) {
const bdays = lsBirthdayTemplates();
if (bdays.length) html += `<div class="ls-tpl-head">${escapeHtml(tk('lists.birthdaySoon'))}</div><div class="ls-tpl-grid">${bdays.map(x => tplBtn(x, false)).join('')}</div>`;
}
const builtIn = LIST_TEMPLATES[ctx.type] || [];
const sugId = ctx.prefill ? lsPrefillTemplate(ctx.prefill) : '';
const sug = sugId ? builtIn.find(x => x.id === sugId) : null;
if (sug) html = `<div class="ls-tpl-head">${escapeHtml(tk('lists.suggestion'))}</div><div class="ls-tpl-grid">${tplBtn(sug, false)}</div>` + html;
if (builtIn.length) html += `<div class="ls-tpl-head">${escapeHtml(t.wish ? tk('lists.kind') : tk('lists.templates'))}</div><div class="ls-tpl-grid">${builtIn.map(x => tplBtn(x, false)).join('')}</div>`;
const grid = document.getElementById('lsTplGrid');
grid.innerHTML = html;
grid.querySelectorAll('[data-deltpl]').forEach(x => x.addEventListener('click', (e) => {
e.stopPropagation();
const tpl = listTemplates.find(v => v.id === x.dataset.deltpl);
if (!tpl) return;
undoBegin(tpl.name);
listTemplates = listTemplates.filter(v => v.id !== tpl.id);
persistState();
lsRenderTplPane();
}));
grid.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => {
const id = b.dataset.tpl;
let tpl = null;
if (id === '__empty') tpl = { id: '__empty', icon: t.icon, name: '', sections: [] };
else tpl = listTemplates.find(x => x.id === id) || lsBirthdayTemplates().find(x => x.id === id) || (LIST_TEMPLATES[ctx.type] || []).find(x => x.id === id);
if (!tpl) return;
ctx.tpl = tpl;
ctx.icon = tpl.icon || t.icon;
lsShowListForm(null);
}));
}
function lsShowListForm(l) {
const ctx = lsListCtx;
const t = lsType(ctx.type);
const tpl = ctx.tpl;
const isNew = ctx.mode === 'new';
document.getElementById('lsTplPane').classList.add('hidden');
document.getElementById('lsFormPane').classList.remove('hidden');
if (isNew) document.getElementById('lsListSubtitle').textContent = tpl && tpl.id !== '__empty' && !t.wish ? tk('lists.templateNamed', { name: lsTplName(tpl) }) : '';
const pf = isNew ? ctx.prefill : null;
const nameEl = document.getElementById('lsListName');
nameEl.placeholder = t.wish ? tk('lists.ph.wishName') : t.gift ? tk('lists.ph.giftName') : t.id === 'pack' ? tk('lists.ph.packName') : tk('shop.list.name');
if (l) nameEl.value = l.name || '';
else if (t.wish) nameEl.value = '';
else nameEl.value = pf && pf.title ? pf.title : (tpl && tpl.id !== '__empty' ? lsTplName(tpl) : '');

const icons = [...new Set([ctx.icon, ...(LS_ICONS[ctx.type] || [])])];
const iconsEl = document.getElementById('lsListIcons');
const drawIcons = () => {
iconsEl.innerHTML = icons.map(ic => `<button type="button" class="ls-pick emoji${ic === ctx.icon ? ' active' : ''}" data-ic="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`).join('');
iconsEl.querySelectorAll('[data-ic]').forEach(b => b.addEventListener('click', () => { ctx.icon = b.dataset.ic; drawIcons(); }));
};
drawIcons();

const ownerWrap = document.getElementById('lsListOwnerWrap');
ownerWrap.classList.toggle('hidden', !t.wish);
if (t.wish) {
if (isNew && !ctx.owner) { const me = currentMember(); ctx.owner = me ? me.id : ''; }
const ownerEl = document.getElementById('lsListOwner');
const autoName = id => {
const m = memberById(id);
if (!m) return '';
return tpl && tpl.occasion ? tk('lists.wishOccasionOf', { occasion: lsTplText(tpl.occasion), name: memberLabelRaw(m) }) : tk('lists.wishOf', { name: memberLabelRaw(m) });
};
const drawOwner = () => {
ownerEl.innerHTML = members.map(m => `<button type="button" class="ls-pick${ctx.owner === m.id ? ' active' : ''}" data-ow="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('')
|| '<span class="text-xs text-ink/40">' + escapeHtml(tk('lists.noMembers')) + '</span>';
ownerEl.querySelectorAll('[data-ow]').forEach(b => b.addEventListener('click', () => {
ctx.owner = b.dataset.ow;
if (ctx.nameAuto) nameEl.value = autoName(ctx.owner);
drawOwner();
}));
};
drawOwner();
if (isNew && ctx.owner && !nameEl.value) nameEl.value = autoName(ctx.owner);
}
nameEl.oninput = () => { ctx.nameAuto = false; };

const dateWrap = document.getElementById('lsListDateWrap');
dateWrap.classList.toggle('hidden', !t.date);
document.getElementById('lsListDateLabel').textContent = t.date || tk('lists.modal.date');
document.getElementById('lsListDate').value = l ? (l.date || '') : (tpl ? lsTplDate(tpl) : '');

const showPersons = isNew && t.members && tpl && lsTplHasPersonal(tpl) && members.length > 0;
document.getElementById('lsListPersonsWrap').classList.toggle('hidden', !showPersons);
if (showPersons) {
if (!ctx.persons.length) ctx.persons = members.filter(m => !lsIsPet(m)).map(m => m.id);
const pEl = document.getElementById('lsListPersons');
const drawP = () => {
pEl.innerHTML = members.map(m => `<button type="button" class="ls-pick${ctx.persons.includes(m.id) ? ' active' : ''}" data-pp="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
pEl.querySelectorAll('[data-pp]').forEach(b => b.addEventListener('click', () => {
const id = b.dataset.pp;
ctx.persons = ctx.persons.includes(id) ? ctx.persons.filter(x => x !== id) : [...ctx.persons, id];
drawP();
}));
};
drawP();
}
const showDays = isNew && tpl && tpl.days;
document.getElementById('lsListDaysWrap').classList.toggle('hidden', !showDays);
document.getElementById('lsListDays').value = showDays ? '7' : '';

const privWrap = document.getElementById('lsListPrivateWrap');
privWrap.classList.toggle('hidden', !!t.wish);
privWrap.classList.toggle('flex', !t.wish);
const privEl = document.getElementById('lsListPrivate');
privEl.checked = l ? !!l.privateTo : !!t.privateDefault;

const hidWrap = document.getElementById('lsListHiddenWrap');
const hidEl = document.getElementById('lsListHidden');
const drawHidden = () => {
hidWrap.classList.toggle('hidden', !t.gift || privEl.checked);
hidEl.innerHTML = members.filter(m => !lsIsPet(m)).map(m => `<button type="button" class="ls-pick${ctx.hidden.includes(m.id) ? ' active' : ''}" data-hid="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
hidEl.querySelectorAll('[data-hid]').forEach(b => b.addEventListener('click', () => {
const id = b.dataset.hid;
ctx.hidden = ctx.hidden.includes(id) ? ctx.hidden.filter(x => x !== id) : [...ctx.hidden, id];
drawHidden();
}));
};
privEl.onchange = drawHidden;
drawHidden();
document.getElementById('lsListDeleteBtn').classList.toggle('hidden', isNew);
document.getElementById('lsListBackBtn').classList.toggle('hidden', !isNew);
document.getElementById('lsListSaveBtn').textContent = isNew ? tk('common.create') : tk('common.save');
lsTripInit(l);
if (pf) lsApplyPrefill(pf);
if (isNew && !isMobile() && !t.wish && !pf) setTimeout(() => { nameEl.focus(); nameEl.select(); }, 50);
armModalSnapshot('lsListModal');
}
function lsCloseListModal() {
document.getElementById('lsListModal').classList.add('hidden');
lsListCtx = null;
}
function lsBuildItems(tpl, persons, days) {
const items = [];
const now = Date.now();
let n = 0;
(tpl.sections || []).forEach(([sec, arr]) => (arr || []).forEach(raw => {
let text = typeof raw === 'string' ? raw : (raw && raw.text) || '';
let personal = typeof raw === 'string' ? false : !!(raw && raw.personal);
if (text.startsWith('@')) { personal = true; text = text.slice(1); }
text = lsTplText(text);
if (text.includes('{t}')) text = days > 0 ? text.replace('{t}', days) : text.replace(/\s*\(\{t\}×?\)/, '').replace('{t}', '').trim();
if (!text) return;
const mk = memberId => {
const it = { id: lsId('fi'), text, done: false, createdAt: now + (n++) };
if (sec) it.section = lsTplText(sec);
if (memberId) it.memberId = memberId;
if (tpl.forName) it.forName = tpl.forName;
if (tpl.contactId) it.contactId = tpl.contactId;
if (lsListCtx && lsListCtx.type === 'gift') it.status = 'idea';
return it;
};
if (personal && persons.length) persons.forEach(pid => items.push(mk(pid)));
else items.push(mk(''));
}));
return items;
}
function lsSaveListFromModal() {
const ctx = lsListCtx;
if (!ctx) return;
const t = lsType(ctx.type);
const err = document.getElementById('lsListError');
let name = document.getElementById('lsListName').value.trim();
if (t.wish && !ctx.owner) { err.textContent = tk('lists.chooseOwner'); err.classList.remove('hidden'); return; }
if (!name) {
if (t.wish) { const m = memberById(ctx.owner); name = tk('lists.wishOf', { name: m ? memberLabelRaw(m) : '' }).trim(); }
else { err.textContent = tk('common.needName'); err.classList.remove('hidden'); return; }
}
let date = t.date ? (document.getElementById('lsListDate').value || '') : '';
const trip = lsTripData();
if (t.id === 'pack') date = trip ? (trip.dateOnly || trip.from) : '';
const tripTips = trip && !trip.dateOnly && ctx.mode === 'new' && document.getElementById('lsTripTips').checked ? (ctx.tripTips || []) : [];
const priv = !t.wish && document.getElementById('lsListPrivate').checked;
const data = { name, icon: ctx.icon || t.icon };
if (date) data.date = date;
if (t.wish) data.memberId = ctx.owner;
if (ctx.mode === 'edit') {
lsUpdateList(ctx.listId, l => {
const c = { ...l, ...data };
if (!date) delete c.date;
if (t.id === 'pack') { if (trip && !trip.dateOnly) c.trip = trip; else delete c.trip; }
if (priv) c.privateTo = lsMyUserId(); else delete c.privateTo;
if (t.gift && !priv && ctx.hidden.length) c.hiddenFrom = ctx.hidden.slice(); else delete c.hiddenFrom;
return c;
});
lsCloseListModal();
lsCommit();
try { refreshTripCalendar(); } catch (e) {   }
return;
}
const tpl = ctx.tpl || { sections: [] };
const days = Math.max(0, Math.min(99, parseInt(document.getElementById('lsListDays').value, 10) || 0));
const persons = t.members ? ctx.persons.filter(id => memberById(id)) : [];
const l = { id: lsId('fl'), type: ctx.type, ...data, createdAt: Date.now(), createdBy: lsMyUserId(), items: lsBuildItems(tpl, persons, days) };
if (tpl.forName) l.forName = tpl.forName;
if (tpl.contactId) l.contactId = tpl.contactId;
if (priv) l.privateTo = lsMyUserId();
if (t.gift && !priv && ctx.hidden.length) l.hiddenFrom = ctx.hidden.slice();
if (trip && !trip.dateOnly) l.trip = trip;
if (ctx.prefill && ctx.prefill.key) l.eventKey = String(ctx.prefill.key).slice(0, 140);
if (tripTips.length) {
const have = new Set(l.items.map(i => normalizeForGrouping(i.text || '')));
const now = Date.now();
tripTips.filter(x => !have.has(normalizeForGrouping(x))).forEach((text, i) => l.items.push({ id: lsId('fi'), text, done: false, section: tk('lists.weatherTips'), createdAt: now + 1000 + i }));
}
familyLists = [...familyLists, l];
lsCloseListModal();
persistState();
lsOpenList(l.id);
try { refreshTripCalendar(); } catch (e) {   }
}
function lsDeleteListFromModal() {
const ctx = lsListCtx;
const l = ctx && lsGetList(ctx.listId);
if (!l) return;

if (l.type === 'pack' && tripValid(l) && !confirm(tk('lists.confirmDelete', { name: l.name || lsType(l.type).one, n: l.items.length }) + '\n\n' + tk('lists.confirmDeleteTrip', { range: tripRangeText(l) }))) return;
undoBegin(l.name || lsType(l.type).one);
familyLists = familyLists.filter(x => x.id !== l.id);
lsCloseListModal();
listsDetailId = null;
lsCommit();
try { refreshTripCalendar(); } catch (e) {   }
}


var lsPackPrefill = null; 
function lsStartPackFromEvent(pf) {
if (!isViewAllowed('lists') || isCurrentUserGuest()) return;
const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
const from = iso(pf.from), until = iso(pf.until) >= from ? iso(pf.until) : from;
setView('lists');
listsTab = 'pack';
listsDetailId = null;
try { renderShoppingList(); } catch (e) {   }
lsPackPrefill = { title: String(pf.title || '').slice(0, 80), from: from, until: until, place: String(pf.place || '').slice(0, 80), kind: String(pf.kind || ''), key: String(pf.key || '') || (String(pf.title || '') + '|' + from) };
lsOpenListModal(null);
}
function lsPrefillLabel(pf) {
const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short' });
return '🗓️ ' + (pf.title || '') + (pf.from ? ' · ' + fmt(pf.from) + (pf.until && pf.until !== pf.from ? ' – ' + fmt(pf.until) : '') : '');
}
function lsPrefillTemplate(pf) {
const t = String(pf.title || '').toLowerCase();
if (PINN_VOCAB.value('listTemplate', pf.kind) === 'business') return 'business';
if (/ski|snowboard/.test(t)) return 'winter';
if (/camping|zelt/.test(t)) return 'camping';
const days = pf.from && pf.until ? daysBetweenDateStrs(pf.from, pf.until) + 1 : 0;
return days && days <= 3 ? 'citytrip' : 'summer';
}
function lsApplyPrefill(pf) {
const ctx = lsListCtx;
if (!ctx || !ctx.trip) return;
if (pf.from) { ctx.trip.from = pf.from; document.getElementById('lsTripFrom').value = pf.from; }
if (pf.until) { ctx.trip.to = pf.until; document.getElementById('lsTripTo').value = pf.until; }
ctx.nameAuto = false;
try { lsTripDays(); } catch (e) {   }
const place = document.getElementById('lsTripPlace');
if (place && pf.place && !ctx.trip.place) {
place.value = pf.place;
place.dispatchEvent(new Event('input'));
}
}
 
let lsItemCtx = null; 
function lsOpenItemModal(listId, itemId) {
const l = lsGetList(listId);
const it = l && l.items.find(i => i.id === itemId);
if (!it) return;
const t = lsType(l.type);
lsItemCtx = { listId, itemId, memberId: it.memberId || '', forMember: (t.gift && it.memberId) ? it.memberId : '', giver: (t.gift && it.giverId && memberById(it.giverId)) ? it.giverId : '', status: it.status || 'idea' };
document.getElementById('lsItemTitle').textContent = t.gift ? tk('lists.item.editGift') : t.wish ? tk('lists.item.editWish') : tk('lists.item.editTitle');
document.getElementById('lsItemText').value = it.text || '';
document.getElementById('lsItemNote').value = it.note || '';
document.getElementById('lsItemError').classList.add('hidden');
document.getElementById('lsItemSectionWrap').classList.toggle('hidden', !t.sections);
if (t.sections) {
document.getElementById('lsItemSection').value = it.section || '';
const secs = [...new Set(l.items.map(i => i.section || '').filter(Boolean))];
document.getElementById('lsItemSectionList').innerHTML = secs.map(s => `<option value="${escapeHtml(s)}"></option>`).join('');
}

const whoWrap = document.getElementById('lsItemWhoWrap');
whoWrap.classList.toggle('hidden', !t.members);
if (t.members) {
const whoEl = document.getElementById('lsItemWho');
const draw = () => {
whoEl.innerHTML = `<button type="button" class="ls-pick${!lsItemCtx.memberId ? ' active' : ''}" data-who="">${escapeHtml(tk('lists.shared'))}</button>`
+ members.map(m => `<button type="button" class="ls-pick${lsItemCtx.memberId === m.id ? ' active' : ''}" data-who="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
whoEl.querySelectorAll('[data-who]').forEach(b => b.addEventListener('click', () => { lsItemCtx.memberId = b.dataset.who; draw(); }));
};
draw();
}

const forWrap = document.getElementById('lsItemForWrap');
forWrap.classList.toggle('hidden', !t.gift);
document.getElementById('lsItemStatusWrap').classList.toggle('hidden', !t.gift);
if (t.gift) {
const forEl = document.getElementById('lsItemFor');
const nameIn = document.getElementById('lsItemForName');
nameIn.value = it.memberId ? '' : lsForName(it);
lsItemCtx.forNameWas = nameIn.value;
const drawFor = () => {
forEl.innerHTML = members.map(m => `<button type="button" class="ls-pick${lsItemCtx.forMember === m.id ? ' active' : ''}" data-for="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
forEl.querySelectorAll('[data-for]').forEach(b => b.addEventListener('click', () => {
lsItemCtx.forMember = lsItemCtx.forMember === b.dataset.for ? '' : b.dataset.for;
if (lsItemCtx.forMember) nameIn.value = '';
drawFor();
}));
};
nameIn.oninput = () => { if (nameIn.value.trim() && lsItemCtx.forMember) { lsItemCtx.forMember = ''; drawFor(); } };
drawFor();
const stEl = document.getElementById('lsItemStatus');
const drawSt = () => {
stEl.innerHTML = LS_GIFT_STATUS.map(s => `<button type="button" class="ls-pick${lsItemCtx.status === s.id ? ' active' : ''}" data-st="${s.id}">${s.icon} ${escapeHtml(s.label)}</button>`).join('');
stEl.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => { lsItemCtx.status = b.dataset.st; drawSt(); }));
};
drawSt();
}

document.getElementById('lsItemGiverWrap').classList.toggle('hidden', !t.gift);
if (t.gift) {
document.getElementById('lsItemNames').replaceChildren(...lsKnownNames().map(n => { const o = document.createElement('option'); o.value = n; return o; }));
const gvEl = document.getElementById('lsItemGiver');
const gvName = document.getElementById('lsItemGiverName');
gvName.value = lsItemCtx.giver ? '' : (it.giverName || '');
const drawGv = () => {
gvEl.innerHTML = `<button type="button" class="ls-pick${!lsItemCtx.giver && !gvName.value.trim() ? ' active' : ''}" data-gv="">${escapeHtml(tk('lists.giver.open'))}</button>`
+ members.filter(m => !lsIsPet(m)).map(m => `<button type="button" class="ls-pick${lsItemCtx.giver === m.id ? ' active' : ''}" data-gv="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
gvEl.querySelectorAll('[data-gv]').forEach(b => b.addEventListener('click', () => { lsItemCtx.giver = b.dataset.gv; gvName.value = ''; drawGv(); }));
};
gvName.oninput = () => { if (gvName.value.trim()) lsItemCtx.giver = ''; drawGv(); };
drawGv();
}
const showPL = t.gift || t.wish;
const plWrap = document.getElementById('lsItemPriceLinkWrap');
plWrap.classList.toggle('hidden', !showPL);
plWrap.classList.toggle('grid', showPL);
const p = lsPrice(it.price);
document.getElementById('lsItemPrice').value = p !== null ? numDec(String(p)) : '';
document.getElementById('lsItemLink').value = it.link || '';

const impCheck = document.getElementById('lsItemImportant');
impCheck.checked = !!it.important;
document.getElementById('lsItemImportantRow').classList.toggle('is-on', impCheck.checked);
document.getElementById('lsItemShopBtn').classList.toggle('hidden', !t.toShop);
document.getElementById('lsItemModal').classList.remove('hidden');
armModalSnapshot('lsItemModal');
}
function lsCloseItemModal() {
document.getElementById('lsItemModal').classList.add('hidden');
lsItemCtx = null;
}
function lsSaveItemFromModal() {
const ctx = lsItemCtx;
if (!ctx) return;
const l = lsGetList(ctx.listId);
if (!l) { lsCloseItemModal(); return; }
const t = lsType(l.type);
const text = document.getElementById('lsItemText').value.trim();
const err = document.getElementById('lsItemError');
if (!text) { err.textContent = tk('lists.item.needText'); err.classList.remove('hidden'); return; }
const priceRaw = document.getElementById('lsItemPrice').value.trim();
if (priceRaw && lsPrice(priceRaw) === null && (t.gift || t.wish)) { err.textContent = tk('lists.item.badPrice'); err.classList.remove('hidden'); return; }
lsUpdateItem(l.id, ctx.itemId, i => {
const c = { ...i, text };
const set = (k, v) => { if (v) c[k] = v; else delete c[k]; };
set('note', document.getElementById('lsItemNote').value.trim());
set('important', document.getElementById('lsItemImportant').checked);
if (t.sections) set('section', document.getElementById('lsItemSection').value.trim());
if (t.members) set('memberId', ctx.memberId);
if (t.gift) {

const typedFor = ctx.forMember ? '' : document.getElementById('lsItemForName').value.trim();
const forM = typedFor && typedFor !== ctx.forNameWas ? lsMemberByName(typedFor, members) : null;
set('memberId', forM ? forM.id : ctx.forMember);
const forName = forM ? '' : typedFor;
set('forName', forName);
if (forName !== ctx.forNameWas) delete c.contactId; 
c.status = ctx.status || 'idea';
const typedGiver = ctx.giver ? '' : document.getElementById('lsItemGiverName').value.trim();
const giverM = typedGiver ? lsMemberByName(typedGiver, members.filter(m => !lsIsPet(m))) : null;
set('giverId', giverM ? giverM.id : ctx.giver);
set('giverName', giverM ? '' : typedGiver);
}
if (t.gift || t.wish) {
const pr = lsPrice(priceRaw);
if (pr !== null) c.price = pr; else delete c.price;
set('link', document.getElementById('lsItemLink').value.trim());
}
return c;
});
lsCloseItemModal();
lsCommit();
}
function lsDeleteItemFromModal() {
const ctx = lsItemCtx;
const l = ctx && lsGetList(ctx.listId);
const it = l && l.items.find(i => i.id === ctx.itemId);
if (!it) return;
undoBegin(it.text);
lsUpdateList(l.id, x => ({ ...x, items: x.items.filter(i => i.id !== it.id) }));
lsCloseItemModal();
lsCommit();
}
 
function lsOpenShopModal() {
const ctx = lsItemCtx;
const l = ctx && lsGetList(ctx.listId);
const it = l && l.items.find(i => i.id === ctx.itemId);
if (!it) return;
const text = document.getElementById('lsItemText').value.trim() || it.text;
document.getElementById('lsShopSubtitle').textContent = tk('lists.shop.subtitle', { name: text, list: l.name || lsType(l.type).one });
const hideMeal = typeof shoppingMealListHidden === 'function' && shoppingMealListHidden();
const lists = allShoppingLists().filter(sl => !(hideMeal && sl.id === SHOPPING_MEAL_LIST_ID));
const mainShop = shoppingMainShopId();
const grid = document.getElementById('lsShopGrid');
grid.innerHTML = lists.map(sl => `<button type="button" class="ls-shop-btn${sl.id === mainShop ? ' border-pine' : ''}" data-sl="${escapeHtml(sl.id)}">${shoppingListLogoHtml(sl, 32)}<span>${escapeHtml(sl.name || tk('shop.shareTitle'))}${sl.id === mainShop ? ' ⭐' : ''}</span></button>`).join('')
|| '<p class="text-sm text-ink/40">' + escapeHtml(tk('lists.shop.none')) + '</p>';
grid.querySelectorAll('[data-sl]').forEach(b => b.addEventListener('click', () => {
const sid = b.dataset.sl;
const curText = document.getElementById('lsItemText').value.trim() || it.text;
shoppingItems = [...shoppingItems, {
id: 'si' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
name: curText, qty: '', note: tk('lists.forPerson', { name: l.name || lsType(l.type).one }), done: false, createdAt: Date.now(),
listId: sid === SHOPPING_MEAL_LIST_ID ? '' : sid,
}];
lsUpdateItem(l.id, it.id, i => ({ ...i, shopListId: sid }));
document.getElementById('lsShopModal').classList.add('hidden');
lsCloseItemModal();
lsCommit();
}));
document.getElementById('lsShopModal').classList.remove('hidden');
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('listpopups');

;
/* js/lists.js */




const LIST_TYPES = [
{ id: 'shopping', icon: '🛒', get label() { return tk('lists.type.shop'); }, get one() { return tk('lists.type.shop'); }, get newOne() { return tk('shop.list.newTitle'); } },
{ id: 'pack', icon: '🧳', get label() { return tk('lists.type.pack'); }, get one() { return tk('lists.type.packOne'); }, get newOne() { return tk('lists.type.packNew'); }, sections: true, members: true, progress: true, toShop: true,
get date() { return tk('lists.type.packDate'); }, get doneWord() { return tk('lists.type.packDone'); }, get hideWord() { return tk('lists.type.packHide'); },
get intro() { return tk('lists.type.packIntro'); } },
{ id: 'gift', icon: '🎁', get label() { return tk('lists.type.gift'); }, get one() { return tk('lists.type.giftOne'); }, get newOne() { return tk('lists.type.giftNew'); }, gift: true, get date() { return tk('lists.type.giftDate'); }, privateDefault: true,
get intro() { return tk('lists.type.giftIntro'); } },
{ id: 'wish', icon: '⭐', get label() { return tk('lists.type.wish'); }, get one() { return tk('lists.type.wishOne'); }, get newOne() { return tk('lists.type.wishNew'); }, wish: true,
get intro() { return tk('lists.type.wishIntro'); } },
{ id: 'check', icon: '☑️', get label() { return tk('lists.type.check'); }, get one() { return tk('lists.type.checkOne'); }, get newOne() { return tk('lists.type.checkNew'); }, sections: true, progress: true, toShop: true,
get date() { return tk('lists.type.checkDate'); }, get doneWord() { return tk('lists.type.done'); }, get hideWord() { return tk('lists.type.hideDone'); },
get intro() { return tk('lists.type.checkIntro'); } },
{ id: 'idea', icon: '💡', get label() { return tk('lists.type.idea'); }, get one() { return tk('lists.type.ideaOne'); }, get newOne() { return tk('lists.type.ideaNew'); }, sections: true, progress: true,
get doneWord() { return tk('lists.type.done'); }, get hideWord() { return tk('lists.type.hideDone'); },
get intro() { return tk('lists.type.ideaIntro'); } },
];


let lsPendingTab = ''; 
function lsAddonTypes() {
const out = [];
if (typeof paCallAll !== 'function') return out;
paCallAll('lists.tabs').forEach(list => (Array.isArray(list) ? list : []).forEach(t => {
if (!t || !/^[a-z]{2,20}$/.test(String(t.id || '')) || typeof t.render !== 'function') return;
t = Object.assign({}, t, { id: PINN_VOCAB.value('listType', String(t.id)) }); 
if (LIST_TYPES.some(b => b.id === t.id) || out.some(b => b.id === t.id)) return;
const call = (fn, fb) => { try { return typeof fn === 'function' ? fn() : fb; } catch (e) { return fb; } };
out.push({
id: t.id, icon: String(t.icon || '🧩'), addon: true,
get label() { return String(call(t.label, t.id)); }, get one() { return this.label; }, get newOne() { return this.label; },
get intro() { return String(call(t.intro, '')); }, get newLabel() { return String(call(t.newLabel, tk('lists.newListBtn'))); },
count: () => Number(call(t.count, 0)) || 0,
render: (el) => { try { t.render(el); } catch (e) { console.warn('[Lists] tab ' + t.id, e); el.innerHTML = ''; } },
create: () => call(t.create, null),
});
}));
return out;
}
function lsTypes() { return LIST_TYPES.concat(lsAddonTypes()); }

function lsAddonTabsChanged() {
const want = lsPendingTab;
if (want && lsTypes().some(t => t.id === want)) {
lsPendingTab = '';
if (listsTab === 'shopping' && !currentShoppingListId) listsTab = want;
} else if (want && typeof paAwaiting === 'function' && !paAwaiting()) lsPendingTab = '';
if (currentView === 'lists') renderShoppingList();
else renderListsTabs();
}
const LS_GIFT_STATUS = [
{ id: 'idea', icon: '💡', get label() { return tk('lists.gift.idea'); } },
{ id: 'bought', icon: '🛍️', get label() { return tk('lists.gift.got'); } },
{ id: 'wrapped', icon: '🎀', get label() { return tk('lists.gift.wrapped'); } },
{ id: 'given', icon: '✅', get label() { return tk('lists.gift.given'); } },
];
const LS_ICONS = {
pack: ['🧳', '🏖️', '⛷️', '🏙️', '⛺', '🏥', '👶', '🎉', '🎈', '👜', '🥾', '🏊', '💼', '🚗', '✈️', '🚆', '🐾', '🏝️', '⛵'],
gift: ['🎁', '🎄', '🎂', '🐣', '💐', '👔', '💍', '🎓', '🎅', '🧸'],
wish: ['⭐', '🎄', '🎂', '🧸', '🎮', '📚', '👗', '⚽', '🎨', '🎧'],
check: ['☑️', '🚚', '🍼', '🎒', '🏠', '🎄', '📋', '🛠️', '💒', '🐶'],
idea: ['💡', '🗺️', '🎬', '📚', '🍝', '🌍', '✨', '🎲', '🎵', '🏰'],
};
const LS_PALETTE = ['#3B7EA1', '#2A9D8F', '#D9822B', '#9C4DCC', '#C0567A', '#5E8C31', '#B5543C', '#4A6FA5', '#D4A017', '#546E7A'];

function lsP(key) { return '@' + key; }
function lsTplText(s, vals) { s = String(s || ''); return /^lists\.t\./.test(s) && window.PINN_I18N && PINN_I18N.has(s) ? tk(s, vals) : s; }

const LS_T_DOCS = ['lists.t.i.idCardsPassports', 'lists.t.i.healthInsuranceCards', 'lists.t.i.travelHealthInsurance', 'lists.t.i.bookingConfirmationsTickets', 'lists.t.i.drivingLicenceRegistration', 'lists.t.i.cashCards', 'lists.t.i.vaccinationCards'];
const LS_T_HYGIENE = ['lists.t.i.toothbrushesToothpaste', 'lists.t.i.showerGelShampoo', 'lists.t.i.deodorant', 'lists.t.i.hairbrushComb', 'lists.t.i.shavingKit', 'lists.t.i.cosmeticsCare', 'lists.t.i.hygieneProducts', 'lists.t.i.nailScissorsTweezers', 'lists.t.i.tissues'];
const LS_T_MEDS = ['lists.t.i.personalMedication', 'lists.t.i.plastersBandages', 'lists.t.i.painFeverMedication', 'lists.t.i.remediesDiarrhoeaNausea', 'lists.t.i.disinfectant', 'lists.t.i.thermometer', 'lists.t.i.tickTweezers'];
const LS_T_TECH = ['lists.t.i.phonesChargingCables', 'lists.t.i.powerBank', 'lists.t.i.headphones', 'lists.t.i.travelAdapter', 'lists.t.i.camera', 'lists.t.i.booksReader'];
const LS_T_HOUSE = ['lists.t.i.closeWindowsBalconyDoor', 'lists.t.i.stoveIronCoffeeMachine', 'lists.t.i.unplugAppliances', 'lists.t.i.emptyFridge', 'lists.t.i.takeOutBins', 'lists.t.i.turnDownHeating', 'lists.t.i.arrangePlantCare', 'lists.t.i.arrangeMailboxEmptying', 'lists.t.i.lockFrontDoor'];
const LIST_TEMPLATES = {
pack: [
{ id: 'summer', icon: '🏖️', name: 'lists.t.n.summerHoliday', days: true, sections: [
['lists.t.s.documentsMoney', LS_T_DOCS],
['lists.t.s.clothing', [lsP('lists.t.i.underwear'), lsP('lists.t.i.socks'), lsP('lists.t.i.tShirtsTops'), lsP('lists.t.i.shortsSkirts'), lsP('lists.t.i.trousers'), lsP('lists.t.i.jumperCardigan'), lsP('lists.t.i.pyjamas'), lsP('lists.t.i.swimwear'), lsP('lists.t.i.sunHatCap'), lsP('lists.t.i.sandalsPoolShoes'), lsP('lists.t.i.comfortableShoes'), lsP('lists.t.i.rainJacket')]],
['lists.t.s.hygiene', [...LS_T_HYGIENE, 'lists.t.i.sunscreen', 'lists.t.i.afterSun']],
['lists.t.s.travelFirstAidKit', [...LS_T_MEDS, 'lists.t.i.insectRepellent']],
['lists.t.s.tech', LS_T_TECH],
['lists.t.s.beachLeisure', ['lists.t.i.beachTowels', 'lists.t.i.sunglasses', 'lists.t.i.beachToys', 'lists.t.i.armbands', 'lists.t.i.parasolBeachTent', 'lists.t.i.gamesGo']],
['lists.t.s.go', ['lists.t.i.snacksDrinks', 'lists.t.i.cuddlyToys', 'lists.t.i.travelPillow', 'lists.t.i.wetWipes', 'lists.t.i.sickBags']],
['lists.t.s.beforeDeparture', LS_T_HOUSE],
] },
{ id: 'winter', icon: '⛷️', name: 'lists.t.n.winterSkiHoliday', days: true, sections: [
['lists.t.s.documentsMoney', LS_T_DOCS],
['lists.t.s.clothing', [lsP('lists.t.i.skiJacket'), lsP('lists.t.i.skiTrousers'), lsP('lists.t.i.thermalUnderwear'), lsP('lists.t.i.skiSocks'), lsP('lists.t.i.fleeceJumper'), lsP('lists.t.i.hat'), lsP('lists.t.i.gloves'), lsP('lists.t.i.scarfBuff'), lsP('lists.t.i.winterBoots'), lsP('lists.t.i.slippers'), lsP('lists.t.i.underwear'), lsP('lists.t.i.casualTrousers'), lsP('lists.t.i.pyjamas')]],
['lists.t.s.equipment', ['lists.t.i.skisSnowboards', 'lists.t.i.skiBoots', 'lists.t.i.helmets', 'lists.t.i.skiGoggles', 'lists.t.i.skiPasses', 'lists.t.i.sledge', 'lists.t.i.daypack']],
['lists.t.s.hygiene', [...LS_T_HYGIENE, 'lists.t.i.sunscreenSpf50', 'lists.t.i.lipBalmSpf', 'lists.t.i.richCream']],
['lists.t.s.travelFirstAidKit', LS_T_MEDS],
['lists.t.s.tech', LS_T_TECH],
['lists.t.s.beforeDeparture', LS_T_HOUSE],
] },
{ id: 'citytrip', icon: '🏙️', name: 'lists.t.n.weekendCityTrip', days: true, sections: [
['lists.t.s.documentsMoney', ['lists.t.i.idCards', 'lists.t.i.healthInsuranceCards', 'lists.t.i.ticketsBooking', 'lists.t.i.cashCards']],
['lists.t.s.clothing', [lsP('lists.t.i.underwear'), lsP('lists.t.i.socks'), lsP('lists.t.i.tShirts'), lsP('lists.t.i.trousers2'), lsP('lists.t.i.jumper'), lsP('lists.t.i.jacket'), lsP('lists.t.i.comfortableShoes'), lsP('lists.t.i.pyjamas')]],
['lists.t.s.hygiene', ['lists.t.i.toothbrushesToothpaste', 'lists.t.i.showerGelShampoo', 'lists.t.i.deodorant', 'lists.t.i.hairbrush', 'lists.t.i.personalMedication']],
['lists.t.s.other', ['lists.t.i.phonesChargingCables', 'lists.t.i.powerBank', 'lists.t.i.daypack', 'lists.t.i.waterBottle', 'lists.t.i.umbrella', 'lists.t.i.cityMapApp']],
] },
{ id: 'camping', icon: '⛺', name: 'lists.t.n.camping', days: true, sections: [
['lists.t.s.sleeping', ['lists.t.i.tent', 'lists.t.i.sleepingBags', 'lists.t.i.sleepingMatsAirMattresses', 'lists.t.i.pillows', 'lists.t.i.airPump']],
['lists.t.s.kitchen', ['lists.t.i.campingStoveGas', 'lists.t.i.potPan', 'lists.t.i.dishesCutlery', 'lists.t.i.cups', 'lists.t.i.choppingBoardKnife', 'lists.t.i.washingUpLiquidSponge', 'lists.t.i.coolBox', 'lists.t.i.waterCanister', 'lists.t.i.lighter', 'lists.t.i.binBags']],
['lists.t.s.equipment', ['lists.t.i.campingChairs', 'lists.t.i.campingTable', 'lists.t.i.headTorches', 'lists.t.i.lantern', 'lists.t.i.pocketKnife', 'lists.t.i.tentPegsMallet', 'lists.t.i.washingLinePegs', 'lists.t.i.ductTape']],
['lists.t.s.clothing', [lsP('lists.t.i.weatherproofJacket'), lsP('lists.t.i.warmJumper'), lsP('lists.t.i.underwear'), lsP('lists.t.i.socks'), lsP('lists.t.i.tShirts'), lsP('lists.t.i.trousers'), lsP('lists.t.i.hikingBoots'), lsP('lists.t.i.flipFlops'), lsP('lists.t.i.hatEvening'), lsP('lists.t.i.pyjamas')]],
['lists.t.s.hygiene', ['lists.t.i.toiletryBag', 'lists.t.i.towels', 'lists.t.i.toiletPaper', 'lists.t.i.sunscreen', 'lists.t.i.insectRepellent2']],
['lists.t.s.pharmacy', LS_T_MEDS],
] },
{ id: 'pet', icon: '🐾', name: 'lists.t.n.holidayPet', days: true, sections: [
['lists.t.s.foodWater', ['lists.t.i.foodAllDaysSpare', 'lists.t.i.treats', 'lists.t.i.foodWaterBowl', 'lists.t.i.travelWaterBottle']],
['lists.t.s.go2', ['lists.t.i.leadCollarHarness', 'lists.t.i.poopBags', 'lists.t.i.petCarrierSafetyBelt', 'lists.t.i.blanketBasket', 'lists.t.i.favouriteToy', 'lists.t.i.towel']],
['lists.t.s.healthPapers', ['lists.t.i.euPetPassport', 'lists.t.i.vaccinationRecordRabies', 'lists.t.i.medication', 'lists.t.i.fleaTickProtection', 'lists.t.i.tickTweezers', 'lists.t.i.vetAddressDestination']],
['lists.t.s.clothing', [lsP('lists.t.i.underwear'), lsP('lists.t.i.socks'), lsP('lists.t.i.tShirts'), lsP('lists.t.i.trousers2'), lsP('lists.t.i.jumper'), lsP('lists.t.i.weatherproofJacket'), lsP('lists.t.i.sturdyShoes'), lsP('lists.t.i.pyjamas')]],
['lists.t.s.beforeDeparture', LS_T_HOUSE],
] },
{ id: 'hospital', icon: '🏥', name: 'lists.t.n.hospital', sections: [
['lists.t.s.documents', ['lists.t.i.healthInsuranceCard', 'lists.t.i.idCard', 'lists.t.i.hospitalReferral', 'lists.t.i.medicationPlan', 'lists.t.i.findingsDoctorSLetters', 'lists.t.i.allergyVaccinationCard', 'lists.t.i.emergencyContacts']],
['lists.t.s.clothing', ['lists.t.i.pyjamasNightgowns', 'lists.t.i.bathrobe', 'lists.t.i.nonSlipSlippers', 'lists.t.i.underwear2', 'lists.t.i.socks2', 'lists.t.i.comfortableClothesTracksuit']],
['lists.t.s.care', ['lists.t.i.toothbrushToothpaste', 'lists.t.i.showerGelShampoo', 'lists.t.i.deodorant', 'lists.t.i.hairbrush', 'lists.t.i.towels', 'lists.t.i.glassesContactLenses', 'lists.t.i.lipBalm', 'lists.t.i.earplugsSleepMask']],
['lists.t.s.medication', ['lists.t.i.ownMedicationOriginalPackaging', 'lists.t.i.aidsHearingAidWalking']],
['lists.t.s.activities', ['lists.t.i.phoneLongChargingCable', 'lists.t.i.headphones', 'lists.t.i.booksMagazines', 'lists.t.i.tablet', 'lists.t.i.change']],
] },
{ id: 'birth', icon: '👶', name: 'lists.t.n.hospitalBagBirth', sections: [
['lists.t.s.documents', ['lists.t.i.maternityRecord', 'lists.t.i.idCards', 'lists.t.i.healthInsuranceCard', 'lists.t.i.parentsBirthCertificatesFamily', 'lists.t.i.marriageCertificateAcknowledgementPaternity', 'lists.t.i.hospitalDocuments']],
['lists.t.s.birth', ['lists.t.i.longComfortableShirtNightgown', 'lists.t.i.warmSocks', 'lists.t.i.bathrobe', 'lists.t.i.slippers', 'lists.t.i.hairTies', 'lists.t.i.lipBalm', 'lists.t.i.snacksGlucose', 'lists.t.i.drinkingBottleStraw', 'lists.t.i.musicHeadphones', 'lists.t.i.phoneLongChargingCable']],
['lists.t.s.postpartumPeriod', ['lists.t.i.nursingBras', 'lists.t.i.nursingPads', 'lists.t.i.comfortableUnderpantsMeshPanties', 'lists.t.i.maternityPads', 'lists.t.i.comfortableClothes', 'lists.t.i.nursingPyjamas', 'lists.t.i.nippleCream', 'lists.t.i.toiletryBag', 'lists.t.i.towels']],
['lists.t.s.baby', ['lists.t.i.babyCarSeat', 'lists.t.i.bodysuitsSize5056', 'lists.t.i.rompers', 'lists.t.i.babyHats', 'lists.t.i.babySocks', 'lists.t.i.babyJackets', 'lists.t.i.burpCloths', 'lists.t.i.blanket']],
['lists.t.s.companion', ['lists.t.i.snacksDrinks', 'lists.t.i.spareShirt', 'lists.t.i.changeParkingMeter', 'lists.t.i.camera', 'lists.t.i.chargingCable']],
] },
{ id: 'party', icon: '🎉', name: 'lists.t.n.partyCelebration', sections: [
['lists.t.s.planning', ['lists.t.i.guestList', 'lists.t.i.sendInvitations', 'lists.t.i.musicPlaylist']],
['lists.t.s.foodDrink', ['lists.t.i.drinks', 'lists.t.i.iceCubes', 'lists.t.i.snacksNibbles', 'lists.t.i.cakeGateau', 'lists.t.i.barbecueFoodBuffet', 'lists.t.i.breadDips']],
['lists.t.s.dishes', ['lists.t.i.plates', 'lists.t.i.glassesCups', 'lists.t.i.cutlery', 'lists.t.i.napkins', 'lists.t.i.tablecloths', 'lists.t.i.barbecueTools']],
['lists.t.s.decorations', ['lists.t.i.balloons', 'lists.t.i.garlands', 'lists.t.i.fairyLights', 'lists.t.i.candles', 'lists.t.i.tableDecorations']],
['lists.t.s.other', ['lists.t.i.binBags', 'lists.t.i.bottleOpener', 'lists.t.i.lighter', 'lists.t.i.coolBox', 'lists.t.i.powerStrip', 'lists.t.i.speaker', 'lists.t.i.games']],
] },
{ id: 'kidsbirthday', icon: '🎈', name: 'lists.t.n.childrenSBirthday', sections: [
['lists.t.s.preparation', ['lists.t.i.invitations', 'lists.t.i.cakeMuffins', 'lists.t.i.birthdayCandles', 'lists.t.i.decorations', 'lists.t.i.partyBags', 'lists.t.i.gamesSmallPrizes', 'lists.t.i.prepareTreasureHunt']],
['lists.t.s.meals', ['lists.t.i.sausagesPizza', 'lists.t.i.cruditS', 'lists.t.i.juiceWater', 'lists.t.i.sweets']],
['lists.t.s.other', ['lists.t.i.paperPlatesCups', 'lists.t.i.napkins', 'lists.t.i.camera', 'lists.t.i.plasters']],
] },
{ id: 'changingbag', icon: '👜', name: 'lists.t.n.changingBagTripBaby', sections: [
['', ['lists.t.i.nappies', 'lists.t.i.wetWipes', 'lists.t.i.changingMat', 'lists.t.i.nappyCream', 'lists.t.i.changeClothes', 'lists.t.i.burpCloth', 'lists.t.i.babyBottlesFormula', 'lists.t.i.snacks', 'lists.t.i.waterBottle', 'lists.t.i.dummy', 'lists.t.i.cuddlyToy', 'lists.t.i.sunHatCap2', 'lists.t.i.sunscreen', 'lists.t.i.binBags', 'lists.t.i.plasters']],
] },
{ id: 'hiking', icon: '🥾', name: 'lists.t.n.hikingDayTrip', sections: [
['', ['lists.t.i.backpack', 'lists.t.i.waterBottles', 'lists.t.i.provisions', 'lists.t.i.hikingMapApp', lsP('lists.t.i.rainJacket'), lsP('lists.t.i.hikingBoots'), 'lists.t.i.sunscreen', 'lists.t.i.headwear', 'lists.t.i.firstAidKit', 'lists.t.i.pocketKnife', 'lists.t.i.powerBank', 'lists.t.i.tissues', 'lists.t.i.tickTweezers']],
] },
{ id: 'swimming', icon: '🏊', name: 'lists.t.n.swimmingPoolLake', sections: [
['', [lsP('lists.t.i.swimwear'), lsP('lists.t.i.towel'), lsP('lists.t.i.flipFlops2'), lsP('lists.t.i.spareUnderwear'), 'lists.t.i.showerGelShampoo', 'lists.t.i.hairbrush', 'lists.t.i.sunscreen', 'lists.t.i.armbands', 'lists.t.i.waterToys', 'lists.t.i.snacksDrinks', 'lists.t.i.moneyTicket', 'lists.t.i.coinLocker']],
] },
{ id: 'business', icon: '💼', name: 'lists.t.n.businessTrip', days: true, sections: [
['lists.t.s.documents', ['lists.t.i.idCard', 'lists.t.i.tickets', 'lists.t.i.hotelBooking', 'lists.t.i.businessCards', 'lists.t.i.companyCreditCard']],
['lists.t.s.clothing', [lsP('lists.t.i.suitCostume'), lsP('lists.t.i.shirtsBlouses'), lsP('lists.t.i.underwear'), lsP('lists.t.i.socks'), lsP('lists.t.i.shoes'), lsP('lists.t.i.belt'), lsP('lists.t.i.pyjamas')]],
['lists.t.s.tech', ['lists.t.i.laptopCharger', 'lists.t.i.phoneChargingCable', 'lists.t.i.adapter', 'lists.t.i.presentationUsbStick', 'lists.t.i.headphones']],
['lists.t.s.hygiene', ['lists.t.i.toothbrushToothpaste', 'lists.t.i.showerGel', 'lists.t.i.deodorant', 'lists.t.i.shavingKit', 'lists.t.i.personalMedication']],
] },
],
gift: [
{ id: 'christmas', icon: '🎄', name: 'lists.t.n.christmasYear', date: 'xmas', sections: [['lists.t.s.extras', ['lists.t.i.wrappingPaper', 'lists.t.i.giftRibbon', 'lists.t.i.christmasCards']]] },
{ id: 'birthday', icon: '🎂', name: 'lists.t.n.birthday', sections: [] },
{ id: 'easter', icon: '🐣', name: 'lists.t.n.easterYear', sections: [] },
{ id: 'mothersday', icon: '💐', name: 'lists.t.n.motherSDay', sections: [] },
{ id: 'fathersday', icon: '👔', name: 'lists.t.n.fatherSDay', sections: [] },
{ id: 'wedding', icon: '💍', name: 'lists.t.n.weddingAnniversary', sections: [] },
{ id: 'enrolment', icon: '🎓', name: 'lists.t.n.schoolEnrolment', sections: [] },
{ id: 'ideas', icon: '💡', name: 'lists.t.n.giftIdeas', sections: [] },
],
wish: [
{ id: 'wish', icon: '⭐', name: '', sections: [] },
{ id: 'wish_xmas', icon: '🎄', name: '', occasion: 'lists.t.n.christmas', sections: [] },
{ id: 'wish_birthday', icon: '🎂', name: '', occasion: 'lists.t.n.birthday', sections: [] },
],
check: [
{ id: 'moving', icon: '🚚', name: 'lists.t.n.movingHouse', sections: [
['lists.t.s.3MonthsBefore', ['lists.t.i.cancelRentalContract', 'lists.t.i.organiseRemovalCompanyHelpers', 'lists.t.i.requestLeaveMovingDay', 'lists.t.i.reRegisterNurserySchool']],
['lists.t.s.1MonthBefore', ['lists.t.i.getMovingBoxes', 'lists.t.i.setUpMailForwarding', 'lists.t.i.transferElectricityGasInternet', 'lists.t.i.applyParkingRestrictionZone', 'lists.t.i.declutterSell']],
['lists.t.s.movingWeek', ['lists.t.i.packLabelBoxes', 'lists.t.i.defrostFridge', 'lists.t.i.getToolsFirstAid', 'lists.t.i.snacksDrinksHelpers']],
['lists.t.s.afterwards', ['lists.t.i.reRegisterResidenceWithin', 'lists.t.i.newAddressBankInsurance', 'lists.t.i.newAddressEmployerDoctors', 'lists.t.i.convertSubscriptionsContracts', 'lists.t.i.changeVehicleRegistration', 'lists.t.i.transferTvLicenceFee', 'lists.t.i.flatHandoverMeterReadings']],
] },
{ id: 'baby', icon: '🍼', name: 'lists.t.n.babyEssentials', sections: [
['lists.t.s.sleeping', ['lists.t.i.cotBedsideCrib', 'lists.t.i.mattress', 'lists.t.i.sleepingBags', 'lists.t.i.fittedSheets']],
['lists.t.s.go2', ['lists.t.i.pram', 'lists.t.i.infantCarSeat', 'lists.t.i.babyWrapCarrier', 'lists.t.i.changingBag']],
['lists.t.s.changing', ['lists.t.i.changingTableMat', 'lists.t.i.nappies', 'lists.t.i.wetWipesWashcloths', 'lists.t.i.nappyCream', 'lists.t.i.nappyBin']],
['lists.t.s.clothing', ['lists.t.i.bodysuitsSize5056', 'lists.t.i.rompers', 'lists.t.i.babyHats', 'lists.t.i.babySocks', 'lists.t.i.babyJackets', 'lists.t.i.pyjamas2']],
['lists.t.s.careHealth', ['lists.t.i.babyBath', 'lists.t.i.hoodedTowels', 'lists.t.i.thermometer', 'lists.t.i.babyNailScissors', 'lists.t.i.nasalAspirator']],
['lists.t.s.breastfeedingFeeding', ['lists.t.i.nursingPillow', 'lists.t.i.burpCloths', 'lists.t.i.babyBottles', 'lists.t.i.bottleBrush', 'lists.t.i.formulaIfNeeded']],
] },
{ id: 'schoolstart', icon: '🎒', name: 'lists.t.n.startingSchool', sections: [
['', ['lists.t.i.schoolBag', 'lists.t.i.pencilCase', 'lists.t.i.peBagSportsKit', 'lists.t.i.lunchBoxWaterBottle', 'lists.t.i.exerciseBooksCovers', 'lists.t.i.folders', 'lists.t.i.colouredPencilsPencils', 'lists.t.i.glueScissors', 'lists.t.i.slippers', 'lists.t.i.nameLabels', 'lists.t.i.schoolCone', 'lists.t.i.photoFirstDaySchool']],
] },
{ id: 'housecheck', icon: '🏠', name: 'lists.t.n.houseCheckBeforeHolidays', sections: [
['', [...LS_T_HOUSE, 'lists.t.i.turnOffWashingMachine', 'lists.t.i.setShuttersTimer', 'lists.t.i.petsCared', 'lists.t.i.spareKeyNeighbour']],
] },
{ id: 'advent', icon: '🎄', name: 'lists.t.n.christmasPreparation', sections: [
['', ['lists.t.i.adventWreath', 'lists.t.i.adventCalendar', 'lists.t.i.buyChristmasTree', 'lists.t.i.hangUpDecorations', 'lists.t.i.writeChristmasCards', 'lists.t.i.getPresents', 'lists.t.i.planFestiveMeal', 'lists.t.i.bakeCookies']],
] },
],
idea: [
{ id: 'trips', icon: '🗺️', name: 'lists.t.n.dayTripIdeas', sections: [] },
{ id: 'films', icon: '🎬', name: 'lists.t.n.filmsSeries', sections: [] },
{ id: 'books', icon: '📚', name: 'lists.t.n.books', sections: [] },
{ id: 'restaurants', icon: '🍝', name: 'lists.t.n.restaurantsTry', sections: [] },
{ id: 'destinations', icon: '🌍', name: 'lists.t.n.travelDestinations', sections: [] },
{ id: 'bucket', icon: '✨', name: 'lists.t.n.bucketList', sections: [] },
],
};
let listsTab = 'shopping'; 
let listsDetailId = null; 
let listsFilter = ''; 
let listsHideDone = false;
let listsAddSectionValue = '';
function lsId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 7); }
function lsType(id) { return lsTypes().find(t => t.id === id) || LIST_TYPES[LIST_TYPES.length - 1]; }
function lsMyUserId() { const u = currentUser(); return (u && u.id) || ''; }
function lsMyName() {
const me = currentMember();
if (me) return memberLabelRaw(me);
const u = currentUser();
return (u && (u.name || u.benutzername || u.username)) || tk('lists.someone');
}
function lsMyMemberId() { const me = currentMember(); return me ? me.id : ''; }
function lsHiddenFromMe(l) {
const me = lsMyMemberId();
return !!(me && l && Array.isArray(l.hiddenFrom) && l.hiddenFrom.includes(me));
}

function lsItemHidden(l, it) {
const me = lsMyMemberId();
return !!(me && l && l.type === 'gift' && it && it.memberId === me);
}
function lsVisible(l) { return !!l && (!l.privateTo || l.privateTo === lsMyUserId()) && !lsHiddenFromMe(l); }

function lsView(l) {
if (!l || l.type !== 'gift' || !Array.isArray(l.items) || !l.items.some(i => lsItemHidden(l, i))) return l;
return { ...l, items: l.items.filter(i => !lsItemHidden(l, i)) };
}
function lsHiddenNames(l) {
return (Array.isArray(l && l.hiddenFrom) ? l.hiddenFrom : []).map(id => memberById(id)).filter(Boolean).map(m => memberLabel(m)).join(', ');
}
function lsGiverNames(it) {
const names = [];
if (it.reservedBy) names.push(it.reservedName || tk('lists.someoneDat'));
(Array.isArray(it.coBy) ? it.coBy : []).forEach(c => { if (c && c.id) names.push(c.name || tk('lists.someone')); });
return names;
}
function lsJoined(it, me) { return (Array.isArray(it.coBy) ? it.coBy : []).some(c => c && c.id === me); }
function lsIsPet(m) { return !!(m && m.avatar && AVATARS.pet.some(([e]) => e === m.avatar)); }
function lsIsOwner(l) { const me = currentMember(); return !!(me && l && l.memberId && me.id === l.memberId); }
function lsColor(l) {
let h = 0;
String(l.id || '').split('').forEach(c => { h = (h * 31 + c.charCodeAt(0)) >>> 0; });
return LS_PALETTE[h % LS_PALETTE.length];
}
function lsGetList(id) { const l = familyLists.find(x => x.id === id); return lsVisible(l) ? lsView(l) : null; }
function normalizeFamilyLists(raw) {
if (!Array.isArray(raw)) return [];
return raw.filter(l => l && l.id && l.type && LIST_TYPES.some(t => t.id === l.type && t.id !== 'shopping'))
.map(l => Array.isArray(l.items) ? l : { ...l, items: [] });
}
function normalizeListTemplates(raw) {
return Array.isArray(raw) ? raw.filter(t => t && t.id && t.type && Array.isArray(t.sections)) : [];
}
function lsYmd(d) { return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; }
function lsDaysUntil(ymd) {
if (!ymd) return null;
const [y, m, d] = ymd.split('-').map(Number);
if (!y || !m || !d) return null;
const today = new Date(); today.setHours(0, 0, 0, 0);
return Math.round((new Date(y, m - 1, d) - today) / 86400000);
}
function lsDateText(ymd) {
const diff = lsDaysUntil(ymd);
if (diff === null) return '';
const [y, m, d] = ymd.split('-').map(Number);
const nice = new Date(y, m - 1, d).toLocaleDateString(sysLocale(), { weekday: 'short', day: '2-digit', month: '2-digit' });
const rel = diff === 0 ? tk('lists.when.today') : diff === 1 ? tk('lists.when.tomorrow') : diff === -1 ? tk('lists.when.yesterday') : diff > 0 ? tk('lists.when.inDays', { n: diff }) : tk('lists.when.daysAgo', { n: -diff });
return `${nice} · ${rel}`;
}
function lsPrice(v) {
if (v === null || v === undefined || v === '') return null;
const n = typeof v === 'number' ? v : parseEuro(v);
return Number.isFinite(n) && n >= 0 ? Math.round(n * 100) / 100 : null;
}
function lsMoney(n) { return fmtEur(n || 0); }
function lsSafeLink(v) {
const s = String(v || '').trim();
if (!s) return '';
return /^https?:\/\//i.test(s) ? s : 'https://' + s;
}
function lsRecipient(it) {
if (it.memberId && memberById(it.memberId)) return memberLabel(memberById(it.memberId));
return lsForName(it);
}

function lsGiver(it) {
const m = it.giverId ? memberById(it.giverId) : null;
return m ? memberLabel(m) : String(it.giverName || '').trim();
}
function lsNameKey(name) { return String(name || '').trim().toLowerCase(); }

function lsMemberByName(name, list) {
const key = lsNameKey(name);
return key ? list.find(m => lsNameKey(memberLabelRaw(m)) === key || lsNameKey(memberLabel(m)) === key) || null : null;
}

function lsKnownNames() {
const names = new Map();
const add = n => { n = String(n || '').trim(); const k = lsNameKey(n); if (k && !names.has(k)) names.set(k, n); };
members.forEach(m => { if (!lsIsPet(m)) add(memberLabelRaw(m)); });
familyLists.filter(l => l.type === 'gift' && lsVisible(l)).map(lsView).forEach(l => { add(lsForName(l)); l.items.forEach(i => { if (!i.memberId) add(lsForName(i)); add(i.giverName); }); });
return [...names.values()].sort((a, b) => a.localeCompare(b));
}


function lsForName(x) {
const name = x && x.contactId && typeof paHas === 'function' && paHas('contacts.name') ? paCall('contacts.name', x.contactId) : '';
return String(name || (x && x.forName) || '').trim();
}
function lsListsOfType(type) {
const rank = l => {
const d = lsDaysUntil(l.date);
return d === null ? 1 : d >= 0 ? 0 : 2;
};
return familyLists.filter(l => l.type === type && lsVisible(l)).map(lsView).sort((a, b) => {
const ra = rank(a), rb = rank(b);
if (ra !== rb) return ra - rb;
if (ra === 0) return lsDaysUntil(a.date) - lsDaysUntil(b.date);
if (ra === 2) return lsDaysUntil(b.date) - lsDaysUntil(a.date);
return (b.createdAt || 0) - (a.createdAt || 0);
});
}
function lsOpenItems(l) {
const t = lsType(l.type);
if (t.gift) return l.items.filter(i => (i.status || 'idea') !== 'given');
if (t.wish) return l.items;
return l.items.filter(i => !i.done);
}


let listsSel = {}; 
let listsSelOpen = false;
let listsPlanSel = {}; 
let listsPlanSelOpen = false;
function lsItemFilterReset() { listsSel = {}; listsSelOpen = false; }
function lsPlanFilterReset() { listsPlanSel = {}; listsPlanSelOpen = false; }
function lsSelCount(sel) { return Object.values(sel).reduce((n, v) => n + v.length, 0); }
function lsSelToggle(sel, group, value) {
const cur = sel[group] || [];
const next = { ...sel, [group]: cur.includes(value) ? cur.filter(v => v !== value) : [...cur, value] };
if (!next[group].length) delete next[group];
return next;
}

var LS_IMP_TOP_KEY = 'pinn.lists.importantTop';
function lsImpTop() { try { return localStorage.getItem(LS_IMP_TOP_KEY) === '1'; } catch (e) { return false; } }
function lsSetImpTop(on) { try { if (on) localStorage.setItem(LS_IMP_TOP_KEY, '1'); else localStorage.removeItem(LS_IMP_TOP_KEY); } catch (e) {   } }
var LS_IMP_GROUP = '\u0001imp'; 

function lsQuickSheet(title, important, onImportant, onEdit) {
if (typeof fzOpenModal2 !== 'function') { onEdit(); return; }
const btn = 'w-full px-4 py-2.5 rounded-xl text-sm font-medium transition flex items-center justify-center gap-2';
fzOpenModal2(`
    <h3 class="font-head text-lg mb-3 pr-6 truncate">${escapeHtml(title)}</h3>
    <div class="flex flex-col gap-2">
      <button type="button" id="lsqImp" class="${btn} ${important ? 'border border-ink/15 hover:border-pine' : 'shop-imp-sheet-btn'}">${wxIcon('alert')}<span>${escapeHtml(tk(important ? 'lists.quick.notImportant' : 'lists.quick.important'))}</span></button>
      <button type="button" id="lsqEdit" class="${btn} border border-ink/15 hover:border-pine">✏️ <span>${escapeHtml(tk('home.edit'))}</span></button>
    </div>`, () => {
document.getElementById('lsqImp').addEventListener('click', () => { fzCloseModal2(); onImportant(); });
document.getElementById('lsqEdit').addEventListener('click', () => { fzCloseModal2(); onEdit(); });
});
}
function lsToggleImportant(listId, itemId) {
lsUpdateItem(listId, itemId, i => {
const n = { ...i };
if (n.important) delete n.important; else n.important = true;
return n;
});
lsCommit();
}
function lsItemIsOpen(l, it) {
const t = lsType(l.type);
if (t.gift) return (it.status || 'idea') !== 'given';
return t.wish ? true : !it.done;
}
function lsItemImportant(l, it) { return !!it.important && lsItemIsOpen(l, it); }
function lsImportantCount(l) { return l.items.filter(it => lsItemImportant(l, it)).length; }

function lsFilterNames(entries, nameOf, none, first) {
const seen = new Map();
let empty = false;
entries.forEach(x => { const n = nameOf(x); if (!n) { empty = true; return; } const k = lsNameKey(n); if (!seen.has(k)) seen.set(k, n); });
const top = first ? lsNameKey(first) : '';
const out = [...seen].map(([v, label]) => ({ v, label })).sort((a, b) => (b.v === top) - (a.v === top) || a.label.localeCompare(b.label));
if (empty && out.length) out.push({ v: '', label: none });
return out;
}

function lsGiftGroups(entries, of, states) {
const me = currentMember();
return [
{ id: 'giver', label: tk('lists.giver.label'), options: lsFilterNames(entries.flatMap(x => { const g = of.givers(x); return g.length ? g : ['']; }), n => n, tk('lists.giver.open'), me ? memberLabel(me) : ''),
of: x => { const g = of.givers(x); return g.length ? g.map(lsNameKey) : ['']; } },
{ id: 'to', label: tk('lists.item.giftFor'), options: lsFilterNames(entries, of.to, tk('lists.noRecipient')), of: x => [lsNameKey(of.to(x) || '')] },
{ id: 'state', label: tk('lists.item.status'), options: states, of: x => [of.state(x)] },
];
}
function lsFilterGroups(l, items) {
const t = lsType(l.type);
let out = [];
if (t.gift) {
out = lsGiftGroups(items, { givers: i => { const g = lsGiver(i); return g ? [g] : []; }, to: lsRecipient, state: i => i.status || 'idea' },
LS_GIFT_STATUS.map(x => ({ v: x.id, label: x.icon + ' ' + x.label })));
} else if (t.wish) {
if (!lsIsOwner(l)) {
out.push({ id: 'state', label: tk('lists.item.status'), options: ['free', 'mine'].map(v => ({ v, label: tk('lists.filter.' + v) })),
of: i => { const me = lsMyUserId(); return !i.reservedBy ? ['free'] : i.reservedBy === me || lsJoined(i, me) ? ['mine'] : []; } });
}
} else {
out.push({ id: 'section', label: tk('lists.section'), options: lsFilterNames(items, i => i.section, tk('lists.general')), of: i => [lsNameKey(i.section || '')] });
out.push({ id: 'state', label: tk('lists.item.status'), options: ['open', 'done'].map(v => ({ v, label: tk('lists.filter.' + v) })), of: i => [i.done ? 'done' : 'open'] });
}
out.push({ id: 'important', label: '', options: [{ v: '1', label: tk('lists.filter.important'), imp: true }], of: i => (lsItemImportant(l, i) ? ['1'] : []) });
return out;
}
function lsFilterMatch(groups, sel, x, except) {
return groups.every(g => g.id === except || !(sel[g.id] || []).length || g.of(x).some(v => sel[g.id].includes(v)));
}

function lsFilterHtml(groups, entries, sel, open, extra) {
const clean = {};
groups.forEach(g => { const v = (sel[g.id] || []).filter(x => g.options.some(o => o.v === x)); if (v.length) clean[g.id] = v; });
const n = lsSelCount(clean);

const shown = groups.map(g => {
const count = v => entries.filter(x => lsFilterMatch(groups, clean, x, g.id) && g.of(x).includes(v)).length;
const used = g.options.filter(o => entries.some(x => g.of(x).includes(o.v)) || (clean[g.id] || []).includes(o.v));
return used.length > 1 || (g.id === 'important' && used.length) || clean[g.id] ? { g, used: used.map(o => ({ ...o, n: count(o.v) })) } : null;
}).filter(Boolean);
if (!shown.length) return { html: '', sel: clean, active: n > 0 };
const chip = (g, o) => {
const on = (clean[g.id] || []).includes(o.v);
return `<button type="button" class="ls-pick${on ? ' active' : ''}${o.imp ? ' is-imp' : ''}${!on && !o.n ? ' is-none' : ''}" data-lsg="${g.id}" data-lsv="${escapeHtml(o.v)}" aria-pressed="${on}">${escapeHtml(o.label)}<b>${o.n}</b></button>`;
};
return { sel: clean, active: n > 0, html: `
    <div class="flex justify-end items-center gap-2 mb-2">
      ${n ? `<button type="button" class="text-sm text-pine underline" data-lsreset="1">${escapeHtml(tk('shop.filter.reset'))}</button>` : ''}
      <button type="button" class="shop-filter-btn ${n ? 'is-active' : ''}" data-lsfbtn="1" aria-expanded="${open ? 'true' : 'false'}">${wxIcon('filter')}<span>${escapeHtml(tk('shop.filter.button'))}${n ? ' · ' + n : ''}</span></button>
    </div>
    ${open ? `<div class="ls-fpanel">${shown.map(x => `<div class="ls-fgroup"${x.g.label ? ` role="group" aria-label="${escapeHtml(x.g.label)}"` : ''}>${x.g.label ? `<small>${escapeHtml(x.g.label)}</small>` : ''}<div>${x.used.map(o => chip(x.g, o)).join('')}</div></div>`).join('')}${extra || ''}</div>` : ''}` };
}
function lsFilterEmptyHtml() {
return `<div class="text-center py-6"><p class="text-sm text-ink/45 mb-2">${escapeHtml(tk('shop.filter.empty'))}</p><button type="button" class="text-sm text-pine underline" data-lsreset="1">${escapeHtml(tk('shop.filter.reset'))}</button></div>`;
}

function lsFilterBarHtml(l, items, groups) {
const imp = items.filter(i => lsItemImportant(l, i)).length;
const top = imp ? `<button type="button" class="ls-imp-top${lsImpTop() ? ' is-on' : ''}" data-lsimptop="1" aria-pressed="${lsImpTop() ? 'true' : 'false'}">⬆ ${escapeHtml(tk('lists.importantTop'))}</button>` : '';
const bar = lsFilterHtml(groups, items, listsSel, listsSelOpen, top);
listsSel = bar.sel;
const hint = imp && !listsSel.important ? `
    <button type="button" class="shop-imp-hint w-full mb-2.5" data-lsimp="1">
      <span class="shop-imp-hint-ico">${wxIcon('alert')}</span>
      <span class="flex-1 min-w-0 text-left">${escapeHtml(tk('lists.importantHint'))}</span>
      <span class="shop-imp-hint-n">${imp}</span>
      <span class="shop-imp-hint-go">${escapeHtml(tk('shop.importantShow'))}</span>
    </button>` : '';
return hint + bar.html;
}
function lsWhoHtml(m) {
if (!m) return '';
const color = (!m.color || m.color === 'transparent') ? '#9A9A92' : m.color;
return `<span class="ls-who" style="--who:${escapeHtml(color)}">${m.avatar ? escapeHtml(m.avatar) : '<i></i>'}${escapeHtml(memberLabel(m))}</span>`;
}
function lsIconHtml(l, small) {
const t = lsType(l.type);
return `<div class="ls-icon${small ? ' sm' : ''}" style="background:${lsColor(l)}">${escapeHtml(l.icon || t.icon)}</div>`;
}
function lsCommit() {
persistState();
if (currentView === 'lists') renderShoppingList();
}
function lsUpdateList(listId, fn) {
familyLists = familyLists.map(l => l.id === listId ? fn(l) : l);
}
function lsUpdateItem(listId, itemId, fn) {
lsUpdateList(listId, l => ({ ...l, items: l.items.map(i => i.id === itemId ? fn(i) : i) }));
}
 
function renderListsTabs() {
const html = lsTypes().map(t => {
const n = t.id === 'shopping' ? 0 : (t.addon ? t.count() : familyLists.filter(l => l.type === t.id && lsVisible(l)).length);
return `<button type="button" class="ls-tab${listsTab === t.id ? ' active' : ''}" data-ltab="${t.id}" role="tab" aria-selected="${listsTab === t.id}">${t.icon} ${escapeHtml(t.label)}${n ? `<b>${n}</b>` : ''}</button>`;
}).join('');
document.querySelectorAll('.lists-tabbar').forEach(bar => {
if (bar.dataset.html === html) return;


const scroll = bar.dataset.html === undefined ? 0 : bar.scrollLeft;
bar.innerHTML = html;
bar.dataset.html = html;


if (scroll) bar.scrollLeft = scroll;
const active = bar.querySelector('.ls-tab.active');


if (active) {
const token = bar._lsTabRaf = (bar._lsTabRaf || 0) + 1;
const centre = () => {
if (token !== bar._lsTabRaf || !active.isConnected || !bar.offsetParent) return;
const r = active.getBoundingClientRect(), br = bar.getBoundingClientRect();
if (r.left < br.left || r.right > br.right) bar.scrollLeft += (r.left - br.left) - (br.width - r.width) / 2;
};
if (typeof requestAnimationFrame === 'function') requestAnimationFrame(centre); else centre();
}
});
}
function listsSetTab(tab) {
tab = PINN_VOCAB.value('listType', String(tab || '')); 
if (!lsTypes().some(t => t.id === tab)) tab = 'shopping';
listsTab = tab;
lsPendingTab = '';
listsDetailId = null;
listsFilter = '';
lsItemFilterReset();
lsPlanFilterReset();
if (tab === 'shopping') {
currentShoppingListId = null;
currentShoppingPlanTaskId = null;
shoppingBackToPlanTaskId = null;
}
renderShoppingList();
document.querySelectorAll('#shoppingSection .overflow-y-auto').forEach(el => { el.scrollTop = 0; });
}
function lsOpenList(id) {
const l = lsGetList(id);
if (!l) return;
if (listsDetailId !== id) lsItemFilterReset();
listsTab = l.type;
listsDetailId = id;
listsFilter = '';
currentShoppingListId = null;
currentShoppingPlanTaskId = null;
shoppingBackToPlanTaskId = null;
const input = document.getElementById('listsAddInput');
if (input) input.value = '';
listsAddSectionValue = '';
renderShoppingList();
const sc = document.getElementById('listsDetailScroll');
if (sc) sc.scrollTop = 0;
}
function lsBackToOverview() {
listsDetailId = null;
listsFilter = '';
lsItemFilterReset();
const input = document.getElementById('listsAddInput');
input.value = '';
input.blur();
renderShoppingList();
}

function renderGenericLists() {
const ov = document.getElementById('listsOverview');
const dt = document.getElementById('listsDetail');
const l = listsDetailId ? lsGetList(listsDetailId) : null;
if (listsDetailId && (!l || l.type !== listsTab)) listsDetailId = null;
const inDetail = !!listsDetailId;
ov.classList.toggle('hidden', inDetail);
ov.classList.toggle('flex', !inDetail);
dt.classList.toggle('hidden', !inDetail);
dt.classList.toggle('flex', inDetail);
if (inDetail) lsRenderDetail(l);
else lsRenderOverview();
}
function lsHideGenericViews() {
['listsOverview', 'listsDetail'].forEach(id => {
const el = document.getElementById(id);
if (el) { el.classList.add('hidden'); el.classList.remove('flex'); }
});
}
 
function lsRenderOverview() {
const t = lsType(listsTab);
document.getElementById('listsIntro').textContent = t.intro || '';
document.getElementById('listsNewBtn').textContent = t.wish ? tk('lists.newWishBtn') : t.addon ? t.newLabel : tk('lists.newListBtn');
if (t.addon) {

document.getElementById('listsGrid').innerHTML = '';
t.render(document.getElementById('listsExtra'));
return;
}
const lists = lsListsOfType(t.id);
const cards = lists.map(l => {
const open = lsOpenItems(l);
let badge = open.length;
const impCount = lsImportantCount(l);
let sub = [];
if (l.date) sub.push('🗓️ ' + lsDateText(l.date));
if (t.wish && l.memberId && memberById(l.memberId)) sub.push(memberSelfTk(memberById(l.memberId), 'lists.ofPerson'));
if (t.gift && lsForName(l)) sub.push(tk('lists.forPerson', { name: lsForName(l) }));
if (l.privateTo) sub.push(tk('lists.onlyYouSmall'));
else if (t.gift && lsHiddenNames(l)) sub.push(tk('lists.hidden.small', { names: lsHiddenNames(l) }));
let extra = '';
if (t.progress && l.items.length) {
const done = l.items.filter(i => i.done).length;
const pct = Math.round(done / l.items.length * 100);
extra = `<div class="mt-auto"><div class="ls-bar${pct === 100 ? ' full' : ''}"><span style="width:${pct}%"></span></div><div class="text-[11px] text-ink/45 mt-1">${escapeHtml(tk('lists.progress', { done, n: l.items.length, word: t.doneWord || tk('lists.type.done') }))}</div></div>`;
} else if (t.gift && l.items.length) {
const sum = l.items.reduce((s, i) => s + (lsPrice(i.price) || 0), 0);
const got = l.items.filter(i => (i.status || 'idea') !== 'idea').length;
extra = `<div class="text-[11px] text-ink/50 mt-auto">${escapeHtml(tk('lists.giftProgress', { done: got, n: l.items.length }))}${sum ? ' · ' + lsMoney(sum) : ''}</div>`;
}
const preview = open.slice(0, extra ? 2 : 3).map(i => `<span class="block truncate">${escapeHtml(i.text)}</span>`).join('')
+ (open.length > (extra ? 2 : 3) ? `<span class="block text-ink/35">${escapeHtml(tk('shop.moreItems', { n: open.length - (extra ? 2 : 3) }))}</span>` : '');
return `
      <button type="button" class="ls-card relative text-left rounded-2xl bg-white border border-ink/10 shadow-sm hover:shadow-md hover:border-pine/40 transition p-4 pt-5 flex flex-col gap-3 min-h-[11rem] overflow-hidden select-none" data-lid="${escapeHtml(l.id)}">
        <span class="absolute top-0 left-0 right-0 h-1.5" style="background:${lsColor(l)}"></span>
        <div class="flex items-start justify-between gap-2">
          ${lsIconHtml(l)}
          <span class="flex items-center gap-1.5 shrink-0">
            ${impCount ? `<span class="shop-imp-badge" title="${escapeHtml(tk('lists.importantHint'))}">${wxIcon('alert', 'shop-imp-badge-i')}${impCount}</span>` : ''}
            ${badge ? `<span class="shrink-0 min-w-[1.75rem] h-7 px-2 rounded-full bg-pine text-white text-xs font-semibold grid place-items-center">${badge}</span>` : ''}
          </span>
        </div>
        <div class="min-w-0">
          <div class="font-head text-base leading-tight truncate">${escapeHtml(l.name || t.one)}</div>
          ${sub.length ? `<div class="text-[11px] text-ink/45 truncate">${escapeHtml(sub.join(' · '))}</div>` : ''}
        </div>
        ${preview ? `<div class="text-xs text-ink/55 leading-snug min-w-0">${preview}</div>` : (!extra ? '<div class="text-xs italic text-ink/35 mt-auto">' + escapeHtml(tk('shop.empty')) + '</div>' : '')}
        ${extra}
      </button>`;
}).join('');
const grid = document.getElementById('listsGrid');
grid.innerHTML = cards + `
    <button type="button" id="lsNewCard" class="rounded-2xl border-2 border-dashed border-ink/15 text-ink/40 hover:text-pine hover:border-pine transition p-4 min-h-[11rem] flex flex-col items-center justify-center gap-2 select-none">
      <span class="text-3xl leading-none">+</span>
      <span class="text-sm text-center">${escapeHtml(t.newOne)}</span>
    </button>`;
grid.querySelectorAll('.ls-card').forEach(c => c.addEventListener('click', () => lsOpenList(c.dataset.lid)));
document.getElementById('lsNewCard').addEventListener('click', () => lsOpenListModal(null));

const extraEl = document.getElementById('listsExtra');
extraEl.innerHTML = '';
if (t.gift) lsRenderPlanner(extraEl);
if (t.gift) {
const me = lsMyUserId();
const res = [];
familyLists.filter(l => l.type === 'wish' && lsVisible(l) && !lsIsOwner(l)).forEach(l => {
l.items.filter(i => (i.reservedBy && i.reservedBy === me) || lsJoined(i, me)).forEach(i => res.push({ l, i }));
});
if (res.length) {
extraEl.insertAdjacentHTML('beforeend', `<div class="ls-note mb-4"><div class="font-medium mb-1">${escapeHtml(tk('lists.reservedByYou'))}</div>${res.map(({ l, i }) => {
        const owner = l.memberId && memberById(l.memberId) ? memberLabel(memberById(l.memberId)) : (l.name || '');
        return `<button type="button" class="block text-left w-full py-0.5 hover:text-pine" data-wl="${escapeHtml(l.id)}">• ${escapeHtml(i.text)} <span class="text-ink/45">(${escapeHtml(owner)}${lsPrice(i.price) !== null ? ' · ' + lsMoney(lsPrice(i.price)) : ''})</span></button>`;
      }).join('')}</div>`);
extraEl.querySelectorAll('[data-wl]').forEach(b => b.addEventListener('click', () => lsOpenList(b.dataset.wl)));
}
}
}
 



function lsReservedBy(it) {
const ids = [it.reservedBy].concat((Array.isArray(it.coBy) ? it.coBy : []).filter(c => c && c.id).map(c => c.id));
return lsGiverNames(it).map((name, i) => {
const p = familyProfiles.find(x => x.id === ids[i]);
const m = p && p.member ? memberById(p.member) : null;
return m ? memberLabel(m) : name;
});
}
function lsPlannerRows() {
const meM = currentMember();
const meKey = meM ? normalizeForGrouping(memberLabelRaw(meM)) : '';
const rows = [];
familyLists.filter(l => l.type === 'gift' && lsVisible(l)).map(lsView).forEach(l => {
l.items.forEach(it => {
if ((it.status || 'idea') === 'given' || !it.text) return;
const name = lsRecipient(it) || lsForName(l);
if (!name || normalizeForGrouping(name) === meKey) return;
const st = LS_GIFT_STATUS.find(x => x.id === (it.status || 'idea')) || LS_GIFT_STATUS[0];
rows.push({ l, name, text: it.text, givers: lsGiver(it) ? [lsGiver(it)] : [], state: st.id, status: st.icon + ' ' + st.label, important: !!it.important, price: lsPrice(it.price) });
});
});
familyLists.filter(l => l.type === 'wish' && lsVisible(l) && !lsIsOwner(l) && l.memberId && memberById(l.memberId)).forEach(l => {
l.items.forEach(it => {
if (!it.reservedBy || !it.text) return;
rows.push({ l, name: memberLabel(memberById(l.memberId)), text: it.text, givers: lsReservedBy(it), state: 'reserved', status: '⭐ ' + tk('lists.reserved'), important: !!it.important, price: lsPrice(it.price) });
});
});
return rows;
}
function lsPlannerFilterGroups(rows) {
const states = LS_GIFT_STATUS.filter(x => x.id !== 'given').map(x => ({ v: x.id, label: x.icon + ' ' + x.label })).concat({ v: 'reserved', label: '⭐ ' + tk('lists.reserved') });
return lsGiftGroups(rows, { givers: r => r.givers, to: r => r.name, state: r => r.state }, states)
.concat({ id: 'important', label: '', options: [{ v: '1', label: tk('lists.filter.important'), imp: true }], of: r => (r.important ? ['1'] : []) });
}
function lsPlannerGroups(rows) {
const groups = new Map();
rows.forEach(r => {
const key = normalizeForGrouping(r.name);
if (!groups.has(key)) groups.set(key, { key, name: r.name, rows: [], sum: 0, days: null, date: '' });
const g = groups.get(key);
g.rows.push({ lid: r.l.id, text: r.text, giver: r.givers.join(', '), status: r.status });
g.sum += r.price || 0;
const d = lsDaysUntil(r.l.date);
if (d !== null && d >= 0 && (g.days === null || d < g.days)) { g.days = d; g.date = r.l.date; }
});
return [...groups.values()]
.sort((a, b) => ((a.days === null) - (b.days === null)) || (a.days - b.days) || a.name.localeCompare(b.name));
}
function lsRenderPlanner(el) {
const all = lsPlannerRows();
if (!all.length) return;
const filterGroups = lsPlannerFilterGroups(all);
const bar = lsFilterHtml(filterGroups, all, listsPlanSel, listsPlanSelOpen);
listsPlanSel = bar.sel;
const rows = all.filter(r => lsFilterMatch(filterGroups, listsPlanSel, r));
const groups = lsPlannerGroups(rows);
const total = rows.length;
const body = groups.map(g => {
const head = `<div class="ls-plan-head"><b>${escapeHtml(g.name)}</b>${g.days !== null ? `<span>🗓️ ${escapeHtml(lsDateText(g.date))}</span>` : ''}${g.sum ? `<span>💶 ${escapeHtml(lsMoney(g.sum))}</span>` : ''}</div>`;
const rows = g.rows.map(r => `<button type="button" class="ls-plan-row" data-pl="${escapeHtml(r.lid)}"><span class="ls-plan-text">${escapeHtml(r.text)}</span><span class="ls-plan-meta">${escapeHtml(r.giver ? (r.giver === tk('member.me') ? tk('lists.giver.byMe') : tk('lists.giver.by', { name: r.giver })) : tk('lists.planner.open'))} · ${escapeHtml(r.status)}</span></button>`).join('');
return `<div class="ls-plan-grp">${head}${rows}</div>`;
}).join('');
el.insertAdjacentHTML('beforeend', `<details class="ls-plan mb-4" open><summary>${escapeHtml(tk('lists.planner.title'))} <small>${escapeHtml(tk('lists.planner.count', { n: total }))}</small></summary><p class="ls-plan-hint">${escapeHtml(tk('lists.planner.hint'))}</p>${bar.html}${body || lsFilterEmptyHtml()}</details>`);
el.querySelectorAll('[data-lsg]').forEach(b => b.addEventListener('click', () => { listsPlanSel = lsSelToggle(listsPlanSel, b.dataset.lsg, b.dataset.lsv); renderShoppingList(); }));
el.querySelectorAll('[data-lsreset]').forEach(b => b.addEventListener('click', () => { lsPlanFilterReset(); renderShoppingList(); }));
el.querySelectorAll('[data-lsfbtn]').forEach(b => b.addEventListener('click', () => { listsPlanSelOpen = !listsPlanSelOpen; renderShoppingList(); }));
el.querySelectorAll('[data-pl]').forEach(b => b.addEventListener('click', () => lsOpenList(b.dataset.pl)));
}
 
function lsGroupItems(l, items) {
const t = lsType(l.type);
const order = [];
const map = new Map();
const keyOf = i => t.gift ? lsRecipient(i) : (t.sections ? (i.section || '') : '');
l.items.forEach(i => { const k = keyOf(i); if (!map.has(k)) { map.set(k, []); order.push(k); } });
items.forEach(i => map.get(keyOf(i)).push(i));
if (t.members) {
const pos = new Map(members.map((m, idx) => [m.id, idx]));
map.forEach(arr => {
const idx = new Map(arr.map((i, n) => [i.id, n]));
arr.sort((a, b) => {
const pa = a.memberId ? (pos.has(a.memberId) ? pos.get(a.memberId) + 1 : 999) : 0;
const pb = b.memberId ? (pos.has(b.memberId) ? pos.get(b.memberId) + 1 : 999) : 0;
return pa - pb || idx.get(a.id) - idx.get(b.id);
});
});
}

const named = order.filter(k => k);
const groups = t.gift ? [...named, ''] : ['', ...named];
const out = groups.filter(k => map.has(k) && map.get(k).length).map(k => ({ key: k, items: map.get(k) }));

if (lsImpTop()) {
const imp = [];
out.forEach(g => { g.items = g.items.filter(i => { if (lsItemImportant(l, i)) { imp.push(i); return false; } return true; }); });
if (imp.length) return [{ key: LS_IMP_GROUP, items: imp }, ...out.filter(g => g.items.length)];
}
return out;
}
function lsRowHtml(l, it) {
const t = lsType(l.type);
const owner = t.wish && lsIsOwner(l);
const m = it.memberId ? memberById(it.memberId) : null;
const done = t.gift ? (it.status === 'given') : (!t.wish && !!it.done);
let left = '';
if (t.gift) {
const st = LS_GIFT_STATUS.find(s => s.id === (it.status || 'idea')) || LS_GIFT_STATUS[0];
left = `<button type="button" class="ls-status" data-act="status" data-iid="${escapeHtml(it.id)}" title="${escapeHtml(tk('lists.gift.nextStep', { status: st.label }))}" aria-label="${escapeHtml(tk('lists.gift.statusLabel', { status: st.label }))}">${st.icon}</button>`;
} else if (!t.wish) {
left = `<button type="button" class="ls-check${it.done ? ' on' : ''}" data-act="toggle" data-iid="${escapeHtml(it.id)}" aria-label="${escapeHtml(it.done ? tk('lists.untick') : tk('lists.tick'))}">✓</button>`;
}
const sub = [];
if (t.members && m && listsFilter !== it.memberId) sub.push(lsWhoHtml(m));
if (t.gift) {
const st = LS_GIFT_STATUS.find(s => s.id === (it.status || 'idea')) || LS_GIFT_STATUS[0];
sub.push(escapeHtml(st.label));
}
if (t.gift && lsGiver(it)) sub.push(escapeHtml(it.giverId && memberById(it.giverId) ? memberSelfTk(memberById(it.giverId), 'lists.giver.by') : tk('lists.giver.by', { name: lsGiver(it) })));
if (it.note) sub.push(escapeHtml(it.note));
if (it.shopListId && !it.done) {
const sl = getShoppingList(it.shopListId);
sub.push('🛒 ' + escapeHtml(sl ? sl.name : tk('lists.onShoppingList')));
}
if (t.wish && !owner && it.reservedBy && (it.reservedBy !== lsMyUserId() || (it.coBy && it.coBy.length))) sub.push(escapeHtml(tk('lists.reservedBy', { name: lsGiverNames(it).join(', ') })));
let right = '';
const price = lsPrice(it.price);
if (price !== null) right += `<span class="ls-price">${lsMoney(price)}</span>`;
if (it.link) right += `<a class="ls-link" href="${escapeHtml(lsSafeLink(it.link))}" target="_blank" rel="noopener noreferrer" aria-label="${escapeHtml(tk('lists.openLink'))}" title="${escapeHtml(tk('lists.openLink'))}">↗</a>`;
if (t.wish && !owner) {
if (it.reservedBy === lsMyUserId()) right += `<button type="button" class="ls-reserve mine" data-act="reserve" data-iid="${escapeHtml(it.id)}">${escapeHtml(tk('lists.youGetIt'))}</button>`;
else if (!it.reservedBy) right += `<button type="button" class="ls-reserve" data-act="reserve" data-iid="${escapeHtml(it.id)}">${escapeHtml(tk('lists.reserve'))}</button>`;
else if (lsJoined(it, lsMyUserId())) right += `<button type="button" class="ls-reserve mine" data-act="join" data-iid="${escapeHtml(it.id)}">${escapeHtml(tk('lists.joined'))}</button>`;
else right += `<button type="button" class="ls-reserve" data-act="join" data-iid="${escapeHtml(it.id)}">${escapeHtml(tk('lists.join'))}</button>`;
}
const imp = lsItemImportant(l, it);
return `
    <div class="ls-row${done ? ' done' : ''}${imp ? ' is-important' : ''}">
      ${left}
      <button type="button" class="ls-body" data-act="edit" data-iid="${escapeHtml(it.id)}">
        <span class="ls-main">${imp ? `<span class="shop-imp-ico" role="img" aria-label="${escapeHtml(tk('shop.filter.important'))}">${wxIcon('alert')}</span>` : ''}${escapeHtml(it.text)}</span>
        ${sub.length ? `<span class="ls-sub">${sub.join('<span aria-hidden="true">·</span>')}</span>` : ''}
      </button>
      ${right}
    </div>`;
}
function lsRenderDetail(l) {
const t = lsType(l.type);
const owner = t.wish && lsIsOwner(l);
document.getElementById('listsDetailIcon').innerHTML = lsIconHtml(l, true);
document.getElementById('listsDetailTitle').textContent = l.name || t.one;

const chipsEl = document.getElementById('listsDetailChips');
const chips = [];
let items = l.items.slice();
if (t.members) {
const ids = new Set(l.items.map(i => i.memberId).filter(id => id && memberById(id)));
if (listsFilter && listsFilter !== '_shared' && !ids.has(listsFilter)) listsFilter = '';
if (ids.size) {
const cnt = arr => arr.filter(i => !i.done).length;
chips.push(`<button type="button" class="pw-chip${!listsFilter ? ' active' : ''}" data-lf="">${escapeHtml(tk('lists.filterAll'))} <b>${cnt(l.items)}</b></button>`);
members.filter(m => ids.has(m.id)).forEach(m => {
chips.push(`<button type="button" class="pw-chip${listsFilter === m.id ? ' active' : ''}" data-lf="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))} <b>${cnt(l.items.filter(i => i.memberId === m.id))}</b></button>`);
});
const shared = l.items.filter(i => !i.memberId || !memberById(i.memberId));
if (shared.length) chips.push(`<button type="button" class="pw-chip${listsFilter === '_shared' ? ' active' : ''}" data-lf="_shared">${escapeHtml(tk('lists.shared'))} <b>${cnt(shared)}</b></button>`);
} else listsFilter = '';
if (listsFilter === '_shared') items = items.filter(i => !i.memberId || !memberById(i.memberId));
else if (listsFilter) items = items.filter(i => i.memberId === listsFilter);
}
if (t.progress && l.items.some(i => i.done)) {
chips.push(`<button type="button" class="pw-chip${listsHideDone ? ' active' : ''}" data-lhide="1">${listsHideDone ? escapeHtml(tk('lists.showAll')) : '🙈 ' + escapeHtml(t.hideWord || tk('lists.type.hideDone'))}</button>`);
}
chipsEl.innerHTML = chips.join('');
chipsEl.style.display = chips.length ? '' : 'none';

const meta = [];
if (tripValid(l)) meta.push(lsTripCardHtml(l));
else if (l.date) meta.push(`<div class="ls-sum"><span>🗓️ ${escapeHtml(t.date || tk('lists.modal.date'))}: ${escapeHtml(lsDateText(l.date))}</span></div>`);
if (t.progress && items.length) {
const done = items.filter(i => i.done).length;
const pct = Math.round(done / items.length * 100);
meta.push(`<div><div class="ls-bar${pct === 100 ? ' full' : ''}"><span style="width:${pct}%"></span></div><div class="ls-sum mt-1"><span>${escapeHtml(tk('lists.progress', { done, n: items.length, word: t.doneWord || tk('lists.type.done') }))}${pct === 100 ? ' 🎉' : ''}</span></div></div>`);
}
if (t.gift && l.items.length) {
const sum = l.items.reduce((s, i) => s + (lsPrice(i.price) || 0), 0);
const got = l.items.filter(i => (i.status || 'idea') !== 'idea').length;
meta.push(`<div class="ls-sum"><span>🎁 ${escapeHtml(tk('lists.giftProgress', { done: got, n: l.items.length }))}</span>${sum ? `<span>💶 ${lsMoney(sum)}</span>` : ''}</div>`);
}
if (t.wish) {
const who = l.memberId && memberById(l.memberId) ? memberLabel(memberById(l.memberId)) : tk('lists.thePerson');
meta.push(owner
? `<div class="ls-note">${escapeHtml(tk('lists.wishOwnerNote'))}</div>`
: `<div class="ls-note">${escapeHtml(tk('lists.wishOthersNote', { name: who }))}</div>`);
}
if (l.privateTo) meta.push('<div class="ls-sum"><span>' + escapeHtml(tk('lists.modal.private')) + '</span></div>');
const metaEl = document.getElementById('listsDetailMeta');
metaEl.innerHTML = meta.join('');
metaEl.classList.toggle('hidden', !meta.length);

let shown = items;
const filterGroups = lsFilterGroups(l, items);
const filterBar = l.items.length ? lsFilterBarHtml(l, items, filterGroups) : '';
const filtered = lsSelCount(listsSel) > 0;

if (t.progress && listsHideDone && !(listsSel.state || []).includes('done')) shown = shown.filter(i => !i.done);
const unfiltered = shown.length;
if (filtered) shown = shown.filter(i => lsFilterMatch(filterGroups, listsSel, i));
const groups = lsGroupItems(l, shown);
const showHeads = groups.length > 1 || (groups.length === 1 && groups[0].key);
const content = document.getElementById('listsDetailContent');
const filteredEmpty = filtered && unfiltered && !shown.length ? lsFilterEmptyHtml() : '';

const tpBtn = l.type === 'pack' && !isCurrentUserGuest()
? `<div class="flex justify-start mb-2"><button type="button" class="ls-imp-top" data-lstp="1">💊 ${escapeHtml(tk('qdone.tpButton'))}</button></div>` : '';
content.innerHTML = tpBtn + filterBar + filteredEmpty + groups.map(g => {
let head = '';
if (showHeads) {
if (g.key === LS_IMP_GROUP) return `<div class="ls-sec ls-sec-imp"><span>❗ ${escapeHtml(tk('lists.filter.important'))}</span><b>${g.items.length}</b></div>` + g.items.map(i => lsRowHtml(l, i)).join('');
const label = g.key || (t.gift ? tk('lists.noRecipient') : tk('lists.general'));
let right = '';
if (t.gift) { const s = g.items.reduce((a, i) => a + (lsPrice(i.price) || 0), 0); right = s ? lsMoney(s) : ''; }
else if (t.progress) {
const all = items.filter(i => (i.section || '') === g.key);
right = `${all.filter(i => i.done).length}/${all.length}`;
}
head = `<div class="ls-sec"><span>${escapeHtml(t.gift && g.key ? tk('lists.forPerson', { name: label }) : label)}</span>${right ? `<b>${escapeHtml(right)}</b>` : ''}</div>`;
}
return head + g.items.map(i => lsRowHtml(l, i)).join('');
}).join('');

if (typeof attachIngredientLongPress === 'function') content.querySelectorAll('.ls-body[data-act="edit"]').forEach(b => {
attachIngredientLongPress(b, () => {
b.dataset.lsLong = '1';
const it = l.items.find(i => i.id === b.dataset.iid);
if (it) lsQuickSheet(it.text, !!it.important, () => lsToggleImportant(l.id, it.id), () => lsOpenItemModal(l.id, it.id));
});
});
const empty = document.getElementById('listsDetailEmpty');
const hasRows = groups.some(g => g.items.length) || !!filteredEmpty;
empty.classList.toggle('hidden', hasRows);
if (!hasRows) {
empty.innerHTML = PinnUI.state({ icon: '📝', text: escapeHtml(!l.items.length
? (t.wish ? (owner ? tk('lists.wishEmptyOwner') : tk('lists.wishEmpty')) : tk('lists.emptyAdd'))
: (listsHideDone ? tk('lists.allDone', { word: t.doneWord || tk('lists.type.done') }) : tk('lists.nothingHere'))) });
}

const acts = [];
const btn = (id, label) => `<button type="button" data-lact="${id}" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/60 hover:text-pine hover:border-pine transition">${label}</button>`;
if (l.items.length) acts.push(btn('copy', escapeHtml(tk('lists.act.copy'))));
if (l.items.length && navigator.share) acts.push(btn('share', escapeHtml(tk('shop.share'))));
if (t.progress && l.items.some(i => i.done)) acts.push(btn('reset', escapeHtml(tk('lists.act.reset'))));
if (t.gift && l.items.some(i => i.status === 'given')) acts.push(btn('cleargift', escapeHtml(tk('lists.act.clearGiven'))));
if ((t.id === 'pack' || t.id === 'check' || t.id === 'idea') && l.items.length) acts.push(btn('tpl', escapeHtml(tk('lists.act.saveTpl'))));
const actsEl = document.getElementById('listsDetailActions');
actsEl.innerHTML = acts.join('');
actsEl.classList.toggle('hidden', !acts.length);
actsEl.classList.toggle('flex', !!acts.length);

const sel = document.getElementById('listsAddSection');
const input = document.getElementById('listsAddInput');
input.placeholder = t.wish ? (owner ? tk('lists.ph.iWish') : tk('lists.ph.addWish')) : t.gift ? (l.forName ? tk('lists.ph.giftFor', { name: l.forName }) : tk('lists.ph.gift')) : tk('lists.addPlaceholder');
if (t.sections) {
const secs = [...new Set(l.items.map(i => i.section || '').filter(Boolean))];
if (listsAddSectionValue && !secs.includes(listsAddSectionValue)) secs.push(listsAddSectionValue);
sel.innerHTML = `<option value="">${escapeHtml(secs.length ? tk('lists.general') : tk('lists.sectionDots'))}</option>`
+ secs.map(s => `<option value="${escapeHtml(s)}">${escapeHtml(s)}</option>`).join('')
+ '<option value="__new">' + escapeHtml(tk('lists.newSection')) + '</option>';
sel.value = listsAddSectionValue;
sel.classList.remove('hidden');
} else {
sel.classList.add('hidden');
}
}


var LS_TP_BASICS = ['lists.t.i.plastersBandages', 'qdone.tp.painFever', 'qdone.tp.diarrhoea', 'qdone.tp.travelSickness', 'qdone.tp.allergy',
'lists.t.i.disinfectant', 'lists.t.i.thermometer', 'lists.t.i.tickTweezers', 'lists.t.i.insectRepellent2', 'lists.t.i.sunscreen'];
async function lsOpenTravelPharmacy(listId) {
const l = lsGetList(listId);
if (!l || typeof fzOpenModal2 !== 'function') return;
let meds = [];
try {
const got = await paCall('health.travelMeds');
meds = (Array.isArray(got) ? got : []).filter(x => x && x.med && x.med.name && memberById(x.mid));
} catch (e) {   }
const have = new Set(l.items.map(i => String(i.text || '').toLowerCase()));
const row = (id, label, sub, checked, warn) => `<label class="flex items-start gap-2.5 py-1.5 cursor-pointer">
      <input type="checkbox" data-tp="${escapeHtml(id)}" ${checked ? 'checked' : ''} class="shrink-0 w-4 h-4 mt-0.5" />
      <span class="min-w-0"><span class="block text-sm">${escapeHtml(label)}</span>${sub ? `<span class="block text-[11px] ${warn ? 'text-red-600 font-medium' : 'text-ink/45'}">${escapeHtml(sub)}</span>` : ''}</span></label>`;
const render = () => {
const days = Math.max(1, Math.min(90, parseInt(fzVal('tpDays'), 10) || 7));
document.getElementById('tpMeds').innerHTML = meds.length ? meds.map((x, n) => {
const who = memberLabel(memberById(x.mid));
const need = x.info && x.info.perDay > 0 ? Math.ceil(x.info.perDay * days) : 0;
const short = x.info && need > 0 && x.info.left < need;
const sub = [who, need ? tk('qdone.tpNeed', { n: need }) : '', short ? tk('qdone.tpShort', { left: x.info.left }) : ''].filter(Boolean).join(' · ');
return row('m' + n, x.med.name + (x.med.dose ? ' ' + x.med.dose : ''), sub, true, short);
}).join('') : `<p class="text-xs text-ink/45 italic py-1">${escapeHtml(tk('qdone.tpNoMeds'))}</p>`;
};
fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">💊 ${escapeHtml(tk('qdone.tpTitle'))}</h3>
    <p class="text-[11px] text-ink/45 mb-3">${escapeHtml(tk('qdone.tpIntro'))}</p>
    ${fzIn('tpDays', tk('qdone.tpDays'), '7', { mode: 'numeric', max: 2 })}
    <div class="text-[11px] uppercase tracking-wide text-ink/40 mt-1">${escapeHtml(tk('qdone.tpMedsHead'))}</div>
    <div id="tpMeds" class="mb-2"></div>
    <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('qdone.tpBasicsHead'))}</div>
    <div class="mb-1">${LS_TP_BASICS.map((k, n) => row('b' + n, tk(k), '', !have.has(tk(k).toLowerCase()), false)).join('')}</div>
    <div class="flex items-center gap-2 mt-3">
      <div class="flex-1"></div>
      <button type="button" id="tpCancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${tk('common.cancel')}</button>
      <button type="button" id="tpSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90">${escapeHtml(tk('qdone.tpAdd'))}</button>
    </div>`, (body) => {
render();
document.getElementById('tpDays').addEventListener('input', render);
document.getElementById('tpCancel').addEventListener('click', fzCloseModal2);
document.getElementById('tpSave').addEventListener('click', () => {
const days = Math.max(1, Math.min(90, parseInt(fzVal('tpDays'), 10) || 7));
const on = id => { const cb = body.querySelector(`[data-tp="${id}"]`); return !!(cb && cb.checked); };
const section = tk('qdone.tpTitle');
const now = Date.now();
const add = [];
meds.forEach((x, n) => {
if (!on('m' + n)) return;
const need = x.info && x.info.perDay > 0 ? Math.ceil(x.info.perDay * days) : 0;
const it = { id: lsId('fi'), text: x.med.name + (x.med.dose ? ' ' + x.med.dose : '') + (need ? ' · ' + need + '×' : ''), done: false, createdAt: now + add.length, section, memberId: x.mid };
if (x.info && need > 0 && x.info.left < need) { it.important = true; it.note = tk('qdone.tpShort', { left: x.info.left }); }
add.push(it);
});
LS_TP_BASICS.forEach((k, n) => { if (on('b' + n)) add.push({ id: lsId('fi'), text: tk(k), done: false, createdAt: now + add.length, section }); });
fzCloseModal2();
if (!add.length) return;
lsUpdateList(l.id, x => ({ ...x, items: [...x.items, ...add] }));
lsCommit();
finShowToast(tk('qdone.tpAdded', { n: add.length }));
});
});
}
function lsAddFromBar() {
const l = lsGetList(listsDetailId);
if (!l) return;
const t = lsType(l.type);
const input = document.getElementById('listsAddInput');
const parts = input.value.split(/\n|;/).map(s => s.trim()).filter(Boolean);
if (!parts.length) { input.focus(); return; }
const now = Date.now();
const add = parts.map((text, n) => {
const it = { id: lsId('fi'), text, done: false, createdAt: now + n };
if (t.sections && listsAddSectionValue) it.section = listsAddSectionValue;
if (t.members && listsFilter && listsFilter !== '_shared') it.memberId = listsFilter;
if (t.gift) { it.status = 'idea'; if (l.forName) it.forName = l.forName; if (l.contactId) it.contactId = l.contactId; }
return it;
});
lsUpdateList(l.id, x => ({ ...x, items: [...x.items, ...add] }));
input.value = '';
lsCommit();
const sc = document.getElementById('listsDetailScroll');
if (sc && !listsAddSectionValue) setTimeout(() => { sc.scrollTop = sc.scrollHeight; }, 30);
}
function lsListAsText(l) {
const t = lsType(l.type);
const lines = [l.name || t.one];
if (l.date) lines.push(`${t.date || tk('lists.modal.date')}: ${lsDateText(l.date)}`);
const owner = t.wish && lsIsOwner(l);
lsGroupItems(l, l.items).forEach(g => {
lines.push('');
if (g.key) lines.push((t.gift ? tk('lists.forHead', { name: g.key }) : g.key) + ':');
g.items.forEach(i => {
const m = i.memberId ? memberById(i.memberId) : null;
const box = t.gift ? ((LS_GIFT_STATUS.find(s => s.id === (i.status || 'idea')) || LS_GIFT_STATUS[0]).icon + ' ')
: t.wish ? '• ' : (i.done ? '☑ ' : '☐ ');
const extra = [t.members && m ? memberLabel(m) : '', lsPrice(i.price) !== null ? lsMoney(lsPrice(i.price)) : '', i.note || '', i.link ? lsSafeLink(i.link) : '',
(t.wish && !owner && i.reservedBy) ? tk('lists.reserved') : ''].filter(Boolean);
lines.push(box + i.text + (extra.length ? ' (' + extra.join(', ') + ')' : ''));
});
});
return lines.join('\n').replace(/\n{3,}/g, '\n\n');
}
function lsDetailAction(act) {
const l = lsGetList(listsDetailId);
if (!l) return;
const t = lsType(l.type);
if (act === 'copy') {
const text = lsListAsText(l);
const done = () => {
const b = document.querySelector('#listsDetailActions [data-lact="copy"]');
if (b) { b.textContent = tk('shop.copiedCheck'); setTimeout(() => { if (b.isConnected) b.textContent = tk('lists.act.copy'); }, 1800); }
};
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => {});
else {
const ta = document.createElement('textarea');
ta.value = text; document.body.appendChild(ta); ta.select();
try { document.execCommand('copy'); done(); } catch (e) {   }
ta.remove();
}
} else if (act === 'share') {
navigator.share({ title: l.name || t.one, text: lsListAsText(l) }).catch(() => {});
} else if (act === 'reset') {
if (!confirm(tk('lists.confirmReset'))) return;
lsUpdateList(l.id, x => ({ ...x, items: x.items.map(i => i.done ? { ...i, done: false } : i) }));
listsHideDone = false;
lsCommit();
} else if (act === 'cleargift') {
if (!confirm(tk('lists.confirmClearGiven'))) return;
lsUpdateList(l.id, x => ({ ...x, items: x.items.filter(i => i.status !== 'given') }));
lsCommit();
} else if (act === 'tpl') {
lsSaveAsTemplate(l);
}
}
function lsSaveAsTemplate(l) {
const name = prompt(tk('lists.tplNamePrompt'), l.name || '');
if (name === null) return;
const clean = name.trim() || l.name || tk('lists.ownTemplate');
const secOrder = [];
const secMap = new Map();
l.items.forEach(i => {
const s = i.section || '';
if (!secMap.has(s)) { secMap.set(s, []); secOrder.push(s); }
const arr = secMap.get(s);
const personal = !!(i.memberId && memberById(i.memberId));
const found = arr.find(x => x.text === i.text);
if (found) { found.personal = found.personal || personal; return; }
arr.push({ text: i.text, personal });
});
const tpl = { id: lsId('lt'), type: l.type, icon: l.icon || lsType(l.type).icon, name: clean, sections: secOrder.map(s => [s, secMap.get(s)]), createdAt: Date.now() };
const existing = listTemplates.find(x => x.type === l.type && x.name.toLowerCase() === clean.toLowerCase());
if (existing) {
if (!confirm(tk('lists.tplExists', { name: existing.name }))) return;
listTemplates = listTemplates.map(x => x.id === existing.id ? { ...tpl, id: existing.id } : x);
} else {
listTemplates = [...listTemplates, tpl];
}
persistState();
const b = document.querySelector('#listsDetailActions [data-lact="tpl"]');
if (b) { b.textContent = tk('lists.tplSaved'); setTimeout(() => { if (b.isConnected) b.textContent = tk('lists.act.saveTpl'); }, 2200); }
}
function lsRowAction(act, itemId) {
const l = lsGetList(listsDetailId);
if (!l) return;
const t = lsType(l.type);
const it = l.items.find(i => i.id === itemId);
if (!it) return;
if (act === 'toggle') {
lsUpdateItem(l.id, itemId, i => ({ ...i, done: !i.done }));
lsCommit();
} else if (act === 'status') {
const idx = LS_GIFT_STATUS.findIndex(s => s.id === (it.status || 'idea'));
const next = LS_GIFT_STATUS[(idx + 1) % LS_GIFT_STATUS.length];
lsUpdateItem(l.id, itemId, i => ({ ...i, status: next.id }));
lsCommit();
} else if (act === 'reserve') {
if (!t.wish || lsIsOwner(l)) return;
const me = lsMyUserId();
if (it.reservedBy && it.reservedBy !== me) return;
if (it.reservedBy === me) {
if (!confirm(tk('lists.confirmUnreserve', { name: it.text }))) return;
lsUpdateItem(l.id, itemId, i => {
const c = { ...i };
delete c.reservedBy; delete c.reservedName;

const rest = (Array.isArray(i.coBy) ? i.coBy : []).filter(x => x && x.id);
if (rest.length) { c.reservedBy = rest[0].id; c.reservedName = rest[0].name; c.coBy = rest.slice(1); }
if (!c.coBy || !c.coBy.length) delete c.coBy;
return c;
});
} else {
lsUpdateItem(l.id, itemId, i => ({ ...i, reservedBy: me, reservedName: lsMyName() }));
}
lsCommit();
} else if (act === 'join') {

if (!t.wish || lsIsOwner(l) || !it.reservedBy) return;
const me = lsMyUserId();
if (it.reservedBy === me) return;
lsUpdateItem(l.id, itemId, i => {
const c = { ...i };
const have = (Array.isArray(i.coBy) ? i.coBy : []).filter(x => x && x.id);
const next = have.some(x => x.id === me) ? have.filter(x => x.id !== me) : [...have, { id: me, name: lsMyName() }];
if (next.length) c.coBy = next; else delete c.coBy;
return c;
});
lsCommit();
} else if (act === 'edit') {
lsOpenItemModal(l.id, itemId);
}
}
 
(function initFamilyLists() {
document.getElementById('shoppingSection').addEventListener('click', (e) => {
const tab = e.target.closest('[data-ltab]');
if (tab) { listsSetTab(tab.dataset.ltab); return; }
});
document.getElementById('listsNewBtn').addEventListener('click', () => { const t = lsType(listsTab); if (t.addon && t.id === listsTab) t.create(); else lsOpenListModal(null); });
document.getElementById('listsBackBtn').addEventListener('click', lsBackToOverview);
document.getElementById('listsEditBtn').addEventListener('click', () => { if (listsDetailId) lsOpenListModal(listsDetailId); });
document.getElementById('listsDetailChips').addEventListener('click', (e) => {
const f = e.target.closest('[data-lf]');
if (f) { listsFilter = f.dataset.lf; renderShoppingList(); return; }
if (e.target.closest('[data-lhide]')) { listsHideDone = !listsHideDone; renderShoppingList(); }
});
document.getElementById('listsDetailContent').addEventListener('click', (e) => {
const b = e.target.closest('[data-act]');
if (b && b.dataset.lsLong) { delete b.dataset.lsLong; return; } 
if (b) { lsRowAction(b.dataset.act, b.dataset.iid); return; }

const f = e.target.closest('[data-lsg]');
if (f) { listsSel = lsSelToggle(listsSel, f.dataset.lsg, f.dataset.lsv); renderShoppingList(); return; }
if (e.target.closest('[data-lsreset]')) { lsItemFilterReset(); renderShoppingList(); return; }
if (e.target.closest('[data-lsfbtn]')) { listsSelOpen = !listsSelOpen; renderShoppingList(); return; }
if (e.target.closest('[data-lstp]')) { lsOpenTravelPharmacy(listsDetailId); return; }
if (e.target.closest('[data-lsimptop]')) { lsSetImpTop(!lsImpTop()); renderShoppingList(); return; }
if (e.target.closest('[data-lsimp]')) {
listsSel = { important: ['1'] };
listsSelOpen = true;
renderShoppingList();
const sc = document.getElementById('listsDetailScroll');
if (sc) sc.scrollTop = 0;
}
});
document.getElementById('listsDetailActions').addEventListener('click', (e) => {
const b = e.target.closest('[data-lact]');
if (b) lsDetailAction(b.dataset.lact);
});
const input = document.getElementById('listsAddInput');
input.addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); lsAddFromBar(); }
});

input.addEventListener('paste', (e) => {
const text = (e.clipboardData || window.clipboardData).getData('text');
if (!text || !/\n/.test(text.trim())) return;
e.preventDefault();
input.value = text.split(/\r?\n/).map(s => s.replace(/^\s*([-•*☐☑✓]|\d+[.)])\s*/, '').trim()).filter(Boolean).join(';');
lsAddFromBar();
});

const addBtn = document.getElementById('listsAddBtn');
addBtn.addEventListener('mousedown', (e) => e.preventDefault());
addBtn.addEventListener('click', () => {
const had = document.activeElement === input;
lsAddFromBar();
if (had) input.focus();
});
document.getElementById('listsAddSection').addEventListener('change', (e) => {
if (e.target.value === '__new') {
const name = (prompt(tk('lists.newSectionPrompt'), '') || '').trim();
listsAddSectionValue = name;
renderShoppingList();
if (name) input.focus();
return;
}
listsAddSectionValue = e.target.value;
});

document.getElementById('lsListClose').addEventListener('click', () => attemptCloseModal('lsListModal', lsCloseListModal));
document.getElementById('lsListCancelBtn').addEventListener('click', () => attemptCloseModal('lsListModal', lsCloseListModal));
document.getElementById('lsListBackBtn').addEventListener('click', () => { if (lsListCtx) { lsListCtx.tpl = null; lsListCtx.persons = []; lsListCtx.nameAuto = true; lsRenderTplPane(); } });
document.getElementById('lsListSaveBtn').addEventListener('click', lsSaveListFromModal);
document.getElementById('lsListDeleteBtn').addEventListener('click', lsDeleteListFromModal);
document.getElementById('lsListName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); lsSaveListFromModal(); } });
wireModalOutsideClick('lsListModal', lsCloseListModal);

document.getElementById('lsItemClose').addEventListener('click', () => attemptCloseModal('lsItemModal', lsCloseItemModal));
document.getElementById('lsItemCancelBtn').addEventListener('click', () => attemptCloseModal('lsItemModal', lsCloseItemModal));
document.getElementById('lsItemSaveBtn').addEventListener('click', lsSaveItemFromModal);
document.getElementById('lsItemImportant').addEventListener('change', (e) => document.getElementById('lsItemImportantRow').classList.toggle('is-on', e.target.checked));
document.getElementById('lsItemDeleteBtn').addEventListener('click', lsDeleteItemFromModal);
document.getElementById('lsItemShopBtn').addEventListener('click', lsOpenShopModal);
document.getElementById('lsItemText').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); lsSaveItemFromModal(); } });
wireModalOutsideClick('lsItemModal', lsCloseItemModal);

const closeShop = () => document.getElementById('lsShopModal').classList.add('hidden');
document.getElementById('lsShopClose').addEventListener('click', closeShop);
document.getElementById('lsShopModal').addEventListener('click', (e) => { if (e.target.id === 'lsShopModal') closeShop(); });
document.addEventListener('keydown', (e) => {
if (e.key !== 'Escape') return;
if (!document.getElementById('lsShopModal').classList.contains('hidden')) { closeShop(); return; }
if (!document.getElementById('lsItemModal').classList.contains('hidden')) { attemptCloseModal('lsItemModal', lsCloseItemModal); return; }
if (!document.getElementById('lsListModal').classList.contains('hidden')) attemptCloseModal('lsListModal', lsCloseListModal);
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('lists');

;
/* js/globalsearch.js */




let gsOpen = false;
let gsResults = [];
let gsActive = 0;
let gsRenderTimer = null;
const GS_MENU_KEYWORDS = {
overview: 'start home dashboard wetter',
pinnwand: 'nachrichten zettel notizen umfrage',
calendar: 'termine kalender woche monat',
recipes: 'essen kochen gerichte',
pantry: 'lebensmittel lager vorratskammer',
lists: 'einkauf einkaufsliste einkaufen laden listen packliste packen koffer urlaub geschenke wunschzettel w\u00fcnsche checkliste ideen',
tasks: 'todo erledigen',
household: 'putzen r\u00e4ume m\u00fcll m\u00fclltonnen',
finance: 'ausgaben budget sparen depot etf vertr\u00e4ge taschengeld geld',
documents: 'unterlagen belege rechnungen',
fahrzeuge: 'auto fahrrad tanken t\u00fcv hu',
family: 'notfall notfallpass ortung standort karte live gps tracker hund katze haustiere tiere tierarzt impfung gassi f\u00fcttern unterwegs heimweg zuhause blutgruppe allergien medikamente',
};

const GS_TYPE_CAP = { menu: 4, settings: 4, account: 3, event: 6, task: 5, recipe: 6, precipe: 3, list: 4, item: 5, pantry: 5, pin: 4, doc: 5, contract: 4, recurring: 3, expense: 5, vehicle: 3, room: 3, member: 3, birthday: 3 };
const GS_TYPE_BIAS = { menu: 0, account: 1, settings: 2, member: 3, event: 4, task: 5, recipe: 6, list: 7, item: 8, pantry: 9, pin: 10, doc: 11, contract: 12, vehicle: 13, room: 14, birthday: 15, recurring: 16, expense: 17, precipe: 18 };
const GS_MAX_RESULTS = 30;
function gsNorm(str) {
return String(str == null ? '' : str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00df/g, 'ss');
}
function gsWords(q) { return gsNorm(q).split(/\s+/).filter(Boolean); }

function gsScore(title, hay, words, qn, deep) {
const t = gsNorm(title);
const h = t + ' ' + gsNorm(hay);
if (words.every(w => h.includes(w))) {
if (t === qn) return 0;
if (t.startsWith(qn)) return 1;
if (new RegExp('(^|[\\s\\-/(„"\'.,])' + qn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t)) return 2;
if (t.includes(qn)) return 3;
if (words.every(w => t.includes(w))) return 4;
return 6;
}
if (deep && qn.length >= 3) {
const d = h + ' ' + gsNorm(deep);
if (words.every(w => d.includes(w))) return 8;
}
return -1;
}
function gsHiddenWithin(el, root) {
let n = el;
while (n && n !== root) {
if (n.classList && n.classList.contains('hidden')) return true;
n = n.parentElement;
}
return false;
}
function gsFmtDate(iso, withYear) {
if (!/^\d{4}-\d{2}-\d{2}/.test(iso || '')) return '';
const d = new Date(iso.slice(0, 10) + 'T00:00:00');
const opts = { weekday: 'short', day: 'numeric', month: 'short' };
if (withYear || d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
return d.toLocaleDateString(sysLocale(), opts);
}
function gsDaysFromToday(iso) {
const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
return Math.round((d - new Date(new Date().toDateString())) / 86400000);
}
function gsJumpToDay(iso) {
dayOffset = gsDaysFromToday(iso);
calendarMode = 'day';
currentView = 'calendar';
setView('calendar');
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'day'));
}
 
function gsCollect(q) {
const qn = gsNorm(q).trim();
const words = gsWords(q);
if (!words.length) return [];
const out = [];
const guest = typeof isCurrentUserGuest === 'function' && isCurrentUserGuest();
const allowed = v => typeof isViewAllowed !== 'function' || isViewAllowed(v);
const add = (type, o, title, hay, deep) => {

if (typeof title === 'string' && typeof i18nT === 'function') {
const tt = i18nT(title);
if (tt !== title) { hay = (hay || '') + ' ' + title; title = tt; }
}
const score = gsScore(title, hay, words, qn, deep);
if (score < 0) return;
out.push({ type, title: String(title || ''), score, tie: 0, ...o });
};
const safe = (fn) => { try { fn(); } catch (e) {   } };

safe(() => {
ALL_MENU_TABS.filter(t => allowed(t.id)).forEach(t => {
add('menu', { icon: t.icon, typeLabel: tk('search.type.menu'), sub: tk('search.openPage'), run: () => setView(t.id) }, t.label, GS_MENU_KEYWORDS[t.id] || '');
});
add('menu', { icon: '👤', typeLabel: tk('search.type.menu'), sub: tk('search.accountSub'), run: () => setView('account') }, tk('search.account'), 'profil passwort pin abmelden benutzer');
if (settingsFullAccess()) add('menu', { icon: '⚙️', typeLabel: tk('search.type.menu'), sub: tk('search.settingsSub'), run: () => setView('settings') }, tk('search.settings'), 'optionen design');
add('menu', { icon: '📜', typeLabel: tk('search.type.menu'), sub: tk('search.changelogSub'), run: () => openChangelogTerminal() }, tk('search.changelog'), 'changelog updates version neuigkeiten');
add('menu', { icon: '💡', typeLabel: tk('search.type.menu'), sub: tk('help.subtitle'), run: () => hlpOpen({}) }, tk('help.title'), 'hilfe help anleitung tutorial ayuda aide');
});


if (settingsFullAccess()) safe(() => {
(typeof setmSearchItems === 'function' ? setmSearchItems() : []).forEach(it => {
add('settings', {
icon: '⚙️', typeLabel: tk('search.settings'), sub: it.path,
run: it.open,
}, it.name, it.path + ' ' + it.keywords, it.text);
});
});

safe(() => {
const root = document.getElementById('accountCard');
const pwBtn = document.getElementById('openChangePasswordBtn');
if (pwBtn && !gsHiddenWithin(pwBtn, root)) {
add('account', { icon: '🔑', typeLabel: tk('search.account'), sub: tk('search.newPassword'), run: () => { setView('account'); pwBtn.click(); } }, tk('account.changePassword'), 'kennwort');
}
});

if (!guest) safe(() => {
members.forEach(m => {
const label = memberLabel(m);
add('member', {
icon: '🧑', typeLabel: tk('search.type.family'), sub: (m.role && label !== m.role ? m.role + ' · ' : '') + tk('search.memberSub'),
run: () => { if (allowed('family')) famOpenMember(m.id); else openMemberModal(m.id); },
}, label, [m.name, m.role].join(' '));
});

});

if (allowed('calendar')) safe(() => {
const today = isoDate(new Date());
const best = new Map();
events.forEach(ev => {
if (!ev || !ev.date) return;
const key = ev.pinnHref || ('t:' + ev.title);
const cur = best.get(key);
if (!cur) { best.set(key, ev); return; }
const evUp = ev.date >= today, curUp = cur.date >= today;
if (evUp && (!curUp || ev.date < cur.date)) best.set(key, ev);
else if (!evUp && !curUp && ev.date > cur.date) best.set(key, ev);
});
best.forEach(ev => {
const days = gsDaysFromToday(ev.date);
const when = days === 0 ? tk('lists.when.today') : days === 1 ? tk('lists.when.tomorrow') : gsFmtDate(ev.date);
const time = ev.fullDayFiller || !ev.time ? tk('search.allDay') : tk('cal.timeAt', { time: ev.time });
const sub = [when, time, ev.location, ev.isRecurring ? 'wiederkehrend' : ''].filter(Boolean).join(' · ');
const o = {
icon: '📅', typeLabel: tk('search.type.event'), sub,
run: () => {
gsJumpToDay(ev.date);
setTimeout(() => {
try { showEventDetail(ev, document.getElementById('gsEventAnchor')); armCloseOnNextInteraction(); } catch (e) {   }
}, 120);
},
};
const before = out.length;
add('event', o, ev.title, [ev.location, ev.description, calendarLabel(ev.pinnCalName)].join(' '));
if (out.length > before) out[out.length - 1].tie = days >= 0 ? days : 100000 - days;
});
});

if (allowed('tasks') || allowed('household')) safe(() => {
taskRecords.forEach(a => {
if (!a || !a.title) return;
const isHousehold = !!a.household;
if (isHousehold ? !allowed('household') : !allowed('tasks')) return;
const sub = [a.done ? tk('lists.type.done') : (a.dueDate ? tk('search.due', { date: gsFmtDate(a.dueDate) }) : ''), a.fromTime ? tk('cal.timeAt', { time: a.fromTime + (a.toTime ? '–' + a.toTime : '') }) : '', isHousehold ? tk('search.household') : ''].filter(Boolean).join(' · ');
const before = out.length;
add('task', {
icon: a.done ? '☑️' : '✅', typeLabel: tk('search.type.task'), sub,
run: () => {
if (isHousehold) { setView('household'); return; }
setView('tasks');
openEditTaskModal({ id: a.id });
},
}, a.title, typeof stripAssignedLine === 'function' ? stripAssignedLine(a.notes || '') : (a.notes || ''));
if (out.length > before) out[out.length - 1].tie = a.done ? 100000 : Math.abs(gsDaysFromToday(a.dueDate || isoDate(new Date())));
});
});

if (allowed('recipes')) safe(() => {
recipes.forEach(r => {
if (!r || !r.title) return;
const fav = typeof recipeFavorites !== 'undefined' && recipeFavorites.some(f => f.id === r.id);
add('recipe', {
icon: fav ? '❤️' : '🍽', typeLabel: tk('search.type.recipe'), sub: (r.categories || []).map(i18nT).join(', ') || tk('search.openRecipe'),
run: () => { setView('recipes'); openRecipeDetailPage(r.id); },
}, r.title, (Array.isArray(r.ingredients) ? r.ingredients : []).join(' '));
});
if (Array.isArray(publicRecipes)) publicRecipes.forEach(e => {
if (!e || e.eigene || !e.data || !e.data.title) return;
add('precipe', {
icon: '🌍', typeLabel: tk('search.type.publicRecipe'), sub: tk('search.otherFamily'),
run: () => { setView('recipes'); openRecipeDetailPage(null, e); },
}, e.data.title, (Array.isArray(e.data.ingredients) ? e.data.ingredients : []).join(' '));
});
});

if (allowed('lists')) safe(() => {
const lists = allShoppingLists();
lists.forEach(l => {
const open = shoppingItemsOfList(l.id).filter(x => !x.done).length;
add('list', {
icon: '🛒', typeLabel: tk('shop.shareTitle'), sub: open ? tk('shop.nOpen', { n: open }) : tk('lists.emptySmall'),
run: () => { setView('lists'); openShoppingList(l.id); },
}, l.name || tk('shop.shareTitle'), [l.store, l.domain].join(' '));
});
shoppingItems.forEach(it => {
if (!it || it.done || !it.name) return;
const listId = itemListId(it);
const l = getShoppingList(listId);
add('item', {
icon: '🧺', typeLabel: tk('search.onList'), sub: [l ? l.name : '', it.qty, it.note].filter(Boolean).join(' · '),
run: () => { setView('lists'); openShoppingList(listId); },
}, it.name, it.note || '');
});

familyLists.filter(lsVisible).map(lsView).forEach(l => {
const t = lsType(l.type);
const open = lsOpenItems(l).length;
add('list', {
icon: l.icon || t.icon, typeLabel: t.one, sub: open ? open + ' offen' : (l.items.length ? 'alles erledigt' : 'leer'),
run: () => { setView('lists'); lsOpenList(l.id); },
}, l.name || t.one, t.label + ' ' + (l.forName || ''));
lsOpenItems(l).forEach(it => {
if (!it || !it.text) return;
add('item', {
icon: t.icon, typeLabel: tk('search.onNamed', { name: t.one }), sub: [l.name, it.section, it.note].filter(Boolean).join(' · '),
run: () => { setView('lists'); lsOpenList(l.id); },
}, it.text, [it.note, it.forName].filter(Boolean).join(' '));
});
});
});

if (allowed('pantry')) safe(() => {
pantryItems.forEach(p => {
if (!p || !p.name) return;
const loc = typeof pantryLocation === 'function' ? pantryLocation(p.location) : null;
const qty = [p.qty, p.unit].filter(x => x !== '' && x != null).join(' ');
add('pantry', {
icon: '🥫', typeLabel: tk('pantry.title'), sub: [qty, loc ? loc.label : ''].filter(Boolean).join(' · ') || tk('search.pantryItem'),
run: () => { setView('pantry'); openPantryItemModal(p.id); },
}, p.name, [p.note, loc ? loc.label : ''].join(' '));
});
});

if (allowed('documents') && !guest) safe(() => {
docAll().forEach(d => {
if (!d) return;
const cat = docCategory(d.category);
add('doc', {
icon: cat.icon || '🗂️', typeLabel: tk('search.type.doc'), sub: [i18nT(cat.label), d.issuer, vtFmt(d.date)].filter(Boolean).join(' · '),
run: () => { setView('documents'); openDocDetail(d.id); },
}, d.title || tk('search.type.doc'), [d.issuer, d.note, i18nT(cat.label), ...(d.files || [])].join(' '));
});
});

if (allowed('finance') && !guest && finance) safe(() => {
const today = finTodayIso();
vtContracts().forEach(c => {
if (!c) return;
const cat = vtCategory(c.category);
add('contract', {
icon: '📄', typeLabel: tk('search.type.contract'), sub: [c.provider, cat.label].filter(Boolean).join(' · '),
run: () => { setView('finance'); openContractDetail(c.id); },
}, c.name || c.provider || tk('search.type.contract'), [c.provider, c.customerNo, c.contractNo, c.note, cat.label].join(' '));
});
(finance.recurring || []).forEach(r => {
if (!r || (r.contract && vtContract(r.contract))) return;
const cat = finCategory(r.category);
const amt = finRecurringAmountFor(r, today);
add('recurring', {
icon: '🔁', typeLabel: tk('search.type.recurring'), sub: [amt < 0 ? '+ ' + fmtEur(-amt) : fmtEur(amt), cat.label, r.until && r.until < today ? tk('search.ended') : ''].filter(Boolean).join(' · '),
run: () => { setView('finance'); openExpenseModal({ recurring: r }); },
}, r.title || cat.label, [r.note, cat.label].join(' '));
});
expenses.forEach(e => {
if (!e || e.recurringId) return;
const cat = finCategory(e.category);
const before = out.length;
add('expense', {
icon: cat.icon || '💶', typeLabel: tk('search.type.expense'), sub: [vtFmt(e.date), finIsIncome(e) ? '+ ' + fmtEur(-e.amount) : fmtEur(e.amount), cat.label].filter(Boolean).join(' · '),
run: () => { setView('finance'); openExpenseModal({ expense: e }); },
}, finEntryTitle(e), [e.store, e.note, cat.label, ...((e.items || []).map(i => i && (i.name || i.text)))].join(' '));
if (out.length > before) out[out.length - 1].tie = -gsDaysFromToday(e.date || today);
});
});


if (allowed('household')) safe(() => {
rooms.forEach(r => {
if (!r || !r.name) return;
add('room', { icon: r.icon || '🧹', typeLabel: tk('search.type.room'), sub: tk('search.household'), run: () => setView('household') }, r.name, '');
});
});

safe(() => {
const now = new Date(new Date().toDateString());
(birthdayData && birthdayData.list || []).forEach(b => {
let next = birthdayInYear(now.getFullYear(), b.m, b.d);
if (next < now) next = birthdayInYear(now.getFullYear() + 1, b.m, b.d);
const iso = isoDate(next);
const days = gsDaysFromToday(iso);
const age = b.y ? next.getFullYear() - b.y : null;
const when = days === 0 ? tk('lists.when.today') : days === 1 ? tk('lists.when.tomorrow') : next.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long' });
const before = out.length;
add('birthday', {
icon: '🎂', typeLabel: tk('search.type.birthday'), sub: when + (age ? ' · ' + tk('lists.turnsAge', { n: age }) : ''),
run: () => { if (allowed('calendar')) gsJumpToDay(iso); else setView('overview'); },
}, b.n, 'birthday');
if (out.length > before) out[out.length - 1].tie = days;
});
});

if (typeof mlsHidden === 'function') {
const lockOf = {
event: 'calendar', task: 'tasks', recipe: 'recipes', precipe: 'recipes', list: 'lists', item: 'lists', pantry: 'pantry',
doc: 'documents', contract: ['finance', 'finance:contracts'], recurring: ['finance', 'finance:expenses'],
expense: ['finance', 'finance:expenses'], vehicle: 'vehicles', member: 'family', birthday: 'family',
};
for (let i = out.length - 1; i >= 0; i--) if (lockOf[out[i].type] && mlsHidden(lockOf[out[i].type])) out.splice(i, 1);
}

if (typeof paSearch === 'function') safe(() => {
paSearch(words, q).forEach(h => {
add('addon', { icon: h.icon, typeLabel: paName(h.addon), sub: h.sub, run: h.run }, h.title, h.hay);
});
});

out.sort((a, b) => a.score - b.score || (GS_TYPE_BIAS[a.type] || 0) - (GS_TYPE_BIAS[b.type] || 0) || a.tie - b.tie || a.title.localeCompare(b.title, 'de'));
const counts = {};
const res = [];
for (const r of out) {
counts[r.type] = (counts[r.type] || 0) + 1;
if (counts[r.type] > (GS_TYPE_CAP[r.type] || 5)) continue;
res.push(r);
if (res.length >= GS_MAX_RESULTS) break;
}

try {
if (typeof hlpSearch === 'function') hlpSearch(words, qn).forEach(h => res.push(h));
} catch (e) {   }
return res;
}
 
function gsHighlight(title, q) {
const qn = gsNorm(q).trim();
const tn = gsNorm(title);
const i = qn ? tn.indexOf(qn) : -1;
if (i < 0 || tn.length !== title.length) return escapeHtml(title);
return escapeHtml(title.slice(0, i)) + '<mark>' + escapeHtml(title.slice(i, i + qn.length)) + '</mark>' + escapeHtml(title.slice(i + qn.length));
}
function gsRender() {
const input = document.getElementById('globalSearchInput');
const box = document.getElementById('globalSearchResults');
const q = input.value;
if (!q.trim()) {
gsResults = [];
box.innerHTML = '';
box.classList.remove('gs-show');
gsSyncLayout();
return;
}
gsResults = gsCollect(q);
gsActive = 0;
if (!gsResults.length) {
box.innerHTML = `<div class="gs-empty">${escapeHtml(tk('search.noHits', { q: q.trim() }))}</div>`;
} else {


const rowHtml = (r, i) => `
      <button type="button" class="gs-row${i === gsActive ? ' gs-active' : ''}" role="option" data-gs="${i}">
        <span class="gs-ico">${escapeHtml(r.icon || '•')}</span>
        <span class="gs-txt">
          <span class="gs-title">${gsHighlight(r.title, q)}</span>
          <span class="gs-sub"><span class="gs-type">${escapeHtml(r.typeLabel)}</span>${r.sub ? ' · ' + escapeHtml(r.sub) : ''}</span>
        </span>
        <span class="gs-chev" aria-hidden="true">›</span>
      </button>`;
const ownRows = [];
const helpRows = [];
gsResults.forEach((r, i) => (r.group === 'help' ? helpRows : ownRows).push(rowHtml(r, i)));
let html = ownRows.join('');
if (helpRows.length) {
if (ownRows.length) html += `<div class="gs-group">${escapeHtml(tk('search.group.own'))}</div>`;
html += helpRows.join('') + `<div class="gs-group gs-group-help">${escapeHtml(tk('search.group.help'))}</div>`;
}
box.innerHTML = html;
}
box.classList.add('gs-show');
box.scrollTop = box.scrollHeight;
gsSyncLayout();
}
function gsScheduleRender() {
clearTimeout(gsRenderTimer);
gsRenderTimer = setTimeout(gsRender, 60);
}
function gsSetActive(i) {
if (!gsResults.length) return;
gsActive = Math.max(0, Math.min(gsResults.length - 1, i));
document.querySelectorAll('#globalSearchResults .gs-row').forEach(row => {
const on = Number(row.dataset.gs) === gsActive;
row.classList.toggle('gs-active', on);
if (on) row.scrollIntoView({ block: 'nearest' });
});
}
function gsRunResult(i) {
const r = gsResults[i];
if (!r) return;
closeGlobalSearch();
setTimeout(() => {
try { r.run(); } catch (e) { console.error('Search: could not open the entry', e); }
}, 30);
}
 
function gsSyncLayout() {
if (!gsOpen) return;
const wrap = document.getElementById('globalSearch');
const box = document.getElementById('globalSearchResults');
const field = document.getElementById('globalSearchField');
const input = document.getElementById('globalSearchInput');
const kb = getKeyboardState();
let space;
if (kb.open && document.activeElement === input) {
wrap.classList.add('gs-kb');
wrap.style.top = kb.bottom + 'px';
wrap.style.bottom = 'auto';
wrap.style.transform = 'translateY(-100%)';
space = kb.height;
} else {
wrap.classList.remove('gs-kb');
wrap.style.top = '';
wrap.style.bottom = '';
wrap.style.transform = '';
space = window.innerHeight;
}
const maxH = Math.max(120, Math.min(space * (kb.open ? 1 : 0.62), space) - field.offsetHeight - (kb.open ? 40 : 110));
box.style.maxHeight = maxH + 'px';
}
 
function openGlobalSearch() {
if (!familyRecordId) return;
if (typeof setSidebar === 'function') setSidebar(false);
const wrap = document.getElementById('globalSearch');
const input = document.getElementById('globalSearchInput');
gsOpen = true;
document.getElementById('globalSearchBackdrop').classList.add('gs-open');
wrap.classList.add('gs-open');
input.value = '';
gsRender();
input.focus(); 
[0, 100, 300, 600, 900].forEach(ms => setTimeout(gsSyncLayout, ms));

if (!isCurrentUserGuest()) {
const reRender = () => { if (gsOpen && input.value.trim()) gsRender(); };
try { if (!expensesLoaded) Promise.resolve(loadExpenses()).then(reRender).catch(() => {}); } catch (e) {   }
try { Promise.resolve(loadDocuments()).then(reRender).catch(() => {}); } catch (e) {   }
}
}
function closeGlobalSearch() {
if (!gsOpen) return;
gsOpen = false;
clearTimeout(gsRenderTimer);
const wrap = document.getElementById('globalSearch');
const input = document.getElementById('globalSearchInput');
input.blur();
wrap.classList.remove('gs-open', 'gs-kb');
wrap.style.top = '';
wrap.style.bottom = '';
wrap.style.transform = '';
document.getElementById('globalSearchBackdrop').classList.remove('gs-open');
const box = document.getElementById('globalSearchResults');
box.innerHTML = '';
box.classList.remove('gs-show');
input.value = '';
gsResults = [];
setTimeout(() => { if (typeof syncGlobalKeyboardLayout === 'function') syncGlobalKeyboardLayout(); }, 150);
}
(function initGlobalSearch() {
const btn = document.getElementById('globalSearchBtn');
const input = document.getElementById('globalSearchInput');
const box = document.getElementById('globalSearchResults');
if (!btn || !input || !box) return;
btn.addEventListener('click', (e) => { e.stopPropagation(); openGlobalSearch(); });
document.getElementById('globalSearchClose').addEventListener('click', closeGlobalSearch);
document.getElementById('globalSearchBackdrop').addEventListener('click', closeGlobalSearch);
input.addEventListener('input', gsScheduleRender);
input.addEventListener('focus', () => [0, 100, 300, 600].forEach(ms => setTimeout(gsSyncLayout, ms)));
input.addEventListener('keydown', (e) => {
if (e.key === 'Escape') { e.preventDefault(); closeGlobalSearch(); }
else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(gsRenderTimer); gsRender(); gsRunResult(gsActive); }
else if (e.key === 'ArrowUp') { e.preventDefault(); gsSetActive(gsActive + 1); } 
else if (e.key === 'ArrowDown') { e.preventDefault(); gsSetActive(gsActive - 1); }
});


box.addEventListener('mousedown', (e) => e.preventDefault());
box.addEventListener('click', (e) => {
const row = e.target.closest('.gs-row');
if (row) gsRunResult(Number(row.dataset.gs));
});
if (window.visualViewport) {
window.visualViewport.addEventListener('resize', gsSyncLayout);
window.visualViewport.addEventListener('scroll', gsSyncLayout);
}
window.addEventListener('resize', gsSyncLayout);

document.addEventListener('keydown', (e) => {
if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
if (!familyRecordId || document.getElementById('appRoot').classList.contains('hidden')) return;
e.preventDefault();
if (gsOpen) closeGlobalSearch(); else openGlobalSearch();
}
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('globalsearch');

;
/* js/familymap.js */




function famStartPolling() { if (typeof paCall === 'function') paCall('location.startPolling'); }
function famStopPolling() { if (typeof paCall === 'function') paCall('location.stopPolling'); }

function famHomePoint() {
const p = typeof paCall === 'function' ? paCall('location.homePoint') : null;
if (p && isFinite(p.lat)) return p;
return homeInfo && isFinite(homeInfo.lat) ? homeInfo : null;
}

function famDetailLocHtml(m) { return (m && famLocationAllowed() && paCall('location.memberCard', m)) || ''; }
function famMemberLive(memberId) { return famLocationAllowed() && paCall('location.memberLive', memberId) === true; }

function famRefreshLive() {
if (currentView !== 'family') return;
const grid = document.getElementById('famGrid');
if (grid) grid.innerHTML = members.map(famPersonHtml).join('');
const loc = document.getElementById('famDetailLoc');
if (loc && famDetailId) loc.innerHTML = famDetailLocHtml(memberById(famDetailId));
const ping = document.getElementById('famDetailPing');
if (ping && famDetailId) ping.classList.toggle('hidden', !famMemberLive(famDetailId));
if (typeof paCall === 'function') paCall('location.refreshLive');
}


function famCreateMap(host, opts) {
opts = opts || {};
const TS = 256;
const el = document.createElement('div');
el.className = 'fm-map';
el.setAttribute('data-allow-doubletap', '');
el.innerHTML = `<div class="fm-pane"><div class="fm-tiles"></div><svg class="fm-svg" xmlns="http://www.w3.org/2000/svg"></svg><div class="fm-marks"></div></div>
    <div class="fm-ctrl">
      <button type="button" data-fm="in" aria-label="${escapeHtml(tk('family.enlarge'))}">+</button>
      <button type="button" data-fm="out" aria-label="${escapeHtml(tk('family.zoomOut'))}">−</button>
      ${opts.fullBtn ? ('<button type="button" data-fm="full" aria-label="' + escapeHtml(tk('family.fullScreen')) + '" title="' + escapeHtml(tk('family.fullScreen')) + '">⤢</button>') : ''}
      ${opts.fitBtn ? ('<button type="button" data-fm="fit" aria-label="' + escapeHtml(tk('family.showAll')) + '" title="' + escapeHtml(tk('family.showAll')) + '">📍</button>') : ''}
      ${opts.centerBtn ? '<button type="button" data-fm="me" class="fm-me hidden" aria-label="' + escapeHtml(tk('family.toFollowed')) + '" title="' + escapeHtml(tk('family.toFollowed')) + '">◎</button>' : ''}
    </div>
    <div class="fm-attr">© OpenStreetMap</div>`;
host.appendChild(el);
const pane = el.querySelector('.fm-pane');
const tilesEl = el.querySelector('.fm-tiles');
const svg = el.querySelector('.fm-svg');
const marksEl = el.querySelector('.fm-marks');
const st = { z: 13, cx: 0, cy: 0, w: 1, h: 1 };
const tiles = new Map();
let markers = []; 
let circles = []; 
let line = []; 
const clampZ = z => Math.max(3, Math.min(19, Math.round(z)));
const proj = (lat, lon, z) => {
const s = TS * Math.pow(2, z);
const r = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
return [(lon + 180) / 360 * s, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s];
};
const unproj = (x, y, z) => {
const s = TS * Math.pow(2, z);
const n = Math.PI - 2 * Math.PI * y / s;
return [180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), x / s * 360 - 180];
};
function measure() { st.w = el.clientWidth || 1; st.h = el.clientHeight || 1; }
function toScreen(lat, lon) { const p = proj(lat, lon, st.z); return [p[0] - st.cx + st.w / 2, p[1] - st.cy + st.h / 2]; }
function toLatLon(sx, sy) { return unproj(st.cx - st.w / 2 + sx, st.cy - st.h / 2 + sy, st.z); }
function renderTiles() {
const z = st.z, n = Math.pow(2, z);
const left = st.cx - st.w / 2, top = st.cy - st.h / 2;
const x0 = Math.floor(left / TS), x1 = Math.floor((left + st.w) / TS);
const y0 = Math.max(0, Math.floor(top / TS)), y1 = Math.min(n - 1, Math.floor((top + st.h) / TS));
const want = new Set();
for (let tx = x0; tx <= x1; tx++) {
for (let ty = y0; ty <= y1; ty++) {
const wx = ((tx % n) + n) % n;
const key = z + '/' + tx + '/' + ty;
want.add(key);
let img = tiles.get(key);
if (!img) {
img = document.createElement('img');
img.className = 'fm-tile';
img.alt = '';
img.draggable = false;
img.decoding = 'async';
img.onerror = () => { if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = `https://tile.openstreetmap.org/${z}/${wx}/${ty}.png`; } };
img.src = `/api/pinn/map/tile/${z}/${wx}/${ty}`;
tilesEl.appendChild(img);
tiles.set(key, img);
}
img.style.transform = `translate(${Math.round(tx * TS - left)}px, ${Math.round(ty * TS - top)}px)`;
}
}
tiles.forEach((img, key) => { if (!want.has(key)) { img.remove(); tiles.delete(key); } });
}
function metersToPx(m, lat) { return m / (156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, st.z)); }
function renderOverlay() {
svg.setAttribute('width', st.w);
svg.setAttribute('height', st.h);
let html = '';
circles.forEach(c => {
const p = toScreen(c.lat, c.lon);
const r = Math.max(4, metersToPx(c.r, c.lat));
html += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${c.color}" fill-opacity="0.12" stroke="${c.color}" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="${c.dash ? '6 5' : ''}"></circle>`;
});
if (line.length > 1) {
const pts = line.map(q => toScreen(q[0], q[1])).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
html += `<polyline points="${pts}" fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
html += `<polyline points="${pts}" fill="none" stroke="${opts.lineColor || '#00374A'}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
const s = toScreen(line[0][0], line[0][1]);
html += `<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="5" fill="#fff" stroke="${opts.lineColor || '#00374A'}" stroke-width="3"></circle>`;
}
svg.innerHTML = html;
markers.forEach(mk => {
const p = toScreen(mk.lat, mk.lon);
mk.el.style.left = Math.round(p[0]) + 'px';
mk.el.style.top = Math.round(p[1]) + 'px';
});
}
function render() { measure(); renderTiles(); renderOverlay(); }
function setView(lat, lon, z) {
if (z != null) st.z = clampZ(z);
const p = proj(lat, lon, st.z);
st.cx = p[0]; st.cy = p[1];
render();
}
function zoomAt(sx, sy, dz) {
const nz = clampZ(st.z + dz);
if (nz === st.z) return;
const wx = st.cx - st.w / 2 + sx, wy = st.cy - st.h / 2 + sy;
const f = Math.pow(2, nz - st.z);
st.z = nz;
st.cx = wx * f - (sx - st.w / 2);
st.cy = wy * f - (sy - st.h / 2);
render();
}
function fit(points, maxZ) {
measure();
const pts = (points || []).filter(p => p && isFinite(p[0]) && isFinite(p[1]));
if (!pts.length) return false;
if (pts.length === 1) { setView(pts[0][0], pts[0][1], Math.min(maxZ || 16, 16)); return true; }
let z = maxZ || 17;
for (; z > 3; z--) {
const ps = pts.map(p => proj(p[0], p[1], z));
const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
if (Math.max(...xs) - Math.min(...xs) <= st.w - 90 && Math.max(...ys) - Math.min(...ys) <= st.h - 110) break;
}
const ps = pts.map(p => proj(p[0], p[1], z));
const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
st.z = z;
st.cx = (Math.max(...xs) + Math.min(...xs)) / 2;
st.cy = (Math.max(...ys) + Math.min(...ys)) / 2 - 12;
render();
return true;
}
function setMarkers(list) {
marksEl.innerHTML = '';
markers = (list || []).map(m => {
const d = document.createElement('div');
d.className = 'fm-mk-wrap ' + (m.cls || '');
if (m.id) d.dataset.mk = m.id;
d.innerHTML = m.html;
marksEl.appendChild(d);
return { id: m.id, lat: m.lat, lon: m.lon, el: d };
});
renderOverlay();
}
function setCircles(list) { circles = list || []; renderOverlay(); }
function setLine(list) { line = list || []; renderOverlay(); }

const ptrs = new Map();
let drag = null, pinch = null, moved = false, downTarget = null, lastTap = 0, wheelAt = 0;
const rel = (x, y) => { const r = el.getBoundingClientRect(); return [x - r.left, y - r.top]; };
el.addEventListener('pointerdown', (ev) => {
if (ev.target.closest('.fm-ctrl')) return;
try { el.setPointerCapture(ev.pointerId); } catch (e) {   }
ptrs.set(ev.pointerId, rel(ev.clientX, ev.clientY));
if (ptrs.size === 1) {
drag = { p: rel(ev.clientX, ev.clientY), cx: st.cx, cy: st.cy };
moved = false;
downTarget = ev.target;
} else if (ptrs.size === 2) {
const [a, b] = [...ptrs.values()];
pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c: null, s: 1, z: st.z, cx: st.cx, cy: st.cy };
pinch.c = pinch.c0;
drag = null;
moved = true;
}
});
el.addEventListener('pointermove', (ev) => {
if (!ptrs.has(ev.pointerId)) return;
const p = rel(ev.clientX, ev.clientY);
ptrs.set(ev.pointerId, p);
if (pinch && ptrs.size >= 2) {
const [a, b] = [...ptrs.values()];
pinch.s = (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1) / pinch.d;
pinch.c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
pane.style.transformOrigin = `${pinch.c0[0]}px ${pinch.c0[1]}px`;
pane.style.transform = `translate(${pinch.c[0] - pinch.c0[0]}px, ${pinch.c[1] - pinch.c0[1]}px) scale(${pinch.s})`;
return;
}
if (!drag) return;
const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
if (!moved && Math.abs(dx) + Math.abs(dy) > 6) { moved = true; if (opts.onUserMove) opts.onUserMove(); }
if (moved) { st.cx = drag.cx - dx; st.cy = drag.cy - dy; renderTiles(); renderOverlay(); }
});
const up = (ev) => {
if (!ptrs.has(ev.pointerId)) return;
ptrs.delete(ev.pointerId);
if (pinch) {
if (ptrs.size < 2) {
const dz = Math.round(Math.log2(pinch.s || 1));
const nz = clampZ(pinch.z + dz);
const f = Math.pow(2, nz - pinch.z);
const wx = pinch.cx - st.w / 2 + pinch.c0[0], wy = pinch.cy - st.h / 2 + pinch.c0[1];
st.z = nz;
st.cx = wx * f - (pinch.c[0] - st.w / 2);
st.cy = wy * f - (pinch.c[1] - st.h / 2);
pane.style.transform = '';
pinch = null;
drag = null;
render();
if (opts.onUserMove) opts.onUserMove();
}
return;
}
if (ptrs.size === 0 && drag) {
if (!moved && ev.type === 'pointerup') {
const p = rel(ev.clientX, ev.clientY);
const now = Date.now();
const mk = downTarget && downTarget.closest ? downTarget.closest('[data-mk]') : null;
if (now - lastTap < 300) { zoomAt(p[0], p[1], 1); lastTap = 0; }
else {
lastTap = now;
if (mk && opts.onMarker) opts.onMarker(mk.dataset.mk);
else if (opts.onTap) { const ll = toLatLon(p[0], p[1]); opts.onTap(ll[0], ll[1]); }
}
}
drag = null;
}
};
el.addEventListener('pointerup', up);
el.addEventListener('pointercancel', up);
el.addEventListener('wheel', (ev) => {
ev.preventDefault();
const now = Date.now();
if (now - wheelAt < 220) return;
wheelAt = now;
const p = rel(ev.clientX, ev.clientY);
zoomAt(p[0], p[1], ev.deltaY < 0 ? 1 : -1);
if (opts.onUserMove) opts.onUserMove();
}, { passive: false });
el.querySelector('.fm-ctrl').addEventListener('click', (ev) => {
const b = ev.target.closest('[data-fm]');
if (!b) return;
ev.stopPropagation();
if (b.dataset.fm === 'in') zoomAt(st.w / 2, st.h / 2, 1);
else if (b.dataset.fm === 'out') zoomAt(st.w / 2, st.h / 2, -1);
else if (b.dataset.fm === 'full') setFull(!full);
else if (b.dataset.fm === 'fit' && opts.onFit) opts.onFit();
else if (b.dataset.fm === 'me' && opts.onCenter) opts.onCenter();
});


let full = null, fullHome = null;
const fullKey = (ev) => { if (ev.key === 'Escape') setFull(false); };
function setFull(on) {
if (!!on === !!full) return;
if (on) {
full = document.createElement('div');
full.className = 'fixed inset-0 fm-full';
if (opts.fullZ) full.style.zIndex = String(opts.fullZ);
full.innerHTML = '<div class="fm-full-top"><div class="fm-full-slot"></div><button type="button" class="fm-full-x">✕</button></div><div class="fm-full-bottom"></div>';
const x = full.querySelector('.fm-full-x');
x.setAttribute('aria-label', tk('common.close'));
x.title = tk('common.close');
x.addEventListener('click', () => setFull(false));
fullHome = document.createComment('map');
el.replaceWith(fullHome);
full.insertBefore(el, full.firstChild);
document.body.appendChild(full);
document.addEventListener('keydown', fullKey);
if (opts.onFull) opts.onFull(true, { box: full, top: full.querySelector('.fm-full-slot'), bottom: full.querySelector('.fm-full-bottom') });
} else {
document.removeEventListener('keydown', fullKey);
fullHome.replaceWith(el);
full.remove();
full = null; fullHome = null;
if (opts.onFull) opts.onFull(false, null);
}
render();
}
let ro = null;
try { ro = new ResizeObserver(() => render()); ro.observe(el); } catch (e) { window.addEventListener('resize', render); }
measure();
return {
el, setView, fit, setMarkers, setCircles, setLine, render, zoomAt,
showCenter(on) { const b = el.querySelector('[data-fm="me"]'); if (b) b.classList.toggle('hidden', !on); },
center() { return unproj(st.cx, st.cy, st.z); },
zoom() { return st.z; },
setFull, isFull() { return !!full; },
destroy() { setFull(false); try { if (ro) ro.disconnect(); } catch (e) {   } el.remove(); },
};
}


function renderFamily() {
const pane = document.getElementById('famPane');
if (!pane) return;
if ((famTab === 'school' || famTab === 'pets' || famTab === 'location') && !famAddonTab(famTab)) famTab = 'overview';
if (famDetailId && !memberById(famDetailId)) famDetailId = null;
document.querySelectorAll('.fam-tab-btn').forEach(b => {
b.classList.toggle('active', !famDetailId && b.dataset.famtab === famTab);
if (b.dataset.famtab === 'location') b.classList.toggle('hidden', !famLocationAllowed());

if (b.dataset.famtab === 'health') {
const key = famHealthOn() ? 'gh.title' : 'family.emergency';
if (b.dataset.tk !== key) { b.dataset.tk = key; b.textContent = tk(key); }
}
});
const inLocation = famTab === 'location' && !famDetailId;
const placesBtn = document.getElementById('famPlacesBtn');
const setupBtn = document.getElementById('famSetupBtn');

const gear = famLocationAllowed() && paHas('location.openSettings');
const gearBtn = document.getElementById('famLocationGear');
if (gearBtn) gearBtn.classList.toggle('hidden', !inLocation || !gear);
if (placesBtn) placesBtn.classList.toggle('hidden', gear || !inLocation || !famLocationAllowed() || !famCanEdit());
if (setupBtn) setupBtn.classList.toggle('hidden', gear || !inLocation || !isCurrentUserAdmin());
paCall('school.syncTasks');

const subLock = (sub) => typeof mlsSubLocked === 'function' && mlsSubLocked('family', sub);
if (famDetailId) {
const m = memberById(famDetailId);
if (famDetailMode === 'pass' && subLock('health')) pane.innerHTML = mlsLockedPaneHtml('family', 'health');
else pane.innerHTML = famDetailMode === 'pass' ? famDetailHtml(m) : famProfileHtml(m);
} else if (famTab !== 'overview' && subLock(famTab)) {
pane.innerHTML = mlsLockedPaneHtml('family', famTab);
} else if (famAddonTab(famTab)) {

pane.innerHTML = paCall('family.pane.' + famTab) || '';
paCall('family.shown.' + famTab);
} else if (famTab === 'health') {


if (famHealthOn()) {
pane.innerHTML = paCall('family.pane.health') || '';
paCall('family.shown.health');
} else {
pane.innerHTML = famEmergencyPaneHtml();
}
} else {
pane.innerHTML = famHomeHtml();
sosBelowWire(pane, 'family');
}
famRefreshLive();
}
function famPersonHtml(m) {

const li = famLocationAllowed() ? (paCall('location.personInfo', m) || null) : null;
const live = !!(li && li.live);
let sub = li && li.sub ? li.sub : '';
if (!sub && famPass(m.id)) sub = tk('family.emergencyCard');
const sosA = sosActiveFor(m.id);
if (sosA) sub = tk('family.sosActive');
return `<button type="button" class="fam-person${sosA ? ' sos' : ''}" data-${sosA ? 'sosopen' : 'famopen'}="${famAttr(sosA ? sosA.id : m.id)}" style="--fam:${famAttr(famColor(m))}">
    <span class="fam-ava">${famAvatarInner(m)}${live ? ('<span class="fam-ping" title="' + escapeHtml(tk('family.liveLocation')) + '"></span>') : ''}</span>
    <span class="fam-name">${escapeHtml(memberLabel(m))}</span>
    <span class="fam-sub">${escapeHtml(sub)}</span>
  </button>`;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('familymap');

;
/* js/familysos.js */




var FAM_SOS_SEC = 3;
var famSosUntil = 0, famSosTimer = null, famSosSending = false;
function famSosLabel() {
if (famSosSending) return tk('sos.sendingAlarm');
if (famSosUntil) return tk('sos.countdown', { n: Math.max(1, Math.ceil((famSosUntil - Date.now()) / 1000)) });
return tk('sos.alertFamilyNow');
}
function famSosPaint() {
const b = document.getElementById('famSosBtn');
if (!b) return;
b.textContent = famSosLabel();
b.classList.toggle('counting', !!famSosUntil);
b.disabled = famSosSending;
}
function famSosPress() {
if (famSosSending) return;
if (famSosUntil) {
famSosUntil = 0; clearInterval(famSosTimer); famSosTimer = null;
hwSosVibrate(60); famSosPaint(); finShowToast(tk('sos.cancelled'));
return;
}
famSosUntil = Date.now() + FAM_SOS_SEC * 1000;
hwSosVibrate(200);
famSosPaint();
clearInterval(famSosTimer);
famSosTimer = setInterval(() => {
if (!famSosUntil) return;
if (Date.now() >= famSosUntil) {
clearInterval(famSosTimer); famSosTimer = null; famSosUntil = 0;
famSosSend();
return;
}
famSosPaint();
}, 200);
}
async function famSosSend() {
famSosSending = true;
famSosPaint();
let failed = '', id = '';
if (navigator.onLine === false) failed = tk('loc.noConnectionPinnAlarm');
else {
const pos = await hwSosBrowserPos();
try { const r = await postJson('/api/pinn/sos/trigger', pos || {}); id = (r && r.id) || ''; }
catch (e) { failed = e.message || tk('loc.alarmCouldNotSent'); }
}
famSosSending = false;
famSosPaint();
if (failed) {
hwSosVibrate([400, 120, 400]);
const pol = regionEmergencyCall().police;
if (confirm(failed + '\n\n' + tk('sos.callPoliceNow', { number: pol }))) location.href = 'tel:' + pol;
return;
}
hwSosVibrate([300, 100, 300]);
finShowToast(tk('loc.alarmSentFamilyHas'));
sosStarted = true;
if (id) sosForceId = id;
await sosCheck();
}

function sosButtonHtml(where, act) {
return `<button type="button" id="famSosBtn" class="fam-sos-btn${famSosUntil ? ' counting' : ''}" ${act || 'data-famact="sos"'}>${escapeHtml(famSosLabel())}</button>${sosBelowHtml(where)}`;
}
function sosBelowHtml(where) {
const parts = typeof paCallAll === 'function' ? paCallAll('sos.below', where).filter(x => typeof x === 'string' && x) : [];
return parts.length ? `<div class="sos-below" data-sos-below="${famAttr(where)}">${parts.join('')}</div>` : '';
}
function sosBelowWire(root, where) {
if (!root || typeof paCallAll !== 'function') return;
const box = root.querySelector('[data-sos-below]');
if (box) paCallAll('sos.belowWire', box, where);
}

function famSosCardHtml() {
if (paHas('family.pane.location') || !sosEnabled()) return '';
return `<div class="fam-card">
    <div class="fz-h">🆘 ${tk('sos.callForHelp')}</div>
    <p class="text-xs text-ink/55 mb-2">${tk('shortcut.sheet.sosHint')}</p>
    ${sosButtonHtml('family')}
  </div>`;
}
function famOpenMember(memberId) {
famDetailId = memberById(memberId) ? memberId : null;
famDetailMode = 'profile';
famPassFrom = '';
if (currentView !== 'family') setView('family'); else renderFamily();
const sc = document.getElementById('famScroll');
if (sc) sc.scrollTop = 0;
}

function famOpenFromUrl() {
const id = PinnRoute.get('family');
if (!id) return;
PinnRoute.clear('family');
if (!isViewAllowed('family')) return;
famDetailId = null;

if (famLocationAllowed() && paHas('location.openMember')) { paCall('location.openMember', id); return; }
setView('family');
}


var SOS_POLL_OPEN_MS = 5000;
var SOS_POLL_ACTIVE_MS = 15000;
var SOS_POLL_IDLE_MS = 30000;
var LS_SOS_SEEN = 'pinn.sosSeen';
var sosAlarms = [];
var sosOpenId = '';
var sosForceId = '';
var sosRendered = ''; 
var sosMap = null;
var sosMapFree = false; 
var sosTimer = null;
var sosLoading = false;
var sosStarted = false;
var sosBusy = false;
function sosEnabled() {
const u = currentUser();
return !!(u && u.family) && !isCurrentUserGuest();
}
function sosActiveFor(memberId) {
return sosAlarms.find(a => a.active && a.memberId === memberId) || null;
}
function sosSeenMap() {
try { const o = JSON.parse(localStorage.getItem(LS_SOS_SEEN) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function sosIsSeen(a) { const v = sosSeenMap()[a.id]; return !!v && Number(v) >= Number(a.count || 1); }
function sosMarkSeen(a) {
if (!a) return;
const m = sosSeenMap();
m[a.id] = Number(a.count || 1);

const keep = {};
Object.keys(m).forEach(k => { if (k === a.id || sosAlarms.some(x => x.id === k)) keep[k] = m[k]; });
try { localStorage.setItem(LS_SOS_SEEN, JSON.stringify(keep)); } catch (e) {   }
}
function sosName(a) { const m = memberById(a.memberId); return m ? memberLabelRaw(m) : (a.name || tk('lists.someone')); }
function sosIsMine(a) { const me = famMyMemberId(); return !!me && a.memberId === me; }
function sosClock(ms) {
if (!ms) return '';
const d = new Date(ms);
const t = tk('cal.timeAt', { time: d.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }) });
return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' }) + ', ' + t;
}
function sosCurrent(a) { return a.current || a.pos || null; }
function sosAddress(a) {
const c = sosCurrent(a);
if (!c) return '';
const adr = a.current ? (a.current.address || '') : (a.address || '');
return adr || (Number(c.lat).toFixed(5) + ', ' + Number(c.lon).toFixed(5));
}
 
async function sosCheck() {
if (!sosEnabled() || sosLoading) return;
sosLoading = true;
let ok = false;
try {
const res = await apiFetch('/api/pinn/sos', { cache: 'no-store' });
if (res.ok) {
const body = await res.json().catch(() => null);
if (body && Array.isArray(body.sos)) {
if (body.now) famSkew = Number(body.now) - Date.now();
sosAlarms = body.sos;

if (typeof paCallAll === 'function') paCallAll('sos.data', body);
ok = true;
}
}
} catch (e) {   }
sosLoading = false;
if (ok) {
sosApply();
if (typeof paCallAll === 'function') paCallAll('sos.applied');
try { if (currentView === 'overview') renderFamilyTile(); ofsRefreshSheet(); } catch (e) {   }
}
sosSchedule();
}
function sosSchedule() {
clearTimeout(sosTimer);
if (!sosEnabled()) return;

const want = typeof paCallAll === 'function' ? paCallAll('sos.poll') : [];
let ms = (sosOpenId || want.includes('open')) ? SOS_POLL_OPEN_MS : ((sosAlarms.some(a => a.active) || want.includes('active')) ? SOS_POLL_ACTIVE_MS : SOS_POLL_IDLE_MS);

if (ms === SOS_POLL_IDLE_MS && window.pinnIdle && window.pinnIdle()) ms = 2 * 60 * 1000;
sosTimer = setTimeout(() => {
if (document.visibilityState === 'visible') sosCheck();
else sosSchedule();
}, ms);
}
function sosApply() {
sosRenderBanner();
if (currentView === 'family') famRefreshLive();
if (sosOpenId) {
const a = sosAlarms.find(x => x.id === sosOpenId);
if (a) sosRender(a); else sosClose(false);
return;
}
let a = sosForceId ? sosAlarms.find(x => x.id === sosForceId) : null;
sosForceId = '';
if (!a) a = sosAlarms.filter(x => x.active && !sosIsSeen(x)).sort((x, y) => Number(y.last || y.time) - Number(x.last || x.time))[0] || null;
if (a) sosOpen(a.id);
}
 
function sosOpen(id) {
const a = sosAlarms.find(x => x.id === id);
if (!a) { sosForceId = id; sosCheck(); return; }
sosOpenId = id;
sosRendered = '';
sosMapFree = false;
document.getElementById('sosOverlay').classList.remove('hidden');
sosRender(a);
sosRenderBanner();
if (a.active && !sosIsMine(a)) { try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 900]); } catch (e) {   } }
sosSchedule();
}
function sosClose(markSeen) {
const a = sosAlarms.find(x => x.id === sosOpenId);
if (markSeen !== false && a) sosMarkSeen(a);
sosOpenId = '';
sosRendered = '';
if (sosMap) { sosMap.destroy(); sosMap = null; }
document.getElementById('sosOverlay').classList.add('hidden');
document.getElementById('sosCard').innerHTML = '';
sosRenderBanner();
sosSchedule();
}
function sosRender(a) {
const card = document.getElementById('sosCard');
const key = a.id + '|' + (a.active ? '1' : '0');
if (sosRendered !== key) {
if (sosMap) { sosMap.destroy(); sosMap = null; }
card.innerHTML = sosSkeleton(a);
card.classList.toggle('ok', !a.active);
sosRendered = key;
requestAnimationFrame(() => sosAttachMap(a));
}
sosUpdate(a);
}
function sosSkeleton(a) {
const m = memberById(a.memberId);
const name = sosName(a);
const mine = sosIsMine(a);
const pass = famPass(a.memberId) || {};
const phone = String(pass.phone || '').trim();
let kicker, title;
if (!a.active) { kicker = tk('sos.allClear'); title = mine ? tk('sos.callHelpHasEnded') : name + (' ' + tk('sos.safe')); }
else if (mine) { kicker = tk('sos.sent'); title = tk('sos.callHelpActive'); }
else { kicker = tk('sos.sosCallHelp'); title = name + (' ' + tk('sos.needsHelp')); }
const ava = m ? `<span class="fam-ava" style="--fam:#fff">${famAvatarInner(m)}</span>` : `<span class="fam-ava" style="--fam:#fff"><span class="fam-ava-in">🆘</span></span>`;
const emCalls = sosEmergencyCalls(tk('emergency.police'));
const nCalls = emCalls.length + (!mine && phone ? 1 : 0);
const calls = !a.active ? '' : `<div class="sos-calls${({ 1: ' one', 2: ' two', 4: ' four' })[nCalls] || ''}">
      ${!mine && phone ? `<a class="sos-call person" href="${famAttr(famTel(phone))}"><span class="ic">📞</span><b>${escapeHtml(name)}</b><span>${escapeHtml(phone)}</span></a>` : ''}
      ${emCalls.join('')}
    </div>
    ${!mine && !phone ? `<p class="text-[11px] text-ink/50 -mt-1">${tk('sos.noPhoneFor', { name: escapeHtml(name) })}${famCanEdit() ? (' ' + tk('sos.enterUnderFamilyEdit')) : ''}.</p>` : ''}`;
const canPass = !!m && isViewAllowed('family');
return `
    <div class="sos-head">
      ${ava}
      <div class="min-w-0">
        <div class="sos-kicker">${kicker}</div>
        <div class="sos-title">${escapeHtml(title)}</div>
        <div class="sos-sub" id="sosSub"></div>
      </div>
    </div>
    <div class="sos-body">
      <div class="sos-loc" id="sosLoc"></div>
      <div class="sos-map-slot"><div id="sosMapHost" class="fam-map-host"></div><div class="sos-map-cap" id="sosMapCap"></div></div>
      ${calls}
      <div class="flex flex-wrap gap-2">
        <a id="sosNav" class="fz-mini-btn" href="#" target="_blank" rel="noopener">${tk('family.navigation')}</a>
        <button type="button" class="fz-mini-btn" data-sosact="copy">${tk('sos.copyAddress')}</button>
        ${canPass ? `<button type="button" class="fz-mini-btn" data-sosact="pass">${tk('family.emergencyCard')}</button>` : ''}
      </div>
    </div>
    <div class="sos-foot">
      ${a.active && !isCurrentUserGuest() ? `<button type="button" class="sos-btn-ok" data-sosact="end">${mine ? tk('sos.imFine') : tk('sos.giveAllClear')}</button>` : ''}
      <button type="button" class="sos-btn-close" data-sosact="close">${tk('common.close')}</button>
    </div>`;
}

function sosUpdate(a) {
const c = sosCurrent(a);
const sub = document.getElementById('sosSub');
if (sub) {
const parts = [];
if (!a.active && a.end) parts.push(a.end.who ? tk('sos.allClearByAt', { name: a.end.who, time: sosClock(a.end.time) }) : tk('sos.allClearAt', { time: sosClock(a.end.time) }));
else parts.push((tk('sos.triggered') + ' ') + sosClock(a.time) + ' · ' + famAgo(a.time));
if (Number(a.count) > 1 && a.active) parts.push(tk('sos.pressedN', { n: a.count }));
if (sosIsMine(a) && a.active) parts.push(tk('sos.familySeesLocation'));
sub.textContent = parts.join(' · ');
}
const loc = document.getElementById('sosLoc');
if (loc) {
if (!c) {
loc.innerHTML = `<div class="sos-addr">${tk('sos.locationStillUnknown')}</div><div class="sos-when">${tk('sos.noPositionHasArrived')}</div>`;
} else {
const live = a.active && famNow() - Number(c.time || 0) < 2 * 60 * 1000;
const acc = c.accuracy ? `(± ${escapeHtml(String(c.accuracy))} m)` : tk('sos.accuracyUnknown');
const extra = [live ? ('<span class="sos-live">' + tk('family.live') + '</span>') : (a.active ? escapeHtml(famAgo(c.time)) : ''), c.battery != null ? '🔋 ' + escapeHtml(String(c.battery)) + ' %' : '', c.speed ? '🏃 ' + escapeHtml(PINN_REGION.fmtSpeed(c.speed)) : ''].filter(Boolean).join(' · ');
loc.innerHTML = `<div class="sos-addr">📍 ${escapeHtml(sosAddress(a))}</div>
        <div class="sos-when">🕒 ${escapeHtml(sosClock(c.time))} <span class="acc">${acc}</span>${extra ? ' · ' + extra : ''}</div>
        ${a.current && a.pos && a.address && a.address !== a.current.address ? `<div class="sos-when">${tk('sos.trigger', { address: escapeHtml(a.address) })}</div>` : ''}`;
}
}
const cap = document.getElementById('sosMapCap');
if (cap) cap.textContent = c ? (c.accuracy ? tk('sos.radiusAccuracy', { m: c.accuracy }) : tk('sos.accuracyUnknown2')) : '';
const nav = document.getElementById('sosNav');
if (nav) {
if (c) {
const q = encodeURIComponent(sosName(a));
nav.href = isAppleMobile() ? `https://maps.apple.com/?ll=${c.lat},${c.lon}&q=${q}` : `geo:${c.lat},${c.lon}?q=${c.lat},${c.lon}(${q})`;
nav.classList.remove('hidden');
} else nav.classList.add('hidden');
}
sosDrawMap(a);
}
function sosAttachMap(a) {
const host = document.getElementById('sosMapHost');
if (!host || sosMap) return;
sosMap = famCreateMap(host, { onUserMove: () => { sosMapFree = true; } });
sosMapFree = false;
const c = sosCurrent(a);
if (c) sosMap.setView(Number(c.lat), Number(c.lon), sosZoomFor(c.accuracy));
else { const h = famHomePoint(); if (h) sosMap.setView(Number(h.lat), Number(h.lon), 13); else sosMap.setView(51.1657, 10.4515, 6); }
sosDrawMap(a);
}
function sosZoomFor(exact) {
const g = Number(exact) || 0;
return g > 1500 ? 13 : g > 600 ? 14 : g > 200 ? 15 : g > 60 ? 16 : 17;
}
function sosDrawMap(a) {
if (!sosMap) return;
const c = sosCurrent(a);
if (!c) { sosMap.setMarkers([]); sosMap.setCircles([]); sosMap.setLine([]); return; }
const m = memberById(a.memberId);
const color = a.active ? '#D63B32' : '#2F7D4F';
const marks = [];
const moved = a.current && a.pos && famDistM(a.pos.lat, a.pos.lon, a.current.lat, a.current.lon) > 25;
if (moved) marks.push({ lat: Number(a.pos.lat), lon: Number(a.pos.lon), html: '<div class="fm-place">🆘</div>', cls: 'is-place' });
marks.push({
id: 'sos', lat: Number(c.lat), lon: Number(c.lon),
html: `<div class="fm-mk${a.active ? ' live sos' : ''}" style="--fam:${famAttr(famColor(m))}">
        <div class="fm-mk-ava">${m ? famAvatarInner(m) : '<span class="fam-ava-in">🆘</span>'}</div>
        <div class="fm-mk-lbl">${a.active ? '🆘 ' : ''}${escapeHtml(sosName(a))}</div>
      </div>`,
});
sosMap.setMarkers(marks);
sosMap.setCircles(c.accuracy ? [{ lat: Number(c.lat), lon: Number(c.lon), r: Math.max(5, Number(c.accuracy)), color: color }] : []);
sosMap.setLine(moved ? [[Number(a.pos.lat), Number(a.pos.lon)], [Number(c.lat), Number(c.lon)]] : []);
if (!sosMapFree) sosMap.setView(Number(c.lat), Number(c.lon), Math.max(sosMap.zoom(), Math.min(sosZoomFor(c.accuracy), 16)));
}
function famDistM(lat1, lon1, lat2, lon2) {
const R = 6371000, r = Math.PI / 180;
const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}
 
function sosRenderBanner() {
const b = document.getElementById('sosBanner');
if (!b) return;
const active = sosEnabled() ? sosAlarms.filter(a => a.active) : [];
if (!active.length || sosOpenId) { b.classList.add('hidden'); return; }
const names = active.map(a => sosIsMine(a) ? tk('sos.callHelp') : sosName(a));
b.textContent = tk('sos.activeBanner', { names: names.join(', ') });
b.dataset.id = active.sort((x, y) => Number(y.last || y.time) - Number(x.last || x.time))[0].id;
b.classList.remove('hidden');
}
 
async function sosEnd(btn) {
const a = sosAlarms.find(x => x.id === sosOpenId);
if (!a || sosBusy) return;
const mine = sosIsMine(a);
if (!confirm(mine ? tk('sos.giveAllClearFamily') : `${tk('sos.giveAllClearEveryone', { sosName: sosName(a) })}`)) return;
sosBusy = true;
if (btn) btn.disabled = true;
try {
await postJson('/api/pinn/sos/end', { id: a.id });
finShowToast(tk('sos.allClearSent'));
a.active = false;
a.end = { time: famNow(), who: (currentMember() && memberLabelRaw(currentMember())) || '' };
sosMarkSeen(a);
sosRender(a);
sosRenderBanner();
sosCheck();
} catch (e) {
finShowToast(e.message || tk('sos.allClearNotPossible'), true);
if (btn) btn.disabled = false;
} finally {
sosBusy = false;
}
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('familysos');

;
/* js/emergencycard.js */


 

function famWUnit() { return PINN_REGION.wUnit() === 'kg' ? PINN_REGION.unit('kg') : 'lb'; }
function famWeightText(raw) {
const v = Number(String(raw).replace(',', '.'));
if (!isFinite(v) || v <= 0) return String(raw) + ' ' + PINN_REGION.unit('kg');
return String(PINN_REGION.wTo(v)).replace('.', ',') + ' ' + famWUnit();
}
function famWeightIn(raw) {
const v = Number(String(raw == null ? '' : raw).replace(',', '.'));
return !isFinite(v) || v <= 0 || PINN_REGION.wUnit() === 'kg' ? (raw == null ? '' : raw) : String(PINN_REGION.wTo(v)).replace('.', ',');
}
function famWeightOut(typed) {
const v = Number(String(typed).replace(',', '.'));
if (!isFinite(v) || v <= 0 || PINN_REGION.wUnit() === 'kg') return typed;
return String(Math.round(PINN_REGION.wFrom(v) * 100) / 100);
}
function famRow(label, value, extra) {
if (value == null || String(value).trim() === '') return '';
return `<div class="fam-row"><div class="fam-k">${escapeHtml(label)}</div><div class="fam-v">${escapeHtml(value)}</div>${extra || ''}</div>`;
}
function famCallBtn(phone) {
return phone ? `<a class="fz-mini-btn primary" href="${famAttr(famTel(phone))}">${tk('family.call')}</a>` : '';
}


function regionEmergencyCall() {
return (window.PINN_REGION && PINN_REGION.emergency) || { police: '110', rescue: '120', fire: '119', general: '110' };
}

function sosEmergencyCalls(policeLabel) {
const n = regionEmergencyCall();
const btn = (cls, ic, nr, label) => `<a class="sos-call ${cls}" href="tel:${escapeHtml(nr)}"><span class="ic">${ic}</span><b>${escapeHtml(nr)}</b><span>${escapeHtml(label)}</span></a>`;
if (n.police === n.rescue && n.rescue === n.fire) return [btn('rescue', '🆘', n.police, tk('emergency.call'))];
const out = [btn('police', '🚓', n.police, policeLabel || tk('emergency.police'))];
if (n.rescue === n.fire) out.push(btn('rescue', '🚑', n.rescue, tk('emergency.ambulanceFire')));
else { out.push(btn('rescue', '🚑', n.rescue, tk('emergency.ambulance'))); out.push(btn('fire', '🚒', n.fire, tk('emergency.fire'))); }
return out;
}

function regionEmergencyCallText() {
const n = regionEmergencyCall();
const nrs = [n.police, n.rescue, n.fire].filter((x, i, a) => x && a.indexOf(x) === i);
return nrs.join('/') || '110';
}
function famDetailHtml(m) {
const p = famPass(m.id) || {};
const pet = famIsPet(m);
const age = famAge(p.birth);
const color = famColor(m);
const sub = [m.role && memberLabel(m) !== m.role ? m.role : '', age != null ? tk('family.ageYears', { n: age }) : '', pet && p.species ? p.species : ''].filter(Boolean).join(' · ');
const meds = (Array.isArray(p.meds) ? p.meds : []).filter(x => x && (x.name || x.dose));
const contacts = (Array.isArray(p.contacts) ? p.contacts : []).filter(x => x && (x.name || x.phone));
const hasAny = Object.keys(p).some(k => !['updated', 'updatedBy'].includes(k) && (Array.isArray(p[k]) ? p[k].some(x => x && Object.values(x).some(Boolean)) : String(p[k] || '').trim()));
const editBtn = famCanEdit() ? `<button type="button" class="fz-act-btn" data-famact="edit"><span class="fz-ti">✏️</span>${tk('common.edit')}</button>` : '';
const rescue = regionEmergencyCall().rescue;
const sos = `<a class="fz-act-btn fam-sos" href="tel:${escapeHtml(rescue)}"><span class="fz-ti">🚑</span>${tk('family.call2', { number: escapeHtml(rescue) })}</a>`;
const vet = pet && p.vetPhone ? `<a class="fz-act-btn" href="${famAttr(famTel(p.vetPhone))}"><span class="fz-ti">🐾</span>${tk('family.vet')}</a>` : '';
const doc = !pet && p.doctorPhone ? `<a class="fz-act-btn" href="${famAttr(famTel(p.doctorPhone))}"><span class="fz-ti">🩺</span>${tk('family.doctor')}</a>` : '';
const medCard = pet
? [famRow(tk('family.speciesBreed'), p.species), famRow(tk('family.dateBirth'), famFmtDate(p.birth)), famRow(tk('family.chipNumber'), p.chip), famRow(tk('family.weight'), p.weight ? famWeightText(p.weight) : ''),
famRow(tk('family.allergiesIntolerances'), p.allergies), famRow(tk('family.illnesses'), p.conditions), famRow(tk('family.vaccinations'), p.vaccinations)].join('')
: [famRow(tk('family.dateBirth'), famFmtDate(p.birth)), famRow(tk('family.bloodType'), p.blood), famRow(tk('family.heightWeight'), [p.height ? PINN_REGION.fmtHeight(p.height) : '', p.weight ? famWeightText(p.weight) : ''].filter(Boolean).join(' · ')),
famRow(tk('family.allergies'), p.allergies), famRow(tk('family.preExistingConditions'), p.conditions), famRow(tk('family.vaccinations'), p.vaccinations),
famRow(tk('family.organDonation'), p.organDonor ? { yes: tk('family.yesIdAvailable'), no: tk('family.no'), partial: tk('family.partiallySeeCard') }[p.organDonor] || p.organDonor : ''), famRow(tk('family.livingWill'), p.livingWill)].join('');
const medsHtml = meds.length ? `<div class="fam-row"><div class="fam-k">${tk('lists.t.i.medication')}</div><div class="fam-v">${meds.map(x => `<div>💊 <b>${escapeHtml(x.name || '')}</b>${x.dose ? ' · ' + escapeHtml(x.dose) : ''}</div>`).join('')}</div></div>` : '';
const careCard = pet
? [famRow(tk('family.vet'), p.vet, famCallBtn(p.vetPhone)), famRow(tk('family.insurance'), p.insurance), famRow(tk('family.insuranceNo'), p.insuranceNo)].join('')
: [famRow(tk('family.healthInsurance'), p.insurance), famRow(tk('family.insuranceNo2'), p.insuranceNo), famRow(tk('family.gp'), p.doctor, famCallBtn(p.doctorPhone))].join('');
const contactsHtml = contacts.map(c => `<div class="fam-row"><div class="fam-v"><b>${escapeHtml(c.name || '')}</b>${c.relation ? `<span class="text-ink/50"> · ${escapeHtml(c.relation)}</span>` : ''}${c.phone ? `<div class="text-xs text-ink/50">${escapeHtml(c.phone)}</div>` : ''}</div>${famCallBtn(c.phone)}</div>`).join('');
const by = p.updatedBy ? (familyProfiles.find(x => x.id === p.updatedBy) || {}).username || '' : '';
return `
    <button type="button" class="self-start text-sm text-ink/55 hover:text-pine -mb-1" data-famact="back">‹ ${famPassFrom === 'profile' ? escapeHtml(memberLabel(m)) : tk('cal.back')}</button>
    <div class="fz-hero" style="--fz:${famAttr(color)}">
      ${bwBand(bwKey('person', m.id), '<div class="fam-band"><svg class="fam-ecg" viewBox="0 0 300 40" preserveAspectRatio="none" aria-hidden="true"><path d="M0 22 H105 L114 10 L124 34 L134 4 L146 30 L154 22 H300"></path></svg></div>')}
      <div class="fam-hero-ava"><span class="fam-ava big" style="--fam:${famAttr(color)}">${famAvatarInner(m)}<span id="famDetailPing" class="fam-ping${famMemberLive(m.id) ? '' : ' hidden'}"></span></span></div>
      <div class="fam-hero-body">
        <div class="flex items-center gap-2 flex-wrap">
          <div class="font-head text-xl">${escapeHtml(memberLabelRaw(m))}</div>
          ${!pet && p.blood ? `<span class="fam-blood">🩸 ${escapeHtml(p.blood)}</span>` : ''}
        </div>
        <div class="text-xs text-ink/50 mt-0.5">${escapeHtml(sub || (pet ? tk('search.type.pet') : tk('family.emergencyCard2')))}</div>
        <div class="flex gap-2 mt-3">${sos}${doc}${vet}${editBtn}</div>
      </div>
    </div>
    <div id="famDetailLoc">${famDetailLocHtml(m)}</div>
    ${!hasAny ? `<div class="fam-card text-center py-6">
        <div class="text-4xl mb-2">🩺</div>
        <div class="font-head text-lg mb-1">${tk('family.noEmergencyCardYet')}</div>
        <p class="text-sm text-ink/50 mb-3">${pet ? tk('family.chipNumberVetMedication') : tk('family.bloodTypeAllergiesMedication')}</p>
        ${famCanEdit() ? ('<button type="button" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium" data-famact="edit">' + tk('family.fillNow') + '</button>') : ''}
      </div>` : `
      ${(contactsHtml || p.phone) ? `<div class="fam-card"><div class="fz-h">${tk('family.emergencyContacts')}</div>${famRow(pet ? tk('family.trackerSim') : tk('family.ownPhone'), p.phone, famCallBtn(p.phone))}${contactsHtml}</div>` : ''}
      ${(medCard || medsHtml) ? `<div class="fam-card"><div class="fz-h">${pet ? tk('family.animalHealth') : tk('family.medical')}</div>${medCard}${medsHtml}</div>` : ''}
      ${careCard ? `<div class="fam-card"><div class="fz-h">${pet ? tk('family.vetInsurance') : tk('family.insuranceDoctor')}</div>${careCard}</div>` : ''}
      ${p.notes ? `<div class="fam-card"><div class="fz-h">${tk('family.importantNotes')}</div><div class="text-sm" style="white-space:pre-wrap">${escapeHtml(p.notes)}</div></div>` : ''}
      ${p.updated ? `<p class="text-[11px] text-ink/40 text-center">${tk('family.lastChangedOn', { date: escapeHtml(new Date(p.updated).toLocaleDateString(sysLocale())) })}${by ? ' ' + tk('family.byName', { name: escapeHtml(by) }) : ''}</p>` : ''}
    `}`;
}
 
function famOpenModal(html, onReady) {
document.getElementById('famModalBody').innerHTML = html;
document.getElementById('famModal').classList.remove('hidden');
if (onReady) onReady(document.getElementById('famModalBody'));
armModalSnapshot('famModal');
}
function famCloseModal() {
document.getElementById('famModal').classList.add('hidden');
document.getElementById('famModalBody').innerHTML = '';
if (famPickMap) { famPickMap.destroy(); famPickMap = null; }
famModalState = null;
}
function famOpenModal2(html, onReady) {
document.getElementById('famModal2Body').innerHTML = html;
document.getElementById('famModal2').classList.remove('hidden');
if (onReady) onReady(document.getElementById('famModal2Body'));
armModalSnapshot('famModal2');
}
function famCloseModal2() {
document.getElementById('famModal2').classList.add('hidden');
document.getElementById('famModal2Body').innerHTML = '';
}
function famVal(id) { const el = document.getElementById(id); return el ? String(el.value || '').trim() : ''; }
function famIn(id, label, value, attrs) {
return `<div class="fz-field"><label class="fz-lbl" for="${id}">${escapeHtml(label)}</label><input id="${id}" class="fz-in" value="${famAttr(value || '')}" ${attrs || ''} /></div>`;
}
function famTa(id, label, value, ph) {
return `<div class="fz-field"><label class="fz-lbl" for="${id}">${escapeHtml(label)}</label><textarea id="${id}" class="fz-in" rows="2" placeholder="${famAttr(ph || '')}">${escapeHtml(value || '')}</textarea></div>`;
}
function famListRowsHtml() {
const st = famModalState;
const meds = st.meds.map((x, i) => `<div class="fam-list-row">
      <input class="fz-in" data-medname="${i}" value="${famAttr(x.name || '')}" placeholder="${escapeHtml(tk('family.medication'))}" />
      <input class="fz-in" data-meddose="${i}" value="${famAttr(x.dose || '')}" placeholder="${escapeHtml(tk('family.doseEG1'))}" />
      <button type="button" class="fam-x" data-famrm="med" data-i="${i}" aria-label="${escapeHtml(tk('common.remove'))}">×</button>
    </div>`).join('');
const contacts = st.contacts.map((x, i) => `<div class="fam-contact-row">
      <div class="fam-list-row">
        <input class="fz-in" data-cname="${i}" autocomplete="off" data-contact="person" data-contact-tel="famF_cphone${i}" value="${famAttr(x.name || '')}" placeholder="${escapeHtml(tk('common.name'))}" />
        <input class="fz-in" data-crel="${i}" value="${famAttr(x.relation || '')}" placeholder="${escapeHtml(tk('family.eGGrandmaNeighbour'))}" />
        <button type="button" class="fam-x" data-famrm="contact" data-i="${i}" aria-label="${escapeHtml(tk('common.remove'))}">×</button>
      </div>
      <input class="fz-in mt-1" type="tel" inputmode="tel" id="famF_cphone${i}" data-cphone="${i}" value="${famAttr(x.phone || '')}" placeholder="${escapeHtml(tk('family.phoneNumber'))}" />
    </div>`).join('');
return { meds, contacts };
}
function famSyncLists() {
const st = famModalState;
if (!st) return;
st.meds = st.meds.map((x, i) => ({
name: (document.querySelector(`[data-medname="${i}"]`) || {}).value || '',
dose: (document.querySelector(`[data-meddose="${i}"]`) || {}).value || '',
}));
st.contacts = st.contacts.map((x, i) => ({
name: (document.querySelector(`[data-cname="${i}"]`) || {}).value || '',
relation: (document.querySelector(`[data-crel="${i}"]`) || {}).value || '',
phone: (document.querySelector(`[data-cphone="${i}"]`) || {}).value || '',
}));
}
function famRenderLists() {
const r = famListRowsHtml();
const a = document.getElementById('famMedList'), b = document.getElementById('famContactList');
if (a) a.innerHTML = r.meds || ('<p class="text-xs text-ink/40">' + tk('family.noMedicationEntered') + '</p>');
if (b) b.innerHTML = r.contacts || ('<p class="text-xs text-ink/40">' + tk('family.noEmergencyContactsYet') + '</p>');
}
function famOpenEdit(memberId) {
const m = memberById(memberId);
if (!m || !famCanEdit()) return;
const p = famPass(memberId) || {};
const pet = famIsPet(m);
famModalState = {
memberId,
meds: (Array.isArray(p.meds) ? p.meds : []).map(x => ({ ...x })),
contacts: (Array.isArray(p.contacts) ? p.contacts : []).map(x => ({ ...x })),
};
if (!famModalState.contacts.length) famModalState.contacts.push({ name: '', relation: '', phone: '' });
const r = famListRowsHtml();
const html = `
    <h3 class="font-head text-lg mb-1">${tk('family.emergencyCard3', { memberLabel: escapeHtml(memberLabelRaw(m)) })}</h3>
    <p class="text-xs text-ink/50 mb-4">${tk('family.onlyFillWhatCan')}</p>
    <div class="fz-h">${tk('family.emergencyContacts')}</div>
    ${famIn('famF_phone', pet ? tk('family.phoneNumberTrackerSim') : tk('family.ownMobileNumber'), p.phone, ('type="tel" inputmode="tel" autocomplete="off" maxlength="40" placeholder="' + escapeHtml(tk('family.callingFromSosPopup')) + '"'))}
    <div id="famContactList" class="flex flex-col gap-2 mb-2">${r.contacts}</div>
    <button type="button" class="fz-mini-btn mb-4" data-famadd="contact">${tk('family.contact')}</button>
    <div class="fz-h">${pet ? tk('family.animalHealth') : tk('family.medical')}</div>
    ${pet ? `
      <div class="fz-grid2">${famIn('famF_species', tk('family.speciesBreed'), p.species, ('placeholder="' + escapeHtml(tk('family.eGLabrador')) + '"'))}${famIn('famF_birth', tk('family.dateBirth'), p.birth, 'type="date"')}</div>
      <div class="fz-grid2">${famIn('famF_chip', tk('family.chipNumber'), p.chip, 'inputmode="numeric"')}${famIn('famF_weight', tk('family.weight') + ' (' + PINN_REGION.wUnit() + ')', famWeightIn(p.weight), 'inputmode="decimal"')}</div>
    ` : `
      <div class="fz-grid2">${famIn('famF_birth', tk('family.dateBirth'), p.birth, 'type="date"')}
        <div class="fz-field"><label class="fz-lbl" for="famF_blood">${tk('family.bloodType')}</label><select id="famF_blood" class="fz-in">${FAM_BLOOD.map(b => `<option value="${b}"${(p.blood || '') === b ? ' selected' : ''}>${b || tk('family.unknown')}</option>`).join('')}</select></div>
      </div>
      <div class="fz-grid2">${famIn('famF_height', tk('family.heightCm'), p.height, 'inputmode="numeric"')}${famIn('famF_weight', tk('family.weight') + ' (' + PINN_REGION.wUnit() + ')', famWeightIn(p.weight), 'inputmode="decimal"')}</div>
    `}
    ${famTa('famF_allergies', pet ? tk('family.allergiesIntolerances') : tk('family.allergies'), p.allergies, pet ? tk('family.eGChickenFlea') : tk('family.eGPenicillinNuts'))}
    ${famTa('famF_conditions', pet ? tk('family.illnesses') : tk('family.preExistingConditionsDiagnoses'), p.conditions, pet ? tk('family.eGEpilepsy') : tk('family.eGAsthmaType'))}
    <label class="fz-lbl">${tk('lists.t.i.medication')}</label>
    <div id="famMedList" class="flex flex-col gap-2 mb-2">${r.meds || ('<p class="text-xs text-ink/40">' + tk('family.noMedicationEntered') + '</p>')}</div>
    <button type="button" class="fz-mini-btn mb-4" data-famadd="med">${tk('family.medication2')}</button>
    ${famTa('famF_vaccinations', tk('family.vaccinations'), p.vaccinations, pet ? tk('family.eGRabiesUntil') : tk('family.eGTetanusLast'))}
    ${pet ? '' : `
      <div class="fz-grid2">
        <div class="fz-field"><label class="fz-lbl" for="famF_organ">${tk('family.organDonation')}</label><select id="famF_organ" class="fz-in">
          ${[['', tk('family.notSpecified')], ['yes', tk('family.yes')], ['no', tk('family.no')], ['partial', tk('family.partially')]].map(([v, l]) => `<option value="${v}"${(p.organDonor || '') === v ? ' selected' : ''}>${l}</option>`).join('')}
        </select></div>
        ${famIn('famF_will', tk('family.livingWill'), p.livingWill, ('placeholder="' + escapeHtml(tk('family.eGFolderHallway')) + '"'))}
      </div>`}
    <div class="fz-h mt-2">🏥 ${pet ? tk('family.vetInsurance2') : tk('family.insuranceDoctor2')}</div>
    ${pet ? `
      <div class="fz-grid2">${famIn('famF_vet', tk('family.vet'), p.vet, 'autocomplete="off" data-contact="person" data-contact-tel="famF_vetPhone"')}${famIn('famF_vetPhone', tk('family.vetsPhone'), p.vetPhone, 'type="tel" inputmode="tel"')}</div>
      <div class="fz-grid2">${famIn('famF_insurance', tk('family.insurance'), p.insurance)}${famIn('famF_insuranceNo', tk('family.insuranceNo'), p.insuranceNo)}</div>
    ` : `
      <div class="fz-grid2">${famIn('famF_insurance', tk('family.healthInsurance'), p.insurance)}${famIn('famF_insuranceNo', tk('family.insuranceNo2'), p.insuranceNo)}</div>
      <div class="fz-grid2">${famIn('famF_doctor', tk('family.gp'), p.doctor, 'autocomplete="off" data-contact="person" data-contact-tel="famF_doctorPhone"')}${famIn('famF_doctorPhone', tk('family.gpsPhone'), p.doctorPhone, 'type="tel" inputmode="tel"')}</div>
    `}
    ${famTa('famF_notes', tk('family.importantNotes2'), p.notes, pet ? tk('family.eGAnxiousAround') : tk('family.eGWearsGlasses'))}
    <div class="flex items-center justify-between gap-2 mt-4">
      ${famPass(memberId) ? ('<button type="button" class="px-3 py-2 rounded-lg text-sm text-red-600 hover:bg-red-50" data-famact="clearpass" aria-label="' + escapeHtml(tk('family.deleteEmergencyCard')) + '">' + tk('family.empty') + '</button>') : '<span></span>'}
      <div class="flex gap-2">
        <button type="button" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink" data-famact="cancel">${tk('common.cancel')}</button>
        <button type="button" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium" data-famact="savepass">${tk('common.save')}</button>
      </div>
    </div>`;
famOpenModal(html);
}
function famSavePass() {
const st = famModalState;
if (!st) return;
famSyncLists();
const m = memberById(st.memberId);
if (!m) { famCloseModal(); return; }
const pet = famIsPet(m);
const p = {
phone: famVal('famF_phone'),
birth: famVal('famF_birth'),
weight: famWeightOut(famVal('famF_weight')),
allergies: famVal('famF_allergies'),
conditions: famVal('famF_conditions'),
vaccinations: famVal('famF_vaccinations'),
insurance: famVal('famF_insurance'),
insuranceNo: famVal('famF_insuranceNo'),
notes: famVal('famF_notes'),
meds: st.meds.map(x => ({ name: String(x.name || '').trim(), dose: String(x.dose || '').trim() })).filter(x => x.name || x.dose),
contacts: st.contacts.map(x => ({ name: String(x.name || '').trim(), relation: String(x.relation || '').trim(), phone: String(x.phone || '').trim() })).filter(x => x.name || x.phone),
updated: new Date().toISOString(),
updatedBy: (currentUser() && currentUser().id) || '',
};
if (pet) Object.assign(p, { species: famVal('famF_species'), chip: famVal('famF_chip'), vet: famVal('famF_vet'), vetPhone: famVal('famF_vetPhone') });
else Object.assign(p, { blood: famVal('famF_blood'), height: famVal('famF_height'), organDonor: famVal('famF_organ'), livingWill: famVal('famF_will'), doctor: famVal('famF_doctor'), doctorPhone: famVal('famF_doctorPhone') });
Object.keys(p).forEach(k => { if (p[k] === '' || (Array.isArray(p[k]) && !p[k].length)) delete p[k]; });
emergencyPasses = { ...famPasses(), [st.memberId]: p };
persistState();
famCloseModal();
renderFamily();
finShowToast(tk('family.emergencyCardSaved'));
}
function famClearPass() {
const st = famModalState;
if (!st || childLockActive()) return;
if (!confirm(tk('family.reallyClearEmergencyCard'))) return;
const next = { ...famPasses() };
delete next[st.memberId];
emergencyPasses = next;
persistState();
famCloseModal();
renderFamily();
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('emergencycard');

;
/* js/family.js */




var FAM_BLOOD = ['', '0+', '0−', 'A+', 'A−', 'B+', 'B−', 'AB+', 'AB−'];
var famDetailId = null;
var famSkew = 0; 
var famModalState = null;
var famPickMap = null;
 
function famPasses() { return (emergencyPasses && typeof emergencyPasses === 'object') ? emergencyPasses : {}; }
function famPass(id) { const p = famPasses()[id]; return (p && typeof p === 'object') ? p : null; }
function famIsPet(m) { try { return lsIsPet(m); } catch (e) { return false; } }
function famCanEdit() { return !isCurrentUserGuest() && !childLockActive(); }

function skAiOn() { return !!(typeof recipeAiStatus !== 'undefined' && recipeAiStatus && recipeAiStatus.active); }

function famLocationAllowed() { return !isCurrentUserGuest() && typeof paHas === 'function' && paHas('location.devices'); }
function famNow() { return Date.now() + famSkew; }
function famMyMemberId() { const m = currentMember(); return m ? m.id : ''; }
function famColor(m) { return (m && m.color && m.color !== 'transparent') ? m.color : '#00374A'; }
function famAgo(ms) {
if (!ms) return '';
const d = Math.max(0, famNow() - ms);
if (d < 60 * 1000) return tk('devices.justNow');
if (d < 60 * 60 * 1000) return tk('devices.minutesAgo', { n: Math.round(d / 60000) });
if (d < 24 * 60 * 60 * 1000) return tk('family.hoursAgo', { n: Math.round(d / 3600000) });
const dt = new Date(ms);
return dt.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short' }) + ', ' + dt.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' });
}
function famAge(birth) {
const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birth || ''));
if (!m) return null;
const now = new Date();
let a = now.getFullYear() - Number(m[1]);
if (now.getMonth() + 1 < Number(m[2]) || (now.getMonth() + 1 === Number(m[2]) && now.getDate() < Number(m[3]))) a--;
return a >= 0 && a < 130 ? a : null;
}
function famFmtDate(iso) {
const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}
function famTel(phone) { return 'tel:' + String(phone || '').replace(/[^\d+*#]/g, ''); }
function famAttr(s) { return escapeHtml(s).replace(/"/g, '&quot;'); }
function famAvatarInner(m) {
if (m && m.photo) return `<span class="fam-ava-in"><img src="${famAttr(m.photo)}" alt="" /></span>`;
if (m && m.avatar) return `<span class="fam-ava-in">${escapeHtml(m.avatar)}</span>`;
const initial = ((m && m.name) || '?').trim().charAt(0).toUpperCase() || '?';
return `<span class="fam-ava-in ini" style="background:${famAttr(famColor(m))}">${escapeHtml(initial)}</span>`;
}
function famCopy(text) {
const done = () => finShowToast(tk('family.copied'));
try {
if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, () => famCopyFallback(text, done)); return; }
} catch (e) {   }
famCopyFallback(text, done);
}
function famCopyFallback(text, done) {
const ta = document.createElement('textarea');
ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
document.body.appendChild(ta); ta.select();
try { document.execCommand('copy'); done(); } catch (e) { finShowToast(tk('family.copyingNotPossible'), true); }
ta.remove();
}
 
function sosStart() {
const id = PinnRoute.get('sos');
if (id) {
sosForceId = id;
PinnRoute.clear('sos');
}
if (!sosEnabled()) return;
sosStarted = true;
sosCheck();
}
(function wireSos() {
const overlay = document.getElementById('sosOverlay');
const card = document.getElementById('sosCard');
if (!overlay || !card) return;
card.addEventListener('click', (e) => {
const b = e.target.closest('[data-sosact]');
if (!b) return;
const a = sosAlarms.find(x => x.id === sosOpenId);
switch (b.dataset.sosact) {
case 'close': sosClose(true); break;
case 'end': sosEnd(b); break;
case 'copy': {
if (!a) break;
const c = sosCurrent(a);
if (!c) break;
famCopy(sosAddress(a) + ' (' + Number(c.lat).toFixed(5) + ', ' + Number(c.lon).toFixed(5) + (c.accuracy ? ', ± ' + PINN_REGION.fmtSmall(c.accuracy) : '') + ')');
break;
}
case 'pass': {
if (!a) break;
const mid = a.memberId;
sosClose(true);
famOpenPass(mid);
break;
}
}
});
document.getElementById('sosBanner').addEventListener('click', (e) => {
const id = e.currentTarget.dataset.id;
if (id) sosOpen(id);
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sosOpenId) sosClose(true); });
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'visible' && sosStarted) sosCheck();
});
window.addEventListener('online', () => { if (sosStarted) sosCheck(); });

try {
if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (ev) => {
const d = ev.data || {};
if (d.type !== 'pinn-sos' && d.type !== 'pinn-open') return;
let id = '';
try { id = new URL(d.url || '/', location.origin).searchParams.get('sos') || ''; } catch (e) { id = ''; }
if (d.type === 'pinn-open' && !id) return;
if (!sosEnabled()) return;
sosStarted = true;
if (id && d.type === 'pinn-open') sosForceId = id;
sosCheck();
});
} catch (e) {   }
})();


var famTab = 'overview'; 
var famDetailMode = 'profile'; 
var famPassFrom = ''; 
function famPollWanted() { return !!famDetailId || famTab === 'overview' || famTab === 'location' || (famTab === 'pets' && paCall('pets.wantsPolling') === true); }



function famAddonTab(tab) {
tab = PINN_VOCAB.value('famTab', String(tab || ''));
if (tab === 'location') return famLocationAllowed() && paHas('family.pane.location');
return (tab === 'school' || tab === 'pets') && paHas('family.pane.' + tab);
}

function famHealthOn() { return paHas('family.pane.health'); }

function famEmergencyPaneHtml() {
const n = regionEmergencyCall();
const calls = [`<a class="fz-act-btn fam-sos" href="tel:${escapeHtml(n.rescue)}"><span class="fz-ti">🚑</span>${tk('family.call2', { number: escapeHtml(n.rescue) })}</a>`];
if (n.police && n.police !== n.rescue) calls.push(`<a class="fz-act-btn" href="tel:${escapeHtml(n.police)}"><span class="fz-ti">🚓</span>${tk('family.call3', { number: escapeHtml(n.police) })}</a>`);
const rows = members.filter(m => !famIsPet(m)).map(m => {
const filled = famPassFilled(famPass(m.id));
return `<button type="button" class="fam-pass-row" data-fampass="${famAttr(m.id)}" style="--fam:${famAttr(famColor(m))}">
      <span class="fam-ava sm">${famAvatarInner(m)}</span>
      <span class="min-w-0 flex-1 text-left">
        <span class="block text-sm font-medium truncate">${escapeHtml(memberLabel(m))}</span>
        <span class="block text-[11px] ${filled ? 'text-ink/55' : 'text-mustard'} truncate">${escapeHtml(tk(filled ? 'family.emergencyCard2' : 'family.noEmergencyCardYet'))}</span>
      </span>
      <span class="text-ink/30 text-lg leading-none">›</span>
    </button>`;
}).join('');
return `
    <div class="fam-card">
      <div class="fz-h">${tk('family.emergency2')}</div>
      <div class="flex gap-2">${calls.join('')}</div>
    </div>
    ${rows ? `<div class="fam-card"><div class="fz-h">${tk('family.emergencyCards2')}</div><div class="flex flex-col">${rows}</div></div>` : ''}
    ${paCall('pets.emergencyHtml') || ''}
    <p class="text-[11px] text-ink/40 text-center">${tk('family.emergencyCardsAvailableOffline')}</p>`;
}
function famSetTab(tab) {
tab = PINN_VOCAB.value('famTab', String(tab || '')); 
if (tab === 'uebersicht') tab = 'overview'; 
famTab = ['overview', 'health'].includes(tab) || famAddonTab(tab) ? tab : 'overview';
famDetailId = null;
paCall('health.reset');
paCall('pets.reset');
if (famTab === 'location') paCall('location.resetView');
renderFamily();
if (famPollWanted()) famStartPolling(); else famStopPolling();
const sc = document.getElementById('famScroll');
if (sc) sc.scrollTop = 0;
}
function famOpenPass(memberId) {
famDetailId = memberById(memberId) ? memberId : null;
famDetailMode = 'pass';
famPassFrom = '';
if (currentView !== 'family') setView('family'); else renderFamily();
const sc = document.getElementById('famScroll');
if (sc) sc.scrollTop = 0;
}
function famPassFilled(p) {
return !!p && Object.keys(p).some(k => !['updated', 'updatedBy'].includes(k) && (Array.isArray(p[k]) ? p[k].some(x => x && Object.values(x).some(Boolean)) : String(p[k] || '').trim()));
}
function famHomeHtml() {
const grid = members.length
? `<div id="famGrid" class="fam-grid"></div>`
: `<div class="fam-card text-center py-6"><div class="text-4xl mb-2">${PINN_I18N.famIcon()}</div><div class="font-head text-lg mb-1">${tk('family.noFamilyMembersYet')}</div><p class="text-sm text-ink/50">${tk('family.adminCreatesMembersUnder')}</p></div>`;
return `${grid}
    ${(typeof mlsSubLocked === 'function' && mlsSubLocked('family', 'school', true)) || !paHas('school.todayCard') ? '' : (paCall('school.todayCard') || '')}
    ${famQuickCardsHtml()}
    ${famSosCardHtml()}
    ${members.length ? ('<p class="text-[11px] text-ink/40 text-center">' + tk('family.tapPersonOpenTheir') + '</p>') : ''}`;
}
function famQuickCardsHtml() {
const people = members.filter(m => !famIsPet(m));
const cards = [];
const health = famHealthOn();
cards.push(`<button type="button" class="fam-quick" data-famtabgo="health">
      <span class="fam-quick-ic">🩺</span>
      <span class="fam-quick-t">${tk(health ? 'gh.title' : 'family.emergency')}</span>
      <span class="fam-quick-s">${tk(health ? 'gh.quickSub' : 'family.emergencyQuickSub')}</span>
    </button>`);
if (famAddonTab('location')) cards.push(paCall('location.quickCard') || '');
if (paHas('school.profiles') && !(paCall('school.profiles') || []).length && people.length) {
cards.push(`<button type="button" class="fam-quick" data-famtabgo="school">
      <span class="fam-quick-ic">🎒</span>
      <span class="fam-quick-t">${tk('family.schoolDaycare')}</span>
      <span class="fam-quick-s">${tk('family.timetableParentLettersClosure')}</span>
    </button>`);
}
if (paHas('pets.quickCard')) cards.push(paCall('pets.quickCard') || '');
return `<div class="fam-quick-grid">${cards.join('')}</div>`;
}
function famProfileHtml(m) {
const p = famPass(m.id) || {};
const pet = famIsPet(m);
const age = famAge(p.birth);
const color = famColor(m);
const sp = paCall('school.profile', m.id) || null;
const sub = [m.role && memberLabel(m) !== m.role ? m.role : '', age != null ? tk('family.ageYears', { n: age }) : '', pet && p.species ? p.species : ''].filter(Boolean).join(' · ');
const btns = [
p.phone ? `<a class="fz-act-btn" href="${famAttr(famTel(p.phone))}"><span class="fz-ti">📞</span>${tk('family.callBtn')}</a>` : '',
`<button type="button" class="fz-act-btn" data-famact="pass"><span class="fz-ti">🩺</span>${tk('family.emergencyCard2')}</button>`,
sp ? `<button type="button" class="fz-act-btn" data-sk="open" data-id="${famAttr(m.id)}"><span class="fz-ti">${paCall('school.icon', sp) || '🎒'}</span>${paCall('school.typeLabel', sp) || ''}</button>` : '',
famLocationAllowed() ? (paCall('location.profileButton', m) || '') : '',
].filter(Boolean).join('');
const school = sp ? (paCall('school.memberCard', m, sp) || '')
: (!pet && famCanEdit() && paHas('school.profile') ? `<div class="fam-card flex items-center gap-3">
        <span class="text-3xl leading-none">🎒</span>
        <div class="min-w-0 flex-1"><div class="text-sm font-medium">${tk('family.schoolDaycare2')}</div><div class="text-[11px] text-ink/50">${tk('family.timetableHomeworkParentLetters')}</div></div>
        <button type="button" class="fz-mini-btn" data-sk="addkid" data-id="${famAttr(m.id)}">${tk('family.setUp')}</button>
      </div>` : '');
return `
    <button type="button" class="self-start text-sm text-ink/55 hover:text-pine -mb-1" data-famact="back">${tk('family.family')}</button>
    <div class="fz-hero" style="--fz:${famAttr(color)}">
      ${bwBand(bwKey('person', m.id), '<div class="fam-band"></div>')}
      <div class="fam-hero-ava"><span class="fam-ava big" style="--fam:${famAttr(color)}">${famAvatarInner(m)}<span id="famDetailPing" class="fam-ping${famMemberLive(m.id) ? '' : ' hidden'}"></span></span></div>
      <div class="fam-hero-body">
        <div class="flex items-center gap-2 flex-wrap">
          <div class="font-head text-xl">${escapeHtml(memberLabel(m))}</div>
          ${!pet && p.blood ? `<span class="fam-blood">🩸 ${escapeHtml(p.blood)}</span>` : ''}
        </div>
        ${sub ? `<div class="text-xs text-ink/50 mt-0.5">${escapeHtml(sub)}</div>` : ''}
        <div class="flex gap-2 mt-3">${btns}</div>
      </div>
    </div>
    <div id="famDetailLoc">${famDetailLocHtml(m)}</div>
    ${typeof mlsSubLocked === 'function' && mlsSubLocked('family', 'school', true) ? '' : school}
    ${typeof mlsSubLocked === 'function' && mlsSubLocked('family', 'health', true) ? famPassLockedHtml() : famPassSummaryHtml(m)}`;
}

function famPassLockedHtml() {
return `<button type="button" class="fz-card w-full text-left flex items-center gap-3" data-famact="pass">
      <span class="text-xl">🔒</span>
      <span class="min-w-0 flex-1"><span class="block text-sm font-medium">${tk('family.emergencyCard')}</span><span class="block text-[11px] text-ink/50">${tk('mlock.subTitle', { area: tk('gh.title') })}</span></span>
    </button>`;
}
function famPassSummaryHtml(m) {
const p = famPass(m.id) || {};
const pet = famIsPet(m);
const head = `<div class="flex items-center justify-between gap-2 mb-1"><div class="fz-h" style="margin-bottom:0">${tk('family.emergencyCard')}</div><button type="button" class="fz-mini-btn" data-famact="pass">${tk('shop.open')}</button></div>`;
if (!famPassFilled(p)) {
return `<div class="fam-card">${head}<p class="text-sm text-ink/50">${pet ? tk('family.chipNumberVetMedication') : tk('family.bloodTypeAllergiesMedication')}</p></div>`;
}
const contacts = (Array.isArray(p.contacts) ? p.contacts : []).filter(x => x && (x.name || x.phone)).map(x => x.name || x.phone);
const meds = (Array.isArray(p.meds) ? p.meds : []).filter(x => x && x.name).map(x => x.name);
return `<div class="fam-card">${head}
    ${famRow(tk('family.bloodType'), pet ? '' : p.blood)}
    ${famRow(pet ? tk('family.allergiesIntolerances') : tk('family.allergies'), p.allergies)}
    ${famRow(tk('lists.t.i.medication'), meds.join(', '))}
    ${famRow(tk('lists.t.i.emergencyContacts'), contacts.join(', '))}
  </div>`;
}


var WX_DESC = {
0: tk('wx.clear'), 1: tk('wx.mostlySunny'), 2: tk('wx.partlyCloudy'), 3: tk('wx.overcast'), 45: tk('wx.fog'), 48: tk('wx.freezingFog'),
51: tk('wx.lightDrizzle'), 53: tk('wx.drizzle'), 55: tk('wx.heavyDrizzle'), 56: tk('wx.freezingDrizzle'), 57: tk('wx.freezingDrizzle'),
61: tk('wx.lightRain'), 63: tk('wx.rain'), 65: tk('wx.heavyRain'), 66: tk('wx.freezingRain'), 67: tk('wx.freezingRain'),
71: tk('wx.lightSnow'), 73: tk('wx.snow'), 75: tk('wx.heavySnow'), 77: tk('wx.snowGrains'),
80: tk('wx.rainShowers'), 81: tk('wx.rainShowers'), 82: tk('wx.violentRainShowers'), 85: tk('wx.snowShowers'), 86: tk('wx.snowShowers'),
95: tk('wx.thunderstorm'), 96: tk('wx.thunderstormHail'), 99: tk('wx.thunderstormHail'),
};
var LS_TRIP_WX = 'pinn.tripWeather';
var TRIP_FORMER_SOURCE = { prognose: 'forecast', klima: 'climate' };
var TRIP_WX_TTL = 3 * 60 * 60 * 1000;
var wxState = { place: 'home', sel: '' };
var wxHours = {}; 
var tripWxMem = null; 
var tripWxLoading = {};
var wxCityLoading = {}; 


function wxCityId(place) { return String(place || '').indexOf('city:') === 0 ? String(place).slice(5) : ''; }
function wxCityById(id) {
const list = (typeof wxPlaces !== 'undefined' && Array.isArray(wxPlaces)) ? wxPlaces : [];
return list.find(p => String(p.id) === String(id)) || null;
}
function wxCityDaily(id) {
return (typeof wxCityWeather !== 'undefined' && wxCityWeather[id]) ? wxCityWeather[id] : null;
}

function dailyAttribution() {
const d = weatherDaily ? wxNormalizeDaily(weatherDaily) : null;
return (d && d.attribution) ? d.attribution : 'QWeather';
}


function wxAqiNorm(raw) {
if (!raw) return null;
if (Array.isArray(raw)) return wxAqiNorm({ indexes: raw });
const idxs = Array.isArray(raw.indexes) ? raw.indexes : (Array.isArray(raw.list) ? raw.list : null);
const pols = Array.isArray(raw.pollutants) ? raw.pollutants : [];
let idx = null;
if (idxs) idx = idxs.find(i => i && i.code === 'cn-mee') || idxs.find(i => i && i.code === 'us-epa') || idxs.find(i => i && i.aqi != null) || null;
const flat = idx ? null : raw;
const polVal = code => {
const p = pols.find(x => x && x.code === code);
if (!p) return null;
const v = p.concentration && p.concentration.value != null ? p.concentration.value : (p.value != null ? p.value : null);
return v == null ? null : { value: Math.round(Number(v) * 10) / 10, unit: (p.concentration && p.concentration.unit) || p.unit || '' };
};
const p25 = polVal('pm2p5');
const p10 = polVal('pm10');
const aqi = idx ? idx.aqi : (flat && flat.aqi != null ? flat.aqi : null);
const display = idx ? (idx.aqiDisplay != null ? idx.aqiDisplay : (aqi != null ? String(aqi) : null)) : (flat && flat.aqiDisplay != null ? flat.aqiDisplay : null);
if (aqi == null && display == null) return null;
const primary = idx ? idx.primaryPollutant : (flat ? (flat.primaryPollutant || flat.primary || flat.pollutant) : null);
const primaryName = primary && typeof primary === 'object' ? (primary.name || primary.fullName || primary.code) : primary;
const health = idx ? idx.health : (flat ? flat.health : null);
const advice = health && health.advice ? (health.advice.sensitivePopulation || health.advice.generalPopulation || '') : (flat ? (flat.advice || '') : '');
const level = idx ? idx.level : (flat && flat.level != null ? flat.level : null);
return {
aqi: aqi, display: display, level: level != null ? String(level) : '',
category: idx ? (idx.category || '') : (flat ? (flat.category || '') : ''),
color: idx && idx.color ? idx.color : null,
primary: primaryName || '',
pm25: p25 || (flat ? (flat.pm25 != null ? { value: flat.pm25, unit: flat.pm25Unit || '' } : (flat.pm2p5 != null ? { value: flat.pm2p5, unit: '' } : null)) : null),
pm10: p10 || (flat ? (flat.pm10 != null ? { value: flat.pm10, unit: flat.pm10Unit || '' } : null) : null),
advice: advice || '',
effect: health && health.effect ? health.effect : '',
};
}

function wxAqiInfo(raw) {
const a = wxAqiNorm(raw);
if (!a) return null;
const lv = Number(a.level);
if (lv >= 1 && lv <= 6) {
const names = [tk('wx.aqiGood'), tk('wx.aqiModerate'), tk('wx.aqiSlight'), tk('wx.aqiHeavy'), tk('wx.aqiVery'), tk('wx.aqiSevere')];
const colors = ['#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7', '#7e22ce'];
return { label: names[lv - 1], color: colors[lv - 1], level: lv };
}
const v = Number(a.aqi);
if (!isFinite(v)) return null;
if (v <= 50) return { label: tk('wx.aqiGood'), color: '#22c55e', level: 1 };
if (v <= 100) return { label: tk('wx.aqiModerate'), color: '#eab308', level: 2 };
if (v <= 150) return { label: tk('wx.aqiSlight'), color: '#f97316', level: 3 };
if (v <= 200) return { label: tk('wx.aqiHeavy'), color: '#ef4444', level: 4 };
if (v <= 300) return { label: tk('wx.aqiVery'), color: '#a855f7', level: 5 };
return { label: tk('wx.aqiSevere'), color: '#7e22ce', level: 6 };
}
function wxDesc(code) { return WX_DESC[code] || ''; }
function wxSky(code) {
if (code === 0 || code === 1) return 'sun';
if (code === 2) return 'part';
if (code === 45 || code === 48) return 'fog';
if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
if ([95, 96, 99].includes(code)) return 'storm';
if (code >= 51) return 'rain';
return 'cloud';
}
function wxUvLabel(uv) {
if (uv == null) return '';
if (uv < 3) return tk('wx.low');
if (uv < 6) return tk('wx.moderate');
if (uv < 8) return tk('wx.high');
if (uv < 11) return tk('wx.veryHigh');
return tk('wx.extreme');
}
function wxRainy(d) { return !!d && ((d.rain != null && d.rain >= 50) || (d.mm != null && d.mm >= 1)); }
function wxDayName(iso, i) {
const today = isoDate(new Date());
if (iso === today) return tk('common.today');
if (iso === addDaysToDateStr(today, 1)) return tk('school.tomorrow');
return new Date(iso + 'T12:00:00').toLocaleDateString(sysLocale(), { weekday: 'long' });
}
function wxShortDate(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'numeric' }); }

function wxTips(d, aqi) {
if (!d) return [];
const t = [];
const code = d.code;
if ([95, 96, 99].includes(code)) t.push(['storm', tk('wx.thunderstormsPossibleTakeCare')]);
if ([71, 73, 75, 77, 85, 86, 56, 57, 66, 67].includes(code) || (d.min != null && d.min <= 0)) t.push(['flake', tk('wx.couldSlipperySturdyShoes')]);
if ((d.rain != null && d.rain >= 60) || (d.mm != null && d.mm >= 2)) t.push(['umbrella', tk('wx.takeRainJacketUmbrella')]);
if (d.max != null && d.max <= 5) t.push(['hat', tk('wx.hatScarfGloves')]);
else if (d.max != null && d.max <= 13) t.push(['jacket', tk('wx.wearWarmJacket')]);
else if (d.max != null && d.max >= 26) t.push(['shorts', tk('wx.dressLightDrinkPlenty')]);
if (d.uv != null && d.uv >= 6) t.push(['sunscreen', tk('wx.sunscreenCap')]);
if ((d.gusts != null && d.gusts >= 60) || (d.wind != null && d.wind >= 40)) t.push(['wind', tk('wx.veryWindyHoodInstead')]);
if (!t.length && d.max != null && d.max >= 18 && !wxRainy(d)) t.push(['smile', tk('wx.perfectBeingOutdoors')]);

const aq = wxAqiNorm(aqi);
if (aq && ((aq.level && Number(aq.level) >= 3) || (aq.aqi != null && Number(aq.aqi) > 100))) t.unshift(['wind', tk('wx.aqiTip')]);
return t.slice(0, 3);
}
 
function tripValid(l) {
const tp = l && l.trip;
return !!(tp && tp.place && isFinite(Number(tp.place.lat)) && isFinite(Number(tp.place.lon)) && /^\d{4}-\d{2}-\d{2}$/.test(tp.from || ''));
}
function tripTo(l) { return (l.trip.to && l.trip.to >= l.trip.from) ? l.trip.to : l.trip.from; }
function tripList() {
const today = isoDate(new Date());
let lists = [];
try { lists = (familyLists || []).filter(l => l && l.type === 'pack' && lsVisible(l) && tripValid(l) && tripTo(l) >= today); } catch (e) { lists = []; }
return lists.sort((a, b) => a.trip.from.localeCompare(b.trip.from));
}
function tripById(id) { return tripList().find(l => l.id === id) || null; }

function tripName(l) { return (l.trip.place.title || l.name || tk('wx.trip')); }
function tripDaysUntil(l) { return daysBetweenDateStrs(isoDate(new Date()), l.trip.from); }
function tripWhenText(l) {
const n = tripDaysUntil(l);
if (n > 1) return tk('lists.when.inDays', { n });
if (n === 1) return tk('contract.tomorrow');
if (n === 0) return tk('wx.startsToday');
return tk('wx.underWay');
}
function tripRangeText(l) {
const a = new Date(l.trip.from + 'T12:00:00'), b = new Date(tripTo(l) + 'T12:00:00');
const o = { day: 'numeric', month: 'short' };
return a.getTime() === b.getTime() ? a.toLocaleDateString(sysLocale(), o) : a.toLocaleDateString(sysLocale(), o) + ' – ' + b.toLocaleDateString(sysLocale(), o);
}
function tripSig(place, from, to) { return [Math.round(Number(place.lat) * 100) / 100, Math.round(Number(place.lon) * 100) / 100, from, to || from].join('|'); }
function tripCacheRead() {
if (tripWxMem) return tripWxMem;
try { tripWxMem = JSON.parse(localStorage.getItem(LS_TRIP_WX) || '{}') || {}; } catch (e) { tripWxMem = {}; }

Object.keys(tripWxMem).forEach(k => {
const c = tripWxMem[k];
if (c && c.data && c.data.tage) c.data = wxDataNew(c.data);

if (c && c.data && Array.isArray(c.data.days)) c.data.days.forEach(d => { if (d && TRIP_FORMER_SOURCE[d.source]) d.source = TRIP_FORMER_SOURCE[d.source]; });
});
return tripWxMem;
}
function tripCacheWrite() {
const c = tripCacheRead();
const now = Date.now();
Object.keys(c).forEach(k => { if (!c[k] || now - c[k].ts > 3 * 24 * 60 * 60 * 1000) delete c[k]; });
try { localStorage.setItem(LS_TRIP_WX, JSON.stringify(c)); } catch (e) {   }
}
function tripCached(place, from, to) {
const c = tripCacheRead()[tripSig(place, from, to)];
return c ? c.data : null;
}
async function tripWeatherFetch(place, from, to, force) {
const sig = tripSig(place, from, to);
const c = tripCacheRead()[sig];
if (c && !force && Date.now() - c.ts < TRIP_WX_TTL) return c.data;
if (tripWxLoading[sig]) return tripWxLoading[sig];
const job = (async () => {
try {
const res = await apiFetch('/api/pinn/residence/travel-weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: place.lat, lon: place.lon, from: from, until: to || from }) });
if (res.status === 404) throw new Error(tk('wx.serverPartHolidayWeather'));
const body = await res.json().catch(() => ({}));
if (body.error && !(Array.isArray(body.days) && body.days.length)) throw new Error(body.error);
tripCacheRead()[sig] = { ts: Date.now(), data: body };
tripCacheWrite();
return body;
} catch (e) {
if (c) return c.data; 
throw e;
} finally { delete tripWxLoading[sig]; }
})();
tripWxLoading[sig] = job;
return job;
}
function tripWeather(l, force) { return tripWeatherFetch(l.trip.place, l.trip.from, tripTo(l), force); }

function tripSummary(data, from, to) {
const days = (data && Array.isArray(data.days) ? data.days : []).filter(d => d && (!from || d.date >= from) && (!to || d.date <= to) && d.max != null);
if (!days.length) return null;
const avg = k => { const v = days.map(d => d[k]).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
const counts = {};
days.forEach(d => { const s = wxSky(d.code); counts[s] = (counts[s] || 0) + 1; });
const sky = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
const skyCode = { sun: 0, part: 2, cloud: 3, fog: 45, rain: 61, snow: 71, storm: 95 }[sky];
const sun = days.map(d => d.sun).filter(x => x != null);
return {
n: days.length, max: avg('max'), min: avg('min'),
hot: Math.max(...days.map(d => d.max)), cold: Math.min(...days.map(d => d.min != null ? d.min : d.max)),
rainDays: days.filter(wxRainy).length, code: skyCode, sky,
sun: sun.length ? Math.round(sun.reduce((a, b) => a + b, 0) / sun.length * 10) / 10 : null,
uv: Math.max(0, ...days.map(d => d.uv || 0)),
climate: false, someClimate: false,
};
}

function tripPackTips(sum) {
if (!sum) return [];
const t = [];
if (sum.rainDays >= 1) t.push(tk('lists.t.i.rainJacket'), tk('lists.t.i.umbrella'));
if (sum.rainDays >= 3) t.push(tk('wx.waterproofShoes'));
if (sum.hot >= 25 || sum.uv >= 6) t.push(tk('lists.t.i.sunscreen'), tk('wx.sunglasses'), tk('lists.t.i.sunHatCap'));
if (sum.uv >= 7) t.push(tk('lists.t.i.afterSun'));
if (sum.hot >= 22) t.push(tk('lists.t.i.swimwear'));
if (sum.cold <= 10) t.push(tk('lists.t.i.warmJumper'), tk('lists.t.i.trousers'));
if (sum.cold <= 3) t.push(tk('wx.hatGloves'), tk('wx.winterJacket'));
if (sum.code === 71 || sum.cold <= -2) t.push(tk('lists.t.i.winterBoots'));
return [...new Set(t)];
}
function tripMissingTips(l, sum) {
const have = new Set((l.items || []).map(i => normalizeForGrouping(i.text || '')));
return tripPackTips(sum).filter(x => !have.has(normalizeForGrouping(x)));
}
function tripAddTips(l, tips) {
if (!tips.length) return 0;
const now = Date.now();
const add = tips.map((text, i) => ({ id: lsId('fi'), text, done: false, section: tk('lists.weatherTips'), createdAt: now + i }));
lsUpdateList(l.id, x => ({ ...x, items: [...x.items, ...add] }));
lsCommit();
return add.length;
}
 
function wxTileTripsHtml() {
const trips = tripList().filter(l => tripDaysUntil(l) <= 21).slice(0, 2);
if (!trips.length) return '';
return `<div class="ov-wx-trips">${trips.map(l => {
    const data = tripCached(l.trip.place, l.trip.from, tripTo(l));
    if (!data && tripDaysUntil(l) <= 60) tripWeather(l).then(() => renderWeatherTile()).catch(() => { /* later */ });
    const sum = tripSummary(data);
    const going = tripDaysUntil(l) <= 0;
    return `<button type="button" class="ov-wx-trip${going ? ' now' : ''}" data-wxtrip="${escapeHtml(l.id)}">
      <span class="ov-wx-trip-ic">${escapeHtml(l.icon || '🧳')}</span>
      <span class="ov-wx-trip-t"><b>${escapeHtml(tripName(l))}</b><small>${escapeHtml(tripWhenText(l))}</small></span>
      ${sum ? `<span class="ov-wx-trip-w">${weatherIconForCode(sum.code)} <b>${tDeg(sum.max)}</b><span class="ov-weather-min">${tDeg(sum.min)}</span></span>` : '<span class="ov-wx-trip-w">…</span>'}
    </button>`;
  }).join('')}</div>`;
}
 
function wxOpen(place) {
const ov = document.getElementById('wxOverlay');
if (!ov) return;
const p = String(place || 'home');
wxState.place = (p === 'home' || wxCityId(p) || tripById(p)) ? p : 'home';
wxState.sel = '';
ov.classList.remove('hidden');
document.documentElement.classList.add('wx-open');
wxRender();
const sh = ov.querySelector('.wx-sheet');
if (sh) sh.scrollTop = 0;
if (wxState.place === 'home') {
if (!weatherDaily || Date.now() - (Number(weatherDaily.ts) || 0) > 30 * 60 * 1000 || !(weatherDaily.days || []).some(d => d.wind != null)) {
Promise.resolve(fetchWeather()).then(() => { if (!ov.classList.contains('hidden') && wxState.place === 'home') wxRender(); });
}
} else if (wxCityId(wxState.place)) {
wxLoadCity(wxState.place);
} else {
const l = tripById(wxState.place);
tripWeather(l).then(() => wxRender()).catch(e => { wxState.err = e.message; wxRender(); });
}
}
function wxClose() {
const ov = document.getElementById('wxOverlay');
if (ov) ov.classList.add('hidden');
document.documentElement.classList.remove('wx-open');
}
function wxPlaceTabs() {
const trips = tripList();
const cities = (typeof wxPlaces !== 'undefined' && Array.isArray(wxPlaces)) ? wxPlaces : [];
if (!trips.length && !cities.length) return '';
const home = `<button type="button" class="wx-tab${wxState.place === 'home' ? ' active' : ''}" data-wxplace="home">${wxIcon('home')} <span>${tk('nav.home')}</span></button>`;
const cityTabs = cities.map(p => {
const key = 'city:' + p.id;
return `<button type="button" class="wx-tab${wxState.place === key ? ' active' : ''}" data-wxplace="${escapeHtml(key)}">${wxIcon('pin')} <span>${escapeHtml(p.title)}</span></button>`;
}).join('');
const tripTabs = trips.map(l => `<button type="button" class="wx-tab${wxState.place === l.id ? ' active' : ''}" data-wxplace="${escapeHtml(l.id)}">${escapeHtml(l.icon || '🧳')} ${escapeHtml(tripName(l))}</button>`).join('');
return `<div class="wx-tabs">${home}${cityTabs}${tripTabs}</div>`;
}

async function wxLoadCity(placeKey) {
const id = wxCityId(placeKey);
const place = wxCityById(id);
if (!place) { wxState.place = 'home'; wxRender(); return; }
if (wxCityLoading[placeKey]) return wxCityLoading[placeKey];
const job = (async () => {
try {
await fetchWeatherCity(place);
wxState.err = '';
} catch (e) {
wxState.err = e.message || tk('app.offline');
}
if (!document.getElementById('wxOverlay').classList.contains('hidden') && wxState.place === placeKey) wxRender();
})();
wxCityLoading[placeKey] = job;
try { await job; } finally { delete wxCityLoading[placeKey]; }
}
function wxRender() {
const body = document.getElementById('wxBody');
if (!body) return;
const cityId = wxCityId(wxState.place);
if (cityId) {
const place = wxCityById(cityId);
if (!place) { wxState.place = 'home'; } else { body.innerHTML = wxCityHtml(place); wxAfterRender(); return; }
}
if (wxState.place !== 'home') { const l = tripById(wxState.place); if (l) { body.innerHTML = wxTripHtml(l); wxAfterRender(); return; } wxState.place = 'home'; }
readWeatherDailyCache();
const daily = weatherDaily ? wxNormalizeDaily(weatherDaily) : null;
const today = isoDate(new Date());
const days = daily && Array.isArray(daily.days) ? daily.days.filter(d => d && d.date >= today).slice(0, 30) : [];
const t0 = days[0];
const sky = wxSky(weatherData && weatherData.code != null ? weatherData.code : (t0 ? t0.code : 3));
const hero = `<div class="wx-hero sky-${sky}">
    <div class="wx-hero-deco" aria-hidden="true">${weatherIconForCode(weatherData && weatherData.code != null ? weatherData.code : (t0 ? t0.code : 3))}</div>
    <div class="wx-kicker">${wxIcon('home')} <span>${tk('nav.home')}</span></div>
    <div class="wx-place">${escapeHtml((daily && daily.label) || tk('app.weather'))}</div>
    ${weatherData && weatherData.temp != null ? `<div class="wx-now"><b>${tDeg(weatherData.temp)}</b><span>${escapeHtml(wxDesc(weatherData.code))}</span></div>` : ''}
    <div class="wx-hero-sub">${t0 ? `<span>↑ <b>${tDeg(t0.max)}</b></span><span>↓ <b>${tDeg(t0.min)}</b></span>` : ''}${weatherData && weatherData.feels != null ? `<span><span>${tk('wx.feelsLike')}</span> <b>${tDeg(weatherData.feels)}</b></span>` : ''}${weatherData && weatherData.wind != null ? `<span>${wxIcon('wind')} <b>${PINN_REGION.fmtSpeed(weatherData.wind)}</b></span>` : ''}</div>
  </div>`;
let list = '';
if (!days.length) {
list = `<div class="wx-empty">${weatherNoLocation ? ('<span>' + tk('wx.noHomeSetYet') + '</span>') : ('<span>' + tk('wx.loadingWeather') + '</span>')}</div>`;
} else {
list = wxDaysHtml(days, 'home');
}
const tips = t0 ? wxTips(t0, daily && daily.aqi) : [];
body.innerHTML = `${hero}${wxPlaceTabs()}<div class="wx-wrap">
    ${tips.length ? `<div class="wx-card wx-tips"><div class="wx-h">${wxIcon('shirt')} <span>${tk('wx.whatWearToday')}</span></div>${tips.map(([i, t]) => `<div class="wx-tip"><span>${wxIcon(i)}</span><span>${escapeHtml(t)}</span></div>`).join('')}</div>` : ''}
    ${wxAqiCard(daily && daily.aqi)}
    ${wxWarningCard(daily && daily.warnings)}
    <div class="wx-card"><div class="wx-h">${wxIcon('calendar')} <span>${tk('wx.n30Days')}</span></div>${list}</div>
    ${daily && daily.ts ? `<p class="wx-note"><span>${tk('lists.item.status')}</span> ${escapeHtml(new Date(daily.ts).toLocaleString(sysLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }))} · ${escapeHtml(daily.attribution || 'QWeather')}</p>` : ''}
  </div>`;
wxAfterRender();
}

function wxAqiCard(raw) {
const aqi = wxAqiNorm(raw);
const info = wxAqiInfo(raw);
if (!info) return '';
const num = (v) => (v == null || v === '' || isNaN(Number(v))) ? '' : String(Math.round(Number(v)));
const unit = (p) => (p && p.unit ? ' ' + p.unit : '');
const pol = aqi.primary;
const level = aqi.level || String(info.level);
return `<div class="wx-card wx-aqi">
    <div class="wx-h">${wxIcon('wind')} <span>${tk('wx.aqiTitle')}</span></div>
    <div class="wx-aqi-main">
      <span class="wx-aqi-badge" style="background:${info.color}"><b>${escapeHtml(String(aqi.display != null ? aqi.display : (aqi.aqi != null ? aqi.aqi : '')))}</b><small>${escapeHtml(info.label)}</small></span>
      <div class="wx-tiles">
        ${wxTile(wxIcon('drop'), tk('wx.aqiPm25'), num(aqi.pm25 && aqi.pm25.value) ? num(aqi.pm25.value) + unit(aqi.pm25) : '')}
        ${wxTile(wxIcon('drop'), tk('wx.aqiPm10'), num(aqi.pm10 && aqi.pm10.value) ? num(aqi.pm10.value) + unit(aqi.pm10) : '')}
      </div>
    </div>
    ${pol ? `<p class="wx-note2">${escapeHtml(tk('wx.aqiPrimary'))}: ${escapeHtml(pol)}</p>` : ''}
    ${aqi.advice ? `<p class="wx-note2">${escapeHtml(aqi.advice)}</p>` : `<p class="wx-note2">${escapeHtml(tk('wx.aqiAdvice'))}</p>`}
  </div>`;
}


function wxWarnNorm(w) {
if (!w) return null;
const ev = w.eventType || {};
const mt = w.messageType || {};

const state = String(mt.code || w.state || '').toLowerCase();
if (state === 'cancel' || state === 'cancelled' || state === 'canceled') return null;
const title = w.headline || w.title || w.name || (ev.name ? ev.name : '') || '';
const text = w.description || w.text || w.content || w.criteria || '';
const instr = w.instruction || w.advice || '';
if (!title && !text && !instr) return null;
const color = (w.color && w.color.code) ? w.color.code : (w.colorCode || '');
const sev = w.severity || w.level || '';
return {
title: title,
text: text,
instruction: instr,
event: ev.name || w.event || '',
eventCode: ev.code || w.eventCode || '',
sender: w.senderName || w.sender || '',
severity: sev,
severityText: wxSeverityText(sev),
state: mt.code || w.state || '',
color: color,
colorHex: (w.color && w.color.red != null) ? 'rgb(' + w.color.red + ',' + w.color.green + ',' + w.color.blue + ')' : '',
effective: w.effectiveTime || w.start || w.startTime || '',
expire: w.expireTime || w.end || w.endTime || '',
issued: w.issuedTime || '',
};
}
function wxSeverityText(sev) {
const s = String(sev || '').toLowerCase();
if (!s) return '';
if (s === 'extreme') return tk('wx.sevExtreme');
if (s === 'severe') return tk('wx.sevSevere');
if (s === 'moderate') return tk('wx.sevModerate');
if (s === 'minor') return tk('wx.sevMinor');
if (s === 'unknown') return tk('wx.sevUnknown');

if (s === 'red') return tk('wx.sevSevere');
if (s === 'orange') return tk('wx.sevModerate');
if (s === 'yellow') return tk('wx.sevMinor');
if (s === 'blue') return tk('wx.sevMinor');
return '';
}
function wxWarningCard(warnings) {
const list = (Array.isArray(warnings) ? warnings : []).map(wxWarnNorm).filter(Boolean);
if (!list.length) return '';
return `<div class="wx-card wx-alert">
    <div class="wx-h">${wxIcon('storm')} <span>${tk('wx.alertTitle')}</span></div>
    ${list.map(w => {
      const head = w.event || w.title || tk('wx.alertTitle');
      const sub = w.title && w.title !== head ? w.title : '';
      const colorCls = w.color ? ' lv-' + String(w.color).toLowerCase() : '';
      return `<details class="wx-alert-item${colorCls}"${w.colorHex ? ` style="--wx-alert-color:${w.colorHex}"` : ''}>
        <summary>${escapeHtml(head)}${w.severityText ? ` <span class="wx-alert-lv">${escapeHtml(w.severityText)}</span>` : ''}
          ${sub ? `<span class="wx-alert-sub">${escapeHtml(sub)}</span>` : ''}</summary>
        ${w.text ? `<div class="wx-alert-text">${escapeHtml(w.text)}</div>` : ''}
        ${w.instruction ? `<div class="wx-alert-text wx-alert-instr">${escapeHtml(w.instruction)}</div>` : ''}
        <p class="wx-note2">${w.sender ? escapeHtml(w.sender) + ' · ' : ''}${w.effective ? escapeHtml(tk('wx.alertFrom')) + ' ' + escapeHtml(w.effective) : ''}${w.expire ? ' · ' + escapeHtml(tk('wx.alertTo')) + ' ' + escapeHtml(w.expire) : ''}</p>
      </details>`;
    }).join('')}
  </div>`;
}

function wxCityHtml(place) {
const daily = wxCityDaily(place.id);
const today = isoDate(new Date());
const days = daily && Array.isArray(daily.days) ? daily.days.filter(d => d && d.date >= today).slice(0, 30) : [];
const t0 = days[0];
const cur = daily && daily.current;
const sky = wxSky(cur && cur.code != null ? cur.code : (t0 ? t0.code : 3));
const hero = `<div class="wx-hero sky-${sky}">
    <div class="wx-hero-deco" aria-hidden="true">${weatherIconForCode(cur && cur.code != null ? cur.code : (t0 ? t0.code : 3))}</div>
    <div class="wx-kicker">${wxIcon('pin')} <span>${tk('wx.cityWeather')}</span></div>
    <div class="wx-place">${escapeHtml(place.title)}</div>
    ${place.addition ? `<div class="wx-place-sub">${escapeHtml(place.addition)}</div>` : ''}
    ${cur && cur.temp != null ? `<div class="wx-now"><b>${tDeg(cur.temp)}</b><span>${escapeHtml(wxDesc(cur.code))}</span></div>` : ''}
    <div class="wx-hero-sub">${t0 ? `<span>↑ <b>${tDeg(t0.max)}</b></span><span>↓ <b>${tDeg(t0.min)}</b></span>` : ''}${cur && cur.feels != null ? `<span><span>${tk('wx.feelsLike')}</span> <b>${tDeg(cur.feels)}</b></span>` : ''}${cur && cur.wind != null ? `<span>${wxIcon('wind')} <b>${PINN_REGION.fmtSpeed(cur.wind)}</b></span>` : ''}</div>
  </div>`;
let list = '';
if (!days.length) {
list = `<div class="wx-empty"><span>${wxState.err ? escapeHtml(wxState.err) : tk('wx.loadingWeather')}</span></div>`;
} else {
list = wxDaysHtml(days, 'city:' + place.id);
}
const tips = t0 ? wxTips(t0, daily && daily.aqi) : [];
return `${hero}${wxPlaceTabs()}<div class="wx-wrap">
    ${tips.length ? `<div class="wx-card wx-tips"><div class="wx-h">${wxIcon('shirt')} <span>${tk('wx.whatWearToday')}</span></div>${tips.map(([i, t]) => `<div class="wx-tip"><span>${wxIcon(i)}</span><span>${escapeHtml(t)}</span></div>`).join('')}</div>` : ''}
    ${wxAqiCard(daily && daily.aqi)}
    ${wxWarningCard(daily && daily.warnings)}
    <div class="wx-card"><div class="wx-h">${wxIcon('calendar')} <span>${tk('wx.n30Days')}</span></div>${list}</div>
    ${daily && daily.ts ? `<p class="wx-note"><span>${tk('lists.item.status')}</span> ${escapeHtml(new Date(daily.ts).toLocaleString(sysLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }))} · ${escapeHtml(daily.attribution || 'QWeather')}</p>` : ''}
  </div>`;
}
function wxDaysHtml(days, placeKey) {
const lo = Math.min(...days.map(d => d.min != null ? d.min : d.max));
const hi = Math.max(...days.map(d => d.max));
const span = Math.max(1, hi - lo);
const today = isoDate(new Date());
let html = '';
let lastKind = '';
days.forEach((d, i) => {
const idx = daysBetweenDateStrs(today, d.date);
const kind = idx >= 7 ? 'trend' : 'near';
if (kind !== lastKind && (kind !== 'near' || lastKind)) {
html += `<div class="wx-sep">${kind === 'trend' ? (wxIcon('trend') + ' <span>' + tk('wx.trendStillUncertain') + '</span>') : (wxIcon('far') + ' <span>' + tk('wx.forecast') + '</span>')}</div>`;
}
lastKind = kind;
const mn = d.min != null ? d.min : d.max;
const left = Math.round((mn - lo) / span * 100), right = Math.round((hi - d.max) / span * 100);
const open = wxState.sel === d.date;
html += `<button type="button" class="wx-row${open ? ' open' : ''} ${kind}" data-wxday="${d.date}" aria-expanded="${open ? 'true' : 'false'}">
      <span class="wx-d"><b>${escapeHtml(wxDayName(d.date, i))}</b><small>${escapeHtml(wxShortDate(d.date))}</small></span>
      <span class="wx-ic">${weatherIconForCode(d.code)}</span>
      <span class="wx-rain">${d.rain != null && d.rain >= 10 ? `${wxIcon('drop')}<b>${d.rain}</b>%` : ''}</span>
      <span class="wx-mn">${mn != null ? tDeg(mn) : ''}</span>
      <span class="wx-range"><i style="left:${left}%;right:${right}%"></i></span>
      <span class="wx-mx">${tDeg(d.max)}</span>
    </button>
    ${open ? `<div class="wx-detail">${wxDetailHtml(d, placeKey, kind)}</div>` : ''}`;
});
return html;
}
function wxTile(ic, label, value, sub) {
if (value == null || value === '') return '';
return `<div class="wx-tile"><span class="wx-tile-ic">${ic}</span><span class="wx-tile-l">${escapeHtml(label)}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
}
function wxDetailHtml(d, placeKey, kind) {
const desc = wxDesc(d.code);
const arrow = d.direction != null ? `<span class="wx-arrow" style="transform:rotate(${(d.direction + 180) % 360}deg)">↑</span>` : '';
const tiles = [
wxTile(wxIcon('thermo'), tk('wx.feelsLike2'), d.feelsMax != null ? (d.feelsMin != null ? tDeg(d.feelsMin) + ' / ' : '') + tDeg(d.feelsMax) : null),
wxTile(wxIcon('drop'), tk('wx.rain'), d.mm != null ? escapeHtml(PINN_REGION.fmtRain(d.mm)) : null, d.rainHours ? `<b>${d.rainHours}</b> <span>${tk('family.hr')}</span>` : (d.rain != null ? `<b>${d.rain}</b> %` : '')),
wxTile(wxIcon('wind'), tk('wx.wind'), d.wind != null ? `${arrow}${PINN_REGION.fmtSpeed(d.wind)}` : null, d.gusts != null ? `<span>${tk('wx.gusts')}</span> <b>${PINN_REGION.fmtSpeed(d.gusts)}</b>` : ''),
wxTile(wxIcon('uv'), tk('wx.uvIndex'), d.uv != null ? String(Math.round(d.uv)) : null, d.uv != null ? escapeHtml(wxUvLabel(d.uv)) : ''),
wxTile(wxIcon('sun'), tk('wx.sun'), d.sun != null ? escapeHtml(String(d.sun).replace('.', ',')) + ' h' : null),
wxTile(wxIcon('sunrise'), tk('wx.sunriseSunset'), d.sunrise ? d.sunrise + ' · ' + (d.sunset || '') : null),
].join('');
const tips = wxTips(d);
const key = (placeKey || 'home') + '|' + d.date;
const h = wxHours[key];
let hours = '';
const loading = `<div class="wx-hours-load">${wxIcon('hourglass')} <span>${tk('wx.loadingHourlyForecast')}</span></div>`;
if (h && Array.isArray(h.hours) && h.hours.length) {
const now = new Date().getHours();
const rows = h.hours.filter(x => d.date !== isoDate(new Date()) || Number(x.h) >= now);
hours = `<div class="wx-hours">${rows.map(x => `<div class="wx-hour${x.isDay ? '' : ' night'}"><small>${escapeHtml(x.h)}</small><span>${x.isDay ? weatherIconForCode(x.code) : weatherIconForCode(x.code, true)}</span><b>${x.temp != null ? tDeg(x.temp) : ''}</b><i class="wx-hbar"><em style="height:${Math.min(100, x.rain || 0)}%"></em></i><small class="wx-hr">${x.rain ? x.rain + '%' : ''}</small></div>`).join('')}</div>`;
} else if (h && h.loading) {
hours = loading;
} else if (!h) {
const diff = daysBetweenDateStrs(isoDate(new Date()), d.date);
if (diff >= 0 && diff <= 15) hours = loading;
} else if (h.err) {

hours = `<div class="wx-hours-load">${wxIcon('hourglass')} <span>${escapeHtml(tk('wx.hourlyUnavailable'))}</span></div>`;
}
return `${desc ? `<p class="wx-dd"><b>${escapeHtml(desc)}</b>${d.uncertain || kind === 'trend' ? (' · <span>' + tk('wx.trend') + '</span>') : ''}</p>` : ''}
    ${hours}
    <div class="wx-tiles">${tiles}</div>
    ${tips.length ? `<div class="wx-tips-in">${tips.map(([i, t]) => `<span class="wx-chip">${wxIcon(i)} <span>${escapeHtml(t)}</span></span>`).join('')}</div>` : ''}`;
}
async function wxLoadHours(placeKey, date) {
const key = placeKey + '|' + date;
const c = wxHours[key];
if (c && (c.loading || (Date.now() - c.ts < 30 * 60 * 1000))) return;
const payload = { date: date };
const cityId = wxCityId(placeKey);
if (cityId) { const p = wxCityById(cityId); if (!p) { wxHours[key] = { hours: [], ts: Date.now(), out: true, err: '' }; return; } payload.lat = p.lat; payload.lon = p.lon; }
else if (placeKey !== 'home') { const l = tripById(placeKey); if (!l) { wxHours[key] = { hours: [], ts: Date.now(), out: true, err: '' }; return; } payload.lat = l.trip.place.lat; payload.lon = l.trip.place.lon; }
wxHours[key] = { loading: true, ts: Date.now() };
try {
const res = await apiFetch('/api/pinn/residence/weather-day', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
const body = await res.json().catch(() => ({}));
const hours = Array.isArray(body.hours) ? body.hours : [];

wxHours[key] = { hours: hours, ts: Date.now(), out: !!(body.outOfRange || body.noPlace), err: res.ok && !body.error ? '' : (body.error || tk('common.error')) };
} catch (e) {

wxHours[key] = { hours: [], ts: Date.now() - 28 * 60 * 1000, err: tk('app.offline') };
}
if (wxState.sel === date && wxState.place === placeKey) wxRender();
}
function wxAfterRender() {
if (!wxState.sel) return;
const today = isoDate(new Date());
const diff = daysBetweenDateStrs(today, wxState.sel);
if (diff < 0 || diff > 15) return;

wxLoadHours(wxState.place, wxState.sel);
}
function wxTripHtml(l) {
const data = tripCached(l.trip.place, l.trip.from, tripTo(l));
const sum = tripSummary(data);
const sky = sum ? sum.sky : 'part';
const when = tripWhenText(l);
const hero = `<div class="wx-hero sky-${sky} trip">
    <div class="wx-hero-deco" aria-hidden="true">${escapeHtml(l.icon || '🧳')}</div>
    <div class="wx-kicker">${wxIcon('suitcase')} <span>${tk('wx.holidayWeather')}</span></div>
    <div class="wx-place">${escapeHtml(tripName(l))}</div>
    ${l.trip.place.addition ? `<div class="wx-place-sub">${escapeHtml(l.trip.place.addition)}</div>` : ''}
    <div class="wx-hero-sub"><span>${wxIcon('calendar')} ${escapeHtml(tripRangeText(l))}</span><span>${escapeHtml(when)}</span></div>
  </div>`;
let content = '';
if (!data) {
content = `<div class="wx-card"><div class="wx-empty">${wxState.err ? escapeHtml(wxState.err) : ('<span>' + tk('wx.loadingHolidayWeather') + '</span>')}</div></div>`;
} else if (data.over) {
content = `<div class="wx-card"><div class="wx-empty"><span>${tk('wx.holidayAlreadyOver')}</span></div></div>`;
} else {
const days = (data.days || []).filter(d => d && d.max != null);
const tips = tripMissingTips(l, sum);
content = `${sum ? `<div class="wx-card wx-sum">
        <div class="wx-sum-main"><span class="wx-sum-ic">${weatherIconForCode(sum.code)}</span><div><b>${tDeg(sum.max)}</b><span class="wx-sum-min">${tDeg(sum.min)}</span><div class="wx-sum-l"><span>${tk('wx.avgDayNight')}</span></div></div></div>
        <div class="wx-sum-chips">
          <span class="wx-chip">${wxIcon(sum.rainDays ? 'rain' : 'part')} ${sum.rainDays ? `<b>${sum.rainDays}</b> <span>${sum.rainDays === 1 ? tk('wx.rainyDay') : tk('wx.rainyDays')}</span>` : ('<span>' + tk('wx.dry') + '</span>')}</span>
          ${sum.sun != null ? `<span class="wx-chip">${wxIcon('sun')} <b>${String(sum.sun).replace('.', ',')}</b> <span>${tk('wx.hrsSunDay')}</span></span>` : ''}
          <span class="wx-chip">${wxIcon('thermo')} <b>${tDeg(sum.cold)}</b> – <b>${tDeg(sum.hot)}</b></span>
        </div>
      </div>` : ''}
      ${tips.length ? `<div class="wx-card"><div class="wx-h">${wxIcon('backpack')} <span>${tk('wx.packWeather')}</span></div><div class="wx-pack">${tips.map(t => `<button type="button" class="wx-pack-chip" data-wxtip="${escapeHtml(t)}">＋ <span>${escapeHtml(t)}</span></button>`).join('')}</div>
        <button type="button" class="wx-btn" data-wxtipall="1">✓ <span>${tk('wx.addAllPackingList')}</span></button></div>` : ''}
      <div class="wx-card"><div class="wx-h">${wxIcon('calendar')} <span>${tk('wx.dayDay')}</span></div>${days.length ? wxDaysHtml(days, l.id) : ('<div class="wx-empty"><span>' + tk('wx.noDataYet') + '</span></div>')}</div>
      ${data.forecastError ? `<p class="wx-note">${escapeHtml(data.forecastError)}</p>` : ''}`;
}
return `${hero}${wxPlaceTabs()}<div class="wx-wrap">${content}
    <button type="button" class="wx-btn ghost" data-wxlist="${escapeHtml(l.id)}">${wxIcon('suitcase')} <span>${tk('wx.packingList')}</span> ›</button>
    <p class="wx-note">${escapeHtml(dailyAttribution())}</p></div>`;
}
(function wxWire() {
const ov = document.getElementById('wxOverlay');
if (!ov) return;
document.getElementById('wxClose').addEventListener('click', wxClose);
ov.addEventListener('click', (e) => {
if (e.target === ov) { wxClose(); return; }
const pl = e.target.closest('[data-wxplace]');
if (pl) { wxOpen(pl.dataset.wxplace); return; }
const day = e.target.closest('[data-wxday]');
if (day) { wxState.sel = wxState.sel === day.dataset.wxday ? '' : day.dataset.wxday; wxRender(); return; }
const tip = e.target.closest('[data-wxtip]');
const all = e.target.closest('[data-wxtipall]');
if (tip || all) {
const l = tripById(wxState.place);
if (!l) return;
const sum = tripSummary(tripCached(l.trip.place, l.trip.from, tripTo(l)));
const list = tip ? [tip.dataset.wxtip] : tripMissingTips(l, sum);
const n = tripAddTips(lsGetList(l.id) || l, list);
finShowToast(n === 1 ? tk('wx.addedPackingList') : `${tk('wx.thingsAddedPackingList', { n })}`);
wxRender();
return;
}
const go = e.target.closest('[data-wxlist]');
if (go) { wxClose(); setView('lists'); lsOpenList(go.dataset.wxlist); }
});
document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ov.classList.contains('hidden')) wxClose(); });
const tile = document.getElementById('weatherTileSection');
if (tile) tile.addEventListener('click', (e) => {
const t = e.target.closest('[data-wxtrip]');
wxOpen(t ? t.dataset.wxtrip : 'home');
});
})();
 
var lsTripSugSeq = 0;
var lsTripSugTimer = null;
var lsTripHits = [];
var lsTripWxSeq = 0;
function lsTripInit(l) {
const ctx = lsListCtx;
const wrap = document.getElementById('lsTripWrap');
if (!wrap || !ctx) return;
const isPack = ctx.type === 'pack';
wrap.classList.toggle('hidden', !isPack);
if (!isPack) return;
document.getElementById('lsListDateWrap').classList.add('hidden');
const tp = l && l.trip ? l.trip : null;
ctx.trip = { place: tp && tp.place ? { ...tp.place } : null, from: tp ? tp.from : (l && l.date) || '', to: tp ? (tp.to || '') : '' };
document.getElementById('lsTripPlace').value = '';
document.getElementById('lsTripFrom').value = ctx.trip.from || '';
document.getElementById('lsTripTo').value = ctx.trip.to || '';
document.getElementById('lsTripSug').innerHTML = '';
lsTripHits = [];
const tips = document.getElementById('lsTripTipsWrap');
tips.classList.add('hidden'); tips.classList.remove('flex');
document.getElementById('lsTripTips').checked = true;
lsTripDrawChosen();
lsTripDays();
lsTripPreview();
}
function lsTripDrawChosen() {
const ctx = lsListCtx;
const box = document.getElementById('lsTripChosen');
const input = document.getElementById('lsTripPlace');
if (!ctx || !box) return;
const pl = ctx.trip && ctx.trip.place;
box.classList.toggle('hidden', !pl);
input.classList.toggle('hidden', !!pl);
box.innerHTML = pl ? `<span class="ls-trip-pin">${wxIcon('pin')}</span><span class="min-w-0 flex-1"><b>${escapeHtml(pl.title)}</b>${pl.addition ? `<small>${escapeHtml(pl.addition)}</small>` : ''}</span><button type="button" class="fam-x" data-tripclear="1" aria-label="${escapeHtml(tk('wx.changeDestination'))}">×</button>` : '';
}
function lsTripDays() {
const ctx = lsListCtx;
if (!ctx || !ctx.trip) return;
const a = ctx.trip.from, b = ctx.trip.to;
const el = document.getElementById('lsListDays');
if (a && b && b >= a && el && !document.getElementById('lsListDaysWrap').classList.contains('hidden')) el.value = String(Math.min(99, daysBetweenDateStrs(a, b) + 1));
}
async function lsTripSearch(q) {
const seq = ++lsTripSugSeq;
const box = document.getElementById('lsTripSug');
try {
const res = await apiFetch('/api/pinn/residence/search?wide=1&q=' + encodeURIComponent(q), { cache: 'no-store' });
const body = await res.json().catch(() => ({}));
if (seq !== lsTripSugSeq) return;
lsTripHits = Array.isArray(body.results) ? body.results : [];
box.innerHTML = lsTripHits.length ? lsTripHits.map((h, i) => `<button type="button" class="home-sug-row" data-triphit="${i}"><span>${wxIcon('pin')}</span><span class="min-w-0"><b>${escapeHtml(h.title)}</b><span class="home-sug-z">${escapeHtml(h.addition || '')}</span></span></button>`).join('')
: `<p class="home-sug-msg">${escapeHtml(body.error || tk('wx.noMatchingPlaceFound'))}</p>`;
} catch (e) {
if (seq === lsTripSugSeq) box.innerHTML = ('<p class="home-sug-msg">' + tk('wx.placeSearchNotPossible') + '</p>');
}
}
async function lsTripPreview() {
const ctx = lsListCtx;
const box = document.getElementById('lsTripWx');
if (!ctx || !box || !ctx.trip) return;
const tp = ctx.trip;
const tipsWrap = document.getElementById('lsTripTipsWrap');
if (!tp.place || !tp.from) { box.classList.add('hidden'); box.innerHTML = ''; tipsWrap.classList.add('hidden'); tipsWrap.classList.remove('flex'); return; }
const to = tp.to && tp.to >= tp.from ? tp.to : tp.from;
const seq = ++lsTripWxSeq;
box.classList.remove('hidden');
const cached = tripCached(tp.place, tp.from, to);
const draw = (data, err) => {
if (seq !== lsTripWxSeq) return;
const sum = tripSummary(data);
if (!sum) { box.innerHTML = `<span class="text-ink/50">${escapeHtml(err || (data && data.over ? tk('wx.datesPast') : tk('wx.loadingHolidayWeather')))}</span>`; return; }
box.innerHTML = `<span class="ls-trip-wx-ic">${weatherIconForCode(sum.code)}</span><span class="min-w-0 flex-1"><b>${tDeg(sum.max)}</b> / ${tDeg(sum.min)} · <span>${sum.rainDays ? sum.rainDays + (sum.rainDays === 1 ? (' ' + tk('wx.rainyDay')) : (' ' + tk('wx.rainyDays'))) : tk('wx.dry')}</span><small>${tk('wx.forecastTrip')}</small></span>`;
const tips = tripPackTips(sum);
const show = ctx.mode === 'new' && tips.length > 0;
tipsWrap.classList.toggle('hidden', !show);
tipsWrap.classList.toggle('flex', show);
ctx.tripTips = tips;
};
draw(cached);
try { draw(await tripWeatherFetch(tp.place, tp.from, to)); }
catch (e) { draw(cached, e.message); }
}
(function lsTripWire() {
const input = document.getElementById('lsTripPlace');
if (!input) return;
input.addEventListener('input', () => {
clearTimeout(lsTripSugTimer);
const q = input.value.trim();
if (q.length < 3) { document.getElementById('lsTripSug').innerHTML = ''; return; }
lsTripSugTimer = setTimeout(() => lsTripSearch(q), 320);
});
document.getElementById('lsTripSug').addEventListener('click', (e) => {
const b = e.target.closest('[data-triphit]');
const ctx = lsListCtx;
if (!b || !ctx || !ctx.trip) return;
const h = lsTripHits[Number(b.dataset.triphit)];
if (!h) return;
ctx.trip.place = { title: h.city && h.title !== h.city && !/\d/.test(h.title) ? h.title : (h.title || h.city), addition: h.addition || '', lat: h.lat, lon: h.lon, country: h.country || '' };
document.getElementById('lsTripSug').innerHTML = '';
input.value = '';
lsTripDrawChosen();
const nameEl = document.getElementById('lsListName');
if (ctx.mode === 'new' && nameEl && (ctx.nameAuto || !nameEl.value.trim())) {
const y = (ctx.trip.from || isoDate(new Date())).slice(0, 4);
nameEl.value = ctx.trip.place.title + ' ' + y;
}
lsTripPreview();
});
document.getElementById('lsTripChosen').addEventListener('click', (e) => {
if (!e.target.closest('[data-tripclear]') || !lsListCtx || !lsListCtx.trip) return;
lsListCtx.trip.place = null;
lsTripDrawChosen();
lsTripPreview();
setTimeout(() => input.focus(), 30);
});
['lsTripFrom', 'lsTripTo'].forEach(id => document.getElementById(id).addEventListener('change', () => {
const ctx = lsListCtx;
if (!ctx || !ctx.trip) return;
ctx.trip.from = document.getElementById('lsTripFrom').value || '';
ctx.trip.to = document.getElementById('lsTripTo').value || '';
if (ctx.trip.from && ctx.trip.to && ctx.trip.to < ctx.trip.from) { ctx.trip.to = ctx.trip.from; document.getElementById('lsTripTo').value = ctx.trip.from; }
if (id === 'lsTripFrom' && ctx.trip.from && !ctx.trip.to) document.getElementById('lsTripTo').min = ctx.trip.from;
lsTripDays();
lsTripPreview();
}));
})();

function lsTripData() {
const ctx = lsListCtx;
if (!ctx || ctx.type !== 'pack' || !ctx.trip) return null;
const tp = ctx.trip;
if (!tp.place || !tp.from) return tp.from ? { dateOnly: tp.from } : null;
return { place: { title: tp.place.title, addition: tp.place.addition || '', lat: Number(tp.place.lat), lon: Number(tp.place.lon), country: tp.place.country || '' }, from: tp.from, to: tp.to && tp.to >= tp.from ? tp.to : tp.from };
}

function lsTripCardHtml(l) {
if (!tripValid(l)) return '';
const data = tripCached(l.trip.place, l.trip.from, tripTo(l));
const sum = tripSummary(data);
const past = tripTo(l) < isoDate(new Date());
if (!data && !past) tripWeather(l).then(() => { if (listsDetailId === l.id) { const x = lsGetList(l.id); if (x) lsRenderDetail(x); } }).catch(() => {   });
const tips = sum ? tripMissingTips(l, sum) : [];
return `<button type="button" class="ls-trip-card sky-${sum ? sum.sky : 'part'}" data-tripwx="${escapeHtml(l.id)}">
    <span class="ls-trip-card-ic">${sum ? weatherIconForCode(sum.code) : wxIcon('suitcase')}</span>
    <span class="min-w-0 flex-1"><b>${wxIcon('pin')} ${escapeHtml(tripName(l))}</b><small>${escapeHtml(tripRangeText(l))} · ${escapeHtml(past ? tk('wx.over') : tripWhenText(l))}</small>
      ${sum ? `<small class="ls-trip-card-w"><b>${tDeg(sum.max)}</b> / ${tDeg(sum.min)} · <span>${sum.rainDays ? sum.rainDays + (sum.rainDays === 1 ? (' ' + tk('wx.rainyDay')) : (' ' + tk('wx.rainyDays'))) : tk('wx.dry')}</span></small>` : ''}</span>
    <span class="ls-trip-card-go">${tips.length ? `<span class="ls-trip-badge">${wxIcon('backpack')} ${tips.length}</span>` : ''}›</span>
  </button>`;
}
(function lsTripCardWire() {
const meta = document.getElementById('listsDetailMeta');
if (!meta) return;
meta.addEventListener('click', (e) => {
const b = e.target.closest('[data-tripwx]');
if (b) wxOpen(b.dataset.tripwx);
});
})();
 
async function abTripCardsHtml(mondayIso, endIso) {
let trips = [];
try { trips = tripList().filter(l => l.trip.from <= endIso && tripTo(l) >= mondayIso); } catch (e) { trips = []; }
if (!trips.length) return '';
const out = [];
for (const l of trips) {
let data = tripCached(l.trip.place, l.trip.from, tripTo(l));
try {
data = await Promise.race([tripWeather(l), new Promise(res => setTimeout(() => res(data), 6000))]);
} catch (e) {   }
const sum = tripSummary(data);
const from = l.trip.from < mondayIso ? mondayIso : l.trip.from;
const to = tripTo(l) > endIso ? endIso : tripTo(l);
const days = data && Array.isArray(data.days) ? data.days.filter(d => d.date >= from && d.date <= to && d.max != null) : [];
const range = abFmt(l.trip.from, { day: 'numeric', month: 'short' }) + (tripTo(l) !== l.trip.from ? ' – ' + abFmt(tripTo(l), { day: 'numeric', month: 'short' }) : '');
let line = '';
if (sum) {
const bits = [`Ø ${tDeg(sum.max)} / ${tDeg(sum.min)}`, sum.rainDays ? abT(sum.rainDays === 1 ? 'tripRainDay' : 'tripRainDays', { n: sum.rainDays }) : abT('tripDry')];
if (sum.sun != null) bits.push(abT('tripSun', { h: window.PINN_REGION ? PINN_REGION.dec(String(sum.sun)) : String(sum.sun) }));
line = bits.join(' · ');
}
out.push(`<div class="ab-card ab-trip"><div class="ab-h2">${wxIcon('suitcase')} ${abEsc(abT('sTrip'))}<small>${abEsc(range)}</small></div>
      <div class="ab-trip-head"><span class="ab-trip-ic">${sum ? weatherIconForCode(sum.code) : escapeHtml(l.icon || '🧳')}</span><span><b>${abEsc(tripName(l))}</b>${l.trip.place.addition ? `<small>${abEsc(l.trip.place.addition)}</small>` : ''}</span></div>
      ${line ? `<p class="ab-trip-line">${abEsc(line)}</p>` : `<p class="ab-note">${abEsc(abT('tripOffline'))}</p>`}
      ${days.length ? `<div class="ab-wx">${days.map(d => `<div class="ab-wx-d${wxRainy(d) ? ' rain' : ''}"><span>${abEsc(abFmt(d.date, { weekday: 'short' }))}</span><span class="i">${weatherIconForCode(d.code)}</span><b>${tDeg(d.max)}</b> <span>${d.min != null ? tDeg(d.min) : ''}</span></div>`).join('')}</div>` : ''}
      <div class="ab-foot" style="padding:6px 0 0"><button type="button" class="ab-btn ghost" data-abtrip="${abEsc(l.id)}">${wxIcon('part')} ${abEsc(abT('tripMore'))}</button></div>
    </div>`);
}
return out.join('');
}
(function abTripWire() {
const ov = document.getElementById('abOverlay');
if (!ov) return;
ov.addEventListener('click', (e) => {
const b = e.target.closest('[data-abtrip]');
if (!b) return;
abClose();
wxOpen(b.dataset.abtrip);
});
})();
 
(function wireFamily() {
const pane = document.getElementById('famPane');


pane.addEventListener('click', (e) => {

const go = e.target.closest('[data-famtabgo]');
if (go) { famSetTab(go.dataset.famtabgo); return; }
const passRow = e.target.closest('[data-fampass]');
if (passRow) { famOpenPass(passRow.dataset.fampass); return; }
const sosBtn = e.target.closest('[data-sosopen]');
if (sosBtn) { sosOpen(sosBtn.dataset.sosopen); return; }
const open = e.target.closest('[data-famopen]');
if (open) { famOpenMember(open.dataset.famopen); return; }
const act = e.target.closest('[data-famact]');
if (!act) return;
switch (act.dataset.famact) {
case 'back':
if (famDetailId && famDetailMode === 'pass' && famPassFrom === 'profile') famDetailMode = 'profile';
else famDetailId = null;
renderFamily();
if (famPollWanted()) famStartPolling();
{ const sc = document.getElementById('famScroll'); if (sc) sc.scrollTop = 0; }
break;
case 'pass': famDetailMode = 'pass'; famPassFrom = 'profile'; renderFamily(); { const sc = document.getElementById('famScroll'); if (sc) sc.scrollTop = 0; } break;
case 'edit': famOpenEdit(famDetailId); break;
case 'sos': famSosPress(); break;
}
});
const body = document.getElementById('famModalBody');
const body2 = document.getElementById('famModal2Body');
const onModalClick = (e) => {
const cp = e.target.closest('[data-famcopy]');
if (cp) { famCopy(cp.dataset.famcopy); return; }
const add = e.target.closest('[data-famadd]');
if (add && famModalState) {
famSyncLists();
if (add.dataset.famadd === 'med') famModalState.meds.push({ name: '', dose: '' });
else famModalState.contacts.push({ name: '', relation: '', phone: '' });
famRenderLists();
return;
}
const rm = e.target.closest('[data-famrm]');
if (rm && famModalState) {
famSyncLists();
const i = Number(rm.dataset.i);
if (rm.dataset.famrm === 'med') famModalState.meds.splice(i, 1);
else famModalState.contacts.splice(i, 1);
famRenderLists();
return;
}
const act = e.target.closest('[data-famact]');
if (!act) return;
switch (act.dataset.famact) {
case 'cancel': attemptCloseModal('famModal', famCloseModal); break;
case 'cancel2': famCloseModal2(); break;
case 'savepass': famSavePass(); break;
case 'clearpass': famClearPass(); break;
}
};
body.addEventListener('click', onModalClick);
body2.addEventListener('click', onModalClick);
document.getElementById('famLocationGear').addEventListener('click', () => paCall('location.openSettings'));
document.getElementById('famTabs').addEventListener('click', (e) => {
const b = e.target.closest('[data-famtab]');
if (b) famSetTab(b.dataset.famtab);
});
document.getElementById('famModalClose').addEventListener('click', () => attemptCloseModal('famModal', famCloseModal));
document.getElementById('famModal2Close').addEventListener('click', famCloseModal2);
wireModalOutsideClick('famModal', famCloseModal);
wireModalOutsideClick('famModal2', famCloseModal2);
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('family');

;
/* js/timezone.js */


const TIME_KEY = 'pinn.timeSync';
const TIME_RENEW_MS = 30 * 86400000;
let timeSyncing = false;
async function timeSync() {
if (timeSyncing) return;
const zone = sysDeviceZone();
if (!zone) return;
const uid = (currentUser() && currentUser().id) || '';
let last = null;
try { last = JSON.parse(localStorage.getItem(TIME_KEY) || 'null'); } catch (e) { last = null; }

if (last && last.zone === zone && last.uid === uid && Date.now() - (last.at || 0) < TIME_RENEW_MS) return;
const table = sysZoneTable(zone);
if (!table) return;
timeSyncing = true;
try {
const res = await apiFetch('/api/pinn/time', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(table),
});
if (res.ok) {
try { localStorage.setItem(TIME_KEY, JSON.stringify({ zone, uid, at: Date.now() })); } catch (e) {   }
}
} catch (e) {   }
finally { timeSyncing = false; }
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('timezone');

;
/* js/shortcuts.js */



var KZ_DEFAULT = ['trinken', 'shopping', 'task', 'event', 'cook', 'zettel', 'expense', 'cleaning'];
var kzEnabled = KZ_DEFAULT.slice();

var kzChosen = false;
var KZ_LONG_PRESS_MS = 450;

var kzRows = { phone: 'multi', tablet: 'multi' };
var kzRowsShown = '';

var KZ_APPS = [


{ id: 'shopping', group: 'everyday', c: ['#FFA659', '#E0701F'], view: 'lists',
g: '<path d="M3 4h2.5l2.2 10.5h9.6L19.5 8H6.2"/><circle cx="9" cy="19" r="1.4"/><circle cx="17" cy="19" r="1.4"/>' },
{ id: 'task', group: 'everyday', c: ['#6CC184', '#2F8E4E'], view: 'tasks',
g: '<rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.5l2.5 2.5 4.5-5"/>' },
{ id: 'event', group: 'everyday', c: ['#7F8CF0', '#4452C8'], view: 'calendar',
g: '<rect x="4" y="5.5" width="16" height="14.5" rx="3"/><path d="M4 10h16M8.5 3.5v4M15.5 3.5v4M12 13v4M10 15h4"/>' },
{ id: 'cook', group: 'everyday', c: ['#F58A66', '#CC4B25'], view: 'recipes',
g: '<path d="M4 11h16v4a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4z"/><path d="M3 11h18M9 7c0-1.5 1.5-1.5 1.5-3M14 7c0-1.5 1.5-1.5 1.5-3"/>' },
{ id: 'cleaning', group: 'home', c: ['#5CCAD8', '#228C9C'], view: 'tasks',
g: '<path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8z"/><path d="M18.5 16.5l.8 2 2 .8-2 .8-.8 2-.8-2-2-.8 2-.8z"/>' },

{ id: 'pantry', group: 'home', c: ['#A98BE0', '#6A47B5'], view: 'pantry',
g: '<path d="M4 8l8-4 8 4v9l-8 4-8-4z"/><path d="M4 8l8 4 8-4M12 12v9"/>' },
{ id: 'expense', group: 'finance', c: ['#F0706B', '#C23631'], view: 'finance', finance: true,
g: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7"/>' },
{ id: 'income', group: 'finance', c: ['#4FC58A', '#1F8F55'], view: 'finance', finance: true,
g: '<circle cx="12" cy="12" r="8.5"/><path d="M8.5 12h7M12 8.5v7"/>' },
{ id: 'finance', group: 'finance', c: ['#4F9F9A', '#256C68'], view: 'finance', finance: true,
g: '<path d="M4 18V9M10 18V5M16 18v-7M21 20H3"/>' },
{ id: 'sos', group: 'safety', c: ['#F05A55', '#B8191B'], view: 'family', notGuest: true,
g: '<path d="M12 3l9 16H3z"/><path d="M12 10v4M12 17v.5"/>' },

];
var KZ_GROUPS = ['health', 'everyday', 'home', 'finance', 'safety'];
function kzApp(id) { return KZ_APPS.find(a => a.id === id); }
function kzApplyPrefs(list, chosen) {


const clean = Array.isArray(list) ? list.filter((id, i, a) => (kzApp(id) || /^[a-z][a-z0-9]{1,23}(\.[a-z][a-z0-9]{0,20})?$/.test(String(id))) && a.indexOf(id) === i) : [];

kzChosen = !!chosen || clean.length > 0;
kzEnabled = kzChosen ? clean : KZ_DEFAULT.slice();
}
function kzApplyLayout(v) {
const ok = (x) => x === 'one' || x === 'multi';
kzRows = { phone: v && ok(v.phone) ? v.phone : 'multi', tablet: v && ok(v.tablet) ? v.tablet : 'multi' };
}
function kzDeviceKind() { try { return isMobile() ? 'phone' : 'tablet'; } catch (e) { return 'tablet'; } }
function kzRowMode() { return kzRows[kzDeviceKind()] || 'multi'; }

function kzTileAvailable() { return kzEnabled.length === 0 || kzActiveApps().length > 0; }


var KZ_LOCK_SUBS = {
'health.drink': 'family:health', 'health.hands': 'family:health', 'health.meds': 'family:health', 'pets.pet': 'family:pets',
'location.way': 'family:location', expense: 'finance:expenses', income: 'finance:expenses', 'home.plants': 'home:garden',
};
function kzAvailable(a) {
try {
if (a.addon && !(typeof paShortcutOk === 'function' && paShortcutOk(a))) return false;
if ((a.health || a.notGuest) && isCurrentUserGuest()) return false;
if (a.id !== 'sos' && typeof mlsHidden === 'function' && mlsHidden([a.view].concat(KZ_LOCK_SUBS[a.id] || []))) return false;
if (a.finance && !(typeof finance !== 'undefined' && finance)) return false;
return isViewAllowed(a.view);
} catch (e) { return false; }
}
function kzActiveApps() { return KZ_APPS.filter(a => kzEnabled.includes(a.id) && kzAvailable(a)); }

function kzIconHtml(a, small) {
return `<span class="kz-ico${small ? ' sm' : ''}" style="--kz-a:${a.c[0]};--kz-b:${a.c[1]}"><svg viewBox="0 0 24 24" aria-hidden="true">${a.g}</svg></span>`;
}
function kzLabel(a) {
if (a.addon && typeof a.label === 'function') { try { return String(a.label()); } catch (e) { return a.id; } }
return tk('shortcut.app.' + a.id);
}
 
function kzBadge(a) {
try {

if (a.addon) return typeof a.badge === 'function' ? String(a.badge() || '') : '';
if (a.id === 'shopping') {
const n = shoppingItems.filter(x => !x.done).length;
return n ? tk('shortcut.sub.shop', { n }) : '';
}
} catch (e) {   }
return '';
}
 
function renderShortcutsTile() {
const body = document.getElementById('shortcutsTileBody');
if (!body) return;
const apps = kzActiveApps();
if (!apps.length) {
body.innerHTML = `<div class="kz-tile-empty"><p>${escapeHtml(tk('settings.shortcuts.none'))}</p><button type="button" class="kz-btn" data-kz-choose="1">${escapeHtml(tk('shortcut.chooseApps'))}</button></div>`;
return;
}

const old = body.querySelector('.kz-grid.one-row');
const keepLeft = old ? old.scrollLeft : 0;
kzRowsShown = kzRowMode();
body.innerHTML = `<div class="kz-grid${kzRowsShown === 'one' ? ' one-row' : ''}">${apps.map(a => {
    const sub = kzBadge(a);
    return `<button type="button" class="kz-app" data-kz="${a.id}" aria-label="${escapeHtml(kzLabel(a))}">${kzIconHtml(a, false)}<span class="kz-name">${escapeHtml(kzLabel(a))}</span><span class="kz-sub">${sub ? escapeHtml(sub) : '&nbsp;'}</span></button>`;
  }).join('')}</div>`;
if (keepLeft && kzRowsShown === 'one') { const g = body.querySelector('.kz-grid'); if (g) g.scrollLeft = keepLeft; }
}
 
function kzRenderSettings() {
const box = document.getElementById('kzSettingsList');
if (!box) return;
const guest = isCurrentUserGuest();
box.innerHTML = KZ_GROUPS.map(g => {
const rows = KZ_APPS.filter(a => a.group === g && !((a.health || a.notGuest) && guest)).map(a => {
const on = kzEnabled.includes(a.id);
return `<label class="kz-set-row${on ? '' : ' is-off'}">
        ${kzIconHtml(a, true)}
        <span class="kz-set-label">${escapeHtml(kzLabel(a))}</span>
        <span class="ov-set-switch"><input type="checkbox" data-kz-toggle="${a.id}" aria-label="${escapeHtml(kzLabel(a))}" ${on ? 'checked' : ''} /><span class="ov-track"></span><span class="ov-knob"></span></span>
      </label>`;
}).join('');
return rows ? `<h5 class="kz-set-group">${escapeHtml(tk('shortcut.group.' + g))}</h5>${rows}` : '';
}).join('');
const hint = document.getElementById('kzSettingsNone');
if (hint) hint.classList.toggle('hidden', kzEnabled.length > 0);
const lay = document.getElementById('kzLayoutBox');
if (lay) {
lay.innerHTML = ['phone', 'tablet'].map(kind => `<div class="kz-lay-row">
      <span class="kz-lay-label">${escapeHtml(tk('settings.shortcuts.' + kind))}</span>
      <span class="kz-lay-btns">${['one', 'multi'].map(m => `<button type="button" class="kz-chip${kzRows[kind] === m ? ' on' : ''}" data-kz-rows="${kind}:${m}" aria-pressed="${kzRows[kind] === m}">${escapeHtml(tk(m === 'one' ? 'settings.shortcuts.oneRow' : 'settings.shortcuts.multiRow'))}</button>`).join('')}</span>
    </div>`).join('');
}
}

function kzOpenSettings() {
const acc = document.getElementById('settingsShortcutsAccordion');
if (!acc) return;
if (currentView !== 'settings') setView('settings');
kzRenderSettings();
openSettingsCard(document.getElementById('kzSettingsList') || acc); 
}
 
function kzGo(view, after) {
view = viewNew(view);
if (currentView !== view) setView(view);
if (typeof after === 'function') after();
}


var KZ_TAP_SHEET = ['shopping', 'cook', 'cleaning', 'pantry', 'sos'];
function kzRun(id) {
id = PINN_VOCAB.value('shortcut', id); 
const a = kzApp(id);
if (!a || !kzAvailable(a)) return;
if (a.addon) { try { if (typeof a.run === 'function') a.run(); else kzGo(a.view); } catch (e) {   } return; }
if (KZ_TAP_SHEET.includes(id)) { kzSheetOpen(id); return; }

switch (id) {
case 'task': openTaskModal(); break;
case 'event': openAddEventModal(); break;
case 'expense': openExpenseModal(); break;
case 'income': openExpenseModal({ preset: { amountText: '-' } }); break;
default: kzOpenPage(id);
}
}

function kzOpenPage(id) {
const a = kzApp(id);
if (!a || !kzAvailable(a)) return;

if (a.addon) { if (typeof a.open === 'function') { try { a.open(); } catch (e) { kzGo(a.view); } } else kzGo(a.view); return; }
switch (id) {
case 'shopping': kzGo('lists'); break;
case 'task': kzGo('tasks'); break;
case 'event': kzGo('calendar'); break;
case 'cook': kzGo('recipes'); break;
case 'cleaning': kzGo('household'); break;
case 'pantry': kzGo('pantry'); break;
case 'expense': case 'income': case 'finance': kzGo('finance'); break;
case 'sos': kzGo('family', () => famSetTab(famAddonTab('location') ? 'location' : 'overview')); break;
}
}
 
(function wireShortcuts() {
const tile = document.getElementById('shortcutsTileBody');


let pressTimer = 0, pressAt = null, longDone = false;
const cancelPress = () => { clearTimeout(pressTimer); pressTimer = 0; };
if (tile) {
tile.addEventListener('pointerdown', (e) => {
const b = e.target.closest('[data-kz]');
if (!b || (e.pointerType === 'mouse' && e.button !== 0)) return;
longDone = false;
pressAt = { x: e.clientX, y: e.clientY };
cancelPress();
pressTimer = setTimeout(() => {
pressTimer = 0;
longDone = true;
try { if (navigator.vibrate) navigator.vibrate(15); } catch (err) {   }
kzSheetOpen(b.dataset.kz);
}, KZ_LONG_PRESS_MS);
});
tile.addEventListener('pointermove', (e) => {
if (pressTimer && pressAt && Math.hypot(e.clientX - pressAt.x, e.clientY - pressAt.y) > 10) cancelPress();
});
['pointerup', 'pointercancel', 'pointerleave'].forEach(n => tile.addEventListener(n, cancelPress));
tile.addEventListener('contextmenu', (e) => {
const b = e.target.closest('[data-kz]');
if (!b) return;
e.preventDefault();
longDone = true;
kzSheetOpen(b.dataset.kz);
});
tile.addEventListener('click', (e) => {
if (e.target.closest('[data-kz-choose]')) { kzOpenSettings(); return; }
const b = e.target.closest('[data-kz]');
if (!b) return;
if (longDone) { longDone = false; return; }
kzRun(b.dataset.kz);
});
}
const list = document.getElementById('kzSettingsList');
if (list) list.addEventListener('change', (e) => {
const box = e.target.closest('[data-kz-toggle]');
if (!box) return;
const id = box.dataset.kzToggle;

const away = kzEnabled.filter(x => !kzApp(x));
kzEnabled = box.checked ? KZ_APPS.map(a => a.id).filter(x => x === id || kzEnabled.includes(x)).concat(away) : kzEnabled.filter(x => x !== id);
kzChosen = true;
saveOverviewPrefs();
});
const acc = document.getElementById('settingsShortcutsAccordion');
if (acc) acc.addEventListener('toggle', () => { if (acc.open) kzRenderSettings(); });
const lay = document.getElementById('kzLayoutBox');
if (lay) lay.addEventListener('click', (e) => {
const b = e.target.closest('[data-kz-rows]');
if (!b) return;
const [kind, mode] = b.dataset.kzRows.split(':');
if (kzRows[kind] === mode) return;
kzRows = { ...kzRows, [kind]: mode };
saveOverviewPrefs();
});

let resizeTimer = 0;
window.addEventListener('resize', () => {
clearTimeout(resizeTimer);
resizeTimer = setTimeout(() => { if (kzRowsShown && kzRowMode() !== kzRowsShown) renderShortcutsTile(); }, 200);
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('shortcuts');

;
/* js/quickwindows.js */


var kzSheetApp = '';
var kzSheetOpenedAt = 0;
var kzSheetState = {};
var kzSheetTimer = 0; 
function kzT(key, vars) { return tk('shortcut.sheet.' + key, vars); }
function kzToday() { return isoDate(new Date()); }
function kzBtn(act, label, extra, cls) {
return `<button type="button" class="${cls || 'kz-btn'}" data-kzs="${act}"${extra || ''}>${label}</button>`;
}
function kzData(pairs) { return Object.keys(pairs).map(k => ` data-${k}="${escapeHtml(String(pairs[k]))}"`).join(''); }
function kzRow(act, check, text, sub, pairs) {
return `<button type="button" class="kz-row${check === 'on' ? ' is-on' : ''}" data-kzs="${act}"${kzData(pairs || {})}>
    ${check ? `<span class="kz-check">${check === 'on' ? '✓' : ''}</span>` : ''}
    <span class="kz-row-text">${escapeHtml(text)}</span>${sub ? `<span class="kz-row-sub">${escapeHtml(sub)}</span>` : ''}</button>`;
}
function kzEmpty(text) { return `<p class="kz-empty">${escapeHtml(text)}</p>`; }
 
function kzShopListId() { return getShoppingList(kzSheetState.list) ? kzSheetState.list : activeShoppingListId(); }
function kzShopSheet() {
const listId = kzShopListId();
const lists = allShoppingLists();
const open = shoppingItemsOfList(listId).filter(x => !x.done);
const sel = lists.length > 1 ? `<select class="kz-select" data-kzs-change="shoplist" aria-label="${escapeHtml(kzT('list'))}">${lists.map(l => `<option value="${escapeHtml(l.id)}"${l.id === listId ? ' selected' : ''}>${escapeHtml(l.name)}</option>`).join('')}</select>` : '';
return `${sel}<div class="kz-add"><input type="text" class="kz-input" id="kzShopInput" data-kz-enter="shopadd" placeholder="${escapeHtml(kzT('shopPlaceholder'))}" autocomplete="off" />${kzBtn('shopadd', escapeHtml(kzT('add')), '', 'kz-btn primary')}</div>` +
(open.length ? open.slice(0, 8).map(it => kzRow('shoptick', 'off', it.name, it.qty || '', { id: it.id })).join('') + (open.length > 8 ? `<p class="kz-hint">+ ${open.length - 8}</p>` : '') : kzEmpty(kzT('shopEmpty')));
}
function kzShopAdd() {
const input = document.getElementById('kzShopInput');
const name = input ? input.value.trim().replace(/\s+/g, ' ') : '';
if (!name) { if (input) input.focus(); return; }
const listId = kzShopListId();
const dup = shoppingItemsOfList(listId).find(it => !it.done && (it.name || '').trim().toLowerCase() === name.toLowerCase());
if (dup) { finShowToast(kzT('shopDup', { name })); return; }
const now = Date.now();
const hist = shoppingHistory.find(x => x.id === shoppingHistoryKey(name));
const item = { id: 'si' + now + Math.random().toString(36).slice(2, 6), name, qty: (hist && hist.lastQty) || '', note: '', cat: (hist && hist.cat) || '', done: false, createdAt: now, listId };
const pItem = typeof pantryItemForShopping === 'function' ? pantryItemForShopping({ name }) : null;
if (pItem) item.pantryId = pItem.id;
shoppingItems = [item, ...shoppingItems];
rememberShoppingInput(name, item.qty, undefined);
persistState();
try { renderShoppingList(); } catch (e) {   }
finShowToast(kzT('shopAdded', { name }));
}
function kzShopTick(id) {
const it = shoppingItems.find(x => x.id === id);
if (!it) return;
shoppingItems = shoppingItems.map(x => x.id === id ? { ...x, done: !x.done } : x);
if (!it.done) finShowToast(kzT('shopTicked', { name: it.name }));
if (!it.done && it.pantryId && typeof removePantrySiblings === 'function') removePantrySiblings([it]);
persistState();
try { renderShoppingList(); } catch (e) {   }
}
 
function kzOpenTasks(household) {
const today = kzToday();
return deriveTasks().filter(t => !t.done && !!t.household === household && (!t.dueDate || t.dueDate <= today))
.sort((a, b) => String(a.dueDate || '9999').localeCompare(String(b.dueDate || '9999')));
}
function kzTaskSheet(household) {
const list = kzOpenTasks(household);
const rows = list.slice(0, 8).map(t => kzRow('task', 'off', t.title, t.dueDate && t.dueDate < kzToday() ? new Date(t.dueDate + 'T12:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short' }) : (t.fromTime || ''), { id: t.id })).join('');
const more = list.length > 8 ? `<p class="kz-hint">+ ${list.length - 8}</p>` : '';
return (rows ? rows + more : kzEmpty(kzT(household ? 'noCleaning' : 'noTasks'))) + (household ? '' : kzBtn('newtask', '＋ ' + escapeHtml(kzT('newTask')), '', 'kz-btn primary wide'));
}
function kzTaskTick(id) {
const t = deriveTasks().find(x => x.id === id);
if (!t) return;

if (typeof taskActionFor === 'function' && taskActionFor(t)) { kzSheetClose(); toggleTaskDone(t); return; }
toggleTaskDone(t);
finShowToast(kzT('taskDone', { name: t.title }));
}
function kzEventSheet() {
const today = kzToday();
const list = events.filter(e => e.date === today && isEventVisibleAsCalendarEntry(e)).sort(calListCompare);
const rows = list.slice(0, 8).map(ev => `<div class="kz-row static"><span class="kz-row-sub first">${escapeHtml((ev.fullDayFiller || !ev.time) ? tk('cal.allDay') : ev.time + (ev.endTime ? '–' + ev.endTime : ''))}</span><span class="kz-row-text">${escapeHtml(ev.title)}</span></div>`).join('');
return (rows || kzEmpty(kzT('noEvents'))) + (list.length > 8 ? `<p class="kz-hint">+ ${list.length - 8}</p>` : '') + kzBtn('newevent', '＋ ' + escapeHtml(kzT('newEvent')), '', 'kz-btn primary wide');
}
function kzMealSheet() {
const today = kzToday();
const meals = mealPlan.filter(p => p.date === today).sort((a, b) => mealTypeRank(a.mealType) - mealTypeRank(b.mealType));
const rows = meals.map(p => {
const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
const title = recipe ? recipe.title : (p.title || tk('common.untitled'));
return `<div class="kz-meal"><div class="kz-meal-t"><span>${mealTypeIcon(p.mealType)}</span><b>${escapeHtml(title)}</b><small>${escapeHtml(mealTypeLabel(p.mealType, true))}</small></div>
      <div class="kz-meal-b">${recipe ? kzBtn('recipe', escapeHtml(kzT('recipe')), kzData({ id: recipe.id })) : ''}${p.cooked ? `<span class="kz-done">✓ ${escapeHtml(kzT('cooked'))}</span>` : kzBtn('cooked', '✓ ' + escapeHtml(kzT('cooked')), kzData({ id: p.id }))}</div></div>`;
}).join('');
return (rows || kzEmpty(kzT('noMeals'))) + kzBtn('planmeal', '＋ ' + escapeHtml(kzT('planMeal')), '', 'kz-btn primary wide');
}


function kzPantrySheet() {
const low = pantryItems.filter(p => pantryIsLow(p));
const exp = pantryItems.filter(p => pantryIsExpiring(p) && !pantryIsLow(p));
const part = (title, list) => list.length ? `<h5 class="kz-group">${escapeHtml(title)}</h5>` + list.slice(0, 6).map(p => `<div class="kz-row static"><span class="kz-row-text">${escapeHtml(p.name)}</span><span class="kz-row-sub">${escapeHtml(p.qty != null && p.qty !== '' ? String(p.qty) + (p.unit ? ' ' + p.unit : '') : '')}</span></div>`).join('') : '';
return (part(kzT('pantryLow'), low) + part(kzT('pantryExpiring'), exp)) || kzEmpty(kzT('pantryOk'));
}
 
function kzExpenseSheet(income) {
const cats = income ? '' : `<div class="kz-chips">${finActiveCategories().filter(c => c.id !== FIN_INCOME_CATEGORY).map(c => `<button type="button" class="kz-chip${kzSheetState.cat === c.id ? ' on' : ''}" data-kzs="expcat" data-id="${escapeHtml(c.id)}">${escapeHtml(c.icon || '')} ${escapeHtml(i18nT(c.label))}</button>`).join('')}</div>`;
return `<div class="kz-add"><input type="text" inputmode="decimal" class="kz-input kz-amount" id="kzAmountInput" placeholder="${escapeHtml(kzT('amount'))}" autocomplete="off" /></div>
    <div class="kz-add"><input type="text" class="kz-input" id="kzTitleInput" data-kz-enter="expsave" placeholder="${escapeHtml(kzT(income ? 'incomeTitle' : 'expenseTitle'))}" autocomplete="off" /></div>
    ${cats}${kzBtn('expsave', escapeHtml(kzT('save')), kzData({ income: income ? 1 : 0 }), 'kz-btn primary wide')}`;
}
function kzExpenseSave(income) {
const raw = (document.getElementById('kzAmountInput') || {}).value || '';
const title = ((document.getElementById('kzTitleInput') || {}).value || '').trim();
const amount = parseEuro(raw);
if (!isFinite(amount) || amount <= 0) { const i = document.getElementById('kzAmountInput'); if (i) i.focus(); return; }
const category = income ? (finDefaultIncomeCategory() || undefined) : (kzSheetState.cat || undefined);
const preset = { amountText: (income ? '-' : '') + raw.trim().replace(/^[-−–—]\s*/, ''), title };
if (category) preset.category = category;
kzSheetClose();

openExpenseModal({ preset });
saveExpenseFromModal();
}
function kzFinanceSheet() {
return `<div class="kz-chips">${kzBtn('newexp', '− ' + escapeHtml(tk('shortcut.app.expense')), '', 'kz-chip')}${kzBtn('newinc', '+ ' + escapeHtml(tk('shortcut.app.income')), '', 'kz-chip')}</div>`;
}
 

function kzSosSheet() {
return `<p class="kz-hint">${escapeHtml(kzT('sosHint'))}</p>${sosButtonHtml('shortcut', 'data-kzs="sos"')}`;
}
var KZ_SHEETS = {
shopping: kzShopSheet, task: () => kzTaskSheet(false), cleaning: () => kzTaskSheet(true), event: kzEventSheet, cook: kzMealSheet,
pantry: kzPantrySheet,
expense: () => kzExpenseSheet(false), income: () => kzExpenseSheet(true), finance: kzFinanceSheet,
sos: kzSosSheet,
};
 
function kzSheetEl() {
let ov = document.getElementById('kzSheetOverlay');
if (ov) return ov;
ov = document.createElement('div');
ov.id = 'kzSheetOverlay';
ov.className = 'hp-overlay kz-overlay fixed inset-0 hidden';
ov.addEventListener('click', (e) => {
if (e.target === ov) { if (Date.now() - kzSheetOpenedAt > 400) kzSheetClose(); return; }
const b = e.target.closest('[data-kzs]');
if (b && !b.disabled) kzSheetAct(b.dataset.kzs, b);
});
ov.addEventListener('change', (e) => {
const s = e.target.closest('[data-kzs-change]');
if (s && s.dataset.kzsChange === 'shoplist') { kzSheetState.list = s.value; kzSheetRender(); }
});
ov.addEventListener('keydown', (e) => {
if (e.key === 'Escape') { kzSheetClose(); return; }
const f = e.target.closest ? e.target.closest('[data-kz-enter]') : null;
if (f && e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); kzSheetAct(f.dataset.kzEnter, f); }
});
document.body.appendChild(ov);
return ov;
}
function kzSheetRender() {
const a = kzApp(kzSheetApp);
const ov = document.getElementById('kzSheetOverlay');
if (!a || !ov) return;
let body = '';

const sheetOf = a.addon ? (typeof a.sheet === 'function' ? a.sheet : null) : KZ_SHEETS[a.id];
try { body = (sheetOf || (() => ''))(); } catch (e) { console.error('kurzfenster', a.id, e); body = kzEmpty(tk('shortcut.unavailable')); }
ov.innerHTML = `<div class="hp-sheet kz-sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(kzLabel(a))}">
    <div class="kz-sheet-head">${kzIconHtml(a, true)}<div class="kz-sheet-title">${escapeHtml(kzLabel(a))}</div><button type="button" class="hp-x big" data-kzs="close" aria-label="${escapeHtml(tk('common.close'))}">×</button></div>
    <div class="kz-sheet-body">${body}</div>
    <div class="kz-sheet-foot">${kzBtn('open', escapeHtml(kzT('open')) + ' ›', '', 'kz-open')}</div>
  </div>`;
if (a.addon && typeof a.sheetWire === 'function') { try { a.sheetWire(ov.querySelector('.kz-sheet-body'), kzSheetClose); } catch (e) { console.error('kurzfenster', a.id, e); } }
if (a.id === 'sos') sosBelowWire(ov.querySelector('.kz-sheet-body'), 'shortcut');
}
async function kzSheetOpen(id) {
id = PINN_VOCAB.value('shortcut', id); 
const a = kzApp(id);
if (!a || !kzAvailable(a)) return;
if (kzSheetApp === id && !document.getElementById('kzSheetOverlay').classList.contains('hidden')) return;
kzSheetApp = id;
kzSheetState = {};
kzSheetOpenedAt = Date.now();
const ov = kzSheetEl();
kzSheetRender();
ov.classList.remove('hidden');
}
function kzSheetClose() {

try { if (typeof famSosUntil !== 'undefined' && famSosUntil) famSosPress(); } catch (e) {   }
clearTimeout(kzSheetTimer);
const ov = document.getElementById('kzSheetOverlay');
if (ov) ov.classList.add('hidden');
kzSheetApp = '';
try { renderShortcutsTile(); } catch (e) {   }
}
function kzSheetAct(act, el) {
const a = kzApp(kzSheetApp);
if (!a) return;

switch (act) {
case 'close': kzSheetClose(); return;
case 'open': kzSheetClose(); kzOpenPage(a.id); return;
case 'shopadd': kzShopAdd(); { const i = document.getElementById('kzShopInput'); kzSheetRender(); const n = document.getElementById('kzShopInput'); if (n && i) n.focus(); } return;
case 'shoptick': kzShopTick(el.dataset.id); break;
case 'task': kzTaskTick(el.dataset.id); setTimeout(kzSheetRender, 120); return;
case 'newtask': kzSheetClose(); openTaskModal(); return;
case 'newevent': kzSheetClose(); openAddEventModal(); return;
case 'planmeal': kzSheetClose(); openMealModal(kzToday(), 'dinner'); return;
case 'recipe': kzSheetClose(); openRecipeDetailPage(el.dataset.id); return;
case 'cooked': kzMealCooked(el.dataset.id); break;
case 'expcat': kzSheetState.cat = kzSheetState.cat === el.dataset.id ? '' : el.dataset.id; kzSheetKeepInputs(); return;
case 'expsave': kzExpenseSave(kzSheetApp === 'income' || el.dataset.income === '1'); return;
case 'newexp': kzSheetClose(); openExpenseModal(); return;
case 'newinc': kzSheetClose(); openExpenseModal({ preset: { amountText: '-' } }); return;
case 'sos': famSosPress(); return;
}
kzSheetRender();
}
function kzMealCooked(planId) {
const p = mealPlan.find(x => x.id === planId);
markMealCooked(planId, null);
if (!p) return;
const recipe = p.recipeId ? recipes.find(r => r.id === p.recipeId) : null;
finShowToast(kzT('mealCooked', { name: recipe ? recipe.title : (p.title || tk('common.untitled')) }));
}

function kzSheetKeepInputs() {
const keep = {};
document.querySelectorAll('#kzSheetOverlay input, #kzSheetOverlay textarea').forEach(i => { if (i.id) keep[i.id] = i.value; });
kzSheetRender();
Object.keys(keep).forEach(id => { const i = document.getElementById(id); if (i) i.value = keep[id]; });
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('quickwindows');

;
/* js/menubar.js */


const NB_MIN = 3;
const NB_MAX = 5;
const NB_MODES = ['add', 'replace'];
const NB_DEVICE_KEYS = { phone: 'navbar.phone', tablet: 'navbar.tablet', desktop: 'navbar.desktop' };

let nbPrefs = { on: true, phone: true, tablet: false, desktop: false, mode: 'add', items: [], set: false };
let nbAway = false;
let nbLastTop = new WeakMap();
let nbPadTimer = 0;
let nbBadgeObserver = null;
 

function nbIdOk(id) { return /^[a-z][a-z0-9_]{1,23}$/.test(id) || /^b_[a-z][a-z0-9]{1,23}_[a-z][a-z0-9]{0,20}$/.test(id); }
function nbIsBtn(id) { return String(id || '').indexOf('b_') === 0; }
function nbButtons() { try { return typeof paNavButtons === 'function' ? paNavButtons() : []; } catch (e) { return []; } }
function nbApplyPrefs(w) {
w = w || {};
const bool = (k, fb) => typeof w[k] === 'boolean' ? w[k] : fb;
const items = Array.isArray(w.nbItems)
? w.nbItems.filter((id, i, a) => typeof id === 'string' && nbIdOk(id) && a.indexOf(id) === i).slice(0, NB_MAX)
: [];
nbPrefs = {
on: bool('nbOn', true),
phone: bool('nbPhone', true),
tablet: bool('nbTablet', false),
desktop: bool('nbDesktop', false),
mode: NB_MODES.includes(w.nbMode) ? w.nbMode : 'add',
items,
set: w.nbSet === true && items.length > 0,
};
nbRender();
nbRenderSettings();
}
function nbDesignValues() {
return {
nbOn: nbPrefs.on, nbPhone: nbPrefs.phone, nbTablet: nbPrefs.tablet, nbDesktop: nbPrefs.desktop,
nbMode: nbPrefs.mode, nbItems: nbPrefs.items.slice(0, NB_MAX), nbSet: nbPrefs.set,
};
}
function nbSave() {
try { if (typeof savePersonalDesign === 'function') savePersonalDesign(); } catch (e) {   }
nbRender();
nbRenderSettings();
}
 
function nbDeviceKind() {
try {
if (isMobile()) return 'phone';
if (window.matchMedia && matchMedia('(pointer: coarse)').matches) return 'tablet';
} catch (e) {   }
return 'desktop';
}
function nbDeviceOn() { return !!nbPrefs[nbDeviceKind()]; }

function nbAllowed() {
try {
if (typeof currentUser !== 'function' || !currentUser()) return false;
if (typeof familyRecordId !== 'undefined' && !familyRecordId) return false;
if (typeof settingsFullAccess === 'function' && !settingsFullAccess()) return false;
if (typeof kidsOnlyActive === 'function' && kidsOnlyActive()) return false;
return true;
} catch (e) { return false; }
}
function nbActive() { return nbAllowed() && nbPrefs.on && nbDeviceOn(); }
function nbMaxMenus() { return nbPrefs.mode === 'replace' ? NB_MAX - 1 : NB_MAX; }
function nbMinMenus() { return nbPrefs.mode === 'replace' ? NB_MIN - 1 : NB_MIN; }

function nbConfigured() { return nbPrefs.set && nbPrefs.items.length >= nbMinMenus(); }
function nbReplacing() { return nbActive() && nbPrefs.mode === 'replace' && nbConfigured(); }
function nbTab(id) {
const t = nbIsBtn(id) ? nbButtons().find(x => x.id === id) : (typeof ALL_MENU_TABS !== 'undefined' ? ALL_MENU_TABS : []).find(x => x.id === id);
if (t) nbRememberName(t);
return t;
}


const NB_NAMES_KEY = 'pinn.menuBar.names';
let nbNames = null;

function nbNamesNew(o) {
const out = {};
Object.keys(o || {}).forEach(k => { const n = viewNew(k); if (!(n in out) || n === k) out[n] = o[k]; });
return out;
}
function nbRememberName(t) {
try {
if (!nbPrefs.items.includes(t.id)) return;
if (!nbNames) nbNames = nbNamesNew(JSON.parse(localStorage.getItem(NB_NAMES_KEY) || '{}') || {});
const label = nbLabel(t), icon = nbIcon(t);
if (nbNames[t.id] && nbNames[t.id].l === label && nbNames[t.id].i === icon) return;
nbNames[t.id] = { l: label, i: icon };
localStorage.setItem(NB_NAMES_KEY, JSON.stringify(nbNames));
} catch (e) {   }
}
function nbKnownTab(id) {
id = viewNew(id); 
const t = nbTab(id);
if (t) return t;
try { if (!nbNames) nbNames = nbNamesNew(JSON.parse(localStorage.getItem(NB_NAMES_KEY) || '{}') || {}); } catch (e) { nbNames = {}; }
const n = nbNames[id] || {};
return { id, label: n.l || id, icon: n.i || '🧩' };
}
function nbIcon(t) { try { return String(t.icon || '🧩'); } catch (e) { return '🧩'; } }
function nbLabel(t) { try { return String(t.label || t.id); } catch (e) { return t.id; } }

function nbMenus() {
const ids = [];
document.querySelectorAll('#sidebarScroll > .nav-item[data-view]').forEach(b => {
const v = b.dataset.view;
if (v && !ids.includes(v)) ids.push(v);
});
(typeof ALL_MENU_TABS !== 'undefined' ? ALL_MENU_TABS : []).forEach(t => { if (!ids.includes(t.id)) ids.push(t.id); });
return ids.map(nbTab).filter(t => t && nbViewOk(t.id));
}
function nbViewOk(id) {
try {
if (typeof isViewAllowed === 'function' && !isViewAllowed(id)) return false;
const btn = document.querySelector('#sidebarScroll > .nav-item[data-view="' + id + '"]');
return !(btn && btn.classList.contains('hidden'));
} catch (e) { return false; }
}
function nbShownItems() {
const ok = nbMenus().map(t => t.id).concat(nbButtons().map(b => b.id));
return nbPrefs.items.filter(id => ok.includes(id)).slice(0, nbMaxMenus()).map(nbTab);
}
 
function nbIconHtml(emoji) {
try {
const name = typeof symName === 'function' ? symName(emoji) : '';
if (name && typeof wxIcon === 'function') return wxIcon(name, 'nb-i');
} catch (e) {   }
return `<span class="nb-emo" aria-hidden="true">${escapeHtml(emoji)}</span>`;
}
const NB_SVG_MORE = '<svg class="nb-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" aria-hidden="true">'
+ '<rect x="4" y="4" width="6" height="6" rx="1.6"/><rect x="14" y="4" width="6" height="6" rx="1.6"/><rect x="4" y="14" width="6" height="6" rx="1.6"/>'
+ '<rect x="14" y="14" width="6" height="6" rx="1.6"/></svg>';
const NB_SVG_SETUP = '<svg class="nb-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'
+ '<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/></svg>';
const NB_SVG_SEARCH = '<svg class="nb-i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" aria-hidden="true">'
+ '<circle cx="11" cy="11" r="7"/><path d="M20.5 20.5l-4.6-4.6"/></svg>';
 
function nbEnsureBar() {
let bar = document.getElementById('nbBar');
if (bar) return bar;
bar = document.createElement('nav');
bar.id = 'nbBar';
bar.className = 'nb-bar';
bar.setAttribute('data-keep-emoji', '');
bar.addEventListener('click', nbBarClick);
document.body.appendChild(bar);
return bar;
}
function nbCurrentView() {
const v = typeof currentView !== 'undefined' ? currentView : '';
if (v === 'household') return 'tasks';
if (v === 'account') return 'settings';
return v;
}
function nbRender() {
const active = nbActive();
document.body.classList.toggle('nb-on', active);
document.body.classList.toggle('nb-replace', active && nbReplacing());
if (!active) {
const old = document.getElementById('nbBar');
if (old) old.innerHTML = '';
nbUnpadAll();
return;
}
const bar = nbEnsureBar();
bar.setAttribute('aria-label', tk('navbar.aria'));
const cur = nbCurrentView();
let html;
if (!nbConfigured()) {
html = `<button type="button" class="nb-setup" data-nb-setup>${NB_SVG_SETUP}<span>${escapeHtml(tk('navbar.setup'))}</span></button>`;
} else {
html = nbShownItems().map(t => {
const label = nbLabel(t);
if (t.btn) {
return `<button type="button" class="nb-item nb-btn" data-nb-btn="${escapeHtml(t.id)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">`
+ `${nbIconHtml(nbIcon(t))}<span class="nb-badge hidden" aria-hidden="true"></span></button>`;
}
const on = cur === t.id;
return `<button type="button" class="nb-item${on ? ' on' : ''}" data-nb-view="${escapeHtml(t.id)}" aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}"${on ? ' aria-current="page"' : ''}>`
+ `${nbIconHtml(nbIcon(t))}<span class="nb-badge hidden" aria-hidden="true"></span></button>`;
}).join('');
if (nbPrefs.mode === 'replace') {
const label = tk('navbar.more');
const inBar = nbShownItems().some(t => t.id === cur);
html += `<button type="button" class="nb-item nb-more${inBar ? '' : ' on'}" data-nb-more aria-label="${escapeHtml(label)}" title="${escapeHtml(label)}">${NB_SVG_MORE}</button>`;
}
}
bar.innerHTML = `<div class="nb-row">${html}</div>`;
nbSyncBadges();
nbWatchBadges();
nbSetAway(false);
nbSchedulePad();
}
function nbBarClick(e) {
const item = e.target.closest('[data-nb-view]');
if (item) { nbGo(item.dataset.nbView); return; }
const btn = e.target.closest('[data-nb-btn]');
if (btn) { nbRunBtn(btn.dataset.nbBtn); return; }
if (e.target.closest('[data-nb-more]')) { nbOpenMore(); return; }
if (e.target.closest('[data-nb-setup]')) nbOpenSettings();
}
function nbGo(view) {
nbCloseMore();
if (typeof sidebarOpen !== 'undefined' && sidebarOpen && typeof setSidebar === 'function') setSidebar(false);
if (typeof setView === 'function') setView(view);
}

function nbRunBtn(id) {
nbCloseMore();
if (typeof sidebarOpen !== 'undefined' && sidebarOpen && typeof setSidebar === 'function') setSidebar(false);
if (typeof paNavButtonRun === 'function') paNavButtonRun(id);
}

function nbOnView() {
const bar = document.getElementById('nbBar');
if (!bar || !document.body.classList.contains('nb-on')) return;
const cur = nbCurrentView();
bar.querySelectorAll('[data-nb-view]').forEach(b => {
const on = b.dataset.nbView === cur;
b.classList.toggle('on', on);
if (on) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current');
});

const more = bar.querySelector('[data-nb-more]');
if (more) more.classList.toggle('on', !bar.querySelector('[data-nb-view].on'));
nbSetAway(false);
nbSchedulePad();
}

function nbRefresh() {
nbRender();
const acc = document.getElementById('settingsNavBarAccordion');
if (acc && acc.open) nbRenderSettings();
}
 
function nbSyncBadges() {
const bar = document.getElementById('nbBar');
if (!bar) return;
bar.querySelectorAll('[data-nb-view]').forEach(b => {
const src = document.querySelector('#sidebarScroll > .nav-item[data-view="' + b.dataset.nbView + '"] .pw-nav-badge');
const el = b.querySelector('.nb-badge');
if (!el) return;
const dot = !!(src && !src.classList.contains('hidden') && src.classList.contains('is-dot'));
const text = src && !src.classList.contains('hidden') ? (dot ? '•' : src.textContent.trim()) : '';
el.textContent = dot ? '' : text;
el.classList.toggle('is-dot', dot);
el.classList.toggle('hidden', !text);
});

bar.querySelectorAll('[data-nb-btn]').forEach(b => {
const el = b.querySelector('.nb-badge');
if (!el) return;
const text = typeof paNavButtonBadge === 'function' ? paNavButtonBadge(b.dataset.nbBtn) : '';
const dot = text === '•';
el.textContent = dot ? '' : text;
el.classList.toggle('is-dot', dot);
el.classList.toggle('hidden', !text);
});
}
function nbWatchBadges() {
if (nbBadgeObserver || typeof MutationObserver !== 'function') return;
const root = document.getElementById('sidebarScroll');
if (!root) return;
let t = 0;
nbBadgeObserver = new MutationObserver(() => { clearTimeout(t); t = setTimeout(nbSyncBadges, 80); });
nbBadgeObserver.observe(root, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['class'] });
}
 
function nbSetAway(away) {
nbAway = !!away;
document.body.classList.toggle('nb-away', nbAway);
}
function nbOnScroll(e) {
if (!document.body.classList.contains('nb-on')) return;
const el = e.target === document ? document.scrollingElement : e.target;
if (!el || el.nodeType !== 1 || el.closest('#nbBar, #sidebar, .hp-overlay, .pa-modal')) return;

if (el.scrollHeight - el.clientHeight < 4) return;
nbPadOne(el);
const top = el.scrollTop;
const last = nbLastTop.has(el) ? nbLastTop.get(el) : top;
nbLastTop.set(el, top);
const delta = top - last;


const barH = nbHasDock(el) ? document.getElementById('nbBar').offsetHeight : 0;
const atEnd = top + el.clientHeight >= el.scrollHeight - 2 - (nbAway ? 0 : barH);
if (atEnd || top < 24) { nbSetAway(false); return; }
if (delta > 6) nbSetAway(true);
else if (delta < -6) nbSetAway(false);
}



function nbLiftWanted(el) {
return el.id === 'calendarBody' || (el.id === 'mainGrid' && typeof calIsEventsPage === 'function' && calIsEventsPage());
}

function nbHasDock(el) {
return !!(el.parentElement && el.parentElement.querySelector(':scope > .nb-dock, :scope > .chat-composer'));
}
function nbPadOne(el) {
if (!el) return;
if (el.id === 'calHostBar') { el.classList.remove('nb-pad', 'nb-lift'); return; } 

if (nbHasDock(el)) { el.classList.remove('nb-pad', 'nb-lift'); return; }
const want = nbLiftWanted(el) ? 'nb-lift' : 'nb-pad';
const other = want === 'nb-lift' ? 'nb-pad' : 'nb-lift';
if (el.classList.contains(other)) el.classList.remove(other); 
const nested = el.id === 'calendarBody' && el.parentElement && el.parentElement.closest('.nb-pad, .nb-lift');
if (nested) { el.classList.remove('nb-lift'); return; }
try {


const st = getComputedStyle(el);
if (!/(auto|scroll)/.test(st.overflowY)) { el.classList.remove('nb-pad', 'nb-lift'); return; }


const inner = want === 'nb-pad' ? nbInnerScroller(el) : null;
if (inner) { el.classList.remove('nb-pad'); nbPadOne(inner); return; }
if (el.classList.contains(want)) return;
const r = el.getBoundingClientRect();
if (r.height < 80 || r.bottom < window.innerHeight - 90) return;
if (want === 'nb-pad') {
const outer = el.parentElement && el.parentElement.closest('.nb-pad');
if (outer && nbFillsBottom(el, outer)) outer.classList.remove('nb-pad');
}
el.classList.add(want);
} catch (e) {   }
}

function nbFillsBottom(inner, outer) {
if (!inner.offsetParent) return false;
const ri = inner.getBoundingClientRect(), ro = outer.getBoundingClientRect();
if (ri.height < 80 || ri.top < ro.top - 1) return false;
const pad = outer.classList.contains('nb-pad') ? parseFloat(getComputedStyle(outer).paddingBottom) || 0 : 0;
return Math.abs(ri.bottom - (ro.bottom - pad)) <= 2 || Math.abs(ri.bottom - ro.bottom) <= 2;
}

function nbInnerScroller(el) {
let level = [el], depth = 0;
while (level.length && depth < 5) {
const next = [];
for (const p of level) for (const c of p.children) {
if (!c.offsetParent || c.id === 'nbBar') continue;
if (/(auto|scroll)/.test(getComputedStyle(c).overflowY) && nbFillsBottom(c, el)) return c;
next.push(c);
}
level = next;
depth++;
}
return null;
}
function nbPadScan() {
if (!document.body.classList.contains('nb-on')) return;
const roots = ['#mainGrid', '#settingsView', '.pinn-addon-page'];
const seen = new Set();
roots.forEach(sel => document.querySelectorAll(sel).forEach(root => {
if (!root.offsetParent && root.id !== 'mainGrid') return;
[root, ...root.querySelectorAll('[class*="overflow-y-auto"], [class*="overflow-auto"], [class*="overflow-y-scroll"]')].forEach(el => {
if (seen.has(el) || !el.offsetParent) return;
seen.add(el);
nbPadOne(el);
});
}));
}
function nbSchedulePad() {
clearTimeout(nbPadTimer);
nbPadTimer = setTimeout(nbPadScan, 120);
}
function nbUnpadAll() { document.querySelectorAll('.nb-pad, .nb-lift').forEach(el => el.classList.remove('nb-pad', 'nb-lift')); }
 
function nbOpenMore() {
let ov = document.getElementById('nbMore');
if (!ov) {
ov = document.createElement('div');
ov.id = 'nbMore';
ov.className = 'hp-overlay hidden';
ov.setAttribute('data-keep-emoji', '');
ov.addEventListener('click', (e) => {
if (e.target === ov || e.target.closest('[data-nb-close]')) { nbCloseMore(); return; }
const v = e.target.closest('[data-nb-go]');
if (v) { nbGo(v.dataset.nbGo); return; }
const b = e.target.closest('[data-nb-btn]');
if (b) { nbRunBtn(b.dataset.nbBtn); return; }
if (e.target.closest('[data-nb-search]')) {
nbCloseMore();
const btn = document.getElementById('globalSearchBtn');
if (btn) btn.click();
}
});
document.body.appendChild(ov);
}
const cur = nbCurrentView();
const tile = (attr, icon, label, on) => `<button type="button" class="nb-tile${on ? ' on' : ''}" ${attr}>`
+ `<span class="nb-tile-ico">${icon}</span><span class="nb-tile-label">${escapeHtml(label)}</span></button>`;
const menus = nbMenus().map(t => tile(`data-nb-go="${escapeHtml(t.id)}"`, nbIconHtml(nbIcon(t)), nbLabel(t), cur === t.id)).join('')
+ nbButtons().map(b => tile(`data-nb-btn="${escapeHtml(b.id)}"`, nbIconHtml(nbIcon(b)), nbLabel(b), false)).join('');
const extra = tile('data-nb-go="settings"', nbIconHtml('⚙️'), tk('nav.settings'), cur === 'settings')
+ tile('data-nb-search', NB_SVG_SEARCH, tk('nav.search'), false);
ov.innerHTML = `<div class="hp-sheet nb-sheet" role="dialog" aria-modal="true" aria-label="${escapeHtml(tk('navbar.moreTitle'))}">
    <div class="nb-sheet-head"><h3>${escapeHtml(tk('navbar.moreTitle'))}</h3>
      <button type="button" class="hp-x big" data-nb-close aria-label="${escapeHtml(tk('common.close'))}">×</button></div>
    <div class="nb-grid">${menus}${extra}</div></div>`;
ov.classList.remove('hidden');
}
function nbCloseMore() {
const ov = document.getElementById('nbMore');
if (ov) ov.classList.add('hidden');
}
 
function nbOpenSettings() {
if (typeof setView === 'function' && (typeof currentView === 'undefined' || currentView !== 'settings')) setView('settings');
nbRenderSettings();
if (typeof openSettingsCard === 'function') openSettingsCard('settingsNavBarAccordion');
}
function nbChip(attr, label, on) {
return `<button type="button" class="kz-chip${on ? ' on' : ''}" ${attr} aria-pressed="${on}">${escapeHtml(label)}</button>`;
}
function nbRenderSettings() {
const box = document.getElementById('nbSettingsBox');
if (!box) return;
const acc = document.getElementById('settingsNavBarAccordion');
if (acc) acc.classList.toggle('hidden', !nbAllowed());
const p = nbPrefs;
const menus = nbMenus();
const buttons = nbButtons();
const okIds = menus.map(t => t.id).concat(buttons.map(b => b.id));
const chosen = p.items.map(nbKnownTab);
const max = nbMaxMenus();
const min = nbMinMenus();
const full = p.items.length >= max;
const devices = Object.keys(NB_DEVICE_KEYS).map(k => nbChip(`data-nb-dev="${k}"`, tk(NB_DEVICE_KEYS[k]), !!p[k])).join('');
const modes = NB_MODES.map(m => nbChip(`data-nb-mode="${m}"`, tk(m === 'add' ? 'navbar.modeAdd' : 'navbar.modeReplace'), p.mode === m)).join('');
const rows = chosen.map((t, i) => {
const gone = !okIds.includes(t.id);
const label = nbLabel(t);
return `<div class="nb-set-row${gone ? ' is-off' : ''}">
      <span class="nb-set-ico">${nbIconHtml(nbIcon(t))}</span>
      <span class="nb-set-label">${escapeHtml(label)}</span>
      <button type="button" class="nb-set-btn" data-nb-up="${i}" ${i === 0 ? 'disabled' : ''} aria-label="${escapeHtml(tk('navbar.up'))}" title="${escapeHtml(tk('navbar.up'))}">↑</button>
      <button type="button" class="nb-set-btn" data-nb-down="${i}" ${i === chosen.length - 1 ? 'disabled' : ''} aria-label="${escapeHtml(tk('navbar.down'))}" title="${escapeHtml(tk('navbar.down'))}">↓</button>
      <button type="button" class="nb-set-btn nb-set-del" data-nb-del="${i}" aria-label="${escapeHtml(tk('navbar.remove'))}" title="${escapeHtml(tk('navbar.remove'))}">×</button>
    </div>`;
}).join('');
const more = p.mode === 'replace' ? `<div class="nb-set-row is-fixed">
      <span class="nb-set-ico">${NB_SVG_MORE}</span><span class="nb-set-label">${escapeHtml(tk('navbar.more'))}</span>
      <span class="nb-set-note">${escapeHtml(tk('navbar.moreFixed'))}</span></div>` : '';
const addBtn = (t) => `<button type="button" class="nb-add" data-nb-add="${escapeHtml(t.id)}" ${full ? 'disabled' : ''}>
      <span class="nb-set-ico">${nbIconHtml(nbIcon(t))}</span><span>${escapeHtml(nbLabel(t))}</span><span class="nb-add-plus" aria-hidden="true">+</span></button>`;
const free = menus.filter(t => !p.items.includes(t.id)).map(addBtn).join('');
const freeBtns = buttons.filter(b => !p.items.includes(b.id)).map(addBtn).join('');
const deviceOffHint = p.on && !nbDeviceOn() ? `<p class="nb-set-hint nb-warn">${escapeHtml(tk('navbar.deviceOff'))}</p>` : '';
box.innerHTML = `
    <label class="nb-set-main">
      <span class="nb-set-main-label">${escapeHtml(tk('navbar.on'))}</span>
      <span class="ov-set-switch"><input type="checkbox" data-nb-on aria-label="${escapeHtml(tk('navbar.on'))}" ${p.on ? 'checked' : ''} /><span class="ov-track"></span><span class="ov-knob"></span></span>
    </label>
    <p class="nb-set-hint">${escapeHtml(tk('navbar.hint'))}</p>
    <div class="nb-set-body${p.on ? '' : ' is-off'}">
      <p class="nb-set-h">${escapeHtml(tk('navbar.devices'))}</p>
      <div class="kz-chips">${devices}</div>
      ${deviceOffHint}
      <p class="nb-set-h">${escapeHtml(tk('navbar.mode'))}</p>
      <div class="kz-chips">${modes}</div>
      <p class="nb-set-hint">${escapeHtml(tk(p.mode === 'replace' ? 'navbar.modeReplaceHint' : 'navbar.modeAddHint'))}</p>
      <p class="nb-set-h">${escapeHtml(tk('navbar.items'))} <span class="nb-set-count">${p.items.length}/${max}</span></p>
      ${rows}
      ${more}
      ${p.items.length < min ? `<p class="nb-set-hint nb-warn">${escapeHtml(tk('navbar.min', { n: min }))}</p>` : ''}
      ${free ? `<p class="nb-set-h">${escapeHtml(tk('navbar.available'))}</p>${full ? `<p class="nb-set-hint">${escapeHtml(tk('navbar.full'))}</p>` : ''}<div class="nb-add-list">${free}</div>` : ''}
      ${freeBtns ? `<p class="nb-set-h">${escapeHtml(tk('navbar.buttons'))}</p><p class="nb-set-hint">${escapeHtml(tk('navbar.buttonsHint'))}</p><div class="nb-add-list">${freeBtns}</div>` : ''}
    </div>`;
}
function nbSettingsClick(e) {
const box = document.getElementById('nbSettingsBox');
if (!box || !box.contains(e.target)) return;
const p = nbPrefs;
const num = (attr) => { const b = e.target.closest('[' + attr + ']'); return b && !b.disabled ? Number(b.getAttribute(attr)) : -1; };
let b;
if ((b = e.target.closest('[data-nb-dev]'))) { if (NB_DEVICE_KEYS[b.dataset.nbDev]) { p[b.dataset.nbDev] = !p[b.dataset.nbDev]; nbSave(); } return; }
if ((b = e.target.closest('[data-nb-mode]'))) {
p.mode = NB_MODES.includes(b.dataset.nbMode) ? b.dataset.nbMode : 'add';
p.items = p.items.slice(0, nbMaxMenus());
nbSave();
return;
}
if ((b = e.target.closest('[data-nb-add]')) && !b.disabled) {
if (p.items.length < nbMaxMenus() && !p.items.includes(b.dataset.nbAdd)) { p.items.push(b.dataset.nbAdd); p.set = true; nbSave(); }
return;
}
let i;
if ((i = num('data-nb-up')) > 0) { [p.items[i - 1], p.items[i]] = [p.items[i], p.items[i - 1]]; nbSave(); return; }
if ((i = num('data-nb-down')) >= 0 && i < p.items.length - 1) { [p.items[i + 1], p.items[i]] = [p.items[i], p.items[i + 1]]; nbSave(); return; }
if ((i = num('data-nb-del')) >= 0) { p.items.splice(i, 1); p.set = p.items.length > 0; nbSave(); }
}
function nbSettingsChange(e) {
if (!e.target.matches || !e.target.matches('[data-nb-on]')) return;
nbPrefs.on = !!e.target.checked;
nbSave();
}
 
document.addEventListener('click', nbSettingsClick);
document.addEventListener('change', nbSettingsChange);
document.addEventListener('scroll', nbOnScroll, { capture: true, passive: true });
document.addEventListener('keydown', (e) => { if (e.key === 'Escape') nbCloseMore(); });
window.addEventListener('resize', () => { clearTimeout(nbPadTimer); nbPadTimer = setTimeout(() => { nbRender(); }, 200); });
(function nbOpenSettingsCard() {
const acc = document.getElementById('settingsNavBarAccordion');
if (acc) acc.addEventListener('toggle', () => { if (acc.open) nbRenderSettings(); });
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('menubar');

;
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
var ntUrlParams = PinnRoute.query();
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
if (wantPanel || listId) PinnRoute.clear(['notices', 'list']);
if (listId && getShoppingList(listId) && isViewAllowed('lists')) {
setView('lists');
openShoppingList(listId);
}

const linkKey = NT_START_LINKS.find(k => ntUrlParams.get(k));
if (linkKey) {
const target = '/?' + ntUrlParams.toString();
PinnRoute.clear(NT_START_LINKS.concat(['fund', 'title', 'from', 'until', 'place', 'kind', 'key', 'person']));
ntUrlParams = PinnRoute.query('');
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

PinnPoll.every(() => { if (ntStarted && document.visibilityState === 'visible') ntActFetch(false); }, 90 * 1000);
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('notices');
