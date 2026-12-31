/* pinn. – js/finrec.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Recurring entries (split out of js/finance.js in 2.9.9.1, otherwise unchanged): intervals from weekly
   to yearly (FIN_INTERVALS), start/end dates of a recurring entry, the amount valid on a date (history of
   amount changes) and all dates of an entry in a range (finRec…, finIsoAddDays), plus the planned entries
   up to two years ahead and the merged entries of a range (finPlannedEntries, finEntriesInRange). Used by
   the periods and evaluation in js/finance.js, by js/financeexpense.js and by js/savings.js.

   Loads right before js/finance.js: nothing runs here while the file loads. The getters on FIN_INTERVALS
   are lazy and are only evaluated when an interval label is shown.
*/

/* ---------- Recurring entries (weekly to yearly) ---------- */
const FIN_INTERVALS = [
  { id: 'weekly', get label() { return tk('fin.interval.weekly'); }, perYear: 52 },
  { id: 'biweekly', get label() { return tk('fin.interval.biweekly'); }, perYear: 26 },
  { id: 'monthly', get label() { return tk('fin.interval.monthly'); }, perYear: 12 },
  { id: 'quarterly', get label() { return tk('fin.interval.quarterly'); }, perYear: 4 },
  { id: 'yearly', get label() { return tk('fin.interval.yearly'); }, perYear: 1 },
];
// Weekday names (Sunday first, like Date.getDay()) in the language of the app
function finWeekdayName(day) { return new Date(2000, 0, 2 + day).toLocaleDateString(sysLocale(), { weekday: 'long' }); }
function finIsoAddDays(iso, days) {
  const d = new Date(iso + 'T00:00:00');
  return isoDate(new Date(d.getFullYear(), d.getMonth(), d.getDate() + days));
}
function finRecInterval(r) {
  return FIN_INTERVALS.some(i => i.id === (r && r.interval)) ? r.interval : 'monthly';
}
function finIntervalInfo(id) { return FIN_INTERVALS.find(i => i.id === id) || FIN_INTERVALS[2]; }
// First booking day (older entries only know since 'YYYY-MM' + day)
function finRecStart(r) {
  if (r && /^\d{4}-\d{2}-\d{2}$/.test(r.start || '')) return r.start;
  if (r && /^\d{4}-\d{2}$/.test(r.since || '')) {
    const y = Number(r.since.slice(0, 4)), m = Number(r.since.slice(5, 7));
    const dim = new Date(y, m, 0).getDate();
    return r.since + '-' + pad2(Math.min(Math.max(1, Number(r.day) || 1), dim));
  }
  return '';
}
// Last possible booking day ('' = keeps running). Older entries: 'YYYY-MM' = until the end of the month.
function finRecUntil(r) {
  if (!r || !r.until) return '';
  if (/^\d{4}-\d{2}-\d{2}$/.test(r.until)) return r.until;
  if (/^\d{4}-\d{2}$/.test(r.until)) {
    const y = Number(r.until.slice(0, 4)), m = Number(r.until.slice(5, 7));
    return r.until + '-' + pad2(new Date(y, m, 0).getDate());
  }
  return '';
}
// All booking days of a recurring entry between fromIso and toIso (inclusive)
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
    // Monthly booking day: for older entries the stored day (e.g. the 31st), otherwise the day of the start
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
// Next booking day from (and including) fromIso - '' if ended
function finRecNext(r, fromIso = finTodayIso()) {
  return finRecDates(r, fromIso, finIsoAddDays(fromIso, 400))[0] || '';
}
// Amount on a day (changes apply from history[].from; older entries: from = 'YYYY-MM')
function finRecurringAmountFor(r, key) {
  const hist = (Array.isArray(r.history) ? r.history : []).slice().sort((a, b) => (a.from < b.from ? -1 : 1));
  let amt = Number(r.amount) || 0;
  if (hist.length) amt = Number(hist[0].amount) || 0;
  hist.forEach(h => { if (h.from <= key) amt = Number(h.amount) || 0; });
  return amt;
}
// Amount converted to one month (for summaries)
function finRecMonthly(r, key = finTodayIso()) {
  return finRecurringAmountFor(r, key) * finIntervalInfo(finRecInterval(r)).perYear / 12;
}
function finRecIsRunning(r, todayIso = finTodayIso()) {
  const until = finRecUntil(r);
  return !until || until >= todayIso;
}
// "every Monday", "every month on the 5th", "every 3 months on the 5th (Jan, Apr, Jul, Oct)" …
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
// Planned entries: recurring entries AFTER today, up to the end of the year after next (so
// always at least two years ahead). Ended or cancelled entries end with their until.
// They never count as spent – only in future periods and as „noch geplant“.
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

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('finrec');
