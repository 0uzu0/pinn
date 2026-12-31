/* pinn. – js/family.js
   Part of the pinn. web app (pb_public/index.html). Loaded as a classic <script>, no build step:
   all top-level functions and variables share one global scope with the inline script in
   index.html and the other files in js/. Load order matters – see index.html.
   Loaded right after the inline script and before js/notices.js and js/outlook.js
   (outlook.js stays last and starts the app with bootApp()).

   Contents (moved unchanged from index.html in 1.42.0, only the comments were translated):
   - Family tabs and profile per person
   - School & daycare and Pets are add-ons since 1.173.0 (addons/school, addons/pets): their tabs, cards and
     tiles come in through pinnAddon.call('school.…' / 'pets.…') and the provider 'family.pane.<tab>'
   - Weather view & holiday weather – 14-day view, packing lists with destination (wx…, trip…)
   - Wiring of the "Family" page (wireFamily)
   Split out in 2.9.9.1 (all loaded right before this file, unchanged):
   - js/familymap.js: location, sharing the own position, places, devices and the map drawn by pinn. itself
     from OpenStreetMap tiles via the own server
   - js/familysos.js: SOS – call for help from "Traccar Client", popup, notice at the top, all-clear
   - js/emergencycard.js: emergency passes – viewing, editing, contacts, clearing
   86 functions and 21 top-level let/const/var declarations. index.html only calls these functions later (when the user acts or from bootApp), never while
   it is still loading – that is why this file may come after the inline script. */

/* ==========================================================
   Family: emergency passes & location (menu "Family")
   ----------------------------------------------------------
   - At the top all family members (picture + name) as buttons. Tapping opens the emergency pass.
     Emergency passes are kept small in the family data (emergencyPasses: { <member ID>: {...} }) and
     can therefore be read and changed offline.
       { birth, blood, height, weight, allergies, conditions, meds: [{ name, dose }], vaccinations,
         organDonor, livingWill, insurance, insuranceNo, doctor, doctorPhone, contacts: [{ name,
         relation, phone }], notes, species, chip, vet, vetPhone, updated, updatedBy }
   - Location (map, devices, places, sharing, way home, "Where are you?") is the add-on "Location" (addons/location, since
     1.175.0). The core asks it only through its services (provides "location.*", js/extensions.js); without it the tab
     "Location" is hidden and the location parts of the profiles, the passes and the family tile stay empty.
   - SOS stays part of the core (safety): the SOS button (also without the add-on, then with the location of the browser),
     the SOS popup with the map and the place below the SOS button for add-ons ("sos.below", e.g. emergency numbers).
   - pinn. draws the map itself (famCreateMap, OpenStreetMap tiles via the own server, pb_hooks/map.pb.js) – no third-party
     program code is loaded. Used by the SOS popup, the add-on "Location" and the chat.
   ========================================================== */
var FAM_BLOOD = ['', '0+', '0−', 'A+', 'A−', 'B+', 'B−', 'AB+', 'AB−'];
var famDetailId = null;
var famSkew = 0;               // Clock difference server - device
var famModalState = null;
var famPickMap = null;

/* ---------- Helpers ---------- */
function famPasses() { return (emergencyPasses && typeof emergencyPasses === 'object') ? emergencyPasses : {}; }
function famPass(id) { const p = famPasses()[id]; return (p && typeof p === 'object') ? p : null; }
function famIsPet(m) { try { return lsIsPet(m); } catch (e) { return false; } }
function famCanEdit() { return !isCurrentUserGuest() && !childLockActive(); }
// AI (Gemini) switched on? Used by the add-ons "School & daycare" (photo of a timetable / letter) and Health (photo of a pack)
function skAiOn() { return !!(typeof recipeAiStatus !== 'undefined' && recipeAiStatus && recipeAiStatus.active); }
// Location (add-on "location", since 1.175.0): only with the add-on and not for guest accounts
function famLocationAllowed() { return !isCurrentUserGuest() && typeof paHas === 'function' && paHas('location.devices'); }
function famNow() { return Date.now() + famSkew; }
function famMyMemberId() { const m = currentMember(); return m ? m.id : ''; }
function famColor(m) { return (m && m.color && m.color !== 'transparent') ? m.color : '#00374A'; }
function famAgo(ms) {
  if (!ms) return '';
  const d = Math.max(0, famNow() - ms);
  if (d < 60 * 1000) return tk('devices.justNow');
  if (d < 60 * 60 * 1000) return tk('devices.minutesAgo', { n: Math.round(d / 60000) });
  if (d < 24 * 60 * 60 * 1000) return tk('family.hoursAgo', { n: Math.round(d / 3600000) });
  const dt = new Date(ms);
  return dt.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short' }) + ', ' + dt.toLocaleTimeString(sysLocale(), { hour: '2-digit', minute: '2-digit' });
}
function famAge(birth) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(birth || ''));
  if (!m) return null;
  const now = new Date();
  let a = now.getFullYear() - Number(m[1]);
  if (now.getMonth() + 1 < Number(m[2]) || (now.getMonth() + 1 === Number(m[2]) && now.getDate() < Number(m[3]))) a--;
  return a >= 0 && a < 130 ? a : null;
}
function famFmtDate(iso) {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(iso || ''));
  return m ? `${m[3]}.${m[2]}.${m[1]}` : '';
}
function famTel(phone) { return 'tel:' + String(phone || '').replace(/[^\d+*#]/g, ''); }
function famAttr(s) { return escapeHtml(s).replace(/"/g, '&quot;'); }
function famAvatarInner(m) {
  if (m && m.photo) return `<span class="fam-ava-in"><img src="${famAttr(m.photo)}" alt="" /></span>`;
  if (m && m.avatar) return `<span class="fam-ava-in">${escapeHtml(m.avatar)}</span>`;
  const initial = ((m && m.name) || '?').trim().charAt(0).toUpperCase() || '?';
  return `<span class="fam-ava-in ini" style="background:${famAttr(famColor(m))}">${escapeHtml(initial)}</span>`;
}
function famCopy(text) {
  const done = () => finShowToast(tk('family.copied'));
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) { navigator.clipboard.writeText(text).then(done, () => famCopyFallback(text, done)); return; }
  } catch (e) { /* continue */ }
  famCopyFallback(text, done);
}
function famCopyFallback(text, done) {
  const ta = document.createElement('textarea');
  ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
  document.body.appendChild(ta); ta.select();
  try { document.execCommand('copy'); done(); } catch (e) { finShowToast(tk('family.copyingNotPossible'), true); }
  ta.remove();
}

/* ---------- Start & wiring ---------- */
function sosStart() {
  let id = '';
  try { id = new URLSearchParams(location.search).get('sos') || ''; } catch (e) { id = ''; }
  if (id) {
    sosForceId = id;
    try {
      const q = new URLSearchParams(location.search);
      q.delete('sos');
      const rest = q.toString();
      history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash);
    } catch (e) { /* ignore */ }
  }
  if (!sosEnabled()) return;
  sosStarted = true;
  sosCheck();
}
(function wireSos() {
  const overlay = document.getElementById('sosOverlay');
  const card = document.getElementById('sosCard');
  if (!overlay || !card) return;
  card.addEventListener('click', (e) => {
    const b = e.target.closest('[data-sosact]');
    if (!b) return;
    const a = sosAlarms.find(x => x.id === sosOpenId);
    switch (b.dataset.sosact) {
      case 'close': sosClose(true); break;
      case 'end': sosEnd(b); break;
      case 'copy': {
        if (!a) break;
        const c = sosCurrent(a);
        if (!c) break;
        famCopy(sosAddress(a) + ' (' + Number(c.lat).toFixed(5) + ', ' + Number(c.lon).toFixed(5) + (c.accuracy ? ', ± ' + PINN_REGION.fmtSmall(c.accuracy) : '') + ')');
        break;
      }
      case 'pass': {
        if (!a) break;
        const mid = a.memberId;
        sosClose(true);
        famOpenPass(mid);
        break;
      }
    }
  });
  document.getElementById('sosBanner').addEventListener('click', (e) => {
    const id = e.currentTarget.dataset.id;
    if (id) sosOpen(id);
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && sosOpenId) sosClose(true); });
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'visible' && sosStarted) sosCheck();
  });
  window.addEventListener('online', () => { if (sosStarted) sosCheck(); });
  // Service worker: SOS push arrived or notification tapped (app was already open)
  try {
    if (navigator.serviceWorker) navigator.serviceWorker.addEventListener('message', (ev) => {
      const d = ev.data || {};
      if (d.type !== 'pinn-sos' && d.type !== 'pinn-open') return;
      let id = '';
      try { id = new URL(d.url || '/', location.origin).searchParams.get('sos') || ''; } catch (e) { id = ''; }
      if (d.type === 'pinn-open' && !id) return;
      if (!sosEnabled()) return;
      sosStarted = true;
      if (id && d.type === 'pinn-open') sosForceId = id;
      sosCheck();
    });
  } catch (e) { /* ignore */ }
})();

/* ==========================================================
   Family: tabs (Overview · School & daycare · Location · Emergency) and profile per person
   ----------------------------------------------------------
   - Tapping a person opens their profile (location, school & daycare, emergency pass as a tile).
     The emergency pass itself opens directly from the SOS popup, the "Emergency" tab and the map.
   - Locations are only polled continuously on "Overview", "Location" and in the profile.
   ========================================================== */
var famTab = 'overview';      // 'overview' | 'school' | 'pets' | 'location' | 'health' (until 2.0.2 'schule', 'tiere', 'ortung', 'gesundheit'; until 1.148 'notfall')
var famDetailMode = 'profile';   // 'profile' | 'pass'
var famPassFrom = '';           // 'profile' = back to the profile, otherwise to the list
function famPollWanted() { return !!famDetailId || famTab === 'overview' || famTab === 'location' || (famTab === 'pets' && paCall('pets.wantsPolling') === true); }
// Tab of an add-on (since 1.173.0): 'school', 'pets' and 'location' (since 1.175.0) only while their add-on is switched on
// (the providers "family.pane.<tab>" – js/extensions.js also finds them under the former tab names of add-ons not adapted to 2.0.2)
// (the location also not for guest accounts)
function famAddonTab(tab) {
  tab = PINN_VOCAB.value('famTab', String(tab || ''));
  if (tab === 'location') return famLocationAllowed() && paHas('family.pane.location');
  return (tab === 'school' || tab === 'pets') && paHas('family.pane.' + tab);
}
// Health is an add-on since 1.178.0: the tab "gesundheit" stays (it holds the emergency passes), its content comes from the add-on
function famHealthOn() { return paHas('family.pane.health'); }
// Tab "Emergency" without the add-on "Health": emergency numbers, every person with their emergency pass, the pets' emergency passes
function famEmergencyPaneHtml() {
  const n = regionEmergencyCall();
  const calls = [`<a class="fz-act-btn fam-sos" href="tel:${escapeHtml(n.rescue)}"><span class="fz-ti">🚑</span>${tk('family.call2', { number: escapeHtml(n.rescue) })}</a>`];
  if (n.police && n.police !== n.rescue) calls.push(`<a class="fz-act-btn" href="tel:${escapeHtml(n.police)}"><span class="fz-ti">🚓</span>${tk('family.call3', { number: escapeHtml(n.police) })}</a>`);
  const rows = members.filter(m => !famIsPet(m)).map(m => {
    const filled = famPassFilled(famPass(m.id));
    return `<button type="button" class="fam-pass-row" data-fampass="${famAttr(m.id)}" style="--fam:${famAttr(famColor(m))}">
      <span class="fam-ava sm">${famAvatarInner(m)}</span>
      <span class="min-w-0 flex-1 text-left">
        <span class="block text-sm font-medium truncate">${escapeHtml(memberLabel(m))}</span>
        <span class="block text-[11px] ${filled ? 'text-ink/55' : 'text-mustard'} truncate">${escapeHtml(tk(filled ? 'family.emergencyCard2' : 'family.noEmergencyCardYet'))}</span>
      </span>
      <span class="text-ink/30 text-lg leading-none">›</span>
    </button>`;
  }).join('');
  return `
    <div class="fam-card">
      <div class="fz-h">${tk('family.emergency2')}</div>
      <div class="flex gap-2">${calls.join('')}</div>
    </div>
    ${rows ? `<div class="fam-card"><div class="fz-h">${tk('family.emergencyCards2')}</div><div class="flex flex-col">${rows}</div></div>` : ''}
    ${paCall('pets.emergencyHtml') || ''}
    <p class="text-[11px] text-ink/40 text-center">${tk('family.emergencyCardsAvailableOffline')}</p>`;
}
function famSetTab(tab) {
  tab = PINN_VOCAB.value('famTab', String(tab || '')); // former names of the tabs (links, notes, add-ons not adapted to 2.0.2; until 1.148 'notfall')
  if (tab === 'uebersicht') tab = 'overview'; // name of the tab until 2.0.0 (add-ons not adapted yet)
  famTab = ['overview', 'health'].includes(tab) || famAddonTab(tab) ? tab : 'overview';
  famDetailId = null;
  paCall('health.reset');
  paCall('pets.reset');
  if (famTab === 'location') paCall('location.resetView');
  renderFamily();
  if (famPollWanted()) famStartPolling(); else famStopPolling();
  const sc = document.getElementById('famScroll');
  if (sc) sc.scrollTop = 0;
}
function famOpenPass(memberId) {
  famDetailId = memberById(memberId) ? memberId : null;
  famDetailMode = 'pass';
  famPassFrom = '';
  if (currentView !== 'family') setView('family'); else renderFamily();
  const sc = document.getElementById('famScroll');
  if (sc) sc.scrollTop = 0;
}
function famPassFilled(p) {
  return !!p && Object.keys(p).some(k => !['updated', 'updatedBy'].includes(k) && (Array.isArray(p[k]) ? p[k].some(x => x && Object.values(x).some(Boolean)) : String(p[k] || '').trim()));
}

function famHomeHtml() {
  const grid = members.length
    ? `<div id="famGrid" class="fam-grid"></div>`
    : `<div class="fam-card text-center py-6"><div class="text-4xl mb-2">${PINN_I18N.famIcon()}</div><div class="font-head text-lg mb-1">${tk('family.noFamilyMembersYet')}</div><p class="text-sm text-ink/50">${tk('family.adminCreatesMembersUnder')}</p></div>`;
  return `${grid}
    ${(typeof mlsSubLocked === 'function' && mlsSubLocked('family', 'school', true)) || !paHas('school.todayCard') ? '' : (paCall('school.todayCard') || '')}
    ${famQuickCardsHtml()}
    ${famSosCardHtml()}
    ${members.length ? ('<p class="text-[11px] text-ink/40 text-center">' + tk('family.tapPersonOpenTheir') + '</p>') : ''}`;
}
function famQuickCardsHtml() {
  const people = members.filter(m => !famIsPet(m));
  const cards = [];
  const health = famHealthOn();
  cards.push(`<button type="button" class="fam-quick" data-famtabgo="health">
      <span class="fam-quick-ic">🩺</span>
      <span class="fam-quick-t">${tk(health ? 'gh.title' : 'family.emergency')}</span>
      <span class="fam-quick-s">${tk(health ? 'gh.quickSub' : 'family.emergencyQuickSub')}</span>
    </button>`);
  if (famAddonTab('location')) cards.push(paCall('location.quickCard') || '');
  if (paHas('school.profiles') && !(paCall('school.profiles') || []).length && people.length) {
    cards.push(`<button type="button" class="fam-quick" data-famtabgo="school">
      <span class="fam-quick-ic">🎒</span>
      <span class="fam-quick-t">${tk('family.schoolDaycare')}</span>
      <span class="fam-quick-s">${tk('family.timetableParentLettersClosure')}</span>
    </button>`);
  }
  if (paHas('pets.quickCard')) cards.push(paCall('pets.quickCard') || '');
  return `<div class="fam-quick-grid">${cards.join('')}</div>`;
}
function famProfileHtml(m) {
  const p = famPass(m.id) || {};
  const pet = famIsPet(m);
  const age = famAge(p.birth);
  const color = famColor(m);
  const sp = paCall('school.profile', m.id) || null;
  const sub = [m.role && memberLabel(m) !== m.role ? m.role : '', age != null ? tk('family.ageYears', { n: age }) : '', pet && p.species ? p.species : ''].filter(Boolean).join(' · ');
  const btns = [
    p.phone ? `<a class="fz-act-btn" href="${famAttr(famTel(p.phone))}"><span class="fz-ti">📞</span>${tk('family.callBtn')}</a>` : '',
    `<button type="button" class="fz-act-btn" data-famact="pass"><span class="fz-ti">🩺</span>${tk('family.emergencyCard2')}</button>`,
    sp ? `<button type="button" class="fz-act-btn" data-sk="open" data-id="${famAttr(m.id)}"><span class="fz-ti">${paCall('school.icon', sp) || '🎒'}</span>${paCall('school.typeLabel', sp) || ''}</button>` : '',
    famLocationAllowed() ? (paCall('location.profileButton', m) || '') : '',
  ].filter(Boolean).join('');
  const school = sp ? (paCall('school.memberCard', m, sp) || '')
    : (!pet && famCanEdit() && paHas('school.profile') ? `<div class="fam-card flex items-center gap-3">
        <span class="text-3xl leading-none">🎒</span>
        <div class="min-w-0 flex-1"><div class="text-sm font-medium">${tk('family.schoolDaycare2')}</div><div class="text-[11px] text-ink/50">${tk('family.timetableHomeworkParentLetters')}</div></div>
        <button type="button" class="fz-mini-btn" data-sk="addkid" data-id="${famAttr(m.id)}">${tk('family.setUp')}</button>
      </div>` : '');
  return `
    <button type="button" class="self-start text-sm text-ink/55 hover:text-pine -mb-1" data-famact="back">${tk('family.family')}</button>
    <div class="fz-hero" style="--fz:${famAttr(color)}">
      ${bwBand(bwKey('person', m.id), '<div class="fam-band"></div>')}
      <div class="fam-hero-ava"><span class="fam-ava big" style="--fam:${famAttr(color)}">${famAvatarInner(m)}<span id="famDetailPing" class="fam-ping${famMemberLive(m.id) ? '' : ' hidden'}"></span></span></div>
      <div class="fam-hero-body">
        <div class="flex items-center gap-2 flex-wrap">
          <div class="font-head text-xl">${escapeHtml(memberLabel(m))}</div>
          ${!pet && p.blood ? `<span class="fam-blood">🩸 ${escapeHtml(p.blood)}</span>` : ''}
        </div>
        ${sub ? `<div class="text-xs text-ink/50 mt-0.5">${escapeHtml(sub)}</div>` : ''}
        <div class="flex gap-2 mt-3">${btns}</div>
      </div>
    </div>
    <div id="famDetailLoc">${famDetailLocHtml(m)}</div>
    ${typeof mlsSubLocked === 'function' && mlsSubLocked('family', 'school', true) ? '' : school}
    ${typeof mlsSubLocked === 'function' && mlsSubLocked('family', 'health', true) ? famPassLockedHtml() : famPassSummaryHtml(m)}`;
}
// Health locked (js/menulock.js, since 1.168.0): only a row that leads to the lock card of the emergency pass
function famPassLockedHtml() {
  return `<button type="button" class="fz-card w-full text-left flex items-center gap-3" data-famact="pass">
      <span class="text-xl">🔒</span>
      <span class="min-w-0 flex-1"><span class="block text-sm font-medium">${tk('family.emergencyCard')}</span><span class="block text-[11px] text-ink/50">${tk('mlock.subTitle', { area: tk('gh.title') })}</span></span>
    </button>`;
}
function famPassSummaryHtml(m) {
  const p = famPass(m.id) || {};
  const pet = famIsPet(m);
  const head = `<div class="flex items-center justify-between gap-2 mb-1"><div class="fz-h" style="margin-bottom:0">${tk('family.emergencyCard')}</div><button type="button" class="fz-mini-btn" data-famact="pass">${tk('shop.open')}</button></div>`;
  if (!famPassFilled(p)) {
    return `<div class="fam-card">${head}<p class="text-sm text-ink/50">${pet ? tk('family.chipNumberVetMedication') : tk('family.bloodTypeAllergiesMedication')}</p></div>`;
  }
  const contacts = (Array.isArray(p.contacts) ? p.contacts : []).filter(x => x && (x.name || x.phone)).map(x => x.name || x.phone);
  const meds = (Array.isArray(p.meds) ? p.meds : []).filter(x => x && x.name).map(x => x.name);
  return `<div class="fam-card">${head}
    ${famRow(tk('family.bloodType'), pet ? '' : p.blood)}
    ${famRow(pet ? tk('family.allergiesIntolerances') : tk('family.allergies'), p.allergies)}
    ${famRow(tk('lists.t.i.medication'), meds.join(', '))}
    ${famRow(tk('lists.t.i.emergencyContacts'), contacts.join(', '))}
  </div>`;
}

/* ==========================================================
   Weather view (tap on the weather tile) & holiday weather
   ----------------------------------------------------------
   - Up to 30 days for home from the 30-day forecast (QWeather via the own server,
     pb_hooks/pinn-residence.js). From day 8 marked as "trend". Tapping a day expands
     details: feels like, wind & gusts, UV, sunshine hours, amount of rain, sunrise/sunset,
     hourly course (only loaded when expanded) and a tip on what to wear.
   - Air quality (AQI with PM2.5/PM10) and the official weather warnings of the weather
     service are shown as their own cards above the forecast.
   - Further cities: the family can save places (Settings → Home → Weather) and switch
     between them in the tabs; the weather of a city is loaded with its coordinates.
   - Holiday: packing lists with destination and period (l.trip = { place: { title, addition, lat, lon, country },
     from, to }). Up to 30 days ahead a forecast. Plus packing tips matching the weather.
   - Cached on the device (3 h), so that the tile, packing list and weekly preview do not
     ask again every time.
   ========================================================== */
var WX_DESC = {
  0: tk('wx.clear'), 1: tk('wx.mostlySunny'), 2: tk('wx.partlyCloudy'), 3: tk('wx.overcast'), 45: tk('wx.fog'), 48: tk('wx.freezingFog'),
  51: tk('wx.lightDrizzle'), 53: tk('wx.drizzle'), 55: tk('wx.heavyDrizzle'), 56: tk('wx.freezingDrizzle'), 57: tk('wx.freezingDrizzle'),
  61: tk('wx.lightRain'), 63: tk('wx.rain'), 65: tk('wx.heavyRain'), 66: tk('wx.freezingRain'), 67: tk('wx.freezingRain'),
  71: tk('wx.lightSnow'), 73: tk('wx.snow'), 75: tk('wx.heavySnow'), 77: tk('wx.snowGrains'),
  80: tk('wx.rainShowers'), 81: tk('wx.rainShowers'), 82: tk('wx.violentRainShowers'), 85: tk('wx.snowShowers'), 86: tk('wx.snowShowers'),
  95: tk('wx.thunderstorm'), 96: tk('wx.thunderstormHail'), 99: tk('wx.thunderstormHail'),
};
var LS_TRIP_WX = 'pinn.tripWeather';
var TRIP_FORMER_SOURCE = { prognose: 'forecast', klima: 'climate' };
var TRIP_WX_TTL = 3 * 60 * 60 * 1000;
var wxState = { place: 'home', sel: '' };
var wxHours = {};          // 'place|date' -> { stunden, ts, err }
var tripWxMem = null;      // { sig: { ts, data } }
var tripWxLoading = {};
var wxCityLoading = {};    // place id -> promise

/* Further cities: the tabs of the weather view (home + the saved cities + the holidays).
   A city is addressed as 'city:<id>', a holiday by its list id. */
function wxCityId(place) { return String(place || '').indexOf('city:') === 0 ? String(place).slice(5) : ''; }
function wxCityById(id) {
  const list = (typeof wxPlaces !== 'undefined' && Array.isArray(wxPlaces)) ? wxPlaces : [];
  return list.find(p => String(p.id) === String(id)) || null;
}
function wxCityDaily(id) {
  return (typeof wxCityWeather !== 'undefined' && wxCityWeather[id]) ? wxCityWeather[id] : null;
}
// Who the data is from (the attribution of the weather service has to be shown)
function dailyAttribution() {
  const d = weatherDaily ? wxNormalizeDaily(weatherDaily) : null;
  return (d && d.attribution) ? d.attribution : 'QWeather';
}
// Air quality: the server may deliver the QWeather structure (indexes[]/pollutants[]) or a
// flat object (aqi, pm25, pm10 …). Everything is read defensively.
function wxAqiNorm(raw) {
  if (!raw) return null;
  if (Array.isArray(raw)) return wxAqiNorm({ indexes: raw });
  const idxs = Array.isArray(raw.indexes) ? raw.indexes : (Array.isArray(raw.list) ? raw.list : null);
  const pols = Array.isArray(raw.pollutants) ? raw.pollutants : [];
  let idx = null;
  if (idxs) idx = idxs.find(i => i && i.code === 'cn-mee') || idxs.find(i => i && i.code === 'us-epa') || idxs.find(i => i && i.aqi != null) || null;
  const flat = idx ? null : raw;
  const polVal = code => {
    const p = pols.find(x => x && x.code === code);
    if (!p) return null;
    const v = p.concentration && p.concentration.value != null ? p.concentration.value : (p.value != null ? p.value : null);
    return v == null ? null : { value: Math.round(Number(v) * 10) / 10, unit: (p.concentration && p.concentration.unit) || p.unit || '' };
  };
  const p25 = polVal('pm2p5');
  const p10 = polVal('pm10');
  const aqi = idx ? idx.aqi : (flat && flat.aqi != null ? flat.aqi : null);
  const display = idx ? (idx.aqiDisplay != null ? idx.aqiDisplay : (aqi != null ? String(aqi) : null)) : (flat && flat.aqiDisplay != null ? flat.aqiDisplay : null);
  if (aqi == null && display == null) return null;
  const primary = idx ? idx.primaryPollutant : (flat ? (flat.primaryPollutant || flat.primary || flat.pollutant) : null);
  const primaryName = primary && typeof primary === 'object' ? (primary.name || primary.fullName || primary.code) : primary;
  const health = idx ? idx.health : (flat ? flat.health : null);
  const advice = health && health.advice ? (health.advice.sensitivePopulation || health.advice.generalPopulation || '') : (flat ? (flat.advice || '') : '');
  const level = idx ? idx.level : (flat && flat.level != null ? flat.level : null);
  return {
    aqi: aqi, display: display, level: level != null ? String(level) : '',
    category: idx ? (idx.category || '') : (flat ? (flat.category || '') : ''),
    color: idx && idx.color ? idx.color : null,
    primary: primaryName || '',
    pm25: p25 || (flat ? (flat.pm25 != null ? { value: flat.pm25, unit: flat.pm25Unit || '' } : (flat.pm2p5 != null ? { value: flat.pm2p5, unit: '' } : null)) : null),
    pm10: p10 || (flat ? (flat.pm10 != null ? { value: flat.pm10, unit: flat.pm10Unit || '' } : null) : null),
    advice: advice || '',
    effect: health && health.effect ? health.effect : '',
  };
}
// The 6 levels of the Chinese standard (cn-mee): 优 / 良 / 轻度污染 / 中度污染 / 重度污染 / 严重污染
function wxAqiInfo(raw) {
  const a = wxAqiNorm(raw);
  if (!a) return null;
  const lv = Number(a.level);
  if (lv >= 1 && lv <= 6) {
    const names = [tk('wx.aqiGood'), tk('wx.aqiModerate'), tk('wx.aqiSlight'), tk('wx.aqiHeavy'), tk('wx.aqiVery'), tk('wx.aqiSevere')];
    const colors = ['#22c55e', '#eab308', '#f97316', '#ef4444', '#a855f7', '#7e22ce'];
    return { label: names[lv - 1], color: colors[lv - 1], level: lv };
  }
  const v = Number(a.aqi);
  if (!isFinite(v)) return null;
  if (v <= 50) return { label: tk('wx.aqiGood'), color: '#22c55e', level: 1 };
  if (v <= 100) return { label: tk('wx.aqiModerate'), color: '#eab308', level: 2 };
  if (v <= 150) return { label: tk('wx.aqiSlight'), color: '#f97316', level: 3 };
  if (v <= 200) return { label: tk('wx.aqiHeavy'), color: '#ef4444', level: 4 };
  if (v <= 300) return { label: tk('wx.aqiVery'), color: '#a855f7', level: 5 };
  return { label: tk('wx.aqiSevere'), color: '#7e22ce', level: 6 };
}

function wxDesc(code) { return WX_DESC[code] || ''; }
function wxSky(code) {
  if (code === 0 || code === 1) return 'sun';
  if (code === 2) return 'part';
  if (code === 45 || code === 48) return 'fog';
  if ([71, 73, 75, 77, 85, 86].includes(code)) return 'snow';
  if ([95, 96, 99].includes(code)) return 'storm';
  if (code >= 51) return 'rain';
  return 'cloud';
}
function wxUvLabel(uv) {
  if (uv == null) return '';
  if (uv < 3) return tk('wx.low');
  if (uv < 6) return tk('wx.moderate');
  if (uv < 8) return tk('wx.high');
  if (uv < 11) return tk('wx.veryHigh');
  return tk('wx.extreme');
}
function wxRainy(d) { return !!d && ((d.rain != null && d.rain >= 50) || (d.mm != null && d.mm >= 1)); }
function wxDayName(iso, i) {
  const today = isoDate(new Date());
  if (iso === today) return tk('common.today');
  if (iso === addDaysToDateStr(today, 1)) return tk('school.tomorrow');
  return new Date(iso + 'T12:00:00').toLocaleDateString(sysLocale(), { weekday: 'long' });
}
function wxShortDate(iso) { return new Date(iso + 'T12:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'numeric' }); }
// What do we wear? Short tips for one day
function wxTips(d, aqi) {
  if (!d) return [];
  const t = [];
  const code = d.code;
  if ([95, 96, 99].includes(code)) t.push(['storm', tk('wx.thunderstormsPossibleTakeCare')]);
  if ([71, 73, 75, 77, 85, 86, 56, 57, 66, 67].includes(code) || (d.min != null && d.min <= 0)) t.push(['flake', tk('wx.couldSlipperySturdyShoes')]);
  if ((d.rain != null && d.rain >= 60) || (d.mm != null && d.mm >= 2)) t.push(['umbrella', tk('wx.takeRainJacketUmbrella')]);
  if (d.max != null && d.max <= 5) t.push(['hat', tk('wx.hatScarfGloves')]);
  else if (d.max != null && d.max <= 13) t.push(['jacket', tk('wx.wearWarmJacket')]);
  else if (d.max != null && d.max >= 26) t.push(['shorts', tk('wx.dressLightDrinkPlenty')]);
  if (d.uv != null && d.uv >= 6) t.push(['sunscreen', tk('wx.sunscreenCap')]);
  if ((d.gusts != null && d.gusts >= 60) || (d.wind != null && d.wind >= 40)) t.push(['wind', tk('wx.veryWindyHoodInstead')]);
  if (!t.length && d.max != null && d.max >= 18 && !wxRainy(d)) t.push(['smile', tk('wx.perfectBeingOutdoors')]);
  // Poor air: mask and less time outside
  const aq = wxAqiNorm(aqi);
  if (aq && ((aq.level && Number(aq.level) >= 3) || (aq.aqi != null && Number(aq.aqi) > 100))) t.unshift(['wind', tk('wx.aqiTip')]);
  return t.slice(0, 3);
}

/* ---------- Holidays (packing lists with destination & period) ---------- */
function tripValid(l) {
  const tp = l && l.trip;
  return !!(tp && tp.place && isFinite(Number(tp.place.lat)) && isFinite(Number(tp.place.lon)) && /^\d{4}-\d{2}-\d{2}$/.test(tp.from || ''));
}
function tripTo(l) { return (l.trip.to && l.trip.to >= l.trip.from) ? l.trip.to : l.trip.from; }
function tripList() {
  const today = isoDate(new Date());
  let lists = [];
  try { lists = (familyLists || []).filter(l => l && l.type === 'pack' && lsVisible(l) && tripValid(l) && tripTo(l) >= today); } catch (e) { lists = []; }
  return lists.sort((a, b) => a.trip.from.localeCompare(b.trip.from));
}
function tripById(id) { return tripList().find(l => l.id === id) || null; }
// the destination is stored in the list with the keys title, addition, country (until 2.0.0 titel, zusatz, land – js/vocab.js)
function tripName(l) { return (l.trip.place.title || l.name || tk('wx.trip')); }
function tripDaysUntil(l) { return daysBetweenDateStrs(isoDate(new Date()), l.trip.from); }
function tripWhenText(l) {
  const n = tripDaysUntil(l);
  if (n > 1) return tk('lists.when.inDays', { n });
  if (n === 1) return tk('contract.tomorrow');
  if (n === 0) return tk('wx.startsToday');
  return tk('wx.underWay');
}
function tripRangeText(l) {
  const a = new Date(l.trip.from + 'T12:00:00'), b = new Date(tripTo(l) + 'T12:00:00');
  const o = { day: 'numeric', month: 'short' };
  return a.getTime() === b.getTime() ? a.toLocaleDateString(sysLocale(), o) : a.toLocaleDateString(sysLocale(), o) + ' – ' + b.toLocaleDateString(sysLocale(), o);
}
function tripSig(place, from, to) { return [Math.round(Number(place.lat) * 100) / 100, Math.round(Number(place.lon) * 100) / 100, from, to || from].join('|'); }
function tripCacheRead() {
  if (tripWxMem) return tripWxMem;
  try { tripWxMem = JSON.parse(localStorage.getItem(LS_TRIP_WX) || '{}') || {}; } catch (e) { tripWxMem = {}; }
  // answers of a version before 2.0.0 (tage, vorbei, wasser …)
  Object.keys(tripWxMem).forEach(k => {
    const c = tripWxMem[k];
    if (c && c.data && c.data.tage) c.data = wxDataNew(c.data);
    // source of a day until 2.0.0: 'prognose' / 'klima'
    if (c && c.data && Array.isArray(c.data.days)) c.data.days.forEach(d => { if (d && TRIP_FORMER_SOURCE[d.source]) d.source = TRIP_FORMER_SOURCE[d.source]; });
  });
  return tripWxMem;
}
function tripCacheWrite() {
  const c = tripCacheRead();
  const now = Date.now();
  Object.keys(c).forEach(k => { if (!c[k] || now - c[k].ts > 3 * 24 * 60 * 60 * 1000) delete c[k]; });
  try { localStorage.setItem(LS_TRIP_WX, JSON.stringify(c)); } catch (e) { /* full */ }
}
function tripCached(place, from, to) {
  const c = tripCacheRead()[tripSig(place, from, to)];
  return c ? c.data : null;
}
async function tripWeatherFetch(place, from, to, force) {
  const sig = tripSig(place, from, to);
  const c = tripCacheRead()[sig];
  if (c && !force && Date.now() - c.ts < TRIP_WX_TTL) return c.data;
  if (tripWxLoading[sig]) return tripWxLoading[sig];
  const job = (async () => {
    try {
      const res = await apiFetch('/api/pinn/residence/travel-weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: place.lat, lon: place.lon, from: from, until: to || from }) });
      if (res.status === 404) throw new Error(tk('wx.serverPartHolidayWeather'));
      const body = await res.json().catch(() => ({}));
      if (body.error && !(Array.isArray(body.days) && body.days.length)) throw new Error(body.error);
      tripCacheRead()[sig] = { ts: Date.now(), data: body };
      tripCacheWrite();
      return body;
    } catch (e) {
      if (c) return c.data; // offline: last state
      throw e;
    } finally { delete tripWxLoading[sig]; }
  })();
  tripWxLoading[sig] = job;
  return job;
}
function tripWeather(l, force) { return tripWeatherFetch(l.trip.place, l.trip.from, tripTo(l), force); }
// Summary: average high/low, rainy days, sun, most frequent weather
function tripSummary(data, from, to) {
  const days = (data && Array.isArray(data.days) ? data.days : []).filter(d => d && (!from || d.date >= from) && (!to || d.date <= to) && d.max != null);
  if (!days.length) return null;
  const avg = k => { const v = days.map(d => d[k]).filter(x => x != null); return v.length ? Math.round(v.reduce((a, b) => a + b, 0) / v.length) : null; };
  const counts = {};
  days.forEach(d => { const s = wxSky(d.code); counts[s] = (counts[s] || 0) + 1; });
  const sky = Object.keys(counts).sort((a, b) => counts[b] - counts[a])[0];
  const skyCode = { sun: 0, part: 2, cloud: 3, fog: 45, rain: 61, snow: 71, storm: 95 }[sky];
  const sun = days.map(d => d.sun).filter(x => x != null);
  return {
    n: days.length, max: avg('max'), min: avg('min'),
    hot: Math.max(...days.map(d => d.max)), cold: Math.min(...days.map(d => d.min != null ? d.min : d.max)),
    rainDays: days.filter(wxRainy).length, code: skyCode, sky,
    sun: sun.length ? Math.round(sun.reduce((a, b) => a + b, 0) / sun.length * 10) / 10 : null,
    uv: Math.max(0, ...days.map(d => d.uv || 0)),
    climate: false, someClimate: false,
  };
}
// Packing tips matching the weather: [text, section]
function tripPackTips(sum) {
  if (!sum) return [];
  const t = [];
  if (sum.rainDays >= 1) t.push(tk('lists.t.i.rainJacket'), tk('lists.t.i.umbrella'));
  if (sum.rainDays >= 3) t.push(tk('wx.waterproofShoes'));
  if (sum.hot >= 25 || sum.uv >= 6) t.push(tk('lists.t.i.sunscreen'), tk('wx.sunglasses'), tk('lists.t.i.sunHatCap'));
  if (sum.uv >= 7) t.push(tk('lists.t.i.afterSun'));
  if (sum.hot >= 22) t.push(tk('lists.t.i.swimwear'));
  if (sum.cold <= 10) t.push(tk('lists.t.i.warmJumper'), tk('lists.t.i.trousers'));
  if (sum.cold <= 3) t.push(tk('wx.hatGloves'), tk('wx.winterJacket'));
  if (sum.code === 71 || sum.cold <= -2) t.push(tk('lists.t.i.winterBoots'));
  return [...new Set(t)];
}
function tripMissingTips(l, sum) {
  const have = new Set((l.items || []).map(i => normalizeForGrouping(i.text || '')));
  return tripPackTips(sum).filter(x => !have.has(normalizeForGrouping(x)));
}
function tripAddTips(l, tips) {
  if (!tips.length) return 0;
  const now = Date.now();
  const add = tips.map((text, i) => ({ id: lsId('fi'), text, done: false, section: tk('lists.weatherTips'), createdAt: now + i }));
  lsUpdateList(l.id, x => ({ ...x, items: [...x.items, ...add] }));
  lsCommit();
  return add.length;
}

/* ---------- Tile ---------- */
function wxTileTripsHtml() {
  const trips = tripList().filter(l => tripDaysUntil(l) <= 21).slice(0, 2);
  if (!trips.length) return '';
  return `<div class="ov-wx-trips">${trips.map(l => {
    const data = tripCached(l.trip.place, l.trip.from, tripTo(l));
    if (!data && tripDaysUntil(l) <= 60) tripWeather(l).then(() => renderWeatherTile()).catch(() => { /* later */ });
    const sum = tripSummary(data);
    const going = tripDaysUntil(l) <= 0;
    return `<button type="button" class="ov-wx-trip${going ? ' now' : ''}" data-wxtrip="${escapeHtml(l.id)}">
      <span class="ov-wx-trip-ic">${escapeHtml(l.icon || '🧳')}</span>
      <span class="ov-wx-trip-t"><b>${escapeHtml(tripName(l))}</b><small>${escapeHtml(tripWhenText(l))}</small></span>
      ${sum ? `<span class="ov-wx-trip-w">${weatherIconForCode(sum.code)} <b>${tDeg(sum.max)}</b><span class="ov-weather-min">${tDeg(sum.min)}</span></span>` : '<span class="ov-wx-trip-w">…</span>'}
    </button>`;
  }).join('')}</div>`;
}

/* ---------- View ---------- */
function wxOpen(place) {
  const ov = document.getElementById('wxOverlay');
  if (!ov) return;
  const p = String(place || 'home');
  wxState.place = (p === 'home' || wxCityId(p) || tripById(p)) ? p : 'home';
  wxState.sel = '';
  ov.classList.remove('hidden');
  document.documentElement.classList.add('wx-open');
  wxRender();
  const sh = ov.querySelector('.wx-sheet');
  if (sh) sh.scrollTop = 0;
  if (wxState.place === 'home') {
    if (!weatherDaily || Date.now() - (Number(weatherDaily.ts) || 0) > 30 * 60 * 1000 || !(weatherDaily.days || []).some(d => d.wind != null)) {
      Promise.resolve(fetchWeather()).then(() => { if (!ov.classList.contains('hidden') && wxState.place === 'home') wxRender(); });
    }
  } else if (wxCityId(wxState.place)) {
    wxLoadCity(wxState.place);
  } else {
    const l = tripById(wxState.place);
    tripWeather(l).then(() => wxRender()).catch(e => { wxState.err = e.message; wxRender(); });
  }
}
function wxClose() {
  const ov = document.getElementById('wxOverlay');
  if (ov) ov.classList.add('hidden');
  document.documentElement.classList.remove('wx-open');
}
function wxPlaceTabs() {
  const trips = tripList();
  const cities = (typeof wxPlaces !== 'undefined' && Array.isArray(wxPlaces)) ? wxPlaces : [];
  if (!trips.length && !cities.length) return '';
  const home = `<button type="button" class="wx-tab${wxState.place === 'home' ? ' active' : ''}" data-wxplace="home">${wxIcon('home')} <span>${tk('nav.home')}</span></button>`;
  const cityTabs = cities.map(p => {
    const key = 'city:' + p.id;
    return `<button type="button" class="wx-tab${wxState.place === key ? ' active' : ''}" data-wxplace="${escapeHtml(key)}">${wxIcon('pin')} <span>${escapeHtml(p.title)}</span></button>`;
  }).join('');
  const tripTabs = trips.map(l => `<button type="button" class="wx-tab${wxState.place === l.id ? ' active' : ''}" data-wxplace="${escapeHtml(l.id)}">${escapeHtml(l.icon || '🧳')} ${escapeHtml(tripName(l))}</button>`).join('');
  return `<div class="wx-tabs">${home}${cityTabs}${tripTabs}</div>`;
}
// The weather of a further city (loaded on demand, cached on the device)
async function wxLoadCity(placeKey) {
  const id = wxCityId(placeKey);
  const place = wxCityById(id);
  if (!place) { wxState.place = 'home'; wxRender(); return; }
  if (wxCityLoading[placeKey]) return wxCityLoading[placeKey];
  const job = (async () => {
    try {
      await fetchWeatherCity(place);
      wxState.err = '';
    } catch (e) {
      wxState.err = e.message || tk('app.offline');
    }
    if (!document.getElementById('wxOverlay').classList.contains('hidden') && wxState.place === placeKey) wxRender();
  })();
  wxCityLoading[placeKey] = job;
  try { await job; } finally { delete wxCityLoading[placeKey]; }
}
function wxRender() {
  const body = document.getElementById('wxBody');
  if (!body) return;
  const cityId = wxCityId(wxState.place);
  if (cityId) {
    const place = wxCityById(cityId);
    if (!place) { wxState.place = 'home'; } else { body.innerHTML = wxCityHtml(place); wxAfterRender(); return; }
  }
  if (wxState.place !== 'home') { const l = tripById(wxState.place); if (l) { body.innerHTML = wxTripHtml(l); wxAfterRender(); return; } wxState.place = 'home'; }
  readWeatherDailyCache();
  const daily = weatherDaily ? wxNormalizeDaily(weatherDaily) : null;
  const today = isoDate(new Date());
  const days = daily && Array.isArray(daily.days) ? daily.days.filter(d => d && d.date >= today).slice(0, 30) : [];
  const t0 = days[0];
  const sky = wxSky(weatherData && weatherData.code != null ? weatherData.code : (t0 ? t0.code : 3));
  const hero = `<div class="wx-hero sky-${sky}">
    <div class="wx-hero-deco" aria-hidden="true">${weatherIconForCode(weatherData && weatherData.code != null ? weatherData.code : (t0 ? t0.code : 3))}</div>
    <div class="wx-kicker">${wxIcon('home')} <span>${tk('nav.home')}</span></div>
    <div class="wx-place">${escapeHtml((daily && daily.label) || tk('app.weather'))}</div>
    ${weatherData && weatherData.temp != null ? `<div class="wx-now"><b>${tDeg(weatherData.temp)}</b><span>${escapeHtml(wxDesc(weatherData.code))}</span></div>` : ''}
    <div class="wx-hero-sub">${t0 ? `<span>↑ <b>${tDeg(t0.max)}</b></span><span>↓ <b>${tDeg(t0.min)}</b></span>` : ''}${weatherData && weatherData.feels != null ? `<span><span>${tk('wx.feelsLike')}</span> <b>${tDeg(weatherData.feels)}</b></span>` : ''}${weatherData && weatherData.wind != null ? `<span>${wxIcon('wind')} <b>${PINN_REGION.fmtSpeed(weatherData.wind)}</b></span>` : ''}</div>
  </div>`;
  let list = '';
  if (!days.length) {
    list = `<div class="wx-empty">${weatherNoLocation ? ('<span>' + tk('wx.noHomeSetYet') + '</span>') : ('<span>' + tk('wx.loadingWeather') + '</span>')}</div>`;
  } else {
    list = wxDaysHtml(days, 'home');
  }
  const tips = t0 ? wxTips(t0, daily && daily.aqi) : [];
  body.innerHTML = `${hero}${wxPlaceTabs()}<div class="wx-wrap">
    ${tips.length ? `<div class="wx-card wx-tips"><div class="wx-h">${wxIcon('shirt')} <span>${tk('wx.whatWearToday')}</span></div>${tips.map(([i, t]) => `<div class="wx-tip"><span>${wxIcon(i)}</span><span>${escapeHtml(t)}</span></div>`).join('')}</div>` : ''}
    ${wxAqiCard(daily && daily.aqi)}
    ${wxWarningCard(daily && daily.warnings)}
    <div class="wx-card"><div class="wx-h">${wxIcon('calendar')} <span>${tk('wx.n30Days')}</span></div>${list}</div>
    ${daily && daily.ts ? `<p class="wx-note"><span>${tk('lists.item.status')}</span> ${escapeHtml(new Date(daily.ts).toLocaleString(sysLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }))} · ${escapeHtml(daily.attribution || 'QWeather')}</p>` : ''}
  </div>`;
  wxAfterRender();
}
// Air quality: AQI with the two most important particles
function wxAqiCard(raw) {
  const aqi = wxAqiNorm(raw);
  const info = wxAqiInfo(raw);
  if (!info) return '';
  const num = (v) => (v == null || v === '' || isNaN(Number(v))) ? '' : String(Math.round(Number(v)));
  const unit = (p) => (p && p.unit ? ' ' + p.unit : '');
  const pol = aqi.primary;
  const level = aqi.level || String(info.level);
  return `<div class="wx-card wx-aqi">
    <div class="wx-h">${wxIcon('wind')} <span>${tk('wx.aqiTitle')}</span></div>
    <div class="wx-aqi-main">
      <span class="wx-aqi-badge" style="background:${info.color}"><b>${escapeHtml(String(aqi.display != null ? aqi.display : (aqi.aqi != null ? aqi.aqi : '')))}</b><small>${escapeHtml(info.label)}</small></span>
      <div class="wx-tiles">
        ${wxTile(wxIcon('drop'), tk('wx.aqiPm25'), num(aqi.pm25 && aqi.pm25.value) ? num(aqi.pm25.value) + unit(aqi.pm25) : '')}
        ${wxTile(wxIcon('drop'), tk('wx.aqiPm10'), num(aqi.pm10 && aqi.pm10.value) ? num(aqi.pm10.value) + unit(aqi.pm10) : '')}
      </div>
    </div>
    ${pol ? `<p class="wx-note2">${escapeHtml(tk('wx.aqiPrimary'))}: ${escapeHtml(pol)}</p>` : ''}
    ${aqi.advice ? `<p class="wx-note2">${escapeHtml(aqi.advice)}</p>` : `<p class="wx-note2">${escapeHtml(tk('wx.aqiAdvice'))}</p>`}
  </div>`;
}
// Official weather warnings of the weather service.
// The server may deliver the QWeather v1 structure (headline/description/…) or a flat one (title/text).
function wxWarnNorm(w) {
  if (!w) return null;
  const ev = w.eventType || {};
  const mt = w.messageType || {};
  // A warning that was cancelled is not shown any more.
  const state = String(mt.code || w.state || '').toLowerCase();
  if (state === 'cancel' || state === 'cancelled' || state === 'canceled') return null;
  const title = w.headline || w.title || w.name || (ev.name ? ev.name : '') || '';
  const text = w.description || w.text || w.content || w.criteria || '';
  const instr = w.instruction || w.advice || '';
  if (!title && !text && !instr) return null;
  const color = (w.color && w.color.code) ? w.color.code : (w.colorCode || '');
  const sev = w.severity || w.level || '';
  return {
    title: title,
    text: text,
    instruction: instr,
    event: ev.name || w.event || '',
    eventCode: ev.code || w.eventCode || '',
    sender: w.senderName || w.sender || '',
    severity: sev,
    severityText: wxSeverityText(sev),
    state: mt.code || w.state || '',
    color: color,
    colorHex: (w.color && w.color.red != null) ? 'rgb(' + w.color.red + ',' + w.color.green + ',' + w.color.blue + ')' : '',
    effective: w.effectiveTime || w.start || w.startTime || '',
    expire: w.expireTime || w.end || w.endTime || '',
    issued: w.issuedTime || '',
  };
}
function wxSeverityText(sev) {
  const s = String(sev || '').toLowerCase();
  if (!s) return '';
  if (s === 'extreme') return tk('wx.sevExtreme');
  if (s === 'severe') return tk('wx.sevSevere');
  if (s === 'moderate') return tk('wx.sevModerate');
  if (s === 'minor') return tk('wx.sevMinor');
  if (s === 'unknown') return tk('wx.sevUnknown');
  // Some services name the level after the colour of the warning.
  if (s === 'red') return tk('wx.sevSevere');
  if (s === 'orange') return tk('wx.sevModerate');
  if (s === 'yellow') return tk('wx.sevMinor');
  if (s === 'blue') return tk('wx.sevMinor');
  return '';
}
function wxWarningCard(warnings) {
  const list = (Array.isArray(warnings) ? warnings : []).map(wxWarnNorm).filter(Boolean);
  if (!list.length) return '';
  return `<div class="wx-card wx-alert">
    <div class="wx-h">${wxIcon('storm')} <span>${tk('wx.alertTitle')}</span></div>
    ${list.map(w => {
      const head = w.event || w.title || tk('wx.alertTitle');
      const sub = w.title && w.title !== head ? w.title : '';
      const colorCls = w.color ? ' lv-' + String(w.color).toLowerCase() : '';
      return `<details class="wx-alert-item${colorCls}"${w.colorHex ? ` style="--wx-alert-color:${w.colorHex}"` : ''}>
        <summary>${escapeHtml(head)}${w.severityText ? ` <span class="wx-alert-lv">${escapeHtml(w.severityText)}</span>` : ''}
          ${sub ? `<span class="wx-alert-sub">${escapeHtml(sub)}</span>` : ''}</summary>
        ${w.text ? `<div class="wx-alert-text">${escapeHtml(w.text)}</div>` : ''}
        ${w.instruction ? `<div class="wx-alert-text wx-alert-instr">${escapeHtml(w.instruction)}</div>` : ''}
        <p class="wx-note2">${w.sender ? escapeHtml(w.sender) + ' · ' : ''}${w.effective ? escapeHtml(tk('wx.alertFrom')) + ' ' + escapeHtml(w.effective) : ''}${w.expire ? ' · ' + escapeHtml(tk('wx.alertTo')) + ' ' + escapeHtml(w.expire) : ''}</p>
      </details>`;
    }).join('')}
  </div>`;
}
// The weather of a further city
function wxCityHtml(place) {
  const daily = wxCityDaily(place.id);
  const today = isoDate(new Date());
  const days = daily && Array.isArray(daily.days) ? daily.days.filter(d => d && d.date >= today).slice(0, 30) : [];
  const t0 = days[0];
  const cur = daily && daily.current;
  const sky = wxSky(cur && cur.code != null ? cur.code : (t0 ? t0.code : 3));
  const hero = `<div class="wx-hero sky-${sky}">
    <div class="wx-hero-deco" aria-hidden="true">${weatherIconForCode(cur && cur.code != null ? cur.code : (t0 ? t0.code : 3))}</div>
    <div class="wx-kicker">${wxIcon('pin')} <span>${tk('wx.cityWeather')}</span></div>
    <div class="wx-place">${escapeHtml(place.title)}</div>
    ${place.addition ? `<div class="wx-place-sub">${escapeHtml(place.addition)}</div>` : ''}
    ${cur && cur.temp != null ? `<div class="wx-now"><b>${tDeg(cur.temp)}</b><span>${escapeHtml(wxDesc(cur.code))}</span></div>` : ''}
    <div class="wx-hero-sub">${t0 ? `<span>↑ <b>${tDeg(t0.max)}</b></span><span>↓ <b>${tDeg(t0.min)}</b></span>` : ''}${cur && cur.feels != null ? `<span><span>${tk('wx.feelsLike')}</span> <b>${tDeg(cur.feels)}</b></span>` : ''}${cur && cur.wind != null ? `<span>${wxIcon('wind')} <b>${PINN_REGION.fmtSpeed(cur.wind)}</b></span>` : ''}</div>
  </div>`;
  let list = '';
  if (!days.length) {
    list = `<div class="wx-empty"><span>${wxState.err ? escapeHtml(wxState.err) : tk('wx.loadingWeather')}</span></div>`;
  } else {
    list = wxDaysHtml(days, 'city:' + place.id);
  }
  const tips = t0 ? wxTips(t0, daily && daily.aqi) : [];
  return `${hero}${wxPlaceTabs()}<div class="wx-wrap">
    ${tips.length ? `<div class="wx-card wx-tips"><div class="wx-h">${wxIcon('shirt')} <span>${tk('wx.whatWearToday')}</span></div>${tips.map(([i, t]) => `<div class="wx-tip"><span>${wxIcon(i)}</span><span>${escapeHtml(t)}</span></div>`).join('')}</div>` : ''}
    ${wxAqiCard(daily && daily.aqi)}
    ${wxWarningCard(daily && daily.warnings)}
    <div class="wx-card"><div class="wx-h">${wxIcon('calendar')} <span>${tk('wx.n30Days')}</span></div>${list}</div>
    ${daily && daily.ts ? `<p class="wx-note"><span>${tk('lists.item.status')}</span> ${escapeHtml(new Date(daily.ts).toLocaleString(sysLocale(), { weekday: 'short', hour: '2-digit', minute: '2-digit' }))} · ${escapeHtml(daily.attribution || 'QWeather')}</p>` : ''}
  </div>`;
}
function wxDaysHtml(days, placeKey) {
  const lo = Math.min(...days.map(d => d.min != null ? d.min : d.max));
  const hi = Math.max(...days.map(d => d.max));
  const span = Math.max(1, hi - lo);
  const today = isoDate(new Date());
  let html = '';
  let lastKind = '';
  days.forEach((d, i) => {
    const idx = daysBetweenDateStrs(today, d.date);
    const kind = idx >= 7 ? 'trend' : 'near';
    if (kind !== lastKind && (kind !== 'near' || lastKind)) {
      html += `<div class="wx-sep">${kind === 'trend' ? (wxIcon('trend') + ' <span>' + tk('wx.trendStillUncertain') + '</span>') : (wxIcon('far') + ' <span>' + tk('wx.forecast') + '</span>')}</div>`;
    }
    lastKind = kind;
    const mn = d.min != null ? d.min : d.max;
    const left = Math.round((mn - lo) / span * 100), right = Math.round((hi - d.max) / span * 100);
    const open = wxState.sel === d.date;
    html += `<button type="button" class="wx-row${open ? ' open' : ''} ${kind}" data-wxday="${d.date}" aria-expanded="${open ? 'true' : 'false'}">
      <span class="wx-d"><b>${escapeHtml(wxDayName(d.date, i))}</b><small>${escapeHtml(wxShortDate(d.date))}</small></span>
      <span class="wx-ic">${weatherIconForCode(d.code)}</span>
      <span class="wx-rain">${d.rain != null && d.rain >= 10 ? `${wxIcon('drop')}<b>${d.rain}</b>%` : ''}</span>
      <span class="wx-mn">${mn != null ? tDeg(mn) : ''}</span>
      <span class="wx-range"><i style="left:${left}%;right:${right}%"></i></span>
      <span class="wx-mx">${tDeg(d.max)}</span>
    </button>
    ${open ? `<div class="wx-detail">${wxDetailHtml(d, placeKey, kind)}</div>` : ''}`;
  });
  return html;
}
function wxTile(ic, label, value, sub) {
  if (value == null || value === '') return '';
  return `<div class="wx-tile"><span class="wx-tile-ic">${ic}</span><span class="wx-tile-l">${escapeHtml(label)}</span><b>${value}</b>${sub ? `<small>${sub}</small>` : ''}</div>`;
}
function wxDetailHtml(d, placeKey, kind) {
  const desc = wxDesc(d.code);
  const arrow = d.direction != null ? `<span class="wx-arrow" style="transform:rotate(${(d.direction + 180) % 360}deg)">↑</span>` : '';
  const tiles = [
    wxTile(wxIcon('thermo'), tk('wx.feelsLike2'), d.feelsMax != null ? (d.feelsMin != null ? tDeg(d.feelsMin) + ' / ' : '') + tDeg(d.feelsMax) : null),
    wxTile(wxIcon('drop'), tk('wx.rain'), d.mm != null ? escapeHtml(PINN_REGION.fmtRain(d.mm)) : null, d.rainHours ? `<b>${d.rainHours}</b> <span>${tk('family.hr')}</span>` : (d.rain != null ? `<b>${d.rain}</b> %` : '')),
    wxTile(wxIcon('wind'), tk('wx.wind'), d.wind != null ? `${arrow}${PINN_REGION.fmtSpeed(d.wind)}` : null, d.gusts != null ? `<span>${tk('wx.gusts')}</span> <b>${PINN_REGION.fmtSpeed(d.gusts)}</b>` : ''),
    wxTile(wxIcon('uv'), tk('wx.uvIndex'), d.uv != null ? String(Math.round(d.uv)) : null, d.uv != null ? escapeHtml(wxUvLabel(d.uv)) : ''),
    wxTile(wxIcon('sun'), tk('wx.sun'), d.sun != null ? escapeHtml(String(d.sun).replace('.', ',')) + ' h' : null),
    wxTile(wxIcon('sunrise'), tk('wx.sunriseSunset'), d.sunrise ? d.sunrise + ' · ' + (d.sunset || '') : null),
  ].join('');
  const tips = wxTips(d);
  const key = (placeKey || 'home') + '|' + d.date;
  const h = wxHours[key];
  let hours = '';
  const loading = `<div class="wx-hours-load">${wxIcon('hourglass')} <span>${tk('wx.loadingHourlyForecast')}</span></div>`;
  if (h && Array.isArray(h.hours) && h.hours.length) {
    const now = new Date().getHours();
    const rows = h.hours.filter(x => d.date !== isoDate(new Date()) || Number(x.h) >= now);
    hours = `<div class="wx-hours">${rows.map(x => `<div class="wx-hour${x.isDay ? '' : ' night'}"><small>${escapeHtml(x.h)}</small><span>${x.isDay ? weatherIconForCode(x.code) : weatherIconForCode(x.code, true)}</span><b>${x.temp != null ? tDeg(x.temp) : ''}</b><i class="wx-hbar"><em style="height:${Math.min(100, x.rain || 0)}%"></em></i><small class="wx-hr">${x.rain ? x.rain + '%' : ''}</small></div>`).join('')}</div>`;
  } else if (h && h.loading) {
    hours = loading;
  } else if (!h) {
    const diff = daysBetweenDateStrs(isoDate(new Date()), d.date);
    if (diff >= 0 && diff <= 15) hours = loading;
  } else if (h.err) {
    // Loaded but without hours: never wait forever – say that the hourly forecast is not available right now
    hours = `<div class="wx-hours-load">${wxIcon('hourglass')} <span>${escapeHtml(tk('wx.hourlyUnavailable'))}</span></div>`;
  }
  return `${desc ? `<p class="wx-dd"><b>${escapeHtml(desc)}</b>${d.uncertain || kind === 'trend' ? (' · <span>' + tk('wx.trend') + '</span>') : ''}</p>` : ''}
    ${hours}
    <div class="wx-tiles">${tiles}</div>
    ${tips.length ? `<div class="wx-tips-in">${tips.map(([i, t]) => `<span class="wx-chip">${wxIcon(i)} <span>${escapeHtml(t)}</span></span>`).join('')}</div>` : ''}`;
}
async function wxLoadHours(placeKey, date) {
  const key = placeKey + '|' + date;
  const c = wxHours[key];
  if (c && (c.loading || (Date.now() - c.ts < 30 * 60 * 1000))) return;
  const payload = { date: date };
  const cityId = wxCityId(placeKey);
  if (cityId) { const p = wxCityById(cityId); if (!p) { wxHours[key] = { hours: [], ts: Date.now(), out: true, err: '' }; return; } payload.lat = p.lat; payload.lon = p.lon; }
  else if (placeKey !== 'home') { const l = tripById(placeKey); if (!l) { wxHours[key] = { hours: [], ts: Date.now(), out: true, err: '' }; return; } payload.lat = l.trip.place.lat; payload.lon = l.trip.place.lon; }
  wxHours[key] = { loading: true, ts: Date.now() };
  try {
    const res = await apiFetch('/api/pinn/residence/weather-day', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
    const body = await res.json().catch(() => ({}));
    const hours = Array.isArray(body.hours) ? body.hours : [];
    // outOfRange / noPlace: the day simply has no hours – nothing is loading, the app shows the day without hours
    wxHours[key] = { hours: hours, ts: Date.now(), out: !!(body.outOfRange || body.noPlace), err: res.ok && !body.error ? '' : (body.error || tk('common.error')) };
  } catch (e) {
    // Offline: allowed to try again after about 2 minutes
    wxHours[key] = { hours: [], ts: Date.now() - 28 * 60 * 1000, err: tk('app.offline') };
  }
  if (wxState.sel === date && wxState.place === placeKey) wxRender();
}
function wxAfterRender() {
  if (!wxState.sel) return;
  const today = isoDate(new Date());
  const diff = daysBetweenDateStrs(today, wxState.sel);
  if (diff < 0 || diff > 15) return;
  // wxLoadHours itself decides: still loading, fresh in the cache or time for another try
  wxLoadHours(wxState.place, wxState.sel);
}
function wxTripHtml(l) {
  const data = tripCached(l.trip.place, l.trip.from, tripTo(l));
  const sum = tripSummary(data);
  const sky = sum ? sum.sky : 'part';
  const when = tripWhenText(l);
  const hero = `<div class="wx-hero sky-${sky} trip">
    <div class="wx-hero-deco" aria-hidden="true">${escapeHtml(l.icon || '🧳')}</div>
    <div class="wx-kicker">${wxIcon('suitcase')} <span>${tk('wx.holidayWeather')}</span></div>
    <div class="wx-place">${escapeHtml(tripName(l))}</div>
    ${l.trip.place.addition ? `<div class="wx-place-sub">${escapeHtml(l.trip.place.addition)}</div>` : ''}
    <div class="wx-hero-sub"><span>${wxIcon('calendar')} ${escapeHtml(tripRangeText(l))}</span><span>${escapeHtml(when)}</span></div>
  </div>`;
  let content = '';
  if (!data) {
    content = `<div class="wx-card"><div class="wx-empty">${wxState.err ? escapeHtml(wxState.err) : ('<span>' + tk('wx.loadingHolidayWeather') + '</span>')}</div></div>`;
  } else if (data.over) {
    content = `<div class="wx-card"><div class="wx-empty"><span>${tk('wx.holidayAlreadyOver')}</span></div></div>`;
  } else {
    const days = (data.days || []).filter(d => d && d.max != null);
    const tips = tripMissingTips(l, sum);
    content = `${sum ? `<div class="wx-card wx-sum">
        <div class="wx-sum-main"><span class="wx-sum-ic">${weatherIconForCode(sum.code)}</span><div><b>${tDeg(sum.max)}</b><span class="wx-sum-min">${tDeg(sum.min)}</span><div class="wx-sum-l"><span>${tk('wx.avgDayNight')}</span></div></div></div>
        <div class="wx-sum-chips">
          <span class="wx-chip">${wxIcon(sum.rainDays ? 'rain' : 'part')} ${sum.rainDays ? `<b>${sum.rainDays}</b> <span>${sum.rainDays === 1 ? tk('wx.rainyDay') : tk('wx.rainyDays')}</span>` : ('<span>' + tk('wx.dry') + '</span>')}</span>
          ${sum.sun != null ? `<span class="wx-chip">${wxIcon('sun')} <b>${String(sum.sun).replace('.', ',')}</b> <span>${tk('wx.hrsSunDay')}</span></span>` : ''}
          <span class="wx-chip">${wxIcon('thermo')} <b>${tDeg(sum.cold)}</b> – <b>${tDeg(sum.hot)}</b></span>
        </div>
      </div>` : ''}
      ${tips.length ? `<div class="wx-card"><div class="wx-h">${wxIcon('backpack')} <span>${tk('wx.packWeather')}</span></div><div class="wx-pack">${tips.map(t => `<button type="button" class="wx-pack-chip" data-wxtip="${escapeHtml(t)}">＋ <span>${escapeHtml(t)}</span></button>`).join('')}</div>
        <button type="button" class="wx-btn" data-wxtipall="1">✓ <span>${tk('wx.addAllPackingList')}</span></button></div>` : ''}
      <div class="wx-card"><div class="wx-h">${wxIcon('calendar')} <span>${tk('wx.dayDay')}</span></div>${days.length ? wxDaysHtml(days, l.id) : ('<div class="wx-empty"><span>' + tk('wx.noDataYet') + '</span></div>')}</div>
      ${data.forecastError ? `<p class="wx-note">${escapeHtml(data.forecastError)}</p>` : ''}`;
  }
  return `${hero}${wxPlaceTabs()}<div class="wx-wrap">${content}
    <button type="button" class="wx-btn ghost" data-wxlist="${escapeHtml(l.id)}">${wxIcon('suitcase')} <span>${tk('wx.packingList')}</span> ›</button>
    <p class="wx-note">${escapeHtml(dailyAttribution())}</p></div>`;
}
(function wxWire() {
  const ov = document.getElementById('wxOverlay');
  if (!ov) return;
  document.getElementById('wxClose').addEventListener('click', wxClose);
  ov.addEventListener('click', (e) => {
    if (e.target === ov) { wxClose(); return; }
    const pl = e.target.closest('[data-wxplace]');
    if (pl) { wxOpen(pl.dataset.wxplace); return; }
    const day = e.target.closest('[data-wxday]');
    if (day) { wxState.sel = wxState.sel === day.dataset.wxday ? '' : day.dataset.wxday; wxRender(); return; }
    const tip = e.target.closest('[data-wxtip]');
    const all = e.target.closest('[data-wxtipall]');
    if (tip || all) {
      const l = tripById(wxState.place);
      if (!l) return;
      const sum = tripSummary(tripCached(l.trip.place, l.trip.from, tripTo(l)));
      const list = tip ? [tip.dataset.wxtip] : tripMissingTips(l, sum);
      const n = tripAddTips(lsGetList(l.id) || l, list);
      finShowToast(n === 1 ? tk('wx.addedPackingList') : `${tk('wx.thingsAddedPackingList', { n })}`);
      wxRender();
      return;
    }
    const go = e.target.closest('[data-wxlist]');
    if (go) { wxClose(); setView('lists'); lsOpenList(go.dataset.wxlist); }
  });
  document.addEventListener('keydown', (e) => { if (e.key === 'Escape' && !ov.classList.contains('hidden')) wxClose(); });
  const tile = document.getElementById('weatherTileSection');
  if (tile) tile.addEventListener('click', (e) => {
    const t = e.target.closest('[data-wxtrip]');
    wxOpen(t ? t.dataset.wxtrip : 'home');
  });
})();

/* ---------- Packing list: destination & period ---------- */
var lsTripSugSeq = 0;
var lsTripSugTimer = null;
var lsTripHits = [];
var lsTripWxSeq = 0;
function lsTripInit(l) {
  const ctx = lsListCtx;
  const wrap = document.getElementById('lsTripWrap');
  if (!wrap || !ctx) return;
  const isPack = ctx.type === 'pack';
  wrap.classList.toggle('hidden', !isPack);
  if (!isPack) return;
  document.getElementById('lsListDateWrap').classList.add('hidden');
  const tp = l && l.trip ? l.trip : null;
  ctx.trip = { place: tp && tp.place ? { ...tp.place } : null, from: tp ? tp.from : (l && l.date) || '', to: tp ? (tp.to || '') : '' };
  document.getElementById('lsTripPlace').value = '';
  document.getElementById('lsTripFrom').value = ctx.trip.from || '';
  document.getElementById('lsTripTo').value = ctx.trip.to || '';
  document.getElementById('lsTripSug').innerHTML = '';
  lsTripHits = [];
  const tips = document.getElementById('lsTripTipsWrap');
  tips.classList.add('hidden'); tips.classList.remove('flex');
  document.getElementById('lsTripTips').checked = true;
  lsTripDrawChosen();
  lsTripDays();
  lsTripPreview();
}
function lsTripDrawChosen() {
  const ctx = lsListCtx;
  const box = document.getElementById('lsTripChosen');
  const input = document.getElementById('lsTripPlace');
  if (!ctx || !box) return;
  const pl = ctx.trip && ctx.trip.place;
  box.classList.toggle('hidden', !pl);
  input.classList.toggle('hidden', !!pl);
  box.innerHTML = pl ? `<span class="ls-trip-pin">${wxIcon('pin')}</span><span class="min-w-0 flex-1"><b>${escapeHtml(pl.title)}</b>${pl.addition ? `<small>${escapeHtml(pl.addition)}</small>` : ''}</span><button type="button" class="fam-x" data-tripclear="1" aria-label="${escapeHtml(tk('wx.changeDestination'))}">×</button>` : '';
}
function lsTripDays() {
  const ctx = lsListCtx;
  if (!ctx || !ctx.trip) return;
  const a = ctx.trip.from, b = ctx.trip.to;
  const el = document.getElementById('lsListDays');
  if (a && b && b >= a && el && !document.getElementById('lsListDaysWrap').classList.contains('hidden')) el.value = String(Math.min(99, daysBetweenDateStrs(a, b) + 1));
}
async function lsTripSearch(q) {
  const seq = ++lsTripSugSeq;
  const box = document.getElementById('lsTripSug');
  try {
    const res = await apiFetch('/api/pinn/residence/search?wide=1&q=' + encodeURIComponent(q), { cache: 'no-store' });
    const body = await res.json().catch(() => ({}));
    if (seq !== lsTripSugSeq) return;
    lsTripHits = Array.isArray(body.results) ? body.results : [];
    box.innerHTML = lsTripHits.length ? lsTripHits.map((h, i) => `<button type="button" class="home-sug-row" data-triphit="${i}"><span>${wxIcon('pin')}</span><span class="min-w-0"><b>${escapeHtml(h.title)}</b><span class="home-sug-z">${escapeHtml(h.addition || '')}</span></span></button>`).join('')
      : `<p class="home-sug-msg">${escapeHtml(body.error || tk('wx.noMatchingPlaceFound'))}</p>`;
  } catch (e) {
    if (seq === lsTripSugSeq) box.innerHTML = ('<p class="home-sug-msg">' + tk('wx.placeSearchNotPossible') + '</p>');
  }
}
async function lsTripPreview() {
  const ctx = lsListCtx;
  const box = document.getElementById('lsTripWx');
  if (!ctx || !box || !ctx.trip) return;
  const tp = ctx.trip;
  const tipsWrap = document.getElementById('lsTripTipsWrap');
  if (!tp.place || !tp.from) { box.classList.add('hidden'); box.innerHTML = ''; tipsWrap.classList.add('hidden'); tipsWrap.classList.remove('flex'); return; }
  const to = tp.to && tp.to >= tp.from ? tp.to : tp.from;
  const seq = ++lsTripWxSeq;
  box.classList.remove('hidden');
  const cached = tripCached(tp.place, tp.from, to);
  const draw = (data, err) => {
    if (seq !== lsTripWxSeq) return;
    const sum = tripSummary(data);
    if (!sum) { box.innerHTML = `<span class="text-ink/50">${escapeHtml(err || (data && data.over ? tk('wx.datesPast') : tk('wx.loadingHolidayWeather')))}</span>`; return; }
    box.innerHTML = `<span class="ls-trip-wx-ic">${weatherIconForCode(sum.code)}</span><span class="min-w-0 flex-1"><b>${tDeg(sum.max)}</b> / ${tDeg(sum.min)} · <span>${sum.rainDays ? sum.rainDays + (sum.rainDays === 1 ? (' ' + tk('wx.rainyDay')) : (' ' + tk('wx.rainyDays'))) : tk('wx.dry')}</span><small>${tk('wx.forecastTrip')}</small></span>`;
    const tips = tripPackTips(sum);
    const show = ctx.mode === 'new' && tips.length > 0;
    tipsWrap.classList.toggle('hidden', !show);
    tipsWrap.classList.toggle('flex', show);
    ctx.tripTips = tips;
  };
  draw(cached);
  try { draw(await tripWeatherFetch(tp.place, tp.from, to)); }
  catch (e) { draw(cached, e.message); }
}
(function lsTripWire() {
  const input = document.getElementById('lsTripPlace');
  if (!input) return;
  input.addEventListener('input', () => {
    clearTimeout(lsTripSugTimer);
    const q = input.value.trim();
    if (q.length < 3) { document.getElementById('lsTripSug').innerHTML = ''; return; }
    lsTripSugTimer = setTimeout(() => lsTripSearch(q), 320);
  });
  document.getElementById('lsTripSug').addEventListener('click', (e) => {
    const b = e.target.closest('[data-triphit]');
    const ctx = lsListCtx;
    if (!b || !ctx || !ctx.trip) return;
    const h = lsTripHits[Number(b.dataset.triphit)];
    if (!h) return;
    ctx.trip.place = { title: h.city && h.title !== h.city && !/\d/.test(h.title) ? h.title : (h.title || h.city), addition: h.addition || '', lat: h.lat, lon: h.lon, country: h.country || '' };
    document.getElementById('lsTripSug').innerHTML = '';
    input.value = '';
    lsTripDrawChosen();
    const nameEl = document.getElementById('lsListName');
    if (ctx.mode === 'new' && nameEl && (ctx.nameAuto || !nameEl.value.trim())) {
      const y = (ctx.trip.from || isoDate(new Date())).slice(0, 4);
      nameEl.value = ctx.trip.place.title + ' ' + y;
    }
    lsTripPreview();
  });
  document.getElementById('lsTripChosen').addEventListener('click', (e) => {
    if (!e.target.closest('[data-tripclear]') || !lsListCtx || !lsListCtx.trip) return;
    lsListCtx.trip.place = null;
    lsTripDrawChosen();
    lsTripPreview();
    setTimeout(() => input.focus(), 30);
  });
  ['lsTripFrom', 'lsTripTo'].forEach(id => document.getElementById(id).addEventListener('change', () => {
    const ctx = lsListCtx;
    if (!ctx || !ctx.trip) return;
    ctx.trip.from = document.getElementById('lsTripFrom').value || '';
    ctx.trip.to = document.getElementById('lsTripTo').value || '';
    if (ctx.trip.from && ctx.trip.to && ctx.trip.to < ctx.trip.from) { ctx.trip.to = ctx.trip.from; document.getElementById('lsTripTo').value = ctx.trip.from; }
    if (id === 'lsTripFrom' && ctx.trip.from && !ctx.trip.to) document.getElementById('lsTripTo').min = ctx.trip.from;
    lsTripDays();
    lsTripPreview();
  }));
})();
// When saving a packing list: take over destination & period
function lsTripData() {
  const ctx = lsListCtx;
  if (!ctx || ctx.type !== 'pack' || !ctx.trip) return null;
  const tp = ctx.trip;
  if (!tp.place || !tp.from) return tp.from ? { dateOnly: tp.from } : null;
  return { place: { title: tp.place.title, addition: tp.place.addition || '', lat: Number(tp.place.lat), lon: Number(tp.place.lon), country: tp.place.country || '' }, from: tp.from, to: tp.to && tp.to >= tp.from ? tp.to : tp.from };
}
// Map in the packing list
function lsTripCardHtml(l) {
  if (!tripValid(l)) return '';
  const data = tripCached(l.trip.place, l.trip.from, tripTo(l));
  const sum = tripSummary(data);
  const past = tripTo(l) < isoDate(new Date());
  if (!data && !past) tripWeather(l).then(() => { if (listsDetailId === l.id) { const x = lsGetList(l.id); if (x) lsRenderDetail(x); } }).catch(() => { /* offline */ });
  const tips = sum ? tripMissingTips(l, sum) : [];
  return `<button type="button" class="ls-trip-card sky-${sum ? sum.sky : 'part'}" data-tripwx="${escapeHtml(l.id)}">
    <span class="ls-trip-card-ic">${sum ? weatherIconForCode(sum.code) : wxIcon('suitcase')}</span>
    <span class="min-w-0 flex-1"><b>${wxIcon('pin')} ${escapeHtml(tripName(l))}</b><small>${escapeHtml(tripRangeText(l))} · ${escapeHtml(past ? tk('wx.over') : tripWhenText(l))}</small>
      ${sum ? `<small class="ls-trip-card-w"><b>${tDeg(sum.max)}</b> / ${tDeg(sum.min)} · <span>${sum.rainDays ? sum.rainDays + (sum.rainDays === 1 ? (' ' + tk('wx.rainyDay')) : (' ' + tk('wx.rainyDays'))) : tk('wx.dry')}</span></small>` : ''}</span>
    <span class="ls-trip-card-go">${tips.length ? `<span class="ls-trip-badge">${wxIcon('backpack')} ${tips.length}</span>` : ''}›</span>
  </button>`;
}
(function lsTripCardWire() {
  const meta = document.getElementById('listsDetailMeta');
  if (!meta) return;
  meta.addEventListener('click', (e) => {
    const b = e.target.closest('[data-tripwx]');
    if (b) wxOpen(b.dataset.tripwx);
  });
})();

/* ---------- Weekly preview: holiday (the pets come from the add-on "Pets" since 1.173.0) ---------- */
async function abTripCardsHtml(mondayIso, endIso) {
  let trips = [];
  try { trips = tripList().filter(l => l.trip.from <= endIso && tripTo(l) >= mondayIso); } catch (e) { trips = []; }
  if (!trips.length) return '';
  const out = [];
  for (const l of trips) {
    let data = tripCached(l.trip.place, l.trip.from, tripTo(l));
    try {
      data = await Promise.race([tripWeather(l), new Promise(res => setTimeout(() => res(data), 6000))]);
    } catch (e) { /* offline: last state */ }
    const sum = tripSummary(data);
    const from = l.trip.from < mondayIso ? mondayIso : l.trip.from;
    const to = tripTo(l) > endIso ? endIso : tripTo(l);
    const days = data && Array.isArray(data.days) ? data.days.filter(d => d.date >= from && d.date <= to && d.max != null) : [];
    const range = abFmt(l.trip.from, { day: 'numeric', month: 'short' }) + (tripTo(l) !== l.trip.from ? ' – ' + abFmt(tripTo(l), { day: 'numeric', month: 'short' }) : '');
    let line = '';
    if (sum) {
      const bits = [`Ø ${tDeg(sum.max)} / ${tDeg(sum.min)}`, sum.rainDays ? abT(sum.rainDays === 1 ? 'tripRainDay' : 'tripRainDays', { n: sum.rainDays }) : abT('tripDry')];
      if (sum.sun != null) bits.push(abT('tripSun', { h: window.PINN_REGION ? PINN_REGION.dec(String(sum.sun)) : String(sum.sun) }));
      line = bits.join(' · ');
    }
    out.push(`<div class="ab-card ab-trip"><div class="ab-h2">${wxIcon('suitcase')} ${abEsc(abT('sTrip'))}<small>${abEsc(range)}</small></div>
      <div class="ab-trip-head"><span class="ab-trip-ic">${sum ? weatherIconForCode(sum.code) : escapeHtml(l.icon || '🧳')}</span><span><b>${abEsc(tripName(l))}</b>${l.trip.place.addition ? `<small>${abEsc(l.trip.place.addition)}</small>` : ''}</span></div>
      ${line ? `<p class="ab-trip-line">${abEsc(line)}</p>` : `<p class="ab-note">${abEsc(abT('tripOffline'))}</p>`}
      ${days.length ? `<div class="ab-wx">${days.map(d => `<div class="ab-wx-d${wxRainy(d) ? ' rain' : ''}"><span>${abEsc(abFmt(d.date, { weekday: 'short' }))}</span><span class="i">${weatherIconForCode(d.code)}</span><b>${tDeg(d.max)}</b> <span>${d.min != null ? tDeg(d.min) : ''}</span></div>`).join('')}</div>` : ''}
      <div class="ab-foot" style="padding:6px 0 0"><button type="button" class="ab-btn ghost" data-abtrip="${abEsc(l.id)}">${wxIcon('part')} ${abEsc(abT('tripMore'))}</button></div>
    </div>`);
  }
  return out.join('');
}
(function abTripWire() {
  const ov = document.getElementById('abOverlay');
  if (!ov) return;
  ov.addEventListener('click', (e) => {
    const b = e.target.closest('[data-abtrip]');
    if (!b) return;
    abClose();
    wxOpen(b.dataset.abtrip);
  });
})();

/* ---------- Wiring ---------- */
(function wireFamily() {
  const pane = document.getElementById('famPane');
  // Clicks of the tab "Location" (map, sharing, way home …) and of its popups are handled by the add-on "Location" itself
  // (capture listeners on #famPane, #famModalBody and #famModal2Body, since 1.175.0)
  pane.addEventListener('click', (e) => {
    // quick cards ("go to the tab …") and rows that open an emergency pass (also inside the panes of the add-ons)
    const go = e.target.closest('[data-famtabgo]');
    if (go) { famSetTab(go.dataset.famtabgo); return; }
    const passRow = e.target.closest('[data-fampass]');
    if (passRow) { famOpenPass(passRow.dataset.fampass); return; }
    const sosBtn = e.target.closest('[data-sosopen]');
    if (sosBtn) { sosOpen(sosBtn.dataset.sosopen); return; }
    const open = e.target.closest('[data-famopen]');
    if (open) { famOpenMember(open.dataset.famopen); return; }
    const act = e.target.closest('[data-famact]');
    if (!act) return;
    switch (act.dataset.famact) {
      case 'back':
        if (famDetailId && famDetailMode === 'pass' && famPassFrom === 'profile') famDetailMode = 'profile';
        else famDetailId = null;
        renderFamily();
        if (famPollWanted()) famStartPolling();
        { const sc = document.getElementById('famScroll'); if (sc) sc.scrollTop = 0; }
        break;
      case 'pass': famDetailMode = 'pass'; famPassFrom = 'profile'; renderFamily(); { const sc = document.getElementById('famScroll'); if (sc) sc.scrollTop = 0; } break;
      case 'edit': famOpenEdit(famDetailId); break;
      case 'sos': famSosPress(); break;
    }
  });

  const body = document.getElementById('famModalBody');
  const body2 = document.getElementById('famModal2Body');
  const onModalClick = (e) => {
    const cp = e.target.closest('[data-famcopy]');
    if (cp) { famCopy(cp.dataset.famcopy); return; }
    const add = e.target.closest('[data-famadd]');
    if (add && famModalState) {
      famSyncLists();
      if (add.dataset.famadd === 'med') famModalState.meds.push({ name: '', dose: '' });
      else famModalState.contacts.push({ name: '', relation: '', phone: '' });
      famRenderLists();
      return;
    }
    const rm = e.target.closest('[data-famrm]');
    if (rm && famModalState) {
      famSyncLists();
      const i = Number(rm.dataset.i);
      if (rm.dataset.famrm === 'med') famModalState.meds.splice(i, 1);
      else famModalState.contacts.splice(i, 1);
      famRenderLists();
      return;
    }
    const act = e.target.closest('[data-famact]');
    if (!act) return;
    switch (act.dataset.famact) {
      case 'cancel': attemptCloseModal('famModal', famCloseModal); break;
      case 'cancel2': famCloseModal2(); break;
      case 'savepass': famSavePass(); break;
      case 'clearpass': famClearPass(); break;
    }
  };
  body.addEventListener('click', onModalClick);
  body2.addEventListener('click', onModalClick);
  document.getElementById('famLocationGear').addEventListener('click', () => paCall('location.openSettings'));
  document.getElementById('famTabs').addEventListener('click', (e) => {
    const b = e.target.closest('[data-famtab]');
    if (b) famSetTab(b.dataset.famtab);
  });

  document.getElementById('famModalClose').addEventListener('click', () => attemptCloseModal('famModal', famCloseModal));
  document.getElementById('famModal2Close').addEventListener('click', famCloseModal2);
  wireModalOutsideClick('famModal', famCloseModal);
  wireModalOutsideClick('famModal2', famCloseModal2);
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('family');
