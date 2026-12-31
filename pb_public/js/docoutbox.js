/* pinn. – js/docoutbox.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Outbox of the documents (split out of js/documents.js in 2.9.9.1, otherwise unchanged): the queue in
   IndexedDB that keeps uploads working without a connection, taking over the old database
   "pinn-dokumente"/"ausgang" from before 2.0.0, the blob URLs for previews and handing them back.
   All names start with docIdb… / docOutbox… / docBlobUrl / docReleaseBlobUrls.

   Loads right before js/documents.js: this file only declares functions and state, so nothing runs
   while it loads; the outbox is emptied later, when the app has a connection again. */
/* ---------- Outbox (IndexedDB, also works without a connection) ---------- */
function docIdbOpen() {
  return new Promise((resolve, reject) => {
    if (!window.indexedDB) { reject(new Error(tk('doc.noIndexeddb'))); return; }
    const req = indexedDB.open(DOC_IDB, 1);
    req.onupgradeneeded = () => {
      try { req.result.createObjectStore(DOC_IDB_STORE, { keyPath: 'key' }); } catch (e) { /* already there */ }
    };
    req.onsuccess = () => resolve(req.result);
    req.onerror = () => reject(req.error || new Error(tk('doc.indexeddbNotAvailable')));
  });
}
async function docIdbRun(mode, fn) {
  const db = await docIdbOpen();
  return new Promise((resolve, reject) => {
    let req = null;
    let tx = null;
    try {
      tx = db.transaction(DOC_IDB_STORE, mode);
      req = fn(tx.objectStore(DOC_IDB_STORE));
    } catch (e) { db.close(); reject(e); return; }
    tx.oncomplete = () => { db.close(); resolve(req ? req.result : undefined); };
    tx.onerror = () => { db.close(); reject(tx.error || new Error(tk('doc.indexeddbError'))); };
    tx.onabort = () => { db.close(); reject(tx.error || new Error('IndexedDB aborted')); };
  });
}
// Outbox of a version before 2.0.0: copy its entries (familie -> family) into the new database, then delete the old one.
// Opening a database that does not exist creates it – then the upgrade is aborted and nothing is left behind.
function docIdbAdoptFormer() {
  return new Promise(resolve => {
    if (!window.indexedDB) { resolve([]); return; }
    let req;
    try { req = indexedDB.open(DOC_IDB_FORMER, 1); } catch (e) { resolve([]); return; }
    let missing = false;
    req.onupgradeneeded = () => { missing = true; try { req.transaction.abort(); } catch (e) { /* ignore */ } };
    req.onerror = () => { if (missing) { try { indexedDB.deleteDatabase(DOC_IDB_FORMER); } catch (e) { /* ignore */ } } resolve([]); };
    req.onblocked = () => resolve([]);
    req.onsuccess = () => {
      const db = req.result;
      if (!db.objectStoreNames.contains(DOC_IDB_FORMER_STORE)) { db.close(); try { indexedDB.deleteDatabase(DOC_IDB_FORMER); } catch (e) { /* ignore */ } resolve([]); return; }
      let all = [];
      try {
        const g = db.transaction(DOC_IDB_FORMER_STORE, 'readonly').objectStore(DOC_IDB_FORMER_STORE).getAll();
        g.onsuccess = () => { all = g.result || []; };
        g.transaction.oncomplete = async () => {
          db.close();
          const ops = all.filter(op => op && op.key).map(op => {
            if (op.family === undefined && op.familie !== undefined) op.family = op.familie;
            delete op.familie;
            return op;
          });
          try {
            if (ops.length) await docIdbRun('readwrite', st => { ops.forEach(op => st.put(op)); return null; });
            indexedDB.deleteDatabase(DOC_IDB_FORMER);
          } catch (e) { /* keep the old database – tried again on the next start */ }
          resolve(ops);
        };
        g.transaction.onerror = () => { db.close(); resolve([]); };
      } catch (e) { db.close(); resolve([]); }
    };
  });
}
async function docOutboxLoad() {
  if (docOutboxReady) return;
  try { await docIdbAdoptFormer(); } catch (e) { /* nothing to take over */ }
  try {
    const all = await docIdbRun('readonly', s => s.getAll());
    const known = new Set(docOutbox.map(o => o.key));
    docOutbox = [...docOutbox, ...(all || []).filter(op => op && op.key && !known.has(op.key))];
  } catch (e) { docIdbBroken = true; }
  docOutboxReady = true;
}
async function docOutboxPut(op) {
  op.at = Date.now();
  docOutbox = [...docOutbox.filter(o => o.key !== op.key), op];
  if (docIdbBroken) return false;
  try { await docIdbRun('readwrite', s => s.put(op)); return true; }
  catch (e) { docIdbBroken = true; return false; }
}
async function docOutboxRemove(key) {
  docOutbox = docOutbox.filter(o => o.key !== key);
  if (docIdbBroken) return;
  try { await docIdbRun('readwrite', s => s.delete(key)); } catch (e) { /* ignore */ }
}
function docOutboxOp(id) { return docOutbox.find(o => o.key === id && o.family === finFamilyKey()) || null; }

function docBlobUrl(f) {
  if (!f || !f.blob) return '';
  if (!docBlobUrls.has(f.id)) {
    try { docBlobUrls.set(f.id, URL.createObjectURL(f.blob)); } catch (e) { return ''; }
  }
  return docBlobUrls.get(f.id);
}
function docReleaseBlobUrls() {
  const alive = new Set();
  docOutbox.forEach(op => (op.add || []).forEach(f => alive.add(f.id)));
  if (docDraft) docDraft.files.forEach(f => { if (f.id) alive.add(f.id); });
  [...docBlobUrls.keys()].forEach(id => {
    if (alive.has(id)) return;
    try { URL.revokeObjectURL(docBlobUrls.get(id)); } catch (e) { /* ignore */ }
    docBlobUrls.delete(id);
  });
}

// Put the new data of a document into the outbox (with files and removed files)
async function docEnqueueSave(id, isNew, fields, addFiles, removeNames, removePendingIds) {
  const fam = finFamilyKey();
  const cur = docOutboxOp(id);
  const op = cur
    ? { ...cur, fields: { ...(cur.fields || {}) }, add: [...(cur.add || [])], remove: [...(cur.remove || [])] }
    : { key: id, docId: id, isNew: !!isNew, family: fam, fields: {}, add: [], remove: [], by: (currentUser() && currentUser().id) || '', createdAt: Date.now() };
  op.del = false;
  Object.assign(op.fields, fields || {});
  if (removePendingIds && removePendingIds.length) op.add = op.add.filter(f => !removePendingIds.includes(f.id));
  op.add = op.add.concat(addFiles || []);
  (removeNames || []).forEach(n => { if (!op.remove.includes(n)) op.remove.push(n); });
  const stored = await docOutboxPut(op);
  if (!stored && (addFiles || []).length) finShowToast(tk('doc.noteFilesCannotCached'), true);
}
async function docEnqueueDelete(d) {
  const op = docOutboxOp(d.id);
  // Undo (since 2.9.0): the delete waits while the bar is shown, taking it back restores what was waiting before
  const hold = undoHold(() => { (op ? docOutboxPut(op) : docOutboxRemove(d.id)).then(() => { renderDocuments(); docFlush(); }); });
  if (op && op.isNew) { await docOutboxRemove(d.id); return; } // never uploaded yet
  await docOutboxPut({ key: d.id, docId: d.id, isNew: false, family: finFamilyKey(), del: true, fields: {}, add: [], remove: [], ...(hold ? { holdUntil: hold } : {}) });
}

function docErrorText(err, fileName) {
  if (err && err.local) return err.message;
  const st = err && err.status;
  if (st === 404) return tk('doc.hookMissing');
  if (st === 400) return fileName ? `${tk('doc.wasNotAcceptedPhotos', { fileName })}` : tk('doc.serverDidNotAccept');
  if (st === 403) return tk('contract.noPermissionDocuments');
  return tk('doc.transferFailed', { msg: (err && err.message) || tk('doc.unknownError') });
}
function docIsPermanentError(err) {
  const st = err && err.status;
  return !!st && st >= 400 && st < 500 && st !== 408 && st !== 429;
}
async function docExistsOnServer(id) {
  try { return await pb.collection(DOC_COLLECTION).getOne(id, { requestKey: null }); } catch (e) { return null; }
}

// Process the outbox: create, upload files one by one, remove files, change fields, delete
async function docFlush() {
  if (docFlushing || isCurrentUserGuest()) return;
  const fam = finFamilyKey();
  if (!fam) return;
  await docOutboxLoad();
  const ops = docOutbox.filter(o => o.family === fam && !(o.holdUntil > Date.now())).sort((a, b) => (a.at || 0) - (b.at || 0));
  if (!ops.length || !navigator.onLine) return;
  docFlushing = true;
  clearTimeout(docFlushTimer);
  let changed = false;
  let retry = false;
  let remindCheck = false;
  try {
    for (const op0 of ops) {
      if (!docOutbox.some(o => o.key === op0.key)) continue;
      const op = { ...op0, fields: { ...(op0.fields || {}) }, add: [...(op0.add || [])], remove: [...(op0.remove || [])] };
      docUploadingKey = op.key;
      let step = '';
      let stepFile = null;
      try {
        if (op.del) {
          step = 'delete';
          try { await pb.collection(DOC_COLLECTION).delete(op.docId, { requestKey: null }); }
          catch (err) { if (!(err && err.status === 404)) throw err; }
          docServer = docServer.filter(d => d.id !== op.docId);
          await docOutboxRemove(op.key);
          changed = true;
          continue;
        }
        if (op.isNew) {
          step = 'create';
          const f0 = op.add[0] || null;
          stepFile = f0;
          const form = new FormData();
          form.append('id', op.docId);
          const fields = docServerFields(op.fields);
          Object.keys(fields).forEach(k => form.append(k, fields[k] == null ? '' : String(fields[k])));
          form.append('family', fam);
          form.append('created_by', op.by || '');
          form.append('size', String(f0 ? f0.size || 0 : 0));
          if (f0) form.append('files', f0.blob, f0.name);
          let rec = null;
          try {
            rec = await pb.collection(DOC_COLLECTION).create(form, { requestKey: null });
          } catch (err) {
            // Already created (connection dropped on the last attempt after saving)?
            rec = (err && err.status === 400) ? await docExistsOnServer(op.docId) : null;
            if (!rec) throw err;
          }
          docUpsertServer(rec);
          op.isNew = false;
          op.fields = {};
          if (f0 && (rec.files || []).length) op.add = op.add.slice(1);
          await docOutboxPut(op);
          changed = true;
          docsChanged();
          if (Number(fields.remind) > 0) remindCheck = true;
        }
        while (op.add.length) {
          step = 'add';
          const f = op.add[0];
          stepFile = f;
          const known = docServer.find(d => d.id === op.docId);
          const form = new FormData();
          form.append('files+', f.blob, f.name);
          form.append('size', String(((known && known.size) || 0) + (f.size || 0)));
          const rec = await pb.collection(DOC_COLLECTION).update(op.docId, form, { requestKey: null });
          docUpsertServer(rec);
          op.add = op.add.slice(1);
          await docOutboxPut(op);
          changed = true;
          docsChanged();
        }
        stepFile = null;
        if (op.remove.length) {
          step = 'remove';
          const rec = await pb.collection(DOC_COLLECTION).update(op.docId, { 'files-': op.remove }, { requestKey: null });
          docUpsertServer(rec);
          op.remove = [];
          await docOutboxPut(op);
          changed = true;
        }
        const fields = docServerFields(op.fields);
        if (Object.keys(fields).length) {
          step = 'fields';
          const rec = await pb.collection(DOC_COLLECTION).update(op.docId, fields, { requestKey: null });
          docUpsertServer(rec);
          if ('remind' in fields || 'valid_until' in fields || 'warranty_until' in fields || 'statutory_warranty_until' in fields) remindCheck = true;
        }
        await docOutboxRemove(op.key);
        changed = true;
      } catch (err) {
        if (!docIsPermanentError(err)) { retry = true; break; }
        // Permanent error: discard the affected part so the rest does not get stuck
        finShowToast(docErrorText(err, stepFile && stepFile.name), true);
        if (err.status === 404 && step !== 'create') { await docOutboxRemove(op.key); }
        else if ((step === 'create' || step === 'add') && stepFile && op.add.length) {
          op.add = op.add.filter(f => f.id !== stepFile.id);
          if (step === 'create' && !op.add.length) await docOutboxRemove(op.key);
          else { await docOutboxPut(op); retry = true; }
        } else if (step === 'remove') { op.remove = []; await docOutboxPut(op); retry = true; }
        else await docOutboxRemove(op.key);
        changed = true;
      }
    }
  } finally {
    docFlushing = false;
    docUploadingKey = '';
  }
  if (changed) { docsCacheWrite(); docReleaseBlobUrls(); docsChanged(); }
  if (remindCheck) docScheduleServerCheck();
  if (retry) docFlushTimer = setTimeout(docFlush, 30 * 1000);
}
function docScheduleServerCheck() {
  clearTimeout(docCheckTimer);
  docCheckTimer = setTimeout(() => {
    if (!navigator.onLine || isCurrentUserGuest()) return;
    apiFetch('/api/pinn/documents/check', { method: 'POST' }).catch(() => { /* the schedule takes over */ });
  }, 5000);
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('docoutbox');
