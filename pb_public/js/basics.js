/* pinn. – Basic helpers and clock (js/basics.js)
   Part of the app code that used to be a single block in index.html. Classic script, no build step:
   it is loaded right after the inline script of index.html and before the other files in js/
   (the load order is listed at the bottom of index.html and in pinn-setup.sh).
   Contents: weatherData, escapeHtml, the date helpers (startOfWeek, isoDate, fmtDay, fmtWeekLabel, monthGridDays), the clock in the header (tickClock – runs once while loading and then every 30 seconds) and weatherIconForCode. The weather itself is loaded in js/weather.js. */

/* ==========================================================
   State (no localStorage any more – everything comes from PocketBase)
   ========================================================== */
let weatherData = null; // { temp, code, uv, feels, wind, humidity } - reloaded periodically from the weather service (via the server)

// Escapes text for HTML (text and quoted attribute values): & < > " ' and the backtick
function escapeHtml(str) {
  return (str == null ? '' : String(str)).replace(/[&<>"'`]/g, ch => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;', '`': '&#96;' }[ch]));
}

/* ==========================================================
   Date helpers
   ========================================================== */
function startOfWeek(date) {
  const d = new Date(date);
  const day = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - day);
  d.setHours(0,0,0,0);
  return d;
}
function isoDate(d) { return `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`; }
function fmtDay(d) { return d.toLocaleDateString(PINN_I18N.language.locale, { weekday: 'short' }); }
function fmtWeekLabel(monday, sunday) {
  const opts = { day: '2-digit', month: 'short' };
  return monday.toLocaleDateString(PINN_I18N.language.locale, opts) + ' – ' + sunday.toLocaleDateString(PINN_I18N.language.locale, { ...opts, year: 'numeric' });
}
function monthGridDays(year, monthIndex) {
  const first = new Date(year, monthIndex, 1);
  const startOffset = (first.getDay() + 6) % 7;
  const gridStart = new Date(year, monthIndex, 1 - startOffset);
  return [...Array(42)].map((_, i) => { const d = new Date(gridStart); d.setDate(gridStart.getDate() + i); return d; });
}

/* ==========================================================
   Clock
   ========================================================== */
function tickClock() {
  const now = new Date();
  let text = escapeHtml(now.toLocaleDateString(PINN_I18N.language.locale, { weekday: 'long', day: 'numeric', month: 'long' }) + ' · ' + now.toLocaleTimeString(PINN_I18N.language.locale, { hour: '2-digit', minute: '2-digit' }));
  const hw = document.getElementById('headerWeather');
  const headerWeatherShown = !!(hw && !hw.classList.contains('hidden'));
  // Temperature and UV only when the weather tile is switched on in Settings → Overview
  let wxOff = false;
  try { wxOff = overviewHidden.includes('weather'); } catch (e) { wxOff = false; }
  if (weatherData && !headerWeatherShown && !wxOff) {
    text += ` | ${weatherIconForCode(weatherData.code)} ${escapeHtml(tDeg(weatherData.temp))}`;
    if (weatherData.uv !== null) text += ` | UV ${escapeHtml(String(weatherData.uv))}`;
  }
  document.getElementById('clock').innerHTML = text;
}
tickClock();
setInterval(tickClock, 30000);

/* Timers for one page only (js/basics.js): the callback runs while that page is the current view and pinn. is visible.
   viewPoll(views, fn, ms) registers a job; viewPollSync() (called by setView in js/views.js and on visibilitychange)
   starts and stops the real interval. Becoming active runs the callback once right away, after the view was drawn. */
const viewPollJobs = [];
let viewPollBound = false;
function viewPollSync() {
  const show = document.visibilityState !== 'hidden';
  viewPollJobs.forEach(job => {
    const on = show && job.views.indexOf(currentView) !== -1;
    if (on && !job.timer) {
      job.timer = setInterval(job.tick, job.ms);
      const gen = ++job.gen;
      setTimeout(() => { if (job.gen === gen) job.tick(); }, 0);
    } else if (!on && job.timer) {
      clearInterval(job.timer);
      job.timer = null;
      job.gen++;
    }
  });
}
function viewPoll(views, tick, ms) {
  const job = { views: Array.isArray(views) ? views : [views], tick: tick, ms: ms, timer: null, gen: 0 };
  viewPollJobs.push(job);
  if (!viewPollBound) {
    viewPollBound = true;
    document.addEventListener('visibilitychange', viewPollSync);
  }
  viewPollSync();
  return job;
}

/* ==========================================================
   Weather (but only via the own server: pb_hooks/residence.pb.js)
   ----------------------------------------------------------
   The basis is the family's „Zuhause“ (Settings → Zuhause). pinn. does NOT ask for the location
   at start any more - iOS does not remember the permission for home screen apps and would have asked
   again every time it opened. As long as no home is set, the former weather location
   (weatherLocation in the family data) serves as a fallback.
   ========================================================== */
// Own simple icons (js/weathericons.js) instead of emoji; night = moon instead of sun. Returns an <svg> string.
function weatherIconForCode(code, night) { return wxIcon(wxIconName(code, !!night)); }

// Inline event handlers (onerror / onload on <img>) are blocked by the page's Content-Security-Policy, so
// recipe and shopping thumbnails mark themselves with data attributes and the events are caught here:
//   data-pinn-rm-on-error  – the image is removed when it cannot be loaded
//   data-pinn-rm-narrow    – the image is removed when it loaded but is narrower than 24 px (tracker pixels)
document.addEventListener('error', function (e) {
  const t = e.target;
  if (t && t.tagName === 'IMG' && t.hasAttribute('data-pinn-rm-on-error')) t.remove();
}, true);
document.addEventListener('load', function (e) {
  const t = e.target;
  if (t && t.tagName === 'IMG' && t.hasAttribute('data-pinn-rm-narrow') && t.naturalWidth && t.naturalWidth < 24) t.remove();
}, true);

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('basics');
