/* pinn. – js/contractform.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   The contract popups (split out of js/contracts.js in 2.9.9.1, otherwise unchanged):
   - view a contract (details, linked recurring expense, documents, history of the notice period)
   - create / edit a contract (period, notice period, automatic minimum term, cancellation deadline,
     categories, linked account/booking, file token), with its validation and the fund category
   All names start with vt… / openContract… / closeContract… / saveContract… / deleteContract….

   Loads right before js/contracts.js: it attaches one listener to the static element #cfFund while it
   loads, and js/contracts.js binds its buttons to these functions while it loads.
*/

/* ---------- Popup: view contract ---------- */
function openContractDetail(id) {
  const c = vtContract(id);
  if (!c) { finShowToast(tk('contract.contractNoLongerExists'), true); return; }
  vtDetailId = id;
  renderContractDetail();
  document.getElementById('contractDetailModal').classList.remove('hidden');
  loadFinDocs(true);
  ensureFinDocToken().then(refreshDocLinks);
}
function closeContractDetail() {
  document.getElementById('contractDetailModal').classList.add('hidden');
  vtDetailId = null;
}
function renderContractDetail() {
  const body = document.getElementById('contractDetailBody');
  if (!body) return;
  const c = vtContract(vtDetailId);
  if (!c) { closeContractDetail(); return; }
  const today = finTodayIso();
  const v = vtStatusView(c, today);
  const s = v.s;
  const cat = vtCategory(c.category);
  const cost = vtCost(c, today);
  const rem = vtReminder(c);
  const holder = c.holder ? memberById(c.holder) : null;

  let costHtml = ('<p class="text-xs text-ink/45">' + escapeHtml(tk('contract.noRunningCostsStored')) + '</p>');
  if (cost) {
    const startRec = finRecStart(cost.r);
    const dates = startRec ? finRecDates(cost.r, startRec, today) : [];
    const paid = dates.reduce((t, d) => t + Math.max(0, finRecurringAmountFor(cost.r, d)), 0);
    const yearStart = today.slice(0, 4) + '-01-01';
    const paidYear = dates.filter(d => d >= yearStart).reduce((t, d) => t + Math.max(0, finRecurringAmountFor(cost.r, d)), 0);
    const fcat = finCategory(cost.r.category);
    const hist = (Array.isArray(cost.r.history) ? cost.r.history : []).filter(h => h && h.from).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
    const histHtml = hist.length > 1 ? `
      <details class="mt-2"><summary class="text-xs text-ink/50 cursor-pointer select-none">${escapeHtml(tk('contract.priceHistoryN', { n: hist.length - 1 }))}</summary>
        <div class="mt-1">${hist.map((h, i) => {
          const prev = i ? Number(hist[i - 1].amount) || 0 : null;
          const diff = prev != null ? (Number(h.amount) || 0) - prev : 0;
          return `<div class="vt-row"><span>${escapeHtml(tk('contract.fromDate', { date: vtFmt(h.from) }))}</span><span>${fmtEur(h.amount)}${prev != null && Math.abs(diff) > 0.001 ? ` <span style="color:${diff > 0 ? FIN_RED : FIN_GREEN}">(${diff > 0 ? '+' : '−'}${fmtEur(Math.abs(diff))})</span>` : ''}</span></div>`;
        }).join('')}</div>
      </details>` : '';
    costHtml = `
      <div class="vt-tiles">
        ${vtCostTile(escapeHtml(tk('contract.costs')), fmtEur(cost.amount), escapeHtml(vtIntervalLabel(cost.interval)))}
        ${vtCostTile(escapeHtml(tk('contract.perYear')), fmtEur(cost.running ? cost.monthly * 12 : 0), escapeHtml(cost.running ? tk('contract.converted') : tk('contract.endedLower')))}
        ${vtCostTile(escapeHtml(tk('contract.paid')), fmtEur(paid), escapeHtml(tk('contract.ofWhichInYear', { amount: fmtEur(paidYear), year: today.slice(0, 4) })))}
      </div>
      <p class="text-xs text-ink/50 mt-2">${cost.next ? `${escapeHtml(tk('contract.nextDebit'))} <b>${escapeHtml(finDayLabel(cost.next))}</b> · ` : (cost.running ? '' : escapeHtml(tk('contract.debitEnded')) + ' · ')}${escapeHtml(tk('contract.expenseCatLabel', { cat: (fcat.icon ? fcat.icon + ' ' : '') + i18nT(fcat.label) }))}${cost.r.paidBy && memberById(cost.r.paidBy) ? ' · ' + escapeHtml(memberSelfTk(memberById(cost.r.paidBy), 'contract.paidByName')) : ''}</p>
      ${histHtml}
      ${cost.parts && cost.parts.length > 1 ? `<div class="mt-2">${cost.parts.map(p => `<div class="vt-row"><span>${escapeHtml(p.title || i18nT(finCategory(p.category).label))}</span><span><span class="vt-amt">${fmtEur(finRecurringAmountFor(p, today))}</span> <span class="text-ink/45">${escapeHtml(vtIntervalLabel(finRecInterval(p)))}${finRecIsRunning(p, today) ? '' : (' ' + tk('contract.ended'))}</span></span></div>`).join('')}</div>` : ''}`;
  }

  const rows = [];
  const kind = vtTermType(c);
  if (vtIsIso(c.start)) rows.push([tk('event.start'), vtFmt(c.start)]);
  if (kind === 'fixed') {
    const mm = parseInt(c.minMonths, 10) || 0;
    rows.push([tk('contract.term'), mm ? tk('contract.termFixedMin', { min: vtMonthsText(mm), renew: vtMonthsText(vtRenew(c)) }) : tk('contract.termFixed', { renew: vtMonthsText(vtRenew(c)) })]);
    rows.push([tk('contract.noticePeriod'), tk('contract.noticeToTermEnd', { notice: vtNoticeText(c) })]);
    if (s.state === 'active' && s.termEnd) rows.push([tk('contract.currentTermEnd'), vtFmt(s.termEnd)]);
  } else if (c.fixedCosts) {
    rows.push([tk('contract.kind'), tk('contract.fixedCostsLong')]);
  } else if (kind === 'open') {
    rows.push([tk('contract.term'), tk('contract.termOpen')]);
    rows.push([tk('contract.noticePeriod'), c.noticeMonthEnd ? tk('contract.noticeToMonthEnd', { notice: vtNoticeText(c) }) : vtNoticeText(c)]);
  } else {
    rows.push([tk('contract.term'), tk('contract.termOnce')]);
    if (vtFirstEnd(c)) rows.push([tk('event.endsOn'), vtFmt(vtFirstEnd(c))]);
  }
  if (c.cancel && vtIsIso(c.cancel.effective)) {
    if (vtIsIso(c.cancel.sent)) rows.push([tk('contract.cancelledOn'), vtFmt(c.cancel.sent)]);
    rows.push([tk('contract.effectiveAs'), vtFmt(c.cancel.effective)]);
    rows.push([tk('contract.confirmation'), c.cancel.confirmed ? tk('contract.receivedCheck') : tk('contract.stillPending')]);
  } else if (kind !== 'open') {
    rows.push([tk('event.reminder'), rem.on ? (rem.last && rem.days > 3 ? tk('contract.remindDaysPlus3', { n: rem.days, to: vtReminderTargetsLabel(c) }) : tk('contract.remindDays', { n: rem.days, to: vtReminderTargetsLabel(c) })) : tk('contract.off')]);
  }
  if (c.extraReminder && vtIsIso(c.extraReminder.date)) rows.push([tk('contract.ownReminder'), vtFmt(c.extraReminder.date) + (c.extraReminder.text ? ' · ' + c.extraReminder.text : '')]);

  const contact = c.contact || {};
  const infoRows = [];
  if (holder) infoRows.push([tk('contract.contractHolder'), memberLabel(holder)]);
  if (c.customerNo) infoRows.push([tk('contract.customerNumber'), c.customerNo, true]);
  if (c.contractNo) infoRows.push([tk('contract.contractNumber'), c.contractNo, true]);
  const webUrl = contact.web ? (/^https?:\/\//i.test(contact.web) ? contact.web : 'https://' + contact.web) : '';
  const contactBtns = [
    contact.phone ? `<a href="tel:${escapeHtml(String(contact.phone).replace(/[^\d+]/g, ''))}" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">📞 ${escapeHtml(contact.phone)}</a>` : '',
    contact.email ? `<a href="mailto:${escapeHtml(contact.email)}" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition truncate">✉️ ${escapeHtml(contact.email)}</a>` : '',
    webUrl ? `<a href="${escapeHtml(webUrl)}" target="_blank" rel="noopener" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition truncate">${escapeHtml(tk('contract.customerPortal'))}</a>` : '',
  ].filter(Boolean).join('');

  const docs = finDocsFor('contract:' + c.id);
  const ref = 'contract:' + c.id;
  let defType = docs.length ? 'invoice' : 'contract';
  if (c.cancel && !docs.some(d => d.type === 'cancellation')) defType = 'cancellation';
  if (c.cancel && !c.cancel.confirmed) defType = 'confirmation';
  const docTypeOpts = FIN_DOC_TYPES.filter(t => t.id !== 'receipt' && !t.fz).map(t => `<option value="${t.id}"${t.id === defType ? ' selected' : ''}>${escapeHtml(t.icon + ' ' + i18nT(t.label))}</option>`).join('');
  const docRows = finDocRowsHtml(docs, ref);

  const canCancel = s.state === 'active' && kind !== 'once' && !c.fixedCosts;
  const isCancelled = !!(c.cancel && vtIsIso(c.cancel.effective));

  body.innerHTML = `
    <div class="flex items-start gap-3 mb-3 pr-6">
      <span class="shrink-0 w-12 h-12 rounded-full grid place-items-center text-2xl" style="background:${vtCatColor(cat)}22">${escapeHtml(cat.icon || '📄')}</span>
      <div class="flex-1 min-w-0">
        <h3 class="font-head text-lg leading-tight">${escapeHtml(c.name || tk('contract.docType.doc'))}</h3>
        <div class="text-xs text-ink/50 truncate">${escapeHtml([c.provider, i18nT(cat.label)].filter(Boolean).join(' · '))}</div>
      </div>
    </div>
    ${c.vehicle && paCall('vehicles.get', c.vehicle) ? `<button type="button" data-act="fz-open" class="mb-3 inline-flex items-center gap-2 px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(paCall('vehicles.icon', paCall('vehicles.get', c.vehicle)) || '🚗')} ${escapeHtml(paCall('vehicles.shortName', paCall('vehicles.get', c.vehicle)) || '')} ›</button>` : ''}
    <div class="vt-status-box ${v.tone} mb-4">
      <div class="text-sm font-semibold">${escapeHtml(i18nT(v.label))}</div>
      ${v.sub ? `<div class="text-xs opacity-80">${escapeHtml(v.sub)}</div>` : ''}
      ${s.state === 'active' && kind === 'fixed' && s.missed ? `<div class="text-xs opacity-80 mt-1">${escapeHtml(tk('contract.missedExtends', { date: vtFmt(s.termEnd), end: vtFmt(s.nextEnd) }))}</div>` : ''}
    </div>

    <h4 class="vt-detail-h">${escapeHtml(tk('contract.costs2'))}</h4>
    ${costHtml}

    <h4 class="vt-detail-h">📅 ${escapeHtml(tk('contract.termAndCancel'))}</h4>
    <div>${rows.map(r => `<div class="vt-row"><span>${escapeHtml(r[0])}</span><span>${escapeHtml(r[1])}</span></div>`).join('')}</div>
    <div class="flex flex-wrap gap-2 mt-3">
      ${canCancel ? ('<button type="button" data-act="cancel" class="px-3 py-1.5 rounded-lg border border-red-300 text-xs text-red-500 hover:bg-red-50 transition">' + escapeHtml(tk('contract.cancel')) + '</button>') : ''}
      ${isCancelled ? '<button type="button" data-act="cancel" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">✉️ ' + escapeHtml(tk('contract.cancelAndLetter')) + '</button>' : ''}
      ${(typeof paCanShare === 'function' && paCanShare()) ? '<button type="button" data-act="chat" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">💬 ' + escapeHtml(tk('chat.discuss')) + '</button>' : ''}
    </div>

    ${(infoRows.length || contactBtns || contact.address) ? `
      <h4 class="vt-detail-h">${tk('contract.contractDetailsContact')}</h4>
      <div>${infoRows.map(r => `<div class="vt-row"><span>${escapeHtml(r[0])}</span><span>${r[2] ? `<button type="button" class="font-mono text-ink/80 hover:text-pine" data-copy="${escapeHtml(r[1])}" title="${escapeHtml(tk('common.copy'))}">${escapeHtml(r[1])} ⧉</button>` : escapeHtml(r[1])}</span></div>`).join('')}</div>
      ${contactBtns ? `<div class="flex flex-wrap gap-2 mt-2">${contactBtns}</div>` : ''}
      ${contact.address ? `<p class="text-xs text-ink/55 mt-2" style="white-space:pre-line">${escapeHtml(contact.address)}</p>` : ''}` : ''}

    <h4 class="vt-detail-h">${escapeHtml(tk('contract.documents'))} <span class="text-ink/40 font-normal normal-case">${docs.length || ''}</span></h4>
    <div class="flex items-center gap-2 mb-2">
      <select id="vtDocTypeSelect" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1.5 text-xs bg-white" aria-label="${escapeHtml(tk('contract.typeDocument'))}">${docTypeOpts}</select>
      <button type="button" data-act="doc-add" class="shrink-0 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90 transition whitespace-nowrap">${escapeHtml(tk('contract.upload'))}</button>
    </div>
    <div class="flex flex-col gap-1.5">${docRows || ('<p class="text-xs text-ink/40 italic">' + escapeHtml(tk('contract.contractInvoicesCancellationConfirmation')) + '</p>')}</div>
    ${finDocStatusHint()}

    ${c.note ? `<h4 class="vt-detail-h">${escapeHtml(tk('contract.note'))}</h4><p class="text-sm text-ink/70" style="white-space:pre-line">${escapeHtml(c.note)}</p>` : ''}

    <div class="flex items-center gap-2 mt-5">
      <div class="flex-1"></div>
      <button type="button" data-act="close" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/60 hover:bg-ink/5 transition">${escapeHtml(tk('common.close'))}</button>
      <button type="button" data-act="edit" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('common.edit'))}</button>
    </div>`;

  body.querySelectorAll('[data-act="cancel"]').forEach(b => b.addEventListener('click', () => openContractCancel(c.id)));
  body.querySelector('[data-act="edit"]').addEventListener('click', () => openContractModal({ contract: c }));
  const chatBtn = body.querySelector('[data-act="chat"]');
  if (chatBtn) chatBtn.addEventListener('click', () => paShare({ k: 'contract', id: c.id, ti: [c.name, i18nT(v.label)].filter(Boolean).join(' · ') }, closeContractDetail));
  body.querySelector('[data-act="close"]').addEventListener('click', closeContractDetail);
  const fzBtn = body.querySelector('[data-act="fz-open"]');
  if (fzBtn) fzBtn.addEventListener('click', () => { const vid = c.vehicle; closeContractDetail(); paCall('vehicles.open', vid); });
  body.querySelector('[data-act="doc-add"]').addEventListener('click', () => {
    if (!navigator.onLine) { finShowToast(tk('contract.noConnectionDocumentsCan'), true); return; }
    finPickDocs({ mode: 'contract', reference: ref, type: document.getElementById('vtDocTypeSelect').value || 'other' });
  });
  body.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', () => vtCopyText(b.dataset.copy, tk('common.copied'))));
}
function vtCopyText(text, okMsg) {
  const done = () => finShowToast(okMsg || tk('common.copied'));
  if (navigator.clipboard && navigator.clipboard.writeText) {
    navigator.clipboard.writeText(text).then(done).catch(() => vtCopyFallback(text, done));
  } else vtCopyFallback(text, done);
}
function vtCopyFallback(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text;
  ta.setAttribute('readonly', '');
  ta.style.position = 'fixed'; ta.style.opacity = '0'; ta.style.top = '0';
  document.body.appendChild(ta);
  ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { finShowToast(tk('contract.copyingNotPossible'), true); }
  ta.remove();
}

/* ---------- Popup: create / edit contract ---------- */
let vtDraftCategory = 'other';
let vtDraftRemindTo = [];
let vtFinCatTouched = false;
let vtFirstEndTouched = false;
let vtLinkRecId = '';
let vtPresetHome = ''; // House: assign a new contract directly to a home
function vtVal(id) { const el = document.getElementById(id); return el ? String(el.value || '') : ''; }
function vtSet(id, v) { const el = document.getElementById(id); if (el) el.value = v == null ? '' : v; }
// fromRecurring: adopt an existing recurring expense as a contract
// Kasse (separate finance area) of the contract: new contracts go into the selected Kasse (default: the one just shown;
// „Familie (alle)“ = no Kasse of its own). Switching also switches the view so that categories,
// vehicles and recurring bookings match the Kasse.
function vtSetupFund(isEdit) {
  const wrap = document.getElementById('cfFundWrap');
  const sel = document.getElementById('cfFund');
  if (!fundsActiveMode() || !funds.length || !activeFund()) { wrap.classList.add('hidden'); return; }
  const list = fundsSorted().slice().sort((a, b) => (a.kind === 'family' ? 0 : 1) - (b.kind === 'family' ? 0 : 1));
  sel.innerHTML = list.map(k => `<option value="${escapeHtml(k.id)}">${escapeHtml((k.icon || '💶') + ' ' + fundDisplayName(k) + (k.kind === 'family' ? (' ' + tk('contract.withoutOwnFund')) : ''))}</option>`).join('');
  sel.value = activeFundId;
  sel.disabled = !!isEdit;
  wrap.classList.remove('hidden');
  vtFundInfo(isEdit);
}
function vtFundInfo(isEdit) {
  const el = document.getElementById('cfFundInfo');
  const k = activeFund();
  if (!el) return;
  if (!k) { el.textContent = ''; return; }
  const n = fundUserIds(k).length;
  el.textContent = (k.kind === 'family'
    ? tk('contract.allProfilesFamilySee')
    : tk('contract.onlyFundMembersN', { n }))
    + (isEdit ? (' ' + tk('contract.fundExistingContractCannot')) : '');
}
function onVtFundChanged() {
  const id = vtVal('cfFund');
  if (!id || id === activeFundId || vtEditId || !fundById(id)) return;
  const keepFinCat = vtVal('cfFinCat');
  const keepPaid = vtVal('cfPaidBy');
  fundsSetActive(id);
  vtLinkRecId = '';
  vtDraftCategory = vtCategory(vtDraftCategory).id;
  renderVtCategoryPicker();
  vtFillFinCatSelect(keepFinCat);
  vtFillLinkRecSelect(null);
  fillFinPaidBySelect('cfPaidBy', keepPaid);
  const fzVehList = (paCall('vehicles.list') || []).filter(x => !paCall('vehicles.isArchived', x));
  const fzSelEl = document.getElementById('cfVehicle');
  fzSelEl.innerHTML = ('<option value="">' + escapeHtml(tk('contract.noVehicle')) + '</option>') + fzVehList.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(paCall('vehicles.label', x))}</option>`).join('');
  fzSelEl.value = '';
  document.getElementById('cfVehicleWrap').classList.toggle('hidden', !fzVehList.length);
  vtFundInfo(false);
  updateContractFormUi();
  finShowToast((tk('fund.fund') + ' ') + fundDisplayName(activeFund()));
}
document.getElementById('cfFund').addEventListener('change', onVtFundChanged);
function openContractModal({ contract = null, fromRecurring = null, preset = null } = {}) {
  if (isCurrentUserGuest()) return;
  const today = finTodayIso();
  vtEditId = contract ? contract.id : null;
  const c = contract || {};
  const rec = contract ? vtRec(contract) : fromRecurring;
  vtLinkRecId = (!contract && fromRecurring) ? fromRecurring.id : '';
  vtPresetHome = (!contract && preset && preset.home) ? String(preset.home) : '';
  document.getElementById('contractModalTitle').textContent = contract ? tk('contract.editContract') : tk('contract.newContract');
  vtSetupFund(!!contract);
  vtSet('cfName', c.name || (fromRecurring ? fromRecurring.title || '' : '') || (preset && preset.name) || '');
  vtSet('cfProvider', c.provider || '');
  vtDraftCategory = vtCategory(c.category || (fromRecurring ? vtGuessCategory(fromRecurring) : ((preset && preset.category) || 'other'))).id;
  // Vehicle (menu „Fahrzeuge“)
  const fzVehList = (paCall('vehicles.list') || []).filter(x => !paCall('vehicles.isArchived', x) || x.id === c.vehicle);
  const fzSelEl = document.getElementById('cfVehicle');
  fzSelEl.innerHTML = ('<option value="">' + escapeHtml(tk('contract.noVehicle')) + '</option>') + fzVehList.map(x => `<option value="${escapeHtml(x.id)}">${escapeHtml(paCall('vehicles.label', x))}</option>`).join('');
  fzSelEl.value = (c.vehicle && paCall('vehicles.get', c.vehicle)) ? c.vehicle : ((preset && preset.vehicle && paCall('vehicles.get', preset.vehicle)) ? preset.vehicle : '');
  document.getElementById('cfVehicleWrap').classList.toggle('hidden', !fzVehList.length);
  renderVtCategoryPicker();

  // Costs
  vtSet('cfAmount', rec ? euroInputValue(finRecurringAmountFor(rec, today)) : '');
  vtSet('cfInterval', rec ? finRecInterval(rec) : 'monthly');
  vtSet('cfCostStart', rec ? (finRecStart(rec) || today) : (vtIsIso(c.start) && c.start > today ? c.start : today));
  fillFinPaidBySelect('cfPaidBy', rec ? rec.paidBy : (currentMember() ? currentMember().id : ''));
  vtFillFinCatSelect(rec ? rec.category : (vtCategory(vtDraftCategory).finCat || 'subscriptions'));
  vtFinCatTouched = !!rec;
  vtFillLinkRecSelect(contract);

  // Term
  vtSet('cfTermType', vtTermType(c));
  vtSet('cfStart', vtIsIso(c.start) ? c.start : '');
  const mm = parseInt(c.minMonths, 10) || 0;
  const computed = vtIsIso(c.start) && mm ? vtAddDays(vtAddMonths(c.start, mm, false), -1) : '';
  vtFirstEndTouched = !!(vtIsIso(c.firstEnd) && c.firstEnd !== computed);
  vtSet('cfMinTerm', vtFirstEndTouched ? 'x' : (mm && [1, 3, 6, 12, 24, 36].includes(mm) ? String(mm) : (contract ? (vtIsIso(c.firstEnd) ? 'x' : '') : '12')));
  vtSet('cfFirstEnd', vtIsIso(c.firstEnd) ? c.firstEnd : computed);
  vtSet('cfRenew', String(contract ? vtRenew(c) : 12));
  const n = contract ? vtNotice(c) : { value: 1, unit: 'months' };
  vtSet('cfNoticeValue', String(n.value));
  vtSet('cfNoticeUnit', n.unit);
  document.getElementById('cfNoticeMonthEnd').checked = !!c.noticeMonthEnd;

  // Reminder
  const rem = vtReminder(c);
  document.getElementById('cfRemindOn').checked = rem.on;
  vtSet('cfRemindDays', String(rem.days));
  document.getElementById('cfRemindLast').checked = rem.last;
  vtDraftRemindTo = rem.to.filter(id => memberById(id));
  renderVtRemindTo();
  const x = c.extraReminder || {};
  vtSet('cfExtraDate', vtIsIso(x.date) ? x.date : '');
  vtSet('cfExtraText', x.text || '');

  // Contract data & contact
  const holderSel = document.getElementById('cfHolder');
  holderSel.innerHTML = '<option value="">–</option>' + members.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('');
  holderSel.value = (c.holder && memberById(c.holder)) ? c.holder : (!contract && currentMember() ? currentMember().id : '');
  vtSet('cfCustomerNo', c.customerNo || '');
  vtSet('cfContractNo', c.contractNo || '');
  const ct = c.contact || {};
  vtSet('cfPhone', ct.phone || '');
  vtSet('cfEmail', ct.email || '');
  vtSet('cfWeb', ct.web || '');
  vtSet('cfAddress', ct.address || '');
  document.getElementById('cfMoreBlock').open = !!(c.customerNo || c.contractNo || ct.phone || ct.email || ct.web || ct.address);
  vtSet('cfNote', c.note || '');

  document.getElementById('deleteContractBtn').classList.toggle('hidden', !contract);
  document.getElementById('contractModalError').classList.add('hidden');
  updateContractFormUi();
  document.getElementById('contractModal').classList.remove('hidden');
  armModalSnapshot('contractModal');
  if (!isMobile()) setTimeout(() => document.getElementById('cfName').focus(), 50);
}
function closeContractModal() {
  document.getElementById('contractModal').classList.add('hidden');
  vtEditId = null;
  vtLinkRecId = '';
}
// Guess the contract category from the expense category of a booking
function vtGuessCategory(r) {
  const t = String((r && r.title) || '').toLowerCase();
  const rules = [
[/steuer|rundfunk|beitragsservice|\bgez\b|abgabe|geb\u00fchr|kurtaxe/, 'taxes'],
    [/versicher|haftpflicht|hausrat|kasko|allianz|huk|debeka|ergo|axa|generali|r\+v|devk|lebensvers|rechtsschutz/, 'insurance'],
[/strom|gas|energie|stadtwerke|eon|e\.on|vattenfall|enbw|rwe|fernwa\u00e4rme|wasser/, 'energy'],
    [/internet|dsl|glasfaser|telekom|vodafone|1&1|o2|kabel|festnetz/, 'internet'],
    [/handy|mobil|smartphone|congstar|aldi talk|simyo|fraenk|winsim/, 'mobile'],
    [/netflix|spotify|disney|prime|dazn|sky|youtube|apple|icloud|audible|abo|streaming|rtl\+|joyn|paramount|wow/, 'streaming'],
    [/miete|nebenkosten|wohn|hausgeld|rundfunk|gez/, 'housing'],
    [/auto|kfz|leasing|tankkarte|adac|deutschlandticket|bahncard|carsharing/, 'car'],
    [/fitness|gym|verein|mitglied|urban sports|mcfit|sport/, 'leisure'],
    [/kredit|darlehen|finanzierung|raten/, 'loans'],
[/zeitung|zeitschrift|magazin|spiegel|zeit|faz|s\u00fcdddeutsche/, 'press'],
  ];
  for (const [re, id] of rules) if (re.test(t) && vtCategories().some(c => c.id === id)) return id;
  const byFin = vtCategories().find(c => c.finCat && c.finCat === (r && r.category) && c.id !== 'other');
  return byFin ? byFin.id : 'other';
}
function renderVtCategoryPicker() {
  const wrap = document.getElementById('cfCategoryPicker');
  wrap.innerHTML = vtCategories().map(c => `
    <button type="button" class="pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${c.id === vtDraftCategory ? 'active' : ''}" data-id="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</button>`).join('');
  wrap.querySelectorAll('.pantry-chip').forEach(b => b.addEventListener('click', () => {
    vtDraftCategory = b.dataset.id;
    wrap.querySelectorAll('.pantry-chip').forEach(x => x.classList.toggle('active', x === b));
    if (!vtFinCatTouched) {
      const fc = vtCategory(vtDraftCategory).finCat;
      if (fc && finance.categories.some(k => k.id === fc)) vtSet('cfFinCat', fc);
    }
  }));
}
function vtFillFinCatSelect(selected) {
  const sel = document.getElementById('cfFinCat');
  const cats = finActiveCategories().filter(c => c.id !== FIN_INCOME_CATEGORY && c.id !== FIN_SAVINGS_CATEGORY);
  const cur = finCategory(selected);
  if (cur && !cats.some(c => c.id === cur.id)) cats.push(cur);
  sel.innerHTML = cats.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('');
  sel.value = cur ? cur.id : (cats[0] ? cats[0].id : 'other');
}
function vtFillLinkRecSelect(contract) {
  const wrap = document.getElementById('cfLinkRecWrap');
  const sel = document.getElementById('cfLinkRec');
  const hasRec = contract && vtRec(contract);
  const options = hasRec ? [] : vtUnlinkedRecurring();
  if (vtLinkRecId && !options.some(r => r.id === vtLinkRecId)) {
    const r = finance.recurring.find(x => x.id === vtLinkRecId);
    if (r) options.unshift(r);
  }
  if (!options.length) { wrap.classList.add('hidden'); sel.innerHTML = ''; return; }
  const today = finTodayIso();
  sel.innerHTML = ('<option value="">' + escapeHtml(tk('contract.createNew')) + '</option>') + options.map(r => {
    const cat = finCategory(r.category);
    return `<option value="${escapeHtml(r.id)}">${escapeHtml((r.title || i18nT(cat.label)) + ' · ' + fmtEur(finRecurringAmountFor(r, today)) + ' ' + vtIntervalLabel(finRecInterval(r)))}</option>`;
  }).join('');
  sel.value = vtLinkRecId || '';
  wrap.classList.remove('hidden');
}
function onVtLinkRecChanged() {
  vtLinkRecId = vtVal('cfLinkRec');
  const r = vtLinkRecId ? finance.recurring.find(x => x.id === vtLinkRecId) : null;
  const today = finTodayIso();
  if (r) {
    vtSet('cfAmount', euroInputValue(finRecurringAmountFor(r, today)));
    vtSet('cfInterval', finRecInterval(r));
    vtSet('cfCostStart', finRecStart(r) || today);
    vtFillFinCatSelect(r.category);
    vtFinCatTouched = true;
    fillFinPaidBySelect('cfPaidBy', r.paidBy || '');
    if (!vtVal('cfName').trim()) vtSet('cfName', r.title || '');
  } else {
    vtFinCatTouched = false;
  }
  updateContractFormUi();
}
function renderVtRemindTo() {
  const wrap = document.getElementById('cfRemindTo');
  const adults = members.filter(m => !vtIsChildMember(m));
  if (!adults.length) { wrap.innerHTML = ('<span class="text-xs text-ink/40">' + escapeHtml(tk('lists.noMembers')) + '</span>'); return; }
  wrap.innerHTML = adults.map(m => `
    <button type="button" class="vt-remind-chip pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${vtDraftRemindTo.includes(m.id) ? 'active' : ''}" data-id="${escapeHtml(m.id)}">${vtDraftRemindTo.includes(m.id) ? '✓ ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
  wrap.querySelectorAll('.vt-remind-chip').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.id;
    vtDraftRemindTo = vtDraftRemindTo.includes(id) ? vtDraftRemindTo.filter(x => x !== id) : [...vtDraftRemindTo, id];
    renderVtRemindTo();
  }));
}
// Draft from the form (only the term fields - for the preview of the deadline)
function vtDraftTerm() {
  const minSel = vtVal('cfMinTerm');
  return {
    termType: vtVal('cfTermType') || 'fixed',
    start: vtVal('cfStart'),
    minMonths: /^\d+$/.test(minSel) ? Number(minSel) : 0,
    firstEnd: vtVal('cfFirstEnd'),
    renewMonths: Number(vtVal('cfRenew')) || 12,
    notice: { value: Math.max(0, Math.min(120, parseInt(vtVal('cfNoticeValue'), 10) || 0)), unit: vtVal('cfNoticeUnit') || 'months' },
    noticeMonthEnd: document.getElementById('cfNoticeMonthEnd').checked,
    reminder: { on: document.getElementById('cfRemindOn').checked, days: Number(vtVal('cfRemindDays')) || 30 },
  };
}
function updateContractFormUi() {
  const d = vtDraftTerm();
  const kind = d.termType;
  document.getElementById('cfMinTermWrap').classList.toggle('hidden', kind !== 'fixed');
  document.getElementById('cfRenewWrap').classList.toggle('hidden', kind !== 'fixed');
  document.getElementById('cfFirstEndWrap').classList.toggle('hidden', kind === 'open');
  document.getElementById('cfFirstEndLabel').textContent = kind === 'once' ? tk('event.endsOn') : tk('contract.termEnds');
  document.getElementById('cfNoticeWrap').classList.toggle('hidden', kind === 'once');
  document.getElementById('cfNoticeMonthEndWrap').classList.toggle('hidden', kind !== 'open');
  document.getElementById('cfNoticeSuffix').textContent = kind === 'open' ? '' : tk('contract.atEndTerm');
  document.getElementById('cfRemindOnLabel').textContent = kind === 'once' ? tk('contract.remindGoodTimeBefore') : tk('contract.remindGoodTimeBefore2');
  const remOn = document.getElementById('cfRemindOn').checked;
  document.getElementById('cfRemindBlock').classList.toggle('hidden', !remOn || kind === 'open');
  document.getElementById('cfRemindOn').closest('label').classList.toggle('hidden', kind === 'open');
  document.getElementById('cfRemindLastWrap').classList.toggle('hidden', (Number(vtVal('cfRemindDays')) || 30) <= 3);

  // Preview of the deadline
  const info = document.getElementById('cfTermInfo');
  const today = finTodayIso();
  const s = vtStatus(d, today);
  let text = '';
  let warn = false;
  if (kind === 'open') text = tk('contract.info.open', { date: vtFmt(s.earliestEnd) });
  else if (s.unknown) text = kind === 'once' ? tk('contract.info.enterEnd') : tk('contract.info.enterStart');
  else if (kind === 'once') text = s.state === 'ended' ? tk('contract.info.ended', { date: vtFmt(s.end) }) : tk('contract.info.endsAuto', { date: vtFmt(s.end), when: vtInDays(s.daysLeft) });
  else {
    text = tk('contract.info.cancellable', { date: vtFmt(s.deadline), when: vtInDays(s.daysLeft), end: vtFmt(s.nextEnd), renew: vtMonthsText(s.renew) });
    if (s.missed) text += ' ' + tk('contract.info.missed', { date: vtFmt(s.termEnd) });
    warn = s.daysLeft <= (d.reminder.on ? d.reminder.days : 14);
    if (d.reminder.on && !warn) text += ' ' + tk('contract.info.remindOn', { date: vtFmt(vtAddDays(s.deadline, -d.reminder.days)) });
  }
  info.textContent = text;
  info.classList.toggle('warn', warn);

  // Cost hint
  const costInfo = document.getElementById('cfCostInfo');
  const amountRaw = vtVal('cfAmount').trim();
  const amount = amountRaw ? parseEuro(amountRaw) : NaN;
  const cs = vtVal('cfCostStart');
  if (amountRaw && isFinite(amount) && amount > 0 && vtIsIso(cs)) {
    const probe = { start: cs, interval: vtVal('cfInterval') || 'monthly' };
    const next = finRecNext(probe, today);
    const monthly = amount * finIntervalInfo(probe.interval).perYear / 12;
    costInfo.textContent = (next ? tk('contract.cost.bookedNext', { rhythm: finRecDescribe(probe), date: finDayLabel(next) }) : tk('contract.cost.booked', { rhythm: finRecDescribe(probe) }))
      + ' ' + tk('contract.cost.perMonth', { amount: fmtEur(monthly) })
      + (cs < today && !vtLinkRecId && !(vtEditId && vtRec(vtContract(vtEditId))) ? ' ' + tk('contract.cost.backfill', { date: vtFmt(cs) }) : '');
  } else if (!amountRaw) {
    costInfo.textContent = tk('contract.withoutAmountNoTransactions');
  } else costInfo.textContent = '';
}
function onVtStartOrMinChanged() {
  const minSel = vtVal('cfMinTerm');
  const start = vtVal('cfStart');
  if (/^\d+$/.test(minSel) && vtIsIso(start)) {
    vtSet('cfFirstEnd', vtAddDays(vtAddMonths(start, Number(minSel), false), -1));
    vtFirstEndTouched = false;
  }
  updateContractFormUi();
}
function onVtFirstEndChanged() {
  vtFirstEndTouched = true;
  const minSel = vtVal('cfMinTerm');
  const start = vtVal('cfStart');
  if (/^\d+$/.test(minSel) && vtIsIso(start) && vtAddDays(vtAddMonths(start, Number(minSel), false), -1) !== vtVal('cfFirstEnd')) vtSet('cfMinTerm', 'x');
  updateContractFormUi();
}
async function saveContractFromModal() {
  if (vtSaving) return;
  const errEl = document.getElementById('contractModalError');
  const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); errEl.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
  errEl.classList.add('hidden');
  const today = finTodayIso();
  const name = vtVal('cfName').replace(/\s+/g, ' ').trim().slice(0, 120);
  if (!name) return showErr(tk('contract.pleaseEnterNameContract'));
  const existing = vtEditId ? vtContract(vtEditId) : null;
  const id = existing ? existing.id : 'v' + newRecordId().slice(0, 14);
  const term = vtDraftTerm();
  if (term.termType !== 'open' && vtIsIso(term.firstEnd) && vtIsIso(term.start) && term.firstEnd < term.start) return showErr(tk('contract.endTermBeforeStart'));
  const extraDate = vtVal('cfExtraDate');
  const email = vtVal('cfEmail').trim();
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return showErr(tk('contract.emailAddressDoesnT'));

  // Costs
  const amountRaw = vtVal('cfAmount').trim();
  const hasCost = amountRaw !== '';
  const amount = hasCost ? parseEuro(amountRaw) : NaN;
  if (hasCost && (!isFinite(amount) || amount <= 0)) return showErr(tk('contract.pleaseEnterValidAmount'));
  if (hasCost && amount > 1000000) return showErr(tk('fin.err.tooBig'));
  const interval = vtVal('cfInterval') || 'monthly';
  const costStart = vtVal('cfCostStart');
  if (hasCost && !vtIsIso(costStart)) return showErr(tk('contract.pleaseSpecifyFromWhen'));
  const finCat = vtVal('cfFinCat') || 'other';
  const paidBy = vtVal('cfPaidBy');

  const contract = {
    ...(existing || {}),
    id, name,
    provider: vtVal('cfProvider').replace(/\s+/g, ' ').trim().slice(0, 120),
    category: vtDraftCategory,
    holder: vtVal('cfHolder'),
    customerNo: vtVal('cfCustomerNo').trim().slice(0, 80),
    contractNo: vtVal('cfContractNo').trim().slice(0, 80),
    start: vtIsIso(term.start) ? term.start : '',
    termType: term.termType,
    minMonths: term.termType === 'fixed' ? term.minMonths : 0,
    firstEnd: term.termType === 'open' ? '' : (vtIsIso(term.firstEnd) ? term.firstEnd : ''),
    renewMonths: term.renewMonths,
    notice: term.notice,
    noticeMonthEnd: term.termType === 'open' && term.noticeMonthEnd,
    reminder: { on: term.reminder.on, days: term.reminder.days, last: document.getElementById('cfRemindLast').checked, to: vtDraftRemindTo.filter(x => memberById(x)) },
    extraReminder: { date: vtIsIso(extraDate) ? extraDate : '', text: vtVal('cfExtraText').trim().slice(0, 200) },
    contact: { phone: vtVal('cfPhone').trim().slice(0, 60), email: email.slice(0, 120), web: vtVal('cfWeb').trim().slice(0, 300), address: vtVal('cfAddress').trim().slice(0, 500) },
    note: vtVal('cfNote').trim().slice(0, 2000),
    vehicle: paCall('vehicles.get', vtVal('cfVehicle')) ? vtVal('cfVehicle') : '',
    created: (existing && existing.created) || today,
    updated: today,
  };
  if (!contract.cancel) contract.cancel = null;
  if (!existing && vtPresetHome) contract.home = vtPresetHome;

  let recId = (existing && existing.recurringId && finance.recurring.some(r => r.id === existing.recurringId)) ? existing.recurringId : '';
  if (!recId && vtLinkRecId && finance.recurring.some(r => r.id === vtLinkRecId)) recId = vtLinkRecId;
  let applyFrom = null;
  if (hasCost) {
    if (recId) {
      const r = finance.recurring.find(x => x.id === recId);
      const scope = finScopeNeeded(r, amount, costStart, interval);
      if (scope) {
        vtSaving = true;
        let answer = null;
        try { answer = await finAskChangeScope({ ...scope, newAmount: amount, start: costStart, title: name }); }
        finally { vtSaving = false; }
        if (!answer) return; // cancelled - the popup stays open
        applyFrom = answer.from;
      }
      finUpsertRecurring(recId, { title: name, amount, category: finCat, paidBy, note: r.note || '', link: r.link || '', interval, start: costStart, contract: id }, applyFrom);
    } else {
      const r = finUpsertRecurring(null, { title: name, amount, category: finCat, paidBy, note: '', link: '', interval, start: costStart, contract: id });
      recId = r.id;
    }
    contract.recurringId = recId;
  } else if (recId && existing && existing.recurringId === recId) {
    const r = finance.recurring.find(x => x.id === recId);
    if (!confirm(tk('contract.noMoreRunningCosts', { name: (r && r.title) || name }))) return;
    if (r && finRecIsRunning(r, today)) finEndRecurring(recId);
    finance.recurring = finance.recurring.map(x => x.id === recId ? { ...x, contract: '' } : x);
    contract.recurringId = '';
  } else {
    contract.recurringId = '';
  }
  vtApplyCancelToRecurring(contract);
  finance.contracts = existing ? finance.contracts.map(x => x.id === id ? contract : x) : [...finance.contracts, contract];
  closeContractModal();
  vtAfterChange();
  if (existing) {
    if (vtDetailId === id) renderContractDetail();
    finShowToast(tk('contract.saved') + (applyFrom ? ' ' + tk('contract.newAmountFrom', { date: vtFmt(applyFrom) }) : ''));
  } else {
    openContractDetail(id);
    finShowToast(hasCost ? tk('contract.createdWithCost', { amount: fmtEur(amount), interval: vtIntervalLabel(interval), cat: i18nT(finCategory(finCat).label) }) : tk('contract.created'));
  }
}
async function deleteContractFromModal() {
  const c = vtContract(vtEditId);
  if (!c) return;
  if (!finDocsLoaded) await loadFinDocs(true);
  const nDocs = finDocsFor('contract:' + c.id).length;
  const rec = vtRec(c);
  const today = finTodayIso();
  let msg = tk('contract.deleteContract', { name: c.name });
  if (rec && finRecIsRunning(rec, today)) msg += (' ' + tk('contract.recurringTransactionEndsToday'));
  if (nDocs) msg += ' ' + tk('contract.docsAlsoDeletedN', { n: nDocs });
  // still asks: a running payment ends with the contract. Undo and trash work afterwards all the same
  if (!confirm(msg)) return;
  undoBegin(c.name);
  if (rec) {
    if (finRecIsRunning(rec, today)) finEndRecurring(rec.id);
    finance.recurring = finance.recurring.map(r => r.id === rec.id ? { ...r, contract: '', untilByContract: false } : r);
  }
  finance.contracts = finance.contracts.filter(x => x.id !== c.id);
  finance.recurring = finance.recurring.map(r => r.contract === c.id ? { ...r, contract: '', untilByContract: false } : r);
  if (c.auto) finance.contractAutoSkip = [...new Set([...(finance.contractAutoSkip || []), c.auto])];
  closeContractModal();
  closeContractDetail();
  vtAfterChange();
  finDeleteDocsFor('contract:' + c.id);
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('contractform');
