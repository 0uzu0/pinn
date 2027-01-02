/* pinn. – Saving & syncing: local state (js/persist.js)
   Part of the app code that used to be a single block in index.html. Classic script, no build step:
   it is loaded right after the inline script of index.html and before the other files in js/
   (the load order is listed at the bottom of index.html and in pinn-setup.sh).
   Contents: the sync status (setSyncStatus), applyFamilyData (takes a data state into the app variables incl.
   migrations) and read access to what an app from before 1.166 left on the device (readPending, readCache,
   clearPending). Loading and saving run in js/familysync.js and js/areas.js. */

/* ==========================================================
   Saving & syncing (works offline, without overwriting each other)
   ----------------------------------------------------------
   Since 1.166.0 everything is saved in the family areas (js/areas.js): every change is first queued on the
   device and then sent with conflict protection; without a connection it stays queued and is sent as soon as the
   server can be reached again - even after reloading the page.
   Until 1.165 the app also kept a queue and a cache of the old family record ("pinn.pendingSync", "pinn.cache").
   They are only read once more after the update (adoptOldFamilyCache, fundsStashRescue) and then removed.
   ========================================================== */
const LS_PENDING_KEY = 'pinn.pendingSync';
const LS_CACHE_KEY = 'pinn.cache';
let syncRetryTimer = null;
let pendingMemory = null; // Fallback in case localStorage is not available

function readPending() {
  try {
    const raw = localStorage.getItem(LS_PENDING_KEY);
    if (raw) return JSON.parse(raw);
  } catch (e) { /* localStorage may not be available */ }
  return pendingMemory;
}
function clearPending() {
  pendingMemory = null;
  try { localStorage.removeItem(LS_PENDING_KEY); } catch (e) { /* ignore */ }
}
function readCache() {
  try { const raw = localStorage.getItem(LS_CACHE_KEY); return raw ? JSON.parse(raw) : null; } catch (e) { return null; }
}

let familySyncState = 'ok';
function setSyncStatus(state) {
  familySyncState = state;
  const statusEl = document.getElementById('syncStatus');
  const keys = {
    ok: 'settings.system.synced',
    pending: 'settings.system.syncing',
    offline: 'settings.system.syncOffline',
    error: 'settings.system.syncError',
  };
  if (statusEl) {
    statusEl.textContent = keys[state] ? tk(keys[state]) : '';
    statusEl.classList.toggle('text-red-500', state === 'error' || state === 'offline');
  }
  refreshOfflineBadge();
}

// Takes a data state into the app variables (without saving).
function applyFamilyData(data) {
  // Former values inside the data (old cache of an older version) -> English (js/vocab.js, since 2.0.0 stage F2)
  if (window.PINN_VOCAB) data = PINN_VOCAB.areaDataToNew(data) || data;
  // All field normalisation and assignments are table-driven (src/family-fields.js -> js/familyfields.js).
  window.PINNFamilyFields.apply(data);
  // Design (colours, dark mode, default views) applies per profile. The values from the family data
  // are only the default for profiles that have not set anything of their own yet.
  captureFamilyDesign(data);
  const designUid = (currentUser() && currentUser().id) || '';
  if (designUid !== personalDesignLoadedFor) {
    personalDesignLoadedFor = designUid;
    const cached = designUid ? readDesignCache() : null;
    personalDesign = cached ? cached.design : { values: {}, revision: 0 };
    if (designUid) loadPersonalDesign(!!(cached && cached.pending));
  }
  applyPersonalDesign();
  loadBirthdays(false);
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('persist');
