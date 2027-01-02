/* pinn. – js/financeexpense.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Popup for an expense and for a recurring expense (split out of js/finance.js in 2.9.9.1, otherwise
   unchanged): open/close, pre-fill (depot, savings goal, category, extra fields), validation, saving a
   one-off booking and saving/updating/deleting a recurring entry. State and functions start with
   expense… / editingExpense… / openExpenseModal / closeExpenseModal.

   Loads right before js/finance.js: nothing here runs while the file loads, but the wiring of the
   finances page (in js/finance.js and js/contracts.js) binds the popup buttons while it loads. */
/* ---------- Popup: expense / recurring expense ---------- */
let editingExpenseId = null;
let editingRecurringId = null;
let expenseModalCategory = 'other';
let expenseModalExtra = { store: '', listId: '', items: [], createdBy: '' };
let expenseModalMode = { recurring: false, existing: false, asRecurring: false };
let expenseCategoryTouched = false; // Category chosen by the user? Then do not switch automatically on minus
let expenseModalLink = '';
let expenseLinkAuto = false;       // Assignment set automatically from the description (may still change while typing)
let expenseLinkTouched = false;    // Position chosen by the user (then no longer automatically from the description)
let expenseDepotTouched = false;   // Depot chosen by the user or preset (automatic assignment only within this depot)
// Assignment: 'spar:<position>' or 'depot:<depot>' (category Sparen) or 'kind:<member>' (category Kinder)

// preset: { category, link, amount (negative = income/withdrawal), title } - e.g. from within „Sparen“
function openExpenseModal({ expense = null, recurring = null, asRecurring = false, preset = null } = {}) {
  // Pocket money has its own popup
  if (recurring && recurring.allowanceFor) { openAllowanceModal(recurring.allowanceFor); return; }
  // Costs of a contract: changes go through the contract (Finance → Contracts)
  if (recurring && recurring.contract && vtContract(recurring.contract)) { openContractDetail(recurring.contract); return; }
  // Fuel, workshop & co. from „Fahrzeuge“: changes go through the vehicle entry
  if (expense && paCall('vehicles.logById', expense.id)) { paCall('vehicles.openLog', { logId: expense.id }); return; }
  editingExpenseId = expense ? expense.id : null;
  editingRecurringId = recurring ? recurring.id : null;
  const isRec = !!recurring || asRecurring;
  const src = expense || recurring || preset || {};
  expenseModalCategory = PINN_VOCAB.value('finCategory', src.category) || finDefaultExpenseCategory();
  expenseCategoryTouched = !!(expense || recurring || (preset && preset.category));
  expenseModalLink = src.link || '';
  expenseLinkAuto = false;
  // Savings: assign older entries without assignment to a position by name/ISIN, as in the evaluation
  if (PINN_VOCAB.value('finCategory', src.category) === FIN_SAVINGS_CATEGORY) expenseModalLink = finResolveSavingsLink({ link: expenseModalLink, title: src.title || '', note: src.note || '' });
  expenseLinkTouched = /^spar:/.test(expenseModalLink);
  expenseDepotTouched = /^(spar|depot):/.test(expenseModalLink);
  expenseModalMode = { recurring: !!recurring, existing: !!expense, asRecurring: !!asRecurring };
  expenseModalExtra = { store: src.store || '', listId: src.listId || '', items: Array.isArray(src.items) ? src.items : [], createdBy: src.createdBy || '' };

  const amountInput = document.getElementById('expenseAmountInput');
  amountInput.value = recurring ? euroInputValue(finRecurringAmountFor(recurring, finTodayIso()))
    : (preset && preset.amountText != null ? preset.amountText : euroInputValue(src.amount));
  document.getElementById('expenseTitleInput').value = src.title || '';
  document.getElementById('expenseStoreInput').value = src.store || '';
  document.getElementById('expenseNoteInput').value = src.note || '';
  let dateVal = finTodayIso();
  if (expense) dateVal = expense.date;
  if (recurring) dateVal = finRecStart(recurring) || finTodayIso();
  document.getElementById('expenseDateInput').value = dateVal;
  fillFinPaidBySelect('expensePaidBySelect', src.paidBy || (!expense && !recurring && currentMember() ? currentMember().id : ''), fundsActiveMode() ? activeFund() : null);
  renderFinCategoryPicker('expenseCategoryPicker', expenseModalCategory, finOnExpenseCategoryPicked);
  fundSplitSetupExpense(src);

  const repeatSel = document.getElementById('expenseRepeatSelect');
  repeatSel.value = recurring ? finRecInterval(recurring) : (asRecurring ? 'monthly' : '');
  // For an existing recurring entry only the rhythm can be changed, not „Einmalig“
  const onceOpt = repeatSel.querySelector('option[value=""]');
  onceOpt.disabled = !!recurring;
  onceOpt.hidden = !!recurring;
  // Existing one-off entry: repetition can be set up afterwards - the entry stays the first one,
  // the recurring entry continues from the next date (not for settlements)
  document.getElementById('expenseRepeatWrap').classList.toggle('hidden', !!expense && (expense.category === FIN_SETTLE_CATEGORY || !!expense.recurringId));
  updateExpenseSignUi();
  document.getElementById('expenseStoreBlock').classList.toggle('hidden', isRec);
  updateExpenseRecurringUi();

  const items = expenseModalExtra.items;
  document.getElementById('expenseItemsBlock').classList.toggle('hidden', !items.length);
  document.getElementById('expenseItemsSummary').textContent = tk('fin.itemsFromList', { n: items.length });
  document.getElementById('expenseItemsList').innerHTML = items.map(n => `<span class="inline-block px-2 py-0.5 rounded-full bg-ink/5 text-xs">${escapeHtml(n)}</span>`).join(' ');

  document.getElementById('deleteExpenseBtn').classList.toggle('hidden', !expense && !recurring);
  document.getElementById('chatExpenseBtn').classList.toggle('hidden', !((expense || recurring) && typeof paCanShare === 'function' && paCanShare()));
  document.getElementById('endRecurringBtn').classList.toggle('hidden', !recurring || !!recurring.until);
  document.getElementById('expenseModalError').classList.add('hidden');

  const suggestions = new Set();
  shoppingLists.forEach(l => l.name && suggestions.add(l.name));
  expenses.forEach(a => a.store && suggestions.add(a.store));
  document.getElementById('expenseStoreSuggestions').innerHTML = [...suggestions].slice(0, 60).map(s => `<option value="${escapeHtml(s)}"></option>`).join('');
  finExpenseDocsSetup(expense, isRec);

  document.getElementById('expenseModal').classList.remove('hidden');
  finAutoFocusAmount(amountInput);
}
function finOnExpenseCategoryPicked(id) {
  expenseModalCategory = id;
  expenseCategoryTouched = true;
  updateExpenseSignUi(); // Adjust title/hint (e.g. deposit/withdrawal for „Sparen“) and assignment
}
// Assignment: for „Sparen“ first the depot, then the position; for „Kinder“ the child
function updateExpenseLinkUi() {
  const wrap = document.getElementById('expenseLinkWrap');
  const sel = document.getElementById('expenseLinkSelect');
  const label = document.getElementById('expenseLinkLabel');
  const depotWrap = document.getElementById('expenseDepotWrap');
  const depotSel = document.getElementById('expenseDepotSelect');
  const cat = expenseModalCategory;
  let options = null;
  let showDepots = false;
  if (cat === FIN_SAVINGS_CATEGORY) {
    const depots = finDepots();
    const did = finLinkDepotId(expenseModalLink) || (depots[0] && depots[0].id) || '';
    showDepots = depots.length > 1;
    if (showDepots) {
      depotSel.innerHTML = depots.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(finDepotLabel(d) + (d.type === 'junior' ? ' (' + tk('depot.junior') + ')' : ''))}</option>`).join('');
      depotSel.value = did;
    }
    label.textContent = tk('depot.position');
    options = [['depot:' + did, tk('depot.noPosition')]].concat(finGoalsInDepot(did).map(g => ['position:' + g.id, finGoalOptionLabel(g)]));
    if (!showDepots && options.length < 2) options = null;
    else if (!options.some(o => o[0] === expenseModalLink)) expenseModalLink = 'depot:' + did;
  } else if (cat === FIN_KIDS_CATEGORY) {
    label.textContent = tk('fin.forWhom');
    options = [['', tk('fin.forAll')]].concat(finKidCandidates().map(m => ['child:' + m.id, memberLabel(m)]));
  }
  depotWrap.classList.toggle('hidden', !showDepots);
  if (!showDepots) depotSel.innerHTML = '';
  if (!options || options.length < 2 && !showDepots) {
    wrap.classList.add('hidden');
    sel.innerHTML = '';
    expenseModalLink = '';
    return;
  }
  sel.innerHTML = options.map(([v, t]) => `<option value="${escapeHtml(v)}">${escapeHtml(t)}</option>`).join('');
  sel.value = options.some(o => o[0] === expenseModalLink) ? expenseModalLink : options[0][0];
  expenseModalLink = sel.value;
  wrap.classList.remove('hidden');
}
// Different depot chosen in the entry popup: if it has exactly one position, suggest it right away
function onExpenseDepotChanged() {
  const did = document.getElementById('expenseDepotSelect').value;
  if (!finDepot(did)) return;
  expenseDepotTouched = true;
  expenseLinkTouched = false;
  expenseLinkAuto = false;
  const goals = finGoalsInDepot(did);
  const byText = finMatchGoalByText(document.getElementById('expenseTitleInput').value, did);
  expenseModalLink = byText ? 'position:' + byText.id : (goals.length === 1 ? 'position:' + goals[0].id : 'depot:' + did);
  expenseLinkAuto = !!byText;
  updateExpenseLinkUi();
}
function finExpenseAmountIsIncome() {
  const raw = String(document.getElementById('expenseAmountInput').value || '').trim();
  return /^[-−–—]/.test(raw);
}
// Minus before the amount = income: adjust title, colour, hint and (unless chosen by the user) category
function updateExpenseSignUi() {
  const income = finExpenseAmountIsIncome();
  const m = expenseModalMode;
  const saving = expenseModalCategory === FIN_SAVINGS_CATEGORY;
  const word = saving ? (income ? 'withdrawal' : 'deposit') : (income ? 'income' : 'expense');
  // Keys written out in full, so the key check finds every one of them
  const TITLES = {
    rec: { withdrawal: 'fin.title.rec.withdrawal', deposit: 'fin.title.rec.deposit', income: 'fin.title.rec.income', expense: 'fin.title.rec.expense' },
    edit: { withdrawal: 'fin.title.edit.withdrawal', deposit: 'fin.title.edit.deposit', income: 'fin.title.edit.income', expense: 'fin.title.edit.expense' },
    newRec: { withdrawal: 'fin.title.newRec.withdrawal', deposit: 'fin.title.newRec.deposit', income: 'fin.title.newRec.income', expense: 'fin.title.newRec.expense' },
    new: { withdrawal: 'fin.title.new.withdrawal', deposit: 'fin.title.new.deposit', income: 'fin.title.new.income', expense: 'fin.title.new.expense' },
  };
  let form;
  if (m.recurring) form = 'rec';
  else if (m.existing) form = 'edit';
  else if (m.asRecurring || document.getElementById('expenseRepeatSelect').value) form = 'newRec';
  else form = 'new';
  const title = tk(TITLES[form][word]);
  document.getElementById('expenseModalTitle').textContent = title;
  document.getElementById('expenseAmountField').classList.toggle('income', income && !saving);
  const hint = document.getElementById('expenseKindHint');
  hint.textContent = saving
    ? (income ? tk('fin.hint.withdrawal') : tk('fin.hint.deposit'))
    : (income ? tk('fin.hint.income') : tk('fin.hint.expense'));
  hint.style.color = income ? FIN_GREEN : '';
  if (!expenseCategoryTouched) {
    const incomeCat = finDefaultIncomeCategory();
    let want = expenseModalCategory;
    if (income && incomeCat) want = incomeCat;
    else if (!income && (expenseModalCategory === FIN_INCOME_CATEGORY || finIsIncomeCategory(expenseModalCategory))) want = finDefaultExpenseCategory();
    if (want !== expenseModalCategory) {
      expenseModalCategory = want;
      renderFinCategoryPicker('expenseCategoryPicker', expenseModalCategory, finOnExpenseCategoryPicked);
    }
  }
  updateExpenseLinkUi();
}
// ± key: the number keypad on the iPhone has no minus
function toggleExpenseSign() {
  const inp = document.getElementById('expenseAmountInput');
  const raw = String(inp.value || '').trim();
  inp.value = /^[-−–—]/.test(raw) ? raw.replace(/^[-−–—]\s*/, '') : '-' + raw;
  updateExpenseSignUi();
}
// First date of the repetition when an existing entry becomes recurring: the next one after it
function finExpenseSeriesStart(dateIso, interval) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso || '')) return '';
  return finRecDates({ start: dateIso, interval: interval || 'monthly' }, finIsoAddDays(dateIso, 1), finIsoAddDays(dateIso, 400))[0] || '';
}
function updateExpenseRecurringUi() {
  const interval = document.getElementById('expenseRepeatSelect').value;
  const converting = !!editingExpenseId && !!interval; // existing entry becomes recurring
  const isRec = !!editingRecurringId || (!!interval && !editingExpenseId);
  if (expenseModalMode && !expenseModalMode.recurring && !expenseModalMode.existing) updateExpenseSignUi();
  document.getElementById('expenseDateLabel').textContent = isRec ? tk('fin.firstEntryOn') : tk('fin.date');
  document.getElementById('expenseStoreBlock').classList.toggle('hidden', isRec);
  const docsWrap = document.getElementById('expenseDocsWrap');
  if (docsWrap) docsWrap.classList.toggle('hidden', isRec || isCurrentUserGuest());
  const info = document.getElementById('expenseRecurringInfo');
  const dateVal = document.getElementById('expenseDateInput').value;
  if (converting) {
    const next = finExpenseSeriesStart(dateVal, interval);
    if (next) {
      info.textContent = tk('fin.rec.convertInfo', { date: finDayLabel(next), rhythm: finRecDescribe({ start: next, interval }) });
      info.classList.remove('hidden');
    } else {
      info.classList.add('hidden');
    }
    return;
  }
  if (isRec && /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
    const r = editingRecurringId ? finance.recurring.find(x => x.id === editingRecurringId) : null;
    const probe = { start: dateVal, interval: interval || 'monthly' };
    let text = tk('fin.rec.autoBooked', { rhythm: finRecDescribe(probe) });
    const until = r ? finRecUntil(r) : '';
    if (until && until < finTodayIso()) {
      text = tk('fin.rec.endedLast', { date: new Date(until + 'T00:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) });
    } else {
      const next = finRecNext(probe);
      if (next) text += ' ' + tk('fin.rec.next', { date: finDayLabel(next) });
    }
    info.textContent = text;
    info.classList.remove('hidden');
  } else {
    info.classList.add('hidden');
  }
}
// Chat reference of an entry (an expense, or a recurring entry with the prefix "r:"): the title shown in the chat card
function finChatRef() {
  const rec = editingRecurringId ? finance.recurring.find(x => x.id === editingRecurringId) : null;
  const e = !rec && editingExpenseId ? expenses.find(x => x.id === editingExpenseId) : null;
  const src = rec || e;
  if (!src) return null;
  const amount = rec ? finRecurringAmountFor(rec, finTodayIso()) : src.amount;
  const title = String(src.title || src.store || '').trim();
  return { k: 'expense', id: rec ? 'r:' + rec.id : String(src.id), ti: [title, fmtEur(Math.abs(Number(amount) || 0))].filter(Boolean).join(' · ') };
}
// Opens the entry of a chat reference; false if it does not exist any more
function finOpenExpenseRef(id) {
  setView('finance');
  finSetTab('expenses');
  const s = String(id);
  if (s.indexOf('r:') === 0) {
    const r = finance.recurring.find(x => x.id === s.slice(2));
    if (!r) return false;
    openExpenseModal({ recurring: r });
    return true;
  }
  const e = expenses.find(x => x.id === s);
  if (!e) return false;
  openExpenseModal({ expense: e });
  return true;
}
function closeExpenseModal() {
  document.getElementById('expenseModal').classList.add('hidden');
  editingExpenseId = null;
  editingRecurringId = null;
  expenseDocPending = [];
}
function finSanitizeHistory(r) {
  const start = finRecStart(r);
  let hist = (Array.isArray(r.history) ? r.history : []).filter(h => h && h.from).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
  // Merge everything before the start: the last valid amount applies from the start
  const before = hist.filter(h => h.from <= start);
  const after = hist.filter(h => h.from > start);
  const startAmount = before.length ? before[before.length - 1].amount : (after.length ? after[0].amount : r.amount);
  hist = [{ id: start, from: start, amount: startAmount }, ...after];
  r.history = hist.map(h => ({ id: h.from, from: h.from, amount: h.amount }));
}
// Creates or changes a recurring entry (shared by expenses, savings plans and pocket money).
// Amount changes apply from today (or from the start) by default - previous entries keep
// their amount. applyFrom ('YYYY-MM-DD'): new amount applies retroactively from this day (start = for all).
function finUpsertRecurring(id, fields, applyFrom = null) {
  const date = fields.start;
  const base = { title: '', category: 'other', paidBy: '', note: '', link: '', ...fields,
    day: Number(date.slice(8, 10)), since: date.slice(0, 7), interval: fields.interval || 'monthly' };
  if (id) {
    finance.recurring = finance.recurring.map(r => {
      if (r.id !== id) return r;
      const upd = { ...r, ...base };
      const todayIso = finTodayIso();
      const explicit = /^\d{4}-\d{2}-\d{2}$/.test(applyFrom || '');
      let fromKey = explicit ? applyFrom : (date > todayIso ? date : todayIso);
      if (fromKey < date) fromKey = date;
      if (explicit || Math.abs(finRecurringAmountFor(r, fromKey) - fields.amount) > 0.001) {
        upd.history = (Array.isArray(r.history) ? r.history : []).filter(h => h.from < fromKey).concat([{ id: fromKey, from: fromKey, amount: fields.amount }]);
      }
      if (upd.until && finRecUntil(upd) < date) upd.until = '';
      finSanitizeHistory(upd);
      return upd;
    });
    return finance.recurring.find(r => r.id === id);
  }
  const r = { id: 'r' + newRecordId(), until: '', ...base, history: [{ id: date, from: date, amount: fields.amount }] };
  finance.recurring = [...finance.recurring, r];
  return r;
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('financeexpense');
