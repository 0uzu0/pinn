/* pinn. – js/contractdocs.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Documents of contracts and receipts of expenses (split out of js/contracts.js in 2.9.9.1, otherwise
   unchanged): upload into the collection "finanz_dokumente", shrinking photos before the upload, the
   short-lived file token, the lists of documents under a contract and under an expense, deleting them
   and the viewer. All names start with finDoc… / finPickDocs / refreshDocLinks.

   Loads right before js/contracts.js: this file registers its click listener and the file-token timer
   while it loads, and js/contracts.js calls finPickDocs() from its own wiring at load time. */
/* ---------- Documents (contracts & receipts) ---------- */
let finDocs = [];            // { id, reference, name, type, date, size, file, created } (until 2.0.0 bezug, typ, datum, groesse, datei)
let finDocsLoaded = false;
let finDocsLoadedAt = 0;
let finDocsError = '';       // '' | 'offline' | 'missing'
let finDocsLoading = null;
let finDocToken = '';
let finDocTokenAt = 0;
const finDocUploading = {};  // reference -> number of running uploads
let finDocPick = null;       // { mode: 'contract' | 'expense', reference, type }

// Model with the field names of the database (since 2.0.0 stage F2b; reference and type English since stage F2a). A device
// cache of an older version has the former keys bezug, typ, datum, groesse, datei – read as well; they stay readable as
// hidden getters for add-ons not adapted to 2.0.
const FIN_DOC_FORMER_KEYS = { reference: 'bezug', type: 'typ', date: 'datum', size: 'groesse', file: 'datei' };
function finDocFromRecord(rec) {
  const r = rec || {};
  const pick = k => (r[k] !== undefined ? r[k] : r[FIN_DOC_FORMER_KEYS[k]]);
  const d = { id: r.id, reference: PINN_VOCAB.ref(pick('reference') || ''), name: r.name || '', type: PINN_VOCAB.value('finDocType', pick('type') || 'other'),
    date: pick('date') || '', size: Number(pick('size')) || 0, file: pick('file') || '', created: r.created || '' };
  Object.keys(FIN_DOC_FORMER_KEYS).forEach(k => {
    try { Object.defineProperty(d, FIN_DOC_FORMER_KEYS[k], { configurable: true, enumerable: false, get() { return this[k]; } }); } catch (e) { /* ignore */ }
  });
  return d;
}
function finDocsCacheWrite() {
  try { localStorage.setItem(LS_FIN_DOCS, JSON.stringify({ family: finFamilyKey(), list: finDocs })); } catch (e) { /* ignore */ }
}
function finDocsFor(ref) { ref = PINN_VOCAB.ref(ref); return finDocs.filter(d => d.reference === ref); }
function finDocType(id) { id = PINN_VOCAB.value('finDocType', id); return FIN_DOC_TYPES.find(t => t.id === id) || FIN_DOC_TYPES[FIN_DOC_TYPES.length - 1]; }
async function loadFinDocs(force = false) {
  if (isCurrentUserGuest() || !finFamilyKey()) return;
  if (finDocsLoading) return finDocsLoading;
  if (!force && Date.now() - finDocsLoadedAt < 60 * 1000) return;
  if (!finDocsLoaded && !finDocs.length) {
    try {
      const c = JSON.parse(localStorage.getItem(LS_FIN_DOCS) || 'null');
      if (c && c.family === finFamilyKey() && Array.isArray(c.list)) finDocs = c.list.map(finDocFromRecord);
    } catch (e) { /* ignore */ }
  }
  finDocsLoading = (async () => {
    try {
      const list = await pb.collection(FIN_DOC_COLLECTION).getFullList({ filter: pb.filter('family = {:f}', { f: finFamilyKey() }), sort: '-created', requestKey: null });
      finDocs = list.map(finDocFromRecord);
      finDocsLoaded = true;
      finDocsError = '';
      finDocsCacheWrite();
    } catch (err) {
      finDocsError = (err && err.status === 404) ? 'missing' : 'offline';
    } finally {
      finDocsLoadedAt = Date.now();
      finDocsLoading = null;
    }
    finDocsChanged();
  })();
  return finDocsLoading;
}
function finDocsChanged() {
  try {
    if (currentView === 'finance' && finTab === 'contracts') renderContracts();
    if (currentView === 'finance' && finTab === 'expenses') renderFinance();
    const dm = document.getElementById('contractDetailModal');
    if (vtDetailId && dm && !dm.classList.contains('hidden')) renderContractDetail();
    const em = document.getElementById('expenseModal');
    if (em && !em.classList.contains('hidden')) renderExpenseDocs();
    paCall('vehicles.docsChanged'); // add-on "vehicles": vehicle page and receipts of an open entry
  } catch (e) { /* finance not ready yet */ }
}
function finDocBaseUrl(path) {
  if (typeof pb.buildURL === 'function') return pb.buildURL(path);
  if (typeof pb.buildUrl === 'function') return pb.buildUrl(path);
  return String(PB_URL || '').replace(/\/$/, '') + path;
}
function finDocUrl(d) {
  const url = finDocBaseUrl(`/api/files/${FIN_DOC_COLLECTION}/${encodeURIComponent(d.id)}/${encodeURIComponent(d.file)}`);
  return finDocToken ? url + '?token=' + encodeURIComponent(finDocToken) : url;
}
// Short-lived file token (the documents are protected and can never be fetched publicly)
async function ensureFinDocToken(force = false) {
  if (!force && finDocToken && Date.now() - finDocTokenAt < 90 * 1000) return finDocToken;
  try {
    const res = await apiFetch('/api/files/token', { method: 'POST' });
    if (res.ok) {
      const j = await res.json().catch(() => ({}));
      if (j && j.token) { finDocToken = j.token; finDocTokenAt = Date.now(); }
    }
  } catch (e) { /* offline */ }
  return finDocToken;
}
function refreshDocLinks() {
  document.querySelectorAll('a.fin-doc-link[data-doc]').forEach(a => {
    const d = finDocs.find(x => x.id === a.dataset.doc);
    if (d) a.href = finDocUrl(d);
  });
}
function finDocRowsHtml(docs, ref) {
  const rows = docs.map(d => {
    const t = finDocType(d.type);
    const isPdf = /\.pdf$/i.test(d.file);
    const isImg = /\.(jpe?g|png|webp|gif|heic|heif)$/i.test(d.file);
    const icon = isImg ? '🖼️' : isPdf ? t.icon : '📎';
    const meta = [t.label, vtFmt(d.date), vtFileSize(d.size)].filter(Boolean).join(' · ');
    return `
      <div class="fin-doc-row flex items-center gap-1.5 rounded-xl border border-ink/10 pl-2.5 pr-1 py-1.5">
        <a class="fin-doc-link flex-1 min-w-0 flex items-center gap-2.5 py-0.5" data-doc="${escapeHtml(d.id)}" href="${escapeHtml(finDocUrl(d))}" target="_blank" rel="noopener">
          <span class="text-xl leading-none shrink-0">${icon}</span>
          <span class="min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(d.name || d.file || tk('search.type.doc'))}</span>
            <span class="block text-[11px] text-ink/45 truncate">${escapeHtml(meta)}</span>
          </span>
        </a>
        <button type="button" data-doc-edit="${escapeHtml(d.id)}" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-pine hover:bg-ink/5 grid place-items-center text-sm" aria-label="${escapeHtml(tk('contract.rename'))}" title="${escapeHtml(tk('contract.rename'))}">✎</button>
        <button type="button" data-doc-del="${escapeHtml(d.id)}" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('common.delete'))}" title="${escapeHtml(tk('common.delete'))}">×</button>
      </div>`;
  }).join('');
  const up = finDocUploading[ref] || 0;
  const upHtml = up ? `<div class="flex items-center gap-2 rounded-xl border border-dashed border-ink/20 px-3 py-2 text-xs text-ink/50"><span class="fin-etf-spin">⏳</span> ${escapeHtml(tk('contract.uploadingN', { n: up }))}</div>` : '';
  return rows + upHtml;
}
function finDocStatusHint() {
  if (finDocsError === 'missing') return ('<p class="text-xs text-red-500">' + escapeHtml(tk('contract.hookFilesMissing')) + '</p>');
  if (finDocsError === 'offline' && !finDocsLoaded) return ('<p class="text-xs text-ink/45">' + escapeHtml(tk('contract.offlineDocumentsAreOnly')) + '</p>');
  return '';
}
function finSafeFileName(name) {
  const clean = String(name || 'document').normalize('NFKD').replace(/[\u0300-\u036f]/g, '').replace(/[^A-Za-z0-9._-]+/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
  return (clean || 'document').slice(-120);
}
// Shrink photos (longest side 2400 px, JPEG) - PDFs & co. stay unchanged
function finCompressDocImage(file) {
  return new Promise(resolve => {
    if (!/^image\/(jpeg|png|webp|heic|heif)$/i.test(file.type || '')) { resolve(null); return; }
    let url = '';
    try { url = URL.createObjectURL(file); } catch (e) { resolve(null); return; }
    const img = new Image();
    img.onload = () => {
      try {
        const w = img.naturalWidth, h = img.naturalHeight;
        const max = Math.max(w, h);
        if (!max || (max <= FIN_DOC_IMAGE_MAX_PX && file.size < 1.5 * 1024 * 1024 && /jpeg|png|webp/i.test(file.type))) { URL.revokeObjectURL(url); resolve(null); return; }
        const scale = Math.min(1, FIN_DOC_IMAGE_MAX_PX / max);
        const canvas = document.createElement('canvas');
        canvas.width = Math.round(w * scale);
        canvas.height = Math.round(h * scale);
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        URL.revokeObjectURL(url);
        canvas.toBlob(b => resolve(b && b.size < file.size * 1.1 ? b : null), 'image/jpeg', 0.85);
      } catch (e) { URL.revokeObjectURL(url); resolve(null); }
    };
    img.onerror = () => { URL.revokeObjectURL(url); resolve(null); };
    img.src = url;
  });
}
async function finUploadDoc(file, ref, type) {
  let blob = file;
  let fileName = file.name || 'document';
  const small = await finCompressDocImage(file).catch(() => null);
  if (small) { blob = small; fileName = fileName.replace(/\.[^.]+$/, '') + '.jpg'; }
  if (blob.size > FIN_DOC_MAX_BYTES) { const e = new Error(tk('contract.tooLargeMax25', { name: file.name })); e.local = true; throw e; }
  const display = String(file.name || tk('search.type.doc')).replace(/\.[^.]+$/, '').replace(/[_]+/g, ' ').trim().slice(0, 200) || tk('search.type.doc');
  const form = new FormData();
  form.append('file', blob, finSafeFileName(fileName));
  form.append('reference', ref);
  form.append('name', display);
  form.append('type', PINN_VOCAB.value('finDocType', type || 'other'));
  form.append('date', finTodayIso());
  form.append('size', String(blob.size || 0));
  form.append('created_by', (currentUser() && currentUser().id) || '');
  form.append('family', finFamilyKey());
  if (fundsServer === true && activeFundId) form.append('fund', activeFundId);
  const rec = await pb.collection(FIN_DOC_COLLECTION).create(form, { requestKey: null });
  const doc = finDocFromRecord(rec);
  finDocs = [doc, ...finDocs.filter(d => d.id !== doc.id)];
  finDocsLoaded = true;
  finDocsError = '';
  finDocsCacheWrite();
  return doc;
}
function finDocErrorText(err, file) {
  if (err && err.local) return err.message;
  const st = err && err.status;
  if (st === 404) return tk('contract.hookMissing');
  if (st === 400) return tk('contract.wasNotAcceptedPdf', { name: (file && file.name) || tk('contract.file') });
  if (st === 403) return tk('contract.noPermissionDocuments');
  if (!st) return tk('contract.noConnectionNasPlease');
  return tk('contract.uploadFailed', { error: (err && err.message) || tk('common.unknownError') });
}
async function finUploadMany(files, ref, type) {
  ref = PINN_VOCAB.ref(ref || ''); // add-ons not adapted to 2.0 may still pass 'ausgabe:<id>' / 'beleg'
  type = PINN_VOCAB.value('finDocType', type || '');
  const list = Array.from(files || []).filter(Boolean);
  if (!list.length) return;
  if (!navigator.onLine) { finShowToast(tk('contract.noConnectionDocumentsCan'), true); return; }
  finDocUploading[ref] = (finDocUploading[ref] || 0) + list.length;
  finDocsChanged();
  let ok = 0;
  const errors = [];
  for (const f of list) {
    try {
      await finUploadDoc(f, ref, type);
      ok++;
    } catch (err) {
      errors.push(finDocErrorText(err, f));
    } finally {
      finDocUploading[ref] = Math.max(0, (finDocUploading[ref] || 1) - 1);
      finDocsChanged();
    }
  }
  let extra = '';
  if (ok && type === 'confirmation' && /^contract:/.test(ref)) {
    const c = vtContract(ref.slice(9));
    if (c && c.cancel && !c.cancel.confirmed) {
      finance.contracts = finance.contracts.map(x => x.id === c.id ? { ...x, cancel: { ...x.cancel, confirmed: true } } : x);
      vtAfterChange();
      extra = ' ' + tk('contract.cancelMarkedConfirmed');
    }
  }
  if (errors.length) finShowToast(errors[0], true);
  else finShowToast(tk('contract.docsSavedN', { n: ok }) + extra);
}
async function finDeleteDoc(id) {
  await pb.collection(FIN_DOC_COLLECTION).delete(id, { requestKey: null });
  finDocs = finDocs.filter(d => d.id !== id);
  finDocsCacheWrite();
}
// Remove all documents of a contract / an expense (e.g. when deleting it)
// (waits while the undo bar is shown, since 2.9.0)
function finDeleteDocsFor(ref) { undoLater(() => finDeleteDocsNow(ref)); }
async function finDeleteDocsNow(ref) {
  ref = PINN_VOCAB.ref(ref || '');
  if (isCurrentUserGuest()) return;
  if (!finDocsLoaded) await loadFinDocs(true);
  const docs = finDocsFor(ref);
  if (!docs.length) return;
  let failed = 0;
  for (const d of docs) {
    try { await finDeleteDoc(d.id); } catch (e) { failed++; }
  }
  finDocsChanged();
  if (failed) finShowToast(tk('contract.docsDeleteFailedN', { n: failed }), true);
}
function finPickDocs(target) {
  if (isCurrentUserGuest()) return;
  finDocPick = target;
  const inp = document.getElementById('finDocFileInput');
  inp.value = '';
  inp.click();
}
async function onFinDocFilesChosen(e) {
  const files = Array.from(e.target.files || []);
  e.target.value = '';
  const target = finDocPick;
  finDocPick = null;
  if (!target || !files.length) return;
  if (target.mode === 'fzlog-new') {
    // New vehicle entry (add-on "vehicles"): receipts are uploaded after saving
    paCall('vehicles.pendingDocs', files);
    return;
  }
  if (target.mode === 'expense' && !(editingExpenseId && expenseModalMode.existing)) {
    // New expense: receipts are uploaded after saving
    expenseDocPending = expenseDocPending.concat(files).slice(0, 10);
    renderExpenseDocs();
    const pdf = files.find(pinnIsPdfFile);
    if (pdf) expenseAutofillFromPdf(pdf); // Amount, date, shop from the invoice
    return;
  }
  await finUploadMany(files, target.reference, target.type);
}
// Clicks in document lists (contract and expense)
document.addEventListener('click', async (ev) => {
  const link = ev.target.closest('a.fin-doc-link[data-doc]');
  if (link) {
    const d = finDocs.find(x => x.id === link.dataset.doc);
    if (!d) return;
    // PDFs and images in the own viewer (with close X), other file types externally as before
    if (docIsPdfName(d.file) || docIsImageName(d.file)) {
      ev.preventDefault();
      const ready = (finDocToken && Date.now() - finDocTokenAt < 100 * 1000) ? Promise.resolve() : ensureFinDocToken(true).then(refreshDocLinks);
      openFileViewer(ready.then(() => finDocUrl(d)), { name: d.file });
      return;
    }
    if (!finDocToken || Date.now() - finDocTokenAt > 100 * 1000) {
      // Token expired: open the window immediately (otherwise it is blocked), set the address afterwards
      ev.preventDefault();
      const w = window.open('', '_blank');
      await ensureFinDocToken(true);
      refreshDocLinks();
      if (w) w.location.href = finDocUrl(d);
      else finShowToast(tk('contract.pleaseTapAgain'));
    }
    return;
  }
  const del = ev.target.closest('[data-doc-del]');
  if (del) {
    const d = finDocs.find(x => x.id === del.dataset.docDel);
    if (!d || !confirm(tk('contract.deleteDocument', { name: d.name || d.file }))) return;
    try { await finDeleteDoc(d.id); finDocsChanged(); finShowToast(tk('contract.documentDeleted')); }
    catch (err) { finShowToast(tk('contract.deletingFailedNoConnection'), true); }
    return;
  }
  const edit = ev.target.closest('[data-doc-edit]');
  if (edit) {
    const d = finDocs.find(x => x.id === edit.dataset.docEdit);
    if (!d) return;
    const name = prompt(tk('contract.nameDocument'), d.name || '');
    if (name == null) return;
    const clean = name.replace(/\s+/g, ' ').trim().slice(0, 200);
    if (!clean || clean === d.name) return;
    try {
      await pb.collection(FIN_DOC_COLLECTION).update(d.id, { name: clean }, { requestKey: null });
      finDocs = finDocs.map(x => x.id === d.id ? finDocFromRecord({ ...x, name: clean }) : x);
      finDocsCacheWrite();
      finDocsChanged();
    } catch (err) { finShowToast(tk('contract.renamingFailedNoConnection'), true); }
    return;
  }
  const pend = ev.target.closest('[data-pending-del]');
  if (pend) {
    expenseDocPending.splice(Number(pend.dataset.pendingDel), 1);
    renderExpenseDocs();
  }
});
// Keep the file token fresh as long as a document list is visible
setInterval(() => {
  if (document.visibilityState !== 'visible' || !document.querySelector('a.fin-doc-link')) return;
  ensureFinDocToken(true).then(refreshDocLinks);
}, 60 * 1000);

/* ---------- Receipts on an expense ---------- */
let expenseDocPending = []; // for new expenses: files that are uploaded after saving
function finExpenseDocsSetup(expense, isRec) {
  expenseDocPending = [];
  const wrap = document.getElementById('expenseDocsWrap');
  if (!wrap) return;
  wrap.classList.toggle('hidden', !!isRec || isCurrentUserGuest());
  renderExpenseDocs();
  if (expense && !isCurrentUserGuest()) {
    loadFinDocs();
    if (finDocsFor('expense:' + expense.id).length) ensureFinDocToken().then(refreshDocLinks);
  }
}
function renderExpenseDocs() {
  const list = document.getElementById('expenseDocsList');
  if (!list) return;
  const id = editingExpenseId;
  const ref = id ? 'expense:' + id : '';
  const docs = ref ? finDocsFor(ref) : [];
  const pending = expenseDocPending.map((f, i) => `
    <div class="flex items-center gap-2 rounded-xl border border-dashed border-ink/20 pl-2.5 pr-1 py-1.5">
      <span class="text-lg shrink-0">📎</span>
      <span class="flex-1 min-w-0">
        <span class="block text-sm truncate">${escapeHtml(f.name || tk('contract.file'))}</span>
        <span class="block text-[11px] text-ink/45">${escapeHtml(tk('contract.uploadOnSave'))} · ${escapeHtml(vtFileSize(f.size))}</span>
      </span>
      <button type="button" data-pending-del="${i}" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('common.remove'))}">×</button>
    </div>`).join('');
  const rows = finDocRowsHtml(docs, ref);
  list.innerHTML = (rows + pending) || ('<p class="text-xs text-ink/40 italic">' + escapeHtml(tk('contract.receiptInvoiceWarrantyDocument')) + '</p>');
  if (docs.length) list.insertAdjacentHTML('beforeend', finDocStatusHint());
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('contractdocs');
