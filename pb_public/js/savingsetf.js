/* pinn. – js/savingsetf.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares one
   global scope with index.html and the other files in js/.

   Contents (split out of js/savings.js in 2.9.9.1, otherwise unchanged): savings goals that hold a
   security – current prices (quote cache in local storage), ISIN checks, share formatting, the ETF/price
   evaluation (finEtfState, finEtfTimeline), the chart (finEtfChartSvg), the depot page section
   (finEtfDepotHtml) and the depot wiring (finWireEtfDepot).

   Loads right after js/savings.js; nothing here runs while the file loads except building the empty quote
   cache from local storage, so the order only matters for the depots part of js/savings.js, which calls
   these functions when the user opens a depot. */

/* ---------- Savings: ETFs / securities with current prices ----------
   A savings goal with an ISIN is an ETF savings plan. Every deposit (every savings instalment too) is
   converted into shares at the closing price of its day, every withdrawal is treated as a sale at the
   price of its day. Value = shares × current price. „Schon eingezahlt“ (already paid in) + „Anteile schon im Depot“
   (shares already in the depot) form the state before pinn. (without shares, „Schon eingezahlt“ is converted at
   the price on the day the goal was created).
   The server fetches the prices (pb_hooks/pinn-quotes.js, cached); the app also remembers them on the
   device so that values are shown offline as well. Order fees and taxes are not taken into account. */
const LS_FIN_QUOTES = 'pinn.quotes.cache';
let finQuotes = (() => {
  try { const c = JSON.parse(localStorage.getItem(LS_FIN_QUOTES) || '{}'); return (c && typeof c === 'object') ? c : {}; } catch (e) { return {}; }
})();
let finQuotesLoading = false;
let finQuotesLastLoad = 0;
let finQuotesError = '';
let finEtfChartSel = 'all';

function finNormIsin(s) { return String(s || '').toUpperCase().replace(/[^A-Z0-9]/g, ''); }
function finValidIsin(s) {
  s = String(s || '');
  if (!/^[A-Z]{2}[A-Z0-9]{9}[0-9]$/.test(s)) return false;
  let digits = '';
  for (const c of s) digits += /[A-Z]/.test(c) ? String(c.charCodeAt(0) - 55) : c;
  let sum = 0, dbl = false;
  for (let i = digits.length - 1; i >= 0; i--) {
    let d = Number(digits[i]);
    if (dbl) { d *= 2; if (d > 9) d -= 9; }
    sum += d;
    dbl = !dbl;
  }
  return sum % 10 === 0;
}
function finParseShares(str) {
  let s = String(str == null ? '' : str).replace(/\s/g, '');
  if (!s) return 0;
  if (s.includes(',')) s = s.replace(/\./g, '').replace(',', '.');
  const v = Number(s);
  return isFinite(v) && v >= 0 ? Math.round(v * 1e6) / 1e6 : NaN;
}
// Numbers in the locale of the region (country) of the family
function finNumLocale() { return (window.PINN_REGION && window.PINN_REGION.locale) || 'en-GB'; }
function finFmtShares(v) { return (Number(v) || 0).toLocaleString(finNumLocale(), { maximumFractionDigits: 4 }); }
function finFmtPct(v) { return (v > 0 ? '+' : v < 0 ? '−' : '') + Math.abs(v).toLocaleString(finNumLocale(), { maximumFractionDigits: 1, minimumFractionDigits: 1 }) + ' %'; }
function finIsEtfGoal(g) { return !!(g && finValidIsin(g.isin)); }
function finEtfGoals() { return finance.savingsGoals.filter(finIsEtfGoal); }
function finMergeHistory(a, b) {
  const map = new Map();
  (a || []).forEach(x => map.set(x[0], x[1]));
  (b || []).forEach(x => map.set(x[0], x[1]));
  return [...map.entries()].sort((x, y) => (x[0] < y[0] ? -1 : 1));
}
function finQuotesSave() {
  try { localStorage.setItem(LS_FIN_QUOTES, JSON.stringify(finQuotes)); } catch (e) { /* storage full - ignore */ }
}
// Price on a day: last closing price on or before that day; after the course the current price
function finPriceAt(q, iso) {
  if (!q) return 0;
  const h = Array.isArray(q.history) ? q.history : [];
  if (!h.length) return q.price > 0 ? q.price : 0;
  if (iso > h[h.length - 1][0]) return q.price > 0 ? q.price : h[h.length - 1][1];
  let lo = 0, hi = h.length - 1, idx = -1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (h[mid][0] <= iso) { idx = mid; lo = mid + 1; } else hi = mid - 1;
  }
  if (idx >= 0) return h[idx][1];
  // Shortly before the first known price (weekend/holiday): take the first one
  const gap = Math.round((new Date(h[0][0] + 'T00:00:00') - new Date(iso + 'T00:00:00')) / 86400000);
  return gap <= 10 ? h[0][1] : 0;
}
function finGoalStartDate(g) { return /^\d{4}-\d{2}-\d{2}$/.test(g.created || '') ? g.created : finTodayIso(); }
// State of an ETF savings goal on a day (default: today)
function finEtfState(g, entries, atIso = finTodayIso()) {
  const q = finQuotes[g.isin] || null;
  let shares = 0, invested = 0, unpriced = 0;
  const startCost = Number(g.startBalance) || 0;
  const startShares = Number(g.startShares) || 0;
  const startDate = finGoalStartDate(g);
  const withStart = startDate <= atIso || atIso === finTodayIso();
  if (withStart) {
    invested += startCost;
    if (startShares > 0) shares += startShares;
    else if (startCost) {
      const p = finPriceAt(q, startDate);
      if (p) shares += startCost / p; else unpriced += startCost;
    }
  }
  entries.forEach(e => {
    if (e.date > atIso) return;
    const a = Number(e.amount) || 0;
    invested += a;
    if (e.shares) { shares += e.shares; return; } // imported transaction with real shares
    const p = finPriceAt(q, e.date);
    if (p) shares += a / p; else unpriced += a;
  });
  if (shares < 0 && shares > -1e-6) shares = 0;
  const today = finTodayIso();
  const price = atIso >= today ? ((q && q.price > 0) ? q.price : finPriceAt(q, atIso)) : finPriceAt(q, atIso);
  const value = price ? shares * price + unpriced : invested;
  const gain = value - invested;
  return {
    q, price, shares, unpriced,
    invested: finRound(invested), value: finRound(value), gain: finRound(gain),
    gainPct: invested > 0 ? gain / invested * 100 : 0,
    hasPrice: !!price,
    dayPct: (q && q.price > 0 && q.prev > 0) ? (q.price / q.prev - 1) * 100 : null,
  };
}
// Course of value vs. paid in (month ends up to today) for the selected ETF goals
function finEtfTimeline(slots) {
  const todayIso = finTodayIso();
  let start = todayIso;
  slots.forEach(x => {
    if ((Number(x.goal.startBalance) || Number(x.goal.startShares)) && finGoalStartDate(x.goal) < start) start = finGoalStartDate(x.goal);
    x.entries.forEach(e => { if (e.date < start) start = e.date; });
  });
  if (start >= todayIso) return [];
  const s = new Date(start + 'T00:00:00');
  const now = new Date();
  const months = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth());
  const step = Math.max(1, Math.ceil(months / 48));
  const dates = [start];
  for (let k = step; k < months + 1; k += step) {
    const d = new Date(s.getFullYear(), s.getMonth() + k, 0); // month end
    const iso = isoDate(d);
    if (iso > start && iso < todayIso) dates.push(iso);
  }
  dates.push(todayIso);
  return dates.map(date => {
    let value = 0, invested = 0;
    slots.forEach(x => {
      const st = finEtfState(x.goal, x.entries, date);
      value += st.value; invested += st.invested;
    });
    return { date, value: finRound(value), invested: finRound(invested) };
  });
}
function finEtfChartSvg(points, heightPx = 150) {
  if (points.length < 2) return '';
  const W = 320, H = 130;
  const max = Math.max(1, ...points.map(p => Math.max(p.value, p.invested))) * 1.06;
  const x = i => (i / (points.length - 1) * W).toFixed(1);
  const y = v => (H - Math.max(0, v) / max * (H - 6)).toFixed(1);
  const line = key => points.map((p, i) => (i ? 'L' : 'M') + x(i) + ' ' + y(p[key])).join(' ');
  const last = points[points.length - 1];
  const color = last.value >= last.invested ? FIN_GREEN : FIN_RED;
  return `
    <svg viewBox="0 0 ${W} ${H}" preserveAspectRatio="none" class="block w-full" style="height:${heightPx}px" role="img" aria-label="${escapeHtml(tk('depot.valueDepositsOverTime'))}">
      <path d="${line('value')} L${W} ${H} L0 ${H} Z" fill="${color}" fill-opacity="0.12"></path>
      <path d="${line('invested')}" fill="none" stroke="currentColor" stroke-opacity="0.45" stroke-width="1.5" stroke-dasharray="5 4" vector-effect="non-scaling-stroke"></path>
      <path d="${line('value')}" fill="none" stroke="${color}" stroke-width="2.2" stroke-linejoin="round" vector-effect="non-scaling-stroke"></path>
    </svg>`;
}
// Fetch prices from the server (at most every 10 minutes, unless force)
async function loadEtfQuotes(force = false, onlyIsins = null) {
  if (finQuotesLoading || isCurrentUserGuest()) return;
  const goals = finEtfGoals();
  const isins = onlyIsins || [...new Set(goals.map(g => g.isin))];
  if (!isins.length) return;
  if (!force && !onlyIsins && Date.now() - finQuotesLastLoad < 10 * 60 * 1000) return;
  const entries = finSavingsEntries();
  const todayIso = finTodayIso();
  const req = isins.map(isin => {
    let ab = finIsoAddDays(todayIso, -30);
    goals.filter(g => g.isin === isin).forEach(g => {
      const link = 'position:' + g.id;
      entries.forEach(e => { if (e.link === link && e.date < ab) ab = e.date; });
      if (Number(g.startBalance) && finGoalStartDate(g) < ab) ab = finGoalStartDate(g);
    });
    ab = finIsoAddDays(ab, -7);
    const c = finQuotes[isin];
    const hasHist = c && Array.isArray(c.history) && c.history.length && c.histFrom && c.histFrom <= ab;
    return { isin, from: ab, until: hasHist ? c.history[c.history.length - 1][0] : '' };
  });
  finQuotesLoading = true;
  if (currentView === 'finance' && finTab === 'savings') finUpdateEtfRefreshBtn();
  try {
    const r = await finPost('/api/pinn/quotes', { isins: req, fresh: !!force });
    Object.values(r.quotes || {}).forEach(k => {
      if (!k || !k.isin) return;
      if (k.error && typeof serverMessageText === 'function') k.error = serverMessageText(k.error); // message of the server, translated
      const old = finQuotes[k.isin] || {};
      if (!(k.price > 0) && old.price > 0) { finQuotes[k.isin] = { ...old, error: k.error || '' }; return; }
      const incoming = Array.isArray(k.history) ? k.history : [];
      const history = k.delta ? finMergeHistory(old.history, incoming) : incoming;
      const histFrom = k.delta ? (old.histFrom || k.histFrom) : k.histFrom;
      finQuotes[k.isin] = { ...k, history, histFrom, loadedAt: Date.now() };
    });
    finQuotesError = '';
    finQuotesSave();
  } catch (err) {
    finQuotesError = (err instanceof TypeError || err.retry) ? tk('depot.noConnectionServerLast') : err.message;
  } finally {
    finQuotesLoading = false;
    finQuotesLastLoad = Date.now();
    if (currentView === 'finance' && finTab === 'savings') renderSavings();
  }
}
function finUpdateEtfRefreshBtn() {
  const b = document.getElementById('finEtfRefresh');
  if (b) b.innerHTML = finQuotesLoading ? '<span class="fin-etf-spin">↻</span>' : '↻';
}
function finEtfDepotHtml(ov) {
  const slots = ov.goals.filter(x => x.etf);
  if (!slots.length) return '';
  const tot = slots.reduce((a, x) => ({ value: a.value + x.etf.value, invested: a.invested + x.etf.invested }), { value: 0, invested: 0 });
  const gain = finRound(tot.value - tot.invested);
  const gainPct = tot.invested > 0 ? gain / tot.invested * 100 : 0;
  const gColor = gain >= 0 ? FIN_GREEN : FIN_RED;
  if (finEtfChartSel !== 'all' && !slots.some(x => x.goal.id === finEtfChartSel)) finEtfChartSel = 'all';
  const chartSlots = finEtfChartSel === 'all' ? slots : slots.filter(x => x.goal.id === finEtfChartSel);
  const points = finEtfTimeline(chartSlots);
  const chips = slots.length > 1 ? `<div class="flex flex-wrap gap-1.5 mt-4">
      <button type="button" class="fin-etf-chip px-2.5 py-1 rounded-full border border-ink/15 text-xs ${finEtfChartSel === 'all' ? 'active' : ''}" data-sel="all">${escapeHtml(tk('errorLog.all'))}</button>
      ${slots.map(x => `<button type="button" class="fin-etf-chip px-2.5 py-1 rounded-full border border-ink/15 text-xs ${finEtfChartSel === x.goal.id ? 'active' : ''}" data-sel="${escapeHtml(x.goal.id)}">${escapeHtml((x.goal.icon ? x.goal.icon + ' ' : '') + (x.goal.name || x.goal.isin))}</button>`).join('')}
    </div>` : '';
  const firstDate = points.length ? new Date(points[0].date + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' }) : '';
  const chart = points.length >= 2 ? `
    <div class="mt-3 text-ink">${finEtfChartSvg(points)}</div>
    <div class="flex justify-between text-[10px] text-ink/40 mt-1"><span>${escapeHtml(firstDate)}</span><span>${tk('bell.today')}</span></div>
    <div class="flex items-center gap-4 mt-2 text-[11px] text-ink/50">
      <span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 rounded" style="background:${points[points.length - 1].value >= points[points.length - 1].invested ? FIN_GREEN : FIN_RED}"></span>${escapeHtml(tk('depot.value'))}</span>
      <span class="inline-flex items-center gap-1.5"><span class="w-3 border-t-2 border-dashed border-ink/40"></span>${escapeHtml(tk('depot.paid'))}</span>
    </div>`
    : ('<p class="text-xs text-ink/45 mt-3">' + escapeHtml(tk('depot.historyAppearsAsSoon')) + '</p>');
  const rows = slots.map(x => {
    const g = x.goal, st = x.etf, q = st.q;
    const color = /^#[0-9a-fA-F]{6}$/.test(g.color || '') ? g.color : FIN_GREEN;
    let sub = `${escapeHtml(finKindInfo(finGoalKind(g)).label)} · ${escapeHtml(g.isin)} · ${escapeHtml(tk('depot.sharesN', { n: finFmtShares(st.shares) }))}`;
    if (st.hasPrice) {
      sub += ` ${tk('depot.price', { amount: fmtEur(st.price) })}`;
      if (st.dayPct !== null) sub += ` <span style="color:${st.dayPct >= 0 ? FIN_GREEN : FIN_RED}">${st.dayPct >= 0 ? '▲' : '▼'} ${finFmtPct(st.dayPct).replace(/^[+−]/, '')}</span>`;
    }
    const warn = !st.hasPrice ? `<span class="block text-[11px]" style="color:${FIN_RED}">${escapeHtml(tk('depot.noPriceAtCost'))}${q && q.error ? ' (' + escapeHtml(q.error.slice(0, 80)) + ')' : ''}</span>`
      : (q && q.currency && q.currency !== 'EUR') ? `<span class="block text-[11px] text-mustard">${escapeHtml(tk('depot.priceNotConvertedEuros', { v: q.currency }))}</span>` : '';
    const imported = g.importedUntil ? `<span class="block text-[11px] text-ink/40 truncate">${escapeHtml(tk('depot.importUntilAfterwardsSavings', { date: new Date(g.importedUntil + 'T00:00:00').toLocaleDateString(sysLocale()) }))}</span>` : '';
    return `
      <button type="button" class="fin-etf-row w-full flex items-center gap-3 py-2.5 border-t border-ink/10 first:border-t-0 text-left" data-goal="${escapeHtml(g.id)}">
        <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl" style="background:${color}22">${escapeHtml(g.icon || '📈')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${escapeHtml(g.name || (q && q.name) || g.isin)}</span>
          <span class="block text-xs text-ink/50 truncate">${sub}</span>
          ${imported}
          ${warn}
        </span>
        <span class="shrink-0 text-right">
          <span class="block text-sm font-semibold">${fmtEur(st.value)}</span>
          <span class="block text-xs" style="color:${st.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(st.gain)}${st.invested > 0 ? ' · ' + finFmtPct(st.gainPct) : ''}</span>
        </span>
      </button>`;
  }).join('');
  const fetched = slots.map(x => x.etf.q && x.etf.q.fetchedAt).filter(Boolean).sort().pop();
  const priceDates = slots.map(x => x.etf.q && x.etf.q.priceDate).filter(Boolean).sort();
  const stand = fetched
    ? tk('depot.pricesFetched', { time: new Date(fetched).toLocaleString(sysLocale(), { day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' }) }) + (priceDates.length ? ' ' + tk('depot.priceDate', { date: new Date(priceDates[0] + 'T00:00:00').toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit' }) }) : '')
    : tk('depot.noPricesLoadedYet');
  return `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.securities'))}</div>
          <div class="font-head text-3xl">${fmtEur(tot.value)}</div>
          <div class="text-xs text-ink/50 mt-0.5">${escapeHtml(tk('depot.paidIn', { amount: fmtEur(tot.invested) }))} · <b style="color:${gColor}">${finSignedEur(gain)}${tot.invested > 0 ? ' (' + finFmtPct(gainPct) + ')' : ''}</b></div>
        </div>
        <div class="shrink-0 flex items-center gap-2">
        <button type="button" id="finEtfImport" class="w-9 h-9 rounded-lg border border-ink/15 text-ink/60 hover:text-pine hover:border-pine transition grid place-items-center text-base leading-none" aria-label="${escapeHtml(tk('depot.importTransactions'))}" title="${escapeHtml(tk('depot.importTransactions'))}">⤓</button>
        <button type="button" id="finEtfRefresh" class="shrink-0 w-9 h-9 rounded-lg border border-ink/15 text-ink/60 hover:text-pine hover:border-pine transition grid place-items-center text-lg leading-none" aria-label="${escapeHtml(tk('depot.updatePrices'))}" title="${escapeHtml(tk('depot.updatePrices'))}">${finQuotesLoading ? '<span class="fin-etf-spin">↻</span>' : '↻'}</button>
        </div>
      </div>
      ${chips}
      ${chart}
      <div class="mt-3">${rows}</div>
      ${finQuotesError ? `<p class="text-xs mt-2" style="color:${FIN_RED}">${escapeHtml(finQuotesError)}</p>` : ''}
      <p class="text-[11px] text-ink/40 mt-2">${escapeHtml(stand)}. ${escapeHtml(tk('depot.priceNote'))}</p>
    </div>`;
}
function finWireEtfDepot(pane) {
  const btn = pane.querySelector('#finEtfRefresh');
  if (btn) btn.addEventListener('click', () => loadEtfQuotes(true));
  const impBtn = pane.querySelector('#finEtfImport');
  if (impBtn) impBtn.addEventListener('click', () => openImportModal(finSavingsDepot));
  pane.querySelectorAll('.fin-etf-chip').forEach(b => b.addEventListener('click', () => { finEtfChartSel = b.dataset.sel; renderSavings(); }));
  pane.querySelectorAll('.fin-etf-row').forEach(b => b.addEventListener('click', () => openGoalModal(b.dataset.goal)));
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('savingsetf');
