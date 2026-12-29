/* Duty Roster frontend — Duty Roster by DSH-Go
   Fixed to 左浩 (group 5 / 方桥·左浩). Five-team rotation: group 1→2→3→4→5, one slot at a time
   from 2026-12-01 night = group 1. Weekday: night only; weekend / official holiday: day + night;
   make-up workdays count as weekdays. Page shows the current month only. */
(function zhibanAddon() {
  'use strict';
  if (!window.pinnAddon || typeof window.pinnAddon.register !== 'function') return;
  const api = window.pinnAddon.api('zhiban');
  const esc = api.ui.escape;

  const MY_GROUP = 5;
  const TEAMS = [null,
    { names: '张月琦 · 葛云飞', lead: '张月琦', leadPhone: '15722919632' },
    { names: '方斌 · 陶晨', lead: '方斌', leadPhone: '13913397517' },
    { names: '陈荣刚 · 曹畅', lead: '陈荣刚', leadPhone: '13913360433' },
    { names: '章玉辉 · 陶欣彤', lead: '章玉辉', leadPhone: '15951023155' },
    { names: '方桥 · 左浩', lead: '方桥', leadPhone: '13913363138' }
  ];
  const START = '2026-12-01';
  const HOL = [
    ['2026-01-01','2026-01-03'],['2026-02-15','2026-02-23'],['2026-04-04','2026-04-06'],['2026-05-01','2026-05-05'],['2026-06-19','2026-06-21'],['2026-09-25','2026-09-27'],['2026-10-01','2026-10-07'],
    ['2027-01-01','2027-01-03'],['2027-02-05','2027-02-13'],['2027-04-03','2027-04-05'],['2027-05-01','2027-05-05'],['2027-06-09','2027-06-09'],['2027-09-15','2027-09-15'],['2027-10-01','2027-10-07']
  ];
  const WORK = new Set(['2026-01-04','2026-02-14','2026-02-28','2026-05-09','2026-09-20','2026-10-10','2027-01-31','2027-02-14','2027-05-08','2027-09-26','2027-10-09']);
  const LAST = '2027-12-31';

  function addDays(iso, n) { return new Date(Date.parse(iso + 'T00:00:00Z') + n * 86400000).toISOString().slice(0, 10); }
  function dow(iso) { return new Date(iso + 'T00:00:00Z').getUTCDay(); }
  function inHol(iso) {
    for (let i = 0; i < HOL.length; i++) if (iso >= HOL[i][0] && iso <= HOL[i][1]) return true;
    return false;
  }
  function isRest(iso) { const wd = dow(iso); return (wd === 0 || wd === 6 || inHol(iso)) && !WORK.has(iso); }
  function seqOf(iso) {
    let idx = 0, d = START;
    while (d < iso) { idx += isRest(d) ? 2 : 1; d = addDays(d, 1); }
    const g = (i) => ((i % 5) + 1);
    if (isRest(iso)) return [{ shift: 'day', group: g(idx) }, { shift: 'night', group: g(idx + 1) }];
    return [{ shift: 'night', group: g(idx) }];
  }
  function shiftName(s) { return s === 'day' ? tk('zhiban.shiftDay') : tk('zhiban.shiftNight'); }
  // 第5组内方桥与左浩按出现次序交替：锚点 2027-01-01 白班 = 方桥，之后每出现一次第5组班次换人
  function groupFiveOrdinal(iso, shift) {
    let n = 0, d = START, guard = 0;
    while (d <= iso && guard++ < 1200) {
      seqOf(d).forEach(function (x) {
        if (x.group !== MY_GROUP) return;
        if (d === iso && x.shift === shift) return; // count strictly before this slot
        n++;
      });
      d = addDays(d, 1);
    }
    return n; // 0-based index of this slot among group-5 slots
  }
  function whoOn(iso, shift) {
    // 2027-01-01 白班为第5组第 8 个班次（0-based 7）= 方桥；奇数位（0-based 偶?）见下：
    // 0-based 7 方桥 -> 7%2==1 方桥；故 %2==1 方桥，%2==0 左浩
    return (groupFiveOrdinal(iso, shift) % 2 === 1) ? '方桥' : '左浩';
  }
  function myShiftsOn(iso) {
    return seqOf(iso).filter(function (x) { return x.group === MY_GROUP && whoOn(iso, x.shift) === '左浩'; });
  }
  function groupFiveShiftsOn(iso) {
    return seqOf(iso).filter(function (x) { return x.group === MY_GROUP; })
      .map(function (x) { return { shift: x.shift, who: whoOn(iso, x.shift) }; });
  }
  function nextShifts(count) {
    const today = api.format.today();
    const out = []; let d = today; let guard = 0;
    while (out.length < count && d <= LAST && guard++ < 800) {
      myShiftsOn(d).forEach(function (s) { if (out.length < count) out.push({ date: d, shift: s.shift }); });
      d = addDays(d, 1);
    }
    return out;
  }
  function dateLabel(iso) {
    try { const d = new Date(iso + 'T12:00:00Z'); const wd = '日一二三四五六'[d.getUTCDay()]; return (d.getUTCMonth() + 1) + '月' + d.getUTCDate() + '日 周' + wd; } catch (e) { return iso; }
  }
  function monthTitle(ym) { const p = ym.split('-'); return p[0] + '年' + Number(p[1]) + '月'; }
  function monthShift(ym, delta) {
    const p = ym.split('-'); const d = new Date(Date.UTC(Number(p[0]), Number(p[1]) - 1 + delta, 1));
    return d.getUTCFullYear() + '-' + ('0' + (d.getUTCMonth() + 1)).slice(-2);
  }

  function eventsForRange(fromIso, toIso, marksOnly) {
    const out = [];
    let d = fromIso;
    while (d <= toIso) {
      myShiftsOn(d).forEach(function (s) {
        if (marksOnly) { out.push([d, s.shift]); return; }
        out.push({
          id: 'zhiban-' + d + '-' + s.shift, date: d, time: '', endTime: null,
          title: '⭐ ' + shiftName(s.shift),
          description: tk('zhiban.team', { name: TEAMS[MY_GROUP].lead, phone: TEAMS[MY_GROUP].leadPhone }),
          memberId: null, location: '', fullDayFiller: false, pinnHref: '', pinnCalName: '', isRecurring: false,
          pinnHoliday: 'addon', pinnColor: s.shift === 'day' ? '#C0392B' : '#7A3E9D', pinnBadge: '⭐ ' + tk('zhiban.title')
        });
      });
      d = addDays(d, 1);
    }
    return out;
  }

  let pageEl = null;
  let viewYM = '';
  let viewMode = ''; // 'auto' | 'list' | 'grid'
  function effMode() { return viewMode || 'grid'; }

  function monthHtml(ym) {
    const today = api.format.today();
    const p = ym.split('-');
    const y = Number(p[0]), m = Number(p[1]);
    const first = ym + '-01';
    const daysInMonth = new Date(Date.UTC(y, m, 0)).getUTCDate();
    const lead = dow(first); // 0=Sun
    const weekStarts = ['日','一','二','三','四','五','六'];
    let dayCount = 0, nightCount = 0;
    let cells = '';
    for (let i = 0; i < lead; i++) cells += '<div class="zb-cell empty"></div>';
    for (let day = 1; day <= daysInMonth; day++) {
      const iso = ym + '-' + ('0' + day).slice(-2);
      const slots = groupFiveShiftsOn(iso);
      const mine = slots.filter(function (s) { return s.who === '左浩'; });
      mine.forEach(function (s) { if (s.shift === 'day') dayCount++; else nightCount++; });
      const badge = slots.map(function (s) {
        const isMine = s.who === '左浩';
        // 月历格子仅约 45px 宽：用 2 字短标签，完整显示不省略
        const short = s.shift === 'day' ? '白' : '夜';
        const label = isMine ? ('⭐' + short) : ('方' + short);
        return '<span class="zb-chip ' + (isMine ? 'mine ' : 'other ') + (s.shift === 'day' ? 'zb-day' : 'zb-night') + '">' + esc(label) + '</span>';
      }).join('');
      cells += '<div class="zb-cell' + (iso === today ? ' today' : '') + (mine.length ? ' duty' : '') + '">' +
        '<div class="zb-dnum">' + day + '</div>' + badge + '</div>';
    }
    const mode = effMode();
    const switchBtn = '<button type="button" class="zb-btn" data-zb-mode="1">' + esc(mode === 'list' ? tk('zhiban.modeGrid') : tk('zhiban.modeList')) + '</button>';
    let h = '<div class="zb-card zb-month-card">';
    h += '<div class="zb-month-head">' +
      '<button type="button" class="zb-btn zb-nav" data-zb-prev="1" aria-label="prev">‹</button>' +
      '<div class="zb-month-title">' + esc(monthTitle(ym)) + '</div>' +
      '<button type="button" class="zb-btn zb-nav" data-zb-next="1" aria-label="next">›</button></div>';
    h += '<div class="zb-modebar">' + switchBtn + '</div>';
    if (mode === 'list') {
      h += '<div class="zb-list">';
      let any = false;
      for (let day = 1; day <= daysInMonth; day++) {
        const iso = ym + '-' + ('0' + day).slice(-2);
        const slots = groupFiveShiftsOn(iso);
        if (!slots.length) continue;
        any = true;
        const chips = slots.map(function (s) {
          const isMine = s.who === '左浩';
          const label = isMine ? ('⭐ ' + shiftName(s.shift)) : (shiftName(s.shift) + '（' + s.who + '）');
          return '<span class="zb-chip' + (isMine ? ' mine' : ' other') + ' ' + (s.shift === 'day' ? 'zb-day' : 'zb-night') + '">' + esc(label) + '</span>';
        }).join('');
        const wd = '日一二三四五六'[dow(iso)];
        const isToday = iso === today;
        h += '<div class="zb-list-row' + (isToday ? ' is-today' : '') + '">' +
          '<div class="zb-l-date">' + esc((day) + '日') + ' <small>周' + wd + (isToday ? ' · 今天' : '') + '</small></div>' +
          '<div class="zb-l-chips">' + chips + '</div></div>';
      }
      h += '</div>';
      if (!any) h += '<div class="zb-sub" style="text-align:center;padding:8px 0">' + esc(tk('zhiban.noGroup')) + '</div>';
    } else {
      h += '<div class="zb-weekrow">' + weekStarts.map(function (w) { return '<div>' + w + '</div>'; }).join('') + '</div>';
      h += '<div class="zb-grid">' + cells + '</div>';
      h += '<div class="zb-legend">' + esc(tk('zhiban.legendGrid')) + '</div>';
    }
    h += '<div class="zb-summary">' + esc(tk('zhiban.monthSummary', { d: dayCount, n: nightCount })) + '</div>';
    h += '</div>';
    return h;
  }

  function drawPage(el) {
    pageEl = el;
    const today = api.format.today();
    if (!viewYM || !viewYM.startsWith(today.slice(0, 7))) viewYM = today.slice(0, 7);
    if (!el.querySelector('.zb-scroll')) {
      el.innerHTML = '<div class="zb-scroll"><div class="zb-root">' +
        '<div class="zb-page-head"><h2 class="zb-title">🛡 ' + esc(tk('zhiban.title')) + '</h2>' +
        '<div class="zb-sub">' + esc(tk('zhiban.view.month')) + ' · ' + esc(tk('zhiban.team', { name: TEAMS[MY_GROUP].lead, phone: TEAMS[MY_GROUP].leadPhone })) + '</div></div>' +
        '<div class="zb-monthslot"></div></div></div>';
      el.addEventListener('click', function (e) {
        if (e.target.closest('[data-zb-mode]')) { viewMode = effMode() === 'list' ? 'grid' : 'list'; drawMonth(); }
        else if (e.target.closest('[data-zb-prev]')) { viewYM = monthShift(viewYM, -1); drawMonth(); }
        else if (e.target.closest('[data-zb-next]')) { viewYM = monthShift(viewYM, 1); drawMonth(); }
      });
    }
    drawMonth();
  }
  function drawMonth() {
    if (!pageEl) return;
    const slot = pageEl.querySelector('.zb-monthslot');
    if (slot) slot.innerHTML = monthHtml(viewYM);
  }

  window.pinnAddon.register({
    id: 'zhiban',
    view: { label: function () { return tk('zhiban.title'); }, show: function (el) { drawPage(el); }, hide: function () { pageEl = null; } },
    tiles: [{
      id: 'zhiban', icon: '🛡',
      label: function () { return tk('zhiban.title'); },
      hint: function () { return tk('zhiban.subtitle'); },
      available: function () { return true; },
      render: function (body) {
        if (!body) return;
        if (!body.dataset.zbWired) { body.dataset.zbWired = '1'; body.addEventListener('click', function () { api.ui.openView('zhiban'); }); }
        const today = api.format.today();
        const t = myShiftsOn(today)[0];
        const list = nextShifts(1)[0];
        if (t) {
          body.innerHTML = '<div class="zb-tile"><div class="zb-tk">🛡 ' + esc(tk('zhiban.tileToday')) + ' · ⭐' + '</div><div class="zb-tbig">' + esc(shiftName(t.shift)) + '</div><div class="zb-sm">' + esc(tk('zhiban.team', { name: TEAMS[MY_GROUP].lead, phone: TEAMS[MY_GROUP].leadPhone })) + '</div></div>';
        } else if (list) {
          const n = Math.max(0, Math.round((Date.parse(list.date + 'T00:00:00Z') - Date.parse(today + 'T00:00:00Z')) / 86400000));
          body.innerHTML = '<div class="zb-tile"><div class="zb-tk">🛡 ' + esc(tk('zhiban.tileNext')) + '</div><div class="zb-tbig">' + esc(dateLabel(list.date)) + ' · ' + esc(shiftName(list.shift)) + '</div><div class="zb-sm">' + esc(tk('zhiban.tileDays', { n: n })) + '</div><div class="zb-sm">' + esc(tk('zhiban.team', { name: TEAMS[MY_GROUP].lead, phone: TEAMS[MY_GROUP].leadPhone })) + '</div></div>';
        } else body.innerHTML = '<div class="zb-tile">' + esc(tk('zhiban.tileNone')) + '</div>';
      }
    }],
    settings: [{
      id: 'main', icon: '🛡',
      title: function () { return tk('zhiban.set.title'); },
      subtitle: function () { return tk('zhiban.set.sub'); },
      group: 'everyday', keywords: ['zhiban', '值班', 'duty'],
      render: function (body) {
        (async function () {
          let notify = true;
          try { const d = await api.server.get('/config'); if (d) notify = d.notify !== false; } catch (e) {}
          body.innerHTML = '<div>' +
            '<div class="zb-sm" style="margin-bottom:8px">' + esc(tk('zhiban.set.fixed', { name: TEAMS[MY_GROUP].names })) + '</div>' +
            '<label style="display:flex;align-items:center;gap:8px;padding:4px 0;font-size:13px"><input type="checkbox" data-zb-notify="1"' + (notify ? ' checked' : '') + '> <span>' + esc(tk('zhiban.set.notify')) + '</span></label>' +
            '<button type="button" class="zb-btn primary" data-zb-save="1" style="margin-top:8px">' + esc(tk('zhiban.set.save')) + '</button></div>';
          body.addEventListener('click', async function (e) {
            if (!e.target.closest('[data-zb-save]')) return;
            const nb = !!body.querySelector('[data-zb-notify]').checked;
            try { await api.server.post('/config', { notify: nb }); api.ui.toast(tk('zhiban.set.saved')); } catch (err) { api.ui.toast(err.message || 'error', true); }
          });
        })();
      }
    }],
    link: function (p) {
      if (!p.get('zhiban')) return false;
      api.ui.openView('zhiban');
      return true;
    },
    help: { icon: '🛡', title: function () { return tk('zhiban.title'); }, quick: function () { return tk('zhiban.help.quick'); }, detail: function () { return tk('zhiban.help.detail'); } },
    provides: {
      'calendar.events': function () { return eventsForRange('2026-12-01', '2027-12-31', false); },
      'calendar.yearMarks': function (year) {
        const map = {};
        eventsForRange(year + '-01-01', year + '-12-31', true).forEach(function (x) {
          map[x[0]] = map[x[0]] || { dots: [] };
          if (map[x[0]].dots.indexOf('#2F6F8F') < 0) map[x[0]].dots.push(x[1] === 'day' ? '#C0392B' : '#7A3E9D');
        });
        return map;
      }
    }
  });
})();
