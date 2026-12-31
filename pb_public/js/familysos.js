/* pinn. – js/familysos.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   SOS (split out of js/family.js in 2.9.9.1, otherwise unchanged): the SOS button and the check for
   running alarms, the server access (emergency cases in the family record, polling), the SOS popup
   ("family-Notfall"), the notice at the top while an SOS runs and the all-clear. All names start with
   sos… or famSos…, the polling state with FAM_SOS_SEC / SOS_POLL_*.

   Loads right before js/family.js: nothing here runs while the file loads, but js/family.js wires the SOS
   popup, the notice and the shortcut at the end of its own file while it loads, so these functions have
   to exist by then. */
/* ---------- SOS button ----------
   On Family → Location (add-on), on Family → Overview (without the add-on) and in the quick window of the shortcut "SOS":
   3 second countdown (tap again to cancel), then the same alarm as from the way-home popup or "Traccar Client" – push to the
   whole family, always. Below the button add-ons may put something of their own (provides "sos.below", e.g. emergency
   numbers from the contacts – since 1.175.0): sosBelowHtml(where) / sosBelowWire(root, where), where = "family" | "shortcut". */
var FAM_SOS_SEC = 3;
var famSosUntil = 0, famSosTimer = null, famSosSending = false;
function famSosLabel() {
  if (famSosSending) return tk('sos.sendingAlarm');
  if (famSosUntil) return tk('sos.countdown', { n: Math.max(1, Math.ceil((famSosUntil - Date.now()) / 1000)) });
  return tk('sos.alertFamilyNow');
}
function famSosPaint() {
  const b = document.getElementById('famSosBtn');
  if (!b) return;
  b.textContent = famSosLabel();
  b.classList.toggle('counting', !!famSosUntil);
  b.disabled = famSosSending;
}
function famSosPress() {
  if (famSosSending) return;
  if (famSosUntil) {
    famSosUntil = 0; clearInterval(famSosTimer); famSosTimer = null;
    hwSosVibrate(60); famSosPaint(); finShowToast(tk('sos.cancelled'));
    return;
  }
  famSosUntil = Date.now() + FAM_SOS_SEC * 1000;
  hwSosVibrate(200);
  famSosPaint();
  clearInterval(famSosTimer);
  famSosTimer = setInterval(() => {
    if (!famSosUntil) return;
    if (Date.now() >= famSosUntil) {
      clearInterval(famSosTimer); famSosTimer = null; famSosUntil = 0;
      famSosSend();
      return;
    }
    famSosPaint();
  }, 200);
}
async function famSosSend() {
  famSosSending = true;
  famSosPaint();
  let failed = '', id = '';
  if (navigator.onLine === false) failed = tk('loc.noConnectionPinnAlarm');
  else {
    const pos = await hwSosBrowserPos();
    try { const r = await postJson('/api/pinn/sos/trigger', pos || {}); id = (r && r.id) || ''; }
    catch (e) { failed = e.message || tk('loc.alarmCouldNotSent'); }
  }
  famSosSending = false;
  famSosPaint();
  if (failed) {
    hwSosVibrate([400, 120, 400]);
    const pol = regionEmergencyCall().police;
    if (confirm(failed + '\n\n' + tk('sos.callPoliceNow', { number: pol }))) location.href = 'tel:' + pol;
    return;
  }
  hwSosVibrate([300, 100, 300]);
  finShowToast(tk('loc.alarmSentFamilyHas'));
  sosStarted = true;
  if (id) sosForceId = id;
  await sosCheck();
}

// The button itself (id famSosBtn: the countdown paints it) and the place below it for add-ons
function sosButtonHtml(where, act) {
  return `<button type="button" id="famSosBtn" class="fam-sos-btn${famSosUntil ? ' counting' : ''}" ${act || 'data-famact="sos"'}>${escapeHtml(famSosLabel())}</button>${sosBelowHtml(where)}`;
}
function sosBelowHtml(where) {
  const parts = typeof paCallAll === 'function' ? paCallAll('sos.below', where).filter(x => typeof x === 'string' && x) : [];
  return parts.length ? `<div class="sos-below" data-sos-below="${famAttr(where)}">${parts.join('')}</div>` : '';
}
function sosBelowWire(root, where) {
  if (!root || typeof paCallAll !== 'function') return;
  const box = root.querySelector('[data-sos-below]');
  if (box) paCallAll('sos.belowWire', box, where);
}
// Family → Overview without the add-on "Location": the SOS button in a card of its own
function famSosCardHtml() {
  if (paHas('family.pane.location') || !sosEnabled()) return '';
  return `<div class="fam-card">
    <div class="fz-h">🆘 ${tk('sos.callForHelp')}</div>
    <p class="text-xs text-ink/55 mb-2">${tk('shortcut.sheet.sosHint')}</p>
    ${sosButtonHtml('family')}
  </div>`;
}

function famOpenMember(memberId) {
  famDetailId = memberById(memberId) ? memberId : null;
  famDetailMode = 'profile';
  famPassFrom = '';
  if (currentView !== 'family') setView('family'); else renderFamily();
  const sc = document.getElementById('famScroll');
  if (sc) sc.scrollTop = 0;
}
// Push message tapped: /?family=<member ID>
function famOpenFromUrl() {
  let id = '';
  try { id = new URLSearchParams(location.search).get('family') || ''; } catch (e) { id = ''; }
  if (!id) return;
  try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) { /* ignore */ }
  if (!isViewAllowed('family')) return;
  famDetailId = null;
  // with the add-on "Location": the person on the map (it waits for the locations itself)
  if (famLocationAllowed() && paHas('location.openMember')) { paCall('location.openMember', id); return; }
  setView('family');
}

/* ==========================================================
   SOS – call for help from "Traccar Client" (or the SOS button on the GPS tracker)
   ----------------------------------------------------------
   - The server (pinn-location.js of the add-on "Location") detects the call for help and sends a push message to all profiles
     of the family (tag "sos-<ID>", link /?sos=<ID>).
   - The app queries /api/pinn/sos: on start, when returning to the app, on an
     SOS push message (the service worker reports it) and otherwise every 30 seconds; with the popup open
     every 5 seconds (current location).
   - Popup: map with a circle for the accuracy, address, time (accuracy in brackets), call
     the person (mobile number from the emergency pass), 110, 112, navigation, copy address,
     all-clear for everyone. "Close" is remembered by the device – if pressed again, it comes back.
   - While an SOS is running, a red notice at the top shows who needs help.
   ========================================================== */
var SOS_POLL_OPEN_MS = 5000;
var SOS_POLL_ACTIVE_MS = 15000;
var SOS_POLL_IDLE_MS = 30000;
var LS_SOS_SEEN = 'pinn.sosSeen';
var sosAlarms = [];
var sosOpenId = '';
var sosForceId = '';
var sosRendered = '';       // "<ID>|<active>" of the built popup
var sosMap = null;
var sosMapFree = false;     // map was moved by hand -> stop following
var sosTimer = null;
var sosLoading = false;
var sosStarted = false;
var sosBusy = false;

function sosEnabled() {
  const u = currentUser();
  return !!(u && u.family) && !isCurrentUserGuest();
}
function sosActiveFor(memberId) {
  return sosAlarms.find(a => a.active && a.memberId === memberId) || null;
}
function sosSeenMap() {
  try { const o = JSON.parse(localStorage.getItem(LS_SOS_SEEN) || '{}'); return (o && typeof o === 'object') ? o : {}; } catch (e) { return {}; }
}
function sosIsSeen(a) { const v = sosSeenMap()[a.id]; return !!v && Number(v) >= Number(a.count || 1); }
function sosMarkSeen(a) {
  if (!a) return;
  const m = sosSeenMap();
  m[a.id] = Number(a.count || 1);
  // only keep entries the server still knows
  const keep = {};
  Object.keys(m).forEach(k => { if (k === a.id || sosAlarms.some(x => x.id === k)) keep[k] = m[k]; });
  try { localStorage.setItem(LS_SOS_SEEN, JSON.stringify(keep)); } catch (e) { /* ignore */ }
}
function sosName(a) { const m = memberById(a.memberId); return m ? memberLabelRaw(m) : (a.name || tk('lists.someone')); }
function sosIsMine(a) { const me = famMyMemberId(); return !!me && a.memberId === me; }
function sosClock(ms) {
  if (!ms) return '';
  const d = new Date(ms);
  const t = tk('cal.timeAt', { time: d.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' }) });
  return d.toDateString() === new Date().toDateString() ? t : d.toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' }) + ', ' + t;
}
function sosCurrent(a) { return a.current || a.pos || null; }
function sosAddress(a) {
  const c = sosCurrent(a);
  if (!c) return '';
  const adr = a.current ? (a.current.address || '') : (a.address || '');
  return adr || (Number(c.lat).toFixed(5) + ', ' + Number(c.lon).toFixed(5));
}

/* ---------- Server ---------- */
async function sosCheck() {
  if (!sosEnabled() || sosLoading) return;
  sosLoading = true;
  let ok = false;
  try {
    const res = await apiFetch('/api/pinn/sos', { cache: 'no-store' });
    if (res.ok) {
      const body = await res.json().catch(() => null);
      if (body && Array.isArray(body.sos)) {
        if (body.now) famSkew = Number(body.now) - Date.now();
        sosAlarms = body.sos;
        // ways home and the shops nearby come with the same query (add-on "Location", since 1.175.0)
        if (typeof paCallAll === 'function') paCallAll('sos.data', body);
        ok = true;
      }
    }
  } catch (e) { /* offline: next attempt */ }
  sosLoading = false;
  if (ok) {
    sosApply();
    if (typeof paCallAll === 'function') paCallAll('sos.applied');
    try { if (currentView === 'overview') renderFamilyTile(); ofsRefreshSheet(); } catch (e) { /* ignore */ }
  }
  sosSchedule();
}
function sosSchedule() {
  clearTimeout(sosTimer);
  if (!sosEnabled()) return;
  // add-ons may ask for a faster query: "open" (their popup is open, e.g. the way home) or "active" (something is running)
  const want = typeof paCallAll === 'function' ? paCallAll('sos.poll') : [];
  let ms = (sosOpenId || want.includes('open')) ? SOS_POLL_OPEN_MS : ((sosAlarms.some(a => a.active) || want.includes('active')) ? SOS_POLL_ACTIVE_MS : SOS_POLL_IDLE_MS);
  // Saving energy: without an open/active alarm only every 2 minutes in sleep mode - a new call for help arrives by push anyway
  if (ms === SOS_POLL_IDLE_MS && window.pinnIdle && window.pinnIdle()) ms = 2 * 60 * 1000;
  sosTimer = setTimeout(() => {
    if (document.visibilityState === 'visible') sosCheck();
    else sosSchedule();
  }, ms);
}
function sosApply() {
  sosRenderBanner();
  if (currentView === 'family') famRefreshLive();
  if (sosOpenId) {
    const a = sosAlarms.find(x => x.id === sosOpenId);
    if (a) sosRender(a); else sosClose(false);
    return;
  }
  let a = sosForceId ? sosAlarms.find(x => x.id === sosForceId) : null;
  sosForceId = '';
  if (!a) a = sosAlarms.filter(x => x.active && !sosIsSeen(x)).sort((x, y) => Number(y.last || y.time) - Number(x.last || x.time))[0] || null;
  if (a) sosOpen(a.id);
}

/* ---------- Popup ---------- */
function sosOpen(id) {
  const a = sosAlarms.find(x => x.id === id);
  if (!a) { sosForceId = id; sosCheck(); return; }
  sosOpenId = id;
  sosRendered = '';
  sosMapFree = false;
  document.getElementById('sosOverlay').classList.remove('hidden');
  sosRender(a);
  sosRenderBanner();
  if (a.active && !sosIsMine(a)) { try { if (navigator.vibrate) navigator.vibrate([500, 150, 500, 150, 900]); } catch (e) { /* ignore */ } }
  sosSchedule();
}
function sosClose(markSeen) {
  const a = sosAlarms.find(x => x.id === sosOpenId);
  if (markSeen !== false && a) sosMarkSeen(a);
  sosOpenId = '';
  sosRendered = '';
  if (sosMap) { sosMap.destroy(); sosMap = null; }
  document.getElementById('sosOverlay').classList.add('hidden');
  document.getElementById('sosCard').innerHTML = '';
  sosRenderBanner();
  sosSchedule();
}
function sosRender(a) {
  const card = document.getElementById('sosCard');
  const key = a.id + '|' + (a.active ? '1' : '0');
  if (sosRendered !== key) {
    if (sosMap) { sosMap.destroy(); sosMap = null; }
    card.innerHTML = sosSkeleton(a);
    card.classList.toggle('ok', !a.active);
    sosRendered = key;
    requestAnimationFrame(() => sosAttachMap(a));
  }
  sosUpdate(a);
}
function sosSkeleton(a) {
  const m = memberById(a.memberId);
  const name = sosName(a);
  const mine = sosIsMine(a);
  const pass = famPass(a.memberId) || {};
  const phone = String(pass.phone || '').trim();
  let kicker, title;
  if (!a.active) { kicker = tk('sos.allClear'); title = mine ? tk('sos.callHelpHasEnded') : name + (' ' + tk('sos.safe')); }
  else if (mine) { kicker = tk('sos.sent'); title = tk('sos.callHelpActive'); }
  else { kicker = tk('sos.sosCallHelp'); title = name + (' ' + tk('sos.needsHelp')); }
  const ava = m ? `<span class="fam-ava" style="--fam:#fff">${famAvatarInner(m)}</span>` : `<span class="fam-ava" style="--fam:#fff"><span class="fam-ava-in">🆘</span></span>`;
  const emCalls = sosEmergencyCalls(tk('emergency.police'));
  const nCalls = emCalls.length + (!mine && phone ? 1 : 0);
  const calls = !a.active ? '' : `<div class="sos-calls${({ 1: ' one', 2: ' two', 4: ' four' })[nCalls] || ''}">
      ${!mine && phone ? `<a class="sos-call person" href="${famAttr(famTel(phone))}"><span class="ic">📞</span><b>${escapeHtml(name)}</b><span>${escapeHtml(phone)}</span></a>` : ''}
      ${emCalls.join('')}
    </div>
    ${!mine && !phone ? `<p class="text-[11px] text-ink/50 -mt-1">${tk('sos.noPhoneFor', { name: escapeHtml(name) })}${famCanEdit() ? (' ' + tk('sos.enterUnderFamilyEdit')) : ''}.</p>` : ''}`;
  const canPass = !!m && isViewAllowed('family');
  return `
    <div class="sos-head">
      ${ava}
      <div class="min-w-0">
        <div class="sos-kicker">${kicker}</div>
        <div class="sos-title">${escapeHtml(title)}</div>
        <div class="sos-sub" id="sosSub"></div>
      </div>
    </div>
    <div class="sos-body">
      <div class="sos-loc" id="sosLoc"></div>
      <div class="sos-map-slot"><div id="sosMapHost" class="fam-map-host"></div><div class="sos-map-cap" id="sosMapCap"></div></div>
      ${calls}
      <div class="flex flex-wrap gap-2">
        <a id="sosNav" class="fz-mini-btn" href="#" target="_blank" rel="noopener">${tk('family.navigation')}</a>
        <button type="button" class="fz-mini-btn" data-sosact="copy">${tk('sos.copyAddress')}</button>
        ${canPass ? `<button type="button" class="fz-mini-btn" data-sosact="pass">${tk('family.emergencyCard')}</button>` : ''}
      </div>
    </div>
    <div class="sos-foot">
      ${a.active && !isCurrentUserGuest() ? `<button type="button" class="sos-btn-ok" data-sosact="end">${mine ? tk('sos.imFine') : tk('sos.giveAllClear')}</button>` : ''}
      <button type="button" class="sos-btn-close" data-sosact="close">${tk('common.close')}</button>
    </div>`;
}
// Refresh text, map and navigation with the newest location (without rebuilding the map)
function sosUpdate(a) {
  const c = sosCurrent(a);
  const sub = document.getElementById('sosSub');
  if (sub) {
    const parts = [];
    if (!a.active && a.end) parts.push(a.end.who ? tk('sos.allClearByAt', { name: a.end.who, time: sosClock(a.end.time) }) : tk('sos.allClearAt', { time: sosClock(a.end.time) }));
    else parts.push((tk('sos.triggered') + ' ') + sosClock(a.time) + ' · ' + famAgo(a.time));
    if (Number(a.count) > 1 && a.active) parts.push(tk('sos.pressedN', { n: a.count }));
    if (sosIsMine(a) && a.active) parts.push(tk('sos.familySeesLocation'));
    sub.textContent = parts.join(' · ');
  }
  const loc = document.getElementById('sosLoc');
  if (loc) {
    if (!c) {
      loc.innerHTML = `<div class="sos-addr">${tk('sos.locationStillUnknown')}</div><div class="sos-when">${tk('sos.noPositionHasArrived')}</div>`;
    } else {
      const live = a.active && famNow() - Number(c.time || 0) < 2 * 60 * 1000;
      const acc = c.accuracy ? `(± ${escapeHtml(String(c.accuracy))} m)` : tk('sos.accuracyUnknown');
      const extra = [live ? ('<span class="sos-live">' + tk('family.live') + '</span>') : (a.active ? escapeHtml(famAgo(c.time)) : ''), c.battery != null ? '🔋 ' + escapeHtml(String(c.battery)) + ' %' : '', c.speed ? '🏃 ' + escapeHtml(PINN_REGION.fmtSpeed(c.speed)) : ''].filter(Boolean).join(' · ');
      loc.innerHTML = `<div class="sos-addr">📍 ${escapeHtml(sosAddress(a))}</div>
        <div class="sos-when">🕒 ${escapeHtml(sosClock(c.time))} <span class="acc">${acc}</span>${extra ? ' · ' + extra : ''}</div>
        ${a.current && a.pos && a.address && a.address !== a.current.address ? `<div class="sos-when">${tk('sos.trigger', { address: escapeHtml(a.address) })}</div>` : ''}`;
    }
  }
  const cap = document.getElementById('sosMapCap');
  if (cap) cap.textContent = c ? (c.accuracy ? tk('sos.radiusAccuracy', { m: c.accuracy }) : tk('sos.accuracyUnknown2')) : '';
  const nav = document.getElementById('sosNav');
  if (nav) {
    if (c) {
      const q = encodeURIComponent(sosName(a));
      nav.href = isAppleMobile() ? `https://maps.apple.com/?ll=${c.lat},${c.lon}&q=${q}` : `geo:${c.lat},${c.lon}?q=${c.lat},${c.lon}(${q})`;
      nav.classList.remove('hidden');
    } else nav.classList.add('hidden');
  }
  sosDrawMap(a);
}
function sosAttachMap(a) {
  const host = document.getElementById('sosMapHost');
  if (!host || sosMap) return;
  sosMap = famCreateMap(host, { onUserMove: () => { sosMapFree = true; } });
  sosMapFree = false;
  const c = sosCurrent(a);
  if (c) sosMap.setView(Number(c.lat), Number(c.lon), sosZoomFor(c.accuracy));
  else { const h = famHomePoint(); if (h) sosMap.setView(Number(h.lat), Number(h.lon), 13); else sosMap.setView(51.1657, 10.4515, 6); }
  sosDrawMap(a);
}
function sosZoomFor(exact) {
  const g = Number(exact) || 0;
  return g > 1500 ? 13 : g > 600 ? 14 : g > 200 ? 15 : g > 60 ? 16 : 17;
}
function sosDrawMap(a) {
  if (!sosMap) return;
  const c = sosCurrent(a);
  if (!c) { sosMap.setMarkers([]); sosMap.setCircles([]); sosMap.setLine([]); return; }
  const m = memberById(a.memberId);
  const color = a.active ? '#D63B32' : '#2F7D4F';
  const marks = [];
  const moved = a.current && a.pos && famDistM(a.pos.lat, a.pos.lon, a.current.lat, a.current.lon) > 25;
  if (moved) marks.push({ lat: Number(a.pos.lat), lon: Number(a.pos.lon), html: '<div class="fm-place">🆘</div>', cls: 'is-place' });
  marks.push({
    id: 'sos', lat: Number(c.lat), lon: Number(c.lon),
    html: `<div class="fm-mk${a.active ? ' live sos' : ''}" style="--fam:${famAttr(famColor(m))}">
        <div class="fm-mk-ava">${m ? famAvatarInner(m) : '<span class="fam-ava-in">🆘</span>'}</div>
        <div class="fm-mk-lbl">${a.active ? '🆘 ' : ''}${escapeHtml(sosName(a))}</div>
      </div>`,
  });
  sosMap.setMarkers(marks);
  sosMap.setCircles(c.accuracy ? [{ lat: Number(c.lat), lon: Number(c.lon), r: Math.max(5, Number(c.accuracy)), color: color }] : []);
  sosMap.setLine(moved ? [[Number(a.pos.lat), Number(a.pos.lon)], [Number(c.lat), Number(c.lon)]] : []);
  if (!sosMapFree) sosMap.setView(Number(c.lat), Number(c.lon), Math.max(sosMap.zoom(), Math.min(sosZoomFor(c.accuracy), 16)));
}
function famDistM(lat1, lon1, lat2, lon2) {
  const R = 6371000, r = Math.PI / 180;
  const dLat = (lat2 - lat1) * r, dLon = (lon2 - lon1) * r;
  const x = Math.sin(dLat / 2) ** 2 + Math.cos(lat1 * r) * Math.cos(lat2 * r) * Math.sin(dLon / 2) ** 2;
  return 2 * R * Math.atan2(Math.sqrt(x), Math.sqrt(1 - x));
}

/* ---------- Notice at the top while an SOS is running ---------- */
function sosRenderBanner() {
  const b = document.getElementById('sosBanner');
  if (!b) return;
  const active = sosEnabled() ? sosAlarms.filter(a => a.active) : [];
  if (!active.length || sosOpenId) { b.classList.add('hidden'); return; }
  const names = active.map(a => sosIsMine(a) ? tk('sos.callHelp') : sosName(a));
  b.textContent = tk('sos.activeBanner', { names: names.join(', ') });
  b.dataset.id = active.sort((x, y) => Number(y.last || y.time) - Number(x.last || x.time))[0].id;
  b.classList.remove('hidden');
}

/* ---------- All-clear ---------- */
async function sosEnd(btn) {
  const a = sosAlarms.find(x => x.id === sosOpenId);
  if (!a || sosBusy) return;
  const mine = sosIsMine(a);
  if (!confirm(mine ? tk('sos.giveAllClearFamily') : `${tk('sos.giveAllClearEveryone', { sosName: sosName(a) })}`)) return;
  sosBusy = true;
  if (btn) btn.disabled = true;
  try {
    await postJson('/api/pinn/sos/end', { id: a.id });
    finShowToast(tk('sos.allClearSent'));
    a.active = false;
    a.end = { time: famNow(), who: (currentMember() && memberLabelRaw(currentMember())) || '' };
    sosMarkSeen(a);
    sosRender(a);
    sosRenderBanner();
    sosCheck();
  } catch (e) {
    finShowToast(e.message || tk('sos.allClearNotPossible'), true);
    if (btn) btn.disabled = false;
  } finally {
    sosBusy = false;
  }
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('familysos');
