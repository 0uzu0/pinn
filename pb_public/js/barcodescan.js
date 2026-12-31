/* pinn. – js/barcodescan.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Barcode (split out of js/pantry2.js in 2.9.9.1, otherwise unchanged): the barcode under an item,
   EAN-13 / EAN-8 / UPC-A detection written from scratch (no third-party code), the scanner window with
   its camera, and reading a barcode from a photo. All names start with pantryScan… / pantryBarcode….

   Loads right before js/pantry2.js: the wiring of the pantry (in js/pantry2.js) binds the scanner
   buttons while it loads, so these functions have to exist by then. Nothing here runs while the file
   loads. */
/* ---------- Barcodes on the item ---------- */
function pantryNormCode(raw) {
  let c = String(raw || '').replace(/\D/g, '');
  if (c.length === 12) c = '0' + c; // UPC-A = EAN-13 with a leading 0
  return /^\d{8}$|^\d{13}$|^\d{14}$/.test(c) ? c : '';
}
function pantryCodeValid(c) {
  if (!/^\d{8}$|^\d{13}$|^\d{14}$/.test(c)) return false;
  const d = c.split('').map(Number);
  const check = d.pop();
  let sum = 0;
  d.reverse().forEach((v, i) => { sum += v * (i % 2 === 0 ? 3 : 1); });
  return (10 - (sum % 10)) % 10 === check;
}
function pantryItemByBarcode(code) {
  return code ? pantryItems.find(p => Array.isArray(p.barcodes) && p.barcodes.includes(code)) || null : null;
}
function pantryAttachBarcode(p, code) {
  if (!code) return p;
  const list = Array.isArray(p.barcodes) ? p.barcodes.filter(x => x !== code) : [];
  return { ...p, barcodes: [code, ...list].slice(0, 12) };
}
function renderPantryBarcodeList() {
  const wrap = document.getElementById('pantryBarcodeWrap');
  const list = document.getElementById('pantryBarcodeList');
  const codes = (pantryDraft && pantryDraft.barcodes) || [];
  wrap.classList.toggle('hidden', !codes.length);
  list.innerHTML = codes.map(c => `<span class="pantry-bc-chip"><span class="tabular-nums">${escapeHtml(c)}</span><button type="button" class="pantry-bc-rm" data-code="${escapeHtml(c)}" aria-label="${escapeHtml(tk('pantry.removeBarcode'))}">×</button></span>`).join('');
  list.querySelectorAll('.pantry-bc-rm').forEach(b => b.addEventListener('click', () => {
    pantryDraft.barcodes = pantryDraft.barcodes.filter(x => x !== b.dataset.code);
    renderPantryBarcodeList();
  }));
}

/* ---------- Barcode detection (EAN-13 / EAN-8 / UPC-A) without third-party code ----------
   A few image rows in the middle of the picture are read horizontally and vertically, converted to
   black/white with a local threshold and compared with the patterns as a sequence of bar widths.
   The check digit has to match; in addition the same code has to be detected twice. */
const PinnEan = (() => {
  const L = [[3, 2, 1, 1], [2, 2, 2, 1], [2, 1, 2, 2], [1, 4, 1, 1], [1, 1, 3, 2], [1, 2, 3, 1], [1, 1, 1, 4], [1, 3, 1, 2], [1, 2, 1, 3], [3, 1, 1, 2]];
  const G = L.map(w => w.slice().reverse());
  const PARITY = ['LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG', 'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL'];
  function digit(runs, i, withG) {
    const a = runs[i], b = runs[i + 1], c = runs[i + 2], d = runs[i + 3];
    const sum = a + b + c + d;
    if (!sum) return null;
    const f = 7 / sum;
    const n0 = a * f, n1 = b * f, n2 = c * f, n3 = d * f;
    let best = -1, par = 'L', err = 99;
    const test = (tab, p) => {
      for (let k = 0; k < 10; k++) {
        const w = tab[k];
        const e = Math.abs(n0 - w[0]) + Math.abs(n1 - w[1]) + Math.abs(n2 - w[2]) + Math.abs(n3 - w[3]);
        if (e < err) { err = e; best = k; par = p; }
      }
    };
    test(L, 'L');
    if (withG) test(G, 'G');
    return err <= 1.7 ? { d: best, p: par } : null;
  }
  function near(v, m) { return v > m * 0.35 && v < m * 2.1; }
  function ean13At(runs, i) {
    if (i + 59 > runs.length) return null;
    let total = 0;
    for (let k = 0; k < 59; k++) total += runs[i + k];
    const m = total / 95;
    if (i > 0 && runs[i - 1] < m * 2.5) return null; // Quiet zone on the left
    if (i + 59 < runs.length && runs[i + 59] < m * 2.5) return null; // Quiet zone on the right
    for (const g of [0, 1, 2, 27, 28, 29, 30, 31, 56, 57, 58]) if (!near(runs[i + g], m)) return null;
    let parity = '';
    const out = [];
    for (let k = 0; k < 6; k++) {
      const r = digit(runs, i + 3 + k * 4, true);
      if (!r) return null;
      out.push(r.d); parity += r.p;
    }
    for (let k = 0; k < 6; k++) {
      const r = digit(runs, i + 32 + k * 4, false);
      if (!r) return null;
      out.push(r.d);
    }
    const first = PARITY.indexOf(parity);
    if (first < 0) return null;
    const code = String(first) + out.join('');
    return check(code) ? code : null;
  }
  function ean8At(runs, i) {
    if (i + 43 > runs.length) return null;
    let total = 0;
    for (let k = 0; k < 43; k++) total += runs[i + k];
    const m = total / 67;
    if (i > 0 && runs[i - 1] < m * 2.5) return null;
    if (i + 43 < runs.length && runs[i + 43] < m * 2.5) return null;
    for (const g of [0, 1, 2, 19, 20, 21, 22, 23, 40, 41, 42]) if (!near(runs[i + g], m)) return null;
    const out = [];
    for (let k = 0; k < 4; k++) { const r = digit(runs, i + 3 + k * 4, false); if (!r) return null; out.push(r.d); }
    for (let k = 0; k < 4; k++) { const r = digit(runs, i + 24 + k * 4, false); if (!r) return null; out.push(r.d); }
    const code = out.join('');
    return check(code) ? code : null;
  }
  function check(code) {
    const d = code.split('').map(Number);
    const c = d.pop();
    let sum = 0;
    d.reverse().forEach((v, i) => { sum += v * (i % 2 === 0 ? 3 : 1); });
    return (10 - (sum % 10)) % 10 === c;
  }
  // Brightness values of one line -> run lengths (starting with white) -> codes
  function decodeLine(lum) {
    const n = lum.length;
    if (n < 60) return null;
    const B = 12, nb = Math.ceil(n / B);
    const bMin = new Float32Array(nb), bMax = new Float32Array(nb);
    for (let b = 0; b < nb; b++) {
      let mn = 255, mx = 0;
      for (let x = b * B; x < Math.min(n, (b + 1) * B); x++) { const v = lum[x]; if (v < mn) mn = v; if (v > mx) mx = v; }
      bMin[b] = mn; bMax[b] = mx;
    }
    const dark = new Uint8Array(n);
    for (let x = 0; x < n; x++) {
      const b = (x / B) | 0;
      let mn = 255, mx = 0;
      for (let k = Math.max(0, b - 3); k <= Math.min(nb - 1, b + 3); k++) { if (bMin[k] < mn) mn = bMin[k]; if (bMax[k] > mx) mx = bMax[k]; }
      dark[x] = (mx - mn) >= 28 && lum[x] < (mn + mx) / 2 ? 1 : 0;
    }
    const runs = [];
    let cur = 0, len = 0; // starts with white
    for (let x = 0; x < n; x++) {
      if (dark[x] === cur) len++;
      else { runs.push(len); cur = dark[x]; len = 1; }
    }
    runs.push(len);
    // odd indexes = bars
    for (let i = 1; i < runs.length; i += 2) {
      const c = ean13At(runs, i) || ean8At(runs, i);
      if (c) return c;
    }
    return null;
  }
  function scan(img, w, h) {
    const data = img.data;
    const hits = {};
    const lumAt = (x, y) => { const o = (y * w + x) * 4; return data[o] * 0.299 + data[o + 1] * 0.587 + data[o + 2] * 0.114; };
    const tryLine = (lum) => {
      let c = decodeLine(lum);
      if (!c) c = decodeLine(lum.slice().reverse());
      if (c) hits[c] = (hits[c] || 0) + 1;
    };
    const rows = 9;
    for (let k = 0; k < rows; k++) {
      const y = Math.min(h - 2, Math.max(1, Math.round(h * (0.2 + 0.6 * k / (rows - 1)))));
      const lum = new Float32Array(w);
      for (let x = 0; x < w; x++) lum[x] = (lumAt(x, y - 1) + lumAt(x, y) * 2 + lumAt(x, y + 1)) / 4;
      tryLine(lum);
    }
    for (let k = 0; k < rows; k++) {
      const x = Math.min(w - 2, Math.max(1, Math.round(w * (0.2 + 0.6 * k / (rows - 1)))));
      const lum = new Float32Array(h);
      for (let y = 0; y < h; y++) lum[y] = (lumAt(x - 1, y) + lumAt(x, y) * 2 + lumAt(x + 1, y)) / 4;
      tryLine(lum);
    }
    let best = null, cnt = 0;
    Object.keys(hits).forEach(c => { if (hits[c] > cnt) { best = c; cnt = hits[c]; } });
    return best ? { code: best, count: cnt } : null;
  }
  return { scan, check };
})();

/* ---------- Scanner window ---------- */
const pantryScan = {
  stream: null, track: null, timer: 0, idleTimer: 0, detector: null, detectorTried: false,
  mode: 'in', paused: false, busy: false, last: '', lastAt: 0, canvas: null, ctx: null,
  torch: false, current: null, lookupCache: new Map(), audio: null, wake: null,
};
// Short beep on a hit (Web Audio, no sound file). The sound is unlocked when the scanner is opened,
// because iPhone and Android only allow sounds after a tap.
function pantryScanAudioUnlock() {
  try {
    const C = window.AudioContext || window.webkitAudioContext;
    if (!C) return;
    if (!pantryScan.audio) pantryScan.audio = new C();
    if (pantryScan.audio.state === 'suspended') pantryScan.audio.resume();
  } catch (e) { /* without sound */ }
}
function pantryScanBeep() {
  try {
    const ctx = pantryScan.audio;
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume();
    const t = ctx.currentTime;
    [[1568, 0], [2093, 0.09]].forEach(([f, d]) => {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = 'sine';
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, t + d);
      g.gain.exponentialRampToValueAtTime(0.3, t + d + 0.01);
      g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.12);
      o.connect(g); g.connect(ctx.destination);
      o.start(t + d); o.stop(t + d + 0.13);
    });
  } catch (e) { /* without sound */ }
}
// Screen stays on while the camera runs (a web app may not change the brightness itself)
async function pantryScanWake(on) {
  try {
    if (on) {
      if (pantryScan.wake || !('wakeLock' in navigator)) return;
      pantryScan.wake = await navigator.wakeLock.request('screen');
      pantryScan.wake.addEventListener('release', () => { pantryScan.wake = null; });
    } else if (pantryScan.wake) {
      const w = pantryScan.wake;
      pantryScan.wake = null;
      await w.release();
    }
  } catch (e) { pantryScan.wake = null; }
}
function pantryScanSetStatus(text, isError = false) {
  const el = document.getElementById('pantryScanStatus');
  el.textContent = text;
  el.classList.toggle('text-red-500', isError);
  el.classList.toggle('text-ink/50', !isError);
}
// withPhoto (since 1.119.2): offers "Take a photo of the barcode" – a plain file input with the camera, which also
// works where the live camera is not available (http:// address, camera blocked or failing).
function pantryScanSetCamMsg(text, withResume = false, withPhoto = false) {
  const el = document.getElementById('pantryScanCamMsg');
  if (!text) { el.classList.add('hidden'); el.innerHTML = ''; return; }
  const btnCls = 'mt-2 px-3 py-1.5 rounded-lg bg-white text-pine text-xs font-medium';
  el.innerHTML = `<span>${escapeHtml(text)}</span>`
    + (withResume ? `<button type="button" id="pantryScanResume" class="${btnCls}">${escapeHtml(tk('pantry.scan.resume'))}</button>` : '')
    + (withPhoto ? `<button type="button" id="pantryScanPhotoBtn" class="${btnCls}">${escapeHtml(tk('pantry.scan.photo'))}</button>` : '');
  el.classList.remove('hidden');
  const btn = document.getElementById('pantryScanResume');
  if (btn) btn.addEventListener('click', () => { pantryScanSetCamMsg(''); pantryScanStartCamera(); });
  const photoBtn = document.getElementById('pantryScanPhotoBtn');
  if (photoBtn) photoBtn.addEventListener('click', () => {
    const input = document.getElementById('pantryScanPhotoInput');
    input.value = '';
    input.click();
  });
}
function pantryScanRenderMode() {
  document.querySelectorAll('.pscan-mode').forEach(b => {
    const on = b.dataset.scanmode === pantryScan.mode;
    b.classList.toggle('bg-white', on);
    b.classList.toggle('shadow-sm', on);
    b.classList.toggle('text-pine', on);
    b.classList.toggle('font-medium', on);
    b.classList.toggle('text-ink/60', !on);
  });
}
function openPantryScan() {
  if (typeof childLockActive === 'function' && childLockActive()) { childLockEditNotice(); return; }
  pantryScan.current = null;
  pantryScan.paused = false;
  document.getElementById('pantryScanResult').classList.add('hidden');
  document.getElementById('pantryScanResult').innerHTML = '';
  document.getElementById('pantryScanCodeInput').value = '';
  pantryScanRenderMode();
  pantryScanAudioUnlock();
  pantryScanSetStatus(tk('pantry.scan.hold'));
  document.getElementById('pantryScanModal').classList.remove('hidden');
  pantryScanStartCamera();
}
function closePantryScan() {
  pantryScanStopCamera();
  document.getElementById('pantryScanModal').classList.add('hidden');
  pantryScan.current = null;
  if (currentView === 'pantry') renderPantry();
}
function pantryScanModalOpen() { return !document.getElementById('pantryScanModal').classList.contains('hidden'); }

async function pantryScanStartCamera() {
  pantryScanStopCamera();
  pantryScanSetCamMsg('');
  const video = document.getElementById('pantryScanVideo');
  // Browsers only give the live camera to pages opened via https:// (iPhone and iPad without exception) –
  // via http://…:8090 navigator.mediaDevices does not even exist. A photo still works.
  if (window.isSecureContext === false) {
    pantryScanSetCamMsg(tk('pantry.scan.needsHttps'), false, true);
    return;
  }
  if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
    pantryScanSetCamMsg(tk('pantry.scan.noCamera'), false, true);
    return;
  }
  try {
    pantryScan.stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 720 } },
      audio: false,
    });
  } catch (e) {
    const denied = e && (e.name === 'NotAllowedError' || e.name === 'SecurityError');
    pantryScanSetCamMsg(denied
      ? tk('pantry.scan.denied')
      : tk('pantry.scan.startFailed'), false, true);
    return;
  }
  if (!pantryScanModalOpen()) { pantryScanStopCamera(); return; }
  video.srcObject = pantryScan.stream;
  video.setAttribute('playsinline', '');
  video.muted = true;
  try { await video.play(); } catch (e) { /* starts with autoplay */ }
  pantryScan.track = pantryScan.stream.getVideoTracks()[0] || null;
  const torchBtn = document.getElementById('pantryScanTorch');
  torchBtn.classList.add('hidden');
  torchBtn.classList.remove('on');
  pantryScan.torch = false;
  // Always offer the torch while the camera runs - if the device does not release it, a notice appears on tap
  if (pantryScan.track) torchBtn.classList.remove('hidden');
  if (pantryScan.track) {
    try { await pantryScan.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) { /* ignore */ }
    try { await pantryScan.track.applyConstraints({ advanced: [{ exposureMode: 'continuous' }, { whiteBalanceMode: 'continuous' }] }); } catch (e) { /* ignore */ }
    try {
      const caps = pantryScan.track.getCapabilities ? pantryScan.track.getCapabilities() : {};
      if (caps && caps.torch) torchBtn.classList.remove('hidden'); // (already shown above)
    } catch (e) { /* ignore */ }
  }
  await pantryScanEnsureDetector();
  pantryScanWake(true);
  pantryScanArmIdle();
  pantryScanLoop();
}
// Built-in detector of the browser (Android/Chrome), tried once – otherwise PinnEan does the work
async function pantryScanEnsureDetector() {
  if (pantryScan.detectorTried) return pantryScan.detector;
  pantryScan.detectorTried = true;
  try {
    if ('BarcodeDetector' in window) {
      const formats = await window.BarcodeDetector.getSupportedFormats();
      const want = ['ean_13', 'ean_8', 'upc_a', 'upc_e'].filter(f => formats.includes(f));
      if (want.includes('ean_13')) pantryScan.detector = new window.BarcodeDetector({ formats: want });
    }
  } catch (e) { pantryScan.detector = null; }
  return pantryScan.detector;
}

/* ---------- Barcode from a photo (since 1.119.2) ----------
   Fallback when the live camera is not available. The photo is read like a video frame: first the built-in
   detector (if any), then PinnEan on the whole picture and on centred crops, because a barcode often fills only
   a small part of a photo. One hit is enough here (the check digit has to match); the code found most often wins. */
function pantryScanLoadImage(file) {
  return new Promise((resolve, reject) => {
    const url = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => { URL.revokeObjectURL(url); resolve(img); };
    img.onerror = () => { URL.revokeObjectURL(url); reject(new Error('image')); };
    img.src = url;
  });
}
async function pantryScanDecodePhoto(img) {
  const iw = img.naturalWidth || img.width, ih = img.naturalHeight || img.height;
  if (!iw || !ih) return '';
  const canvas = document.createElement('canvas');
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  const draw = (sx, sy, sw, sh, maxSide) => {
    const scale = Math.min(maxSide / Math.max(sw, sh), 3);
    canvas.width = Math.max(80, Math.round(sw * scale));
    canvas.height = Math.max(80, Math.round(sh * scale));
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, canvas.width, canvas.height);
  };
  const detector = await pantryScanEnsureDetector();
  if (detector) {
    try {
      draw(0, 0, iw, ih, 1600);
      const found = await detector.detect(canvas);
      const hit = (found || []).map(f => pantryNormCode(f.rawValue)).find(c => c && pantryCodeValid(c));
      if (hit) return hit;
    } catch (e) { /* fall back to PinnEan */ }
  }
  const hits = {};
  // [share of the picture, longest side in pixels]
  for (const [part, side] of [[1, 1400], [0.7, 1200], [0.45, 1000], [0.3, 900]]) {
    const sw = Math.round(iw * part), sh = Math.round(ih * part);
    draw(Math.round((iw - sw) / 2), Math.round((ih - sh) / 2), sw, sh, side);
    const res = PinnEan.scan(ctx.getImageData(0, 0, canvas.width, canvas.height), canvas.width, canvas.height);
    if (res) {
      const code = pantryNormCode(res.code);
      if (code && pantryCodeValid(code)) hits[code] = (hits[code] || 0) + res.count;
    }
    await new Promise(r => setTimeout(r, 0)); // keep the page responsive between the passes
  }
  let best = '', cnt = 0;
  Object.keys(hits).forEach(c => { if (hits[c] > cnt) { best = c; cnt = hits[c]; } });
  return best;
}
async function pantryScanFromPhoto(file) {
  if (!file || !pantryScanModalOpen()) return;
  pantryScanStopCamera();
  pantryScan.paused = false;
  pantryScan.current = null;
  document.getElementById('pantryScanResult').classList.add('hidden');
  document.getElementById('pantryScanResult').innerHTML = '';
  pantryScanSetStatus(tk('pantry.scan.photoReading'));
  let code = '';
  try { code = await pantryScanDecodePhoto(await pantryScanLoadImage(file)); } catch (e) { code = ''; }
  if (!pantryScanModalOpen()) return;
  if (!code) { pantryScanSetStatus(tk('pantry.scan.photoNone'), true); return; }
  pantryScanAccept(code);
}

function pantryScanStopCamera() {
  pantryScanWake(false);
  clearTimeout(pantryScan.timer);
  clearTimeout(pantryScan.idleTimer);
  pantryScan.timer = 0;
  if (pantryScan.stream) pantryScan.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) { /* ignore */ } });
  pantryScan.stream = null;
  pantryScan.track = null;
  const video = document.getElementById('pantryScanVideo');
  if (video) { try { video.pause(); } catch (e) { /* ignore */ } video.srcObject = null; }
}
// Save battery: without a hit the camera switches off after 90 seconds
function pantryScanArmIdle() {
  clearTimeout(pantryScan.idleTimer);
  pantryScan.idleTimer = setTimeout(() => {
    if (!pantryScan.stream) return;
    pantryScanStopCamera();
    pantryScanSetCamMsg(tk('pantry.scan.paused'), true);
  }, 90000);
}
function pantryScanLoop() {
  clearTimeout(pantryScan.timer);
  if (!pantryScan.stream) return;
  pantryScan.timer = setTimeout(async () => {
    if (!pantryScan.stream) return;
    if (!pantryScan.paused && !pantryScan.busy && !document.hidden) {
      pantryScan.busy = true;
      try { await pantryScanTick(); } catch (e) { /* next attempt */ }
      pantryScan.busy = false;
    }
    pantryScanLoop();
  }, pantryScan.detector ? 160 : 140);
}
async function pantryScanTick() {
  const video = document.getElementById('pantryScanVideo');
  if (!video || video.readyState < 2 || !video.videoWidth) return;
  if (pantryScan.detector) {
    const found = await pantryScan.detector.detect(video);
    const hit = (found || []).map(f => pantryNormCode(f.rawValue)).find(c => c && pantryCodeValid(c));
    if (hit) pantryScanAccept(hit);
    return;
  }
  const vw = video.videoWidth, vh = video.videoHeight;
  const sx = Math.round(vw * 0.05), sw = Math.round(vw * 0.9);
  const sy = Math.round(vh * 0.15), sh = Math.round(vh * 0.7);
  const scale = Math.min(1, 900 / sw);
  const w = Math.max(80, Math.round(sw * scale)), h = Math.max(80, Math.round(sh * scale));
  if (!pantryScan.canvas) {
    pantryScan.canvas = document.createElement('canvas');
    pantryScan.ctx = pantryScan.canvas.getContext('2d', { willReadFrequently: true });
  }
  const cv = pantryScan.canvas;
  if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; }
  pantryScan.ctx.drawImage(video, sx, sy, sw, sh, 0, 0, w, h);
  const res = PinnEan.scan(pantryScan.ctx.getImageData(0, 0, w, h), w, h);
  if (!res) return;
  const now = Date.now();
  if (res.count >= 2 || (pantryScan.last === res.code && now - pantryScan.lastAt < 1600)) {
    pantryScan.last = '';
    pantryScanAccept(pantryNormCode(res.code));
  } else {
    pantryScan.last = res.code;
    pantryScan.lastAt = now;
  }
}
function pantryScanAccept(code) {
  if (!code || pantryScan.paused) return;
  pantryScan.paused = true;
  clearTimeout(pantryScan.idleTimer);
  try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) { /* ignore */ }
  pantryScanBeep();
  const stage = document.getElementById('pantryScanStage');
  stage.classList.add('pscan-hit');
  setTimeout(() => stage.classList.remove('pscan-hit'), 500);
  pantryScanHandleCode(code);
}
function pantryScanResume() {
  pantryScan.current = null;
  pantryScan.paused = false;
  document.getElementById('pantryScanResult').classList.add('hidden');
  document.getElementById('pantryScanResult').innerHTML = '';
  pantryScanSetStatus(tk('pantry.scan.hold'));
  if (!pantryScan.stream) pantryScanStartCamera(); else pantryScanArmIdle();
}

async function pantryLookupBarcode(code) {
  if (pantryScan.lookupCache.has(code)) return pantryScan.lookupCache.get(code);
  if (!navigator.onLine) return { found: false, offline: true };
  try {
    const res = await apiFetch('/api/pinn/pantry/barcode?code=' + encodeURIComponent(code), { cache: 'no-store' });
    if (res.status === 404) return { found: false, missing: true };
    const body = await res.json().catch(() => ({}));
    const out = body && typeof body === 'object' ? body : { found: false };
    if (!out.error && !out.network) pantryScan.lookupCache.set(code, out);
    return out;
  } catch (e) {
    return { found: false, offline: true };
  }
}
const PANTRY_CAT_LOCATION = { dairy: 'fridge', meat_fish: 'fridge', fruit_veg: 'fridge', frozen: 'freezer', toiletries: 'bathroom', household: 'other', drinks: 'cellar' };
function pantryGuessLocation(catId) {
  const want = PANTRY_CAT_LOCATION[PINN_VOCAB.value('pantryCategory', catId)] || 'cupboard';
  return pantryLocation(want) ? want : (pantryLocation('cupboard') ? 'cupboard' : '');
}

async function pantryScanHandleCode(code) {
  const box = document.getElementById('pantryScanResult');
  const known = pantryItemByBarcode(code);
  if (known) { pantryScanShowKnown(known, code); return; }
  box.classList.remove('hidden');
  box.innerHTML = `<div class="pscan-card text-sm text-ink/60">${escapeHtml(tk('pantry.scan.searching', { code }))}</div>`;
  pantryScanSetStatus('');
  const info = await pantryLookupBarcode(code);
  if (!pantryScanModalOpen() || !pantryScan.paused) return;
  pantryScanShowNew(code, info);
}

function pantryScanQtyHtml(id, value) {
  return `
    <div class="flex items-stretch rounded-lg border border-ink/15 overflow-hidden">
      <button type="button" data-qstep="-1" data-qtarget="${id}" class="pscan-step shrink-0 w-10 text-lg text-ink/60 hover:bg-ink/5">−</button>
      <input id="${id}" type="text" inputmode="decimal" autocomplete="off" value="${escapeHtml(value)}" class="w-full min-w-0 border-0 px-1 py-2 text-base text-center" />
      <button type="button" data-qstep="1" data-qtarget="${id}" class="pscan-step shrink-0 w-10 text-lg text-ink/60 hover:bg-ink/5">+</button>
    </div>`;
}
function pantryScanWireSteps(box, unitOf) {
  box.querySelectorAll('.pscan-step').forEach(b => {
    b.addEventListener('pointerdown', (e) => e.preventDefault());
    b.addEventListener('click', () => {
      const input = document.getElementById(b.dataset.qtarget);
      const step = pantryStepSize(unitOf());
      const next = Math.max(0, Math.round(((pantryNum(input.value) || 0) + Number(b.dataset.qstep) * step) * 100) / 100);
      input.value = fmtPantryNum(next);
    });
  });
}
function pantryScanDefaultQty(unit) { const s = pantryStepSize(unit); return fmtPantryNum(s >= 1 ? 1 : s); }

// Barcode already belongs to an item: stock it up or use it
function pantryScanShowKnown(p, code) {
  pantryScan.current = { kind: 'known', id: p.id, code };
  const box = document.getElementById('pantryScanResult');
  const cat = pantryCategory(p.category);
  const loc = pantryLocation(p.location);
  const isIn = pantryScan.mode === 'in';
  const d = pantryExpiryDays(p);
  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="pscan-card">
      <div class="flex items-start gap-3 mb-3">
        <span class="text-2xl leading-none">${escapeHtml(cat.icon || '📦')}</span>
        <div class="flex-1 min-w-0">
          <div class="font-medium truncate">${escapeHtml(p.name)}</div>
          <div class="text-[11px] text-ink/50 truncate">${escapeHtml(tk('pantry.scan.inStock', { stock: pantryStockText(p) }))}${loc ? ' · ' + escapeHtml((loc.icon ? loc.icon + ' ' : '') + i18nT(loc.label)) : ''}</div>
          ${d !== null ? `<div class="text-[11px] text-ink/50">${escapeHtml(tk('pantry.bestBeforeShort', { date: pantryShortDate(p.bestBefore) }))}${d <= pantrySettings.mhdDays ? ' · ' + escapeHtml(pantryExpiryLabel(d)) : ''}</div>` : ''}
        </div>
      </div>
      <div class="grid ${isIn ? 'grid-cols-2' : 'grid-cols-1'} gap-2 mb-3">
        <div class="min-w-0">
          <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanQty">${escapeHtml(isIn ? tk('pantry.scan.add') : tk('pantry.scan.used'))}${p.unit ? ' (' + escapeHtml(p.unit) + ')' : ''}</label>
          ${pantryScanQtyHtml('pscanQty', pantryScanDefaultQty(p.unit))}
        </div>
        ${isIn ? `<div class="min-w-0">
          <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanExpiry">${escapeHtml(tk('pantry.sortBestBefore'))}</label>
          <input id="pscanExpiry" type="date" class="w-full rounded-lg border border-ink/15 px-2 py-2 text-base bg-white" />
        </div>` : ''}
      </div>
      <div class="flex items-center gap-2">
        <button type="button" id="pscanCancel" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/60 hover:bg-ink/5">${escapeHtml(tk('common.cancel'))}</button>
        <div class="flex-1"></div>
        <button type="button" id="pscanSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(isIn ? tk('pantry.scan.putAway') : tk('pantry.scan.useUp'))}</button>
      </div>
    </div>`;
  pantryScanWireSteps(box, () => p.unit);
  document.getElementById('pscanCancel').addEventListener('click', pantryScanResume);
  document.getElementById('pscanSave').addEventListener('click', () => {
    const amount = Math.max(0, pantryNum(document.getElementById('pscanQty').value) || 0);
    const mhdEl = document.getElementById('pscanExpiry');
    pantryScanBook(p.id, code, amount, mhdEl ? mhdEl.value : '');
  });
}

function pantryScanBook(id, code, amount, mhd) {
  const isIn = pantryScan.mode === 'in';
  let name = '';
  pantryItems = pantryItems.map(p => {
    if (p.id !== id) return p;
    name = p.name;
    let next = { ...p };
    if (isIn) {
      next.bestBefore = pantryMergeBestBefore(p, mhd);
      next.qty = Math.round(((pantryNum(p.qty) || 0) + amount) * 100) / 100;
    } else {
      next.qty = Math.max(0, Math.round(((pantryNum(p.qty) || 0) - amount) * 100) / 100);
      if (next.qty <= 0) next.bestBefore = '';
    }
    next = pantryAttachBarcode(next, code);
    next.updatedAt = Date.now();
    return next;
  });
  const p = pantryItems.find(x => x.id === id);
  const wasOn = shoppingItems.some(it => it.pantryId === id && !it.done);
  pantryCommit();
  pantryScheduleExpiryCheck();
  const isOn = shoppingItems.some(it => it.pantryId === id && !it.done);
  let msg = isIn ? tk('pantry.scan.booked', { name, qty: fmtPantryNum(amount) }) : tk('pantry.scan.consumed', { name, qty: fmtPantryNum(amount) });
  if (p && !wasOn && isOn) msg += ' ' + tk('pantry.scan.nowLow');
  finShowToast(msg);
  pantryScanResume();
}

// Barcode still unknown: create a new item or assign it to an existing one
function pantryScanShowNew(code, info) {
  pantryScan.current = { kind: 'new', code };
  const box = document.getElementById('pantryScanResult');
  const found = !!(info && info.found);
  const catHint = found && info.category ? PINN_VOCAB.value('pantryCategory', info.category) : '';
  const catId = catHint && pantryCategories.some(c => c.id === catHint) ? catHint : (pantryCategories.some(c => c.id === 'other') ? 'other' : (pantryCategories[0] || {}).id || 'other');
  const locId = pantryGuessLocation(catId);
  const note = found ? [info.brand, info.quantity].filter(Boolean).join(' · ') : '';
  const source = found ? ({ off: 'Open Food Facts', obf: 'Open Beauty Facts', opf: 'Open Products Facts', opff: 'Open Pet Food Facts' }[info.source] || '') : '';
  let hint;
  if (found) hint = source ? tk('pantry.scan.foundIn', { source }) : tk('pantry.scan.found');
  else if (info && info.missing) hint = tk('pantry.scan.hookMissing');
  else if (info && info.offline) hint = tk('pantry.scan.offline');
  else if (info && info.network) hint = tk('pantry.scan.dbUnreachable');
  else hint = tk('pantry.scan.unknown');
  const isIn = pantryScan.mode === 'in';
  const others = pantryItems.slice().sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de', { sensitivity: 'base' }));
  box.classList.remove('hidden');
  box.innerHTML = `
    <div class="pscan-card">
      <div class="text-[11px] text-ink/50 mb-2">${escapeHtml(hint)}</div>
      ${others.length ? `
      <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanLink">${escapeHtml(tk('pantry.scan.linkExisting'))}</label>
      <select id="pscanLink" class="w-full rounded-lg border border-ink/15 px-2.5 py-2 text-sm bg-white mb-3">
        <option value="">${escapeHtml(tk('pantry.scan.newItemOpt'))}</option>
        ${others.map(p => `<option value="${escapeHtml(p.id)}">${escapeHtml(p.name)}</option>`).join('')}
      </select>` : ''}
      <div id="pscanNewFields">
        <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanName">${escapeHtml(tk('common.name'))}</label>
        <input id="pscanName" type="text" autocomplete="off" maxlength="80" value="${escapeHtml(found ? info.name || '' : '')}" placeholder="${escapeHtml(tk('pantry.scan.namePlaceholder'))}" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-base mb-2" />
        ${note ? `<div class="text-[11px] text-ink/45 mb-2">${escapeHtml(tk('pantry.scan.noteLine', { note }))}</div>` : ''}
        <div class="grid grid-cols-2 gap-2 mb-2">
          <div class="min-w-0">
            <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanCat">${escapeHtml(tk('pantry.item.category'))}</label>
            <select id="pscanCat" class="w-full rounded-lg border border-ink/15 px-2 py-2 text-sm bg-white">
              ${pantryCategories.map(c => `<option value="${escapeHtml(c.id)}"${c.id === catId ? ' selected' : ''}>${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('')}
            </select>
          </div>
          <div class="min-w-0">
            <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanLoc">${escapeHtml(tk('pantry.item.place'))}</label>
            <select id="pscanLoc" class="w-full rounded-lg border border-ink/15 px-2 py-2 text-sm bg-white">
              <option value="">–</option>
              ${pantryLocations.map(l => `<option value="${escapeHtml(l.id)}"${l.id === locId ? ' selected' : ''}>${escapeHtml((l.icon ? l.icon + ' ' : '') + i18nT(l.label))}</option>`).join('')}
            </select>
          </div>
        </div>
      </div>
      <div class="grid ${isIn ? 'grid-cols-2' : 'grid-cols-1'} gap-2 mb-3">
        <div class="min-w-0">
          <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanQty">${escapeHtml(isIn ? tk('shop.entry.quantity') : tk('pantry.scan.used'))}</label>
          ${pantryScanQtyHtml('pscanQty', '1')}
        </div>
        ${isIn ? `<div class="min-w-0">
          <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1" for="pscanExpiry">${escapeHtml(tk('pantry.sortBestBefore'))}</label>
          <input id="pscanExpiry" type="date" class="w-full rounded-lg border border-ink/15 px-2 py-2 text-base bg-white" />
        </div>` : ''}
      </div>
      <p id="pscanErr" class="hidden text-xs text-red-500 mb-2"></p>
      <div class="flex items-center gap-2">
        <button type="button" id="pscanCancel" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/60 hover:bg-ink/5">${escapeHtml(tk('common.cancel'))}</button>
        <div class="flex-1"></div>
        <button type="button" id="pscanSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(isIn ? tk('pantry.scan.createPut') : tk('pantry.scan.linkUse'))}</button>
      </div>
      <div class="text-[10px] text-ink/35 mt-2 tabular-nums">${escapeHtml(tk('pantry.scan.barcodeLine', { code }))}</div>
    </div>`;
  const linkSel = document.getElementById('pscanLink');
  const newFields = document.getElementById('pscanNewFields');
  const saveBtn = document.getElementById('pscanSave');
  const syncLink = () => {
    const linked = linkSel && linkSel.value;
    newFields.classList.toggle('hidden', !!linked);
    saveBtn.textContent = linked ? (isIn ? tk('pantry.scan.linkPut') : tk('pantry.scan.linkUse')) : (isIn ? tk('pantry.scan.createPut') : tk('pantry.scan.linkUse'));
  };
  if (linkSel) linkSel.addEventListener('change', syncLink);
  if (!isIn && linkSel) { linkSel.value = ''; }
  syncLink();
  if (!isIn && !linkSel) newFields.classList.add('hidden');
  pantryScanWireSteps(box, () => {
    const linked = linkSel && linkSel.value ? pantryItems.find(p => p.id === linkSel.value) : null;
    return linked ? linked.unit : '';
  });
  document.getElementById('pscanCancel').addEventListener('click', pantryScanResume);
  saveBtn.addEventListener('click', () => {
    const err = document.getElementById('pscanErr');
    const amount = Math.max(0, pantryNum(document.getElementById('pscanQty').value) || 0);
    const mhdEl = document.getElementById('pscanExpiry');
    const mhd = mhdEl ? mhdEl.value : '';
    const linked = linkSel && linkSel.value ? pantryItems.find(p => p.id === linkSel.value) : null;
    if (linked) { pantryScanBook(linked.id, code, amount, mhd); return; }
    if (!isIn) { err.textContent = tk('pantry.scan.chooseExisting'); err.classList.remove('hidden'); return; }
    const name = document.getElementById('pscanName').value.trim();
    if (!name) { err.textContent = tk('common.needName'); err.classList.remove('hidden'); return; }
    const dup = pantryItems.find(x => pantryNameKey(x.name) === pantryNameKey(name));
    if (dup) { pantryScanBook(dup.id, code, amount, mhd); return; }
    const item = {
      id: 'pv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
      name, qty: amount, unit: '', minQty: null,
      category: document.getElementById('pscanCat').value || 'other',
      location: document.getElementById('pscanLoc').value || '',
      stores: [], note, bestBefore: amount > 0 && pantryIsoValid(mhd) ? mhd : '',
      barcodes: [code], updatedAt: Date.now(),
    };
    pantryItems = [...pantryItems, item];
    pantryCommit();
    pantryScheduleExpiryCheck();
    finShowToast(tk('pantry.scan.created', { name }));
    pantryScanResume();
  });
}

function pantryScanManualLookup() {
  const input = document.getElementById('pantryScanCodeInput');
  const code = pantryNormCode(input.value);
  if (!code || !pantryCodeValid(code)) { pantryScanSetStatus(tk('pantry.scan.badCode'), true); return; }
  input.blur();
  pantryScan.paused = true;
  pantryScanHandleCode(code);
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('barcodescan');
