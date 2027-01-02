/* pinn. – js/contracts.js
   Part of the pinn. web app (pb_public/index.html). Loaded as a classic <script>, no build step:
   all top-level functions and variables share one global scope with the inline script in
   index.html and the other files in js/. Load order matters – see index.html.
   Loaded first of the files in js/, before the pages that use contracts (js/outlook.js stays last and
   starts the app with bootApp()).

   Contents (moved unchanged from index.html in 1.51.0, only the comments were translated):
   - Contracts (page "Vertr\u00e4ge", vt…) – list with filters, search and sorting; date calculation of the
     notice period (vtStatus, the same calculation as on the server); automatic linking of recurring
     expenses from House and Vehicles with their contracts; overview tile with upcoming cancellation
     deadlines; push link /?vertrag=<ID>
   - Wiring of the events of the Finanzen page (period switch, swiping over the budget card, expense popup,
     completing the shopping, settings)
   Split out in 2.9.9.1 (all loaded right before this file, unchanged):
   - js/contractdocs.js: documents of contracts and receipts of expenses (upload, shrinking photos,
     short-lived file token, lists and viewer)
   - js/contractdialogs.js: the popups to cancel a contract and to edit contract categories
   - js/contractform.js: the popups to view and to create / edit a contract
   51 functions and 17 top-level let/const/var declarations. index.html only calls these functions later
   (when the user acts or from bootApp). The wiring runs while this file loads: attachOverviewSwipe on the
   overview tile, a click listener on #contractTileBody, initContractsUi() and initFinanceUi(). */

/* ==========================================================
   Finances → Contracts (page "Vertr\u00e4ge", vt…, fin…)
   ----------------------------------------------------------
   - Contracts are kept small in the family record (finance.contracts) and are synchronised like
     everything else - they can be created and changed offline:
       { id, name, provider, category (contract category), holder (member), customerNo, contractNo,
         start, termType: 'fixed' | 'open' | 'once', minMonths, firstEnd, renewMonths,
         notice: { value, unit: 'days'|'weeks'|'months' }, noticeMonthEnd,
         recurringId (recurring booking with the costs),
         reminder: { on, days, last, to: [member IDs] }, extraReminder: { date, text },
         cancel: { sent, effective, confirmed } | null, contact: { phone, email, web, address }, note }
   - Costs = an ordinary recurring booking (finance.recurring, field contract = contract ID). That way it
     appears automatically in the expenses, in the budget and in the evaluation. When the contract is
     cancelled, the booking ends at the end of the contract (untilByContract); withdrawing the
     cancellation undoes that.
   - Contract categories (finance.contractCategories) with a matching expense category (finCat),
     managed directly on the page (slider icon at the top right, as in the pantry "Vorrat").
   - Notice period: calculated from the end of the term, the renewal and the notice (vtStatus - the same
     calculation is on the server in pb_hooks/pinn-contracts.js). Push reminder X days beforehand
     (optionally additionally 3 days beforehand) to the selected members; plus a freely selectable own
     reminder.
   - Documents (contract, invoice, cancellation, confirmation …) and receipts for single expenses are
     stored as protected files in the PocketBase collection "finance_documents" (reference 'contract:<ID>' or
     'expense:<ID>'; until 2.0.0 'vertrag:' / 'ausgabe:' – js/vocab.js). Photos are shrunk before uploading. Files are opened via a short-lived
     file token - the files can never be fetched publicly.
   ========================================================== */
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
let vtFilterStatus = 'active';   // 'active' | 'cancelled' | 'all'
let vtFilterCategory = '';
let vtSearch = '';
let vtOnlyDue = false;
let vtSort = 'deadline';        // 'deadline' | 'name' | 'cost'
let vtDetailId = null;
let vtEditId = null;
let vtSaving = false;
let vtCheckTimer = null;

/* ---------- Date calculation (identical to pb_hooks/pinn-contracts.js) ---------- */
function vtIsIso(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function vtParts(iso) { return [Number(iso.slice(0, 4)), Number(iso.slice(5, 7)), Number(iso.slice(8, 10))]; }
function vtIso(y, m, d) { return y + '-' + pad2(m) + '-' + pad2(d); }
function vtDim(y, m) { return new Date(Date.UTC(y, m, 0)).getUTCDate(); }
function vtAddDays(iso, n) {
  const p = vtParts(iso);
  const t = new Date(Date.UTC(p[0], p[1] - 1, p[2] + n));
  return vtIso(t.getUTCFullYear(), t.getUTCMonth() + 1, t.getUTCDate());
}
// keepEom: if the day is the last day of the month, it stays there (Dec 31 + 3 months = Mar 31)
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
// State on a given day: { state: 'active'|'cancelled'|'ended' (until 2.0.4 'aktiv', 'gekuendigt', 'beendet'), kind, end, termEnd, nextEnd, deadline, daysLeft, earliestEnd, unknown }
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
// Earliest possible end of the contract if the cancellation is sent on the day sentIso
function vtEarliestEnd(c, sentIso) {
  const s = vtStatus({ ...c, cancel: null }, sentIso);
  if (s.kind === 'open') return s.earliestEnd || '';
  if (s.kind === 'once') return s.end || '';
  return s.nextEnd || '';
}

/* ---------- Display helpers ---------- */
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
  // In a shared flat (WG) the name does not indicate a common surname
  return (lastName && n && !/\s/.test(n) && householdType !== 'shared_flat') ? n + ' ' + lastName : n;
}

/* ---------- Categories ---------- */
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
  // Electricity, gas and housing are booked under the finance category "Fixed costs" (id fixed; the English IDs
  // before 3.0.7 were housing / household, stored values arrive as fixed / home_daily via pinn-vocab.js finCategory)
  cats.forEach(c => { if (c.finCat) c.finCat = PINN_VOCAB.value('finCategory', c.finCat); });
  cats.forEach(c => { if ((c.id === 'energy' || c.id === 'housing') && (c.finCat === 'household' || c.finCat === 'home_daily')) c.finCat = 'fixed'; });
  return catIconUpgrade(cats, CAT_ICON_UPGRADE.vt);
}
function vtCategories() { return (finance && Array.isArray(finance.contractCategories) && finance.contractCategories.length) ? finance.contractCategories : VT_DEFAULT_CATEGORIES; }
function vtCategory(id) {
  id = PINN_VOCAB.value('contractCategory', id);   // a former ID (add-on not adapted to 2.0) finds its category
  const cats = vtCategories();
  return cats.find(c => c.id === id) || cats.find(c => c.id === 'other') || VT_DEFAULT_CATEGORIES[VT_DEFAULT_CATEGORIES.length - 1];
}
function vtCatColor(cat) { return /^#[0-9a-fA-F]{6}$/.test((cat && cat.color) || '') ? cat.color : '#9A9A9A'; }

/* ---------- Contracts & costs ---------- */
function vtContracts() { return (finance && Array.isArray(finance.contracts)) ? finance.contracts : []; }
function vtContract(id) { return vtContracts().find(c => c.id === id) || null; }
function vtRec(c) { return (c && c.recurringId && finance) ? (finance.recurring.find(r => r.id === c.recurringId) || null) : null; }
function vtCost(c, today = finTodayIso()) {
  const r = vtRec(c);
  if (!r) return null;
  const running = finRecIsRunning(r, today) && !!finRecStart(r);
  const out = { r, running, amount: finRecurringAmountFor(r, today), interval: finRecInterval(r), monthly: running ? finRecMonthly(r, today) : 0, next: running ? finRecNext(r, today) : '', parts: [r] };
  // Further bookings on the same contract (e.g. rental contract: base rent, utilities, heating costs)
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
// What is due? (overview tile, notice at the top) -> [{ c, date, tone, title, sub, when }]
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
// Recurring expenses without a contract (suggestion „als Vertrag anlegen“ = create as contract)
function vtUnlinkedRecurring() {
  const today = finTodayIso();
  return finance.recurring.filter(r => !r.allowanceFor && !(r.contract && vtContract(r.contract))
    && r.category !== FIN_SAVINGS_CATEGORY && !finIsIncomeCategory(r.category)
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
// After every change: save, redraw, the server checks the family's due reminders
function vtAfterChange() {
  Promise.resolve(persistState()).then(vtScheduleServerCheck).catch(() => { /* to be supplied later */ });
  if (currentView === 'finance') renderFinance();
  paCall('vehicles.render'); // add-on "vehicles" (since 1.174.0)
  if (currentView === 'home') paCall('house.render'); // add-on "home" (since 1.179.0)
  renderFinRecurringEditor();
  refreshOverviewTiles();
}
function vtScheduleServerCheck() {
  clearTimeout(vtCheckTimer);
  vtCheckTimer = setTimeout(() => {
    if (!navigator.onLine || isCurrentUserGuest()) return;
    apiFetch('/api/pinn/contracts/check', { method: 'POST' }).catch(() => { /* the schedule takes over */ });
  }, 5000);
}

/* ---------- Page: Contracts ---------- */
/* ---------- Link automatically ----------
   Recurring expenses from other areas get their matching contract with a category:
   - House (rent): base rent, utilities, heating costs and parking space -> one rental contract (housing),
     open-ended with the notice period from House, landlord as contact
   - House (ownership): loan instalment -> loan contract (ends with the fixed-interest period), building
     insurance -> insurance, house fee (Hausgeld) -> housing, property tax and waste/sewage -> taxes & levies
   - Vehicles: vehicle tax -> taxes & levies (at the vehicle)
   - Other recurring expenses with tax/broadcasting fee/levy in the name -> taxes & levies
   Taxes, levies and fees are "running fixed costs" (fixedCosts: true; until 2.0.0 "fixkosten"): no cancelling, no deadline
   reminder. Deleted automatic contracts do not come back (finance.contractAutoSkip). The key of an automatic contract
   ("auto") is "home-rent:<home ID>", "vehicle-tax:<vehicle ID>", "rec:<booking ID>" … (until 2.0.0 "haus-miete:",
   "fz-steuer:" … – js/vocab.js contractAuto, converted when the finance data is loaded).
   Runs idempotently when Finanzen is opened and after saving in House. */
// Name of a home (same rule as hsName of the add-on "home")
function vtHomeName(h) { return (h && String(h.name || '').trim()) || tk(h && (h.mode === 'owned' || h.mode === 'let') ? 'home.ourHome' : 'home.ourFlat'); }
const VT_SUBMISSION_RE = /(kfz[- ]?steuer|grundsteuer|hundesteuer|zweitwohnungssteuer|rundfunk|beitragsservice|\bgez\b|kurtaxe|stra\u00dfenreinigung|abwassergeb\u00fchr|m\u00fcllgeb\u00fchr|abfallgeb\u00fchr|kirchensteuer)/i;
function vtAutoLink() {
  if (!finance || !Array.isArray(finance.recurring) || isCurrentUserGuest()) return false;
  try { if (typeof childLockActive === 'function' && childLockActive()) return false; } catch (e) { /* ignore */ }
  // Create the names in the language of the app (afterwards they are ordinary, editable entries)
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
  // Get the contract for the key or create it, and attach the bookings to it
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
  // House: the homes live in the finance data of pinn. (the page is the add-on "home" since 1.179.0 – the contracts of its fixed
  // costs are finance and are kept up to date here, also while the add-on is off)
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
        // Reminder half a year before the end of the fixed-interest period (compare follow-up financing)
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
  // Vehicles: vehicle tax
  (paCall('vehicles.list') || []).forEach(v => {
    const r = recById(v.taxRecId);
    if (!r) return;
    attach('vehicle-tax:' + v.id, [r], () => ({ name: tk('vehicle.vehicleTax') + ' · ' + paCall('vehicles.name', v), provider: tk('vehicle.customsOffice'), category: 'taxes', fixedCosts: true, vehicle: v.id }));
  });
  // Other recurring expenses that are clearly taxes or levies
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
  loadFinDocs(); // in the background (number of documents)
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

/* ---------- Overview tile: upcoming cancellation deadlines ---------- */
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
// Hiding by swiping (like birthdays): key = contract + date, so the next deadline of the same contract shows again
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
  // Cancellation deadline (since 1.168.0): short popup "cancel now / let it run / open"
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
// Opens a contract (also from a chat reference); false if it does not exist any more
function vtOpenContract(id) {
  if (isCurrentUserGuest()) return false;
  setView('finance');
  finSetTab('contracts');
  if (!vtContract(id)) return false;
  openContractDetail(id);
  return true;
}
// Push message tapped: /?vertrag=<ID> opens the contract
function vtOpenFromUrl() {
  const id = PinnRoute.get('contract');
  if (!id) return;
  PinnRoute.clear('contract');
  if (isCurrentUserGuest() || !vtContract(id)) return;
  setView('finance');
  finSetTab('contracts');
  openContractDetail(id);
}

/* ---------- Wiring ---------- */
(function initContractsUi() {
  document.getElementById('finDocFileInput').addEventListener('change', onFinDocFilesChosen);
  document.getElementById('contractSearchInput').addEventListener('input', (e) => { vtSearch = e.target.value; renderContracts(); });
  document.getElementById('contractDueToggle').addEventListener('click', () => { vtOnlyDue = !vtOnlyDue; renderContracts(); });
  document.querySelectorAll('.contract-status-btn').forEach(b => b.addEventListener('click', () => { vtFilterStatus = b.dataset.cstatus; renderContracts(); }));
  document.getElementById('contractCategoryFilter').addEventListener('change', (e) => { vtFilterCategory = e.target.value; renderContracts(); });
  document.getElementById('contractSortSelect').addEventListener('change', (e) => { vtSort = e.target.value; renderContracts(); });

  // View
  document.getElementById('closeContractDetailBtn').addEventListener('click', closeContractDetail);
  document.getElementById('contractDetailModal').addEventListener('click', (e) => { if (e.target.id === 'contractDetailModal') closeContractDetail(); });

  // Create / edit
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

  // Cancel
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

  // Categories
  document.getElementById('closeContractCategoryBtn').addEventListener('click', () => attemptCloseModal('contractCategoryModal', closeContractCategories));
  document.getElementById('cancelContractCategoryBtn').addEventListener('click', () => attemptCloseModal('contractCategoryModal', closeContractCategories));
  wireModalOutsideClick('contractCategoryModal', closeContractCategories);
  document.getElementById('saveContractCategoryBtn').addEventListener('click', saveContractCategories);
  document.getElementById('addContractCategoryBtn').addEventListener('click', addContractCategory);

  // Receipts on expenses
  document.getElementById('expenseDocAddBtn').addEventListener('click', () => {
    finPickDocs({ mode: 'expense', reference: editingExpenseId ? 'expense:' + editingExpenseId : '', type: 'receipt' });
  });

  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && currentView === 'finance' && finTab === 'contracts') { loadFinDocs(); renderContracts(); }
  });
})();

/* ---------- Events ---------- */
(function initFinanceUi() {
  document.querySelectorAll('.fin-period-btn').forEach(btn => btn.addEventListener('click', () => {
    if (finPeriod === btn.dataset.period) return;
    // When the grouping changes, jump to the period that contains the previously selected one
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

  // Swiping over the budget card switches the period
  const card = document.getElementById('finBudgetCard');
  let sx = null, sy = null;
  card.addEventListener('touchstart', (e) => { if (e.touches.length === 1) { sx = e.touches[0].clientX; sy = e.touches[0].clientY; } }, { passive: true });
  card.addEventListener('touchend', (e) => {
    if (sx === null) return;
    const dx = e.changedTouches[0].clientX - sx, dy = e.changedTouches[0].clientY - sy;
    sx = null; sy = null;
    if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { finOffset += dx < 0 ? 1 : -1; renderFinance(); }
  }, { passive: true });

  // Expense popup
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
  signBtn.addEventListener('pointerdown', (e) => e.preventDefault()); // Keep keyboard/focus in the amount field
  signBtn.addEventListener('mousedown', (e) => e.preventDefault());
  signBtn.addEventListener('click', toggleExpenseSign);

  // Changed amount: from when?
  document.querySelectorAll('#finScopeModal input[name="finScope"]').forEach(inp => inp.addEventListener('change', () => finScopeSelect(inp.value)));
  document.getElementById('finScopeDate').addEventListener('focus', () => { if (finScopeValue() !== 'date') finScopeSelect('date'); });
  document.getElementById('finScopeDate').addEventListener('change', () => { if (finScopeValue() !== 'date') finScopeSelect('date'); else updateFinScopeDateSub(); });
  document.getElementById('finScopeDate').addEventListener('input', updateFinScopeDateSub);
  document.getElementById('closeFinScopeBtn').addEventListener('click', () => finScopeFinish(null));
  document.getElementById('cancelFinScopeBtn').addEventListener('click', () => finScopeFinish(null));
  document.getElementById('saveFinScopeBtn').addEventListener('click', confirmFinScope);
  document.getElementById('finScopeModal').addEventListener('click', (e) => { if (e.target.id === 'finScopeModal') finScopeFinish(null); });

  // Complete shopping
  document.getElementById('closeCheckoutBtn').addEventListener('click', closeShoppingCheckout);
  document.getElementById('checkoutSaveBtn').addEventListener('click', () => finishShoppingCheckout(true));
  document.getElementById('checkoutSkipBtn').addEventListener('click', () => finishShoppingCheckout(false));
  document.getElementById('checkoutAmountInput').addEventListener('input', updateCheckoutBudgetHint);
  document.getElementById('checkoutDateInput').addEventListener('change', updateCheckoutBudgetHint);
  document.getElementById('checkoutAmountInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); finishShoppingCheckout(true); } });
  document.getElementById('shoppingCheckoutModal').addEventListener('click', (e) => { if (e.target.id === 'shoppingCheckoutModal') closeShoppingCheckout(); });

  // Settings
  document.getElementById('closeFinanceSettingsBtn').addEventListener('click', closeFinanceSettings);
  document.getElementById('cancelFinanceSettingsBtn').addEventListener('click', closeFinanceSettings);
  document.getElementById('saveFinanceSettingsBtn').addEventListener('click', saveFinanceSettings);
  document.getElementById('finBudgetInput').addEventListener('input', updateFinBudgetInfo);
  const budgetSignBtn = document.getElementById('finBudgetSignBtn');
  budgetSignBtn.addEventListener('pointerdown', (e) => e.preventDefault()); // Keep keyboard/focus in the amount field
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

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('contracts');

// Cost tile in the contract popup (1.62): the amount stays in one line, the tiles wrap on small phones
function vtCostTile(label, value, sub) {
  return `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-ink/40 truncate">${label}</div>
      <div class="vt-tile-v">${value}</div>
      ${sub ? `<div class="text-[11px] text-ink/50 leading-snug">${sub}</div>` : ''}
    </div>`;
}
