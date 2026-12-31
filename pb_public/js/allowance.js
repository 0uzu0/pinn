/* pinn. – js/allowance.js
   Part of the pinn. web app (pb_public/index.html). Loaded as a classic <script>, no build step:
   all top-level functions and variables share one global scope with the inline script in index.html and
   the other files in js/. Load order matters – see index.html.

   Contents (split out of js/savings.js in 2.9.9.1, unchanged otherwise):
   - Pocket money ("Taschengeld"): the plans per child, the balance with its movements, the popup for a
     plan and for a booking, and the pocket money block on the child page (kidAllowanceHtmlInner).
   - The savings part and initSavingsAndAllowanceUi() stay in js/savings.js, which comes right before
     this file; js/contracts.js, which comes after it, calls that init while it loads.
   The functions here use helpers of js/savings.js (finRound, finTodayIso, finRecIsRunning …) and the
   shared app basics (tk, escapeHtml, persistState) – all of them are global, and nothing runs while this
   file loads, so the order only has to hold when the user acts. */

const finOpenKidMoves = new Set(); // expanded „Letzte Bewegungen“ (latest movements) per child

/* ---------- Pocket money: data ---------- */
function finAllowancePlans(kidId) { return finance.recurring.filter(r => r.allowanceFor === kidId); }
function finCurrentAllowance(kidId, todayIso = finTodayIso()) {
  const plans = finAllowancePlans(kidId).filter(r => finRecIsRunning(r, todayIso));
  plans.sort((a, b) => (finRecStart(b) || '').localeCompare(finRecStart(a) || ''));
  return plans[0] || null;
}
function finPocket(kidId) { return finance.pocketMoney.find(p => p.id === kidId) || null; }
// Balance of a child (null = not tracked)
function finPocketState(kidId, todayIso = finTodayIso()) {
  const p = finPocket(kidId);
  if (!p || !p.track) return null;
  const start = /^\d{4}-\d{2}-\d{2}$/.test(p.start || '') ? p.start : '1970-01-01';
  const moves = [];
  finAllowancePlans(kidId).forEach(r => finRecDates(r, start, todayIso).forEach(d => {
    moves.push({ date: d, amount: finRecurringAmountFor(r, d), note: tk('depot.pocketMoney'), auto: true });
  }));
  finance.pocketLedger.filter(l => l.kid === kidId && l.date >= start && l.date <= todayIso).forEach(l => {
    moves.push({ id: l.id, date: l.date, amount: Number(l.amount) || 0, note: l.note || '', expenseId: l.expenseId || '' });
  });
  moves.sort((a, b) => (a.date === b.date ? 0 : a.date < b.date ? 1 : -1));
  const balance = finRound((Number(p.startBalance) || 0) + moves.reduce((s, m) => s + m.amount, 0));
  return { start, balance, moves };
}
// Members who count as children: child page active, or already pocket money/balance
function finIsKidish(m) {
  return isKidPageEnabled(m) || finance.recurring.some(r => r.allowanceFor === m.id) || finance.pocketMoney.some(p => p.id === m.id);
}
function finAllowanceKids() { return members.filter(finIsKidish); }
function finKidCandidates() { return members.filter(finIsKidish).concat(members.filter(m => !finIsKidish(m))); }

/* ---------- Pocket money: display ---------- */
function renderAllowances() {
  const pane = document.getElementById('finPaneAllowance');
  if (!pane) return;
  const todayIso = finTodayIso();
  const year = todayIso.slice(0, 4);
  const kids = finAllowanceKids();
  const monthRange = finPeriodRange('month', 0);
  const monthStats = finStats(monthRange);
  const kidsCat = monthStats.byCat.find(c => c.cat.id === FIN_KIDS_CATEGORY);
  const kidsMonth = kidsCat ? kidsCat.total : 0;
  const allowanceMonth = monthStats.entries.reduce((s, e) => {
    const r = e.recurringId ? finance.recurring.find(x => x.id === e.recurringId) : null;
    return r && r.allowanceFor ? s + (Number(e.amount) || 0) : s;
  }, 0);
  const perMonth = kids.reduce((s, m) => { const p = finCurrentAllowance(m.id, todayIso); return p ? s + finRecMonthly(p, todayIso) : s; }, 0);

  const summary = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.pocketMoneyPerMonth'))}</div>
          <div class="font-head text-2xl">${fmtEur(perMonth)}</div>
          <div class="text-xs text-ink/50">${escapeHtml(tk('depot.convertedAllChildren'))}</div>
        </div>
        <div class="text-right min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('pocket.catKids'))} · ${escapeHtml(monthRange.longShort)}</div>
          <div class="font-head text-2xl" style="color:${kidsMonth > 0 ? FIN_RED : 'inherit'}">${fmtEur(kidsMonth)}</div>
          <div class="text-xs text-ink/50">${escapeHtml(tk('pocket.ofWhich', { amount: fmtEur(allowanceMonth) }))}</div>
        </div>
      </div>
      <button type="button" id="finKidsShowExpenses" class="mt-3 text-xs text-pine">${escapeHtml(tk('depot.seeAllExpensesUnder'))}</button>
    </div>`;

  const cards = kids.map(m => {
    const plan = finCurrentAllowance(m.id, todayIso);
    const pocket = finPocketState(m.id, todayIso);
    const name = escapeHtml(memberLabel(m));
    let tiles = '';
    if (plan) {
      const next = finRecNext(plan, todayIso);
      const paidYear = finAllowancePlans(m.id).reduce((s, r) => s + finRecDates(r, year + '-01-01', todayIso).reduce((t, d) => t + finRecurringAmountFor(r, d), 0), 0);
      tiles = `<div class="grid grid-cols-3 gap-2 mt-3">
        ${finTile(tk('depot.next'), next ? escapeHtml(finDayLabel(next)) : '–', next ? fmtEur(finRecurringAmountFor(plan, next)) : '')}
        ${finTile(tk('depot.perMonth2'), fmtEur(finRecMonthly(plan, todayIso)), tk('depot.converted'))}
        ${finTile(tk('depot.sinceJan'), fmtEur(finRound(paidYear)), tk('depot.paidOut'))}
      </div>`;
    }
    const others = expenses.filter(e => e.category === FIN_KIDS_CATEGORY && e.link === 'child:' + m.id && e.date && e.date.slice(0, 4) === year && e.date <= todayIso)
      .concat(finRecurringEntries(year + '-01-01', todayIso).filter(e => e.link === 'child:' + m.id && e.category === FIN_KIDS_CATEGORY && !(finance.recurring.find(r => r.id === e.recurringId) || {}).allowanceFor))
      .reduce((s, e) => s + (Number(e.amount) || 0), 0);
    let pocketHtml = '';
    if (pocket) {
      const open = finOpenKidMoves.has(m.id);
      const moves = pocket.moves.slice(0, 10).map(mv => {
        const inner = `<span class="truncate">${escapeHtml(finDayLabel(mv.date))} · ${escapeHtml(mv.note || (mv.amount < 0 ? tk('fin.stat.spent') : tk('depot.received')))}${mv.auto ? '' : ' <span class="text-ink/35">✕</span>'}</span><span class="shrink-0 font-semibold" style="color:${mv.amount >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(mv.amount)}</span>`;
        return mv.auto
          ? `<div class="fin-move-row flex items-center justify-between gap-2 text-xs py-1 px-1">${inner}</div>`
          : `<button type="button" class="fin-move-row w-full flex items-center justify-between gap-2 text-xs py-1 px-1 rounded-lg hover:bg-white/70 text-left" data-move="${escapeHtml(mv.id)}" title="${escapeHtml(tk('depot.deleteEntry'))}">${inner}</button>`;
      }).join('');
      pocketHtml = `
        <div class="mt-3 rounded-xl bg-ink/5 p-3">
          <div class="flex items-center justify-between gap-3 flex-wrap">
            <div>
              <div class="text-[10px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.balance'))}</div>
              <div class="text-xl font-semibold" style="color:${pocket.balance >= 0 ? FIN_GREEN : FIN_RED}">${fmtEur(pocket.balance)}</div>
            </div>
            <div class="flex gap-2">
              <button type="button" data-act="out" class="px-2.5 py-1.5 rounded-lg border border-ink/15 bg-white text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.spent'))}</button>
              <button type="button" data-act="in" class="px-2.5 py-1.5 rounded-lg border border-ink/15 bg-white text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.received2'))}</button>
            </div>
          </div>
          ${pocket.moves.length ? `<details class="fin-kid-moves mt-2"${open ? ' open' : ''}><summary class="text-xs text-ink/50 cursor-pointer select-none">${escapeHtml(tk('depot.recentMovements'))}</summary><div class="mt-1">${moves}</div></details>` : ''}
        </div>`;
    }
    const kidPage = isKidPageEnabled(m);
    const visible = kidPage && m.kid && m.kid.showAllowance;
    const visText = visible ? tk('depot.visibleKidsPage')
      : kidPage ? tk('depot.notVisibleKidsPage')
      : tk('depot.noKidsPageActivated');
    return `
      <div class="fin-kid-card rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5" data-kid="${escapeHtml(m.id)}">
        <div class="flex items-center gap-3">
          <span class="w-12 h-12 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span>
          <div class="flex-1 min-w-0">
            <div class="font-head text-lg leading-tight truncate">${name}</div>
            <div class="text-xs text-ink/50 truncate">${plan ? `${fmtEur(finRecurringAmountFor(plan, todayIso))} · ${escapeHtml(finRecDescribe(plan))}` : tk('depot.noPocketMoneySet')}</div>
          </div>
          <button type="button" data-act="edit" class="shrink-0 px-3 py-1.5 rounded-lg ${plan ? 'border border-ink/15 text-ink/60' : 'bg-pine text-white'} text-xs hover:opacity-90 transition">${plan ? tk('common.edit') : tk('depot.set')}</button>
        </div>
        ${tiles}
        ${pocketHtml}
        ${paCall('kids.finHtml', m) || ''}
        ${others > 0 ? `<p class="text-xs text-ink/50 mt-3">${escapeHtml(tk('depot.moreExpenses', { name, year }))} <b>${fmtEur(finRound(others))}</b></p>` : ''}
        <p class="text-[11px] text-ink/45 mt-3">${visText}</p>
      </div>`;
  }).join('');

  const empty = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-5 text-center">
      <div class="text-4xl mb-2">🪙</div>
      <p class="text-sm text-ink/60 mb-3">${escapeHtml(tk('depot.noPocketMoneySet2'))}</p>
      <button type="button" id="finKidsEmptyAdd" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('depot.setPocketMoney'))}</button>
    </div>`;
  const addMore = kids.length && members.some(m => !finIsKidish(m))
    ? `<button type="button" id="finKidsAddOther" class="self-start text-xs text-pine px-1">${escapeHtml(tk('depot.pocketMoneyAnotherFamily'))}</button>` : '';

  pane.innerHTML = summary + (kids.length ? cards + addMore : empty);

  pane.querySelector('#finKidsShowExpenses').addEventListener('click', () => { finCategoryFilter = FIN_KIDS_CATEGORY; finSetTab('expenses'); });
  const emptyBtn = pane.querySelector('#finKidsEmptyAdd');
  if (emptyBtn) emptyBtn.addEventListener('click', () => openAllowanceModal(null));
  const addOther = pane.querySelector('#finKidsAddOther');
  if (addOther) addOther.addEventListener('click', () => openAllowanceModal(null));
  pane.querySelectorAll('.fin-kid-card').forEach(card => {
    const kidId = card.dataset.kid;
    card.querySelectorAll('[data-act]').forEach(b => b.addEventListener('click', () => {
      if (b.dataset.act === 'edit') openAllowanceModal(kidId);
      else openPocketModal(kidId, b.dataset.act);
    }));
    card.querySelectorAll('[data-move]').forEach(b => b.addEventListener('click', () => deletePocketMove(b.dataset.move)));
    card.querySelectorAll('[data-star-act]').forEach(b => b.addEventListener('click', () => paCall('kids.finAction', kidId, b.dataset.starAct, b.dataset.id)));
    const det = card.querySelector('.fin-kid-moves');
    if (det) det.addEventListener('toggle', () => { if (det.open) finOpenKidMoves.add(kidId); else finOpenKidMoves.delete(kidId); });
  });
}

/* ---------- Pocket money: popup ---------- */
let allowanceKidId = null;   // fixed child (editing) - for new pocket money from the selection
let allowancePlanId = null;  // running plan that is being edited
function allowanceModalKid() {
  return allowanceKidId ? memberById(allowanceKidId) : memberById(document.getElementById('finAllowanceKidSelect').value);
}
function openAllowanceModal(kidId) {
  if (!members.length) { finShowToast(tk('depot.firstCreateFamilyMembers'), true); return; }
  const kid = kidId ? memberById(kidId) : null;
  allowanceKidId = kid ? kid.id : null;
  const todayIso = finTodayIso();
  const kidSel = document.getElementById('finAllowanceKidSelect');
  if (!kid) {
    const free = finKidCandidates().filter(m => !finCurrentAllowance(m.id, todayIso));
    const list = free.length ? free : finKidCandidates();
    kidSel.innerHTML = list.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}${isKidPageEnabled(m) ? ' ⭐' : ''}</option>`).join('');
  }
  document.getElementById('finAllowanceKidWrap').classList.toggle('hidden', !!kid);
  const target = allowanceModalKid();
  const plan = target ? finCurrentAllowance(target.id, todayIso) : null;
  allowancePlanId = plan ? plan.id : null;
  document.getElementById('finAllowanceTitle').textContent = kid ? tk('depot.pocketMoney2', { name: memberLabelRaw(kid) }) : tk('depot.setPocketMoney');
  document.getElementById('finAllowanceAmount').value = plan ? euroInputValue(finRecurringAmountFor(plan, todayIso)) : '';
  document.getElementById('finAllowanceInterval').value = plan ? finRecInterval(plan) : 'weekly';
  document.getElementById('finAllowanceStart').value = plan ? (finRecStart(plan) || todayIso) : todayIso;
  fillFinPaidBySelect('finAllowancePaidBy', plan ? plan.paidBy : (currentMember() ? currentMember().id : ''));
  const pocket = target ? finPocket(target.id) : null;
  document.getElementById('finAllowanceTrack').checked = !!(pocket && pocket.track);
  document.getElementById('finAllowanceTrackStart').value = (pocket && pocket.start) || todayIso;
  document.getElementById('finAllowanceTrackBalance').value = pocket && Number(pocket.startBalance) ? euroInputValue(pocket.startBalance) : '';
  setAllowanceShowCheckbox();
  updateAllowanceModalUi();
  const hasAny = target && (finAllowancePlans(target.id).length || pocket || finance.pocketLedger.some(l => l.kid === target.id));
  document.getElementById('deleteFinAllowanceBtn').classList.toggle('hidden', !kid || !hasAny);
  document.getElementById('endFinAllowanceBtn').classList.toggle('hidden', !plan);
  document.getElementById('finAllowanceError').classList.add('hidden');
  document.getElementById('finAllowanceModal').classList.remove('hidden');
  armModalSnapshot('finAllowanceModal');
  finAutoFocusAmount(document.getElementById('finAllowanceAmount'));
}
function setAllowanceShowCheckbox() {
  const kid = allowanceModalKid();
  const box = document.getElementById('finAllowanceShowKid');
  const hint = document.getElementById('finAllowanceShowHint');
  const enabled = !!(kid && isKidPageEnabled(kid));
  box.disabled = !enabled;
  box.checked = enabled && !!(kid.kid && kid.kid.showAllowance);
  document.getElementById('finAllowanceShowWrap').classList.toggle('opacity-50', !enabled);
  hint.textContent = enabled
    ? tk('depot.childSeesAmountWhen')
    : tk('depot.noKidsPageActivated2', { name: kid ? memberLabelRaw(kid) : tk('depot.member') });
}
function updateAllowanceModalUi() {
  const start = document.getElementById('finAllowanceStart').value;
  const interval = document.getElementById('finAllowanceInterval').value;
  const info = document.getElementById('finAllowanceInfo');
  if (/^\d{4}-\d{2}-\d{2}$/.test(start)) {
    const probe = { start, interval };
    const next = finRecNext(probe);
    info.textContent = tk('pocket.bookedInfo', { rhythm: finRecDescribe(probe) }) + (next ? ' ' + tk('pocket.nextPayout', { date: finDayLabel(next) }) : '');
  } else {
    info.textContent = '';
  }
  document.getElementById('finAllowanceTrackOpts').classList.toggle('hidden', !document.getElementById('finAllowanceTrack').checked);
}
function closeAllowanceModal() {
  document.getElementById('finAllowanceModal').classList.add('hidden');
  allowanceKidId = null;
  allowancePlanId = null;
}
function saveAllowanceFromModal() {
  const errEl = document.getElementById('finAllowanceError');
  const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
  const kid = allowanceModalKid();
  if (!kid) return showErr(tk('depot.pleaseSelectChild'));
  const amount = parseEuro(document.getElementById('finAllowanceAmount').value);
  if (!(amount > 0)) return showErr(tk('fund.pleaseEnterAmount'));
  if (amount > 100000) return showErr(tk('fin.err.tooBig'));
  const interval = document.getElementById('finAllowanceInterval').value || 'weekly';
  const start = document.getElementById('finAllowanceStart').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) return showErr(tk('depot.pleaseChooseDateFirst'));
  const track = document.getElementById('finAllowanceTrack').checked;
  const trackStart = document.getElementById('finAllowanceTrackStart').value;
  const trackRaw = document.getElementById('finAllowanceTrackBalance').value.trim();
  const trackBalance = trackRaw ? parseEuro(trackRaw) : 0;
  if (track && !/^\d{4}-\d{2}-\d{2}$/.test(trackStart)) return showErr(tk('depot.pleaseSpecifyFromWhen'));
  if (track && trackRaw && !isFinite(trackBalance)) return showErr(tk('depot.pleaseEnterValidBalance'));
  const todayIso = finTodayIso();

  const fields = {
    title: (tk('depot.pocketMoney') + ' ') + (kid.name || memberLabelRaw(kid)), amount, category: FIN_KIDS_CATEGORY,
    paidBy: document.getElementById('finAllowancePaidBy').value, note: '', link: 'child:' + kid.id,
    interval, start, allowanceFor: kid.id,
  };
  let plan = allowancePlanId ? finance.recurring.find(r => r.id === allowancePlanId) : finCurrentAllowance(kid.id, todayIso);
  if (plan && (finRecInterval(plan) !== interval || finRecStart(plan) !== start)) {
    // What was already paid out stays as it was: end the old plan after the last payout, create a new one
    const oldStart = finRecStart(plan);
    const paid = start > oldStart ? finRecDates(plan, oldStart, finIsoAddDays(start, -1)).filter(d => d <= todayIso) : [];
    if (paid.length) {
      finance.recurring = finance.recurring.map(r => r.id === plan.id ? { ...r, until: paid[paid.length - 1] } : r);
      plan = null;
    }
  }
  finUpsertRecurring(plan ? plan.id : null, fields);

  const pocket = finPocket(kid.id);
  const others = finance.pocketMoney.filter(p => p.id !== kid.id);
  if (track) finance.pocketMoney = [...others, { id: kid.id, track: true, start: trackStart, startBalance: finRound(trackBalance) }];
  else if (pocket) finance.pocketMoney = [...others, { ...pocket, track: false }];

  const showBox = document.getElementById('finAllowanceShowKid');
  if (isKidPageEnabled(kid) && !!kid.kid.showAllowance !== showBox.checked) {
    kid.kid = { ...kid.kid, showAllowance: showBox.checked };
  }
  persistState();
  closeAllowanceModal();
  renderFinance();
  if (kidPageMemberId) renderKidPage();
  finShowToast(tk('depot.pocketMoneySaved', { name: memberLabelRaw(kid) }));
}
function endAllowanceFromModal() {
  const kid = allowanceModalKid();
  const plan = allowancePlanId ? finance.recurring.find(r => r.id === allowancePlanId) : null;
  if (!kid || !plan) return;
  if (!confirm(tk('depot.endPocketMoneyPrevious', { name: memberLabelRaw(kid) }))) return;
  finEndRecurring(plan.id);
  persistState();
  closeAllowanceModal();
  renderFinance();
  if (kidPageMemberId) renderKidPage();
  finShowToast(tk('depot.pocketMoneyEnded'));
}
function deleteAllowanceFromModal() {
  const kid = allowanceModalKid();
  if (!kid) return;
  if (!confirm(tk('depot.completelyDeletePocketMoney', { name: memberLabelRaw(kid) }))) return;
  undoBegin(memberLabelRaw(kid));
  finance.recurring = finance.recurring.filter(r => r.allowanceFor !== kid.id);
  finance.pocketMoney = finance.pocketMoney.filter(p => p.id !== kid.id);
  finance.pocketLedger = finance.pocketLedger.filter(l => l.kid !== kid.id);
  persistState();
  closeAllowanceModal();
  renderFinance();
  if (kidPageMemberId) renderKidPage();
}

/* ---------- Pocket money: balance movement (spent / received) ---------- */
let pocketKidId = null;
let pocketKind = 'out';
function openPocketModal(kidId, kind) {
  const kid = memberById(kidId);
  if (!kid) return;
  pocketKidId = kid.id;
  pocketKind = kind === 'in' ? 'in' : 'out';
  document.getElementById('finPocketAmount').value = '';
  document.getElementById('finPocketNote').value = '';
  document.getElementById('finPocketDate').value = finTodayIso();
  document.getElementById('finPocketBook').checked = false;
  document.getElementById('finPocketError').classList.add('hidden');
  updatePocketModalUi();
  document.getElementById('finPocketModal').classList.remove('hidden');
  armModalSnapshot('finPocketModal');
  finAutoFocusAmount(document.getElementById('finPocketAmount'));
}
function updatePocketModalUi() {
  const kid = memberById(pocketKidId);
  const name = kid ? memberLabelRaw(kid) : '';
  document.querySelectorAll('.fin-pocket-kind-btn').forEach(b => b.classList.toggle('active', b.dataset.kind === pocketKind));
  document.getElementById('finPocketTitle').textContent = pocketKind === 'out' ? tk('pocket.spentTitle', { name }) : tk('pocket.receivedTitle', { name });
  document.getElementById('finPocketBookWrap').classList.toggle('hidden', pocketKind !== 'in');
}
function closePocketModal() {
  document.getElementById('finPocketModal').classList.add('hidden');
  pocketKidId = null;
}
function savePocketFromModal() {
  const errEl = document.getElementById('finPocketError');
  const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
  const kid = memberById(pocketKidId);
  if (!kid) return closePocketModal();
  const amount = Math.abs(parseEuro(document.getElementById('finPocketAmount').value));
  if (!(amount > 0)) return showErr(tk('fund.pleaseEnterAmount'));
  if (amount > 100000) return showErr(tk('fin.err.tooBig'));
  const date = document.getElementById('finPocketDate').value;
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showErr(tk('fin.err.needDate'));
  const note = document.getElementById('finPocketNote').value.replace(/\s+/g, ' ').trim().slice(0, 120);
  const entry = { id: 'p' + newRecordId(), kid: kid.id, date, amount: pocketKind === 'out' ? -amount : amount, note, expenseId: '' };
  if (pocketKind === 'in' && document.getElementById('finPocketBook').checked) {
    const expId = newRecordId();
    finQueueSave({
      id: expId, amount, date, category: FIN_KIDS_CATEGORY, title: note || tk('pocket.extraFor', { name: kid.name || memberLabelRaw(kid) }),
      note: '', paidBy: currentMember() ? currentMember().id : '', link: 'child:' + kid.id,
      store: '', listId: '', items: [], createdBy: (currentUser() && currentUser().id) || '', created: new Date().toISOString(),
    });
    entry.expenseId = expId;
  }
  finance.pocketLedger = [...finance.pocketLedger, entry].slice(-1500);
  persistState();
  closePocketModal();
  renderFinance();
  if (kidPageMemberId) renderKidPage();
  finShowToast(pocketKind === 'out' ? tk('pocket.spentEntered', { amount: fmtEur(amount) }) : tk('pocket.receivedEntered', { amount: fmtEur(amount) }));
}
function deletePocketMove(id) {
  const l = finance.pocketLedger.find(x => x.id === id);
  if (!l) return;
  const linked = l.expenseId && expenses.some(x => x.id === l.expenseId);
  undoBegin(l.note);
  if (linked) finQueueDelete(l.expenseId);
  finance.pocketLedger = finance.pocketLedger.filter(x => x.id !== id);
  persistState();
  renderFinance();
  if (kidPageMemberId) renderKidPage();
}

/* ---------- Child page: show pocket money ---------- */
function kidMoney(v) {
  const r = finRound(v);
  return Number.isInteger(r) ? fmtEur0(r) : fmtEur(r);
}
function kidNextPayLabel(next, todayIso) {
  if (next === todayIso) return tk('pocket.kid.today');
  if (next === finIsoAddDays(todayIso, 1)) return tk('pocket.kid.tomorrow');
  const d = new Date(next + 'T00:00:00');
  const days = Math.round((d - new Date(todayIso + 'T00:00:00')) / 86400000);
  if (days < 7) return tk('pocket.kid.nextOn', { date: finWeekdayName(d.getDay()) });
  return tk('pocket.kid.nextOn', { date: d.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long' }) });
}
function kidAllowanceHtmlInner(m) {
  try {
    if (!finance || !m || !m.kid || !m.kid.showAllowance) return '';
    const todayIso = finTodayIso();
    const plan = finCurrentAllowance(m.id, todayIso);
    const pocket = finPocketState(m.id, todayIso);
    if (!plan && !pocket) return '';
    let lines = '';
    if (plan) {
      const next = finRecNext(plan, todayIso);
      lines += `<div class="kid-money-line">${escapeHtml(tk('pocket.kid.yours', { amount: kidMoney(finRecurringAmountFor(plan, next || todayIso)) }))}</div>`;
      lines += `<div class="kid-money-sub">${escapeHtml(FIN_KID_RHYTHM[finRecInterval(plan)] || '')}${next ? ' · ' + escapeHtml(kidNextPayLabel(next, todayIso)) : ''}</div>`;
    }
    if (pocket) lines += `<div class="kid-money-bal">${tk('pocket.kid.inYourBox', { amount: '<b>' + escapeHtml(kidMoney(pocket.balance)) + '</b>' })}</div>`;
    return `<div class="kid-money"><span class="kid-money-pig" aria-hidden="true">🐷</span><div style="min-width:0">${lines}</div></div>`;
  } catch (e) {
    return '';
  }
}


// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('allowance');
