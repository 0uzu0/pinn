/* pinn. – js/calsync.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   External calendar accounts (split out of js/calendaraccount.js in 2.9.9.1, otherwise unchanged):
   - Google Calendar (Android): connect/remove, return from the Google sign-in (googleReturnFromUrl,
     called by bootApp in js/appstart.js), the Google box on the calendar settings page
   - Apple calendar account: Apple ID and app-specific password of the family, status of iCloud and
     Google, calendar selection with colours and the task calendar, full resync (appleCalendarModal,
     openCalendarModal, triggerFullCalendarResync)
   All functions render into elements that index.html already provides.

   Loads right before js/calendaraccount.js: its load-time statements only attach listeners to those
   DOM elements (and use attemptCloseModal / wireModalOutsideClick from js/popups.js), while
   js/calendaraccount.js calls renderAppleCredForm() and renderGoogleBox() in its own wiring at load. */

/* ---------- Google Calendar (Android) ---------- */
async function fetchGoogleServerStatus() {
  try {
    const res = await apiFetch('/api/pinn/google/status');
    if (res.status === 404) {
      googleServerStatus = { available: false, configured: false, account: '', error: '', redirectUri: '', lastSync: null, canEdit: false, missingHook: true };
    } else {
      googleServerStatus = await res.json();
    }
  } catch (err) {
    googleServerStatus = { available: false, configured: false, account: '', error: tk('calLink.serverUnreachable'), redirectUri: '', lastSync: null, canEdit: false };
  }
  return googleServerStatus;
}

function googleRedirectUri() {
  const st = googleServerStatus;
  return (st && st.redirectUri) || (location.origin + '/api/pinn/google/callback');
}

function googleStatusTexts(st) {
  if (!st) return { line: tk('calLink.statusLoading'), detail: '', ok: null };
  if (st.missingHook) return { line: tk('calLink.notAvailable'), detail: tk('calLink.googleHookMissing'), ok: false };
  if (!st.configured) {
    if (st.error && !st.canEdit && !st.available) return { line: tk('calLink.statusUnavailable'), detail: st.error, ok: false };
    if (!st.available) {
      return {
        line: tk('calLink.notSetUp'),
        detail: st.canEdit ? tk('calLink.googleMissingAdmin') : tk('calLink.googleMissing'),
        ok: null,
      };
    }
    return {
      line: tk('calLink.notConnected'),
      detail: st.canEdit ? tk('calLink.googleSignInHint') : tk('calLink.googleAdmin'),
      ok: null,
    };
  }
  if (st.error) return { line: tk('calLink.connectedAs', { account: st.account }), detail: st.error, ok: false };
  let detail = '';
  const ls = st.lastSync;
  if (ls && ls.at) {
    const when = new Date(ls.at).toLocaleString(sysLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
    detail = (ls.ok ? tk('calLink.lastSync', { when }) : tk('calLink.lastSyncFailed', { when })) + (ls.message ? ' – ' + ls.message : '');
  } else {
    detail = tk('calLink.googlePick');
  }
  return { line: tk('calLink.connectedAs', { account: st.account }), detail, ok: !(ls && ls.ok === false) };
}

function renderGoogleBox() {
  const lineEl = document.getElementById('googleCalStatusLine');
  const detailEl = document.getElementById('googleCalStatusDetail');
  if (!lineEl || !detailEl) return;
  const st = googleServerStatus;
  const t = googleStatusTexts(st);
  lineEl.textContent = t.line;
  detailEl.textContent = t.detail;
  detailEl.classList.toggle('hidden', !t.detail);
  lineEl.classList.toggle('text-red-600', t.ok === false);
  const canEdit = !!(st && st.canEdit);
  const configured = !!(st && st.configured);
  const available = !!(st && st.available);
  document.getElementById('googleCalActions').classList.toggle('hidden', !(canEdit && (available || configured)));
  const connectBtn = document.getElementById('connectGoogleBtn');
  connectBtn.textContent = configured ? tk('calLink.reconnect') : tk('calLink.connectGoogle');
  connectBtn.classList.toggle('hidden', !available);
  connectBtn.classList.toggle('bg-pine', !configured);
  connectBtn.classList.toggle('text-white', !configured);
  connectBtn.classList.toggle('border', configured);
  connectBtn.classList.toggle('border-ink/15', configured);
  connectBtn.classList.toggle('text-ink/70', configured);
  connectBtn.classList.toggle('hover:bg-pine/90', !configured);
  connectBtn.classList.toggle('hover:border-pine', configured);
  connectBtn.classList.toggle('hover:text-pine', configured);
  document.getElementById('removeGoogleBtn').classList.toggle('hidden', !configured);
  document.getElementById('googleServiceBox').classList.toggle('hidden', !configured || isCurrentUserGuest());
  const hint = document.getElementById('googleSetupHint');
  const showHint = canEdit && st && !available && !st.missingHook;
  hint.classList.toggle('hidden', !showHint);
  if (showHint) {
    hint.innerHTML = tk('calLink.googleSetup') + '<br><span class="font-mono text-[10px] text-ink/70" style="word-break:break-all;-webkit-user-select:all;user-select:all">' + escapeHtml(googleRedirectUri()) + '</span>';
  }
}

function showGoogleMsg(text, ok) {
  const el = document.getElementById('googleCalMsg');
  if (!el) return;
  el.textContent = text || '';
  el.classList.toggle('hidden', !text);
  el.classList.toggle('text-red-600', !ok);
  el.classList.toggle('bg-red-50', !ok);
  el.classList.toggle('text-pine', !!ok);
  el.classList.toggle('bg-pine/5', !!ok);
}

document.getElementById('connectGoogleBtn').addEventListener('click', async () => {
  const btn = document.getElementById('connectGoogleBtn');
  showGoogleMsg('', true);
  btn.disabled = true;
  btn.textContent = tk('calLink.toGoogle');
  try {
    const r = await postJson('/api/pinn/google/start', { origin: location.origin });
    if (!r.url) throw new Error(tk('calLink.googleStartFailed'));
    location.href = r.url; // Google asks for the account and permission and sends the user back to pinn.
  } catch (e) {
    showGoogleMsg(e.message, false);
    btn.disabled = false;
    renderGoogleBox();
  }
});

document.getElementById('removeGoogleBtn').addEventListener('click', async () => {
  if (!confirm(tk('calLink.confirmRemoveGoogle'))) return;
  const btn = document.getElementById('removeGoogleBtn');
  btn.disabled = true;
  try {
    await postJson('/api/pinn/google/delete', {});
    await refreshAppleServerStatus();
    showGoogleMsg(tk('calLink.googleRemoved'), true);
    if (calendarsUsable()) {
      await loadAppleCalendarList();
    } else {
      document.getElementById('appleCalListWrap').classList.add('hidden');
      document.getElementById('appleCalList').innerHTML = '';
    }
    armModalSnapshot('appleCalendarModal');
    await syncAppleCalendarFile(true);
  } catch (e) {
    showGoogleMsg(e.message, false);
  } finally {
    btn.disabled = false;
  }
});

// Return from the Google sign-in: /?google=connected or /?google=error&reason=... (until 2.0.0 verbunden/fehler&grund)
async function googleReturnFromUrl() {
  let params;
  try { params = new URLSearchParams(location.search); } catch (e) { return; }
  const result = PINN_VOCAB.value('googleLink', params.get('google') || '');
  if (!result) return;
  const reason = pinnCalServerText(params.get('reason') || ''); // messages of the server, translated
  const note = pinnCalServerText(params.get('note') || '');
  const personal = params.get('personal') === '1';
  // the sign-in was started by an add-on for the contacts (since 2.4.0): it shows the result itself
  if (params.get('contacts') === '1' && !isCurrentUserGuest() && await paWaitFor('contacts.googleReturn', 6000)) {
    try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
    paCall('contacts.googleReturn', { ok: result === 'connected', text: reason || note });
    return;
  }
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
  if (isCurrentUserGuest()) return;
  if (personal) { await pinnCalGoogleReturn(result, reason, note); return; } // own Google account (Eigene Kalender)
  setView('settings');
  openSettingsCard('pinnCalSettings');
  await openCalendarModal();
  if (result === 'connected') {
    showGoogleMsg(note ? tk('calLink.connectedNote', { note }) : tk('calLink.googleConnected'), !note);
  } else {
    showGoogleMsg(reason || tk('calLink.googleConnectFailed'), false);
  }
}

// Input for the Apple ID of the own family – only visible to the family's admins.
function renderAppleCredForm() {
  const wrap = document.getElementById('appleCredWrap');
  const hint = document.getElementById('appleCredHint');
  if (!wrap || !hint) return;
  const st = appleServerStatus;
  const canEdit = !!(st && st.canEdit);
  wrap.classList.toggle('hidden', !canEdit);
  hint.classList.toggle('hidden', canEdit || !st || !!st.configured);
  if (!canEdit) return;
  const idInput = document.getElementById('appleIdInput');
  if (!idInput.dataset.touched) idInput.value = st.account || '';
  document.getElementById('saveAppleCredsBtn').textContent = st.configured ? tk('calLink.changeAppleId') : tk('calLink.saveAppleId');
  document.getElementById('removeAppleCredsBtn').classList.toggle('hidden', !(st.configured || st.hasAppleId));
}

function showAppleCredsStatus(text, ok) {
  const el = document.getElementById('appleCredsStatus');
  if (!el) return;
  el.textContent = text;
  el.classList.toggle('hidden', !text);
  el.classList.toggle('text-red-600', !ok);
  el.classList.toggle('bg-red-50', !ok);
  el.classList.toggle('text-pine', !!ok);
  el.classList.toggle('bg-pine/5', !!ok);
}

document.getElementById('appleIdInput').addEventListener('input', (e) => { e.target.dataset.touched = '1'; });

document.getElementById('saveAppleCredsBtn').addEventListener('click', async () => {
  const idInput = document.getElementById('appleIdInput');
  const pwInput = document.getElementById('appleAppPasswordInput');
  const btn = document.getElementById('saveAppleCredsBtn');
  const appleId = idInput.value.trim();
  const appPassword = pwInput.value.trim();
  showAppleCredsStatus('', true);
  if (!appleId || !appPassword) {
    showAppleCredsStatus(tk('calLink.needAppleCreds'), false);
    return;
  }
  btn.disabled = true;
  btn.textContent = tk('calLink.checkingIcloud');
  try {
    const r = await postJson('/api/pinn/apple/access', { appleId, appPassword });
    pwInput.value = '';
    delete idInput.dataset.touched;
    try { document.activeElement && document.activeElement.blur(); } catch (e) { /* ignore */ }
    await refreshAppleServerStatus();
    showAppleCredsStatus(tk('calLink.savedPick'), true);
    document.getElementById('appleCalError').classList.add('hidden');
    if (r.calendars && r.calendars.length) await loadAppleCalendarList(); // iCloud + Google if connected
    armModalSnapshot('appleCalendarModal');
    // If a calendar selection was already saved (e.g. new password), sync again right away
    if (appleCalendar.selectedCalendars.length) triggerFullCalendarResync();
  } catch (e) {
    showAppleCredsStatus(e.message, false);
  } finally {
    btn.disabled = false;
    renderAppleCredForm();
  }
});

document.getElementById('removeAppleCredsBtn').addEventListener('click', async () => {
  if (!confirm(tk('calLink.confirmRemoveApple'))) return;
  const btn = document.getElementById('removeAppleCredsBtn');
  btn.disabled = true;
  try {
    await postJson('/api/pinn/apple/access/delete', {});
    const idInput = document.getElementById('appleIdInput');
    delete idInput.dataset.touched;
    document.getElementById('appleAppPasswordInput').value = '';
    document.getElementById('appleCalListWrap').classList.add('hidden');
    document.getElementById('appleCalList').innerHTML = '';
    await refreshAppleServerStatus();
    showAppleCredsStatus(tk('calLink.appleRemoved'), true);
    if (googleServerStatus && googleServerStatus.configured) {
      // Google stays connected: reload the list and the events, Google events stay
      await loadAppleCalendarList();
      armModalSnapshot('appleCalendarModal');
      await syncAppleCalendarFile(true);
    } else {
      armModalSnapshot('appleCalendarModal');
      events = []; eventsServer = [];
      renderCalendar();
      renderTasks();
    }
  } catch (e) {
    showAppleCredsStatus(e.message, false);
  } finally {
    btn.disabled = false;
  }
});

function renderAppleCalendarSummary() {
  const accountEl = document.getElementById('appleCalendarAccountLine');
  const listEl = document.getElementById('appleCalendarListSummary');
  const t = appleStatusTexts(appleServerStatus);
  accountEl.textContent = 'iCloud: ' + (t.detail ? t.line + ' · ' + t.detail : t.line);
  accountEl.classList.toggle('text-red-600', t.ok === false);
  const gEl = document.getElementById('googleCalendarAccountLine');
  if (gEl) {
    const gs = googleServerStatus;
    const showG = !!(gs && (gs.configured || gs.available));
    gEl.classList.toggle('hidden', !showG);
    if (showG) {
      const gt = googleStatusTexts(gs);
      gEl.textContent = 'Google: ' + (gs.configured && gt.ok === false && gt.detail ? gt.line + ' · ' + gt.detail : gt.line);
      gEl.classList.toggle('text-red-600', gt.ok === false);
    }
  }
  listEl.innerHTML = '';
  try { renderPinnCalLegacy(); } catch (e) { /* settings not built yet */ }
  if (!calendarsUsable()) return;
  // Show the event calendars selected by the user.
  const namesToShow = [...appleCalendar.selectedCalendars];
  if (!namesToShow.length) {
    listEl.innerHTML = `<li class="text-xs text-ink/40 italic">${escapeHtml(tk('calLink.noneSelected'))}</li>`;
    return;
  }
  namesToShow.forEach(name => {
    const isTaskCal = name === appleCalendar.taskCalendarName;
    const color = appleCalendar.calendarColors[name] || '#9a9284';
    const li = document.createElement('li');
    li.className = 'flex items-center gap-2 text-xs text-ink/70';
    li.innerHTML = `<span class="w-2.5 h-2.5 rounded-full shrink-0" style="background:${color}"></span><span class="truncate">${escapeHtml(name)}</span>${isTaskCal ? `<span class="text-ink/40 shrink-0">${escapeHtml(tk('calLink.taskCalendarTag'))}</span>` : ''}`;
    listEl.appendChild(li);
  });
}

// Fetch the status (iCloud + Google) fresh from the server and update the overview + the open modal, if any.
async function refreshAppleServerStatus() {
  await Promise.all([fetchAppleServerStatus(), fetchGoogleServerStatus()]);
  renderAppleCalendarSummary();
  renderAppleStatusBox();
}

let pendingSelectedCalendars = [];
let pendingCalendarColors = {};
let pendingTaskCalendarName = '';
let pendingShowTaskCalendarAsEvents = false;

document.getElementById('editAppleCalendarBtn').addEventListener('click', () => openCalendarModal());
async function openCalendarModal() {
  document.getElementById('appleCalError').classList.add('hidden');
  document.getElementById('appleCalListWrap').classList.add('hidden');
  document.getElementById('appleCalList').innerHTML = '';
  document.getElementById('taskCalendarWrap').classList.add('hidden');
  pendingSelectedCalendars = [...appleCalendar.selectedCalendars];
  pendingCalendarColors = { ...appleCalendar.calendarColors };
  pendingTaskCalendarName = appleCalendar.taskCalendarName || '';
  pendingShowTaskCalendarAsEvents = !!appleCalendar.showTaskCalendarAsEvents;
  document.getElementById('showTaskCalendarAsEventsCheckbox').checked = pendingShowTaskCalendarAsEvents;
  delete document.getElementById('appleIdInput').dataset.touched;
  document.getElementById('appleAppPasswordInput').value = '';
  showAppleCredsStatus('', true);
  showGoogleMsg('', true);
  renderAppleStatusBox();
  document.getElementById('appleCalendarModal').classList.remove('hidden');
  armModalSnapshot('appleCalendarModal');
  // Fetch the status fresh and – if iCloud or Google is set up – load the calendar list right away.
  await refreshAppleServerStatus();
  armModalSnapshot('appleCalendarModal');
  if (calendarsUsable()) {
    await loadAppleCalendarList();
    armModalSnapshot('appleCalendarModal');
  }
}
function closeAppleCalendarModal() { document.getElementById('appleCalendarModal').classList.add('hidden'); }
document.getElementById('cancelAppleCalendar').addEventListener('click', () => attemptCloseModal('appleCalendarModal', closeAppleCalendarModal));
wireModalOutsideClick('appleCalendarModal', closeAppleCalendarModal);
// Keeps the checkbox of the currently chosen task calendar in the calendar list and the
// "Auch als Termine anzeigen" tick in sync, no matter from which side it is changed.
function syncTaskCalendarCheckbox() {
  const cb = [...document.querySelectorAll('.apple-cal-checkbox')].find(c => c.value === pendingTaskCalendarName);
  if (cb) cb.checked = pendingShowTaskCalendarAsEvents;
  if (!pendingTaskCalendarName) return;
  if (pendingShowTaskCalendarAsEvents) {
    if (!pendingSelectedCalendars.includes(pendingTaskCalendarName)) pendingSelectedCalendars.push(pendingTaskCalendarName);
  } else {
    pendingSelectedCalendars = pendingSelectedCalendars.filter(n => n !== pendingTaskCalendarName);
  }
}

document.getElementById('showTaskCalendarAsEventsCheckbox').addEventListener('change', (e) => {
  pendingShowTaskCalendarAsEvents = e.target.checked;
  syncTaskCalendarCheckbox();
});

function renderAppleCalList(names) {
  const wrap = document.getElementById('appleCalList');
  wrap.innerHTML = '';
  names.forEach((name, i) => {
    if (!pendingCalendarColors[name]) pendingCalendarColors[name] = PALETTE[i % PALETTE.length];
    const row = document.createElement('div');
    row.className = 'flex items-center gap-2 text-sm px-2 py-1.5 rounded-lg hover:bg-ink/5';
    row.innerHTML = `
      <label class="flex items-center gap-2 flex-1 min-w-0 cursor-pointer">
        <input type="checkbox" class="apple-cal-checkbox" value="${escapeHtml(name)}" ${pendingSelectedCalendars.includes(name) ? 'checked' : ''} />
        <span class="truncate">${escapeHtml(name)}</span>
      </label>
      <button type="button" class="cal-color-swatch w-6 h-6 rounded-full border-2 border-white shadow shrink-0" data-name="${escapeHtml(name)}" style="background:${pendingCalendarColors[name]}" title="${escapeHtml(tk('calLink.changeColor'))}"></button>
    `;
    wrap.appendChild(row);
  });
  wrap.querySelectorAll('.apple-cal-checkbox').forEach(cb => {
    cb.addEventListener('change', () => {
      pendingSelectedCalendars = [...wrap.querySelectorAll('.apple-cal-checkbox:checked')].map(c => c.value);
      // Link: if the checkbox concerns exactly the task calendar, update the tick
      // "Auch als Termine anzeigen" as well instead of risking two independent states.
      if (cb.value === pendingTaskCalendarName) {
        pendingShowTaskCalendarAsEvents = cb.checked;
        const showCb = document.getElementById('showTaskCalendarAsEventsCheckbox');
        if (showCb) showCb.checked = cb.checked;
      }
    });
  });
  wrap.querySelectorAll('.cal-color-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      const name = btn.dataset.name;
      const idx = PALETTE.indexOf(pendingCalendarColors[name]);
      const next = PALETTE[(idx + 1) % PALETTE.length];
      pendingCalendarColors[name] = next;
      btn.style.background = next;
    });
  });
  document.getElementById('appleCalListWrap').classList.remove('hidden');

  const taskSel = document.getElementById('taskCalendarSelect');
  taskSel.innerHTML = `<option value="">${escapeHtml(tk('calLink.noTaskCalendar'))}</option>` + names.map(name => `<option value="${escapeHtml(name)}">${escapeHtml(name)}</option>`).join('');
  taskSel.value = pendingTaskCalendarName || '';
  taskSel.onchange = () => {
    pendingTaskCalendarName = taskSel.value;
    document.getElementById('showTaskCalendarAsEventsCheckbox').checked = pendingShowTaskCalendarAsEvents;
    syncTaskCalendarCheckbox();
  };
}

async function loadAppleCalendarList() {
  const errEl = document.getElementById('appleCalError');
  errEl.classList.add('hidden');

  if (!calendarsUsable()) {
    errEl.textContent = (appleServerStatus && appleServerStatus.canEdit)
      ? tk('calLink.needAccountAdmin')
      : tk('calLink.needAccount');
    errEl.classList.remove('hidden');
    return;
  }

  const btn = document.getElementById('loadAppleCalendarsBtn');
  btn.disabled = true;
  btn.textContent = tk('calLink.loadingCalendars');
  try {
    const res = await apiFetch('/api/discover-calendars', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: '{}',
    });
    const result = await res.json();
    if (result.error) {
      errEl.textContent = result.error;
      errEl.classList.remove('hidden');
      return;
    }
    if (!result.calendars || result.calendars.length === 0) {
      errEl.textContent = tk('calLink.noneFound');
      errEl.classList.remove('hidden');
      return;
    }
    renderAppleCalList(result.calendars);
    if (result.warning) {
      // One account (iCloud or Google) did not answer – the other calendars are there anyway
      errEl.textContent = result.warning;
      errEl.classList.remove('hidden');
    }
  } catch (err) {
    errEl.textContent = tk('calLink.serverFailed');
    errEl.classList.remove('hidden');
  } finally {
    btn.disabled = !calendarsUsable();
    btn.textContent = tk('calLink.load');
  }
}
document.getElementById('loadAppleCalendarsBtn').addEventListener('click', () => loadAppleCalendarList());

// Triggers a REAL sync with iCloud and Google (not just reloading the possibly outdated
// kalender.ics) and then loads the fresh result. Used by the "Jetzt aktualisieren" button
// as well as after saving the calendar selection.
async function triggerFullCalendarResync() {
  const statusEl = document.getElementById('icsSyncStatus');
  if (statusEl) statusEl.textContent = tk('settings.calendar.syncing');
  try {
    await apiFetch('/api/sync-calendar-now', { method: 'POST' });
  } catch (err) {
    console.error('Immediate sync failed', err);
  }
  await syncAppleCalendarFile(true);
  refreshAppleServerStatus();
}

document.getElementById('saveAppleCalendar').addEventListener('click', async () => {
  // Only keep the colours of the calendars actually selected, drop the rest
  const calendarColors = {};
  pendingSelectedCalendars.forEach(name => { calendarColors[name] = pendingCalendarColors[name] || PALETTE[0]; });
  appleCalendar = { selectedCalendars: pendingSelectedCalendars, calendarColors, taskCalendarName: pendingTaskCalendarName, showTaskCalendarAsEvents: pendingShowTaskCalendarAsEvents };
  document.getElementById('appleCalendarModal').classList.add('hidden');
  renderAppleCalendarSummary();
  await persistState();
  await triggerFullCalendarResync();
});

document.getElementById('disconnectAppleCalendar').addEventListener('click', async () => {
  if (!confirm(tk('calLink.confirmReset'))) return;
  appleCalendar = { selectedCalendars: [], calendarColors: {}, taskCalendarName: '', showTaskCalendarAsEvents: false };
  document.getElementById('appleCalendarModal').classList.add('hidden');
  renderAppleCalendarSummary();
  await persistState();
  // Clear locally right away instead of waiting for the server until the next cron run (max. 15 min.)
  events = []; eventsServer = [];
  renderCalendar();
  renderTasks();
});

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('calsync');
