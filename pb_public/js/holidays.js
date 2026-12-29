/* pinn. – Holidays in the calendar (js/holidays.js)
   Part of the app code that used to be a single block in index.html. Classic script, no build step:
   it is loaded right after the inline script of index.html and before the other files in js/
   (the load order is listed at the bottom of index.html and in pinn-setup.sh).
   Contents: public holidays calculated locally per federal state (hcPublicHolidays, hcEaster), school holidays from the server
   (hcLoadSchoolHolidays, cache) and homeCalendarEvents, which adds both to the calendar as read-only entries.
   Since 2.9.1 the public holidays are chosen by country: Germany keeps the holidays of the federal state, China (CN) gets
   the statutory holidays of the State Council (lunar calendar and the solar term Qingming, calculated locally). */

/* ---------- Public holidays (local) and school holidays (server) in the calendar ---------- */
var LS_SCHOOL_HOLIDAYS = 'pinn.schoolHolidays'; // { 'NW|2026': { ts, list: [{ name, from, until }] } } (until 2.0.0 liste/von/bis, still read)
var hcSig = '';
var hcList = [];
var hcLoadingSchool = false;
function hcInvalidate() { hcSig = ''; }
function hcEaster(y) {
  const a = y % 19, b = Math.floor(y / 100), c = y % 100, d = Math.floor(b / 4), e = b % 4;
  const f = Math.floor((b + 8) / 25), g = Math.floor((b - f + 1) / 3), h = (19 * a + b - d - g + 15) % 30;
  const i = Math.floor(c / 4), k = c % 4, l = (32 + 2 * e + 2 * i - h - k) % 7, m = Math.floor((a + 11 * h + 22 * l) / 451);
  const month = Math.floor((h + l - 7 * m + 114) / 31), day = ((h + l - 7 * m + 114) % 31) + 1;
  return new Date(y, month - 1, day);
}
/* ---------- Chinese calendar: lunar months and the solar term Qingming ---------- */
// Lunar table 1900 - 2100: one value per year, the bits hold the length of the months and the leap month
var HC_LUNAR = [
  0x04bd8,0x04ae0,0x0a570,0x054d5,0x0d260,0x0d950,0x16554,0x056a0,0x09ad0,0x055d2,
  0x04ae0,0x0a5b6,0x0a4d0,0x0d250,0x1d255,0x0b540,0x0d6a0,0x0ada2,0x095b0,0x14977,
  0x04970,0x0a4b0,0x0b4b5,0x06a50,0x06d40,0x1ab54,0x02b60,0x09570,0x052f2,0x04970,
  0x06566,0x0d4a0,0x0ea50,0x06e95,0x05ad0,0x02b60,0x186e3,0x092e0,0x1c8d7,0x0c950,
  0x0d4a0,0x1d8a6,0x0b550,0x056a0,0x1a5b4,0x025d0,0x092d0,0x0d2b2,0x0a950,0x0b557,
  0x06ca0,0x0b550,0x15355,0x04da0,0x0a5b0,0x14573,0x052b0,0x0a9a8,0x0e950,0x06aa0,
  0x0aea6,0x0ab50,0x04b60,0x0aae4,0x0a570,0x05260,0x0f263,0x0d950,0x05b57,0x056a0,
  0x096d0,0x04dd5,0x04ad0,0x0a4d0,0x0d4d4,0x0d250,0x0d558,0x0b540,0x0b6a0,0x195a6,
  0x095b0,0x049b0,0x0a974,0x0a4b0,0x0b27a,0x06a50,0x06d40,0x0af46,0x0ab60,0x09570,
  0x04af5,0x04970,0x064b0,0x074a3,0x0ea50,0x06b58,0x055c0,0x0ab60,0x096d5,0x092e0,
  0x0c960,0x0d954,0x0d4a0,0x0da50,0x07552,0x056a0,0x0abb7,0x025d0,0x092d0,0x0cab5,
  0x0a950,0x0b4a0,0x0baa4,0x0ad50,0x055d9,0x04ba0,0x0a5b0,0x15176,0x052b0,0x0a930,
  0x07954,0x06aa0,0x0ad50,0x05b52,0x04b60,0x0a6e6,0x0a4e0,0x0d260,0x0ea65,0x0d530,
  0x05aa0,0x076a3,0x096d0,0x04afb,0x04ad0,0x0a4d0,0x1d0b6,0x0d250,0x0d520,0x0dd45,
  0x0b5a0,0x056d0,0x055b2,0x049b0,0x0a577,0x0a4b0,0x0aa50,0x1b255,0x06d20,0x0ada0,
  0x14b63,0x09370,0x049f8,0x04970,0x064b0,0x168a6,0x0ea50,0x06b20,0x1a6c4,0x0aae0,
  0x0a2e0,0x0d2e3,0x0c960,0x0d557,0x0d4a0,0x0da50,0x05d55,0x056a0,0x0a6d0,0x055d4,
  0x052d0,0x0a9b8,0x0a950,0x0b4a0,0x0b6a6,0x0ad50,0x055a0,0x0aba4,0x0a5b0,0x052b0,
  0x0b273,0x06930,0x07337,0x06aa0,0x0ad50,0x14b55,0x04b60,0x0a570,0x054e4,0x0d160,
  0x0e968,0x0d520,0x0daa0,0x16aa6,0x056d0,0x04ae0,0x0a9d4,0x0a2d0,0x0d150,0x0f252,0x0d520,
];
// Solar terms: minutes after the start of the year (the 6th term is Qingming)
var HC_TERMS = [0,21208,42467,63836,85337,107014,128867,150921,173149,195551,218072,240693,263343,285989,308563,331033,353350,375494,397447,419210,440795,462224,483532,504758];
function hcLunarLeapMonth(y) { return HC_LUNAR[y - 1900] & 0xf; }
function hcLunarLeapDays(y) { return hcLunarLeapMonth(y) ? ((HC_LUNAR[y - 1900] & 0x10000) ? 30 : 29) : 0; }
function hcLunarMonthDays(y, m) { return (HC_LUNAR[y - 1900] & (0x10000 >> m)) ? 30 : 29; }
function hcLunarYearDays(y) {
  let sum = 348;
  for (let i = 0x8000; i > 0x8; i >>= 1) sum += (HC_LUNAR[y - 1900] & i) ? 1 : 0;
  return sum + hcLunarLeapDays(y);
}
// Lunar date (month 1..12, day 1..30, leap flag) -> "YYYY-MM-DD"
function hcLunarToSolar(y, m, d, leap) {
  if (y < 1900 || y > 2100) return '';
  let offset = 0;
  for (let i = 1900; i < y; i++) offset += hcLunarYearDays(i);
  const lm = hcLunarLeapMonth(y);
  for (let i = 1; i < m; i++) {
    offset += hcLunarMonthDays(y, i);
    if (lm > 0 && i === lm) offset += hcLunarLeapDays(y);
  }
  if (leap) offset += hcLunarMonthDays(y, m);
  offset += d - 1;
  const t = new Date(Date.UTC(1900, 0, 31) + offset * 86400000);
  return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
}
// Day of a solar term (Qingming = number 6) in April
function hcTermDay(y, n) {
  const t = new Date((31556925974.7 * (y - 1900) + HC_TERMS[n] * 60000) + Date.UTC(1900, 0, 6, 2, 5));
  return t.getUTCDate();
}
// A date of the Gregorian calendar shifted by days (UTC, without a time zone shift)
function hcShift(iso, n) {
  const p = String(iso).split('-');
  const t = new Date(Date.UTC(+p[0], +p[1] - 1, +p[2]) + n * 86400000);
  return t.getUTCFullYear() + '-' + pad2(t.getUTCMonth() + 1) + '-' + pad2(t.getUTCDate());
}
// The app language decides the name of the Chinese holidays
function hcAppIsZh() {
  try { return !!(window.PINN_I18N && PINN_I18N.current === 'zh'); } catch (e) { return false; }
}
// Statutory holidays of China (law of 2025): New Year, Spring Festival (including the last day of the 12th month),
// Qingming, Labour Day, Dragon Boat Festival, Mid-Autumn Festival, National Day
function hcCnPublicHolidays(y) {
  if (y < 1901 || y > 2100) return [];
  const zh = hcAppIsZh();
  const nm = (a, b) => (zh ? a : b);
  const cny = hcLunarToSolar(y, 1, 1, false);
  if (!cny) return [];
  const rows = [
    [y + '-01-01', nm('元旦', "New Year's Day")],
    [hcShift(cny, -1), nm('除夕', "Chinese New Year's Eve")],
    [cny, nm('春节', 'Spring Festival')],
    [hcShift(cny, 1), nm('春节', 'Spring Festival')],
    [hcShift(cny, 2), nm('春节', 'Spring Festival')],
    [y + '-04-' + pad2(hcTermDay(y, 6)), nm('清明节', 'Qingming Festival')],
    [y + '-05-01', nm('劳动节', 'Labour Day')],
    [y + '-05-02', nm('劳动节', 'Labour Day')],
    [hcLunarToSolar(y, 5, 5, false), nm('端午节', 'Dragon Boat Festival')],
    [hcLunarToSolar(y, 8, 15, false), nm('中秋节', 'Mid-Autumn Festival')],
    [y + '-10-01', nm('国庆节', 'National Day')],
    [y + '-10-02', nm('国庆节', 'National Day')],
    [y + '-10-03', nm('国庆节', 'National Day')],
  ];
  // Two holidays can fall on the same day (e.g. Mid-Autumn Festival and National Day): one entry
  const byDate = new Map();
  rows.filter(r => /^\d{4}-\d{2}-\d{2}$/.test(r[0])).forEach(r => {
    const old = byDate.get(r[0]);
    byDate.set(r[0], old ? { date: r[0], name: old.name + ' · ' + r[1], regional: false } : { date: r[0], name: r[1], regional: false });
  });
  return Array.from(byDate.values()).sort((a, b) => (a.date < b.date ? -1 : (a.date > b.date ? 1 : 0)));
}
// Public holidays per federal state; regional = only in parts of the state
function hcPublicHolidays(y, bl) {
  const easter = hcEaster(y);
  const off = (n) => { const d = new Date(easter); d.setDate(d.getDate() + n); return isoDate(d); };
  const fix = (m, d) => `${y}-${String(m).padStart(2, '0')}-${String(d).padStart(2, '0')}`;
  const bb = (() => { const d = new Date(y, 10, 22); while (d.getDay() !== 3) d.setDate(d.getDate() - 1); return isoDate(d); })();
  const rows = [
    [fix(1, 1), tk('holiday.newYear')],
    [fix(1, 6), tk('holiday.epiphany'), ['BW', 'BY', 'ST']],
    [fix(3, 8), tk('holiday.womensDay'), (bl === 'BE' && y >= 2019) || (bl === 'MV' && y >= 2023) ? [bl] : []],
    [off(-2), tk('holiday.goodFriday')],
    [off(0), tk('holiday.easterSunday'), ['BB']],
    [off(1), tk('holiday.easterMonday')],
    [fix(5, 1), tk('holiday.labourDay')],
    [off(39), tk('holiday.ascension')],
    [off(49), tk('holiday.whitSunday'), ['BB']],
    [off(50), tk('holiday.whitMonday')],
    [off(60), tk('holiday.corpusChristi'), ['BW', 'BY', 'HE', 'NW', 'RP', 'SL'], ['SN', 'TH']],
    [fix(8, 15), tk('holiday.assumption'), ['SL'], ['BY']],
    [fix(9, 20), tk('holiday.childrensDay'), y >= 2019 ? ['TH'] : []],
    [fix(10, 3), tk('holiday.germanUnity')],
    [fix(10, 31), tk('holiday.reformation'), ['BB', 'HB', 'HH', 'MV', 'NI', 'SN', 'ST', 'SH', 'TH']],
    [fix(11, 1), tk('holiday.allSaints'), ['BW', 'BY', 'NW', 'RP', 'SL']],
    [bb, tk('holiday.repentance'), ['SN']],
    [fix(12, 25), tk('holiday.christmas1')],
    [fix(12, 26), tk('holiday.christmas2')],
  ];
  const out = [];
  rows.forEach(([date, name, only, regional]) => {
    if (!only || only.includes(bl)) out.push({ date, name, regional: false });
    else if (regional && regional.includes(bl)) out.push({ date, name, regional: true });
  });
  return out;
}
function hcSchoolStore() {
  try {
    const o = JSON.parse(localStorage.getItem(LS_SCHOOL_HOLIDAYS) || '{}');
    if (!o || typeof o !== 'object') return {};
    // entries of a version before 2.0.0: { ts, liste: [{ name, von, bis }] }
    Object.keys(o).forEach(k => {
      const c = o[k];
      if (c && !Array.isArray(c.list) && Array.isArray(c.liste)) o[k] = { ts: c.ts, list: c.liste.map(f => ({ name: f.name, from: f.von, until: f.bis })) };
    });
    return o;
  } catch (e) { return {}; }
}
function hcFmtDate(d) {
  const p = String(d).split('-');
  if (p.length !== 3) return d;
  try { return new Date(+p[0], +p[1] - 1, +p[2]).toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }); } catch (e) { return `${p[2]}.${p[1]}.${p[0]}`; }
}
// Name of a German federal state in the app language (the codes in HOME_COUNTRIES stay the saved values)
// (keys written out in full so that the key check finds them)
const HOME_STATE_KEYS = {
  BW: 'state.BW',
  BY: 'state.BY',
  BE: 'state.BE',
  BB: 'state.BB',
  HB: 'state.HB',
  HH: 'state.HH',
  HE: 'state.HE',
  MV: 'state.MV',
  NI: 'state.NI',
  NW: 'state.NW',
  RP: 'state.RP',
  SL: 'state.SL',
  SN: 'state.SN',
  ST: 'state.ST',
  SH: 'state.SH',
  TH: 'state.TH',
};
function homeStateLabel(bl) {
  const key = HOME_STATE_KEYS[bl];
  if (key) return tk(key);
  // Chinese provinces: Chinese name in the Chinese app, English name otherwise
  if (typeof HOME_STATES_CN !== 'undefined' && HOME_STATES_CN[bl]) {
    return hcAppIsZh() ? HOME_STATES_CN[bl][0] : HOME_STATES_CN[bl][1];
  }
  return ((typeof HOME_COUNTRIES !== 'undefined' && HOME_COUNTRIES[bl]) || bl);
}
// The country of the home (the holidays and the school holidays depend on it)
function hcCountry() {
  if (typeof homeCountry === 'function') { const c = homeCountry(); if (c) return c; }
  // A Chinese province in the state list is a sure sign, even if the address has no country
  const bl = homeState();
  if (bl && /^CN-/.test(bl)) return 'CN';
  try { if (window.PINN_REGION && PINN_REGION.countryCode) return String(PINN_REGION.countryCode).toUpperCase(); } catch (e) { /* ignore */ }
  return '';
}
// A German federal state is always Germany, even if the device is set to another country
function hcIsGermanState(bl) {
  return !!(bl && Object.prototype.hasOwnProperty.call(HOME_STATE_KEYS, bl));
}
// Additional calendar entries (read only): public holidays and school holidays
function homeCalendarEvents() {
  const bl = homeState();
  const country = hcCountry();
  // A German home keeps the German holidays, a Chinese home the statutory ones of China
  const isCn = country === 'CN' && !hcIsGermanState(bl);
  // Germany needs the federal state, China has the same statutory holidays in every province
  if (!bl && !isCn) return [];
  const o = homeOptions || {};
  const showHol = o.holidays !== false, showSchool = o.schoolHolidays !== false;
  if (!showHol && !showSchool) return [];
  const y = new Date().getFullYear();
  const store = showSchool ? hcSchoolStore() : {};
  const keys = bl ? Object.keys(store).filter(k => k.indexOf(bl + '|') === 0).sort() : [];
  const sig = [bl, country, showHol, showSchool, y, keys.map(k => k + ':' + (store[k].ts || 0)).join(',')].join('|');
  if (sig === hcSig) return hcList;
  const land = homeStateLabel(bl);
  // Description of the public holidays of the country
  const descHol = isCn
    ? (hcAppIsZh() ? '中国法定假日' : 'Statutory holidays of China')
    : (bl ? tk('holiday.public', { state: land }) : '');
  const mk = (id, date, title, desc, kind) => ({
    id, date, time: '', endTime: null, title, memberId: null, location: '', description: desc,
    fullDayFiller: false, pinnHref: '', pinnCalName: '', isRecurring: false, pinnHoliday: kind,
  });
  const out = [];
  if (showHol) {
    for (let yy = y - 1; yy <= y + 2; yy++) {
      const list = isCn ? hcCnPublicHolidays(yy) : (bl ? hcPublicHolidays(yy, bl) : []);
      list.forEach(h => out.push(mk('pinn-ft-' + h.date, h.date, h.name,
        isCn ? descHol : (h.regional ? tk('holiday.regional', { state: land }) : tk('holiday.public', { state: land })), 'publicHoliday')));
    }
  }
  if (showSchool) {
    const seen = new Set();
    keys.forEach(k => (store[k].list || []).forEach(f => {
      const sk = f.from + '|' + f.name;
      if (seen.has(sk) || !f.from || !f.until) return;
      seen.add(sk);
      const desc = tk('holiday.school', { state: land, from: hcFmtDate(f.from), to: hcFmtDate(f.until) });
      let d = f.from, guard = 0;
      while (d <= f.until && guard++ < 120) {
        out.push(mk('pinn-sf-' + d + '-' + sk, d, f.name, desc, 'schoolHoliday'));
        d = addDaysToDateStr(d, 1);
      }
    }));
  }
  hcSig = sig;
  hcList = out;
  return out;
}
async function hcLoadSchoolHolidays(force) {
  const bl = homeState();
  const o = homeOptions || {};
  if (!bl || o.schoolHolidays === false || hcLoadingSchool || !outboxFamily() || !pb.authStore.token) return;
  // The server has school holidays of the German federal states only; for other countries
  // there is nothing to load (no error, the calendar simply has no school holidays)
  if (!hcIsGermanState(bl) && hcCountry() !== 'DE') return;
  if (typeof navigator !== 'undefined' && navigator.onLine === false) return;
  const y = new Date().getFullYear();
  const store = hcSchoolStore();
  const years = [y - 1, y, y + 1].filter(yy => {
    const c = store[bl + '|' + yy];
    if (force || !c) return true;
    const maxAge = (Array.isArray(c.list) && c.list.length ? 7 : 1) * 86400000;
    return Date.now() - (Number(c.ts) || 0) > maxAge;
  });
  if (!years.length) return;
  hcLoadingSchool = true;
  let changed = false;
  try {
    for (const yy of years) {
      try {
        const res = await apiFetch('/api/pinn/residence/holidays?year=' + yy, { cache: 'no-store' });
        if (!res.ok) continue;
        const b = await res.json();
        if (b.error || b.state !== bl || !Array.isArray(b.schoolHolidays)) continue;
        store[bl + '|' + yy] = { ts: Date.now(), list: b.schoolHolidays };
        changed = true;
      } catch (e) { break; }
    }
  } finally {
    hcLoadingSchool = false;
  }
  if (!changed) return;
  Object.keys(store).forEach(k => {
    const parts = k.split('|');
    if (parts[0] !== bl || Number(parts[1]) < y - 1) delete store[k];
  });
  try { localStorage.setItem(LS_SCHOOL_HOLIDAYS, JSON.stringify(store)); } catch (e) { /* full */ }
  hcInvalidate();
  try { rebuildEvents(); renderCalendar(); } catch (e) { /* ignore */ }
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('holidays');
