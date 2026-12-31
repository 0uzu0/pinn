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

;
/* js/taskextras.js */




function taskRemindValid(v) { return /^([01]\d|2[0-3]):[0-5]\d$/.test(String(v || '')); }
function taskRemindHtml(prefix, value, opts = {}) {
const on = taskRemindValid(value);

const time = on ? value : (opts.def || zrNewSlot('', 0).startTime);
const label = opts.label || tk('tasks.remindPush');
return `<div class="task-remind">
    <label class="flex items-center gap-2 text-sm cursor-pointer select-none">
      <input id="${prefix}RemindOn" type="checkbox" class="w-4 h-4"${on ? ' checked' : ''} />
      <span>${escapeHtml(label)}</span>
    </label>
    <div id="${prefix}RemindWrap" class="${on ? '' : 'hidden '}flex items-center gap-2 mt-2 pl-6 flex-wrap">
      <span class="text-xs text-ink/50">${escapeHtml(tk('tasks.remindOnDue'))}</span>
      <input id="${prefix}RemindTime" type="time" value="${escapeHtml(time)}" class="rounded-lg border border-ink/15 px-2 py-1.5 text-sm" />
    </div>
    ${opts.hint ? `<p class="text-[11px] text-ink/40 mt-1">${escapeHtml(opts.hint)}</p>` : ''}
  </div>`;
}
function taskRemindWire(prefix) {
const cb = document.getElementById(prefix + 'RemindOn');
if (!cb) return;
cb.addEventListener('change', () => {
document.getElementById(prefix + 'RemindWrap').classList.toggle('hidden', !cb.checked);
});
}

function taskRemindLoad(containerId, prefix, value, opts) {
const el = document.getElementById(containerId);
if (!el) return;
el.innerHTML = taskRemindHtml(prefix, value, opts);
taskRemindWire(prefix);
}
function taskRemindValue(prefix) {
const cb = document.getElementById(prefix + 'RemindOn');
if (!cb || !cb.checked) return '';
const t = (document.getElementById(prefix + 'RemindTime') || {}).value || '';
return taskRemindValid(t) ? t : '09:00';
}

function taskRemindApplyOpen(match, remindAt) {
if (typeof taskRecords === 'undefined' || isCurrentUserGuest()) return 0;
const want = taskRemindValid(remindAt) ? remindAt : '';
let n = 0;
taskRecords.filter(t => !t.done && match(t) && (t.remindAt || '') !== want).forEach(t => {
queueTaskSave({ id: t.id, title: t.title, notes: t.notes || '', dueDate: t.dueDate, fromTime: t.fromTime || '', toTime: t.toTime || '', remindAt: want }, false);
n++;
});
if (n) { rebuildTaskRecords(); try { renderTasks(); } catch (e) {   } flushOutbox(); }
return n;
}


function taskActionFor(task) {
if (!task || task.done || isCurrentUserGuest() || childLockActive()) return null;
try {
if (typeof paTaskAction === 'function') { const a = paTaskAction(task); if (a) return a; } 
} catch (e) {   }
return null;
}

function openTaskFromLink(id) {
const t = taskRecords.find(x => x.id === id);
if (!t) return;
const a = taskActionFor(t);
if (a) { a.run(); return; }
openEditTaskModal({ id });
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('taskextras');

;
/* js/appbadge.js */




let appBadgeLast = null;
function appBadgeSupported() {
return typeof navigator !== 'undefined' && 'setAppBadge' in navigator && 'clearAppBadge' in navigator;
}
function openTaskBadgeCount() {
const me = (typeof currentMember === 'function') ? currentMember() : null;
if (!me) return null;
const now = new Date();
const today = isoDate(now);
const hm = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
let n = 0;
deriveTasks().forEach(t => {
const done = taskDoneOverrides.has(t.id) ? taskDoneOverrides.get(t.id) : t.done;
if (done) return;
if (!t.dueDate || t.dueDate > today) return;
if (t.dueDate === today && t.fromTime && t.fromTime > hm) return;
if (assigneesForTask(t).some(m => m.id === me.id)) n++;
});
return n;
}
function setAppBadgeCount(n) {
if (!appBadgeSupported()) return;
const v = Math.max(0, Number(n) || 0);
if (v === appBadgeLast) return;
appBadgeLast = v;
try {
const p = v > 0 ? navigator.setAppBadge(v) : navigator.clearAppBadge();
if (p && typeof p.catch === 'function') p.catch(() => { appBadgeLast = null; });
} catch (e) { appBadgeLast = null; }
}
function updateAppBadge() {
try {
if (!appBadgeSupported() || !taskRecordsLoaded) return;
const n = openTaskBadgeCount();
if (n === null) return; 
setAppBadgeCount(n);
} catch (e) {   }
}
function clearAppBadgeNow() {
appBadgeLast = null;
try {
if (appBadgeSupported()) { const p = navigator.clearAppBadge(); if (p && p.catch) p.catch(() => {   }); }
} catch (e) {   }
}

setInterval(() => { if (document.visibilityState === 'visible') updateAppBadge(); }, 60 * 1000);
document.addEventListener('visibilitychange', () => { appBadgeLast = null; updateAppBadge(); });
window.addEventListener('pageshow', () => { appBadgeLast = null; updateAppBadge(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('appbadge');

;
/* js/trips.js */




let tripCalSig = '';
let tripCalList = [];
function tripCalendarEvents() {
let lists = [];
try { lists = (familyLists || []).filter(l => l && l.type === 'pack' && lsVisible(l) && tripValid(l)); } catch (e) { return []; }
const sig = lists.map(l => [l.id, l.trip.from, tripTo(l), l.name, l.icon, l.trip.place.title].join('~')).join('|');
if (sig === tripCalSig) return tripCalList;
const out = [];
lists.forEach(l => {
const to = tripTo(l);
const title = (l.icon || '🧳') + ' ' + (l.name || tripName(l));
const where = [l.trip.place.title, l.trip.place.addition].filter(Boolean).join(', ');
let d = l.trip.from, guard = 0;
while (d <= to && guard++ < 60) {
out.push({
id: 'pinn-trip-' + l.id + '-' + d, date: d, time: '', endTime: null, title, memberId: null, location: where,
description: hcFmtDate(l.trip.from) + ' – ' + hcFmtDate(to), fullDayFiller: false, pinnHref: '', pinnCalName: '',
isRecurring: false, pinnHoliday: 'trip', pinnTripList: l.id,
});
d = addDaysToDateStr(d, 1);
}
});
tripCalSig = sig;
tripCalList = out;
return out;
}

function refreshTripCalendar() { try { rebuildEvents(); renderCalendar(); } catch (e) {   } }

function calTravelKind(title) {
const t = ' ' + String(title || '').toLowerCase() + ' ';
if (/(bank holiday|public holiday|feiertag|urlaubsantrag|urlaubsplanung)/.test(t)) return '';
if (/(dienstreise|gesch\u00e4ftsreise|geschaeftsreise|business trip|viaje de negocios|d\u00e9placement|deplacement|voyage d'affaires)/.test(t)) return 'business';
const words = t.match(/[a-z\u00e4\u00f6\u00fc\u00df\u00e9\u00e8\u00ea\u00e0\u00e2\u00e7\u00f1\u00e1\u00ed\u00f3\u00fa\u00fb]+/g) || [];
const not = ['preise', 'preisen', 'kreise', 'kreisen', 'greise', 'reiseb\u00fcro', 'reisekosten', 'reisekostenabrechnung'];
const travel = ['kurztrip', 'st\u00e4dtetrip', 'staedtetrip', 'wochenendtrip', 'klassenfahrt', 'kreuzfahrt', 'roadtrip', 'vacation', 'vacations', 'holiday', 'holidays', 'trip', 'travel', 'journey', 'cruise', 'vacances', 'voyage', 's\u00e9jour', 'sejour', 'cong\u00e9s', 'conges', 'croisi\u00e8re', 'croisiere', 'vacaciones', 'viaje', 'escapada', 'crucero'];
const hit = words.some(w => !not.includes(w) && (w.includes('urlaub') || /reisen?$/.test(w) || travel.includes(w)));
return hit || /ferien (in|auf|am|an|bei|im)\b/.test(t) ? 'holiday' : '';
}

function calEventRange(ev) {
let from = ev.date, to = ev.date;
(events || []).forEach(e => {
if (e === ev || e.title !== ev.title || (e.pinnHref || '') !== (ev.pinnHref || '') || !e.date) return;
if (Math.abs(daysBetweenDateStrs(ev.date, e.date)) > 21) return;
if (e.date < from) from = e.date;
if (e.date > to) to = e.date;
});
return { from, to };
}
function calPackListForRange(from, to) {
try { return (familyLists || []).find(l => l && l.type === 'pack' && lsVisible(l) && (() => { const f = (l.trip && l.trip.from) || l.date || ''; return f && f >= addDaysToDateStr(from, -3) && f <= to; })()) || null; } catch (e) { return null; }
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('trips');

;
/* js/taskdata.js */




const TASK_ALL = '__all__';
const DONE_EMOJI = '\u2705 ';
var taskRecordsLastRaw = '';
var taskRecordsLastRenderAt = 0;
async function loadTaskRecords() {

if (!taskRecordsLoaded) {
const cached = readTaskRecordsCache();
if (cached) { taskRecordsServer = cached; taskRecordsLoaded = true; rebuildTaskRecords(); renderTasks(); }
}
const hadPending = outboxHasPending();
await flushOutbox(); 
try {
const res = await apiFetch('/api/pinn/tasks', { cache: 'no-store' });
if (res.ok) {
const result = await res.json();
if (Array.isArray(result.tasks) && !result.error) {

const raw = JSON.stringify(result.tasks);
if (taskRecordsLoaded && raw === taskRecordsLastRaw && !hadPending && !outboxHasPending()
&& Date.now() - taskRecordsLastRenderAt < 10 * 60 * 1000) {
try { if (typeof ntActFetch === 'function') ntActFetch(false); } catch (e) {   }
return;
}
taskRecordsLastRaw = raw;
taskRecordsServer = result.tasks;
taskRecordsLoaded = true;
writeTaskRecordsCache();
pruneShoppingPlans();
}
}
} catch (err) {

}
if (!taskRecordsLoaded && outboxHasPending()) taskRecordsLoaded = true; 
rebuildTaskRecords();
renderTasks();
taskRecordsLastRenderAt = Date.now();
try { if (typeof ntActFetch === 'function') ntActFetch(false); } catch (e) {   }
}
function deriveTasks() {
return taskRecords.map(a => ({
id: a.id,
title: a.title,
description: a.notes,
dueDate: a.dueDate,
hasTimeWindow: !!(a.fromTime && a.toTime),
fromTime: a.fromTime,
toTime: a.toTime,
done: !!a.done,
household: a.household || '',
missed: a.missed || 0,
remindAt: a.remindAt || '',
steps: Array.isArray(a.steps) ? a.steps : [],
photo: a.photo || '',
pending: !!a.pending,
}));
}
function assigneesForTask(task) {
return getAssignedMembersForEvent(task);
}
function fmtDateTime(dateStr, timeStr) {
if (!dateStr) return '';
const d = new Date(dateStr + 'T00:00:00');
const dateLabel = d.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
return timeStr ? `${dateLabel}, ${tk('cal.timeAt', { time: timeStr })}` : dateLabel;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('taskdata');

;
/* js/household.js */




function renderHousehold() {
renderRoomList();
renderHouseholdFairness();
paCall('house.householdCard'); 


rooms.filter(r => r.cleaningTaskHref).forEach(r => cleanupLegacyCleaningSeries(r).then(() => persistState()));
}
function scheduleSummary(s) {
if (s.scheduleType === 'weekdays') {
return (s.weekdays || []).map(wd => (WEEKDAYS.find(w => w.id === PINN_VOCAB.value('weekday', wd)) || {}).label || wd).join(', ') || tk('household.noDays');
}
if (s.intervalDays === 1) return tk('repeat.daily');
if (s.intervalDays === 7) return tk('repeat.weekly');
if (s.intervalDays === 14) return tk('household.every2Weeks');
return tk('household.everyNDays', { n: s.intervalDays });
}

const HOUSEHOLD_FILTER_BINS = '__bins';
let householdFilterRoom = '';
let householdFilterCategory = '';
function renderHouseholdFilters() {
const bar = document.getElementById('householdFilterBar');
const roomSel = document.getElementById('householdRoomFilter');
const catSel = document.getElementById('householdCategoryFilter');
if (householdFilterRoom && !rooms.some(r => r.id === householdFilterRoom)) householdFilterRoom = '';
const usedCats = new Set(roomSchedules.map(s => s.category));
const cats = cleaningCategories.filter(c => c.active !== false || usedCats.has(c.id));
if (householdFilterCategory && householdFilterCategory !== HOUSEHOLD_FILTER_BINS && !cats.some(c => c.id === householdFilterCategory)) householdFilterCategory = '';
roomSel.innerHTML = '<option value="">' + escapeHtml(tk('household.allRooms')) + '</option>' + rooms.map(r => `<option value="${escapeHtml(r.id)}">${escapeHtml((r.icon ? r.icon + ' ' : '') + r.name)}</option>`).join('');
catSel.innerHTML = '<option value="">' + escapeHtml(tk('household.allCategories')) + '</option>'
+ cats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(i18nT(c.label))}</option>`).join('')
+ `<option value="${HOUSEHOLD_FILTER_BINS}">${escapeHtml(tk('household.binsFilter'))}</option>`;
roomSel.value = householdFilterRoom;
catSel.value = householdFilterCategory;
bar.classList.toggle('hidden', !rooms.length);
}
function renderRoomList() {
const list = document.getElementById('roomList');
const empty = document.getElementById('emptyRooms');
list.innerHTML = '';
renderHouseholdFilters();
const catFilter = householdFilterCategory;
const filtered = !!(householdFilterRoom || catFilter);
const shownRooms = rooms.filter(room => {
if (householdFilterRoom && room.id !== householdFilterRoom) return false;
if (!catFilter) return true;
if (catFilter === HOUSEHOLD_FILTER_BINS) return trashBins.some(b => b.roomId === room.id);
return roomSchedules.some(s => s.roomId === room.id && s.category === catFilter);
});
empty.textContent = rooms.length ? tk('household.noEntries') : tk('household.noRooms');
empty.classList.toggle('hidden', shownRooms.length > 0);
shownRooms.forEach(room => {
const schedules = roomSchedules.filter(s => s.roomId === room.id && (!catFilter || s.category === catFilter));
const bins = trashBins.filter(b => b.roomId === room.id && (!catFilter || catFilter === HOUSEHOLD_FILTER_BINS));
const card = document.createElement('div');
card.className = 'rounded-xl border overflow-hidden flex';
card.style.borderColor = hexToRgba(room.color, 0.4);
card.innerHTML = `
      <div class="w-1.5 shrink-0" style="background:${room.color}"></div>
      <div class="flex-1 min-w-0 p-3" style="background:${hexToRgba(room.color, 0.07)}">
        <div class="flex items-center justify-between gap-2 mb-2">
          <div class="flex items-center gap-2 min-w-0">
            <span class="text-xl shrink-0">${room.icon}</span>
            <span class="font-head text-base truncate">${escapeHtml(room.name)}</span>
          </div>
          <button class="edit-room-btn text-xs text-ink/40 hover:text-pine shrink-0">${escapeHtml(tk('common.edit'))}</button>
        </div>
        <div class="pl-4 flex flex-col gap-1.5">
          ${schedules.map(s => `
            <button class="edit-schedule-btn hh-row flex items-center justify-between gap-2 text-xs px-2 py-1.5 rounded-lg bg-white/70 hover:bg-white transition text-left w-full" style="--rc:${room.color}" data-id="${s.id}">
              <span>🧹 ${escapeHtml((cleaningCategoryById(s.category) || {}).label || s.category)} · ${escapeHtml(scheduleSummary(s))}${s.rotate ? ' · 🔄' : ''}</span>
              <span class="text-ink/30">›</span>
            </button>`).join('')}
          ${bins.map(b => {
            const scheduleLabel = b.schedule ? ' · ' + scheduleSummary(b.schedule) : '';
            return `<button class="edit-bin-btn hh-row flex items-center justify-between gap-2 text-xs px-2 py-1.5 rounded-lg bg-white/70 hover:bg-white transition text-left w-full" style="--rc:${room.color}" data-id="${b.id}">
              <span>🗑️${escapeHtml(scheduleLabel)}${b.rotate ? ' · 🔄' : ''}</span>
              <span class="text-ink/30">›</span>
            </button>`;
          }).join('')}
          ${(!schedules.length && !bins.length && !filtered) ? '<p class="text-xs text-ink/30 italic">' + escapeHtml(tk('household.nothingYet')) + '</p>' : ''}
          <div class="flex gap-2 mt-1">
            <button class="add-bin-btn px-2.5 py-1 rounded-lg border border-ink/15 text-[11px] text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('household.addBin'))}</button>
            <button class="add-schedule-btn px-2.5 py-1 rounded-lg border border-ink/15 text-[11px] text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('household.addCleaning'))}</button>
          </div>
        </div>
      </div>
    `;
card.querySelector('.edit-room-btn').addEventListener('click', () => openRoomModal(room.id));
card.querySelector('.add-bin-btn').addEventListener('click', () => openTrashBinModal(null, room.id));
card.querySelector('.add-schedule-btn').addEventListener('click', () => openRoomScheduleModal(null, room.id));
card.querySelectorAll('.edit-schedule-btn').forEach(btn => btn.addEventListener('click', () => openRoomScheduleModal(btn.dataset.id, room.id)));
card.querySelectorAll('.edit-bin-btn').forEach(btn => btn.addEventListener('click', () => openTrashBinModal(btn.dataset.id, room.id)));
list.appendChild(card);
});
}
function renderRoomIconPicker(selected) {
const wrap = document.getElementById('roomIconPicker');
wrap.innerHTML = '';
ROOM_ICONS.forEach(icon => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'w-10 h-10 rounded-lg border text-lg grid place-items-center transition ' + (icon === selected ? 'border-pine bg-pine/10' : 'border-ink/15 hover:border-pine/50');
btn.textContent = icon;
btn.addEventListener('click', () => {
pendingRoomIcon = icon;
renderRoomIconPicker(icon);
});
wrap.appendChild(btn);
});
}
function renderRoomColorPicker(selected) {
const wrap = document.getElementById('roomColorPicker');
wrap.innerHTML = '';
PALETTE.forEach(color => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'w-8 h-8 rounded-full transition' + (color === selected ? ' ring-2 ring-offset-2 ring-ink/70' : '');
btn.style.background = color;
btn.addEventListener('click', () => {
pendingRoomColor = color;
renderRoomColorPicker(color);
});
wrap.appendChild(btn);
});
}
let editingRoomId = null;
let pendingRoomIcon = ROOM_ICONS[0];
let pendingRoomColor = PALETTE[0];
function openRoomModal(existingId = null) {
editingRoomId = existingId;
const room = existingId ? rooms.find(r => r.id === existingId) : null;
document.getElementById('roomModalTitle').textContent = room ? tk('household.editRoom') : tk('household.newRoom');
document.getElementById('roomNameInput').value = room ? room.name : '';
document.getElementById('roomFormStatus').textContent = '';
document.getElementById('deleteRoomBtn').classList.toggle('hidden', !room);
pendingRoomIcon = room ? room.icon : ROOM_ICONS[0];
pendingRoomColor = room ? room.color : PALETTE[0];
renderRoomIconPicker(pendingRoomIcon);
renderRoomColorPicker(pendingRoomColor);
document.getElementById('roomModal').classList.remove('hidden');
armModalSnapshot('roomModal');
}
document.getElementById('openRoomModalBtn').addEventListener('click', () => openRoomModal(null));
function closeRoomModal() { document.getElementById('roomModal').classList.add('hidden'); }
document.getElementById('cancelRoom').addEventListener('click', () => attemptCloseModal('roomModal', closeRoomModal));
wireModalOutsideClick('roomModal', closeRoomModal);
document.getElementById('saveRoom').addEventListener('click', async () => {
const name = document.getElementById('roomNameInput').value.trim();
const statusEl = document.getElementById('roomFormStatus');
if (!name) { statusEl.textContent = tk('common.needName'); return; }
if (editingRoomId) {
const room = rooms.find(r => r.id === editingRoomId);
Object.assign(room, { name, icon: pendingRoomIcon, color: pendingRoomColor });
} else {
rooms.push({ id: 'room' + Date.now(), name, icon: pendingRoomIcon, color: pendingRoomColor, createdDate: isoDate(new Date()) });
}
await persistState();
document.getElementById('roomModal').classList.add('hidden');
renderRoomList();
});
document.getElementById('deleteRoomBtn').addEventListener('click', async () => {
if (!editingRoomId) return;
const room = rooms.find(r => r.id === editingRoomId);
await cleanupLegacyCleaningSeries(room);
undoBegin(room.name);
rooms = rooms.filter(r => r.id !== editingRoomId);
roomSchedules = roomSchedules.filter(s => s.roomId !== editingRoomId);
trashBins = trashBins.filter(b => b.roomId !== editingRoomId);
await persistState();
document.getElementById('roomModal').classList.add('hidden');
renderHousehold();
syncAppleCalendarFile(false);
});


async function cleanupLegacyCleaningSeries(room) {
if (!room.cleaningTaskHref) return;
try {
await apiFetch('/api/delete-calendar-event', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ href: room.cleaningTaskHref }) });
} catch (err) {   }
room.cleaningTaskHref = '';
room.cleaningTaskUid = '';
await syncAppleCalendarFile(false);
}
 
let editingTrashBinId = null;
let pendingTrashBinRoomId = null;
let pendingBinScheduleType = 'weekdays';
let pendingBinScheduleWeekdays = [];
function setBinScheduleTypeChoice(type) {
pendingBinScheduleType = type;
document.querySelectorAll('.bin-schedule-type-btn').forEach(b => b.classList.toggle('active', b.dataset.scheduletype === type));
document.getElementById('trashBinWeekdaysWrap').classList.toggle('hidden', type !== 'weekdays');
document.getElementById('trashBinIntervalWrap').classList.toggle('hidden', type !== 'interval');
}
document.querySelectorAll('.bin-schedule-type-btn').forEach(btn => btn.addEventListener('click', () => setBinScheduleTypeChoice(btn.dataset.scheduletype)));
function renderBinWeekdayPicker() {
const wrap = document.getElementById('trashBinWeekdayPicker');
wrap.innerHTML = '';
WEEKDAYS.forEach(wd => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'w-9 h-9 rounded-full text-xs font-medium border transition ' + (pendingBinScheduleWeekdays.includes(wd.id) ? 'bg-pine text-white border-pine' : 'border-ink/15 text-ink/60 hover:border-pine/50');
btn.textContent = i18nT(wd.label);
btn.addEventListener('click', () => {
if (pendingBinScheduleWeekdays.includes(wd.id)) pendingBinScheduleWeekdays = pendingBinScheduleWeekdays.filter(d => d !== wd.id);
else pendingBinScheduleWeekdays.push(wd.id);
renderBinWeekdayPicker();
});
wrap.appendChild(btn);
});
}
document.getElementById('trashBinManualScheduleCheckbox').addEventListener('change', (e) => {
document.getElementById('trashBinScheduleFields').classList.toggle('hidden', !e.target.checked);
});
document.getElementById('trashBinIntervalSelect').addEventListener('change', (e) => {
document.getElementById('trashBinCustomIntervalWrap').classList.toggle('hidden', e.target.value !== 'custom');
document.getElementById('trashBinFirstDateWrap').classList.toggle('hidden', e.target.value === '1');
});


let pendingHouseholdAssignedIds = [];
function renderHouseholdMemberPicker(containerId) {
const wrap = document.getElementById(containerId);
wrap.innerHTML = '';
members.forEach(m => {
const isSelected = pendingHouseholdAssignedIds.includes(m.id);
const chip = document.createElement('button');
chip.type = 'button';
chip.className = 'inline-flex items-center gap-1.5 pl-0.5 pr-2.5 py-0.5 rounded-full text-xs font-medium bg-ink/5 transition ' + (isSelected ? 'ring-2 ring-offset-1 ring-pine' : 'opacity-50 hover:opacity-100');
chip.innerHTML = `<span class="w-6 h-6 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span><span>${escapeHtml(memberLabel(m))}</span>`;
chip.addEventListener('click', () => {
if (pendingHouseholdAssignedIds.includes(m.id)) pendingHouseholdAssignedIds = pendingHouseholdAssignedIds.filter(id => id !== m.id);
else pendingHouseholdAssignedIds.push(m.id);
renderHouseholdMemberPicker(containerId);
});
wrap.appendChild(chip);
});
if (!members.length) wrap.innerHTML = '<p class="text-xs text-ink/30 italic">' + escapeHtml(tk('household.noMembers')) + '</p>';
if (typeof hhRotateUi === 'function') hhRotateUi(containerId);
}
function openTrashBinModal(existingId, roomId) {
editingTrashBinId = existingId || null;
const bin = existingId ? trashBins.find(b => b.id === existingId) : null;
pendingTrashBinRoomId = bin ? bin.roomId : roomId;
const room = rooms.find(r => r.id === pendingTrashBinRoomId);
document.getElementById('trashBinModalTitle').textContent = bin ? tk('household.editBin') : tk('household.newBin');
document.getElementById('trashBinRoomLabel').textContent = room ? (room.icon + ' ' + room.name) : '';
document.getElementById('deleteTrashBinBtn').classList.toggle('hidden', !bin);
pendingHouseholdAssignedIds = bin ? [...(bin.assignedMemberIds || [])] : [];
renderHouseholdMemberPicker('trashBinMemberPicker');
hhRotateLoad('trashBinMemberPicker', bin ? bin.rotate : '');
smartPickerLoad(bin ? bin.smart : null, 'trashBinSmartPicker');
taskRemindLoad('trashBinRemindPicker', 'trashBin', bin ? bin.remindAt : '', { label: tk('household.extraRemind'), def: '18:00', hint: tk('household.binRemindHint') });
const schedule = bin ? bin.schedule : null;
document.getElementById('trashBinManualScheduleCheckbox').checked = !!schedule;
document.getElementById('trashBinScheduleFields').classList.toggle('hidden', !schedule);
setBinScheduleTypeChoice(schedule ? schedule.scheduleType : 'weekdays');
pendingBinScheduleWeekdays = (schedule && schedule.scheduleType === 'weekdays') ? [...schedule.weekdays] : [];
renderBinWeekdayPicker();
const intervalSel = document.getElementById('trashBinIntervalSelect');
const presetIntervals = ['1', '2', '3', '4', '5', '6', '7', '14'];
if (schedule && schedule.scheduleType === 'interval' && presetIntervals.includes(String(schedule.intervalDays))) {
intervalSel.value = String(schedule.intervalDays);
document.getElementById('trashBinCustomIntervalWrap').classList.add('hidden');
document.getElementById('trashBinCustomIntervalInput').value = '';
} else if (schedule && schedule.scheduleType === 'interval') {
intervalSel.value = 'custom';
document.getElementById('trashBinCustomIntervalWrap').classList.remove('hidden');
document.getElementById('trashBinCustomIntervalInput').value = schedule.intervalDays;
} else {
intervalSel.value = '7';
document.getElementById('trashBinCustomIntervalWrap').classList.add('hidden');
document.getElementById('trashBinCustomIntervalInput').value = '';
}
document.getElementById('trashBinFirstDateWrap').classList.toggle('hidden', intervalSel.value === '1');
document.getElementById('trashBinFirstDateInput').value = (schedule && schedule.scheduleType === 'interval' && schedule.createdDate) ? schedule.createdDate : isoDate(new Date());
document.getElementById('trashBinModal').classList.remove('hidden');
armModalSnapshot('trashBinModal');
}
function closeTrashBinModal() { document.getElementById('trashBinModal').classList.add('hidden'); }
document.getElementById('cancelTrashBin').addEventListener('click', () => attemptCloseModal('trashBinModal', closeTrashBinModal));
wireModalOutsideClick('trashBinModal', closeTrashBinModal);
document.getElementById('saveTrashBin').addEventListener('click', async () => {
if (!pendingTrashBinRoomId) return;
let schedule = null;
if (document.getElementById('trashBinManualScheduleCheckbox').checked) {
if (pendingBinScheduleType === 'weekdays') {
if (!pendingBinScheduleWeekdays.length) { alert(tk('household.needWeekday')); return; }
schedule = { scheduleType: 'weekdays', weekdays: [...pendingBinScheduleWeekdays], intervalDays: null, createdDate: isoDate(new Date()) };
} else {
const intervalSelVal = document.getElementById('trashBinIntervalSelect').value;
let intervalDays;
if (intervalSelVal === 'custom') {
intervalDays = parseInt(document.getElementById('trashBinCustomIntervalInput').value, 10);
if (!intervalDays || intervalDays < 1) { alert(tk('household.needDays')); return; }
} else {
intervalDays = parseInt(intervalSelVal, 10);
}
let createdDate = isoDate(new Date());
if (intervalDays !== 1) {
const firstDate = document.getElementById('trashBinFirstDateInput').value;
if (!firstDate) { alert(tk('household.needFirstBin')); return; }
createdDate = firstDate;
}
schedule = { scheduleType: 'interval', weekdays: [], intervalDays, createdDate };
}
}


let orphanTask = false;
if (editingTrashBinId) {
const existing = trashBins.find(b => b.id === editingTrashBinId);
const assignedChanged = JSON.stringify([...(existing.assignedMemberIds || [])].sort()) !== JSON.stringify([...pendingHouseholdAssignedIds].sort())
|| (existing.rotate || '') !== hhRotateValue('trashBinMemberPicker');
orphanTask = !!(existing && assignedChanged);
}
if (editingTrashBinId) {
const bin = trashBins.find(b => b.id === editingTrashBinId);
Object.assign(bin, { schedule, assignedMemberIds: [...pendingHouseholdAssignedIds], smart: smartPickerValue(), rotate: hhRotateValue('trashBinMemberPicker'), remindAt: taskRemindValue('trashBin') });
} else {
trashBins.push({ id: 'bin' + Date.now(), roomId: pendingTrashBinRoomId, schedule, assignedMemberIds: [...pendingHouseholdAssignedIds], smart: smartPickerValue(), rotate: hhRotateValue('trashBinMemberPicker'), remindAt: taskRemindValue('trashBin') });
}
if (!orphanTask) {
const savedBin = editingTrashBinId ? trashBins.find(b => b.id === editingTrashBinId) : trashBins[trashBins.length - 1];
taskRemindApplyOpen(t => { const hit = householdRuleForTask(t); return !!(hit && hit.rule === savedBin); }, savedBin.remindAt);
}
await persistState();
document.getElementById('trashBinModal').classList.add('hidden');
renderRoomList();
triggerHouseholdResync();
});
document.getElementById('deleteTrashBinBtn').addEventListener('click', async () => {
if (!editingTrashBinId) return;
trashBins = trashBins.filter(b => b.id !== editingTrashBinId);
await persistState();
document.getElementById('trashBinModal').classList.add('hidden');
renderRoomList();
triggerHouseholdResync();
});
 
function renderCleaningCategorySelect(selected) {
const sel = document.getElementById('roomScheduleCategorySelect');
const visible = cleaningCategories.filter(c => c.active !== false || c.id === selected);
sel.innerHTML = visible.length
? visible.map(c => `<option value="${c.id}">${escapeHtml(i18nT(c.label))}</option>`).join('')
: '<option value="">' + escapeHtml(tk('household.noCategoryYet')) + '</option>';
if (selected) sel.value = selected;
const hint = document.getElementById('roomScheduleCategoryHint');
if (hint) hint.classList.toggle('hidden', visible.length > 0);
}
let pendingScheduleWeekdays = [];
function renderScheduleWeekdayPicker() {
const wrap = document.getElementById('roomScheduleWeekdayPicker');
wrap.innerHTML = '';
WEEKDAYS.forEach(wd => {
const btn = document.createElement('button');
btn.type = 'button';
btn.className = 'w-9 h-9 rounded-full text-xs font-medium border transition ' + (pendingScheduleWeekdays.includes(wd.id) ? 'bg-pine text-white border-pine' : 'border-ink/15 text-ink/60 hover:border-pine/50');
btn.textContent = i18nT(wd.label);
btn.addEventListener('click', () => {
if (pendingScheduleWeekdays.includes(wd.id)) pendingScheduleWeekdays = pendingScheduleWeekdays.filter(d => d !== wd.id);
else pendingScheduleWeekdays.push(wd.id);
renderScheduleWeekdayPicker();
});
wrap.appendChild(btn);
});
}
let editingScheduleId = null;
let pendingScheduleRoomId = null;
let pendingScheduleType = 'weekdays';
function setScheduleTypeChoice(type) {
pendingScheduleType = type;
document.querySelectorAll('.schedule-type-btn').forEach(b => b.classList.toggle('active', b.dataset.scheduletype === type));
document.getElementById('roomScheduleWeekdaysWrap').classList.toggle('hidden', type !== 'weekdays');
document.getElementById('roomScheduleIntervalWrap').classList.toggle('hidden', type !== 'interval');
}
document.querySelectorAll('.schedule-type-btn').forEach(btn => btn.addEventListener('click', () => setScheduleTypeChoice(btn.dataset.scheduletype)));
function openRoomScheduleModal(existingId, roomId) {
editingScheduleId = existingId || null;
const schedule = existingId ? roomSchedules.find(s => s.id === existingId) : null;
pendingScheduleRoomId = schedule ? schedule.roomId : roomId;
const room = rooms.find(r => r.id === pendingScheduleRoomId);
document.getElementById('roomScheduleModalTitle').textContent = schedule ? tk('household.editCleaning') : tk('household.addCleaningTitle');
document.getElementById('roomScheduleRoomLabel').textContent = room ? (room.icon + ' ' + room.name) : '';
document.getElementById('roomScheduleFormStatus').textContent = '';
document.getElementById('roomScheduleNewCategoryInput').value = '';
renderCleaningCategorySelect(schedule ? schedule.category : (cleaningCategories[0] ? cleaningCategories[0].id : ''));
pendingHouseholdAssignedIds = schedule ? [...(schedule.assignedMemberIds || [])] : [];
renderHouseholdMemberPicker('roomScheduleMemberPicker');
hhRotateLoad('roomScheduleMemberPicker', schedule ? schedule.rotate : '');
smartPickerLoad(schedule ? schedule.smart : null, 'roomScheduleSmartPicker');
taskRemindLoad('roomScheduleRemindPicker', 'roomSchedule', schedule ? schedule.remindAt : '', { label: tk('household.extraRemind'), def: '10:00', hint: tk('household.cleaningRemindHint') });
setScheduleTypeChoice(schedule ? schedule.scheduleType : 'weekdays');
pendingScheduleWeekdays = (schedule && schedule.scheduleType === 'weekdays') ? [...schedule.weekdays] : [];
renderScheduleWeekdayPicker();
const intervalSel = document.getElementById('roomScheduleIntervalSelect');
const presetIntervals = ['1', '2', '3', '4', '5', '6', '7', '14'];
if (schedule && schedule.scheduleType === 'interval' && presetIntervals.includes(String(schedule.intervalDays))) {
intervalSel.value = String(schedule.intervalDays);
document.getElementById('roomScheduleCustomIntervalWrap').classList.add('hidden');
document.getElementById('roomScheduleCustomIntervalInput').value = '';
} else if (schedule && schedule.scheduleType === 'interval') {
intervalSel.value = 'custom';
document.getElementById('roomScheduleCustomIntervalWrap').classList.remove('hidden');
document.getElementById('roomScheduleCustomIntervalInput').value = schedule.intervalDays;
} else {
intervalSel.value = '7';
document.getElementById('roomScheduleCustomIntervalWrap').classList.add('hidden');
document.getElementById('roomScheduleCustomIntervalInput').value = '';
}
document.getElementById('roomScheduleFirstDateWrap').classList.toggle('hidden', intervalSel.value === '1');
document.getElementById('roomScheduleFirstDateInput').value = (schedule && schedule.scheduleType === 'interval' && schedule.createdDate) ? schedule.createdDate : isoDate(new Date());
document.getElementById('deleteRoomScheduleBtn').classList.toggle('hidden', !schedule);
document.getElementById('roomScheduleModal').classList.remove('hidden');
armModalSnapshot('roomScheduleModal');
}
function closeRoomScheduleModal() { document.getElementById('roomScheduleModal').classList.add('hidden'); }
document.getElementById('cancelRoomSchedule').addEventListener('click', () => attemptCloseModal('roomScheduleModal', closeRoomScheduleModal));
wireModalOutsideClick('roomScheduleModal', closeRoomScheduleModal);
document.getElementById('roomScheduleIntervalSelect').addEventListener('change', (e) => {
document.getElementById('roomScheduleCustomIntervalWrap').classList.toggle('hidden', e.target.value !== 'custom');
document.getElementById('roomScheduleFirstDateWrap').classList.toggle('hidden', e.target.value === '1');
});
document.getElementById('addRoomScheduleCategoryBtn').addEventListener('click', async () => {
const input = document.getElementById('roomScheduleNewCategoryInput');
const label = input.value.trim();
if (!label) return;
const id = 'cat' + Date.now();
cleaningCategories.push({ id, label, active: true });
await persistState();
renderCleaningCategorySelect(id);
input.value = '';
});
document.getElementById('saveRoomSchedule').addEventListener('click', async () => {
let category = document.getElementById('roomScheduleCategorySelect').value;
const scheduleType = pendingScheduleType;
const statusEl = document.getElementById('roomScheduleFormStatus');
if (!category && !cleaningCategories.length) {

const typed = document.getElementById('roomScheduleNewCategoryInput').value.trim();
if (typed) {
category = 'cat' + Date.now();
cleaningCategories.push({ id: category, label: typed, active: true });
renderCleaningCategorySelect(category);
document.getElementById('roomScheduleNewCategoryInput').value = '';
} else { statusEl.textContent = tk('household.needCategoryFirst'); return; }
}
if (!category) { statusEl.textContent = tk('household.needCategory'); return; }
let weekdays = [];
let intervalDays = null;
let createdDate = isoDate(new Date());
if (scheduleType === 'weekdays') {
if (!pendingScheduleWeekdays.length) { statusEl.textContent = tk('household.needWeekday'); return; }
weekdays = [...pendingScheduleWeekdays];
} else {
const intervalSelVal = document.getElementById('roomScheduleIntervalSelect').value;
if (intervalSelVal === 'custom') {
intervalDays = parseInt(document.getElementById('roomScheduleCustomIntervalInput').value, 10);
if (!intervalDays || intervalDays < 1) { statusEl.textContent = tk('household.needDays'); return; }
} else {
intervalDays = parseInt(intervalSelVal, 10);
}
if (intervalDays !== 1) {
const firstDate = document.getElementById('roomScheduleFirstDateInput').value;
if (!firstDate) { statusEl.textContent = tk('household.needFirstCleaning'); return; }
createdDate = firstDate;
}
}


let oldBaseTitleToClean = null;
if (editingScheduleId) {
const existing = roomSchedules.find(s => s.id === editingScheduleId);
const assignedChanged = JSON.stringify([...(existing.assignedMemberIds || [])].sort()) !== JSON.stringify([...pendingHouseholdAssignedIds].sort())
|| (existing.rotate || '') !== hhRotateValue('roomScheduleMemberPicker');
const room = rooms.find(r => r.id === existing.roomId);
if (existing && existing.category !== category) {
const oldCategory = cleaningCategories.find(c => c.id === existing.category);
oldBaseTitleToClean = PINN_TEXTKERN.taskTitle.cleaningBoth(oldCategory ? oldCategory.label : '', room ? room.name : '');
} else if (existing && assignedChanged) {
const currentCategory = cleaningCategories.find(c => c.id === category);
oldBaseTitleToClean = PINN_TEXTKERN.taskTitle.cleaningBoth(currentCategory ? currentCategory.label : '', room ? room.name : '');
}
}
if (editingScheduleId) {
const schedule = roomSchedules.find(s => s.id === editingScheduleId);
Object.assign(schedule, { category, scheduleType, weekdays, intervalDays, createdDate, assignedMemberIds: [...pendingHouseholdAssignedIds], smart: smartPickerValue(), rotate: hhRotateValue('roomScheduleMemberPicker'), remindAt: taskRemindValue('roomSchedule') });
} else {
roomSchedules.push({
id: 'sched' + Date.now(), roomId: pendingScheduleRoomId, category, scheduleType, weekdays, intervalDays,
createdDate, assignedMemberIds: [...pendingHouseholdAssignedIds], smart: smartPickerValue(), rotate: hhRotateValue('roomScheduleMemberPicker'),
remindAt: taskRemindValue('roomSchedule'),
});
}
if (!oldBaseTitleToClean) {
const savedSched = editingScheduleId ? roomSchedules.find(x => x.id === editingScheduleId) : roomSchedules[roomSchedules.length - 1];
taskRemindApplyOpen(t => { const hit = householdRuleForTask(t); return !!(hit && hit.rule === savedSched); }, savedSched.remindAt);
}
await persistState();
document.getElementById('roomScheduleModal').classList.add('hidden');
renderRoomList();
triggerHouseholdResync(oldBaseTitleToClean);
});
document.getElementById('deleteRoomScheduleBtn').addEventListener('click', async () => {
if (!editingScheduleId) return;
const existing = roomSchedules.find(s => s.id === editingScheduleId);
let baseTitleToClean = null;
if (existing) {
const room = rooms.find(r => r.id === existing.roomId);
const category = cleaningCategories.find(c => c.id === existing.category);
baseTitleToClean = PINN_TEXTKERN.taskTitle.cleaningBoth(category ? category.label : '', room ? room.name : '');
}
roomSchedules = roomSchedules.filter(s => s.id !== editingScheduleId);
await persistState();
document.getElementById('roomScheduleModal').classList.add('hidden');
renderRoomList();


if (baseTitleToClean) {
try { await apiFetch('/api/delete-today-household-task', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hhTitleBody(baseTitleToClean)) }); } catch (err) {}
await loadTaskRecords();
}
});





function hhTitleBody(titles) {
const list = Array.isArray(titles) ? titles : [titles];
return { title: list[0], titles: list };
}
async function triggerHouseholdResync(oldBaseTitleToClean) {
try {
if (oldBaseTitleToClean) {
await apiFetch('/api/delete-today-household-task', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hhTitleBody(oldBaseTitleToClean)) });
}
await apiFetch('/api/pinn/tasks/household-now', { method: 'POST' });
await loadTaskRecords();
hhFairCache = null;
renderHouseholdFairness(true);
} catch (err) {

}
}



document.addEventListener('click', (e) => {
const btn = e.target.closest('.info-btn');
if (!btn) return;
document.getElementById('infoPopupText').textContent = btn.dataset.info;
document.getElementById('infoPopupModal').classList.remove('hidden');
});
document.getElementById('closeInfoPopupBtn').addEventListener('click', () => {
document.getElementById('infoPopupModal').classList.add('hidden');
});
document.getElementById('infoPopupModal').addEventListener('click', (e) => {
if (e.target.id === 'infoPopupModal') document.getElementById('infoPopupModal').classList.add('hidden');
});
function pollHouseholdProgress(btn, statusEl, fallbackLabel) {
const tick = async () => {
try {
const res = await apiFetch('/api/household-tasks-progress');
const p = await res.json();
if (p.active) {
btn.textContent = p.total > 0 ? tk('household.progress', { done: p.done, total: p.total }) : `${i18nT(p.label)} …`;
}
} catch (err) {
btn.textContent = fallbackLabel;
}
};
tick(); 
return setInterval(tick, 400);
}
document.querySelectorAll('.done-task-cleanup-btn').forEach(btn => {
btn.addEventListener('click', () => {
doneTaskCleanupDays = Number(btn.dataset.cleanupDays);
document.querySelectorAll('.done-task-cleanup-btn').forEach(b => b.classList.toggle('active', b === btn));
persistState();
renderTasks();
});
});

async function renderDoneAnimationSetting() {
const toggle = document.getElementById('doneAnimationToggle');
toggle.checked = doneAnimationEnabled();
if (!pushConfig) {
try { await loadPushConfig(); toggle.checked = doneAnimationEnabled(); } catch (e) {   }
}
}
document.getElementById('doneAnimationToggle').addEventListener('change', async (e) => {
const info = document.getElementById('doneAnimationStatus');
const on = e.target.checked;
info.textContent = '';
try {
if (!pushConfig) await loadPushConfig();
const settings = { ...((pushConfig && pushConfig.settings) || {}), animation: on };
const r = await postJson('/api/pinn/push/settings', { settings });
if (pushConfig) pushConfig.settings = r.settings || settings;
info.textContent = tk('common.saved');
setTimeout(() => { info.textContent = ''; }, 1500);
} catch (err) {
e.target.checked = !on;
info.textContent = err.message || tk('common.saveFailed');
}
});
document.getElementById('regenerateHouseholdTasksBtn').addEventListener('click', async () => {
const btn = document.getElementById('regenerateHouseholdTasksBtn');
const statusEl = document.getElementById('householdTasksMaintenanceStatus');
const originalText = btn.textContent;
btn.disabled = true;
btn.classList.add('opacity-60', 'cursor-not-allowed');
btn.textContent = tk('common.checking');
statusEl.textContent = '';
try {
const res = await apiFetch('/api/pinn/tasks/household-now', { method: 'POST' });
const result = await res.json();
if (result.error) { statusEl.textContent = tk('common.errorMsg', { error: result.error }); return; }
if (result.busy) statusEl.textContent = tk('household.busy');
else statusEl.textContent = result.created ? tk('household.tasksCreated', { n: result.created }) : tk('household.upToDate');
await loadTaskRecords();
} catch (err) {
statusEl.textContent = tk('common.connectionFailed');
} finally {
btn.disabled = false;
btn.classList.remove('opacity-60', 'cursor-not-allowed');
btn.textContent = originalText;
}
});
document.getElementById('deleteHouseholdTasksBtn').addEventListener('click', async () => {
if (!confirm(tk('household.confirmDeleteTasks'))) return;
const btn = document.getElementById('deleteHouseholdTasksBtn');
const statusEl = document.getElementById('householdTasksMaintenanceStatus');
const originalText = btn.textContent;
btn.disabled = true;
btn.classList.add('opacity-60', 'cursor-not-allowed');
btn.textContent = tk('common.deleting');
statusEl.textContent = '';
try {
const res = await apiFetch('/api/delete-household-tasks', { method: 'POST' });
const result = await res.json();
if (result.error) { statusEl.textContent = tk('common.errorMsg', { error: result.error }); return; }
statusEl.textContent = tk('household.tasksDeleted', { n: result.deletedCount });
await loadTaskRecords();
} catch (err) {
statusEl.textContent = tk('common.connectionFailed');
} finally {
btn.disabled = false;
btn.classList.remove('opacity-60', 'cursor-not-allowed');
btn.textContent = originalText;
}
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('household');

;
/* js/rotation.js */




function hhRotateEls(containerId) {
const p = containerId === 'trashBinMemberPicker' ? 'trashBin' : 'roomSchedule';
return { wrap: document.getElementById(p + 'RotateWrap'), box: document.getElementById(p + 'Rotate'), mode: document.getElementById(p + 'RotateMode') };
}
function hhRotateUi(containerId) {
const el = hhRotateEls(containerId);
if (!el.wrap) return;
el.wrap.classList.toggle('hidden', pendingHouseholdAssignedIds.length < 2);
el.mode.classList.toggle('hidden', !el.box.checked);
}
function hhRotateLoad(containerId, val) {
const el = hhRotateEls(containerId);
if (!el.wrap) return;
val = PINN_VOCAB.value('rotate', val);
el.box.checked = val === 'round_robin' || val === 'fair';
el.mode.value = val === 'fair' ? 'fair' : 'round_robin';
hhRotateUi(containerId);
}
function hhRotateValue(containerId) {
const el = hhRotateEls(containerId);
if (!el.wrap || pendingHouseholdAssignedIds.length < 2 || !el.box.checked) return '';
return el.mode.value === 'fair' ? 'fair' : 'round_robin';
}
['trashBinMemberPicker', 'roomScheduleMemberPicker'].forEach(id => {
const el = hhRotateEls(id);
if (el.box) el.box.addEventListener('change', () => hhRotateUi(id));
});

const HH_FAIR_DAYS = [[30, 'rotation.days30'], [90, 'rotation.days90'], [365, 'rotation.year']];
let hhFairDays = 30;
let hhFairCache = null; 
let hhFairLoading = false;
let hhFairFailed = false; 
async function renderHouseholdFairness(force) {
const el = document.getElementById('hhFairCard');
if (!el) return;
if ((!roomSchedules.length && !trashBins.length) || hhFairFailed || isCurrentUserGuest()) { el.innerHTML = ''; return; }
const have = hhFairCache && hhFairCache.days === hhFairDays;
if (have) hhFairRender(hhFairCache.data);
if (have && !force && Date.now() - hhFairCache.at < 60000) return;
if (hhFairLoading || !navigator.onLine) return;
hhFairLoading = true;
try {
const res = await apiFetch('/api/pinn/tasks/statistics?days=' + hhFairDays, { cache: 'no-store' });
if (res.status === 404) { hhFairFailed = true; el.innerHTML = ''; return; }
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error || !body.members) { if (!have) el.innerHTML = ''; return; }
hhFairCache = { days: hhFairDays, at: Date.now(), data: body };
hhFairRender(body);
} catch (e) {
if (!have) el.innerHTML = '';
} finally {
hhFairLoading = false;
}
}
function hhFairRender(d) {
const el = document.getElementById('hhFairCard');
if (!el) return;
const per = d.members || {};
const inRule = new Set();
[...roomSchedules, ...trashBins].forEach(r => (r.assignedMemberIds || []).forEach(id => inRule.add(id)));
const rows = members.map(m => ({ m, s: per[m.id] || {} }))
.filter(x => (x.s.done || x.s.missed || x.s.open) || inRule.has(x.m.id));
const total = rows.reduce((s, r) => s + (r.s.done || 0), 0);
const max = Math.max(1, ...rows.map(r => r.s.done || 0));
rows.sort((a, b) => (b.s.done || 0) - (a.s.done || 0) || memberLabel(a.m).localeCompare(memberLabel(b.m)));
const rowsHtml = rows.map(r => {
const done = r.s.done || 0;
const share = total ? Math.round(done / total * 100) : 0;
const color = (!r.m.color || r.m.color === 'transparent') ? 'var(--c-pine)' : r.m.color;
return `<div class="hh-fair-row">
      <span class="w-8 h-8 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(r.m)}">${memberAvatarInnerHTML(r.m)}</span>
      <div class="flex-1 min-w-0">
        <div class="flex items-baseline justify-between gap-2">
          <span class="text-sm truncate" data-no-i18n>${escapeHtml(memberLabel(r.m))}</span>
          <span class="text-xs text-ink/50 shrink-0">${escapeHtml(tk('rotation.doneN', { n: done }))}${r.s.missed ? ` · ${escapeHtml(tk('rotation.missedN', { n: r.s.missed }))}` : ''}${total ? ` · <span data-no-i18n>${share} %</span>` : ''}</span>
        </div>
        <div class="hh-fair-bar"><span style="width:${done / max * 100}%;background:${escapeHtml(color)}"></span></div>
      </div>
    </div>`;
}).join('');
const rules = (d.rules || []).map(r => {
const now = r.current ? memberById(r.current) : null;
const next = r.next ? memberById(r.next) : null;
if (!now && !next) return '';
return `<div class="hh-fair-rule">
      <span class="flex-1 min-w-0 truncate" data-no-i18n>🔄 ${escapeHtml(r.title || '')}</span>
      <span class="shrink-0 text-ink/55">${now ? `<span>${escapeHtml(tk('rotation.upNow'))}</span> <b class="text-ink" data-no-i18n>${escapeHtml(memberLabel(now))}</b>` : ''}${now && next ? ' · ' : ''}${next ? `<span>${escapeHtml(tk('rotation.then'))}</span> <b class="text-ink" data-no-i18n>${escapeHtml(memberLabel(next))}</b>` : ''}</span>
    </div>`;
}).join('');
const chips = HH_FAIR_DAYS.map(([n, label]) => `<button type="button" class="hh-fair-chip${n === hhFairDays ? ' active' : ''}" data-days="${n}">${escapeHtml(tk(label))}</button>`).join('');
el.innerHTML = `<div class="hh-fair rounded-xl border border-ink/10 p-3">
    <div class="flex items-center justify-between gap-2 flex-wrap mb-2">
      <span class="font-head text-base">${escapeHtml(tk('rotation.title'))}</span>
      <span class="flex gap-1">${chips}</span>
    </div>
    ${total || rows.some(r => r.s.missed) ? rowsHtml : '<p class="text-xs text-ink/40 italic">' + escapeHtml(tk('rotation.none')) + '</p>'}
    ${rules ? `<div class="hh-fair-rules">${rules}</div>` : ''}
  </div>`;
el.querySelectorAll('.hh-fair-chip').forEach(b => b.addEventListener('click', () => {
hhFairDays = Number(b.dataset.days) || 30;
renderHouseholdFairness(true);
}));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('rotation');

;
/* js/tasksteps.js */


const TS_MAX = 50;
const TS_PHOTO_EDGE = 1280;
const TS_PHOTO_CHARS = 700000;
let tsSteps = []; 
let tsPhoto = null; 
const tsPhotoCache = new Map(); 
function tsNewId() { return newRecordId().slice(0, 8); }
 
function tsCardHtml(task) {
const steps = Array.isArray(task.steps) ? task.steps : [];
if (!steps.length && !task.photo) return '';
const done = steps.filter(s => s.d).length;
return `<div class="ts-card">${task.photo ? '<button type="button" class="ts-photo" hidden></button>' : ''}
    ${steps.length ? `<div class="ts-list"><div class="ts-count">${done}/${steps.length}</div>${steps.map(s => `<button type="button" class="ts-step${s.d ? ' is-done' : ''}" data-step="${escapeHtml(s.id)}" aria-pressed="${s.d ? 'true' : 'false'}"><i></i><span>${escapeHtml(s.t)}</span></button>`).join('')}</div>` : ''}</div>`;
}

function tsCanPutOff(task) {
return !task.done && !!task.dueDate && task.dueDate <= isoDate(new Date()) && !childLockActive() && !isCurrentUserGuest() && !PINN_TEXTKERN.taskTitle.parseWaste(task.title);
}
function tsWireCard(card, task) {
card.querySelectorAll('.ts-step').forEach(b => b.addEventListener('click', (e) => {
e.stopPropagation();
queueTaskStep(task.id, b.dataset.step, !b.classList.contains('is-done'));
rebuildTaskRecords();
renderTasks();
flushOutbox();
}));
const later = card.querySelector('.ts-later');
if (later) later.addEventListener('click', (e) => { e.stopPropagation(); tsPutOff(task.id); });
const pic = card.querySelector('.ts-photo');
if (pic) tsPhotoOf(task).then(src => {
if (!src) return;
const img = document.createElement('img');
img.src = src;
img.alt = tk('tasks.photo');
pic.replaceChildren(img);
pic.hidden = false;
pic.addEventListener('click', (e) => { e.stopPropagation(); tsShowPhoto(src); });
});
}
function tsPutOff(id) {
const a = taskRecords.find(x => x.id === id);
if (!a) return;
const save = (dueDate) => {
queueTaskSave({ id: a.id, title: a.title, notes: a.notes || '', dueDate, fromTime: a.fromTime || '', toTime: a.toTime || '', remindAt: a.remindAt || '', steps: a.steps || [] }, false);
rebuildTaskRecords();
renderTasks();
flushOutbox().then(() => notifyIfQueuedOffline());
};
save(addDaysToDateStr(isoDate(new Date()), 1));
undoOffer(tk('tasks.putOff', { title: i18nT(a.title) }), () => save(a.dueDate));
}
 
async function tsPhotoOf(task) {
if (task.photo === 'local') {
const op = outboxRead().find(o => o.kind === 'task-photo' && o.id === task.id);
return op ? op.data : '';
}
const key = task.id + '|' + task.photo;
if (!tsPhotoCache.has(key)) {
tsPhotoCache.set(key, apiFetch('/api/pinn/tasks/photo?id=' + encodeURIComponent(task.id), { cache: 'no-store' })
.then(r => (r.ok ? r.json() : null)).then(r => (r && r.data) || Promise.reject(new Error('no photo')))
.catch(() => { tsPhotoCache.delete(key); return ''; }));
}
return tsPhotoCache.get(key);
}
function tsShowPhoto(src) {
const box = document.createElement('div');
box.className = 'ts-full fixed inset-0';
const img = document.createElement('img');
img.src = src;
img.alt = tk('tasks.photo');
const x = document.createElement('button');
x.type = 'button';
x.textContent = '×';
x.setAttribute('aria-label', tk('common.close'));
box.append(img, x);
box.addEventListener('click', () => box.remove());
document.body.append(box);
}

async function tsShrink(file) {
const url = URL.createObjectURL(file);
try {
const img = new Image();
await new Promise((ok, no) => { img.onload = ok; img.onerror = () => no(new Error(tk('srv.photoInvalid'))); img.src = url; });
let edge = TS_PHOTO_EDGE, out = '';
for (let i = 0; i < 5; i++) {
const f = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
const c = document.createElement('canvas');
c.width = Math.max(1, Math.round(img.naturalWidth * f));
c.height = Math.max(1, Math.round(img.naturalHeight * f));
c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
out = c.toDataURL('image/jpeg', 0.78);
if (out.length <= TS_PHOTO_CHARS) break;
edge = Math.round(edge * 0.75);
}
return out;
} finally { URL.revokeObjectURL(url); }
}
 
function tsLoadForm(a) {
tsSteps = ((a && a.steps) || []).map(s => ({ ...s }));
tsPhoto = null;
document.getElementById('taskStepNew').value = '';
tsDrawSteps();
tsDrawPhoto('');
if (a && a.photo) { const id = a.id; tsPhotoOf(a).then(src => { if (editingTaskId === id && tsPhoto === null) tsDrawPhoto(src); }); }
}
function tsDrawSteps() {
const list = document.getElementById('taskStepList');
list.replaceChildren();
tsSteps.forEach((s, i) => {
const row = document.createElement('div');
row.className = 'ts-edit';
const input = document.createElement('input');
Object.assign(input, { type: 'text', value: s.t, maxLength: 200 });
input.setAttribute('aria-label', tk('tasks.steps') + ' ' + (i + 1));
input.addEventListener('input', () => { s.t = input.value; });
const del = document.createElement('button');
del.type = 'button';
del.textContent = '×';
del.setAttribute('aria-label', tk('common.delete'));
del.addEventListener('click', () => { tsSteps.splice(i, 1); tsDrawSteps(); });
row.append(input, del);
list.append(row);
});
}
function tsAddStep() {
const input = document.getElementById('taskStepNew');

const lines = input.value.split(/\n|;/).map(x => x.trim()).filter(Boolean);
if (!lines.length) return;
tsSteps = tsSteps.concat(lines.map(t => ({ id: tsNewId(), t: t.slice(0, 200), d: false }))).slice(0, TS_MAX);
input.value = '';
tsDrawSteps();
}
function tsValue() {
tsAddStep(); 
return tsSteps.map(s => ({ ...s, t: s.t.trim() })).filter(s => s.t);
}
function tsDrawPhoto(src) {
const box = document.getElementById('taskPhotoBox');
box.replaceChildren();
if (src) {
const img = document.createElement('img');
img.src = src;
img.alt = tk('tasks.photo');
box.append(img);
}
document.getElementById('taskPhotoBtn').textContent = '📷 ' + tk('tasks.photo');
document.getElementById('taskPhotoRemove').classList.toggle('hidden', !src);
}

function tsSavePhoto(id) {
if (tsPhoto === null) return;
const had = taskRecords.find(x => x.id === id);
if (tsPhoto || (had && had.photo)) queueTaskPhoto(id, tsPhoto);
tsPhoto = null;
}
document.getElementById('taskStepAdd').addEventListener('click', () => { tsAddStep(); document.getElementById('taskStepNew').focus(); });
document.getElementById('taskStepNew').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); tsAddStep(); } });
document.getElementById('taskPhotoBtn').addEventListener('click', () => document.getElementById('taskPhotoInput').click());
document.getElementById('taskPhotoRemove').addEventListener('click', () => { tsPhoto = ''; tsDrawPhoto(''); });
document.getElementById('taskPhotoInput').addEventListener('change', async (e) => {
const file = e.target.files && e.target.files[0];
e.target.value = '';
if (!file) return;
try { tsPhoto = await tsShrink(file); tsDrawPhoto(tsPhoto); }
catch (err) { document.getElementById('taskFormStatus').textContent = err.message; }
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('tasksteps');

;
/* js/tasks.js */


function renderTasks() {
try { ntRefresh(); } catch (e) {   }
updateAppBadge();
const list = document.getElementById('taskList');
const empty = document.getElementById('emptyTasks');
const count = document.getElementById('taskCount');
list.innerHTML = '';
const taskItems = deriveTasks();

taskItems.forEach(t => {
if (taskDoneOverrides.has(t.id)) t.done = taskDoneOverrides.get(t.id);
});


const visibleItems = doneTaskCleanupDays === 0
? taskItems.filter(t => !t.done || t.pending || pendingTaskToggles.has(t.id))
: taskItems;
const sorted = [...visibleItems].sort((a, b) => {
if (!!a.done !== !!b.done) return a.done ? 1 : -1; 
const ad = a.dueDate ? a.dueDate + 'T' + (a.fromTime || '23:59') : '9999';
const bd = b.dueDate ? b.dueDate + 'T' + (b.fromTime || '23:59') : '9999';
return ad.localeCompare(bd);
}).sort((a, b) => memberFilterSortWeight(a) - memberFilterSortWeight(b));
if (!taskRecordsLoaded) {
count.textContent = '';
empty.textContent = tk('tasks.loading');
empty.classList.remove('hidden');
return;
}

const doneCount = visibleItems.filter(t => t.done).length;
count.textContent = visibleItems.length ? `${doneCount}/${visibleItems.length}` : '';
empty.textContent = tk('tasks.empty');
empty.classList.toggle('hidden', visibleItems.length > 0);
sorted.forEach(task => {
const assignees = assigneesForTask(task);
const barSegments = assignees.length
? assignees.map(m => `<span class="flex-1" style="background:${m.color}"></span>`).join('')
: `<span class="flex-1 bg-ink/15"></span>`;
const notesDisplay = stripAssignedLine(task.description);

const missCount = task.missed || 0;
const displayTitle = i18nT(task.title);

const smartStart = task.done ? [] : smartStartActionsForTask(task);
const smartAuto = task.done ? null : smartAutoForTask(task);

const taskAct = taskActionFor(task);

const taskPlan = shoppingPlanForTask(task.id);
const opensShopping = !taskAct && !!(taskPlan && taskPlan.listIds.some(id => getShoppingList(id)) && isViewAllowed('lists'));
const card = document.createElement('div');
card.className = 'rounded-xl border border-ink/10 bg-white overflow-hidden fade-in flex' + (opensShopping || taskAct ? ' task-card-shopping' : '') + (task.done ? ' opacity-50' : '') + (matchesActiveMemberFilter(task) ? '' : ' opacity-30');
card.innerHTML = `
      <div class="w-1.5 shrink-0 flex flex-col">${barSegments}</div>
      <div class="flex-1 min-w-0 px-3 py-2.5">
        <div class="flex items-start justify-between gap-2">
          <button class="task-toggle-done shrink-0 w-5 h-5 rounded-full border-2 mt-0.5 ${task.done ? 'bg-pine border-pine' : 'border-ink/25'}" data-id="${task.id}" aria-label="${escapeHtml(tk('tasks.markDone'))}"></button>
          <div class="flex-1 min-w-0">
            <div class="font-head text-base truncate ${task.done ? 'line-through' : ''}">${escapeHtml(displayTitle)}</div>
            ${notesDisplay ? `<div class="text-xs text-ink/60 mt-0.5 whitespace-pre-line">${escapeHtml(localizeNotes(notesDisplay))}</div>` : ''}
            ${tsCardHtml(task)}
            ${shoppingPlanBadgeHtml(task)}
            ${smartAuto ? `<div class="text-[11px] text-ink/50 mt-1.5">${escapeHtml(tk('tasks.autoStarts', { icon: smartAuto.device.icon, action: smartAuto.action.label, time: smartAuto.time }))}</div>` : ''}
            ${taskAct ? `<div class="flex flex-wrap gap-1.5 mt-2"><button type="button" class="task-act-btn sh-run">${escapeHtml(taskAct.label)}</button></div>` : ''}
            ${smartStart.length ? `<div class="flex flex-wrap gap-1.5 mt-2">${smartStart.map(x => `<button type="button" class="smart-run-btn sh-run" data-action="${escapeHtml(x.action.id)}">▶ ${escapeHtml(x.device.icon)} ${escapeHtml(x.action.label)}</button>`).join('')}</div>` : ''}
            <div class="text-[11px] text-ink/40 mt-1.5">
              ${assignees.map(m => escapeHtml(memberLabel(m))).join(', ') || escapeHtml(tk('tasks.unassigned'))}
            </div>
            ${task.dueDate ? `<div class="text-[11px] text-ink/50 font-medium">${escapeHtml(tk('tasks.due', { date: task.hasTimeWindow ? fmtDateTime(task.dueDate, null) + ', ' + tk('cal.timeRange', { from: task.fromTime, to: task.toTime }) : fmtDateTime(task.dueDate, null) }))}</div>` : ''}
            ${tsCanPutOff(task) ? `<button type="button" class="ts-later">${escapeHtml(tk('tasks.toTomorrow'))} ›</button>` : ''}
            ${task.remindAt && !task.done ? `<div class="text-[11px] text-ink/45">${escapeHtml(tk('tasks.remindAt', { time: task.remindAt }))}</div>` : ''}
            ${task.pending && outboxBlocked ? `<div class="text-[10px] text-mustard font-medium mt-0.5">${PENDING_MARK}${escapeHtml(tk('tasks.pendingSync'))}</div>` : ''}
          </div>
          <div class="flex items-center gap-2 shrink-0">
            ${(!task.pending && typeof paCanShare === 'function' && paCanShare()) ? `<button class="chat-task text-ink/30 hover:text-pine text-xs" data-id="${task.id}" aria-label="${escapeHtml(tk('chat.discuss'))}" title="${escapeHtml(tk('chat.discuss'))}">💬</button>` : ''}
            <button class="edit-task text-ink/30 hover:text-pine text-xs" data-id="${task.id}">${escapeHtml(tk('common.edit'))}</button>
            <button class="del-task text-ink/30 hover:text-red-500 text-xs" data-id="${task.id}">×</button>
          </div>
        </div>
        ${missCount > 0 ? `<div class="flex justify-end mt-1.5"><span class="px-2.5 py-1 rounded-lg border border-ink/15 text-[11px] text-ink/60">${escapeHtml(tk('tasks.missed', { n: missCount }))}</span></div>` : ''}
      </div>
    `;
if (pendingTaskToggles.has(task.id)) {
card.querySelectorAll('button').forEach(b => { b.disabled = true; });
}
card.querySelector('.task-toggle-done').addEventListener('click', () => toggleTaskDone(task));
card.querySelectorAll('.smart-run-btn').forEach(btn => btn.addEventListener('click', (e) => {
e.stopPropagation();
const hit = smartStart.find(x => x.action.id === btn.dataset.action);
if (hit) runSmartActionForTask(task, hit);
}));
if (taskAct) {
card.addEventListener('click', (e) => {
if (e.target.closest('button') && !e.target.closest('.task-act-btn')) return; 
taskAct.run();
});
}
if (opensShopping) {
card.addEventListener('click', (e) => {
if (e.target.closest('button')) return; 
openShoppingForTask(task.id);
});
}
tsWireCard(card, task); 
card.querySelector('.edit-task').addEventListener('click', () => openEditTaskModal(task));
const chatTaskBtn = card.querySelector('.chat-task');
if (chatTaskBtn) chatTaskBtn.addEventListener('click', () => paShare({ k: 'task', id: task.id, ti: displayTitle }));
card.querySelector('.del-task').addEventListener('click', async () => {
undoBegin(displayTitle);

queueTaskDelete(task.id);
removeShoppingPlan(task.id);
rebuildTaskRecords();
renderTasks();
await flushOutbox();
notifyIfQueuedOffline();
});
list.appendChild(card);
});
}

function buildAssignedNotes(baseNotes, assigneeIds) {
if (!assigneeIds || !assigneeIds.length) return baseNotes;
const all = assigneeIds.includes(TASK_ALL);
const names = all ? null : assigneeIds.map(id => memberLabelRaw(memberById(id))).filter(Boolean);
if (!all && !names.length) return baseNotes;
return (baseNotes ? baseNotes + '\n\n' : '') + buildAssignLine(names);
}


function doneAnimationEnabled() {
return !(pushConfig && pushConfig.settings && pushConfig.settings.animation === false);
}
function allMyTasksDoneUntilNow(checkedTaskId) {
const me = currentMember();
if (!me || !doneAnimationEnabled()) return false;
const now = new Date();
const today = isoDate(now);
const hm = pad2(now.getHours()) + ':' + pad2(now.getMinutes());
const mine = deriveTasks().filter(t => {
if (taskDoneOverrides.has(t.id)) t.done = taskDoneOverrides.get(t.id);
if (!t.dueDate || t.dueDate > today) return false;
if (t.dueDate === today && t.fromTime && t.fromTime > hm) return false;
return assigneesForTask(t).some(m => m.id === me.id);
});
if (!mine.some(t => t.id === checkedTaskId)) return false; 
return mine.length > 0 && mine.every(t => t.done);
}
function showAllTasksDoneCelebration() {
const me = currentMember();
const old = document.getElementById('allDoneCelebrate');
if (old) old.remove();
const box = document.createElement('div');
box.id = 'allDoneCelebrate';
box.className = 'done-celebrate';
box.innerHTML = `<div class="done-celebrate-box">
    <div class="done-celebrate-icon">🎉</div>
    <div class="font-head text-2xl mt-2">${escapeHtml(me ? tk('tasks.allDoneName', { name: me.name }) : tk('tasks.allDone'))}</div>
    <div class="text-sm text-ink/60 mt-1">${escapeHtml(tk('tasks.allDoneSub'))}</div>
  </div>`;
const dismiss = () => {
if (!box.isConnected) return;
box.classList.add('out');
setTimeout(() => box.remove(), 250);
};
box.addEventListener('click', dismiss);
document.body.appendChild(box);
setTimeout(dismiss, 3800);
if (navigator.vibrate) { try { navigator.vibrate([30, 60, 30]); } catch (e) {   } }
kidConfettiRain();
kidPlaySound('win');
}

async function toggleTaskDone(task, opts = {}) {
if (!task.id) return;
const newDone = !task.done;



if (newDone && !opts.plain) {
const act = taskActionFor(task);
if (act) { act.run(); return; }
}


queueTaskDone(task.id, newDone);
rebuildTaskRecords();
renderTasks();
if (typeof paEmit === 'function') paEmit('task.done', paTaskView(taskRecords.find(x => x.id === task.id) || task)); 

const plan = newDone ? shoppingPlanForTask(task.id) : null;
const openPlan = !!(plan && !plan.bookedAt && !isCurrentUserGuest() && plan.listIds.some(id => getShoppingList(id)));

if (newDone && !openPlan && allMyTasksDoneUntilNow(task.id)) showAllTasksDoneCelebration();
if (newDone && window.pinnStreak) pinnStreak.check(); 
if (openPlan) openShoppingPlanDone(task.id, task.title);
if (plan || shoppingPlanForTask(task.id)) paCall('shops.sync', false); 

const smartDone = newDone ? smartDoneActionForTask(task) : null;
if (smartDone) {
await Promise.race([flushOutbox(), new Promise(r => setTimeout(r, 1500))]);
await smartRunDone(task, smartDone);
return;
}
await flushOutbox();
}
function renderTaskAssigneeOptions() {
const wrap = document.getElementById('taskAssigneeList');
wrap.innerHTML = '';
const allRow = document.createElement('label');
allRow.className = 'flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-ink/5 cursor-pointer';
allRow.innerHTML = `<input type="checkbox" class="task-assignee-checkbox" value="${TASK_ALL}" ${pendingTaskAssignees.includes(TASK_ALL) ? 'checked' : ''} /><span class="font-medium">${escapeHtml(tk('tasks.everyone'))}</span>`;
wrap.appendChild(allRow);
members.forEach(m => {
const row = document.createElement('label');
row.className = 'flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-ink/5 cursor-pointer';
row.innerHTML = `
      <input type="checkbox" class="task-assignee-checkbox" value="${m.id}" ${pendingTaskAssignees.includes(m.id) ? 'checked' : ''} />
      <span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${m.color}"></span>
      <span>${escapeHtml(memberLabel(m))}</span>
    `;
wrap.appendChild(row);
});
wrap.querySelectorAll('.task-assignee-checkbox').forEach(cb => {
cb.addEventListener('change', () => {
if (cb.value === TASK_ALL) {
pendingTaskAssignees = cb.checked ? [TASK_ALL] : [];
} else {
pendingTaskAssignees = pendingTaskAssignees.filter(id => id !== TASK_ALL);
if (cb.checked) pendingTaskAssignees.push(cb.value);
else pendingTaskAssignees = pendingTaskAssignees.filter(id => id !== cb.value);
}
renderTaskAssigneeOptions();
});
});
}
function openTaskModal() {
editingTaskId = null;
document.getElementById('taskDoneBtn').classList.add('hidden');
setTaskShoppingMode(false);
document.getElementById('taskModalTitle').textContent = tk('tasks.new');
document.getElementById('saveTask').textContent = tk('common.save');
document.getElementById('taskTitleInput').value = '';
document.getElementById('taskNotesInput').value = '';
document.getElementById('taskDueDate').value = isoDate(new Date());
document.getElementById('taskTimeWindowCheckbox').checked = false;
document.getElementById('taskTimeWindowFields').classList.add('hidden');
document.getElementById('taskFromTime').value = '';
document.getElementById('taskToTime').value = '';
document.getElementById('taskFormStatus').textContent = '';
pendingTaskAssignees = [];
if (childLockActive() && currentMember()) pendingTaskAssignees = [currentMember().id];
renderTaskAssigneeOptions();
taskRemindLoad('taskRemindPicker', 'task', '');
tsLoadForm(null);
quickFieldReset('task');
document.getElementById('saveTask').disabled = false;
document.getElementById('taskModal').classList.remove('hidden');
document.getElementById('taskTitleInput').focus();
armModalSnapshot('taskModal');
}
document.getElementById('openTaskModalBtn').addEventListener('click', () => openTaskModal());
function closeTaskModal() { document.getElementById('taskModal').classList.add('hidden'); }
document.getElementById('cancelTask').addEventListener('click', () => attemptCloseModal('taskModal', closeTaskModal));
wireModalOutsideClick('taskModal', closeTaskModal);
document.getElementById('taskTimeWindowCheckbox').addEventListener('change', (e) => {
document.getElementById('taskTimeWindowFields').classList.toggle('hidden', !e.target.checked);
});

function assigneeIdsFromNotes(notes) {
const a = parseAssignLine(notes);
if (!a.found) return [];
if (a.all) return [TASK_ALL];
return membersOfAssignLine(notes).map(m => m.id);
}
function openEditTaskModal(task) {
const a = task ? taskRecords.find(x => x.id === task.id) : null;
if (!a) {
alert(tk('tasks.gone'));
return;
}
editingTaskId = a.id;
document.getElementById('taskDoneBtn').classList.toggle('hidden', !!a.done);
document.getElementById('taskModalTitle').textContent = tk('tasks.edit');
document.getElementById('saveTask').textContent = tk('common.saveChanges');
document.getElementById('taskTitleInput').value = a.title;
document.getElementById('taskNotesInput').value = stripAssignedLine(a.notes);
document.getElementById('taskDueDate').value = a.dueDate || isoDate(new Date());
const hasTimeWindow = !!(a.fromTime && a.toTime);
document.getElementById('taskTimeWindowCheckbox').checked = hasTimeWindow;
document.getElementById('taskTimeWindowFields').classList.toggle('hidden', !hasTimeWindow);
document.getElementById('taskFromTime').value = hasTimeWindow ? a.fromTime : '';
document.getElementById('taskToTime').value = hasTimeWindow ? a.toTime : '';
document.getElementById('taskFormStatus').textContent = '';
pendingTaskAssignees = assigneeIdsFromNotes(a.notes);
renderTaskAssigneeOptions();
taskRemindLoad('taskRemindPicker', 'task', a.remindAt || '');
tsLoadForm(a);
quickFieldReset('');

const plan = shoppingPlanForTask(a.id);
setTaskShoppingMode(!!plan, plan ? plan.listIds.filter(id => getShoppingList(id)) : []);
taskTitleAuto = false;
document.getElementById('saveTask').disabled = false;
document.getElementById('taskModal').classList.remove('hidden');
armModalSnapshot('taskModal');
}
document.getElementById('taskDoneBtn').addEventListener('click', async () => {
const t = taskRecords.find(x => x.id === editingTaskId);
if (!t || t.done) return;
closeTaskModal();
await toggleTaskDone(t);
});
document.getElementById('saveTask').addEventListener('click', async () => {
const title = document.getElementById('taskTitleInput').value.trim();
if (!title) return;

if (childLockActive() && currentMember() && !pendingTaskAssignees.includes(TASK_ALL) && !pendingTaskAssignees.includes(currentMember().id)) {
pendingTaskAssignees = [...pendingTaskAssignees, currentMember().id];
}
const notes = buildAssignedNotes(document.getElementById('taskNotesInput').value.trim(), pendingTaskAssignees);
const dueDate = document.getElementById('taskDueDate').value;
const hasTimeWindow = document.getElementById('taskTimeWindowCheckbox').checked;
const fromTime = document.getElementById('taskFromTime').value;
const toTime = document.getElementById('taskToTime').value;
const statusEl = document.getElementById('taskFormStatus');
if (!dueDate) { statusEl.textContent = tk('tasks.needDue'); return; }
if (hasTimeWindow && (!fromTime || !toTime)) { statusEl.textContent = tk('tasks.needWindow'); return; }
const shoppingMode = taskShoppingMode;
const planListIds = pendingTaskShoppingLists.filter(id => getShoppingList(id));
if (shoppingMode && !planListIds.length) { statusEl.textContent = tk('tasks.needList'); return; }


const isNew = !editingTaskId;
const payload = {
id: editingTaskId || newRecordId(),
title,
notes,
dueDate,
fromTime: hasTimeWindow ? fromTime : '',
toTime: hasTimeWindow ? toTime : '',
remindAt: taskRemindValue('task'),
steps: tsValue(),
};
queueTaskSave(payload, isNew);
tsSavePhoto(payload.id);
statusEl.textContent = '';
document.getElementById('taskModal').classList.add('hidden');
taskRecordsLoaded = true;
if (shoppingMode) saveShoppingPlan(payload.id, planListIds);
setTaskShoppingMode(false);
rebuildTaskRecords();
renderTasks();
if (typeof paEmit === 'function') paEmit('task.saved', paTaskView(taskRecords.find(x => x.id === payload.id) || payload)); 
if (shoppingMode && isNew) finShowToast(tk('tasks.shoppingPlanned'));
await flushOutbox();
notifyIfQueuedOffline();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('tasks');

;
/* js/smarthome.js */






const SMART_DEVICE_TYPES = [
{ id: 'vacuum', key: 'smart.type.vacuum', de: 'Saugroboter', icon: '🤖', actions: [{ key: 'smart.action.vacuum', mode: 'vac' }, { key: 'smart.action.mop', mode: 'mop' }, { key: 'smart.action.vacuumMop', mode: 'vacmop' }] },
{ id: 'mower', key: 'smart.type.mower', de: 'M\u00e4hroboter', icon: '\ud83c\udf31', actions: [{ key: 'smart.action.mow', mower: 'lawn_mower.start_mowing' }, { key: 'smart.action.dock', mower: 'lawn_mower.dock' }] },
{ id: 'watering', key: 'smart.type.watering', de: 'Bew\u00e4sserung', icon: '\ud83d\udca6', actions: [{ key: 'smart.action.water' }] },
{ id: 'feeder', key: 'smart.type.feeder', de: 'Futterautomat', icon: '🍽️', actions: [{ key: 'smart.action.feed' }] },
{ id: 'light', key: 'smart.type.light', de: 'Licht / LED', icon: '💡', actions: [{ key: 'smart.action.remind' }, { key: 'smart.action.off' }] },
{ id: 'plug', key: 'smart.type.plug', de: 'Steckdose', icon: '🔌', actions: [{ key: 'smart.action.on' }, { key: 'smart.action.off' }] },
{ id: 'speaker', key: 'smart.type.speaker', de: 'Lautsprecher', icon: '🔊', actions: [{ key: 'smart.action.announce' }] },
{ id: 'other', key: 'smart.type.other', de: 'Sonstiges', icon: '⚙️', actions: [{ key: 'smart.action.start' }] },
];
SMART_DEVICE_TYPES.forEach(t => Object.defineProperty(t, 'label', { get() { return tk(this.key); } }));
const SMART_ICONS = ['🤖', '🧽', '🌱', '💦', '💡', '🌈', '🔌', '🔊', '🌀', '🪟', '🧺', '🍽️', '🌡️', '⚙️'];
const SMART_SYSTEMS = [
{ id: 'shortcut', get label() { return tk('settings.smartHome.apple'); }, short: 'Apple' },
{ id: 'ha', label: 'Home Assistant', short: 'Home Assistant' },
];

const HA_DOMAIN_KEYS = {
script: 'smart.domain.script', scene: 'smart.domain.scene', automation: 'smart.domain.automation', button: 'smart.domain.button',
input_button: 'smart.domain.inputButton', vacuum: 'smart.domain.vacuum', lawn_mower: 'smart.domain.lawnMower', light: 'smart.domain.light',
switch: 'smart.domain.switch', fan: 'smart.domain.fan', input_boolean: 'smart.domain.inputBoolean', cover: 'smart.domain.cover',
media_player: 'smart.domain.mediaPlayer', climate: 'smart.domain.climate', siren: 'smart.domain.siren', lock: 'smart.domain.lock',
valve: 'smart.domain.valve', humidifier: 'smart.domain.humidifier', select: 'smart.domain.select', sensor: 'smart.domain.sensor',
binary_sensor: 'smart.domain.binarySensor',
};
function haDomainLabel(domain) { return HA_DOMAIN_KEYS[domain] ? tk(HA_DOMAIN_KEYS[domain]) : domain; }
const HA_SERVICES = {
script: ['turn_on'], scene: ['turn_on'], automation: ['trigger', 'turn_on', 'turn_off'], button: ['press'], input_button: ['press'],
vacuum: ['start', 'return_to_base', 'pause', 'stop'], lawn_mower: ['start_mowing', 'dock', 'pause'],
light: ['turn_on', 'turn_off', 'toggle'], switch: ['turn_on', 'turn_off', 'toggle'], fan: ['turn_on', 'turn_off', 'toggle'],
input_boolean: ['turn_on', 'turn_off', 'toggle'], cover: ['open_cover', 'close_cover', 'stop_cover'],
media_player: ['media_play', 'media_pause', 'turn_on', 'turn_off'], climate: ['turn_on', 'turn_off'],
siren: ['turn_on', 'turn_off'], lock: ['lock', 'unlock'], valve: ['open_valve', 'close_valve'], humidifier: ['turn_on', 'turn_off'],
};

const HA_SERVICE_KEYS = {
turn_on: 'smart.service.turnOn', turn_off: 'smart.service.turnOff', toggle: 'smart.service.toggle', trigger: 'smart.service.trigger',
press: 'smart.service.press', start: 'smart.action.start', return_to_base: 'smart.action.dock', pause: 'smart.service.pause',
stop: 'smart.service.stop', start_mowing: 'smart.action.mow', dock: 'smart.action.dock', open_cover: 'smart.service.open',
close_cover: 'smart.service.close', stop_cover: 'smart.service.stop', media_play: 'smart.service.play', media_pause: 'smart.service.pause',
lock: 'smart.service.lock', unlock: 'smart.service.unlock', open_valve: 'smart.service.open', close_valve: 'smart.service.close',
};
const HA_ACTION_DOMAINS = Object.keys(HA_SERVICES);
const HA_STATUS_DOMAINS = ['vacuum', 'lawn_mower', 'media_player', 'switch', 'light', 'fan', 'climate', 'cover', 'humidifier', 'valve', 'input_boolean', 'sensor', 'binary_sensor'];

const SMART_VAC_MODES = [
{ id: 'vac', get label() { return '🌀 ' + tk('smart.action.vacuum'); } },
{ id: 'vacmop', get label() { return '🌀💧 ' + tk('smart.action.vacuumMop'); } },
{ id: 'mop', get label() { return '💧 ' + tk('smart.action.mop'); } },
];

const SMART_VAC_KEYS = {
off: 'smart.action.off', quiet: 'smart.vac.quiet', silent: 'smart.vac.quiet', gentle: 'smart.vac.gentle', balanced: 'smart.vac.balanced',
standard: 'smart.vac.standard', medium: 'smart.vac.medium', moderate: 'smart.vac.medium', strong: 'smart.vac.strong', low: 'smart.vac.low',
mild: 'smart.vac.low', high: 'smart.vac.high', intense: 'smart.vac.intense', extreme: 'smart.vac.extreme', custom: 'smart.vac.custom',
custom_water_flow: 'smart.vac.customWater', deep: 'smart.vac.deep', fast: 'smart.vac.fast',
};
const SMART_VAC_NAMES = { turbo: 'Turbo', max: 'Max', max_plus: 'Max+', smart_mode: 'SmartPlan' };
function smartVacLabel(o) {
if (o === 'deep_plus') return tk('smart.vac.deep') + '+';
return SMART_VAC_KEYS[o] ? tk(SMART_VAC_KEYS[o]) : (SMART_VAC_NAMES[o] || String(o).replace(/_/g, ' '));
}
function smartVacModeOf(label) {
const l = String(label || '').toLowerCase();
const vac = /saug|vacuum|aspir/.test(l), mop = /wisch|mop|serpill|fregar|friega/.test(l);
if (vac && mop) return 'vacmop';
if (mop) return 'mop';
if (vac) return 'vac';
return 'vacmop';
}
function smartNormRoom(v) {
return String(v || '').toLowerCase().replace(/\u00e4/g, 'ae').replace(/\u00f6/g, 'oe').replace(/\u00fc/g, 'ue').replace(/\u00df/g, 'ss').replace(/[^a-z0-9]/g, '');
}

function smartMatchVacRoom(list, name) {
const n = smartNormRoom(name);
if (!n) return [];
let hit = list.filter(r => smartNormRoom(r.name) === n);
if (!hit.length) hit = list.filter(r => { const x = smartNormRoom(r.name); return x && (x.includes(n) || n.includes(x)); });
return hit;
}
function haServiceLabel(domain, svc) {
if ((domain === 'script' || domain === 'scene') && svc === 'turn_on') return tk('smart.service.run');
return HA_SERVICE_KEYS[svc] ? tk(HA_SERVICE_KEYS[svc]) : svc;
}

function smartMinutes(v) { const m = parseInt(v, 10); return m > 0 && m <= 600 ? m : 0; }
function smartNewId(prefix) { return prefix + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function smartSystem(device) { return device && device.system === 'ha' ? 'ha' : 'shortcut'; }


function normalizeSmartHa(h) {
if (!h || typeof h !== 'object') h = {};
const roomMap = {};
if (h.roomMap && typeof h.roomMap === 'object') Object.keys(h.roomMap).slice(0, 60).forEach(k => { if (parseInt(k, 10) > 0) roomMap[String(parseInt(k, 10))] = String(h.roomMap[k]).slice(0, 60); });
return {
entity: String(h.entity || ''), service: String(h.service || ''),
data: h.data && typeof h.data === 'object' && !Array.isArray(h.data) ? h.data : {},
dataText: String(h.dataText || ''), color: /^#[0-9a-f]{6}$/i.test(h.color || '') ? h.color : '',
brightness: smartMinutes(h.brightness) > 100 ? 100 : smartMinutes(h.brightness),
kind: h.kind === 'segments' ? 'segments' : '',
mode: ['vac', 'vacmop', 'mop'].includes(h.mode) ? h.mode : 'vacmop',
rooms: Array.isArray(h.rooms) ? h.rooms.map(n => parseInt(n, 10)).filter(n => n > 0).slice(0, 30) : 'task',
roomMap,
fan: String(h.fan || '').slice(0, 40), water: String(h.water || '').slice(0, 40), mopMode: String(h.mopMode || '').slice(0, 40),
waterEntity: String(h.waterEntity || ''), mopModeEntity: String(h.mopModeEntity || ''),
repeat: Math.min(3, Math.max(1, parseInt(h.repeat, 10) || 1)),
offAfter: !!h.offAfter, 
};
}

function smartOffServiceFor(svc) {
if (svc === 'valve.open_valve') return 'valve.close_valve';
const m = /^(switch|light|fan|input_boolean|humidifier|siren)\.turn_on$/.exec(String(svc || ''));
return m ? m[1] + '.turn_off' : '';
}

function smartMowerService(label) { return /station|dock|basis|base|parken|park|zur[\u00fcu]ck/i.test(String(label || '')) ? 'lawn_mower.dock' : 'lawn_mower.start_mowing'; }

function smartTypeId(type) {
const id = window.PINN_VOCAB ? PINN_VOCAB.value('smartType', type) : type;
return SMART_DEVICE_TYPES.some(t => t.id === id) ? id : 'other';
}
function normalizeSmartDevices(list) {
if (!Array.isArray(list)) return [];
return list.filter(d => d && d.id && d.name).map(d => ({
id: String(d.id),
name: String(d.name),
icon: d.icon || '⚙️',
type: smartTypeId(d.type),
system: d.system === 'ha' ? 'ha' : 'shortcut',
statusEntity: String(d.statusEntity || ''),
actions: (Array.isArray(d.actions) ? d.actions : []).filter(a => a && a.id && a.label)
.map(a => ({ id: String(a.id), label: String(a.label), shortcut: String(a.shortcut || ''), minutes: smartMinutes(a.minutes), ha: normalizeSmartHa(a.ha) })),
}));
}
function smartAllActions() {
const out = [];
smartDevices.forEach(device => (device.actions || []).forEach(action => out.push({ device, action })));
return out;
}
function smartActionById(id) {
if (!id) return null;
return smartAllActions().find(x => x.action.id === id) || null;
}

function smartHitReady(hit) {
if (!hit) return false;
if (smartSystem(hit.device) === 'ha') return !!(hit.action.ha && hit.action.ha.entity && hit.action.ha.service);
return !!hit.action.shortcut;
}


function householdRuleForTask(task) {
const title = String((task && task.title) || '').trim();
if (!title) return null;
const T = PINN_TEXTKERN.taskTitle;
for (const s of roomSchedules) {
const room = rooms.find(r => r.id === s.roomId);
const cat = cleaningCategoryById(s.category);
if (T.cleaningBoth(cat ? cat.label : '', room ? room.name : '').includes(title)) return { rule: s, room };
}
for (const b of trashBins) {
const room = rooms.find(r => r.id === b.roomId);
if (T.wasteBoth('🗑️', '', room ? room.name : '').includes(title)) return { rule: b, room };
}
return null;
}
function smartStartActionsForTask(task) {
if (!smartDevices.length) return [];
const hit = householdRuleForTask(task);
if (!hit || !hit.rule.smart || !Array.isArray(hit.rule.smart.start)) return [];
return hit.rule.smart.start.map(smartActionById).filter(Boolean);
}
function smartDoneActionForTask(task) {
if (!smartDevices.length) return null;
const hit = householdRuleForTask(task);
return hit && hit.rule.smart ? smartActionById(hit.rule.smart.done) : null;
}

function smartAutoForTask(task) {
if (!smartDevices.length) return null;
const hit = householdRuleForTask(task);
const auto = hit && hit.rule.smart && hit.rule.smart.auto;
if (!auto || !auto.time) return null;
const a = smartActionById(auto.action);
return a ? { ...a, time: auto.time, tickOff: !!(auto.tickOff || auto.abhaken) } : null;
}
function smartInputForTask(task) {
const hit = householdRuleForTask(task);
return hit && hit.room ? hit.room.name : '';
}
 
function showSmartBar({ title, text, yesLabel, onYes, ms }) {
const old = document.getElementById('smartDonePrompt');
if (old) old.remove();
const box = document.createElement('div');
box.id = 'smartDonePrompt';
box.setAttribute('role', onYes ? 'dialog' : 'status');
box.innerHTML = `<div class="text-sm font-medium">${escapeHtml(title)}</div>
    ${text ? `<div class="text-xs mt-0.5" style="opacity:.75">${escapeHtml(text)}</div>` : ''}
    <div class="sdp-btns"><button type="button" class="sdp-no">${onYes ? escapeHtml(tk('smart.later')) : 'OK'}</button>${onYes ? `<button type="button" class="sdp-yes">${escapeHtml(yesLabel || 'OK')}</button>` : ''}</div>`;
let timer = null;
const close = () => {
clearTimeout(timer);
box.classList.remove('show');
setTimeout(() => box.remove(), 220);
};
box.querySelector('.sdp-no').addEventListener('click', close);
if (onYes) box.querySelector('.sdp-yes').addEventListener('click', () => { close(); onYes(); });
document.body.appendChild(box);
requestAnimationFrame(() => box.classList.add('show'));
timer = setTimeout(close, ms || 25000);
}
function showSmartDonePrompt(run) {
const task = deriveTasks().find(t => t.id === run.taskId);
if (!task || task.done || taskDoneOverrides.get(task.id) === true) return;
showSmartBar({
title: run.icon + ' ' + tk('smart.started', { action: run.label }),
text: tk('smart.checkOffNow', { title: task.title }),
yesLabel: tk('smart.checkOffBtn'),
onYes: () => {
const current = deriveTasks().find(t => t.id === run.taskId);
if (current && !current.done) toggleTaskDone(current, { plain: true });
},
});
}
 
function smartShortcutsAvailable() {
const ua = navigator.userAgent || '';
if (/Android|Windows|CrOS/i.test(ua)) return false;
return /iPhone|iPad|iPod|Macintosh|Mac OS X/i.test(ua);
}

function smartCanRun(hit, quiet) {
if (!hit) return false;
if (!smartHitReady(hit)) {
if (!quiet) alert(tk('smart.notReady', { action: hit.action.label, reason: smartSystem(hit.device) === 'ha' ? tk('smart.missingEntity') : tk('smart.missingShortcut') }));
return false;
}
if (smartSystem(hit.device) === 'shortcut' && !smartShortcutsAvailable()) {
if (!quiet) alert(tk('smart.appleOnlyHint'));
return false;
}
return true;
}


async function smartReportRun(taskId, kind, actionId) {
if (!taskId || String(taskId).startsWith('tmp')) return;
const req = apiFetch('/api/pinn/smart/reported', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, keepalive: true,
body: JSON.stringify({ taskId, kind: kind, actionId: actionId || '' }),
}).catch(() => null);
await Promise.race([req, new Promise(r => setTimeout(r, 700))]);
}
function runSmartShortcut(action, inputText) {
if (!action || !action.shortcut) return false;
let url = 'shortcuts://run-shortcut?name=' + encodeURIComponent(action.shortcut);
if (inputText) url += '&input=text&text=' + encodeURIComponent(inputText);
window.location.href = url;
return true;
}
 
async function smartHaRun(taskId, hit, kind) {
const res = await apiFetch('/api/pinn/smart/ha/execute', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ taskId: taskId && !String(taskId).startsWith('tmp') ? taskId : '', actionId: hit.action.id, kind: kind }),
});
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('smart.serverNoAnswer'));
return body;
}

let smartPendingRun = null; 
async function runSmartActionForTask(task, hit) {
if (!smartCanRun(hit, false)) return;
if (smartSystem(hit.device) === 'ha') {
try {
const r = await smartHaRun(task.id, hit, 'start');
if (r.queued) {
showSmartBar({
title: hit.device.icon + ' ' + tk('smart.queued', { action: hit.action.label }),
text: tk('smart.busyQueued', { device: hit.device.name, busyWith: r.busyWith ? ' (' + r.busyWith + ')' : '', earliest: r.from ? tk('smart.earliest', { time: r.from }) : '' }),
ms: 8000,
});
} else {
showSmartDonePrompt({ taskId: task.id, label: hit.action.label, icon: hit.device.icon });
}
} catch (err) {
alert('Home Assistant: ' + err.message);
}
return;
}


await smartReportRun(task.id, 'start', hit.action.id);
if (!runSmartShortcut(hit.action, smartInputForTask(task))) return;
const run = { taskId: task.id, label: hit.action.label, icon: hit.device.icon, at: Date.now(), hidden: false };
smartPendingRun = run;
setTimeout(() => {
if (smartPendingRun === run && !run.hidden && document.visibilityState === 'visible') {
smartPendingRun = null;
showSmartDonePrompt(run);
}
}, 4000);
}
document.addEventListener('visibilitychange', () => {
const run = smartPendingRun;
if (!run) return;
if (document.visibilityState === 'hidden') { run.hidden = true; return; }
if (!run.hidden) return;
smartPendingRun = null;
if (Date.now() - run.at > 30 * 60 * 1000) return;
setTimeout(() => showSmartDonePrompt(run), 400);
});


async function smartRunDone(task, hit) {
if (!smartCanRun(hit, true)) return;
if (smartSystem(hit.device) === 'ha') {
try { await smartHaRun(task.id, hit, 'done'); } catch (err) { console.warn('[Smarthome] Beim Abhaken:', err.message); }
return;
}
await smartReportRun(task.id, 'done', hit.action.id);
runSmartShortcut(hit.action, smartInputForTask(task));
}
 
let pendingSmartStart = [];
let pendingSmartDone = '';
let pendingSmartAuto = { action: '', time: '10:00', tickOff: false };
let smartPickerContainerId = '';
function smartPickerLoad(smart, containerId) {
if (!smartStatus && smartDevices.length) loadSmartStatus().then(() => renderSmartLinkPicker());
pendingSmartStart = smart && Array.isArray(smart.start) ? smart.start.filter(id => smartActionById(id)) : [];
pendingSmartDone = smart && smartActionById(smart.done) ? smart.done : '';
const auto = smart && smart.auto ? smart.auto : null;

const defTime = containerId === 'trashBinSmartPicker' ? '18:00' : '10:00';
pendingSmartAuto = {
action: auto && smartActionById(auto.action) ? auto.action : '',
time: auto && /^\d{2}:\d{2}$/.test(auto.time || '') ? auto.time : defTime,
tickOff: !!(auto && (auto.tickOff || auto.abhaken)),
};
smartPickerContainerId = containerId;
renderSmartLinkPicker();
}
function smartPickerValue() {
const autoOk = !!smartActionById(pendingSmartAuto.action);
return {
start: pendingSmartStart.filter(id => smartActionById(id)),
done: smartActionById(pendingSmartDone) ? pendingSmartDone : '',
auto: autoOk ? { action: pendingSmartAuto.action, time: pendingSmartAuto.time || '10:00', tickOff: !!pendingSmartAuto.tickOff } : null,
};
}
function renderSmartLinkPicker() {
const wrap = smartPickerContainerId ? document.getElementById(smartPickerContainerId) : null;
if (!wrap) return;
const all = smartAllActions();
if (!all.length) {
wrap.innerHTML = `<p class="text-[11px] text-ink/40">${escapeHtml(tk('smart.noDevicesSetUp'))} <button type="button" class="smart-open-setup text-pine underline">${escapeHtml(tk('smart.setUp'))}</button></p>`;
wrap.querySelector('.smart-open-setup').addEventListener('click', () => openSmartHomeModal('devices'));
return;
}
const multi = smartDevices.length > 1;
const chips = all.map(hit => {
const on = pendingSmartStart.includes(hit.action.id);
return `<button type="button" class="sh-chip${on ? ' active' : ''}" data-id="${escapeHtml(hit.action.id)}" aria-pressed="${on}">${escapeHtml(hit.device.icon)} ${escapeHtml(hit.action.label)}${multi ? ` <span style="opacity:.6">(${escapeHtml(hit.device.name)})</span>` : ''}${smartHitReady(hit) ? '' : ' <span class="sh-missing">!</span>'}</button>`;
}).join('');
const options = `<option value="">${escapeHtml(tk('smart.nothing'))}</option>` + all.map(({ device, action }) =>
`<option value="${escapeHtml(action.id)}">${escapeHtml(device.icon + ' ' + device.name + ': ' + action.label)}</option>`).join('');
const autoHit = smartActionById(pendingSmartAuto.action);
let autoHint = '';
if (autoHit) {
if (smartSystem(autoHit.device) === 'ha') {
autoHint = escapeHtml(tk('smart.autoHintHa', { extra: '' })) + (smartStatus && smartStatus.ha && !smartStatus.ha.connected ? ` <span class="sh-missing">${escapeHtml(tk('smart.haNotConnected'))}</span>` : '');
} else {
autoHint = escapeHtml(tk('smart.autoHintApple', { extra: '' })) + (smartStatus && !smartStatus.active ? ` <span class="sh-missing">${escapeHtml(tk('smart.appleAutoNotSet'))}</span>` : '');
}
autoHint += ' ' + escapeHtml(tk('smart.autoHintQueue'));
}
wrap.innerHTML = `
    <p class="text-[11px] text-ink/50 mb-1.5">${escapeHtml(tk('smart.startButtons'))}</p>
    <div class="flex gap-1.5 flex-wrap mb-3">${chips}</div>
    <label class="block text-[11px] text-ink/50 mb-1">${escapeHtml(tk('smart.onCheckOff'))}</label>
    <select class="smart-done-select w-full rounded-lg border border-ink/15 px-3 py-2 text-sm bg-white mb-3">${options}</select>
    <label class="block text-[11px] text-ink/50 mb-1">${escapeHtml(tk('smart.autoStart'))}</label>
    <div class="flex items-center gap-2">
      <select class="smart-auto-select flex-1 min-w-0 rounded-lg border border-ink/15 px-3 py-2 text-sm bg-white">${options}</select>
      <input type="time" class="smart-auto-time ${autoHit ? '' : 'hidden'} w-28 shrink-0 rounded-lg border border-ink/15 px-2 py-2 text-base" aria-label="${escapeHtml(tk('smart.time'))}" />
    </div>
    <label class="smart-auto-done ${autoHit ? 'flex' : 'hidden'} items-center gap-2 text-xs text-ink/60 mt-2 cursor-pointer">
      <input type="checkbox" class="w-4 h-4" ${pendingSmartAuto.tickOff ? 'checked' : ''} /> ${escapeHtml(tk('smart.autoCheckOff'))}
    </label>
    ${autoHint ? `<p class="text-[11px] text-ink/40 mt-1.5">${autoHint}</p>` : ''}
    ${all.some(x => !smartHitReady(x)) ? `<p class="text-[11px] sh-missing mt-1.5">${escapeHtml(tk('smart.missingLegend'))}</p>` : ''}`;
const sel = wrap.querySelector('.smart-done-select');
sel.value = pendingSmartDone;
sel.addEventListener('change', () => { pendingSmartDone = sel.value; });
const autoSel = wrap.querySelector('.smart-auto-select');
const autoTime = wrap.querySelector('.smart-auto-time');
autoSel.value = pendingSmartAuto.action;
autoTime.value = pendingSmartAuto.time;
autoSel.addEventListener('change', () => { pendingSmartAuto.action = autoSel.value; renderSmartLinkPicker(); });
autoTime.addEventListener('change', () => { if (autoTime.value) pendingSmartAuto.time = autoTime.value; });
wrap.querySelector('.smart-auto-done input').addEventListener('change', (e) => { pendingSmartAuto.tickOff = e.target.checked; });
wrap.querySelectorAll('.sh-chip').forEach(chip => chip.addEventListener('click', () => {
const id = chip.dataset.id;
pendingSmartStart = pendingSmartStart.includes(id) ? pendingSmartStart.filter(x => x !== id) : [...pendingSmartStart, id];
renderSmartLinkPicker();
}));
}

function refreshOpenSmartPicker() {
const open = ['roomScheduleModal', 'trashBinModal'].some(id => !document.getElementById(id).classList.contains('hidden'));
if (!open) return;
pendingSmartStart = pendingSmartStart.filter(id => smartActionById(id));
if (!smartActionById(pendingSmartDone)) pendingSmartDone = '';
if (!smartActionById(pendingSmartAuto.action)) pendingSmartAuto.action = '';
renderSmartLinkPicker();
}

function stripSmartRefs() {
try { paCall('house.smartStrip'); } catch (e) {   } 
[...roomSchedules, ...trashBins].forEach(r => {
if (!r.smart) return;
const auto = r.smart.auto && smartActionById(r.smart.auto.action) ? r.smart.auto : null;
r.smart = {
start: (r.smart.start || []).filter(id => smartActionById(id)),
done: smartActionById(r.smart.done) ? r.smart.done : '',
auto,
};
});
}
 
let smartStatus = null;
async function loadSmartStatus() {
try {
const res = await apiFetch('/api/pinn/smart/status');
smartStatus = res.ok ? await res.json() : { active: false, ha: { connected: false }, error: tk('smart.noAnswer') };
} catch (e) {
smartStatus = { active: false, ha: { connected: false }, offline: true };
}
try { paCall('house.smartPlants', smartStatus); } catch (e) {   } 
return smartStatus;
}

function smartErrorText(text) {
const t = String(text || '');
if (typeof serverMessageText !== 'function') return t;
return t.split('\n').map(x => serverMessageText(x)).join(' · ');
}
function smartServerProblemHtml(st) {
if (!st || !(st.offline || st.error)) return '';
return `<p class="text-xs text-ink/50 mb-3">${st.error ? tk('smart.serverProblemErr', { error: escapeHtml(st.error) }) : tk('smart.serverProblem')}</p>`;
}
function smartBusyHtml(st) {
if (!st) return '';
const rows = Object.entries(st.busy || {}).map(([id, b]) => {
const d = smartDevices.find(x => x.id === id);
if (!d || !b) return '';
const until = b.until > Date.now() ? tk('smart.busyUntil', { time: new Date(b.until).toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }) }) : (b.status ? tk('smart.busyStatus') : '');
return `<p class="text-[11px] text-ink/60 mb-1">${escapeHtml(tk('smart.busy', { icon: d.icon, device: d.name, until, extra: b.action ? ' (' + b.action + ')' : '' }))}</p>`;
}).join('');
const waiting = (st.waiting || []).map(w => `<p class="text-[11px] text-ink/50 mb-1">${escapeHtml(tk('smart.waiting', { action: w.action }))}${w.task ? ' – ' + escapeHtml(w.task) : ''}</p>`).join('');
return rows || waiting ? `<div class="mb-3">${rows}${waiting}</div>` : '';
}
 
let smartHomeTab = 'devices';
function setSmartHomeTab(tab) {
smartHomeTab = ['devices', 'apple', 'ha'].includes(tab) ? tab : 'devices';
document.querySelectorAll('#smartHomeTabs [data-tab]').forEach(b => b.classList.toggle('active', b.dataset.tab === smartHomeTab));
['devices', 'apple', 'ha'].forEach(t => document.getElementById('smartPanel_' + t).classList.toggle('hidden', t !== smartHomeTab));
renderSmartHomePanels();
}
function renderSmartHomePanels() {
if (smartHomeTab === 'devices') renderSmartDeviceList();
if (smartHomeTab === 'apple') renderSmartAutoSection();
if (smartHomeTab === 'ha') renderSmartHaSection();
}
document.querySelectorAll('#smartHomeTabs [data-tab]').forEach(b => b.addEventListener('click', () => setSmartHomeTab(b.dataset.tab)));
 
function renderSmartDeviceList() {
const list = document.getElementById('smartDeviceList');
if (!smartDevices.length) {
list.innerHTML = `<p class="text-xs text-ink/40 italic">${escapeHtml(tk('smart.noDevices'))}</p>`;
} else {
list.innerHTML = smartDevices.map(d => {
const missing = d.actions.filter(a => !smartHitReady({ device: d, action: a })).length;
const usage = [...roomSchedules, ...trashBins].filter(r => r.smart && ((r.smart.start || []).some(id => d.actions.some(a => a.id === id)) || d.actions.some(a => a.id === r.smart.done || (r.smart.auto && a.id === r.smart.auto.action)))).length;
const sys = SMART_SYSTEMS.find(x => x.id === smartSystem(d));
return `<button type="button" class="smart-device-row flex items-center gap-3 w-full text-left px-3 py-2.5 rounded-xl border border-ink/10 hover:border-pine transition" data-id="${escapeHtml(d.id)}">
        <span class="text-2xl shrink-0">${escapeHtml(d.icon)}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(d.name)} <span class="text-[10px] font-normal text-ink/40">· ${escapeHtml(sys.short)}</span></span>
          <span class="block text-[11px] text-ink/50 truncate">${d.actions.length ? d.actions.map(a => escapeHtml(a.label) + (a.minutes ? ' (' + escapeHtml(tk('smart.minutes', { n: a.minutes })) + ')' : '')).join(', ') : escapeHtml(tk('smart.noActions'))}</span>
          <span class="block text-[11px] ${missing ? 'sh-missing' : 'text-ink/40'}">${escapeHtml(missing ? tk('smart.notReadyN', { n: missing }) : (usage ? tk('smart.linkedInRules', { n: usage }) : tk('smart.notLinked')))}</span>
        </span>
        <span class="text-ink/30 shrink-0">›</span>
      </button>`;
}).join('');
list.querySelectorAll('.smart-device-row').forEach(btn => btn.addEventListener('click', () => openSmartDeviceModal(btn.dataset.id)));
}
}
 
function smartAutoUrl() {
return smartStatus && smartStatus.token ? location.origin + '/api/pinn/smart/automatic?token=' + smartStatus.token : '';
}

function smartRuleOrder(r) {
const idx = rooms.findIndex(x => x.id === r.roomId);
return (idx < 0 ? 999 : idx) * 1000;
}
function smartHmToMin(hm) { const [h, m] = String(hm).split(':').map(Number); return h * 60 + m; }
function smartMinToHm(min) { return pad2(Math.floor(min / 60) % 24) + ':' + pad2(min % 60); }



function smartAutoTimes() {
const times = new Set();
const byDevice = new Map();
[...roomSchedules, ...trashBins].forEach(r => {
const auto = r.smart && r.smart.auto;
const hit = auto && auto.time ? smartActionById(auto.action) : null;
if (!hit || smartSystem(hit.device) !== 'shortcut') return;
times.add(auto.time);
if (!byDevice.has(hit.device.id)) byDevice.set(hit.device.id, []);
byDevice.get(hit.device.id).push({ start: smartHmToMin(auto.time), min: smartMinutes(hit.action.minutes), order: smartRuleOrder(r) });
});
byDevice.forEach(list => {
list.sort((a, b) => a.start - b.start || a.order - b.order);
const n = Math.min(list.length, 10);
for (let mask = 1; mask < (1 << n); mask++) {
let free = 0;
for (let i = 0; i < n; i++) {
if (!(mask & (1 << i))) continue;
const begin = Math.max(list[i].start, free);
if (begin < 24 * 60) times.add(smartMinToHm(begin));
free = list[i].min ? begin + list[i].min : free;
}
}
});
return [...times].sort();
}
function renderSmartAutoSection() {
const box = document.getElementById('smartAutoSection');
if (!box) return;
const st = smartStatus;
if (!st) { box.innerHTML = `<p class="text-xs text-ink/40">${escapeHtml(tk('common.loading'))}</p>`; return; }
if (st.locked) { box.innerHTML = `<p class="text-xs text-ink/40">${escapeHtml(tk('smart.notForGuests'))}</p>`; return; }
if (st.offline || st.error) { box.innerHTML = smartServerProblemHtml(st); return; }
if (!st.active) {
box.innerHTML = `<p class="text-xs text-ink/60 mb-3">${escapeHtml(tk('smart.autoIntro'))}</p>
      <button type="button" id="smartAutoSetupBtn" class="px-3 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('smart.autoSetup'))}</button>`;
box.querySelector('#smartAutoSetupBtn').addEventListener('click', () => smartAutoAction('set-up'));
return;
}
const times = smartAutoTimes();
const last = st.fetched ? new Date(st.fetched) : null;
const lastTxt = last ? tk('cal.timeAt', { time: last.toLocaleString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) + (st.fetchCount ? ' · ' + tk('smart.startedN', { n: st.fetchCount }) : '') : tk('smart.never');
box.innerHTML = `
    <p class="text-[11px] text-ink/50 mb-1">${escapeHtml(tk('smart.autoLinkSecret'))}</p>
    <div class="flex items-center gap-2 mb-2">
      <input id="smartAutoUrlField" type="text" readonly value="${escapeHtml(smartAutoUrl())}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-xs bg-ink/5" aria-label="${escapeHtml(tk('smart.autoLink'))}" />
      <button type="button" id="smartAutoCopyBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition shrink-0">${escapeHtml(tk('common.copy'))}</button>
    </div>
    <p class="text-[11px] text-ink/50 mb-3">${escapeHtml(tk('smart.lastFetched', { when: lastTxt }))}</p>
    ${smartBusyHtml(st)}
    <p class="text-xs font-medium mb-1">${escapeHtml(tk('smart.autoTimes'))} <span class="font-normal text-ink/40">${escapeHtml(tk('smart.autoTimesHint'))}</span></p>
    <p class="text-xs mb-3 ${times.length ? 'text-ink/70' : 'text-ink/40 italic'}">${escapeHtml(times.length ? times.map(t => tk('cal.timeAt', { time: t })).join(', ') : tk('smart.noAutoTimes'))}</p>
    <div class="rounded-xl bg-ink/5 p-3 mb-3">
      <p class="text-xs font-medium mb-1">${escapeHtml(tk('smart.onceInShortcuts'))}</p>
      <p class="text-[11px] text-ink/60 leading-relaxed">
        ${escapeHtml(tk('smart.guide1'))}<br>
        &nbsp;&nbsp;${escapeHtml(tk('smart.guide2'))}<br>
        &nbsp;&nbsp;${escapeHtml(tk('smart.guide3'))}<br>
        &nbsp;&nbsp;${escapeHtml(tk('smart.guide4'))}<br>
        &nbsp;&nbsp;&nbsp;&nbsp;${escapeHtml(tk('smart.guide5'))}<br>
        &nbsp;&nbsp;&nbsp;&nbsp;${escapeHtml(tk('smart.guide6'))}<br>
        &nbsp;&nbsp;&nbsp;&nbsp;${escapeHtml(tk('smart.guide7'))}<br>
        ${escapeHtml(tk('smart.guide8'))}<br>
        ${escapeHtml(tk('smart.guide9'))}<br>
        ${escapeHtml(tk('smart.guide10'))}
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <button type="button" id="smartAutoTestBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('smart.testShortcut'))}</button>
      <button type="button" id="smartAutoRenewBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('smart.newLink'))}</button>
      <button type="button" id="smartAutoOffBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-red-600 hover:bg-red-50 transition">${escapeHtml(tk('smart.turnOff'))}</button>
    </div>`;
box.querySelector('#smartAutoCopyBtn').addEventListener('click', async (e) => {
const field = box.querySelector('#smartAutoUrlField');
try { await navigator.clipboard.writeText(field.value); }
catch (err) { field.select(); try { document.execCommand('copy'); } catch (e2) {   } }
e.target.textContent = tk('smart.copiedCheck');
setTimeout(() => { if (e.target.isConnected) e.target.textContent = tk('common.copy'); }, 1800);
});
box.querySelector('#smartAutoTestBtn').addEventListener('click', () => {
if (!smartShortcutsAvailable()) { alert(tk('smart.appleOnly')); return; }
runSmartShortcut({ shortcut: 'pinn Automatik' }, '');
});
box.querySelector('#smartAutoRenewBtn').addEventListener('click', () => {
if (confirm(tk('smart.confirmNewLink'))) smartAutoAction('set-up');
});
box.querySelector('#smartAutoOffBtn').addEventListener('click', () => {
if (confirm(tk('smart.confirmAutoOff'))) smartAutoAction('turn-off');
});
}
async function smartPost(path, body) {
const res = await apiFetch('/api/pinn/smart/' + path, {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body || {}),
});
const out = await res.json().catch(() => ({}));
if (!res.ok || out.error) throw new Error(out.error || tk('smart.serverNoAnswer'));
return out;
}
async function smartAutoAction(what) {
const box = document.getElementById('smartAutoSection');
box.querySelectorAll('button').forEach(b => { b.disabled = true; });
try { smartStatus = await smartPost(what); }
catch (e) { alert(tk('smart.failedMsg', { error: e.message })); }
renderSmartAutoSection();
renderSettingsSmartStatus();
}
 
let smartHaEditing = false;
function renderSmartHaSection() {
const box = document.getElementById('smartHaSection');
if (!box) return;
const st = smartStatus;
if (!st) { box.innerHTML = `<p class="text-xs text-ink/40">${escapeHtml(tk('common.loading'))}</p>`; return; }
if (st.locked) { box.innerHTML = `<p class="text-xs text-ink/40">${escapeHtml(tk('smart.notForGuests'))}</p>`; return; }
if (st.offline || st.error) { box.innerHTML = smartServerProblemHtml(st); return; }
const ha = st.ha || { connected: false };
if (!ha.connected || smartHaEditing) {
box.innerHTML = `
      <p class="text-xs text-ink/60 mb-3">${escapeHtml(tk('smart.haIntro'))}</p>
      <label class="block text-xs uppercase tracking-wide text-ink/40 mb-1" for="smartHaUrl">${escapeHtml(tk('smart.haAddress'))}</label>
      <input id="smartHaUrl" type="text" inputmode="url" autocomplete="off" autocorrect="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="${escapeHtml(tk('smart.haAddressPh'))}" value="${escapeHtml(ha.url || '')}" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-base mb-1" />
      <p class="text-[11px] text-ink/40 mb-3">${escapeHtml(tk('smart.haAddressHint'))}</p>
      <label class="block text-xs uppercase tracking-wide text-ink/40 mb-1" for="smartHaToken">${escapeHtml(tk('smart.haToken'))}</label>
      <input id="smartHaToken" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="${escapeHtml(ha.connected ? tk('smart.haTokenKeep') : tk('smart.haTokenPaste'))}" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-base mb-1" />
      <p class="text-[11px] text-ink/40 mb-3">${escapeHtml(tk('smart.haTokenHint'))}</p>
      <p id="smartHaStatus" class="text-xs text-red-600 mb-2"></p>
      <div class="flex justify-end gap-2">
        ${ha.connected ? `<button type="button" id="smartHaCancelBtn" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${escapeHtml(tk('common.cancel'))}</button>` : ''}
        <button type="button" id="smartHaConnectBtn" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('smart.haConnect'))}</button>
      </div>`;
const cancel = box.querySelector('#smartHaCancelBtn');
if (cancel) cancel.addEventListener('click', () => { smartHaEditing = false; renderSmartHaSection(); });
box.querySelector('#smartHaConnectBtn').addEventListener('click', async (e) => {
const status = box.querySelector('#smartHaStatus');
const url = box.querySelector('#smartHaUrl').value.trim();
const token = box.querySelector('#smartHaToken').value.trim();
if (!url) { status.textContent = tk('smart.haNeedAddress'); return; }
e.target.disabled = true;
e.target.textContent = tk('smart.haSearching');
status.textContent = '';
try {
smartStatus = await smartPost('ha/connect', { url, token });
smartHaEditing = false;
smartHaEntities = null;
renderSmartHaSection();
renderSettingsSmartStatus();
} catch (err) {
status.textContent = err.message;
e.target.disabled = false;
e.target.textContent = tk('smart.haConnect');
}
});
return;
}
const run = ha.run ? tk('cal.timeAt', { time: new Date(ha.run).toLocaleString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) }) + (ha.runInfo ? ' – ' + ha.runInfo : '') : '';
const error = ha.error && ha.error.at && Date.now() - Date.parse(ha.error.at) < 24 * 3600000 ? ha.error : null;
const haDevices = smartDevices.filter(d => smartSystem(d) === 'ha');
box.innerHTML = `
    <div class="flex items-start gap-3 rounded-xl border border-ink/10 px-3 py-2.5 mb-3">
      <span class="text-xl shrink-0">🏠</span>
      <div class="flex-1 min-w-0">
        <p class="text-sm font-medium truncate">${escapeHtml(ha.location ? tk('smart.haConnectedTo', { place: ha.location }) : tk('smart.haConnected'))}</p>
        <p class="text-[11px] text-ink/50 truncate">${escapeHtml(ha.url)}${ha.version ? ' · ' + escapeHtml(tk('smart.version', { version: ha.version })) : ''}</p>
      </div>
    </div>
    ${run ? `<p class="text-[11px] text-ink/50 mb-2">${escapeHtml(tk('smart.lastAutoRun', { when: run }))}</p>` : ''}
    ${error ? `<p class="text-[11px] text-red-600 mb-2">${escapeHtml(tk('smart.errorAt', { time: new Date(error.at).toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }), error: smartErrorText(error.text) }))}</p>` : ''}
    ${smartBusyHtml(st)}
    <p class="text-xs mb-3 ${haDevices.length ? 'text-ink/60' : 'text-ink/40 italic'}">${escapeHtml(haDevices.length ? tk('smart.haDevices', { list: haDevices.map(d => d.icon + ' ' + d.name).join(', ') }) : tk('smart.haNoDevices'))}</p>
    <div class="rounded-xl bg-ink/5 p-3 mb-3">
      <p class="text-xs font-medium mb-1">${escapeHtml(tk('smart.tips'))}</p>
      <p class="text-[11px] text-ink/60 leading-relaxed">
        • ${escapeHtml(tk('smart.haTip1'))}<br>
        • ${escapeHtml(tk('smart.haTip2'))}<br>
        • ${tk('smart.haTip3')}<br>
        • ${escapeHtml(tk('smart.haTip4'))}<br>
        • ${escapeHtml(tk('smart.haTip5'))}
      </p>
    </div>
    <div class="flex flex-wrap gap-2">
      <button type="button" id="smartHaEditBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('smart.haChange'))}</button>
      <button type="button" id="smartHaOffBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-red-600 hover:bg-red-50 transition">${escapeHtml(tk('common.disconnect'))}</button>
    </div>`;
box.querySelector('#smartHaEditBtn').addEventListener('click', () => { smartHaEditing = true; renderSmartHaSection(); });
box.querySelector('#smartHaOffBtn').addEventListener('click', async () => {
if (!confirm(tk('smart.confirmHaOff'))) return;
try { smartStatus = await smartPost('ha/disconnect'); } catch (e) { alert(tk('smart.failedMsg', { error: e.message })); }
smartHaEntities = null;
renderSmartHaSection();
renderSettingsSmartStatus();
});
}

let smartHaEntities = null; 
let smartHaEntitiesError = '';
async function loadSmartHaEntities(force) {
if (smartHaEntities && !force) return smartHaEntities;
smartHaEntitiesError = '';
try {
const res = await apiFetch('/api/pinn/smart/ha/entities');
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('smart.serverNoAnswer'));
smartHaEntities = Array.isArray(body.entities) ? body.entities : [];
} catch (e) {
smartHaEntitiesError = e.message;
smartHaEntities = null;
}
return smartHaEntities;
}

function haEntityOptions(selected, filterDomains, emptyLabel) {
const list = (smartHaEntities || []).filter(e => !filterDomains || filterDomains.includes(e.domain));
const groups = new Map();
list.forEach(e => { if (!groups.has(e.domain)) groups.set(e.domain, []); groups.get(e.domain).push(e); });
let html = `<option value="">${escapeHtml(emptyLabel || tk('smart.pickEntity'))}</option>`;
if (selected && !list.some(e => e.id === selected)) html += `<option value="${escapeHtml(selected)}" selected>${escapeHtml(selected)}</option>`;
groups.forEach((items, domain) => {
html += `<optgroup label="${escapeHtml(haDomainLabel(domain))}">` +
items.map(e => `<option value="${escapeHtml(e.id)}"${e.id === selected ? ' selected' : ''}>${escapeHtml(e.name)}</option>`).join('') + '</optgroup>';
});
return html;
}
 
async function openSmartHomeModal(tab) {
document.getElementById('smartHomeModal').classList.remove('hidden');
setSmartHomeTab(typeof tab === 'string' ? tab : smartHomeTab);
await loadSmartStatus();
renderSmartHomePanels();
}
function closeSmartHomeModal() {
document.getElementById('smartHomeModal').classList.add('hidden');
smartHaEditing = false;
refreshOpenSmartPicker();
renderSettingsSmartStatus();
}
document.getElementById('openSmartHomeBtn').addEventListener('click', () => openSmartHomeModal('devices'));
document.getElementById('closeSmartHomeBtn').addEventListener('click', closeSmartHomeModal);
document.getElementById('doneSmartHomeBtn').addEventListener('click', closeSmartHomeModal);
document.getElementById('smartHomeModal').addEventListener('click', (e) => { if (e.target.id === 'smartHomeModal') closeSmartHomeModal(); });
document.getElementById('addSmartDeviceBtn').addEventListener('click', () => openSmartDeviceModal(null));
 
function renderSettingsSmartStatus() {
const el = document.getElementById('settingsSmartStatus');
if (!el) return;
const st = smartStatus;
const n = smartDevices.length;
const parts = [n ? tk('smart.devicesN', { n }) : tk('smart.noDevicesShort')];
if (st && !st.offline && !st.error) {
parts.push(st.active ? tk('smart.appleAutoOn') : tk('smart.appleAutoOff'));
parts.push(st.ha && st.ha.connected ? tk('smart.haOn') : tk('smart.haOff'));
}
el.textContent = parts.join(' · ');
}
document.querySelectorAll('#settingsSmartHomeAccordion [data-smart-open]').forEach(btn =>
btn.addEventListener('click', () => openSmartHomeModal(btn.dataset.smartOpen)));
document.getElementById('settingsSmartHomeAccordion').addEventListener('toggle', async (e) => {
if (!e.target.open) return;
renderSettingsSmartStatus();
await loadSmartStatus();
renderSettingsSmartStatus();
});
 
let editingSmartDeviceId = null;
let smartEditType = 'vacuum';
let smartEditIcon = '🤖';
let smartEditSystem = 'shortcut';
let smartEditStatusEntity = '';
let smartEditActions = []; 
function smartHexToRgb(hex) {
const m = /^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i.exec(hex || '');
return m ? [parseInt(m[1], 16), parseInt(m[2], 16), parseInt(m[3], 16)] : null;
}
function smartReadActionInputs() {
const statusSel = document.getElementById('smartDeviceStatusEntity');
if (statusSel) smartEditStatusEntity = statusSel.value;
document.querySelectorAll('#smartDeviceActions [data-aid]').forEach(row => {
const a = smartEditActions.find(x => x.id === row.dataset.aid);
if (!a) return;
const val = (f) => { const el = row.querySelector(`[data-field="${f}"]`); return el ? el.value : null; };
a.label = (val('label') || '').trim();
a.minutes = smartMinutes(val('minutes'));
if (val('shortcut') !== null) a.shortcut = val('shortcut').trim();
if (!a.ha) a.ha = normalizeSmartHa(null);
if (val('entity') !== null) a.ha.entity = val('entity');
if (val('service') !== null) a.ha.service = val('service');
if (val('dataText') !== null) a.ha.dataText = val('dataText');
const colorOn = row.querySelector('[data-field="colorOn"]');
if (colorOn) a.ha.color = colorOn.checked ? (val('color') || '#ff0000') : '';
if (val('brightness') !== null) a.ha.brightness = Math.min(100, smartMinutes(val('brightness')));
const offEl = row.querySelector('[data-field="offAfter"]');
if (offEl) a.ha.offAfter = offEl.checked;
if (val('fan') !== null) a.ha.fan = val('fan');
if (val('water') !== null) a.ha.water = val('water');
if (val('mopMode') !== null) a.ha.mopMode = val('mopMode');
if (val('repeat') !== null) a.ha.repeat = Math.min(3, Math.max(1, parseInt(val('repeat'), 10) || 1));
if (val('roomIds') !== null) {
const ids = val('roomIds').split(/[^0-9]+/).map(n => parseInt(n, 10)).filter(n => n > 0);
a.ha.rooms = ids.length ? ids : 'task';
}
});
}

function smartServicesFor(entity) {
const domain = String(entity || '').split('.')[0];
return (HA_SERVICES[domain] || ['turn_on', 'turn_off']).map(s => ({ id: domain + '.' + s, label: haServiceLabel(domain, s) }));
}

function smartComposeHaData(ha) {
let data = {};
const txt = String(ha.dataText || '').trim();
if (txt) {
data = JSON.parse(txt);
if (!data || typeof data !== 'object' || Array.isArray(data)) throw new Error(tk('smart.jsonObject'));
}
if (/^light\.turn_on$/.test(ha.service || '')) {
const rgb = smartHexToRgb(ha.color);
if (rgb) data.rgb_color = rgb;
if (ha.brightness) data.brightness_pct = ha.brightness;
}
return data;
}

function smartDefaultActions(typeId, system) {
const type = SMART_DEVICE_TYPES.find(t => t.id === typeId) || SMART_DEVICE_TYPES[0];
return type.actions.map(s => smartNewAction(tk(s.key), typeId, system, s));
}

function smartNewAction(label, typeId, system, spec) {
const ha = normalizeSmartHa(null);
if (typeId === 'vacuum' && system === 'ha') { ha.kind = 'segments'; ha.mode = spec && spec.mode ? spec.mode : smartVacModeOf(label); }
if (typeId === 'mower' && spec && spec.mower) ha.mowerService = spec.mower;
if (typeId === 'watering') ha.offAfter = true;
return { id: smartNewId('sa'), label: label || '', shortcut: '', minutes: typeId === 'watering' ? 15 : 0, ha };
}
function smartActionsConfigured() {

return smartEditActions.some(a => a.shortcut || (a.ha && a.ha.entity && !(a.ha.entity === smartEditStatusEntity && /^lawn_mower\./.test(a.ha.service || ''))));
}
function renderSmartSystemPicker() {
const wrap = document.getElementById('smartDeviceSystemPicker');
const haOk = !!(smartStatus && smartStatus.ha && smartStatus.ha.connected);
wrap.innerHTML = SMART_SYSTEMS.map(s => `<button type="button" class="sh-chip${s.id === smartEditSystem ? ' active' : ''}" data-system="${s.id}">${s.id === 'ha' ? '🏠' : '📱'} ${escapeHtml(s.label)}</button>`).join('') +
(smartEditSystem === 'ha' && !haOk ? `<p class="w-full text-[11px] sh-missing mt-1">${escapeHtml(tk('smart.haConnectFirst'))}</p>` : '') +
(smartEditSystem === 'shortcut' ? `<p class="w-full text-[11px] text-ink/40 mt-1">${escapeHtml(tk('smart.shortcutSystemHint'))}</p>` : '');
wrap.querySelectorAll('[data-system]').forEach(btn => btn.addEventListener('click', async () => {
smartReadActionInputs();
smartEditSystem = btn.dataset.system;
if (!smartActionsConfigured()) smartEditActions = smartDefaultActions(smartEditType, smartEditSystem);
renderSmartSystemPicker();
renderSmartActionEditor();
if (smartEditSystem === 'ha' && !smartHaEntities) { await loadSmartHaEntities(); renderSmartActionEditor(); }
}));
}
function renderSmartTypePicker() {
const wrap = document.getElementById('smartDeviceTypePicker');
wrap.innerHTML = SMART_DEVICE_TYPES.map(t => `<button type="button" class="sh-chip${t.id === smartEditType ? ' active' : ''}" data-type="${t.id}">${t.icon} ${escapeHtml(t.label)}</button>`).join('');
wrap.querySelectorAll('[data-type]').forEach(btn => btn.addEventListener('click', () => {
smartReadActionInputs();
const prevType = SMART_DEVICE_TYPES.find(t => t.id === smartEditType);
const type = SMART_DEVICE_TYPES.find(t => t.id === btn.dataset.type);
smartEditType = type.id;
const notSetUp = !smartActionsConfigured();

if (/^(vacuum|lawn_mower)\./.test(smartEditStatusEntity) && !['vacuum', 'mower'].includes(type.id)) smartEditStatusEntity = '';

if (!prevType || smartEditIcon === prevType.icon) smartEditIcon = type.icon;

if (notSetUp) smartEditActions = smartDefaultActions(type.id, smartEditSystem);
const nameInput = document.getElementById('smartDeviceName');
const cur = nameInput.value.trim();
if (!cur || SMART_DEVICE_TYPES.some(t => t.label === cur || t.de === cur)) nameInput.value = type.label;
renderSmartTypePicker();
renderSmartIconPicker();
renderSmartActionEditor();
}));
}
function renderSmartIconPicker() {
const wrap = document.getElementById('smartDeviceIconPicker');
const icons = SMART_ICONS.includes(smartEditIcon) ? SMART_ICONS : [smartEditIcon, ...SMART_ICONS];
wrap.innerHTML = icons.map(i => `<button type="button" class="sh-icon${i === smartEditIcon ? ' active' : ''}" data-icon="${i}" aria-label="${escapeHtml(tk('smart.symbolN', { icon: i }))}">${i}</button>`).join('');
wrap.querySelectorAll('[data-icon]').forEach(btn => btn.addEventListener('click', () => {
smartEditIcon = btn.dataset.icon;
renderSmartIconPicker();
}));
}
function smartActionTargetHtml(a) {
if (smartEditSystem === 'shortcut') {
return `<div class="flex items-center gap-2">
        <input data-field="shortcut" type="text" maxlength="80" enterkeyhint="done" autocomplete="off" autocorrect="off" spellcheck="false" value="${escapeHtml(a.shortcut || '')}" placeholder="${escapeHtml(tk('smart.shortcutName'))}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('smart.shortcutName'))}" />
        <button type="button" data-act="test" class="sh-run shrink-0" title="${escapeHtml(tk('smart.testShortcut'))}">${escapeHtml(tk('smart.testBtn'))}</button>
      </div>`;
}
if (!a.ha) a.ha = normalizeSmartHa(null);
if (smartEditType === 'vacuum') {
const kindChips = `<div class="flex flex-wrap gap-1.5 mb-2">
      <button type="button" class="sh-chip${a.ha.kind === 'segments' ? ' active' : ''}" data-kind="segments">${escapeHtml(tk('smart.roomCleaning'))}</button>
      <button type="button" class="sh-chip${a.ha.kind !== 'segments' ? ' active' : ''}" data-kind="">${escapeHtml(tk('smart.entityButton'))}</button>
    </div>`;
return kindChips + (a.ha.kind === 'segments' ? smartVacActionHtml(a) : smartHaGenericHtml(a));
}
return smartHaGenericHtml(a);
}

function smartVacCurrent() {
return smartVacInfo && smartVacInfo.entity === smartEditStatusEntity && !smartVacInfo.error ? smartVacInfo : null;
}
function smartVacRoomList(a) {
const info = smartVacCurrent();
if (info && info.rooms && info.rooms.length) return info.rooms;
const map = (a && a.ha && a.ha.roomMap) || {};
return Object.keys(map).map(k => ({ id: parseInt(k, 10), name: map[k], map: '' }));
}
function smartVacSelect(field, label, options, value) {
const opts = options.filter(o => o !== 'off');
if (value && !opts.includes(value)) opts.push(value);
return `<label class="flex items-center gap-2 text-xs text-ink/60">
      <span class="w-24 shrink-0">${escapeHtml(label)}</span>
      <select data-field="${field}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1 text-sm bg-white">
        <option value="">${escapeHtml(tk('smart.asSet'))}</option>
        ${opts.map(o => `<option value="${escapeHtml(o)}" ${o === value ? 'selected' : ''}>${escapeHtml(smartVacLabel(o))}</option>`).join('')}
      </select>
    </label>`;
}
function smartVacActionHtml(a) {
const ha = a.ha;
if (!/^vacuum\./.test(smartEditStatusEntity)) return `<p class="text-[11px] sh-missing">${escapeHtml(tk('smart.pickVacuumFirst'))}</p>`;
const info = smartVacCurrent();
const loading = smartVacLoading === smartEditStatusEntity;
const list = smartVacRoomList(a);
const multiMap = new Set(list.map(r => r.map || '')).size > 1;
const taskMode = !Array.isArray(ha.rooms);
let roomsHtml = `<button type="button" class="sh-chip${taskMode ? ' active' : ''}" data-room="task">${escapeHtml(tk('smart.taskRoom'))}</button>`;
roomsHtml += list.map(r => `<button type="button" class="sh-chip${!taskMode && ha.rooms.includes(r.id) ? ' active' : ''}" data-room="${r.id}">${escapeHtml(r.name)}${multiMap && r.map ? ' <span style="opacity:.6">· ' + escapeHtml(r.map) + '</span>' : ''}</button>`).join('');
let roomHint = '';
if (loading && !list.length) roomHint = `<p class="text-[11px] text-ink/40 mt-1">${escapeHtml(tk('smart.roomsLoading'))}</p>`;
else if (!list.length) {
roomHint = `<p class="text-[11px] sh-missing mt-1">${escapeHtml((smartVacInfo && smartVacInfo.entity === smartEditStatusEntity && (smartVacInfo.roomsError || smartVacInfo.error)) || tk('smart.noRooms'))}</p>
      <input data-field="roomIds" type="text" inputmode="numeric" enterkeyhint="done" autocomplete="off" value="${taskMode ? '' : escapeHtml(ha.rooms.join(', '))}" placeholder="${escapeHtml(tk('smart.roomIdsPh'))}" class="w-full mt-1 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('smart.roomIds'))}" />`;
}
if (taskMode && list.length) {
const names = [...new Set(roomSchedules.map(s => (rooms.find(r => r.id === s.roomId) || {}).name).filter(Boolean))];
const ok = names.filter(n => smartMatchVacRoom(list, n).length);
const miss = names.filter(n => !smartMatchVacRoom(list, n).length);
const okTxt = ok.length ? ' ' + escapeHtml(tk('smart.matches')) + ' ' + ok.map(escapeHtml).join(', ') + '.' : '';
const missTxt = miss.length ? ` <span class="sh-missing">${escapeHtml(tk('smart.notInMap', { rooms: miss.join(', ') }))}</span> ${escapeHtml(tk('smart.notInMapHint'))}` : '';
roomHint += `<p class="text-[11px] text-ink/50 mt-1 leading-relaxed">${tk('smart.takesTaskRoom', { matches: okTxt, missing: missTxt })}</p>`;
}
const fanList = info ? info.fanSpeeds || [] : [];
const water = info && info.water ? info.water.options : [];
const mop = info && info.mopMode ? info.mopMode.options : [];
const settings = [];
if (ha.mode !== 'mop' && (fanList.length || ha.fan)) settings.push(smartVacSelect('fan', tk('smart.suction'), fanList, ha.fan));
if (ha.mode !== 'vac' && (water.length || ha.water)) settings.push(smartVacSelect('water', tk('smart.water'), water, ha.water));
if (ha.mode !== 'vac' && (mop.length || ha.mopMode)) settings.push(smartVacSelect('mopMode', tk('smart.mopMode'), mop, ha.mopMode));
settings.push(`<label class="flex items-center gap-2 text-xs text-ink/60">
      <span class="w-24 shrink-0">${escapeHtml(tk('smart.passes'))}</span>
      <select data-field="repeat" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1 text-sm bg-white">
        ${[1, 2, 3].map(n => `<option value="${n}" ${n === ha.repeat ? 'selected' : ''}>${n}×</option>`).join('')}
      </select>
    </label>`);
return `
    <p class="text-[11px] uppercase tracking-wide text-ink/40 mb-1">${escapeHtml(tk('smart.rooms'))}</p>
    <div class="flex flex-wrap gap-1.5">${roomsHtml}</div>
    ${roomHint}
    <p class="text-[11px] uppercase tracking-wide text-ink/40 mt-2.5 mb-1">${escapeHtml(tk('smart.mode'))}</p>
    <div class="flex flex-wrap gap-1.5 mb-2">${SMART_VAC_MODES.map(m => `<button type="button" class="sh-chip${ha.mode === m.id ? ' active' : ''}" data-mode="${m.id}">${escapeHtml(m.label)}</button>`).join('')}</div>
    <div class="space-y-1.5 mb-2">${settings.join('')}</div>
    <div class="flex justify-end"><button type="button" data-act="test" class="sh-run shrink-0" title="${escapeHtml(tk('smart.startRobotNow'))}">${escapeHtml(tk('smart.testBtn'))}</button></div>`;
}
function smartHaGenericHtml(a) {
const ha = a.ha || normalizeSmartHa(null);
const services = ha.entity ? smartServicesFor(ha.entity) : [];
const service = services.some(s => s.id === ha.service) ? ha.service : (ha.service && ha.entity && ha.service.split('.')[0] === ha.entity.split('.')[0] ? ha.service : (services[0] ? services[0].id : ''));
ha.service = service;
const isLight = service === 'light.turn_on';
return `
    <select data-field="entity" class="w-full rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm bg-white mb-1.5" aria-label="${escapeHtml(tk('smart.entity'))}">${haEntityOptions(ha.entity, HA_ACTION_DOMAINS)}</select>
    <div class="flex items-center gap-2">
      <select data-field="service" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm bg-white" aria-label="${escapeHtml(tk('smart.service'))}" ${ha.entity ? '' : 'disabled'}>
        ${services.map(s => `<option value="${escapeHtml(s.id)}" ${s.id === service ? 'selected' : ''}>${escapeHtml(s.label)}</option>`).join('')}
        ${service && !services.some(s => s.id === service) ? `<option value="${escapeHtml(service)}" selected>${escapeHtml(service)}</option>` : ''}
      </select>
      <button type="button" data-act="test" class="sh-run shrink-0" title="${escapeHtml(tk('smart.runInHa'))}">${escapeHtml(tk('smart.testBtn'))}</button>
    </div>
    ${isLight ? `<div class="flex items-center gap-2 mt-1.5 text-xs text-ink/60">
      <label class="flex items-center gap-1.5 cursor-pointer"><input data-field="colorOn" type="checkbox" class="w-4 h-4" ${ha.color ? 'checked' : ''} /> ${escapeHtml(tk('smart.color'))}</label>
      <input data-field="color" type="color" value="${escapeHtml(ha.color || '#ff0000')}" class="w-9 h-8 rounded border border-ink/15 bg-white" aria-label="${escapeHtml(tk('smart.color'))}" />
      <input data-field="brightness" type="number" inputmode="numeric" min="0" max="100" value="${ha.brightness || ''}" placeholder="%" class="w-16 rounded-lg border border-ink/15 px-2 py-1 text-base" aria-label="${escapeHtml(tk('smart.brightnessPct'))}" />
      <span>${escapeHtml(tk('smart.brightness'))}</span>
    </div>` : ''}
    ${smartOffServiceFor(service) ? `<label class="flex items-center gap-2 mt-1.5 text-xs text-ink/60 cursor-pointer"><input data-field="offAfter" type="checkbox" class="w-4 h-4" ${ha.offAfter ? 'checked' : ''} /> <span>${escapeHtml(tk('smart.offAfter'))}</span></label>` : ''}
    <details class="mt-1.5"${ha.dataText ? ' open' : ''}>
      <summary class="text-[11px] text-ink/40 cursor-pointer">${escapeHtml(tk('smart.extraData'))}</summary>
      <textarea data-field="dataText" rows="2" spellcheck="false" autocapitalize="off" placeholder="${escapeHtml(tk('smart.extraDataPh'))}" class="w-full mt-1 rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm font-mono">${escapeHtml(ha.dataText || '')}</textarea>
    </details>`;
}
function renderSmartActionEditor() {
const wrap = document.getElementById('smartDeviceActions');
const statusWrap = document.getElementById('smartDeviceStatusWrap');
const isVac = smartEditSystem === 'ha' && smartEditType === 'vacuum';

if (isVac && !smartEditStatusEntity && smartHaEntities) {
const vacs = smartHaEntities.filter(e => e.domain === 'vacuum');
if (vacs.length === 1) smartEditStatusEntity = vacs[0].id;
}
if (isVac) {
statusWrap.classList.remove('hidden');
statusWrap.innerHTML = `
      <label class="block text-xs uppercase tracking-wide text-ink/40 mb-1" for="smartDeviceStatusEntity">${escapeHtml(tk('smart.type.vacuum'))}</label>
      <select id="smartDeviceStatusEntity" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm bg-white mb-1">${haEntityOptions(smartEditStatusEntity, ['vacuum'], tk('smart.pickVacuum'))}</select>
      <p class="text-[11px] text-ink/40 mb-2">${escapeHtml(tk('smart.vacStatusHint'))}</p>
      <div class="mb-4">${smartVacInfoHtml()}</div>`;
} else if (smartEditSystem === 'ha' && smartEditType === 'mower') {

if (!smartEditStatusEntity && smartHaEntities) {
const mowers = smartHaEntities.filter(e => e.domain === 'lawn_mower');
if (mowers.length === 1) smartEditStatusEntity = mowers[0].id;
}
if (/^lawn_mower\./.test(smartEditStatusEntity)) smartEditActions.forEach(a => {
if (!a.ha) a.ha = normalizeSmartHa(null);
if (!a.ha.entity) { a.ha.entity = smartEditStatusEntity; a.ha.service = a.ha.mowerService || smartMowerService(a.label); }
});
statusWrap.classList.remove('hidden');
statusWrap.innerHTML = `
      <label class="block text-xs uppercase tracking-wide text-ink/40 mb-1" for="smartDeviceStatusEntity">${escapeHtml(tk('smart.type.mower'))}</label>
      <select id="smartDeviceStatusEntity" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm bg-white mb-1">${haEntityOptions(smartEditStatusEntity, ['lawn_mower'], tk('smart.pickMower'))}</select>
      <p class="text-[11px] text-ink/40 mb-4">${escapeHtml(tk('smart.mowerStatusHint'))}</p>`;
} else if (smartEditSystem === 'ha') {
statusWrap.classList.remove('hidden');
statusWrap.innerHTML = `
      <label class="block text-xs uppercase tracking-wide text-ink/40 mb-1" for="smartDeviceStatusEntity">${escapeHtml(tk('smart.statusEntity'))} <span class="text-ink/30" style="text-transform:none;letter-spacing:normal">${escapeHtml(tk('smart.optional'))}</span></label>
      <select id="smartDeviceStatusEntity" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-sm bg-white mb-1">${haEntityOptions(smartEditStatusEntity, HA_STATUS_DOMAINS, tk('smart.durationOnly'))}</select>
      <p class="text-[11px] text-ink/40 mb-4">${escapeHtml(tk('smart.statusEntityHint'))}</p>`;
} else {
statusWrap.classList.add('hidden');
statusWrap.innerHTML = '';
}
const statusSel = document.getElementById('smartDeviceStatusEntity');
if (statusSel) statusSel.addEventListener('change', () => {
smartReadActionInputs();
renderSmartActionEditor();
});
const vacReload = document.getElementById('smartVacReloadBtn');
if (vacReload) vacReload.addEventListener('click', () => smartVacLoad(smartEditStatusEntity, true));
if (isVac && /^vacuum\./.test(smartEditStatusEntity) && smartHaEntities && smartVacLoading !== smartEditStatusEntity &&
(!smartVacInfo || smartVacInfo.entity !== smartEditStatusEntity)) {
smartVacLoading = smartEditStatusEntity;
const ent = smartEditStatusEntity;
setTimeout(() => { smartVacLoading = ''; smartVacLoad(ent, false); }, 0);
}
if (smartEditSystem === 'ha' && !smartHaEntities) {
wrap.innerHTML = smartHaEntitiesError
? `<p class="text-xs text-red-600">${escapeHtml(tk('smart.entitiesFailed', { error: smartHaEntitiesError }))}</p><button type="button" id="smartHaRetryBtn" class="mt-2 px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('common.reload'))}</button>`
: `<p class="text-xs text-ink/40">${escapeHtml(tk('smart.entitiesLoading'))}</p>`;
const retry = wrap.querySelector('#smartHaRetryBtn');
if (retry) retry.addEventListener('click', async () => { await loadSmartHaEntities(true); renderSmartActionEditor(); });
return;
}
if (!smartEditActions.length) {
wrap.innerHTML = `<p class="text-xs text-ink/40 italic">${escapeHtml(tk('smart.noAction'))}</p>`;
return;
}
wrap.innerHTML = smartEditActions.map(a => `
    <div class="sh-action-row" data-aid="${escapeHtml(a.id)}">
      <div class="flex items-center gap-2 mb-1.5">
        <input data-field="label" type="text" maxlength="30" enterkeyhint="next" autocomplete="off" value="${escapeHtml(a.label)}" placeholder="${escapeHtml(tk('smart.actionPh'))}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('smart.actionName'))}" />
        <input data-field="minutes" type="number" inputmode="numeric" min="0" max="600" enterkeyhint="next" value="${a.minutes ? a.minutes : ''}" placeholder="${escapeHtml(tk('smart.min'))}" class="w-16 shrink-0 rounded-lg border border-ink/15 px-2 py-1.5 text-base" aria-label="${escapeHtml(tk('smart.durationMin'))}" title="${escapeHtml(tk('smart.durationMin'))}" />
        <button type="button" data-act="remove" class="w-8 h-8 shrink-0 rounded-full text-ink/40 hover:text-red-500 hover:bg-ink/5 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('smart.removeAction'))}">×</button>
      </div>
      ${smartActionTargetHtml(a)}
    </div>`).join('');
wrap.querySelectorAll('[data-aid]').forEach(row => {
const id = row.dataset.aid;
const chipAction = (sel, fn) => row.querySelectorAll(sel).forEach(btn => btn.addEventListener('click', () => {
smartReadActionInputs();
const a = smartEditActions.find(x => x.id === id);
if (!a) return;
fn(a, btn);
renderSmartActionEditor();
}));
chipAction('[data-kind]', (a, btn) => {
a.ha.kind = btn.dataset.kind;
if (a.ha.kind === 'segments') a.ha.mode = smartVacModeOf(a.label);
});
chipAction('[data-mode]', (a, btn) => { a.ha.mode = btn.dataset.mode; });
chipAction('[data-room]', (a, btn) => {
if (btn.dataset.room === 'task') { a.ha.rooms = 'task'; return; }
const rid = parseInt(btn.dataset.room, 10);
const cur = Array.isArray(a.ha.rooms) ? a.ha.rooms : [];
const next = cur.includes(rid) ? cur.filter(x => x !== rid) : [...cur, rid];
a.ha.rooms = next.length ? next : 'task';
});
row.querySelector('[data-act="remove"]').addEventListener('click', () => {
smartReadActionInputs();
smartEditActions = smartEditActions.filter(a => a.id !== id);
renderSmartActionEditor();
});
['entity', 'service'].forEach(f => {
const el = row.querySelector(`[data-field="${f}"]`);
if (el) el.addEventListener('change', () => {
smartReadActionInputs();
const a = smartEditActions.find(x => x.id === id);
if (f === 'entity' && a) a.ha.service = (smartServicesFor(a.ha.entity)[0] || { id: '' }).id;
renderSmartActionEditor();
});
});
(row.querySelector('[data-act="test"]') || document.createElement('button')).addEventListener('click', async (e) => {
smartReadActionInputs();
const a = smartEditActions.find(x => x.id === id);
if (!a) return;
if (smartEditSystem === 'shortcut') {
if (!a.shortcut) { alert(tk('smart.needShortcutName')); return; }
if (!smartShortcutsAvailable()) { alert(tk('smart.appleOnly')); return; }
runSmartShortcut(a, 'Test');
return;
}
if (smartEditType === 'vacuum' && a.ha.kind === 'segments') {
if (!/^vacuum\./.test(smartEditStatusEntity)) { alert(tk('smart.pickVacuumFirstShort')); return; }
const list = smartVacRoomList(a);
let room = '';
if (!Array.isArray(a.ha.rooms)) {
room = prompt(tk('smart.testWhichRoom') + (list.length ? '\n' + tk('smart.roomsList', { rooms: list.map(r => r.name).join(', ') }) : ''), list.length ? list[0].name : '');
if (!room) return;
}
const btn = e.currentTarget;
btn.disabled = true;
try {
await smartPost('ha/test', { ha: smartVacPayload(a), room: room.trim() });
btn.textContent = tk('smart.startedCheck');
} catch (err) {
alert('Home Assistant: ' + err.message);
btn.textContent = tk('smart.testBtn');
}
setTimeout(() => { if (btn.isConnected) { btn.textContent = tk('smart.testBtn'); btn.disabled = false; } }, 2500);
return;
}
if (!a.ha.entity || !a.ha.service) { alert(tk('smart.needEntity')); return; }
let data;
try { data = smartComposeHaData(a.ha); } catch (err) { alert(err.message); return; }
const btn = e.currentTarget;
btn.disabled = true;
try {
await smartPost('ha/test', { entity: a.ha.entity, service: a.ha.service, data });
btn.textContent = '✓ OK';
} catch (err) {
alert('Home Assistant: ' + err.message);
btn.textContent = tk('smart.testBtn');
}
setTimeout(() => { if (btn.isConnected) { btn.textContent = tk('smart.testBtn'); btn.disabled = false; } }, 1800);
});
});
}
 
let smartVacInfo = null; 
let smartVacLoading = '';
async function smartVacLoad(entity, force) {
if (!entity || (!force && smartVacInfo && smartVacInfo.entity === entity)) return;
smartVacLoading = entity;
smartReadActionInputs();
renderSmartActionEditor();
try {
const info = await smartPost('ha/vacuum', { entity });
smartVacInfo = { ...info, entity };
} catch (err) {
smartVacInfo = { entity, error: err.message, rooms: [] };
}
smartVacLoading = '';
if (!document.getElementById('smartDeviceModal').classList.contains('hidden')) {
smartReadActionInputs();
renderSmartActionEditor();
}
}
function smartVacInfoHtml() {
if (!/^vacuum\./.test(smartEditStatusEntity)) return '';
if (smartVacLoading === smartEditStatusEntity) return `<p class="text-[11px] text-ink/40">${escapeHtml(tk('smart.robotQuerying'))}</p>`;
const info = smartVacInfo && smartVacInfo.entity === smartEditStatusEntity ? smartVacInfo : null;
const reload = `<button type="button" id="smartVacReloadBtn" class="text-[11px] text-pine underline">${escapeHtml(tk('smart.reloadLower'))}</button>`;
if (!info) return reload;
if (info.error) return `<p class="text-[11px] text-red-600">${escapeHtml(info.error)}</p>${reload}`;
const parts = [];
if (info.battery !== null && info.battery !== undefined) parts.push('🔋 ' + escapeHtml(String(info.battery)) + ' %');
if (info.state) parts.push(escapeHtml(info.state));
parts.push(escapeHtml(tk('smart.roomsN', { n: (info.rooms || []).length })));
const sensors = info.sensors || [];
return `<div class="rounded-xl bg-ink/5 px-3 py-2">
      <div class="flex items-center gap-2 text-[11px] text-ink/60"><span class="flex-1 min-w-0 truncate">${parts.join(' · ')}</span>${reload}</div>
      ${sensors.length ? `<details class="mt-1">
        <summary class="text-[11px] text-ink/40 cursor-pointer">${escapeHtml(tk('smart.sensors', { n: sensors.length }))}</summary>
        <div class="mt-1 space-y-0.5 max-h-48 overflow-y-auto">${sensors.map(x => `<div class="flex gap-2 text-[11px]"><span class="flex-1 min-w-0 truncate text-ink/60">${escapeHtml(x.name)}</span><span class="shrink-0">${escapeHtml(x.state)}${x.unit ? ' ' + escapeHtml(x.unit) : ''}</span></div>`).join('')}</div>
      </details>` : ''}
    </div>`;
}

function smartVacPayload(a) {
const ha = normalizeSmartHa(a.ha);
ha.kind = 'segments';
ha.entity = smartEditStatusEntity;
ha.service = 'vacuum.send_command';
ha.data = {};
ha.dataText = '';
const info = smartVacCurrent();
if (info) {
if (info.rooms && info.rooms.length) {
ha.roomMap = {};
info.rooms.slice(0, 60).forEach(r => { ha.roomMap[String(r.id)] = String(r.name); });
}
ha.waterEntity = info.water ? info.water.id : '';
ha.mopModeEntity = info.mopMode ? info.mopMode.id : '';
}
if (ha.mode === 'mop') ha.fan = '';
if (ha.mode === 'vac') { ha.water = ''; ha.mopMode = ''; }
return ha;
}
async function openSmartDeviceModal(existingId) {
editingSmartDeviceId = existingId || null;
const d = existingId ? smartDevices.find(x => x.id === existingId) : null;
const type = SMART_DEVICE_TYPES.find(t => t.id === (d ? smartTypeId(d.type) : 'vacuum'));
const haOk = !!(smartStatus && smartStatus.ha && smartStatus.ha.connected);
smartEditType = type.id;
smartEditIcon = d ? d.icon : type.icon;

smartEditSystem = d ? smartSystem(d) : (haOk ? 'ha' : 'shortcut');
smartEditStatusEntity = d ? d.statusEntity || '' : '';
smartEditActions = d ? d.actions.map(a => ({ ...a, ha: { ...normalizeSmartHa(a.ha) } })) : smartDefaultActions(type.id, smartEditSystem);
document.getElementById('smartDeviceModalTitle').textContent = d ? tk('smart.editDevice') : tk('smart.newDevice');
document.getElementById('smartDeviceName').value = d ? d.name : type.label;
document.getElementById('smartDeviceStatus').textContent = '';
document.getElementById('deleteSmartDeviceBtn').classList.toggle('hidden', !d);
renderSmartSystemPicker();
renderSmartTypePicker();
renderSmartIconPicker();
renderSmartActionEditor();
document.getElementById('smartDeviceModal').classList.remove('hidden');
armModalSnapshot('smartDeviceModal');
if (smartEditSystem === 'ha' && !smartHaEntities) {
await loadSmartHaEntities();
renderSmartActionEditor();
armModalSnapshot('smartDeviceModal');
}
}
function closeSmartDeviceModal() { document.getElementById('smartDeviceModal').classList.add('hidden'); }
document.getElementById('cancelSmartDevice').addEventListener('click', () => attemptCloseModal('smartDeviceModal', closeSmartDeviceModal));
wireModalOutsideClick('smartDeviceModal', closeSmartDeviceModal);
document.getElementById('addSmartActionBtn').addEventListener('click', () => {
smartReadActionInputs();
const isNew = smartNewAction('', smartEditType, smartEditSystem);
const id = isNew.id;
smartEditActions.push(isNew);
renderSmartActionEditor();
const input = document.querySelector(`#smartDeviceActions [data-aid="${id}"] [data-field="label"]`);
if (input) input.focus();
});
document.getElementById('saveSmartDevice').addEventListener('click', async () => {
smartReadActionInputs();
const status = document.getElementById('smartDeviceStatus');
const name = document.getElementById('smartDeviceName').value.trim();
if (!name) { status.textContent = tk('common.needName'); return; }
const named = smartEditActions.filter(a => a.label);
if (!named.length) { status.textContent = tk('smart.needAction'); return; }
if (smartEditActions.some(a => !a.label && (a.shortcut || (a.ha && a.ha.entity)))) { status.textContent = tk('smart.needActionNames'); return; }
let actions;
try {
actions = named.map(a => {
let ha = normalizeSmartHa(a.ha);
if (smartEditSystem === 'ha' && smartEditType === 'vacuum' && ha.kind === 'segments') {
if (!/^vacuum\./.test(smartEditStatusEntity)) throw new Error(tk('smart.actionPickVacuum', { action: a.label }));
ha = smartVacPayload(a);
} else {
ha.kind = '';
if (smartEditSystem === 'ha') {
try { ha.data = smartComposeHaData(ha); }
catch (err) { throw new Error(tk('smart.actionError', { action: a.label, error: err instanceof SyntaxError ? tk('smart.invalidJson') : err.message })); }
}
}
return { id: a.id, label: a.label, shortcut: a.shortcut || '', minutes: smartMinutes(a.minutes), ha };
});
} catch (err) {
status.textContent = err.message;
return;
}
const device = {
id: editingSmartDeviceId || smartNewId('sd'), name, icon: smartEditIcon, type: smartEditType,
system: smartEditSystem, statusEntity: smartEditSystem === 'ha' ? smartEditStatusEntity : '', actions,
};
if (editingSmartDeviceId) smartDevices = smartDevices.map(d => d.id === editingSmartDeviceId ? device : d);
else smartDevices.push(device);
stripSmartRefs();
await persistState();
closeSmartDeviceModal();
renderSmartDeviceList();
refreshOpenSmartPicker();
renderSettingsSmartStatus();
renderTasks();
});
document.getElementById('deleteSmartDeviceBtn').addEventListener('click', async () => {
if (!editingSmartDeviceId) return;
const d = smartDevices.find(x => x.id === editingSmartDeviceId);
if (!d || !confirm(tk('smart.confirmDelete', { name: d.name }))) return;
undoBegin(d.name);
smartDevices = smartDevices.filter(x => x.id !== editingSmartDeviceId);
stripSmartRefs();
await persistState();
closeSmartDeviceModal();
renderSmartDeviceList();
refreshOpenSmartPicker();
renderSettingsSmartStatus();
renderTasks();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('smarthome');

;
/* js/events.js */





const REPEAT_UNIT_LABELS = {
get daily() { return tk('repeat.unit.days'); },
get weekly() { return tk('repeat.unit.weeks'); },
get monthly() { return tk('repeat.unit.months'); },
get yearly() { return tk('repeat.unit.years'); },
};



let lastEventDurationMs = 60 * 60000;
function getEventStartDT() {
const d = document.getElementById('eventStartDate').value;
if (!d) return null;
const allDay = document.getElementById('eventAllDay').checked;
const t = allDay ? '00:00' : (document.getElementById('eventStartTime').value || '00:00');
return new Date(d + 'T' + t + ':00');
}
function getEventEndDT() {
const d = document.getElementById('eventEndDate').value;
if (!d) return null;
const allDay = document.getElementById('eventAllDay').checked;
const t = allDay ? '00:00' : (document.getElementById('eventEndTime').value || '00:00');
return new Date(d + 'T' + t + ':00');
}
function setEventEndDT(dt) {
const pad = n => String(n).padStart(2, '0');
document.getElementById('eventEndDate').value = `${dt.getFullYear()}-${pad(dt.getMonth() + 1)}-${pad(dt.getDate())}`;
document.getElementById('eventEndTime').value = `${pad(dt.getHours())}:${pad(dt.getMinutes())}`;
}
function handleEventStartChange() {
const start = getEventStartDT();
if (!start) return;
setEventEndDT(new Date(start.getTime() + lastEventDurationMs));
}
function handleEventEndChange() {
const start = getEventStartDT();
const end = getEventEndDT();
if (!start || !end) return;
if (end <= start) {

setEventEndDT(new Date(start.getTime() + lastEventDurationMs));
} else {
lastEventDurationMs = end - start;
}
}
['eventStartDate', 'eventStartTime'].forEach(id => document.getElementById(id).addEventListener('change', handleEventStartChange));
['eventEndDate', 'eventEndTime'].forEach(id => document.getElementById(id).addEventListener('change', handleEventEndChange));
function updateEventAllDayFields() {
const allDay = document.getElementById('eventAllDay').checked;
document.getElementById('eventStartTime').classList.toggle('hidden', allDay);
document.getElementById('eventStartTimeLabel').classList.toggle('hidden', allDay);
document.getElementById('eventEndTime').classList.toggle('hidden', allDay);
document.getElementById('eventEndTimeLabel').classList.toggle('hidden', allDay);
}
document.getElementById('eventAllDay').addEventListener('change', updateEventAllDayFields);
document.getElementById('eventRepeatSelect').addEventListener('change', () => {
const val = document.getElementById('eventRepeatSelect').value;
document.getElementById('eventRepeatOptions').classList.toggle('hidden', val === 'none');
if (val !== 'none') document.getElementById('eventRepeatUnitLabel').textContent = REPEAT_UNIT_LABELS[val];
});
function renderEventAssigneeChips() {
const wrap = document.getElementById('eventAssigneeChips');
wrap.innerHTML = '';
members.forEach(m => {
const isActive = pendingEventAssignees.includes(m.id);
const chip = document.createElement('button');
chip.type = 'button';
chip.className = 'inline-flex items-center gap-1.5 pl-0.5 pr-2.5 py-0.5 rounded-full text-xs font-medium bg-ink/5 transition' + (isActive ? ' ring-2 ring-offset-1 ring-ink/70' : '');
chip.innerHTML = `<span class="w-6 h-6 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span><span>${escapeHtml(memberLabel(m))}</span>`;
chip.addEventListener('click', () => {
if (pendingEventAssignees.includes(m.id)) pendingEventAssignees = pendingEventAssignees.filter(id => id !== m.id);
else pendingEventAssignees.push(m.id);
renderEventAssigneeChips();
});
wrap.appendChild(chip);
});
evDrawRides(); 
}
let editingEventHref = null;
let editingEventUid = null;
let editingEventNotes = ''; 


function fillEventForm(data) {
document.getElementById('eventTitleInput').value = data.title || '';
document.getElementById('eventLocationInput').value = data.location || '';
document.getElementById('eventNotesInput').value = data.notes || '';
document.getElementById('eventUrlInput').value = data.url || '';
pendingEventAssignees = data.assigneeIds ? [...data.assigneeIds] : [];
evRides = { bring: '', pickup: '', ...(data.rides || {}) };
evClashReset();
renderEventAssigneeChips();
document.getElementById('eventAllDay').checked = !!data.allDay;
document.getElementById('eventStartDate').value = data.startDate || '';

const slot = zrNewSlot(data.startDate, 60);
document.getElementById('eventStartTime').value = data.startTime || slot.startTime;
document.getElementById('eventEndDate').value = data.endDate || '';
document.getElementById('eventEndTime').value = data.endTime || (data.startTime ? zrPad((Number(data.startTime.slice(0, 2)) + 1) % 24) + data.startTime.slice(2, 5) : slot.endTime);
updateEventAllDayFields();
const startDT = getEventStartDT(), endDT = getEventEndDT();
lastEventDurationMs = (startDT && endDT && endDT > startDT) ? (endDT - startDT) : 60 * 60000;
document.getElementById('eventRepeatSelect').value = data.repeat || 'none';
document.getElementById('eventRepeatOptions').classList.toggle('hidden', !data.repeat || data.repeat === 'none');
if (data.repeat && data.repeat !== 'none') document.getElementById('eventRepeatUnitLabel').textContent = REPEAT_UNIT_LABELS[data.repeat];
document.getElementById('eventRepeatInterval').value = data.repeatInterval || 1;
document.getElementById('eventRepeatCount').value = data.repeatCount || 10;
document.getElementById('eventRepeatUntil').value = data.repeatUntil || '';
document.querySelector(`input[name="repeatEnd"][value="${data.repeatEnd || 'never'}"]`).checked = true;
document.getElementById('eventAlertSelect').value = data.alert || 'none';

const calSelect = document.getElementById('eventCalendarSelect');
const famCals = appleCalendar.selectedCalendars;
const usable = pinnCals.filter(c => !c.readOnly && !c.viewOnly); 
const sharedCals = usable.filter(c => c.shared);
const chosenCals = usable.filter(c => pinnCalForSelected(c));
const myCals = usable.filter(c => !c.shared && !pinnCalForSelected(c));
const opt = (v, l) => `<option value="${escapeHtml(v)}">${escapeHtml(l)}</option>`;
const groups = [];
if (famCals.length) groups.push([tk('event.familyCalendar'), famCals.map(n => opt(n, n))]);
const srcTag = c => c.source === 'apple' ? ' · iCloud' : c.source === 'google' ? ' · Google' : '';
if (sharedCals.length) groups.push([tk('event.groupFamily'), sharedCals.map(c => opt(PINN_CAL_PREFIX + c.id, c.name + (c.mine ? srcTag(c) : (!c.source && c.from ? ' · ' + c.from : ''))))]);
if (chosenCals.length) groups.push([tk('event.groupSelected'), chosenCals.map(c => opt(PINN_CAL_PREFIX + c.id, '👥 ' + c.name + (c.mine ? srcTag(c) : c.from ? ' · ' + c.from : '')))]);
if (myCals.length) groups.push([tk('event.groupForMe'), myCals.map(c => opt(PINN_CAL_PREFIX + c.id, '🔒 ' + c.name + srcTag(c)))]);
calSelect.innerHTML = groups.length > 1
? groups.map(g => `<optgroup label="${escapeHtml(g[0])}">${g[1].join('')}</optgroup>`).join('')
: (groups[0] ? groups[0][1].join('') : '');
const calValues = [...famCals, ...usable.map(c => PINN_CAL_PREFIX + c.id)];

if (data.calendarName && !calValues.includes(data.calendarName)) {
calSelect.insertAdjacentHTML('afterbegin', opt(data.calendarName, calendarLabel(data.calendarName)));
calValues.unshift(data.calendarName);
}
const hasCalendars = calValues.length > 0;
document.getElementById('eventNoCalendarHint').classList.toggle('hidden', hasCalendars);
calSelect.classList.toggle('hidden', !hasCalendars);
document.getElementById('saveAddEvent').disabled = !hasCalendars;
if (data.calendarName && calValues.includes(data.calendarName)) calSelect.value = data.calendarName;
document.getElementById('addEventStatus').textContent = '';
evCheckSoon();
}


function evSegSet(mode) {
const poll = mode === 'poll' && !document.getElementById('addEventSeg').classList.contains('pa-off');
document.querySelectorAll('#addEventSeg [data-evseg]').forEach(b => {
const on = b.dataset.evseg === (poll ? 'poll' : 'event');
b.classList.toggle('is-on', on);
b.setAttribute('aria-selected', on ? 'true' : 'false');
});
document.getElementById('addEventFormPane').classList.toggle('hidden', poll);
const pane = document.getElementById('addEventPollPane');
pane.classList.toggle('hidden', !poll);
document.getElementById('addEventModalTitle').textContent = tk(poll ? 'poll.title' : (editingEventHref ? 'event.edit' : 'event.new'));
if (poll && typeof paCall === 'function') paCall('calendar.pollPane', pane);
}
document.getElementById('addEventSeg').addEventListener('click', (e) => {
const b = e.target.closest('[data-evseg]');
if (b) evSegSet(b.dataset.evseg);
});
function openAddEventModal() {
editingEventHref = null;
editingEventUid = null;
editingEventNotes = '';
document.getElementById('addEventSeg').classList.remove('hidden');
evSegSet('event');
document.getElementById('addEventModalTitle').textContent = tk('event.new');
document.getElementById('saveAddEvent').textContent = tk('event.createInCalendar');
quickFieldReset('event');
const d = new Date(); d.setDate(d.getDate() + dayOffset);

fillEventForm(zrNewSlot(isoDate(d), 60));
document.getElementById('addEventModal').classList.remove('hidden');
armModalSnapshot('addEventModal');
}
document.getElementById('openAddEventModalBtn').addEventListener('click', () => openAddEventModal());

document.getElementById('dayListToggleBtn').addEventListener('click', () => clnCycleMode());
function closeAddEventModal() { document.getElementById('addEventModal').classList.add('hidden'); }
document.getElementById('cancelAddEvent').addEventListener('click', () => attemptCloseModal('addEventModal', closeAddEventModal));
wireModalOutsideClick('addEventModal', closeAddEventModal);

function parseAlarmTriggerToMinutes(triggerLine) {
const m = triggerLine.match(/-PT(\d+)([MH])/);
if (m) return String(m[2] === 'H' ? parseInt(m[1], 10) * 60 : parseInt(m[1], 10));
if (/:PT0S\s*$/.test(triggerLine) || /:P0D\s*$/.test(triggerLine)) return '0';
return 'none';
}


function parseRawEventForEdit(icsText) {
const lines = unfoldICS(icsText).split('\n');
const result = {
uid: '', title: '', location: '', notes: '', url: '', allDay: false,
startDate: '', startTime: '09:00', endDate: '', endTime: '10:00',
repeat: 'none', repeatInterval: 1, repeatEnd: 'never', repeatCount: 10, repeatUntil: '',
alert: 'none', assigneeIds: [], rides: { bring: '', pickup: '' },
};
let dtStart = null, dtEnd = null, inAlarm = false;
for (const rawLine of lines) {
const line = rawLine.trim();
if (line === 'BEGIN:VALARM') { inAlarm = true; continue; }
if (line === 'END:VALARM') { inAlarm = false; continue; }
if (inAlarm) {
if (line.startsWith('TRIGGER')) result.alert = parseAlarmTriggerToMinutes(line);
continue;
}
if (line.startsWith('UID')) result.uid = line.slice(line.indexOf(':') + 1).trim();
else if (line.startsWith('SUMMARY')) result.title = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('LOCATION')) result.location = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('DESCRIPTION')) result.notes = unescapeICSText(line.slice(line.indexOf(':') + 1));
else if (line.startsWith('URL')) result.url = line.slice(line.indexOf(':') + 1).trim();
else if (line.startsWith('RRULE')) {
const rule = parseRRule(line.slice(line.indexOf(':') + 1));
const freqMap = { DAILY: 'daily', WEEKLY: 'weekly', MONTHLY: 'monthly', YEARLY: 'yearly' };
result.repeat = freqMap[rule.FREQ] || 'none';
result.repeatInterval = rule.INTERVAL ? parseInt(rule.INTERVAL, 10) : 1;
if (rule.COUNT) { result.repeatEnd = 'count'; result.repeatCount = parseInt(rule.COUNT, 10); }
else if (rule.UNTIL) { result.repeatEnd = 'until'; result.repeatUntil = rule.UNTIL.slice(0, 4) + '-' + rule.UNTIL.slice(4, 6) + '-' + rule.UNTIL.slice(6, 8); }
}
else if (line.startsWith('DTSTART')) dtStart = parseICSDateField(line);
else if (line.startsWith('DTEND')) dtEnd = parseICSDateField(line);
}
if (dtStart) {
result.allDay = !dtStart.time;
result.startDate = dtStart.date;
if (dtStart.time) result.startTime = dtStart.time;
}
if (dtEnd) {
result.endDate = dtEnd.date;
if (dtEnd.time) result.endTime = dtEnd.time;
if (result.allDay) {

const dEnd = new Date(result.endDate + 'T00:00:00');
dEnd.setDate(dEnd.getDate() - 1);
const pad = n => String(n).padStart(2, '0');
result.endDate = `${dEnd.getFullYear()}-${pad(dEnd.getMonth() + 1)}-${pad(dEnd.getDate())}`;
}
}

result.rides = ridesOfText(result.notes);
result.notes = PINN_TEXTKERN.rides.strip(result.notes);
if (parseAssignLine(result.notes).found) {
result.assigneeIds = membersOfAssignLine(result.notes).map(m => m.id);
result.notes = stripAssignedLine(result.notes);
}
return result;
}
async function openEditEventModal(ev) {
if (ev && ev.pinnHoliday === 'trip' && ev.pinnTripList) { setView('lists'); lsOpenList(ev.pinnTripList); return; } 
if (ev && ev.pinnHoliday) return; 
if (!ev || !ev.pinnHref) {
alert(tk('event.notEditable'));
return;
}
if (pinnCalViewOnly(ev.pinnCalName)) { alert(tk('srv.calViewOnly', { name: pinnCalByName(ev.pinnCalName).name })); return; }
closeEventDetail();
evSegSet('event');
quickFieldReset('');
document.getElementById('addEventSeg').classList.add('hidden'); 
document.getElementById('addEventModalTitle').textContent = tk('event.loading');
document.getElementById('saveAddEvent').disabled = true;
document.getElementById('addEventModal').classList.remove('hidden');
try {
let ics;
try {
ics = await loadEventIcsForEdit(ev.pinnHref); 
} catch (loadErr) {
alert(tk('event.loadFailed', { error: loadErr.message }));
document.getElementById('addEventModal').classList.add('hidden');
return;
}
const parsed = parseRawEventForEdit(ics);
editingEventHref = ev.pinnHref;
editingEventUid = parsed.uid;
editingEventNotes = evNotes('', [], parsed.rides);
parsed.calendarName = ev.pinnCalName || '';
fillEventForm(parsed);
document.getElementById('addEventModalTitle').textContent = tk('event.edit');
document.getElementById('saveAddEvent').textContent = tk('common.saveChanges');
armModalSnapshot('addEventModal');
} catch (err) {
alert(tk('common.connectionFailed'));
document.getElementById('addEventModal').classList.add('hidden');
} finally {
document.getElementById('saveAddEvent').disabled = false;
}
}
document.getElementById('eventDetailEditBtn').addEventListener('click', (e) => {
e.stopPropagation();
if (currentDetailEvent) openEditEventModal(currentDetailEvent);
});
document.getElementById('saveAddEvent').addEventListener('click', async () => {
const title = document.getElementById('eventTitleInput').value.trim();
if (!title) return;
const statusEl = document.getElementById('addEventStatus');
const payload = evFormPayload(); 
if (!payload.calendarName) {
statusEl.textContent = tk('event.setupCalendarFirst');
return;
}
if (!payload.startDate || !payload.endDate) {
statusEl.textContent = tk('event.needDates');
return;
}

if (!evClashOk(payload)) return;
if (editingEventHref) payload.ridesBefore = editingEventNotes;


const isEditing = !!editingEventHref;
if (isEditing) queueEventUpdate(editingEventHref, editingEventUid, payload);
else queueEventCreate(payload);
statusEl.textContent = '';
document.getElementById('addEventModal').classList.add('hidden');
rebuildEvents();
renderCalendar();
renderTasks();

if (typeof paEmit === 'function') paEmit('event.saved', { title: payload.title, date: payload.startDate, time: payload.startTime || '', endDate: payload.endDate, endTime: payload.endTime || '', allDay: !!payload.allDay, isNew: !isEditing });
await flushOutbox();
notifyIfQueuedOffline();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('events');

;
/* js/clashes.js */


const EV_CLASH_DAYS = 12;
const EV_RIDE_MIN = 20; 
const EV_CLASH_MAX = 4; 
let evRides = { bring: '', pickup: '' }; 
let evClashSeen = ''; 
 
function rideIsChild(m) {
if (!m) return false;
if (memberIsChild(m) || isKidPageEnabled(m)) return true;
const role = String(m.role || '').trim().toLowerCase();
return !!role && tk('ride.childRoles').split(',').map(x => x.trim()).includes(role);
}
function rideAdults() { return members.filter(m => !rideIsChild(m)); }
function rideNeeded(ids) { return (ids || []).some(id => rideIsChild(memberById(id))) && rideAdults().length > 0; }
function rideMemberByName(name) {
const n = String(name || '').toLowerCase();
return n ? members.find(m => String(memberLabelRaw(m) || '').toLowerCase() === n || String(m.name || '').toLowerCase() === n) || null : null;
}
function ridesOfText(text) {
const r = PINN_TEXTKERN.rides.parse(text);
const b = rideMemberByName(r.bring), p = rideMemberByName(r.pickup);
return { bring: b ? b.id : '', pickup: p ? p.id : '' };
}

function evNotes(text, assigneeIds, rides) {
const lines = [];
const add = (kind) => { const m = rides && rides[kind] ? memberById(rides[kind]) : null; if (m) lines.push(PINN_TEXTKERN.rides.line(kind, tk('ride.' + kind), memberLabelRaw(m))); };
add('bring');
add('pickup');
const names = (assigneeIds || []).map(id => memberLabelRaw(memberById(id))).filter(Boolean);
if (names.length) lines.push(buildAssignLine(names));
return [String(text || '').trim(), lines.join('\n')].filter(Boolean).join('\n\n');
}

function evPayload(p, calendarName) {
return {
title: p.title, calendarName: calendarName || p.calendarName || '', allDay: !!p.allDay,
startDate: p.startDate, startTime: p.startTime || '', endDate: p.endDate || p.startDate, endTime: p.endTime || '',
location: p.location || '', notes: evNotes(p.notes, p.assigneeIds, p.rides), url: p.url || '',
repeat: p.repeat || 'none', repeatInterval: p.repeatInterval || 1, repeatEnd: p.repeatEnd || 'never', repeatCount: p.repeatCount || 1, repeatUntil: p.repeatUntil || '',
alert: p.alert || 'none',
};
}
 
function evMin(t) { return toMinutes(t); }

function evBusy(ev, from, to) {
if (!ev.time || ev.fullDayFiller || ev.pinnHoliday) return [];
const s = evMin(ev.time), e = ev.endTime ? evMin(ev.endTime) : Math.min(s + 60, 1440);
const end = e > s ? e : s + 15;
const out = [];
if (s < to && from < end) getAssignedMembersForEvent(ev).forEach(m => out.push(m.id));
const r = ridesOfText(ev.description);
if (r.bring && s - EV_RIDE_MIN < to && from < s + 5) out.push(r.bring);
if (r.pickup && end - 5 < to && from < end + EV_RIDE_MIN) out.push(r.pickup);
return out;
}

function evClashes(payload, ownHref) {
if (!payload || payload.allDay || !payload.startDate || !payload.startTime) return [];
let dates = [];
try { dates = parseICS(buildLocalEventIcs(payload, 'clash', 'clash')); } catch (e) { return []; }
const today = isoDate(new Date());
dates = dates.filter(d => d.time && !d.fullDayFiller && d.date >= (payload.repeat && payload.repeat !== 'none' ? today : payload.startDate)).slice(0, EV_CLASH_DAYS);
const whom = membersOfAssignLine(payload.notes);
const rides = ridesOfText(payload.notes);
const child = rideNeeded(whom.map(m => m.id));
if (!whom.length && !rides.bring && !rides.pickup) return [];
const wanted = new Set(dates.map(d => d.date));
const byDay = new Map();
events.forEach(e => { if (wanted.has(e.date) && e.pinnHref !== ownHref && isEventVisibleAsCalendarEntry(e)) { if (!byDay.has(e.date)) byDay.set(e.date, []); byDay.get(e.date).push(e); } });
const out = [];
const seen = new Set();
const say = (key, text) => { if (!seen.has(key)) { seen.add(key); out.push({ text }); } };
const day = (iso) => (dates.length > 1 ? new Date(iso + 'T00:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'numeric' }) + ' · ' : '');
const range = e => e.time + (e.endTime ? '–' + e.endTime : '');
dates.forEach(d => {
const s = evMin(d.time), en = d.endTime ? evMin(d.endTime) : s + 60;
const end = en > s ? en : s + 15;
const list = byDay.get(d.date) || [];
whom.forEach(m => list.forEach(e => {
if (evBusy(e, s, end).includes(m.id)) say('b' + m.id + e.title + e.time, day(d.date) + memberSelfTk(m, 'clash.busy', { title: e.title, time: range(e) }));
}));
[['bring', s - EV_RIDE_MIN, s + 5], ['pickup', end - 5, end + EV_RIDE_MIN]].forEach(([kind, from, to]) => {
const driver = rides[kind] ? memberById(rides[kind]) : null;
if (driver) {
if (whom.some(m => m.id === driver.id)) return; 
const e = list.find(x => evBusy(x, from, to).includes(driver.id));
if (e) say('r' + kind + e.title + e.time, day(d.date) + memberSelfTk(driver, 'clash.drive', { title: e.title, time: range(e) }));
} else if (child) {
const adults = rideAdults();
if (whom.some(m => adults.includes(m))) return;
const busy = new Set(list.flatMap(x => evBusy(x, from, to)));
if (adults.every(a => busy.has(a.id))) say('n' + kind, day(d.date) + tk(kind === 'bring' ? 'clash.nobodyBrings' : 'clash.nobodyPicksUp'));
}
});
});
return out;
}
function evClashBox(box, list) {
if (!box) return;
box.classList.toggle('hidden', !list.length);
box.replaceChildren();
if (!list.length) return;
const head = document.createElement('b');
head.textContent = '⚠️ ' + tk('clash.title');
box.append(head);
list.slice(0, EV_CLASH_MAX).forEach(x => { const p = document.createElement('div'); p.textContent = x.text; box.append(p); });
if (list.length > EV_CLASH_MAX) { const p = document.createElement('div'); p.textContent = '+' + (list.length - EV_CLASH_MAX); box.append(p); }
}
 
function evFormPayload() {
const v = id => document.getElementById(id).value;
return {
title: v('eventTitleInput').trim(), calendarName: v('eventCalendarSelect'), allDay: document.getElementById('eventAllDay').checked,
startDate: v('eventStartDate'), startTime: v('eventStartTime'), endDate: v('eventEndDate'), endTime: v('eventEndTime'),
location: v('eventLocationInput').trim(), notes: evNotes(v('eventNotesInput'), pendingEventAssignees, rideNeeded(pendingEventAssignees) ? evRides : null), url: v('eventUrlInput').trim(),
repeat: v('eventRepeatSelect'), repeatInterval: parseInt(v('eventRepeatInterval'), 10) || 1,
repeatEnd: document.querySelector('input[name="repeatEnd"]:checked').value, repeatCount: parseInt(v('eventRepeatCount'), 10) || 1, repeatUntil: v('eventRepeatUntil'),
alert: v('eventAlertSelect'),
};
}
function evDrawRides() {
const box = document.getElementById('eventRideBox');
const on = rideNeeded(pendingEventAssignees);
box.classList.toggle('hidden', !on);
if (!on) return;
['bring', 'pickup'].forEach(kind => {
const sel = document.getElementById(kind === 'bring' ? 'eventRideBring' : 'eventRidePickup');
sel.replaceChildren(new Option('–', ''), ...rideAdults().map(m => new Option(memberLabel(m), m.id)));
sel.value = memberById(evRides[kind]) ? evRides[kind] : '';
});
}
let evCheckTimer = 0;
function evCheckSoon() {
clearTimeout(evCheckTimer);
evCheckTimer = setTimeout(() => {
if (document.getElementById('addEventModal').classList.contains('hidden')) return;
evClashBox(document.getElementById('eventClashBox'), evClashes(evFormPayload(), editingEventHref));
}, 120);
}

function evClashOk(payload) {
const list = evClashes(payload, editingEventHref);
const sig = list.map(x => x.text).join('|');
if (!sig || sig === evClashSeen) return true;
evClashSeen = sig;
const box = document.getElementById('eventClashBox');
evClashBox(box, list);
document.getElementById('saveAddEvent').textContent = tk('clash.saveAnyway');
box.classList.remove('is-new');
void box.offsetWidth;
box.classList.add('is-new');
box.scrollIntoView({ block: 'center', behavior: 'smooth' });
return false;
}
function evClashReset() { evClashSeen = ''; evClashBox(document.getElementById('eventClashBox'), []); }
document.getElementById('eventRideBring').addEventListener('change', (e) => { evRides.bring = e.target.value; });
document.getElementById('eventRidePickup').addEventListener('change', (e) => { evRides.pickup = e.target.value; });
document.getElementById('addEventFormPane').addEventListener('change', evCheckSoon);
document.getElementById('eventAssigneeChips').addEventListener('click', evCheckSoon);

(window.PINN_PARTS = window.PINN_PARTS || []).push('clashes');

;
/* js/quickentry.js */


const LS_QUICK_CAL = 'pinn.quickCalendar'; 
let quickWordsFor = '';
let quickW = null;
 
function quickWords() {
const lang = PINN_I18N.language.code;
if (quickW && quickWordsFor === lang) return quickW;
const w = {};
tk('quick.words').split('|').forEach(part => {
const i = part.indexOf('=');
if (i > 0) w[part.slice(0, i).trim()] = part.slice(i + 1);
});
const list = v => String(v || '').split(',').map(x => x.trim().toLowerCase()).filter(Boolean);
const out = {};
Object.keys(w).forEach(k => { out[k] = k === 'days' ? w[k].split(';').map(list) : list(w[k]); });
'today tomorrow dayAfter every daily weekly monthly yearly in later unitDay unitWeek unitMonth unitYear on at of next clock pm am to half and prep me'.split(' ').forEach(k => { out[k] = out[k] || []; });
out.days = out.days || [];
const loc = PINN_I18N.language.locale;
out.months = [...Array(12)].map((_, i) => {
const d = new Date(2024, i, 15);
const names = new Set();
[{ month: 'long' }, { month: 'long', day: 'numeric' }, { month: 'short', day: 'numeric' }].forEach(o => {
try { new Intl.DateTimeFormat(loc, o).formatToParts(d).forEach(p => { if (p.type === 'month' && /\p{L}{3}/u.test(p.value)) names.add(p.value.toLowerCase().replace(/\.$/, '')); }); } catch (e) {   }
});
return [...names];
});
let order = 'dm';
try { const p = new Intl.DateTimeFormat(loc, { day: 'numeric', month: 'numeric' }).formatToParts(new Date(2024, 0, 15)).map(x => x.type); order = p.indexOf('month') < p.indexOf('day') ? 'md' : 'dm'; } catch (e) {   }
out.order = order;
out.cjk = ['zh', 'ja', 'ko'].includes(lang);
quickW = out;
quickWordsFor = lang;
return out;
}
const quickEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&').replace(/\s+/g, '\\s+');
function quickAny(list) { return list && list.length ? '(?:' + [...list].sort((a, b) => b.length - a.length).map(quickEsc).join('|') + ')' : '(?!)'; }
 

function quickParse(text, now) {
const W = quickWords();
const today = now || new Date();
const out = { title: '', date: '', time: '', endTime: '', repeat: 'none', every: 1, people: [], all: false };
let s = ' ' + String(text || '').replace(/\s+/g, ' ').trim() + ' ';
const HOLE = '\u0001'; 
const L = W.cjk ? '()' : '(^|[^\\p{L}\\p{N}])', R = W.cjk ? '' : '(?![\\p{L}\\p{N}])';

const take = (body, fn) => {
const m = new RegExp(L + body + R, 'iu').exec(s);
if (!m || (fn && fn(m.slice(2)) === false)) return false;
s = s.slice(0, m.index) + (m[1] || '') + ' ' + HOLE + ' ' + s.slice(m.index + m[0].length);
return true;
};
const day = (n) => { const d = new Date(today.getFullYear(), today.getMonth(), today.getDate() + n); return isoDate(d); };
const on = '(?:' + quickAny(W.on) + '\\s*)?', at = '(?:' + quickAny(W.at) + '\\s*)?';
const hm = (h, m) => (h >= 0 && h < 24 && m >= 0 && m < 60 ? pad2(h) + ':' + pad2(m) : '');
 
const dayAny = quickAny(W.days.flat());
const dayIndex = (word) => W.days.findIndex(l => l.includes(String(word).toLowerCase().replace(/\s+/g, ' ')));
const units = [['daily', W.unitDay], ['weekly', W.unitWeek], ['monthly', W.unitMonth], ['yearly', W.unitYear]];
let weekday = -1;
if (take(quickAny(W.every) + '\\s*(' + dayAny + ')', ([d]) => { weekday = dayIndex(d); })) out.repeat = 'weekly';
else if (!units.some(([rep, u]) => take(quickAny(W.every) + '\\s*(\\d{1,2})\\s*' + quickAny(u), ([n]) => { out.repeat = rep; out.every = Math.max(1, Number(n)); }) || take(quickAny(W.every) + '\\s*' + quickAny(u), () => { out.repeat = rep; }))) {
units.some(([rep]) => take(quickAny(W[rep]), () => { out.repeat = rep; }));
}
 
const monthAny = quickAny(W.months.flat());
const monthOf = (word) => W.months.findIndex(l => l.includes(String(word).toLowerCase()));
const setDate = (d, m, y) => {
let year = y ? Number(String(y).length === 2 ? '20' + y : y) : today.getFullYear();
let dt = new Date(year, m - 1, d);
if (dt.getMonth() !== m - 1 || dt.getDate() !== Number(d)) return false;
if (!y && isoDate(dt) < day(0)) dt = new Date(++year, m - 1, d);
out.date = isoDate(dt);
return true;
};
const found = take(on + '(\\d{4})-(\\d{1,2})-(\\d{1,2})', ([y, m, d]) => setDate(Number(d), Number(m), y))
|| take('(?:(\\d{4})\\s*[年년]\\s*)?(\\d{1,2})\\s*[月월]\\s*(\\d{1,2})\\s*[日号일]', ([y, m, d]) => setDate(Number(d), Number(m), y))
|| take(on + '(\\d{1,2})(?:\\.|º|er|e|st|nd|rd|th)?\\s*(?:' + quickAny(W.of) + '\\s*)?(' + monthAny + ')\\.?(?:\\s+(\\d{4}))?', ([d, m, y]) => setDate(Number(d), monthOf(m) + 1, y))
|| take(on + '(' + monthAny + ')\\.?\\s+(\\d{1,2})(?:st|nd|rd|th|\\.)?(?:,?\\s+(\\d{4}))?', ([m, d, y]) => setDate(Number(d), monthOf(m) + 1, y))
|| take(on + '(\\d{1,2})\\.\\s?(\\d{1,2})\\.(?:\\s?(\\d{4}|\\d{2}(?!\\s*[:.\\d])))?', ([d, m, y]) => setDate(Number(d), Number(m), y))
|| take(on + '(\\d{1,2})[/-](\\d{1,2})(?:[/-](\\d{4}|\\d{2}))?', ([a, b, y]) => { 
if (/-/.test(s.slice(0)) && !/\//.test(s) && !y) return false;
return W.order === 'md' ? setDate(Number(b), Number(a), y) : setDate(Number(a), Number(b), y);
});
if (!found) {
const rel = [[W.dayAfter, 2], [W.tomorrow, 1], [W.today, 0]].some(([w, n]) => take(quickAny(w), () => { out.date = day(n); }));
if (!rel) {
const step = (u, days) => take(quickAny(W.in) + '\\s*(\\d{1,3})\\s*' + quickAny(u), ([n]) => { out.date = day(Number(n) * days); })
|| take('(\\d{1,3})\\s*' + quickAny(u) + '\\s*' + quickAny(W.later), ([n]) => { out.date = day(Number(n) * days); });
if (!step(W.unitDay, 1) && !step(W.unitWeek, 7)) {
take(quickAny(W.in) + '\\s*(\\d{1,2})\\s*' + quickAny(W.unitMonth), ([n]) => { const d = new Date(today.getFullYear(), today.getMonth() + Number(n), today.getDate()); out.date = isoDate(d); });
}
}
}
if (!out.date && weekday < 0) take(on + '(?:' + quickAny(W.next) + '\\s*)?(' + dayAny + ')\\.?', ([d]) => { weekday = dayIndex(d); });

else if (out.date && weekday < 0) take(on + '(' + dayAny + ')[.,]?');
 
const C = quickAny(W.clock), PM = quickAny(W.pm), AM = quickAny(W.am);
const half = (h, w) => { h = Number(h); if (w === 'pm' && h < 12) h += 12; if (w === 'am' && h === 12) h = 0; return h; };
const T = '(?:(' + PM + ')|(' + AM + '))?\\s*(\\d{1,2})(?:\\s*[:.]\\s*(\\d{2}))?';
const END = '\\s*(?:(' + C + ')(?:\\s*(\\d{2}))?)?\\s*(?:(' + PM + ')|(' + AM + '))?';
const read = ([p1, a1, h, m, c, m2, p2, a2]) => ({ h: half(h, p1 || p2 ? 'pm' : a1 || a2 ? 'am' : ''), m: Number(m || m2 || 0), sure: !!(m || c || p1 || p2 || a1 || a2), half: !!(p1 || p2 || a1 || a2) });
const range = take(at + T + END + '\\s*(?:-|–|~|〜|' + quickAny(W.to) + ')\\s*' + T + END, g => {
const a = read(g.slice(0, 8)), b = read(g.slice(8, 16));
if (!a.sure && !b.sure) return false;
if (b.half && !a.half && a.h < 12 && a.h + 12 <= b.h) a.h += 12;
const x = hm(a.h, a.m), y = hm(b.h, b.m);
if (!x || !y) return false;
out.time = x; out.endTime = y;
return true;
});
if (!range) {
if (!(W.half.length && take(at + quickAny(W.half) + '\\s*(\\d{1,2})(?:\\s*' + C + ')?', ([h]) => { 
let x = Number(h) - 1;
if (x >= 0 && x < 7) x += 12;
const t = hm(x, 30);
if (!t) return false;
out.time = t;
return true;
}))) {
take(at + T + END, g => {
const a = read(g);
if (!a.sure) return false;
const t = hm(a.h, a.m);
if (!t) return false;
out.time = t;
return true;
}) || (W.at.length && take(quickAny(W.at) + '\\s*(\\d{1,2})', ([h]) => { 
let x = Number(h);
if (x > 0 && x < 7) x += 12;
const t = hm(x, 0);
if (!t) return false;
out.time = t;
return true;
}));
}
}
if (weekday >= 0) {
let n = (weekday - (today.getDay() + 6) % 7 + 7) % 7;
if (n === 0 && !(out.time && out.time > pad2(today.getHours()) + ':' + pad2(today.getMinutes()))) n = 7;
if (!out.date) out.date = day(n);
}
 
const names = [];
members.forEach(m => [m.name, memberLabelRaw(m)].forEach(n => { if (n && String(n).trim().length > 1) names.push([String(n).trim().toLowerCase(), m.id]); }));
try { const me = currentMember(); if (me) W.me.forEach(x => names.push([x, me.id])); } catch (e) {   }
names.sort((a, b) => b[0].length - a[0].length);
const link = '(?:\\s*(?:,|&|\\+|' + quickAny(W.and) + ')\\s*)?';
for (let guard = 0; guard < 12; guard++) {
const hit = names.some(([n, id]) => {
const re = new RegExp(L + quickEsc(n) + R, 'iu');
const m = re.exec(s);
if (!m) return false;
const before = s.slice(0, m.index + (m[1] || '').length), after = s.slice(m.index + m[0].length);
const clean = x => x.replace(new RegExp('^' + link, 'iu'), '').trim();
const edgeL = !before.trim() || new RegExp(HOLE + '\\s*(?:,|&|\\+|' + quickAny(W.and) + ')?\\s*$', 'iu').test(before);
const rest = clean(after);
const edgeR = !rest || rest.startsWith(HOLE) || names.some(([o]) => new RegExp('^' + quickEsc(o) + R, 'iu').test(rest));
const prep = new RegExp((W.cjk ? '' : '(?:^|[^\\p{L}])') + quickAny(W.prep) + '\\s*$', 'iu').test(before);
if (prep || (!edgeL && !edgeR)) return false;
if (!out.people.includes(id)) out.people.push(id);
s = before + ' ' + HOLE + ' ' + after;
return true;
});
if (!hit) break;
}
const allWords = quickAny([PINN_TEXTKERN.assign.WORDS[PINN_I18N.language.code] || PINN_TEXTKERN.assign.WORDS.en].map(x => x[1].toLowerCase()));
if (!out.people.length && new RegExp('(?:^|\\s|' + HOLE + ')' + allWords + '\\s*(?:' + HOLE + '|$)', 'iu').test(s)) take(allWords, () => { out.all = true; });
 
const joined = new RegExp(HOLE + '\\s*(?:,|&|\\+|' + quickAny(W.and) + ')\\s*' + HOLE, 'giu');
while (joined.test(s)) { joined.lastIndex = 0; s = s.replace(joined, HOLE); }
const title = s.split(HOLE).join(' ').replace(/\s+/g, ' ').replace(/\s+([,.;:!?])/g, '$1').replace(/^[\s,.;:–-]+|[\s,;:–-]+$/g, '');
out.title = title ? title.charAt(0).toUpperCase() + title.slice(1) : '';
out.isEvent = !!out.time || out.repeat !== 'none';
return out;
}
 
function quickPeople(p) { return p.all ? members.map(m => m.id) : p.people; }
function quickEnd(p) {
if (p.endTime) return p.endTime;
const e = toMinutes(p.time) + 60;
return e >= 1440 ? '23:59' : pad2(Math.floor(e / 60)) + ':' + pad2(e % 60);
}
function quickCalendar() {
const list = calWritableCalendars().filter(c => c.group !== 'viewOnly');
let last = '';
try { last = localStorage.getItem(LS_QUICK_CAL) || ''; } catch (e) {   }
const hit = list.find(c => c.value === last) || list.find(c => c.group === 'family') || list.find(c => c.group === 'shared') || list[0];
return hit ? hit.value : '';
}

function quickEventData(p) {
const start = p.date || isoDate(new Date());
const over = p.time && p.endTime && p.endTime <= p.time;
return {
title: p.title, assigneeIds: quickPeople(p), allDay: !p.time, startDate: start, startTime: p.time || '',
endDate: over ? addDaysToDateStr(start, 1) : start, endTime: p.time ? quickEnd(p) : '',
repeat: p.repeat, repeatInterval: p.every, repeatEnd: 'never', calendarName: quickCalendar(),
};
}
function quickOpenForm(p, asEvent) {
if (asEvent) {
openAddEventModal();
if (document.getElementById('addEventModal').classList.contains('hidden')) return;
fillEventForm(quickEventData(p));
armModalSnapshot('addEventModal');
} else {
openTaskModal();
if (document.getElementById('taskModal').classList.contains('hidden')) return;
quickFillTask(p);
armModalSnapshot('taskModal');
}
}
function quickFillTask(p) {
if (p.title) document.getElementById('taskTitleInput').value = p.title;
if (p.date) document.getElementById('taskDueDate').value = p.date;
const win = !!(p.time && p.endTime);
document.getElementById('taskTimeWindowCheckbox').checked = win;
document.getElementById('taskTimeWindowFields').classList.toggle('hidden', !win);
document.getElementById('taskFromTime').value = win ? p.time : '';
document.getElementById('taskToTime').value = win ? p.endTime : '';
taskRemindLoad('taskRemindPicker', 'task', p.time && !win ? p.time : ''); 
if (p.all) pendingTaskAssignees = [TASK_ALL];
else if (p.people.length) pendingTaskAssignees = p.people.slice();
renderTaskAssigneeOptions();
}
async function quickCreate(p, asEvent) {
if (asEvent) {
const d = quickEventData(p);
if (!d.calendarName) { quickOpenForm(p, true); return; }
const payload = evPayload(d);
queueEventCreate(payload);
rebuildEvents();
renderCalendar();
if (typeof paEmit === 'function') paEmit('event.saved', { title: payload.title, date: payload.startDate, time: payload.startTime, endDate: payload.endDate, endTime: payload.endTime, allDay: payload.allDay, isNew: true });
} else {
const ids = p.all ? [TASK_ALL] : p.people;
const win = !!(p.time && p.endTime);
const id = newRecordId();
queueTaskSave({ id, title: p.title, notes: buildAssignedNotes('', ids), dueDate: p.date || isoDate(new Date()), fromTime: win ? p.time : '', toTime: win ? p.endTime : '', remindAt: p.time && !win ? p.time : '' }, true);
taskRecordsLoaded = true;
rebuildTaskRecords();
renderTasks();
if (typeof paEmit === 'function') paEmit('task.saved', paTaskView(taskRecords.find(x => x.id === id)));
}
finShowToast(tk('quick.done', { title: p.title }));
await flushOutbox();
notifyIfQueuedOffline();
}

function quickSummary(p) {
const out = [];
if (p.date) out.push(['📅', new Date(p.date + 'T00:00:00').toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short' })]);
if (p.time) out.push(['🕒', p.time + (p.endTime ? '–' + p.endTime : '')]);
if (p.repeat !== 'none') out.push(['🔁', p.every > 1 ? tk('repeat.every') + ' ' + p.every + ' ' + REPEAT_UNIT_LABELS[p.repeat] : tk('repeat.' + p.repeat)]);
if (p.all) out.push(['👥', tk('tasks.everyone')]);
p.people.forEach(id => { const m = memberById(id); if (m) out.push(['👤', memberLabel(m)]); });
return out;
}
function quickEl(tag, cls, text) {
const el = document.createElement(tag);
if (cls) el.className = cls;
if (text !== undefined) el.textContent = text;
if (tag === 'button') el.type = 'button';
return el;
}
function quickInput(id) {
const input = quickEl('input', 'qe-input');
Object.assign(input, { id, type: 'text', maxLength: 300, autocomplete: 'off', enterKeyHint: 'done', placeholder: tk('quick.placeholder') });
input.setAttribute('aria-label', tk('quick.title'));
return input;
}
 
let quickAs = ''; 
function quickTileAvailable() { return !isCurrentUserGuest() && !childLockActive(); }
function renderQuickTile() {
const box = document.getElementById('quickTileBody');
if (!box) return;
const lang = PINN_I18N.language.code;
if (box.dataset.lang === lang) return; 
box.dataset.lang = lang;
const input = quickInput('quickTileInput');
const line = quickEl('div', 'qe-line');
const btn = quickEl('button', 'qe-add', tk('common.add'));
const chips = quickEl('div', 'qe-chips');
const clash = quickEl('div', 'clash-box hidden');
clash.id = 'quickTileClash';
line.append(input, btn);
box.replaceChildren(line, chips, clash);
const draw = () => {
const text = input.value.trim();
chips.replaceChildren();
evClashBox(clash, []);
btn.disabled = !text;
if (!text) { quickAs = ''; return null; }
const p = quickParse(text);
const ev = quickAs ? quickAs === 'event' : p.isEvent;
const kind = quickEl('button', 'qe-chip is-kind', (ev ? '📅 ' + tk('search.type.event') : '✅ ' + tk('search.type.task')) + ' ⇄');
kind.addEventListener('click', () => { quickAs = ev ? 'task' : 'event'; draw(); });
const edit = (label, cls) => { const b = quickEl('button', 'qe-chip' + (cls || ''), label); b.addEventListener('click', () => { quickOpenForm(p, ev); input.value = ''; draw(); }); return b; };
chips.append(kind, edit('✏️ ' + (p.title || tk('trash.unnamed')), ' is-title'), ...quickSummary(p).map(([i, t]) => edit(i + ' ' + t)));
if (ev) evClashBox(clash, evClashes(evPayload(quickEventData(p)), ''));
return { p, ev };
};
const go = () => {
const r = draw();
if (!r) return;
if (!r.p.title) { quickOpenForm(r.p, r.ev); return; }
input.value = '';
input.blur();
quickCreate(r.p, r.ev);
draw();
};
input.addEventListener('input', draw);
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); go(); } });
btn.addEventListener('click', go);
draw();
}
 

function quickFieldReset(kind) {
['event', 'task'].forEach(k => {
const box = document.getElementById(k + 'Quick');
if (!box) return;
if (k === kind || !kind) box.classList.toggle('hidden', k !== kind);
if (k !== kind) return;
const input = quickInput(k + 'QuickInput');
const label = quickEl('label', 'qe-label', tk('quick.title'));
label.htmlFor = input.id;
box.replaceChildren(label, input);
input.addEventListener('input', () => quickFieldApply(k, input.value));
input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); input.blur(); } });
});
}
function quickFieldApply(kind, text) {
if (!text.trim()) return;
const p = quickParse(text);
if (kind === 'task') { quickFillTask(p); return; }
const now = parseFormEvent();
const d = quickEventData(p);
if (!p.date) { d.startDate = now.startDate; d.endDate = now.endDate; }
if (!p.time && !p.date) d.allDay = now.allDay;
if (!p.time && !d.allDay) { d.startTime = now.startTime; d.endTime = now.endTime; }
fillEventForm({ ...now, ...d, assigneeIds: d.assigneeIds.length ? d.assigneeIds : now.assigneeIds, calendarName: now.calendarName });
}

function parseFormEvent() {
const f = evFormPayload();
return { ...f, notes: document.getElementById('eventNotesInput').value, assigneeIds: pendingEventAssignees.slice(), rides: { ...evRides } };
}
document.getElementById('eventCalendarSelect').addEventListener('change', (e) => { try { localStorage.setItem(LS_QUICK_CAL, e.target.value); } catch (err) {   } });

(window.PINN_PARTS = window.PINN_PARTS || []).push('quickentry');

;
/* js/views.js */




function setSidebar(open) {
sidebarOpen = open;
const sidebar = document.getElementById('sidebar');
sidebar.classList.toggle('w-64', open);
sidebar.classList.toggle('w-0', !open);

document.body.classList.toggle('sidebar-open', open);
if (open) {
const active = document.activeElement;
if (active && active !== document.body && !sidebar.contains(active)) active.blur(); 
}
const shell = document.getElementById('appShell');
if (shell) { if (open) shell.setAttribute('inert', ''); else shell.removeAttribute('inert'); }
}
document.getElementById('menuToggle').addEventListener('click', () => setSidebar(!sidebarOpen));





let sidebarSwallowClickUntil = 0;
function isOutsideSidebarOnPage(target) {
const sidebar = document.getElementById('sidebar');
if (sidebar.contains(target)) return false;

const appRoot = document.getElementById('appRoot');
return appRoot.contains(target) || target === document.body || target === document.documentElement;
}
function sidebarBlockEvent(e) {
if (e.cancelable) e.preventDefault();
e.stopPropagation();
e.stopImmediatePropagation();
}
function sidebarOutsideRelease(e) {
if (!sidebarOpen || !isOutsideSidebarOnPage(e.target)) return;
sidebarBlockEvent(e);
sidebarSwallowClickUntil = Date.now() + 600;
setSidebar(false);
}

['pointerdown', 'mousedown', 'touchstart', 'touchmove'].forEach(type => {
document.addEventListener(type, (e) => {
if (sidebarOpen && isOutsideSidebarOnPage(e.target)) sidebarBlockEvent(e);
}, { capture: true, passive: false });
});

document.addEventListener('touchend', sidebarOutsideRelease, { capture: true, passive: false });
document.addEventListener('pointerup', (e) => { if (e.pointerType !== 'touch') sidebarOutsideRelease(e); }, { capture: true });


document.addEventListener('click', (e) => {
if (Date.now() < sidebarSwallowClickUntil) {
sidebarSwallowClickUntil = 0;
if (!document.getElementById('sidebar').contains(e.target)) sidebarBlockEvent(e);
return;
}
if (!sidebarOpen || !isOutsideSidebarOnPage(e.target)) return;
sidebarBlockEvent(e);
setSidebar(false);
}, { capture: true });


(function logoToOverview() {
var logo = document.querySelector('header .pinn-logo-wrap');
if (!logo) return;
logo.style.cursor = 'pointer';
logo.addEventListener('click', function () {
if (typeof currentUser === 'function' && !currentUser()) return;
if (typeof setView === 'function' && currentView !== 'overview') setView('overview');
if (typeof sidebarOpen !== 'undefined' && sidebarOpen && typeof setSidebar === 'function') setSidebar(false);
});
})();
function setView(view) {
view = viewNew(view); 

const settingsTop = view === 'account';
if (settingsTop) view = 'settings';
if (!isViewAllowed(view)) view = firstAllowedView(); 
if (view === 'account') view = 'settings';
try { if (typeof mlsCheck === 'function') mlsCheck(view); } catch (e) {   }
const isNavigatingToNewView = view !== currentView;
if (isNavigatingToNewView && (view === 'overview' || view === 'recipes')) {
weekSliderNeedsAutoScroll = true;
}
currentView = view;
try { if (typeof paCallAll === 'function') paCallAll('view.changed', view); } catch (e) {   }
if (typeof paEmit === 'function') paEmit('view.changed', view); 
try { if (typeof nbOnView === 'function') nbOnView(); } catch (e) {   }
try { if (typeof setmOnView === 'function') setmOnView(view); } catch (e) {   }
try { if (typeof ztOnView === 'function') ztOnView(view); } catch (e) {   }
if (view !== 'overview') { expandedMealCardId = null; }
applyMealCardLayout();
const mainGrid = document.getElementById('mainGrid');
const settingsView = document.getElementById('settingsView');
const calendarSection = document.getElementById('calendarSection');
const recipeSection = document.getElementById('recipeSection');
const taskSection = document.getElementById('taskSection');
const householdSection = document.getElementById('householdSection');
const shoppingSection = document.getElementById('shoppingSection');
const financeSection = document.getElementById('financeSection');
const pantrySection = document.getElementById('pantrySection');
const documentsSection = document.getElementById('documentsSection');
const familySection = document.getElementById('familySection');
const recipeControls = document.getElementById('recipeControls');
const calendarModeToggle = document.getElementById('calendarModeToggle');
const mobileSectionTabs = document.getElementById('mobileSectionTabs');
const navView = view === 'household' ? 'tasks' : view; 
document.querySelectorAll('.nav-item').forEach(btn => {
const active = btn.dataset.view === navView;
btn.classList.toggle('bg-white/10', active);
btn.classList.toggle('border-mustard', active);
btn.classList.toggle('border-transparent', !active);
});
document.querySelectorAll('.bottom-tab-item').forEach(btn => {
btn.classList.toggle('active', btn.dataset.view === navView);
});

const addonView = typeof paViewInfo === 'function' ? paViewInfo(view) : null;

const calHost = !!(addonView && typeof paIsCalendarView === 'function' && paIsCalendarView(view));
if (typeof paHidePages === 'function') paHidePages(addonView && !calHost ? view : '');
if (typeof paCalHostSync === 'function') paCalHostSync(view);
if (addonView && !calHost) {
mainGrid.classList.add('hidden');
mobileSectionTabs.classList.add('hidden');
settingsView.classList.add('hidden');
settingsView.classList.remove('flex', 'flex-col');
overviewUndock();
famStopPolling();
paShowPage(view);
setSidebar(false);
return;
}
if (view === 'settings') {
mainGrid.classList.add('hidden');
mobileSectionTabs.classList.add('hidden');
settingsView.classList.remove('hidden');
settingsView.classList.add('flex', 'flex-col');

settingsView.classList.toggle('set-account-only', !settingsFullAccess());
if (settingsTop) { const sc = document.getElementById('settingsScroll'); if (sc) sc.scrollTop = 0; }
renderSettings();
setSidebar(false);
return;
}
settingsView.classList.add('hidden');
settingsView.classList.remove('flex', 'flex-col');
mainGrid.classList.remove('hidden');
mobileSectionTabs.classList.add('hidden');
mainGrid.style.gridTemplateRows = '';
householdSection.classList.add('hidden');
householdSection.classList.remove('flex');
shoppingSection.classList.add('hidden');
shoppingSection.classList.remove('flex');
financeSection.classList.add('hidden');
financeSection.classList.remove('flex');
pantrySection.classList.add('hidden');
pantrySection.classList.remove('flex');
documentsSection.classList.add('hidden');
documentsSection.classList.remove('flex');
familySection.classList.add('hidden');
familySection.classList.remove('flex');
if (view !== 'family') famStopPolling();


mainGrid.classList.remove('flex', 'flex-col', 'overflow-y-auto');
mainGrid.classList.add('grid');
if (view !== 'overview') mainGrid.style.gridTemplateColumns = '';
[calendarSection, taskSection, recipeSection].forEach(sec => {
sec.style.order = '';
sec.style.flex = '';
sec.style.height = '';
sec.style.gridColumn = '';
sec.style.gridRow = '';
sec.classList.remove('shrink-0', 'border-t', 'border-l');
});


OVERVIEW_DEFAULT_ORDER.filter(id => !['calendar', 'meals', 'tasks'].includes(id)).map(id => OVERVIEW_SECTION_IDS[id]).forEach(id => {
const sec = document.getElementById(id);
sec.classList.add('hidden');
sec.style.order = '';
sec.style.flex = '';
sec.style.gridColumn = '';
sec.style.gridRow = '';
sec.classList.remove('shrink-0', 'border-t', 'border-l');
});
taskSection.classList.add('border-l');

if (view !== 'overview') overviewUndock();
if (view === 'calendar' || calHost) {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
calendarSection.classList.remove('hidden', 'border-r');
recipeSection.classList.add('hidden');
taskSection.classList.add('hidden');
calendarModeToggle.classList.remove('hidden');
calendarModeToggle.classList.add('flex');
document.querySelectorAll('.calendar-only-mode').forEach(b => b.classList.remove('hidden'));


const hostMode = calHost && isNavigatingToNewView && typeof paCalHostMode === 'function' ? paCalHostMode(view) : '';
if (hostMode) { calendarMode = hostMode; dayOffset = 0; weekOffset = 0; monthOffset = 0; yearOffset = 0; }
else if (isNavigatingToNewView) calendarMode = calHost && isMobile() ? 'day' : calViewMemory('calendar').mode;
document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === calendarMode));
} else if (view === 'recipes') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
recipeSection.classList.remove('hidden');
calendarSection.classList.add('hidden');
taskSection.classList.add('hidden');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
} else if (view === 'tasks') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.remove('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
} else if (view === 'household') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.add('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
householdSection.classList.remove('hidden');
householdSection.classList.add('flex');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
renderHousehold();
} else if (view === 'lists') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.add('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
shoppingSection.classList.remove('hidden');
shoppingSection.classList.add('flex');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
initShoppingListDatesIfEmpty();


if (isNavigatingToNewView) {
currentShoppingListId = null;
currentShoppingPlanTaskId = null;
shoppingBackToPlanTaskId = null;
listsDetailId = null;
}
renderShoppingList();
} else if (view === 'pantry') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.add('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
pantrySection.classList.remove('hidden');
pantrySection.classList.add('flex');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
renderPantry();
} else if (view === 'finance') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.add('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
financeSection.classList.remove('hidden');
financeSection.classList.add('flex');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
if (isNavigatingToNewView) { finOffset = 0; finCategoryFilter = null; }
renderFinance();
loadExpenses();
} else if (view === 'documents') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.add('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
documentsSection.classList.remove('hidden');
documentsSection.classList.add('flex');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
renderDocuments();
loadDocuments();
docFlush();
} else if (view === 'family') {
mainGrid.classList.remove('lg:grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.1fr_0.8fr_0.8fr]', 'grid-cols-[1.3fr_1fr]', 'grid-cols-[1.3fr_minmax(0,1fr)]');
mainGrid.classList.add('grid-cols-1');
taskSection.classList.add('hidden');
calendarSection.classList.add('hidden');
recipeSection.classList.add('hidden');
familySection.classList.remove('hidden');
familySection.classList.add('flex');
calendarModeToggle.classList.add('hidden');
calendarModeToggle.classList.remove('flex');
if (isNavigatingToNewView) paCall('location.resetView');
renderFamily();
if (famPollWanted()) famStartPolling(); else famStopPolling();
} else {


document.querySelectorAll('.calendar-only-mode').forEach(b => b.classList.add('hidden'));
applyOverviewLayout();
renderWeatherTile();
renderBirthdayTile();
renderFamilyTile();
renderContractTile();
renderShortcutsTile();
}

document.querySelectorAll('.task-kind-tabs .ls-tab').forEach(b => {
b.classList.toggle('active', b.dataset.taskKind === view);
b.setAttribute('aria-selected', String(b.dataset.taskKind === view));
});
document.getElementById('taskKindTabsMain').classList.toggle('is-off', view !== 'tasks');
recipeControls.classList.toggle('hidden', view !== 'recipes');
recipeControls.classList.toggle('flex', view === 'recipes');
document.getElementById('addMealOverviewBtn').classList.toggle('hidden', view !== 'overview');

if (view === 'overview' || view === 'calendar' || calHost) {
dayViewDisplayMode = calViewMemory(view === 'overview' ? 'overview' : 'calendar').display;
if (typeof clnSyncModeBtn === 'function') clnSyncModeBtn();
}


if (view === 'overview' || view === 'calendar' || calHost) renderCalendar();
if (view === 'overview' || view === 'recipes') renderRecipesForCurrentView();
if (view === 'overview' || view === 'tasks') renderTasks();
setSidebar(false);
}
document.querySelectorAll('.nav-item').forEach(btn => btn.addEventListener('click', () => setView(btn.dataset.view)));
document.querySelectorAll('.task-kind-tabs .ls-tab').forEach(btn => btn.addEventListener('click', () => {
if (btn.dataset.taskKind !== currentView) setView(btn.dataset.taskKind);
}));
 
const MOBILE_BREAKPOINT = 768;



function isMobile() { return Math.min(window.innerWidth, window.innerHeight) < MOBILE_BREAKPOINT; }


function isPortraitOrientation() { return window.innerHeight > window.innerWidth; }
let mobileOverviewTab = 'calendar';
function applyMobileOverviewTab() {
const calendarSection = document.getElementById('calendarSection');
const recipeSection = document.getElementById('recipeSection');
const taskSection = document.getElementById('taskSection');
if (!isMobile() || currentView !== 'overview') return;
calendarSection.classList.toggle('hidden', mobileOverviewTab !== 'calendar');
recipeSection.classList.toggle('hidden', mobileOverviewTab !== 'recipes');
taskSection.classList.toggle('hidden', mobileOverviewTab !== 'tasks');
document.querySelectorAll('.mobile-section-tab').forEach(btn => {
const active = btn.dataset.section === mobileOverviewTab;
btn.classList.toggle('text-pine', active);
btn.classList.toggle('border-pine', active);
btn.classList.toggle('text-ink/40', !active);
btn.classList.toggle('border-transparent', !active);
});
}
document.querySelectorAll('.mobile-section-tab').forEach(btn => {
btn.addEventListener('click', () => {
mobileOverviewTab = btn.dataset.section;
applyMobileOverviewTab();
});
});


let lastKnownPortrait = isPortraitOrientation();
function updateResponsiveMode() {
const wasMobile = document.body.classList.contains('mobile-mode');
const nowMobile = isMobile();
const nowPortrait = isPortraitOrientation();
document.body.classList.toggle('mobile-mode', nowMobile);
if (wasMobile === nowMobile && lastKnownPortrait === nowPortrait) return;
lastKnownPortrait = nowPortrait;



if (currentView !== 'settings' && familyRecordId) {

let openRecipe = null;
try { const snap = resumeSnapshot(); openRecipe = snap && snap.recipe ? snap.recipe : null; } catch (e) { openRecipe = null; }
setView(currentView);
if (openRecipe) { try { resumeOpenRecipe(openRecipe).catch(() => {   }); } catch (e) {   } }
}
}





let responsiveResizeTimer = null;
let responsiveLastWidth = window.innerWidth;
let responsiveSkipped = false;
function isTypingField(el) {
if (!el || el === document.body) return false;
if (el.isContentEditable) return true;
const tag = (el.tagName || '').toLowerCase();
if (tag === 'textarea') return true;
if (tag !== 'input') return false;
const type = String(el.type || 'text').toLowerCase();
return ['button', 'checkbox', 'radio', 'range', 'color', 'file', 'submit', 'reset', 'image', 'hidden'].indexOf(type) < 0;
}
function responsiveResizeCheck() {
const width = window.innerWidth;
const sameWidth = width === responsiveLastWidth;
responsiveLastWidth = width;
if (sameWidth && isTypingField(document.activeElement)) { responsiveSkipped = true; return; }
responsiveSkipped = false;
updateResponsiveMode();
}
window.addEventListener('resize', () => {
clearTimeout(responsiveResizeTimer);
responsiveResizeTimer = setTimeout(responsiveResizeCheck, 150);
});

document.addEventListener('focusout', () => {
if (!responsiveSkipped) return;
setTimeout(() => {
if (!responsiveSkipped || isTypingField(document.activeElement)) return;
responsiveSkipped = false;
updateResponsiveMode();
}, 600);
});
function attachSwipeNavigation(el) {
let startX = null, startY = null, scroller = null, scrollStart = 0;
el.addEventListener('touchstart', (e) => {
if (e.touches.length !== 1) return;

scroller = e.target.closest ? e.target.closest('.cln-scroll') : null;
scrollStart = scroller ? scroller.scrollLeft : 0;
startX = e.touches[0].clientX;
startY = e.touches[0].clientY;
}, { passive: true });
el.addEventListener('touchend', (e) => {
if (startX === null) return;
const dx = e.changedTouches[0].clientX - startX;
const dy = e.changedTouches[0].clientY - startY;
startX = null; startY = null;
if (scroller && Math.abs(scroller.scrollLeft - scrollStart) > 4) return;

if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) {
if (dx < 0) document.getElementById('nextPeriod').click();
else document.getElementById('prevPeriod').click();
el.classList.remove('cal-swipe-l', 'cal-swipe-r');
void el.offsetWidth;
el.classList.add(dx < 0 ? 'cal-swipe-l' : 'cal-swipe-r');
}
}, { passive: true });
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('views');

;
/* js/versioncheck.js */


document.getElementById('sidebarVersionDisplay').textContent = APP_VERSION;
document.getElementById('settingsVersionDisplay').textContent = APP_VERSION;
document.getElementById('githubVersionDisplay').textContent = APP_VERSION;
 
const PINN_GITHUB = {
repo: 'https://github.com/0uzu0/pinn',
kofi: 'https://ko-fi.com/pinnapp',
bmc: 'https://buymeacoffee.com/pinn',
};
[['githubRepoLink', PINN_GITHUB.repo], ['githubIssuesLink', PINN_GITHUB.repo + '/issues'],
['githubKofiLink', PINN_GITHUB.kofi], ['githubBmcLink', PINN_GITHUB.bmc]].forEach(([id, url]) => {
const a = document.getElementById(id);
if (a) a.href = url;
});
function hardReload() {


location.href = location.pathname + '?_r=' + Date.now();
}
document.getElementById('updateBannerRefreshBtn').addEventListener('click', hardReload);
document.getElementById('updateBannerDismissBtn').addEventListener('click', () => {
document.getElementById('updateBanner').classList.add('hidden');
});
let appLoadedVersion = null;


async function appVersionStamp() {
const res = await fetch(location.pathname, { method: 'HEAD', cache: 'no-store' });
if (!res.ok) return '';
return res.headers.get('Last-Modified') || res.headers.get('ETag') || '';
}
async function checkForAppUpdate(showBannerIfChanged) {
try {
const version = await appVersionStamp();
if (!version) return false;
if (appLoadedVersion === null) { appLoadedVersion = version; return false; }
if (version !== appLoadedVersion) {
if (showBannerIfChanged) {
document.getElementById('updateBanner').classList.remove('hidden');
appUpdateReloadWhenFree();
}
return true;
}
return false;
} catch (err) {

return false;
}
}


const APP_RELOAD_KEY = 'pinn.autoReload';
const APP_RELOAD_WAIT_MS = 60 * 1000; 
const APP_RELOAD_QUIET_MS = 30 * 1000; 
let appUpdateReloadTimer = null;
let appLastTouch = 0;
['pointerdown', 'keydown', 'touchstart'].forEach(t => {
window.addEventListener(t, () => { appLastTouch = Date.now(); }, { passive: true, capture: true });
});
function appNobodyWorking() {
const front = ['loginScreen', 'dashboardScreen'].some(id => {
const el = document.getElementById(id);
return el && !el.classList.contains('hidden');
});
if (!front) return false;
const a = document.activeElement;
if (a && (/^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) || a.isContentEditable)) return false;
return Date.now() - appLastTouch >= APP_RELOAD_QUIET_MS;
}
function appUpdateReloadWhenFree() {
if (appUpdateReloadTimer) return;
appUpdateReloadTimer = setTimeout(async () => {
appUpdateReloadTimer = null;
if (document.hidden) return; 
if (!appNobodyWorking()) { appUpdateReloadWhenFree(); return; }
let version = '';
try { version = await appVersionStamp(); } catch (e) { version = ''; }
if (!version || version === appLoadedVersion) { if (!version) appUpdateReloadWhenFree(); return; }

let last = 0;
try { last = Number(sessionStorage.getItem(APP_RELOAD_KEY)) || 0; } catch (e) { last = 0; }
if (Date.now() - last < 5 * 60 * 1000) return;
try { sessionStorage.setItem(APP_RELOAD_KEY, String(Date.now())); } catch (e) {   }
hardReload();
}, APP_RELOAD_WAIT_MS);
}
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'visible') checkForAppUpdate(true);
});
setInterval(() => checkForAppUpdate(true), 3 * 60 * 1000); 

checkForAppUpdate(false);

(window.PINN_PARTS = window.PINN_PARTS || []).push('versioncheck');

;
/* js/backups.js */




let sysInfo = null; 
let sysShowAll = false; 
let sysRestoreFile = ''; 
let sysPolling = false;
const SYS_ROWS = 8;
let sysDevInfo = null; 
let sysDevBusy = false;


function pinnModalToTop(id) {
const el = document.getElementById(id);
if (el && el.parentElement !== document.body) document.body.appendChild(el);
return el;
}
function sysCanUse() {
return isCurrentUserAdmin() || isCurrentUserMainAdmin();
}
function sysLocale() {

return (window.PINN_I18N && PINN_I18N.language && PINN_I18N.language.locale)
|| (window.PINN_REGION && window.PINN_REGION.locale) || 'en-GB';
}
function sysFmtWhen(sec) {
if (!sec) return '';
const d = new Date(sec * 1000);
try {
return d.toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })
+ ' · ' + d.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' });
} catch (e) { return d.toLocaleString(); }
}
function sysFmtSize(b) {
const nf = (v, f) => { try { return new Intl.NumberFormat(sysLocale(), { maximumFractionDigits: f }).format(v); } catch (e) { return v.toFixed(f); } };
if (b >= 1073741824) return nf(b / 1073741824, 1) + ' GB';
if (b >= 1048576) return nf(b / 1048576, b >= 104857600 ? 0 : 1) + ' MB';
return nf(Math.max(1, Math.round(b / 1024)), 0) + ' KB';
}
function sysSleep(ms) { return new Promise(r => setTimeout(r, ms)); }


function sysValue(v) { return (window.PINN_VOCAB && typeof v === 'string') ? PINN_VOCAB.value('maintenance', v) : v; }
function sysCode(v) { return (window.PINN_VOCAB && typeof v === 'string') ? PINN_VOCAB.value('errorCode', v) : v; }
function sysJob(j) {
if (!j || typeof j !== 'object') return j;
return Object.assign({}, j, { kind: sysValue(j.kind), state: sysValue(j.state), step: sysValue(j.step), error: sysCode(j.error) });
}

function sysBackupKind(b) {
const kind = sysValue(b.kind);
if (kind === 'manual') return { ico: '✋', label: tk('maint.kind.manual') };
if (kind === 'pre-update') return { ico: '⬆️', label: tk('maint.kind.beforeUpdate') };
if (kind === 'pre-restore') return { ico: '↩️', label: tk('maint.kind.beforeRestore') };
const days = (sysInfo && sysInfo.maintenance && sysInfo.maintenance.days) || 7;
const old = (Date.now() / 1000 - b.time) > (days + 0.5) * 86400;
return old ? { ico: '📅', label: tk('maint.kind.weekly') } : { ico: '🌙', label: tk('maint.kind.daily') };
}
async function sysFetch(check, prerelease) {
const q = [];
if (check) q.push('check=1');
if (prerelease) q.push('prerelease=1');
const res = await apiFetch('/api/pinn/system' + (q.length ? '?' + q.join('&') : ''), { cache: 'no-store' });
if (res.status === 404) { const e = new Error(tk('maint.serverMissing')); e.code = 'alt'; throw e; }
const body = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(body.error || tk('common.failed'));
return body;
}
 
async function sysRefreshSummary() {
const sub = document.getElementById('sysBackupSub');
const hint = document.getElementById('sysUpdateHint');
if (!sub) return;
const show = sysCanUse() && !(typeof childLockActive === 'function' && childLockActive());
sub.classList.toggle('hidden', !show);
if (!show) { hint.classList.add('hidden'); return; }
const sum = document.getElementById('sysBackupSummary');
if (!navigator.onLine) { sum.textContent = tk('common.noConnection'); return; }
try {
sysInfo = await sysFetch(false);
} catch (e) {
sum.textContent = e.message;
hint.classList.add('hidden');
return;
}
sum.textContent = sysSummaryText(sysInfo);
const u = sysInfo.update || {};
if (u.newer && u.version) {
document.getElementById('sysUpdateHintText').textContent = tk('maint.versionAvailable', { version: u.version });
hint.classList.remove('hidden');
} else {
hint.classList.add('hidden');
}
}
function sysSummaryText(info) {
const w = info.maintenance || {};

if (w.image && !(w.configured && w.active)) return tk('maint.imageShort');
if (!w.configured || !w.active) return tk('maint.notRunningShort');
const list = info.backups || [];
if (!list.length) return tk('maint.noBackupYet');
return tk('maint.lastBackup', { when: sysFmtWhen(list[0].time), n: list.length });
}
 
function sysModalOpen() {
return !document.getElementById('sysMaintModal').classList.contains('hidden');
}
async function openSysMaint(opts = {}) {
const modal = pinnModalToTop('sysMaintModal');
modal.classList.remove('hidden');
document.getElementById('sysMaintProgress').classList.add('hidden');
sysShowView('main');
document.getElementById('sysMaintVersion').textContent = APP_VERSION;
document.getElementById('sysUpdState').textContent = tk(opts.check ? 'maint.checking' : 'common.loading');
document.getElementById('sysBackupList').innerHTML = '';
document.getElementById('sysBackupInfo').textContent = '';
sysDevReset();
await sysLoad(!!opts.check);
}
function closeSysMaint() {
if (sysPolling) return; 
document.getElementById('sysMaintModal').classList.add('hidden');
sysRefreshSummary();
}
function sysShowView(v) {
document.getElementById('sysMaintMain').classList.toggle('hidden', v !== 'main');
document.getElementById('sysRestorePanel').classList.toggle('hidden', v !== 'restore');
const sc = document.querySelector('#sysMaintModal .sm-scroll');
if (sc) sc.scrollTop = 0;
}
function sysNotice(text) {
const n = document.getElementById('sysMaintNotice');
n.classList.toggle('hidden', !text);
document.getElementById('sysMaintNoticeText').textContent = text || '';
}
async function sysLoad(check) {
if (!navigator.onLine) { sysNotice(tk('common.noConnection')); document.getElementById('sysUpdState').textContent = ''; return; }
try {
sysInfo = await sysFetch(check);
} catch (e) {
sysNotice(e.message);
document.getElementById('sysUpdState').textContent = '';
document.getElementById('sysBackupNowBtn').disabled = true;
return;
}
sysRender();

const j = sysJob(sysInfo.job);
if (j && (j.state === 'running' || j.state === 'waiting') && !sysPolling) sysFollow(j.id, j.kind, j.version);
}
function sysRender() {
const info = sysInfo || {};
const w = info.maintenance || {};
document.getElementById('sysMaintVersion').textContent = info.version || APP_VERSION;

let notice = '';
if (w.image && !(w.configured && w.active)) notice = tk('maint.imageMode');
else if (!w.configured || !w.active) notice = tk('maint.notRunning');
else if (!w.docker) notice = tk('maint.noDocker');
else if (!info.allowed) notice = tk('maint.noPermission');
else if (w.image) notice = tk('maint.imageMode');
sysNotice(notice);
const canAct = !!(info.allowed && w.active && w.docker);

const canUpdate = canAct && !w.image;

const u = info.update || {};
const st = document.getElementById('sysUpdState');
const rel = document.getElementById('sysUpdRelease');
const inst = document.getElementById('sysUpdInstallBtn');
let text = '';
if (u.newer) text = tk('maint.versionAvailable', { version: u.version });
else if (u.none) text = tk('maint.noRelease');
else if (sysCode(u.error) === 'limit') text = tk('maint.rateLimit');
else if (u.error && !u.tag) text = tk('maint.githubDown');
else if (u.tag) text = tk('maint.upToDate');
const parts = [];
if (text) parts.push(text);
if (u.checked) parts.push(tk('maint.lastChecked', { when: sysFmtWhen(Math.floor(u.checked / 1000)) }));
st.textContent = parts.join(' ');
if (u.newer) {
rel.classList.remove('hidden');
document.getElementById('sysUpdRelTitle').textContent = u.title || ('pinn. ' + u.version);
let date = '';
try { date = u.date ? new Date(u.date).toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : ''; } catch (e) { date = ''; }
document.getElementById('sysUpdRelDate').textContent = date;
document.getElementById('sysUpdRelNotes').innerHTML = sysMarkdown(u.notes || '');
document.getElementById('sysUpdRelLink').href = u.url || ('https://github.com/' + (info.repo || '0uzu0/pinn') + '/releases');
} else {
rel.classList.add('hidden');
}
inst.classList.toggle('hidden', !u.newer);
inst.disabled = !canUpdate;
if (u.newer) inst.textContent = tk('maint.installVersion', { version: u.version });

const vs = info.prereleaseState;
const pre = document.getElementById('sysPreReleaseActive');
pre.classList.toggle('hidden', !vs);
if (vs) {
document.getElementById('sysPreReleaseActiveText').textContent = tk('maint.preReleaseRunning', { version: vs.version });
document.getElementById('sysPreReleaseActiveIssue').href = sysIssueUrl(info, vs.version);
}
sysRenderDev();
sysRenderAuto(info, canUpdate);

document.getElementById('sysBackupNowBtn').disabled = !w.active;
document.getElementById('sysBackupInfo').textContent = w.active
? tk('maint.schedule', { time: w.clock || '03:30', days: w.days || 7, weeks: w.weeks || 4 })
: '';
const list = info.backups || [];
const box = document.getElementById('sysBackupList');
if (!list.length) {
box.innerHTML = `<p class="sm-empty">${escapeHtml(tk(w.active ? 'maint.noBackupYet' : 'maint.noBackups'))}</p>`;
} else {
const rows = sysShowAll ? list : list.slice(0, SYS_ROWS);
box.innerHTML = rows.map(b => {
const k = sysBackupKind(b);
return `<div class="sm-row">
        <span class="sm-row-ico">${k.ico}</span>
        <span class="sm-row-main"><span class="sm-row-title" data-no-i18n>${escapeHtml(sysFmtWhen(b.time))}</span><span class="sm-row-sub">${escapeHtml(k.label)} · ${escapeHtml(sysFmtSize(b.size))}</span></span>
        ${canAct ? `<button type="button" class="sm-btn sm-small" data-sys-restore="${escapeHtml(b.file)}">${escapeHtml(tk('maint.restore'))}</button>` : ''}
      </div>`;
}).join('');
}
const more = document.getElementById('sysBackupMore');
more.classList.toggle('hidden', list.length <= SYS_ROWS);
more.textContent = sysShowAll ? tk('maint.showLess') : tk('maint.showAll', { n: list.length });
}


let sysAutoBusy = false;
function sysAutoDays() {

const sel = document.getElementById('sysAutoDay');
if (sel.options.length) return;
const fmt = new Intl.DateTimeFormat(sysLocale(), { weekday: 'long' });
[1, 2, 3, 4, 5, 6, 0].forEach(d => {
const o = document.createElement('option');
o.value = String(d);
o.textContent = fmt.format(new Date(2024, 0, 7 + d)); 
sel.appendChild(o);
});
}
function sysAutoFailText(code) {
code = sysCode(code);
if (code === 'github') return tk('maint.githubDown');
if (code === 'folder' || code === 'maintenance') return tk('maint.notRunningShort');
if (code === 'docker') return tk('maint.noDocker');
return tk('common.failed');
}
function sysRenderAuto(info, canAct) {
const a = Object.assign({}, (info && info.auto) || { on: false, rhythm: 'daily', day: 1, time: '04:30', last: null, next: 0 });
a.rhythm = sysValue(a.rhythm) === 'weekly' ? 'weekly' : 'daily';
if (a.day === undefined) a.day = a.tag !== undefined ? a.tag : 1;
sysAutoDays();
const on = document.getElementById('sysAutoOn');
on.checked = !!a.on;
on.disabled = !canAct;
document.getElementById('sysAutoBody').classList.toggle('hidden', !a.on);
const rh = document.getElementById('sysAutoRhythm'), day = document.getElementById('sysAutoDay'), tm = document.getElementById('sysAutoTime');
rh.value = a.rhythm; day.value = String(a.day); tm.value = a.time;
day.classList.toggle('hidden', a.rhythm !== 'weekly');
[rh, day, tm].forEach(el => { el.disabled = !canAct; });
document.getElementById('sysAutoNext').textContent = a.on && a.next ? tk('maint.auto.next', { when: sysFmtWhen(a.next) }) : '';
const l = a.last;
let text = '';
if (a.on && l) {
const when = sysFmtWhen(Math.floor((l.time || 0) / 1000));
const result = sysValue(l.result);
if (result === 'ok' || result === 'started') text = tk('maint.auto.lastOk', { version: l.version || '', when });
else if (result === 'none') text = tk('maint.auto.lastNone', { when });
else if (result === 'error') text = tk('maint.auto.lastFail', { when, message: sysAutoFailText(l.code) });
else if (result === 'waiting') text = tk('maint.auto.lastBusy', { when });
}
document.getElementById('sysAutoLast').textContent = text;

const zone = a.zone || 'Asia/Shanghai';
document.getElementById('sysAutoZone').textContent = a.on ? tk('maint.auto.zone', { zone: sysZoneLabel(zone) }) : '';
sysRenewZone(a, canAct);
}



function sysDeviceZone() {
try { return Intl.DateTimeFormat().resolvedOptions().timeZone || 'Asia/Shanghai'; } catch (e) { return ''; }
}
function sysZoneTable(zone) {
if (!zone) return null;
let fmt;
try {
fmt = new Intl.DateTimeFormat('en-US', { timeZone: zone, hourCycle: 'h23', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric' });
} catch (e) { return null; }
const offset = (ms) => {
const p = {};
fmt.formatToParts(new Date(ms)).forEach(x => { p[x.type] = Number(x.value); });
const wall = Date.UTC(p.year, p.month - 1, p.day, p.hour === 24 ? 0 : p.hour, p.minute);
return Math.round((wall - Math.floor(ms / 60000) * 60000) / 60000);
};
const DAY = 864e5;
const start = Date.now() - 2 * DAY, end = start + 3 * 366 * DAY;
const rows = [[Math.floor(start / 1000), offset(start)]];
let prevT = start, prev = rows[0][1];
for (let t = start + DAY; t <= end; t += DAY) {
const o = offset(t);
if (o !== prev) {

let lo = prevT, hi = t;
while (hi - lo > 60000) { const mid = Math.floor((lo + hi) / 2 / 60000) * 60000; if (offset(mid) === prev) lo = mid; else hi = mid; }
rows.push([Math.floor(hi / 1000), o]);
prev = o;
if (rows.length >= 60) break;
}
prevT = t;
}
return { zone, transitions: rows, until: Math.floor(end / 1000) };
}
function sysZoneLabel(zone) { return String(zone || '').replace(/_/g, ' '); }

let sysZoneRenewing = false;
async function sysRenewZone(a, canAct) {
if (sysZoneRenewing || !a || !a.on || !canAct) return;
const zone = sysDeviceZone();
if (!zone || (a.zone && a.zone !== zone)) return;
if (a.zone && (a.until || 0) - Date.now() / 1000 > 400 * 86400) return;
const table = sysZoneTable(zone);
if (!table) return;
sysZoneRenewing = true;
try {
const res = await apiFetch('/api/pinn/system/auto', {
method: 'POST', headers: { 'Content-Type': 'application/json' },

body: JSON.stringify(Object.assign({ zoneOnly: true, on: !!a.on, rhythm: sysValue(a.rhythm), day: a.day !== undefined ? a.day : a.tag, time: a.time }, table)),
});
const body = await res.json().catch(() => ({}));
if (res.ok && body.auto && sysInfo) { sysInfo.auto = body.auto; sysRenderAuto(sysInfo, canAct); }
} catch (e) {   }
finally { sysZoneRenewing = false; }
}
async function sysSaveAuto() {
if (sysAutoBusy) return;
const time = document.getElementById('sysAutoTime').value;
if (!/^([01]\d|2[0-3]):[0-5]\d$/.test(time)) return;
sysAutoBusy = true;
try {

const res = await apiFetch('/api/pinn/system/auto', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify(Object.assign({
on: document.getElementById('sysAutoOn').checked,
rhythm: document.getElementById('sysAutoRhythm').value,
day: Number(document.getElementById('sysAutoDay').value),
time: time,
}, sysZoneTable(sysDeviceZone()) || {})),
});
const body = await res.json().catch(() => ({}));
if (res.status === 404) throw new Error(tk('maint.serverMissing'));
if (!res.ok || body.error) throw new Error(body.error || tk('maint.auto.saveFailed'));
if (sysInfo) sysInfo.auto = body.auto;
sysNotice('');
} catch (e) {
sysNotice(e.message || tk('maint.auto.saveFailed'));
} finally {
sysAutoBusy = false;
if (sysInfo) sysRenderAuto(sysInfo, !!(sysInfo.allowed && sysInfo.maintenance && sysInfo.maintenance.active && sysInfo.maintenance.docker));
}
}
['sysAutoOn', 'sysAutoRhythm', 'sysAutoDay', 'sysAutoTime'].forEach(id => document.getElementById(id).addEventListener('change', sysSaveAuto));


function sysRepo(info) {
const r = String(((info || sysInfo || {}).repo) || '');
return /^[A-Za-z0-9_.-]+\/[A-Za-z0-9_.-]+$/.test(r) ? r : '0uzu0/pinn';
}

function sysIssueUrl(info, version) {
const v = version || ((info || sysInfo || {}).version) || APP_VERSION;
const sch = (info || sysInfo || {}).schema;
const body = [
'Version: ' + v,
...(sch && sch.version ? ['Schema: ' + sch.version + (sch.ok ? '' : ' (!)')] : []),
tk('maint.issue.device') + ': ' + navigator.userAgent,
'',
tk('maint.issue.what'),
'',
tk('maint.issue.expected'),
'',
tk('maint.issue.steps'),
'1. ',
].join('\n');
return 'https://github.com/' + sysRepo(info) + '/issues/new?title=' + encodeURIComponent('[' + v + '] ') + '&body=' + encodeURIComponent(body);
}
function sysDevReset() {
sysDevInfo = null;
const box = document.getElementById('sysDevBox');
if (box) box.open = false;
const cb = document.getElementById('sysDevConfirm');
if (cb) cb.checked = false;
sysRenderDev();
}
function sysRenderDev() {
const info = sysInfo || {};
const w = info.maintenance || {};

const canAct = !!(info.allowed && w.active && w.docker && !w.image);
const v = sysDevInfo;
const st = document.getElementById('sysDevState');
const rel = document.getElementById('sysDevRelease');
const row = document.getElementById('sysDevConfirmRow');
const inst = document.getElementById('sysDevInstallBtn');
const cb = document.getElementById('sysDevConfirm');
document.getElementById('sysDevIssueLink').href = sysIssueUrl(info);
document.getElementById('sysDevCheckBtn').disabled = sysDevBusy;
let text = '';
if (sysDevBusy) text = tk('maint.dev.checking');
else if (!v) text = '';
else if (v.newer) text = tk('maint.dev.available', { version: v.version });
else if (sysCode(v.error) === 'limit') text = tk('maint.rateLimit');
else if (v.error && !v.tag) text = tk('maint.githubDown');
else if (v.none || !v.tag) text = tk('maint.dev.none');
else if (v.superseded) text = tk('maint.dev.released', { version: v.version });
else text = tk('maint.dev.notNewer', { version: v.version });
st.textContent = text;
const show = !!(v && v.newer && !sysDevBusy);
rel.classList.toggle('hidden', !show);
row.classList.toggle('hidden', !show);
inst.classList.toggle('hidden', !show);
if (show) {
document.getElementById('sysDevRelTitle').textContent = v.title || ('pinn. ' + v.version);
let date = '';
try { date = v.date ? new Date(v.date).toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) : ''; } catch (e) { date = ''; }
document.getElementById('sysDevRelDate').textContent = date;
document.getElementById('sysDevRelNotes').innerHTML = sysMarkdown(v.notes || '');
document.getElementById('sysDevRelLink').href = v.url || ('https://github.com/' + sysRepo(info) + '/releases');
inst.textContent = tk('maint.dev.install', { version: v.version });
} else if (cb) {
cb.checked = false;
}

inst.disabled = !(show && canAct && cb && cb.checked);
}
async function sysDevCheck() {
if (sysDevBusy) return;
if (!navigator.onLine) { sysDevInfo = { error: 'network' }; sysRenderDev(); return; }
sysDevBusy = true;
sysRenderDev();
try {
const info = await sysFetch(false, true);
sysInfo = info;
sysDevInfo = info.prerelease || { none: true };
} catch (e) {
sysDevInfo = null;
sysDevBusy = false;
sysRenderDev();
document.getElementById('sysDevState').textContent = e.message;
return;
}
sysDevBusy = false;
sysRender();
}
async function sysStartPreUpdate() {
const v = sysDevInfo || {};
if (!v.newer || !document.getElementById('sysDevConfirm').checked) return;
if (!confirm(tk('maint.dev.installConfirm', { version: v.version }))) return;
const btn = document.getElementById('sysDevInstallBtn');
btn.disabled = true;
try {
const r = await postJson('/api/pinn/system/update', { prerelease: true });
sysFollow(r.id, 'update', r.version || v.version);
} catch (e) {
alert(e.message);
sysRenderDev();
}
}

function sysMarkdown(md) {
const inline = (t) => escapeHtml(t).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>');
let html = '', inList = false;
String(md).replace(/\r/g, '').split('\n').forEach(line => {
const l = line.trim();
const li = l.match(/^[-*•]\s+(.*)$/);
if (li) { if (!inList) { html += '<ul>'; inList = true; } html += '<li>' + inline(li[1]) + '</li>'; return; }
if (inList) { html += '</ul>'; inList = false; }
if (!l || /^(-{3,}|<\/?[a-z][^>]*>)$/i.test(l)) return;
const h = l.match(/^#{1,6}\s+(.*)$/);
html += h ? '<h5>' + inline(h[1]) + '</h5>' : '<p>' + inline(l) + '</p>';
});
if (inList) html += '</ul>';
return html || '<p>–</p>';
}
 
function sysOpenRestore(file) {
const b = ((sysInfo && sysInfo.backups) || []).find(x => x.file === file);
if (!b) return;
sysRestoreFile = file;
document.getElementById('sysRestoreWhen').textContent = sysFmtWhen(b.time);
document.getElementById('sysRestoreMeta').textContent = sysBackupKind(b).label + ' · ' + sysFmtSize(b.size);
document.querySelector('input[name="sysRestoreScope"][value="data"]').checked = true;
const cb = document.getElementById('sysRestoreConfirm');
cb.checked = false;
document.getElementById('sysRestoreGo').disabled = true;
sysShowView('restore');
}
async function sysStartRestore() {
const scope = (document.querySelector('input[name="sysRestoreScope"]:checked') || {}).value === 'all' ? 'all' : 'data';
const btn = document.getElementById('sysRestoreGo');
btn.disabled = true;
try {
const r = await postJson('/api/pinn/system/restore', { file: sysRestoreFile, scope: scope });
sysShowView('main');
sysFollow(r.id, 'restore', '');
} catch (e) {
alert(e.message);
btn.disabled = false;
}
}
 
async function sysStartBackup() {
const btn = document.getElementById('sysBackupNowBtn');
btn.disabled = true;
try {
const r = await postJson('/api/pinn/system/backup', {});
sysFollow(r.id, 'backup', '');
} catch (e) {
alert(e.message);
btn.disabled = false;
}
}
async function sysStartUpdate() {
const u = (sysInfo && sysInfo.update) || {};
if (!u.newer) return;
if (!confirm(tk('maint.updateConfirm', { version: u.version }))) return;
const btn = document.getElementById('sysUpdInstallBtn');
btn.disabled = true;
try {
const r = await postJson('/api/pinn/system/update', {});
sysFollow(r.id, 'update', r.version || u.version);
} catch (e) {
alert(e.message);
btn.disabled = false;
}
}
 

const SYS_STEPS = {
backup: [['backup', 'maint.step.backup']],
restore: [['backup', 'maint.step.saveCurrent'], ['unpack', 'maint.step.checkBackup'], ['stop', 'maint.step.stop'], ['apply', 'maint.step.restoreData'], ['launch', 'maint.step.start']],
update: [['backup', 'maint.step.saveCurrent'], ['download', 'maint.step.download'], ['unpack', 'maint.step.checkPackage'], ['install', 'maint.step.install'], ['restart', 'maint.step.restart']],
};

const SYS_ERROR = {
backup: 'maint.err.backup',
file: 'maint.err.file',
docker: 'maint.err.docker',
unpack: 'maint.err.unpack',
corrupt: 'maint.err.damaged',
start: 'maint.err.start',
download: 'maint.err.download',
package: 'maint.err.package',
setup: 'maint.err.setup',
aborted: 'maint.err.aborted',
busy: 'maint.err.busy',
maintenance: 'maint.err.container',
image: 'srv.maintImage',
};
function sysRenderProgress(kind, version, step, state) {
const titles = {
backup: [tk('maint.prog.backupRunning'), tk('maint.prog.backupDone'), tk('maint.prog.backupFailed')],
restore: [tk('maint.prog.restoreRunning'), tk('maint.prog.restoreDone'), tk('maint.prog.restoreFailed')],
update: [tk('maint.prog.updateRunning', { version: version || '' }), tk('maint.prog.updateDone'), tk('maint.prog.updateFailed')],
}[kind] || ['…', tk('maint.prog.done'), tk('common.error')];
const spin = document.getElementById('sysProgSpin');
spin.classList.toggle('ok', state === 'done');
spin.classList.toggle('err', state === 'error');
document.getElementById('sysProgTitle').textContent = state === 'done' ? titles[1] : state === 'error' ? titles[2] : titles[0];
const steps = SYS_STEPS[kind] || [];
const idx = steps.findIndex(s => s[0] === step);
document.getElementById('sysProgSteps').innerHTML = steps.map((s, i) => {
let cls = '';
if (state === 'done' || (idx >= 0 && i < idx)) cls = 'done';
else if (i === idx) cls = state === 'error' ? 'err' : 'on';
return `<li class="${cls}">${escapeHtml(tk(s[1]))}</li>`;
}).join('');
}
function sysProgMsg(text) {
document.getElementById('sysProgMsg').textContent = text || '';
}

async function sysFollow(id, kind, version) {
if (sysPolling) return;
sysPolling = true;
const prog = document.getElementById('sysMaintProgress');
prog.classList.remove('hidden');
document.getElementById('sysMaintClose').classList.add('hidden');
document.getElementById('sysProgDone').classList.add('hidden');
document.getElementById('sysProgLog').classList.add('hidden');
sysRenderProgress(kind, version, kind === 'backup' ? 'backup' : '', 'running');
sysProgMsg(tk('maint.prog.waiting'));
const t0 = Date.now();
let wasGone = false, seen = false, end = null;
while (Date.now() - t0 < 45 * 60 * 1000) {
let st = null, old = false;
try {
const r = await fetch('/api/pinn/system/status', { cache: 'no-store', headers: { 'X-Pinn-Api': '2' } });
if (r.ok) st = await r.json();
else if (r.status === 404) old = true; 
} catch (e) { st = null; }
const j = sysJob(st && st.job);
if (old && wasGone) { end = { state: 'done', step: 'done' }; break; }
if (!st && !old) {
wasGone = true;
sysProgMsg(tk(kind === 'update' ? 'maint.prog.renewing' : 'maint.prog.restarting'));
} else if (j && j.id === id) {
seen = true;
if (j.version) version = j.version;
if (j.state === 'done' || j.state === 'error') { end = j; break; }
sysRenderProgress(kind, version, j.step, 'running');
sysProgMsg(tk(j.state === 'waiting' ? 'maint.prog.waiting'
: (kind === 'backup' ? 'maint.prog.backupTakesTime' : 'maint.prog.keepOpen')));
} else if (!seen && Date.now() - t0 > 20 * 60 * 1000) {
end = { state: 'error', error: 'maintenance' };
break;
} else if (!seen && Date.now() - t0 > 30 * 1000) {

sysProgMsg(tk('maint.prog.busy'));
}
await sysSleep(2500);
}
if (!end) end = { state: 'error', error: 'aborted' };
sysRenderProgress(kind, version, end.step, end.state === 'done' ? 'done' : 'error');
if (end.state === 'done' && (kind === 'restore' || kind === 'update')) {

for (let i = 0; i < 60; i++) {
try { const h = await fetch('/api/health', { cache: 'no-store' }); if (h.ok) break; } catch (e) {   }
await sysSleep(1500);
}
if (kind === 'restore') sysClearLocalData();
sysProgMsg(kind === 'update' ? tk('maint.prog.installed', { version: version || '' }) : tk('maint.prog.restored'));
await sysSleep(2500);
sysPolling = false;
hardReload();
return;
}
sysPolling = false;
document.getElementById('sysMaintClose').classList.remove('hidden');
const done = document.getElementById('sysProgDone');
done.classList.remove('hidden');
if (end.state === 'done') {
sysProgMsg(tk('maint.prog.backupLocation'));
} else {
let msg = tk(SYS_ERROR[end.error] || 'common.failed');
if (end.message && end.error !== 'setup') msg += ' (' + end.message + ')';
sysProgMsg(msg);
if (kind === 'update') {
try {
const info = await sysFetch(false);
if (info.updateLog && info.updateLog.length) {
const log = document.getElementById('sysProgLog');
log.textContent = info.updateLog.join('\n');
log.classList.remove('hidden');
}
} catch (e) {   }
}
}
}


function sysClearLocalData() {
[LS_CACHE_KEY, LS_PENDING_KEY, LS_OUTBOX, LS_TASK_RECORDS_CACHE, LS_ICS_CACHE, LS_PROFILE_CACHE,
LS_FIN_QUEUE, LS_FIN_CACHE, LS_FUNDS, LS_FUNDS_PENDING, LS_FIN_DOCS, LS_DOCS, LS_AREAS_KEY, LS_AREAS_PENDING_KEY].forEach(k => {
try { localStorage.removeItem(k); } catch (e) {   }
});
}
 
document.getElementById('sysMaintClose').addEventListener('click', closeSysMaint);
document.getElementById('sysMaintModal').addEventListener('click', (e) => { if (e.target.id === 'sysMaintModal') closeSysMaint(); });
document.getElementById('sysProgDone').addEventListener('click', () => {
document.getElementById('sysMaintProgress').classList.add('hidden');
sysLoad(false);
});
document.getElementById('sysUpdCheckBtn').addEventListener('click', async () => {
const b = document.getElementById('sysUpdCheckBtn');
b.disabled = true;
document.getElementById('sysUpdState').textContent = tk('maint.checking');
await sysLoad(true);
b.disabled = false;
});
document.getElementById('sysUpdInstallBtn').addEventListener('click', sysStartUpdate);
document.getElementById('sysBackupNowBtn').addEventListener('click', sysStartBackup);
document.getElementById('sysBackupMore').addEventListener('click', () => { sysShowAll = !sysShowAll; sysRender(); });
document.getElementById('sysBackupList').addEventListener('click', (e) => {
const b = e.target.closest('[data-sys-restore]');
if (b) sysOpenRestore(b.dataset.sysRestore);
});
document.getElementById('sysRestoreBack').addEventListener('click', () => sysShowView('main'));
document.getElementById('sysRestoreCancel').addEventListener('click', () => sysShowView('main'));
document.getElementById('sysRestoreConfirm').addEventListener('change', (e) => {
document.getElementById('sysRestoreGo').disabled = !e.target.checked;
});
document.getElementById('sysRestoreGo').addEventListener('click', sysStartRestore);

function sysOpenFromUrl() {
let v = '';
try { v = new URLSearchParams(location.search).get('system') || ''; } catch (e) { v = ''; }
if (!v) return false;
try {
const q = new URLSearchParams(location.search);
q.delete('system');
history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash);
} catch (e) {   }
if (!isCurrentUserAdmin() || !settingsFullAccess()) return true;
setView('settings');
openSettingsCard('settingsSystemAccordion'); 
openSysMaint({ check: true });
return true;
}
document.getElementById('openSysMaintBtn').addEventListener('click', () => openSysMaint());
document.getElementById('sysUpdateHintBtn').addEventListener('click', () => openSysMaint());
document.getElementById('mainAdminSystemBtn').addEventListener('click', () => openSysMaint());
document.getElementById('sysDevCheckBtn').addEventListener('click', () => sysDevCheck());
document.getElementById('sysDevConfirm').addEventListener('change', () => sysRenderDev());
document.getElementById('sysDevInstallBtn').addEventListener('click', sysStartPreUpdate);

(window.PINN_PARTS = window.PINN_PARTS || []).push('backups');

;
/* js/devices.js */




function devFmtDate(iso) {
const t = Date.parse(iso || '');
if (!isFinite(t)) return '';
try { return new Date(t).toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short', year: 'numeric' }); }
catch (e) { return new Date(t).toLocaleDateString(); }
}
function devFmtWhen(iso) {
const t = Date.parse(iso || '');
if (!isFinite(t)) return '';
const diff = Date.now() - t;
if (diff < 2 * 60000) return tk('devices.justNow');
if (diff < 60 * 60000) return tk('devices.minutesAgo', { n: Math.round(diff / 60000) });
const d = new Date(t), now = new Date();
let time = '';
try { time = d.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }); } catch (e) { time = d.toLocaleTimeString(); }
const day = x => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
const days = Math.round((day(now) - day(d)) / 86400000);
if (days === 0) return tk('devices.todayAt', { time });
if (days === 1) return tk('devices.yesterdayAt', { time });
return devFmtDate(iso) + ', ' + time;
}

function devLockText(pin, sec) {
const s = Math.max(1, Math.round(Number(sec) || 0));
if (s < 60) return tk(pin ? 'devices.lockPinSeconds' : 'devices.lockSignInSeconds', { n: s });
return tk(pin ? 'devices.lockPinMinutes' : 'devices.lockSignInMinutes', { n: Math.ceil(s / 60) });
}
function devIcon(s) {
const n = String(s.detected || s.name || '');
if (s.kind === 'push') return '🔔';
if (s.kind === 'dashboard' || /^Familien-Dashboard/.test(n)) return '🖥️';
if (s.type === 'phone') return '📱';
if (s.type === 'tablet') return '📲';
if (s.type === 'desktop') return '💻';
if (/iPhone|Android-Handy/.test(n)) return '📱';
if (/iPad|Tablet/.test(n)) return '📲';
return '💻';
}
function devRowsHtml(list) {
if (!list.length) return `<p class="sm-empty">${escapeHtml(tk('devices.none'))}</p>`;
return list.map(s => {
const sub = [];
sub.push(tk('devices.lastActive', { when: devFmtWhen(s.lastSeen) }));
if (s.since) sub.push(tk('devices.signedInSince', { date: devFmtDate(s.since) }));
if (s.push) sub.push('🔔 Push');
if (s.short) sub.push(tk('devices.shortId', { id: s.short }));
if (s.customName && s.detected && s.detected !== s.customName) sub.push(s.detected);
if (s.ip) sub.push(s.ip);
const rename = `<button type="button" class="dev-rename" data-id="${escapeHtml(s.id)}" data-name="${escapeHtml(s.customName || '')}" data-auto="${escapeHtml(s.detected || '')}" title="${escapeHtml(tk('devices.rename'))}" aria-label="${escapeHtml(tk('devices.rename'))}" style="margin-left:4px;opacity:.55;font-size:.85em;background:none;border:0;padding:0 2px;cursor:pointer">✏️</button>`;
return `<div class="sm-row dev-row">
      <div class="sm-row-ico">${devIcon(s)}</div>
      <div class="sm-row-main">
        <span class="sm-row-title">${escapeHtml(s.name || tk('devices.device'))}${rename}${s.current ? ` <span class="sm-tag">${escapeHtml(tk('devices.thisDevice'))}</span>` : ''}</span>
        <span class="sm-row-sub">${escapeHtml(sub.join(' · '))}</span>
      </div>
      <button type="button" class="sm-btn sm-small dev-out shrink-0" data-id="${escapeHtml(s.id)}" data-name="${escapeHtml(s.name || '')}" data-current="${s.current ? '1' : ''}">${escapeHtml(tk('common.logOut'))}</button>
    </div>`;
}).join('');
}
async function devFetchList(userId) {
const res = await apiFetch('/api/pinn/sessions' + (userId ? '?user=' + encodeURIComponent(userId) : ''), { cache: 'no-store' });
if (res.status === 404) { const e = new Error(tk('devices.serverMissing')); e.code = 'old'; throw e; }
const body = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(body.error || tk('devices.loadFailed'));
return body;
}

async function devLogoutOne(btn, statusEl, after) {
const name = btn.dataset.name || tk('devices.device');
if (btn.dataset.current === '1') {
if (confirm(tk('devices.logoutThisConfirm'))) logout();
return;
}
if (!confirm(tk('devices.logoutConfirm', { name }))) return;
btn.disabled = true;
statusEl.textContent = '';
try {
await postJson('/api/pinn/sessions/logout', { id: btn.dataset.id });
statusEl.textContent = tk('devices.loggedOut');
} catch (e) {
statusEl.textContent = e.message;
}
after();
}

async function devLogoutOthers(statusEl, after) {
if (!confirm(tk('devices.logoutOthersConfirm'))) return;
statusEl.textContent = '';
try {
const res = await apiFetch('/api/pinn/sessions/logout-all', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
const body = await res.json().catch(() => ({}));
if (!res.ok || !body.token) throw new Error(body.error || tk('common.failed'));
pb.authStore.save(body.token, body.record);
statusEl.textContent = tk('devices.othersLoggedOut');

try { if (pushAutoSyncEnabled) { pushLastAutoSync = 0; syncPushSubscription(); } } catch (e) {   }
} catch (e) {
statusEl.textContent = e.message;
}
after();
}

async function devRename(btn, statusEl, after) {
const now = btn.dataset.name || '';
const typed = prompt(tk('devices.renamePrompt', { name: btn.dataset.auto || tk('devices.device') }), now);
if (typed === null) return;
statusEl.textContent = '';
try {
await postJson('/api/pinn/sessions/rename', { id: btn.dataset.id, name: typed.trim().slice(0, 60) });
} catch (e) {
statusEl.textContent = e.message;
}
after();
}
function devWireRows(listEl, statusEl, after) {
listEl.querySelectorAll('.dev-out').forEach(b => b.addEventListener('click', () => devLogoutOne(b, statusEl, after)));
listEl.querySelectorAll('.dev-rename').forEach(b => b.addEventListener('click', () => devRename(b, statusEl, after)));
}
 
let devReportedAt = 0;
async function devReportDevice(force) {
if (!force && Date.now() - devReportedAt < 10 * 60 * 1000) return;
try {
if (!pb.authStore.isValid || !navigator.onLine) return;
if (typeof isCurrentUserMainAdmin === 'function' && isCurrentUserMainAdmin()) return;
} catch (e) { return; }
devReportedAt = Date.now();
let push = '';
try {
if (typeof currentPushSubscription === 'function') {
const sub = await Promise.race([currentPushSubscription(), new Promise(r => setTimeout(() => r(null), 3000))]);
push = sub && sub.endpoint ? sub.endpoint : '';
}
} catch (e) { push = ''; }
try {
await apiFetch('/api/pinn/sessions/device', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ name: pinnDeviceName(), type: pinnDeviceType(), id: pinnDeviceId(), push }),
});
} catch (e) {   }
}

setTimeout(() => devReportDevice(false), 6000);
document.addEventListener('visibilitychange', () => { if (!document.hidden) devReportDevice(false); });
 
let devSectionLoading = false;
async function renderDevicesSection() {
const sec = document.getElementById('devicesSection');
if (!sec) return;
const hide = isCurrentUserGuest() || isCurrentUserMainAdmin();
sec.classList.toggle('hidden', hide);
if (hide || devSectionLoading) return;
const list = document.getElementById('devicesList');
const btn = document.getElementById('devicesLogoutOthersBtn');
if (!navigator.onLine) { list.innerHTML = `<p class="sm-empty">${escapeHtml(tk('common.noConnection'))}</p>`; btn.classList.add('hidden'); return; }
devSectionLoading = true;
let data = null;
try {
await devReportDevice(true);
data = await devFetchList('');
} catch (e) {
devSectionLoading = false;
if (e.code === 'old') { sec.classList.add('hidden'); return; }
list.innerHTML = `<p class="text-xs text-red-500">${escapeHtml(e.message)}</p>`;
return;
}
devSectionLoading = false;
const ses = data.sessions || [];
list.innerHTML = devRowsHtml(ses);
btn.classList.toggle('hidden', !ses.some(s => !s.current) && !data.currentWithoutSession);
const status = document.getElementById('devicesStatus');
devWireRows(list, status, renderDevicesSection);
}
document.getElementById('devicesLogoutOthersBtn').addEventListener('click', () =>
devLogoutOthers(document.getElementById('devicesStatus'), renderDevicesSection));
 
async function renderProfileDeviceInfo() {
if (!isCurrentUserAdmin() || !navigator.onLine) return;
let data = null;
try {
const res = await apiFetch('/api/pinn/sessions/overview', { cache: 'no-store' });
if (!res.ok) return;
data = await res.json();
} catch (e) { return; }
const map = (data && data.profiles) || {};
document.querySelectorAll('#profileList .pdev-info').forEach(el => {
const x = map[el.dataset.id];
if (!x) { el.textContent = ''; return; }
const parts = [];
if (x.devices) parts.push(' · 📱 ' + x.devices);
const locked = x.lock && (x.lock.seconds > 0 || x.lock.pin > 0);
el.innerHTML = escapeHtml(parts.join('')) + (locked ? ` · <span class="text-red-500">${escapeHtml(tk('devices.locked'))}</span>` : '');
});
}
 
let devModalUser = null; 
function openDevModal(userId, name) {
devModalUser = { id: String(userId || ''), name: String(name || ''), own: false };
document.getElementById('devModalName').textContent = devModalUser.name;
document.getElementById('devModalStatus').textContent = '';
document.getElementById('devModalLock').classList.add('hidden');
document.getElementById('devModalList').innerHTML = `<p class="sm-empty">${escapeHtml(tk('common.loading'))}</p>`;
pinnModalToTop('devModal').classList.remove('hidden');
loadDevModal();
}
function closeDevModal() {
document.getElementById('devModal').classList.add('hidden');
devModalUser = null;
if (typeof currentView !== 'undefined' && currentView === 'account') { renderProfileDeviceInfo(); renderDevicesSection(); }
}
async function loadDevModal() {
const u = devModalUser;
if (!u) return;
const list = document.getElementById('devModalList');
const allBtn = document.getElementById('devModalAllBtn');
if (!navigator.onLine) { list.innerHTML = `<p class="sm-empty">${escapeHtml(tk('common.noConnection'))}</p>`; return; }
let data = null;
try {
data = await devFetchList(u.id);
} catch (e) {
if (devModalUser !== u) return;
list.innerHTML = `<p class="text-xs text-red-500">${escapeHtml(e.message)}</p>`;
allBtn.classList.add('hidden');
return;
}
if (devModalUser !== u) return;
u.own = !!data.own;
if (data.user && data.user.username) u.name = data.user.username;
document.getElementById('devModalName').textContent = u.name;

const lock = data.lock || null;
const parts = [];
if (lock) {
if (lock.seconds > 0) parts.push(devLockText(false, lock.seconds));
else if (lock.failedAttempts > 0) parts.push(tk('devices.wrongPasswords', { n: lock.failedAttempts }));
if (lock.pin > 0) parts.push(devLockText(true, lock.pin));
}
document.getElementById('devModalLock').classList.toggle('hidden', !parts.length);
document.getElementById('devModalLockText').textContent = parts.join(' ');
document.getElementById('devModalUnlockBtn').classList.toggle('hidden', !(lock && (lock.seconds > 0 || lock.pin > 0 || lock.failedAttempts > 0)));

const ses = data.sessions || [];
list.innerHTML = devRowsHtml(ses);
const status = document.getElementById('devModalStatus');
devWireRows(list, status, loadDevModal);
allBtn.textContent = tk(u.own ? 'devices.logoutOthers' : 'devices.logoutEverywhere');
allBtn.classList.toggle('hidden', u.own ? (!ses.some(s => !s.current) && !data.currentWithoutSession) : false);
}
document.getElementById('devModalClose').addEventListener('click', closeDevModal);
document.getElementById('devModal').addEventListener('click', (e) => { if (e.target.id === 'devModal') closeDevModal(); });
document.getElementById('devModalReload').addEventListener('click', () => { document.getElementById('devModalStatus').textContent = ''; loadDevModal(); });
document.getElementById('devModalAllBtn').addEventListener('click', async () => {
const u = devModalUser;
if (!u) return;
const status = document.getElementById('devModalStatus');
if (u.own) { await devLogoutOthers(status, loadDevModal); return; }
if (!confirm(tk('devices.logoutEverywhereConfirm', { name: u.name }))) return;
status.textContent = '';
try {
await postJson('/api/pinn/sessions/logout-all', { user: u.id });
status.textContent = tk('devices.loggedOutEverywhere');
} catch (e) {
status.textContent = e.message;
}
loadDevModal();
});
document.getElementById('devModalUnlockBtn').addEventListener('click', async () => {
const u = devModalUser;
if (!u) return;
const status = document.getElementById('devModalStatus');
status.textContent = '';
try {
await postJson('/api/pinn/sessions/unlock', { user: u.id });
status.textContent = tk('devices.unlocked');
} catch (e) {
status.textContent = e.message;
}
loadDevModal();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('devices');

;
/* js/unlock.js */


var BIO_KEY = 'pinn.unlock';
var BIO_AWAY_KEY = 'pinn.unlock.away'; 
var LK_PIN_KEY = 'pinn.unlock.pin';
var LK_VERIFY_MS = 5 * 60 * 1000; 
var bioLocked = false;
var bioBusy = false;
var bioOverlay = null;
var lkFails = 0; 
var lkBlockedUntil = 0;
var lkVerifiedUntil = 0;
 
function bioUserId() {
try { var u = pb.authStore.record || pb.authStore.model; return (u && u.id) || ''; } catch (e) { return ''; }
}
function bioUserRole() {
try { var u = pb.authStore.record || pb.authStore.model; return (u && u.role) || ''; } catch (e) { return ''; }
}

function lkPersonalDevice() {
try { if (!pb.authStore.isValid) return false; } catch (e) { return false; }
var role = bioUserRole();
if (!bioUserId() || role === 'guest' || role === 'main_admin') return false;
try { if (typeof isDashboardDevice === 'function' && isDashboardDevice()) return false; } catch (e) {   }
return true;
}
 
function bioCfg() {
var c = null;
try { c = JSON.parse(localStorage.getItem(BIO_KEY) || 'null'); } catch (e) { c = null; }
if (!c || typeof c !== 'object' || !c.user) return null;
if (typeof c.app !== 'boolean') c.app = !!c.id; 
c.id = c.id || '';
c.after = [0, 1, 5, 15].indexOf(Number(c.after)) >= 0 ? Number(c.after) : 1;
return c;
}
function bioSaveCfg(c) {
try {
if (c && (c.id || c.app)) localStorage.setItem(BIO_KEY, JSON.stringify(c));
else localStorage.removeItem(BIO_KEY);
} catch (e) {   }
}

function lkCfg() {
var c = bioCfg();
var me = bioUserId();
if (!c || c.user !== me) c = { user: me, id: '', app: false, after: 1 };
return c;
}
 
function bioSupported() {
return !!(window.PublicKeyCredential && navigator.credentials && window.isSecureContext);
}
async function bioAvailable() {
if (!bioSupported()) return false;
try { return await window.PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable(); } catch (e) { return false; }
}
function bioRandom(n) {
var b = new Uint8Array(n);
window.crypto.getRandomValues(b);
return b;
}
function bioToB64(buf) {
var bytes = new Uint8Array(buf), s = '';
for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}
function bioFromB64(text) {
var s = String(text || '').replace(/-/g, '+').replace(/_/g, '/');
while (s.length % 4) s += '=';
var raw = atob(s), out = new Uint8Array(raw.length);
for (var i = 0; i < raw.length; i++) out[i] = raw.charCodeAt(i);
return out;
}

function bioMethodName() {
var ua = navigator.userAgent || '';
if (/iPhone|iPad|iPod/.test(ua) || (/Macintosh/.test(ua) && navigator.maxTouchPoints > 1)) return 'Face ID / Touch ID';
if (/Macintosh/.test(ua)) return 'Touch ID';
if (/Windows/.test(ua)) return 'Windows Hello';
return tk('account.bio.fingerprint');
}
function lkBioReady() {
var c = bioCfg();
return !!(c && c.id && c.user === bioUserId() && bioSupported());
}

async function bioCreateKey() {
if (!(await bioAvailable())) throw new Error(tk('account.bio.unavailable'));
var u = null;
try { u = pb.authStore.record || pb.authStore.model; } catch (e) { u = null; }
if (!u || !u.id) throw new Error(tk('account.bio.failed'));
var label = 'pinn. – ' + String(u.username || u.name || u.id).slice(0, 40);
var cred = await navigator.credentials.create({
publicKey: {
challenge: bioRandom(32),
rp: { name: 'pinn.' },
user: { id: bioRandom(16), name: label, displayName: label },
pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
timeout: 60000,
attestation: 'none',
},
});
if (!cred || !cred.rawId) throw new Error(tk('account.bio.failed'));
return bioToB64(cred.rawId);
}
var lkBioInflight = null;
function lkBioVerify() {
var c = bioCfg();
if (!c || !c.id || c.user !== bioUserId()) return Promise.resolve(false);
if (!navigator.credentials || !navigator.credentials.get) return Promise.resolve(false);

if (lkBioInflight) return lkBioInflight;
lkBioInflight = (async function () {
try {
var res = await navigator.credentials.get({
publicKey: {
challenge: bioRandom(32),
allowCredentials: [{ type: 'public-key', id: bioFromB64(c.id), transports: ['internal'] }],
userVerification: 'required',
timeout: 60000,
},
});
return !!res;
} catch (e) { return false; }
})();
return lkBioInflight.then(function (ok) { lkBioInflight = null; return ok; }, function () { lkBioInflight = null; return false; });
}
 
function lkPinCache() {
var c = null;
try { c = JSON.parse(localStorage.getItem(LK_PIN_KEY) || 'null'); } catch (e) { c = null; }
if (!c || c.user !== bioUserId() || !c.hash || !c.salt) return null;
return c;
}

function lkPinLen() {
try {
if (typeof dashPinInfo !== 'undefined' && dashPinInfo && dashPinInfo.loaded) return Number(dashPinInfo.own) || 0;
} catch (e) {   }
var c = lkPinCache();
return c ? (c.len === 6 ? 6 : 4) : 0;
}
function lkHasPin() { return lkPinLen() > 0; }
function lkHasMethod() { return lkBioReady() || lkHasPin(); }
async function lkHash(pin, salt) {
var text = String(salt) + ':' + String(pin);
try {
if (window.crypto && crypto.subtle) {
var enc = new TextEncoder();
var key = await crypto.subtle.importKey('raw', enc.encode(String(pin)), 'PBKDF2', false, ['deriveBits']);
var bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', salt: enc.encode(String(salt)), iterations: 100000, hash: 'SHA-256' }, key, 256);
return 'p' + bioToB64(bits);
}
} catch (e) {   }

var h1 = 0xdeadbeef, h2 = 0x41c6ce57;
for (var round = 0; round < 3000; round++) {
for (var i = 0; i < text.length; i++) {
var ch = text.charCodeAt(i);
h1 = Math.imul(h1 ^ ch, 2654435761); h2 = Math.imul(h2 ^ ch, 1597334677);
}
h1 = Math.imul(h1 ^ (h1 >>> 16), 2246822507) ^ Math.imul(h2 ^ (h2 >>> 13), 3266489909);
h2 = Math.imul(h2 ^ (h2 >>> 16), 2246822507) ^ Math.imul(h1 ^ (h1 >>> 13), 3266489909);
}
return 'f' + (4294967296 * (2097151 & h2) + (h1 >>> 0)).toString(36);
}

async function lkCachePin(pin) {
var me = bioUserId();
if (!me || !/^(\d{4}|\d{6})$/.test(String(pin || ''))) return;
var salt = bioToB64(bioRandom(16));
var hash = await lkHash(pin, salt);
try { localStorage.setItem(LK_PIN_KEY, JSON.stringify({ user: me, salt: salt, hash: hash, len: String(pin).length })); } catch (e) {   }
}
function lkClearPinCache() {
try { localStorage.removeItem(LK_PIN_KEY); } catch (e) {   }
}

async function lkCheckPin(pin) {
var res = null;
try {
if (navigator.onLine !== false && typeof apiFetch === 'function') {
res = await apiFetch('/api/pinn/dashboard/pin-check', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ pin: String(pin) }),
});
}
} catch (e) { res = null; }
if (res && res.status !== 404 && res.status < 500) {
var body = {};
try { body = await res.json(); } catch (e) { body = {}; }
if (res.ok && body.ok) { lkFails = 0; await lkCachePin(pin); return { ok: true }; }
if (res.ok && body.none) {
lkClearPinCache();
try { if (typeof dashPinInfo !== 'undefined' && dashPinInfo) { dashPinInfo.own = 0; dashPinInfo.loaded = true; } } catch (e) {   }
return { ok: false, msg: tk('lockc.noPin') };
}
if (res.status === 429) return { ok: false, msg: tk('mlock.tooMany') };
return { ok: false, msg: tk('mlock.wrongPin') };
}

var c = lkPinCache();
if (!c) return { ok: false, msg: tk('lockc.pinOffline') };
if (Date.now() < lkBlockedUntil) return { ok: false, msg: tk('mlock.tooMany') };
if ((await lkHash(pin, c.salt)) === c.hash) { lkFails = 0; return { ok: true }; }
lkFails++;
if (lkFails >= 5) { lkFails = 0; lkBlockedUntil = Date.now() + 30000; return { ok: false, msg: tk('mlock.tooMany') }; }
return { ok: false, msg: tk('mlock.wrongPin') };
}

function lkAskPin(opts) {
opts = opts || {};
return new Promise(function (resolve) {
var done = false;
var overlay = document.getElementById('pinPadOverlay');
if (opts.top && overlay) overlay.style.zIndex = '2147483100';
var finish = function (ok) {
if (done) return;
done = true;
if (overlay) overlay.style.zIndex = '';
resolve(ok);
};
openPinPad({
title: opts.title || tk('mlock.enterPin'), sub: opts.sub || '', length: lkPinLen() === 6 ? 6 : 4,
cancelLabel: tk('common.cancel'),
onComplete: async function (pin, pad) {
var r = await lkCheckPin(pin);
if (r.ok) { pad.close(); finish(true); return; }
pad.fail(r.msg);
},
onCancel: function () { finish(false); },
});
});
}

async function lkVerifyAny(opts) {
var ok = false;
if (lkBioReady()) ok = await lkBioVerify();
if (!ok && lkHasPin()) ok = await lkAskPin(opts);
return ok;
}

function lkSomethingLocked() {
var c = bioCfg();
if (c && c.user === bioUserId() && c.app) return true;
try { if (typeof mlsActive === 'function' && mlsActive()) return true; } catch (e) {   }
return false;
}
async function lkVerifyForChange() {
if (!lkPersonalDevice() || !lkSomethingLocked() || !lkHasMethod() || Date.now() < lkVerifiedUntil) return true;
var ok = await lkVerifyAny();
if (ok) lkVerifiedUntil = Date.now() + LK_VERIFY_MS;
else lkStatus(tk('mlock.verifyChange'));
return ok;
}
function lkStatus(text) {
var s = document.getElementById('bioStatus');
if (s) s.textContent = text || '';
}
 

function bioApplies() {
var c = bioCfg();
if (!c || !c.app || c.user !== bioUserId()) return false;
if (!lkPersonalDevice()) return false;
return lkHasMethod();
}
function bioBuildOverlay() {
if (bioOverlay && bioOverlay.isConnected) return bioOverlay;
var dark = document.documentElement.classList.contains('dark');
var el = document.createElement('div');
el.id = 'bioLockScreen';
el.setAttribute('role', 'dialog');
el.setAttribute('aria-modal', 'true');


el.className = 'fixed inset-0 bg-paper text-ink';
el.style.cssText = 'position:fixed;inset:0;z-index:2147483000;display:flex;flex-direction:column;align-items:center;justify-content:center;' +
'padding:24px;text-align:center;box-sizing:border-box;overflow-y:auto;' +
'padding-top:calc(24px + env(safe-area-inset-top, 0px));padding-bottom:calc(20px + env(safe-area-inset-bottom, 0px))';
var btnBase = 'width:100%;border-radius:12px;font-size:15px;font-weight:600;cursor:pointer;box-sizing:border-box;';
var line = dark ? 'rgba(255,255,255,.2)' : 'rgba(0,0,0,.14)';
el.innerHTML =
'<div class="bg-white text-ink" style="width:100%;max-width:330px;border-radius:22px;padding:28px 22px 20px;box-shadow:0 12px 36px -16px rgba(0,0,0,.18);border:1px solid ' + line + ';box-sizing:border-box">' +
'<div style="width:58px;height:58px;margin:0 auto 14px;border-radius:18px;display:flex;align-items:center;justify-content:center;font-size:28px;background:' + (dark ? 'rgba(233,196,106,.14)' : 'rgba(0,55,74,.08)') + '">🔒</div>' +
'<div data-bio="title" class="font-head" style="font-size:21px;font-weight:700;margin-bottom:6px"></div>' +
'<div data-bio="msg" style="font-size:13px;opacity:.68;min-height:20px;margin-bottom:16px"></div>' +
'<div style="display:flex;flex-direction:column;gap:10px">' +
'<button type="button" data-bio="go" style="' + btnBase + 'display:none;align-items:center;justify-content:center;gap:10px;' +
'min-height:52px;padding:13px 18px;border:0;background:var(--c-pine, #00374A);color:#fff">' +
'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
'<path d="M4 8V6a2 2 0 0 1 2-2h2M16 4h2a2 2 0 0 1 2 2v2M20 16v2a2 2 0 0 1-2 2h-2M8 20H6a2 2 0 0 1-2-2v-2"/>' +
'<path d="M9 9.5v1M15 9.5v1M12 9.5v3.5h-1M9.5 15.5c1.4 1.1 3.6 1.1 5 0"/></svg><span data-bio="golabel"></span></button>' +
'<button type="button" data-bio="pin" style="' + btnBase + 'display:none;min-height:48px;padding:11px 18px;border:0;background:var(--c-pine, #00374A);color:#fff"></button>' +
'<button type="button" data-bio="pw" style="' + btnBase + 'min-height:44px;padding:10px 18px;font-weight:500;background:transparent;border:1px solid ' + line + ';color:inherit;opacity:.85"></button>' +
'</div>' +
'</div>';
el.querySelector('[data-bio="title"]').textContent = tk('lock.title');
el.querySelector('[data-bio="golabel"]').textContent = tk('lock.unlock', { method: bioMethodName() });
el.querySelector('[data-bio="pin"]').textContent = tk('mlock.enterPin');
el.querySelector('[data-bio="pw"]').textContent = tk('lock.password');
el.querySelector('[data-bio="go"]').addEventListener('click', function () { bioTryUnlock(true); });
el.querySelector('[data-bio="pin"]').addEventListener('click', function () { bioTryPin(); });
el.querySelector('[data-bio="pw"]').addEventListener('click', bioUsePassword);
bioOverlay = el;
return el;
}

function bioOverlayButtons() {
if (!bioOverlay) return;
var dark = document.documentElement.classList.contains('dark');
var bio = lkBioReady(), pin = lkHasPin();
var go = bioOverlay.querySelector('[data-bio="go"]');
var pb2 = bioOverlay.querySelector('[data-bio="pin"]');
go.style.display = bio ? 'flex' : 'none';
pb2.style.display = pin ? 'block' : 'none';
pb2.style.background = bio ? 'none' : 'var(--c-pine, #00374A)';
pb2.style.color = bio ? 'inherit' : '#fff';
pb2.style.border = bio ? '1px solid ' + (dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.15)') : '0';
}
var lkAutoCancelled = false; 
var lkFreshLock = false; 
function bioShowLock() {
if (!bioApplies()) return;
var wasLocked = bioLocked && !!(bioOverlay && bioOverlay.isConnected);
bioLocked = true;
lkFreshLock = !wasLocked;
if (!wasLocked) lkAutoCancelled = false;
var el = bioBuildOverlay();
if (!el.isConnected) (document.body || document.documentElement).appendChild(el);
bioOverlayButtons();
el.querySelector('[data-bio="msg"]').textContent = '';
if (typeof window.pinnBootSplashSync === 'function') window.pinnBootSplashSync();
try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {   }
}
function bioUnlockDone() {
bioLocked = false;
lkFreshLock = false;
lkAutoCancelled = false;
if (bioOverlay) { bioOverlay.remove(); bioOverlay = null; }

if (typeof window.pinnBootSplashSync === 'function') window.pinnBootSplashSync();
}


function bioAutoUnlock() {
if (!bioLocked || bioBusy || lkAutoCancelled || !lkFreshLock || document.hidden) return;
if (document.readyState !== 'complete') return;
if (navigator.userActivation && !navigator.userActivation.hasBeenActive) return;
lkFreshLock = false;
if (lkBioReady()) bioTryUnlock(false);
else if (lkHasPin()) bioTryPin();
}
async function bioTryUnlock(byTap) {
if (!bioLocked || bioBusy) return;
if (!bioApplies()) { bioUnlockDone(); return; }
if (document.hidden) return;
if (byTap) lkAutoCancelled = false;
bioBusy = true;
var msg = bioOverlay ? bioOverlay.querySelector('[data-bio="msg"]') : null;
try {
if (await lkBioVerify()) bioUnlockDone();
else {
if (!byTap) lkAutoCancelled = true; 
if (msg && byTap) msg.textContent = tk('lock.failed');
}
} finally {
bioBusy = false;
}
}
async function bioTryPin() {
if (!bioLocked || bioBusy || !lkHasPin()) return;
if (document.hidden) return;
bioBusy = true;
try {
if (await lkAskPin({ top: true })) bioUnlockDone();
} finally {
bioBusy = false;
}
}



function bioUsePassword() {
if (!confirm(tk('lock.passwordConfirm'))) return;
bioUnlockDone();
try { if (typeof mlsHideGate === 'function') mlsHideGate(); } catch (e) {   }
if (typeof logout === 'function') logout();
}
 


async function renderLockCard() {
var card = document.getElementById('settingsLockAccordion');
if (!card) return;
var personal = lkPersonalDevice();
['bioSection', 'appLockSub', 'lockHint'].forEach(function (id) {
var el = document.getElementById(id);
if (el) el.classList.toggle('hidden', !personal);
});
if (typeof mlsRenderCardAccess === 'function') mlsRenderCardAccess();
var need = document.getElementById('lockNeedMethod');
if (!personal) { if (need) need.classList.add('hidden'); return; }
var method = bioMethodName();
var title = document.getElementById('bioTitle');
if (title) title.textContent = method;
var ok = await bioAvailable();
var c = lkCfg();
var mine = !!c.id && lkBioReady();
var btnCls = 'px-3 py-1.5 rounded-lg border border-ink/15 text-sm hover:border-pine transition';
var row = document.getElementById('bioRow');
if (row) {
row.innerHTML = mine
? '<span class="text-sm flex-1">' + escapeHtml(tk('mlock.bioOn', { method: method })) + '</span><button type="button" data-lk-act="bio-off" class="' + btnCls + '">' + escapeHtml(tk('mlock.remove')) + '</button>'
: (ok ? '<button type="button" data-lk-act="bio-on" class="' + btnCls + '">' + escapeHtml(tk('mlock.bioSet', { method: method })) + '</button>' : '');
}
var note = document.getElementById('bioUnavailable');
if (note) note.classList.toggle('hidden', ok || mine);
var has = lkHasMethod();
var toggle = document.getElementById('bioToggle');
var afterRow = document.getElementById('bioAfterRow');
var after = document.getElementById('bioAfter');
if (toggle) { toggle.checked = !!c.app; toggle.disabled = !c.app && !has; }
if (afterRow) afterRow.classList.toggle('hidden', !c.app);
if (after) after.value = String(c.after != null ? c.after : 1);
if (typeof mlsRenderCard === 'function') mlsRenderCard();
var menus = false;
try { var mc = typeof mlsCfg === 'function' ? mlsCfg() : null; menus = !!(mc && mc.user === bioUserId() && mc.views.length); } catch (e) { menus = false; }
if (need) {
need.textContent = tk('mlock.needMethod', { method: method });
need.classList.toggle('hidden', has || !(c.app || menus));
}
}
async function lkOnClick(ev) {
var t = ev.target.closest('[data-lk-act]');
if (!t) return;
var act = t.dataset.lkAct;
lkStatus('');
if (!(await lkVerifyForChange())) return;
var c = lkCfg();
try {
if (act === 'bio-on') { c.id = await bioCreateKey(); lkStatus(tk('mlock.bioOn', { method: bioMethodName() })); }
else if (act === 'bio-off') { c.id = ''; }
} catch (e) {
lkStatus((e && e.message && e.name !== 'NotAllowedError') ? e.message : tk('account.bio.failed'));
return;
}
bioSaveCfg(c);
if (!bioApplies()) bioUnlockDone();
renderLockCard();
}
async function bioToggleChanged() {
var toggle = document.getElementById('bioToggle');
var want = toggle.checked;
lkStatus('');
toggle.checked = !want; 
if (!(await lkVerifyForChange())) { renderLockCard(); return; }
var c = lkCfg();
if (want && !lkHasMethod()) { lkStatus(tk('mlock.needMethod', { method: bioMethodName() })); renderLockCard(); return; }
c.app = want;
bioSaveCfg(c);
lkStatus(tk(want ? 'lockc.appOn' : 'lockc.appOff'));
if (!want) bioUnlockDone();
renderLockCard();
}
async function bioAfterChanged() {
var sel = document.getElementById('bioAfter');
var v = Number(sel.value);
if (!(await lkVerifyForChange())) { renderLockCard(); return; }
var c = lkCfg();
c.after = [0, 1, 5, 15].indexOf(v) >= 0 ? v : 1;
bioSaveCfg(c);
}
(function bioInit() {



if (bioApplies()) bioShowLock();
document.addEventListener('visibilitychange', function () {
if (document.hidden) {
try { localStorage.setItem(BIO_AWAY_KEY, String(Date.now())); } catch (e) {   }

var c = bioCfg();
if (c && c.app && Number(c.after) === 0 && bioApplies()) bioShowLock();
return;
}
var cfg = bioCfg();
if (!cfg || !bioApplies()) { if (bioLocked) bioUnlockDone(); return; }
var away = 0;
try { away = Date.now() - Number(localStorage.getItem(BIO_AWAY_KEY) || Date.now()); } catch (e) { away = 0; }


if (!bioLocked && away >= Number(cfg.after || 0) * 60000) {
bioShowLock();
setTimeout(bioAutoUnlock, 450);
}
});
var toggle = document.getElementById('bioToggle');
if (toggle) toggle.addEventListener('change', bioToggleChanged);
var after = document.getElementById('bioAfter');
if (after) after.addEventListener('change', bioAfterChanged);
var row = document.getElementById('bioRow');
if (row) row.addEventListener('click', lkOnClick);
var card = document.getElementById('settingsLockAccordion');
if (card) card.addEventListener('toggle', function () { if (card.open) renderLockCard(); });


try {
pb.authStore.onChange(function () {
var valid = false;
try { valid = pb.authStore.isValid; } catch (e) { valid = false; }
if (!valid) {
lkVerifiedUntil = 0; lkFails = 0;
bioUnlockDone();
try { if (typeof mlsHideGate === 'function') mlsHideGate(); } catch (e2) {   }
}
});
} catch (e) {   }

})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('unlock');

;
/* js/menulock.js */


var MLS_KEY = 'pinn.menuLock';
var MLS_VIEWS = [
['overview', 'nav.overview'], ['calendar', 'nav.calendar'],
['tasks', 'nav.tasks'], ['family', 'nav.family'], ['recipes', 'nav.recipes'], ['pantry', 'nav.pantry'],
['lists', 'nav.lists'], ['finance', 'nav.finance'], ['documents', 'nav.documents'],

];
var MLS_AWAY_KEY = 'pinn.menuLock.away';
var mlsOpenUntil = 0; 
var mlsOpenView = ''; 
var mlsLastFree = 'account'; 
var mlsGate = null; 
var mlsBusy = false;

var MLS_SUBS = {

family: [['school', 'school.title', 'school'], ['pets', 'pet.pets4', 'pets'], ['location', 'family.location3', 'location'], ['health', 'gh.title']],
finance: [['expenses', 'fin.expenses'], ['savings', 'fin.savings'], ['allowance', 'depot.pocketMoney'], ['contracts', 'contract.contracts']],

home: [['defects', 'home.module.defects', 'home'], ['costs', 'home.module.costs', 'home'], ['meters', 'home.module.meters', 'home'],
['maintenance', 'home.module.maintenance', 'home'], ['garden', 'home.module.gardenTab', 'home']],
};

function mlsLabel(x) {
if (typeof x === 'function') { try { return String(x()); } catch (e) { return ''; } }
return x ? tk(x) : '';
}
function mlsIsKey(k) {
if (MLS_VIEWS.some(function (x) { return x[0] === k; })) return true;
var i = String(k).indexOf(':');
if (i < 0) return false;
var list = MLS_SUBS[k.slice(0, i)];
return !!list && list.some(function (x) { return x[0] === k.slice(i + 1); });
}
function mlsSubName(view, sub) {
var list = MLS_SUBS[view] || [];
var hit = list.find(function (x) { return x[0] === sub; });
if (hit && hit[1]) return mlsLabel(hit[1]);
return sub;
}
 
function mlsNormView(view) { view = viewNew(view); return view === 'household' ? 'tasks' : view; }



function mlsSubNew(view, sub) {
if (view === 'finance') return PINN_VOCAB.value('finTab', sub);
if (view === 'family') return PINN_VOCAB.value('famTab', sub);
if (view === 'home') return PINN_VOCAB.value('homeModule', sub);
return sub;
}
function mlsKeyNew(k) {
var s = String(k || ''), i = s.indexOf(':');
if (i < 0) return viewNew(s);
var v = viewNew(s.slice(0, i)), sub = s.slice(i + 1);
return v + ':' + mlsSubNew(v, sub);
}
function mlsCfg() {
var c = null;
try { c = JSON.parse(localStorage.getItem(MLS_KEY) || 'null'); } catch (e) { c = null; }
if (!c || typeof c !== 'object' || !c.user) return null;
var stored = Array.isArray(c.views) ? c.views : [];
c.views = stored.map(mlsKeyNew).filter(mlsIsKey);
if (stored.some(function (k, i) { return k !== mlsKeyNew(k); })) mlsSave(c); 
c.after = [0, 1, 5, 15].indexOf(Number(c.after)) >= 0 ? Number(c.after) : 5;
if ('bio' in c || 'pin' in c) {

try {
var b = bioCfg();
if (c.bio && (!b || b.user !== c.user || !b.id)) {
var nb = (b && b.user === c.user) ? b : { user: c.user, id: '', app: false, after: 1 };
nb.id = c.bio;
bioSaveCfg(nb);
}
} catch (e) {   }
delete c.bio; delete c.pin;
mlsSave(c);
}
return c;
}
function mlsSave(c) {
try {
if (c) localStorage.setItem(MLS_KEY, JSON.stringify(c));
else localStorage.removeItem(MLS_KEY);
} catch (e) {   }
}
function mlsAllowedHere() { return lkPersonalDevice(); }

function mlsActive() {
var c = mlsCfg();
if (!c || c.user !== bioUserId() || !c.views.length || !lkHasMethod()) return null;
return mlsAllowedHere() ? c : null;
}
function mlsMenuName(view) {
var m = MLS_VIEWS.find(function (x) { return x[0] === mlsNormView(view); });
return m ? mlsLabel(m[1]) : view;
}
 
function mlsMarkOpen(c, view) {
mlsOpenView = mlsNormView(view);
mlsOpenUntil = Date.now() + c.after * 60000;
}
function mlsIsOpen(c, view) {
if (c.after === 0) return mlsOpenView === mlsNormView(view);
return Date.now() < mlsOpenUntil;
}

function mlsCheck(view) {
var c = mlsActive();
var v = mlsNormView(view);
if (!c) { mlsHideGate(); return; }

if (c.after === 0 && mlsOpenView && mlsOpenView !== v && mlsOpenView.indexOf(v + ':') !== 0) mlsOpenView = '';
if (c.views.indexOf(v) < 0) { mlsLastFree = v; mlsHideGate(); return; }
if (mlsIsOpen(c, v)) { if (c.after > 0) mlsOpenUntil = Date.now() + c.after * 60000; mlsHideGate(); return; }
mlsShowGate(v);
}


function mlsHidden(keys) {
var c = mlsActive();
if (!c || !keys) return false;
var list = (Array.isArray(keys) ? keys : [keys]).map(mlsKeyNew);
return list.some(function (k) {
if (c.views.indexOf(k) < 0) return false;
if (c.after > 0) return Date.now() >= mlsOpenUntil;
return mlsOpenView !== k && mlsOpenView !== String(k).split(':')[0];
});
}
 



function mlsSubLocked(view, sub, peek) {
var c = mlsActive();
if (!c) return false;
view = viewNew(view);
sub = mlsSubNew(view, sub);
var key = view + ':' + sub;
if (!peek && c.after === 0 && mlsOpenView && mlsOpenView !== key && mlsOpenView !== view) mlsOpenView = '';
if (c.views.indexOf(key) < 0) return false;
if (c.after === 0 ? (mlsOpenView === key || mlsOpenView === view) : Date.now() < mlsOpenUntil) {
if (c.after > 0 && !peek) mlsOpenUntil = Date.now() + c.after * 60000;
return false;
}
return true;
}
function mlsLockedPaneHtml(view, sub) {
view = viewNew(view);
sub = mlsSubNew(view, sub);
var bioOk = lkBioReady(), pinOk = lkHasPin();
var name = mlsSubName(view, sub);
var main = 'px-4 py-2.5 rounded-xl bg-pine text-white text-sm font-medium hover:bg-pine/90 transition w-full max-w-xs';
var second = 'px-4 py-2.5 rounded-xl border border-ink/15 text-sm hover:border-pine transition w-full max-w-xs';
return '<div class="mls-sub-lock max-w-md mx-auto my-6 rounded-2xl border border-ink/10 bg-white px-6 py-8 text-center flex flex-col items-center gap-3" data-mls-sub="' + escapeHtml(view + ':' + sub) + '">' +
'<div class="text-4xl leading-none">🔒</div>' +
'<div class="font-head text-lg font-semibold">' + escapeHtml(tk('mlock.subTitle', { area: name })) + '</div>' +
'<p class="text-sm text-ink/55 max-w-xs" data-mls-sub-msg>' + escapeHtml(tk('mlock.subMsg', { method: bioMethodName() })) + '</p>' +
(bioOk ? '<button type="button" data-mls-sub-act="bio" class="' + main + '">' + escapeHtml(tk('lock.unlock', { method: bioMethodName() })) + '</button>' : '') +
(pinOk ? '<button type="button" data-mls-sub-act="pin" class="' + (bioOk ? second : main) + '">' + escapeHtml(tk('mlock.enterPin')) + '</button>' : '') +
'</div>';
}
function mlsRedraw(view) {
try {
if (view === 'family' && typeof renderFamily === 'function') renderFamily();
else if (view === 'finance' && typeof renderFinance === 'function') renderFinance();
else if (view === 'home' && typeof paCall === 'function') paCall('house.render'); 
if (currentView === 'settings' && typeof paRenderSettingsCards === 'function') paRenderSettingsCards(); 
} catch (e) {   }
}
async function mlsSubUnlock(box, how) {
var c = mlsActive();
var key = box.dataset.mlsSub;
if (!c || mlsBusy) return;
var ok = false;
mlsBusy = true;
try { ok = how === 'bio' ? await lkBioVerify() : await lkAskPin(); } finally { mlsBusy = false; }
if (!ok) {
var msg = box.querySelector('[data-mls-sub-msg]');
if (msg && how === 'bio') msg.textContent = tk('lock.failed');
return;
}
mlsMarkOpen(c, key);
mlsRedraw(key.split(':')[0]);
}
document.addEventListener('click', function (ev) {
var b = ev.target.closest && ev.target.closest('[data-mls-sub-act]');
if (!b) return;
var box = b.closest('[data-mls-sub]');
if (box) mlsSubUnlock(box, b.dataset.mlsSubAct);
});
 
var mlsBioCancelled = false;
function mlsHideGate() {
mlsBioCancelled = false;
if (mlsGate) { mlsGate.el.remove(); mlsGate = null; }
}
function mlsShowGate(view) {
var c = mlsActive();
if (!c) return;
if (mlsGate && mlsGate.view === view) return;
mlsHideGate();
var dark = document.documentElement.classList.contains('dark');
var el = document.createElement('div');
el.id = 'mlsGate';
el.setAttribute('role', 'dialog');
el.setAttribute('aria-modal', 'true');

el.style.cssText = 'position:fixed;inset:0;z-index:400;display:flex;flex-direction:column;align-items:center;padding:24px;text-align:center;' +
'padding-top:calc(24px + env(safe-area-inset-top, 0px));padding-bottom:calc(20px + env(safe-area-inset-bottom, 0px));' +
'background:' + (dark ? '#141416' : 'var(--c-paper, #FFFBFB)') + ';color:' + (dark ? '#f2f2f2' : '#1f2328') + ';';
var btn = 'width:100%;max-width:360px;border-radius:16px;font-size:16px;font-weight:600;cursor:pointer;min-height:52px;padding:12px 22px;';
el.innerHTML =
'<div style="flex:1;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:14px">' +
'<div style="font-size:48px;line-height:1">🔒</div>' +
'<div data-mls="title" class="font-head" style="font-size:24px;font-weight:600"></div>' +
'<div data-mls="msg" style="font-size:14px;opacity:.65;min-height:20px;max-width:320px"></div>' +
'</div>' +
'<div style="width:100%;display:flex;flex-direction:column;align-items:center;gap:10px">' +
'<button type="button" data-mls="bio" style="' + btn + 'border:0;background:var(--c-pine, #00374A);color:#fff;display:none"></button>' +
'<button type="button" data-mls="pin" style="' + btn + 'border:0;background:var(--c-pine, #00374A);color:#fff;display:none"></button>' +
'<button type="button" data-mls="back" style="' + btn + 'font-weight:500;background:none;border:1px solid ' + (dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.15)') + ';color:inherit"></button>' +
'<button type="button" data-mls="pw" style="width:100%;max-width:360px;font-size:13px;opacity:.6;background:none;border:0;padding:8px;color:inherit;cursor:pointer"></button>' +
'</div>';
var q = function (n) { return el.querySelector('[data-mls="' + n + '"]'); };
q('title').textContent = tk('mlock.gateTitle', { menu: mlsMenuName(view) });
q('msg').textContent = tk('mlock.gateMsg', { method: bioMethodName() });
q('back').textContent = tk('mlock.back');
q('pw').textContent = tk('lock.password');
var bioOk = lkBioReady(), pinOk = lkHasPin();
if (bioOk) { q('bio').style.display = 'block'; q('bio').textContent = tk('lock.unlock', { method: bioMethodName() }); }
if (pinOk) {
q('pin').style.display = 'block'; q('pin').textContent = tk('mlock.enterPin');
if (bioOk) { q('pin').style.background = 'none'; q('pin').style.color = 'inherit'; q('pin').style.border = '1px solid ' + (dark ? 'rgba(255,255,255,.25)' : 'rgba(0,0,0,.15)'); }
}
q('bio').addEventListener('click', function () { mlsGateBio(); });
q('pin').addEventListener('click', function () { mlsGatePin(); });
q('back').addEventListener('click', mlsGateBack);
q('pw').addEventListener('click', mlsUsePassword);
document.body.appendChild(el);
mlsGate = { view: view, el: el };
try { if (document.activeElement && document.activeElement.blur) document.activeElement.blur(); } catch (e) {   }



if (pinOk && !bioOk) setTimeout(function () { if (mlsGate && mlsGate.view === view) mlsGatePin(); }, 150);
else if (bioOk) setTimeout(function () {
if (mlsGate && mlsGate.view === view && !mlsBioCancelled &&
(!navigator.userActivation || navigator.userActivation.hasBeenActive)) mlsGateBio(true);
}, 350);
}
function mlsGateUnlocked() {
var c = mlsActive();
if (!mlsGate) return;
var view = mlsGate.view;
if (c) mlsMarkOpen(c, view);
mlsHideGate();
}
async function mlsGateBio(quiet) {
var c = mlsActive();
if (!c || !mlsGate || mlsBusy || document.hidden) return;
if (!quiet && mlsBioCancelled) mlsBioCancelled = false;
if (quiet && mlsBioCancelled) return;
mlsBusy = true;
try {
if (await lkBioVerify()) mlsGateUnlocked();
else if (quiet) mlsBioCancelled = true;
else if (mlsGate) mlsGate.el.querySelector('[data-mls="msg"]').textContent = tk('lock.failed');
} finally { mlsBusy = false; }
}
async function mlsGatePin() {
var c = mlsActive();
if (!c || !lkHasPin() || !mlsGate) return;
if (await lkAskPin()) mlsGateUnlocked();
}
function mlsGateBack() {
mlsHideGate();
var target = mlsLastFree;
var c = mlsActive();
if (c && c.views.indexOf(mlsNormView(target)) >= 0) target = 'account';
if (typeof setView === 'function') setView(target || 'account');
}
function mlsUsePassword() { bioUsePassword(); }

document.addEventListener('visibilitychange', function () {
if (document.hidden) {
try { localStorage.setItem(MLS_AWAY_KEY, String(Date.now())); } catch (e) {   }
return;
}
var c = mlsActive();
if (!c || typeof currentView === 'undefined') return;
var v = mlsNormView(currentView);
var hasSub = c.views.some(function (k) { return k.indexOf(v + ':') === 0; });
if (c.views.indexOf(v) < 0 && !hasSub) return;
var away = 0;
try { away = Date.now() - Number(localStorage.getItem(MLS_AWAY_KEY) || Date.now()); } catch (e) { away = 0; }
if (away < c.after * 60000) return;
mlsOpenView = ''; mlsOpenUntil = 0;
if (c.views.indexOf(v) >= 0) mlsShowGate(v);
else mlsRedraw(v); 
});
 
function mlsWorkingCfg() {
var c = mlsCfg();
var me = bioUserId();
if (!c || c.user !== me) c = { user: me, views: [], after: 5 };
return c;
}
function mlsRenderCardAccess() {
var sub = document.getElementById('settingsMenuLockAccordion');
if (sub) sub.classList.toggle('hidden', !mlsAllowedHere());
}
function mlsRenderCard() {
var box = document.getElementById('mlsBody');
if (!box || !mlsAllowedHere()) return;
var c = mlsWorkingCfg();
var items = MLS_VIEWS.map(function (m) {
return '<label class="flex items-center gap-2 text-sm cursor-pointer py-1"><input type="checkbox" data-mls-view="' + m[0] + '"' + (c.views.indexOf(m[0]) >= 0 ? ' checked' : '') +
' class="w-4 h-4 accent-[var(--c-pine)]"><span>' + escapeHtml(mlsLabel(m[1])) + '</span></label>';
}).join('');
var btnCls = 'px-3 py-1.5 rounded-lg border border-ink/15 text-sm hover:border-pine transition';
box.innerHTML =
'<p class="text-xs text-ink/50 leading-relaxed mb-2">' + escapeHtml(tk('mlock.intro', { method: bioMethodName() })) + '</p>' +
'<div class="grid grid-cols-2 gap-x-4 mb-3">' + items + '</div>' +
mlsSubsCardHtml(c) +
'<div class="flex items-center gap-3 mb-2"><span class="text-sm">' + escapeHtml(tk('account.bio.after')) + '</span>' +
'<select id="mlsAfter" class="rounded-lg border border-ink/15 px-2 py-1.5 text-sm bg-white">' +
[[0, 'account.bio.now'], [1, 'account.bio.min1'], [5, 'account.bio.min5'], [15, 'account.bio.min15']].map(function (o) {
return '<option value="' + o[0] + '"' + (c.after === o[0] ? ' selected' : '') + '>' + escapeHtml(tk(o[1])) + '</option>';
}).join('') + '</select></div>' +
'<p id="mlsStatus" class="text-xs text-ink/50 mt-2"></p>' +
(c.views.length ? '<button type="button" data-mls-act="reset" class="mt-2 ' + btnCls + ' text-ink/60">' + escapeHtml(tk('mlock.reset')) + '</button>' : '');
}

function mlsSubsCardHtml(c) {
var groups = Object.keys(MLS_SUBS).map(function (view) {
var subs = MLS_SUBS[view].filter(function (x) { return !(view === 'finance' && x[0] === 'allowance' && typeof wgShowAllowanceTab === 'function' && !wgShowAllowanceTab()) && !(x[2] && typeof paEntry === 'function' && !paEntry(x[2])); });
if (!subs.length) return ''; 
return '<div class="mb-2"><div class="text-[11px] uppercase tracking-wide text-ink/40 mb-0.5">' + escapeHtml(mlsMenuName(view)) + '</div>' +
'<div class="grid grid-cols-2 gap-x-4">' + subs.map(function (x) {
var key = view + ':' + x[0];
return '<label class="flex items-center gap-2 text-sm cursor-pointer py-1"><input type="checkbox" data-mls-view="' + key + '"' + (c.views.indexOf(key) >= 0 ? ' checked' : '') +
' class="w-4 h-4 accent-[var(--c-pine)]"><span>' + escapeHtml(mlsSubName(view, x[0])) + '</span></label>';
}).join('') + '</div></div>';
}).join('');
return '<div class="border-t border-ink/10 pt-3 mb-3"><div class="text-sm font-medium">' + escapeHtml(tk('mlock.subsTitle')) + '</div>' +
'<p class="text-xs text-ink/50 leading-relaxed mb-2">' + escapeHtml(tk('mlock.subsHint')) + '</p>' + groups + '</div>';
}
function mlsStatus(text) {
var s = document.getElementById('mlsStatus');
if (s) s.textContent = text || '';
}
async function mlsOnClick(ev) {
var t = ev.target.closest('[data-mls-act]');
if (!t || t.dataset.mlsAct !== 'reset') return;
if (!(await lkVerifyForChange())) { mlsStatus(tk('mlock.verifyChange')); return; }
mlsSave(null); mlsHideGate(); mlsOpenUntil = 0; mlsOpenView = '';
if (typeof renderLockCard === 'function') renderLockCard(); else mlsRenderCard();
}
async function mlsOnChange(ev) {
var t = ev.target;
var isView = t.matches && t.matches('[data-mls-view]');
var isAfter = t.id === 'mlsAfter';
if (!isView && !isAfter) return;
if (!(await lkVerifyForChange())) { mlsRenderCard(); mlsStatus(tk('mlock.verifyChange')); return; }
var c = mlsWorkingCfg();
if (isView) {
c.views = c.views.filter(function (v) { return v !== t.dataset.mlsView; });
if (t.checked) c.views.push(t.dataset.mlsView);
} else {
c.after = Number(t.value);
}
mlsSave(c);
mlsOpenUntil = 0; mlsOpenView = '';
if (typeof renderLockCard === 'function') renderLockCard(); else mlsRenderCard();
}
(function mlsInit() {
var box = document.getElementById('mlsBody');
if (box) { box.addEventListener('click', mlsOnClick); box.addEventListener('change', mlsOnChange); }


try {
pb.authStore.onChange(function () {
var valid = false;
try { valid = pb.authStore.isValid; } catch (e) { valid = false; }
if (!valid) { mlsHideGate(); mlsOpenUntil = 0; mlsOpenView = ''; }
});
} catch (e) {   }
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('menulock');

;
/* js/errorlog.js */





const ERRLOG_AREAS = [
{ id: 'sync', key: 'errorLog.area.sync', ico: '🔄' },
{ id: 'push', key: 'errorLog.area.push', ico: '🔔' },
{ id: 'sign_in', key: 'errorLog.area.signIn', ico: '🔒' },
{ id: 'security', key: 'errorLog.area.security', ico: '🚨' }, 
{ id: 'system', key: 'errorLog.area.system', ico: '⚙️' },
{ id: 'addons', key: 'errorLog.area.addons', ico: '🧩' }, 
].map(b => Object.defineProperty(b, 'label', { get() { return tk(this.key); }, enumerable: true }));

const ERRLOG_FORMER_AREAS = { anmeldung: 'sign_in', sicherheit: 'security' };
const LS_ERRLOG_SEEN = 'pinn.errorLogSeen';
let errLogData = null;

function errLogServerText(t) {
if (!t || typeof serverMessageText !== 'function') return t;
const whole = serverMessageText(t);
if (whole !== t) return whole;
const i = t.indexOf(': ');
if (i < 0) return t;
const rest = serverMessageText(t.slice(i + 2));
return rest !== t.slice(i + 2) ? t.slice(0, i + 2) + rest : t;
}
let errLogFilter = '';
let errLogOpenId = '';
function errLogCanUse() {
return (isCurrentUserAdmin() || isCurrentUserMainAdmin()) && !isCurrentUserGuest();
}
function errLogSeen() {
try { return localStorage.getItem(LS_ERRLOG_SEEN) || ''; } catch (e) { return ''; }
}
function errLogArea(id) {
return ERRLOG_AREAS.find(b => b.id === id) || { id: id, label: id || tk('errorLog.area.system'), ico: '⚙️' };
}

async function errLogRefreshSummary() {
const sub = document.getElementById('errLogSub');
const show = errLogCanUse() && !(typeof childLockActive === 'function' && childLockActive());
if (sub) sub.classList.toggle('hidden', !show);
const netSub = document.getElementById('netCheckSub');
if (netSub) netSub.classList.toggle('hidden', !show);
if (!show || !navigator.onLine) return;
let k = null;
try {
const res = await apiFetch('/api/pinn/errorlog/short', { cache: 'no-store' });
if (res.ok) k = await res.json();
} catch (e) { k = null; }
if (!k || !k.allowed) { if (sub) sub.classList.add('hidden'); return; }
const parts = [];
parts.push(k.open > 0 ? tk('errorLog.openErrors', { n: k.open }) : tk('errorLog.noOpenErrors'));
if (k.warnings > 0) parts.push(tk('errorLog.warnings', { n: k.warnings }));
if (k.latest) parts.push(tk('errorLog.lastAt', { when: devFmtWhen(k.latest) }));
const sum = document.getElementById('errLogSummary');
if (sum) sum.textContent = parts.join(' · ');
const fresh = k.open > 0 && k.latest && k.latest > errLogSeen();
['errLogBadge', 'mainAdminErrLogBadge'].forEach(id => {
const b = document.getElementById(id);
if (!b) return;
b.textContent = String(k.open > 9 ? '9+' : k.open);
b.classList.toggle('hidden', !fresh);
});
}
async function openErrLog() {
pinnModalToTop('errLogModal').classList.remove('hidden');
errLogOpenId = '';
await errLogLoad();
}

function errLogOpenFromUrl() {
let v = '';
try { v = new URLSearchParams(location.search).get('log') || ''; } catch (e) { v = ''; }
if (!v) return false;
try {
const q = new URLSearchParams(location.search);
PINN_VOCAB.dropParam(q, 'log');
history.replaceState(null, '', location.pathname + (q.toString() ? '?' + q.toString() : '') + location.hash);
} catch (e) {   }
if (!errLogCanUse()) return true;
if (ERRLOG_FORMER_AREAS[v]) v = ERRLOG_FORMER_AREAS[v];
if (ERRLOG_AREAS.some(b => b.id === v)) errLogFilter = v;
openErrLog();
return true;
}
function closeErrLog() {
document.getElementById('errLogModal').classList.add('hidden');
errLogRefreshSummary();
}
async function errLogLoad() {
const list = document.getElementById('errLogList');
document.getElementById('errLogStatus').textContent = '';
if (!navigator.onLine) { list.innerHTML = `<p class="sm-empty">${escapeHtml(tk('common.noConnection'))}</p>`; return; }
if (!errLogData) list.innerHTML = `<p class="sm-empty">${escapeHtml(tk('common.loading'))}</p>`;
try {
const res = await apiFetch('/api/pinn/errorlog?limit=300&language=' + encodeURIComponent((window.PINN_I18N && PINN_I18N.language && PINN_I18N.language.code) || 'en'), { cache: 'no-store' });
if (res.status === 404) throw new Error(tk('errorLog.serverMissing'));
const body = await res.json().catch(() => ({}));
if (!res.ok) throw new Error(body.error || tk('errorLog.loadFailed'));

(body.entries || []).forEach(x => { x.message = errLogServerText(x.message); x.details = errLogServerText(x.details); });
errLogData = body;
} catch (e) {
list.innerHTML = `<p class="text-xs text-red-500">${escapeHtml(e.message)}</p>`;
document.getElementById('errLogFilter').innerHTML = '';
return;
}
const items = errLogData.entries || [];
if (items.length) { try { localStorage.setItem(LS_ERRLOG_SEEN, items[0].lastSeen || ''); } catch (e) {   } }
errLogRender();
}
function errLogRender() {
const items = (errLogData && errLogData.entries) || [];
const counts = {};
items.forEach(x => { counts[x.area] = (counts[x.area] || 0) + 1; });
if (errLogFilter && !counts[errLogFilter]) errLogFilter = '';
const chips = [{ id: '', label: tk('errorLog.all'), n: items.length }].concat(
ERRLOG_AREAS.filter(b => counts[b.id]).map(b => ({ id: b.id, label: b.ico + ' ' + b.label, n: counts[b.id] })));
const filterEl = document.getElementById('errLogFilter');
filterEl.innerHTML = items.length ? chips.map(c =>
`<button type="button" class="el-chip${c.id === errLogFilter ? ' on' : ''}" data-f="${c.id}">${escapeHtml(c.label)}<small data-no-i18n>${c.n}</small></button>`).join('') : '';
filterEl.querySelectorAll('.el-chip').forEach(b => b.addEventListener('click', () => { errLogFilter = b.dataset.f; errLogRender(); }));
const list = document.getElementById('errLogList');
const shown = errLogFilter ? items.filter(x => x.area === errLogFilter) : items;
if (!shown.length) {
list.innerHTML = `<p class="sm-empty">${escapeHtml(tk('errorLog.empty'))}</p>`;
} else {
const mainAdmin = !!errLogData.mainAdmin;
list.innerHTML = shown.map(x => {
const b = errLogArea(x.area);
const ico = x.level === 'error' ? '⛔' : (x.level === 'warning' ? '⚠️' : 'ℹ️');
const sub = [b.label];
if (mainAdmin) sub.push(x.family ? (x.familyName || tk('errorLog.deletedFamily')) : tk('errorLog.server'));
sub.push(devFmtWhen(x.lastSeen));
if (x.count > 1) sub.push(tk('errorLog.repeatedSince', { n: x.count, when: devFmtWhen(x.first) }));
const open = x.id === errLogOpenId;
return `<div class="sm-row el-row${x.fixed ? ' done' : ''}" data-id="${escapeHtml(x.id)}">
        <div class="sm-row-ico el-ico-${escapeHtml(x.level)}">${ico}</div>
        <div class="sm-row-main">
          <span class="sm-row-title" data-no-i18n>${escapeHtml(x.message)}</span>
          <span class="sm-row-sub">${escapeHtml(sub.join(' · '))}${x.fixed ? ` · <span class="el-ok">${escapeHtml(tk('errorLog.okAgain'))}</span>` : ''}</span>
          ${open ? `${x.details ? `<pre class="el-details" data-no-i18n>${escapeHtml(x.details)}</pre>` : ''}
          <div class="flex flex-wrap gap-2 mt-2"><button type="button" class="sm-btn sm-small el-copy" data-id="${escapeHtml(x.id)}">${escapeHtml(tk('common.copy'))}</button><button type="button" class="sm-btn sm-small el-del" data-id="${escapeHtml(x.id)}">${escapeHtml(tk('common.delete'))}</button></div>` : ''}
        </div>
      </div>`;
}).join('');
}
list.querySelectorAll('.el-row').forEach(r => r.addEventListener('click', (ev) => {
if (ev.target.closest('button')) return;
errLogOpenId = errLogOpenId === r.dataset.id ? '' : r.dataset.id;
errLogRender();
}));
list.querySelectorAll('.el-del').forEach(btn => btn.addEventListener('click', async () => {
try {
await postJson('/api/pinn/errorlog/clear', { id: btn.dataset.id });
errLogOpenId = '';
await errLogLoad();
} catch (e) { document.getElementById('errLogStatus').textContent = e.message; }
}));
list.querySelectorAll('.el-copy').forEach(btn => btn.addEventListener('click', async () => {
const x = items.find(i => i.id === btn.dataset.id);
if (!x) return;
const text = '[' + x.area + '/' + x.level + '] ' + x.lastSeen + (x.count > 1 ? ' (' + x.count + '×)' : '') + '\n' + x.message + (x.details ? '\n' + x.details : '');
try { await navigator.clipboard.writeText(text); document.getElementById('errLogStatus').textContent = tk('common.copied'); }
catch (e) { document.getElementById('errLogStatus').textContent = tk('errorLog.copyFailed'); }
}));
document.getElementById('errLogClearDone').disabled = !items.some(x => x.fixed || x.level !== 'error');
document.getElementById('errLogClearAll').disabled = !items.length;
}
async function errLogClear(kind) {
const q = tk(kind === 'all' ? 'errorLog.clearAllConfirm' : 'errorLog.clearDoneConfirm');
if (!confirm(q)) return;
try {
const r = await postJson('/api/pinn/errorlog/clear', { kind: kind });
errLogOpenId = '';
await errLogLoad();
document.getElementById('errLogStatus').textContent = tk('errorLog.deleted', { n: r.deleted || 0 });
} catch (e) {
document.getElementById('errLogStatus').textContent = e.message;
}
}
document.getElementById('openErrLogBtn').addEventListener('click', () => openErrLog());
document.getElementById('errLogClose').addEventListener('click', closeErrLog);
document.getElementById('errLogModal').addEventListener('click', (e) => { if (e.target.id === 'errLogModal') closeErrLog(); });
document.getElementById('errLogReload').addEventListener('click', () => errLogLoad());
document.getElementById('errLogClearDone').addEventListener('click', () => errLogClear('fixed'));
document.getElementById('errLogClearAll').addEventListener('click', () => errLogClear('all'));
(function () {
const acc = document.getElementById('settingsSystemAccordion');
if (acc) acc.addEventListener('toggle', () => { if (acc.open) { sysRefreshSummary(); errLogRefreshSummary(); exportRefreshSub(); } });
})();


document.getElementById('checkUpdateBtn').addEventListener('click', async () => {
const statusEl = document.getElementById('versionCheckStatus');
statusEl.textContent = tk('settings.system.checking');
const hasUpdate = await checkForAppUpdate(false);
if (hasUpdate) {
statusEl.textContent = tk('settings.system.newVersionFound');
hardReload();
return;
}
if (sysCanUse() && navigator.onLine) {
statusEl.textContent = '';
openSysMaint({ check: true });
return;
}
statusEl.textContent = tk('settings.system.upToDate', { version: APP_VERSION });
setTimeout(() => { statusEl.textContent = ''; }, 4000);
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('errorlog');


async function netCheckRun() {
const box = document.getElementById('netCheckResult');
const btn = document.getElementById('netCheckBtn');
if (!box) return;
box.classList.remove('hidden');
box.className = 'mt-2 text-xs leading-snug text-ink/50';
box.textContent = tk('common.loading');
if (btn) btn.disabled = true;
let r = null;
try {
const res = await apiFetch('/api/pinn/network/check', { cache: 'no-store' });
if (res.ok) r = await res.json();
} catch (e) { r = null; }
if (btn) btn.disabled = false;
if (!r) { box.textContent = tk('sys.access.error'); return; }
const where = r.internal ? tk('sys.access.home') : tk('sys.access.internet');
const proxy = r.proxy && r.proxy.isSet ? r.proxy.value : tk('sys.access.proxyDefault');
box.className = 'net-check mt-2 text-xs leading-snug ' + (r.internal ? 'is-home' : 'is-net');
box.innerHTML = `<p class="font-medium text-ink/80 mb-1">${escapeHtml(tk('sys.access.result', { ip: r.address || '?', where }))}</p>`
+ `<p class="mb-1">${escapeHtml(tk('sys.access.proxy', { value: proxy }))}</p>`
+ (r.internal ? `<p>${escapeHtml(tk('sys.access.warn'))}</p>` : `<p>${escapeHtml(tk('sys.access.ok'))}</p>`);
}
(function () {
const btn = document.getElementById('netCheckBtn');
if (btn) btn.addEventListener('click', netCheckRun);
})();

;
/* js/versionlog.js */




const CHANGELOG_FILE = 'i18n/versionlog.zh.js';
let changelogLoadPromise = null;

function changelogData() {
return Array.isArray(window.PINN_CHANGELOG) ? window.PINN_CHANGELOG : [];
}


function changelogLoadTexts() {
if (changelogData().length) return Promise.resolve(true);
if (!changelogLoadPromise) {
changelogLoadPromise = new Promise(res => {
const sc = document.createElement('script');
sc.src = CHANGELOG_FILE + '?v=' + encodeURIComponent(APP_VERSION);
sc.onload = () => res(changelogData().length > 0);
sc.onerror = () => res(false);
document.head.appendChild(sc);
}).then(ok => { if (!ok) changelogLoadPromise = null; return ok; });
}
return changelogLoadPromise;
}

function changelogEntry(e) {
e = e || {};
const points = (e.points || e.punkte || []).map(([type, text]) => [type === 'neu' ? 'new' : type, text]);
return { v: String(e.v || ''), date: e.date || e.datum || '', title: e.title || e.titel || '', points };
}

function changelogText(e) {
const x = changelogEntry(e);
return { title: x.title, points: x.points };
}
const CHANGELOG_UI = {
dialog: '版本日志', close: '关闭', skip: '▸ 点击跳过', placeholder: '输入命令 …', inputLabel: '终端命令',
chipLatest: 'latest', chipList: 'list', guest: '访客', family: '家庭', memTest: '内存测试', connect: '正在连接 nas',
loading: '正在加载更新日志', found: '个条目', legend: '图例：', new: '新增', changed: '变更', fixed: '修复',
loadFailed: '更新日志加载失败，请检查网络后重试。', type: '输入', forCommands: '用于命令。',
commands: '可用命令', installed: '已安装：', notFound: '未找到版本“{v}”。', local: '本地',
versions: '版本', entries: '条目', resolution: '分辨率', network: '网络', niceTry: '想得美。',
reported: '此事件将报告给家人。', hello: '你好', denied: '拒绝访问。', history: '历史保持原样。',
unknown: '未找到命令：', typeDash: '– 输入', locale: 'zh-CN',
help: [['help', '这份帮助'], ['latest', '显示最新版本'], ['list', '简要列出所有版本'], ['log', '完整的更新日志'],
['v 0.xx', '显示指定版本'], ['neofetch', '系统信息'], ['whoami / date', '当前用户与时间'], ['clear', '清空屏幕'], ['exit', '关闭终端']],
};
function clT(key) {

if (key === 'family' && window.PINN_I18N && window.PINN_I18N.livingType === 'shared_flat') return '合租';
return CHANGELOG_UI[key];
}

function changelogApplyLang() {
const set = (id, attr, val) => { const el = document.getElementById(id); if (el) { if (attr) el.setAttribute(attr, val); else el.textContent = val; } };
set('changelogTerminal', 'aria-label', clT('dialog'));
set('changelogTermDot', 'aria-label', clT('close'));
set('changelogTermClose', 'aria-label', clT('close'));
set('changelogTermSkip', '', clT('skip'));
set('changelogTermInput', 'placeholder', clT('placeholder'));
set('changelogTermInput', 'aria-label', clT('inputLabel'));
document.querySelectorAll('#changelogTermChips .term-chip').forEach(b => {
if (b.dataset.cmd === 'latest') b.textContent = clT('chipLatest');
if (b.dataset.cmd === 'list') b.textContent = clT('chipList');
});
}
const changelogTerm = {
run: 0, 
fast: false, 
history: [],
histPos: 0,
inited: false,
booting: false,
bootPromise: null,
};
function termEsc(t) {
return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function termUserName() {
try {
const u = currentUser();
const n = (u && (u.username || u.name)) || clT('guest');
return String(n).toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9äöüß._-]/g, '') || clT('guest');
} catch (e) { return clT('guest'); }
}
function termPromptHtml() {
return `<span class="t-prompt-user">${termEsc(termUserName())}@pinn</span><span class="t-dim">:</span><span class="t-prompt-path">~/changelog</span><span class="t-dim">$</span>`;
}
function termScreen() { return document.getElementById('changelogTermScreen'); }
function termScrollDown() { const s = termScreen(); if (s) s.scrollTop = s.scrollHeight; }
function termSleep(ms, runId) {
if (changelogTerm.fast || ms <= 0) return Promise.resolve(runId === changelogTerm.run);
return new Promise(res => setTimeout(() => res(runId === changelogTerm.run), ms));
}
function termLine(html, cls) {
const div = document.createElement('div');
div.className = 't-line' + (cls ? ' ' + cls : '');
div.innerHTML = html == null ? '' : html;
termScreen().appendChild(div);
termScrollDown();
return div;
}
async function termType(el, text, runId, speed) {
for (let i = 0; i < text.length; i++) {
if (runId !== changelogTerm.run) return false;
if (changelogTerm.fast) { el.textContent += text.slice(i); break; }
el.textContent += text[i];
termScrollDown();
await termSleep(speed || 28, runId);
}
return runId === changelogTerm.run;
}

async function termEcho(cmd, runId, animate) {
const line = termLine(termPromptHtml() + ' <span class="t-white"></span>');
const target = line.querySelector('.t-white');
if (animate) return termType(target, cmd, runId, 38);
target.textContent = cmd;
return true;
}
function termEntryNodes(e) {
const nodes = [];
e = changelogEntry(e);
const L = changelogText(e);
const head = document.createElement('div');
head.className = 't-ver';
head.innerHTML = `<span class="t-ver-num">v${termEsc(e.v)}</span><span class="t-ver-rule"></span><span class="t-ver-date">${termEsc(e.date)}</span>`;
nodes.push(head);
const title = document.createElement('div');
title.className = 't-ver-title';
title.textContent = '» ' + L.title;
nodes.push(title);
const sym = { new: '+', fix: '*', info: '~' };
L.points.forEach(([type, text]) => {
const it = document.createElement('div');
it.className = 't-item';
it.innerHTML = `<span class="t-sym ${sym[type] ? type : ''}">${sym[type] || '-'}</span><span>${termEsc(text)}</span>`;
nodes.push(it);
});
return nodes;
}
async function termPrintEntries(entries, runId) {
for (const e of entries) {
for (const n of termEntryNodes(e)) {
if (runId !== changelogTerm.run) return false;
termScreen().appendChild(n);
termScrollDown();
if (!(await termSleep(45, runId))) return false;
}
}
return true;
}
function termFindEntry(q) {
const s = String(q || '').trim().replace(/^v/i, '');
if (!s) return null;
const toNum = x => { const m = String(x).match(/^(\d+)\.(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; };
const n = toNum(s);
if (!n) return null;
return changelogData().find(e => {
const parts = e.v.split('–').map(x => toNum(x.trim())).filter(Boolean);
if (!parts.length) return false;
const lo = parts[0], hi = parts[parts.length - 1];
const val = n[0] * 1000 + n[1];
return val >= lo[0] * 1000 + lo[1] && val <= hi[0] * 1000 + hi[1];
}) || null;
}
async function termBoot() {
changelogTerm.booting = true;
try { await termBootSequence(); } finally { changelogTerm.booting = false; }
}
async function termBootSequence() {
const runId = ++changelogTerm.run;
const skip = document.getElementById('changelogTermSkip');
if (skip) skip.style.display = changelogTerm.fast ? 'none' : '';
termScreen().innerHTML = '';
const entries = changelogData();
if (!entries.length) {
termLine('<span class="t-red">' + termEsc(clT('loadFailed')) + '</span>');
termBootDone();
return;
}
const boot = [
['<span class="t-dim">pinn. BIOS v' + termEsc(APP_VERSION) + ' · (c) ' + termEsc(clT('family')) + '</span>', 90],
['<span class="t-dim">' + termEsc((clT('memTest') + ' ').padEnd(21, '.')) + ' </span><span class="t-ok">OK</span>', 110],
['<span class="t-dim">' + termEsc((clT('connect') + ' ').padEnd(21, '.')) + ' </span><span class="t-ok">OK</span>', 110],
['<span class="t-dim">pocketbase ........... </span><span class="t-ok">OK</span>', 110],
];
for (const [html, ms] of boot) {
termLine(html);
if (!(await termSleep(ms, runId))) return;
}

const bar = termLine('');
const total = 20;
for (let i = 0; i <= total; i++) {
if (runId !== changelogTerm.run) return;
bar.innerHTML = `<span class="t-dim">${termEsc(clT('loading'))} </span><span class="t-bar">[${'█'.repeat(i)}${'░'.repeat(total - i)}]</span> <span class="t-amber">${Math.round(i / total * 100)}%</span>`;
if (!(await termSleep(22, runId))) return;
}
termLine('<span class="t-ok">[ OK ]</span> <span class="t-dim">' + entries.length + ' ' + termEsc(clT('found')) + '</span>');
termLine('');
if (!(await termSleep(150, runId))) return;
if (!(await termEcho('cat CHANGELOG', runId, true))) return;
if (!(await termSleep(180, runId))) return;
termLine('');
if (!(await termPrintEntries(entries, runId))) return;
termLine('');
termLine(`<span class="t-dim">${termEsc(clT('legend'))} </span><span class="t-sym new">+</span><span class="t-dim"> ${termEsc(clT('new'))}  </span><span class="t-sym info">~</span><span class="t-dim"> ${termEsc(clT('changed'))}  </span><span class="t-sym fix">*</span><span class="t-dim"> ${termEsc(clT('fixed'))}</span>`);
termLine(`<span class="t-dim">${termEsc(clT('type'))} </span><span class="t-cyan">help</span><span class="t-dim"> ${termEsc(clT('forCommands'))}</span>`);
termLine('');
termBootDone();
}
function termBootDone() {
changelogTerm.fast = true;
const skip = document.getElementById('changelogTermSkip');
if (skip) skip.style.display = 'none';
}
async function termRun(raw) {
const cmdLine = String(raw || '').trim();

if (changelogTerm.booting && changelogTerm.bootPromise) {
changelogTerm.fast = true;
await changelogTerm.bootPromise;
}
termBootDone();
const runId = ++changelogTerm.run;
await termEcho(cmdLine, runId, false);
if (!cmdLine) return;
const [cmd, ...args] = cmdLine.split(/\s+/);
const c = cmd.toLowerCase();
const arg = args.join(' ');
const entries = changelogData();
if (!entries.length && ['latest', 'new', 'list', 'ls', 'log', 'cat', 'changelog'].includes(c)) {
termLine(`<span class="t-red">${termEsc(clT('loadFailed'))}</span>`);
termLine('');
return;
}
if (c === 'help' || c === '?') {
termLine(`<span class="t-white t-bold">${termEsc(clT('commands'))}</span>`);
clT('help').forEach(([k, d]) => termLine(`  <span class="t-cyan">${termEsc(k.padEnd(14, ' '))}</span><span class="t-dim">${termEsc(d)}</span>`));
} else if (c === 'latest' || c === 'new') {
await termPrintEntries([entries[0]], runId);
} else if (c === 'list' || c === 'ls') {
entries.forEach(e => termLine(`<span class="t-amber">v${termEsc(e.v).padEnd(12, ' ')}</span><span class="t-white">${termEsc(changelogText(e).title)}</span>`));
} else if (c === 'log' || c === 'cat' || c === 'changelog') {
await termPrintEntries(entries, runId);
} else if (c === 'v' || c === 'version' || c === 'show' || /^v?\d+\.\d+/.test(c)) {
const q = /^v?\d+\.\d+/.test(c) ? c : arg;
if (!q) { termLine(`<span class="t-dim">${termEsc(clT('installed'))}</span><span class="t-amber">v${termEsc(APP_VERSION)}</span>`); }
else {
const e = termFindEntry(q);
if (e) await termPrintEntries([e], runId);
else termLine(`<span class="t-red">${termEsc(clT('notFound').replace('{v}', q))}</span> <span class="t-dim">${termEsc(clT('type'))}</span> <span class="t-cyan">${termEsc(clT('chipList'))}</span>`);
}
} else if (c === 'clear' || c === 'cls') {
termScreen().innerHTML = '';
return;
} else if (c === 'exit' || c === 'quit' || c === 'q' || c === 'logout') {
termLine('<span class="t-dim">logout</span>');
setTimeout(closeChangelogTerminal, 250);
return;
} else if (c === 'whoami') {
termLine(`<span class="t-white">${termEsc(termUserName())}</span>`);
} else if (c === 'date') {
termLine(`<span class="t-white">${termEsc(new Date().toLocaleString(clT('locale'), { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span>`);
} else if (c === 'neofetch') {
termLine([
'       _                ',
' _ __ (_)_ __  _ __     ',
"| '_ \\| | '_ \\| '_ \\    ",
'| |_) | | | | | | | |_  ',
'| .__/|_|_| |_|_| |_(_) ',
'|_|                     ',
].map(termEsc).join('\n'), 't-ascii t-ok');
const online = navigator.onLine ? '<span class="t-ok">online</span>' : '<span class="t-amber">offline</span>';
const info = [
['os', 'pinn. v' + APP_VERSION],
['host', location.host || clT('local')],
['backend', 'PocketBase @ NAS'],
['user', termUserName()],
[clT('versions'), String(entries.length) + ' ' + clT('entries')],
[clT('resolution'), `${window.innerWidth}×${window.innerHeight}`],
];
info.forEach(([k, v]) => termLine(`<span class="t-cyan t-bold">${termEsc(k.padEnd(10, ' '))}</span><span class="t-white">${termEsc(v)}</span>`));
termLine(`<span class="t-cyan t-bold">${termEsc(clT('network').padEnd(10, ' '))}</span>${online}`);
} else if (c === 'sudo') {
termLine(`<span class="t-red">${termEsc(clT('niceTry'))}</span> <span class="t-dim">${termEsc(clT('reported'))}</span>`);
} else if (c === 'echo') {
termLine(`<span class="t-white">${termEsc(arg)}</span>`);
} else if (c === 'hi' || c === 'hello') {
termLine(`<span class="t-white">${termEsc(clT('hello'))} ${termEsc(termUserName())} 👋</span>`);
} else if (c === 'rm') {
termLine(`<span class="t-red">${termEsc(clT('denied'))}</span> <span class="t-dim">${termEsc(clT('history'))}</span>`);
} else {
termLine(`<span class="t-red">${termEsc(clT('unknown'))}${termEsc(cmd)}</span> <span class="t-dim">${termEsc(clT('typeDash'))}</span> <span class="t-cyan">help</span>`);
}
termLine('');
}
function initChangelogTerminal() {
if (changelogTerm.inited) return;
changelogTerm.inited = true;
const input = document.getElementById('changelogTermInput');
const screen = termScreen();
document.getElementById('changelogTermClose').addEventListener('click', closeChangelogTerminal);
document.getElementById('changelogTermDot').addEventListener('click', closeChangelogTerminal);

screen.addEventListener('click', () => { if (!changelogTerm.fast) changelogTerm.fast = true; });
document.getElementById('changelogTermChips').addEventListener('click', (ev) => {
const b = ev.target.closest('.term-chip');
if (!b) return;
termRun(b.dataset.cmd);
});
input.addEventListener('keydown', (ev) => {
if (ev.key === 'Enter') {
ev.preventDefault();
const val = input.value;
input.value = '';
if (val.trim()) { changelogTerm.history.push(val.trim()); }
changelogTerm.histPos = changelogTerm.history.length;
termRun(val);
} else if (ev.key === 'ArrowUp') {
if (!changelogTerm.history.length) return;
ev.preventDefault();
changelogTerm.histPos = Math.max(0, changelogTerm.histPos - 1);
input.value = changelogTerm.history[changelogTerm.histPos] || '';
} else if (ev.key === 'ArrowDown') {
if (!changelogTerm.history.length) return;
ev.preventDefault();
changelogTerm.histPos = Math.min(changelogTerm.history.length, changelogTerm.histPos + 1);
input.value = changelogTerm.history[changelogTerm.histPos] || '';
}
});

input.addEventListener('focus', () => [100, 350, 700].forEach(ms => setTimeout(termScrollDown, ms)));
if (window.visualViewport) window.visualViewport.addEventListener('resize', () => {
if (!document.getElementById('changelogTerminal').classList.contains('hidden')) termScrollDown();
});
document.addEventListener('keydown', (ev) => {
if (ev.key === 'Escape' && !document.getElementById('changelogTerminal').classList.contains('hidden')) closeChangelogTerminal();
});
}
function openChangelogTerminal() {
initChangelogTerminal();
changelogApplyLang();
const overlay = document.getElementById('changelogTerminal');
document.getElementById('changelogTermPrompt').innerHTML = `<span class="t-prompt-user">${termEsc(termUserName())}@pinn</span><span class="t-dim">$</span>`;
document.getElementById('changelogTermTitle').textContent = `${termUserName()}@pinn: ~/changelog`;
overlay.classList.remove('hidden', 'term-off');
void overlay.offsetWidth; 
overlay.classList.add('term-on');
changelogTerm.histPos = changelogTerm.history.length;

changelogTerm.fast = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
const delay = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380;
changelogTerm.booting = true;

changelogTerm.bootPromise = Promise.all([changelogLoadTexts(), new Promise(res => setTimeout(res, delay))]).then(() => termBoot()).catch(() => {});
}
function closeChangelogTerminal() {
const overlay = document.getElementById('changelogTerminal');
if (!overlay || overlay.classList.contains('hidden')) return;
changelogTerm.run++; 
const input = document.getElementById('changelogTermInput');
if (input) { input.value = ''; input.blur(); }
overlay.classList.remove('term-on');
overlay.classList.add('term-off');
const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
setTimeout(() => {
overlay.classList.add('hidden');
overlay.classList.remove('term-off');
termScreen().innerHTML = '';
}, reduce ? 0 : 320);
}
document.getElementById('openChangelogBtn').addEventListener('click', openChangelogTerminal);
(function () {
const sideBtn = document.getElementById('sidebarVersionBtn');
if (!sideBtn) return;
sideBtn.addEventListener('click', openChangelogTerminal);
sideBtn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openChangelogTerminal(); } });
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('versionlog');
