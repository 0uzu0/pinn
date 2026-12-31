/* pinn. – js/contractdialogs.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   The two smaller contract popups (split out of js/contracts.js in 2.9.9.1, otherwise unchanged):
   - cancel a contract: confirmation with notice period, effective date and the letter text, saving and
     revoking the cancellation, opening the mail client with the letter
   - contract categories, edited directly on the page like the pantry "Vorrat"
   Names start with openContract… / closeContract… / saveContract… / mailContract… / vtCancelEff… / vtLetter….

   Loads right before js/contracts.js: nothing here runs while the file loads, but the events part of
   js/contracts.js binds these popups while it loads. */
/* ---------- Popup: cancel ---------- */
let vtCancelId = null;
let vtCancelEffTouched = false;
let vtLetterTouched = false;
function openContractCancel(id) {
  const c = vtContract(id);
  if (!c) return;
  vtCancelId = id;
  const today = finTodayIso();
  const cancelled = !!(c.cancel && vtIsIso(c.cancel.effective));
  const sent = cancelled && vtIsIso(c.cancel.sent) ? c.cancel.sent : today;
  vtSet('ccSent', sent);
  vtSet('ccEffective', cancelled ? c.cancel.effective : vtEarliestEnd(c, sent));
  vtCancelEffTouched = cancelled;
  vtLetterTouched = false;
  document.getElementById('ccConfirmed').checked = !!(cancelled && c.cancel.confirmed);
  document.getElementById('contractCancelTitle').textContent = cancelled ? tk('contract.cancellation', { name: c.name }) : tk('contract.cancel2', { name: c.name });
  document.getElementById('ccRevokeBtn').classList.toggle('hidden', !cancelled);
  document.getElementById('ccSaveBtn').textContent = cancelled ? tk('common.save') : tk('contract.saveAsCancelled');
  document.getElementById('ccMailBtn').classList.toggle('hidden', !(c.contact && c.contact.email));
  updateContractCancelUi(true);
  document.getElementById('contractCancelModal').classList.remove('hidden');
  armModalSnapshot('contractCancelModal');
}
function closeContractCancel() {
  document.getElementById('contractCancelModal').classList.add('hidden');
  vtCancelId = null;
}
function updateContractCancelUi(regenLetter) {
  const c = vtContract(vtCancelId);
  if (!c) return;
  const sent = vtVal('ccSent');
  if (!vtCancelEffTouched && vtIsIso(sent)) vtSet('ccEffective', vtEarliestEnd(c, sent));
  const eff = vtVal('ccEffective');
  const info = document.getElementById('ccInfo');
  const kind = vtTermType(c);
  const earliest = vtIsIso(sent) ? vtEarliestEnd(c, sent) : '';
  let text = '';
  if (kind === 'open') text = tk('contract.cc.open', { notice: vtNoticeText(c), sent: vtFmt(sent), date: vtFmt(earliest) });
  else if (earliest) {
    const dl = vtMinusNotice(earliest, vtNotice(c));
    text = tk('contract.cc.fixed', { notice: vtNoticeText(c), until: vtFmt(dl), date: vtFmt(earliest) });
  } else text = tk('contract.withoutEndTermEnd');
  const rec = vtRec(c);
  if (rec && vtIsIso(eff)) text += ` ${tk('contract.debitEnds', { date: vtFmt(eff) })}`;
  info.textContent = text;
  if (regenLetter || !vtLetterTouched) vtSet('ccLetter', vtLetter(c, eff));
}
function vtLetter(c, effIso) {
  const holder = (c.holder && memberById(c.holder)) || currentMember();
  const holderName = vtFullName(holder);
  const ct = c.contact || {};
  const lines = [];
  if (holderName) lines.push(holderName, '');
  lines.push(c.provider || c.name || '');
  if (ct.address) ct.address.split(/\r?\n/).forEach(l => lines.push(l));
  lines.push('', vtFmt(finTodayIso()), '');
  lines.push(c.name ? tk('contract.letter.subjectNamed', { name: c.name }) : tk('contract.letter.subject'));
  if (c.customerNo) lines.push(tk('contract.letter.customerNo', { no: c.customerNo }));
  if (c.contractNo) lines.push(tk('contract.letter.contractNo', { no: c.contractNo }));
  lines.push('', tk('contract.dearSirMadam'), '');
  lines.push(vtIsIso(effIso)
    ? tk('contract.iHerebyGiveNotice', { date: vtFmt(effIso) })
    : tk('contract.iHerebyGiveNotice2'));
  lines.push('', tk('contract.pleaseConfirmWritingReceipt'));
  if (vtRec(c)) lines.push(tk('contract.iRevokeDirectDebit'));
  lines.push(tk('contract.iObjectBeingContacted'));
  lines.push('', tk('contract.kindRegards'), '', holderName || '');
  return lines.join('\n');
}
function saveContractCancel() {
  const c = vtContract(vtCancelId);
  if (!c) return;
  const sent = vtVal('ccSent');
  const eff = vtVal('ccEffective');
  if (!vtIsIso(eff)) { document.getElementById('ccEffective').focus(); finShowToast(tk('contract.pleaseEnterWhenCancellation'), true); return; }
  const upd = { ...c, cancel: { sent: vtIsIso(sent) ? sent : finTodayIso(), effective: eff, confirmed: document.getElementById('ccConfirmed').checked } };
  finance.contracts = finance.contracts.map(x => x.id === c.id ? upd : x);
  vtApplyCancelToRecurring(upd);
  closeContractCancel();
  vtAfterChange();
  if (vtDetailId === c.id) renderContractDetail();
  finShowToast((vtRec(upd) ? tk('contract.cancelledDebitEnds', { date: vtFmt(eff) }) : tk('contract.cancelledAsOfToast', { date: vtFmt(eff) })) + ' ' + tk('contract.cancelTip'));
}
function revokeContractCancel() {
  const c = vtContract(vtCancelId);
  if (!c || !confirm(tk('contract.withdrawCancellationContractThen'))) return;
  const upd = { ...c, cancel: null };
  finance.contracts = finance.contracts.map(x => x.id === c.id ? upd : x);
  vtApplyCancelToRecurring(upd);
  closeContractCancel();
  vtAfterChange();
  if (vtDetailId === c.id) renderContractDetail();
  finShowToast(tk('contract.cancellationWithdrawn'));
}
function mailContractCancel() {
  const c = vtContract(vtCancelId);
  if (!c || !c.contact || !c.contact.email) return;
  const subject = c.customerNo ? tk('contract.mail.subjectNo', { name: c.name, no: c.customerNo }) : tk('contract.mail.subject', { name: c.name });
  location.href = `mailto:${encodeURIComponent(c.contact.email)}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(vtVal('ccLetter'))}`;
}

/* ---------- Popup: contract categories (directly on the page, as in the pantry "Vorrat") ---------- */
let vtCatDraft = null;
function openContractCategories() {
  vtCatDraft = vtCategories().map(c => ({ ...c }));
  renderContractCategoryEditor();
  document.getElementById('contractCategoryModal').classList.remove('hidden');
  armModalSnapshot('contractCategoryModal');
}
function closeContractCategories() {
  document.getElementById('contractCategoryModal').classList.add('hidden');
  vtCatDraft = null;
}
function renderContractCategoryEditor() {
  const wrap = document.getElementById('contractCategoryEditor');
  const finCats = finance.categories.filter(c => c.id !== FIN_INCOME_CATEGORY && c.id !== FIN_SAVINGS_CATEGORY);
  wrap.innerHTML = vtCatDraft.map((c, i) => `
    <div class="rounded-xl border border-ink/10 p-2" data-idx="${i}">
      <div class="flex items-center gap-2">
        ${sympInput(c.icon, tk('household.icon'))}
        <input type="text" data-field="label" value="${escapeHtml(i18nT(c.label || ''))}" maxlength="40" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('common.name'))}" />
        ${c.id === 'other' ? '<span class="w-8 shrink-0"></span>' : ('<button type="button" data-action="delete" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="' + escapeHtml(tk('common.delete')) + '">×</button>')}
      </div>
      <div class="flex items-center gap-2 mt-1.5">
        <span class="text-[11px] text-ink/45 shrink-0 w-11 text-center">💶</span>
        <select data-field="finCat" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2 py-1.5 text-xs bg-white" aria-label="${escapeHtml(tk('contract.expenseCategory'))}">
          ${finCats.map(f => `<option value="${escapeHtml(f.id)}"${f.id === (c.finCat || 'other') ? ' selected' : ''}>${escapeHtml(tk('contract.expensesCat', { cat: (f.icon ? f.icon + ' ' : '') + i18nT(f.label) }))}</option>`).join('')}
        </select>
      </div>
    </div>`).join('');
  wrap.querySelectorAll('[data-idx]').forEach(row => {
    const i = Number(row.dataset.idx);
    row.querySelectorAll('[data-field]').forEach(inp => inp.addEventListener(inp.tagName === 'SELECT' ? 'change' : 'input', () => { vtCatDraft[i][inp.dataset.field] = inp.value; }));
    const del = row.querySelector('[data-action="delete"]');
    if (del) del.addEventListener('click', () => {
      const item = vtCatDraft[i];
      const used = vtContracts().filter(c => c.category === item.id).length;
      if (used && !confirm(tk('contract.catUsedN', { name: i18nT(item.label), n: used }))) return;
      vtCatDraft.splice(i, 1);
      renderContractCategoryEditor();
    });
  });
}
function addContractCategory() {
  vtCatDraft.push({ id: 'vk' + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: '', icon: '🏷️', color: FIN_CUSTOM_PALETTE[vtCatDraft.length % FIN_CUSTOM_PALETTE.length], finCat: 'other' });
  renderContractCategoryEditor();
  const inputs = document.querySelectorAll('#contractCategoryEditor input[data-field="label"]');
  const last = inputs[inputs.length - 1];
  if (last) setTimeout(() => last.focus(), 30);
}
function saveContractCategories() {
  const cats = vtCatDraft.map(c => ({ ...c, label: String(c.label || '').trim().slice(0, 40), icon: String(c.icon || '').trim().slice(0, 4) })).filter(c => c.label);
  if (!cats.some(c => c.id === 'other')) cats.push({ ...VT_DEFAULT_CATEGORIES[VT_DEFAULT_CATEGORIES.length - 1] });
  const ids = new Set(cats.map(c => c.id));
  finance.contractCategories = cats;
  finance.contracts = finance.contracts.map(c => ids.has(c.category) ? c : { ...c, category: 'other' });
  closeContractCategories();
  vtAfterChange();
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('contractdialogs');
