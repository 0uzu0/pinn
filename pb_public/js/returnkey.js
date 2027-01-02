/* pinn. – The back button of the phone and of the browser (js/returnkey.js, since 1.184.0)
   Taken over into the core from the add-on "Zur\u00fcck-Taste" that a user of pinn. built and shared (thank you).
   Order of one press: 1. close the popup that lies on top, then the side menu, 2. one level back inside the page
   (tabs and opened details of the core pages, the settings and every add-on that offers levels), 3. the parent page:
   every page leads back to the overview, the overview itself leaves pinn. (on the phone: the home screen / desktop).
   So the way back follows the hierarchy of the menus: third level -> second level -> first level -> overview -> desktop.
   Every level has one entry in the history of the browser; pinn. keeps nothing else there.
   Levels inside a page:
   - core: ztAddLevels({ depth: () => number of open levels, step: () => go one of them back }); the core pages
     (tabs, opened lists, recipe, family profile, depot …) bring their own source below
   - add-ons: the services "back.depth" and "back.step" (interface version 7, see addons/README.md); window.pinnBack.isOn()
     tells an add-on that the core manages the history, so it must not push own entries.
   Not on the family dashboard and not before the sign-in. Screens that must not be closed (lock screen, the gate of
   "kids' page only", anything with data-no-back) count as no popup. */

const ZT_MARK = 'pinnBack';
const ZT_CLOSERS = '[data-tk="common.cancel"], [data-tk="common.close"], [aria-label="Close"], [aria-label="Schlie\u00dfen"]';
const ZT_CLOSE_TEXTS = ['✕', '×', '✖'];
const ZT_NOT_POPUP = '#kidGate, #bioLockScreen, [data-no-back]';

let ztHere = '';           // the page shown
let ztReturning = false;   // history.go() of this file is on its way
let ztAt = 0;              // own history entries above the start entry
let ztTimer = 0;
const ztSources = [];      // levels of the core (settings, core pages …)

function ztAddLevels(src) {
  if (src && typeof src.depth === 'function' && typeof src.step === 'function') ztSources.push(src);
}

// not on the family dashboard and not before the sign-in
function ztActive() {
  try { return !!currentUser() && !isDashboardSession(); } catch (e) { return false; }
}
function ztHome() {
  try { return isViewAllowed('overview') ? 'overview' : firstAllowedView(); } catch (e) { return 'overview'; }
}
// the position stored in the entry shown; a page that replaced its entry (cleaning up a link) loses it - then the own count stays
function ztPosition() {
  try { const n = history.state && history.state[ZT_MARK]; return typeof n === 'number' && n >= 0 ? n : -1; } catch (e) { return -1; }
}

/* ---------- popups ---------- */
function ztIsOpen(el) {
  if (!el.isConnected || el.matches(ZT_NOT_POPUP) || el.closest(ZT_NOT_POPUP)) return false;
  const popup = (typeof isPopupOverlay === 'function' && isPopupOverlay(el)) || el.matches('.hp-overlay:not(.hidden)');
  if (!popup || !el.getClientRects().length) return false;
  const s = getComputedStyle(el);
  return s.visibility !== 'hidden' && s.pointerEvents !== 'none' && Number(s.opacity) > 0.01;
}
// the open popups, the one on top last
function ztPopups() {
  try {
    const z = (el) => Number(getComputedStyle(el).zIndex) || 0;
    // .hp-overlay: sheets without "fixed inset-0", e.g. "More" of the menu bar and the quick windows of the shortcuts
    return Array.from(document.querySelectorAll('.fixed.inset-0, .hp-overlay')).filter(ztIsOpen).sort((a, b) => z(a) - z(b));
  } catch (e) { return []; }
}
function ztCloseButton(popup) {
  return Array.from(popup.querySelectorAll('button')).find(b => b.getClientRects().length && !b.disabled
    && (b.matches(ZT_CLOSERS) || ZT_CLOSE_TEXTS.includes(b.textContent.trim()))) || null;
}
// Closes like a tap beside the popup. If pinn. asks ("really cancel?"), the answer counts and nothing else is tried.
function ztClosePopup(popup) {
  let asked = false;
  const confirmOfBrowser = window.confirm;
  window.confirm = (...args) => { asked = true; return confirmOfBrowser.apply(window, args); };
  try {
    popup.click();
    if (!asked && ztIsOpen(popup)) { const b = ztCloseButton(popup); if (b) b.click(); }
    if (!asked && ztIsOpen(popup)) popup.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
  } finally { window.confirm = confirmOfBrowser; }
}

/* ---------- levels ---------- */
function ztMenuOpen() { try { return !!sidebarOpen; } catch (e) { return false; } }
function ztCount(n) { n = Number(n); return n > 0 ? Math.floor(n) : 0; }
function ztInside() {
  let sum = 0;
  ztSources.forEach(s => { try { sum += ztCount(s.depth()); } catch (e) { /* ignore */ } });
  try { if (typeof paCallAll === 'function') paCallAll('back.depth').forEach(n => { sum += ztCount(n); }); } catch (e) { /* ignore */ }
  return sum;
}
function ztLevels() {
  return ztActive() ? ztPageDepth() + ztInside() + ztPopups().length + (ztMenuOpen() ? 1 : 0) : 0;
}
// every page other than the overview lies one level above it (the old "previous page" trail is gone)
function ztPageDepth() {
  const home = ztHome();
  return ztHere && ztHere !== home ? 1 : 0;
}

function ztStep() {
  const open = ztPopups();
  if (open.length) { ztClosePopup(open[open.length - 1]); return; }
  if (ztMenuOpen()) { setSidebar(false); return; }
  for (const s of ztSources) {
    try { if (ztCount(s.depth())) { s.step(); return; } } catch (e) { /* ignore */ }
  }
  try {
    if (typeof paCallAll === 'function' && paCallAll('back.depth').some(n => ztCount(n))) { paCallAll('back.step'); return; }
  } catch (e) { /* ignore */ }
  // first level: back to the overview; there (nothing open) the browser goes back and leaves pinn.
  const home = ztHome();
  if (ztHere && ztHere !== home) setView(home);
}

// as many history entries as there are levels
function ztSync() {
  ztTimer = 0;
  if (ztReturning) return; // goes on in the popstate
  try {
    const want = ztLevels();
    for (let n = ztAt + 1; n <= want; n++) history.pushState({ [ZT_MARK]: n }, '');
    if (want > ztAt) ztAt = want;
    else if (want < ztAt) ztGoBack(ztAt - want);
    else if (ztAt && ztPosition() < 0) history.replaceState({ [ZT_MARK]: ztAt }, ''); // the entry was replaced by a page: mark it again
  } catch (e) { console.warn('[back]', e); }
}
function ztGoBack(n) {
  ztReturning = true;
  ztAt = Math.max(0, ztAt - n);
  history.go(-n);
  setTimeout(() => { if (ztReturning) { ztReturning = false; ztLater(); } }, 1000); // in case no popstate comes
}
function ztLater(ms) { if (!ztTimer) ztTimer = setTimeout(ztSync, ms || 60); }

window.addEventListener('popstate', () => {
  const pos = ztPosition();
  if (ztReturning) { ztReturning = false; if (pos >= 0) ztAt = pos; ztLater(); return; }
  const was = ztAt;
  ztAt = pos >= 0 ? pos : Math.max(0, ztAt - 1);
  if (!ztActive()) return;
  try { if (ztAt < was && ztAt < ztLevels()) ztStep(); } catch (e) { console.warn('[back]', e); }
  clearTimeout(ztTimer); ztTimer = 0;
  ztLater(120); // a popup needs a moment to disappear
});

/* ---------- the pages (called by setView in js/views.js) ---------- */
function ztOnView(name) {
  ztHere = name;
  ztLater();
}
// a change somewhere inside a page (e.g. the settings opened a card): count the levels anew
function ztRefresh() { ztLater(); }

/* ---------- levels of the core pages ----------
   Tabs of a page are the second level (tasks | household, the tabs of family, lists, finance and recipes,
   the sections of the overview), an opened detail is the third level (shopping list, list, recipe, family
   profile / pass, depot). Popups are already counted by ztPopups(). */
function ztCoreDepth() {
  try {
    if (currentView === 'household') return 1; // tab "Household" of the tasks page
    if (currentView === 'family') {
      let d = famTab !== 'overview' ? 1 : 0;
      if (famDetailId) d += 1 + (famDetailMode === 'pass' && famPassFrom === 'profile' ? 1 : 0);
      return d;
    }
    if (currentView === 'recipes' || currentView === 'overview') {
      // a recipe opened from the overview lies above the overview
      let d = recipeDetailCurrent ? 1 : 0;
      if (currentView === 'recipes' && recipeListSource !== 'own') d += 1;
      if (currentView === 'overview' && mobileOverviewTab !== 'calendar' && typeof isMobile === 'function' && isMobile()) d += 1;
      return d;
    }
    if (currentView === 'lists') {
      let d = listsTab !== 'shopping' ? 1 : 0;
      if (listsDetailId) d += 1;
      if (currentShoppingListId || currentShoppingPlanTaskId) {
        d += 1;
        // a single list opened from the combined view of a planned shopping trip
        if (currentShoppingListId && shoppingBackToPlanTaskId && shoppingPlanForTask(shoppingBackToPlanTaskId)) d += 1;
      }
      return d;
    }
    if (currentView === 'finance') {
      let d = finTab !== 'expenses' ? 1 : 0;
      if (finTab === 'savings' && finSavingsDepot) d += 1;
      return d;
    }
  } catch (e) { /* ignore */ }
  return 0;
}
function ztCoreStep() {
  if (currentView === 'household') { setView('tasks'); return; }
  if (currentView === 'family') {
    if (famDetailId) {
      if (famDetailMode === 'pass' && famPassFrom === 'profile') famDetailMode = 'profile';
      else famDetailId = null;
      renderFamily();
      if (famPollWanted()) famStartPolling();
      const sc = document.getElementById('famScroll');
      if (sc) sc.scrollTop = 0;
      return;
    }
    if (famTab !== 'overview') { famSetTab('overview'); return; }
    return;
  }
  if (currentView === 'recipes' || currentView === 'overview') {
    if (recipeDetailCurrent) { closeRecipeDetailPage(); renderRecipesForCurrentView(); return; }
    if (currentView === 'recipes' && recipeListSource !== 'own') { setRecipeListSource('own'); return; }
    if (currentView === 'overview' && mobileOverviewTab !== 'calendar' && typeof isMobile === 'function' && isMobile()) { mobileOverviewTab = 'calendar'; applyMobileOverviewTab(); return; }
    return;
  }
  if (currentView === 'lists') {
    if (currentShoppingListId || currentShoppingPlanTaskId) { showShoppingOverview(); return; }
    if (listsDetailId) { lsBackToOverview(); return; }
    if (listsTab !== 'shopping') { listsSetTab('shopping'); return; }
    return;
  }
  if (currentView === 'finance') {
    if (finTab === 'savings' && finSavingsDepot) { finOpenDepot(null); return; }
    if (finTab !== 'expenses') { finSetTab('expenses'); return; }
  }
}
ztAddLevels({ depth: ztCoreDepth, step: ztCoreStep });

window.pinnBack = Object.freeze({ isOn: () => ztActive(), refresh: ztRefresh });

(function ztStart() {
// entries left over from before a reload (also of the former add-ons "Zur\u00fcck-Taste" and "Einstellungen+")
  try {
    const s = history.state || {};
    const n = s[ZT_MARK] || s.zurueckTaste || s.meEinstellungen || 0;
    if (n > 0) { ztReturning = true; history.go(-n); setTimeout(() => { ztReturning = false; ztLater(); }, 1000); }
  } catch (e) { /* ignore */ }
  const watch = () => {
    // popups appear and disappear without a message: look after every change of the page (at most every 60 ms)
    new MutationObserver(() => ztLater()).observe(document.body, { subtree: true, childList: true, attributes: true, attributeFilter: ['class', 'style'] });
    window.addEventListener('resize', () => ztLater());
  };
  if (document.body) watch(); else document.addEventListener('DOMContentLoaded', watch);
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('returnkey');
