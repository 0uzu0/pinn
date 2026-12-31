/* pinn. – js/familymap.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Location and map (split out of js/family.js in 2.9.9.1, otherwise unchanged): sharing the own location,
   the add-on "location", live positions and polling, the map drawn by pinn. itself from OpenStreetMap
   tiles through the own server, places and devices. All names start with fam… / loc….

   Loads right before js/family.js (and before js/familysos.js): nothing here runs while the file loads,
   but the wiring at the end of js/family.js starts the polling while it loads. */
/* ---------- Location (add-on "location" since 1.175.0) ----------
   The core asks the add-on only through its services; without it they return nothing. famStartPolling, famStopPolling,
   famRefreshLive and famHomePoint keep their names: other parts of pinn. and the published add-on "Pets" call them. */
function famStartPolling() { if (typeof paCall === 'function') paCall('location.startPolling'); }
function famStopPolling() { if (typeof paCall === 'function') paCall('location.stopPolling'); }
// Home for maps (SOS popup, way home): from the location data, otherwise from Settings → Home
function famHomePoint() {
  const p = typeof paCall === 'function' ? paCall('location.homePoint') : null;
  if (p && isFinite(p.lat)) return p;
  return homeInfo && isFinite(homeInfo.lat) ? homeInfo : null;
}
// Location card of a person (profile, emergency pass) and "live" marker – only with the add-on
function famDetailLocHtml(m) { return (m && famLocationAllowed() && paCall('location.memberCard', m)) || ''; }
function famMemberLive(memberId) { return famLocationAllowed() && paCall('location.memberLive', memberId) === true; }
// Parts of the page that change with new locations or an SOS (without rebuilding the map)
function famRefreshLive() {
  if (currentView !== 'family') return;
  const grid = document.getElementById('famGrid');
  if (grid) grid.innerHTML = members.map(famPersonHtml).join('');
  const loc = document.getElementById('famDetailLoc');
  if (loc && famDetailId) loc.innerHTML = famDetailLocHtml(memberById(famDetailId));
  const ping = document.getElementById('famDetailPing');
  if (ping && famDetailId) ping.classList.toggle('hidden', !famMemberLive(famDetailId));
  if (typeof paCall === 'function') paCall('location.refreshLive');
}

/* ==========================================================
   Map (drawn by pinn. itself, OpenStreetMap tiles via the own server)
   ========================================================== */
function famCreateMap(host, opts) {
  opts = opts || {};
  const TS = 256;
  const el = document.createElement('div');
  el.className = 'fm-map';
  el.setAttribute('data-allow-doubletap', '');
  el.innerHTML = `<div class="fm-pane"><div class="fm-tiles"></div><svg class="fm-svg" xmlns="http://www.w3.org/2000/svg"></svg><div class="fm-marks"></div></div>
    <div class="fm-ctrl">
      <button type="button" data-fm="in" aria-label="${escapeHtml(tk('family.enlarge'))}">+</button>
      <button type="button" data-fm="out" aria-label="${escapeHtml(tk('family.zoomOut'))}">−</button>
      ${opts.fullBtn ? ('<button type="button" data-fm="full" aria-label="' + escapeHtml(tk('family.fullScreen')) + '" title="' + escapeHtml(tk('family.fullScreen')) + '">⤢</button>') : ''}
      ${opts.fitBtn ? ('<button type="button" data-fm="fit" aria-label="' + escapeHtml(tk('family.showAll')) + '" title="' + escapeHtml(tk('family.showAll')) + '">📍</button>') : ''}
      ${opts.centerBtn ? '<button type="button" data-fm="me" class="fm-me hidden" aria-label="' + escapeHtml(tk('family.toFollowed')) + '" title="' + escapeHtml(tk('family.toFollowed')) + '">◎</button>' : ''}
    </div>
    <div class="fm-attr">© OpenStreetMap</div>`;
  host.appendChild(el);
  const pane = el.querySelector('.fm-pane');
  const tilesEl = el.querySelector('.fm-tiles');
  const svg = el.querySelector('.fm-svg');
  const marksEl = el.querySelector('.fm-marks');
  const st = { z: 13, cx: 0, cy: 0, w: 1, h: 1 };
  const tiles = new Map();
  let markers = [];   // { id, lat, lon, el }
  let circles = [];   // { lat, lon, r, color }
  let line = [];      // [[lat, lon], ...]
  const clampZ = z => Math.max(3, Math.min(19, Math.round(z)));
  const proj = (lat, lon, z) => {
    const s = TS * Math.pow(2, z);
    const r = Math.max(-85.05, Math.min(85.05, lat)) * Math.PI / 180;
    return [(lon + 180) / 360 * s, (1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * s];
  };
  const unproj = (x, y, z) => {
    const s = TS * Math.pow(2, z);
    const n = Math.PI - 2 * Math.PI * y / s;
    return [180 / Math.PI * Math.atan(0.5 * (Math.exp(n) - Math.exp(-n))), x / s * 360 - 180];
  };
  function measure() { st.w = el.clientWidth || 1; st.h = el.clientHeight || 1; }
  function toScreen(lat, lon) { const p = proj(lat, lon, st.z); return [p[0] - st.cx + st.w / 2, p[1] - st.cy + st.h / 2]; }
  function toLatLon(sx, sy) { return unproj(st.cx - st.w / 2 + sx, st.cy - st.h / 2 + sy, st.z); }
  function renderTiles() {
    const z = st.z, n = Math.pow(2, z);
    const left = st.cx - st.w / 2, top = st.cy - st.h / 2;
    const x0 = Math.floor(left / TS), x1 = Math.floor((left + st.w) / TS);
    const y0 = Math.max(0, Math.floor(top / TS)), y1 = Math.min(n - 1, Math.floor((top + st.h) / TS));
    const want = new Set();
    for (let tx = x0; tx <= x1; tx++) {
      for (let ty = y0; ty <= y1; ty++) {
        const wx = ((tx % n) + n) % n;
        const key = z + '/' + tx + '/' + ty;
        want.add(key);
        let img = tiles.get(key);
        if (!img) {
          img = document.createElement('img');
          img.className = 'fm-tile';
          img.alt = '';
          img.draggable = false;
          img.decoding = 'async';
          img.onerror = () => { if (!img.dataset.fb) { img.dataset.fb = '1'; img.src = `https://tile.openstreetmap.org/${z}/${wx}/${ty}.png`; } };
          img.src = `/api/pinn/map/tile/${z}/${wx}/${ty}`;
          tilesEl.appendChild(img);
          tiles.set(key, img);
        }
        img.style.transform = `translate(${Math.round(tx * TS - left)}px, ${Math.round(ty * TS - top)}px)`;
      }
    }
    tiles.forEach((img, key) => { if (!want.has(key)) { img.remove(); tiles.delete(key); } });
  }
  function metersToPx(m, lat) { return m / (156543.03392 * Math.cos(lat * Math.PI / 180) / Math.pow(2, st.z)); }
  function renderOverlay() {
    svg.setAttribute('width', st.w);
    svg.setAttribute('height', st.h);
    let html = '';
    circles.forEach(c => {
      const p = toScreen(c.lat, c.lon);
      const r = Math.max(4, metersToPx(c.r, c.lat));
      html += `<circle cx="${p[0].toFixed(1)}" cy="${p[1].toFixed(1)}" r="${r.toFixed(1)}" fill="${c.color}" fill-opacity="0.12" stroke="${c.color}" stroke-opacity="0.7" stroke-width="2" stroke-dasharray="${c.dash ? '6 5' : ''}"></circle>`;
    });
    if (line.length > 1) {
      const pts = line.map(q => toScreen(q[0], q[1])).map(p => p[0].toFixed(1) + ',' + p[1].toFixed(1)).join(' ');
      html += `<polyline points="${pts}" fill="none" stroke="#ffffff" stroke-opacity="0.9" stroke-width="7" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
      html += `<polyline points="${pts}" fill="none" stroke="${opts.lineColor || '#00374A'}" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"></polyline>`;
      const s = toScreen(line[0][0], line[0][1]);
      html += `<circle cx="${s[0].toFixed(1)}" cy="${s[1].toFixed(1)}" r="5" fill="#fff" stroke="${opts.lineColor || '#00374A'}" stroke-width="3"></circle>`;
    }
    svg.innerHTML = html;
    markers.forEach(mk => {
      const p = toScreen(mk.lat, mk.lon);
      mk.el.style.left = Math.round(p[0]) + 'px';
      mk.el.style.top = Math.round(p[1]) + 'px';
    });
  }
  function render() { measure(); renderTiles(); renderOverlay(); }
  function setView(lat, lon, z) {
    if (z != null) st.z = clampZ(z);
    const p = proj(lat, lon, st.z);
    st.cx = p[0]; st.cy = p[1];
    render();
  }
  function zoomAt(sx, sy, dz) {
    const nz = clampZ(st.z + dz);
    if (nz === st.z) return;
    const wx = st.cx - st.w / 2 + sx, wy = st.cy - st.h / 2 + sy;
    const f = Math.pow(2, nz - st.z);
    st.z = nz;
    st.cx = wx * f - (sx - st.w / 2);
    st.cy = wy * f - (sy - st.h / 2);
    render();
  }
  function fit(points, maxZ) {
    measure();
    const pts = (points || []).filter(p => p && isFinite(p[0]) && isFinite(p[1]));
    if (!pts.length) return false;
    if (pts.length === 1) { setView(pts[0][0], pts[0][1], Math.min(maxZ || 16, 16)); return true; }
    let z = maxZ || 17;
    for (; z > 3; z--) {
      const ps = pts.map(p => proj(p[0], p[1], z));
      const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
      if (Math.max(...xs) - Math.min(...xs) <= st.w - 90 && Math.max(...ys) - Math.min(...ys) <= st.h - 110) break;
    }
    const ps = pts.map(p => proj(p[0], p[1], z));
    const xs = ps.map(p => p[0]), ys = ps.map(p => p[1]);
    st.z = z;
    st.cx = (Math.max(...xs) + Math.min(...xs)) / 2;
    st.cy = (Math.max(...ys) + Math.min(...ys)) / 2 - 12;
    render();
    return true;
  }
  function setMarkers(list) {
    marksEl.innerHTML = '';
    markers = (list || []).map(m => {
      const d = document.createElement('div');
      d.className = 'fm-mk-wrap ' + (m.cls || '');
      if (m.id) d.dataset.mk = m.id;
      d.innerHTML = m.html;
      marksEl.appendChild(d);
      return { id: m.id, lat: m.lat, lon: m.lon, el: d };
    });
    renderOverlay();
  }
  function setCircles(list) { circles = list || []; renderOverlay(); }
  function setLine(list) { line = list || []; renderOverlay(); }

  // Controls: drag, two-finger zoom, mouse wheel, double tap
  const ptrs = new Map();
  let drag = null, pinch = null, moved = false, downTarget = null, lastTap = 0, wheelAt = 0;
  const rel = (x, y) => { const r = el.getBoundingClientRect(); return [x - r.left, y - r.top]; };
  el.addEventListener('pointerdown', (ev) => {
    if (ev.target.closest('.fm-ctrl')) return;
    try { el.setPointerCapture(ev.pointerId); } catch (e) { /* ignore */ }
    ptrs.set(ev.pointerId, rel(ev.clientX, ev.clientY));
    if (ptrs.size === 1) {
      drag = { p: rel(ev.clientX, ev.clientY), cx: st.cx, cy: st.cy };
      moved = false;
      downTarget = ev.target;
    } else if (ptrs.size === 2) {
      const [a, b] = [...ptrs.values()];
      pinch = { d: Math.hypot(a[0] - b[0], a[1] - b[1]) || 1, c0: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], c: null, s: 1, z: st.z, cx: st.cx, cy: st.cy };
      pinch.c = pinch.c0;
      drag = null;
      moved = true;
    }
  });
  el.addEventListener('pointermove', (ev) => {
    if (!ptrs.has(ev.pointerId)) return;
    const p = rel(ev.clientX, ev.clientY);
    ptrs.set(ev.pointerId, p);
    if (pinch && ptrs.size >= 2) {
      const [a, b] = [...ptrs.values()];
      pinch.s = (Math.hypot(a[0] - b[0], a[1] - b[1]) || 1) / pinch.d;
      pinch.c = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      pane.style.transformOrigin = `${pinch.c0[0]}px ${pinch.c0[1]}px`;
      pane.style.transform = `translate(${pinch.c[0] - pinch.c0[0]}px, ${pinch.c[1] - pinch.c0[1]}px) scale(${pinch.s})`;
      return;
    }
    if (!drag) return;
    const dx = p[0] - drag.p[0], dy = p[1] - drag.p[1];
    if (!moved && Math.abs(dx) + Math.abs(dy) > 6) { moved = true; if (opts.onUserMove) opts.onUserMove(); }
    if (moved) { st.cx = drag.cx - dx; st.cy = drag.cy - dy; renderTiles(); renderOverlay(); }
  });
  const up = (ev) => {
    if (!ptrs.has(ev.pointerId)) return;
    ptrs.delete(ev.pointerId);
    if (pinch) {
      if (ptrs.size < 2) {
        const dz = Math.round(Math.log2(pinch.s || 1));
        const nz = clampZ(pinch.z + dz);
        const f = Math.pow(2, nz - pinch.z);
        const wx = pinch.cx - st.w / 2 + pinch.c0[0], wy = pinch.cy - st.h / 2 + pinch.c0[1];
        st.z = nz;
        st.cx = wx * f - (pinch.c[0] - st.w / 2);
        st.cy = wy * f - (pinch.c[1] - st.h / 2);
        pane.style.transform = '';
        pinch = null;
        drag = null;
        render();
        if (opts.onUserMove) opts.onUserMove();
      }
      return;
    }
    if (ptrs.size === 0 && drag) {
      if (!moved && ev.type === 'pointerup') {
        const p = rel(ev.clientX, ev.clientY);
        const now = Date.now();
        const mk = downTarget && downTarget.closest ? downTarget.closest('[data-mk]') : null;
        if (now - lastTap < 300) { zoomAt(p[0], p[1], 1); lastTap = 0; }
        else {
          lastTap = now;
          if (mk && opts.onMarker) opts.onMarker(mk.dataset.mk);
          else if (opts.onTap) { const ll = toLatLon(p[0], p[1]); opts.onTap(ll[0], ll[1]); }
        }
      }
      drag = null;
    }
  };
  el.addEventListener('pointerup', up);
  el.addEventListener('pointercancel', up);
  el.addEventListener('wheel', (ev) => {
    ev.preventDefault();
    const now = Date.now();
    if (now - wheelAt < 220) return;
    wheelAt = now;
    const p = rel(ev.clientX, ev.clientY);
    zoomAt(p[0], p[1], ev.deltaY < 0 ? 1 : -1);
    if (opts.onUserMove) opts.onUserMove();
  }, { passive: false });
  el.querySelector('.fm-ctrl').addEventListener('click', (ev) => {
    const b = ev.target.closest('[data-fm]');
    if (!b) return;
    ev.stopPropagation();
    if (b.dataset.fm === 'in') zoomAt(st.w / 2, st.h / 2, 1);
    else if (b.dataset.fm === 'out') zoomAt(st.w / 2, st.h / 2, -1);
    else if (b.dataset.fm === 'full') setFull(!full);
    else if (b.dataset.fm === 'fit' && opts.onFit) opts.onFit();
    else if (b.dataset.fm === 'me' && opts.onCenter) opts.onCenter();
  });
  // Full screen (opts.fullBtn, since 2.8.0): the map moves into a popup of its own with a close button and comes back afterwards.
  // opts.onFull(open, { box, top, bottom }) may put own controls above (top) and below (bottom) the map; opts.fullZ = level.
  let full = null, fullHome = null;
  const fullKey = (ev) => { if (ev.key === 'Escape') setFull(false); };
  function setFull(on) {
    if (!!on === !!full) return;
    if (on) {
      full = document.createElement('div');
      full.className = 'fixed inset-0 fm-full';
      if (opts.fullZ) full.style.zIndex = String(opts.fullZ);
      full.innerHTML = '<div class="fm-full-top"><div class="fm-full-slot"></div><button type="button" class="fm-full-x">✕</button></div><div class="fm-full-bottom"></div>';
      const x = full.querySelector('.fm-full-x');
      x.setAttribute('aria-label', tk('common.close'));
      x.title = tk('common.close');
      x.addEventListener('click', () => setFull(false));
      fullHome = document.createComment('map');
      el.replaceWith(fullHome);
      full.insertBefore(el, full.firstChild);
      document.body.appendChild(full);
      document.addEventListener('keydown', fullKey);
      if (opts.onFull) opts.onFull(true, { box: full, top: full.querySelector('.fm-full-slot'), bottom: full.querySelector('.fm-full-bottom') });
    } else {
      document.removeEventListener('keydown', fullKey);
      fullHome.replaceWith(el);
      full.remove();
      full = null; fullHome = null;
      if (opts.onFull) opts.onFull(false, null);
    }
    render();
  }
  let ro = null;
  try { ro = new ResizeObserver(() => render()); ro.observe(el); } catch (e) { window.addEventListener('resize', render); }
  measure();
  return {
    el, setView, fit, setMarkers, setCircles, setLine, render, zoomAt,
    showCenter(on) { const b = el.querySelector('[data-fm="me"]'); if (b) b.classList.toggle('hidden', !on); },
    center() { return unproj(st.cx, st.cy, st.z); },
    zoom() { return st.z; },
    setFull, isFull() { return !!full; },
    destroy() { setFull(false); try { if (ro) ro.disconnect(); } catch (e) { /* ignore */ } el.remove(); },
  };
}

/* ==========================================================
   Display
   ========================================================== */
function renderFamily() {
  const pane = document.getElementById('famPane');
  if (!pane) return;
  if ((famTab === 'school' || famTab === 'pets' || famTab === 'location') && !famAddonTab(famTab)) famTab = 'overview';
  if (famDetailId && !memberById(famDetailId)) famDetailId = null;
  document.querySelectorAll('.fam-tab-btn').forEach(b => {
    b.classList.toggle('active', !famDetailId && b.dataset.famtab === famTab);
    if (b.dataset.famtab === 'location') b.classList.toggle('hidden', !famLocationAllowed());
    // "Health" with the add-on, "Emergency" without it (emergency numbers and emergency passes stay in pinn., since 1.178.0)
    if (b.dataset.famtab === 'health') {
      const key = famHealthOn() ? 'gh.title' : 'family.emergency';
      if (b.dataset.tk !== key) { b.dataset.tk = key; b.textContent = tk(key); }
    }
  });
  const inLocation = famTab === 'location' && !famDetailId;
  const placesBtn = document.getElementById('famPlacesBtn');
  const setupBtn = document.getElementById('famSetupBtn');
  // since 2.8.0 everything to set stands in Settings → Family → Location (gear); the two buttons only stay for an add-on before 2.1.0
  const gear = famLocationAllowed() && paHas('location.openSettings');
  const gearBtn = document.getElementById('famLocationGear');
  if (gearBtn) gearBtn.classList.toggle('hidden', !inLocation || !gear);
  if (placesBtn) placesBtn.classList.toggle('hidden', gear || !inLocation || !famLocationAllowed() || !famCanEdit());
  if (setupBtn) setupBtn.classList.toggle('hidden', gear || !inLocation || !isCurrentUserAdmin());
  paCall('school.syncTasks');
  // Locked area (js/menulock.js, since 1.168.0): lock card instead of the content; Health also covers the emergency pass
  const subLock = (sub) => typeof mlsSubLocked === 'function' && mlsSubLocked('family', sub);
  if (famDetailId) {
    const m = memberById(famDetailId);
    if (famDetailMode === 'pass' && subLock('health')) pane.innerHTML = mlsLockedPaneHtml('family', 'health');
    else pane.innerHTML = famDetailMode === 'pass' ? famDetailHtml(m) : famProfileHtml(m);
  } else if (famTab !== 'overview' && subLock(famTab)) {
    pane.innerHTML = mlsLockedPaneHtml('family', famTab);
  } else if (famAddonTab(famTab)) {
    // School & daycare, Pets (add-ons since 1.173.0), Location (since 1.175.0): the add-on draws the tab and wires it itself
    pane.innerHTML = paCall('family.pane.' + famTab) || '';
    paCall('family.shown.' + famTab);
  } else if (famTab === 'health') {
    // Health (since 1.149.0, add-on "health" since 1.178.0) – without the add-on the tab shows what it was before 1.149:
    // emergency numbers, the emergency pass of every person and the emergency passes of the pets
    if (famHealthOn()) {
      pane.innerHTML = paCall('family.pane.health') || '';
      paCall('family.shown.health');
    } else {
      pane.innerHTML = famEmergencyPaneHtml();
    }
  } else {
    pane.innerHTML = famHomeHtml();
    sosBelowWire(pane, 'family');
  }
  famRefreshLive();
}

function famPersonHtml(m) {
  // location line and "live" marker from the add-on "Location" ({ live, sub } – sub empty: nothing to report)
  const li = famLocationAllowed() ? (paCall('location.personInfo', m) || null) : null;
  const live = !!(li && li.live);
  let sub = li && li.sub ? li.sub : '';
  if (!sub && famPass(m.id)) sub = tk('family.emergencyCard');
  const sosA = sosActiveFor(m.id);
  if (sosA) sub = tk('family.sosActive');
  return `<button type="button" class="fam-person${sosA ? ' sos' : ''}" data-${sosA ? 'sosopen' : 'famopen'}="${famAttr(sosA ? sosA.id : m.id)}" style="--fam:${famAttr(famColor(m))}">
    <span class="fam-ava">${famAvatarInner(m)}${live ? ('<span class="fam-ping" title="' + escapeHtml(tk('family.liveLocation')) + '"></span>') : ''}</span>
    <span class="fam-name">${escapeHtml(memberLabel(m))}</span>
    <span class="fam-sub">${escapeHtml(sub)}</span>
  </button>`;
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('familymap');
