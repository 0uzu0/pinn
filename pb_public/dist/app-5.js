/* js/qrcode.js */



const QR_BLOCKS = [null, [10, 1, 16], [16, 1, 28], [26, 1, 44], [18, 2, 32], [24, 2, 43], [16, 4, 27], [18, 4, 31], [22, 2, 38, 2, 39],
[22, 3, 36, 2, 37], [26, 4, 43, 1, 44], [30, 1, 50, 4, 51], [22, 6, 36, 2, 37]];
const QR_ALIGN = [null, [], [6, 18], [6, 22], [6, 26], [6, 30], [6, 34], [6, 22, 38], [6, 24, 42], [6, 26, 46], [6, 28, 50], [6, 30, 54], [6, 32, 58]];
const QR_EXP = [], QR_LOG = [];
for (let i = 0, x = 1; i < 255; i++) { QR_EXP[i] = x; QR_LOG[x] = i; x = (x << 1) ^ (x & 128 ? 285 : 0); }
function qrMul(a, b) { return a && b ? QR_EXP[(QR_LOG[a] + QR_LOG[b]) % 255] : 0; }
function qrCorrection(data, n) {
let gen = [1];
for (let i = 0; i < n; i++) {
const next = new Array(gen.length + 1).fill(0);
gen.forEach((g, k) => { next[k] ^= g; next[k + 1] ^= qrMul(g, QR_EXP[i]); });
gen = next;
}
const rest = data.concat(new Array(n).fill(0));
for (let i = 0; i < data.length; i++) {
const f = rest[i];
if (f) gen.forEach((g, k) => { rest[i + k] ^= qrMul(g, f); });
}
return rest.slice(data.length);
}
function qrDataWords(v) { const b = QR_BLOCKS[v]; return b[1] * b[2] + (b[3] || 0) * (b[4] || 0); }
function qrWords(bytes, v) {
const bits = [];
const put = (val, n) => { for (let i = n - 1; i >= 0; i--) bits.push((val >> i) & 1); };
put(4, 4);
put(bytes.length, v < 10 ? 8 : 16);
bytes.forEach(b => put(b, 8));
const total = qrDataWords(v) * 8;
put(0, Math.min(4, total - bits.length));
while (bits.length % 8) bits.push(0);
const words = [];
for (let i = 0; i < bits.length; i += 8) words.push(bits.slice(i, i + 8).reduce((a, b) => a * 2 + b, 0));
for (let pad = 236; words.length < total / 8; pad ^= 253) words.push(pad);
const [ec, n1, d1, n2 = 0, d2 = 0] = QR_BLOCKS[v];
const data = [], corr = [];
let at = 0;
for (let i = 0; i < n1 + n2; i++) { const len = i < n1 ? d1 : d2; data.push(words.slice(at, at + len)); at += len; corr.push(qrCorrection(data[i], ec)); }
const out = [];
for (let i = 0; i < Math.max(d1, d2); i++) data.forEach(b => { if (i < b.length) out.push(b[i]); });
for (let i = 0; i < ec; i++) corr.forEach(b => out.push(b[i]));
return out;
}
const QR_MASKS = [(r, c) => (r + c) % 2 === 0, (r) => r % 2 === 0, (r, c) => c % 3 === 0, (r, c) => (r + c) % 3 === 0,
(r, c) => (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0, (r, c) => (r * c) % 2 + (r * c) % 3 === 0,
(r, c) => ((r * c) % 2 + (r * c) % 3) % 2 === 0, (r, c) => ((r + c) % 2 + (r * c) % 3) % 2 === 0];
function qrBch(val, poly, len) { let d = val << len; for (let i = 31; i >= len; i--) if ((d >>> i) & 1) d ^= poly << (i - len); return (val << len) | d; }
function qrPenalty(m) {
const n = m.length;
let p = 0, dark = 0;
const line = get => {
for (let a = 0; a < n; a++) {
let run = 1, hist = '';
for (let b = 0; b < n; b++) {
const v = get(a, b);
hist += v ? '1' : '0';
if (b && v === get(a, b - 1)) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1;
}
for (let i = hist.indexOf('1011101'); i >= 0; i = hist.indexOf('1011101', i + 1)) if (('0000' + hist).slice(i, i + 4) === '0000' || (hist + '0000').slice(i + 7, i + 11) === '0000') p += 40;
}
};
line((r, c) => m[r][c]);
line((c, r) => m[r][c]);
for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) {
if (m[r][c]) dark++;
if (r && c && m[r][c] === m[r - 1][c] && m[r][c] === m[r][c - 1] && m[r][c] === m[r - 1][c - 1]) p += 3;
}
return p + Math.floor(Math.abs(dark * 20 - n * n * 10) / (n * n)) * 10;
}
function qrMatrix(text) {
const bytes = Array.from(new TextEncoder().encode(text));
let v = 1;
while (v < QR_BLOCKS.length && bytes.length + (v < 10 ? 2 : 3) > qrDataWords(v)) v++;
if (v >= QR_BLOCKS.length) throw new Error('Text too long for a QR code');
const n = 17 + 4 * v;
const m = [...Array(n)].map(() => new Array(n).fill(false)), fixed = [...Array(n)].map(() => new Array(n).fill(false));
const set = (r, c, on) => { if (r >= 0 && c >= 0 && r < n && c < n) { m[r][c] = !!on; fixed[r][c] = true; } };
[[3, 3], [3, n - 4], [n - 4, 3]].forEach(([R, C]) => {
for (let r = -4; r <= 4; r++) for (let c = -4; c <= 4; c++) { const d = Math.max(Math.abs(r), Math.abs(c)); set(R + r, C + c, d !== 2 && d !== 4); }
});
const al = QR_ALIGN[v];
al.forEach(R => al.forEach(C => {
if (fixed[R][C]) return;
for (let r = -2; r <= 2; r++) for (let c = -2; c <= 2; c++) set(R + r, C + c, Math.max(Math.abs(r), Math.abs(c)) !== 1);
}));
for (let i = 8; i < n - 8; i++) { if (!fixed[6][i]) set(6, i, i % 2 === 0); if (!fixed[i][6]) set(i, 6, i % 2 === 0); }
const format = (mask) => { 
const f = qrBch(mask, 0x537, 10) ^ 0x5412;
for (let i = 0; i < 15; i++) {
const on = (f >> i) & 1;
if (i < 6) set(i, 8, on); else if (i < 8) set(i + 1, 8, on); else set(n - 15 + i, 8, on);
if (i < 8) set(8, n - 1 - i, on); else if (i === 8) set(8, 7, on); else set(8, 14 - i, on);
}
set(n - 8, 8, true);
};
format(0);
if (v >= 7) { const f = qrBch(v, 0x1F25, 12); for (let i = 0; i < 18; i++) { const on = (f >> i) & 1, a = Math.floor(i / 3), b = n - 11 + i % 3; set(a, b, on); set(b, a, on); } }
const words = qrWords(bytes, v);
let i = 0;
for (let right = n - 1, up = true; right > 0; right -= 2, up = !up) {
if (right === 6) right = 5;
for (let k = 0; k < n; k++) for (let j = 0; j < 2; j++) {
const r = up ? n - 1 - k : k, c = right - j;
if (fixed[r][c]) continue;
m[r][c] = i < words.length * 8 && !!((words[i >> 3] >> (7 - (i & 7))) & 1);
i++;
}
}
let best = null, bestP = Infinity;
QR_MASKS.forEach((fn, mask) => {
format(mask);
const t = m.map((row, r) => row.map((on, c) => (fixed[r][c] ? on : on !== fn(r, c))));
const p = qrPenalty(t);
if (p < bestP) { bestP = p; best = t; }
});
return best;
}
function qrSvg(text) {
const m = qrMatrix(text), n = m.length;
const NS = 'http://www.w3.org/2000/svg';
const svg = document.createElementNS(NS, 'svg');
svg.setAttribute('viewBox', `0 0 ${n + 8} ${n + 8}`);
svg.setAttribute('shape-rendering', 'crispEdges');
const bg = document.createElementNS(NS, 'rect');
bg.setAttribute('width', n + 8);
bg.setAttribute('height', n + 8);
bg.setAttribute('fill', '#fff');
const path = document.createElementNS(NS, 'path');
let d = '';
m.forEach((row, r) => row.forEach((on, c) => { if (on) d += `M${c + 4} ${r + 4}h1v1h-1z`; }));
path.setAttribute('d', d);
path.setAttribute('fill', '#000');
svg.append(bg, path);
return svg;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('qrcode');

;
/* js/invites.js */


const INVITE_RE = /^#invite=([A-Za-z0-9]{32})$/;
function inviteKeyFromUrl() { const m = INVITE_RE.exec(location.hash || ''); return m ? m[1] : ''; }
function inviteClearUrl() { try { history.replaceState(history.state, '', location.pathname + location.search); } catch (e) {   } }
 
async function openInvite(profileId) {
const modal = document.getElementById('inviteModal');
const code = document.getElementById('inviteCode');
const status = document.getElementById('inviteStatus');
code.replaceChildren();
status.textContent = tk('common.loading');
document.getElementById('inviteName').textContent = '';
document.getElementById('inviteShareBtn').classList.add('hidden');
modal.classList.remove('hidden');
let r;
try { r = await postJson('/api/pinn/invites/create', { id: profileId }); }
catch (e) { status.textContent = e.message; return; }
const url = location.origin + '/#invite=' + r.key;
code.append(qrSvg(url));
document.getElementById('inviteName').textContent = r.username;
status.textContent = tk('invite.valid', { h: r.hours });
const share = document.getElementById('inviteShareBtn');
share.classList.remove('hidden');
share.onclick = async () => {
try {
if (navigator.share) await navigator.share({ title: 'pinn.', text: tk('invite.shareText', { name: r.username }), url });
else { await navigator.clipboard.writeText(url); finShowToast(tk('common.copied')); }
} catch (e) {   }
};
}
function closeInvite() {
document.getElementById('inviteModal').classList.add('hidden');
document.getElementById('inviteCode').replaceChildren(); 
}
document.getElementById('closeInviteBtn').addEventListener('click', closeInvite);
document.getElementById('inviteModal').addEventListener('click', (e) => { if (e.target.id === 'inviteModal') closeInvite(); });
document.getElementById('profileManageInviteBtn').addEventListener('click', () => {
const p = accountProfiles.find(x => x.id === profileManageId);
if (!p) return;

if (!confirm(tk('invite.confirmExisting', { name: p.username }))) return;
closeProfileManageModal();
openInvite(p.id);
});
 
async function inviteCall(url, payload) {
let res;
try { res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json', 'X-Pinn-Api': '2' }, body: JSON.stringify(payload), cache: 'no-store' }); }
catch (e) { throw new Error(tk('common.noConnectionVpn')); }
const body = await res.json().catch(() => ({}));
if (!res.ok) { const err = new Error(serverMessageText(body.error) || tk('common.error')); err.gone = res.status === 404; throw err; }
return body;
}

function showInviteScreen(key) {
return new Promise(resolve => {
const screen = document.getElementById('inviteScreen');
const form = document.getElementById('inviteForm');
const err = document.getElementById('inviteError');
const fail = (text) => { err.textContent = text; err.classList.remove('hidden'); };
const leave = (ok) => { screen.classList.add('hidden'); inviteClearUrl(); resolve(ok); };
document.getElementById('inviteToLoginBtn').onclick = () => leave(false);
screen.classList.remove('hidden');
form.classList.add('hidden');
err.classList.add('hidden');
let info = null;
inviteCall('/api/pinn/invites/open', { key }).then(r => {
info = r;
document.getElementById('inviteHello').textContent = tk('invite.hello', { name: r.username });
document.getElementById('inviteFamily').textContent = r.family;
form.classList.remove('hidden');
document.getElementById('invitePassword').focus();
}).catch(e => fail(e.message));
form.onsubmit = async (ev) => {
ev.preventDefault();
const a = document.getElementById('invitePassword').value, b = document.getElementById('invitePasswordRepeat').value;
err.classList.add('hidden');
if (a.length < 8) { fail(tk('login.minLength')); return; }
if (a !== b) { fail(tk('login.passwordsMismatch')); return; }
const btn = document.getElementById('inviteSubmit');
btn.disabled = true;
try {
const r = await inviteCall('/api/pinn/invites/accept', { key, password: a });
pb.authStore.save(r.token, r.record);
rememberFamily(info.family);
try {
localStorage.setItem(LS_LAST_FAMILY, info.family);
localStorage.setItem(lastProfileKey(info.family), info.username);
localStorage.removeItem(LS_SESSION_ONLY);
sessionStorage.setItem(SS_SESSION_ALIVE, '1');
} catch (e) {   }
document.getElementById('invitePassword').value = '';
document.getElementById('invitePasswordRepeat').value = '';
leave(true);
} catch (e) { fail(e.message); }
finally { btn.disabled = false; }
};
});
}

window.addEventListener('hashchange', () => { if (inviteKeyFromUrl()) location.reload(); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('invites');

;
/* js/autodark.js */


var darkAuto = 'off'; 
var darkFrom = '20:00';
var darkTo = '07:00';
var darkAutoLast = null; 
var darkAutoTimer = null;
var DARK_AUTO_MODES = ['off', 'time', 'sun'];
function darkTimeOk(v) { return typeof v === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(v); }
function darkMinutes(v) { const p = String(v).split(':'); return Number(p[0]) * 60 + Number(p[1]); }


function darkSunTimes(date, lat, lon) {
const rad = Math.PI / 180;
const start = Date.UTC(date.getFullYear(), 0, 0);
const dayOfYear = Math.floor((Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) - start) / 86400000);
const g = (2 * Math.PI / 365) * (dayOfYear - 1);
const eqTime = 229.18 * (0.000075 + 0.001868 * Math.cos(g) - 0.032077 * Math.sin(g) - 0.014615 * Math.cos(2 * g) - 0.040849 * Math.sin(2 * g));
const decl = 0.006918 - 0.399912 * Math.cos(g) + 0.070257 * Math.sin(g) - 0.006758 * Math.cos(2 * g)
+ 0.000907 * Math.sin(2 * g) - 0.002697 * Math.cos(3 * g) + 0.00148 * Math.sin(3 * g);
const cosHa = Math.cos(90.833 * rad) / (Math.cos(lat * rad) * Math.cos(decl)) - Math.tan(lat * rad) * Math.tan(decl);
if (cosHa > 1) return { polar: 'night' };
if (cosHa < -1) return { polar: 'day' };
const ha = Math.acos(cosHa) / rad;
const base = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate());
return {
rise: new Date(base + (720 - 4 * (lon + ha) - eqTime) * 60000),
set: new Date(base + (720 - 4 * (lon - ha) - eqTime) * 60000),
};
}

function darkSunPlace() {
let p = null;
try { if (typeof homeInfo !== 'undefined' && homeInfo && isFinite(homeInfo.lat) && isFinite(homeInfo.lon)) p = { lat: Number(homeInfo.lat), lon: Number(homeInfo.lon) }; } catch (e) { p = null; }
if (!p) {
try { if (typeof weatherLocation !== 'undefined' && weatherLocation && weatherLocation.lat != null && weatherLocation.lon != null && isFinite(weatherLocation.lat) && isFinite(weatherLocation.lon)) p = { lat: Number(weatherLocation.lat), lon: Number(weatherLocation.lon) }; } catch (e) { p = null; }
}
return p;
}

function darkByTimes(now) {
const f = darkMinutes(darkFrom), t = darkMinutes(darkTo), m = now.getHours() * 60 + now.getMinutes();
if (f === t) return false;
return f < t ? (m >= f && m < t) : (m >= f || m < t);
}

function darkWanted(now) {
if (darkAuto === 'time') return darkByTimes(now);
const p = darkSunPlace();
if (!p) return darkByTimes(now);
const s = darkSunTimes(now, p.lat, p.lon);
if (s.polar) return s.polar === 'night';
return now.getTime() >= s.set.getTime() || now.getTime() < s.rise.getTime();
}
function darkAutoApply(force) {
if (darkAuto === 'off') { darkAutoLast = null; return; }
const want = darkWanted(new Date());
if (!force && want === darkAutoLast) return;
darkAutoLast = want;
document.documentElement.classList.toggle('dark', want);
try { updateThemeColorMeta(); } catch (e) {   }
const t = document.getElementById('darkModeToggle');
if (t) t.checked = want;
}
function darkAutoStartTimer() {
if (darkAuto === 'off') {
if (darkAutoTimer) { clearInterval(darkAutoTimer); darkAutoTimer = null; }
return;
}
if (!darkAutoTimer) darkAutoTimer = setInterval(() => darkAutoApply(false), 30000);
}

function darkAutoLoad(w) {
w = w || {};
const mode = window.PINN_VOCAB ? PINN_VOCAB.value('darkAuto', w.darkAuto) : w.darkAuto;
darkAuto = DARK_AUTO_MODES.includes(mode) ? mode : 'off';
darkFrom = darkTimeOk(w.darkFrom) ? w.darkFrom : '20:00';
darkTo = darkTimeOk(w.darkTo) ? w.darkTo : '07:00';
darkAutoApply(true);
darkAutoStartTimer();
darkAutoSyncInputs();
}
function darkFmtTime(d) {
try { return d.toLocaleTimeString((window.PINN_I18N && PINN_I18N.language && PINN_I18N.language.locale) || undefined, { hour: '2-digit', minute: '2-digit' }); } catch (e) { return ''; }
}

function darkAutoSyncInputs() {
const sel = document.getElementById('darkAutoSelect');
if (!sel) return;
sel.value = darkAuto;
document.getElementById('darkFromInput').value = darkFrom;
document.getElementById('darkToInput').value = darkTo;
const p = darkSunPlace();
const needTimes = darkAuto === 'time' || (darkAuto === 'sun' && !p);
document.getElementById('darkAutoTimes').classList.toggle('hidden', !needTimes);
document.getElementById('darkAutoNote').classList.toggle('hidden', darkAuto === 'off');
const hint = document.getElementById('darkAutoHint');
let text = '';
if (darkAuto === 'sun' && !p) {
text = tk('settings.display.darkSunNoPlace');
} else if (darkAuto === 'sun') {
const now = new Date(), tomorrow = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 12);
const a = darkSunTimes(now, p.lat, p.lon), b = darkSunTimes(tomorrow, p.lat, p.lon);
if (!a.polar && !b.polar) text = tk('settings.display.darkSunToday', { from: darkFmtTime(a.set), to: darkFmtTime(b.rise) });
}
hint.textContent = text;
hint.classList.toggle('hidden', !text);
}
function darkAutoChanged() {
const sel = document.getElementById('darkAutoSelect');
darkAuto = DARK_AUTO_MODES.includes(sel.value) ? sel.value : 'off';
const f = document.getElementById('darkFromInput').value, t = document.getElementById('darkToInput').value;
if (darkTimeOk(f)) darkFrom = f;
if (darkTimeOk(t)) darkTo = t;
darkAutoApply(true);
darkAutoStartTimer();
darkAutoSyncInputs();
savePersonalDesign();
}
document.getElementById('darkAutoSelect').addEventListener('change', darkAutoChanged);
document.getElementById('darkFromInput').addEventListener('change', darkAutoChanged);
document.getElementById('darkToInput').addEventListener('change', darkAutoChanged);
document.addEventListener('visibilitychange', () => { if (!document.hidden) darkAutoApply(false); });

(window.PINN_PARTS = window.PINN_PARTS || []).push('autodark');

;
/* js/winterlook.js */


var seasonFx = true; 
var SEASON_PARTS = ['snow', 'flurry', 'land', 'lights', 'deco', 'santa'];
var SEASON_DEFAULT = { winter: '12-01|01-06', xmas: '12-01|12-26' };
var seasonOff = {}; 
var seasonRange = { winter: SEASON_DEFAULT.winter, xmas: SEASON_DEFAULT.xmas };
var seasonPreviewUntil = 0; 
var seasonPreviewTimer = null;
var seasonSantaTimer = null;
var seasonDayTimer = null;
var seasonLiveTimer = null;
var seasonLayer = null;
var seasonHiddenAt = 0;
var seasonStarted = false; 
var seasonLastFlurry = 0;
var SEASON_DEVICE_KEY = 'pinn.season'; 
var SEASON_SANTA_KEY = 'pinn.season.santa'; 
var SEASON_PARTS_KEY = 'pinn.season.parts'; 
var SEASON_FLURRY_MS = 32000; 
var SEASON_BREAK_MS = 20 * 60 * 1000; 

function seasonCleanRange(v, fallback) {
var m = /^(\d{2})-(\d{2})\|(\d{2})-(\d{2})$/.exec(String(v || ''));
if (!m) return fallback;
var ok = function (mo, d) { return mo >= 1 && mo <= 12 && d >= 1 && d <= 31; };
return ok(+m[1], +m[2]) && ok(+m[3], +m[4]) ? String(v) : fallback;
}
function seasonInRange(md, range) {
var p = range.split('|');
return p[0] <= p[1] ? (md >= p[0] && md <= p[1]) : (md >= p[0] || md <= p[1]);
}

function seasonPhase(now) {
var md = ('0' + (now.getMonth() + 1)).slice(-2) + '-' + ('0' + now.getDate()).slice(-2);
var xmas = seasonInRange(md, seasonRange.xmas);
return {
winter: seasonInRange(md, seasonRange.winter),
xmas: xmas,
eve: xmas && md === '12-24',
};
}
function seasonPreviewing() { return Date.now() < seasonPreviewUntil; }

function seasonOn(part) { return seasonPreviewing() || !seasonOff[part]; }
function seasonSnowOn() { return seasonOn('snow'); }

function seasonCurrent() {
if (seasonPreviewing()) return { winter: true, xmas: true, eve: false };
if (!seasonFx) return { winter: false, xmas: false, eve: false };
return seasonPhase(new Date());
}
function seasonReduceMotion() {
return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
}
function seasonIdle() { return document.documentElement.classList.contains('pinn-idle'); }
function seasonCanMove() { return !document.hidden && !seasonIdle() && !seasonReduceMotion(); }

function seasonApply() {
var p = seasonCurrent();
var root = document.documentElement;
root.classList.toggle('pinn-winter', p.winter);
root.classList.toggle('pinn-xmas', p.xmas);
root.classList.toggle('pinn-nosnow', p.winter && !seasonOn('snow'));
root.classList.toggle('pinn-noland', p.winter && !seasonOn('land'));
root.classList.toggle('pinn-nolights', p.xmas && !seasonOn('lights'));
root.classList.toggle('pinn-nodeco', p.xmas && !seasonOn('deco'));
if (!p.winter) {
seasonStopMotion();
seasonSnowStop();
} else {
if (seasonSnowOn()) seasonSnowStart();
else seasonSnowStop();
if (!seasonStarted) {
seasonStarted = true;
setTimeout(function () { seasonFlurry(); }, 1200);
}
seasonScheduleSanta();
}
seasonScheduleDayChange();
}
function seasonStopMotion() {
if (seasonSantaTimer) { clearTimeout(seasonSantaTimer); seasonSantaTimer = null; }
if (seasonLiveTimer) { clearTimeout(seasonLiveTimer); seasonLiveTimer = null; }
document.documentElement.classList.remove('pinn-season-live');
if (seasonLayer) { seasonLayer.remove(); seasonLayer = null; }
}

function seasonScheduleDayChange() {
if (seasonDayTimer) clearTimeout(seasonDayTimer);
var now = new Date();
var next = new Date(now.getFullYear(), now.getMonth(), now.getDate() + 1, 0, 0, 5);
seasonDayTimer = setTimeout(function () { seasonDayTimer = null; seasonApply(); }, Math.min(next - now, 24 * 3600 * 1000));
}

function seasonGetLayer() {
if (!seasonLayer || !seasonLayer.isConnected) {
seasonLayer = document.createElement('div');
seasonLayer.className = 'pinn-season-layer';
seasonLayer.setAttribute('aria-hidden', 'true');
document.body.appendChild(seasonLayer);
}
var front = ['loginScreen', 'dashboardScreen'].some(function (id) {
var el = document.getElementById(id);
return el && !el.classList.contains('hidden');
});
seasonLayer.style.zIndex = front ? '401' : '150';
return seasonLayer;
}
function seasonLayerTidy() {
if (seasonLayer && !seasonLayer.firstChild) { seasonLayer.remove(); seasonLayer = null; }
}

function seasonFlurry() {
if (!seasonCurrent().winter || !seasonOn('flurry') || !seasonCanMove()) return;
var now = Date.now();
if (now - seasonLastFlurry < 4000) return;
seasonLastFlurry = now;
var layer = seasonGetLayer();
var narrow = window.innerWidth < 640;
var count = narrow ? 16 : 28;
for (var i = 0; i < count; i++) {
var flake = document.createElement('span');
flake.className = 'pinn-season-flake';
var dur = 7 + Math.random() * 6;
var wait = Math.random() * 6;
var rounds = Math.max(1, Math.round((SEASON_FLURRY_MS / 1000 - wait) / dur));
flake.style.setProperty('--x', (Math.random() * 100).toFixed(1) + 'vw');
flake.style.setProperty('--s', (3 + Math.random() * 4).toFixed(1) + 'px');
flake.style.setProperty('--o', (0.55 + Math.random() * 0.4).toFixed(2));
flake.style.setProperty('--d', dur.toFixed(2) + 's');
flake.style.setProperty('--w', wait.toFixed(2) + 's');
flake.style.setProperty('--n', String(rounds));
flake.style.setProperty('--dx', ((Math.random() - 0.5) * 70).toFixed(0) + 'px');
flake.addEventListener('animationend', function (e) { e.target.remove(); seasonLayerTidy(); });
layer.appendChild(flake);
}

document.documentElement.classList.add('pinn-season-live');
if (seasonLiveTimer) clearTimeout(seasonLiveTimer);
seasonLiveTimer = setTimeout(function () {
seasonLiveTimer = null;
document.documentElement.classList.remove('pinn-season-live');
}, SEASON_FLURRY_MS);
}

var SEASON_SANTA_SVG = '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 210 62">'
+ '<g fill="none" stroke="#8a6a3c" stroke-width="1"><path d="M70 38 Q100 30 128 33 Q150 30 172 28"/><path d="M70 41 Q105 40 136 39"/></g>'

+ '<g fill="#8b5a2b" stroke="#6d4420" stroke-width=".6">'
+ '<ellipse cx="112" cy="36" rx="12" ry="5.5"/><path d="M121 33 L126 26 L129 27 L126 34Z"/><ellipse cx="129" cy="25" rx="4.2" ry="2.8"/>'
+ '<ellipse cx="150" cy="33" rx="12" ry="5.5"/><path d="M159 30 L164 23 L167 24 L164 31Z"/><ellipse cx="167" cy="22" rx="4.2" ry="2.8"/>'
+ '<ellipse cx="186" cy="30" rx="12" ry="5.5"/><path d="M195 27 L200 20 L203 21 L200 28Z"/><ellipse cx="203" cy="19" rx="4.2" ry="2.8"/>'
+ '</g>'
+ '<g stroke="#6d4420" stroke-width="1.6" stroke-linecap="round">'
+ '<path d="M104 40 L99 47 M108 41 L106 48 M118 40 L123 46 M121 39 L127 44"/>'
+ '<path d="M142 37 L137 44 M146 38 L144 45 M156 37 L161 43 M159 36 L165 41"/>'
+ '<path d="M178 34 L173 41 M182 35 L180 42 M192 34 L197 40 M195 33 L201 38"/>'
+ '</g>'
+ '<g fill="none" stroke="#c9a46a" stroke-width="1.1" stroke-linecap="round">'
+ '<path d="M127 23 L125 17 M125 19 L122 17 M129 23 L131 17 M131 19 L134 17"/>'
+ '<path d="M165 20 L163 14 M163 16 L160 14 M167 20 L169 14 M169 16 L172 14"/>'
+ '<path d="M201 17 L199 11 M199 13 L196 11 M203 17 L205 11 M205 13 L208 11"/>'
+ '</g>'
+ '<circle cx="207.4" cy="19.4" r="1.9" fill="#ff2a2a"/><circle cx="207.4" cy="19.4" r="3.4" fill="#ff2a2a" opacity=".25"/>'

+ '<path d="M16 34 Q30 30 46 33" fill="#7a4a24"/><ellipse cx="22" cy="31" rx="9" ry="7" fill="#8a5a2e"/>'
+ '<circle cx="51" cy="22" r="5" fill="#f3d2b5"/><path d="M45 21 Q51 9 58 17 L56 21Z" fill="#c8102e"/><circle cx="58.5" cy="17" r="1.8" fill="#fff"/>'
+ '<path d="M45.5 21.5 H57" stroke="#fff" stroke-width="2.2" stroke-linecap="round"/>'
+ '<path d="M51 24 Q55 33 59 26 Q57 24 51 24Z" fill="#fff"/>'
+ '<path d="M42 27 Q50 22 58 27 L60 38 H42Z" fill="#c8102e"/><path d="M57 29 L66 31" stroke="#c8102e" stroke-width="3.2" stroke-linecap="round"/>'
+ '<path d="M10 33 Q12 45 24 46 H64 Q74 46 74 36 Q70 40 64 40 H30 Q22 40 20 33Z" fill="#b5122b"/>'
+ '<path d="M14 40 Q20 44 28 44 H66" fill="none" stroke="#f2c94c" stroke-width="1.2"/>'
+ '<path d="M14 50 H70 Q78 50 80 44" fill="none" stroke="#d4a43a" stroke-width="2.2" stroke-linecap="round"/>'
+ '<path d="M26 46 V50 M58 46 V50" stroke="#d4a43a" stroke-width="1.6"/>'
+ '</svg>';
function seasonSanta() {
if (!seasonCurrent().xmas || !seasonOn('santa') || !seasonCanMove()) return false;
var layer = seasonGetLayer();
if (layer.querySelector('.pinn-santa')) return false;
var santa = document.createElement('div');
santa.className = 'pinn-santa' + (Math.random() < 0.5 ? ' rtl' : '');
santa.style.setProperty('--y', 'calc(env(safe-area-inset-top, 0px) + ' + Math.round(14 + Math.random() * 46) + 'px)');
santa.style.setProperty('--d', (window.innerWidth < 640 ? 8 : 12) + 's');
santa.innerHTML = SEASON_SANTA_SVG; 
santa.addEventListener('animationend', function (e) {
if (e.target !== santa) return;
santa.remove();
seasonLayerTidy();
});
layer.appendChild(santa);
try { localStorage.setItem(SEASON_SANTA_KEY, String(Date.now())); } catch (e) {   }
return true;
}

function seasonScheduleSanta() {
if (seasonSantaTimer) { clearTimeout(seasonSantaTimer); seasonSantaTimer = null; }
var p = seasonCurrent();
if (!p.xmas || !seasonOn('santa') || seasonReduceMotion()) return;
var last = 0;
try { last = Number(localStorage.getItem(SEASON_SANTA_KEY)) || 0; } catch (e) { last = 0; }
var gap = p.eve ? (4 + Math.random() * 2) * 60000 : (10 + Math.random() * 8) * 60000;
var wait = Math.max(9000, last + gap - Date.now());
seasonSantaTimer = setTimeout(function () {
seasonSantaTimer = null;
seasonSanta();
seasonScheduleSanta();
}, wait);
}

var SEASON_TEXT_SNOW = '#mainGrid h2.font-head:not(.truncate), #mainGrid h3.font-head:not(.truncate), .nt-famname, '
+ '#dashboardScreen .dash-head h1, #dashClock';
var SEASON_TILE_SNOW = '#dashTiles .dash-tile';
var SEASON_NO_HOLLY = '.nt-famname, #dashClock'; 
var seasonSnowKeys = new WeakMap(); 
var seasonSnowMO = null;
var seasonSnowIO = null;
var seasonSnowTimer = null;
var seasonSnowCanvas = null;

var SEASON_SNOW_LETTER = (function () {
try { return new RegExp('[\\p{L}\\p{N}]', 'u'); } catch (e) { return /[0-9A-Za-z\u00C0-\u024F\u0370-\u052F\u0590-\u06FF\u3040-\u30FF\u3400-\u9FFF\uAC00-\uD7AF]/; }
})();

var SEASON_CJK_TEXT = /[\u3400-\u4DBF\u4E00-\u9FFF\uF900-\uFAFF]/;
function seasonSnowStart() {
if (seasonSnowMO || typeof MutationObserver !== 'function') { seasonSnowScanSoon(); return; }
seasonSnowMO = new MutationObserver(function (records) {
for (var i = 0; i < records.length; i++) {
var rec = records[i], t = rec.target;
if (rec.type === 'attributes') { seasonSnowScanSoon(); return; }

if (seasonLayer && (t === seasonLayer || seasonLayer.contains(t))) continue;
var changed = Array.prototype.slice.call(rec.addedNodes).concat(Array.prototype.slice.call(rec.removedNodes));
if (t === document.body && changed.length && changed.every(function (nd) {
return nd.classList && nd.classList.contains('pinn-season-layer');
})) continue;
seasonSnowScanSoon();
return;
}
});
seasonSnowMO.observe(document.body, { childList: true, subtree: true, characterData: true });

seasonSnowMO.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
if (typeof IntersectionObserver === 'function') {
seasonSnowIO = new IntersectionObserver(function (entries) {
entries.forEach(function (e) { if (e.isIntersecting) seasonSnowUpdate(e.target); });
});
}
window.addEventListener('resize', seasonSnowScanSoon);
if (document.fonts) {
if (document.fonts.ready) document.fonts.ready.then(seasonSnowRedoAll);
if (document.fonts.addEventListener) document.fonts.addEventListener('loadingdone', seasonSnowRedoAll);
}
seasonSnowScanSoon();
}
function seasonSnowStop() {
if (seasonSnowMO) { seasonSnowMO.disconnect(); seasonSnowMO = null; }
if (seasonSnowIO) { seasonSnowIO.disconnect(); seasonSnowIO = null; }
if (seasonSnowTimer) { clearTimeout(seasonSnowTimer); seasonSnowTimer = null; }
window.removeEventListener('resize', seasonSnowScanSoon);
if (document.fonts && document.fonts.removeEventListener) document.fonts.removeEventListener('loadingdone', seasonSnowRedoAll);
document.querySelectorAll('.pinn-snowy').forEach(function (el) {
el.classList.remove('pinn-snowy');
['--pinn-snow', '--pinn-snow-pad', '--pinn-snow-w', '--pinn-snow-h'].forEach(function (v) { el.style.removeProperty(v); });
});
seasonSnowKeys = new WeakMap();
}
function seasonSnowRedoAll() {
seasonSnowKeys = new WeakMap();
seasonSnowScanSoon();
}
function seasonSnowScanSoon() {
if (seasonSnowTimer) clearTimeout(seasonSnowTimer);
seasonSnowTimer = setTimeout(seasonSnowScan, 250);
}
function seasonSnowScan() {
seasonSnowTimer = null;
if (!seasonCurrent().winter || !seasonSnowOn()) return;
document.querySelectorAll(SEASON_TEXT_SNOW + ', ' + SEASON_TILE_SNOW).forEach(function (el) {
if (seasonSnowIO) seasonSnowIO.observe(el); 
seasonSnowUpdate(el);
});
}

function seasonRandom(text) {
var h = 2166136261;
for (var i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
return function () {
h += 0x6D2B79F5;
var t = h;
t = Math.imul(t ^ (t >>> 15), t | 1);
t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
}
function seasonSnowUpdate(el) {
if (!seasonCurrent().winter || !seasonSnowOn() || !el.isConnected) return;
var tile = el.matches(SEASON_TILE_SNOW);

if (!tile && SEASON_CJK_TEXT.test(el.textContent || '')) {
if (el.classList.contains('pinn-snowy') || el.style.getPropertyValue('--pinn-snow')) {
el.classList.remove('pinn-snowy');
['--pinn-snow', '--pinn-snow-pad', '--pinn-snow-w', '--pinn-snow-h'].forEach(function (v) { el.style.removeProperty(v); });
}
return;
}
var box = el.getBoundingClientRect();
if (box.width < 2 || box.height < 2) return; 
var dark = document.documentElement.classList.contains('dark');
var xmas = seasonCurrent().xmas && seasonOn('deco');
var key = [tile ? 'tile' : el.textContent, Math.round(box.width), Math.round(box.height), dark, xmas,
tile ? '' : getComputedStyle(el).font].join('|');
if (seasonSnowKeys.get(el) === key && el.classList.contains('pinn-snowy')) return;
seasonSnowKeys.set(el, key);
var res = tile ? seasonTileSnow(el, box, dark) : seasonTextSnow(el, box, dark, xmas && !el.matches(SEASON_NO_HOLLY));
if (!res) {
el.classList.remove('pinn-snowy');
return;
}
el.style.setProperty('--pinn-snow', 'url("data:image/svg+xml,' + encodeURIComponent(res.svg) + '")');
el.style.setProperty('--pinn-snow-pad', res.pad + 'px');
el.style.setProperty('--pinn-snow-w', res.w + 'px');
el.style.setProperty('--pinn-snow-h', res.h + 'px');
el.classList.add('pinn-snowy');
}



function seasonSnowPath(tops, step, hMax, rnd, sink) {
var n = tops.length, h = new Array(n).fill(0), i, j;
var ph1 = rnd() * 6.28, ph2 = rnd() * 6.28, f1 = 0.55 + rnd() * 0.5, f2 = 1.6 + rnd() * 0.9;
var k = Math.max(1, Math.round(1.2 / step));
for (i = 0; i < n; i++) {
if (tops[i] === null) continue;
var l = i, r = i;
for (j = 1; j <= k; j++) { if (i - j >= 0 && tops[i - j] !== null) l = i - j; else break; }
for (j = 1; j <= k; j++) { if (i + j < n && tops[i + j] !== null) r = i + j; else break; }
var slope = r > l ? Math.abs(tops[r] - tops[l]) / ((r - l) * step) : 1;
var flat = Math.max(0, 1 - slope / 0.9);
flat = flat * flat * (3 - 2 * flat);
var x = i * step / Math.max(hMax, 1);
var bump = 0.8 + 0.2 * Math.sin(x * f1 + ph1) + 0.12 * Math.sin(x * f2 + ph2);
h[i] = hMax * flat * bump;
}

var rad = Math.max(1, Math.round(hMax * 0.7 / step)), soft = h.slice();
for (i = 0; i < n; i++) {
if (tops[i] === null) continue;
var sum = 0, cnt = 0;
for (j = -rad; j <= rad; j++) {
var q = i + j;
if (q < 0 || q >= n || tops[q] === null) continue;
sum += h[q]; cnt++;
}
soft[i] = Math.min(h[i] * 1.15 + 0.2, sum / cnt);
}

var minH = Math.max(0.35, hMax * 0.12), d = '', edge = '';
i = 0;
while (i < n) {
if (tops[i] === null || soft[i] < minH) { i++; continue; }
var a = i;
while (i < n && tops[i] !== null && soft[i] >= minH * 0.6) i++;
var b = i - 1;
var pts = [];
var over = function (from, dir) {
var m = Math.round(Math.min(soft[from] * 0.5, 1.6) / step);
var res = [];
for (var s2 = 1; s2 <= m; s2++) {
var q2 = from + dir * s2;
if (q2 < 0 || q2 >= n || tops[q2] !== null) break;
res.push({ x: q2, t: tops[from] + s2 * step * 0.6, h: soft[from] * (1 - s2 / (m + 1)) });
}
return res;
};
var left = over(a, -1).reverse(), right = over(b, 1);
left.forEach(function (p) { pts.push(p); });
for (j = a; j <= b; j++) pts.push({ x: j, t: tops[j], h: soft[j] });
right.forEach(function (p) { pts.push(p); });
if (pts.length < 2) continue;
var every = Math.max(1, Math.round(1 / step)), top = [], bottom = [];
for (j = 0; j < pts.length; j++) {
if (j % every && j !== pts.length - 1) continue;
var px = (pts[j].x * step + step / 2).toFixed(1);
top.push(px + ' ' + (pts[j].t - pts[j].h).toFixed(1));
bottom.push(px + ' ' + (pts[j].t + sink).toFixed(1));
}
d += 'M' + top.join('L') + 'L' + bottom.reverse().join('L') + 'Z';
edge += 'M' + top.join('L');
}
return { d: d, edge: edge, h: soft };
}
var SEASON_HOLLY = '<path d="M12 11C9 7 4 6 1 8C3 9 3 11 2 13C5 12 6 14 7 15C9 13 11 13 12 11Z" fill="#2f7a43"/>'
+ '<path d="M12 11C15 7 20 6 23 8C21 9 21 11 22 13C19 12 18 14 17 15C15 13 13 13 12 11Z" fill="#276b39"/>'
+ '<circle cx="10" cy="7" r="2.6" fill="#d1263b"/><circle cx="14.2" cy="6.4" r="2.6" fill="#e23447"/>'
+ '<circle cx="12.2" cy="3.4" r="2.4" fill="#c41d33"/><circle cx="13" cy="2.7" r=".7" fill="#fff" opacity=".7"/>';



function seasonSnowSvg(w, h, paths, edge, extra, dark, fill) {
var line = '<path d="' + paths + '" fill="none" stroke="' + (dark ? '#9fb6ca' : '#8aa6bf') + '" stroke-width=".75" stroke-linejoin="round"/>';
var shade = fill ? '' : '<path d="' + paths + '" fill="url(#ps)"/>';
var defs = fill ? '' : '<defs><linearGradient id="ps" x1="0" y1="0" x2="0" y2="1"><stop offset=".45" stop-color="#ffffff" stop-opacity="0"/>'
+ '<stop offset="1" stop-color="#c9dae9"/></linearGradient></defs>';
return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + w + ' ' + h + '" width="' + w + '" height="' + h + '">' + defs
+ '<path d="' + paths + '" fill="' + (fill || '#ffffff') + '"/>' + shade + line + (extra || '') + '</svg>';
}

function seasonTextSnow(el, box, dark, holly) {
var cs = getComputedStyle(el);
var size = parseFloat(cs.fontSize) || 16;
var pad = Math.ceil(size * 0.45);
var w = Math.ceil(box.width) + 2, h = Math.ceil(box.height) + pad;
if (w > 2400 || h > 600) return null;
var S = 2;
if (!seasonSnowCanvas) seasonSnowCanvas = document.createElement('canvas');
var cv = seasonSnowCanvas;
cv.width = w * S; cv.height = h * S;
var ctx = cv.getContext('2d', { willReadFrequently: true });
if (!ctx) return null;
ctx.setTransform(S, 0, 0, S, 0, 0);
ctx.clearRect(0, 0, w, h);
ctx.fillStyle = '#000';
ctx.textBaseline = 'alphabetic';
var walker = document.createTreeWalker(el, NodeFilter.SHOW_TEXT);
var range = document.createRange();
var lines = [], node, count = 0;
while ((node = walker.nextNode()) && count < 120) {
var pcs = getComputedStyle(node.parentElement);
if (pcs.visibility === 'hidden') continue;
ctx.font = pcs.fontStyle + ' ' + pcs.fontWeight + ' ' + pcs.fontSize + ' ' + pcs.fontFamily;
var upper = pcs.textTransform === 'uppercase';
var text = node.data;
for (var i = 0; i < text.length && count < 120; i++) {
var code = text.charCodeAt(i);
var len = (code >= 0xD800 && code <= 0xDBFF) ? 2 : 1;
var ch = text.substr(i, len);
i += len - 1;
if (/\s/.test(ch) || !SEASON_SNOW_LETTER.test(ch)) continue;
range.setStart(node, i - len + 1); range.setEnd(node, i + 1);
var rects = range.getClientRects();
if (!rects.length || rects[0].width < 0.5) continue;
var rc = rects[0];
var m = ctx.measureText(upper ? ch.toUpperCase() : ch);
var asc = m.fontBoundingBoxAscent, desc = m.fontBoundingBoxDescent;
var base = (asc && desc) ? rc.top + rc.height * asc / (asc + desc) : rc.top + rc.height * 0.8;
var x = rc.left - box.left, y = base - box.top + pad;
ctx.fillText(upper ? ch.toUpperCase() : ch, x, y);
count++;

var line = null;
for (var L = 0; L < lines.length; L++) if (Math.abs(lines[L].base - y) < size * 0.4) { line = lines[L]; break; }
if (!line) { line = { base: y, top: rc.top - box.top + pad, x0: x, x1: x + rc.width, glyphs: [] }; lines.push(line); }
line.glyphs.push([x, x + rc.width]);
line.top = Math.min(line.top, rc.top - box.top + pad);
line.x0 = Math.min(line.x0, x); line.x1 = Math.max(line.x1, x + rc.width);
}
}
if (!count) return null;
var img = ctx.getImageData(0, 0, cv.width, cv.height).data;
var cols = w * S, step = 1 / S, rnd = seasonRandom(el.textContent);
var hMax = size * 0.2, d = '', edge = '', extra = '';
lines.forEach(function (line, li) {
var tops = new Array(cols).fill(null);
var y0 = Math.max(0, Math.floor(line.top * S)), y1 = Math.min(cv.height, Math.ceil((line.base + size * 0.35) * S));
var c0 = Math.max(0, Math.floor(line.x0 * S) - 2), c1 = Math.min(cols, Math.ceil(line.x1 * S) + 2);
for (var c = c0; c < c1; c++) {
for (var y = y0; y < y1; y++) {
if (img[(y * cols + c) * 4 + 3] > 110) { tops[c] = y / S; break; }
}
}


line.glyphs.forEach(function (g) {
var a = Math.max(c0, Math.floor(g[0] * S)), b = Math.min(c1, Math.ceil(g[1] * S));
var hi = Infinity, q;
for (q = a; q < b; q++) if (tops[q] !== null && tops[q] < hi) hi = tops[q];
if (hi === Infinity) return;
for (q = a; q < b; q++) if (tops[q] !== null && tops[q] > hi + size * 0.3) tops[q] = null;
});
var res = seasonSnowPath(tops, step, hMax, rnd, 0.6);
d += res.d;
edge += res.edge;
if (holly && li === 0) {

var best = -1, bh = 0, lim = c0 + (c1 - c0) * 0.6;
for (var q = c0; q < lim; q++) if (tops[q] !== null && res.h[q] > bh) { bh = res.h[q]; best = q; }
if (best >= 0 && bh > hMax * 0.4) {
var hs = size * 0.55 / 24;
var hx = best * step - 12 * hs, hy = tops[best] - res.h[best] - 12 * hs;
extra = '<g transform="translate(' + hx.toFixed(1) + ' ' + hy.toFixed(1) + ') scale(' + hs.toFixed(3) + ')">' + SEASON_HOLLY + '</g>';
}
}
});
if (!d) return null;
return { svg: seasonSnowSvg(w, h, d, edge, extra, dark), pad: pad, w: w, h: h };
}

function seasonTileSnow(el, box, dark) {
var w = Math.round(box.width), radius = parseFloat(getComputedStyle(el).borderTopLeftRadius) || 0;
var pad = 22, h = pad + Math.min(radius, 30) + 12, step = 0.5;
var idx = Array.prototype.indexOf.call(el.parentNode ? el.parentNode.children : [], el);
var rnd = seasonRandom('tile' + idx + (el.textContent || '').trim().slice(0, 20));
var n = Math.round(w / step), tops = new Array(n);
for (var i = 0; i < n; i++) {
var x = i * step + step / 2, t = 0;
if (x < radius) t = radius - Math.sqrt(Math.max(0, radius * radius - (radius - x) * (radius - x)));
else if (x > w - radius) t = radius - Math.sqrt(Math.max(0, radius * radius - (x - (w - radius)) * (x - (w - radius))));
tops[i] = t + pad;
}
var res = seasonSnowPath(tops, step, 10 + rnd() * 7, rnd, 1.5);
if (!res.d) return null;

var drops = '', count = 1 + Math.floor(rnd() * 3);
for (var k = 0; k < count; k++) {
var dx = radius + rnd() * Math.max(10, w - 2 * radius);
var len = 3 + rnd() * 6, y = pad + 1;
drops += 'M' + (dx - 2.6).toFixed(1) + ' ' + y + 'Q' + (dx - 2.4).toFixed(1) + ' ' + (y + len).toFixed(1) + ' ' + dx.toFixed(1)
+ ' ' + (y + len + 1.8).toFixed(1) + 'Q' + (dx + 2.4).toFixed(1) + ' ' + (y + len).toFixed(1) + ' ' + (dx + 2.6).toFixed(1) + ' ' + y + 'Z';
}
var defs = '<defs><linearGradient id="g" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="' + (dark ? '#ffffff' : '#f2f7fb') + '"/>'
+ '<stop offset=".55" stop-color="' + (dark ? '#ffffff' : '#eaf1f7') + '"/><stop offset="1" stop-color="#d5e2ee"/></linearGradient></defs>';
var dropsSvg = '<path d="' + drops + '" fill="#ffffff" stroke="#a9bfd1" stroke-width=".7"/>';
var svg = seasonSnowSvg(w, h, res.d, res.edge, dropsSvg, dark, 'url(#g)').replace('<path', defs + '<path');
return { svg: svg, pad: pad, w: w, h: h };
}

function seasonReadParts(off, winter, xmas) {
seasonOff = {};
String(off || '').split(',').forEach(function (k) { if (SEASON_PARTS.indexOf(k) >= 0) seasonOff[k] = true; });
seasonRange = { winter: seasonCleanRange(winter, SEASON_DEFAULT.winter), xmas: seasonCleanRange(xmas, SEASON_DEFAULT.xmas) };
}
function seasonOffText() { return SEASON_PARTS.filter(function (k) { return seasonOff[k]; }).join(','); }
function seasonStoreDevice() {
try {
localStorage.setItem(SEASON_DEVICE_KEY, seasonFx ? '1' : '0');
localStorage.setItem(SEASON_PARTS_KEY, JSON.stringify({ off: seasonOffText(), winter: seasonRange.winter, xmas: seasonRange.xmas }));
} catch (e) {   }
}

function seasonLoad(w) {
seasonFx = !(w && w.seasonFx === false);
seasonReadParts(w && w.seasonOff, w && w.seasonWinter, w && w.seasonXmas);
seasonStoreDevice();
seasonApply();
seasonSyncInputs();
}

function seasonDesignValues() {
return { seasonFx: seasonFx, seasonOff: seasonOffText(), seasonWinter: seasonRange.winter, seasonXmas: seasonRange.xmas };
}
function seasonSyncInputs() {
var t = document.getElementById('seasonFxToggle');
if (t) t.checked = seasonFx;
var box = document.getElementById('seasonBtns');
if (box) box.style.opacity = seasonFx ? '' : '0.5';

var fmt = function (range) {
var p = range.split('|');
var d = function (md) {
var x = new Date(2000, Number(md.slice(0, 2)) - 1, Number(md.slice(3, 5)));
try { return x.toLocaleDateString(typeof sysLocale === 'function' ? sysLocale() : undefined, { day: 'numeric', month: 'short' }); }
catch (e) { return md.slice(3, 5) + '.' + md.slice(0, 2) + '.'; }
};
return d(p[0]) + ' – ' + d(p[1]);
};
var w = document.getElementById('seasonWinterRange');
if (w) w.textContent = fmt(seasonRange.winter);
var x = document.getElementById('seasonXmasRange');
if (x) x.textContent = fmt(seasonRange.xmas);
}
 
var seasonModalKind = '';
var SEASON_MODAL_PARTS = { winter: ['snow', 'flurry', 'land'], xmas: ['lights', 'deco', 'santa'] };

function seasonFillSelects() {
var monthSel = ['seasonFromM', 'seasonToM'], daySel = ['seasonFromD', 'seasonToD'];
daySel.forEach(function (id) {
var el = document.getElementById(id);
if (!el || el.options.length) return;
for (var d = 1; d <= 31; d++) el.add(new Option(String(d), ('0' + d).slice(-2)));
});
monthSel.forEach(function (id) {
var el = document.getElementById(id);
if (!el || el.options.length) return;
for (var m = 1; m <= 12; m++) {
var name = String(m);
try { name = new Date(2000, m - 1, 1).toLocaleDateString(typeof sysLocale === 'function' ? sysLocale() : undefined, { month: 'long' }); } catch (e) { name = String(m); }
el.add(new Option(name, ('0' + m).slice(-2)));
}
});
}
function seasonOpenModal(kind) {
seasonModalKind = kind;
seasonFillSelects();
var range = seasonRange[kind].split('|');
document.getElementById('seasonModalTitle').textContent = tk(kind === 'winter' ? 'settings.season.winter' : 'settings.season.xmas');
document.getElementById('seasonFromM').value = range[0].slice(0, 2);
document.getElementById('seasonFromD').value = range[0].slice(3, 5);
document.getElementById('seasonToM').value = range[1].slice(0, 2);
document.getElementById('seasonToD').value = range[1].slice(3, 5);
document.querySelectorAll('#seasonModal [data-season-part]').forEach(function (row) {
var part = row.getAttribute('data-season-part');
var mine = SEASON_MODAL_PARTS[kind].indexOf(part) >= 0;
row.classList.toggle('hidden', !mine);
var input = row.querySelector('input');
if (input) input.checked = !seasonOff[part];
});
pinnModalToTop('seasonModal').classList.remove('hidden');
}
function seasonCloseModal() {
var m = document.getElementById('seasonModal');
if (m) m.classList.add('hidden');
seasonModalKind = '';
}
function seasonSaveModal() {
var kind = seasonModalKind;
if (!kind) return;
var v = function (id) { return document.getElementById(id).value; };
seasonRange[kind] = seasonCleanRange(v('seasonFromM') + '-' + v('seasonFromD') + '|' + v('seasonToM') + '-' + v('seasonToD'), SEASON_DEFAULT[kind]);
SEASON_MODAL_PARTS[kind].forEach(function (part) {
var input = document.querySelector('#seasonModal [data-season-part="' + part + '"] input');
if (!input) return;
if (input.checked) delete seasonOff[part];
else seasonOff[part] = true;
});
seasonStoreDevice();
seasonLastFlurry = 0;
seasonSnowRedoAll();
seasonApply();
seasonSyncInputs();
if (typeof savePersonalDesign === 'function') savePersonalDesign();
seasonCloseModal();
}
function seasonResetModal() {
var kind = seasonModalKind;
if (!kind) return;
var range = SEASON_DEFAULT[kind].split('|');
document.getElementById('seasonFromM').value = range[0].slice(0, 2);
document.getElementById('seasonFromD').value = range[0].slice(3, 5);
document.getElementById('seasonToM').value = range[1].slice(0, 2);
document.getElementById('seasonToD').value = range[1].slice(3, 5);
document.querySelectorAll('#seasonModal [data-season-part] input').forEach(function (input) { input.checked = true; });
}
function seasonPreview() {
seasonPreviewUntil = Date.now() + 60000;
seasonLastFlurry = 0;
seasonApply();
seasonFlurry();
setTimeout(seasonSanta, 1500);
if (seasonPreviewTimer) clearTimeout(seasonPreviewTimer);
seasonPreviewTimer = setTimeout(function () {
seasonPreviewTimer = null;
seasonPreviewUntil = 0;
seasonApply();
}, 60500);
}

function seasonLogoTap() {
if (!seasonCurrent().winter) return;
seasonLastFlurry = 0;
seasonFlurry();
if (seasonCurrent().xmas && seasonOn('santa') && Math.random() < 0.5) setTimeout(seasonSanta, 900);
}
(function seasonInit() {
try { seasonFx = localStorage.getItem(SEASON_DEVICE_KEY) !== '0'; } catch (e) { seasonFx = true; }
try {
var dev = JSON.parse(localStorage.getItem(SEASON_PARTS_KEY) || 'null') || {};
seasonReadParts(dev.off, dev.winter, dev.xmas);
} catch (e) { seasonReadParts('', '', ''); }
var toggle = document.getElementById('seasonFxToggle');
if (toggle) {
toggle.addEventListener('change', function () {
seasonFx = !!toggle.checked;
seasonStoreDevice();
seasonLastFlurry = 0;
seasonStarted = false;
seasonApply();
seasonSyncInputs();
if (typeof savePersonalDesign === 'function') savePersonalDesign();
});
}
var wBtn = document.getElementById('seasonWinterBtn');
if (wBtn) wBtn.addEventListener('click', function () { seasonOpenModal('winter'); });
var xBtn = document.getElementById('seasonXmasBtn');
if (xBtn) xBtn.addEventListener('click', function () { seasonOpenModal('xmas'); });
var save = document.getElementById('seasonModalSave');
if (save) save.addEventListener('click', seasonSaveModal);
var cancel = document.getElementById('seasonModalCancel');
if (cancel) cancel.addEventListener('click', seasonCloseModal);
var reset = document.getElementById('seasonModalReset');
if (reset) reset.addEventListener('click', seasonResetModal);
var modal = document.getElementById('seasonModal');
if (modal) modal.addEventListener('click', function (e) { if (e.target === modal) seasonCloseModal(); });
var btn = document.getElementById('seasonPreviewBtn');
if (btn) btn.addEventListener('click', seasonPreview);
document.querySelectorAll('.pinn-logo-wrap').forEach(function (el) { el.addEventListener('click', seasonLogoTap); });
document.addEventListener('visibilitychange', function () {
if (document.hidden) { seasonHiddenAt = Date.now(); return; }
var away = seasonHiddenAt ? Date.now() - seasonHiddenAt : 0;
seasonHiddenAt = 0;
seasonApply();
if (away >= SEASON_BREAK_MS) seasonFlurry();
});
seasonApply();
seasonSyncInputs();
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('winterlook');

;
/* js/calsync.js */


 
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
location.href = r.url; 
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

async function googleReturnFromUrl() {
const params = PinnRoute.query();
const result = PINN_VOCAB.value('googleLink', params.get('google') || '');
if (!result) return;
const reason = pinnCalServerText(params.get('reason') || ''); 
const note = pinnCalServerText(params.get('note') || '');
const personal = params.get('personal') === '1';

if (params.get('contacts') === '1' && !isCurrentUserGuest() && await paWaitFor('contacts.googleReturn', 6000)) {
try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {   }
paCall('contacts.googleReturn', { ok: result === 'connected', text: reason || note });
return;
}
try { history.replaceState(null, '', location.pathname + location.hash); } catch (e) {   }
if (isCurrentUserGuest()) return;
if (personal) { await pinnCalGoogleReturn(result, reason, note); return; } 
setView('settings');
openSettingsCard('pinnCalSettings');
await openCalendarModal();
if (result === 'connected') {
showGoogleMsg(note ? tk('calLink.connectedNote', { note }) : tk('calLink.googleConnected'), !note);
} else {
showGoogleMsg(reason || tk('calLink.googleConnectFailed'), false);
}
}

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
try { document.activeElement && document.activeElement.blur(); } catch (e) {   }
await refreshAppleServerStatus();
showAppleCredsStatus(tk('calLink.savedPick'), true);
document.getElementById('appleCalError').classList.add('hidden');
if (r.calendars && r.calendars.length) await loadAppleCalendarList(); 
armModalSnapshot('appleCalendarModal');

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
try { renderPinnCalLegacy(); } catch (e) {   }
if (!calendarsUsable()) return;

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

events = []; eventsServer = [];
renderCalendar();
renderTasks();
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('calsync');

;
/* js/calendaraccount.js */




 
var homeSugTimer = null;
var homeSugSeq = 0;
var homeSugHits = [];

var wxPlaceSugTimer = null;
var wxPlaceSugSeq = 0;
var wxPlaceHits = [];
function homeSetStatus(text, err) {
const el = document.getElementById('homeStatus');
if (!el) return;
el.textContent = text || '';
el.classList.toggle('err', !!err);
}
function renderHomeSettings() {
const card = document.getElementById('homeCard');
if (!card) return;
const guest = isCurrentUserGuest();
const canEdit = homeCanEdit && !guest && !homeServerMissing;
if (homeServerMissing) {
card.innerHTML = `<div class="home-card-title">${escapeHtml(tk('settings.home.serverMissing'))}</div><div class="home-card-sub">${escapeHtml(tk('settings.home.serverMissingText'))}</div>`;
} else if (homeInfo) {
const sun = homeSunLine();
card.innerHTML = `<div class="home-card-title">🏠 ${escapeHtml(homeInfo.title || tk('settings.home.title'))}</div>
      <div class="home-card-sub">${escapeHtml([homeInfo.addition, homeInfo.stateName && !String(homeInfo.addition || '').includes(homeInfo.stateName) ? homeStateLabel(homeInfo.state) || homeInfo.stateName : ''].filter(Boolean).join(' · '))}</div>
      ${sun ? `<div class="home-card-sun">${tk('settings.home.sunToday', { sun })}</div>` : ''}`;
} else {
card.innerHTML = `<div class="home-card-title">${escapeHtml(tk('settings.home.notSet'))}</div>
      <div class="home-card-sub">${escapeHtml(canEdit ? tk('settings.home.notSetEdit') : tk('settings.home.notSetAdmin'))}</div>`;
}
document.getElementById('homeEditBox').classList.toggle('hidden', !canEdit);
const input = document.getElementById('homeAddressInput');
input.placeholder = homeInfo ? tk('settings.home.newAddress') : tk('settings.home.addressPlaceholder');
document.getElementById('homeRemoveBtn').classList.toggle('hidden', !homeInfo);

const mig = document.getElementById('homeMigrateBtn');
const wl = weatherLocation;
const canMigrate = !homeInfo && wl && wl.lat != null && wl.lon != null;
mig.classList.toggle('hidden', !canMigrate);
if (canMigrate) mig.textContent = tk('settings.home.migrateWeather') + (wl.label ? ' (' + wl.label + ')' : '');
const sel = document.getElementById('homeStateSelect');
const bl = homeState();
sel.innerHTML = `<option value="">– ${escapeHtml(bl ? tk('settings.holidays.stateNone') : tk('settings.holidays.statePick'))} –</option>` +
Object.keys(HOME_COUNTRIES).map(k => `<option value="${k}"${k === bl ? ' selected' : ''}>${escapeHtml(homeStateLabel(k))}</option>`).join('');
sel.disabled = !canEdit;
const o = homeOptions || {};
const hol = document.getElementById('homeShowHolidays');
const sch = document.getElementById('homeShowSchool');
hol.checked = o.holidays !== false;
sch.checked = o.schoolHolidays !== false;

const calOk = !!homeInfo && !homeServerMissing;
sel.disabled = hol.disabled = sch.disabled = !canEdit || !calOk;
document.getElementById('homeCalOptions').classList.toggle('set-disabled', !calOk);
const hint = document.getElementById('homeCalHint');
if (homeServerMissing) {
hint.className = 'set-hint';
hint.innerHTML = `<span>⚠️</span><span>${escapeHtml(tk('settings.holidays.serverMissing'))}</span>`;
} else if (!calOk) {
hint.className = 'set-hint';
hint.innerHTML = `<span>🏠</span><span>${canEdit ? tk('settings.holidays.needHomeEdit') : tk('settings.holidays.needHomeAdmin')}</span>${canEdit ? `<button type="button" class="set-hint-btn" data-open-home>${escapeHtml(tk('settings.holidays.setHome'))}</button>` : ''}`;
} else {
hint.className = 'set-hint ok';
const stateName = homeInfo.state ? homeStateLabel(homeInfo.state) : homeInfo.stateName;
hint.innerHTML = `<span>🏠</span><span>${escapeHtml(stateName ? tk('settings.holidays.basedOnHomeState', { state: stateName }) : tk('settings.holidays.basedOnHome'))}</span>`;
}
const wx = o.weather || {};
const wxHost = document.getElementById('homeWeatherHost');
const wxKey = document.getElementById('homeWeatherKey');
if (wxHost && wxKey) {
wxHost.value = wx.apiHost || '';
wxKey.value = '';
wxKey.placeholder = tk(wx.hasKey ? 'settings.home.weather.keySaved' : 'settings.home.weather.keyPlaceholder');
document.getElementById('homeWeatherClear').classList.toggle('hidden', !wx.hasKey);
homeSetWeatherStatus(tk(wx.hasKey ? 'settings.home.weather.activeQweather' : 'settings.home.weather.activeDefault'), false);
}
wxRenderPlaceList();
}
function homeSetCalStatus(text, err) {
const el = document.getElementById('homeCalStatus');
if (!el) return;
el.textContent = text || '';
el.classList.toggle('err', !!err);
}
function homeSetWeatherStatus(text, err) {
const el = document.getElementById('homeWeatherStatus');
if (!el) return;
el.textContent = text || '';
el.classList.toggle('err', !!err);
}

document.getElementById('homeCalHint').addEventListener('click', (ev) => {
if (!ev.target.closest('[data-open-home]')) return;
const det = document.getElementById('homeSettingsAccordion');
if (!det) return;
det.open = true;
setTimeout(() => {
try { det.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { det.scrollIntoView(); }
const inp = document.getElementById('homeAddressInput');
if (inp && !document.getElementById('homeEditBox').classList.contains('hidden') && !window.matchMedia('(pointer: coarse)').matches) inp.focus({ preventScroll: true });
}, 60);
});
function homeRenderSuggestions(list, msg) {
const box = document.getElementById('homeSuggest');
if (!box) return;
homeSugHits = Array.isArray(list) ? list : [];
if (msg) { box.innerHTML = `<p class="home-sug-msg">${escapeHtml(msg)}</p>`; return; }
if (!homeSugHits.length) { box.innerHTML = ''; return; }

box.innerHTML = homeSugHits.slice().reverse().map(h => {
const i = homeSugHits.indexOf(h);
return `<button type="button" class="home-sug-row" role="option" data-homehit="${i}">
      <span>📍</span><span class="min-w-0"><b>${escapeHtml(h.title)}</b><span class="home-sug-z">${escapeHtml(h.addition || '')}</span></span>
    </button>`;
}).join('');
}
async function homeSearch(q) {
const seq = ++homeSugSeq;
try {
const res = await apiFetch('/api/pinn/residence/search?q=' + encodeURIComponent(q), { cache: 'no-store' });
if (seq !== homeSugSeq) return;
if (res.status === 404) { homeRenderSuggestions([], tk('settings.home.serverPartMissing')); return; }
const body = await res.json().catch(() => ({}));
if (seq !== homeSugSeq) return;
const list = Array.isArray(body.results) ? body.results : [];
homeRenderSuggestions(list, list.length ? '' : (body.error || tk('settings.home.noMatch')));
} catch (e) {
if (seq === homeSugSeq) homeRenderSuggestions([], tk('settings.home.searchOffline'));
}
}
async function homeSave(hit) {
homeSetStatus(tk('common.saving'));
try {
const res = await apiFetch('/api/pinn/residence', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(hit) });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('common.saveFailed'));
document.getElementById('homeAddressInput').value = '';
homeRenderSuggestions([]);
homeApply(body, outboxFamily());
const z = body.home;
homeSetStatus(z && z.country === 'DE' && !z.state ? tk('settings.home.savedPickState') : tk('common.savedCheck'));
hcLoadSchoolHolidays(true);
} catch (e) {
homeSetStatus(navigator.onLine === false ? tk('settings.home.offline') : e.message, true);
}
}
async function homeSetOptions(patch) {
homeSetCalStatus(tk('common.saving'));
try {
const res = await apiFetch('/api/pinn/residence/options', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(patch) });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('common.saveFailed'));
homeApply(body, outboxFamily());
homeSetCalStatus(tk('common.savedCheck'));
if (patch.state !== undefined || patch.schoolHolidays) hcLoadSchoolHolidays(true);
} catch (e) {
homeSetCalStatus(navigator.onLine === false ? tk('common.noNas') : e.message, true);
renderHomeSettings();
}
}
async function homeSaveWeather(clearKey) {
const hostEl = document.getElementById('homeWeatherHost');
const keyEl = document.getElementById('homeWeatherKey');
const host = hostEl ? hostEl.value.trim() : '';
const key = keyEl ? keyEl.value.trim() : '';
const payload = { apiHost: host };
if (clearKey) payload.clearKey = true;
else if (key) payload.apiKey = key;
homeSetWeatherStatus(tk('common.saving'));
try {
const res = await apiFetch('/api/pinn/residence/weather-config', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('common.saveFailed'));
homeApply(body, outboxFamily());
const wc = (body.options && body.options.weather) || {};
homeSetWeatherStatus(tk('settings.home.weather.saved') + ' ' + tk(wc.hasKey ? 'settings.home.weather.activeQweather' : 'settings.home.weather.activeDefault'), false);
if (typeof fetchWeather === 'function') fetchWeather();
} catch (e) {
homeSetWeatherStatus(navigator.onLine === false ? tk('common.noNas') : e.message, true);
}
}


function wxSetPlaceStatus(text, err) {
const el = document.getElementById('homeWxPlaceStatus');
if (!el) return;
el.textContent = text || '';
el.classList.toggle('err', !!err);
}
function wxRenderPlaceSuggestions(list, msg) {
const box = document.getElementById('homeWxPlaceSug');
if (!box) return;
wxPlaceHits = Array.isArray(list) ? list : [];
if (msg) { box.innerHTML = `<p class="home-sug-msg">${escapeHtml(msg)}</p>`; return; }
if (!wxPlaceHits.length) { box.innerHTML = ''; return; }
box.innerHTML = wxPlaceHits.map((h, i) => {
const label = [h.title, h.addition].filter(Boolean).join(', ');
return `<button type="button" class="home-sug-row" role="option" data-wxplhit="${i}">
      <span>📍</span><span class="min-w-0"><b>${escapeHtml(h.title || label)}</b>${h.addition ? `<span class="home-sug-z">${escapeHtml(h.addition)}</span>` : ''}</span>
    </button>`;
}).join('');
}
function wxRenderPlaceList() {
const box = document.getElementById('homeWxPlaceList');
if (!box) return;
const list = (typeof wxPlaces !== 'undefined' && Array.isArray(wxPlaces)) ? wxPlaces : [];
if (!list.length) {
box.innerHTML = `<p class="home-sug-msg">${escapeHtml(tk('settings.home.weather.places.empty'))}</p>`;
return;
}
box.innerHTML = list.map(p => {
const id = escapeHtml(String(p.id != null ? p.id : ''));
const label = escapeHtml([p.title, p.addition].filter(Boolean).join(', '));
return `<div class="home-row" data-wxplace="${id}">
      <span class="min-w-0"><b>${label}</b><small>${escapeHtml([p.lat, p.lon].filter(v => v != null).join(', '))}</small></span>
      <button type="button" class="home-btn danger" data-wxplremove="${id}">${escapeHtml(tk('settings.home.weather.places.remove'))}</button>
    </div>`;
}).join('');
}
async function wxPlaceSearch(q) {
const seq = ++wxPlaceSugSeq;
try {
const res = await apiFetch('/api/pinn/residence/search?q=' + encodeURIComponent(q) + '&wide=1', { cache: 'no-store' });
if (seq !== wxPlaceSugSeq) return;
if (res.status === 404) { wxRenderPlaceSuggestions([], tk('settings.home.serverPartMissing')); return; }
const body = await res.json().catch(() => ({}));
if (seq !== wxPlaceSugSeq) return;
const list = Array.isArray(body.results) ? body.results : [];
wxRenderPlaceSuggestions(list, list.length ? '' : (body.error || tk('settings.home.noMatch')));
} catch (e) {
if (seq === wxPlaceSugSeq) wxRenderPlaceSuggestions([], tk('settings.home.searchOffline'));
}
}
async function wxPlaceAdd(hit) {
wxSetPlaceStatus(tk('common.saving'));
try {
await wxPlacesAdd(hit);
wxRenderPlaceList();
wxRenderPlaceSuggestions([]);
const inp = document.getElementById('homeWxPlaceSearch');
if (inp) inp.value = '';
wxSetPlaceStatus(tk('settings.home.weather.places.added'), false);
} catch (e) {
wxSetPlaceStatus(navigator.onLine === false ? tk('common.noNas') : e.message, true);
}
}
async function wxPlaceRemove(id) {
if (!confirm(tk('settings.home.weather.places.confirmRemove'))) return;
wxSetPlaceStatus(tk('common.removing'));
try {
await wxPlacesRemove(id);
wxRenderPlaceList();
wxSetPlaceStatus(tk('settings.home.weather.places.removed'), false);
} catch (e) {
wxSetPlaceStatus(navigator.onLine === false ? tk('common.noNas') : e.message, true);
}
}
async function homeFromCoords(lat, lon, fallbackTitle) {
homeSetStatus(tk('settings.home.resolving'));
let hit = null;
try {
const res = await apiFetch(`/api/pinn/residence/address?lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}`, { cache: 'no-store' });
const body = await res.json().catch(() => ({}));
hit = Array.isArray(body.results) && body.results[0] ? body.results[0] : null;
} catch (e) { hit = null; }
const data = hit || { lat, lon, title: fallbackTitle || tk('settings.home.title'), addition: '' };
const label = [data.title, data.addition].filter(Boolean).join(', ');
homeSetStatus('');
if (!confirm(tk('settings.home.confirmUse') + '\n\n' + label)) return;
await homeSave(data);
}
document.getElementById('homeAddressInput').addEventListener('input', (ev) => {
const q = ev.target.value.trim();
clearTimeout(homeSugTimer);
homeSetStatus('');
if (q.length < 3) { homeSugSeq++; homeRenderSuggestions([]); return; }
homeSugTimer = setTimeout(() => homeSearch(q), 350);
});
document.getElementById('homeAddressInput').addEventListener('keydown', (ev) => {
if (ev.key !== 'Enter') return;
ev.preventDefault();
if (homeSugHits.length) homeSave(homeSugHits[0]);
else { const q = ev.target.value.trim(); if (q.length >= 3) homeSearch(q); }
});
document.getElementById('homeSuggest').addEventListener('click', (ev) => {
const btn = ev.target.closest('[data-homehit]');
if (!btn) return;
const hit = homeSugHits[Number(btn.dataset.homehit)];
if (hit) homeSave(hit);
});
document.getElementById('homeUseLocationBtn').addEventListener('click', () => {

if (!navigator.geolocation) { homeSetStatus(tk('settings.home.noGeo'), true); return; }
const btn = document.getElementById('homeUseLocationBtn');
btn.disabled = true;
homeSetStatus(tk('settings.home.locating'));
navigator.geolocation.getCurrentPosition(
(pos) => { btn.disabled = false; homeFromCoords(pos.coords.latitude, pos.coords.longitude, tk('settings.home.title')); },
() => { btn.disabled = false; homeSetStatus(tk('settings.home.geoDenied'), true); },
{ enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 });
});
document.getElementById('homeMigrateBtn').addEventListener('click', () => {
const wl = weatherLocation;
if (wl && wl.lat != null && wl.lon != null) homeFromCoords(wl.lat, wl.lon, wl.label || tk('settings.home.title'));
});
document.getElementById('homeRemoveBtn').addEventListener('click', async () => {
if (!confirm(tk('settings.home.confirmRemove'))) return;
homeSetStatus(tk('common.removing'));
try {
const res = await apiFetch('/api/pinn/residence/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{}' });
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('common.removeFailed'));
homeApply(body, outboxFamily());
homeSetStatus(tk('common.removed'));
} catch (e) {
homeSetStatus(e.message, true);
}
});
document.getElementById('homeStateSelect').addEventListener('change', (ev) => homeSetOptions({ state: ev.target.value }));
document.getElementById('homeShowHolidays').addEventListener('change', (ev) => homeSetOptions({ holidays: ev.target.checked }));
document.getElementById('homeShowSchool').addEventListener('change', (ev) => homeSetOptions({ schoolHolidays: ev.target.checked }));
document.getElementById('homeWeatherSave').addEventListener('click', () => homeSaveWeather(false));
document.getElementById('homeWeatherClear').addEventListener('click', () => homeSaveWeather(true));

document.getElementById('homeWxPlaceSearch').addEventListener('input', (ev) => {
const q = ev.target.value.trim();
clearTimeout(wxPlaceSugTimer);
wxSetPlaceStatus('');
if (q.length < 3) { wxPlaceSugSeq++; wxRenderPlaceSuggestions([]); return; }
wxPlaceSugTimer = setTimeout(() => wxPlaceSearch(q), 350);
});
document.getElementById('homeWxPlaceSearch').addEventListener('keydown', (ev) => {
if (ev.key !== 'Enter') return;
ev.preventDefault();
if (wxPlaceHits.length) wxPlaceAdd(wxPlaceHits[0]);
else { const q = ev.target.value.trim(); if (q.length >= 3) wxPlaceSearch(q); }
});
document.getElementById('homeWxPlaceSug').addEventListener('click', (ev) => {
const btn = ev.target.closest('[data-wxplhit]');
if (!btn) return;
const hit = wxPlaceHits[Number(btn.dataset.wxplhit)];
if (hit) wxPlaceAdd(hit);
});
document.getElementById('homeWxPlaceList').addEventListener('click', (ev) => {
const btn = ev.target.closest('[data-wxplremove]');
if (!btn) return;
wxPlaceRemove(btn.dataset.wxplremove);
});
async function fetchAppleServerStatus() {
try {
const res = await apiFetch('/api/pinn/apple/status');
if (res.status === 404) {
appleServerStatus = { configured: false, account: '', hasAppleId: false, hasAppPassword: false, lastSync: null, canEdit: false, error: tk('calLink.appleHookMissing') };
} else {
appleServerStatus = await res.json();
}
} catch (err) {
appleServerStatus = { configured: false, account: '', hasAppleId: false, hasAppPassword: false, lastSync: null, canEdit: false, error: tk('calLink.serverUnreachable') };
}
return appleServerStatus;
}
function appleStatusTexts(st) {
if (!st) return { line: tk('calLink.statusLoading'), detail: '', ok: null };
if (st.error && !st.canEdit) return { line: tk('calLink.statusUnavailable'), detail: st.error, ok: false };
if (!st.configured) {
if (st.error) return { line: tk('calLink.checkAppleId'), detail: st.error, ok: false };
return {
line: tk('calLink.notSetUp'),
detail: st.canEdit ? tk('calLink.noAppleIdAdmin') : tk('calLink.noAppleId'),
ok: false,
};
}
let detail = '';
const ls = st.lastSync;
if (ls && ls.at) {
const when = new Date(ls.at).toLocaleString(sysLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' });
detail = (ls.ok ? tk('calLink.lastSync', { when }) : tk('calLink.lastSyncFailed', { when })) + (ls.message ? ' – ' + ls.message : '');
} else {
detail = tk('calLink.noSyncYet');
}
return { line: tk('calLink.connectedAs', { account: st.account }), detail, ok: !(ls && ls.ok === false) };
}
function renderAppleStatusBox() {
const t = appleStatusTexts(appleServerStatus);
const lineEl = document.getElementById('appleCalStatusLine');
const detailEl = document.getElementById('appleCalStatusDetail');
const box = document.getElementById('appleCalStatusBox');
if (!lineEl || !detailEl || !box) return;
lineEl.textContent = t.line;
detailEl.textContent = t.detail;
lineEl.classList.toggle('text-red-600', t.ok === false);
const loadBtn = document.getElementById('loadAppleCalendarsBtn');
if (loadBtn) {
const usable = calendarsUsable();
loadBtn.disabled = !usable;
loadBtn.classList.toggle('opacity-50', !usable);
loadBtn.classList.toggle('hidden', !usable);
}
renderAppleCredForm();
renderGoogleBox();
}

function calendarsUsable() {
return !!((appleServerStatus && appleServerStatus.configured) || (googleServerStatus && googleServerStatus.configured));
}


const PINN_CAL_SRC_LABEL = { apple: 'iCloud', google: 'Google', caldav: 'CalDAV' };
const PINN_CAL_SRC_ICON = { apple: '🍎', google: '🟢', caldav: '📆' };
const PINN_CAL_ARTS = ['apple', 'google', 'caldav'];

function pinnCalServerText(msg) {
return typeof serverMessageText === 'function' ? serverMessageText(msg) : msg;
}
function pinnCalSrcTag(c) {
return c.source ? PINN_CAL_SRC_ICON[c.source] + ' ' + PINN_CAL_SRC_LABEL[c.source] : '🗄 pinn.';
}
function pinnCalSubLabel(c) {
let t = escapeHtml(c.shared ? tk('settings.calendar.tagFamily')
: pinnCalForSelected(c) ? tk('settings.calendar.tagSelected') + ': ' + pinnCalPeopleNames(c.members) : tk('settings.calendar.tagMine')) + ' · ' + pinnCalSrcTag(c);
if (c.source && c.externalName && c.externalName !== c.name) t += ' „' + escapeHtml(c.externalName) + '“';
if (c.readOnly) t += ' · ' + escapeHtml(tk('settings.calendar.readOnly'));
if (c.viewOnly) t += ' · 👁 ' + escapeHtml(tk('calForm.viewOnly'));
return t;
}
 

function pinnCalPeople() {
const me = currentUser();
return familyProfiles.filter(p => p && p.role !== 'main_admin' && !(me && p.id === me.id));
}
function pinnCalPeopleNames(ids) {
return pinnCalPeople().filter(p => (ids || []).includes(p.id)).map(p => fundProfileName(p.id)).join(', ') || '–';
}

function pinnCalPeopleHtml(ids, attrs, locked) {
const people = pinnCalPeople();
if (!people.length) return `<p class="pcs-who-empty">${escapeHtml(tk('calForm.noOthers'))}</p>`;
return `<div class="pcs-who" role="group" aria-label="${escapeHtml(tk('calForm.whoSees'))}"><small>${escapeHtml(tk('calForm.whoSees'))}</small>${people.map(p => {
    const on = (ids || []).includes(p.id);
    return `<button type="button" class="fund-chip${on ? ' on' : ''}" data-who="${escapeHtml(p.id)}" ${attrs} aria-pressed="${on}"${locked ? ' disabled' : ''}>${fundProfileAvatar(p.id, 22)}<span>${escapeHtml(fundProfileName(p.id))}</span></button>`;
  }).join('')}</div>`;
}
function pinnCalToggle(ids, id) { return ids.includes(id) ? ids.filter(x => x !== id) : [...ids, id]; }
let pinnCalAccounts = null; 
let pinnCalAccountsErr = '';
function renderPinnCalLegacy() {
const box = document.getElementById('legacyCalBox');
if (!box) return;
const legacy = !!(appleCalendar && Array.isArray(appleCalendar.selectedCalendars) && appleCalendar.selectedCalendars.length);
box.classList.toggle('hidden', !legacy);
const btn = document.getElementById('editAppleCalendarBtn');
if (btn) btn.classList.toggle('hidden', !isCurrentUserAdmin());
const any = legacy || pinnCals.length > 0;
document.getElementById('refreshCalendarBtn').classList.toggle('hidden', !any);
document.getElementById('icsSyncStatus').classList.toggle('hidden', !any);
}
function renderPinnCalAccounts() {
const box = document.getElementById('pinnCalAccounts');
if (!box) return;
if (isCurrentUserGuest() || !pinnCalAccounts) { box.innerHTML = ''; return; }
box.innerHTML = PINN_CAL_ARTS.filter(kind => pinnCalAccounts[kind] && pinnCalAccounts[kind].connected).map(kind => {
const st = pinnCalAccounts[kind];
return `<div class="pca-row${st.error ? ' err' : ''}">
      <span class="pca-ico">${PINN_CAL_SRC_ICON[kind]}</span>
      <span class="pca-txt"><b>${escapeHtml(st.account || PINN_CAL_SRC_LABEL[kind])}</b><small>${st.error ? '⚠️ ' + escapeHtml(pinnCalServerText(st.error)) : escapeHtml(tk('settings.calendar.account', { name: PINN_CAL_SRC_LABEL[kind] }))}</small></span>
      <button type="button" class="pc-edit" data-pca="${kind}">${escapeHtml(tk('settings.calendar.pickCalendars'))}</button>
    </div>`;
}).join('');
}
function renderPinnCalSettings() {
const list = document.getElementById('pinnCalList');
if (!list) return;
const guest = isCurrentUserGuest();
document.getElementById('pinnCalBtns').classList.toggle('hidden', guest);
const mine = pinnCals.filter(c => c.mine);
const rank = c => (c.shared ? 2 : pinnCalForSelected(c) ? 1 : 0);
const order = [0, 1, 2].flatMap(r => mine.filter(c => rank(c) === r));
list.innerHTML = order.map(c => `<li class="pinn-cal-item">
      <span class="pc-dot" style="background:${escapeHtml(c.color || PINN_CAL_COLORS[0])}"></span>
      <span class="pc-txt"><b>${escapeHtml(c.name)}</b><small>${pinnCalSubLabel(c)}</small>${c.error ? `<small class="err">⚠️ ${escapeHtml(pinnCalServerText(c.error))}</small>` : ''}</span>
      ${c.allowed ? `<button type="button" class="pc-edit" data-pinncal="${escapeHtml(c.id)}">${escapeHtml(tk('common.edit'))}</button>` : ''}
    </li>`).join('');

const fam = pinnCals.filter(c => !c.mine);
const famBox = document.getElementById('pinnCalFamily');
famBox.classList.toggle('hidden', !fam.length);
famBox.innerHTML = fam.length ? `<p class="pcf-title">${escapeHtml(tk('settings.calendar.familyCalendars'))}</p>` + fam.map(c => `<div class="pcf-row">
      <span class="pc-dot" style="background:${escapeHtml(c.color || PINN_CAL_COLORS[0])}"></span>
      <span class="pcf-txt"><b>${escapeHtml(c.name)}</b><small>${c.shared ? '' : escapeHtml(tk('settings.calendar.tagSelected')) + ' · '}${escapeHtml(c.source
        ? tk('settings.calendar.via', { account: c.account || PINN_CAL_SRC_LABEL[c.source], source: PINN_CAL_SRC_LABEL[c.source] })
        : (c.from ? tk('settings.calendar.from', { name: c.from }) : tk('settings.calendar.fromFamily')))}${c.readOnly ? ' · ' + escapeHtml(tk('settings.calendar.readOnly')) : ''}${c.viewOnly ? ' · 👁 ' + escapeHtml(tk('calForm.viewOnly')) : ''}</small></span>
    </div>`).join('') : '';
renderPinnCalLegacy();
renderPinnCalAccounts();
}
document.getElementById('pinnCalList').addEventListener('click', (ev) => {
const btn = ev.target.closest('[data-pinncal]');
if (!btn) return;
const c = pinnCals.find(x => x.id === btn.dataset.pinncal);
if (c) openPinnCalModal(c);
});
document.getElementById('pinnCalAccounts').addEventListener('click', (ev) => {
const btn = ev.target.closest('[data-pca]');
if (btn) openPinnCalModal(null, { source: btn.dataset.pca });
});
document.getElementById('settingsCalendarAccordion').addEventListener('toggle', (ev) => {
if (!ev.target.open) return;
renderPinnCalSettings();
if (!isCurrentUserGuest()) loadPinnCalAccounts();
});
async function loadPinnCalAccounts() {
try {
const res = await apiFetch('/api/pinn/calendar/accounts?origin=' + encodeURIComponent(location.origin));
const body = await res.json().catch(() => ({}));
if (!res.ok || body.error) throw new Error(body.error || tk('settings.calendar.accountsFailed'));
pinnCalAccounts = body;
pinnCalAccountsErr = '';
} catch (err) {
pinnCalAccounts = null;
pinnCalAccountsErr = pinnCalErrorText(err);
}
renderPinnCalAccounts();
renderPinnCalSource();
}
 
let pinnCalEditing = null; 
let pinnCalColor = PINN_CAL_COLORS[0];
let pinnCalTarget = 'me'; 
let pinnCalMembers = []; 
let pinnCalSource = 'apple'; 
let pinnCalExtern = { apple: null, google: null, caldav: null }; 
let pinnCalExternErr = { apple: '', google: '', caldav: '' };
let pinnCalSel = { apple: {}, google: {}, caldav: {} }; 
let pinnCalSelOrig = { apple: {}, google: {}, caldav: {} }; 
let pinnCalSelWho = { apple: {}, google: {}, caldav: {} }; 
let pinnCalSelWhoOrig = { apple: {}, google: {}, caldav: {} };
let pinnCalSrcBusy = false;
let pinnCalSrcMsg = '';
const PINN_CAL_TARGETS = { me: 'calForm.forMe', family: 'calForm.family', selected: 'calForm.selected' };
function pinnCalChecks(cur, attrs, locked) {
return Object.keys(PINN_CAL_TARGETS).map(z => `<button type="button" class="pcs-chk${cur === z ? ' on' : ''}" data-target="${z}" ${attrs}${locked ? ' disabled' : ''} aria-label="${escapeHtml(tk(PINN_CAL_TARGETS[z]))}" aria-pressed="${cur === z}"></button>`).join('');
}
function pinnCalTableHead(first) {
return `<div class="pcs-row head"><span>${escapeHtml(first)}</span>${Object.values(PINN_CAL_TARGETS).map(k => `<span>${escapeHtml(tk(k))}</span>`).join('')}</div>`;
}

function pinnCalGoogleSignInHtml(st) {
if (!st.available) {
const uri = st.redirectUri || (location.origin + '/api/pinn/google/callback');
return `<p><b>${escapeHtml(tk('calForm.googleLocked'))}</b></p>
      ${st.einrichtbar ? `<p>${escapeHtml(tk('calForm.googleCreds'))}</p>
        <input id="pinnCalGClientId" type="text" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="${escapeHtml(tk('calForm.clientId'))}" />
        <input id="pinnCalGClientSecret" type="password" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="go" placeholder="${escapeHtml(tk('calForm.clientSecret'))}" />
        <small style="margin-bottom:0.4rem">${escapeHtml(tk('calForm.redirectUri'))}</small>
        <code class="pcs-code">${escapeHtml(uri)}</code>
        <small style="margin-bottom:0.5rem">${escapeHtml(tk('calForm.googleApis'))}</small>
        <button type="button" class="pcs-btn" id="pinnCalGClientSave"${pinnCalSrcBusy ? ' disabled' : ''}>${escapeHtml(pinnCalSrcBusy ? tk('calForm.savingShort') : tk('calForm.unlockGoogle'))}</button>`
      : `<p>${escapeHtml(tk('calForm.adminOnce'))}</p>`}`;
}
return `<p>${tk('calForm.googleSignIn')}</p>
    <button type="button" class="pcs-btn" id="pinnCalGoogleConnect"${pinnCalSrcBusy ? ' disabled' : ''}>${escapeHtml(pinnCalSrcBusy ? tk('calLink.toGoogle') : tk('calForm.signInGoogle'))}</button>`;
}
function renderPinnCalSource() {
const wrap = document.getElementById('pinnCalSourceWrap');
const body = document.getElementById('pinnCalSourceBody');
const seg = document.getElementById('pinnCalSourceSeg');
if (!wrap || !body) return;
const adding = !pinnCalEditing;
wrap.classList.toggle('hidden', !adding);
document.getElementById('pinnCalOwnBox').classList.toggle('hidden', adding && !!pinnCalSource);
const saveBtn = document.getElementById('pinnCalSaveBtn');
if (!adding) return;
seg.querySelectorAll('[data-src]').forEach(b => {
b.classList.toggle('on', b.dataset.src === pinnCalSource);
b.disabled = pinnCalSrcBusy;
});
const msg = pinnCalSrcMsg ? `<p class="${/^✓/.test(pinnCalSrcMsg) ? 'pcs-ok' : 'pcs-err'}">${escapeHtml(pinnCalSrcMsg)}</p>` : '';
if (!pinnCalSource) {
body.innerHTML = `<p>${escapeHtml(tk('calForm.noAccountHint'))}</p>`;
saveBtn.classList.remove('hidden');
saveBtn.textContent = tk('common.create');
return;
}
const kind = pinnCalSource;
const lbl = PINN_CAL_SRC_LABEL[kind];
saveBtn.classList.add('hidden');
if (!pinnCalAccounts) {
body.innerHTML = pinnCalAccountsErr ? `<p class="pcs-err">${escapeHtml(pinnCalAccountsErr)}</p><button type="button" class="pcs-link" data-pcs="accounts">${escapeHtml(tk('common.retry'))}</button>` : `<p>${escapeHtml(tk('calForm.loadingShort'))}</p>`;
return;
}
const st = pinnCalAccounts[kind] || {};

if (kind === 'google' && !st.connected && !(st.service && st.service.connected)) {
body.innerHTML = calServiceSetupHtml(msg) + calServiceSignInHtml(pinnCalGoogleSignInHtml(st));
return;
}
if (kind === 'caldav' && !st.available) {
body.innerHTML = `<p><b>${escapeHtml(tk('calForm.caldavLocked'))}</b></p><p>${escapeHtml(tk('calForm.caldavUnlock'))}</p>${msg}`;
return;
}
if (!st.connected && kind === 'caldav') {
const keep = (id, fallback) => { const el = document.getElementById(id); return el ? el.value : (fallback || ''); };
const srv = keep('pinnCalDavServer', st.server), usr = keep('pinnCalDavUser', st.user), pw = keep('pinnCalDavPw', '');
body.innerHTML = `<p>${tk('calForm.caldavSignIn')}</p>
      <input id="pinnCalDavServer" type="url" inputmode="url" autocomplete="url" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="${escapeHtml(tk('calForm.caldavServerPh'))}" value="${escapeHtml(srv)}" />
      <input id="pinnCalDavUser" type="text" autocomplete="username" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="${escapeHtml(tk('calForm.caldavUserPh'))}" value="${escapeHtml(usr)}" />
      <input id="pinnCalDavPw" type="password" autocomplete="current-password" enterkeyhint="go" placeholder="${escapeHtml(tk('calForm.caldavPwPh'))}" value="${escapeHtml(pw)}" />
      <small style="margin-bottom:0.5rem">${escapeHtml(tk('calForm.caldavAllowed', { list: (st.allowedHosts || []).join(', ') }))}</small>
      ${msg}
      <button type="button" class="pcs-btn" id="pinnCalDavConnect"${pinnCalSrcBusy ? ' disabled' : ''}>${escapeHtml(pinnCalSrcBusy ? tk('calForm.caldavChecking') : tk('calForm.caldavConnect'))}</button>`;
return;
}
if (!st.connected) {
const prevId = (document.getElementById('pinnCalAppleId') || {}).value || '';
body.innerHTML = `<p>${tk('calForm.appleSignIn')}</p>
      <input id="pinnCalAppleId" type="email" autocomplete="username" autocapitalize="off" spellcheck="false" enterkeyhint="next" placeholder="${escapeHtml(tk('calForm.appleIdPh'))}" value="${escapeHtml(prevId)}" />
      <input id="pinnCalApplePw" type="password" autocomplete="off" enterkeyhint="go" placeholder="${escapeHtml(tk('calForm.appPwPh'))}" />
      <small style="margin-bottom:0.5rem">${escapeHtml(tk('calForm.appPwHint'))}</small>
      ${msg}
      <button type="button" class="pcs-btn" id="pinnCalAppleConnect"${pinnCalSrcBusy ? ' disabled' : ''}>${escapeHtml(pinnCalSrcBusy ? tk('calForm.checkingIcloud') : tk('calForm.signInIcloud'))}</button>`;
return;
}
const list = pinnCalExtern[kind];
let picker;
if (list === null) {
picker = `<p>${escapeHtml(tk('calForm.loadingCalendars'))}</p>`;
} else if (pinnCalExternErr[kind]) {
picker = `<p class="pcs-err">${escapeHtml(pinnCalExternErr[kind])}</p><button type="button" class="pcs-link" data-pcs="reload">${escapeHtml(tk('common.reload'))}</button>`;
} else if (!list.length) {
picker = kind === 'google' && st.service && st.service.active ? '' : `<p>${escapeHtml(tk('calForm.noneInAccount'))}</p>`;
} else {
const sel = pinnCalSel[kind];
picker = `<div class="pcs-tbl">${pinnCalTableHead(tk('calForm.calendar'))}${list.map((c, i) => `<div class="pcs-row">
        <span class="pcs-name">${escapeHtml(c.name)}${c.readOnly ? `<small>${escapeHtml(tk('settings.calendar.readOnly'))}</small>` : ''}</span>
        ${pinnCalChecks(sel[c.href] || '', `data-i="${i}"`, pinnCalSrcBusy)}
      </div>${sel[c.href] === 'selected' ? pinnCalPeopleHtml(pinnCalSelWho[kind][c.href], `data-i="${i}"`, pinnCalSrcBusy) : ''}`).join('')}</div>
      <small style="margin-top:0.5rem">${escapeHtml(tk('calForm.pickHint', { source: lbl }))} ${escapeHtml(tk('calForm.selectedHint'))}</small>`;
saveBtn.classList.remove('hidden');
saveBtn.textContent = tk('common.apply');
}
const byService = kind === 'google' && st.service && st.service.active;
const out = byService ? `data-gsv="remove">${escapeHtml(tk('common.remove'))}` : `data-pcs="disconnect">${escapeHtml(tk('common.logOut'))}`;
body.innerHTML = `<div class="pcs-acc"><span>${byService ? '🔑' : PINN_CAL_SRC_ICON[kind]} ${escapeHtml(st.account || lbl)}</span><button type="button" class="pcs-link red" ${out}</button></div>
    ${kind === 'google' ? calServiceHeadHtml(st) : ''}
    ${st.error ? `<p class="pcs-err">${escapeHtml(pinnCalServerText(st.error))}</p>` : ''}${msg}${picker}`;
}
function renderPinnCalModalParts() {
const box = document.getElementById('pinnCalColors');
box.innerHTML = PINN_CAL_COLORS.map(col => `<button type="button" data-col="${col}" class="${col === pinnCalColor ? 'on' : ''}" style="background:${col}" aria-label="${escapeHtml(tk('calForm.colorN', { color: col }))}"></button>`).join('');
const c = pinnCalEditing;
const locked = !!(c && !c.mine);
document.getElementById('pinnCalVisRow').innerHTML = pinnCalTableHead(tk('calForm.visibleFor')) + `<div class="pcs-row">
      <span class="pcs-name">${escapeHtml((document.getElementById('pinnCalNameInput').value || '').trim() || (c ? c.name : tk('calForm.newCalendar')))}</span>
      ${pinnCalChecks(pinnCalTarget, 'data-own="1"', locked)}
    </div>${pinnCalTarget === 'selected' && !locked ? pinnCalPeopleHtml(pinnCalMembers, 'data-own-who="1"', false) : ''}`;
let hint;
if (locked) hint = tk('calForm.lockedHint');
else if (c && c.source) hint = tk('calForm.linkedTo', { source: PINN_CAL_SRC_LABEL[c.source], name: c.externalName || c.name, extra: (c.readOnly ? ' (' + tk('settings.calendar.readOnly') + ')' : '') + (c.account ? ' · ' + c.account : '') });
else hint = tk({ me: 'calForm.privateHint', family: 'calForm.sharedHint', selected: 'calForm.selectedHint' }[pinnCalTarget]);
const viewOnly = document.getElementById('pinnCalViewOnlyCheck');

document.getElementById('pinnCalShareHint').textContent = viewOnly.checked && !locked && !(c && c.source) && pinnCalTarget !== 'me' ? '' : hint;

viewOnly.disabled = !!(c && !c.viewOnlySwitch);
document.getElementById('pinnCalViewOnlyRow').classList.toggle('hidden', !!(c && c.readOnly && !c.viewOnly));
document.getElementById('pinnCalDeleteBtn').textContent = (c && c.source) ? tk('common.remove') : tk('common.delete');
renderPinnCalSource();
}
function openPinnCalModal(cal, opts) {
opts = opts || {};
pinnCalEditing = cal || null;
const used = pinnCals.map(c => (c.color || '').toUpperCase());
pinnCalColor = cal ? (cal.color || PINN_CAL_COLORS[0]) : (PINN_CAL_COLORS.find(c => !used.includes(c.toUpperCase())) || PINN_CAL_COLORS[pinnCals.length % PINN_CAL_COLORS.length]);
pinnCalTarget = !cal ? 'me' : cal.shared ? 'family' : pinnCalForSelected(cal) ? 'selected' : 'me';
pinnCalMembers = cal && Array.isArray(cal.members) ? cal.members.slice() : [];
if (!cal) {
const on = (kind) => !!(pinnCalAccounts && pinnCalAccounts[kind] && pinnCalAccounts[kind].connected);
if (opts.source !== undefined) pinnCalSource = opts.source;
else pinnCalSource = on('apple') ? 'apple' : on('google') ? 'google' : on('caldav') ? 'caldav' : 'apple';
}
pinnCalSrcBusy = false;
pinnCalSrcMsg = opts.msg || '';
if (!opts.service) calServiceOpen = false;
calServiceAddress = '';
pinnCalExtern = { apple: null, google: null, caldav: null };
pinnCalExternErr = { apple: '', google: '', caldav: '' };
pinnCalSel = { apple: {}, google: {}, caldav: {} };
pinnCalSelOrig = { apple: {}, google: {}, caldav: {} };
pinnCalSelWho = { apple: {}, google: {}, caldav: {} };
pinnCalSelWhoOrig = { apple: {}, google: {}, caldav: {} };
document.getElementById('pinnCalModalTitle').textContent = cal ? tk('calForm.editTitle') : tk('calForm.addTitle');
const saveBtn = document.getElementById('pinnCalSaveBtn');
saveBtn.textContent = cal ? tk('common.save') : tk('common.create');
saveBtn.classList.remove('hidden');
document.getElementById('pinnCalNameInput').value = cal ? cal.name : '';
document.getElementById('pinnCalViewOnlyCheck').checked = !!(cal && cal.viewOnly);
document.getElementById('pinnCalModalStatus').textContent = '';
document.getElementById('pinnCalDeleteBtn').classList.toggle('hidden', !cal);
renderPinnCalModalParts();
document.getElementById('pinnCalModal').classList.remove('hidden');
armModalSnapshot('pinnCalModal');
if (!cal) loadPinnCalAccounts().then(() => pinnCalEnsureExtern());
}

function pinnCalEnsureExtern() {
const kind = pinnCalSource;
if (!kind || pinnCalEditing || !pinnCalAccounts || !pinnCalAccounts[kind] || !pinnCalAccounts[kind].connected) return;
if (pinnCalExtern[kind] === null) loadPinnCalExtern(kind);
}
async function loadPinnCalExtern(kind) {
pinnCalExtern[kind] = null;
pinnCalExternErr[kind] = '';
renderPinnCalSource();
try {
const res = await postJson('/api/pinn/calendar/accounts/list', { kind: kind });
pinnCalSetExtern(kind, Array.isArray(res.external) ? res.external : []);
} catch (err) {
pinnCalExtern[kind] = [];
pinnCalExternErr[kind] = pinnCalErrorText(err);
}
renderPinnCalSource();
}
function pinnCalSetExtern(kind, list) {
pinnCalExtern[kind] = list;
pinnCalSel[kind] = {};
pinnCalSelOrig[kind] = {};
pinnCalSelWho[kind] = {};
pinnCalSelWhoOrig[kind] = {};
list.forEach(c => { pinnCalSelWho[kind][c.href] = c.members || []; pinnCalSelWhoOrig[kind][c.href] = c.members || []; });

list.forEach(c => { const z = c.target ? PINN_VOCAB.value('calendarTarget', c.target) : ''; pinnCalSel[kind][c.href] = z; pinnCalSelOrig[kind][c.href] = z; });
}
function pinnCalSelChanges(kind) {
const out = [];
Object.keys(pinnCalSel[kind] || {}).forEach(href => {
const target = pinnCalSel[kind][href] || '';
const who = pinnCalSelWho[kind][href] || [], before = pinnCalSelWhoOrig[kind][href] || [];
const sameWho = target !== 'selected' || (who.length === before.length && who.every(id => before.includes(id)));
if (target !== (pinnCalSelOrig[kind][href] || '') || !sameWho) out.push(target === 'selected' ? { href, target, members: who } : { href, target });
});
return out;
}
function closePinnCalModal() { document.getElementById('pinnCalModal').classList.add('hidden'); }
function attemptClosePinnCalModal() {
const pending = !pinnCalEditing && pinnCalSource && pinnCalSelChanges(pinnCalSource).length;
if (pending) {
if (!confirm(tk('calForm.confirmCancel'))) return;
closePinnCalModal();
return;
}
attemptCloseModal('pinnCalModal', closePinnCalModal);
}
document.getElementById('pinnCalAddBtn').addEventListener('click', () => openPinnCalModal(null));
document.getElementById('pinnCalCancelBtn').addEventListener('click', attemptClosePinnCalModal);
document.getElementById('pinnCalModal').addEventListener('click', (ev) => {
if (ev.target.id === 'pinnCalModal') attemptClosePinnCalModal();
});
document.getElementById('pinnCalColors').addEventListener('click', (ev) => {
const b = ev.target.closest('[data-col]');
if (!b) return;
pinnCalColor = b.dataset.col;
renderPinnCalModalParts();
});
document.getElementById('pinnCalNameInput').addEventListener('input', () => {
const n = document.querySelector('#pinnCalVisRow .pcs-row:not(.head) .pcs-name');
if (n) n.textContent = document.getElementById('pinnCalNameInput').value.trim() || (pinnCalEditing ? pinnCalEditing.name : tk('calForm.newCalendar'));
});

document.getElementById('pinnCalVisRow').addEventListener('click', (ev) => {
const who = ev.target.closest('[data-own-who]');
if (who) { pinnCalMembers = pinnCalToggle(pinnCalMembers, who.dataset.who); document.getElementById('pinnCalModalStatus').textContent = ''; renderPinnCalModalParts(); return; }
const b = ev.target.closest('[data-own]');
if (!b || b.disabled) return;
pinnCalTarget = b.dataset.target;
document.getElementById('pinnCalModalStatus').textContent = '';
renderPinnCalModalParts();
});
document.getElementById('pinnCalViewOnlyCheck').addEventListener('change', () => renderPinnCalModalParts());
document.getElementById('pinnCalSourceSeg').addEventListener('click', (ev) => {
const b = ev.target.closest('[data-src]');
if (!b || b.disabled || pinnCalEditing) return;
pinnCalSource = b.dataset.src;
pinnCalSrcMsg = '';
document.getElementById('pinnCalModalStatus').textContent = '';
renderPinnCalModalParts();
if (!pinnCalSource) setTimeout(() => { try { document.getElementById('pinnCalNameInput').focus(); } catch (e) {   } }, 60);
pinnCalEnsureExtern();
});
document.getElementById('pinnCalSourceBody').addEventListener('keydown', (ev) => {
if (ev.key !== 'Enter') return;
if (ev.target.id === 'pinnCalAppleId') { ev.preventDefault(); document.getElementById('pinnCalApplePw').focus(); }
else if (ev.target.id === 'pinnCalApplePw') { ev.preventDefault(); ev.target.blur(); pinnCalConnectApple(); }
else if (ev.target.id === 'pinnCalDavServer') { ev.preventDefault(); document.getElementById('pinnCalDavUser').focus(); }
else if (ev.target.id === 'pinnCalDavUser') { ev.preventDefault(); document.getElementById('pinnCalDavPw').focus(); }
else if (ev.target.id === 'pinnCalDavPw') { ev.preventDefault(); ev.target.blur(); pinnCalConnectCaldav(); }
else if (ev.target.id === 'pinnCalGClientId') { ev.preventDefault(); document.getElementById('pinnCalGClientSecret').focus(); }
else if (ev.target.id === 'pinnCalGClientSecret') { ev.preventDefault(); ev.target.blur(); pinnCalSaveGoogleClient(); }
});

document.getElementById('pinnCalModal').addEventListener('focusin', (ev) => {
if (!ev.target.matches('input')) return;
setTimeout(() => { try { ev.target.scrollIntoView({ block: 'center', behavior: 'smooth' }); } catch (e) {   } }, 300);
});
async function pinnCalConnectApple() {
const appleId = (document.getElementById('pinnCalAppleId').value || '').trim();
const appPassword = (document.getElementById('pinnCalApplePw').value || '').trim();
if (!appleId || !appPassword) { pinnCalSrcMsg = tk('calLink.needAppleCreds'); renderPinnCalSource(); return; }
pinnCalSrcBusy = true;
pinnCalSrcMsg = '';
renderPinnCalSource();
try {
const res = await postJson('/api/pinn/calendar/accounts/apple', { appleId, appPassword, origin: location.origin });
pinnCalAccounts = res.accounts || pinnCalAccounts;
pinnCalSetExtern('apple', Array.isArray(res.external) ? res.external : []);
pinnCalSrcMsg = tk('calForm.signedIn');
renderPinnCalAccounts();
} catch (err) {
pinnCalSrcMsg = pinnCalErrorText(err);
} finally {
pinnCalSrcBusy = false;
renderPinnCalSource();
}
}

async function pinnCalConnectCaldav() {
const server = (document.getElementById('pinnCalDavServer').value || '').trim();
const user = (document.getElementById('pinnCalDavUser').value || '').trim();
const password = document.getElementById('pinnCalDavPw').value || '';
if (!server || !user || !password) { pinnCalSrcMsg = tk('calForm.caldavNeed'); renderPinnCalSource(); return; }
pinnCalSrcBusy = true;
pinnCalSrcMsg = '';
renderPinnCalSource();
try {
const res = await postJson('/api/pinn/calendar/accounts/caldav', { server, user: user, password: password, origin: location.origin });
pinnCalAccounts = res.accounts || pinnCalAccounts;
pinnCalSetExtern('caldav', Array.isArray(res.external) ? res.external : []);
pinnCalSrcMsg = tk('calForm.signedIn');
renderPinnCalAccounts();
} catch (err) {
pinnCalSrcMsg = pinnCalErrorText(err);
} finally {
pinnCalSrcBusy = false;
renderPinnCalSource();
}
}
async function pinnCalSaveGoogleClient() {
const clientId = (document.getElementById('pinnCalGClientId').value || '').trim();
const clientSecret = (document.getElementById('pinnCalGClientSecret').value || '').trim();
if (!clientId || !clientSecret) { pinnCalSrcMsg = tk('calForm.needClient'); renderPinnCalSource(); return; }
pinnCalSrcBusy = true;
pinnCalSrcMsg = '';
renderPinnCalSource();
try {
const res = await postJson('/api/pinn/calendar/accounts/google-client', { clientId, clientSecret, origin: location.origin });
if (res.accounts) pinnCalAccounts = res.accounts; else await loadPinnCalAccounts();
pinnCalSrcMsg = tk('calForm.googleUnlocked');
} catch (err) {
pinnCalSrcMsg = pinnCalErrorText(err);
} finally {
pinnCalSrcBusy = false;
renderPinnCalSource();
}
}
document.getElementById('pinnCalSourceBody').addEventListener('click', async (ev) => {

const who = ev.target.closest('[data-who]');
if (who) {
const cal = (pinnCalExtern[pinnCalSource] || [])[parseInt(who.dataset.i, 10)];
if (!cal) return;
pinnCalSelWho[pinnCalSource][cal.href] = pinnCalToggle(pinnCalSelWho[pinnCalSource][cal.href] || [], who.dataset.who);
document.getElementById('pinnCalModalStatus').textContent = '';
renderPinnCalSource();
return;
}

const chk = ev.target.closest('.pcs-chk[data-i]');
if (chk) {
if (chk.disabled) return;
const kind = pinnCalSource;
const cal = (pinnCalExtern[kind] || [])[parseInt(chk.dataset.i, 10)];
if (!cal) return;
const z = chk.dataset.target;
pinnCalSel[kind][cal.href] = pinnCalSel[kind][cal.href] === z ? '' : z;
renderPinnCalSource();
document.getElementById('pinnCalModalStatus').textContent = '';
return;
}
if (ev.target.closest('#pinnCalAppleConnect')) { pinnCalConnectApple(); return; }
if (ev.target.closest('#pinnCalGClientSave')) { pinnCalSaveGoogleClient(); return; }
if (ev.target.closest('#pinnCalDavConnect')) { pinnCalConnectCaldav(); return; }
if (ev.target.closest('#pinnCalGoogleConnect')) {
pinnCalSrcBusy = true;
pinnCalSrcMsg = '';
renderPinnCalSource();
try {
const r = await postJson('/api/pinn/calendar/accounts/google/start', { origin: location.origin });
if (!r.url) throw new Error(tk('calLink.googleStartFailed'));
location.href = r.url; 
} catch (err) {
pinnCalSrcBusy = false;
pinnCalSrcMsg = pinnCalErrorText(err);
renderPinnCalSource();
}
return;
}
const act = ev.target.closest('[data-pcs]');
if (!act) return;
const kind = pinnCalSource;
if (act.dataset.pcs === 'accounts') { loadPinnCalAccounts().then(() => pinnCalEnsureExtern()); return; }
if (act.dataset.pcs === 'reload') { loadPinnCalExtern(kind); return; }
if (act.dataset.pcs === 'disconnect') {
const lbl = PINN_CAL_SRC_LABEL[kind];
const n = kind === 'google' && ((pinnCalAccounts.google || {}).service || {}).active ? 0 : pinnCals.filter(c => c.mine && c.source === kind).length;
if (!confirm(tk('calForm.confirmSignOut', { source: lbl }) + (n ? ' ' + tk('calForm.signOutCalendars', { n, source: lbl }) : ''))) return;
try {
const res = await postJson('/api/pinn/calendar/accounts/disconnect', { kind: kind, origin: location.origin });
pinnCalAccounts = res.accounts || null;
pinnCalExtern[kind] = null;
pinnCalSel[kind] = {};
pinnCalSelOrig[kind] = {};
pinnCalSrcMsg = '';
renderPinnCalSource();
await pinnCalAfterChange(res);
} catch (err) {
pinnCalSrcMsg = pinnCalErrorText(err);
renderPinnCalSource();
}
}
});
function pinnCalErrorText(err) {
if (navigator.onLine === false) return tk('calForm.offline');
if (/404|Not Found/i.test(err && err.message)) return tk('calForm.serverMissing');
return (err && err.message) || tk('common.actionFailed');
}
async function pinnCalAfterChange(res) {
if (res && Array.isArray(res.calendars)) setPinnCals(res.calendars);
renderPinnCalSettings();
await syncAppleCalendarFile(true); 
}

async function pinnCalSaveSelection() {
const kind = pinnCalSource;
const st = document.getElementById('pinnCalModalStatus');
const changes = pinnCalSelChanges(kind);
if (!changes.length) { closePinnCalModal(); return; }
if (changes.some(c => c.target === 'selected' && !c.members.length)) { st.textContent = tk('srv.calChoosePeople'); return; }
const removing = changes.filter(c => !c.target).length;
if (removing && !confirm(tk('calForm.confirmRemoveN', { n: removing, source: PINN_CAL_SRC_LABEL[kind] }))) return;
const btn = document.getElementById('pinnCalSaveBtn');
btn.disabled = true;
btn.textContent = tk('calForm.applying');
pinnCalSrcBusy = true;
st.textContent = '';
try {
const res = await postJson('/api/pinn/calendar/accounts/selection', { kind: kind, selection: changes });
closePinnCalModal();
document.getElementById('pinnCalStatus').textContent = res.hint || tk('calForm.selectionApplied');
await pinnCalAfterChange(res);
} catch (err) {
st.textContent = pinnCalErrorText(err);
} finally {
pinnCalSrcBusy = false;
btn.disabled = false;
btn.textContent = tk('common.apply');
renderPinnCalSource();
}
}
document.getElementById('pinnCalSaveBtn').addEventListener('click', async () => {
if (!pinnCalEditing && pinnCalSource) { pinnCalSaveSelection(); return; }
const name = document.getElementById('pinnCalNameInput').value.trim();
const st = document.getElementById('pinnCalModalStatus');
if (!name) { st.textContent = tk('common.needName'); return; }
const owned = !pinnCalEditing || pinnCalEditing.mine;
if (owned && pinnCalTarget === 'selected' && !pinnCalMembers.length) { st.textContent = tk('srv.calChoosePeople'); return; }
const btn = document.getElementById('pinnCalSaveBtn');
btn.disabled = true;
st.textContent = '';
try {
const payload = { name, color: pinnCalColor };
if (pinnCalEditing) payload.id = pinnCalEditing.id;
if (owned) { payload.shared = pinnCalTarget === 'family'; payload.members = pinnCalTarget === 'selected' ? pinnCalMembers : []; }

if (!pinnCalEditing || pinnCalEditing.viewOnlySwitch) payload.viewOnly = document.getElementById('pinnCalViewOnlyCheck').checked;
const res = await postJson('/api/pinn/calendar/own/save', payload);
closePinnCalModal();
document.getElementById('pinnCalStatus').textContent = pinnCalEditing
? tk('calForm.saved')
: tk('calForm.created', { name });
await pinnCalAfterChange(res);
} catch (err) {
st.textContent = pinnCalErrorText(err);
} finally {
btn.disabled = false;
btn.textContent = pinnCalEditing ? tk('common.save') : tk('common.create');
}
});
document.getElementById('pinnCalDeleteBtn').addEventListener('click', async () => {
const c = pinnCalEditing;
if (!c) return;
const q = c.source
? (c.shared ? tk('calForm.confirmUnlinkShared', { name: c.name, source: PINN_CAL_SRC_LABEL[c.source] }) : tk('calForm.confirmUnlink', { name: c.name, source: PINN_CAL_SRC_LABEL[c.source] }))
: (c.shared ? tk('calForm.confirmDeleteShared', { name: c.name }) : tk('calForm.confirmDelete', { name: c.name }));
if (!confirm(q)) return;
const st = document.getElementById('pinnCalModalStatus');
try {
const res = await postJson('/api/pinn/calendar/own/delete', { id: c.id });
closePinnCalModal();
document.getElementById('pinnCalStatus').textContent = c.source ? tk('calForm.unlinked', { name: c.name }) : tk('calForm.deleted', { name: c.name });
await pinnCalAfterChange(res);
} catch (err) {
st.textContent = pinnCalErrorText(err);
}
});

async function pinnCalGoogleReturn(result, reason, note) {
setView('settings');
openSettingsCard('pinnCalSettings'); 
openPinnCalModal(null, {
source: 'google',
msg: result === 'connected'
? (note ? tk('calForm.signedInNote', { note }) : tk('calForm.googleSignedIn'))
: (reason || tk('calLink.googleConnectFailed')),
});
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendaraccount');

;
/* js/calendarservice.js */


let calServiceOpen = false; 
let calServiceAddress = ''; 
const CAL_SERVICE_LINKS = {
project: ['Google Cloud', 'https://console.cloud.google.com/projectcreate'],
calendarApi: ['Google Calendar API', 'https://console.cloud.google.com/apis/library/calendar-json.googleapis.com'],
caldavApi: ['CalDAV API', 'https://console.cloud.google.com/apis/library/caldav.googleapis.com'],
accounts: ['Google Cloud → IAM', 'https://console.cloud.google.com/iam-admin/serviceaccounts'],
calendar: ['Google Calendar', 'https://calendar.google.com/calendar/r/settings'],
};
function calServiceLink(id) {
const [label, url] = CAL_SERVICE_LINKS[id];
return `<a href="${url}" target="_blank" rel="noopener noreferrer">${escapeHtml(label)} ↗</a>`;
}
function calServiceStep(key, links) {
return `<li>${escapeHtml(tk(key))}${links.length ? ` <span class="pcs-links">${links.map(calServiceLink).join(' · ')}</span>` : ''}</li>`;
}

function calServiceSetupHtml(msg) {
return `<p>${escapeHtml(tk('calForm.gsvIntro'))}</p>
    <details class="pcs-guide" open><summary>${escapeHtml(tk('calForm.gsvGuide'))}</summary><ol>
      ${calServiceStep('calForm.gsvS1', ['project'])}
      ${calServiceStep('calForm.gsvS2', ['calendarApi', 'caldavApi'])}
      ${calServiceStep('calForm.gsvS3', ['accounts'])}
      ${calServiceStep('calForm.gsvS4', [])}
      ${calServiceStep('calForm.gsvS5', [])}
    </ol></details>
    ${msg}
    <input id="calServiceFile" type="file" accept=".json,application/json" class="hidden" />
    <button type="button" class="pcs-btn" data-gsv="file"${pinnCalSrcBusy ? ' disabled' : ''}>${escapeHtml(tk(pinnCalSrcBusy ? 'calForm.gsvChecking' : 'calForm.gsvFile'))}</button>
    <small class="pcs-gap">${escapeHtml(tk('calForm.gsvOwn'))}</small>`;
}

function calServiceSignInHtml(inner) {
return `<details class="pcs-guide pcs-other"><summary>${escapeHtml(tk('calForm.gsvOther'))}</summary><p>${escapeHtml(tk('calForm.gsvPersonal'))}</p>${inner}</details>`;
}

function calServiceHeadHtml(st) {
const sv = st.service || {}, si = st.signIn || {};
if (!sv.connected) {
if (calServiceOpen) return `<div class="pcs-box">${calServiceSetupHtml('')}</div>`;
return `<div class="pcs-box"><p>${escapeHtml(tk('calForm.gsvOffer'))}</p><button type="button" class="pcs-link" data-gsv="open">${escapeHtml(tk('calForm.gsvSwitch'))}</button></div>`;
}
const missing = Array.isArray(sv.missing) ? sv.missing : [];
const busy = pinnCalSrcBusy ? ' disabled' : '';

const todo = !sv.active || !(pinnCalExtern.google || []).length;
return `${!sv.active ? `<div class="pcs-acc"><span>🔑 ${escapeHtml(sv.email)}</span><button type="button" class="pcs-link red" data-gsv="remove">${escapeHtml(tk('common.remove'))}</button></div>` : ''}
    ${sv.error && !sv.active ? `<p class="pcs-err">${escapeHtml(pinnCalServerText(sv.error))}</p>` : ''}
    ${missing.length ? `<p class="pcs-box">${escapeHtml(tk('calForm.gsvWaiting', { names: missing.join(', ') }))}</p>` : ''}
    <details class="pcs-guide"${todo || calServiceAddress ? ' open' : ''}><summary>${escapeHtml(tk('calForm.addTitle'))}</summary><ol>
      <li>${escapeHtml(tk('calForm.gsvShare'))} <span class="pcs-links">${calServiceLink('calendar')}</span>
        <code class="pcs-code">${escapeHtml(sv.email)}</code><button type="button" class="pcs-link" data-gsv="copy">${escapeHtml(tk('common.copy'))}</button></li>
      <li>${escapeHtml(tk('calForm.gsvAddress'))}
        <input id="calServiceAddress" type="email" inputmode="email" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="done" placeholder="name@gmail.com" value="${escapeHtml(calServiceAddress)}" />
        <button type="button" class="pcs-btn" data-gsv="add"${busy}>${escapeHtml(tk(pinnCalSrcBusy ? 'calForm.gsvChecking' : 'calForm.addTitle'))}</button></li>
    </ol></details>
    ${sv.active && si.connected ? `<div class="pcs-acc"><span>${escapeHtml(tk('calForm.gsvSignIn'))}: ${escapeHtml(si.account)}</span><button type="button" class="pcs-link red" data-pcs="disconnect">${escapeHtml(tk('common.logOut'))}</button></div>` : ''}`;
}
function calServiceApply(res, msg) {
const before = !!(pinnCalAccounts && pinnCalAccounts.google && pinnCalAccounts.google.connected);
if (res.accounts) pinnCalAccounts = res.accounts;
if (Array.isArray(res.external)) { pinnCalSetExtern('google', res.external); pinnCalExternErr.google = ''; }
const sv = (pinnCalAccounts && pinnCalAccounts.google && pinnCalAccounts.google.service) || {};
pinnCalSrcMsg = res.hint ? pinnCalServerText(res.hint) : msg !== 'switch' ? msg : !sv.active ? '' : tk(before ? 'calForm.gsvSwitched' : 'calForm.gsvAdded'); 
calServiceOpen = false;
renderPinnCalAccounts();
}
async function calServiceRun(path, data, done) {
pinnCalSrcBusy = true;
pinnCalSrcMsg = '';
renderPinnCalSource();
try {
const res = await postJson('/api/pinn/calendar/accounts/' + path, Object.assign({ origin: location.origin }, data));
await done(res);
} catch (err) {
pinnCalSrcMsg = pinnCalErrorText(err);
} finally {
pinnCalSrcBusy = false;
renderPinnCalSource();
}
}
async function calServiceSaveFile(file) {
let text = '';
try { text = file.size > 10000 ? '' : await file.text(); } catch (e) { text = ''; }
await calServiceRun('service', { file: text }, res => calServiceApply(res, tk('calForm.gsvSaved')));
}
async function calServiceAdd() {
const address = calServiceAddress.trim();
if (!address) { const el = document.getElementById('calServiceAddress'); if (el) el.focus(); return; }
const waiting = !((pinnCalAccounts.google || {}).service || {}).active;
await calServiceRun('service/add', { address }, async res => {
calServiceAddress = '';
calServiceApply(res, waiting ? 'switch' : tk('calForm.gsvAdded'));
if (waiting) await pinnCalAfterChange({});
});
}
async function calServiceRemove() {
const st = (pinnCalAccounts && pinnCalAccounts.google) || {};
const n = (st.signIn || {}).connected ? 0 : pinnCals.filter(c => c.mine && c.source === 'google').length;
if (!confirm(tk('calForm.gsvConfirmRemove') + (n ? ' ' + tk('calForm.signOutCalendars', { n, source: 'Google' }) : ''))) return;
await calServiceRun('service/remove', {}, async res => {
pinnCalAccounts = res.accounts || null;
pinnCalExtern.google = null;
pinnCalSel.google = {};
pinnCalSelOrig.google = {};
renderPinnCalAccounts();
await pinnCalAfterChange(res);
});
pinnCalEnsureExtern();
}
document.getElementById('pinnCalSourceBody').addEventListener('click', (ev) => {
const b = ev.target.closest('[data-gsv]');
if (!b || b.disabled) return;
const act = b.dataset.gsv;
if (act === 'open') { calServiceOpen = true; renderPinnCalSource(); }
else if (act === 'file') document.getElementById('calServiceFile').click();
else if (act === 'add') calServiceAdd();
else if (act === 'remove') calServiceRemove();
else if (act === 'copy') {
const text = ((pinnCalAccounts.google || {}).service || {}).email || '';
const done = () => { b.textContent = tk('common.copied'); };
if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(text).then(done).catch(() => famCopyFallback(text, done));
else famCopyFallback(text, done);
}
});
document.getElementById('pinnCalSourceBody').addEventListener('change', (ev) => {
if (ev.target.id === 'calServiceFile' && ev.target.files && ev.target.files[0]) calServiceSaveFile(ev.target.files[0]);
});
document.getElementById('pinnCalSourceBody').addEventListener('input', (ev) => {
if (ev.target.id === 'calServiceAddress') calServiceAddress = ev.target.value;
});
document.getElementById('pinnCalSourceBody').addEventListener('keydown', (ev) => {
if (ev.key === 'Enter' && ev.target.id === 'calServiceAddress') { ev.preventDefault(); ev.target.blur(); calServiceAdd(); }
});

document.getElementById('googleServiceBtn').addEventListener('click', () => {
document.getElementById('appleCalendarModal').classList.add('hidden');
calServiceOpen = true;
openPinnCalModal(null, { source: 'google', service: true });
});

(window.PINN_PARTS = window.PINN_PARTS || []).push('calendarservice');

;
/* js/financeexpense.js */


 
let editingExpenseId = null;
let editingRecurringId = null;
let expenseModalCategory = 'other';
let expenseModalExtra = { store: '', listId: '', items: [], createdBy: '' };
let expenseModalMode = { recurring: false, existing: false, asRecurring: false };
let expenseCategoryTouched = false; 
let expenseModalLink = '';
let expenseLinkAuto = false; 
let expenseLinkTouched = false; 
let expenseDepotTouched = false; 


function openExpenseModal({ expense = null, recurring = null, asRecurring = false, preset = null } = {}) {

if (recurring && recurring.allowanceFor) { openAllowanceModal(recurring.allowanceFor); return; }

if (recurring && recurring.contract && vtContract(recurring.contract)) { openContractDetail(recurring.contract); return; }

if (expense && paCall('vehicles.logById', expense.id)) { paCall('vehicles.openLog', { logId: expense.id }); return; }
editingExpenseId = expense ? expense.id : null;
editingRecurringId = recurring ? recurring.id : null;
const isRec = !!recurring || asRecurring;
const src = expense || recurring || preset || {};
expenseModalCategory = src.category || finDefaultExpenseCategory();
expenseCategoryTouched = !!(expense || recurring || (preset && preset.category));
expenseModalLink = src.link || '';
expenseLinkAuto = false;

if ((src.category || '') === FIN_SAVINGS_CATEGORY) expenseModalLink = finResolveSavingsLink({ link: expenseModalLink, title: src.title || '', note: src.note || '' });
expenseLinkTouched = /^spar:/.test(expenseModalLink);
expenseDepotTouched = /^(spar|depot):/.test(expenseModalLink);
expenseModalMode = { recurring: !!recurring, existing: !!expense, asRecurring: !!asRecurring };
expenseModalExtra = { store: src.store || '', listId: src.listId || '', items: Array.isArray(src.items) ? src.items : [], createdBy: src.createdBy || '' };
const amountInput = document.getElementById('expenseAmountInput');
amountInput.value = recurring ? euroInputValue(finRecurringAmountFor(recurring, finTodayIso()))
: (preset && preset.amountText != null ? preset.amountText : euroInputValue(src.amount));
document.getElementById('expenseTitleInput').value = src.title || '';
document.getElementById('expenseStoreInput').value = src.store || '';
document.getElementById('expenseNoteInput').value = src.note || '';
let dateVal = finTodayIso();
if (expense) dateVal = expense.date;
if (recurring) dateVal = finRecStart(recurring) || finTodayIso();
document.getElementById('expenseDateInput').value = dateVal;
fillFinPaidBySelect('expensePaidBySelect', src.paidBy || (!expense && !recurring && currentMember() ? currentMember().id : ''), fundsActiveMode() ? activeFund() : null);
renderFinCategoryPicker('expenseCategoryPicker', expenseModalCategory, finOnExpenseCategoryPicked);
fundSplitSetupExpense(src);
const repeatSel = document.getElementById('expenseRepeatSelect');
repeatSel.value = recurring ? finRecInterval(recurring) : (asRecurring ? 'monthly' : '');

const onceOpt = repeatSel.querySelector('option[value=""]');
onceOpt.disabled = !!recurring;
onceOpt.hidden = !!recurring;


document.getElementById('expenseRepeatWrap').classList.toggle('hidden', !!expense && (expense.category === FIN_SETTLE_CATEGORY || !!expense.recurringId));
updateExpenseSignUi();
document.getElementById('expenseStoreBlock').classList.toggle('hidden', isRec);
updateExpenseRecurringUi();
const items = expenseModalExtra.items;
document.getElementById('expenseItemsBlock').classList.toggle('hidden', !items.length);
document.getElementById('expenseItemsSummary').textContent = tk('fin.itemsFromList', { n: items.length });
document.getElementById('expenseItemsList').innerHTML = items.map(n => `<span class="inline-block px-2 py-0.5 rounded-full bg-ink/5 text-xs">${escapeHtml(n)}</span>`).join(' ');
document.getElementById('deleteExpenseBtn').classList.toggle('hidden', !expense && !recurring);
document.getElementById('chatExpenseBtn').classList.toggle('hidden', !((expense || recurring) && typeof paCanShare === 'function' && paCanShare()));
document.getElementById('endRecurringBtn').classList.toggle('hidden', !recurring || !!recurring.until);
document.getElementById('expenseModalError').classList.add('hidden');
const suggestions = new Set();
shoppingLists.forEach(l => l.name && suggestions.add(l.name));
expenses.forEach(a => a.store && suggestions.add(a.store));
document.getElementById('expenseStoreSuggestions').innerHTML = [...suggestions].slice(0, 60).map(s => `<option value="${escapeHtml(s)}"></option>`).join('');
finExpenseDocsSetup(expense, isRec);
document.getElementById('expenseModal').classList.remove('hidden');
finAutoFocusAmount(amountInput);
}
function finOnExpenseCategoryPicked(id) {
expenseModalCategory = id;
expenseCategoryTouched = true;
updateExpenseSignUi(); 
}

function updateExpenseLinkUi() {
const wrap = document.getElementById('expenseLinkWrap');
const sel = document.getElementById('expenseLinkSelect');
const label = document.getElementById('expenseLinkLabel');
const depotWrap = document.getElementById('expenseDepotWrap');
const depotSel = document.getElementById('expenseDepotSelect');
const cat = expenseModalCategory;
let options = null;
let showDepots = false;
if (cat === FIN_SAVINGS_CATEGORY) {
const depots = finDepots();
const did = finLinkDepotId(expenseModalLink) || (depots[0] && depots[0].id) || '';
showDepots = depots.length > 1;
if (showDepots) {
depotSel.innerHTML = depots.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(finDepotLabel(d) + (d.type === 'junior' ? ' (' + tk('depot.junior') + ')' : ''))}</option>`).join('');
depotSel.value = did;
}
label.textContent = tk('depot.position');
options = [['depot:' + did, tk('depot.noPosition')]].concat(finGoalsInDepot(did).map(g => ['position:' + g.id, finGoalOptionLabel(g)]));
if (!showDepots && options.length < 2) options = null;
else if (!options.some(o => o[0] === expenseModalLink)) expenseModalLink = 'depot:' + did;
} else if (cat === FIN_KIDS_CATEGORY) {
label.textContent = tk('fin.forWhom');
options = [['', tk('fin.forAll')]].concat(finKidCandidates().map(m => ['child:' + m.id, memberLabel(m)]));
}
depotWrap.classList.toggle('hidden', !showDepots);
if (!showDepots) depotSel.innerHTML = '';
if (!options || options.length < 2 && !showDepots) {
wrap.classList.add('hidden');
sel.innerHTML = '';
expenseModalLink = '';
return;
}
sel.innerHTML = options.map(([v, t]) => `<option value="${escapeHtml(v)}">${escapeHtml(t)}</option>`).join('');
sel.value = options.some(o => o[0] === expenseModalLink) ? expenseModalLink : options[0][0];
expenseModalLink = sel.value;
wrap.classList.remove('hidden');
}

function onExpenseDepotChanged() {
const did = document.getElementById('expenseDepotSelect').value;
if (!finDepot(did)) return;
expenseDepotTouched = true;
expenseLinkTouched = false;
expenseLinkAuto = false;
const goals = finGoalsInDepot(did);
const byText = finMatchGoalByText(document.getElementById('expenseTitleInput').value, did);
expenseModalLink = byText ? 'position:' + byText.id : (goals.length === 1 ? 'position:' + goals[0].id : 'depot:' + did);
expenseLinkAuto = !!byText;
updateExpenseLinkUi();
}
function finExpenseAmountIsIncome() {
const raw = String(document.getElementById('expenseAmountInput').value || '').trim();
return /^[-−–—]/.test(raw);
}

function updateExpenseSignUi() {
const income = finExpenseAmountIsIncome();
const m = expenseModalMode;
const saving = expenseModalCategory === FIN_SAVINGS_CATEGORY;
const word = saving ? (income ? 'withdrawal' : 'deposit') : (income ? 'income' : 'expense');

const TITLES = {
rec: { withdrawal: 'fin.title.rec.withdrawal', deposit: 'fin.title.rec.deposit', income: 'fin.title.rec.income', expense: 'fin.title.rec.expense' },
edit: { withdrawal: 'fin.title.edit.withdrawal', deposit: 'fin.title.edit.deposit', income: 'fin.title.edit.income', expense: 'fin.title.edit.expense' },
newRec: { withdrawal: 'fin.title.newRec.withdrawal', deposit: 'fin.title.newRec.deposit', income: 'fin.title.newRec.income', expense: 'fin.title.newRec.expense' },
new: { withdrawal: 'fin.title.new.withdrawal', deposit: 'fin.title.new.deposit', income: 'fin.title.new.income', expense: 'fin.title.new.expense' },
};
let form;
if (m.recurring) form = 'rec';
else if (m.existing) form = 'edit';
else if (m.asRecurring || document.getElementById('expenseRepeatSelect').value) form = 'newRec';
else form = 'new';
const title = tk(TITLES[form][word]);
document.getElementById('expenseModalTitle').textContent = title;
document.getElementById('expenseAmountField').classList.toggle('income', income && !saving);
const hint = document.getElementById('expenseKindHint');
hint.textContent = saving
? (income ? tk('fin.hint.withdrawal') : tk('fin.hint.deposit'))
: (income ? tk('fin.hint.income') : tk('fin.hint.expense'));
hint.style.color = income ? FIN_GREEN : '';
if (!expenseCategoryTouched) {
const incomeCat = finDefaultIncomeCategory();
let want = expenseModalCategory;
if (income && incomeCat) want = incomeCat;
else if (!income && expenseModalCategory === FIN_INCOME_CATEGORY) want = finDefaultExpenseCategory();
if (want !== expenseModalCategory) {
expenseModalCategory = want;
renderFinCategoryPicker('expenseCategoryPicker', expenseModalCategory, finOnExpenseCategoryPicked);
}
}
updateExpenseLinkUi();
}

function toggleExpenseSign() {
const inp = document.getElementById('expenseAmountInput');
const raw = String(inp.value || '').trim();
inp.value = /^[-−–—]/.test(raw) ? raw.replace(/^[-−–—]\s*/, '') : '-' + raw;
updateExpenseSignUi();
}

function finExpenseSeriesStart(dateIso, interval) {
if (!/^\d{4}-\d{2}-\d{2}$/.test(dateIso || '')) return '';
return finRecDates({ start: dateIso, interval: interval || 'monthly' }, finIsoAddDays(dateIso, 1), finIsoAddDays(dateIso, 400))[0] || '';
}
function updateExpenseRecurringUi() {
const interval = document.getElementById('expenseRepeatSelect').value;
const converting = !!editingExpenseId && !!interval; 
const isRec = !!editingRecurringId || (!!interval && !editingExpenseId);
if (expenseModalMode && !expenseModalMode.recurring && !expenseModalMode.existing) updateExpenseSignUi();
document.getElementById('expenseDateLabel').textContent = isRec ? tk('fin.firstEntryOn') : tk('fin.date');
document.getElementById('expenseStoreBlock').classList.toggle('hidden', isRec);
const docsWrap = document.getElementById('expenseDocsWrap');
if (docsWrap) docsWrap.classList.toggle('hidden', isRec || isCurrentUserGuest());
const info = document.getElementById('expenseRecurringInfo');
const dateVal = document.getElementById('expenseDateInput').value;
if (converting) {
const next = finExpenseSeriesStart(dateVal, interval);
if (next) {
info.textContent = tk('fin.rec.convertInfo', { date: finDayLabel(next), rhythm: finRecDescribe({ start: next, interval }) });
info.classList.remove('hidden');
} else {
info.classList.add('hidden');
}
return;
}
if (isRec && /^\d{4}-\d{2}-\d{2}$/.test(dateVal)) {
const r = editingRecurringId ? finance.recurring.find(x => x.id === editingRecurringId) : null;
const probe = { start: dateVal, interval: interval || 'monthly' };
let text = tk('fin.rec.autoBooked', { rhythm: finRecDescribe(probe) });
const until = r ? finRecUntil(r) : '';
if (until && until < finTodayIso()) {
text = tk('fin.rec.endedLast', { date: new Date(until + 'T00:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long', year: 'numeric' }) });
} else {
const next = finRecNext(probe);
if (next) text += ' ' + tk('fin.rec.next', { date: finDayLabel(next) });
}
info.textContent = text;
info.classList.remove('hidden');
} else {
info.classList.add('hidden');
}
}

function finChatRef() {
const rec = editingRecurringId ? finance.recurring.find(x => x.id === editingRecurringId) : null;
const e = !rec && editingExpenseId ? expenses.find(x => x.id === editingExpenseId) : null;
const src = rec || e;
if (!src) return null;
const amount = rec ? finRecurringAmountFor(rec, finTodayIso()) : src.amount;
const title = String(src.title || src.store || '').trim();
return { k: 'expense', id: rec ? 'r:' + rec.id : String(src.id), ti: [title, fmtEur(Math.abs(Number(amount) || 0))].filter(Boolean).join(' · ') };
}

function finOpenExpenseRef(id) {
setView('finance');
finSetTab('expenses');
const s = String(id);
if (s.indexOf('r:') === 0) {
const r = finance.recurring.find(x => x.id === s.slice(2));
if (!r) return false;
openExpenseModal({ recurring: r });
return true;
}
const e = expenses.find(x => x.id === s);
if (!e) return false;
openExpenseModal({ expense: e });
return true;
}
function closeExpenseModal() {
document.getElementById('expenseModal').classList.add('hidden');
editingExpenseId = null;
editingRecurringId = null;
expenseDocPending = [];
}
function finSanitizeHistory(r) {
const start = finRecStart(r);
let hist = (Array.isArray(r.history) ? r.history : []).filter(h => h && h.from).slice().sort((a, b) => (a.from < b.from ? -1 : 1));

const before = hist.filter(h => h.from <= start);
const after = hist.filter(h => h.from > start);
const startAmount = before.length ? before[before.length - 1].amount : (after.length ? after[0].amount : r.amount);
hist = [{ id: start, from: start, amount: startAmount }, ...after];
r.history = hist.map(h => ({ id: h.from, from: h.from, amount: h.amount }));
}



function finUpsertRecurring(id, fields, applyFrom = null) {
const date = fields.start;
const base = { title: '', category: 'other', paidBy: '', note: '', link: '', ...fields,
day: Number(date.slice(8, 10)), since: date.slice(0, 7), interval: fields.interval || 'monthly' };
if (id) {
finance.recurring = finance.recurring.map(r => {
if (r.id !== id) return r;
const upd = { ...r, ...base };
const todayIso = finTodayIso();
const explicit = /^\d{4}-\d{2}-\d{2}$/.test(applyFrom || '');
let fromKey = explicit ? applyFrom : (date > todayIso ? date : todayIso);
if (fromKey < date) fromKey = date;
if (explicit || Math.abs(finRecurringAmountFor(r, fromKey) - fields.amount) > 0.001) {
upd.history = (Array.isArray(r.history) ? r.history : []).filter(h => h.from < fromKey).concat([{ id: fromKey, from: fromKey, amount: fields.amount }]);
}
if (upd.until && finRecUntil(upd) < date) upd.until = '';
finSanitizeHistory(upd);
return upd;
});
return finance.recurring.find(r => r.id === id);
}
const r = { id: 'r' + newRecordId(), until: '', ...base, history: [{ id: date, from: date, amount: fields.amount }] };
finance.recurring = [...finance.recurring, r];
return r;
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('financeexpense');

;
/* js/finrec.js */


 
const FIN_INTERVALS = [
{ id: 'weekly', get label() { return tk('fin.interval.weekly'); }, perYear: 52 },
{ id: 'biweekly', get label() { return tk('fin.interval.biweekly'); }, perYear: 26 },
{ id: 'monthly', get label() { return tk('fin.interval.monthly'); }, perYear: 12 },
{ id: 'quarterly', get label() { return tk('fin.interval.quarterly'); }, perYear: 4 },
{ id: 'yearly', get label() { return tk('fin.interval.yearly'); }, perYear: 1 },
];

function finWeekdayName(day) { return new Date(2000, 0, 2 + day).toLocaleDateString(sysLocale(), { weekday: 'long' }); }
function finIsoAddDays(iso, days) {
const d = new Date(iso + 'T00:00:00');
return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}
function finRecInterval(r) {
return FIN_INTERVALS.some(i => i.id === (r && r.interval)) ? r.interval : 'monthly';
}
function finIntervalInfo(id) { return FIN_INTERVALS.find(i => i.id === id) || FIN_INTERVALS[2]; }

function finRecStart(r) {
if (r && /^\d{4}-\d{2}-\d{2}$/.test(r.start || '')) return r.start;
if (r && /^\d{4}-\d{2}$/.test(r.since || '')) {
const y = Number(r.since.slice(0, 4)), m = Number(r.since.slice(5, 7));
const dim = new Date(y, m, 0).getDate();
return r.since + '-' + pad2(Math.min(Math.max(1, Number(r.day) || 1), dim));
}
return '';
}

function finRecUntil(r) {
if (!r || !r.until) return '';
if (/^\d{4}-\d{2}-\d{2}$/.test(r.until)) return r.until;
if (/^\d{4}-\d{2}$/.test(r.until)) {
const y = Number(r.until.slice(0, 4)), m = Number(r.until.slice(5, 7));
return r.until + '-' + pad2(new Date(y, m, 0).getDate());
}
return '';
}

function finRecDates(r, fromIso, toIso) {
const start = finRecStart(r);
if (!start) return [];
const until = finRecUntil(r);
let end = toIso;
if (until && until < end) end = until;
let from = fromIso < start ? start : fromIso;
if (from > end) return [];
const iv = finRecInterval(r);
const s0 = new Date(start + 'T00:00:00');
const out = [];
if (iv === 'weekly' || iv === 'biweekly') {
const step = iv === 'weekly' ? 7 : 14;
const diff = Math.round((new Date(from + 'T00:00:00') - s0) / 86400000);
let k = Math.max(0, Math.floor(diff / step) - 1);
for (let guard = 0; guard < 5000; guard++, k++) {
const iso = isoDate(new Date(s0.getFullYear(), s0.getMonth(), s0.getDate() + k * step));
if (iso > end) break;
if (iso >= from) out.push(iso);
}
} else {
const stepM = iv === 'quarterly' ? 3 : iv === 'yearly' ? 12 : 1;

const day = (!r.start && Number(r.day)) ? Number(r.day) : s0.getDate();
const f = new Date(from + 'T00:00:00');
const monthsDiff = (f.getFullYear() - s0.getFullYear()) * 12 + (f.getMonth() - s0.getMonth());
let k = Math.max(0, Math.floor(monthsDiff / stepM) - 1);
for (let guard = 0; guard < 5000; guard++, k++) {
const mIdx = s0.getMonth() + k * stepM;
const y = s0.getFullYear() + Math.floor(mIdx / 12), m = ((mIdx % 12) + 12) % 12;
const dim = new Date(y, m + 1, 0).getDate();
const iso = y + '-' + pad2(m + 1) + '-' + pad2(Math.min(Math.max(1, day), dim));
if (iso > end) break;
if (iso >= from) out.push(iso);
}
}
return out;
}

function finRecNext(r, fromIso = finTodayIso()) {
return finRecDates(r, fromIso, finIsoAddDays(fromIso, 400))[0] || '';
}

function finRecurringAmountFor(r, key) {
const hist = (Array.isArray(r.history) ? r.history : []).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
let amt = Number(r.amount) || 0;
if (hist.length) amt = Number(hist[0].amount) || 0;
hist.forEach(h => { if (h.from <= key) amt = Number(h.amount) || 0; });
return amt;
}

function finRecMonthly(r, key = finTodayIso()) {
return finRecurringAmountFor(r, key) * finIntervalInfo(finRecInterval(r)).perYear / 12;
}
function finRecIsRunning(r, todayIso = finTodayIso()) {
const until = finRecUntil(r);
return !until || until >= todayIso;
}

function finRecDescribe(r) {
const start = finRecStart(r);
if (!start) return '';
const d = new Date(start + 'T00:00:00');
const iv = finRecInterval(r);
const day = (!r.start && Number(r.day)) ? Number(r.day) : d.getDate();
if (iv === 'weekly') return tk('fin.rec.weekly', { weekday: finWeekdayName(d.getDay()) });
if (iv === 'biweekly') return tk('fin.rec.biweekly', { weekday: finWeekdayName(d.getDay()) });
if (iv === 'quarterly') {
const months = [0, 3, 6, 9].map(o => new Date(2000, (d.getMonth() + o) % 12, 1).toLocaleDateString(sysLocale(), { month: 'short' }).replace('.', ''));
return tk('fin.rec.quarterly', { day, months: months.join(', ') });
}
if (iv === 'yearly') return tk('fin.rec.yearly', { date: d.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long' }) });
return tk('fin.rec.monthly', { day });
}
function finRecurringEntries(startIso, endIso) {
const todayIso = finTodayIso();
const to = endIso < todayIso ? endIso : todayIso;
const out = [];
if (to < startIso) return out;
finance.recurring.forEach(r => {
finRecDates(r, startIso, to).forEach(date => {
out.push({
id: 'rec_' + r.id + '_' + date, recurringId: r.id, amount: finRecurringAmountFor(r, date), date,
category: r.category, title: r.title || '', paidBy: r.paidBy || '', note: r.note || '', items: [], store: '',
link: r.link || '', contract: r.contract || '', split: Array.isArray(r.split) ? r.split : [],
});
});
});
return out;
}



function finPlanHorizon() { return (new Date().getFullYear() + 2) + '-12-31'; }
function finPlannedEntries(startIso, endIso) {
const tomorrow = finIsoAddDays(finTodayIso(), 1);
const from = startIso > tomorrow ? startIso : tomorrow;
const hz = finPlanHorizon();
const to = endIso < hz ? endIso : hz;
const out = [];
if (!finance || to < from) return out;
finance.recurring.forEach(r => {
finRecDates(r, from, to).forEach(date => {
out.push({
id: 'plan_' + r.id + '_' + date, recurringId: r.id, amount: finRecurringAmountFor(r, date), date, planned: true,
category: r.category, title: r.title || '', paidBy: r.paidBy || '', note: r.note || '', items: [], store: '',
link: r.link || '', contract: r.contract || '', split: Array.isArray(r.split) ? r.split : [],
});
});
});
return out;
}
function finEntriesInRange(startIso, endIso) {
const real = expenses.filter(e => e.category !== FIN_SETTLE_CATEGORY && e.date >= startIso && e.date <= endIso);
return real.concat(finRecurringEntries(startIso, endIso));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('finrec');

;
/* js/toast.js */


let finToastTimer = null;
function finShowToast(text, isError = false) {
const el = document.getElementById('finToast');
if (!el) return;
el.textContent = text;
el.style.background = isError ? FIN_RED : '';
el.classList.remove('hidden');
clearTimeout(finToastTimer);
finToastTimer = setTimeout(() => el.classList.add('hidden'), isError ? 5000 : 3500);
}
window.PinnToast = { show: finShowToast };
(window.PINN_PARTS = window.PINN_PARTS || []).push('toast');

;
/* js/finance.js */




const FIN_GREEN = '#2F9E5B';
const FIN_RED = '#D94A45';
const LS_FIN_QUEUE = 'pinn.finance.queue';
const LS_FIN_CACHE = 'pinn.finance.cache';
let finServerList = []; 
let expenses = []; 
let expensesLoaded = false;
let finPeriod = 'month'; 
let finOffset = 0;
let finDetailOpen = false;
let finCategoryFilter = null;
let finFlushing = false;
let finRetryTimer = null;
let finQueueMemory = null;
const LS_FIN_TAB = 'pinn.finance.tab';


function finExpenseModel(x) {
if (!x || typeof x !== 'object') return x;

const out = { ...PINN_VOCAB.expenseToNew(x) };
if (out.fund === undefined && out.kasse !== undefined) out.fund = out.kasse;
delete out.kasse;
return PINN_API_KEYS.formerGetters(out);
}

let finTab = (() => { try { const t = PINN_VOCAB.value('finTab', localStorage.getItem(LS_FIN_TAB) || ''); return ['expenses', 'savings', 'allowance', 'contracts'].includes(t) ? t : 'expenses'; } catch (e) { return 'expenses'; } })();
const FIN_SAVINGS_CATEGORY = 'savings'; 
const FIN_KIDS_CATEGORY = 'children';


function finLocale() { return (window.PINN_REGION && window.PINN_REGION.locale) || 'zh-CN'; }
function finEurFmt() { return new Intl.NumberFormat(finLocale(), { style: 'currency', currency: (window.PINN_REGION && PINN_REGION.currency) || 'CNY' }); }
function finEurFmt0() { return new Intl.NumberFormat(finLocale(), { style: 'currency', currency: (window.PINN_REGION && PINN_REGION.currency) || 'CNY', maximumFractionDigits: 0 }); }
function fmtEur(v) { const x = Math.round((v || 0) * 100) / 100; return (window.PINN_REGION && PINN_REGION.money) ? PINN_REGION.money(x, 2) : finEurFmt().format(x); }
function fmtEur0(v) { const x = Math.round(v || 0); return (window.PINN_REGION && PINN_REGION.money) ? PINN_REGION.money(x, 0) : finEurFmt0().format(x); }


function parseEuro(str) {
const v = window.PINN_REGION ? PINN_REGION.parse(str) : NaN;
return isFinite(v) ? Math.round(v * 100) / 100 : NaN;
}
function euroInputValue(v) {
if (v == null || v === '' || !isFinite(Number(v))) return '';
const nk = window.PINN_REGION ? Math.min(2, PINN_REGION.digits) : 2;
return window.PINN_REGION ? PINN_REGION.input(v, nk) : Number(v).toFixed(2).replace('.', ',');
}

function curSym() { return (window.PINN_REGION && PINN_REGION.symbol) || '¥'; }

function curZero() { return window.PINN_REGION ? PINN_REGION.zero() : '0.00'; }

function curPlain0(v) { return window.PINN_REGION ? PINN_REGION.num(Math.round(v || 0), 0, 0) : String(Math.round(v || 0)); }

function numDec(x) { return window.PINN_REGION ? PINN_REGION.dec(x) : String(x); }

function applyCurrencyMarkup(root) {
(root || document).querySelectorAll('.cur-sym').forEach(el => { el.textContent = curSym(); });
(root || document).querySelectorAll('input[data-cur-zero]').forEach(el => { el.placeholder = curZero(); });
const pd = document.getElementById('planDoneTotal');
if (pd && !root) pd.textContent = fmtEur(0);
}
applyCurrencyMarkup();
function newRecordId() {
const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
const arr = new Uint8Array(15);
try { crypto.getRandomValues(arr); } catch (e) { for (let i = 0; i < 15; i++) arr[i] = Math.floor(Math.random() * 256); }
return Array.from(arr, b => chars[b % 36]).join('');
}
function finFamilyKey() { return (currentUser() && currentUser().family) || ''; }
function finMonthKey(d) { return d.getFullYear() + '-' + pad2(d.getMonth() + 1); }
function finIsoWeek(date) {
const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
const day = d.getUTCDay() || 7;
d.setUTCDate(d.getUTCDate() + 4 - day);
const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
return Math.ceil(((d - yearStart) / 86400000 + 1) / 7);
}
function finTodayIso() { return isoDate(new Date()); }
 
function defaultFinance() {
return {
budgetAdjust: 0, 
categories: FIN_DEFAULT_CATEGORIES.map(c => ({ ...c, active: true, budget: null })),
listCategories: {}, 



recurring: [],
depots: [], 
savingsGoals: [], 
pocketMoney: [], 
pocketLedger: [], 
etfTrades: [], 
contracts: [], 
contractCategories: VT_DEFAULT_CATEGORIES.map(c => ({ ...c })),
vehicles: [], 
vehicleLog: [], 
homes: [], 
homeLog: [], 
homeDefects: [], 
homeProjects: [], 
homeMeters: [], 
homeReadings: [], 
homePlants: [], 
homeKeys: [], 
contractAutoSkip: [], 
};
}
function normalizeFinance(f) {
const d = defaultFinance();
if (!f || typeof f !== 'object') return d;

f = PINN_VOCAB.fundDataToNew(f);
const cats = (Array.isArray(f.categories) && f.categories.length)
? f.categories.filter(c => c && c.id).map(c => ({ ...c }))
: d.categories;
catIconUpgrade(cats, CAT_ICON_UPGRADE.fin);


FIN_DEFAULT_CATEGORIES.forEach(dc => {
if (cats.some(c => c.id === dc.id)) return;
const nc = { ...dc, active: true, budget: null };
const idx = cats.findIndex(c => c.id === 'other');
if (idx >= 0 && dc.id !== 'other') cats.splice(idx, 0, nc); else cats.push(nc);
});


const goalsN = Array.isArray(f.savingsGoals) ? f.savingsGoals.filter(g => g && g.id) : [];
const depots = Array.isArray(f.depots) ? f.depots.filter(x => x && typeof x.id === 'string' && x.id).map(x => ({ ...x })) : [];
const depotIds = new Set(depots.map(x => x.id));
if (!depotIds.has(FIN_MAIN_DEPOT) && (!depots.length || goalsN.some(g => !g.depot || !depotIds.has(g.depot)))) {
depots.unshift({ id: FIN_MAIN_DEPOT, name: tk('depot.mainName'), icon: '💼', color: '#3D5A80', type: 'depot', kid: '', bank: '', created: '' });
}
return {
budgetAdjust: (typeof f.budgetAdjust === 'number' && isFinite(f.budgetAdjust)) ? Math.round(f.budgetAdjust * 100) / 100 : 0,
categories: cats,
depots,
listCategories: (f.listCategories && typeof f.listCategories === 'object' && !Array.isArray(f.listCategories)) ? { ...f.listCategories } : {},
recurring: Array.isArray(f.recurring) ? f.recurring.filter(r => r && r.id) : [],
savingsGoals: Array.isArray(f.savingsGoals) ? f.savingsGoals.filter(g => g && g.id) : [],
etfTrades: Array.isArray(f.etfTrades) ? f.etfTrades.filter(t => t && t.id && t.goal && t.date) : [],
pocketMoney: Array.isArray(f.pocketMoney) ? f.pocketMoney.filter(p => p && p.id) : [],
pocketLedger: Array.isArray(f.pocketLedger) ? f.pocketLedger.filter(l => l && l.id && l.kid) : [],
contracts: Array.isArray(f.contracts) ? f.contracts.filter(c => c && typeof c.id === 'string' && c.id) : [],
contractCategories: vtNormalizeCategories(f.contractCategories),
vehicles: Array.isArray(f.vehicles) ? f.vehicles.filter(v => v && typeof v.id === 'string' && v.id) : [],
vehicleLog: Array.isArray(f.vehicleLog) ? f.vehicleLog.filter(l => l && typeof l.id === 'string' && l.id && l.vehicle) : [],
homes: Array.isArray(f.homes) ? f.homes.filter(h => h && typeof h.id === 'string' && h.id) : [],
homeLog: Array.isArray(f.homeLog) ? f.homeLog.filter(l => l && typeof l.id === 'string' && l.id && l.home) : [],
homeDefects: Array.isArray(f.homeDefects) ? f.homeDefects.filter(d => d && typeof d.id === 'string' && d.id && d.home) : [],
homeProjects: Array.isArray(f.homeProjects) ? f.homeProjects.filter(p => p && typeof p.id === 'string' && p.id && p.home) : [],
homeMeters: Array.isArray(f.homeMeters) ? f.homeMeters.filter(m => m && typeof m.id === 'string' && m.id && m.home) : [],
homeReadings: Array.isArray(f.homeReadings) ? f.homeReadings.filter(r => r && typeof r.id === 'string' && r.id && r.meter) : [],
homePlants: Array.isArray(f.homePlants) ? f.homePlants.filter(x => x && typeof x.id === 'string' && x.id && x.home) : [],
homeKeys: Array.isArray(f.homeKeys) ? f.homeKeys.filter(x => x && typeof x.id === 'string' && x.id && x.home) : [],
contractAutoSkip: Array.isArray(f.contractAutoSkip) ? f.contractAutoSkip.filter(k => typeof k === 'string').slice(-300) : [],
};
}
function finCategory(id) {
id = PINN_VOCAB.value('finCategory', id); 
return finance.categories.find(c => c.id === id)
|| finance.categories.find(c => c.id === 'other')
|| FIN_DEFAULT_CATEGORIES[FIN_DEFAULT_CATEGORIES.length - 1];
}
function finActiveCategories() { return finance.categories.filter(c => c.active !== false); }
function finIsIncome(e) { return (Number(e && e.amount) || 0) < 0; }
function finDefaultExpenseCategory() {
const act = finActiveCategories();
if (act.some(c => c.id === 'groceries')) return 'groceries';
const first = act.find(c => c.id !== FIN_INCOME_CATEGORY);
return first ? first.id : 'other';
}
function finDefaultIncomeCategory() {
return finActiveCategories().some(c => c.id === FIN_INCOME_CATEGORY) ? FIN_INCOME_CATEGORY : null;
}
function finDefaultCategoryForList(listId) {
const remembered = finance.listCategories[listId];
if (remembered && finActiveCategories().some(c => c.id === remembered)) return remembered;
const list = getShoppingList(listId);
const byStore = list && list.store ? FIN_STORE_CATEGORY[list.store] : null;
const wanted = byStore || 'groceries';
if (finActiveCategories().some(c => c.id === wanted)) return wanted;
const first = finActiveCategories()[0];
return first ? first.id : 'other';
}
function finBudgetFor(monthly, period) {
if (!monthly) return null;
if (period === 'week') return monthly * 12 / 52;
if (period === 'year') return monthly * 12;
return monthly;
}


function finBudgetIncomeIn(startIso, endIso) {
let inc = 0;
expenses.forEach(e => {
if (e.date < startIso || e.date > endIso) return;
const a = Number(e.amount) || 0;
if (a < 0) inc -= a;
});
finance.recurring.forEach(r => {
finRecDates(r, startIso, endIso).forEach(d => { const a = finRecurringAmountFor(r, d); if (a < 0) inc -= a; });
});
return Math.round(inc * 100) / 100;
}

function finBudgetInfo(period, range) {
const adjM = Number(finance.budgetAdjust) || 0;
let income, adjust;
if (period === 'week') {

const thu = new Date(range.start); thu.setDate(thu.getDate() + 3);
const mStart = new Date(thu.getFullYear(), thu.getMonth(), 1);
const mEnd = new Date(thu.getFullYear(), thu.getMonth() + 1, 0);
income = finBudgetIncomeIn(isoDate(mStart), isoDate(mEnd)) * 12 / 52;
adjust = adjM * 12 / 52;
} else if (period === 'year') {
income = finBudgetIncomeIn(range.startIso, range.endIso);
adjust = adjM * 12;
} else {
income = finBudgetIncomeIn(range.startIso, range.endIso);
adjust = adjM;
}
income = Math.round(income * 100) / 100;
adjust = Math.round(adjust * 100) / 100;
const total = Math.round((income + adjust) * 100) / 100;
return { budget: total > 0 ? total : null, income, adjust };
}

function finCurrentMonthBudget() {
const range = finPeriodRange('month', 0);
return { range, budget: finBudgetInfo('month', range).budget };
}
function finBudgetFormula(info) {
if (!info.adjust) return tk('fin.budget.fromIncome');
return tk('fin.budget.incomeAdjusted', { income: fmtEur0(info.income), sign: info.adjust > 0 ? '+' : '−', adjust: fmtEur0(Math.abs(info.adjust)) });
}
 
function finQueueRead() {
let q = finQueueMemory;
try { const raw = localStorage.getItem(LS_FIN_QUEUE); q = raw ? JSON.parse(raw) : null; } catch (e) { q = finQueueMemory; }
if (!q || q.family !== finFamilyKey() || !Array.isArray(q.ops)) return [];
return q.ops;
}
function finQueueWrite(ops) {
const q = { family: finFamilyKey(), ops };
finQueueMemory = q;
try { localStorage.setItem(LS_FIN_QUEUE, JSON.stringify(q)); } catch (e) {   }
}
function finCacheWrite() {
try { localStorage.setItem(LS_FIN_CACHE, JSON.stringify({ family: finFamilyKey(), list: finServerList })); } catch (e) {   }
}
function finCacheRead() {
try {
const c = JSON.parse(localStorage.getItem(LS_FIN_CACHE) || 'null');
if (c && c.family === finFamilyKey() && Array.isArray(c.list)) return c.list.map(finExpenseModel);
} catch (e) {   }
return null;
}
function rebuildExpenses() {
const map = new Map(finServerList.map(x => [x.id, x]));
finQueueRead().forEach(op => {
if (op.type === 'save' && op.data && op.data.id) map.set(op.data.id, { ...(map.get(op.data.id) || {}), ...PINN_VOCAB.expenseToNew(op.data), pending: true });
else if (op.type === 'delete') map.delete(op.id);
});
expenses = fundsFilterEntries([...map.values()]);
}
async function finPost(url, payload) {
const res = await apiFetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload || {}) });
const body = await res.json().catch(() => ({}));
if (!res.ok) { const err = new Error(body.message || tk('fin.err.server')); err.retry = true; throw err; }
if (body.error) throw new Error(body.error);
return body;
}
async function finFlushQueue() {
if (finFlushing || isCurrentUserGuest()) return; 
finFlushing = true;
let changed = false;
let blocked = false;
try {
for (let guard = 0; guard < 200; guard++) {
const op = finQueueRead().find(o => !(o.holdUntil > Date.now())); 
if (!op) break;
try {
if (op.type === 'save') {
const r = await finPost('/api/pinn/finance/save', op.data);
if (r.expense) finServerList = [...finServerList.filter(x => x.id !== r.expense.id), finExpenseModel(r.expense)];
} else {
await finPost('/api/pinn/finance/delete', { id: op.id });
finServerList = finServerList.filter(x => x.id !== op.id);
}
} catch (err) {
if (err instanceof TypeError || err.retry) { blocked = true; break; } 
finShowToast(tk('fin.err.notSaved', { error: err.message }), true);
}
finQueueWrite(finQueueRead().filter(o => o.opId !== op.opId));
changed = true;
}
} finally {
finFlushing = false;
}
if (changed) {
finCacheWrite();
rebuildExpenses();
if (currentView === 'finance') renderFinance();
}
clearTimeout(finRetryTimer);
if (blocked && finQueueRead().length) finRetryTimer = setTimeout(finFlushQueue, 30 * 1000);
}
function finQueueSave(data) {
if (fundsServer === true && !data.fund) data = { ...data, fund: activeFundId };
const ops = finQueueRead().filter(o => !(o.type === 'save' && o.data && o.data.id === data.id));
ops.push({ opId: newRecordId(), type: 'save', data });
finQueueWrite(ops);
rebuildExpenses();
finFlushQueue();
}
function finQueueDelete(id) {
const dropped = finQueueRead().filter(o => o.type === 'save' && o.data && o.data.id === id);
const del = { opId: newRecordId(), type: 'delete', id };
const hold = undoHold(() => finQueueWrite([...finQueueRead().filter(o => o.opId !== del.opId), ...dropped]));
if (hold) del.holdUntil = hold;
finQueueWrite([...finQueueRead().filter(o => !dropped.includes(o) && !dropped.some(d => d.opId === o.opId)), del]);
rebuildExpenses();
finFlushQueue();
}
async function loadExpenses() {
if (isCurrentUserGuest()) return; 
await fundsLoad(false);
if (!expensesLoaded && !finServerList.length) {
const cached = finCacheRead();
if (cached) { finServerList = cached; rebuildExpenses(); if (currentView === 'finance') renderFinance(); }
}
await finFlushQueue();
try {
const res = await apiFetch('/api/pinn/finance', { cache: 'no-store' });
if (res.ok) {
const result = await res.json();
if (Array.isArray(result.expenses) && !result.error) {
finServerList = result.expenses.map(finExpenseModel);
expensesLoaded = true;
finCacheWrite();
}
}
} catch (err) {   }
rebuildExpenses();
if (currentView === 'finance') renderFinance();
}
 
function finPeriodRange(period, offset) {
const now = new Date();
let start, end, label, short, longShort;
if (period === 'week') {
start = startOfWeek(now); start.setDate(start.getDate() + offset * 7);
end = new Date(start); end.setDate(end.getDate() + 6);
const kw = finIsoWeek(start);
const dfmt = (x, y) => x.toLocaleDateString(sysLocale(), y ? { day: '2-digit', month: '2-digit', year: 'numeric' } : { day: '2-digit', month: '2-digit' });
label = tk('fin.period.weekLabel', { week: kw, from: dfmt(start), to: dfmt(end, true) });
short = tk('fin.period.weekShort', { week: kw });
longShort = tk('fin.period.weekNo', { week: kw });
} else if (period === 'year') {
start = new Date(now.getFullYear() + offset, 0, 1);
end = new Date(now.getFullYear() + offset, 11, 31);
label = String(start.getFullYear());
short = label;
longShort = label;
} else {
start = new Date(now.getFullYear(), now.getMonth() + offset, 1);
end = new Date(start.getFullYear(), start.getMonth() + 1, 0);
label = start.toLocaleDateString(sysLocale(), { month: 'long', year: 'numeric' });
short = start.toLocaleDateString(sysLocale(), { month: 'short' }).replace('.', '');
longShort = start.toLocaleDateString(sysLocale(), { month: 'long' });
}
start.setHours(0, 0, 0, 0); end.setHours(0, 0, 0, 0);
return { start, end, startIso: isoDate(start), endIso: isoDate(end), label, short, longShort, days: Math.round((end - start) / 86400000) + 1 };
}
function finStats(range) {


const future = range.startIso > finTodayIso();
const planned = finPlannedEntries(range.startIso, range.endIso);
const entries = future ? planned : finEntriesInRange(range.startIso, range.endIso);
const plannedOut = Math.round(planned.reduce((s, e) => s + Math.max(0, Number(e.amount) || 0), 0) * 100) / 100;
let total = 0; 
let income = 0; 
let expenseCount = 0;
const byCat = new Map();
const byIncomeCat = new Map();
const byMember = new Map();
entries.forEach(e => {
const amt = Number(e.amount) || 0;
const cat = finCategory(e.category);
if (amt < 0) {
income += -amt;
const ic = byIncomeCat.get(cat.id) || { cat, total: 0, count: 0 };
ic.total += -amt; ic.count++;
byIncomeCat.set(cat.id, ic);
return;
}
total += amt;
expenseCount++;
const c = byCat.get(cat.id) || { cat, total: 0, count: 0 };
c.total += amt; c.count++;
byCat.set(cat.id, c);
if (e.paidBy && fundPartById(e.paidBy)) {
const b = byMember.get(e.paidBy) || { member: fundPartById(e.paidBy), total: 0, count: 0 };
b.total += amt; b.count++;
byMember.set(e.paidBy, b);
}
});
total = Math.round(total * 100) / 100;
income = Math.round(income * 100) / 100;
return {
future, planned, plannedOut,
entries, total, income, expenseCount, balance: Math.round((income - total) * 100) / 100,
byCat: [...byCat.values()].sort((a, b) => b.total - a.total),
byIncomeCat: [...byIncomeCat.values()].sort((a, b) => b.total - a.total),
byMember: [...byMember.values()].sort((a, b) => b.total - a.total),
};
}
 


function finEmptyKind() {
if (isCurrentUserGuest() || !currentUser()) return '';
if (finTab !== 'expenses' && finTab !== 'savings') return '';
if (fundsServer === true) {
if (!fundIsReal(activeFund())) return 'fund';
if (finTab === 'savings' && finance && !finDepots().length && !(Array.isArray(finance.savingsGoals) && finance.savingsGoals.length)) return 'depot';
return '';
}
if (fundsServer === null) return fundsLastError ? 'error' : 'loading';
return '';
}
function finEmptyStateHtml(kind) {
const savings = finTab === 'savings';
const T = {
fund: ['💶', tk('fund.empty.title'),
tk('fund.empty.text') + (savings ? ' ' + tk('fund.empty.thenDepot') : ''),
[['fund', tk('fund.empty.create')]],
tk('fund.empty.hint')],
depot: ['📈', tk('depot.empty.title'),
tk('depot.empty.text'),
[['depot', tk('depot.empty.create')]],
tk('depot.empty.belongsTo', { name: fundDisplayName(activeFund()) })],
loading: ['⏳', tk('fund.loading.title'), tk('fund.loading.text'), [], ''],
error: ['⚠️', tk('fund.error.title'), fundsLastError || tk('fund.error.text'), [['retry', tk('common.retry')], ['diag', tk('fund.error.details')]], tk('fund.error.hint')],
};
const t = T[kind] || T.fund;
return `
    <div class="fin-empty">
      <div class="fin-empty-icon">${t[0]}</div>
      <h3 class="fin-empty-title font-head">${escapeHtml(t[1])}</h3>
      <p class="fin-empty-text">${escapeHtml(t[2])}</p>
      ${t[3].length ? `<div class="fin-empty-actions">${t[3].map(a => `<button type="button" class="fin-empty-btn" data-fin-empty="${a[0]}">${escapeHtml(a[1])}</button>`).join('')}</div>` : ''}
      ${t[4] ? `<p class="fin-empty-hint">${escapeHtml(t[4])}</p>` : ''}
      ${kind === 'error' ? `<pre id="finDiagOut" class="fin-diag hidden"></pre><button type="button" id="finDiagCopy" class="fund-quick-btn hidden" data-fin-empty="diagcopy">📋 ${escapeHtml(tk('common.copy'))}</button>` : ''}
    </div>`;
}

let finDiagRunning = false;
async function runFundsDiagnose() {
const out = document.getElementById('finDiagOut');
if (!out || finDiagRunning) return;
finDiagRunning = true;
out.classList.remove('hidden');
const u = currentUser();

const lines = [`pinn. ${APP_VERSION} · ${new Date().toISOString()} · profile ${u ? u.id : '?'}`, 'Message: ' + (fundsLastError || '–')];
const show = () => { const o = document.getElementById('finDiagOut'); if (o) o.textContent = lines.join('\n'); };
show();
const step = async (step, extra = {}) => {
const label = step + (extra.index != null ? ' ' + extra.index : '');
lines.push(label + ': …'); show();
let line;
let result = null;
try {
const res = await apiFetch('/api/pinn/funds/diagnosis', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
body: JSON.stringify({ step: step, ...extra }),
});
const txt = await res.text();
let body = null;
try { body = JSON.parse(txt); } catch (e) { body = null; }
if (!res.ok || !body || body.error || body.result === undefined) {
line = `${label}: ERROR ${res.status} – ${body ? (body.error || body.message || JSON.stringify(body)) : txt.slice(0, 300)}`;
} else {
result = body.result;
line = `${label}: ${JSON.stringify(result)}`;
}
} catch (e) {
line = `${label}: no connection (${e && e.message})`;
}
lines[lines.length - 1] = line;
show();
return result;
};
try {
await step('profile');
await step('list');
await step('migration');
await step('group');
const list = await step('list');
const n = Array.isArray(list) ? Math.min(list.length, 40) : 0;
for (let i = 0; i < n; i++) await step('fund', { index: i });
await step('answer');
} finally {
finDiagRunning = false;
lines.push('Done.');
show();
const c = document.getElementById('finDiagCopy');
if (c) c.classList.remove('hidden');
}
}
document.getElementById('financeScroll').addEventListener('click', (ev) => {
const b = ev.target.closest('[data-fin-empty]');
if (!b) return;
const a = b.dataset.finEmpty;
if (a === 'fund') openFundEdit('');
else if (a === 'depot') openDepotModal();
else if (a === 'retry') { fundsLastError = ''; renderFinance(); fundsLoad(true); }
else if (a === 'diag') runFundsDiagnose();
else if (a === 'diagcopy') { const o = document.getElementById('finDiagOut'); if (o) vtCopyText(o.textContent, tk('fund.error.copied')); }
});
function renderFinance() {
try { if (vtAutoLink()) Promise.resolve(persistState()).then(vtScheduleServerCheck).catch(() => {   }); } catch (e) {   }
const section = document.getElementById('financeSection');
if (!section) return;

if ((finTab === 'expenses' || finTab === 'savings') && fundsActiveMode() && !fundIsReal(activeFund())) {
const s = fundDefault();
if (s && s.id !== activeFundId) { fundsSetActive(s.id); return; }
}
renderFundPills();

if (finTab === 'allowance' && !wgShowAllowanceTab()) finTab = 'expenses';
const allowanceTab = document.getElementById('finTabAllowanceBtn');
if (allowanceTab) allowanceTab.classList.toggle('hidden', !wgShowAllowanceTab());
document.querySelectorAll('.fin-tab-btn').forEach(b => {
const on = b.dataset.fintab === finTab;
b.classList.toggle('active', on);
b.setAttribute('aria-selected', on ? 'true' : 'false');
});

const finLocked = typeof mlsSubLocked === 'function' && mlsSubLocked('finance', finTab);
let lockEl = document.getElementById('finPaneLocked');
if (!lockEl && finLocked) {
const first = document.getElementById('finPaneExpenses');
lockEl = document.createElement('div');
lockEl.id = 'finPaneLocked';
lockEl.className = '';
first.parentNode.insertBefore(lockEl, first);
}
if (lockEl) lockEl.classList.toggle('hidden', !finLocked);
if (finLocked) {
lockEl.innerHTML = mlsLockedPaneHtml('finance', finTab);
['finPaneExpenses', 'finPaneSavings', 'finPaneAllowance', 'finPaneContracts', 'finPeriodBar', 'finContractBar', 'openExpenseModalBtn', 'openFinanceSettingsBtn']
.forEach(id => { const el = document.getElementById(id); if (el) el.classList.add('hidden'); });
return;
}
document.getElementById('openFinanceSettingsBtn').classList.remove('hidden');
document.getElementById('finPaneExpenses').classList.toggle('hidden', finTab !== 'expenses');
document.getElementById('finPaneSavings').classList.toggle('hidden', finTab !== 'savings');
document.getElementById('finPaneAllowance').classList.toggle('hidden', finTab !== 'allowance');
document.getElementById('finPaneContracts').classList.toggle('hidden', finTab !== 'contracts');
document.getElementById('finPeriodBar').classList.toggle('hidden', finTab !== 'expenses');
document.getElementById('finContractBar').classList.toggle('hidden', finTab !== 'contracts');
document.getElementById('openExpenseModalBtn').textContent = finTab === 'savings' ? tk('fin.add.deposit') : finTab === 'allowance' ? tk('fin.add.pocket') : finTab === 'contracts' ? tk('fin.add.contract') : tk('fin.add.entry');
const finSettingsBtn = document.getElementById('openFinanceSettingsBtn');
const finSettingsTitle = finTab === 'contracts' ? tk('fin.settings.contractCats') : tk('fin.settings.title');
finSettingsBtn.title = finSettingsTitle;
finSettingsBtn.setAttribute('aria-label', finSettingsTitle);
const emptyKind = finEmptyKind();
document.getElementById('finPeriodBar').classList.toggle('hidden', finTab !== 'expenses' || !!emptyKind);
document.getElementById('openExpenseModalBtn').classList.toggle('hidden', !!emptyKind);
finSettingsBtn.classList.toggle('hidden', !!emptyKind && emptyKind !== 'depot');
if (finTab === 'expenses' && emptyKind) {
document.getElementById('finBudgetCard').innerHTML = finEmptyStateHtml(emptyKind);
['finSplitCard', 'finTrendCard', 'finExpenseListCard'].forEach(id => { const el = document.getElementById(id); if (el) el.innerHTML = ''; });
return;
}
if (finTab === 'savings') { renderSavings(); return; }
if (finTab === 'allowance') { renderAllowances(); return; }
if (finTab === 'contracts') { renderContracts(); return; }
loadFinDocs(); 
document.querySelectorAll('.fin-period-btn').forEach(b => b.classList.toggle('active', b.dataset.period === finPeriod));
const range = finPeriodRange(finPeriod, finOffset);
document.getElementById('finPeriodLabel').textContent = range.label;
document.getElementById('finTodayBtn').classList.toggle('invisible', finOffset === 0);
const stats = finStats(range);
renderFinanceBudgetCard(range, stats);
renderFundSplitCard();
renderFinanceTrend();
renderFinanceList(range, stats);
}
function finBarSegment(pct, color, text, extraClass = '') {
if (pct <= 0) return '';
const label = pct >= 16 ? escapeHtml(text) : '';
return `<div class="${extraClass}" style="width:${pct}%;background:${color}">${label}</div>`;
}
function renderFinanceBudgetCard(range, stats) {
const el = document.getElementById('finBudgetCard');
const bInfo = finBudgetInfo(finPeriod, range);
const budget = bInfo.budget;
const bForm = finBudgetFormula(bInfo);
const total = stats.total;
const today = new Date(); today.setHours(0, 0, 0, 0);
const isCurrent = today >= range.start && today <= range.end;
const isFuture = range.start > today;
const daysElapsed = isCurrent ? Math.round((today - range.start) / 86400000) + 1 : (isFuture ? 0 : range.days);
const daysLeft = isCurrent ? range.days - daysElapsed + 1 : 0;
let headRight = '', barHtml = '', infoLine = '';
if (budget) {
const rest = Math.round((budget - total) * 100) / 100;
if (rest >= 0) {
const redPct = total > 0 ? Math.max(total / budget * 100, 1.5) : 0;
barHtml = `<div class="fin-bar">${finBarSegment(redPct, FIN_RED, fmtEur0(total))}${finBarSegment(100 - redPct, FIN_GREEN, fmtEur0(rest))}</div>`;
headRight = `<div class="text-right"><div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('fin.budget.available'))}</div><div class="font-head text-2xl" style="color:${FIN_GREEN}">${fmtEur(rest)}</div></div>`;
} else {
const budgetPct = budget / total * 100;
barHtml = `<div class="fin-bar">${finBarSegment(budgetPct, FIN_RED, fmtEur0(budget))}${finBarSegment(100 - budgetPct, '', '+' + fmtEur0(-rest), 'fin-over')}<span class="fin-bar-marker" style="left:${budgetPct}%"></span></div>`;
headRight = `<div class="text-right"><div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('fin.budget.overTitle'))}</div><div class="font-head text-2xl" style="color:${FIN_RED}">${fmtEur(-rest)}</div></div>`;
}
const pctUsed = Math.round(total / budget * 100);
const bText = escapeHtml(tk('fin.budget.label', { amount: fmtEur(budget), formula: bForm }));
if (isCurrent && rest > 0) {
infoLine = `${bText} · ${escapeHtml(tk('fin.budget.pctUsed', { pct: pctUsed }))} · ${escapeHtml(tk('fin.budget.daysLeft', { n: daysLeft }))} · ${tk('fin.budget.perDay', { amount: '<b>' + escapeHtml(fmtEur(rest / daysLeft)) + '</b>' })}`;
} else if (isCurrent) {
infoLine = `${bText} · ${escapeHtml(tk('fin.budget.pctUsed', { pct: pctUsed }))}`;
} else if (isFuture) {
infoLine = `${bText} · ${escapeHtml(tk('fin.budget.plannedFromRec'))}`;
} else {
infoLine = rest >= 0 ? `${bText} · ${escapeHtml(tk('fin.budget.kept'))} · ${escapeHtml(tk('fin.budget.pctUsed', { pct: pctUsed }))}` : `${bText} · ${escapeHtml(tk('fin.budget.exceededBy', { amount: fmtEur(-rest) }))}`;
}
} else {
if (total > 0) {
barHtml = `<div class="fin-bar">${stats.byCat.map(c => finBarSegment(c.total / total * 100, c.cat.color, c.cat.icon)).join('')}</div>`;
} else {
barHtml = `<div class="fin-bar"></div>`;
}
headRight = `<button type="button" id="finSetBudgetBtn" class="shrink-0 px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('fin.budget.adjust'))}</button>`;
infoLine = (bInfo.income > 0 || bInfo.adjust)
? escapeHtml(tk('fin.budget.noneLeft', { formula: bForm }))
: escapeHtml(tk('fin.budget.noIncome'));
}
let detailHtml = '';
if (finDetailOpen) detailHtml = finDetailHtml(range, stats, budget, { isCurrent, daysElapsed });
el.innerHTML = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3 mb-3">
        <div>
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(stats.future ? tk('fin.stat.planned') : tk('fin.stat.spent'))}</div>
          <div class="font-head text-2xl" style="color:${total > 0 ? FIN_RED : 'inherit'}">${fmtEur(total)}</div>
          ${!stats.future && stats.plannedOut > 0 ? `<div class="text-xs mt-0.5 text-ink/50">${escapeHtml(tk('fin.stat.stillPlanned', { amount: fmtEur(stats.plannedOut) }))}</div>` : ''}
          ${stats.income > 0 ? `<div class="text-xs mt-0.5"><span style="color:${FIN_GREEN}">${escapeHtml(tk('fin.stat.incomePlus', { amount: fmtEur(stats.income) }))}</span> <span class="text-ink/45">· ${escapeHtml(tk('fin.stat.balance'))} <b style="color:${stats.balance >= 0 ? FIN_GREEN : FIN_RED}">${stats.balance >= 0 ? '+' : '−'} ${fmtEur(Math.abs(stats.balance))}</b></span></div>` : ''}
        </div>
        ${headRight}
      </div>
      <button type="button" id="finBarToggle" class="w-full text-left select-none" aria-expanded="${finDetailOpen}">
        ${barHtml}
        <div class="flex items-center justify-between gap-2 mt-2">
          <span class="text-xs text-ink/50 min-w-0">${infoLine}</span>
          <span class="shrink-0 text-xs text-pine">${escapeHtml(finDetailOpen ? tk('fin.stat.less') : tk('fin.stat.details'))}</span>
        </div>
      </button>
      ${detailHtml}
    </div>
  `;
document.getElementById('finBarToggle').addEventListener('click', () => { finDetailOpen = !finDetailOpen; renderFinance(); });
const setBtn = document.getElementById('finSetBudgetBtn');
if (setBtn) setBtn.addEventListener('click', () => openFinanceSettings(true));
el.querySelectorAll('.fin-cat-row').forEach(row => {
row.addEventListener('click', () => {
finCategoryFilter = finCategoryFilter === row.dataset.cat ? null : row.dataset.cat;
renderFinance();
if (finCategoryFilter) document.getElementById('finExpenseListCard').scrollIntoView({ behavior: 'smooth', block: 'start' });
});
});
}
function finDetailHtml(range, stats, budget, { isCurrent, daysElapsed }) {
const total = stats.total;
const count = stats.expenseCount;
const tiles = [];
const perDayBase = isCurrent ? daysElapsed : range.days;
tiles.push([escapeHtml(tk('fin.stat.avgPerDay')), perDayBase > 0 ? fmtEur(total / perDayBase) : '–', '']);
if (isCurrent && daysElapsed >= 2 && total > 0) {
const forecast = total / daysElapsed * range.days;
const note = budget ? (forecast > budget ? `<span style="color:${FIN_RED}">${escapeHtml(tk('fin.stat.overBudget'))}</span>` : `<span style="color:${FIN_GREEN}">${escapeHtml(tk('fin.stat.inBudget'))}</span>`) : escapeHtml(tk('fin.stat.untilEnd'));
tiles.push([escapeHtml(tk('fin.stat.forecast')), fmtEur0(forecast), note]);
} else {
const biggest = stats.entries.filter(e => !finIsIncome(e)).sort((a, b) => b.amount - a.amount)[0];
tiles.push([escapeHtml(tk('fin.stat.biggest')), biggest ? fmtEur(biggest.amount) : '–', biggest ? escapeHtml(finEntryTitle(biggest)) : '']);
}
const prev = finStats(finPeriodRange(finPeriod, finOffset - 1));
if (prev.total > 0) {
const diff = (total - prev.total) / prev.total * 100;
const up = diff > 0;
tiles.push([escapeHtml(finPeriod === 'week' ? tk('fin.stat.vsPrevWeek') : finPeriod === 'year' ? tk('fin.stat.vsPrevYear') : tk('fin.stat.vsPrevMonth')), `<span style="color:${up ? FIN_RED : FIN_GREEN}">${up ? '▲' : '▼'} ${Math.abs(Math.round(diff))} %</span>`, escapeHtml(tk('fin.stat.before', { amount: fmtEur0(prev.total) }))]);
} else {
tiles.push([escapeHtml(finPeriod === 'week' ? tk('fin.stat.prevWeek') : finPeriod === 'year' ? tk('fin.stat.prevYear') : tk('fin.stat.prevMonth')), '–', escapeHtml(tk('fin.stat.noData'))]);
}
tiles.push([escapeHtml(tk('fin.expenses')), String(count), count ? 'Ø ' + fmtEur(total / count) : '']);
if (stats.income > 0) {
tiles.push([escapeHtml(tk('fin.income')), `<span style="color:${FIN_GREEN}">+ ${fmtEur(stats.income)}</span>`, escapeHtml(tk('fin.entriesN', { n: stats.byIncomeCat.reduce((s, c) => s + c.count, 0) }))]);
tiles.push([escapeHtml(tk('fin.stat.balance')), `<span style="color:${stats.balance >= 0 ? FIN_GREEN : FIN_RED}">${stats.balance >= 0 ? '+' : '−'} ${fmtEur(Math.abs(stats.balance))}</span>`, escapeHtml(tk('fin.stat.balanceFormula'))]);
}
const tilesHtml = tiles.map(([k, v, s]) => `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-ink/40 truncate">${k}</div>
      <div class="text-base font-semibold leading-tight mt-0.5">${v}</div>
      ${s ? `<div class="text-[11px] text-ink/50 truncate">${s}</div>` : ''}
    </div>`).join('');
let catHtml = '';
if (stats.byCat.length) {
const stack = `<div class="flex h-2.5 rounded-full overflow-hidden mb-3 bg-ink/5">${stats.byCat.map(c => `<div style="width:${c.total / total * 100}%;background:${c.cat.color}"></div>`).join('')}</div>`;
const rows = stats.byCat.map(c => {
const share = Math.round(c.total / total * 100);
const catBudget = finBudgetFor(c.cat.budget, finPeriod);
let sub = '', mini = '';
if (catBudget) {
const rest = catBudget - c.total;
const redPct = Math.min(100, c.total / catBudget * 100);
mini = `<div class="flex h-1.5 rounded-full overflow-hidden mt-1.5 bg-ink/5"><div style="width:${redPct}%;background:${FIN_RED}"></div><div style="width:${100 - redPct}%;background:${FIN_GREEN}"></div></div>`;
sub = rest >= 0 ? escapeHtml(tk('fin.cat.leftOf', { amount: fmtEur(rest), budget: fmtEur0(catBudget) })) : `<span style="color:${FIN_RED}">${escapeHtml(tk('fin.cat.overOf', { amount: fmtEur(-rest), budget: fmtEur0(catBudget) }))}</span>`;
} else {
mini = `<div class="flex h-1.5 rounded-full overflow-hidden mt-1.5 bg-ink/5"><div style="width:${share}%;background:${c.cat.color}"></div></div>`;
sub = escapeHtml(tk('fin.entriesN', { n: c.count }));
}
const active = finCategoryFilter === c.cat.id;
return `
        <button type="button" class="fin-cat-row w-full text-left flex items-center gap-3 rounded-xl px-2 py-2 transition ${active ? 'bg-pine/10 ring-1 ring-pine/40' : 'hover:bg-ink/5'}" data-cat="${escapeHtml(c.cat.id)}">
          <span class="shrink-0 w-9 h-9 rounded-full grid place-items-center text-lg" style="background:${c.cat.color}22">${escapeHtml(c.cat.icon || '')}</span>
          <span class="flex-1 min-w-0">
            <span class="flex items-baseline justify-between gap-2">
              <span class="text-sm font-medium truncate">${escapeHtml(i18nT(c.cat.label))}</span>
              <span class="text-sm font-semibold shrink-0">${fmtEur(c.total)}</span>
            </span>
            ${mini}
            <span class="flex justify-between gap-2 text-[11px] text-ink/45 mt-1"><span class="truncate">${sub}</span><span class="shrink-0">${share} %</span></span>
          </span>
        </button>`;
}).join('');
catHtml = `<h4 class="text-xs uppercase tracking-wide text-ink/40 mt-5 mb-2">${escapeHtml(tk('fin.byCategory'))}</h4>${stack}<div class="flex flex-col gap-0.5">${rows}</div>`;
}
let incomeHtml = '';
if (stats.byIncomeCat.length) {
const rows = stats.byIncomeCat.map(c => {
const share = Math.round(c.total / stats.income * 100);
const active = finCategoryFilter === c.cat.id;
return `
        <button type="button" class="fin-cat-row w-full text-left flex items-center gap-3 rounded-xl px-2 py-2 transition ${active ? 'bg-pine/10 ring-1 ring-pine/40' : 'hover:bg-ink/5'}" data-cat="${escapeHtml(c.cat.id)}">
          <span class="shrink-0 w-9 h-9 rounded-full grid place-items-center text-lg" style="background:${c.cat.color}22">${escapeHtml(c.cat.icon || '')}</span>
          <span class="flex-1 min-w-0">
            <span class="flex items-baseline justify-between gap-2">
              <span class="text-sm font-medium truncate">${escapeHtml(i18nT(c.cat.label))}</span>
              <span class="text-sm font-semibold shrink-0" style="color:${FIN_GREEN}">+ ${fmtEur(c.total)}</span>
            </span>
            <div class="flex h-1.5 rounded-full overflow-hidden mt-1.5 bg-ink/5"><div style="width:${share}%;background:${FIN_GREEN}"></div></div>
            <span class="flex justify-between gap-2 text-[11px] text-ink/45 mt-1"><span class="truncate">${escapeHtml(tk('fin.entriesN', { n: c.count }))}</span><span class="shrink-0">${share} %</span></span>
          </span>
        </button>`;
}).join('');
incomeHtml = `<h4 class="text-xs uppercase tracking-wide text-ink/40 mt-5 mb-2">${escapeHtml(tk('fin.income'))}</h4><div class="flex flex-col gap-0.5">${rows}</div>`;
}
let memberHtml = '';
if (stats.byMember.length) {
memberHtml = `<h4 class="text-xs uppercase tracking-wide text-ink/40 mt-5 mb-2">${escapeHtml(tk('fin.paidBy'))}</h4><div class="flex flex-wrap gap-2">${stats.byMember.map(b => `
      <span class="inline-flex items-center gap-2 pl-1 pr-3 py-1 rounded-full bg-ink/5 text-xs">
        <span class="w-6 h-6 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(b.member)}">${memberAvatarInnerHTML(b.member)}</span>
        <span>${escapeHtml(memberLabel(b.member))}</span><b>${fmtEur(b.total)}</b>
      </span>`).join('')}</div>`;
}
return `
    <div class="mt-4 pt-4 border-t border-ink/10 fade-in">
      <div class="grid grid-cols-2 ${tiles.length > 4 ? 'sm:grid-cols-3' : 'sm:grid-cols-4'} gap-2">${tilesHtml}</div>
      ${catHtml || (incomeHtml ? '' : '<p class="text-sm text-ink/40 italic mt-4">' + escapeHtml(tk('fin.noExpensesInPeriod')) + '</p>')}
      ${incomeHtml}
      ${memberHtml}
    </div>`;
}
function renderFinanceTrend() {
const el = document.getElementById('finTrendCard');
const n = finPeriod === 'week' ? 8 : finPeriod === 'year' ? 5 : 12;
let endOff = Math.min(0, finOffset + Math.floor((n - 1) / 3));
if (endOff < finOffset) endOff = finOffset;
const cols = [];
for (let off = endOff - n + 1; off <= endOff; off++) {
const range = finPeriodRange(finPeriod, off);
const stats = finStats(range);
const budget = finBudgetInfo(finPeriod, range).budget;
cols.push({ off, range, total: stats.total, budget });
}
const maxVal = Math.max(1, ...cols.map(c => Math.max(c.total, c.budget || 0)));
const todayIsoT = finTodayIso();
cols.forEach(c => { c.future = c.range.startIso > todayIsoT; });
const withData = cols.filter(c => c.total > 0 && !c.future);
const avg = withData.length ? withData.reduce((s, c) => s + c.total, 0) / withData.length : 0;
const H = 128;
const bars = cols.map(c => {
const redH = c.total / maxVal * H;
const greenH = (c.budget && c.total < c.budget) ? (c.budget - c.total) / maxVal * H : 0;
const overLine = (c.budget && c.total > c.budget) ? `<span class="fin-trend-budgetline" style="bottom:${c.budget / maxVal * H}px"></span>` : '';

const selected = c.off === finOffset;
let label = c.range.short;

if (finPeriod === 'month') label += `<span class="block text-[9px] leading-tight text-ink/35">${(c.range.start.getMonth() === 0 || c.off === endOff - n + 1) ? c.range.start.getFullYear() : '&nbsp;'}</span>`;
return `
      <button type="button" class="fin-trend-col flex-1 min-w-0 flex flex-col items-center gap-1 select-none${c.future ? ' fin-trend-future' : ''}" data-off="${c.off}" title="${escapeHtml(c.range.label + ': ' + fmtEur(c.total) + (c.future ? ' (' + tk('fin.plannedLower') + ')' : ''))}">
        <span class="text-[10px] ${selected ? 'font-semibold text-ink' : 'text-ink/45'} whitespace-nowrap leading-none h-3" style="display:block;height:12px">${selected && c.total > 0 ? curPlain0(c.total) : ''}</span>
        <span class="fin-trend-track ${selected ? 'selected' : ''}" style="height:${H}px">
          <span class="fin-trend-stack">
            <span style="height:${greenH}px;background:${FIN_GREEN};opacity:${selected ? 1 : 0.55}"></span>
            <span style="height:${redH}px;background:${FIN_RED};opacity:${selected ? 1 : 0.7}"></span>
          </span>
          ${overLine}
        </span>
        <span class="text-[10px] leading-tight text-center ${selected ? 'font-semibold text-pine' : 'text-ink/45'}">${label}</span>
      </button>`;
}).join('');
el.innerHTML = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-baseline justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('fin.trend.title'))}</h3>
        <span class="text-xs text-ink/45">${avg ? escapeHtml(finPeriod === 'week' ? tk('fin.trend.avgWeek', { amount: fmtEur0(avg) }) : finPeriod === 'year' ? tk('fin.trend.avgYear', { amount: fmtEur0(avg) }) : tk('fin.trend.avgMonth', { amount: fmtEur0(avg) })) : ''}</span>
      </div>
      <div class="flex items-start gap-1 sm:gap-2">${bars}</div>
      <div class="flex items-center gap-4 mt-3 text-[11px] text-ink/50">
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:${FIN_RED}"></span>${escapeHtml(tk('fin.expenses'))}</span>
        ${cols.some(c => c.budget) ? `<span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:${FIN_GREEN}"></span>${escapeHtml(tk('fin.trend.rest'))}</span>` : ''}
      </div>
    </div>`;
el.querySelectorAll('.fin-trend-col').forEach(btn => btn.addEventListener('click', () => {
finOffset = Number(btn.dataset.off);
renderFinance();
}));
}
function finEntryTitle(e) {
return finLegacyTitle(e.title) || e.store || finCategory(e.category).label;
}

const FIN_LEGACY_TITLES = { 'Kauf (Import)': 'depot.purchaseImport', 'Verkauf (Import)': 'depot.saleImport', 'Kauf': 'depot.purchase', 'Verkauf': 'depot.sale' };
function finLegacyTitle(t) {
const k = t && FIN_LEGACY_TITLES[String(t).trim()];
return k ? tk(k) : (t || '');
}
function finDayLabel(iso) {
const today = finTodayIso();
const y = new Date(); y.setDate(y.getDate() - 1);
if (iso === today) return tk('common.today');
if (iso === isoDate(y)) return tk('fin.yesterday');
const d = new Date(iso + 'T00:00:00');
return d.toLocaleDateString(PINN_I18N.language.locale, { weekday: 'short', day: 'numeric', month: 'long' });
}
function renderFinanceList(range, stats) {
const el = document.getElementById('finExpenseListCard');
let entries = stats.future ? stats.entries.slice() : stats.entries.concat(stats.planned);
const filterCat = finCategoryFilter ? finCategory(finCategoryFilter) : null;
if (filterCat) entries = entries.filter(e => finCategory(e.category).id === filterCat.id);
entries.sort((a, b) => (a.date === b.date ? String(b.created || '').localeCompare(String(a.created || '')) : (a.date < b.date ? 1 : -1)));
const pendingCount = finQueueRead().length;
const groups = [];
entries.forEach(e => {
let g = groups[groups.length - 1];
if (!g || g.date !== e.date) { g = { date: e.date, items: [], out: 0, in: 0 }; groups.push(g); }
g.items.push(e);
const amt = Number(e.amount) || 0;
if (amt < 0) g.in += -amt; else g.out += amt;
});
const listHtml = groups.map(g => `
    <div class="mt-3 first:mt-0">
      <div class="flex items-baseline justify-between text-[11px] uppercase tracking-wide text-ink/40 px-1 mb-1">
        <span>${escapeHtml(finDayLabel(g.date))}</span><span>${g.out > 0 ? fmtEur(g.out) : ''}${g.out > 0 && g.in > 0 ? ' · ' : ''}${g.in > 0 ? `<span style="color:${FIN_GREEN}">+ ${fmtEur(g.in)}</span>` : ''}</span>
      </div>
      ${g.items.map(e => {
        const cat = finCategory(e.category);
        const member = e.paidBy ? fundPartById(e.paidBy) : null;
        const subParts = [];
        if (e.title && e.store) subParts.push(escapeHtml(e.store));
        subParts.push(escapeHtml(i18nT(cat.label)));
        if (e.items && e.items.length) subParts.push(tk('fin.itemsN', { n: e.items.length }));
        const linkLabel = finLinkLabel(e.link);
        if (linkLabel) subParts.push(escapeHtml(linkLabel));
        if (member) subParts.push(escapeHtml(memberLabel(member)));
        const kSplit = fundSplitLabel(e);
        if (kSplit) subParts.push(kSplit);
        if (e.planned) subParts.unshift(('<span class="fin-plan-chip">' + tk('fin.plannedLower') + '</span>'));
        return `
          <button type="button" class="fin-entry w-full flex items-center gap-3 px-1 py-2 rounded-xl hover:bg-ink/5 transition text-left${e.planned ? ' fin-planned' : ''}" data-id="${escapeHtml(e.id)}" data-rec="${escapeHtml(e.recurringId || '')}">
            <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-lg" style="background:${cat.color}22">${escapeHtml(cat.icon || '')}</span>
            <span class="flex-1 min-w-0">
              <span class="block text-sm font-medium truncate">${e.recurringId ? (e.contract && vtContract(e.contract) ? '📄 ' : '🔁 ') : ''}${escapeHtml(finEntryTitle(e))}${!e.recurringId && finDocsFor('expense:' + e.id).length ? ' <span class="text-xs text-ink/45" title="' + escapeHtml(tk('fin.hasReceipt')) + '">📎</span>' : ''}</span>
              <span class="block text-xs text-ink/45 truncate">${subParts.join(' · ')}</span>
            </span>
            <span class="shrink-0 text-sm font-semibold"${finIsIncome(e) ? ` style="color:${FIN_GREEN}"` : ''}>${e.pending ? '<span title="' + escapeHtml(tk('fin.notSynced')) + '">⏳</span> ' : ''}${finIsIncome(e) ? '+ ' + fmtEur(-e.amount) : fmtEur(e.amount)}</span>
          </button>`;
      }).join('')}
    </div>`).join('');
el.innerHTML = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('fin.entries'))} <span class="text-xs text-ink/40 font-sans">${entries.length || ''}</span></h3>
        ${filterCat ? `<button type="button" id="finClearFilterBtn" class="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs bg-pine/10 text-pine">${escapeHtml(filterCat.icon + ' ' + i18nT(filterCat.label))} <span class="text-sm leading-none">×</span></button>` : ''}
      </div>
      ${pendingCount ? `<p class="text-xs text-mustard mb-2">⏳ ${escapeHtml(tk('fin.pendingN', { n: pendingCount }))}</p>` : ''}
      ${entries.length ? listHtml : `<p class="text-sm text-ink/40 italic">${escapeHtml(filterCat ? tk('fin.noEntriesInCat') : tk('fin.noEntriesInPeriod'))}</p>`}
    </div>`;
const clearBtn = document.getElementById('finClearFilterBtn');
if (clearBtn) clearBtn.addEventListener('click', () => { finCategoryFilter = null; renderFinance(); });
el.querySelectorAll('.fin-entry').forEach(btn => btn.addEventListener('click', () => {
if (btn.dataset.rec) {
const r = finance.recurring.find(x => x.id === btn.dataset.rec);
if (r) openExpenseModal({ recurring: r });
return;
}
const e = expenses.find(x => x.id === btn.dataset.id);
if (e) openExpenseModal({ expense: e });
}));
}
 

const finPickerHandlers = {};
function renderFinCategoryPicker(containerId, selectedId, onSelect) {
finPickerHandlers[containerId] = onSelect;
const wrap = document.getElementById(containerId);
const cats = finActiveCategories().slice();
const selected = finCategory(selectedId);
if (selected && !cats.some(c => c.id === selected.id)) cats.push(selected);
wrap.innerHTML = cats.map(c => `
    <button type="button" class="fin-cat-chip flex flex-col items-center gap-0.5 rounded-xl border border-ink/10 px-1 py-2 text-center transition ${c.id === selectedId ? 'active' : ''}" data-cat="${escapeHtml(c.id)}" style="--cat:${c.color}">
      <span class="text-xl leading-none">${escapeHtml(c.icon || '')}</span>
      <span class="text-[10px] leading-tight text-ink/70 w-full truncate">${escapeHtml(i18nT(c.label))}</span>
    </button>`).join('') + `
    <button type="button" class="fin-cat-chip fin-cat-add flex flex-col items-center gap-0.5 rounded-xl border border-ink/25 px-1 py-2 text-center text-ink/50 hover:text-pine hover:border-pine transition" data-action="add">
      <span class="text-xl leading-none">＋</span>
      <span class="text-[10px] leading-tight w-full truncate">${escapeHtml(tk('fin.cat.own'))}</span>
    </button>`;
wrap.querySelectorAll('.fin-cat-chip[data-cat]').forEach(btn => btn.addEventListener('click', () => {
wrap.querySelectorAll('.fin-cat-chip[data-cat]').forEach(b => b.classList.toggle('active', b === btn));
finHideNewCategoryForm(containerId);
onSelect(btn.dataset.cat);
}));
wrap.querySelector('[data-action="add"]').addEventListener('click', () => finShowNewCategoryForm(containerId));
finHideNewCategoryForm(containerId);
}
function finNewCategoryFormEl(containerId) {
const wrap = document.getElementById(containerId);
let form = document.getElementById(containerId + 'NewCat');
if (!form) {
form = document.createElement('div');
form.id = containerId + 'NewCat';
form.className = 'hidden -mt-2 mb-4 rounded-xl border border-ink/15 p-2.5';
form.innerHTML = `
      <div class="text-[11px] uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('fin.cat.ownTitle'))}</div>
      <div class="flex items-center gap-2">
        ${sympInput('🏷️', tk('fin.cat.symbol'))}
        <input type="text" data-field="label" maxlength="40" placeholder="${escapeHtml(tk('fin.cat.namePh'))}" autocomplete="off" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('fin.cat.nameLabel'))}" />
      </div>
      <p data-field="error" class="hidden text-xs text-red-500 mt-1.5"></p>
      <div class="flex items-center justify-end gap-2 mt-2">
        <button type="button" data-action="cancel" class="px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:bg-ink/5 transition">${escapeHtml(tk('common.cancel'))}</button>
        <button type="button" data-action="create" class="px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90 transition">${escapeHtml(tk('common.create'))}</button>
      </div>`;
wrap.insertAdjacentElement('afterend', form);
form.querySelector('[data-action="cancel"]').addEventListener('click', () => finHideNewCategoryForm(containerId));
form.querySelector('[data-action="create"]').addEventListener('click', () => finCreateCategoryFromForm(containerId));
form.querySelector('[data-field="label"]').addEventListener('keydown', (e) => {
if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); e.stopPropagation(); finCreateCategoryFromForm(containerId); }
});
}
return form;
}
function finShowNewCategoryForm(containerId) {
const form = finNewCategoryFormEl(containerId);
sympSet(form.querySelector('[data-field="icon"]'), '🏷️');
form.querySelector('[data-field="label"]').value = '';
form.querySelector('[data-field="error"]').classList.add('hidden');
form.classList.remove('hidden');
const inp = form.querySelector('[data-field="label"]');
setTimeout(() => { inp.focus(); form.scrollIntoView({ behavior: 'smooth', block: 'center' }); }, 30);
}
function finHideNewCategoryForm(containerId) {
const form = document.getElementById(containerId + 'NewCat');
if (form) form.classList.add('hidden');
}
function finCreateCategoryFromForm(containerId) {
const form = finNewCategoryFormEl(containerId);
const label = form.querySelector('[data-field="label"]').value.replace(/\s+/g, ' ').trim().slice(0, 40);
const icon = form.querySelector('[data-field="icon"]').value.trim() || '🏷️';
const errEl = form.querySelector('[data-field="error"]');
if (!label) { errEl.textContent = tk('common.needName'); errEl.classList.remove('hidden'); return; }

let cat = finance.categories.find(c => String(c.label || '').toLowerCase() === label.toLowerCase());
if (cat) {
if (cat.active === false) finance.categories = finance.categories.map(c => c.id === cat.id ? { ...c, active: true } : c);
} else {
cat = { id: 'k' + newRecordId().slice(0, 10), label, icon, color: FIN_CUSTOM_PALETTE[finance.categories.length % FIN_CUSTOM_PALETTE.length], active: true, budget: null };
const idx = finance.categories.findIndex(c => c.id === 'other');
const cats = finance.categories.slice();
if (idx >= 0) cats.splice(idx, 0, cat); else cats.push(cat);
finance.categories = cats;
}
persistState();

if (finSettingsDraft) {
const d = finSettingsDraft.find(c => c.id === cat.id);
if (d) d.active = true;
else {
const idx = finSettingsDraft.findIndex(c => c.id === 'other');
if (idx >= 0) finSettingsDraft.splice(idx, 0, { ...cat }); else finSettingsDraft.push({ ...cat });
}
renderFinCategoryEditor();
}
const onSelect = finPickerHandlers[containerId];
renderFinCategoryPicker(containerId, cat.id, onSelect);
if (onSelect) onSelect(cat.id, true);
finShowToast(tk('fin.cat.created', { name: i18nT(cat.label) }));
}

function fillFinPaidBySelect(selectId, value, fund) {
const sel = document.getElementById(selectId);
const guests = fund ? fundGuests(fund) : [];
const old = (value && fundIsGuestId(value) && !guests.some(g => g.id === value)) ? fundGuestById(value) : null;
const gOpts = guests.map(g => `<option value="${escapeHtml(g.id)}">${escapeHtml(g.name)}</option>`).join('')
+ (old ? `<option value="${escapeHtml(old.id)}">${escapeHtml(old.name)}${old.removed ? ' (' + escapeHtml(tk('fin.removedLower')) + ')' : ''}</option>` : '');
sel.innerHTML = '<option value="">–</option>' + members.map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('')
+ (gOpts ? `<optgroup label="${escapeHtml(tk('fin.guests'))}">${gOpts}</optgroup>` : '');
sel.value = (value && (memberById(value) || guests.some(g => g.id === value) || old)) ? value : '';
sel.closest('.fin-paidby-wrap').classList.toggle('hidden', !members.length && !gOpts);
}
function finAutoFocusAmount(input) {

if (!isMobile()) setTimeout(() => input.focus(), 50);
}


let finScopeResolve = null;
let finScopeCtx = null;

function finScopeNeeded(r, newAmount, newStart, newInterval = null) {
if (!r) return null;
const todayIso = finTodayIso();
if (newStart > todayIso) return null; 
const oldAmount = finRecurringAmountFor(r, todayIso);
if (Math.abs(oldAmount - newAmount) < 0.005) return null;
const probe = { ...r, start: newStart, day: Number(newStart.slice(8, 10)), interval: newInterval || finRecInterval(r) };
const past = finRecDates(probe, newStart, finIsoAddDays(todayIso, -1));
if (!past.length) return null;
return { past, oldAmount };
}
function finScopeAmountText(amount, saving) {
const a = Number(amount) || 0;
if (saving) return a < 0 ? tk('fin.scope.amountWithdrawal', { amount: fmtEur(-a) }) : tk('fin.scope.amountDeposit', { amount: fmtEur(a) });
return a < 0 ? tk('fin.scope.amountIncome', { amount: fmtEur(-a) }) : tk('fin.scope.amountExpense', { amount: fmtEur(a) });
}

function finAskChangeScope({ past, oldAmount, newAmount, start, saving = false, title = '' }) {
return new Promise(resolve => {
if (finScopeResolve) finScopeResolve(null);
finScopeResolve = resolve;
finScopeCtx = { past, start };
const todayIso = finTodayIso();
const fmtD = iso => new Date(iso + 'T00:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long', year: 'numeric' });
const signFlip = (oldAmount < 0) !== (newAmount < 0);
document.getElementById('finScopeTitle').textContent = title ? tk('fin.scope.titleNamed', { name: title }) : tk('fin.scope.title');
document.getElementById('finScopeInfo').textContent =
tk('fin.scope.info', { old: finScopeAmountText(oldAmount, saving), new: finScopeAmountText(newAmount, saving), date: fmtD(past[0]), n: past.length });
document.getElementById('finScopeFutureSub').textContent = tk('fin.scope.futureSub', { date: fmtD(todayIso) });
document.getElementById('finScopeAllSub').textContent = tk('fin.scope.allSub', { n: past.length, date: fmtD(past[0]) });
const dateInp = document.getElementById('finScopeDate');
dateInp.min = start;
dateInp.max = todayIso;
const monthStart = finPeriodRange('month', 0).startIso;
dateInp.value = monthStart > start ? monthStart : start;
const hint = document.getElementById('finScopeHint');
if (signFlip) {
hint.textContent = saving
? tk('fin.scope.flipSaving')
: tk('fin.scope.flip');
hint.style.color = FIN_GREEN;
hint.classList.remove('hidden');
} else {
hint.classList.add('hidden');
}
finScopeSelect(signFlip ? 'all' : 'future');
document.getElementById('finScopeModal').classList.remove('hidden');
});
}
function finScopeSelect(value) {
document.querySelectorAll('#finScopeModal input[name="finScope"]').forEach(inp => {
inp.checked = inp.value === value;
inp.closest('.fin-scope-opt').classList.toggle('active', inp.checked);
});
updateFinScopeDateSub();
}
function finScopeValue() {
const sel = document.querySelector('#finScopeModal input[name="finScope"]:checked');
return sel ? sel.value : 'future';
}
function updateFinScopeDateSub() {
const el = document.getElementById('finScopeDateSub');
const v = document.getElementById('finScopeDate').value;
if (!finScopeCtx || !/^\d{4}-\d{2}-\d{2}$/.test(v)) { el.textContent = ''; return; }
const n = finScopeCtx.past.filter(d => d >= v).length;
el.textContent = n ? tk('fin.scope.affectsN', { n }) : tk('fin.scope.affectsNone');
}
function finScopeFinish(result) {
document.getElementById('finScopeModal').classList.add('hidden');
const res = finScopeResolve;
finScopeResolve = null;
finScopeCtx = null;
if (res) res(result);
}
function confirmFinScope() {
const v = finScopeValue();
if (v === 'all') return finScopeFinish({ from: finScopeCtx ? finScopeCtx.start : null });
if (v === 'date') {
let d = document.getElementById('finScopeDate').value;
if (!/^\d{4}-\d{2}-\d{2}$/.test(d)) { document.getElementById('finScopeDate').focus(); return; }
const todayIso = finTodayIso();
if (finScopeCtx && d < finScopeCtx.start) d = finScopeCtx.start;
if (d > todayIso) d = todayIso;
return finScopeFinish({ from: d });
}
finScopeFinish({ from: null });
}

function finEndRecurring(id) {
const r = finance.recurring.find(x => x.id === id);
if (!r) return false;
const past = finRecDates(r, finRecStart(r) || '1970-01-01', finTodayIso());
if (!past.length) {
finance.recurring = finance.recurring.filter(x => x.id !== id);
return false;
}
finance.recurring = finance.recurring.map(x => x.id === id ? { ...x, until: past[past.length - 1] } : x);
return true;
}
let expenseSaving = false;
async function saveExpenseFromModal() {
if (expenseSaving) return;
const errEl = document.getElementById('expenseModalError');
const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
const amount = parseEuro(document.getElementById('expenseAmountInput').value);
if (!isFinite(amount) || amount === 0) return showErr(tk('fin.err.needAmount'));
if (Math.abs(amount) > 1000000) return showErr(tk('fin.err.tooBig'));
const isIncome = amount < 0;
const date = document.getElementById('expenseDateInput').value;
if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) return showErr(tk('fin.err.needDate'));
const title = document.getElementById('expenseTitleInput').value.trim();
const note = document.getElementById('expenseNoteInput').value.trim();
const paidBy = document.getElementById('expensePaidBySelect').value;
const category = expenseModalCategory;
const link = finLinkParse(expenseModalLink) ? expenseModalLink : '';
const interval = document.getElementById('expenseRepeatSelect').value || (editingRecurringId ? 'monthly' : '');
const convertToRecurring = !!editingExpenseId && !!interval && !editingRecurringId;
const isRec = !!editingRecurringId || (!!interval && !editingExpenseId);
if (isRec) {
let applyFrom = null;
const recId = editingRecurringId;
const scope = recId ? finScopeNeeded(finance.recurring.find(x => x.id === recId), amount, date, interval) : null;
if (scope) {
expenseSaving = true;
let answer = null;
try {
answer = await finAskChangeScope({ ...scope, newAmount: amount, start: date, saving: category === FIN_SAVINGS_CATEGORY, title });
} finally {
expenseSaving = false;
}
if (!answer) return; 
applyFrom = answer.from;
}
finUpsertRecurring(recId, { title, amount, category, paidBy, note, link, interval, start: date, split: fundSplitValue('expense') }, applyFrom);
persistState();
closeExpenseModal();
renderFinance();
renderFinRecurringEditor();
const savedText = category === FIN_SAVINGS_CATEGORY ? (isIncome ? tk('fin.saved.recWithdrawal') : tk('fin.saved.savingsPlan')) : (isIncome ? tk('fin.saved.recIncome') : tk('fin.saved.recExpense'));
finShowToast(applyFrom ? tk('fin.saved.retroactive', { text: savedText, date: new Date(applyFrom + 'T00:00:00').toLocaleDateString(sysLocale()) }) : tk('fin.saved.sentence', { text: savedText }));
if (kidPageMemberId) renderKidPage();
return;
}
const existing = editingExpenseId ? expenses.find(x => x.id === editingExpenseId) : null;
const data = {
id: editingExpenseId || newRecordId(),
amount, date, category, title, note, paidBy, link,
split: fundSplitValue('expense'),
...(existing && existing.fund ? { fund: existing.fund } : {}),
store: document.getElementById('expenseStoreInput').value.trim(),
listId: expenseModalExtra.listId || '',
items: expenseModalExtra.items || [],
createdBy: existing ? (existing.createdBy || '') : ((currentUser() && currentUser().id) || ''),
created: existing ? (existing.created || '') : new Date().toISOString(),
};
const pendingDocs = expenseDocPending.slice();
finQueueSave(data);


let seriesStart = '';
if (convertToRecurring) {
seriesStart = finExpenseSeriesStart(date, interval);
if (seriesStart) {
finUpsertRecurring(null, { title: title || data.store || '', amount, category, paidBy, note, link, interval, start: seriesStart, split: data.split });
persistState();
}
}
closeExpenseModal();
if (pendingDocs.length) finUploadMany(pendingDocs, 'expense:' + data.id, 'receipt');
finJumpToDate(date);
renderFinance();
if (seriesStart) {
renderFinRecurringEditor();
finShowToast(tk('fin.saved.repeatSet', { date: finDayLabel(seriesStart) }));
return;
}
if (category === FIN_SAVINGS_CATEGORY) finShowToast(isIncome ? tk('fin.saved.withdrawn', { amount: fmtEur(-amount) }) : tk('fin.saved.deposited', { amount: fmtEur(amount) }));
else if (existing) finShowToast(isIncome ? tk('fin.saved.income') : tk('fin.saved.expense'));
else if (isIncome) finShowToast(tk('fin.saved.incomeUnder', { amount: fmtEur(-amount), cat: i18nT(finCategory(category).label) }));
else finShowToast(tk('fin.saved.expenseUnder', { amount: fmtEur(amount), cat: i18nT(finCategory(category).label) }) + finBudgetToastSuffix(date));
}
function deleteFromExpenseModal() {
if (editingRecurringId) {
const rec = finance.recurring.find(r => r.id === editingRecurringId);
undoBegin(rec && (rec.title || i18nT(finCategory(rec.category).label)));
finance.recurring = finance.recurring.filter(r => r.id !== editingRecurringId);
persistState();
closeExpenseModal();
renderFinance();
renderFinRecurringEditor();
return;
}
if (!editingExpenseId) return;
const cur = expenses.find(x => x.id === editingExpenseId);
undoBegin(cur && (cur.title || cur.store || i18nT(finCategory(cur.category).label)));
const deletedId = editingExpenseId;
finQueueDelete(deletedId);
closeExpenseModal();
renderFinance();
finDeleteDocsFor('expense:' + deletedId); 
}
function endRecurringFromModal() {
const r = finance.recurring.find(x => x.id === editingRecurringId);
if (!r) return;
const past = finRecDates(r, finRecStart(r) || '1970-01-01', finTodayIso());
if (!past.length && !confirm(tk('fin.confirm.endNeverBooked'))) return;
finEndRecurring(r.id);
persistState();
closeExpenseModal();
renderFinance();
renderFinRecurringEditor();
finShowToast(tk('fin.saved.recEnded'));
}

function finJumpToDate(iso) {
const range = finPeriodRange(finPeriod, finOffset);
if (iso >= range.startIso && iso <= range.endIso) return;
for (let off = 0; off >= -600; off--) {
const r = finPeriodRange(finPeriod, off);
if (iso >= r.startIso && iso <= r.endIso) { finOffset = off; return; }
if (iso > r.endIso) break;
}
for (let off = 1; off <= 60; off++) {
const r = finPeriodRange(finPeriod, off);
if (iso >= r.startIso && iso <= r.endIso) { finOffset = off; return; }
}
}
function finBudgetToastSuffix(iso) {
const { range, budget } = finCurrentMonthBudget();
if (!budget) return '';
const today = finTodayIso();
if (iso < range.startIso || iso > range.endIso || iso > today) return '';
const rest = budget - finStats(range).total;
return ' ' + (rest >= 0 ? tk('fin.toast.budgetLeft', { amount: fmtEur(rest) }) : tk('fin.toast.budgetOver', { amount: fmtEur(-rest) }));
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('finance');

;
/* js/funds.js */




const LS_FUNDS = 'pinn.funds';
const LS_FUNDS_PENDING = 'pinn.funds.pending';
const FIN_SETTLE_CATEGORY = 'settlement';
const FUND_ICONS = ['🏠', '👤', '👥', '🍕', '🏖️', '💑', '🎓', '🚗', '🐾', '🎉', '🛒', '💶', '🏡', '⚽', '🎸', '✈️'];
let funds = []; 


const FUND_FORMER_KINDS = { haushalt: 'household', privat: 'private', gemeinsam: 'shared', familie: 'family' };


function fundModel(k) {
if (!k || typeof k !== 'object') return k;
const out = { ...k };
if (out.kind === undefined && out.art !== undefined) out.kind = out.art;
delete out.art;
if (FUND_FORMER_KINDS[out.kind]) out.kind = FUND_FORMER_KINDS[out.kind];
return PINN_API_KEYS.formerGetters(out);
}
let fundsServer = null; 
let activeFundId = '';
let fundWorkingJson = '';
let fundsLoading = null;
let fundsLoadedAt = 0;
let fundsFlushing = false;
let fundsFlushTimer = null;
let fundsRetryTimer = null;
let fundsPendingMemory = null;
let fundsSeq = Date.now();
let fundPendingOpen = '';
let fundsLastError = '';
const fundSplitState = { expense: [], checkout: [] };
const fundSplitFund = { expense: '', checkout: '' };
let checkoutFundId = '';
function fundsUserTag() {
const u = currentUser();
return u ? (u.id + '|' + (u.family || '')) : '';
}
function fundsCacheRead() {
try {
const c = JSON.parse(localStorage.getItem(LS_FUNDS) || 'null');
if (c && c.user === fundsUserTag() && Array.isArray(c.list)) return c;
} catch (e) {   }
return null;
}
function fundsCacheWrite() {
try { localStorage.setItem(LS_FUNDS, JSON.stringify({ user: fundsUserTag(), list: funds, active: activeFundId })); } catch (e) {   }
}
function fundsPendingRead() {
let p = fundsPendingMemory;
try { const raw = localStorage.getItem(LS_FUNDS_PENDING); if (raw) p = JSON.parse(raw); } catch (e) { p = fundsPendingMemory; }
if (!p || p.user !== fundsUserTag() || !p.items || typeof p.items !== 'object') return {};
return p.items;
}
function fundsPendingWrite(items) {
const p = { user: fundsUserTag(), items: items || {} };
fundsPendingMemory = p;
try { localStorage.setItem(LS_FUNDS_PENDING, JSON.stringify(p)); } catch (e) {   }
}
function fundById(id) { return id ? (funds.find(k => k.id === id) || null) : null; }
function activeFund() { return fundById(activeFundId); }
function fundHousehold() { return funds.find(k => k.kind === 'household') || null; }
function fundHouseholdId() { const h = fundHousehold(); return h ? h.id : ''; }
function fundOwn() { const u = currentUser(); return u ? (funds.find(k => k.kind === 'private' && k.owner === u.id) || null) : null; }


function fundIsReal(k) { return !!k && k.kind !== 'family'; }
function fundsReal() { return funds.filter(fundIsReal); }
function fundsRealSorted() { return fundsSorted().filter(fundIsReal); }
function fundFamily() { return funds.find(k => k.kind === 'family') || null; }
function fundDefault() { return fundsRealSorted()[0] || null; }
function fundDefaultId() {
const s = fundDefault(); if (s) return s.id;
const f = fundFamily(); if (f) return f.id;
return funds[0] ? funds[0].id : '';
}

function finIsFundTab() { return currentView === 'finance' && (finTab === 'expenses' || finTab === 'savings'); }
function fundsActiveMode() { return fundsServer === true && !isCurrentUserGuest(); }
function fundPeople() { return familyProfiles.filter(p => p && p.role !== 'guest' && p.role !== 'main_admin'); }
function fundUserIds(k) {
if (!k) return [];
return k.all ? fundPeople().map(p => p.id) : (Array.isArray(k.members) ? k.members : []);
}


function fundMemberIds(k) {
if (!k) return [];
let out = [];
fundUserIds(k).forEach(uid => {
const p = familyProfiles.find(x => x.id === uid);
if (p && p.member && memberById(p.member) && !out.includes(p.member)) out.push(p.member);
});
if (!out.length && k.all) out = members.map(m => m.id);
fundGuests(k).forEach(g => { if (!out.includes(g.id)) out.push(g.id); });
return out;
}


const FUND_GUEST_COLORS = ['#8A8F98', '#C0846A', '#6A8FB0', '#9B7FB8', '#7FA37A', '#C7A55A', '#B87A8F', '#5F9EA0'];
function fundIsGuestId(id) { return /^gast-[a-z0-9]{6,20}$/.test(String(id || '')); }
function fundGuests(k, withRemoved) {
const list = k && Array.isArray(k.guests) ? k.guests.filter(g => g && fundIsGuestId(g.id)) : [];
return withRemoved ? list : list.filter(g => !g.removed);
}
function fundGuestById(id) {
if (!fundIsGuestId(id)) return null;
for (const k of funds) {
const g = (Array.isArray(k.guests) ? k.guests : []).find(x => x && x.id === id);
if (g) return { id: g.id, name: g.name || tk('dashboard.guest'), color: g.color || FUND_GUEST_COLORS[0], guest: true, removed: !!g.removed };
}
return null;
}

function fundPartById(id) { return (id && memberById(id)) || fundGuestById(id); }
function fundNewGuestId() {
const abc = 'abcdefghijklmnopqrstuvwxyz0123456789';
let s = '';
for (let i = 0; i < 10; i++) s += abc.charAt(Math.floor(Math.random() * abc.length));
return 'gast-' + s;
}
function fundGuestAvatar(g, size = 26) {
const m = { name: g.name || '?', color: g.color || FUND_GUEST_COLORS[0] };
return `<span style="width:${size}px;height:${size}px;border-color:${memberBorderColor(m)}" class="inline-block rounded-full overflow-hidden border-2 shrink-0">${memberAvatarInnerHTML(m)}</span>`;
}

function fundGuestUsed(fundId, gid) {
if (!fundId || !gid) return false;
const k = fundById(fundId);
const h = fundHouseholdId();
const hit = e => e && (e.paidBy === gid || (Array.isArray(e.split) && e.split.includes(gid)));
const lists = [finServerList || []];
if (fundId === activeFundId) lists.push(expenses || []);
if (lists.some(l => l.some(e => (e.fund || h) === fundId && hit(e)))) return true;
const d = k ? fundWorkingData(k) : null;
return !!(d && Array.isArray(d.recurring) && d.recurring.some(hit));
}
function fundIsShared(k) { return !!(k && k.split && fundMemberIds(k).length > 1); }
function fundProfileName(uid) {
const p = familyProfiles.find(x => x.id === uid);
if (!p) return 'jemand';
const m = p.member ? memberById(p.member) : null;
return m ? memberLabel(m) : (p.username || 'jemand');
}
function fundProfileAvatar(uid, size = 22) {
const p = familyProfiles.find(x => x.id === uid);
const m = p && p.member ? memberById(p.member) : null;
const inner = m ? memberAvatarInnerHTML(m) : `<span class="flex items-center justify-center w-full h-full text-white text-[10px] font-semibold" style="background:#9A9A92">${escapeHtml(((p && p.username) || '?').charAt(0).toUpperCase())}</span>`;
return `<span style="width:${size}px;height:${size}px;border-color:${m ? memberBorderColor(m) : 'transparent'}" class="inline-block rounded-full overflow-hidden border-2 shrink-0">${inner}</span>`;
}

function fundDefaultPrivate(name) { return name === 'Privat' || name === 'Private'; }
function fundDisplayName(k) {
if (!k) return '';
if (k.kind === 'family') return tk('fund.familyAll');
const u = currentUser();
if (k.kind === 'private') {
if (u && k.owner === u.id) return k.name && !fundDefaultPrivate(k.name) ? k.name : tk('fund.myFund');
return k.name && !fundDefaultPrivate(k.name) ? tk('fund.ofPerson', { fund: k.name, name: fundProfileName(k.owner) }) : tk('fund.fundOf', { name: fundProfileName(k.owner) });
}
return i18nT(k.name) || tk('shop.complete.fund'); 
}
function fundDescribe(k) {
const u = currentUser();
const n = fundUserIds(k).length;
let t;
if (k.kind === 'family') return tk('fund.allProfilesFamilyContracts');
if (k.kind === 'household') t = k.all ? tk('fund.allProfilesFamily') : tk('fund.peopleN', { n });
else if (k.kind === 'private') {
if (u && k.owner === u.id) t = n > 1 ? tk('fund.yoursSharedN', { n: n - 1 }) : tk('fund.onlyYou');
else t = tk('fund.sharedWithYou');
} else t = tk('fund.peopleN', { n });
const gn = fundGuests(k).length;
if (gn) t += ' ' + tk('fund.plusGuestsN', { n: gn });
if (k.split && n + gn > 1) t += (' ' + tk('fund.expensesAreSplit'));
return t;
}
function fundsSorted() {
const u = currentUser();
const rank = k => k.kind === 'family' ? 5 : k.kind === 'household' ? 0 : (k.kind === 'private' && u && k.owner === u.id) ? 1 : k.kind === 'shared' ? 2 : 3;
return funds.slice().sort((a, b) => rank(a) - rank(b) || fundDisplayName(a).localeCompare(fundDisplayName(b), 'de'));
}
function fundWorkingData(k) {
if (!k) return null;
const p = fundsPendingRead()[k.id];
return p && p.local ? p.local : (k.data || {});
}

function fundsFilterEntries(list) {
if (fundsServer !== true) return list;
const h = fundHouseholdId();
return list.filter(e => (e.fund || h) === activeFundId);
}

function fundForList(listId) {
const list = getShoppingList(listId);
const want = list && list.fund; 
if (want && fundById(want)) return want;
const s = fundDefault();
return s ? s.id : activeFundId;
}
 
function fundsRerender() {
try {
renderFundPills();
if (currentView === 'finance') renderFinance();
if (typeof paCall === 'function') paCall('vehicles.render'); 
if (currentView === 'home' && typeof paCall === 'function') paCall('house.render'); 
if (kidPageMemberId) renderKidPage();
refreshOverviewTiles();
} catch (e) { console.warn('Funds: redraw failed', e); }
}
function fundsApplyActive(render) {
const k = activeFund();
finance = normalizeFinance(k ? fundWorkingData(k) : null);
fundWorkingJson = JSON.stringify(finance);
try { rebuildExpenses(); } catch (e) {   }
if (render) fundsRerender(); else { try { renderFundPills(); } catch (e) {   } }
}

function fundsOnFamilyData(data) {
if (isCurrentUserGuest()) { finance = normalizeFinance(data.finance); return; }
if (fundsServer === true) { if (!finance) fundsApplyActive(false); return; }
if (fundsServer === null) {
const c = fundsCacheRead();
if (c && c.list.length) {
funds = c.list.map(fundModel);
activeFundId = c.active || '';
fundsServer = true;
if (!fundById(activeFundId)) activeFundId = fundDefaultId();
fundsApplyActive(false);
return;
}
}


if (data.finance && typeof data.finance === 'object') finance = normalizeFinance(data.finance);
else if (!finance) finance = normalizeFinance(null);
}


function fundsRescueKey() {
const fam = (currentUser() && currentUser().family) || '';
return fam ? 'pinn.funds.rescue.' + fam : '';
}
function fundsFinanceHasContent(f) {
if (!f || typeof f !== 'object' || Array.isArray(f)) return false;
return ['vehicles', 'homes', 'contracts', 'recurring', 'depots', 'savingsGoals', 'pocketMoney', 'pocketLedger'].some(k => Array.isArray(f[k]) && f[k].length) || Number(f.budget) > 0;
}
function fundsStashRescue() {
try {
const key = fundsRescueKey();
if (!key || isCurrentUserGuest() || localStorage.getItem(key + '.done') === FUNDS_RESCUE_LEVEL) return;
const c = readCache();
const p = readPending();
const cands = [p && p.local && p.local.finance, c && c.data && c.data.finance].filter(fundsFinanceHasContent);
if (!cands.length) return;
const best = cands.map(f => JSON.stringify(f)).sort((a, b) => b.length - a.length)[0];
const prev = localStorage.getItem(key);
if (!prev || prev.length < best.length) localStorage.setItem(key, best);
} catch (e) {   }
}
let fundsRescueRunning = false;
const FUNDS_RESCUE_LEVEL = '2';
async function fundsSendRescue() {
const key = fundsRescueKey();
if (!key || fundsRescueRunning || !fundHousehold()) return;
let raw = null;
try { if (localStorage.getItem(key + '.done') === FUNDS_RESCUE_LEVEL) return; raw = localStorage.getItem(key); } catch (e) { return; }
if (!raw) return;
fundsRescueRunning = true;
try {
const body = await postJson('/api/pinn/funds/rescue', { data: JSON.parse(raw) });
if (body.success || body.expired) {
try { localStorage.setItem(key + '.done', FUNDS_RESCUE_LEVEL); } catch (e) {   }
if (body.added > 0) {
finShowToast(tk('fund.missingFinanceEntriesVehicles', { v: body.added }));
fundsLoadedAt = 0;
fundsLoad(true);
}
}
} catch (e) {   }
finally { fundsRescueRunning = false; }
}

function fundsCapture() {
if (!fundsActiveMode() || !finance || !activeFundId) return;
const k = activeFund();
if (!k) return;
let j;
try { j = JSON.stringify(finance); } catch (e) { return; }
if (j === fundWorkingJson) return;
const gone = undoOnCapture('fund', k.id, fundWorkingJson, j); 
fundWorkingJson = j;
const items = fundsPendingRead();
const p = items[k.id];
items[k.id] = { seq: ++fundsSeq, base: p ? p.base : (k.data || {}), baseUpdated: p ? p.baseUpdated : (k.updated || ''), local: JSON.parse(j) };
if (gone.length || (p && p.deleted)) items[k.id].deleted = [...new Set([...((p && p.deleted) || []), ...gone])];
fundsPendingWrite(items);
clearTimeout(fundsFlushTimer);
fundsFlushTimer = setTimeout(fundsFlush, 300);
}
function fundsRetryLater() {
clearTimeout(fundsRetryTimer);
fundsRetryTimer = setTimeout(fundsFlush, 20 * 1000);
}
async function fundsFlush() {
if (fundsFlushing || fundsServer !== true) return;
fundsFlushing = true;
try {
for (let guard = 0; guard < 25; guard++) {
const items = fundsPendingRead();
const ids = Object.keys(items);
if (!ids.length) break;
const id = ids[0];
const sent = items[id];
const k = fundById(id);
if (!k || !sent || !sent.local) { delete items[id]; fundsPendingWrite(items); continue; }
let res, body;
try {
res = await apiFetch('/api/pinn/funds/save', {
method: 'POST', headers: { 'Content-Type': 'application/json' },
body: JSON.stringify({ id, expectedUpdated: sent.baseUpdated || '', data: sent.local, ...(sent.deleted ? { deleted: sent.deleted } : {}) }),
});
body = await res.json().catch(() => ({}));
} catch (e) { fundsRetryLater(); return; }
const now = fundsPendingRead();
const cur = now[id];
if (res.ok && body.success) {
k.data = sent.local;
k.updated = body.updated || k.updated;
if (cur && cur.seq === sent.seq) delete now[id];
else if (cur) {
cur.base = sent.local; cur.baseUpdated = k.updated;
if (cur.deleted && sent.deleted) cur.deleted = cur.deleted.filter(x => !sent.deleted.includes(x));
}
fundsPendingWrite(now);
fundsCacheWrite();
continue;
}
if (res.status === 409 && body.conflict) {
const remote = body.data || {};
const latest = cur || sent;
const merged = mergeFamilyData(latest.base || {}, latest.local, remote);
k.data = remote;
k.updated = body.updated || '';
now[id] = { seq: ++fundsSeq, base: remote, baseUpdated: k.updated, local: merged, ...(latest.deleted ? { deleted: latest.deleted } : {}) };
fundsPendingWrite(now);
fundsCacheWrite();
if (id === activeFundId) {
finance = normalizeFinance(merged);
fundWorkingJson = JSON.stringify(finance);
fundsRerender();
}
continue;
}
if (body.gone || res.status === 403 || res.status === 404) {
delete now[id];
fundsPendingWrite(now);
fundsLoad(true);
continue;
}
fundsRetryLater();
return;
}
} finally {
fundsFlushing = false;
}
}
async function fundsLoad(force) {
if (isCurrentUserGuest() || !currentUser() || !currentUser().family) return;
if (fundsLoading) return fundsLoading;
if (!force && fundsLoadedAt && Date.now() - fundsLoadedAt < 25 * 1000) return;
fundsLoading = (async () => {
let res, body;
try {
const stand = {};
funds.forEach(k => { if (k.data && k.updated) stand[k.id] = k.updated; });
res = await apiFetch('/api/pinn/funds', {
method: 'POST', headers: { 'Content-Type': 'application/json' }, cache: 'no-store',
body: JSON.stringify({ revision: stand }),
});
body = await res.json().catch(() => ({}));
} catch (e) { fundsLastError = navigator.onLine ? tk('calLink.serverUnreachable') : tk('fund.noConnection'); fundsErrorRender(); return; } 
if (res.status === 404 && !Array.isArray(body.funds)) {
if (fundsServer !== true) fundsServer = false;
fundsLastError = tk('fund.serverDoesnTKnow');
fundsErrorRender();
return;
}
if (!res.ok || !Array.isArray(body.funds)) {
const why = body && (body.error || body.message);
fundsLastError = why ? tk('fund.serverError', { error: why }) : tk('fund.fundsCouldNotLoaded', { v: res.status });
console.warn('Funds:', res.status, body);
fundsErrorRender();
return;
}
fundsLastError = '';
fundsLoadedAt = Date.now();
fundsCapture(); 
const first = fundsServer !== true;
fundsServer = true;
const before = activeFund();
const beforeId = before ? before.id : '';
const beforeUpdated = before ? before.updated : '';
const old = new Map(funds.map(k => [k.id, k]));
funds = body.funds.map(k => {
const o = old.get(k.id);
return fundModel({ ...k, data: k.data !== undefined ? k.data : (o && o.data ? o.data : {}) });
});
const items = fundsPendingRead();
Object.keys(items).forEach(id => { if (!fundById(id)) delete items[id]; });
fundsPendingWrite(items);
if (!fundById(activeFundId)) activeFundId = fundDefaultId();
fundsCacheWrite();
const act = activeFund();
const changed = first || !act || act.id !== beforeId || act.updated !== beforeUpdated;
if (changed && !(act && items[act.id])) fundsApplyActive(true);
else renderFundPills();
fundHandleUrl();
fundsFlush();
setTimeout(fundsSendRescue, 500);
})();
try { await fundsLoading; } finally { fundsLoading = null; }
}
function fundsErrorRender() {
renderFundPills();
if (currentView === 'finance') { try { renderFinance(); } catch (e) {   } }
}
function fundsSetActive(id) {
if (!fundById(id)) return;
fundsCapture();
activeFundId = id;
finCategoryFilter = null;
fundsCacheWrite();
fundsApplyActive(true);
fundsFlush();
}

function fundOpenFromUrl() {
try {
const id = PinnRoute.get('fund');
if (!id) return;
fundPendingOpen = id;
PinnRoute.clear('fund');
fundsLoad(true);
} catch (e) {   }
}
function fundHandleUrl() {
if (!fundPendingOpen) return;
const id = fundPendingOpen;
fundPendingOpen = '';
if (!fundById(id)) return;
fundsSetActive(id);
try { setView('finance'); } catch (e) {   }
}
document.addEventListener('visibilitychange', () => {
if (document.visibilityState === 'hidden') fundsCapture();
else if (fundsServer === true) fundsFlush();
});
window.addEventListener('online', () => { if (fundsServer === true) fundsFlush(); });
 
const FUND_PILL_IDS = ['fundPillFin', 'fundPillFz', 'fundPillHs'];
function renderFundPills() {
FUND_PILL_IDS.forEach(id => {
const b = document.getElementById(id);
if (!b) return;
b.classList.add('fund-sub');
const k = fundsActiveMode() ? activeFund() : null;
const show = !isCurrentUserGuest() && !!currentUser();
b.classList.toggle('hidden', !show);
if (!show) return;
const noReal = id === 'fundPillFin' && finIsFundTab() && !fundIsReal(k);
const kk = noReal ? null : k;
b.style.setProperty('--k', kk ? (kk.color || '#2F4B41') : '#9A9A92');
const label = kk ? fundDisplayName(kk) : (fundsLastError ? tk('fund.error.title') : (noReal && fundsActiveMode()) ? tk('fund.empty.title') : tk('fund.funds'));
b.innerHTML = `<span class="fund-sub-dot"></span><span class="truncate">${escapeHtml(label)}</span><span class="text-ink/35 shrink-0">${escapeHtml(tk('fund.switch'))}</span><svg class="shrink-0" width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9l6 6 6-6"></path></svg>`;
b.title = kk ? tk('fund.switchOrCreate', { info: fundDescribe(kk) }) : tk('fund.funds');
});
}
 
function openFundsModal() {
renderFundsModal();
document.getElementById('fundsModal').classList.remove('hidden');
fundsLoad(true).then(() => { if (!document.getElementById('fundsModal').classList.contains('hidden')) renderFundsModal(); });
}
function closeFundsModal() { document.getElementById('fundsModal').classList.add('hidden'); }
function renderFundsModal() {
const wrap = document.getElementById('fundsList');
wrap.innerHTML = fundsSorted().filter(k => !(k.kind === 'family' && finIsFundTab())).map(k => {
const ids = fundUserIds(k);
const avs = ids.slice(0, 5).map(uid => fundProfileAvatar(uid, 22)).join('');
const more = ids.length > 5 ? `<span class="text-[11px] text-ink/40 ml-1 self-center">+${ids.length - 5}</span>` : '';
const on = k.id === activeFundId;
return `
      <div class="fund-row ${on ? 'active' : ''}" style="--k:${escapeHtml(k.color || '#2F4B41')}">
        <button type="button" class="flex items-center gap-3 flex-1 min-w-0 text-left" data-fund-pick="${escapeHtml(k.id)}">
          <span class="fund-dot">${escapeHtml(k.icon || '💶')}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(fundDisplayName(k))}${on ? ' <span class="text-pine">✓</span>' : ''}</span>
            <span class="block text-[11px] text-ink/45 truncate">${escapeHtml(fundDescribe(k))}</span>
            <span class="fund-avs mt-1">${avs}${more}</span>
          </span>
        </button>
        <button type="button" class="shrink-0 w-9 h-9 rounded-lg border border-ink/15 text-ink/50 hover:text-pine hover:border-pine transition grid place-items-center" data-fund-edit="${escapeHtml(k.id)}" aria-label="${escapeHtml(tk('fund.fundSettings'))}" title="${k.canManage ? tk('fund.setUp') : tk('fund.viewMembers')}">⚙︎</button>
      </div>`;
}).join('') || `<p class="text-sm ${fundsLastError ? 'text-red-500' : 'text-ink/40 italic'}">${escapeHtml(fundsLastError || tk('fund.loading.title'))}</p>`;
document.getElementById('fundNewBtn').classList.toggle('hidden', !fundsActiveMode());
wrap.querySelectorAll('[data-fund-pick]').forEach(b => b.addEventListener('click', () => {
fundsSetActive(b.dataset.fundPick);
closeFundsModal();
finShowToast((tk('fund.fund') + ' ') + fundDisplayName(activeFund()));
}));
wrap.querySelectorAll('[data-fund-edit]').forEach(b => b.addEventListener('click', () => openFundEdit(b.dataset.fundEdit)));
}
 
let fundEditDraft = null;
function openFundEdit(id) {
const k = id ? fundById(id) : null;
const me = currentUser() ? currentUser().id : '';
fundEditDraft = k
? { id: k.id, kind: k.kind, name: k.name || '', icon: k.icon || '💶', color: k.color || PALETTE[0], members: new Set(k.all ? fundUserIds(k) : (k.members || [])), all: !!k.all, split: !!k.split, canManage: !!k.canManage, owner: k.owner || '', guests: fundGuests(k, true).map(g => ({ ...g })) }
: { id: '', kind: 'shared', name: '', icon: '💶', color: PALETTE[fundsReal().length % PALETTE.length] || '#B9842E', members: new Set([me]), all: false, split: false, canManage: true, owner: me, guests: [] };
document.getElementById('fundEditError').classList.add('hidden');
renderFundEdit();
document.getElementById('fundEditModal').classList.remove('hidden');
if (!k && !isMobile()) setTimeout(() => { const n = document.getElementById('fundEditName'); if (n) n.focus(); }, 60);
}
function closeFundEdit() { document.getElementById('fundEditModal').classList.add('hidden'); fundEditDraft = null; }
function renderFundEdit() {
const d = fundEditDraft;
if (!d) return;
const ro = !d.canManage;
const me = currentUser() ? currentUser().id : '';
const nameEl = document.getElementById('fundEditName');
if (nameEl) d.name = nameEl.value;
const kindText = d.kind === 'family'
? tk('fund.familyGroupAutomaticallyBelongs')
: d.kind === 'household'
? tk('fund.householdFundDefaultPurchases')
: d.kind === 'private'
? tk('fund.yourOwnFundNobody')
: tk('fund.chooseWhoBelongsFund');
const people = fundPeople();
const peopleHtml = people.map(p => {
const fixed = d.kind !== 'household' && p.id === d.owner;
const checked = (d.kind === 'household' && d.all) || d.members.has(p.id) || fixed;
const dis = ro || fixed || (d.kind === 'household' && d.all);
const sub = p.role === 'admin' ? tk('common.admin') : '';
return `
      <label class="flex items-center gap-2.5 py-1.5 ${dis ? '' : 'cursor-pointer'} select-none">
        <input type="checkbox" class="fund-person-cb w-4 h-4 shrink-0" value="${escapeHtml(p.id)}" ${checked ? 'checked' : ''} ${dis ? 'disabled' : ''} />
        ${fundProfileAvatar(p.id, 26)}
        <span class="flex-1 min-w-0 text-sm truncate">${escapeHtml(fundProfileName(p.id))}${p.id === me ? ' <span class="text-ink/40">(' + escapeHtml(tk('fund.youLower')) + ')</span>' : ''}</span>
        <span class="text-[10px] text-ink/40">${fixed ? (d.kind === 'private' ? tk('fund.owner') : 'angelegt') : escapeHtml(sub)}</span>
      </label>`;
}).join('');
const isOwnPrivate = d.kind === 'private' && d.owner === me;
const title = !d.id ? tk('fund.newFund') : ro ? (fundDisplayName(fundById(d.id)) || tk('shop.complete.fund')) : tk('fund.fundSettings');
document.getElementById('fundEditTitle').textContent = title;
document.getElementById('fundEditBody').innerHTML = `
    <p class="text-xs text-ink/50 mb-4 leading-snug">${escapeHtml(kindText)}</p>
    <label class="block text-xs uppercase tracking-wide text-ink/40 mb-1" for="fundEditName">${escapeHtml(tk('common.name'))}</label>
    <input id="fundEditName" type="text" maxlength="60" autocomplete="off" placeholder="${d.kind === 'private' ? tk('fund.myFund') : tk('fund.eGFlatShare')}" class="w-full rounded-lg border border-ink/15 px-3 py-2 text-base mb-3" value="${escapeHtml(d.kind === 'private' && fundDefaultPrivate(d.name) ? '' : d.name)}" ${ro ? 'disabled' : ''} />
    ${ro ? '' : `
    <span class="block text-xs uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('household.icon'))}</span>
    <div class="flex flex-wrap gap-1.5 mb-3">${FUND_ICONS.map(ic => `<button type="button" class="fund-icon-btn ${ic === d.icon ? 'active' : ''}" data-fund-icon="${ic}">${ic}</button>`).join('')}</div>
    <span class="block text-xs uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('account.dashBg.color'))}</span>
    <div class="flex flex-wrap gap-2 mb-4">${PALETTE.map(c => `<button type="button" class="fund-color-btn ${c === d.color ? 'active' : ''}" style="background:${c}" data-fund-color="${c}" aria-label="${escapeHtml(tk('account.dashBg.colorLabel', { color: c }))}"></button>`).join('')}</div>`}
    <div class="flex items-center justify-between gap-2 mb-1.5">
      <span class="block text-xs uppercase tracking-wide text-ink/40">${d.kind === 'private' ? (isOwnPrivate ? tk('fund.shareWith') : tk('fund.sharedWith')) : d.id ? tk('fund.members') : tk('fund.whoBelongs')}</span>
      ${(!ro && d.kind !== 'household' && d.kind !== 'family') ? `<span class="flex items-center gap-1.5"><button type="button" class="fund-quick-btn" data-fund-quick="all">${escapeHtml(tk('errorLog.all'))}</button><button type="button" class="fund-quick-btn" data-fund-quick="me">${escapeHtml(tk('fund.onlyMe'))}</button></span>` : ''}
    </div>
    ${d.kind === 'household' ? `
    <label class="flex items-start gap-2.5 mb-2 ${ro ? '' : 'cursor-pointer'} select-none rounded-lg bg-ink/[0.04] px-3 py-2">
      <input id="fundEditAll" type="checkbox" class="w-4 h-4 mt-0.5 shrink-0" ${d.all ? 'checked' : ''} ${ro ? 'disabled' : ''} />
      <span class="min-w-0"><span class="block text-sm font-medium">${escapeHtml(tk('fund.allProfilesFamily'))}</span><span class="block text-[11px] text-ink/45 leading-snug">${escapeHtml(tk('fund.newlyCreatedProfilesAre'))}</span></span>
    </label>` : ''}
    <div class="rounded-xl border border-ink/10 px-3 py-1 mb-4">${peopleHtml || ('<p class="text-sm text-ink/40 italic py-2">' + escapeHtml(tk('fund.noProfilesFound')) + '</p>')}</div>
    ${d.kind === 'family' ? '' : fundEditGuestsHtml(d, ro)}
    <label class="${d.kind === 'family' ? 'hidden ' : ''}flex items-start gap-2.5 mb-2 ${ro ? '' : 'cursor-pointer'} select-none">
      <input id="fundEditSplit" type="checkbox" class="w-4 h-4 mt-0.5 shrink-0" ${d.split ? 'checked' : ''} ${ro ? 'disabled' : ''} />
      <span class="min-w-0"><span class="block text-sm font-medium">${escapeHtml(tk('fund.splitExpensesWhoOwes'))}</span><span class="block text-[11px] text-ink/45 leading-snug">${escapeHtml(tk('fund.splitHint'))}</span></span>
    </label>
    ${d.id && fundById(d.id) && fundById(d.id).backupDay ? `
    <div class="mt-3 rounded-xl border border-ink/10 px-3 py-2.5">
      <span class="block text-sm font-medium">${escapeHtml(tk('fund.backup'))}</span>
      <span class="block text-[11px] text-ink/45 leading-snug mb-2">${escapeHtml(tk('fund.stateBeforeFirstChange', { date: vtFmt(fundById(d.id).backupDay) }))}</span>
      <button type="button" id="fundBackupBtn" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('fund.restoreMissingItems'))}</button>
    </div>` : ''}
    ${ro && d.kind !== 'household' ? `<p class="text-[11px] text-ink/45 mt-2">${escapeHtml(tk('fund.onlyCanChange', { name: fundProfileName(d.owner) }))}</p>` : ''}
    ${ro && d.kind === 'household' ? ('<p class="text-[11px] text-ink/45 mt-2">' + escapeHtml(tk('fund.adminsSetHouseholdFund')) + '</p>') : ''}`;
const body = document.getElementById('fundEditBody');
body.querySelectorAll('[data-fund-icon]').forEach(b => b.addEventListener('click', () => { d.icon = b.dataset.fundIcon; renderFundEdit(); }));
body.querySelectorAll('[data-fund-color]').forEach(b => b.addEventListener('click', () => { d.color = b.dataset.fundColor; renderFundEdit(); }));
body.querySelectorAll('[data-fund-quick]').forEach(b => b.addEventListener('click', () => {
if (b.dataset.fundQuick === 'all') fundPeople().forEach(p => d.members.add(p.id));
else d.members = new Set([d.owner || me]);
renderFundEdit();
}));
body.querySelectorAll('.fund-person-cb').forEach(cb => cb.addEventListener('change', () => {
if (cb.checked) d.members.add(cb.value); else d.members.delete(cb.value);
}));
const all = document.getElementById('fundEditAll');
if (all) all.addEventListener('change', () => { d.all = all.checked; if (!d.all && !d.members.size) fundPeople().forEach(p => d.members.add(p.id)); renderFundEdit(); });
const sp = document.getElementById('fundEditSplit');
if (sp) sp.addEventListener('change', () => { d.split = sp.checked; });
fundEditGuestsBind(d, body);
const bk = document.getElementById('fundBackupBtn');
if (bk) bk.addEventListener('click', async () => {
bk.disabled = true;
try {
fundsCapture();
await fundsFlush();
const body = await postJson('/api/pinn/funds/backup', { id: d.id });
if (body.error) throw new Error(body.error);
fundsLoadedAt = 0;
await fundsLoad(true);
finShowToast(body.added > 0 ? tk('fund.entriesRestored', { v: body.added }) : tk('fund.nothingMissingEverythingS'));
} catch (e) {
const errEl = document.getElementById('fundEditError');
errEl.textContent = fundNetError(e);
errEl.classList.remove('hidden');
} finally { bk.disabled = false; }
});
const k = d.id ? fundById(d.id) : null;
document.getElementById('fundEditSaveBtn').classList.toggle('hidden', ro);
document.getElementById('fundEditCancelBtn').textContent = ro ? tk('common.close') : tk('common.cancel');
document.getElementById('fundEditDeleteBtn').classList.toggle('hidden', !(k && k.kind !== 'family' && d.canManage));
document.getElementById('fundEditLeaveBtn').classList.toggle('hidden', !(k && k.kind !== 'household' && k.kind !== 'family' && !d.canManage && k.owner !== me));
}

function fundEditGuestsHtml(d, ro) {
const list = (d.guests || []).map((g, i) => ({ g, i })).filter(x => !x.g.removed);
if (ro && !list.length) return '';
const rows = list.map(({ g, i }) => `
      <div class="flex items-center gap-2.5 py-1.5">
        ${fundGuestAvatar(g, 26)}
        ${ro
          ? `<span class="flex-1 min-w-0 text-sm truncate">${escapeHtml(g.name)}</span>`
          : `<input type="text" maxlength="40" autocomplete="off" class="fund-guest-name flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" data-guest-idx="${i}" value="${escapeHtml(g.name)}" />
        <button type="button" class="fund-guest-del shrink-0 w-8 h-8 rounded-lg border border-ink/15 text-ink/50 hover:text-red-500 hover:border-red-300 transition" data-guest-idx="${i}" aria-label="${escapeHtml(tk('fund.removeGuest'))}" title="${escapeHtml(tk('fund.removeGuest'))}">✕</button>`}
        <span class="text-[10px] text-ink/40 shrink-0">${escapeHtml(tk('dashboard.guest'))}</span>
      </div>`).join('');
return `
    <span class="block text-xs uppercase tracking-wide text-ink/40 mb-1.5">${escapeHtml(tk('fund.guestsWithoutProfile'))}</span>
    <div class="rounded-xl border border-ink/10 px-3 py-1 mb-2">
      ${rows || ('<p class="text-sm text-ink/40 italic py-2">' + escapeHtml(tk('fund.noGuestsYet')) + '</p>')}
      ${ro ? '' : `
      <div class="flex items-center gap-2 py-1.5 ${rows ? 'border-t border-dashed border-ink/10' : ''}">
        <input id="fundGuestNew" type="text" maxlength="40" autocomplete="off" placeholder="${escapeHtml(tk('fund.nameEGTom'))}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" />
        <button type="button" id="fundGuestAddBtn" class="shrink-0 px-3 py-1.5 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('account.profiles.addGuest'))}</button>
      </div>`}
    </div>
    <p class="text-[11px] text-ink/45 mb-4 leading-snug">${escapeHtml(tk('fund.guestsHint'))}${d.split ? '' : escapeHtml(' ' + tk('fund.onlyTakesEffectWith'))}</p>`;
}
function fundEditGuestsBind(d, body) {
const errEl = document.getElementById('fundEditError');
const add = () => {
const inp = document.getElementById('fundGuestNew');
const name = (inp ? inp.value : '').replace(/\s+/g, ' ').trim().slice(0, 40);
if (!name) { if (inp) inp.focus(); return; }
const active = d.guests.filter(g => !g.removed);
if (active.length >= 30) { errEl.textContent = tk('fund.atMost30Guests'); errEl.classList.remove('hidden'); return; }
errEl.classList.add('hidden');
d.guests.push({ id: fundNewGuestId(), name, color: FUND_GUEST_COLORS[d.guests.length % FUND_GUEST_COLORS.length] });
if (!d.split) d.split = true;
renderFundEdit();
const again = document.getElementById('fundGuestNew');
if (again && !isMobile()) again.focus();
};
const addBtn = body.querySelector('#fundGuestAddBtn');
if (addBtn) addBtn.addEventListener('click', add);
const newInp = body.querySelector('#fundGuestNew');
if (newInp) newInp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); add(); } });
body.querySelectorAll('.fund-guest-name').forEach(inp => inp.addEventListener('input', () => {
const g = d.guests[Number(inp.dataset.guestIdx)];
if (g) g.name = inp.value;
}));
body.querySelectorAll('.fund-guest-del').forEach(b => b.addEventListener('click', () => {
const idx = Number(b.dataset.guestIdx);
const g = d.guests[idx];
if (!g) return;
const saved = d.id && fundGuests(fundById(d.id), true).some(x => x.id === g.id);
if (saved && fundGuestUsed(d.id, g.id)
&& !confirm(tk('fund.confirmRemoveGuest', { name: g.name || tk('dashboard.guest') }))) return;
if (saved) g.removed = true; else d.guests.splice(idx, 1);
renderFundEdit();
}));
}
function fundNetError(e) {
return (e instanceof TypeError || /fetch|network|Load failed/i.test(String(e && e.message))) ? tk('fund.onlyWorksWithConnection') : (e && e.message) || tk('common.actionFailed');
}
async function saveFundEdit() {
const d = fundEditDraft;
if (!d || !d.canManage) return;
const errEl = document.getElementById('fundEditError');
errEl.classList.add('hidden');
const name = document.getElementById('fundEditName').value.trim();
if (!d.id && !name) { errEl.textContent = tk('common.needName'); errEl.classList.remove('hidden'); return; }
const guests = (d.guests || []).map(g => ({ id: g.id, name: String(g.name || '').replace(/\s+/g, ' ').trim().slice(0, 40), color: g.color || FUND_GUEST_COLORS[0], removed: !!g.removed }));
if (guests.some(g => !g.removed && !g.name)) { errEl.textContent = tk('fund.pleaseGiveEachGuest'); errEl.classList.remove('hidden'); return; }
const btn = document.getElementById('fundEditSaveBtn');
btn.disabled = true;
try {
const body = await postJson('/api/pinn/funds/settings', {
id: d.id, name: name || (d.kind === 'private' ? 'Private' : ''), icon: d.icon, color: d.color,
members: [...d.members], all: d.all, split: d.split,
...(d.kind !== 'family' ? { guests } : {}),
});
const nk = fundModel(body.fund);
const old = fundById(nk.id);
if (old) Object.assign(old, { ...nk, data: old.data });
else funds.push(fundModel({ ...nk, data: nk.data || {} }));
fundsCacheWrite();
const wasNew = !d.id;
closeFundEdit();
if (wasNew) fundsSetActive(nk.id); else fundsRerender();
if (!document.getElementById('fundsModal').classList.contains('hidden')) renderFundsModal();
finShowToast(wasNew ? tk('fund.fundCreated', { name: nk.name }) : tk('fund.fundSaved'));
} catch (e) {
errEl.textContent = fundNetError(e);
errEl.classList.remove('hidden');
} finally {
btn.disabled = false;
}
}
async function deleteFundFromEdit() {
const d = fundEditDraft;
const k = d && fundById(d.id);
if (!k) return;
if (!confirm(tk('fund.reallyDeleteFundAll', { name: fundDisplayName(k) }))) return;
try {
await postJson('/api/pinn/funds/delete', { id: k.id });
fundRemoveLocal(k.id);
closeFundEdit();
finShowToast(tk('fund.fundDeleted'));
} catch (e) {
const errEl = document.getElementById('fundEditError');
errEl.textContent = fundNetError(e);
errEl.classList.remove('hidden');
}
}
async function leaveFundFromEdit() {
const d = fundEditDraft;
const k = d && fundById(d.id);
if (!k) return;
if (!confirm(tk('fund.leaveFundYouWon', { name: fundDisplayName(k) }))) return;
try {
await postJson('/api/pinn/funds/leave', { id: k.id });
fundRemoveLocal(k.id);
closeFundEdit();
finShowToast(tk('fund.fundLeft'));
} catch (e) {
const errEl = document.getElementById('fundEditError');
errEl.textContent = fundNetError(e);
errEl.classList.remove('hidden');
}
}
function fundRemoveLocal(id) {
funds = funds.filter(k => k.id !== id);
const items = fundsPendingRead();
delete items[id];
fundsPendingWrite(items);
finServerList = finServerList.filter(e => e.fund !== id);
try { finCacheWrite(); } catch (e) {   }
if (activeFundId === id) { activeFundId = fundDefaultId(); fundsCacheWrite(); fundsApplyActive(true); }
else { fundsCacheWrite(); fundsRerender(); }
if (!document.getElementById('fundsModal').classList.contains('hidden')) renderFundsModal();
}
 
function renderFundSplitPicker(key, containerId, k, selected) {
const wrap = document.getElementById(containerId);
if (!wrap) return;
const ids = fundMemberIds(k);
fundSplitFund[key] = k ? k.id : '';
const sel = (Array.isArray(selected) && selected.length) ? selected.filter(id => ids.includes(id)) : ids.slice();
fundSplitState[key] = sel.length ? sel : ids.slice();
const draw = () => {
wrap.innerHTML = ids.map(mid => {
const m = fundPartById(mid);
if (!m) return '';
const on = fundSplitState[key].includes(mid);
return `<button type="button" class="fund-chip ${on ? 'on' : ''}" data-mid="${escapeHtml(mid)}"><span class="w-6 h-6 rounded-full overflow-hidden border-2 shrink-0" style="border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span><span>${escapeHtml(memberLabel(m))}</span></button>`;
}).join('');
wrap.querySelectorAll('.fund-chip').forEach(b => b.addEventListener('click', () => {
const mid = b.dataset.mid;
const cur = fundSplitState[key];
if (cur.includes(mid)) { if (cur.length > 1) fundSplitState[key] = cur.filter(x => x !== mid); }
else fundSplitState[key] = [...cur, mid];
draw();
fundSplitHint(key);
}));
};
draw();
fundSplitHint(key);
}

function fundSplitValue(key) {
const k = fundById(fundSplitFund[key]);
if (!fundsActiveMode() || !fundIsShared(k)) return [];
const ids = fundMemberIds(k);
const sel = fundSplitState[key].filter(id => ids.includes(id));
return sel.length && sel.length < ids.length ? sel : [];
}
function fundSplitHint(key) {
const el = document.getElementById(key === 'expense' ? 'expenseSplitHint' : 'checkoutSplitHint');
if (!el) return;
const n = fundSplitState[key].length || 1;
let amount = 0;
if (key === 'expense') amount = Math.abs(parseEuro(document.getElementById('expenseAmountInput').value) || 0);
else {
amount = (parseEuro(document.getElementById('checkoutAmountInput').value) || 0) - (parseEuro(document.getElementById('checkoutPrivateInput').value) || 0);
}
el.textContent = amount > 0 ? tk('fund.eachForN', { amount: fmtEur(amount / n), n }) : tk('fund.splitAmongN', { n });
}
function fundSplitSetupExpense(src) {
const wrap = document.getElementById('expenseSplitWrap');
const k = activeFund();
const show = fundsActiveMode() && fundIsShared(k);
wrap.classList.toggle('hidden', !show);
if (show) renderFundSplitPicker('expense', 'expenseSplitPicker', k, src && Array.isArray(src.split) ? src.split : []);
else { fundSplitFund.expense = ''; fundSplitState.expense = []; }
}
function fundSplitLabel(e) {
if (!fundsActiveMode()) return '';
const k = activeFund();
if (!fundIsShared(k)) return '';
const n = Array.isArray(e.split) && e.split.length ? e.split.length : fundMemberIds(k).length;
return '÷ ' + n;
}
 
function fundBookPurchase(base, fundId, split, priv) {
if (!fundsActiveMode()) { finQueueSave(base); return { note: '' }; }
const k = fundById(fundId) || activeFund();
if (!k) { finQueueSave(base); return { note: '' }; }
const shared = fundIsShared(k);
const own = fundOwn();
const p = (shared && own && own.id !== k.id) ? Math.round((Number(priv) || 0) * 100) / 100 : 0;
if (p < 0 || p > base.amount) return { error: tk('shop.done.privateTooBig') };
const where = k.id !== activeFundId ? ` ${tk('fund.booked', { name: fundDisplayName(k) })}` : '';
if (p > 0) {
const rest = Math.round((base.amount - p) * 100) / 100;
if (rest > 0) finQueueSave({ ...base, amount: rest, fund: k.id, split: split || [] });
finQueueSave({
...base, id: newRecordId(), amount: p, fund: own.id, split: [],
title: tk('fund.privateTitle', { title: base.title || base.store || tk('lists.type.shop') }).slice(0, 200),
});
return { note: tk('fund.private', { where, amount: fmtEur(p), name: fundDisplayName(own) }) };
}
finQueueSave({ ...base, fund: k.id, split: shared ? (split || []) : [] });
return { note: where };
}
function fundCheckoutSetup(listId) {
const wrap = document.getElementById('checkoutFundWrap');
const sel = document.getElementById('checkoutFundSelect');
document.getElementById('checkoutPrivateInput').value = '';
if (!fundsActiveMode() || !fundsReal().length) {
wrap.classList.add('hidden');
document.getElementById('checkoutSplitWrap').classList.add('hidden');
checkoutFundId = '';
return;
}
checkoutFundId = fundForList(listId);
if (!fundIsReal(fundById(checkoutFundId))) checkoutFundId = fundsRealSorted()[0].id;
sel.innerHTML = fundsRealSorted().map(k => `<option value="${escapeHtml(k.id)}">${escapeHtml((k.icon || '') + ' ' + fundDisplayName(k))}</option>`).join('');
sel.value = checkoutFundId;
wrap.classList.toggle('hidden', fundsReal().length < 2);
fundCheckoutSplitUi();
}
function fundCheckoutSplitUi() {
const k = fundById(checkoutFundId);

const pb = document.getElementById('checkoutPaidBySelect');
if (pb) fillFinPaidBySelect('checkoutPaidBySelect', pb.value, fundsActiveMode() ? k : null);
const shared = fundsActiveMode() && fundIsShared(k);
document.getElementById('checkoutSplitWrap').classList.toggle('hidden', !shared);
const own = fundOwn();
document.getElementById('checkoutPrivateBlock').classList.toggle('hidden', !(shared && own && own.id !== (k && k.id)));
if (shared) renderFundSplitPicker('checkout', 'checkoutSplitPicker', k, []);
else { fundSplitFund.checkout = ''; fundSplitState.checkout = []; }
}

function fundPlanRowHtml(row, keep) {
if (!fundsActiveMode() || !fundsReal().length) return '';
const k = fundById(fundForList(row.listId));
if (!k) return '';
const shared = fundIsShared(k);
const own = fundOwn();
const privOk = shared && own && own.id !== k.id;
return `
    <div class="flex items-center gap-1.5 text-[11px] text-ink/50 mb-2" style="--k:${escapeHtml(k.color || '#2F4B41')}">
      <span class="fund-dot" style="width:18px;height:18px;font-size:10px">${escapeHtml(k.icon || '💶')}</span>
      <span class="truncate">${escapeHtml(fundDisplayName(k))}${shared ? ' · ' + escapeHtml(tk('fund.splitAmongN', { n: fundMemberIds(k).length })) : ''}</span>
    </div>
    ${privOk ? `
    <div class="flex items-center gap-2 mb-2">
      <label class="text-[11px] uppercase tracking-wide text-ink/40 shrink-0">${escapeHtml(tk('fund.whichPrivate'))}</label>
      <input type="text" inputmode="decimal" autocomplete="off" placeholder="${curZero()}" class="plan-private flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base text-right" value="${escapeHtml((keep && keep.priv) || '')}" />
      <span class="cur-sym text-ink/40 text-sm">${curSym()}</span>
    </div>` : ''}`;
}
 
function fundListModalSetup(existing) {
const block = document.getElementById('shoppingListFundBlock');
const sel = document.getElementById('shoppingListFundSelect');
if (!fundsActiveMode() || !fundsReal().length) { block.classList.add('hidden'); return; }
const h = fundDefault();
const cur = (existing && existing.fund) || '';
const opts = [`<option value="">${escapeHtml(h ? (h.icon || '💶') + ' ' + fundDisplayName(h) + ' ' + tk('fund.default') : tk('fund.defaultFund'))}</option>`];
fundsRealSorted().filter(k => !h || k.id !== h.id).forEach(k => opts.push(`<option value="${escapeHtml(k.id)}">${escapeHtml((k.icon || '') + ' ' + fundDisplayName(k))}</option>`));
if (cur && !fundById(cur)) opts.push(`<option value="${escapeHtml(cur)}">${escapeHtml(tk('fund.anotherPersonSFund'))}</option>`);
sel.innerHTML = opts.join('');
sel.value = cur;
block.classList.remove('hidden');
}
function fundListModalValue(prev) {
const block = document.getElementById('shoppingListFundBlock');
if (!block || block.classList.contains('hidden')) return prev || '';
return document.getElementById('shoppingListFundSelect').value || '';
}
 
function fundBalances(k) {
const ids = fundMemberIds(k);
const bal = {};
ids.forEach(id => { bal[id] = 0; });
const today = finTodayIso();
const settlements = [];
const entries = expenses.filter(e => e.date <= today).concat(finRecurringEntries('1970-01-01', today));
entries.forEach(e => {
const a = Number(e.amount) || 0;
if (!a) return;
if (e.category === FIN_SETTLE_CATEGORY) {
const to = Array.isArray(e.split) ? e.split[0] : '';
if (e.paidBy in bal) bal[e.paidBy] += a;
if (to in bal) bal[to] -= a;
settlements.push(e);
return;
}
if (!(e.paidBy in bal)) return;
const parts = (Array.isArray(e.split) && e.split.length ? e.split : ids).filter(id => id in bal);
if (!parts.length) return;
bal[e.paidBy] += a;
parts.forEach(id => { bal[id] -= a / parts.length; });
});
Object.keys(bal).forEach(id => { bal[id] = Math.round(bal[id] * 100) / 100; });

const cred = ids.filter(id => bal[id] > 0.004).map(id => ({ id, v: bal[id] })).sort((a, b) => b.v - a.v);
const debt = ids.filter(id => bal[id] < -0.004).map(id => ({ id, v: -bal[id] })).sort((a, b) => b.v - a.v);
const transfers = [];
let i = 0, j = 0;
while (i < debt.length && j < cred.length) {
const x = Math.min(debt[i].v, cred[j].v);
if (x > 0.004) transfers.push({ from: debt[i].id, to: cred[j].id, amount: Math.round(x * 100) / 100 });
debt[i].v -= x; cred[j].v -= x;
if (debt[i].v < 0.005) i++;
if (cred[j].v < 0.005) j++;
}
settlements.sort((a, b) => (a.date < b.date ? 1 : a.date > b.date ? -1 : 0));
return { ids, bal, transfers, settlements };
}
function fundMemberChip(mid, size = 24) {
const m = fundPartById(mid);
if (!m) return '';
return `<span class="inline-flex items-center gap-1.5 min-w-0"><span class="rounded-full overflow-hidden border-2 shrink-0" style="width:${size}px;height:${size}px;border-color:${memberBorderColor(m)}">${memberAvatarInnerHTML(m)}</span><span class="truncate">${escapeHtml(memberLabel(m))}</span></span>`;
}
function renderFundSplitCard() {
const el = document.getElementById('finSplitCard');
if (!el) return;
const k = activeFund();
if (!fundsActiveMode() || !fundIsShared(k)) { el.innerHTML = ''; return; }
const { ids, bal, transfers, settlements } = fundBalances(k);
const rows = ids.map(mid => {
const b = bal[mid] || 0;
const color = b > 0.004 ? FIN_GREEN : b < -0.004 ? FIN_RED : '';
return `<div class="flex items-center gap-2 py-1.5 text-sm">${fundMemberChip(mid)}<span class="flex-1"></span><span class="font-semibold"${color ? ` style="color:${color}"` : ''}>${b > 0.004 ? '+ ' : ''}${fmtEur(b)}</span></div>`;
}).join('');
const tHtml = transfers.length ? transfers.map((t, i) => `
    <div class="flex items-center gap-2 py-2 border-t border-dashed border-ink/10 text-sm">
      <span class="flex-1 min-w-0 flex items-center gap-1.5 flex-wrap">${fundMemberChip(t.from, 20)}<span class="text-ink/40">→</span>${fundMemberChip(t.to, 20)}</span>
      <b class="shrink-0">${fmtEur(t.amount)}</b>
      <button type="button" class="shrink-0 px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/70 hover:text-pine hover:border-pine transition" data-settle="${i}">${escapeHtml(tk('fund.settle'))}</button>
    </div>`).join('') : ('<p class="text-sm text-pine py-2 border-t border-dashed border-ink/10">' + escapeHtml(tk('fund.allSettled')) + '</p>');
const sHtml = settlements.slice(0, 5).map(s => `
    <button type="button" class="w-full flex items-center gap-2 py-1.5 text-left text-xs text-ink/55 hover:text-ink transition" data-settle-id="${escapeHtml(s.id)}" title="${escapeHtml(tk('fund.tapDelete'))}">
      <span class="shrink-0">${escapeHtml(finDayLabel(s.date))}</span>
      <span class="flex-1 min-w-0 truncate">${escapeHtml(fundPartById(s.paidBy) ? memberLabel(fundPartById(s.paidBy)) : '?')} → ${escapeHtml(fundPartById((s.split || [])[0]) ? memberLabel(fundPartById(s.split[0])) : '?')}${s.pending ? ' ⏳' : ''}</span>
      <span class="shrink-0">${fmtEur(s.amount)}</span>
    </button>`).join('');
el.innerHTML = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-1">
        <h3 class="font-head text-base">${escapeHtml(tk('fund.whoOwesWhom'))}</h3>
        <button type="button" id="fundSettleNewBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('fund.settlement'))}</button>
      </div>
      <p class="text-[11px] text-ink/45 mb-2">${escapeHtml(tk('fund.plusGetsMoneyBack'))}</p>
      ${rows}
      <div class="mt-2">${tHtml}</div>
      ${sHtml ? `<div class="mt-3 pt-2 border-t border-ink/10"><span class="block text-[10px] uppercase tracking-wide text-ink/40 mb-1">${escapeHtml(tk('fund.recentSettlements'))}</span>${sHtml}</div>` : ''}
    </div>`;
el.querySelectorAll('[data-settle]').forEach(b => b.addEventListener('click', () => {
const t = transfers[Number(b.dataset.settle)];
if (t) openFundSettle(t);
}));
el.querySelector('#fundSettleNewBtn').addEventListener('click', () => openFundSettle(transfers[0] || null));
el.querySelectorAll('[data-settle-id]').forEach(b => b.addEventListener('click', () => {
const s = expenses.find(x => x.id === b.dataset.settleId);
if (!s) return;
if (!confirm(tk('fund.deleteSettlement', { amount: fmtEur(s.amount) }))) return;
finQueueDelete(s.id);
renderFinance();
}));
}
 
function openFundSettle(t) {
const k = activeFund();
if (!k) return;
const ids = fundMemberIds(k);
const opts = ids.map(id => { const m = fundPartById(id); return m ? `<option value="${escapeHtml(id)}">${escapeHtml(memberLabel(m) + (m.guest ? ' ' + tk('fund.guest') : ''))}</option>` : ''; }).join('');
const from = document.getElementById('fundSettleFrom');
const to = document.getElementById('fundSettleTo');
from.innerHTML = opts; to.innerHTML = opts;
const me = currentMember() ? currentMember().id : '';
from.value = t ? t.from : (ids.includes(me) ? me : ids[0] || '');
to.value = t ? t.to : (ids.find(id => id !== from.value) || '');
document.getElementById('fundSettleAmount').value = t ? euroInputValue(t.amount) : '';
document.getElementById('fundSettleDate').value = finTodayIso();
document.getElementById('fundSettleNote').value = '';
document.getElementById('fundSettleError').classList.add('hidden');
document.getElementById('fundSettleModal').classList.remove('hidden');
finAutoFocusAmount(document.getElementById('fundSettleAmount'));
}
function closeFundSettle() { document.getElementById('fundSettleModal').classList.add('hidden'); }
function saveFundSettle() {
const err = document.getElementById('fundSettleError');
const show = (t) => { err.textContent = t; err.classList.remove('hidden'); };
const from = document.getElementById('fundSettleFrom').value;
const to = document.getElementById('fundSettleTo').value;
const amount = parseEuro(document.getElementById('fundSettleAmount').value);
const date = document.getElementById('fundSettleDate').value || finTodayIso();
if (!from || !to || from === to) return show(tk('fund.pleaseChooseTwoDifferent'));
if (!(amount > 0)) return show(tk('fund.pleaseEnterAmount'));
const fm = fundPartById(from), tm = fundPartById(to);
finQueueSave({
id: newRecordId(), amount, date, category: FIN_SETTLE_CATEGORY,
title: tk('fund.settlement2', { name: fm ? memberLabelRaw(fm) : '', name2: tm ? memberLabelRaw(tm) : '' }).trim(),
store: '', listId: '', items: [], paidBy: from, split: [to], link: '',
note: document.getElementById('fundSettleNote').value.trim(),
fund: activeFundId,
createdBy: (currentUser() && currentUser().id) || '',
created: new Date().toISOString(),
});
closeFundSettle();
renderFinance();
finShowToast(tk('fund.settlementEntered', { amount: fmtEur(amount) }));
}
 
function kidAllowanceHtml(m) {
if (!fundsActiveMode() || !m || !m.kid || !m.kid.showAllowance) return kidAllowanceHtmlInner(m);
const order = [activeFund(), ...fundsSorted().filter(k => k.id !== activeFundId)].filter(Boolean);
const saved = finance;
try {
for (const k of order) {
const f = k.id === activeFundId ? saved : normalizeFinance(fundWorkingData(k));
if (!f.recurring.some(r => r.allowanceFor === m.id) && !f.pocketMoney.some(p => p.id === m.id)) continue;
finance = f;
return kidAllowanceHtmlInner(m);
}
} finally {
finance = saved;
}
return '';
}
 
(function initFundsUi() {
FUND_PILL_IDS.forEach(id => { const b = document.getElementById(id); if (b) b.addEventListener('click', openFundsModal); });
document.getElementById('finSettingsFundsBtn').addEventListener('click', openFundsModal);
document.getElementById('closeFundsModalBtn').addEventListener('click', closeFundsModal);
document.getElementById('fundsModal').addEventListener('click', (e) => { if (e.target.id === 'fundsModal') closeFundsModal(); });
document.getElementById('fundNewBtn').addEventListener('click', () => openFundEdit(''));
document.getElementById('closeFundEditBtn').addEventListener('click', closeFundEdit);
document.getElementById('fundEditCancelBtn').addEventListener('click', closeFundEdit);
document.getElementById('fundEditModal').addEventListener('click', (e) => { if (e.target.id === 'fundEditModal') closeFundEdit(); });
document.getElementById('fundEditSaveBtn').addEventListener('click', saveFundEdit);
document.getElementById('fundEditDeleteBtn').addEventListener('click', deleteFundFromEdit);
document.getElementById('fundEditLeaveBtn').addEventListener('click', leaveFundFromEdit);
document.getElementById('closeFundSettleBtn').addEventListener('click', closeFundSettle);
document.getElementById('fundSettleCancelBtn').addEventListener('click', closeFundSettle);
document.getElementById('fundSettleSaveBtn').addEventListener('click', saveFundSettle);
document.getElementById('fundSettleModal').addEventListener('click', (e) => { if (e.target.id === 'fundSettleModal') closeFundSettle(); });
document.getElementById('fundSettleAmount').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveFundSettle(); } });
document.getElementById('expenseAmountInput').addEventListener('input', () => { if (fundSplitFund.expense) fundSplitHint('expense'); });
document.getElementById('checkoutAmountInput').addEventListener('input', () => { if (fundSplitFund.checkout) fundSplitHint('checkout'); });
document.getElementById('checkoutPrivateInput').addEventListener('input', () => { if (fundSplitFund.checkout) fundSplitHint('checkout'); });
document.getElementById('checkoutFundSelect').addEventListener('change', (e) => {
checkoutFundId = e.target.value;
document.getElementById('checkoutPrivateInput').value = '';
fundCheckoutSplitUi();
updateCheckoutBudgetHint();
});
})();

(window.PINN_PARTS = window.PINN_PARTS || []).push('funds');

;
/* js/pantry.js */




let pantryGroupMode = 'category';
let pantryFilterLocation = '';
let pantryFilterCategory = '';
let pantryOnlyLow = false;
let pantryOnlyExpiring = false;
let pantrySearch = '';
let pantryEditId = null;
let pantryDraft = null;


const UNIT_FORMS = [
['St\u00fcck', 'St\u00fcck'], ['Dose', 'Dosen'], ['Packung', 'Packungen'], ['Flasche', 'Flaschen'], ['Kiste', 'Kisten'], ['Rolle', 'Rollen'],
['Tube', 'Tuben'], ['Glas', 'Gl\u00e4ser'], ['T\u00fcte', 'T\u00fcten'], ['Tafel', 'Tafeln'], ['Schachtel', 'Schachteln'], ['Beutel', 'Beutel'],
['Becher', 'Becher'], ['Spray', 'Sprays'], ['Spr\u00fchflasche', 'Spr\u00fchflaschen'], ['Paket', 'Pakete'], ['Karton', 'Kartons'],
['Sack', 'S\u00e4cke'], ['Netz', 'Netze'], ['Bund', 'Bund'], ['Kopf', 'K\u00f6pfe'], ['Zehe', 'Zehen'], ['Scheibe', 'Scheiben'],
['Stange', 'Stangen'], ['Kanister', 'Kanister'], ['Eimer', 'Eimer'], ['Riegel', 'Riegel'], ['Kapsel', 'Kapseln'],
['Tablette', 'Tabletten'], ['Portion', 'Portionen'], ['Pad', 'Pads'], ['Tab', 'Tabs'], ['Kasten', 'K\u00e4sten'], ['Box', 'Boxen'],
['Topf', 'T\u00f6pfe'], ['Schale', 'Schalen'], ['Laib', 'Laibe'], ['Brot', 'Brote'], ['Sixpack', 'Sixpacks'], ['Tr\u00e4ger', 'Tr\u00e4ger'],
['Fl\u00e4schchen', 'Fl\u00e4schchen'], ['P\u00e4ckchen', 'P\u00e4ckchen'], ['D\u00f6schen', 'D\u00f6schen'], ['Pck', 'Pck'], ['Pkg', 'Pkg'], ['Fl.', 'Fl.'], ['Stk', 'Stk'], ['Stk.', 'Stk.'],
['can', 'cans'], ['tin', 'tins'], ['pack', 'packs'], ['package', 'packages'], ['packet', 'packets'], ['bottle', 'bottles'], ['jar', 'jars'],
['box', 'boxes'], ['bag', 'bags'], ['roll', 'rolls'], ['tube', 'tubes'], ['piece', 'pieces'], ['carton', 'cartons'], ['crate', 'crates'],
['loaf', 'loaves'], ['bar', 'bars'], ['bunch', 'bunches'], ['head', 'heads'], ['clove', 'cloves'], ['tub', 'tubs'], ['pot', 'pots'],
['boîte', 'boîtes'], ['paquet', 'paquets'], ['bouteille', 'bouteilles'], ['rouleau', 'rouleaux'], ['sachet', 'sachets'], ['pièce', 'pièces'],
['canette', 'canettes'], ['brique', 'briques'], ['tablette', 'tablettes'], ['barquette', 'barquettes'], ['flacon', 'flacons'],
['lata', 'latas'], ['paquete', 'paquetes'], ['botella', 'botellas'], ['bote', 'botes'], ['frasco', 'frascos'], ['rollo', 'rollos'],
['bolsa', 'bolsas'], ['caja', 'cajas'], ['tubo', 'tubos'], ['pieza', 'piezas'], ['tarro', 'tarros'], ['barra', 'barras'],
];
const UNIT_MEASURES = new Set(['g', 'gr', 'gramm', 'kg', 'kilo', 'kilogramm', 'mg', 'ml', 'cl', 'dl', 'l', 'lt', 'liter', 'litre', 'litres', 'litro', 'litros',
'oz', 'lb', 'lbs', 'fl oz', 'pint', 'pints', 'cup', 'cups', 'tasse', 'tasses', 'taza', 'tazas', 'el', 'tl', 'msp', 'prise', 'prisen', 'tbsp', 'tsp', 'pinch',
'cs', 'cc', 'cda', 'cdta', 'pizca', 'pincée', 'm', 'cm', 'mm', 'meter', 'qm', 'm²', 'kwh', 'wh', '%']);
const UNIT_SG = new Map(), UNIT_PL = new Map();
UNIT_FORMS.forEach(([sg, pl]) => { UNIT_SG.set(sg.toLowerCase(), [sg, pl]); UNIT_PL.set(pl.toLowerCase(), [sg, pl]); });
function unitIsMeasure(unit) { return UNIT_MEASURES.has(String(unit || '').trim().toLowerCase().replace(/\.$/, '')); }

function unitKey(unit) {
const u = String(unit || '').trim().replace(/\((?:n|en|e|s|es|er|x)\)$/i, '').trim().toLowerCase();
const f = UNIT_SG.get(u) || UNIT_PL.get(u);
return f ? f[0].toLowerCase() : u;
}
function keepCase(src, word) {
const c = String(src || '').charAt(0);
return c && c === c.toUpperCase() && c !== c.toLowerCase() ? word.charAt(0).toUpperCase() + word.slice(1) : word.charAt(0).toLowerCase() + word.slice(1);
}
function unitForCount(unit, n) {
const raw = String(unit || '').trim();
if (!raw || unitIsMeasure(raw)) return raw;
const one = Number(n) === 1;
const paren = raw.match(/^(.*?)\s*\(([a-z\u00e4\u00f6\u00fc\u00e9]{1,3})\)$/i);
if (paren) {
const f = UNIT_SG.get(paren[1].trim().toLowerCase());
if (f) return stdUnit(f[0], n) || keepCase(raw, one ? f[0] : f[1]);
return one ? paren[1].trim() : paren[1].trim() + paren[2];
}
const low = raw.toLowerCase();
const f = UNIT_SG.get(low) || UNIT_PL.get(low);

if (f) return stdUnit(f[0], n) || keepCase(raw, one ? f[0] : f[1]);

if (!one && /^[A-Z\u00c4\u00d6\u00dc][a-z\u00e4\u00f6\u00fc\u00df]+$/.test(raw)) {
if (/e$/.test(raw)) return raw + 'n';
if (/(ung|heit|keit)$/.test(raw)) return raw + 'en';
}
return raw;
}

function qtyPretty(text) {
const t = String(text || '').trim();
if (!t) return { num: '', unit: '', measure: false, full: '' };
const p = parseShoppingQtyParts(t);
if (!p || !p.unit) return { num: t, unit: '', measure: false, full: t };
const unit = unitForCount(p.unit, p.min === p.max ? p.min : 2);
const num = t.slice(0, t.length - p.unit.length).trim();
return { num, unit, measure: unitIsMeasure(unit), full: num + ' ' + unit };
}
function fmtQtyUnit(n, unit) { const v = Math.round((Number(n) || 0) * 100) / 100; return fmtPantryNum(v) + (unit ? ' ' + unitForCount(unit, v) : ''); }
function pantryNum(v) {
if (v === null || v === undefined || v === '') return null;
const n = parseFloat(String(v).replace(',', '.'));
return isNaN(n) ? null : n;
}
function fmtPantryNum(n) {
const r = Math.round((Number(n) || 0) * 100) / 100;
return numDec(String(r));
}
function pantryCategory(id) { id = PINN_VOCAB.value('pantryCategory', id); return pantryCategories.find(c => c.id === id) || pantryCategories.find(c => c.id === 'other') || { id: 'other', label: 'Sonstiges', icon: '📦' }; }
function pantryLocation(id) { return pantryLocations.find(c => c.id === id) || null; }
function pantryIsLow(p) { const min = pantryNum(p.minQty); return min !== null && min > 0 && (pantryNum(p.qty) || 0) < min; }
function pantryStockText(p) { return fmtQtyUnit(pantryNum(p.qty) || 0, p.unit); }
function pantryNameKey(name) { return String(name || '').trim().toLowerCase(); }
function pantryTargetLists(p) {
const ids = (p.stores || []).filter(id => getShoppingList(id));
if (ids.length) return ids;

const mainShop = shoppingMainShopId();
if (mainShop && getShoppingList(mainShop)) return [mainShop];
return [SHOPPING_MEAL_LIST_ID];
}
function pantryNeedText(p) {
const need = Math.max((pantryNum(p.minQty) || 0) - (pantryNum(p.qty) || 0), 0);
const amount = need > 0 ? Math.ceil(need * 100) / 100 : 1;
return fmtQtyUnit(amount, p.unit);
}

function pantryItemForShopping(it) {
if (!it) return null;
if (it.pantryId) { const p = pantryItems.find(x => x.id === it.pantryId); if (p) return p; }
const key = pantryNameKey(it.name);
return key ? pantryItems.find(x => pantryNameKey(x.name) === key) || null : null;
}

function syncPantryToShopping() {
let changed = false;
let list = shoppingItems.slice();
pantryItems.forEach(p => {
const linked = list.filter(it => it.pantryId === p.id);
if (pantryIsLow(p)) {
if (linked.some(it => it.done)) return; 
const targets = pantryTargetLists(p);
const needText = pantryNeedText(p);
targets.forEach(listId => {
const onList = linked.find(it => itemListId(it) === listId);
if (!onList) {
list.push({ id: 'si' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7), name: p.name, qty: needText, note: '', done: false, createdAt: Date.now(), listId, pantryId: p.id, auto: true });
changed = true;
} else if (onList.auto && (onList.qty !== needText || onList.name !== p.name)) {
list = list.map(x => x.id === onList.id ? { ...x, qty: needText, name: p.name } : x);
changed = true;
}
});

const drop = new Set(linked.filter(it => it.auto && !it.done && !targets.includes(itemListId(it))).map(it => it.id));
if (drop.size) { list = list.filter(x => !drop.has(x.id)); changed = true; }
} else {

const drop = new Set(linked.filter(it => it.auto && !it.done).map(it => it.id));
if (drop.size) { list = list.filter(x => !drop.has(x.id)); changed = true; }
}
});

list = list.map(it => {
if (it.pantryId && !pantryItems.some(p => p.id === it.pantryId)) { changed = true; const { pantryId, auto, ...rest } = it; return rest; }
return it;
});
if (changed) shoppingItems = list;
return changed;
}

function removePantrySiblings(items) {
const drop = new Set();
items.forEach(it => {
if (!it.pantryId) return;
shoppingItems.forEach(x => { if (x.pantryId === it.pantryId && x.id !== it.id && !x.done) drop.add(x.id); });
});
if (drop.size) shoppingItems = shoppingItems.filter(x => !drop.has(x.id));
}





function pantryQtyFromShopping(parts, pantryUnit) {
const val = parts && parts.max > 0 ? parts.max : 1;
const fromRaw = parts ? String(parts.unit || '').trim() : '';
const toRaw = String(pantryUnit || '').trim();
if (!fromRaw || !toRaw) return { amount: val };
if (unitKey(fromRaw) === unitKey(toRaw)) return { amount: val };
const alias = { lt: 'l', ltr: 'l' };
const from = recipeUnitAt(fromRaw) || recipeUnitAt(alias[fromRaw.toLowerCase()]);
const to = recipeUnitAt(toRaw);
if (!from || !to) return null;
const family = { g: 'w', kg: 'w', mg: 'w', ml: 'v', l: 'v' };
const base = { g: 1, kg: 1000, mg: 0.001, ml: 1, l: 1000 };
if (!family[from.unit] || family[from.unit] !== family[to.unit]) return null;
const factor = (base[from.unit] * (from.to || 1)) / (base[to.unit] * (to.to || 1));
return { amount: Math.round(val * factor * 1000) / 1000 };
}





function bookPurchasedIntoPantry(items) {
const add = new Map();
const fresh = [];
let skipped = 0;
items.forEach(it => {
if (!it) return;
const parts = parseShoppingQtyParts(it.qty || '');
let p = pantryItemForShopping(it);
if (!p) {
const name = String(it.name || '').trim().slice(0, 80);
if (!name) return;
p = fresh.find(x => pantryNameKey(x.name) === pantryNameKey(name));
if (!p) {
const unit = parts ? String(parts.unit || '').trim().slice(0, 20) : '';
const cat = typeof shoppingItemCategory === 'function' ? shoppingItemCategory(it) : 'other';
p = {
id: 'pv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
name, qty: 0, unit, minQty: null, category: pantryCategory(cat).id, location: '',
stores: [], note: '', bestBefore: '', barcodes: [], updatedAt: Date.now(),
};
fresh.push(p);
}
}
const conv = pantryQtyFromShopping(parts, p.unit);
if (!conv) { skipped++; return; }
add.set(p.id, (add.get(p.id) || 0) + conv.amount);
});
if (!add.size) return { booked: 0, skipped };
const created = fresh.filter(p => add.has(p.id));
created.forEach(p => { p.qty = Math.round(add.get(p.id) * 100) / 100; });
pantryItems = pantryItems.map(p => add.has(p.id)
? { ...p, qty: Math.round(((pantryNum(p.qty) || 0) + add.get(p.id)) * 100) / 100, updatedAt: Date.now() }
: p).concat(created);

const ids = new Set(add.keys());
const boughtIds = new Set(items.map(it => it.id));
shoppingItems = shoppingItems.filter(x => !(x.pantryId && ids.has(x.pantryId) && !boughtIds.has(x.id) && x.auto && !x.done));
if (currentView === 'pantry') setTimeout(renderPantry, 0);
return { booked: add.size, skipped };
}
function pantryCommit() {
syncPantryToShopping();
persistState();
renderPantry();
if (currentView === 'lists') renderShoppingList();
}
 
function renderPantryFilters() {
const locSel = document.getElementById('pantryLocationFilter');
const catSel = document.getElementById('pantryCategoryFilter');
locSel.innerHTML = '<option value="">' + escapeHtml(tk('pantry.allPlaces')) + '</option>' + pantryLocations.map(l => `<option value="${escapeHtml(l.id)}">${escapeHtml((l.icon ? l.icon + ' ' : '') + i18nT(l.label))}</option>`).join('');
catSel.innerHTML = '<option value="">' + escapeHtml(tk('pantry.allCategories')) + '</option>' + pantryCategories.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</option>`).join('');
if (pantryFilterLocation && !pantryLocation(pantryFilterLocation)) pantryFilterLocation = '';
if (pantryFilterCategory && !pantryCategories.some(c => c.id === pantryFilterCategory)) pantryFilterCategory = '';
locSel.value = pantryFilterLocation;
catSel.value = pantryFilterCategory;
document.querySelectorAll('.pantry-group-btn').forEach(b => {
const active = b.dataset.pgroup === pantryGroupMode;
b.classList.toggle('bg-pine', active);
b.classList.toggle('text-white', active);
b.classList.toggle('text-ink/60', !active);
});
document.getElementById('pantryLowToggle').classList.toggle('active', pantryOnlyLow);
document.getElementById('pantryExpToggle').classList.toggle('active', pantryOnlyExpiring);
}
function pantryRowHtml(p) {
const low = pantryIsLow(p);
const loc = pantryLocation(p.location);
const cat = pantryCategory(p.category);
const onList = shoppingItems.some(it => it.pantryId === p.id && !it.done);
const inCart = shoppingItems.some(it => it.pantryId === p.id && it.done);
const min = pantryNum(p.minQty);
const meta = [];
if (pantryGroupMode !== 'category') meta.push(`${cat.icon || ''} ${i18nT(cat.label)}`);
if (pantryGroupMode !== 'location' && loc) meta.push(`${loc.icon || ''} ${i18nT(loc.label)}`);
if (min !== null && min > 0) meta.push(tk('pantry.minShort', { qty: fmtQtyUnit(min, p.unit) }));
const expD = pantryExpiryDays(p);
if (expD !== null && expD > pantrySettings.mhdDays) meta.push(tk('pantry.bestBeforeShort', { date: pantryShortDate(p.bestBefore) }));
const expPill = pantryExpiryPillHtml(p);
return `
    <div class="pantry-row flex items-stretch rounded-xl border ${low ? 'border-red-200' : 'border-ink/10'} bg-white overflow-hidden" data-id="${escapeHtml(p.id)}">
      <div class="w-1.5 shrink-0 ${low ? 'pantry-low-bar' : 'bg-transparent'}"></div>
      <button type="button" class="pantry-open flex-1 min-w-0 text-left px-3 py-2.5">
        <div class="flex items-center gap-1.5 min-w-0">
          <span class="font-medium text-sm truncate">${escapeHtml(p.name)}</span>
          ${expPill}
          ${onList ? '<span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-pine/10 text-pine whitespace-nowrap">' + escapeHtml(tk('pantry.onList')) + '</span>' : ''}
          ${inCart ? '<span class="shrink-0 text-[10px] px-1.5 py-0.5 rounded-full bg-pine/10 text-pine whitespace-nowrap">' + escapeHtml(tk('pantry.inCart')) + '</span>' : ''}
        </div>
        ${meta.length || p.note ? `<div class="text-[11px] text-ink/45 truncate mt-0.5">${escapeHtml([...meta, p.note || ''].filter(Boolean).join(' · '))}</div>` : ''}
      </button>
      <div class="flex items-center gap-1 pr-2 shrink-0">
        <button type="button" class="pantry-step pantry-minus w-8 h-8 rounded-full border border-ink/15 text-ink/60 hover:text-pine hover:border-pine grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('shop.oneLess'))}">−</button>
        <span class="min-w-[3.5rem] text-center text-sm font-semibold ${low ? 'text-red-600' : ''}">${escapeHtml(pantryStockText(p))}</span>
        <button type="button" class="pantry-step pantry-plus w-8 h-8 rounded-full border border-ink/15 text-ink/60 hover:text-pine hover:border-pine grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('shop.oneMore'))}">+</button>
      </div>
    </div>`;
}
function renderPantry() {
const section = document.getElementById('pantrySection');
if (!section) return;
renderPantryFilters();
const listEl = document.getElementById('pantryList');
const emptyEl = document.getElementById('pantryEmpty');
const lowInfo = document.getElementById('pantryLowInfo');
const search = pantryNameKey(pantrySearch);
const lowAll = pantryItems.filter(pantryIsLow);
lowInfo.classList.toggle('hidden', !lowAll.length);
lowInfo.textContent = lowAll.length
? tk('pantry.lowInfo', { n: lowAll.length })
: '';
const expAll = pantryItems.filter(pantryIsExpiring);
const expInfo = document.getElementById('pantryExpInfo');
const expBad = expAll.filter(p => pantryExpiryDays(p) < 0).length;
const expSoon = expAll.length - expBad;
expInfo.classList.toggle('hidden', !expAll.length);
expInfo.classList.toggle('bad', expBad > 0);
document.getElementById('pantryExpInfoText').textContent = expAll.length
? '⏳ ' + [expBad ? tk('pantry.expiredN', { n: expBad }) : '', expSoon ? tk('pantry.expiringN', { n: expSoon }) : ''].filter(Boolean).join(' · ')
: '';
const items = pantryItems.filter(p =>
(!pantryFilterLocation || p.location === pantryFilterLocation) &&
(!pantryFilterCategory || pantryCategory(p.category).id === pantryFilterCategory) &&
(!pantryOnlyLow || pantryIsLow(p)) &&
(!pantryOnlyExpiring || pantryIsExpiring(p)) &&
(!search || pantryNameKey(p.name).includes(search) || pantryNameKey(p.note).includes(search)))
.sort((a, b) => (a.name || '').localeCompare(b.name || '', 'de', { sensitivity: 'base' }));
if (!items.length) {
listEl.innerHTML = '';
emptyEl.innerHTML = PinnUI.state({ icon: '🧺', text: escapeHtml(pantryItems.length ? tk('pantry.noneSelected') : tk('pantry.empty')) });
emptyEl.classList.remove('hidden');
return;
}
emptyEl.classList.add('hidden');
let groups;
if (pantryGroupMode === 'expiry') {
const dOf = p => pantryExpiryDays(p);
const byDate = (a, b) => (dOf(a) ?? 99999) - (dOf(b) ?? 99999) || (a.name || '').localeCompare(b.name || '', 'de', { sensitivity: 'base' });
groups = [
{ title: tk('pantry.group.expired'), icon: '⚠️', test: d => d !== null && d < 0 },
{ title: tk('pantry.group.todayTomorrow'), icon: '⏳', test: d => d !== null && d >= 0 && d <= 1 },
{ title: tk('pantry.group.next7'), icon: '🗓️', test: d => d !== null && d >= 2 && d <= 7 },
{ title: tk('pantry.group.later'), icon: '✅', test: d => d !== null && d > 7 },
{ title: tk('pantry.group.noBestBefore'), icon: '❔', test: d => d === null },
].map(g => ({ title: g.title, icon: g.icon, items: items.filter(p => g.test(dOf(p))).sort(byDate) })).filter(g => g.items.length);
} else if (pantryGroupMode === 'alpha') {
const map = new Map();
items.forEach(p => {
const letter = (p.name || '#').trim().charAt(0).toUpperCase().replace(/[\u00c4\u00d6\u00dc]/, m => ({ '\u00c4': 'A', '\u00d6': 'O', '\u00dc': 'U' })[m]) || '#';
const key = /[A-Z]/.test(letter) ? letter : '#';
if (!map.has(key)) map.set(key, []);
map.get(key).push(p);
});
groups = [...map.entries()].sort((a, b) => a[0].localeCompare(b[0])).map(([k, v]) => ({ title: k, icon: '', items: v }));
} else if (pantryGroupMode === 'location') {
groups = [...pantryLocations, { id: '', label: tk('pantry.noPlace'), icon: '❔' }]
.map(l => ({ title: i18nT(l.label), icon: l.icon, items: items.filter(p => (l.id ? p.location === l.id : !pantryLocation(p.location))) }))
.filter(g => g.items.length);
} else {
groups = pantryCategories
.map(c => ({ title: i18nT(c.label), icon: c.icon, items: items.filter(p => pantryCategory(p.category).id === c.id) }))
.filter(g => g.items.length);
}
listEl.innerHTML = groups.map(g => `
    <div>
      <h3 class="text-xs uppercase tracking-wide text-ink/40 mb-2 flex items-center gap-1.5">${g.icon ? `<span class="text-sm">${escapeHtml(g.icon)}</span>` : ''}${escapeHtml(g.title)}<span class="text-ink/30 normal-case tracking-normal">· ${g.items.length}</span></h3>
      <div class="flex flex-col gap-1.5">${g.items.map(pantryRowHtml).join('')}</div>
    </div>`).join('');
listEl.querySelectorAll('.pantry-row').forEach(row => {
const id = row.dataset.id;
row.querySelector('.pantry-open').addEventListener('click', () => openPantryItemModal(id));
row.querySelector('.pantry-minus').addEventListener('click', () => pantryAdjust(id, -1));
row.querySelector('.pantry-plus').addEventListener('click', () => pantryAdjust(id, 1));
});
}
function pantryStepSize(unit) {
const u = String(unit || '').trim().toLowerCase();
if (u === 'g' || u === 'ml') return 50;
if (u === 'kg' || u === 'l') return 0.5;
return 1;
}
function pantryAdjust(id, dir) {
pantryItems = pantryItems.map(p => {
if (p.id !== id) return p;
const next = Math.max(0, Math.round(((pantryNum(p.qty) || 0) + dir * pantryStepSize(p.unit)) * 100) / 100);
return { ...p, qty: next, bestBefore: next > 0 ? (p.bestBefore || '') : '', updatedAt: Date.now() };
});
const p = pantryItems.find(x => x.id === id);
const wasOn = shoppingItems.some(it => it.pantryId === id && !it.done);
pantryCommit();
const isOn = shoppingItems.some(it => it.pantryId === id && !it.done);
if (p && !wasOn && isOn) finShowToast(tk('pantry.lowToast', { name: p.name }));
}
 
function renderPantryChips(containerId, list, selectedId, onSelect) {
const wrap = document.getElementById(containerId);
wrap.innerHTML = list.map(c => `
    <button type="button" class="pantry-chip px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 transition ${c.id === selectedId ? 'active' : ''}" data-id="${escapeHtml(c.id)}">${escapeHtml((c.icon ? c.icon + ' ' : '') + i18nT(c.label))}</button>`).join('');
wrap.querySelectorAll('.pantry-chip').forEach(b => b.addEventListener('click', () => {
wrap.querySelectorAll('.pantry-chip').forEach(x => x.classList.toggle('active', x === b));
onSelect(b.dataset.id);
}));
}
function renderPantryStorePicker() {
const wrap = document.getElementById('pantryStorePicker');
wrap.innerHTML = allShoppingLists().map(list => {
const active = pantryDraft.stores.includes(list.id);
return `
      <label class="plan-list-chip relative flex flex-col items-center gap-1 rounded-xl border border-ink/10 px-1.5 py-2.5 text-center cursor-pointer select-none ${active ? 'active' : ''}">
        <input type="checkbox" class="pantry-store-cb" value="${escapeHtml(list.id)}" ${active ? 'checked' : ''} style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" />
        <span class="plan-check absolute top-1 right-1 w-4 h-4 rounded-full bg-pine text-white grid place-items-center text-[10px] leading-none">✓</span>
        ${shoppingListLogoHtml(list, 30)}
        <span class="text-[11px] leading-tight w-full truncate">${escapeHtml(list.name || '')}</span>
      </label>`;
}).join('');
wrap.querySelectorAll('.pantry-store-cb').forEach(cb => cb.addEventListener('change', () => {
if (cb.checked) { if (!pantryDraft.stores.includes(cb.value)) pantryDraft.stores.push(cb.value); }
else pantryDraft.stores = pantryDraft.stores.filter(x => x !== cb.value);
cb.closest('.plan-list-chip').classList.toggle('active', cb.checked);
}));
}
function openPantryItemModal(id = null) {
const p = id ? pantryItems.find(x => x.id === id) : null;
pantryEditId = p ? p.id : null;
pantryDraft = {
category: p ? pantryCategory(p.category).id : (pantryFilterCategory || (pantryCategories[0] && pantryCategories[0].id) || 'other'),
location: p ? (p.location || '') : (pantryFilterLocation || ''),
stores: p ? (p.stores || []).filter(x => getShoppingList(x)) : [],
barcodes: p && Array.isArray(p.barcodes) ? [...p.barcodes] : [],
};
document.getElementById('pantryItemModalTitle').textContent = p ? tk('pantry.item.editTitle') : tk('pantry.item.newTitle');
document.getElementById('pantryNameInput').value = p ? p.name : '';
document.getElementById('pantryQtyInput').value = p ? fmtPantryNum(pantryNum(p.qty) || 0) : '1';
document.getElementById('pantryUnitInput').value = p ? (p.unit || '') : '';
const min = p ? pantryNum(p.minQty) : null;
document.getElementById('pantryMinInput').value = min !== null && min > 0 ? fmtPantryNum(min) : '';
document.getElementById('pantryNoteInput').value = p ? (p.note || '') : '';
document.getElementById('pantryBestBeforeInput').value = p && pantryIsoValid(p.bestBefore) ? p.bestBefore : '';
renderPantryBarcodeList();
document.getElementById('pantryItemError').classList.add('hidden');
document.getElementById('deletePantryItemBtn').classList.toggle('hidden', !p);
document.getElementById('savePantryItemBtn').textContent = p ? tk('common.save') : tk('common.create');
renderPantryChips('pantryCategoryPicker', pantryCategories, pantryDraft.category, v => { pantryDraft.category = v; });
renderPantryChips('pantryLocationPicker', pantryLocations, pantryDraft.location, v => { pantryDraft.location = v; });
renderPantryStorePicker();
document.getElementById('pantryItemModal').classList.remove('hidden');
if (!p && !isMobile()) setTimeout(() => document.getElementById('pantryNameInput').focus(), 50);
armModalSnapshot('pantryItemModal');
}
function closePantryItemModal() {
document.getElementById('pantryItemModal').classList.add('hidden');
pantryEditId = null;
pantryDraft = null;
}
function savePantryItemFromModal() {
const name = document.getElementById('pantryNameInput').value.trim();
const err = document.getElementById('pantryItemError');
if (!name) { err.textContent = tk('common.needName'); err.classList.remove('hidden'); return; }
const dup = pantryItems.find(x => x.id !== pantryEditId && pantryNameKey(x.name) === pantryNameKey(name));
if (dup) { err.textContent = tk('pantry.duplicate', { name: dup.name }); err.classList.remove('hidden'); return; }
const qty = Math.max(0, pantryNum(document.getElementById('pantryQtyInput').value) || 0);
const minRaw = pantryNum(document.getElementById('pantryMinInput').value);
const data = {
name,
qty,
unit: document.getElementById('pantryUnitInput').value.trim(),
minQty: minRaw !== null && minRaw > 0 ? minRaw : null,
category: pantryDraft.category,
location: pantryDraft.location,
stores: [...pantryDraft.stores],
note: document.getElementById('pantryNoteInput').value.trim(),
bestBefore: '',
barcodes: [...(pantryDraft.barcodes || [])],
updatedAt: Date.now(),
};
const bb = document.getElementById('pantryBestBeforeInput').value;
data.bestBefore = qty > 0 && pantryIsoValid(bb) ? bb : '';
if (pantryEditId) pantryItems = pantryItems.map(x => x.id === pantryEditId ? { ...x, ...data } : x);
else pantryItems = [...pantryItems, { id: 'pv' + Date.now().toString(36) + Math.random().toString(36).slice(2, 6), ...data }];
closePantryItemModal();
pantryCommit();
pantryScheduleExpiryCheck();
}
function deletePantryItemFromModal() {
const p = pantryItems.find(x => x.id === pantryEditId);
if (!p) return;
undoBegin(p.name);
const id = p.id;
pantryItems = pantryItems.filter(x => x.id !== id);

shoppingItems = shoppingItems.filter(it => !(it.pantryId === id && it.auto && !it.done));
closePantryItemModal();
pantryCommit();
}
 
let pantrySettingsDraft = null;
function openPantrySettings() {
pantrySettingsDraft = { locations: pantryLocations.map(x => ({ ...x })), categories: pantryCategories.map(x => ({ ...x })) };
renderPantrySettingsEditors();
document.getElementById('pantryExpiryDaysSelect').value = String(pantrySettings.mhdDays);
document.getElementById('pantrySettingsModal').classList.remove('hidden');
armModalSnapshot('pantrySettingsModal');
}
function closePantrySettings() {
document.getElementById('pantrySettingsModal').classList.add('hidden');
pantrySettingsDraft = null;
}
function renderPantrySettingsEditors() {
[['locations', 'pantryLocationEditor'], ['categories', 'pantryCategoryEditor']].forEach(([key, elId]) => {
const wrap = document.getElementById(elId);
wrap.innerHTML = pantrySettingsDraft[key].map((c, i) => `
      <div class="flex items-center gap-2" data-idx="${i}">
        ${sympInput(c.icon, tk('lists.modal.icon'))}
        <input type="text" data-field="label" value="${escapeHtml(i18nT(c.label || ''))}" maxlength="40" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-base" aria-label="${escapeHtml(tk('common.name'))}" />
        ${c.id === 'other' && key === 'categories' ? '<span class="w-8 shrink-0"></span>' : `<button type="button" data-action="delete" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('common.delete'))}">×</button>`}
      </div>`).join('');
wrap.querySelectorAll('[data-idx]').forEach(row => {
const i = Number(row.dataset.idx);
row.querySelectorAll('input[data-field]').forEach(inp => inp.addEventListener('input', () => { pantrySettingsDraft[key][i][inp.dataset.field] = inp.value; }));
const del = row.querySelector('[data-action="delete"]');
if (del) del.addEventListener('click', () => {
const item = pantrySettingsDraft[key][i];
const field = key === 'locations' ? 'location' : 'category';
const used = pantryItems.filter(p => p[field] === item.id).length;
if (used && !confirm(tk(key === 'locations' ? 'pantry.settings.confirmDeletePlace' : 'pantry.settings.confirmDeleteCat', { name: i18nT(item.label), n: used, other: i18nT(pantryCategory('other').label) }))) return;
pantrySettingsDraft[key].splice(i, 1);
renderPantrySettingsEditors();
});
});
});
}
function savePantrySettings() {
const clean = arr => arr.map(c => ({ ...c, label: String(c.label || '').trim(), icon: String(c.icon || '').trim() })).filter(c => c.label);
const locs = clean(pantrySettingsDraft.locations);
const cats = clean(pantrySettingsDraft.categories);
if (!cats.some(c => c.id === 'other')) cats.push({ id: 'other', label: 'Sonstiges', icon: '📦' });
pantryLocations = locs;
pantryCategories = cats;
const locIds = new Set(locs.map(l => l.id));
const catIds = new Set(cats.map(c => c.id));
pantryItems = pantryItems.map(p => ({ ...p, location: locIds.has(p.location) ? p.location : '', category: catIds.has(p.category) ? p.category : 'other' }));
pantrySettings = normalizePantrySettings({ ...pantrySettings, mhdDays: document.getElementById('pantryExpiryDaysSelect').value });
closePantrySettings();
pantryCommit();
pantryScheduleExpiryCheck();
}
 
document.getElementById('openPantryItemBtn').addEventListener('click', () => openPantryItemModal());
document.getElementById('openPantrySettingsBtn').addEventListener('click', openPantrySettings);
document.getElementById('pantrySearchInput').addEventListener('input', (e) => { pantrySearch = e.target.value; renderPantry(); });
document.getElementById('pantryLowToggle').addEventListener('click', () => { pantryOnlyLow = !pantryOnlyLow; renderPantry(); });
document.getElementById('pantryLocationFilter').addEventListener('change', (e) => { pantryFilterLocation = e.target.value; renderPantry(); });
document.getElementById('pantryCategoryFilter').addEventListener('change', (e) => { pantryFilterCategory = e.target.value; renderPantry(); });
document.querySelectorAll('.pantry-group-btn').forEach(b => b.addEventListener('click', () => { pantryGroupMode = b.dataset.pgroup; renderPantry(); }));
document.getElementById('closePantryItemBtn').addEventListener('click', () => attemptCloseModal('pantryItemModal', closePantryItemModal));
document.getElementById('cancelPantryItemBtn').addEventListener('click', () => attemptCloseModal('pantryItemModal', closePantryItemModal));
wireModalOutsideClick('pantryItemModal', closePantryItemModal);
document.getElementById('savePantryItemBtn').addEventListener('click', savePantryItemFromModal);
document.getElementById('deletePantryItemBtn').addEventListener('click', deletePantryItemFromModal);
document.getElementById('pantryNameInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); document.getElementById('pantryQtyInput').focus(); } });
document.querySelectorAll('#pantryItemModal [data-step]').forEach(btn => {
btn.addEventListener('pointerdown', (e) => e.preventDefault());
btn.addEventListener('click', () => {
const input = document.getElementById(btn.dataset.target);
const step = pantryStepSize(document.getElementById('pantryUnitInput').value);
const cur = pantryNum(input.value) || 0;
const next = Math.max(0, Math.round((cur + Number(btn.dataset.step) * step) * 100) / 100);
input.value = (input.id === 'pantryMinInput' && next === 0) ? '' : fmtPantryNum(next);
});
});
document.getElementById('closePantrySettingsBtn').addEventListener('click', () => attemptCloseModal('pantrySettingsModal', closePantrySettings));
document.getElementById('cancelPantrySettingsBtn').addEventListener('click', () => attemptCloseModal('pantrySettingsModal', closePantrySettings));
wireModalOutsideClick('pantrySettingsModal', closePantrySettings);
document.getElementById('savePantrySettingsBtn').addEventListener('click', savePantrySettings);
document.querySelectorAll('.pantry-add-btn').forEach(btn => btn.addEventListener('click', () => {
const key = btn.dataset.add;
pantrySettingsDraft[key].push({ id: (key === 'locations' ? 'loc' : 'cat') + Date.now().toString(36) + Math.random().toString(36).slice(2, 5), label: '', icon: key === 'locations' ? '📍' : '🏷️' });
renderPantrySettingsEditors();
const inputs = document.querySelectorAll(`#${key === 'locations' ? 'pantryLocationEditor' : 'pantryCategoryEditor'} input[data-field="label"]`);
const last = inputs[inputs.length - 1];
if (last) setTimeout(() => last.focus(), 30);
}));

(window.PINN_PARTS = window.PINN_PARTS || []).push('pantry');

;
/* js/barcodescan.js */


 
function pantryNormCode(raw) {
let c = String(raw || '').replace(/\D/g, '');
if (c.length === 12) c = '0' + c; 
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
if (i > 0 && runs[i - 1] < m * 2.5) return null; 
if (i + 59 < runs.length && runs[i + 59] < m * 2.5) return null; 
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
let cur = 0, len = 0; 
for (let x = 0; x < n; x++) {
if (dark[x] === cur) len++;
else { runs.push(len); cur = dark[x]; len = 1; }
}
runs.push(len);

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
 
const pantryScan = {
stream: null, track: null, timer: 0, idleTimer: 0, detector: null, detectorTried: false,
mode: 'in', paused: false, busy: false, last: '', lastAt: 0, canvas: null, ctx: null,
torch: false, current: null, lookupCache: new Map(), audio: null, wake: null,
};


function pantryScanAudioUnlock() {
try {
const C = window.AudioContext || window.webkitAudioContext;
if (!C) return;
if (!pantryScan.audio) pantryScan.audio = new C();
if (pantryScan.audio.state === 'suspended') pantryScan.audio.resume();
} catch (e) {   }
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
} catch (e) {   }
}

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
try { await video.play(); } catch (e) {   }
pantryScan.track = pantryScan.stream.getVideoTracks()[0] || null;
const torchBtn = document.getElementById('pantryScanTorch');
torchBtn.classList.add('hidden');
torchBtn.classList.remove('on');
pantryScan.torch = false;

if (pantryScan.track) torchBtn.classList.remove('hidden');
if (pantryScan.track) {
try { await pantryScan.track.applyConstraints({ advanced: [{ focusMode: 'continuous' }] }); } catch (e) {   }
try { await pantryScan.track.applyConstraints({ advanced: [{ exposureMode: 'continuous' }, { whiteBalanceMode: 'continuous' }] }); } catch (e) {   }
try {
const caps = pantryScan.track.getCapabilities ? pantryScan.track.getCapabilities() : {};
if (caps && caps.torch) torchBtn.classList.remove('hidden'); 
} catch (e) {   }
}
await pantryScanEnsureDetector();
pantryScanWake(true);
pantryScanArmIdle();
pantryScanLoop();
}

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
} catch (e) {   }
}
const hits = {};

for (const [part, side] of [[1, 1400], [0.7, 1200], [0.45, 1000], [0.3, 900]]) {
const sw = Math.round(iw * part), sh = Math.round(ih * part);
draw(Math.round((iw - sw) / 2), Math.round((ih - sh) / 2), sw, sh, side);
const res = PinnEan.scan(ctx.getImageData(0, 0, canvas.width, canvas.height), canvas.width, canvas.height);
if (res) {
const code = pantryNormCode(res.code);
if (code && pantryCodeValid(code)) hits[code] = (hits[code] || 0) + res.count;
}
await new Promise(r => setTimeout(r, 0)); 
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
if (pantryScan.stream) pantryScan.stream.getTracks().forEach(t => { try { t.stop(); } catch (e) {   } });
pantryScan.stream = null;
pantryScan.track = null;
const video = document.getElementById('pantryScanVideo');
if (video) { try { video.pause(); } catch (e) {   } video.srcObject = null; }
}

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
try { await pantryScanTick(); } catch (e) {   }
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
try { if (navigator.vibrate) navigator.vibrate(60); } catch (e) {   }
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

(window.PINN_PARTS = window.PINN_PARTS || []).push('barcodescan');

;
/* js/pantry2.js */




function pantryIsoValid(s) { return /^\d{4}-\d{2}-\d{2}$/.test(String(s || '')); }
function pantryDaysUntil(iso) {
if (!pantryIsoValid(iso)) return null;
const [y, m, d] = iso.split('-').map(Number);
const now = new Date();
const a = new Date(y, m - 1, d);
const b = new Date(now.getFullYear(), now.getMonth(), now.getDate());
return Math.round((a - b) / 86400000);
}
function pantryExpiryDays(p) {
if (!p || !pantryIsoValid(p.bestBefore) || (pantryNum(p.qty) || 0) <= 0) return null;
return pantryDaysUntil(p.bestBefore);
}
function pantryIsExpiring(p) { const d = pantryExpiryDays(p); return d !== null && d <= pantrySettings.mhdDays; }
function pantryExpiryLabel(d) {
if (d === null) return '';
if (d < -1) return tk('pantry.exp.since', { n: -d });
if (d === -1) return tk('pantry.exp.sinceYesterday');
if (d === 0) return tk('pantry.exp.today');
if (d === 1) return tk('pantry.exp.tomorrow');
return tk('pantry.exp.left', { n: d });
}
function pantryShortDate(iso) {
if (!pantryIsoValid(iso)) return '';
const [y, m, d] = iso.split('-').map(Number);
return new Date(y, m - 1, d).toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' });
}
function pantryExpiryPillHtml(p) {
const d = pantryExpiryDays(p);
if (d === null || d > pantrySettings.mhdDays) return '';
const cls = d < 0 ? 'pantry-exp-bad' : 'pantry-exp-soon';
return `<span class="pantry-exp-pill ${cls} shrink-0">⏳ ${escapeHtml(pantryExpiryLabel(d))}</span>`;
}

function pantryMergeBestBefore(p, iso) {
if (!pantryIsoValid(iso)) return (pantryNum(p.qty) || 0) > 0 ? (p.bestBefore || '') : '';
if ((pantryNum(p.qty) || 0) <= 0 || !pantryIsoValid(p.bestBefore)) return iso;
return iso < p.bestBefore ? iso : p.bestBefore;
}

let pantryCheckTimer = 0;
function pantryScheduleExpiryCheck() {
if (!pantryItems.some(pantryIsExpiring)) return;
clearTimeout(pantryCheckTimer);
pantryCheckTimer = setTimeout(() => {
if (!navigator.onLine || (typeof isCurrentUserGuest === 'function' && isCurrentUserGuest())) return;
apiFetch('/api/pinn/pantry/check', { method: 'POST' }).catch(() => {   });
}, 6000);
}
 
const PCOOK_UNITS = new Set(['g', 'gr', 'gramm', 'kg', 'kilo', 'mg', 'ml', 'l', 'liter', 'cl', 'dl', 'el', 'tl', 'msp', 'messerspitze', 'messerspitzen', 'prise', 'prisen', 'pck', 'p\u00e4ckchen', 'packung', 'packungen', 'pkg', 'dose', 'dosen', 'glas', 'gl\u00e4ser', 'becher', 'bund', 'st\u00fcck', 'stk', 'st', 'zehe', 'zehen', 'scheibe', 'scheiben', 'tasse', 'tassen', 'tropfen', 'handvoll', 'zweig', 'zweige', 'stiel', 'stiele', 'blatt', 'bl\u00e4tter', 'w\u00fcrfel', 'beutel', 'flasche', 'flaschen', 'kopf', 'k\u00f6pfe', 'stange', 'stangen', 'knolle', 'knollen', 't\u00fcte', 't\u00fcten', 'schuss', 'spritzer', 'cup', 'cups', 'tbsp', 'tsp', 'oz', 'lb', 'can', 'cans', 'pinch', 'clove', 'cloves']);
const PCOOK_STOP = new Set(['frisch', 'frische', 'frischer', 'frisches', 'gross', 'grosse', 'grosser', 'grosses', 'klein', 'kleine', 'kleiner', 'kleines', 'mittelgross', 'mittelgrosse', 'gehackt', 'gehackte', 'gehackter', 'gerieben', 'geriebene', 'geriebener', 'gewurfelt', 'gewurfelte', 'weich', 'weiche', 'kalt', 'kalte', 'kaltes', 'warm', 'warme', 'reif', 'reife', 'fein', 'feine', 'grob', 'grobe', 'getrocknet', 'getrocknete', 'gemahlen', 'gemahlene', 'geschalt', 'geschalte', 'zimmerwarm', 'zimmerwarme', 'etwas', 'evtl', 'und', 'oder', 'mit', 'vom', 'von', 'der', 'die', 'das', 'den', 'fur', 'zum', 'zur', 'nach', 'belieben', 'bio', 'tiefgekuhlt', 'tiefgekuhlte', 'ca', 'circa', 'gut', 'nicht', 'ohne', 'aus', 'dem', 'ein', 'eine', 'einer', 'fresh', 'large', 'small', 'chopped']);
const PCOOK_BASICS = new Set(['salz', 'pfeffer', 'wasser', 'leitungswasser', 'eiswurfel', 'salt', 'pepper', 'water']);

const PCOOK_CJK_BASICS = new Set(['\u76d0', '\u98df\u76d0', '\u6d77\u76d0', '\u767d\u7cd6', '\u7cd6', '\u7ec6\u7802\u7cd6', '\u767d\u7802\u7cd6', '\u51b0\u7cd6', '\u7ea2\u7cd6', '\u9171\u6cb9', '\u751f\u62bd', '\u8001\u62bd', '\u918b', '\u9999\u918b', '\u9648\u918b', '\u7c73\u918b', '\u767d\u918b', '\u6599\u9152', '\u9ec4\u9152', '\u8764\u6cb9', '\u98df\u7528\u6cb9', '\u6cb9', '\u690d\u7269\u6cb9', '\u83dc\u7c7d\u6cb9', '\u82b1\u751f\u6cb9', '\u7389\u7c73\u6cb9', '\u8272\u62c9\u6cb9', '\u9999\u6cb9', '\u829d\u9ebb\u6cb9', '\u9ebb\u6cb9', '\u6a44\u6984\u6cb9', '\u6c34', '\u6e05\u6c34', '\u6e29\u6c34', '\u5f00\u6c34', '\u996e\u7528\u6c34', '\u59dc', '\u751f\u59dc', '\u59dc\u7247', '\u8471', '\u5c0f\u8471', '\u8471\u82b1', '\u849c', '\u5927\u849c', '\u849c\u672b', '\u849c\u74e3', '\u80e1\u6912\u7c89', '\u767d\u80e1\u6912\u7c89', '\u9ed1\u80e1\u6912\u7c89', '\u82b1\u6912', '\u82b1\u6912\u7c89', '\u4e94\u9999\u7c89', '\u9e21\u7cbe', '\u5473\u7cbe', '\u9e21\u7c89', '\u6dc0\u7c89', '\u751f\u7c89', '\u7389\u7c73\u6dc0\u7c89', '\u5c0f\u82cf\u6253', '\u6ce1\u6253\u7c89']);
const PCOOK_CJK_TEST = /[\u3400-\u9fff]/;
const PCOOK_FORMS = ['zeh', 'zehe', 'zehen', 'wurfel', 'scheib', 'scheibe', 'scheiben', 'streifen', 'stuck', 'stucke', 'blatt', 'blatter', 'knoll', 'knolle'];
const PCOOK_SYN = { ei: 'eier' };
const PCOOK_OPTIONAL = /nach belieben|optional|zum garnieren|zum bestreuen|zum servieren|zum anbraten|zum braten|evtl\.?|n\. ?b\.|\u53ef\u9009|\u53ef\u4e0d\u653e|\u53ef\u7701\u7565|\u88c5\u9970\u7528|\u70b9\u7f00/i;
let pcookOnlyExpiring = false;
let pcookOnlyFav = false;
let pcookOnlyQuick = false; 
let pcookShowAll = false;
let pcookResults = [];
function pcookStem(w) {
if (PCOOK_SYN[w]) return PCOOK_SYN[w];
for (const suf of ['ern', 'en', 'er', 'n', 'e', 's']) {
if (w.endsWith(suf) && w.length - suf.length >= 3) return w.slice(0, -suf.length);
}
return w;
}
function pcookWords(text) {

return gsNorm(text).replace(/[^a-z0-9\u3400-\u9fff ]+/g, ' ').split(/\s+/)
.filter(w => (w.length >= 2 || PCOOK_CJK_TEST.test(w)) && w.length <= 24 && !PCOOK_STOP.has(w) && !/\d/.test(w))
.map(w => PCOOK_CJK_TEST.test(w) ? w : pcookStem(w));
}
function pcookWordMatch(a, b) {
if (a === b) return true;
if (PCOOK_CJK_TEST.test(a) || PCOOK_CJK_TEST.test(b)) {
return a.length >= 2 && b.length >= 2 && (a.indexOf(b) !== -1 || b.indexOf(a) !== -1);
}
const short = a.length <= b.length ? a : b, long = a.length <= b.length ? b : a;
if (short.length < 4) return false;
if (long.endsWith(short)) return true; 
if (long.startsWith(short) && PCOOK_FORMS.includes(long.slice(short.length))) return true; 
return false;
}

const pcookLineCache = new Map();
const pcookUnitDimCache = new Map();
const PCOOK_CJK_UNITS = { '\u514b': ['g', 1], '\u5343\u514b': ['g', 1000], '\u516c\u65a4': ['g', 1000], '\u6beb\u5347': ['ml', 1], '\u5347': ['ml', 1000], '\u516c\u5347': ['ml', 1000] };
function pcookParseLine(line) {
const raw = String(line || '').trim();
if (!raw || isLikelyGroupHeader(raw)) return null;
if (pcookLineCache.has(raw)) return pcookLineCache.get(raw);
const optional = PCOOK_OPTIONAL.test(raw);
let s = raw, qty = null, unit = '';
const q = parseLeadingQuantity(raw);
if (q) { s = q.rest; qty = q.max; }
const ru = typeof recipeUnitAt === 'function' ? recipeUnitAt(s) : null;
const um = ru ? null : s.match(/^([A-Za-z\u00c4\u00d6\u00dc\u00e4\u00f6\u00fc\u00df]+)\.?(?:\s+|$)/);
if (ru) { unit = ru.unit; s = s.slice(ru.len).replace(RECIPE_UNIT_OF, ''); }
else if (um && PCOOK_UNITS.has(um[1].toLowerCase())) { unit = um[1].toLowerCase(); s = s.slice(um[0].length); }

s = s.split(/[\uff08(\u3010\[;,\uff1b]| oder | or | \u6216\u8005 | \u6216\s|– | - /)[0]
.replace(/(\u5c11\u8bb8|\u9002\u91cf|\u914c\u60c5|\u6309\u9700|\u82e5\u5e72|\u5927\u7ea6|\u7ea6|\u5c11\u91cf|\u8803\u88c5\u9970)+$/u, '')
.replace(/\s+/g, ' ').trim();
if (!s) return null;
const words = pcookWords(s);
const allWords = gsNorm(raw).replace(/[^a-z ]+/g, ' ').split(/\s+/).filter(w => w && !PCOOK_STOP.has(w) && !PCOOK_UNITS.has(w));
const compactCore = s.toLowerCase().replace(/\s+/g, '');
const basic = (!!allWords.length && allWords.every(w => PCOOK_BASICS.has(w))) || PCOOK_CJK_BASICS.has(compactCore);
const parsed = { raw, core: s, words, qty, unit, optional, basic };
if (pcookLineCache.size > 4000) pcookLineCache.clear();
pcookLineCache.set(raw, parsed);
return parsed;
}
function pcookUnitDim(u) {
const key = String(u || '').trim();
if (pcookUnitDimCache.has(key)) return pcookUnitDimCache.get(key);
const low = key.toLowerCase().replace(/\.$/, '');
let out = null;
if (PCOOK_CJK_UNITS[low]) out = PCOOK_CJK_UNITS[low];
else if (low === 'g' || low === 'gr' || low === 'gramm') out = ['g', 1];
else if (low === 'kg' || low === 'kilo') out = ['g', 1000];
else if (low === 'ml') out = ['ml', 1];
else if (low === 'l' || low === 'liter') out = ['ml', 1000];
else if (low === 'cl') out = ['ml', 10];
else if (low === 'mg') out = ['g', 0.001];
else if (low === 'pc') out = ['stk', 1];
else if (low === 'dl') out = ['ml', 100];
else if (!low || low === 'st\u00fcck' || low === 'stk' || low === 'st') out = ['stk', 1];
if (pcookUnitDimCache.size < 500) pcookUnitDimCache.set(key, out);
return out;
}

function pcookFindPantry(words, avail, byWordMin) {
if (!words.length) return null;
if (byWordMin) {
let best = avail.length;
for (let i = 0; i < words.length; i++) {
const idx = byWordMin.get(words[i]);
if (idx !== undefined && idx < best) best = idx;
}
if (best < avail.length) return { p: avail[best].p, exact: true };
} else {
const ex = avail.find(a => words.some(w => a.words.includes(w)));
if (ex) return { p: ex.p, exact: true };
}
const longWords = words.filter(w => w.length >= 4 || (PCOOK_CJK_TEST.test(w) && w.length >= 2));
if (!longWords.length) return null;
const part = avail.find(a => longWords.some(w => a.words.some(pw => pcookWordMatch(w, pw))));
return part ? { p: part.p, exact: false } : null;
}
const PCOOK_QUICK_MIN = 30;
function pcookCompute() {

const avail = [];
const byWordMin = new Map();
pantryItems.forEach(p => {
const qtyNum = pantryNum(p.qty) || 0;
if (qtyNum <= 0) return;
const expDays = pantryExpiryDays(p);
avail.push({ p, words: pcookWords(p.name), qtyNum, unitDim: pcookUnitDim(p.unit), expDays, isExp: expDays !== null && expDays <= pantrySettings.mhdDays });
});
avail.forEach((a, idx) => {
for (let i = 0; i < a.words.length; i++) {
const w = a.words[i];
if (!byWordMin.has(w)) byWordMin.set(w, idx);
}
});
const byEntry = new Map(avail.map(a => [a.p, a]));
const matchMemo = new Map();
const matchFor = (words) => {
const key = words.join('|');
if (matchMemo.has(key)) return matchMemo.get(key);
const hit = pcookFindPantry(words, avail, byWordMin);
matchMemo.set(key, hit);
return hit;
};
const out = [];
const todayIso = isoDate(new Date());
const plannedIds = typeof plannedRecipeIdsThisWeek === 'function' ? plannedRecipeIdsThisWeek() : null;

const cooked = {};
mealPlan.forEach(m => { if (m && m.cooked && m.recipeId && m.date && m.date <= todayIso && (!cooked[String(m.recipeId)] || m.date > cooked[String(m.recipeId)])) cooked[String(m.recipeId)] = m.date; });
recipes.forEach(r => {
const lines = (r.ingredients || []).map(pcookParseLine).filter(Boolean);
const counted = lines.filter(l => !l.optional && !l.basic);
if (!counted.length) return;
const have = [], short = [], missing = [], expiring = [];
counted.forEach(l => {
const hit = matchFor(l.words);
if (!hit) { missing.push(l); return; }
const p = hit.p;
const info = byEntry.get(p);
if (info && info.isExp && !expiring.includes(p)) expiring.push(p);
const du = l.qty !== null ? pcookUnitDim(l.unit) : null;
const pu = info ? info.unitDim : pcookUnitDim(p.unit);

if (du && pu && du[0] === pu[0] && (du[0] !== 'stk' || hit.exact)) {
const need = l.qty * du[1];
const got = (info ? info.qtyNum : (pantryNum(p.qty) || 0)) * pu[1];
if (got + 1e-9 < need) { short.push({ line: l, p }); return; }
}
have.push({ line: l, p });
});
const urgency = expiring.length ? Math.min(...expiring.map(p => byEntry.get(p).expDays)) : null;
const lastCooked = cooked[String(r.id)] || '';
const sinceCooked = lastCooked ? Math.max(0, pantryDaysUntil(lastCooked) - pantryDaysUntil(todayIso)) : null;
const minutes = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
out.push({
r, total: counted.length, have, short, missing, expiring, fav: isRecipeFavorite(String(r.id)),
urgency, sinceCooked, planned: plannedIds ? plannedIds.has(String(r.id)) : isPlannedThisWeek(r.id), quick: minutes > 0 && minutes <= PCOOK_QUICK_MIN,
});
});


const lacks = x => x.missing.length + x.short.length;
const recent = x => x.sinceCooked !== null && x.sinceCooked <= 7 ? 2 : (x.sinceCooked !== null && x.sinceCooked <= 14 ? 1 : 0);
const coll = new Intl.Collator(typeof sysLocale === 'function' ? sysLocale() : 'zh-CN', { sensitivity: 'base' });
out.sort((a, b) => lacks(a) - lacks(b)
|| (a.urgency === null ? 999 : a.urgency) - (b.urgency === null ? 999 : b.urgency)
|| (a.planned ? 1 : 0) - (b.planned ? 1 : 0)
|| recent(a) - recent(b)
|| (b.fav ? 1 : 0) - (a.fav ? 1 : 0)
|| (b.quick ? 1 : 0) - (a.quick ? 1 : 0)
|| b.have.length / b.total - a.have.length / a.total
|| coll.compare(String(a.r.title || ''), String(b.r.title || '')));
return out;
}
function pcookTimeText(r) {
const t = (Number(r.prepTime) || 0) + (Number(r.cookTime) || 0);
return t > 0 ? '⏱ ' + tk('recipe.minutes', { n: t }) : '';
}
function pcookCardHtml(x, idx) {
const r = x.r;
const ok = x.have.length;
const pct = Math.round(ok / x.total * 100);
const lack = [...x.missing.map(l => ({ t: l.core, cls: 'pcook-miss' })), ...x.short.map(s => ({ t: s.line.core, cls: 'pcook-short' }))];
const meta = [tk('pantry.cook.have', { n: ok, total: x.total }), pcookTimeText(r),
x.planned ? '📅 ' + tk('recipe.plannedThisWeek') : '',
x.sinceCooked !== null && x.sinceCooked <= 14 ? tk('pantry.cook.cookedDaysAgo', { n: x.sinceCooked }) : '',
].filter(Boolean).join(' · ');
return `
    <div class="pcook-card" data-idx="${idx}">
      <div class="flex items-start gap-3">
        <div class="pcook-ring shrink-0" style="--p:${pct}"><span>${ok}/${x.total}</span></div>
        <div class="flex-1 min-w-0">
          <div class="font-medium text-sm leading-snug">${x.fav ? '❤️ ' : ''}${escapeHtml(r.title || tk('recipe.untitled'))}</div>
          <div class="text-[11px] text-ink/50 mt-0.5">${escapeHtml(meta)}</div>
          ${x.expiring.length ? `<div class="pcook-exp mt-1">⏳ ${escapeHtml(tk('pantry.cook.usesUp'))} ${escapeHtml(x.expiring.map(p => p.name).join(', '))}</div>` : ''}
          ${lack.length ? `<div class="flex flex-wrap gap-1 mt-1.5">${lack.map(l => `<span class="pcook-chip ${l.cls}">${escapeHtml(l.t)}</span>`).join('')}</div>` : ''}
        </div>
      </div>
      <div class="flex flex-wrap gap-2 mt-2.5 justify-end">
        <button type="button" data-pc="open" class="px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:border-pine hover:text-pine">${escapeHtml(tk('pantry.cook.view'))}</button>
        <button type="button" data-pc="plan" class="pcook-act px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:border-pine hover:text-pine">${escapeHtml(tk('pantry.cook.plan'))}</button>
        ${lack.length ? '<button type="button" data-pc="shop" class="pcook-act px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium">' + escapeHtml(tk('pantry.cook.missing')) + '</button>' : ''}
      </div>
      <div class="pcook-shop hidden mt-2.5"></div>
    </div>`;
}
function openPantryCook(opts = {}) {
pcookOnlyExpiring = !!opts.expiring;
pcookOnlyFav = false;
pcookOnlyQuick = false;
pcookShowAll = false;
renderPantryCook();
document.getElementById('pantryCookModal').classList.remove('hidden');
}
function closePantryCook() { document.getElementById('pantryCookModal').classList.add('hidden'); }
function renderPantryCook() {
const list = document.getElementById('pantryCookList');
const sub = document.getElementById('pantryCookSub');
document.getElementById('pantryCookExpOnly').classList.toggle('active', pcookOnlyExpiring);
document.getElementById('pantryCookFavOnly').classList.toggle('active', pcookOnlyFav);
document.getElementById('pantryCookQuickOnly').classList.toggle('active', pcookOnlyQuick);
const stock = pantryItems.filter(p => (pantryNum(p.qty) || 0) > 0).length;
if (!recipes.length) {
sub.textContent = '';
list.innerHTML = PinnUI.state({ icon: '🍲', text: escapeHtml(tk('pantry.cook.noRecipes')) });
return;
}
if (!stock) {
sub.textContent = '';
list.innerHTML = PinnUI.state({ icon: '🧺', text: escapeHtml(tk('pantry.cook.noStock')) });
return;
}
pcookResults = pcookCompute();
let rows = pcookResults;
if (pcookOnlyExpiring) rows = rows.filter(x => x.expiring.length);
if (pcookOnlyFav) rows = rows.filter(x => x.fav);
if (pcookOnlyQuick) rows = rows.filter(x => x.quick);
sub.textContent = tk('pantry.cook.stock', { n: stock }) + ' · ' + tk('pantry.cook.checked', { n: pcookResults.length });
if (!rows.length) {
list.innerHTML = PinnUI.state({ icon: '🔍', text: escapeHtml(pcookOnlyExpiring ? tk('pantry.cook.noneExpiring') : tk('pantry.cook.noneMatch')) });
return;
}


const urgent = !pcookOnlyExpiring && !pcookOnlyFav && !pcookOnlyQuick
? rows.filter(x => x.expiring.length && x.missing.length + x.short.length <= 2)
.sort((a, b) => a.urgency - b.urgency || (a.missing.length + a.short.length) - (b.missing.length + b.short.length)).slice(0, 3)
: [];
const rest0 = rows.filter(x => !urgent.includes(x));
const all = rest0.filter(x => !x.missing.length && !x.short.length);
const near = rest0.filter(x => (x.missing.length || x.short.length) && x.missing.length + x.short.length <= 2);
const rest = rest0.filter(x => x.missing.length + x.short.length > 2);
const sec = (title, items) => items.length ? `
    <div>
      <h4 class="text-xs uppercase tracking-wide text-ink/40 mb-2">${escapeHtml(title)} <span class="normal-case tracking-normal text-ink/30">· ${items.length}</span></h4>
      <div class="flex flex-col gap-2">${items.map(x => pcookCardHtml(x, pcookResults.indexOf(x))).join('')}</div>
    </div>` : '';
let html = sec(tk('pantry.cook.useFirst'), urgent) + sec(tk('pantry.cook.allThere'), all) + sec(tk('pantry.cook.nearly'), near);
if (rest.length) {
html += pcookShowAll || (!all.length && !near.length && !urgent.length)
? sec(tk('pantry.cook.more'), rest.slice(0, 30))
: `<button type="button" id="pcookMoreBtn" class="self-center px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine">${escapeHtml(tk('pantry.cook.showMore', { n: rest.length }))}</button>`;
}
list.innerHTML = html;
const more = document.getElementById('pcookMoreBtn');
if (more) more.addEventListener('click', () => { pcookShowAll = true; renderPantryCook(); });
list.querySelectorAll('.pcook-card').forEach(card => {
const x = pcookResults[Number(card.dataset.idx)];
if (!x) return;
card.querySelectorAll('[data-pc]').forEach(b => b.addEventListener('click', () => pcookAction(b.dataset.pc, x, card)));
});
}



function renderRecipeCookSlider() {
const wrap = document.getElementById('recipeCookSliderWrap');
const slider = document.getElementById('recipeCookSlider');
if (!wrap || !slider) return;
if (currentView !== 'recipes' || recipeListSource !== 'own' || recipeIsFiltered() || !recipes.length
|| !pantryItems.some(p => (pantryNum(p.qty) || 0) > 0)) {
wrap.classList.add('hidden');
return;
}
const lacks = x => x.missing.length + x.short.length;
const best = pcookCompute().filter(x => lacks(x) <= 2 && x.have.length > 0);

const items = [...best.filter(x => x.expiring.length), ...best.filter(x => !x.expiring.length)].slice(0, 8);
if (!items.length) {
wrap.classList.add('hidden');
slider.innerHTML = '';
return;
}
wrap.classList.remove('hidden');
const edgeSpacer = `<div class="shrink-0" style="width:${WEEK_SLIDER_PEEK_PX}px" aria-hidden="true"></div>`;
slider.innerHTML = edgeSpacer + items.map((x, i) => {
const r = x.r;
const lack = [...x.missing.map(l => l.core), ...x.short.map(s => s.line.core)];
const status = lack.length
? `<span class="pcook-chip pcook-miss">${escapeHtml(tk('pantry.cook.lacks', { name: lack.slice(0, 2).join(', ') }))}</span>`
: `<span class="pcook-ok">${escapeHtml(tk('pantry.cook.allThere'))}</span>`;
return `
      <button type="button" class="fav-slider-card shrink-0 w-32 text-left rounded-xl border border-ink/10 bg-white p-2" data-index="${i}" style="scroll-snap-align: start;">
        <div class="recipe-thumb w-full aspect-square rounded-lg overflow-hidden bg-ink/5">${r.image ? `<img src="${recipeImageSrc(r.image, true, r.imageFrame)}" loading="lazy" class="w-full h-full object-cover" alt="" data-pinn-rm-on-error${recipeImgStyleAttr(r)} />` : '<div class="w-full h-full grid place-items-center text-2xl opacity-30">🍽️</div>'}</div>
        <div class="font-head text-sm font-bold mt-1.5 line-clamp-2 leading-tight min-h-[2.25rem]">${escapeHtml(r.title)}</div>
        <div class="text-[11px] mt-0.5 min-h-[1rem]">${status}</div>
        ${x.expiring.length ? `<div class="pcook-exp mt-0.5">⏳ ${escapeHtml(tk('pantry.cook.usesUp'))}</div>` : ''}
      </button>`;
}).join('') + edgeSpacer;
slider.querySelectorAll('.fav-slider-card').forEach(btn => {
btn.addEventListener('click', () => {
const x = items[Number(btn.dataset.index)];
if (x) openRecipeDetailPage(x.r.id);
});
});
}
function pcookAction(act, x, card) {
if (act === 'open') {
closePantryCook();
setView('recipes');
openRecipeDetailPage(x.r.id);
return;
}
if (act === 'plan') {
closePantryCook();
const hour = new Date().getHours();
openMealModal(isoDate(new Date()), hour < 10 ? 'breakfast' : hour < 14 ? 'lunch' : 'dinner', x.r.id);
return;
}
if (act === 'shop') {
const box = card.querySelector('.pcook-shop');
if (!box.classList.contains('hidden')) { box.classList.add('hidden'); return; }
const hideMeal = typeof shoppingMealListHidden === 'function' && shoppingMealListHidden();
const lists = allShoppingLists().filter(sl => !(hideMeal && sl.id === SHOPPING_MEAL_LIST_ID));
const mainShop = shoppingMainShopId();
box.innerHTML = `<div class="text-[11px] text-ink/50 mb-1.5">${escapeHtml(tk('lists.shop.title'))}</div><div class="ls-shop-grid">${lists.map(sl => `<button type="button" class="ls-shop-btn${sl.id === mainShop ? ' border-pine' : ''}" data-sl="${escapeHtml(sl.id)}">${shoppingListLogoHtml(sl, 28)}<span>${escapeHtml(sl.name || tk('shop.shareTitle'))}${sl.id === mainShop ? ' ⭐' : ''}</span></button>`).join('') || '<p class="text-sm text-ink/40">' + escapeHtml(tk('lists.shop.none')) + '</p>'}</div>`;
box.classList.remove('hidden');
box.querySelectorAll('[data-sl]').forEach(b => b.addEventListener('click', () => pcookToShopping(x, b.dataset.sl)));
}
}
function pcookToShopping(x, listId) {
const target = listId === SHOPPING_MEAL_LIST_ID ? '' : listId;
const lines = [...x.missing, ...x.short.map(s => s.line)];
let added = 0;
lines.forEach(l => {
const name = l.core.charAt(0).toUpperCase() + l.core.slice(1);
const exists = shoppingItems.some(it => !it.done && (it.listId || '') === target && normalizeForGrouping(it.name || '') === normalizeForGrouping(name));
if (exists) return;
const qty = l.qty !== null ? (formatScaledNumber(l.qty) + (l.unit ? ' ' + l.unit : '')) : '';
shoppingItems = [...shoppingItems, {
id: 'si' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
name, qty, note: tk('lists.forPerson', { name: x.r.title || tk('search.type.recipe') }), done: false, createdAt: Date.now(), listId: target,
}];
added++;
});
persistState();
if (currentView === 'lists') renderShoppingList();
const list = getShoppingList(listId);
const lname = list ? list.name : tk('shop.shareTitle');
finShowToast(added ? tk('pantry.cook.added', { n: added, name: lname }) : tk('pantry.cook.alreadyAll'));
renderPantryCook();
}
 
document.getElementById('openPantryScanBtn').addEventListener('click', openPantryScan);
document.getElementById('openPantryCookBtn').addEventListener('click', () => openPantryCook());
document.getElementById('openRecipeCookBtn').addEventListener('click', () => openPantryCook());
document.getElementById('recipeCookAllBtn').addEventListener('click', () => openPantryCook());
document.getElementById('pantryExpCookBtn').addEventListener('click', () => openPantryCook({ expiring: true }));
document.getElementById('pantryExpToggle').addEventListener('click', () => { pantryOnlyExpiring = !pantryOnlyExpiring; renderPantry(); });
document.getElementById('pantryBestBeforeClear').addEventListener('click', () => { document.getElementById('pantryBestBeforeInput').value = ''; });
document.getElementById('pantryScanClose').addEventListener('click', closePantryScan);
document.getElementById('pantryScanDone').addEventListener('click', closePantryScan);
document.getElementById('pantryScanModal').addEventListener('click', (e) => { if (e.target.id === 'pantryScanModal') closePantryScan(); });
document.querySelectorAll('.pscan-mode').forEach(b => b.addEventListener('click', () => {
pantryScan.mode = b.dataset.scanmode === 'out' ? 'out' : 'in';
pantryScanRenderMode();
const cur = pantryScan.current;
if (cur && cur.kind === 'known') { const p = pantryItems.find(x => x.id === cur.id); if (p) pantryScanShowKnown(p, cur.code); }
else if (cur && cur.kind === 'new') pantryScanHandleCode(cur.code);
}));
document.getElementById('pantryScanTorch').addEventListener('click', async () => {
const track = pantryScan.track;
const btn = document.getElementById('pantryScanTorch');
if (!track) return;
const want = !pantryScan.torch;
const isOn = () => { try { const s = track.getSettings ? track.getSettings() : {}; return typeof s.torch === 'boolean' ? s.torch : null; } catch (e) { return null; } };
let ok = false;
for (const c of [{ advanced: [{ torch: want }] }, { torch: want }, { advanced: [{ fillLightMode: want ? 'flash' : 'off' }] }]) {
try {
await track.applyConstraints(c);
const s = isOn();
if (s === null || s === want) { ok = true; break; }
} catch (e) {   }
}
if (ok) {
pantryScan.torch = want;
btn.classList.toggle('on', want);
btn.setAttribute('aria-pressed', want ? 'true' : 'false');
} else {
pantryScan.torch = false;
btn.classList.remove('on');
pantryScanSetStatus(tk('pantry.scan.torchFailed'), true);
}
});
document.getElementById('pantryScanCodeBtn').addEventListener('click', pantryScanManualLookup);
document.getElementById('pantryScanPhotoInput').addEventListener('change', (e) => {
const file = e.target.files && e.target.files[0];
e.target.value = '';
pantryScanFromPhoto(file);
});
document.getElementById('pantryScanCodeInput').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); pantryScanManualLookup(); } });
document.getElementById('pantryCookClose').addEventListener('click', closePantryCook);
document.getElementById('pantryCookModal').addEventListener('click', (e) => { if (e.target.id === 'pantryCookModal') closePantryCook(); });
document.getElementById('pantryCookExpOnly').addEventListener('click', () => { pcookOnlyExpiring = !pcookOnlyExpiring; renderPantryCook(); });
document.getElementById('pantryCookFavOnly').addEventListener('click', () => { pcookOnlyFav = !pcookOnlyFav; renderPantryCook(); });
document.getElementById('pantryCookQuickOnly').addEventListener('click', () => { pcookOnlyQuick = !pcookOnlyQuick; renderPantryCook(); });

document.addEventListener('visibilitychange', () => {
if (!pantryScanModalOpen()) return;
if (document.hidden) pantryScanStopCamera();
else if (!pantryScan.paused) pantryScanStartCamera();
});
document.addEventListener('keydown', (e) => {
if (e.key !== 'Escape') return;
if (pantryScanModalOpen()) { closePantryScan(); return; }
if (!document.getElementById('pantryCookModal').classList.contains('hidden')) closePantryCook();
});


let taskShoppingMode = false;
let pendingTaskShoppingLists = [];
let taskTitleAuto = false; 
function shoppingPlanForTask(taskId) { return shoppingPlans.find(p => p.id === taskId) || null; }
function saveShoppingPlan(taskId, listIds) {
const existing = shoppingPlanForTask(taskId);
if (existing) {
shoppingPlans = shoppingPlans.map(p => p.id === taskId ? { ...p, listIds: [...listIds] } : p);
} else {
shoppingPlans = [...shoppingPlans, { id: taskId, listIds: [...listIds], createdAt: Date.now(), bookedAt: '' }];
}
persistState();
paCall('shops.sync', false); 
}
function removeShoppingPlan(taskId) {
if (!shoppingPlanForTask(taskId)) return;
shoppingPlans = shoppingPlans.filter(p => p.id !== taskId);
persistState();
paCall('shops.sync', false); 
ntRefresh();
}


function pruneShoppingPlans() {
if (!shoppingPlans.length) return;
const known = new Set(taskRecordsServer.map(a => a.id));
outboxRead().forEach(op => { if (op.kind === 'task-save' && op.data) known.add(op.data.id); });
const cutoff = Date.now() - 24 * 60 * 60 * 1000;
const keep = shoppingPlans.filter(p => known.has(p.id) || (p.createdAt || 0) > cutoff);
if (keep.length !== shoppingPlans.length) { shoppingPlans = keep; persistState(); }
}
function shoppingPlanBadgeHtml(task) {
const plan = shoppingPlanForTask(task.id);
if (!plan) return '';
const lists = plan.listIds.map(id => getShoppingList(id)).filter(Boolean);
if (!lists.length) return '';
return `<div class="flex flex-wrap items-center gap-1.5 mt-1.5">${lists.map(l => `
    <span class="inline-flex items-center gap-1 pl-0.5 pr-2 py-0.5 rounded-full border border-ink/10 text-[11px] text-ink/60">
      ${shoppingListLogoHtml(l, 18)}<span class="truncate max-w-[7rem]">${escapeHtml(l.name || '')}</span>
    </span>`).join('')}${plan.bookedAt ? '<span class="text-[10px] text-ink/40">· ' + escapeHtml(tk('shop.plan.booked')) + '</span>' : ''}${isViewAllowed('lists') ? `<span class="task-shopping-open">${escapeHtml(tk('shop.plan.openLists', { n: lists.length }))}</span>` : ''}</div>`;
}
function shoppingPlanAutoTitle() {
const names = pendingTaskShoppingLists.map(id => getShoppingList(id)).filter(Boolean).map(l => l.name || '');
return names.length ? tk('shop.shoppingAt', { names: names.join(', ') }) : tk('shop.plan.shopping');
}
function setTaskShoppingMode(on, selectedIds = []) {
taskShoppingMode = !!on;
pendingTaskShoppingLists = on ? [...selectedIds] : [];
document.getElementById('taskShoppingBlock').classList.toggle('hidden', !on);
if (on) renderTaskShoppingListPicker();
else document.getElementById('taskShoppingListPicker').innerHTML = '';
}
function renderTaskShoppingListPicker() {
const wrap = document.getElementById('taskShoppingListPicker');
wrap.innerHTML = allShoppingLists().map(list => {
const active = pendingTaskShoppingLists.includes(list.id);
const { count } = shoppingListSummary(list.id);
return `
      <label class="plan-list-chip relative flex flex-col items-center gap-1 rounded-xl border border-ink/10 px-1.5 py-2.5 text-center cursor-pointer select-none ${active ? 'active' : ''}" data-list-id="${escapeHtml(list.id)}">
        <input type="checkbox" class="plan-list-cb" value="${escapeHtml(list.id)}" ${active ? 'checked' : ''} style="position:absolute;opacity:0;pointer-events:none;width:1px;height:1px;" />
        <span class="plan-check absolute top-1 right-1 w-4 h-4 rounded-full bg-pine text-white grid place-items-center text-[10px] leading-none">✓</span>
        ${shoppingListLogoHtml(list, 34)}
        <span class="text-[11px] leading-tight w-full truncate">${escapeHtml(list.name || '')}</span>
        <span class="text-[10px] leading-none text-ink/40">${escapeHtml(count ? tk('shop.nOpen', { n: count }) : tk('lists.emptySmall'))}</span>
      </label>`;
}).join('');
wrap.querySelectorAll('.plan-list-cb').forEach(cb => cb.addEventListener('change', () => {
const id = cb.value;
if (cb.checked) { if (!pendingTaskShoppingLists.includes(id)) pendingTaskShoppingLists.push(id); }
else pendingTaskShoppingLists = pendingTaskShoppingLists.filter(x => x !== id);
cb.closest('.plan-list-chip').classList.toggle('active', cb.checked);
if (taskTitleAuto) document.getElementById('taskTitleInput').value = shoppingPlanAutoTitle();
document.getElementById('taskFormStatus').textContent = '';
}));
}
function openShoppingPlanModal() {
openTaskModal();

const preselect = allShoppingLists().filter(l => shoppingListSummary(l.id).count > 0).map(l => l.id);
setTaskShoppingMode(true, preselect);
taskTitleAuto = true;
document.getElementById('taskModalTitle').textContent = tk('shop.plan.title');
document.getElementById('saveTask').textContent = tk('shop.plan.title');
document.getElementById('taskTitleInput').value = shoppingPlanAutoTitle();
if (isMobile()) document.getElementById('taskTitleInput').blur();
armModalSnapshot('taskModal');
}
document.getElementById('openShoppingPlanBtn').addEventListener('click', () => openShoppingPlanModal());
document.getElementById('taskTitleInput').addEventListener('input', () => { taskTitleAuto = false; });


let planDoneTaskId = null;
let planDoneRows = []; 
function planDefaultTitle(list) {
if (!list || list.id === SHOPPING_MEAL_LIST_ID) return tk('shop.plan.mealExpense');
return tk('shop.plan.expenseAt', { name: list.name || tk('shop.list.shop') });
}
function planItemsOfList(listId) { return shoppingItemsOfList(listId); }
function openShoppingPlanDone(taskId, taskTitle) {
const plan = shoppingPlanForTask(taskId);
if (!plan) return;
const lists = plan.listIds.map(id => getShoppingList(id)).filter(Boolean);
if (!lists.length) return;
planDoneTaskId = taskId;
planDoneRows = lists.map(l => {
const items = planItemsOfList(l.id);
const done = items.filter(it => it.done);
return {
listId: l.id,
category: finDefaultCategoryForList(l.id),
pickerOpen: false,

answered: !items.length || done.length > 0,
itemsOpen: false,
bought: new Set(done.map(it => it.id)),
};
});
document.getElementById('planDoneTaskTitle').textContent = taskTitle || tk('lists.type.shop');
document.getElementById('planDoneDateInput').value = finTodayIso();
fillFinPaidBySelect('planDonePaidBySelect', currentMember() ? currentMember().id : '');
document.getElementById('planDoneError').classList.add('hidden');
document.getElementById('planDoneLists').innerHTML = '';
renderPlanDoneRows();
updatePlanDoneTotals();
document.getElementById('shoppingPlanDoneModal').classList.remove('hidden');
const first = document.querySelector('#planDoneLists .plan-amount');
if (first) finAutoFocusAmount(first);
}
function closeShoppingPlanDone() {
document.getElementById('shoppingPlanDoneModal').classList.add('hidden');
planDoneTaskId = null;
planDoneRows = [];
ntRefresh(); 
}
function planItemsHtml(row, i) {
const items = planItemsOfList(row.listId);
if (!items.length) {
return listHasRecipeItems(row.listId)
? '<p class="text-[11px] text-ink/40 mb-2">' + escapeHtml(tk('shop.done.noOwn')) + '</p>'
: '<p class="text-[11px] text-ink/40 mb-2">' + escapeHtml(tk('shop.done.noItems')) + '</p>';
}
const boughtCount = items.filter(it => row.bought.has(it.id)).length;
const allSelected = boughtCount === items.length;

if (!row.answered) {
return `
      <div class="rounded-xl bg-mustard/10 border border-mustard/25 px-3 py-2.5 mb-2">
        <div class="text-sm font-medium mb-2">${escapeHtml(tk('shop.done.allBought'))} <span class="text-xs font-normal text-ink/50">(${escapeHtml(tk('shop.done.itemsOnList', { n: items.length }))})</span></div>
        <div class="flex gap-2">
          <button type="button" class="plan-ans-all flex-1 px-3 py-1.5 rounded-lg bg-pine text-white text-xs font-medium hover:bg-pine/90 transition">${escapeHtml(tk('shop.done.yesAll'))}</button>
          <button type="button" class="plan-ans-some flex-1 px-3 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/70 hover:border-pine hover:text-pine transition">${escapeHtml(tk('shop.done.some'))}</button>
        </div>
      </div>`;
}
const summary = allSelected
? tk('shop.done.allBoughtN', { n: items.length })
: boughtCount
? tk('shop.done.someBought', { done: boughtCount, total: items.length }) + ' – ' + tk('shop.done.stay', { n: items.length - boughtCount })
: tk('shop.done.noneBought', { n: items.length });
const listHtml = row.itemsOpen ? `
    <div class="rounded-xl border border-ink/10 mt-2 overflow-hidden">
      <div class="flex items-center justify-between gap-2 px-3 py-2 bg-ink/5">
        <span class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('shop.done.whatGot'))}</span>
        <button type="button" class="plan-select-all px-2.5 py-1 rounded-lg border border-ink/15 bg-white text-xs text-ink/70 hover:border-pine hover:text-pine transition">${escapeHtml(allSelected ? tk('shop.done.selectNone') : tk('shop.done.selectAll'))}</button>
      </div>
      <div class="max-h-60 overflow-y-auto px-3">
        ${items.map(it => {
          const { qty } = manualItemQtyNote(it);
          const on = row.bought.has(it.id);
          return `
          <button type="button" class="plan-item-row w-full flex items-center gap-2.5 py-2 border-b border-dashed border-ink/10 last:border-0 text-left select-none" data-item-id="${escapeHtml(it.id)}">
            <span class="plan-item-dot shrink-0 w-5 h-5 rounded-full border-2 grid place-items-center ${on ? 'bg-pine border-pine' : 'border-ink/30'}">${on ? '<span class="text-white text-[11px] leading-none">✓</span>' : ''}</span>
            <span class="flex-1 min-w-0 flex items-center gap-1.5"><span class="truncate text-sm ${on ? 'text-ink/80' : 'text-ink/50'}">${escapeHtml(it.name || '')}</span>${pantryItemForShopping(it) ? '<span class="pantry-tag shrink-0">' + escapeHtml(tk('shop.pantryTag')) + '</span>' : ''}</span>
            ${qty ? `<span class="shrink-0 text-xs text-ink/40">${escapeHtml(qty)}</span>` : ''}
          </button>`;
        }).join('')}
      </div>
    </div>` : '';
return `
    <div class="mb-2">
      <div class="flex items-center justify-between gap-2">
        <span class="text-xs ${allSelected ? 'text-pine' : 'text-ink/60'} min-w-0">${escapeHtml(summary)}</span>
        <button type="button" class="plan-items-toggle shrink-0 px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:border-pine hover:text-pine transition">${escapeHtml(row.itemsOpen ? tk('shop.done.closeItems') : tk('shop.done.chooseItems'))}</button>
      </div>
      ${listHtml}
    </div>`;
}
function renderPlanDoneRows() {
const wrap = document.getElementById('planDoneLists');

const keep = {};
wrap.querySelectorAll('.plan-done-card').forEach(card => {
keep[card.dataset.idx] = {
amount: card.querySelector('.plan-amount').value,
title: card.querySelector('.plan-title').value,
priv: card.querySelector('.plan-private') ? card.querySelector('.plan-private').value : '',
};
});
const scroller = wrap.closest('.overflow-y-auto');
const scrollTop = scroller ? scroller.scrollTop : 0;
wrap.innerHTML = planDoneRows.map((row, i) => {
const list = getShoppingList(row.listId);
const cat = finCategory(row.category);
const k = keep[i] || {};
const titleVal = k.title !== undefined ? k.title : planDefaultTitle(list);
return `
      <div class="plan-done-card rounded-xl border border-ink/10 p-3" data-idx="${i}">
        <div class="flex items-center gap-2.5 mb-2.5">
          ${shoppingListLogoHtml(list, 36)}
          <div class="min-w-0 flex-1">
            <div class="font-head text-base leading-tight truncate">${escapeHtml(list ? list.name || '' : '')}</div>
          </div>
          <div class="fin-amount-field flex items-baseline gap-1 rounded-xl border border-ink/15 px-3 py-2 w-32 shrink-0">
            <input type="text" inputmode="decimal" autocomplete="off" placeholder="${curZero()}" class="plan-amount w-full min-w-0 bg-transparent border-0 p-0 text-xl font-semibold tracking-tight text-right" value="${escapeHtml(k.amount || '')}" />
            <span class="cur-sym text-base text-ink/40">${curSym()}</span>
          </div>
        </div>
        ${planItemsHtml(row, i)}
        ${fundPlanRowHtml(row, k)}
        <label class="block text-[11px] uppercase tracking-wide text-ink/40 mb-1">${escapeHtml(tk('shop.done.expenseName'))}</label>
        <input type="text" autocomplete="off" maxlength="200" class="plan-title w-full rounded-lg border border-ink/15 px-3 py-2 text-base mb-2" value="${escapeHtml(titleVal)}" />
        <div class="flex items-center justify-between gap-2">
          <span class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('shop.entry.category'))}</span>
          <button type="button" class="plan-cat-toggle inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-ink/15 text-xs hover:border-pine transition" style="--cat:${cat.color}">
            <span class="text-base leading-none">${escapeHtml(cat.icon || '')}</span>
            <span class="font-medium">${escapeHtml(i18nT(cat.label))}</span>
            <span class="text-ink/40">${row.pickerOpen ? '▴' : '▾'}</span>
          </button>
        </div>
        <div id="planCatPicker${i}" class="${row.pickerOpen ? '' : 'hidden'} grid grid-cols-4 gap-1.5 mt-2.5"></div>
      </div>`;
}).join('');
if (scroller) scroller.scrollTop = scrollTop;
wrap.querySelectorAll('.plan-done-card').forEach(card => {
const i = Number(card.dataset.idx);
const row = planDoneRows[i];
const allIds = () => planItemsOfList(row.listId).map(it => it.id);
card.querySelector('.plan-amount').addEventListener('input', updatePlanDoneTotals);
card.querySelector('.plan-amount').addEventListener('keydown', (e) => {
if (e.key !== 'Enter' || e.isComposing) return;
e.preventDefault();
const next = wrap.querySelector(`.plan-done-card[data-idx="${i + 1}"] .plan-amount`);
if (next) next.focus(); else e.target.blur();
});
const ansAll = card.querySelector('.plan-ans-all');
if (ansAll) ansAll.addEventListener('click', () => {
row.answered = true; row.itemsOpen = false; row.bought = new Set(allIds());
document.getElementById('planDoneError').classList.add('hidden');
renderPlanDoneRows();
});
const ansSome = card.querySelector('.plan-ans-some');
if (ansSome) ansSome.addEventListener('click', () => {
row.answered = true; row.itemsOpen = true; row.bought = new Set();
document.getElementById('planDoneError').classList.add('hidden');
renderPlanDoneRows();
});
const itemsToggle = card.querySelector('.plan-items-toggle');
if (itemsToggle) itemsToggle.addEventListener('click', () => { row.itemsOpen = !row.itemsOpen; renderPlanDoneRows(); });
const selAll = card.querySelector('.plan-select-all');
if (selAll) selAll.addEventListener('click', () => {
const ids = allIds();
row.bought = ids.every(id => row.bought.has(id)) ? new Set() : new Set(ids);
renderPlanDoneRows();
});
card.querySelectorAll('.plan-item-row').forEach(btn => btn.addEventListener('click', () => {
const id = btn.dataset.itemId;
if (row.bought.has(id)) row.bought.delete(id); else row.bought.add(id);
renderPlanDoneRows();
}));
card.querySelector('.plan-cat-toggle').addEventListener('click', () => {
row.pickerOpen = !row.pickerOpen;
renderPlanDoneRows();
});
if (row.pickerOpen) {
renderFinCategoryPicker(`planCatPicker${i}`, row.category, id => {
row.category = id;
row.pickerOpen = false;
renderPlanDoneRows();
updatePlanDoneTotals();
});
}
});
}
function planDoneAmounts() {
return [...document.querySelectorAll('#planDoneLists .plan-done-card')].map(card => ({
idx: Number(card.dataset.idx),
amount: parseEuro(card.querySelector('.plan-amount').value) || 0,
title: card.querySelector('.plan-title').value.trim(),
priv: card.querySelector('.plan-private') ? (parseEuro(card.querySelector('.plan-private').value) || 0) : 0,
}));
}
function updatePlanDoneTotals() {
const rows = planDoneAmounts();
const total = rows.reduce((s, r) => s + (r.amount > 0 ? r.amount : 0), 0);
document.getElementById('planDoneTotal').textContent = fmtEur(total);
document.getElementById('planDoneError').classList.add('hidden');
const hint = document.getElementById('planDoneBudgetHint');
const date = document.getElementById('planDoneDateInput').value || finTodayIso();
const monthRange = finPeriodRange('month', 0);
const inMonth = date >= monthRange.startIso && date <= monthRange.endIso;
const parts = [];
const monthBudget = finBudgetInfo('month', monthRange).budget;
if (monthBudget && inMonth && total > 0) {
const rest = monthBudget - finStats(monthRange).total - total;
parts.push(rest >= 0
? tk('shop.budget.left', { amount: `<b style="color:${FIN_GREEN}">${fmtEur(rest)}</b>`, period: escapeHtml(monthRange.longShort) })
: tk('shop.budget.over', { amount: `<b style="color:${FIN_RED}">${fmtEur(-rest)}</b>`, period: escapeHtml(monthRange.longShort) }));
}
hint.innerHTML = parts.join(' ');
hint.classList.toggle('hidden', !parts.length);
}
function finishShoppingPlanDone(withAmounts) {
const taskId = planDoneTaskId;
if (!taskId) { closeShoppingPlanDone(); return; }
const errEl = document.getElementById('planDoneError');
const rows = planDoneAmounts();
const date = document.getElementById('planDoneDateInput').value || finTodayIso();
const paidBy = document.getElementById('planDonePaidBySelect').value;
let toast = tk('shop.done.finished');
const itemLabel = it => { const { qty } = manualItemQtyNote(it); return (qty ? qty + ' ' : '') + (it.name || ''); };
if (withAmounts) {
const booked = rows.filter(r => r.amount > 0);
if (!booked.length) {
errEl.textContent = tk('shop.done.needAmount');
errEl.classList.remove('hidden');
return;
}

const unanswered = booked.map(r => planDoneRows[r.idx]).find(row => !row.answered);
if (unanswered) {
const l = getShoppingList(unanswered.listId);
errEl.textContent = l ? tk('shop.done.answerFor', { name: l.name }) : tk('shop.done.answer');
errEl.classList.remove('hidden');
return;
}
const tooMuch = booked.find(r => r.priv < 0 || r.priv > r.amount);
if (tooMuch) {
errEl.textContent = tk('shop.done.privateTooBig');
errEl.classList.remove('hidden');
return;
}
const listCats = { ...finance.listCategories };
let sum = 0;
let fundNote = '';
booked.forEach(r => {
const row = planDoneRows[r.idx];
const list = getShoppingList(row.listId);
if (!list) return;
const isMeal = row.listId === SHOPPING_MEAL_LIST_ID;
const items = planItemsOfList(row.listId).filter(it => row.bought.has(it.id)).map(itemLabel).filter(Boolean);
const res = fundBookPurchase({
id: newRecordId(), amount: r.amount, date, category: row.category,
title: r.title || planDefaultTitle(list),
store: isMeal ? '' : (list.name || ''),
listId: row.listId, items,
paidBy,
note: '',
taskId,
createdBy: (currentUser() && currentUser().id) || '',
created: new Date().toISOString(),
}, fundForList(row.listId), [], r.priv);
if (res.note && booked.length === 1) fundNote = res.note;
listCats[row.listId] = row.category;
sum += r.amount;
});
finance.listCategories = listCats;
toast = booked.length === 1
? tk('shop.done.bookedUnder', { amount: fmtEur(sum), cat: i18nT(finCategory(planDoneRows[booked[0].idx].category).label) }) + (fundNote || finBudgetToastSuffix(date))
: tk('shop.done.bookedMany', { n: booked.length, amount: fmtEur(sum) }) + finBudgetToastSuffix(date);
}


let removed = 0, kept = 0;
const answeredRows = planDoneRows.filter(r => r.answered);
const boughtIds = new Set();
const keepIds = new Set();
answeredRows.forEach(row => planItemsOfList(row.listId).forEach(it => {
if (row.bought.has(it.id)) boughtIds.add(it.id); else keepIds.add(it.id);
}));
const pantryBooked = bookPurchasedIntoPantry(shoppingItems.filter(it => boughtIds.has(it.id)));
shoppingItems = shoppingItems
.filter(it => { if (boughtIds.has(it.id)) { removed++; return false; } return true; })
.map(it => { if (keepIds.has(it.id)) { kept++; return it.done ? { ...it, done: false } : it; } return it; });
if (kept) toast += ' ' + tk('shop.done.keptToast', { n: kept });
if (pantryBooked.booked) toast += ' ' + tk('shop.done.pantryBooked', { n: pantryBooked.booked });
if (pantryBooked.skipped) toast += ' ' + tk('shop.done.pantrySkipped', { n: pantryBooked.skipped });
syncPantryToShopping();
shoppingPlans = shoppingPlans.map(p => p.id === taskId ? { ...p, bookedAt: new Date().toISOString() } : p);
persistState();
closeShoppingPlanDone();
renderTasks();
if (currentView === 'lists') renderShoppingList();
if (currentView === 'finance') renderFinance();
finShowToast(toast.trim());
}
document.getElementById('closePlanDoneBtn').addEventListener('click', closeShoppingPlanDone);
document.getElementById('planDoneSaveBtn').addEventListener('click', () => finishShoppingPlanDone(true));
document.getElementById('planDoneSkipBtn').addEventListener('click', () => finishShoppingPlanDone(false));
document.getElementById('planDoneDateInput').addEventListener('change', updatePlanDoneTotals);
document.getElementById('shoppingPlanDoneModal').addEventListener('click', (e) => {
if (e.target.id !== 'shoppingPlanDoneModal') return;
const typed = planDoneAmounts().some(r => r.amount > 0);
if (typed && !confirm(tk('shop.done.confirmClose'))) return;
closeShoppingPlanDone();
});
 
let checkoutListId = null;
let checkoutCategory = 'groceries';
function openShoppingCheckout(listId) {
checkoutListId = listId;
const list = getShoppingList(listId);
const doneItems = shoppingItemsOfList(listId).filter(it => it.done);
if (!list || !doneItems.length) return;
if (isCurrentUserGuest()) {

if (confirm(tk('shop.complete.confirmClear', { n: doneItems.length }))) finishShoppingCheckout(false);
else checkoutListId = null;
return;
}
document.getElementById('checkoutLogo').innerHTML = shoppingListLogoHtml(list, 40);
document.getElementById('checkoutListName').textContent = list.name + ' · ' + tk('shop.complete.checkedN', { n: doneItems.length });
const preview = doneItems.slice(0, 12).map(it => `<span class="inline-block px-2 py-0.5 rounded-full bg-ink/5 text-xs text-ink/60">${escapeHtml(it.name || '')}</span>`).join(' ');
document.getElementById('checkoutItems').innerHTML = preview + (doneItems.length > 12 ? ` <span class="text-xs text-ink/40">${escapeHtml(tk('shop.moreItems', { n: doneItems.length - 12 }))}</span>` : '');
document.getElementById('checkoutAmountInput').value = '';
document.getElementById('checkoutDateInput').value = finTodayIso();
fillFinPaidBySelect('checkoutPaidBySelect', currentMember() ? currentMember().id : '');
fundCheckoutSetup(listId);
checkoutCategory = finDefaultCategoryForList(listId);
renderFinCategoryPicker('checkoutCategoryPicker', checkoutCategory, id => { checkoutCategory = id; updateCheckoutBudgetHint(); });
finHideNewCategoryForm('checkoutCategoryPicker');
document.getElementById('checkoutError').classList.add('hidden');
updateCheckoutBudgetHint();
document.getElementById('shoppingCheckoutModal').classList.remove('hidden');
finAutoFocusAmount(document.getElementById('checkoutAmountInput'));
}
function closeShoppingCheckout() {
document.getElementById('shoppingCheckoutModal').classList.add('hidden');
checkoutListId = null;
}
function updateCheckoutBudgetHint() {
const hint = document.getElementById('checkoutBudgetHint');

if (fundsActiveMode() && checkoutFundId && checkoutFundId !== activeFundId) { hint.classList.add('hidden'); return; }
const date = document.getElementById('checkoutDateInput').value || finTodayIso();
const amount = parseEuro(document.getElementById('checkoutAmountInput').value) || 0;
const monthRange = finPeriodRange('month', 0);
const inMonth = date >= monthRange.startIso && date <= monthRange.endIso;
const parts = [];
const monthBudget = finBudgetInfo('month', monthRange).budget;
if (monthBudget && inMonth) {
const rest = monthBudget - finStats(monthRange).total - amount;
parts.push(rest >= 0
? tk('shop.budget.left', { amount: `<b style="color:${FIN_GREEN}">${fmtEur(rest)}</b>`, period: escapeHtml(monthRange.longShort) })
: tk('shop.budget.over', { amount: `<b style="color:${FIN_RED}">${fmtEur(-rest)}</b>`, period: escapeHtml(monthRange.longShort) }));
}
const cat = finCategory(checkoutCategory);
const catBudget = cat.budget;
if (catBudget && inMonth) {
const spentCat = finStats(monthRange).byCat.find(c => c.cat.id === cat.id);
const restCat = catBudget - (spentCat ? spentCat.total : 0) - amount;
parts.push(`${escapeHtml(i18nT(cat.label))}: ${escapeHtml(restCat >= 0 ? tk('shop.budget.catLeft', { amount: fmtEur(restCat) }) : tk('shop.budget.catOver', { amount: fmtEur(-restCat) }))}.`);
}
hint.innerHTML = parts.join(' ');
hint.classList.toggle('hidden', !parts.length);
}
function finishShoppingCheckout(withAmount) {
const listId = checkoutListId;
const list = getShoppingList(listId);
if (!list) { closeShoppingCheckout(); return; }
const doneItems = shoppingItemsOfList(listId).filter(it => it.done);
let toast = tk('shop.complete.removed');
if (withAmount) {
const errEl = document.getElementById('checkoutError');
const amount = parseEuro(document.getElementById('checkoutAmountInput').value);
if (!(amount > 0)) { errEl.textContent = tk('shop.complete.needAmount'); errEl.classList.remove('hidden'); return; }
const date = document.getElementById('checkoutDateInput').value || finTodayIso();
const isMeal = listId === SHOPPING_MEAL_LIST_ID;
const items = doneItems.map(it => {
const { qty } = manualItemQtyNote(it);
return (qty ? qty + ' ' : '') + (it.name || '');
}).filter(Boolean);
const booked = fundBookPurchase({
id: newRecordId(), amount, date, category: checkoutCategory,
title: isMeal ? tk('shop.plan.mealExpense') : '',
store: isMeal ? '' : (list.name || ''),
listId, items,
paidBy: document.getElementById('checkoutPaidBySelect').value,
note: '',
createdBy: (currentUser() && currentUser().id) || '',
created: new Date().toISOString(),
}, checkoutFundId, fundSplitValue('checkout'), parseEuro(document.getElementById('checkoutPrivateInput').value) || 0);
if (booked.error) { errEl.textContent = booked.error; errEl.classList.remove('hidden'); return; }
finance.listCategories = { ...finance.listCategories, [listId]: checkoutCategory };
toast = tk('shop.done.bookedUnder', { amount: fmtEur(amount), cat: i18nT(finCategory(checkoutCategory).label) }) + (booked.note || finBudgetToastSuffix(date));
}
const doneIds = new Set(doneItems.map(it => it.id));
const pantryBooked = bookPurchasedIntoPantry(doneItems);
shoppingItems = shoppingItems.filter(x => !doneIds.has(x.id));
if (pantryBooked.booked) toast += ' ' + tk('shop.done.pantryBooked', { n: pantryBooked.booked });
if (pantryBooked.skipped) toast += ' ' + tk('shop.done.pantrySkipped', { n: pantryBooked.skipped });
persistState();
closeShoppingCheckout();
renderShoppingList();
finShowToast(toast);
}
 
let finSettingsDraft = null;
function openFinanceSettings(focusBudget = false) {
finSettingsDraft = finance.categories.map(c => ({ ...c }));
document.getElementById('finBudgetInput').value = finance.budgetAdjust ? euroInputValue(finance.budgetAdjust) : '';
updateFinBudgetInfo();
renderFinCategoryEditor();
renderFinRecurringEditor();
const years = new Set([new Date().getFullYear()]);
expenses.forEach(a => a.date && years.add(Number(a.date.slice(0, 4))));
finance.recurring.forEach(r => { const st = finRecStart(r); if (st) years.add(Number(st.slice(0, 4))); });
const selYear = finPeriodRange(finPeriod, finOffset).start.getFullYear();
years.add(selYear);
const yearSel = document.getElementById('finExportYear');
yearSel.innerHTML = [...years].sort((a, b) => b - a).map(y => `<option value="${y}">${y}</option>`).join('');
yearSel.value = String(selYear);
document.getElementById('financeSettingsModal').classList.remove('hidden');
if (focusBudget) setTimeout(() => document.getElementById('finBudgetInput').focus(), 50);
}
function closeFinanceSettings() {
document.getElementById('financeSettingsModal').classList.add('hidden');
finSettingsDraft = null;
}
function updateFinBudgetInfo() {
const raw = String(document.getElementById('finBudgetInput').value || '').replace(/^[-−–—]\s*$/, '').trim();
const parsed = raw ? parseEuro(raw) : 0;
const adj = isFinite(parsed) ? parsed : 0;
const info = document.getElementById('finBudgetInfo');
const range = finPeriodRange('month', 0);
const income = finBudgetIncomeIn(range.startIso, range.endIso);
const total = Math.round((income + adj) * 100) / 100;
let text = tk('fin.settings.incomeOf', { period: range.longShort, amount: fmtEur(income) });
if (adj) text += ` ${adj > 0 ? '+' : '−'} ${fmtEur(Math.abs(adj))}`;
text += total > 0 ? ' = ' + tk('fin.settings.budgetIs', { amount: fmtEur(total) }) : ' ' + tk('fin.settings.noBudget');
if (raw && !isFinite(parsed)) text = tk('fin.settings.invalidAdjust');
info.textContent = text;
info.style.color = adj < 0 ? FIN_RED : '';
}

function toggleFinBudgetSign() {
const inp = document.getElementById('finBudgetInput');
const raw = String(inp.value || '').trim();
inp.value = /^[-−–—]/.test(raw) ? raw.replace(/^[-−–—]\s*/, '') : '-' + raw;
updateFinBudgetInfo();
}
function renderFinCategoryEditor() {
const wrap = document.getElementById('finCategoryEditor');
if (!finSettingsDraft) return;
wrap.innerHTML = finSettingsDraft.map((c, i) => {
const isDefault = FIN_DEFAULT_CATEGORIES.some(d => d.id === c.id);
const inactive = c.active === false;
return `
      <div class="fin-cat-edit rounded-xl border border-ink/10 p-2.5 ${inactive ? 'opacity-50' : ''}" data-idx="${i}">
        <div class="flex items-center gap-2">
          ${sympInput(c.icon, tk('household.icon'))}
          <input type="color" data-field="color" value="${escapeHtml(c.color || '#9A9A9A')}" class="w-9 h-9 shrink-0 rounded-lg border border-ink/15 p-0.5 bg-white cursor-pointer" aria-label="${escapeHtml(tk('account.dashBg.color'))}" />
          <input type="text" data-field="label" value="${escapeHtml(i18nT(c.label || ''))}" maxlength="40" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-2.5 py-1.5 text-sm" aria-label="${escapeHtml(tk('common.name'))}" />
          ${c.id === 'other' ? '' : `<button type="button" data-action="toggle" class="shrink-0 px-2 py-1.5 rounded-lg border border-ink/15 text-xs text-ink/60 hover:border-pine transition">${escapeHtml(inactive ? tk('fin.settings.show') : tk('fin.settings.hide'))}</button>`}
          ${isDefault ? '' : `<button type="button" data-action="delete" class="shrink-0 w-8 h-8 rounded-lg text-ink/40 hover:text-red-500 hover:bg-red-50 grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('fin.settings.deleteCat'))}">×</button>`}
        </div>
        <div class="flex items-center gap-2 mt-2 pl-[3.25rem]">
          <span class="text-[11px] text-ink/45 shrink-0">${escapeHtml(tk('fin.settings.monthlyBudget'))}</span>
          <div class="fin-amount-field flex items-center rounded-lg border border-ink/15 px-2 py-1 w-28">
            <input type="text" inputmode="decimal" data-field="budget" value="${escapeHtml(euroInputValue(c.budget))}" placeholder="${escapeHtml(tk('common.optional'))}" class="w-full min-w-0 bg-transparent border-0 p-0 text-sm text-right" />
            <span class="cur-sym text-xs text-ink/40 ml-1">${curSym()}</span>
          </div>
        </div>
      </div>`;
}).join('');
wrap.querySelectorAll('.fin-cat-edit').forEach(row => {
const idx = Number(row.dataset.idx);
row.querySelectorAll('input[data-field]').forEach(inp => {
inp.addEventListener('input', () => {
const f = inp.dataset.field;
if (f === 'budget') { const v = parseEuro(inp.value); finSettingsDraft[idx].budget = v > 0 ? v : null; }
else finSettingsDraft[idx][f] = inp.value;
});
});
const toggle = row.querySelector('[data-action="toggle"]');
if (toggle) toggle.addEventListener('click', () => { finSettingsDraft[idx].active = finSettingsDraft[idx].active === false; renderFinCategoryEditor(); });
const del = row.querySelector('[data-action="delete"]');
if (del) del.addEventListener('click', () => {
const cat = finSettingsDraft[idx];
const used = expenses.some(a => a.category === cat.id) || finance.recurring.some(r => r.category === cat.id);
if (used && !confirm(tk('fin.settings.catInUse', { name: i18nT(cat.label) }))) return;
finSettingsDraft.splice(idx, 1);
renderFinCategoryEditor();
});
});
}
function renderFinRecurringEditor() {
const wrap = document.getElementById('finRecurringList');
if (!wrap) return;
const todayIso = finTodayIso();
const list = finance.recurring.slice().sort((a, b) =>
(finRecIsRunning(a, todayIso) ? 0 : 1) - (finRecIsRunning(b, todayIso) ? 0 : 1)
|| (finRecNext(a, todayIso) || '9999').localeCompare(finRecNext(b, todayIso) || '9999'));
if (!list.length) {
wrap.innerHTML = PinnUI.state({ icon: '🔁', text: escapeHtml(tk('fin.settings.noRecurring')) });
return;
}
const running = list.filter(r => finRecIsRunning(r, todayIso));
const monthlyOut = running.reduce((s, r) => { const a = finRecMonthly(r, todayIso); return a > 0 ? s + a : s; }, 0);
const monthlyIn = running.reduce((s, r) => { const a = finRecMonthly(r, todayIso); return a < 0 ? s - a : s; }, 0);
wrap.innerHTML = list.map(r => {
const cat = finCategory(r.category);
const ended = !finRecIsRunning(r, todayIso);
const linkLabel = finLinkLabel(r.link);
return `
      <button type="button" class="fin-rec-row w-full flex items-center gap-3 px-2 py-2 rounded-xl hover:bg-ink/5 transition text-left ${ended ? 'opacity-50' : ''}" data-id="${escapeHtml(r.id)}">
        <span class="shrink-0 w-9 h-9 rounded-full grid place-items-center text-lg" style="background:${cat.color}22">${escapeHtml(cat.icon || '')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(r.title || i18nT(cat.label))}</span>
          <span class="block text-xs text-ink/45 truncate">${ended ? escapeHtml(tk('contract.endedLower')) : escapeHtml(finRecDescribe(r))} · ${escapeHtml(i18nT(cat.label))}${linkLabel ? ' · ' + escapeHtml(linkLabel) : ''}</span>
        </span>
        ${(() => { const a = finRecurringAmountFor(r, todayIso); return a < 0 ? `<span class="shrink-0 text-sm font-semibold" style="color:${FIN_GREEN}">+ ${fmtEur(-a)}</span>` : `<span class="shrink-0 text-sm font-semibold">${fmtEur(a)}</span>`; })()}
      </button>`;
}).join('') + `<p class="text-xs text-ink/50 text-right mt-1 pr-2">${escapeHtml(tk('fin.settings.perMonthOut', { amount: fmtEur(monthlyOut) }))}${monthlyIn > 0 ? ` · <span style="color:${FIN_GREEN}">${escapeHtml(tk('fin.stat.incomePlus', { amount: fmtEur(monthlyIn) }))}</span>` : ''}</p>`;
wrap.querySelectorAll('.fin-rec-row').forEach(btn => btn.addEventListener('click', () => {
const r = finance.recurring.find(x => x.id === btn.dataset.id);
if (r) openExpenseModal({ recurring: r });
}));
}
function saveFinanceSettings() {
const budgetRaw = String(document.getElementById('finBudgetInput').value || '').replace(/^[-−–—]\s*$/, '').trim();
const budgetAdjust = budgetRaw ? parseEuro(budgetRaw) : 0;
if (!isFinite(budgetAdjust) || Math.abs(budgetAdjust) > 1000000) {
updateFinBudgetInfo();
document.getElementById('finBudgetInput').focus();
return;
}
const prevById = new Map(finance.categories.map(c => [c.id, c]));
const cats = (finSettingsDraft || finance.categories).map(c => {
const prev = prevById.get(c.id) || {};
return {
...c,
label: String(c.label || '').trim() || prev.label || tk('fin.settings.category'),
icon: String(c.icon || '').trim() || prev.icon || '📦',
color: /^#[0-9a-fA-F]{6}$/.test(c.color || '') ? c.color : (prev.color || '#9A9A9A'),
budget: (typeof c.budget === 'number' && c.budget > 0) ? c.budget : null,
active: c.id === 'other' ? true : c.active !== false,
};
});
finance = normalizeFinance({ ...finance, budgetAdjust: Math.round(budgetAdjust * 100) / 100, categories: cats });
persistState();
closeFinanceSettings();
renderFinance();
finShowToast(tk('fin.settings.saved'));
}
function addFinCategory() {
if (!finSettingsDraft) return;
const palette = FIN_CUSTOM_PALETTE;
const newCat = { id: 'k' + newRecordId().slice(0, 10), label: tk('fin.settings.newCategory'), icon: '🏷️', color: palette[finSettingsDraft.length % palette.length], active: true, budget: null };
const idx = finSettingsDraft.findIndex(c => c.id === 'other');
if (idx >= 0) finSettingsDraft.splice(idx, 0, newCat); else finSettingsDraft.push(newCat);
renderFinCategoryEditor();
const last = document.querySelector(`#finCategoryEditor .fin-cat-edit[data-idx="${finSettingsDraft.indexOf(newCat)}"]`);
if (last) { last.scrollIntoView({ behavior: 'smooth', block: 'center' }); const inp = last.querySelector('input[data-field="label"]'); inp.focus(); inp.select(); }
}
 
function exportFinanceCsv(year) {
const entries = finEntriesInRange(year + '-01-01', year + '-12-31').sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : 0));
const cell = v => {
const s = String(v == null ? '' : v);
return /[";\r\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s;
};
const rows = [[tk('fin.csv.date'), tk('fin.csv.kind'), tk('fin.csv.amount'), tk('fin.csv.category'), tk('fin.csv.link'), tk('fin.csv.description'), tk('fin.csv.store'), tk('fin.csv.paidBy'), tk('fin.csv.note'), tk('fin.csv.items'), tk('fin.csv.recurring')]];
entries.forEach(e => {
const m = e.paidBy ? fundPartById(e.paidBy) : null;
const [y, mo, d] = e.date.split('-');
rows.push([
`${d}.${mo}.${y}`, finIsIncome(e) ? tk('fin.csv.income') : tk('fin.csv.expense'), numDec(Number(e.amount || 0).toFixed(2)), i18nT(finCategory(e.category).label),
finLinkLabel(e.link), e.title || '', e.store || '', m ? memberLabelRaw(m) : '', e.note || '', (e.items || []).join(', '),
e.recurringId ? (() => { const r = finance.recurring.find(x => x.id === e.recurringId); return r ? finIntervalInfo(finRecInterval(r)).label : tk('fin.csv.yes'); })() : '',
]);
});
const csv = '\ufeff' + rows.map(r => r.map(cell).join(';')).join('\r\n');
const name = `pinn-finanzen-${year}.csv`;
let file = null;
try { file = new File([csv], name, { type: 'text/csv' }); } catch (e) { file = null; }
if (file && isMobile() && navigator.canShare && navigator.canShare({ files: [file] })) {
navigator.share({ files: [file], title: name }).catch(() => {});
return;
}
const blob = file || new Blob([csv], { type: 'text/csv' });
const a = document.createElement('a');
a.href = URL.createObjectURL(blob);
a.download = name;
document.body.appendChild(a);
a.click();
setTimeout(() => { URL.revokeObjectURL(a.href); a.remove(); }, 1500);
}

(window.PINN_PARTS = window.PINN_PARTS || []).push('pantry2');
