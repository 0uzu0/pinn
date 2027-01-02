/* pinn. – js/appstart.js
   Part of the pinn. web app (pb_public/index.html). Loaded as a classic <script>, no build step:
   all top-level functions and variables share one global scope with the inline script in
   index.html and the other files in js/. Load order matters – see index.html.
   Loaded first of the files in js/, before js/pinnwand.js (js/outlook.js stays last and
   starts the app with bootApp()).

   Contents (moved unchanged from index.html in 1.46.0, only the comments were translated):
   - App start – bootApp(): login check, loading the family data and profiles, restrictions by role,
     first view, links from push messages, background timers (calendar, tasks, home/weather)
   index.html only calls this function from js/outlook.js at the very end, never while it is
   still loading – that is why this file may come after the inline script. */

/* ==========================================================
   App start (after login: data of the own family)
   ========================================================== */
// From a widget tile (Scriptable quick access, since 1.141.1): ?page=lists | finance | tasks opens that page
// (until 2.0.0 ?seite=einkauf | finanzen | aufgaben, still understood: js/vocab.js makes the start link English)
function openPageFromUrl() {
  try {
    const target = PinnRoute.view();
    if (!target) return;
    const legacy = !PinnRoute.get('view'); // ?page= is the widget tile format and only opens those three pages
    PinnRoute.clear(['view', 'page']);
    if (legacy && ['lists', 'finance', 'tasks'].indexOf(target) < 0) return;
    setView(target); // setView falls back to the first allowed view for guests
  } catch (e) { /* no address parameters */ }
}
// Non-blocking start status card (replaces native alert() dialogs on boot: an alert stops the script, and
// closing it left the page stuck on half-initialised markup with dead buttons). Buttons use addEventListener
// (CSP forbids inline onclick).
var bootErrBox = null;
var bootRetryBusy = false;
var bootRetryTimer = null;
function bootStatusCardRemove() {
  if (bootErrBox) { bootErrBox.remove(); bootErrBox = null; }
  if (typeof window.pinnBootSplashSync === 'function') window.pinnBootSplashSync();
}
function bootStatusCardShow(text, canRetry, onRetry) {
  hideDashboardScreen();
  if (!bootErrBox || !bootErrBox.isConnected) {
    bootErrBox = document.createElement('div');
    bootErrBox.id = 'pinnBootErrorCard';
    bootErrBox.className = 'fixed inset-0 z-[99990] bg-paper text-ink';
    bootErrBox.style.cssText = 'position:fixed;inset:0;z-index:99990;background:var(--c-paper,#FFFBFB);color:var(--c-ink,#25231F);display:flex;align-items:center;justify-content:center;padding:24px';
    bootErrBox.innerHTML =
      '<div class="bg-white" style="max-width:380px;width:100%;border-radius:20px;padding:26px 24px;text-align:center;color:#25231F;box-shadow:0 12px 36px -16px rgba(0,0,0,.2);border:1px solid rgba(128,128,128,.22)">' +
        '<div style="font-size:28px;margin-bottom:8px">pinn.</div>' +
        '<p data-boot="msg" style="font-size:14px;line-height:1.6;opacity:.82;margin:0 0 18px;word-break:break-word"></p>' +
        '<div style="display:flex;gap:10px;justify-content:center;flex-wrap:wrap">' +
          '<button type="button" data-boot="retry" style="display:none;padding:10px 20px;border-radius:10px;border:0;background:var(--c-pine,#00374A);color:#fff;font-size:14px;font-weight:600;cursor:pointer"></button>' +
          '<button type="button" data-boot="reload" style="padding:10px 18px;border-radius:10px;border:1px solid rgba(128,128,128,.35);background:transparent;color:inherit;font-size:14px;cursor:pointer"></button>' +
        '</div>' +
      '</div>';
    bootErrBox.querySelector('[data-boot="reload"]').textContent = tk('common.reload');
    bootErrBox.querySelector('[data-boot="reload"]').addEventListener('click', function () { location.href = location.pathname + '?_r=' + Date.now(); });
    document.body.appendChild(bootErrBox);
  }
  if (typeof window.pinnBootSplashRemove === 'function') window.pinnBootSplashRemove();
  var msgEl = bootErrBox.querySelector('[data-boot="msg"]');
  var retryBtn = bootErrBox.querySelector('[data-boot="retry"]');
  if (msgEl) msgEl.textContent = text || '';
  if (retryBtn) {
    var freshBtn = retryBtn.cloneNode(false);
    retryBtn.parentNode.replaceChild(freshBtn, retryBtn);
    freshBtn.textContent = tk('common.retry');
    freshBtn.style.display = canRetry ? '' : 'none';
    freshBtn.addEventListener('click', function () { if (typeof onRetry === 'function') onRetry(); });
  }
  if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
}
// Loads family data with automatic backoff (a freshly restarted NAS container answers static files before
// PocketBase routes and collections are ready). Shows progress instead of an alert and keeps retrying until
// it connects, or until the person taps Retry / Reload.
// Settles a boot promise within ms: a stalled SDK request must reject into the retry card instead of hanging on the splash.
function withBootDeadline(promise, ms, label) {
  let timer = null;
  return Promise.race([
    Promise.resolve(promise),
    new Promise((_, reject) => { timer = setTimeout(() => reject(new Error((label || 'boot') + ' timeout')), ms); })
  ]).finally(() => { if (timer) clearTimeout(timer); });
}
async function bootLoadFamilyWithRetry() {
  if (bootRetryTimer) { clearTimeout(bootRetryTimer); bootRetryTimer = null; }
  var delays = [3000, 6000, 12000, 20000];
  var attempt = 0;
  while (true) {
    try {
      await withBootDeadline(loadFamilyData(), 30000, 'family data');
      bootStatusCardRemove();
      return true;
    } catch (err) {
      console.warn('Could not load the family data (attempt ' + (attempt + 1) + ')', err);
      attempt++;
      var note = tk('app.serverConnectFailed', { url: PB_URL }) + (attempt <= delays.length ? ' (' + tk('common.loading') + ')' : '');
      bootStatusCardShow(note, true, function () { bootLoadFamilyWithRetry(); });
      if (attempt > delays.length) return false;
      await new Promise(function (resolve) { bootRetryTimer = setTimeout(resolve, delays[attempt - 1]); });
      bootRetryTimer = null;
    }
  }
}
async function bootApp() {
  try {
    if (window.PinnPerf) PinnPerf.mark('boot:start');
    registerOfflineWorker(); // keep the app on the device so that it also starts offline
    await ensureAuthenticated();
    if (isCurrentUserMainAdmin()) {
      showMainAdminScreen(); // the main admin only manages the families
      if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
      return;
    }
    if (!currentUser() || !currentUser().family) {
      bootStatusCardShow(tk('app.profileDoesntBelongAny'), true, function () { pb.authStore.clear(); location.reload(); });
      return;
    }
    if (typeof lazyEnsureViewTexts === 'function') {
      try {
        await lazyEnsureViewTexts('overview');
      } catch (err) {
        try { console.warn('[pinn.] text packs failed to load', err); } catch (e) { /* no console */ }
      }
    }
    if (!(await bootLoadFamilyWithRetry())) return;
    if (window.PinnPerf) PinnPerf.measure('boot:family', 'boot:start');
    await bootAppReady();
  } catch (err) {
    console.error('bootApp failed', err);
    bootStatusCardShow(tk('app.serverConnectFailed', { url: PB_URL }), true, function () { location.reload(); });
  }
}
async function bootAppReady() {
  try { await withBootDeadline(enforceDashboardPin(), 12000, 'dashboard PIN'); } catch (e) { console.warn('Dashboard PIN check skipped', e); }

  try { await withBootDeadline(loadFamilyProfiles(), 15000, 'family profiles'); } catch (e) { console.warn('Profiles load timed out', e); }
  // Personal notifications: not on the family dashboard (shared device) and not for guests
  const dashSession = isDashboardSession();
  const guest = isCurrentUserGuest();
  pushAutoSyncEnabled = !dashSession && !isDashboardDevice() && !guest;
  if (pushAutoSyncEnabled) {
    syncPushSubscription({ offer: true }).then(() => { if (!pushConfig) loadPushConfig().catch(() => { /* settings later */ }); });
    // The server calculates the reminders of this profile in the time zone of this device (js/timezone.js)
    timeSync().catch(() => { /* tried again at the next start */ });
  }
  applyRoleRestrictions();
  applyDashboardChrome();

  ['.mode-btn[data-mode="week"]', '.recipe-input-mode-btn[data-mode="freetext"]', '.display-mode-btn[data-display="name"]'].forEach(function (sel) {
    var el = document.querySelector(sel);
    if (el) el.classList.add('active');
  });
  renderLastName();
  renderMemberChips();
  document.body.classList.toggle('mobile-mode', isMobile());
  lastKnownPortrait = isPortraitOrientation(); // the page is built for this orientation (js/views.js)
  var calBody = document.getElementById('calendarBody');
  if (calBody) attachSwipeNavigation(calBody);
  checkForAppUpdate(false); // set the base value for the update detection
  setView('overview');
  if (window.PinnPerf) PinnPerf.measure('boot:first-view', 'boot:start');
  try { resumeRestore(); resumeStart(); } catch (e) { console.warn('Could not continue at the last page', e); } // back to where this profile left off (js/resume.js)
  setTimeout(() => { try { hlpTourMaybeStart(); } catch (e) { /* ignore */ } }, 1800); // tutorial for a new profile (js/help.js)
  openDashboardKidPageIfNeeded(); // child profile on the dashboard: go straight to the kids page
  setTimeout(() => { try { bdayCheck(); } catch (e) { /* ignore */ } }, 1500); // birthday: play Happy Birthday once
  vtOpenFromUrl(); // from a push reminder: open the contract directly
  if (!guest) fundOpenFromUrl(); // from a push message: open the cash box
  if (typeof paAppReady === 'function') paAppReady(); // add-ons (js/extensions.js): start, e.g. board and chat (since 1.172.0)
  docOpenFromUrl(); // from a push reminder: open the document directly
  sysOpenFromUrl(); // from the update push message: Settings → System with the update popup
  errLogOpenFromUrl(); // from a security warning: error log, area security
  famOpenFromUrl(); // from a location message: open Family (with the add-on "Location": the person on the map)
  sosStart(); // SOS (core): check running alarms, open ?sos=<ID> from the push message
  googleReturnFromUrl(); // return from the Google login (Android calendar): open the calendar settings
  openPageFromUrl(); // from a widget tile: open lists, finances or tasks
  hideDashboardScreen();
  if (typeof window !== 'undefined') window.__pinnBootSettled = true;
  if (window.PinnPerf) PinnPerf.measure('boot:settled', 'boot:start');
  if (typeof window.pinnBootSplashHide === 'function') window.pinnBootSplashHide();
  if (dashSession) startDashboardIdleWatch();

  // Background sync after the first screen is already on display: a hiccup here must never stop the
  // timers or leave a half-started page behind.
  try {
    await syncAppleCalendarFile(true);
  } catch (e) { console.warn('Calendar sync on start failed', e); }
  try {
    calSyncOnOpen(); // changes made directly in iCloud, Google or CalDAV (in the background)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') calSyncOnOpen(); });
    await loadTaskRecords(); // also submits tasks/events created offline
    ntStart(); // Bell: open expenses of planned shopping trips, news; supply shop addresses later
    if (!guest) loadExpenses(); // load Finances in the background (and submit anything booked offline)
    if (!guest) docStart(); // Documents: submit anything filed offline
  } catch (e) { console.warn('Background sync on start failed', e); }
  PinnPoll.every(() => syncAppleCalendarFile(false), 60 * 1000); // check for changes every 60 s
  PinnPoll.every(() => { if (document.visibilityState === 'visible') loadTaskRecords(); }, 60 * 1000); // tasks from other devices
  PinnPoll.every(pullRemoteChanges, 60 * 1000); // fetch changes from other devices
  viewPoll('finance', loadExpenses, 60 * 1000); // expenses from other devices, only while Finances is open
  var refreshBtn = document.getElementById('refreshCalendarBtn');
  if (refreshBtn) refreshBtn.addEventListener('click', () => triggerFullCalendarResync());

  // Home (weather, public/school holidays, sun times): first the state from the device, then from the server
  homeLoadCache(outboxFamily());
  hcInvalidate();
  rebuildEvents();
  renderCalendar();
  initWeather();
  loadHome().then(() => hcLoadSchoolHolidays(false));
  PinnPoll.every(() => { initWeather(); loadHome(); hcLoadSchoolHolidays(false); }, 30 * 60 * 1000); // fetch again every 30 minutes

  migrateEmbeddedRecipeImages(); // move old embedded recipe images out in the background
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('appstart');
