/* China Holidays (cnfest) — China Holidays by DSH-Go
   Injects Chinese legal holidays, make-up workdays and lunar festivals into the calendar
   via provides 'calendar.events' / 'calendar.yearMarks' (same interface as official shifts add-on).
   Data: built-in State Council Office notices for 2026 & 2027 stay as the offline fallback;
   on start the add-on fetches the current and next year from the holiday-cn project
   (NateScarlet/holiday-cn, format { year, days: [{ name, date, isOffDay }] }) and caches it in
   localStorage per year ('pinn.cnfest.data.<year>'). A failure is silent – the built-in table stays.
   Unified data interface for the core (js/holidays.js) via provides:
   'cnfest.holidays'(year) -> [{ date, name, isOff }], 'cnfest.isHoliday'(date) -> bool,
   'cnfest.makeupWorkdays'(year) -> ['YYYY-MM-DD'], 'cnfest.refresh'() -> Promise<bool>. */
(function cnfestAddon() {
  'use strict';
  if (!window.pinnAddon || typeof window.pinnAddon.register !== 'function') return;
  const api = window.pinnAddon.api('cnfest');
  const esc = api.ui.escape;

  /* ---------- official schedules (State Council Office notices) – offline fallback ---------- */
  const OFF = [
    ['2026-01-01', '2026-01-03', '元旦', "New Year's Day"],
    ['2026-02-15', '2026-02-23', '春节', 'Spring Festival'],
    ['2026-04-04', '2026-04-06', '清明节', 'Qingming Festival'],
    ['2026-05-01', '2026-05-05', '劳动节', 'Labour Day'],
    ['2026-06-19', '2026-06-21', '端午节', 'Dragon Boat Festival'],
    ['2026-09-25', '2026-09-27', '中秋节', 'Mid-Autumn Festival'],
    ['2026-10-01', '2026-10-07', '国庆节', 'National Day'],
    ['2027-01-01', '2027-01-03', '元旦', "New Year's Day"],
    ['2027-02-05', '2027-02-13', '春节', 'Spring Festival'],
    ['2027-04-03', '2027-04-05', '清明节', 'Qingming Festival'],
    ['2027-05-01', '2027-05-05', '劳动节', 'Labour Day'],
    ['2027-06-09', '2027-06-09', '端午节', 'Dragon Boat Festival'],
    ['2027-09-15', '2027-09-15', '中秋节', 'Mid-Autumn Festival'],
    ['2027-10-01', '2027-10-07', '国庆节', 'National Day']
  ];
  const WORK = [
    ['2026-01-04', '元旦', "New Year's Day"],
    ['2026-02-14', '春节', 'Spring Festival'],
    ['2026-02-28', '春节', 'Spring Festival'],
    ['2026-05-09', '劳动节', 'Labour Day'],
    ['2026-09-20', '国庆节', 'National Day'],
    ['2026-10-10', '国庆节', 'National Day'],
    ['2027-01-31', '春节', 'Spring Festival'],
    ['2027-02-14', '春节', 'Spring Festival'],
    ['2027-05-08', '劳动节', 'Labour Day'],
    ['2027-09-26', '国庆节', 'National Day'],
    ['2027-10-09', '国庆节', 'National Day']
  ];

  /* ---------- auto-update: holiday-cn per-year files, cached in localStorage ---------- */
  const LS_DATA = 'pinn.cnfest.data.';
  const DATA_SOURCES = [
    y => 'https://raw.githubusercontent.com/NateScarlet/holiday-cn/master/' + y + '.json',
    y => 'https://cdn.jsdelivr.net/gh/NateScarlet/holiday-cn@master/' + y + '.json',
  ];
  // English names of the statutory holidays (the remote data carries Chinese names only)
  const EN_NAMES = {
    '元旦': "New Year's Day", '春节': 'Spring Festival', '清明节': 'Qingming Festival',
    '劳动节': 'Labour Day', '端午节': 'Dragon Boat Festival', '中秋节': 'Mid-Autumn Festival',
    '国庆节': 'National Day', '除夕': "Chinese New Year's Eve",
  };

  /* ---------- lunar month table 2024-2029 (Spring Festival anchors verified) ---------- */
  const LUNAR = {
    "2024": {"start": "2024-02-10", "months": [[1,0,29],[2,0,30],[3,0,29],[4,0,29],[5,0,30],[6,0,29],[7,0,30],[8,0,30],[9,0,29],[10,0,30],[11,0,30],[12,0,29]]},
    "2025": {"start": "2025-01-29", "months": [[1,0,30],[2,0,29],[3,0,30],[4,0,29],[5,0,29],[6,0,30],[6,1,29],[7,0,30],[8,0,29],[9,0,30],[10,0,30],[11,0,30],[12,0,29]]},
    "2026": {"start": "2026-02-17", "months": [[1,0,30],[2,0,29],[3,0,30],[4,0,29],[5,0,29],[6,0,30],[7,0,29],[8,0,29],[9,0,30],[10,0,30],[11,0,30],[12,0,29]]},
    "2027": {"start": "2027-02-06", "months": [[1,0,30],[2,0,30],[3,0,29],[4,0,30],[5,0,29],[6,0,29],[7,0,30],[8,0,29],[9,0,29],[10,0,30],[11,0,30],[12,0,29]]},
    "2028": {"start": "2028-01-26", "months": [[1,0,30],[2,0,30],[3,0,30],[4,0,29],[5,0,30],[5,1,29],[6,0,29],[7,0,30],[8,0,29],[9,0,29],[10,0,30],[11,0,30],[12,0,29]]},
    "2029": {"start": "2029-02-13", "months": [[1,0,30],[2,0,30],[3,0,29],[4,0,30],[5,0,29],[6,0,30],[7,0,29],[8,0,30],[9,0,29],[10,0,29],[11,0,30],[12,0,30]]}
  };
  const LUNAR_YEARS = Object.keys(LUNAR).map(Number).sort(function (a, b) { return a - b; });

  const C_OFF = '#C0392B', C_WORK = '#7A8A99', C_FEST = '#B9842E';
  // Lunar festivals are only calculable inside the lunar table span
  const EV_START = LUNAR[LUNAR_YEARS[0]].start;
  const EV_END = addDays(LUNAR[LUNAR_YEARS[LUNAR_YEARS.length - 1]].start, -1);
  const FEST_RULES = [
    ['1-15', '元宵节', 'Lantern Festival'],
    ['2-2', '龙抬头', 'Longtaitou Festival'],
    ['7-7', '七夕节', 'Qixi Festival'],
    ['9-9', '重阳节', 'Double Ninth Festival'],
    ['12-8', '腊八节', 'Laba Festival'],
    ['12-23', '小年', 'Little New Year']
  ];

  function ms(iso) { return Date.parse(iso + 'T12:00:00Z'); }
  function addDays(iso, n) { return new Date(ms(iso) + n * 86400000).toISOString().slice(0, 10); }
  function diffDays(a, b) { return Math.round((ms(b) - ms(a)) / 86400000); }

  function solarToLunar(ds) {
    for (let i = 0; i < LUNAR_YEARS.length - 1; i++) {
      const y = LUNAR_YEARS[i];
      const s = LUNAR[y].start, e = LUNAR[LUNAR_YEARS[i + 1]].start;
      if (ds >= s && ds < e) {
        let cur = s;
        const mtable = LUNAR[y].months;
        for (let k = 0; k < mtable.length; k++) {
          const m = mtable[k];
          const dt = diffDays(cur, ds);
          if (dt < m[2]) return { y: y, m: m[0], leap: m[1] === 1, d: dt + 1 };
          cur = addDays(cur, m[2]);
        }
      }
    }
    return null;
  }

  function opts() {
    try {
      const o = JSON.parse(localStorage.getItem('pinn.cnfest.opts') || '{}');
      return { legal: o.legal !== false, fest: o.fest !== false, work: o.work !== false };
    } catch (e) { return { legal: true, fest: true, work: true }; }
  }
  function saveOpts(o) {
    try { localStorage.setItem('pinn.cnfest.opts', JSON.stringify(o)); } catch (e) { /* full */ }
  }
  function lang() {
    try { const u = api.user.current(); return u && u.lang === 'zh' ? 'zh' : 'en'; } catch (e) { return 'en'; }
  }

  /* ---------- unified data layer: built-in table + remote cache ---------- */
  // Built-in days of one year: off { date -> {zh, en} }, work { date -> {zh, en} }
  function builtinDays(year) {
    const ys = String(year);
    const off = {}, work = {};
    OFF.forEach(function (h) {
      if (h[0].slice(0, 4) !== ys && h[1].slice(0, 4) !== ys) return;
      let d = h[0];
      while (d <= h[1]) { off[d] = { zh: h[2], en: h[3] }; d = addDays(d, 1); }
    });
    WORK.forEach(function (wk) {
      if (wk[0].slice(0, 4) !== ys) return;
      work[wk[0]] = { zh: wk[1], en: wk[2] };
    });
    return { off: off, work: work };
  }
  // Cached remote data of one year (null without cache)
  function remoteDays(year) {
    try {
      const c = JSON.parse(localStorage.getItem(LS_DATA + year) || 'null');
      if (c && c.year === Number(year) && Array.isArray(c.days)) return c;
    } catch (e) { /* broken cache */ }
    return null;
  }
  // Days of one year; cached remote data replaces the built-in table
  function dataFor(year) {
    const b = builtinDays(year);
    const r = remoteDays(year);
    if (!r) return b;
    const off = {}, work = {};
    r.days.forEach(function (d) {
      if (!d || !/^\d{4}-\d{2}-\d{2}$/.test(String(d.date || ''))) return;
      const zh = String(d.name || '');
      const en = EN_NAMES[zh] || zh;
      if (d.isOffDay === false) work[d.date] = { zh: zh, en: en };
      else off[d.date] = { zh: zh, en: en };
    });
    return { off: off, work: work };
  }
  // Consecutive days of the same holiday as ranges (tiles, search)
  function blocks(year) {
    const off = dataFor(year).off;
    const out = [];
    Object.keys(off).sort().forEach(function (d) {
      const cur = off[d];
      const last = out[out.length - 1];
      if (last && last.zh === cur.zh && last.en === cur.en && diffDays(last.to, d) === 1) { last.to = d; return; }
      out.push({ from: d, to: d, zh: cur.zh, en: cur.en });
    });
    return out;
  }
  // Years with data (built-in table + remote cache + the current and next year)
  function dataYears() {
    const set = {};
    OFF.forEach(function (h) { set[h[0].slice(0, 4)] = 1; set[h[1].slice(0, 4)] = 1; });
    try {
      Object.keys(localStorage).forEach(function (k) {
        if (k.indexOf(LS_DATA) === 0) set[k.slice(LS_DATA.length)] = 1;
      });
    } catch (e) { /* no localStorage */ }
    const y = String(api.format.today()).slice(0, 4);
    set[y] = 1;
    set[String(Number(y) + 1)] = 1;
    return Object.keys(set).map(Number).filter(function (y) { return y > 1900 && y < 2200; }).sort(function (a, b) { return a - b; });
  }
  // Fetch one year (raw.githubusercontent first, jsDelivr as mirror); silent on failure
  function fetchYear(y) {
    let i = 0;
    function attempt() {
      return fetch(DATA_SOURCES[i](y), { cache: 'no-store' }).then(function (res) {
        if (!res.ok) throw new Error('HTTP ' + res.status);
        return res.json();
      }).then(function (j) {
        if (!j || j.year !== y || !Array.isArray(j.days)) throw new Error('bad data');
        const days = j.days.map(function (d) {
          return { name: String(d.name || ''), date: String(d.date || ''), isOffDay: d.isOffDay !== false };
        }).filter(function (d) { return /^\d{4}-\d{2}-\d{2}$/.test(d.date); });
        const prev = remoteDays(y);
        if (prev && JSON.stringify(prev.days) === JSON.stringify(days)) return false;
        try { localStorage.setItem(LS_DATA + y, JSON.stringify({ year: y, ts: Date.now(), days: days })); } catch (e) { return false; }
        return true;
      }).catch(function () {
        i += 1;
        if (i < DATA_SOURCES.length) return attempt();
        return false; // offline or unreachable: the built-in table stays
      });
    }
    return attempt();
  }
  // Refresh the current and the next year; resolves true when something changed
  function refreshRemote() {
    const y = Number(String(api.format.today()).slice(0, 4));
    return Promise.all([fetchYear(y), fetchYear(y + 1)]).then(function (res) {
      const changed = res.indexOf(true) >= 0;
      if (changed) {
        try { window.dispatchEvent(new CustomEvent('pinn-cnfest-updated')); } catch (e) { /* old browser */ }
      }
      return changed;
    }).catch(function () { return false; });
  }

  let festCache = null;
  function festivals() {
    if (festCache) return festCache;
    const out = {};
    let d = EV_START;
    while (d <= EV_END) {
      const l = solarToLunar(d);
      if (l && !l.leap && !dataFor(d.slice(0, 4)).off[d]) {
        const key = l.m + '-' + l.d;
        for (let i = 0; i < FEST_RULES.length; i++) {
          if (FEST_RULES[i][0] === key) { out[d] = FEST_RULES[i]; break; }
        }
      }
      d = addDays(d, 1);
    }
    festCache = out;
    return out;
  }

  function ev(nameZh, nameEn, date, kind) {
    const lg = lang();
    let title, color, badge;
    if (kind === 'off') { title = '🏮 ' + (lg === 'zh' ? nameZh + '（放假）' : nameEn + ' (holiday)'); color = C_OFF; badge = lg === 'zh' ? nameZh : nameEn; }
    else if (kind === 'work') { title = '⚙ ' + (lg === 'zh' ? '补班（' + nameZh + '调休）' : 'Workday (' + nameEn + ')'); color = C_WORK; badge = lg === 'zh' ? '补班' : 'work'; }
    else { title = '🎊 ' + (lg === 'zh' ? nameZh : nameEn); color = C_FEST; badge = lg === 'zh' ? '节日' : 'festival'; }
    return {
      id: 'cnfest-' + kind + '-' + date, date: date, time: '', endTime: null,
      title: title, memberId: null, location: '', description: '', fullDayFiller: false,
      pinnHref: '', pinnCalName: '', isRecurring: false, pinnHoliday: 'addon',
      pinnColor: color, pinnBadge: badge
    };
  }

  function buildEvents() {
    const o = opts();
    const y = Number(String(api.format.today()).slice(0, 4));
    const out = [];
    dataYears().forEach(function (yy) {
      if (yy < y - 1 || yy > y + 2) return;
      const d = dataFor(yy);
      if (o.legal) Object.keys(d.off).forEach(function (day) { out.push(ev(d.off[day].zh, d.off[day].en, day, 'off')); });
      if (o.work) Object.keys(d.work).forEach(function (day) { out.push(ev(d.work[day].zh, d.work[day].en, day, 'work')); });
    });
    if (o.fest) {
      const f = festivals();
      Object.keys(f).forEach(function (d) { out.push(ev(f[d][1], f[d][2], d, 'fest')); });
    }
    return out;
  }

  function yearMarks(year) {
    const o = opts();
    const d = dataFor(year);
    const marks = {};
    if (o.legal) Object.keys(d.off).forEach(function (day) { marks[day] = { dots: [C_OFF] }; });
    if (o.work) Object.keys(d.work).forEach(function (day) { marks[day] = { dots: [C_WORK] }; });
    return marks;
  }

  function nextHoliday() {
    const today = api.format.today();
    const y = Number(String(today).slice(0, 4));
    for (let i = 0; i < 2; i++) {
      const b = blocks(y + i).find(function (x) { return x.to >= today; });
      if (b) return b;
    }
    return null;
  }
  function workFor(nameZh) {
    const today = api.format.today();
    const y = Number(String(today).slice(0, 4));
    const out = [];
    for (let i = 0; i < 2; i++) {
      const w = dataFor(y + i).work;
      Object.keys(w).sort().forEach(function (d) { if (w[d].zh === nameZh && d >= today) out.push(d); });
    }
    return out;
  }
  function fmtDate(iso) {
    try {
      const d = new Date(iso + 'T12:00:00');
      return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    } catch (e) { return iso; }
  }

  function tileHtml(h) {
    const today = api.format.today();
    const n = Math.max(0, diffDays(today, h.from));
    const offCount = diffDays(h.from, h.to) + 1;
    let big;
    if (today >= h.from && today <= h.to) big = esc(tk('cnfest.tile.now'));
    else big = esc(tk('cnfest.tile.days', { n: n }));
    const works = today < h.from ? workFor(h.zh) : [];
    return '<div class="cnfest-tile" data-cnfest-open="1">' +
      '<div class="cnfest-tk">🎊 ' + esc(h.zh) + (today >= h.from && today <= h.to ? ' · ' + esc(fmtDate(h.from)) + ' – ' + esc(fmtDate(h.to)) : '') + '</div>' +
      '<div class="cnfest-tbig">' + big + '</div>' +
      '<div class="cnfest-trange">' + esc(fmtDate(h.from)) + ' – ' + esc(fmtDate(h.to)) + ' · ' + esc(tk('cnfest.tile.offDays', { n: offCount })) + '</div>' +
      (works.length ? '<div class="cnfest-twork">⚙ ' + esc(tk('cnfest.tile.work', { dates: works.map(fmtDate).join('、') })) + '</div>' : '') +
      '</div>';
  }

  function renderTile(body) {
    if (!body) return;
    if (!body.dataset.cnfestWired) {
      body.dataset.cnfestWired = '1';
      body.addEventListener('click', function () {
        const h = nextHoliday();
        if (!h) return;
        const lg = lang();
        const y = Number(h.from.slice(0, 4));
        let html = '<div class="cnfest-modal">';
        blocks(y).forEach(function (b) {
          if (b.zh !== h.zh) return;
          html += '<b class="c">🏮 ' + esc(lg === 'zh' ? b.zh : b.en) + '</b>' + esc(fmtDate(b.from)) + ' – ' + esc(fmtDate(b.to));
        });
        const w = dataFor(y).work, works = [];
        Object.keys(w).sort().forEach(function (d) { if (w[d].zh === h.zh) works.push(d); });
        if (works.length) html += '<b class="w">⚙ ' + esc(lg === 'zh' ? '调休补班' : 'Make-up workdays') + '</b>' + works.map(function (d) { return esc(fmtDate(d)); }).join('、');
        html += '</div>';
        api.ui.modal(html, function () {});
      });
    }
    const h = nextHoliday();
    body.innerHTML = h ? tileHtml(h) : '<p class="cnfest-sub">' + esc(tk('cnfest.title')) + '</p>';
  }

  function search(q) {
    if (!q || q.length < 1) return [];
    const lg = lang();
    const hits = [];
    const lower = String(q).toLowerCase();
    const y = Number(String(api.format.today()).slice(0, 4));
    [y, y + 1].forEach(function (yy) {
      blocks(yy).forEach(function (b) {
        if (b.zh.indexOf(q) >= 0 || b.en.toLowerCase().indexOf(lower) >= 0 || b.from.indexOf(q) === 0) {
          hits.push({ icon: '🏮', title: lg === 'zh' ? b.zh : b.en, sub: fmtDate(b.from) + ' – ' + fmtDate(b.to), hay: b.zh + ' ' + b.en + ' holiday', dates: [[b.from, b.to, 'off', b.zh, b.en]] });
        }
      });
    });
    const f = festivals();
    Object.keys(f).forEach(function (d) {
      if (f[d][1].indexOf(q) >= 0 || f[d][2].toLowerCase().indexOf(lower) >= 0) {
        hits.push({ icon: '🎊', title: lg === 'zh' ? f[d][1] : f[d][2], sub: fmtDate(d), hay: f[d][1] + ' ' + f[d][2] + ' festival', dates: [[d, d, 'fest', f[d][1], f[d][2]]] });
      }
    });
    return hits.slice(0, 6);
  }

  window.pinnAddon.register({
    id: 'cnfest',
    tiles: [{
      id: 'cnfest', icon: '🎊',
      label: function () { return tk('cnfest.title'); },
      hint: function () { return tk('cnfest.subtitle'); },
      available: function () { return !!nextHoliday(); },
      render: function (body) { renderTile(body); }
    }],
    settings: [{
      id: 'main', icon: '🎊',
      title: function () { return tk('cnfest.set.title'); },
      subtitle: function () { return tk('cnfest.set.sub'); },
      group: 'everyday',
      keywords: ['holiday', '调休', '春节', '放假', '农历'],
      render: function (body) {
        const o = opts();
        const row = function (key, label) {
          return '<label style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px"><input type="checkbox" data-cnfest-opt="' + key + '"' + (o[key] ? ' checked' : '') + '> <span>' + esc(label) + '</span></label>';
        };
        body.innerHTML = '<div>' +
          row('legal', tk('cnfest.set.legal')) +
          row('fest', tk('cnfest.set.fest')) +
          row('work', tk('cnfest.set.work')) +
          '<p style="font-size:11px;opacity:.6;margin-top:6px">' + esc(tk('cnfest.set.hint')) + '</p>' +
          '<p style="font-size:11px;opacity:.6;margin-top:2px">🔄 ' + esc(tk('cnfest.set.autoupdate')) + '</p></div>';
        body.addEventListener('change', function (e) {
          const cb = e.target.closest('[data-cnfest-opt]');
          if (!cb) return;
          const cur = opts();
          cur[cb.dataset.cnfestOpt] = cb.checked;
          saveOpts(cur);
        });
      }
    }],
    search: function (words, q) {
      return search(q).map(function (hit) {
        return {
          icon: hit.icon, title: hit.title, sub: hit.sub, hay: hit.hay,
          run: function () {
            const lg = lang();
            let html = '<div class="cnfest-modal">';
            hit.dates.forEach(function (d) {
              const label = d[2] === 'off' ? (lg === 'zh' ? d[3] : d[4]) : (lg === 'zh' ? d[3] : d[4]);
              const cls = d[2] === 'off' ? 'c' : 'f';
              html += '<b class="' + cls + '">' + esc(label) + '</b>' + esc(fmtDate(d[0])) + (d[0] !== d[1] ? ' – ' + esc(fmtDate(d[1])) : '');
            });
            html += '</div>';
            api.ui.modal(html, function () {});
          }
        };
      });
    },
    help: {
      icon: '🎊',
      title: function () { return tk('cnfest.title'); },
      quick: function () { return tk('cnfest.help.quick'); },
      detail: function () { return tk('cnfest.help.detail'); }
    },
    provides: {
      'calendar.events': function () { return buildEvents(); },
      'calendar.yearMarks': function (year) { return yearMarks(year); },
      // Unified data interface for the core (js/holidays.js)
      'cnfest.holidays': function (year) {
        const off = dataFor(year).off;
        const lg = lang();
        return Object.keys(off).sort().map(function (d) {
          return { date: d, name: lg === 'zh' ? off[d].zh : off[d].en, isOff: true };
        });
      },
      'cnfest.isHoliday': function (date) {
        return !!dataFor(String(date).slice(0, 4)).off[date];
      },
      'cnfest.makeupWorkdays': function (year) {
        return Object.keys(dataFor(year).work).sort();
      },
      'cnfest.refresh': function () { return refreshRemote(); }
    }
  });

  // Auto-update on start: asynchronous, never blocks the app; silent when offline
  try {
    if (typeof navigator === 'undefined' || navigator.onLine !== false) {
      setTimeout(function () { refreshRemote(); }, 2000);
    }
  } catch (e) { /* ignore */ }
})();
