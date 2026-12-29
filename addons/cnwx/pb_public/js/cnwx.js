/* China Weather frontend v1.2.1 — China Weather by DSH-Go
   Official weather visual layout + persistent bounded scroll container + partial updates. */
(function cnwxAddon() {
  'use strict';
  if (!window.pinnAddon || typeof window.pinnAddon.register !== 'function') return;
  const api = window.pinnAddon.api('cnwx');
  const esc = api.ui.escape;

  let cities = [];
  let weatherMap = {};
  let pageCfg = { provider: 'openmeteo', hasKey: false, apiHost: '' };
  let selCityId = '';
  let selDay = '';
  let addOpen = false;
  let settingsOpen = false;
  let results = [];
  let weatherLoading = false;
  let searching = false;
  let pageReady = false;
  let refreshTimer = null;

  function emojiIcon(code, night) {
    const c = Number(code);
    if (c === 0) return night ? '🌙' : '☀️';
    if (c === 1 || c === 2) return '⛅';
    if (c === 3) return '☁️';
    if (c === 45 || c === 48) return '🌫️';
    if (c >= 51 && c <= 67) return '🌧️';
    if (c >= 71 && c <= 77) return '❄️';
    if (c >= 80 && c <= 82) return '🌦️';
    if (c >= 95) return '⛈️';
    return '🌤️';
  }

  function iconFor(code, night) {
    if (typeof weatherIconForCode === 'function') {
      try { return weatherIconForCode(code || 0, !!night); } catch (e) { /* fallback */ }
    }
    return emojiIcon(code, night);
  }

  function lineIcon(name, fallbackEmoji) {
    if (typeof wxIcon === 'function') {
      try { const s = wxIcon(name); if (s) return s; } catch (e) { /* fallback */ }
    }
    return fallbackEmoji || '';
  }

  function skyOf(code, text) {
    const s = String(text || '');
    if (s.indexOf('雷') >= 0) return 'storm';
    if (s.indexOf('雪') >= 0) return 'snow';
    if (s.indexOf('雨') >= 0) return 'rain';
    if (s.indexOf('雾') >= 0 || s.indexOf('霾') >= 0) return 'fog';
    const c = Number(code);
    if (c === 0) return 'sun';
    if (c === 1 || c === 2) return 'part';
    if (c === 45 || c === 48) return 'fog';
    if (c >= 95) return 'storm';
    if (c >= 51) return 'rain';
    if (c === 3) return 'cloud';
    return 'part';
  }

  function wlabel(obj) {
    if (obj && obj.text) return obj.text;
    const c = Number(obj ? obj.code : 2);
    if (c === 0) return tk('cnwx.w0');
    if (c === 1) return tk('cnwx.w1');
    if (c === 2) return tk('cnwx.w2');
    if (c === 3) return tk('cnwx.w3');
    if (c === 45 || c === 48) return tk('cnwx.wfog');
    if (c >= 51 && c <= 57) return tk('cnwx.wdrizzle');
    if (c >= 61 && c <= 67) return tk('cnwx.wrain');
    if (c >= 71 && c <= 77) return tk('cnwx.wsnow');
    if (c >= 80 && c <= 82) return tk('cnwx.wshowers');
    if (c >= 85 && c <= 86) return tk('cnwx.wsnow');
    if (c >= 95) return tk('cnwx.wts');
    return tk('cnwx.w2');
  }

  function aqiInfo(a) {
    if (!a || a.aqi == null) return null;
    const v = Number(a.aqi);
    if (v <= 50) return { label: tk('cnwx.aqiGood'), color: '#22c55e' };
    if (v <= 100) return { label: tk('cnwx.aqiModerate'), color: '#eab308' };
    if (v <= 150) return { label: tk('cnwx.aqiSlight'), color: '#f97316' };
    if (v <= 200) return { label: tk('cnwx.aqiHeavy'), color: '#ef4444' };
    if (v <= 300) return { label: tk('cnwx.aqiVery'), color: '#a855f7' };
    return { label: tk('cnwx.aqiSevere'), color: '#7e22ce' };
  }

  function clothingTip(cur) {
    const t = cur && cur.feels != null ? Number(cur.feels) : Number(cur ? cur.temp : 15);
    if (t < 3) return tk('cnwx.clothCold');
    if (t < 14) return tk('cnwx.clothCool');
    if (t < 22) return tk('cnwx.clothMild');
    return tk('cnwx.clothWarm');
  }

  function tipsFor(w) {
    const tips = [{ icon: '🧥', text: clothingTip(w.current || {}) }];
    const d = w.days || [];
    if (d.length >= 2) {
      const drop = d[0].max - d[1].max;
      if (drop >= 6) tips.push({ icon: '🌡', text: tk('cnwx.tipDrop', { n: drop }) });
      const rain = Math.max(d[0].rain || 0, d[1].rain || 0);
      if (rain >= 60) tips.push({ icon: '☔', text: tk('cnwx.tipRain', { n: rain }) });
      const gust = Math.max(d[0].gusts || 0, d[1].gusts || 0);
      if (gust >= 35) tips.push({ icon: '🌬', text: tk('cnwx.tipWind', { n: gust }) });
    }
    if (w.aqi && w.aqi.aqi != null && Number(w.aqi.aqi) > 100) {
      tips.push({ icon: '😷', text: tk('cnwx.tipAqi', { n: Math.round(Number(w.aqi.aqi)) }) });
    }
    return tips.slice(0, 4);
  }

  function dayTitle(dateStr, idx) {
    if (idx === 0) return { wd: tk('cnwx.today'), md: '' };
    if (idx === 1) return { wd: tk('cnwx.tomorrow'), md: '' };
    try {
      const loc = (api.format.locale && api.format.locale()) || 'zh-CN';
      const d = new Date(dateStr + 'T12:00:00');
      return { wd: d.toLocaleDateString(loc, { weekday: 'short' }), md: (d.getMonth() + 1) + '/' + d.getDate() };
    } catch (e) { return { wd: dateStr.slice(5), md: '' }; }
  }

  function wxTile(ic, label, value, sub) {
    if (value == null || value === '') return '';
    return '<div class="wx-tile"><span class="wx-tile-ic">' + ic + '</span><span class="wx-tile-l">' + esc(label) + '</span><b>' + value + '</b>' + (sub ? '<small>' + sub + '</small>' : '') + '</div>';
  }

  function heroHtml(c, w) {
    const cur = w.current || {};
    const d0 = (w.days || [])[0] || { max: cur.temp, min: cur.temp };
    const sky = skyOf(cur.code, cur.text);
    const ai = aqiInfo(w.aqi);
    const kicker = w.source === 'qweather' ? '和风天气' : 'Open-Meteo';
    return '<div class="wx-hero sky-' + sky + '">' +
      '<div class="wx-hero-deco" aria-hidden="true">' + iconFor(cur.code || 0, cur.isDay === 0) + '</div>' +
      '<div class="wx-kicker">' + esc(kicker) + '</div>' +
      '<div class="wx-place">' + esc(c.label || c.name) + '</div>' +
      (c.admin1 ? '<div class="wx-place-sub">' + esc(c.admin1 + (c.name && c.name !== c.label ? ' · ' + c.name : '')) + '</div>' : '') +
      '<div class="wx-now"><b>' + cur.temp + '°</b><span>' + esc(wlabel(cur)) + '</span></div>' +
      '<div class="wx-hero-sub">' +
      (d0.max != null ? '<span>↑ <b>' + d0.max + '°</b></span><span>↓ <b>' + d0.min + '°</b></span>' : '') +
      '<span>' + esc(tk('cnwx.feels', { t: cur.feels })) + '</span>' +
      '<span>💨 ' + cur.wind + ' km/h</span></div>' +
      (ai ? '<span class="cnwx-aqi-badge">AQI ' + Math.round(Number(w.aqi.aqi)) + ' · ' + esc(ai.label) + '</span>' : '') +
      '</div>';
  }

  function warningsCard(w) {
    const ws = Array.isArray(w.warnings) ? w.warnings : [];
    if (!ws.length) return '';
    return '<div class="wx-card cnwx-warn-card"><div class="wx-h">🚨 <span>' + esc(tk('cnwx.officialWarn')) + '</span></div>' +
      ws.map(x => '<details class="cnwx-warn-item"><summary>' + esc(x.title || ((x.typeName || '') + ' ' + (x.level || ''))) + '</summary><div class="cnwx-warn-text">' +
        esc(x.text || '') + (x.start ? '<div style="margin-top:4px;opacity:.65">' + esc(x.start) + '</div>' : '') + '</div></details>').join('') + '</div>';
  }

  function metricsCard(w) {
    const cur = w.current || {};
    const ai = aqiInfo(w.aqi);
    const tiles = [];
    if (ai) tiles.push('<div class="wx-tile"><span class="wx-tile-ic" style="color:' + ai.color + '">●</span><span class="wx-tile-l">' + esc(tk('cnwx.aqiLabel')) + '</span><b>' + Math.round(Number(w.aqi.aqi)) + ' · ' + esc(ai.label) + '</b></div>');
    if (w.aqi && w.aqi.pm25 != null) tiles.push(wxTile('PM', 'PM2.5', w.aqi.pm25 + ' μg/m³'));
    if (w.aqi && w.aqi.pm10 != null) tiles.push(wxTile('PM', tk('cnwx.aqiPm10'), w.aqi.pm10 + ' μg/m³'));
    tiles.unshift('<div class="wx-tile"><span class="wx-tile-ic">' + iconFor(cur.code || 0, cur.isDay === 0) + '</span><span class="wx-tile-l">' + esc(wlabel(cur)) + '</span><b>' + cur.temp + '°</b></div>');
    tiles.push(wxTile('💧', tk('cnwx.humidityShort'), cur.humidity != null ? cur.humidity + '%' : ''));
    tiles.push(wxTile('💨', tk('cnwx.windShort'), cur.wind + ' km/h'));
    if (cur.uv != null) tiles.push(wxTile('☀', tk('cnwx.uvShort'), Math.round(Number(cur.uv))));
    return '<div class="wx-card"><div class="wx-h">' + lineIcon('chart', '📊') + ' <span>' + esc(tk('cnwx.metricsTitle')) + '</span></div><div class="wx-tiles">' + tiles.join('') + '</div></div>';
  }

  function tipsCard(w) {
    const rows = tipsFor(w).map(t => '<div class="wx-tip"><span>' + t.icon + '</span><span>' + esc(t.text) + '</span></div>').join('');
    return '<div class="wx-card wx-tips"><div class="wx-h">👕 <span>' + esc(tk('cnwx.todayTips')) + '</span></div>' + rows + '</div>';
  }

  function detailHtml(w, d) {
    const hbd = w.hourlyByDay || {};
    const hrs = hbd[d.date] || [];
    const hours = hrs.length ? '<div class="cnwx-tlab">' + esc(tk('cnwx.h24')) + '</div><div class="cnwx-h24">' + hrs.map(x => {
      const hh = (x.h < 10 ? '0' : '') + x.h;
      return '<div class="cnwx-h24i' + (x.isDay ? '' : ' n') + '"><small>' + hh + '</small><em>' + iconFor(x.code || 0, !x.isDay) + '</em><b>' + x.temp + '°</b><span>' + (x.rain ? x.rain + '%' : '·') + '</span></div>';
    }).join('') + '</div>' : '';
    const tiles = [
      wxTile('💧', tk('cnwx.rainMm'), d.rainMm != null ? d.rainMm + ' mm' : '', d.rain != null ? '<b>' + d.rain + '</b> %' : ''),
      d.uv != null ? wxTile('☀', tk('cnwx.uvShort'), Math.round(Number(d.uv))) : '',
      (d.sunrise || d.sunset) ? wxTile('🌅', tk('cnwx.sunTimes'), (d.sunrise || '') + ' · ' + (d.sunset || '')) : ''
    ].join('');
    return '<div class="wx-detail"><p class="wx-dd"><b>' + esc(d.desc || wlabel(d)) + '</b></p>' + hours + '<div class="wx-tiles">' + tiles + '</div></div>';
  }

  function forecastCard(w) {
    const days = (w.days || []).filter(Boolean);
    if (!days.length) return '';
    const lo = Math.min.apply(null, days.map(d => d.min));
    const hi = Math.max.apply(null, days.map(d => d.max));
    const span = Math.max(1, hi - lo);
    const rows = days.map((d, i) => {
      const t = dayTitle(d.date, i);
      const left = Math.round((d.min - lo) / span * 100);
      const right = Math.round((hi - d.max) / span * 100);
      const open = selDay === d.date;
      return '<button type="button" class="wx-row' + (open ? ' open' : '') + '" data-cnwx-day="' + esc(d.date) + '" aria-expanded="' + (open ? 'true' : 'false') + '">' +
        '<span class="wx-d"><b>' + esc(t.wd) + '</b><small>' + esc(t.md) + '</small></span>' +
        '<span class="wx-ic">' + iconFor(d.code || 1, false) + '</span>' +
        '<span class="wx-rain">' + ((d.rain || 0) >= 10 ? '💧' + d.rain + '%' : '') + '</span>' +
        '<span class="wx-mn">' + d.min + '°</span>' +
        '<span class="wx-range"><i style="left:' + left + '%;right:' + right + '%"></i></span>' +
        '<span class="wx-mx">' + d.max + '°</span></button>' +
        (open ? detailHtml(w, d) : '');
    }).join('');
    return '<div class="wx-card"><div class="wx-h">📅 <span>' + esc(tk('cnwx.forecastTitle')) + '</span></div>' + rows + '</div>';
  }

  function tabsHtml() {
    return '<div class="wx-tabs">' + cities.map(c => {
      const on = (c.id === selCityId);
      return '<button type="button" class="wx-tab' + (on ? ' active' : '') + '" data-cnwx-sel="' + esc(c.id) + '">' + esc(c.label || c.name) + '</button>';
    }).join('') + '</div>';
  }

  function curCity() {
    return cities.find(x => x.id === selCityId) || cities[0] || null;
  }

  function bodyCardsHtml(c, w) {
    if (!w) return '<div class="wx-card"><div class="wx-empty">' + esc(tk('cnwx.loading')) + '</div></div>';
    if (w.error) {
      const msg = (pageCfg.provider === 'qweather' && !pageCfg.hasKey) ? tk('cnwx.qwNeedKey') : (tk('cnwx.error') + (w.error ? ' (' + w.error + ')' : ''));
      return '<div class="wx-card"><div class="wx-empty">' + esc(msg) + '</div></div>';
    }
    const ts = w.fetchedAt ? new Date(w.fetchedAt).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' }) : '';
    return warningsCard(w) + tipsCard(w) + metricsCard(w) +
      '<div class="cnwx-forecast-slot">' + forecastCard(w) + '</div>' +
      '<p class="wx-note">' + esc((w.source === 'qweather' ? tk('cnwx.sourceQweather') : tk('cnwx.dataSource')) + (ts ? ' · ' + ts : '')) + '</p>';
  }

  function qwFormHtml() {
    return '<div><label class="cnwx-field-label">' + esc(tk('cnwx.provider')) + '</label>' +
      '<select class="cnwx-select" data-cnwx-role="provider">' +
      '<option value="openmeteo"' + (pageCfg.provider !== 'qweather' ? ' selected' : '') + '>' + esc(tk('cnwx.srcOm')) + '</option>' +
      '<option value="qweather"' + (pageCfg.provider === 'qweather' ? ' selected' : '') + '>' + esc(tk('cnwx.srcQw')) + '</option></select></div>' +
      '<div><label class="cnwx-field-label">' + esc(tk('cnwx.apiHost')) + '</label>' +
      '<input class="cnwx-input" type="url" data-cnwx-role="host" placeholder="https://devapi.qweather.com" value="' + esc(pageCfg.apiHost || '') + '">' +
      '<div class="cnwx-field-hint">' + esc(tk('cnwx.apiHostHint')) + '</div></div>' +
      '<div><label class="cnwx-field-label">' + esc(tk('cnwx.apiKey')) + '</label>' +
      '<input class="cnwx-input" type="password" autocomplete="off" data-cnwx-role="key" placeholder="' + esc(pageCfg.hasKey ? tk('cnwx.apiKeyKeep') : 'API Key') + '"></div>';
  }

  async function saveQwFrom(container) {
    const prov = container.querySelector('[data-cnwx-role="provider"]');
    const host = container.querySelector('[data-cnwx-role="host"]');
    const key = container.querySelector('[data-cnwx-role="key"]');
    const body = { provider: prov ? prov.value : 'openmeteo', apiHost: host ? host.value.trim() : '' };
    if (key && key.value.trim()) body.apiKey = key.value.trim();
    const d = await api.server.post('/qwconfig', body);
    pageCfg = { provider: d.provider || 'openmeteo', hasKey: !!d.hasKey, apiHost: d.apiHost || '' };
    weatherMap = {};
    api.ui.toast(tk('cnwx.saved'));
    if (container.closest('.cnwx-root')) settingsOpen = false;
    drawPanels();
    drawWeatherSlots(false);
    await loadWeather(false);
  }

  function panelsHtml() {
    let h = '';
    if (addOpen) {
      h += '<div class="cnwx-search-card"><form class="cnwx-search-row" data-cnwx-form="1"><input class="cnwx-search-input" type="text" maxlength="40" placeholder="' + esc(tk('cnwx.addPlaceholder')) + '"><button type="submit" class="cnwx-sm-btn primary">' + esc(tk('cnwx.search')) + '</button></form><div class="cnwx-results"></div></div>';
    }
    if (settingsOpen) {
      h += '<div class="cnwx-qw-box">' + qwFormHtml() + '<div class="cnwx-actions"><button type="button" class="cnwx-sm-btn" data-cnwx-closecfg="1">' + esc(tk('cnwx.close')) + '</button><button type="button" class="cnwx-sm-btn primary" data-cnwx-qwsave="1">' + esc(tk('cnwx.save')) + '</button></div></div>';
    }
    return h;
  }

  function mountShell(el) {
    el.innerHTML = '<div class="cnwx-scroll"><div class="cnwx-inner cnwx-root">' +
      '<div class="cnwx-actionbar">' +
      '<button type="button" class="cnwx-pill-btn" data-cnwx-toggleadd="1">＋ ' + esc(tk('cnwx.addCityBtn')) + '</button>' +
      '<button type="button" class="cnwx-pill-btn" data-cnwx-togglecfg="1">⚙ ' + esc(tk('cnwx.qwSettings')) + '</button>' +
      (cities.length > 1 ? '<button type="button" class="cnwx-pill-btn" data-cnwx-delcur="1">' + esc(tk('cnwx.removeCurrent')) + '</button>' : '') + '<button type="button" class="cnwx-pill-btn" data-cnwx-refresh="1">' + esc(tk('cnwx.refresh')) + '</button></div>' +
      '<div class="cnwx-panelslot"></div>' +
      '<div class="cnwx-sheet">' +
      '<div class="cnwx-heroslot"></div><div class="cnwx-tabsslot"></div>' +
      '<div class="wx-wrap cnwx-cardslot"></div>' +
      '</div></div></div>';
  }

  function drawPanels() {
    const s = document.querySelector('.cnwx-root .cnwx-panelslot') || (mountRoot ? mountRoot.querySelector('.cnwx-panelslot') : null);
    if (s) s.innerHTML = panelsHtml();
  }

  let mountRoot = null;
  function drawWeatherSlots(resetTop) {
    if (!mountRoot) return;
    const scroller = mountRoot.querySelector('.cnwx-scroll');
    const prevTop = scroller ? scroller.scrollTop : 0;
    const c = curCity();
    if (c && (!selCityId || c.id !== selCityId)) selCityId = c.id;
    const w = c ? weatherMap[c.id] : null;
    const hs = mountRoot.querySelector('.cnwx-heroslot');
    const ts = mountRoot.querySelector('.cnwx-tabsslot');
    const cs = mountRoot.querySelector('.cnwx-cardslot');
    if (hs) hs.innerHTML = '';
    if (ts) ts.innerHTML = tabsHtml();
    if (cs) cs.innerHTML = c ? bodyCardsHtml(c, w) : '<div class="wx-card"><div class="wx-empty">' + esc(tk('cnwx.loading')) + '</div></div>';
    if (scroller) scroller.scrollTop = resetTop ? 0 : prevTop;
    const rb = mountRoot.querySelector('[data-cnwx-refresh]');
    if (rb) rb.textContent = weatherLoading ? tk('cnwx.refreshing') : tk('cnwx.refresh');
    const ab = mountRoot.querySelector('.cnwx-actionbar');
    if (ab && ab.dataset.cnt !== String(cities.length)) {
      ab.dataset.cnt = String(cities.length);
      const delBtn = ab.querySelector('[data-cnwx-delcur]');
      if (cities.length > 1 && !delBtn) rb.insertAdjacentHTML('beforebegin', '<button type="button" class="cnwx-pill-btn" data-cnwx-delcur="1">' + esc(tk('cnwx.removeCurrent')) + '</button>');
      else if (cities.length <= 1 && delBtn) delBtn.remove();
    }
  }

  function drawForecastOnly() {
    if (!mountRoot) return;
    const c = curCity();
    const w = c ? weatherMap[c.id] : null;
    const slot = mountRoot ? mountRoot.querySelector('.cnwx-forecast-slot') : null;
    if (slot && w && !w.error) slot.innerHTML = forecastCard(w);
  }

  function drawResults() {
    if (!mountRoot) return;
    const box = mountRoot.querySelector('.cnwx-results');
    if (!box) return;
    if (searching) { box.innerHTML = '<p class="cnwx-sub">' + esc(tk('cnwx.searching')) + '</p>'; return; }
    if (!results.length) { box.innerHTML = ''; return; }
    box.innerHTML = results.map((r, i) =>
      '<div class="cnwx-result"><div>' + esc(r.name) + '<small>' + esc([r.admin1, r.country].filter(Boolean).join(' · ')) + '</small></div>' +
      '<button type="button" class="cnwx-sm-btn primary" data-cnwx-add="' + i + '">' + esc(tk('cnwx.add')) + '</button></div>'
    ).join('');
  }

  async function loadConfig() {
    try {
      const d = await api.server.get('/config');
      cities = Array.isArray(d.cities) ? d.cities : [];
      pageCfg = { provider: d.provider || 'openmeteo', hasKey: !!d.hasKey, apiHost: d.apiHost || '' };
    } catch (e) { /* keep cached */ }
  }

  async function loadWeather(silent) {
    if (!cities.length) { drawWeatherSlots(false); return; }
    if (weatherLoading) return;
    weatherLoading = true;
    if (!silent) drawWeatherSlots(false);
    try {
      await Promise.all(cities.map(c =>
        api.server.post('/fetch', { items: [{ key: c.id, lat: c.lat, lon: c.lon }] }).then(d => {
          const w = (d.results || {})[c.id];
          if (w) weatherMap[c.id] = w;
        }).catch(() => { weatherMap[c.id] = { error: true }; })
      ));
    } finally {
      weatherLoading = false;
      drawWeatherSlots(false);
    }
  }

  function wirePage(root) {
    mountRoot = root.querySelector('.cnwx-scroll');
    if (root.dataset.cnwxWired) return;
    root.dataset.cnwxWired = '1';
    root.addEventListener('submit', async (e) => {
      const form = e.target.closest('[data-cnwx-form]');
      if (!form) return;
      e.preventDefault();
      const input = form.querySelector('input');
      const q = input ? String(input.value || '').trim() : '';
      if (!q) return;
      searching = true; results = []; drawResults();
      try {
        const d = await api.server.get('/search?q=' + encodeURIComponent(q));
        results = Array.isArray(d.results) ? d.results : [];
      } catch (err) { results = []; }
      searching = false; drawResults();
      if (!results.length) {
        const box = mountRoot && mountRoot.querySelector('.cnwx-results');
        if (box) box.innerHTML = '<p class="cnwx-sub">' + esc(tk('cnwx.noResults')) + '</p>';
      }
    });
    root.addEventListener('click', async (e) => {
      if (e.target.closest('[data-cnwx-togglecfg]')) { settingsOpen = !settingsOpen; if (settingsOpen) addOpen = false; drawPanels(); return; }
      if (e.target.closest('[data-cnwx-toggleadd]')) { addOpen = !addOpen; if (addOpen) settingsOpen = false; drawPanels(); return; }
      if (e.target.closest('[data-cnwx-closecfg]')) { settingsOpen = false; drawPanels(); return; }
      if (e.target.closest('[data-cnwx-delcur]')) {
        const cur = curCity();
        if (!cur) return;
        const ok = await api.ui.confirm({ title: tk('cnwx.remove'), text: tk('cnwx.confirmRemove'), ok: tk('cnwx.remove'), danger: true });
        if (!ok) return;
        try {
          const d = await api.server.post('/places/delete', { id: cur.id });
          cities = Array.isArray(d.cities) ? d.cities : cities;
          selCityId = cities[0] ? cities[0].id : '';
          weatherMap = {};
          drawPanels();
          await loadWeather(true);
        } catch (err) { api.ui.toast(err.message || tk('cnwx.error'), true); }
        return;
      }
      if (e.target.closest('[data-cnwx-refresh]')) { await loadWeather(false); return; }
      if (e.target.closest('[data-cnwx-qwsave]')) {
        try { await saveQwFrom(root); } catch (err) { api.ui.toast(err.message || tk('cnwx.error'), true); }
        return;
      }
      const sel = e.target.closest('[data-cnwx-sel]');
      if (sel) { selCityId = sel.dataset.cnwxSel; selDay = ''; drawWeatherSlots(true); return; }
      const dayBtn = e.target.closest('[data-cnwx-day]');
      if (dayBtn) {
        const ds = dayBtn.dataset.cnwxDay;
        selDay = selDay === ds ? '' : ds;
        drawForecastOnly();
      }
      const addBtn = e.target.closest('[data-cnwx-add]');
      if (addBtn) {
        const r = results[Number(addBtn.dataset.cnwxAdd)];
        if (!r) return;
        addBtn.disabled = true;
        try {
          const d = await api.server.post('/places/save', { label: r.name, name: r.name, admin1: r.admin1, country: r.country, lat: r.lat, lon: r.lon });
          cities = Array.isArray(d.cities) ? d.cities : cities;
          results = []; addOpen = false;
          drawPanels();
          drawWeatherSlots(false);
          await loadWeather(true);
        } catch (err) { api.ui.toast(err.message || tk('cnwx.error'), true); addBtn.disabled = false; }
      }
    });
  }

  async function showPage(el) {
    if (!el.querySelector('.cnwx-scroll')) {
      mountShell(el);
      drawPanels();
    }
    wirePage(el);
    pageReady = true;
    const firstTime = !cities.length;
    if (firstTime) {
      await loadConfig();
      if (!selCityId && cities[0]) selCityId = cities[0].id;
      drawWeatherSlots(false);
      await loadWeather(true);
    } else {
      drawWeatherSlots(false);
      loadWeather(true); // 静默后台更新，不阻塞、不闪屏
    }
    if (refreshTimer) clearInterval(refreshTimer);
    refreshTimer = setInterval(() => { if (pageReady) loadWeather(true); }, 15 * 60 * 1000);
  }

  function hidePage() {
    pageReady = false;
    mountRoot = null;
    if (refreshTimer) { clearInterval(refreshTimer); refreshTimer = null; }
  }

  function renderSettingsCard(body) {
    body.innerHTML = '<div class="cnwx-qw-box" style="margin:8px 0 0">' + qwFormHtml() +
      '<div class="cnwx-actions"><button type="button" class="cnwx-sm-btn primary" data-cnwx-card-save="1">' + esc(tk('cnwx.save')) + '</button></div></div>';
    const box = body.querySelector('.cnwx-qw-box');
    box.addEventListener('click', async (e) => {
      if (!e.target.closest('[data-cnwx-card-save]')) return;
      try { await saveQwFrom(body); renderSettingsCard(body); } catch (err) { api.ui.toast(err.message || tk('cnwx.error'), true); }
    });
  }

  function tileHtml(w, cityLabel) {
    if (!w || !w.current) return '<p class="cnwx-sub">' + esc(tk('cnwx.loading')) + '</p>';
    const cur = w.current || {};
    const days = (w.days || []).filter(Boolean);
    const d0 = days[0] || { min: cur.temp, max: cur.temp, rain: 0 };
    const ai = aqiInfo(w.aqi);
    const ws = Array.isArray(w.warnings) ? w.warnings : [];
    const d13 = days.slice(1, 4);
    const sky = skyOf(cur.code, cur.text);
    const kicker = w.source === 'qweather' ? '和风天气' : 'Open-Meteo';
    let h = '<div class="cnwx-tile-box" data-cnwx-open="1">';
    h += '<div class="wx-hero sky-' + sky + ' cnwx-tile-hero">' +
      '<div class="wx-hero-deco" aria-hidden="true">' + iconFor(cur.code || 0, cur.isDay === 0) + '</div>' +
      '<div class="wx-kicker">' + esc(kicker) + '</div>' +
      '<div class="wx-place">' + esc(cityLabel) + '</div>' +
      '<div class="wx-now"><b>' + cur.temp + '°</b><span>' + esc(wlabel(cur)) + '</span></div>' +
      '<div class="wx-hero-sub">' +
      '<span>↑ <b>' + d0.max + '°</b></span><span>↓ <b>' + d0.min + '°</b></span>' +
      '<span>' + esc(tk('cnwx.feels', { t: cur.feels })) + '</span>' +
      '<span>💨 ' + cur.wind + ' km/h</span></div>' +
      (ai ? '<span class="cnwx-aqi-badge">AQI ' + Math.round(Number(w.aqi.aqi)) + ' · ' + esc(ai.label) + '</span>' : '') +
      '</div>';
    h += '<div class="cnwx-tile-body">';
    if (ws.length) h += '<div class="cnwx-tw">🚨 ' + esc(ws[0].title || '') + (ws.length > 1 ? ' <small>+' + (ws.length - 1) + '</small>' : '') + '</div>';
    if (d13.length) h += '<div class="cnwx-tlab">' + esc(tk('cnwx.days3')) + '</div>' + d13.map((d, i) => {
      const t = i === 0 ? tk('cnwx.tomorrow') : dayTitle(d.date, i + 1);
      const nm = typeof t === 'string' ? t : t.wd;
      return '<div class="cnwx-t3row"><span class="cnwx-t3d">' + esc(nm) + '</span><span class="cnwx-t3ic">' + iconFor(d.code || 1, false) + '</span>' +
        '<span class="cnwx-t3t">' + d.min + '° ~ ' + d.max + '°</span>' +
        '<span class="cnwx-t3r">💧 ' + (d.rain || 0) + '%</span></div>';
    }).join('');
    h += '</div></div>';
    return h;
  }

  async function renderTile(body) {
    if (!body) return;
    if (!body.dataset.cnwxTileWired) {
      body.dataset.cnwxTileWired = '1';
      body.addEventListener('click', () => { api.ui.openView('cnwx'); });
    }
    try {
      let list = cities;
      if (!list.length) {
        const d = await api.server.get('/config');
        list = Array.isArray(d.cities) ? d.cities : [];
      }
      const home = list[0];
      if (!home) return;
      const d = await api.server.post('/fetch', { items: [{ key: home.id, lat: home.lat, lon: home.lon }] });
      const w = (d.results || {})[home.id];
      body.innerHTML = tileHtml(w, home.label || home.name);
    } catch (e) { /* quiet */ }
  }

  window.pinnAddon.register({
    id: 'cnwx',
    view: {
      label: () => tk('cnwx.title'),
      show: (el) => { showPage(el); },
      hide: () => { hidePage(); }
    },
    tiles: [{
      id: 'cnwx', icon: '🌤',
      label: () => tk('cnwx.title'),
      hint: () => tk('cnwx.subtitle'),
      available: () => true,
      render: (body) => { renderTile(body); }
    }],
    settings: [{
      id: 'cnwxqw', icon: '🌤',
      title: () => tk('cnwx.qwSettings'),
      subtitle: () => tk('cnwx.subtitle'),
      admin: true,
      group: 'tech',
      keywords: ['qweather', 'hefeng', '和风', '天气'],
      render: (body) => { renderSettingsCard(body); }
    }],
    link: (p) => {
      if (!p.get('cnwx')) return false;
      api.ui.openView('cnwx');
      return true;
    },
    help: {
      icon: '🌤', title: () => tk('cnwx.title'),
      quick: () => tk('cnwx.help.quick'),
      detail: () => tk('cnwx.help.detail')
    }
  });
})();
