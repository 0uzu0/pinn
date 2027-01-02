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

;/* js/qrcode.js */



const QR_BLOCKS = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39],
[22, 3, 36, 2, 37], [26, 4, 43, 1, 44], [30, 1, 50, 4, 51], [22, 6, 36, 2, 37]];
const QR_ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58]];
const QR_EXP = [], QR_LOG = [];
for (let i = 0, x = 1; i < 255; i++) { QR_EXP[i] = x; QR_LOG[x] = i; x = (x << 1) ^ (x & 128 ? 285 : 0); }
function qrMul(a, b) { return a && b ? QR_EXP[(QR_LOG[a] + QR_LOG[b]) % 255] : 0; }
function qrCorrection(data, n) {
let gen = [1];
for (let i = 0; i < n; i++) {
const next = new Array(gen.length + 1).fill(0);
gen.forEach((g, k) => { next[k] ^= g; next[k + 1] ^= qrMul(g, QR_EXP[i]); });
gen = next;
}
const rest = data.concat(new Array(n).fill(0));
for (let i = 0; i < data.length; i++) {
const f = rest[i];
if (f) gen.forEach((g, k) => { rest[i + k] ^= qrMul(g, f); });
}
return rest.slice(data.length);
}
function qrDataWords(v) { const b = QR_BLOCKS[v]; return b[1] * b[2] + (b[3] || 0) * (b[4] || 0); }
function qrWords(bytes, v) {
const bits = [];
const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
put(4, 4);
put(bytes.length, v < 10 ? 8 : 16);
bytes.forEach(b => put(b, 8));
const total = qrDataWords(v) * 8;
put(0, Math.min(4, total - bits.length));
while (bits.length % 8) bits.push(0);
const words = [];
for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
for (let pad = 236; words.length < total / 8; pad ^= 253) words.push(pad);
const [ec, n1, d1, n2 = 0, d2 = 0] = QR_BLOCKS[v];
const data = [], corr = [];
let at = 0;
for (let i = 0; i < n1 + n2; i++) { const len = i < n1 ? d1 : d2; data.push(words.slice(at, at + len)); at += len; corr.push(qrCorrection(data[i], ec)); }
const out = [];
for (let i = 0; i < Math.max(d1, d2); i++) data.forEach(b => { if (i < b.length) out.push(b[i]); });
for (let i = 0; i < ec; i++) corr.forEach(b => out.push(b[i]));
return out;
}
const QR_MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
(r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
(r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0];
function qrBch(val, poly, len) { let d = val << len; for (let i = 31; i >= len; i--) if ((d >>> i) & 1) d ^= poly << (i - len); return (val << len) | d; }
function qrPenalty(m) {
const n = m.length;
let p = 0, dark = 0;
const line = get => {
for (let a = 0; a < n; a++) {
let run = 1, hist = '';
for (let b = 0; b < n; b++) {
const v = get(a, b);
hist += v ? '1' : '0';
if (b && v === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
}
for (let i = hist.indexOf('1011101'); i >= 0; i = hist.indexOf('1011101', i + 1)) if (('0000' + hist).slice(i, i + 4) === '0000' || (hist + '0000').slice(i + 7, i + 11) === '0000') p += 40;
}
};
line((r, c) => m[r][c]);
line((c, r) => m[r][c]);
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
if (m[r][c]) dark++;
if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
}
return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
function qrMatrix(text) {
const bytes = Array.from(new TextEncoder().encode(text));
let v = 1;
while (v < QR_BLOCKS.length && bytes.length + (v < 10 ? 2 : 3) > qrDataWords(v)) v++;
if (v >= QR_BLOCKS.length) throw new Error('Text too long for a QR code');
const n = 17 + 4 * v;
const m = [...Array(n)].map(() => new Array(n).fill(false)), fixed = [...Array(n)].map(() => new Array(n).fill(false));
const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = !!on; fixed[r][c] = true; } };
[[3, 3], [3, n - 4], [n - 4, 3]].forEach(([R, C]) => {
for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(R + r, C + c, d !== 2 && d !== 4); }
});
const al = QR_ALIGN[v];
al.forEach(R => al.forEach(C => {
if (fixed[R][C]) return;
for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(R + r, C + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
}));
for (let i = 8; i < n - 8; i++) { if (!fixed[6][i]) set(6, i, i % 2 === 0); if (!fixed[i][6]) set(i, 6, i % 2 === 0); }
const format = (mask) => { 
const f = qrBch(mask, 0x537, 10) ^ 0x5412;
for (let i = 0; i < 15; i++) {
const on = (f >> i) & 1;
if (i < 6) set(i, 8, on); else if (i < 8) set(i + 1, 8, on); else set(n - 15 + i, 8, on);
if (i < 8) set(8, n - 1 - i, on); else if (i === 8) set(8, 7, on); else set(8, 14 - i, on);
}
set(n - 8, 8, true);
};
format(0);
if (v >= 7) { const f = qrBch(v, 0x1F25, 12); for (let i = 0; i < 18; i++) { const on = (f >> i) & 1, a = Math.floor(i / 3), b = n - 11 + i % 3; set(a, b, on); set(b, a, on); } }
const words = qrWords(bytes, v);
let i = 0;
for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
if (right === 6) right = 5;
for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
const r = up ? n - 1 - k : k, c = right - j;
if (fixed[r][c]) continue;
m[r][c] = i < words.length * 8 && !!((words[i >> 3] >> (7 - (i & 7))) & 1);
i++;
}
}
let best = null, bestP = Infinity;
QR_MASKS.forEach((fn, mask) => {
format(mask);
const t = m.map((row, r) => row.map((on, c) => (fixed[r][c] ? on : on !== fn(r, c))));
const p = qrPenalty(t);
if (p < bestP) { bestP = p; best = t; }
});
return best;
}
function qrSvg(text) {
const m = qrMatrix(text), n = m.length;
const NS = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('viewBox', `0 0 ${n + 8} ${n + 8}`);
svg.setAttribute('shape-rendering', 'crispEdges');
const bg = document.createElementNS(NS, 'rect');
bg.setAttribute('width', n + 8);
bg.setAttribute('height', n + 8);
bg.setAttribute('fill', '#fff');
const path = document.createElementNS(NS, 'path');
let d = '';
m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
path.setAttribute('d', d);
path.setAttribute('fill', '#000');
svg.append(bg, path);
return svg;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('qrcode');

;/* js/settingsmenu.js */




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
['tfa.title', '#accountCard', { part: 'account', click: '#openTwoFactorBtn' }],
['devices.title', '#devicesSection'],
['common.logOut', '#accountCard', { part: 'account', own: 'logout' }],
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
['setm.e.pushPantry', SETM_PUSH, Object.assign({ part: PinnViews.byId.pantry.id }, SETM_PUSH_OPT)],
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

function setmLogoutRow(e, hint) {
const row = setmMake('button', 'setm-row set-card setm-logout');
row.type = 'button';
const head = setmMake('span', 'setm-text');
const name = setmMake('span', 'setm-name', e.name);
head.appendChild(name);
if (hint) head.appendChild(setmMake('small', '', hint));
row.appendChild(head);
logoutBindButton(row, name);
return row;
}
SETM_OWN.logout = { ok: () => typeof logoutBindButton === 'function', row: setmLogoutRow, inList: true };
 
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
}

function setmOpenEntry(name, t) {
const b = t.click ? setmIn(t.click) : null;
if (b) b.click(); else setmOpenDetail(name, t);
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
const row = setmButton('setm-row set-card', () => setmOpenEntry(e.name, e.target));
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
if (a.e.target.click || (SETM_OWN[a.e.own] || {}).inList) { setmDetail = null; setmClearSearch(); setmRender(); setmScrollTop(); }
if (!(SETM_OWN[a.e.own] || {}).inList) setmOpenEntry(a.e.name, a.e.target);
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

;/* js/extensioncard.js */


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
if (x.deprecatedIn) html += '<p class="pa-note pa-warn">' + escapeHtml(tk('addon.deprecated', { v: x.deprecatedIn })) + '</p>';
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
let closed = false;
const done = (v) => {
if (closed) return;
closed = true;
wrap.classList.add('ui-pop-out');
setTimeout(() => wrap.remove(), 150);
resolve(v);
};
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
