/* China Holidays (cnfest) — China Holidays by DSH-Go
   Injects Chinese legal holidays, make-up workdays and lunar festivals into the calendar
   via provides 'calendar.events' / 'calendar.yearMarks' (same interface as official shifts add-on).
   Data: State Council Office notices for 2026 & 2027; lunar table 2024-2029 (anchor-verified). */
(function cnfestAddon() {
  'use strict';
  if (!window.pinnAddon || typeof window.pinnAddon.register !== 'function') return;
  const api = window.pinnAddon.api('cnfest');
  const esc = api.ui.escape;

  /* ---------- official schedules (State Council Office notices) ---------- */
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

  /* ---------- lunar month table 2024-2029 (Spring Festival anchors verified) ---------- */
  const LUNAR = {
    "2024": {"start": "2024-02-10", "months": [[1,0,29],[2,0,30],[3,0,29],[4,0,29],[5,0,30],[6,0,29],[7,0,30],[8,0,30],[9,0,29],[10,0,30],[11,0,30],[12,0,29]]},
    "2025": {"start": "2025-01-29", "months": [[1,0,30],[2,0,29],[3,0,30],[4,0,29],[5,0,29],[6,0,30],[6,1,29],[7,0,30],[8,0,29],[9,0,30],[10,0,30],[11,0,30],[12,0,29]]},
    "2026": {"start": "2026-02-17", "months": [[1,0,30],[2,0,29],[3,0,30],[4,0,29],[5,0,29],[6,0,30],[7,0,29],[8,0,29],[9,0,30],[10,0,30],[11,0,30],[12,0,29]]},
    "2027": {"start": "2027-02-06", "months": [[1,0,30],[2,0,30],[3,0,29],[4,0,30],[5,0,29],[6,0,29],[7,0,30],[8,0,29],[9,0,29],[10,0,30],[11,0,30],[12,0,29]]},
    "2028": {"start": "2028-01-26", "months": [[1,0,30],[2,0,30],[3,0,30],[4,0,29],[5,0,30],[5,1,29],[6,0,29],[7,0,30],[8,0,29],[9,0,29],[10,0,30],[11,0,30],[12,0,29]]},
    "2029": {"start": "2029-02-13", "months": [[1,0,30],[2,0,30],[3,0,29],[4,0,30],[5,0,29],[6,0,30],[7,0,29],[8,0,30],[9,0,29],[10,0,29],[11,0,30],[12,0,30]]}
  };

  const C_OFF = '#C0392B', C_WORK = '#7A8A99', C_FEST = '#B9842E';
  const EV_START = '2026-01-01', EV_END = '2027-12-31';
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
    const years = Object.keys(LUNAR).map(Number).sort(function (a, b) { return a - b; });
    for (let i = 0; i < years.length - 1; i++) {
      const y = years[i];
      const s = LUNAR[y].start, e = LUNAR[years[i + 1]].start;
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

  function offMap() {
    const m = {};
    OFF.forEach(function (h) {
      let d = h[0];
      while (d <= h[1]) { m[d] = h; d = addDays(d, 1); }
    });
    return m;
  }

  let festCache = null;
  function festivals() {
    if (festCache) return festCache;
    const off = offMap();
    const out = {};
    let d = EV_START;
    while (d <= EV_END) {
      const l = solarToLunar(d);
      if (l && !l.leap && !off[d]) {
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
    const out = [];
    if (o.legal) {
      OFF.forEach(function (h) {
        let d = h[0];
        while (d <= h[1]) { out.push(ev(h[2], h[3], d, 'off')); d = addDays(d, 1); }
      });
    }
    if (o.work) {
      WORK.forEach(function (wk) { out.push(ev(wk[1], wk[2], wk[0], 'work')); });
    }
    if (o.fest) {
      const f = festivals();
      Object.keys(f).forEach(function (d) { out.push(ev(f[d][1], f[d][2], d, 'fest')); });
    }
    return out;
  }

  function yearMarks(year) {
    const o = opts();
    const marks = {};
    if (o.legal) {
      OFF.forEach(function (h) {
        if (h[0].slice(0, 4) !== String(year) && h[1].slice(0, 4) !== String(year)) return;
        let d = h[0];
        while (d <= h[1]) { marks[d] = { dots: [C_OFF] }; d = addDays(d, 1); }
      });
    }
    if (o.work) {
      WORK.forEach(function (wk) {
        if (wk[0].slice(0, 4) === String(year)) marks[wk[0]] = { dots: [C_WORK] };
      });
    }
    return marks;
  }

  function nextHoliday() {
    const today = api.format.today();
    let best = null;
    OFF.forEach(function (h) {
      if (h[1] < today) return;
      if (!best || h[0] < best[0]) best = h;
    });
    return best;
  }
  function workFor(nameZh) {
    const today = api.format.today();
    return WORK.filter(function (wk) { return wk[1] === nameZh && wk[0] >= today; }).map(function (wk) { return wk[0]; });
  }
  function fmtDate(iso) {
    try {
      const d = new Date(iso + 'T12:00:00');
      return (d.getMonth() + 1) + '月' + d.getDate() + '日';
    } catch (e) { return iso; }
  }

  function tileHtml(h) {
    const today = api.format.today();
    const n = Math.max(0, diffDays(today, h[0]));
    const offCount = diffDays(h[0], h[1]) + 1;
    let big;
    if (today >= h[0] && today <= h[1]) big = esc(tk('cnfest.tile.now'));
    else big = esc(tk('cnfest.tile.days', { n: n }));
    const works = today < h[0] ? workFor(h[2]) : [];
    return '<div class="cnfest-tile" data-cnfest-open="1">' +
      '<div class="cnfest-tk">🎊 ' + esc(h[2]) + (today >= h[0] && today <= h[1] ? ' · ' + esc(fmtDate(h[0])) + ' – ' + esc(fmtDate(h[1])) : '') + '</div>' +
      '<div class="cnfest-tbig">' + big + '</div>' +
      '<div class="cnfest-trange">' + esc(fmtDate(h[0])) + ' – ' + esc(fmtDate(h[1])) + ' · ' + esc(tk('cnfest.tile.offDays', { n: offCount })) + '</div>' +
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
        const works = WORK.filter(function (wk) { return wk[1] === h[2]; });
        const lg = lang();
        let html = '<div class="cnfest-modal">';
        OFF.forEach(function (o) {
          if (o[2] !== h[2] || o[0].slice(0, 4) !== h[0].slice(0, 4)) return;
          html += '<b class="c">🏮 ' + esc(lg === 'zh' ? o[2] : o[3]) + '</b>' + esc(fmtDate(o[0])) + ' – ' + esc(fmtDate(o[1]));
        });
        if (works.length) html += '<b class="w">⚙ ' + esc(lg === 'zh' ? '调休补班' : 'Make-up workdays') + '</b>' + works.map(function (wk) { return esc(fmtDate(wk[0])); }).join('、');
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
    OFF.forEach(function (h) {
      if (h[2].indexOf(q) >= 0 || h[3].toLowerCase().indexOf(lower) >= 0 || h[0].indexOf(q) === 0) {
        hits.push({ icon: '🏮', title: lg === 'zh' ? h[2] : h[3], sub: fmtDate(h[0]) + ' – ' + fmtDate(h[1]), hay: h[2] + ' ' + h[3] + ' holiday', dates: [[h[0], h[1], 'off', h[2], h[3]]] });
      }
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
          '<p style="font-size:11px;opacity:.6;margin-top:6px">' + esc(tk('cnfest.set.hint')) + '</p></div>';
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
      'calendar.yearMarks': function (year) { return yearMarks(year); }
    }
  });
})();
