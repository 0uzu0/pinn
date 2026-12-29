/* pinn. – Weather (js/weather.js)
   Part of the app code that used to be a single block in index.html. Classic script, no build step:
   it is loaded right after the inline script of index.html and before the other files in js/
   (the load order is listed at the bottom of index.html and in pinn-setup.sh).
   Contents: loading the weather for the family's home from the server (fetchWeather, initWeather) and the preview cache for
   the overview. weatherIconForCode stays in index.html, because the clock (tickClock) uses it while loading.
   The home itself is in js/residence.js. */

var weatherLoading = false;
// Further cities for the weather view (the server keeps them, the device caches them for offline use)
var LS_WX_PLACES = 'pinn.weatherPlaces';
var wxPlaces = [];          // [{ id, title, addition, lat, lon, country }]
var wxCityWeather = {};     // place id -> daily object (see wxBuildDaily)
// Weather of a version before 2.0.0 kept on the device (preview, holiday weather): German keys -> English (key table
// js/apikeys.js plus the three short keys of the day and hour rows, WX_FORMER_ROW_KEYS)
var WX_FORMER_ROW_KEYS = { auf: 'sunrise', unter: 'sunset', tag: 'isDay' };
function wxDataNew(v) {
  const K = window.PINN_API_KEYS;
  const fix = (x) => {
    if (Array.isArray(x)) return x.map(fix);
    if (!x || typeof x !== 'object') return x;
    const out = {};
    Object.keys(x).forEach(k => { const n = Object.prototype.hasOwnProperty.call(WX_FORMER_ROW_KEYS, k) ? WX_FORMER_ROW_KEYS[k] : k; out[n] = fix(x[k]); });
    return out;
  };
  try { return fix(K ? K.deepNew(v) : v); } catch (e) { return v; }
}
async function fetchWeather() {
  if (weatherLoading) return;
  const loggedIn = !!(pb && pb.authStore && pb.authStore.token);
  const payload = {};
  if (!loggedIn) {
    const dash = readDashboardConfig();
    if (!dash) return;
    payload.key = dash.key;
  }
  let fallback = null;
  try { fallback = weatherLocation; } catch (e) { fallback = null; }
  if (!homeInfo && fallback && fallback.lat != null && fallback.lon != null) {
    payload.lat = fallback.lat;
    payload.lon = fallback.lon;
  }
  weatherLoading = true;
  try {
    const opts = { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(payload) };
    const res = loggedIn ? await apiFetch('/api/pinn/residence/weather', opts) : await fetch('/api/pinn/residence/weather', opts);
    if (res.status === 404) throw new Error(tk('weather.hookMissing'));
    const data = await res.json();
    // English since 2.0.0: { city, home, source, current { temp, feels, code, uv, wind, humidity }, days, past } or { noPlace }
    if (data.noPlace) {
      weatherNoLocation = true;
      weatherData = null;
    } else if (data.error || !data.current) {
      throw new Error(data.error || tk('weather.noWeatherData'));
    } else {
      const c = data.current;
      weatherData = c.temp != null ? { temp: c.temp, code: c.code, uv: c.uv, feels: c.feels, wind: c.wind, humidity: c.humidity } : null;
      // Preview for the overview (remembered on the device so it is there offline too)
      weatherDaily = wxBuildDaily(data, (fallback && fallback.label) || '');
      paCall('house.weatherChanged'); // add-on "home" (since 1.179.0): garden tips and the overview of the home use the weather
      try { localStorage.setItem(LS_WEATHER_DAILY, JSON.stringify(weatherDaily)); } catch (e) { /* full */ }
      weatherNoLocation = false;
    }
  } catch (err) {
    console.error('Weather request failed', err);
  } finally {
    weatherLoading = false;
  }
  tickClock();
  if (dashClockTimer) tickDashboardClock();
  renderWeatherTile();
  try { const ov = document.getElementById('wxOverlay'); if (ov && !ov.classList.contains('hidden') && wxState.place === 'home') wxRender(); } catch (e) { /* not ready yet */ }
}

/* ==========================================================
   Further cities for the weather view
   ========================================================== */
// One weather answer of the server -> the object the app works with.
// days: the forecast (up to 30 days), past: the days before today, aqi: the air quality,
// warnings: the official weather warnings of the weather service, attribution: who the data is from.
function wxBuildDaily(data, label) {
  const d = data || {};
  const c = d.current || null;
  return {
    label: d.city || label || '',
    ts: Date.now(),
    source: 'qweather',
    current: c ? { temp: c.temp, code: c.code, uv: c.uv, feels: c.feels, wind: c.wind, humidity: c.humidity } : null,
    days: (Array.isArray(d.days) ? d.days : []).map(x => Object.assign({}, x, { date: String(x.date) })),
    past: (Array.isArray(d.past) ? d.past : []).map(x => ({ date: String(x.date), mm: x.mm, max: x.max, min: x.min })),
    aqi: (d.aqi && typeof d.aqi === 'object') ? d.aqi : null,
    warnings: (Array.isArray(d.warnings) ? d.warnings : []).filter(w => w && (w.title || w.text || w.headline || w.description || w.instruction)).slice(0, 4),
    pastSince: d.pastSince || '',
    attribution: d.attribution || 'QWeather',
  };
}
// Old caches of a version before the air quality and the warnings: fill in what is missing
function wxNormalizeDaily(d) {
  if (!d) return d;
  if (!Array.isArray(d.days)) d.days = [];
  if (!Array.isArray(d.past)) d.past = [];
  d.aqi = (d.aqi && typeof d.aqi === 'object') ? d.aqi : null;
  d.warnings = (Array.isArray(d.warnings) ? d.warnings : []).filter(w => w && (w.title || w.text || w.headline || w.description || w.instruction)).slice(0, 4);
  d.pastSince = d.pastSince || '';
  d.attribution = d.attribution || 'QWeather';
  d.source = 'qweather';
  return d;
}

/* The weather of a further city is loaded the same way, with its coordinates */
async function fetchWeatherCity(place) {
  if (!place || place.lat == null || place.lon == null) return null;
  const id = String(place.id != null ? place.id : (place.lat + ',' + place.lon));
  const old = wxCityWeather[id];
  if (old && Date.now() - (Number(old.ts) || 0) < 30 * 60 * 1000) return old;
  const res = await apiFetch('/api/pinn/residence/weather', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ lat: place.lat, lon: place.lon }) });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.error || !body.current) throw new Error(body.error || tk('weather.noWeatherData'));
  const daily = wxBuildDaily(body, place.title || '');
  daily.label = daily.label || place.title || '';
  wxCityWeather[id] = daily;
  return daily;
}

/* The saved cities: the server keeps them (every device of the family sees them), the device
   keeps a copy of the list, so that the tabs are also there without a network. */
function wxPlacesRead() {
  try {
    const c = JSON.parse(localStorage.getItem(LS_WX_PLACES) || 'null');
    if (Array.isArray(c)) wxPlaces = c.filter(p => p && p.title);
  } catch (e) { wxPlaces = []; }
  return wxPlaces;
}
function wxPlacesWrite(list) {
  wxPlaces = (Array.isArray(list) ? list : []).filter(p => p && p.title).map(p => Object.assign({}, p, {
    id: String(p.id != null ? p.id : (p.lat + ',' + p.lon)),
  }));
  try { localStorage.setItem(LS_WX_PLACES, JSON.stringify(wxPlaces)); } catch (e) { /* full */ }
  return wxPlaces;
}
async function wxPlacesLoad() {
  wxPlacesRead();
  try {
    const res = await apiFetch('/api/pinn/residence/weather-places', { cache: 'no-store' });
    if (res.status === 404) return wxPlaces; // the server does not know the endpoint (yet)
    const body = await res.json().catch(() => ({}));
    if (Array.isArray(body.places)) wxPlacesWrite(body.places);
  } catch (e) { /* offline: the copy on the device stays */ }
  return wxPlaces;
}
async function wxPlacesAdd(place) {
  const res = await apiFetch('/api/pinn/residence/weather-places', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: place.title, addition: place.addition || '', lat: place.lat, lon: place.lon, country: place.country || '' }) });
  const body = await res.json().catch(() => ({}));
  // The server does not know the endpoint (yet): the city stays on this device
  if (res.status === 404) {
    const id = String(place.id != null ? place.id : (place.lat + ',' + place.lon));
    const list = wxPlacesRead().filter(p => String(p.id) !== id);
    list.push(Object.assign({}, place, { id: id }));
    wxPlacesWrite(list);
    return wxPlaces;
  }
  if (!res.ok || body.error) throw new Error(body.error || tk('common.saveFailed'));
  if (Array.isArray(body.places)) wxPlacesWrite(body.places);
  else await wxPlacesLoad();
  return wxPlaces;
}
async function wxPlacesRemove(id) {
  const res = await apiFetch('/api/pinn/residence/weather-places/remove', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ id: id }) });
  const body = await res.json().catch(() => ({}));
  if (res.status === 404) return wxPlacesWrite(wxPlacesRead().filter(p => String(p.id) !== String(id)));
  if (!res.ok || body.error) throw new Error(body.error || tk('common.removeFailed'));
  if (Array.isArray(body.places)) wxPlacesWrite(body.places);
  else await wxPlacesLoad();
  return wxPlaces;
}

// No automatic location access any more – only the family's saved home.
function initWeather() {
  fetchWeather();
  wxPlacesLoad();
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('weather');
