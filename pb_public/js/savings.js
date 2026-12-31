/* pinn. – js/savings.js
   Part of the pinn. web app (pb_public/index.html). Loaded as a classic <script>, no build step:
   all top-level functions and variables share one global scope with the inline script in
   index.html and the other files in js/. Load order matters – see index.html.
   Loaded first of the files in js/, right before js/contracts.js (js/outlook.js stays last and
   starts the app with bootApp()).

   Contents (moved unchanged from index.html in 1.52.0, only the comments were translated):
   - Savings (page "Finanzen", tab "Sparen") – depots and junior depots, positions and savings goals,
     evaluation (value, profit/loss), the popups for position, depot and savings instalment
   - The events of the savings goal, pocket money and balance popups, and the short feedback at the bottom
     (finShowToast); initSavingsAndAllowanceUi() also wires the popups of the modules below
   Split out in 2.9.9.1 (all loaded right after this file, unchanged):
   - js/savingsetf.js: ETFs and securities with current prices
   - js/allowance.js: pocket money (tab "Taschengeld") – plans per child, balance with movements, popup,
     display on the child page
   - js/financeimport.js: import of depot transactions from CSV and PDF
   64 functions and 12 top-level let/const/var declarations. index.html only calls these functions later
   (when the user acts or from bootApp). Only the registration at the end runs while this file loads.
   js/contracts.js calls initSavingsAndAllowanceUi() while it loads, and the modules above use the helpers
   here (finRound, finTodayIso …) – that is why this file comes before js/allowance.js, js/financeimport.js
   and js/contracts.js. */

/* ==========================================================
   Savings & pocket money ("Sparen & Taschengeld")
   ----------------------------------------------------------
   Savings
   - The basis are all bookings of the category „Sparen“ (one-off and recurring, up to today):
     positive amount = deposit into the savings, negative amount (minus) = withdrawal.
   - Depots (finance.depots, also junior depots for children) bundle positions. Every position
     (finance.savingsGoals, field depot) belongs to exactly one depot; bookings follow their position or
     are assigned only to the depot via link 'depot:<ID>'. Bookings without a valid assignment count
     towards the main depot (fixed ID 'haupt', or the first depot).
   - Display: overall overview of the depots that the own profile counts (personal setting
     finDepotsOut), below it a card per depot with value and a small chart; tapping opens the depot.
   - Savings goal with an ISIN = ETF savings plan: value at the current price (see „ETFs / Wertpapiere“ below).
   - Savings goals (finance.savingsGoals) collect the bookings assigned to them (link 'spar:<goal ID>')
     plus an optional opening balance („schon gespart“ = already saved). Bookings that are not assigned count as
     „Ohne Sparziel“ (without savings goal). If a goal is deleted, its bookings are kept.
   Pocket money
   - One recurring booking per child (finance.recurring with allowanceFor = member ID) under the
     category „Kinder“ and link 'kind:<member ID>' - so it appears automatically in the expenses.
     If the rhythm or start changes, the old plan is ended after the last payout and a new one is
     created - what was paid out so far stays unchanged.
   - Optionally a balance is kept (finance.pocketMoney): opening balance + all payouts +
     entered movements (finance.pocketLedger: spent / received).
   - With the tick „Taschengeld auf der Kinderseite anzeigen“ (m.kid.showAllowance) the child sees the amount,
     the next payout and - if kept - its balance.
   Everything is stored small in the family record (finance) and synchronised like the rest; nothing is
   calculated or stored in the background, only when displaying.
   ========================================================== */
const FIN_GOAL_ICONS = ['🎯', '📈', '🏢', '🎲', '🏖️', '✈️', '🚗', '🏠', '🛋️', '🎓', '💻', '📱', '🚲', '🎁', '🎄', '💍', '👶', '🐶', '🛟', '🌱', '🐷'];
// Kinds of positions: everything except „Sparziel“ (savings goal) has an ISIN and therefore a price
// IDs English since 2.0.0 (stage F2b; former: aktie, fonds, derivat, anleihe, wertpapier, ziel – pinn-vocab.js goalKind)
const FIN_GOAL_KINDS = [
  { id: 'etf', label: 'ETF', icon: '📈' },
  { id: 'share', get label() { return tk('depot.kind.share'); }, icon: '🏢' },
  { id: 'fund', get label() { return tk('depot.kind.fund'); }, icon: '🧺' },
  { id: 'derivative', get label() { return tk('depot.kind.derivative'); }, icon: '🎲' },
  { id: 'bond', get label() { return tk('depot.kind.bond'); }, icon: '📜' },
  { id: 'security', get label() { return tk('depot.kind.other'); }, icon: '📄' },
  { id: 'goal', get label() { return tk('depot.kind.goal'); }, icon: '🎯' },
];
const FIN_DEPOT_ICONS = ['💼', '🏦', '📈', '💰', '🐷', '🌱', '🧒', '👧', '👦', '🐣', '🎓', '🛟', '🏠', '⭐'];
const FIN_DEPOT_COLORS = ['#3D5A80', '#2F9E5B', '#E07A5F', '#8E6BBF', '#2A9D8F', '#D4A017', '#C0567A', '#4A6FA5'];
const FIN_GOAL_COLORS = ['#2F9E5B', '#3D5A80', '#E07A5F', '#D4A017', '#8E6BBF', '#2A9D8F', '#C0567A', '#4A6FA5'];
const FIN_KID_RHYTHM = {
  get weekly() { return tk('pocket.rhythm.weekly'); }, get biweekly() { return tk('pocket.rhythm.biweekly'); },
  get monthly() { return tk('pocket.rhythm.monthly'); }, get quarterly() { return tk('pocket.rhythm.quarterly'); },
  get yearly() { return tk('pocket.rhythm.yearly'); },
};

function finRound(v) { return Math.round((Number(v) || 0) * 100) / 100; }
// Link of a booking "<type>:<id>": position, child, depot, vehicle (English since 2.0.0 stage F2b; the former prefixes
// spar, kind, fahrzeug of an add-on not adapted to 2.0 are read as well)
function finLinkParse(link) {
  const m = /^(position|child|depot|vehicle|spar|kind|fahrzeug):([A-Za-z0-9_-]{1,50})$/.exec(String(link || ''));
  return m ? { type: PINN_VOCAB.value('refPrefix', m[1]), id: m[2] } : null;
}
function finGoal(id) { return (finance && finance.savingsGoals.find(g => g.id === id)) || null; }
function finLinkLabel(link) {
  const l = finLinkParse(link);
  if (!l) return '';
  if (l.type === 'position') {
    const g = finGoal(l.id);
    if (!g) return '';
    const name = (g.icon ? g.icon + ' ' : '') + (g.name || tk('depot.position'));
    const d = finDepots().length > 1 ? finDepot(finGoalDepotId(g)) : null;
    return d ? name + ' · ' + (d.name || tk('depot.mainName')) : name;
  }
  if (l.type === 'depot') {
    const d = finDepot(l.id);
    return d ? finDepotLabel(d) : '';
  }
  if (l.type === 'vehicle') return paCall('vehicles.linkLabel', l.id) || ''; // add-on "vehicles" (since 1.174.0)
  const m = memberById(l.id);
  return m ? memberSelfTk(m, 'depot.forName') : '';
}

/* ---------- Savings: depots ----------
   finance.depots: { id, name, icon, color, type: 'depot' | 'junior', kid (member ID for a junior depot), bank, created }
   Which depots count towards the own overview is stored in finDepotsOut (hidden depots,
   saved with the personal design - so it applies per profile on all devices). */
let finSavingsDepot = null;       // opened depot (null = overall overview)
let finDepotPickerOpen = false;   // selection "Gesamt\u00fcbersicht" (overall overview) expanded
function finDepots() { return (finance && Array.isArray(finance.depots)) ? finance.depots : []; }
function finDepot(id) { return finDepots().find(d => d.id === id) || null; }
function finFallbackDepotId() {
  const ds = finDepots();
  if (ds.some(d => d.id === FIN_MAIN_DEPOT)) return FIN_MAIN_DEPOT;
  return ds.length ? ds[0].id : '';
}
function finGoalDepotId(g) { return (g && g.depot && finDepot(g.depot)) ? g.depot : finFallbackDepotId(); }
function finGoalsInDepot(depotId) { return finance.savingsGoals.filter(g => finGoalDepotId(g) === depotId); }
// depot of an (already resolved) assignment
function finLinkDepotId(link) {
  const l = finLinkParse(link);
  if (l && l.type === 'position') { const g = finGoal(l.id); if (g) return finGoalDepotId(g); }
  if (l && l.type === 'depot' && finDepot(l.id)) return l.id;
  return finFallbackDepotId();
}
function finDepotIncluded(id) { return !finDepotsOut.includes(id); }
function finIncludedDepotIds() { return finDepots().filter(d => finDepotIncluded(d.id)).map(d => d.id); }
function finDepotColor(d) { return d && /^#[0-9a-fA-F]{6}$/.test(d.color || '') ? d.color : '#3D5A80'; }
function finDepotLabel(d) { return d ? (d.icon ? d.icon + ' ' : '') + (d.name || tk('depot.mainName')) : ''; }
function finDepotSub(d) {
  if (!d) return '';
  const parts = [];
  if (d.type === 'junior') {
    const m = d.kid ? memberById(d.kid) : null;
    parts.push(tk('depot.juniorDepot') + (m ? ' · ' + memberSelfTk(m, 'depot.forName') : ''));
  } else parts.push(tk('depot.mainName'));
  if (d.bank) parts.push(d.bank);
  return parts.join(' · ');
}
function finSetDepotIncluded(id, on) {
  const set = new Set(finDepotsOut);
  if (on) set.delete(id); else set.add(id);
  finDepotsOut = [...set].filter(x => finDepot(x)).slice(0, 30);
  savePersonalDesign();
}
function finOpenDepot(id) {
  finSavingsDepot = id && finDepot(id) ? id : null;
  finEtfChartSel = 'all';
  const sc = document.getElementById('financeScroll');
  if (sc) sc.scrollTop = 0;
  renderSavings();
}
function finGoalKind(g) {
  const kind = g ? PINN_VOCAB.value('goalKind', g.kind) : '';
  if (g && FIN_GOAL_KINDS.some(k => k.id === kind)) return kind;
  return g && finValidIsin(g.isin) ? 'etf' : 'goal';
}
function finKindInfo(kind) { return FIN_GOAL_KINDS.find(k => k.id === kind) || FIN_GOAL_KINDS[0]; }
function finGoalOptionLabel(g) {
  const kind = finGoalKind(g);
  return (g.icon ? g.icon + ' ' : '') + (g.name || tk('depot.position')) + (kind !== 'goal' ? ' · ' + finKindInfo(kind).label : '');
}
function finSignedEur(v) {
  const r = finRound(v);
  return (r > 0 ? '+ ' : r < 0 ? '− ' : '') + fmtEur(Math.abs(r));
}
function finSetTab(tab) {
  if (typeof tab === 'string') tab = PINN_VOCAB.value('finTab', tab); // names of the tabs until 2.0.0 ("ausgaben" …)
  if (!['expenses', 'savings', 'allowance', 'contracts'].includes(tab)) return;
  if (tab === 'allowance' && !wgShowAllowanceTab()) tab = 'expenses';
  if (tab === 'savings' && finTab === 'savings') finSavingsDepot = null; // „Sparen“ tapped again = back to the overall overview
  finTab = tab;
  try { localStorage.setItem(LS_FIN_TAB, tab); } catch (e) { /* ignore */ }
  const sc = document.getElementById('financeScroll');
  if (sc) sc.scrollTop = 0;
  renderFinance();
}
// Default for a new savings booking: the only position in the depot, or the depot itself
function finDefaultGoalLink(depotId = null) {
  const ds = finDepots();
  const did = (depotId && finDepot(depotId)) ? depotId : (ds.length === 1 ? ds[0].id : '');
  if (did) {
    const goals = finGoalsInDepot(did);
    return goals.length === 1 ? 'position:' + goals[0].id : 'depot:' + did;
  }
  const goals = finance.savingsGoals;
  return goals.length === 1 ? 'position:' + goals[0].id : '';
}
function finTile(label, value, sub = '') {
  return `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 min-w-0">
      <div class="text-[10px] uppercase tracking-wide text-ink/40 truncate">${label}</div>
      <div class="text-base font-semibold leading-tight mt-0.5">${value}</div>
      ${sub ? `<div class="text-[11px] text-ink/50 truncate">${sub}</div>` : ''}
    </div>`;
}
function finMonthsUntil(iso) {
  const now = new Date();
  const d = new Date(iso + 'T00:00:00');
  return Math.max(1, (d.getFullYear() - now.getFullYear()) * 12 + (d.getMonth() - now.getMonth()));
}

/* ---------- Savings: evaluation ---------- */
// All savings movements up to toIso: bookings of the category „Sparen“ (one-off + recurring) and imported
// depot transactions. Bookings without an assignment are matched to a savings goal via name/ISIN in the
// description. For ETF goals with an import, bookings only count after the last imported day.
function finSavingsEntries(toIso = finTodayIso()) {
  const real = expenses.filter(e => e.category === FIN_SAVINGS_CATEGORY && e.date && e.date <= toIso);
  const rec = finRecurringEntries('1970-01-01', toIso).filter(e => e.category === FIN_SAVINGS_CATEGORY);
  const out = [];
  real.concat(rec).forEach(e => {
    const link = finResolveSavingsLink(e);
    const l = finLinkParse(link);
    const g = l && l.type === 'position' ? finGoal(l.id) : null;
    if (g && g.importedUntil && e.date <= g.importedUntil) return; // already contained in the import
    out.push(link === e.link ? e : { ...e, link });
  });
  finance.etfTrades.forEach(t => {
    if (t.date > toIso || !finGoal(t.goal)) return;
    const sign = t.type === 'sell' ? -1 : 1;
    out.push({
      id: t.id, trade: true, date: t.date, category: FIN_SAVINGS_CATEGORY, link: 'position:' + t.goal,
      amount: sign * (Number(t.amount) || 0), shares: Number(t.shares) > 0 ? sign * Number(t.shares) : null,
      title: t.type === 'sell' ? tk('depot.saleImport') : tk('depot.purchaseImport'), created: '',
    });
  });
  return out;
}
// Evaluation for the selected depots (null = all). allEntries: finSavingsEntries() calculated beforehand.
function finSavingsOverview(depotIds = null, allEntries = null) {
  const todayIso = finTodayIso();
  const inSet = id => !depotIds || depotIds.includes(id);
  const entries = (allEntries || finSavingsEntries(todayIso)).filter(e => inSet(finLinkDepotId(e.link)));
  const sixAgo = finPeriodRange('month', -6).startIso;
  const goals = finance.savingsGoals.filter(g => inSet(finGoalDepotId(g)))
    .map(g => ({ goal: g, balance: Number(g.startBalance) || 0, recent: 0, rate: 0, entries: [], etf: null }));
  const byId = new Map(goals.map(x => [x.goal.id, x]));
  let unassigned = 0, unassignedCount = 0;
  const loose = [];
  entries.forEach(e => {
    const amt = Number(e.amount) || 0;
    const l = finLinkParse(e.link);
    const slot = (l && l.type === 'position') ? byId.get(l.id) : null;
    if (slot) {
      slot.balance += amt;
      slot.entries.push(e);
      if (e.date >= sixAgo) slot.recent += amt;
    } else {
      unassigned += amt;
      unassignedCount++;
      loose.push(e);
    }
  });
  // Savings rate per position: recurring deposits (converted per month); otherwise the average of the last 6 months
  finance.recurring.filter(r => r.category === FIN_SAVINGS_CATEGORY && finRecIsRunning(r, todayIso)).forEach(r => {
    const l = finLinkParse(finResolveSavingsLink(r));
    const slot = (l && l.type === 'position') ? byId.get(l.id) : null;
    if (slot) slot.rate += finRecMonthly(r, todayIso);
  });
  goals.forEach(x => {
    x.balance = finRound(x.balance);
    x.invested = x.balance;
    if (x.rate <= 0 && x.recent > 0) x.rate = x.recent / 6;
    // Security (ETF, share …): value at the current price instead of the sum of the deposits
    if (finIsEtfGoal(x.goal)) {
      x.etf = finEtfState(x.goal, x.entries, todayIso);
      x.balance = x.etf.value;
      x.invested = x.etf.invested;
    }
  });
  const total = finRound(goals.reduce((s, x) => s + x.balance, 0) + unassigned);
  const invested = finRound(goals.reduce((s, x) => s + x.invested, 0) + unassigned);
  return { entries, goals, loose, unassigned: finRound(unassigned), unassignedCount, total, invested, gain: finRound(total - invested) };
}
// Savings rate (per month) of the running recurring „Sparen“ bookings in the selected depots
function finSavingsRate(depotIds = null) {
  const todayIso = finTodayIso();
  const recs = finance.recurring.filter(r => r.category === FIN_SAVINGS_CATEGORY && finRecIsRunning(r, todayIso)
    && (!depotIds || depotIds.includes(finLinkDepotId(finResolveSavingsLink(r)))));
  return { rate: recs.reduce((s, r) => s + finRecMonthly(r, todayIso), 0), count: recs.length };
}
// Course of value vs. paid in (month ends up to today) across all positions and loose bookings of an evaluation
function finValueTimeline(ov, maxPoints = 48) {
  const todayIso = finTodayIso();
  let start = todayIso;
  ov.goals.forEach(x => {
    if ((Number(x.goal.startBalance) || Number(x.goal.startShares)) && finGoalStartDate(x.goal) < start) start = finGoalStartDate(x.goal);
    x.entries.forEach(e => { if (e.date < start) start = e.date; });
  });
  ov.loose.forEach(e => { if (e.date < start) start = e.date; });
  if (start >= todayIso) return [];
  const s = new Date(start + 'T00:00:00');
  const now = new Date();
  const months = (now.getFullYear() - s.getFullYear()) * 12 + (now.getMonth() - s.getMonth());
  const step = Math.max(1, Math.ceil(months / maxPoints));
  const dates = [start];
  for (let k = step; k < months + 1; k += step) {
    const iso = isoDate(new Date(s.getFullYear(), s.getMonth() + k, 0)); // month end
    if (iso > start && iso < todayIso) dates.push(iso);
  }
  dates.push(todayIso);
  return dates.map(date => {
    let value = 0, invested = 0;
    ov.goals.forEach(x => {
      if (x.etf) {
        const st = finEtfState(x.goal, x.entries, date);
        value += st.value; invested += st.invested;
        return;
      }
      let b = finGoalStartDate(x.goal) <= date ? (Number(x.goal.startBalance) || 0) : 0;
      x.entries.forEach(e => { if (e.date <= date) b += Number(e.amount) || 0; });
      value += b; invested += b;
    });
    ov.loose.forEach(e => { if (e.date <= date) { const a = Number(e.amount) || 0; value += a; invested += a; } });
    return { date, value: finRound(value), invested: finRound(invested) };
  });
}
function finGoalForecast(x) {
  const g = x.goal;
  const target = Number(g.target) || 0;
  if (!target) return (x.rate > 0 && !finGoalRatePlans(g.id).length) ? tk('depot.savingsPlanPerMonth', { amount: fmtEur0(x.rate) }) : '';
  const rest = finRound(target - x.balance);
  if (rest <= 0) return tk('depot.goalReached');
  const parts = [tk('depot.goalLeft', { amount: fmtEur(rest) })];
  const todayIso = finTodayIso();
  if (g.targetDate && g.targetDate > todayIso) {
    const need = rest / finMonthsUntil(g.targetDate);
    const until = new Date(g.targetDate + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' });
    parts.push(tk('depot.monthUntil', { amount: fmtEur0(Math.ceil(need)), until }));
  } else if (g.targetDate) {
    parts.push(tk('depot.targetDatePassed'));
  }
  if (x.rate > 0) {
    const d = new Date();
    d.setDate(1);
    d.setMonth(d.getMonth() + Math.ceil(rest / x.rate));
    parts.push(tk('depot.atMonthApprox', { amount: fmtEur0(x.rate), date: d.toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' }) }));
  }
  return parts.join(' · ');
}

/* ---------- Savings: display ----------
   Without an opened depot: overall overview (only the depots that the own profile counts) and below it
   all depots as cards with value, profit/loss and a small chart. Tapping opens the depot with
   key figures, securities, positions, course and bookings. */
function renderSavings() {
  const pane = document.getElementById('finPaneSavings');
  if (!pane) return;
  const emptyKind = finEmptyKind();
  if (emptyKind) { pane.innerHTML = finEmptyStateHtml(emptyKind); return; }
  if (!finance) return;
  if (finSavingsDepot && !finDepot(finSavingsDepot)) finSavingsDepot = null;
  const allEntries = finSavingsEntries(finTodayIso());
  if (finSavingsDepot) renderSavingsDepot(pane, finDepot(finSavingsDepot), allEntries);
  else renderSavingsOverview(pane, allEntries);
  if (finEtfGoals().length) loadEtfQuotes(false);
}
function finSavingsMonthStats(ov) {
  const monthRange = finPeriodRange('month', 0);
  let monthIn = 0, monthOut = 0;
  ov.entries.forEach(e => {
    if (e.date < monthRange.startIso || e.date > monthRange.endIso) return;
    const a = Number(e.amount) || 0;
    if (a >= 0) monthIn += a; else monthOut -= a;
  });
  return { monthRange, monthIn, monthOut, monthNet: finRound(monthIn - monthOut) };
}
function finSavingsMonthLine(ms) {
  return `${escapeHtml(ms.monthRange.longShort)}: <span style="color:${FIN_GREEN}">${escapeHtml(tk('depot.paidInPlus', { amount: fmtEur(ms.monthIn) }))}</span>${ms.monthOut > 0 ? ` · <span style="color:${FIN_RED}">${escapeHtml(tk('depot.withdrawnMinus', { amount: fmtEur(ms.monthOut) }))}</span>` : ''}`;
}
function finSavingsGainLine(ov) {
  if (Math.abs(ov.total - ov.invested) < 0.005) return '';
  const pct = ov.invested > 0 ? ' (' + finFmtPct(ov.gain / ov.invested * 100) + ')' : '';
  return `${escapeHtml(tk('depot.paidInTotal', { amount: fmtEur(ov.invested) }))} · <b style="color:${ov.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(ov.gain)}${pct}</b>`;
}
// Course of the last 12 months (net saved per month)
function finSavingsBars(ov) {
  const months = [];
  for (let off = -11; off <= 0; off++) {
    const r = finPeriodRange('month', off);
    let net = 0;
    ov.entries.forEach(e => { if (e.date >= r.startIso && e.date <= r.endIso) net += Number(e.amount) || 0; });
    months.push({ off, range: r, net: finRound(net) });
  }
  const past6 = months.filter(m => m.off < 0 && m.off >= -6);
  const avg6 = past6.reduce((t, m) => t + m.net, 0) / 6;
  const maxAbs = Math.max(1, ...months.map(m => Math.abs(m.net)));
  const H = 110;
  const html = months.map(m => {
    const h = Math.max(m.net ? 3 : 0, Math.abs(m.net) / maxAbs * H);
    const color = m.net >= 0 ? FIN_GREEN : FIN_RED;
    const cur = m.off === 0;
    let label = m.range.short;
    // Always reserve the year row so that all bars stand at the same height
    label += `<span class="block text-[9px] leading-tight text-ink/35">${(m.range.start.getMonth() === 0 || m.off === -11) ? m.range.start.getFullYear() : '&nbsp;'}</span>`;
    return `
      <div class="flex-1 min-w-0 flex flex-col items-center gap-1" title="${escapeHtml(m.range.label + ': ' + finSignedEur(m.net))}">
        <span class="text-[10px] ${cur ? 'font-semibold text-ink' : 'text-ink/45'} whitespace-nowrap leading-none h-3" style="display:block;height:12px">${m.net ? (m.net < 0 ? '−' : '') + curPlain0(Math.abs(m.net)) : ''}</span>
        <span class="w-full flex items-end justify-center" style="height:${H}px">
          <span class="block rounded-t-md" style="width:68%;max-width:26px;height:${h}px;background:${color};opacity:${cur ? 1 : 0.7}"></span>
        </span>
        <span class="text-[10px] leading-tight text-center ${cur ? 'font-semibold text-pine' : 'text-ink/45'}">${label}</span>
      </div>`;
  }).join('');
  return { html, avg6 };
}
function finSavingsBarsCard(bars) {
  return `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-baseline justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('fin.trend.title'))}</h3>
        <span class="text-xs text-ink/45">${escapeHtml(tk('depot.netPerMonth'))}</span>
      </div>
      <div class="flex items-start gap-1 sm:gap-2">${bars.html}</div>
      <div class="flex items-center gap-4 mt-3 text-[11px] text-ink/50">
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:${FIN_GREEN}"></span>${escapeHtml(tk('depot.legendMoreIn'))}</span>
        <span class="inline-flex items-center gap-1.5"><span class="w-2.5 h-2.5 rounded-sm" style="background:${FIN_RED}"></span>${escapeHtml(tk('depot.legendMoreOut'))}</span>
      </div>
    </div>`;
}
function finValueChartHtml(points) {
  if (points.length < 2) return '';
  const last = points[points.length - 1];
  const firstDate = new Date(points[0].date + 'T00:00:00').toLocaleDateString(sysLocale(), { month: 'short', year: 'numeric' });
  return `
    <div class="mt-3 text-ink">${finEtfChartSvg(points)}</div>
    <div class="flex justify-between text-[10px] text-ink/40 mt-1"><span>${escapeHtml(firstDate)}</span><span>${tk('bell.today')}</span></div>
    <div class="flex items-center gap-4 mt-2 text-[11px] text-ink/50">
      <span class="inline-flex items-center gap-1.5"><span class="w-3 h-0.5 rounded" style="background:${last.value >= last.invested ? FIN_GREEN : FIN_RED}"></span>${escapeHtml(tk('depot.value'))}</span>
      <span class="inline-flex items-center gap-1.5"><span class="w-3 border-t-2 border-dashed border-ink/40"></span>${escapeHtml(tk('depot.paid'))}</span>
    </div>`;
}
// Latest savings bookings (showDepot: show the depot as well in the overall overview)
function finSavingsRecentCard(ov, showDepot) {
  const recent = ov.entries.slice().sort((a, b) => (a.date === b.date ? String(b.created || '').localeCompare(String(a.created || '')) : (a.date < b.date ? 1 : -1))).slice(0, 25);
  const html = recent.map(e => {
    const amt = Number(e.amount) || 0;
    const l = finLinkParse(e.link);
    const g = l && l.type === 'position' ? finGoal(l.id) : null;
    const d = showDepot ? finDepot(finLinkDepotId(e.link)) : null;
    const color = g && /^#[0-9a-fA-F]{6}$/.test(g.color || '') ? g.color : finCategory(FIN_SAVINGS_CATEGORY).color;
    const title = finLegacyTitle(e.title) || (amt < 0 ? tk('depot.withdrawal') : tk('depot.deposit'));
    const where = (g ? (g.name || tk('depot.position')) : tk('depot.withoutPosition')) + (d ? ' · ' + (d.name || tk('depot.mainName')) : '');
    return `
      <button type="button" class="fin-save-row w-full flex items-center gap-3 px-1 py-2 rounded-xl hover:bg-ink/5 transition text-left" data-id="${escapeHtml(e.id)}" data-rec="${escapeHtml(e.recurringId || '')}" data-goal="${e.trade && g ? escapeHtml(g.id) : ''}">
        <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-lg" style="background:${color}22">${escapeHtml(g ? (g.icon || '🎯') : (d && d.icon) || '🐷')}</span>
        <span class="flex-1 min-w-0">
          <span class="block text-sm font-medium truncate">${e.recurringId ? '🔁 ' : e.trade ? '⤓ ' : ''}${escapeHtml(title)}${e.trade && e.shares ? ` <span class="text-xs text-ink/45 font-normal">${escapeHtml(tk('depot.shares2', { v: finFmtShares(Math.abs(e.shares)) }))}</span>` : ''}</span>
          <span class="block text-xs text-ink/45 truncate">${escapeHtml(finDayLabel(e.date))} · ${escapeHtml(where)}</span>
        </span>
        <span class="shrink-0 text-sm font-semibold" style="color:${amt >= 0 ? FIN_GREEN : FIN_RED}">${e.pending ? ('<span title="' + escapeHtml(tk('fin.notSynced')) + '">⏳</span> ') : ''}${finSignedEur(amt)}</span>
      </button>`;
  }).join('');
  return `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-2">
        <h3 class="font-head text-base">${escapeHtml(tk('depot.savingsTransactions'))}</h3>
        <button type="button" id="finSaveAllBtn" class="text-xs text-pine">${escapeHtml(tk('depot.expenses'))}</button>
      </div>
      ${recent.length ? html : ('<p class="text-sm text-ink/40 italic">' + escapeHtml(tk('depot.noTransactionsUnderSavings')) + '</p>')}
      <p class="text-[11px] text-ink/40 mt-3">${escapeHtml(tk('depot.allTransactionsCategorySavings'))}</p>
    </div>`;
}
function finSavingsButtonsHtml() {
  return `
      <div class="flex flex-wrap gap-2 mt-4">
        <button type="button" id="finSaveDepositBtn" class="px-3 py-2 rounded-lg bg-pine text-white text-sm font-medium hover:bg-pine/90 transition">${escapeHtml(tk('fin.add.deposit'))}</button>
        <button type="button" id="finSaveWithdrawBtn" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.withdraw'))}</button>
        <button type="button" id="finSaveRateBtn" class="px-3 py-2 rounded-lg border border-ink/15 text-sm text-ink/70 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.savingsPlan'))}</button>
      </div>`;
}
// Events that the overall overview and the depot share
function finWireSavingsPane(pane, depotId) {
  const on = (sel, fn) => { const el = pane.querySelector(sel); if (el) el.addEventListener('click', fn); };
  const deposit = (goalId) => openExpenseModal({ preset: { category: FIN_SAVINGS_CATEGORY, link: goalId ? 'position:' + goalId : finDefaultGoalLink(depotId) } });
  const withdraw = (goalId) => openExpenseModal({ preset: { category: FIN_SAVINGS_CATEGORY, link: goalId ? 'position:' + goalId : finDefaultGoalLink(depotId), amountText: '-' } });
  on('#finSaveDepositBtn', () => deposit(null));
  on('#finSaveWithdrawBtn', () => withdraw(null));
  on('#finSaveRateBtn', () => openExpenseModal({ asRecurring: true, preset: { category: FIN_SAVINGS_CATEGORY, link: finDefaultGoalLink(depotId), title: tk('depot.savingsPlan2') } }));
  on('#finSaveAllBtn', () => { finCategoryFilter = FIN_SAVINGS_CATEGORY; finSetTab('expenses'); });
  on('#finSaveUnassigned', () => { finCategoryFilter = FIN_SAVINGS_CATEGORY; finSetTab('expenses'); });
  pane.querySelectorAll('.fin-goal').forEach(card => {
    const id = card.dataset.goal;
    card.addEventListener('click', (e) => {
      const act = e.target.closest('[data-goal-act]');
      if (act) { e.stopPropagation(); if (act.dataset.goalAct === 'in') deposit(id); else withdraw(id); return; }
      openGoalModal(id);
    });
    card.addEventListener('keydown', (e) => { if ((e.key === 'Enter' || e.key === ' ') && e.target === card) { e.preventDefault(); openGoalModal(id); } });
  });
  pane.querySelectorAll('.fin-save-row').forEach(btn => btn.addEventListener('click', () => {
    if (btn.dataset.goal) { openGoalModal(btn.dataset.goal); return; }
    if (btn.dataset.rec) {
      const r = finance.recurring.find(x => x.id === btn.dataset.rec);
      if (r) openExpenseModal({ recurring: r });
      return;
    }
    const e = expenses.find(x => x.id === btn.dataset.id);
    if (e) openExpenseModal({ expense: e });
  }));
}

/* ---------- Savings: overall overview ---------- */
function renderSavingsOverview(pane, allEntries) {
  const depots = finDepots();
  const inc = finIncludedDepotIds();
  const ov = finSavingsOverview(inc, allEntries);
  const ms = finSavingsMonthStats(ov);
  const rt = finSavingsRate(inc);
  // Income without withdrawals from the savings (as a minus booking under „Sparen“ they are „Einnahmen“ as well)
  const income = finStats(ms.monthRange).byIncomeCat.filter(c => c.cat.id !== FIN_SAVINGS_CATEGORY).reduce((t, c) => t + c.total, 0);
  const quote = income > 0 ? Math.round(ms.monthNet / income * 100) : null;
  const bars = finSavingsBars(ov);
  const gainLine = finSavingsGainLine(ov);
  const chart = ov.goals.some(x => x.etf) ? finValueChartHtml(finValueTimeline(ov, 48)) : '';

  const cards = depots.map(d => {
    const dov = finSavingsOverview([d.id], allEntries);
    const pts = finValueTimeline(dov, 24);
    const incl = finDepotIncluded(d.id);
    const color = finDepotColor(d);
    const n = dov.goals.length;
    const perf = Math.abs(dov.gain) >= 0.005
      ? `<span style="color:${dov.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(dov.gain)}${dov.invested > 0 ? ' · ' + finFmtPct(dov.gain / dov.invested * 100) : ''}</span>`
      : `<span class="text-ink/45">${escapeHtml(tk('depot.positionsN', { n }))}</span>`;
    return `
      <button type="button" class="fin-depot-card ${incl ? '' : 'is-out'} w-full rounded-xl border border-ink/10 p-3 text-left hover:bg-ink/5" data-depot="${escapeHtml(d.id)}" aria-label="${escapeHtml((tk('depot.mainName') + ' ') + (d.name || '') + (' ' + tk('depot.open')))}">
        <span class="flex items-center gap-3">
          <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl" style="background:${color}22">${escapeHtml(d.icon || '💼')}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(d.name || tk('depot.mainName'))}</span>
            <span class="block text-xs text-ink/50 truncate">${escapeHtml(finDepotSub(d))}</span>
          </span>
          <span class="shrink-0 text-right">
            <span class="block text-sm font-semibold">${fmtEur(dov.total)}</span>
            <span class="block text-xs">${perf}</span>
          </span>
        </span>
        ${pts.length >= 2 ? `<span class="block mt-2 text-ink">${finEtfChartSvg(pts, 44)}</span>` : ''}
        ${incl ? '' : ('<span class="block mt-2"><span class="fin-depot-tag out">' + escapeHtml(tk('depot.notYourTotalOverview')) + '</span></span>')}
      </button>`;
  }).join('');
  const picker = (finDepotPickerOpen && depots.length > 1) ? `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 mb-3">
      <div class="text-[11px] uppercase tracking-wide text-ink/40 mb-1">${escapeHtml(tk('depot.myTotalOverview'))}</div>
      ${depots.map(d => `
        <label class="fin-depot-incl-row flex items-center gap-2 py-1.5 text-sm cursor-pointer select-none">
          <input type="checkbox" class="fin-depot-incl w-4 h-4 shrink-0" data-depot="${escapeHtml(d.id)}" ${finDepotIncluded(d.id) ? 'checked' : ''} />
          <span class="truncate">${escapeHtml(finDepotLabel(d))}</span>
        </label>`).join('')}
      <p class="text-[11px] text-ink/45 mt-1">${escapeHtml(tk('depot.appliesOnlyYourProfile'))}</p>
    </div>` : '';

  pane.innerHTML = `
    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40">${escapeHtml(tk('depot.savedTotalTitle'))}${depots.length > 1 ? ' · ' + escapeHtml(tk('depot.ofDepotsN', { k: inc.length, n: depots.length })) : ''}</div>
          <div class="font-head text-3xl" style="color:${ov.total >= 0 ? FIN_GREEN : FIN_RED}">${fmtEur(ov.total)}</div>
          ${gainLine ? `<div class="text-xs text-ink/50 mt-0.5">${gainLine}</div>` : ''}
          <div class="text-xs text-ink/50 mt-0.5">${finSavingsMonthLine(ms)}</div>
        </div>
        <span class="fin-piggy shrink-0" aria-hidden="true">🐷</span>
      </div>
      ${!inc.length ? `<p class="text-xs mt-2" style="color:${FIN_RED}">${escapeHtml(tk('depot.noDepotYourTotal'))}</p>` : ''}
      ${chart}
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        ${finTile(tk('depot.savingsPlan2'), rt.rate ? fmtEur(rt.rate) : '–', rt.rate ? tk('depot.perMonthRecurring', { v: rt.count }) : tk('depot.noRecurring'))}
        ${finTile(tk('depot.month'), `<span style="color:${ms.monthNet >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(ms.monthNet)}</span>`, 'netto')}
        ${finTile(tk('depot.savingsRate'), quote !== null ? quote + ' %' : '–', quote !== null ? tk('depot.income') : tk('depot.noIncomeBooked'))}
        ${finTile(tk('depot.6Months'), fmtEur0(bars.avg6), tk('depot.perMonth'))}
      </div>
      ${finSavingsButtonsHtml()}
    </div>

    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('depot.depots'))}</h3>
        <div class="flex items-center gap-2">
          ${depots.length > 1 ? `<button type="button" id="finDepotPickBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${finDepotPickerOpen ? tk('common.done') : tk('depot.selection')}</button>` : ''}
          <button type="button" id="finAddDepotBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.depot'))}</button>
        </div>
      </div>
      ${picker}
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${cards}</div>
      <p class="text-[11px] text-ink/40 mt-3">${escapeHtml(tk('depot.tapDepotPositionsPrices'))}</p>
    </div>

    ${finSavingsBarsCard(bars)}
    ${finSavingsRecentCard(ov, depots.length > 1)}`;

  finWireSavingsPane(pane, null);
  pane.querySelectorAll('.fin-depot-card').forEach(b => b.addEventListener('click', () => finOpenDepot(b.dataset.depot)));
  const addBtn = pane.querySelector('#finAddDepotBtn');
  if (addBtn) addBtn.addEventListener('click', () => openDepotModal(null));
  const pickBtn = pane.querySelector('#finDepotPickBtn');
  if (pickBtn) pickBtn.addEventListener('click', () => { finDepotPickerOpen = !finDepotPickerOpen; renderSavings(); });
  pane.querySelectorAll('.fin-depot-incl').forEach(cb => cb.addEventListener('change', () => {
    finSetDepotIncluded(cb.dataset.depot, cb.checked);
    renderSavings();
  }));
}

/* ---------- Savings: one depot ---------- */
function renderSavingsDepot(pane, d, allEntries) {
  const ov = finSavingsOverview([d.id], allEntries);
  const ms = finSavingsMonthStats(ov);
  const rt = finSavingsRate([d.id]);
  const bars = finSavingsBars(ov);
  const gainLine = finSavingsGainLine(ov);
  const color = finDepotColor(d);
  const incl = finDepotIncluded(d.id);

  // Positions
  const goalCards = ov.goals.map(x => {
    const g = x.goal;
    const gColor = /^#[0-9a-fA-F]{6}$/.test(g.color || '') ? g.color : FIN_GREEN;
    const target = Number(g.target) || 0;
    const pct = target ? Math.max(0, Math.min(100, Math.round(x.balance / target * 100))) : 0;
    const reached = target && x.balance >= target;
    const forecast = finGoalForecast(x);
    const kind = finGoalKind(g);
    return `
      <div class="fin-goal rounded-xl border border-ink/10 p-3 cursor-pointer hover:bg-ink/5 transition" data-goal="${escapeHtml(g.id)}" role="button" tabindex="0" aria-label="${escapeHtml((tk('depot.position') + ' ') + (g.name || '') + ' bearbeiten')}">
        <div class="flex items-center gap-3">
          <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl" style="background:${gColor}22">${escapeHtml(g.icon || finKindInfo(kind).icon)}</span>
          <span class="flex-1 min-w-0">
            <span class="block text-sm font-medium truncate">${escapeHtml(g.name || tk('depot.position'))}</span>
            <span class="block text-xs text-ink/50 truncate">${target ? tk('depot.ofTarget', { amount: fmtEur(x.balance), target: fmtEur0(target) }) : `${fmtEur(x.balance)} ${x.etf ? tk('depot.value') : tk('depot.saved')}`}${kind !== 'goal' ? ' · ' + escapeHtml(finKindInfo(kind).label) : ''}</span>
            ${x.etf ? `<span class="block text-[11px] truncate"><span class="text-ink/45">${escapeHtml(tk('depot.paidInLower', { amount: fmtEur(x.etf.invested) }))} · </span><span style="color:${x.etf.gain >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(x.etf.gain)}${x.etf.invested > 0 ? ' (' + finFmtPct(x.etf.gainPct) + ')' : ''}</span></span>` : ''}
          </span>
          ${target ? `<span class="shrink-0 text-sm font-semibold" style="color:${gColor}">${reached ? '✓' : pct + ' %'}</span>` : ''}
        </div>
        ${target ? `<div class="fin-goal-bar mt-2.5"><span class="${reached ? 'fin-goal-reached' : ''}" style="width:${pct}%;background:${gColor}"></span></div>` : ''}
        ${forecast ? `<div class="text-[11px] text-ink/50 mt-1.5">${escapeHtml(forecast)}</div>` : ''}
        ${(() => { const rl = finGoalRateLine(g.id); return rl ? `<div class="text-[11px] mt-1.5" style="color:${FIN_GREEN}">${escapeHtml(rl)}</div>` : ''; })()}
        <div class="flex gap-2 mt-2.5">
          <button type="button" data-goal-act="in" class="flex-1 px-2 py-1.5 rounded-lg bg-ink/5 text-xs hover:text-pine transition">${escapeHtml(tk('fin.add.deposit'))}</button>
          <button type="button" data-goal-act="out" class="flex-1 px-2 py-1.5 rounded-lg bg-ink/5 text-xs hover:text-pine transition">${escapeHtml(tk('depot.withdraw'))}</button>
        </div>
      </div>`;
  }).join('');
  const unassignedHtml = (ov.unassigned !== 0 || (!ov.goals.length && ov.unassignedCount)) ? `
    <button type="button" id="finSaveUnassigned" class="w-full flex items-center gap-3 mt-3 pt-3 border-t border-ink/10 text-left">
      <span class="shrink-0 w-10 h-10 rounded-full grid place-items-center text-xl bg-ink/5">🐷</span>
      <span class="flex-1 min-w-0">
        <span class="block text-sm font-medium">${escapeHtml(tk('depot.withoutPosition'))}</span>
        <span class="block text-xs text-ink/50">${ov.goals.length ? tk('depot.assignPositionWhenEditing') : tk('depot.transactionsAssignedOnlyDepot')}</span>
      </span>
      <span class="shrink-0 text-sm font-semibold">${fmtEur(ov.unassigned)}</span>
    </button>` : '';

  pane.innerHTML = `
    <div class="flex items-center justify-between gap-2">
      <button type="button" id="finDepotBack" class="fin-depot-back px-2.5 py-1.5 rounded-lg text-sm text-ink/60 hover:text-pine hover:bg-ink/5 transition">${escapeHtml(tk('depot.allDepots'))}</button>
      <button type="button" id="finDepotEdit" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.editDepot'))}</button>
    </div>

    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-start justify-between gap-3">
        <div class="min-w-0">
          <div class="text-[11px] uppercase tracking-wide text-ink/40 truncate">${escapeHtml(finDepotSub(d))}</div>
          <div class="font-head text-lg truncate">${escapeHtml(d.name || tk('depot.mainName'))}</div>
          <div class="font-head text-3xl" style="color:${ov.total >= 0 ? FIN_GREEN : FIN_RED}">${fmtEur(ov.total)}</div>
          ${gainLine ? `<div class="text-xs text-ink/50 mt-0.5">${gainLine}</div>` : ''}
          <div class="text-xs text-ink/50 mt-0.5">${finSavingsMonthLine(ms)}</div>
          ${incl ? '' : ('<div class="mt-1.5"><span class="fin-depot-tag out">' + escapeHtml(tk('depot.notYourTotalOverview')) + '</span></div>')}
        </div>
        <span class="shrink-0 w-12 h-12 rounded-full grid place-items-center text-2xl" style="background:${color}22" aria-hidden="true">${escapeHtml(d.icon || '💼')}</span>
      </div>
      <div class="grid grid-cols-2 sm:grid-cols-4 gap-2 mt-4">
        ${finTile(tk('depot.savingsPlan2'), rt.rate ? fmtEur(rt.rate) : '–', rt.rate ? tk('depot.perMonthRecurring', { v: rt.count }) : tk('depot.noRecurring'))}
        ${finTile(tk('depot.month'), `<span style="color:${ms.monthNet >= 0 ? FIN_GREEN : FIN_RED}">${finSignedEur(ms.monthNet)}</span>`, 'netto')}
        ${finTile(tk('depot.6Months'), fmtEur0(bars.avg6), tk('depot.perMonth'))}
        ${finTile(tk('depot.positions'), String(ov.goals.length), ov.goals.filter(x => x.etf).length ? tk('depot.withPrice', { v: ov.goals.filter(x => x.etf).length }) : tk('depot.withoutPrice'))}
      </div>
      ${finSavingsButtonsHtml()}
    </div>

    ${finEtfDepotHtml(ov)}

    <div class="rounded-2xl bg-white border border-ink/10 shadow-sm p-4 sm:p-5">
      <div class="flex items-center justify-between gap-3 mb-3">
        <h3 class="font-head text-base">${escapeHtml(tk('depot.positions'))}</h3>
        <div class="flex items-center gap-2">
          <button type="button" id="finImportBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition" title="${escapeHtml(tk('depot.importDepotTransactionsFrom'))}">${escapeHtml(tk('depot.import2'))}</button>
          <button type="button" id="finAddGoalBtn" class="px-2.5 py-1 rounded-lg border border-ink/15 text-xs text-ink/60 hover:text-pine hover:border-pine transition">${escapeHtml(tk('depot.position2'))}</button>
        </div>
      </div>
      ${ov.goals.length ? `<div class="grid grid-cols-1 sm:grid-cols-2 gap-3">${goalCards}</div>`
        : ('<p class="text-sm text-ink/45">' + escapeHtml(tk('depot.createPositionEtfShare')) + '</p>')}
      ${unassignedHtml}
    </div>

    ${finSavingsBarsCard(bars)}
    ${finSavingsRecentCard(ov, false)}`;

  finWireSavingsPane(pane, d.id);
  pane.querySelector('#finDepotBack').addEventListener('click', () => finOpenDepot(null));
  pane.querySelector('#finDepotEdit').addEventListener('click', () => openDepotModal(d.id));
  pane.querySelector('#finAddGoalBtn').addEventListener('click', () => openGoalModal(null, d.id));
  pane.querySelector('#finImportBtn').addEventListener('click', () => openImportModal(d.id));
  finWireEtfDepot(pane);
}

/* ---------- Savings: popup position (ETF, share, derivative … or savings goal) ---------- */
let editingGoalId = null;
let goalSaving = false;
// Running savings instalments of a position (recurring bookings of the category „Sparen“ assigned to the position)
function finGoalRatePlans(goalId, todayIso = finTodayIso()) {
  if (!goalId) return [];
  return finance.recurring.filter(r => r.category === FIN_SAVINGS_CATEGORY && !r.allowanceFor
    && finRecIsRunning(r, todayIso) && finResolveSavingsLink(r) === 'position:' + goalId);
}
// e.g. "250,00 EUR monthly · next Mon., 5 October"
function finGoalRateLine(goalId) {
  const todayIso = finTodayIso();
  const plans = finGoalRatePlans(goalId, todayIso);
  if (!plans.length) return '';
  return plans.map(r => {
    const next = finRecNext(r, todayIso);
    const iv = finIntervalInfo(finRecInterval(r)).label;
    return `🔁 ${fmtEur(finRecurringAmountFor(r, next || todayIso))} ${iv.charAt(0).toLowerCase() + iv.slice(1)}${next ? ' · ' + tk('depot.nextLower', { date: finDayLabel(next) }) : ''}`;
  }).join(' · ');
}
function updateGoalRateInfo() {
  const info = document.getElementById('finGoalRateInfo');
  const raw = String(document.getElementById('finGoalRateAmount').value || '').trim();
  const amount = raw ? parseEuro(raw) : 0;
  const interval = document.getElementById('finGoalRateInterval').value || 'monthly';
  const start = document.getElementById('finGoalRateStart').value;
  const plan = editingGoalId ? finGoalRatePlans(editingGoalId)[0] : null;
  info.style.color = '';
  if (!raw) {
    info.textContent = plan
      ? tk('depot.leavingEmptyEndsSavings')
      : tk('depot.planHint', { amount: fmtEur0(250) });
    return;
  }
  if (!(amount > 0)) {
    info.textContent = tk('depot.pleaseEnterPositiveAmount');
    info.style.color = FIN_RED;
    return;
  }
  if (!/^\d{4}-\d{2}-\d{2}$/.test(start)) { info.textContent = tk('depot.pleaseChooseDayFirst'); return; }
  const probe = { start, interval };
  const next = finRecNext(probe);
  info.textContent = tk('depot.planInfo', { amount: fmtEur(amount), rhythm: finRecDescribe(probe) }) + (next ? ' ' + tk('fin.rec.next', { date: finDayLabel(next) }) : '');
  info.style.color = FIN_GREEN;
}
function openGoalModal(goalId = null, depotId = null) {
  const g = goalId ? finGoal(goalId) : null;
  editingGoalId = g ? g.id : null;
  const kind = g ? finGoalKind(g) : 'etf';
  document.getElementById('finGoalTitle').textContent = g ? tk('depot.editPosition') : tk('depot.newPosition2');
  // Depot
  const ds = finDepots();
  const depotSel = document.getElementById('finGoalDepot');
  depotSel.innerHTML = ds.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(finDepotLabel(d) + (d.type === 'junior' ? ' (Junior)' : ''))}</option>`).join('');
  depotSel.value = g ? finGoalDepotId(g) : ((depotId && finDepot(depotId)) ? depotId : (finSavingsDepot || finFallbackDepotId()));
  document.getElementById('finGoalDepotWrap').classList.toggle('hidden', ds.length < 2);
  // Type
  document.getElementById('finGoalKind').innerHTML = FIN_GOAL_KINDS.map(k => `<option value="${k.id}">${escapeHtml(k.icon + ' ' + k.label)}</option>`).join('');
  document.getElementById('finGoalKind').value = kind;
  document.getElementById('finGoalName').value = g ? (g.name || '') : '';
  document.getElementById('finGoalIcon').value = g ? (g.icon || finKindInfo(kind).icon) : finKindInfo(kind).icon;
  document.getElementById('finGoalColor').value = (g && /^#[0-9a-fA-F]{6}$/.test(g.color || '')) ? g.color : FIN_GOAL_COLORS[finance.savingsGoals.length % FIN_GOAL_COLORS.length];
  document.getElementById('finGoalTarget').value = g ? euroInputValue(g.target) : '';
  document.getElementById('finGoalDate').value = g && g.targetDate ? g.targetDate : '';
  document.getElementById('finGoalStart').value = g && Number(g.startBalance) ? euroInputValue(g.startBalance) : '';
  document.getElementById('finGoalIsin').value = g && g.isin ? g.isin : '';
  document.getElementById('finGoalShares').value = g && Number(g.startShares) ? numDec(String(g.startShares)) : '';
  document.getElementById('finGoalIsinInfo').classList.add('hidden');
  updateGoalEtfUi();
  if (g && finIsEtfGoal(g)) finShowIsinInfo(finQuotes[g.isin]);
  const trades = g ? finance.etfTrades.filter(t => t.goal === g.id) : [];
  document.getElementById('finGoalImportBox').classList.toggle('hidden', !trades.length);
  if (trades.length) {
    const buys = trades.filter(t => t.type !== 'sell');
    const sum = buys.reduce((t, x) => t + (Number(x.amount) || 0), 0);
    const until = g.importedUntil ? new Date(g.importedUntil + 'T00:00:00').toLocaleDateString(sysLocale()) : '';
    document.getElementById('finGoalImportInfo').textContent =
      tk('depot.importedTransactionsPurchasesSavings', { v: trades.length, v2: buys.length, amount: fmtEur(sum), v3: until ? ' ' + tk('depot.untilDate', { date: until }) : '' });
  }
  // Savings instalment of the position (the first running one; others can be edited in the expenses)
  const plans = g ? finGoalRatePlans(g.id) : [];
  const plan = plans[0] || null;
  const todayIso = finTodayIso();
  document.getElementById('finGoalRateAmount').value = plan ? euroInputValue(finRecurringAmountFor(plan, todayIso)) : '';
  document.getElementById('finGoalRateInterval').value = plan ? finRecInterval(plan) : 'monthly';
  document.getElementById('finGoalRateStart').value = plan ? (finRecStart(plan) || todayIso) : todayIso;
  document.getElementById('finGoalRateStartLabel').textContent = plan ? tk('depot.runningSinceFirstExecution') : tk('depot.firstExecution');
  document.getElementById('finGoalRateState').textContent = plans.length > 1 ? tk('depot.runningHereFirst', { v: plans.length }) : (plan ? tk('depot.running') : '');
  updateGoalRateInfo();
  document.getElementById('finGoalError').classList.add('hidden');
  document.getElementById('deleteFinGoalBtn').classList.toggle('hidden', !g);
  document.getElementById('chatFinGoalBtn').classList.toggle('hidden', !(g && typeof paCanShare === 'function' && paCanShare()));
  renderGoalIconPicker();
  document.getElementById('finGoalModal').classList.remove('hidden');
  armModalSnapshot('finGoalModal');
  if (!g && !isMobile()) setTimeout(() => document.getElementById('finGoalName').focus(), 50);
}
function updateGoalEtfUi() {
  const kind = document.getElementById('finGoalKind').value;
  const etf = kind !== 'goal';
  const word = etf ? finKindInfo(kind).label.split(' / ')[0] : tk('depot.savingsGoal');
  document.getElementById('finGoalEtfOpts').classList.toggle('hidden', !etf);
  document.getElementById('finGoalKindHint').textContent = etf
    ? tk('depot.depositsAreConvertedInto')
    : tk('depot.classicSavingsGoalWithout');
  document.getElementById('finGoalName').placeholder = etf ? tk('depot.eGMsciWorld') : tk('depot.eGHolidayEmergency');
  document.getElementById('finGoalSharesLabel').textContent = kind === 'share' ? tk('depot.unitsAlreadyDepot') : tk('depot.sharesAlreadyDepot');
  document.getElementById('finGoalStartLabel').textContent = etf ? tk('depot.alreadyPaid') : tk('depot.alreadySaved');
  document.getElementById('finGoalStartHint').textContent = etf
    ? tk('depot.alreadyPaidWhatYou', { word })
    : tk('depot.alreadySavedMoneyThat');
}
function finShowIsinInfo(q, errText) {
  const el = document.getElementById('finGoalIsinInfo');
  if (errText) { el.textContent = errText; el.style.color = FIN_RED; el.classList.remove('hidden'); return; }
  if (!q) { el.classList.add('hidden'); return; }
  if (q.price > 0) {
    const d = q.priceDate ? new Date(q.priceDate + 'T00:00:00').toLocaleDateString(sysLocale(), { day: '2-digit', month: '2-digit', year: 'numeric' }) : '';
    el.textContent = `✓ ${q.name ? q.name + ' · ' : ''}${tk('depot.priceIs', { amount: fmtEur(q.price) })}${q.currency && q.currency !== 'EUR' ? ' (' + q.currency + ')' : ''}${d ? ' · ' + tk('depot.asOfDate', { date: d }) : ''}`;
    el.style.color = FIN_GREEN;
  } else {
    el.textContent = q.error ? tk('depot.noPriceFoundErr', { error: q.error }) : tk('depot.noPriceFound');
    el.style.color = FIN_RED;
  }
  el.classList.remove('hidden');
}
async function checkGoalIsin() {
  const inp = document.getElementById('finGoalIsin');
  const isin = finNormIsin(inp.value);
  inp.value = isin;
  if (!finValidIsin(isin)) { finShowIsinInfo(null, tk('depot.thatNotValidIsin')); return; }
  const btn = document.getElementById('finGoalIsinCheck');
  btn.disabled = true;
  btn.textContent = tk('settings.system.checking');
  try {
    const r = await finPost('/api/pinn/quotes', { isins: [{ isin, from: finIsoAddDays(finTodayIso(), -30) }], fresh: true });
    const k = (r.quotes || {})[isin];
    if (k && k.price > 0) {
      const old = finQuotes[isin];
      // Do not throw away an existing longer course on the device
      if (!old || !old.histFrom || old.histFrom > k.histFrom) finQuotes[isin] = { ...k, loadedAt: Date.now() };
      else finQuotes[isin] = { ...old, price: k.price, prev: k.prev, priceDate: k.priceDate, fetchedAt: k.fetchedAt, name: k.name || old.name, source: k.source, error: '' };
      finQuotesSave();
      const nameInp = document.getElementById('finGoalName');
      if (!nameInp.value.trim() && k.name) nameInp.value = k.name.slice(0, 40);
      const iconInp = document.getElementById('finGoalIcon');
      if (iconInp.value.trim() === '🎯') { iconInp.value = finKindInfo(document.getElementById('finGoalKind').value).icon; renderGoalIconPicker(); }
    }
    finShowIsinInfo(k || { error: tk('depot.noAnswer') });
  } catch (err) {
    finShowIsinInfo(null, (err instanceof TypeError || err.retry) ? tk('common.noConnection') : err.message);
  } finally {
    btn.disabled = false;
    btn.textContent = tk('depot.checkPrice');
  }
}
function renderGoalIconPicker() {
  const cur = document.getElementById('finGoalIcon').value.trim();
  const wrap = document.getElementById('finGoalIconPicker');
  wrap.innerHTML = FIN_GOAL_ICONS.map(ic => `<button type="button" class="fin-icon-pick w-9 h-9 rounded-lg border border-ink/10 grid place-items-center text-lg hover:border-pine transition ${ic === cur ? 'active' : ''}" data-icon="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`).join('');
  wrap.querySelectorAll('.fin-icon-pick').forEach(b => b.addEventListener('click', () => {
    document.getElementById('finGoalIcon').value = b.dataset.icon;
    renderGoalIconPicker();
  }));
}
// Opens the savings position of a chat reference; false if it does not exist any more
function finOpenGoalRef(id) {
  const g = finGoal(id);
  setView('finance');
  finSetTab('savings');
  if (!g) return false;
  openGoalModal(g.id);
  return true;
}
function closeGoalModal() {
  document.getElementById('finGoalModal').classList.add('hidden');
  editingGoalId = null;
}
async function saveGoalFromModal() {
  if (goalSaving) return;
  const errEl = document.getElementById('finGoalError');
  const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
  const name = document.getElementById('finGoalName').value.replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!name) return showErr(tk('common.needName'));
  const targetRaw = document.getElementById('finGoalTarget').value.trim();
  const target = targetRaw ? parseEuro(targetRaw) : null;
  if (targetRaw && !(target > 0)) return showErr(tk('depot.pleaseEnterValidTarget'));
  const startRaw = document.getElementById('finGoalStart').value.trim();
  const startBalance = startRaw ? parseEuro(startRaw) : 0;
  if (startRaw && (!isFinite(startBalance) || startBalance < 0)) return showErr(tk('depot.pleaseEnterValidAmount'));
  const targetDate = document.getElementById('finGoalDate').value;
  const kind = document.getElementById('finGoalKind').value;
  const isEtf = kind !== 'goal';
  const depotSel = document.getElementById('finGoalDepot').value;
  const depot = finDepot(depotSel) ? depotSel : finFallbackDepotId();
  const isin = finNormIsin(document.getElementById('finGoalIsin').value);
  if (isEtf && !finValidIsin(isin)) return showErr(tk('depot.pleaseEnterValidIsin'));
  const startShares = isEtf ? finParseShares(document.getElementById('finGoalShares').value) : 0;
  if (isEtf && !isFinite(startShares)) return showErr(tk('depot.pleaseEnterValidNumber'));
  // Savings instalment
  const rateRaw = document.getElementById('finGoalRateAmount').value.trim();
  const rate = rateRaw ? parseEuro(rateRaw) : 0;
  if (rateRaw && !(rate > 0)) return showErr(tk('depot.pleaseEnterPositiveAmount2'));
  if (rate > 1000000) return showErr(tk('depot.savingsPlanTooLarge'));
  const rateInterval = FIN_INTERVALS.some(i => i.id === document.getElementById('finGoalRateInterval').value) ? document.getElementById('finGoalRateInterval').value : 'monthly';
  const rateStart = document.getElementById('finGoalRateStart').value;
  if (rate > 0 && !/^\d{4}-\d{2}-\d{2}$/.test(rateStart)) return showErr(tk('depot.pleaseChooseDayFirst2'));
  const oldGoal = editingGoalId ? finGoal(editingGoalId) : null;
  const ratePlan = oldGoal ? (finGoalRatePlans(oldGoal.id)[0] || null) : null;
  let rateApplyFrom = null;
  if (ratePlan && !(rate > 0)) {
    if (!confirm(tk('depot.savingsPlanWillEnded'))) return;
  } else if (ratePlan) {
    const scope = finScopeNeeded(ratePlan, rate, rateStart, rateInterval);
    if (scope) {
      goalSaving = true;
      let answer = null;
      try {
        answer = await finAskChangeScope({ ...scope, newAmount: rate, start: rateStart, saving: true, title: ratePlan.title || name });
      } finally {
        goalSaving = false;
      }
      if (!answer) return; // cancelled - the popup stays open
      rateApplyFrom = answer.from;
    }
  }
  const data = {
    depot,
    kind: FIN_GOAL_KINDS.some(k => k.id === kind) ? kind : 'goal',
    isin: isEtf ? isin : '',
    startShares: isEtf ? startShares : 0,
    name,
    icon: document.getElementById('finGoalIcon').value.trim() || '🎯',
    color: /^#[0-9a-fA-F]{6}$/.test(document.getElementById('finGoalColor').value) ? document.getElementById('finGoalColor').value : FIN_GREEN,
    target: target > 0 ? target : null,
    targetDate: /^\d{4}-\d{2}-\d{2}$/.test(targetDate) ? targetDate : '',
    startBalance: finRound(startBalance),
  };
  let goalId = editingGoalId;
  if (goalId) {
    finance.savingsGoals = finance.savingsGoals.map(g => g.id === goalId ? { ...g, ...data } : g);
  } else {
    goalId = 'g' + newRecordId().slice(0, 12);
    finance.savingsGoals = [...finance.savingsGoals, { id: goalId, created: finTodayIso(), ...data }];
  }
  // Create, change or end a savings instalment - it is a recurring booking of the category „Sparen“
  // and therefore appears automatically in the depot and in the expenses
  let rateToast = '';
  if (rate > 0) {
    const keepTitle = ratePlan && ratePlan.title && ratePlan.title !== tk('depot.savingsPlan2') && !(oldGoal && ratePlan.title === oldGoal.name);
    finUpsertRecurring(ratePlan ? ratePlan.id : null, {
      title: keepTitle ? ratePlan.title : name,
      amount: finRound(rate),
      category: FIN_SAVINGS_CATEGORY,
      paidBy: ratePlan ? (ratePlan.paidBy || '') : ((currentMember() && currentMember().id) || ''),
      note: ratePlan ? (ratePlan.note || '') : '',
      link: 'position:' + goalId,
      interval: rateInterval,
      start: rateStart,
    }, rateApplyFrom);
    rateToast = ` ${tk('depot.savingsPlan3', { amount: fmtEur(rate), v: finRecDescribe({ start: rateStart, interval: rateInterval }) })}`;
  } else if (ratePlan) {
    finEndRecurring(ratePlan.id);
    rateToast = (' ' + tk('depot.savingsPlanEnded'));
  }
  persistState();
  closeGoalModal();
  renderFinance();
  renderFinRecurringEditor();
  if (data.isin) loadEtfQuotes(true, [data.isin]);
  finShowToast(tk('depot.positionSaved', { name, rateToast }));
}
function deleteGoalFromModal() {
  const g = finGoal(editingGoalId);
  if (!g) return;
  const extra = Number(g.startBalance) > 0 ? ` ${tk('depot.startingBalanceDropped', { amount: fmtEur(g.startBalance) })}` : '';
  const nTrades = finance.etfTrades.filter(t => t.goal === g.id).length;
  const extraTrades = nTrades ? ` ${tk('depot.importedDepotTransactionsWill', { nTrades })}` : '';
  if (!confirm(tk('depot.deletePositionAssociatedTransactions', { name: g.name, extra, extraTrades }))) return;
  // Bookings stay in the same depot (instead of slipping into the main depot)
  finRelinkSavings('position:' + g.id, 'depot:' + finGoalDepotId(g));
  finance.savingsGoals = finance.savingsGoals.filter(x => x.id !== g.id);
  finance.etfTrades = finance.etfTrades.filter(t => t.goal !== g.id);
  persistState();
  closeGoalModal();
  renderFinance();
  finShowToast(tk('depot.positionDeleted'));
}
// Re-assign „Sparen“ bookings (recurring ones in the family record, single ones via the queue)
function finRelinkSavings(fromLink, toLink) {
  finance.recurring = finance.recurring.map(r => r.link === fromLink ? { ...r, link: toLink } : r);
  expenses.filter(e => e.link === fromLink && e.category === FIN_SAVINGS_CATEGORY).forEach(e => {
    const { pending, ...rest } = e;
    finQueueSave({ ...rest, link: toLink });
  });
}

/* ---------- Savings: popup depot / junior depot ---------- */
let editingDepotId = null;
let depotModalType = 'depot';
function openDepotModal(depotId = null) {
  const d = depotId ? finDepot(depotId) : null;
  editingDepotId = d ? d.id : null;
  depotModalType = d && d.type === 'junior' ? 'junior' : 'depot';
  document.getElementById('finDepotTitle').textContent = d ? tk('depot.editDepot2') : tk('depot.newDepot');
  document.getElementById('finDepotName').value = d ? (d.name || '') : '';
  document.getElementById('finDepotIcon').value = d ? (d.icon || '💼') : '💼';
  document.getElementById('finDepotColor').value = d ? finDepotColor(d) : FIN_DEPOT_COLORS[finDepots().length % FIN_DEPOT_COLORS.length];
  document.getElementById('finDepotBank').value = d ? (d.bank || '') : '';
  document.getElementById('finDepotIncluded').checked = d ? finDepotIncluded(d.id) : true;
  const kidSel = document.getElementById('finDepotKid');
  kidSel.innerHTML = ('<option value="">' + escapeHtml(tk('depot.notAssignedChildYet')) + '</option>')
    + finKidCandidates().map(m => `<option value="${escapeHtml(m.id)}">${escapeHtml(memberLabel(m))}</option>`).join('');
  kidSel.value = d && d.kid && memberById(d.kid) ? d.kid : '';
  document.getElementById('finDepotError').classList.add('hidden');
  document.getElementById('deleteFinDepotBtn').classList.toggle('hidden', !d);
  // Flatshare (WG): only offer a junior depot if one already exists
  document.getElementById('finDepotTypeJuniorBtn').classList.toggle('hidden', wgHidesKids() && depotModalType !== 'junior');
  updateDepotModalUi();
  document.getElementById('finDepotModal').classList.remove('hidden');
  armModalSnapshot('finDepotModal');
  if (!d && !isMobile()) setTimeout(() => document.getElementById('finDepotName').focus(), 50);
}
function updateDepotModalUi() {
  const junior = depotModalType === 'junior';
  document.querySelectorAll('.fin-depot-type-btn').forEach(b => {
    const on = b.dataset.depotType === depotModalType;
    b.classList.toggle('active', on);
    b.setAttribute('aria-selected', on ? 'true' : 'false');
  });
  document.getElementById('finDepotKidWrap').classList.toggle('hidden', !junior);
  const kid = junior ? memberById(document.getElementById('finDepotKid').value) : null;
  document.getElementById('finDepotName').placeholder = junior ? (kid ? tk('depot.juniorPhKid', { name: memberLabelRaw(kid) }) : tk('depot.juniorPh')) : tk('depot.eGMyDepot');
  renderDepotIconPicker();
}
function setDepotModalType(type) {
  if (type !== 'depot' && type !== 'junior') return;
  depotModalType = type;
  const icon = document.getElementById('finDepotIcon');
  if (type === 'junior' && ['💼', '🏦', ''].includes(icon.value.trim())) icon.value = '🧒';
  if (type === 'depot' && ['🧒', '👧', '👦', '🐣', ''].includes(icon.value.trim())) icon.value = '💼';
  updateDepotModalUi();
}
function renderDepotIconPicker() {
  const cur = document.getElementById('finDepotIcon').value.trim();
  const wrap = document.getElementById('finDepotIconPicker');
  wrap.innerHTML = FIN_DEPOT_ICONS.map(ic => `<button type="button" class="fin-icon-pick w-9 h-9 rounded-lg border border-ink/10 grid place-items-center text-lg hover:border-pine transition ${ic === cur ? 'active' : ''}" data-icon="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`).join('');
  wrap.querySelectorAll('.fin-icon-pick').forEach(b => b.addEventListener('click', () => {
    document.getElementById('finDepotIcon').value = b.dataset.icon;
    renderDepotIconPicker();
  }));
}
function closeDepotModal() {
  document.getElementById('finDepotModal').classList.add('hidden');
  editingDepotId = null;
}
function saveDepotFromModal() {
  const errEl = document.getElementById('finDepotError');
  const showErr = (msg) => { errEl.textContent = msg; errEl.classList.remove('hidden'); };
  const junior = depotModalType === 'junior';
  const kidId = junior ? document.getElementById('finDepotKid').value : '';
  const kid = kidId ? memberById(kidId) : null;
  let name = document.getElementById('finDepotName').value.replace(/\s+/g, ' ').trim().slice(0, 40);
  if (!name && junior) name = (tk('depot.juniorDepot') + (kid ? ' ' + memberLabelRaw(kid) : '')).slice(0, 40);
  if (!name) return showErr(tk('common.needName'));
  const color = document.getElementById('finDepotColor').value;
  const data = {
    name,
    icon: document.getElementById('finDepotIcon').value.trim() || (junior ? '🧒' : '💼'),
    color: /^#[0-9a-fA-F]{6}$/.test(color) ? color : '#3D5A80',
    type: junior ? 'junior' : 'depot',
    kid: kid ? kid.id : '',
    bank: document.getElementById('finDepotBank').value.replace(/\s+/g, ' ').trim().slice(0, 40),
  };
  let id = editingDepotId;
  if (id) {
    finance.depots = finance.depots.map(d => d.id === id ? { ...d, ...data } : d);
  } else {
    id = 'd' + newRecordId().slice(0, 12);
    finance.depots = [...finance.depots, { id, created: finTodayIso(), ...data }];
  }
  // Bind positions that were so far only „virtually“ assigned firmly to their depot so that they do not
  // wander when further depots are created
  finance.savingsGoals = finance.savingsGoals.map(g => (g.depot && finDepot(g.depot)) ? g : { ...g, depot: finGoalDepotId(g) });
  persistState();
  const wantIncl = document.getElementById('finDepotIncluded').checked;
  if (wantIncl !== finDepotIncluded(id)) finSetDepotIncluded(id, wantIncl);
  const isNew = !editingDepotId;
  closeDepotModal();
  if (isNew) finSavingsDepot = id; // open the new depot right away
  renderFinance();
  finShowToast(junior ? tk('depot.juniorSaved', { name }) : tk('depot.depotSaved', { name }));
}
function deleteDepotFromModal() {
  const d = finDepot(editingDepotId);
  if (!d) return;
  const others = finDepots().filter(x => x.id !== d.id);
  if (!others.length) {
    const errEl = document.getElementById('finDepotError');
    errEl.textContent = tk('depot.lastDepotCannotDeleted');
    errEl.classList.remove('hidden');
    return;
  }
  const target = others.find(x => x.id === FIN_MAIN_DEPOT) || others[0];
  const goals = finGoalsInDepot(d.id);
  const moveTxt = ' ' + (goals.length ? tk('depot.movePositionsN', { n: goals.length, name: target.name || tk('depot.mainName') }) : tk('depot.moveEntries', { name: target.name || tk('depot.mainName') }));
  if (!confirm(tk('depot.deleteDepot', { name: d.name || tk('depot.mainName'), moveTxt }))) return;
  finance.savingsGoals = finance.savingsGoals.map(g => finGoalDepotId(g) === d.id ? { ...g, depot: target.id } : g);
  finRelinkSavings('depot:' + d.id, 'depot:' + target.id);
  finance.depots = finance.depots.filter(x => x.id !== d.id);
  // bind remaining positions without a fixed depot to their previous depot
  finance.savingsGoals = finance.savingsGoals.map(g => (g.depot && finDepot(g.depot)) ? g : { ...g, depot: target.id });
  persistState();
  if (finDepotsOut.includes(d.id)) finSetDepotIncluded(d.id, true);
  closeDepotModal();
  if (finSavingsDepot === d.id) finSavingsDepot = null;
  renderFinance();
  finShowToast(tk('depot.depotDeleted'));
}

/* ---------- Events: savings goal, pocket money and balance popup ---------- */
function initSavingsAndAllowanceUi() {
  // Savings goal
  document.getElementById('closeFinGoalBtn').addEventListener('click', () => attemptCloseModal('finGoalModal', closeGoalModal));
  document.getElementById('cancelFinGoalBtn').addEventListener('click', () => attemptCloseModal('finGoalModal', closeGoalModal));
  document.getElementById('saveFinGoalBtn').addEventListener('click', saveGoalFromModal);
  document.getElementById('finGoalRateAmount').addEventListener('input', updateGoalRateInfo);
  document.getElementById('finGoalRateInterval').addEventListener('change', updateGoalRateInfo);
  document.getElementById('finGoalRateStart').addEventListener('change', updateGoalRateInfo);
  document.getElementById('deleteFinGoalBtn').addEventListener('click', deleteGoalFromModal);
  document.getElementById('chatFinGoalBtn').addEventListener('click', () => {
    const g = editingGoalId ? finGoal(editingGoalId) : null;
    if (g) paShare({ k: 'goal', id: g.id, ti: String(g.name || '').trim() }, closeGoalModal);
  });
  document.getElementById('finGoalIcon').addEventListener('input', renderGoalIconPicker);
  document.getElementById('finGoalKind').addEventListener('change', () => {
    updateGoalEtfUi();
    // Change the icon along while the default icon of a kind is still selected
    const icon = document.getElementById('finGoalIcon');
    if (FIN_GOAL_KINDS.some(k => k.icon === icon.value.trim())) {
      icon.value = finKindInfo(document.getElementById('finGoalKind').value).icon;
      renderGoalIconPicker();
    }
  });
  document.getElementById('finGoalIsinCheck').addEventListener('click', checkGoalIsin);
  document.getElementById('finGoalIsin').addEventListener('input', (e) => {
    const v = finNormIsin(e.target.value);
    if (v !== e.target.value) e.target.value = v;
    document.getElementById('finGoalIsinInfo').classList.add('hidden');
  });
  document.getElementById('finGoalIsin').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); checkGoalIsin(); } });
  document.getElementById('finGoalName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveGoalFromModal(); } });
  wireModalOutsideClick('finGoalModal', closeGoalModal);

  document.getElementById('finGoalImportClear').addEventListener('click', () => { if (editingGoalId) removeGoalImports(editingGoalId); });

  // Depot / junior depot
  document.getElementById('closeFinDepotBtn').addEventListener('click', () => attemptCloseModal('finDepotModal', closeDepotModal));
  document.getElementById('cancelFinDepotBtn').addEventListener('click', () => attemptCloseModal('finDepotModal', closeDepotModal));
  document.getElementById('saveFinDepotBtn').addEventListener('click', saveDepotFromModal);
  document.getElementById('deleteFinDepotBtn').addEventListener('click', deleteDepotFromModal);
  document.querySelectorAll('.fin-depot-type-btn').forEach(b => b.addEventListener('click', () => setDepotModalType(b.dataset.depotType)));
  document.getElementById('finDepotKid').addEventListener('change', updateDepotModalUi);
  document.getElementById('finDepotIcon').addEventListener('input', renderDepotIconPicker);
  document.getElementById('finDepotName').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveDepotFromModal(); } });
  wireModalOutsideClick('finDepotModal', closeDepotModal);

  // Import
  document.getElementById('finImportFile').addEventListener('change', (e) => {
    finImportReadFile(e.target.files && e.target.files[0]).catch(err => {
      const el = document.getElementById('finImportError');
      el.textContent = (tk('depot.fileCouldNotRead') + ' ') + err.message;
      el.classList.remove('hidden');
    });
  });
  document.getElementById('finImportDepot').addEventListener('change', finImportDepotChanged);
  document.getElementById('closeFinImportBtn').addEventListener('click', closeImportModal);
  document.getElementById('cancelFinImportBtn').addEventListener('click', closeImportModal);
  document.getElementById('saveFinImportBtn').addEventListener('click', saveImportFromModal);
  document.getElementById('finImportModal').addEventListener('click', (e) => {
    if (e.target.id !== 'finImportModal') return;
    if (finImport && !confirm(tk('depot.cancelImport'))) return;
    closeImportModal();
  });

  // Expense popup: assign a „Sparen“ booking that is named after a position (e.g. the ETF) right away -
  // if the depot is already chosen, only within this depot
  document.getElementById('expenseTitleInput').addEventListener('input', (e) => {
    if (expenseModalCategory !== FIN_SAVINGS_CATEGORY || expenseLinkTouched) return;
    const did = expenseDepotTouched ? finLinkDepotId(expenseModalLink) : null;
    const g = finMatchGoalByText(e.target.value, did);
    let want;
    if (g) want = 'position:' + g.id;
    else if (expenseLinkAuto) want = 'depot:' + (did || finLinkDepotId(expenseModalLink));
    else return;
    if (want === expenseModalLink) return;
    expenseModalLink = want;
    expenseLinkAuto = !!g;
    updateExpenseLinkUi();
  });
  document.getElementById('expenseDepotSelect').addEventListener('change', onExpenseDepotChanged);

  // Pocket money
  document.getElementById('closeFinAllowanceBtn').addEventListener('click', () => attemptCloseModal('finAllowanceModal', closeAllowanceModal));
  document.getElementById('cancelFinAllowanceBtn').addEventListener('click', () => attemptCloseModal('finAllowanceModal', closeAllowanceModal));
  document.getElementById('saveFinAllowanceBtn').addEventListener('click', saveAllowanceFromModal);
  document.getElementById('endFinAllowanceBtn').addEventListener('click', endAllowanceFromModal);
  document.getElementById('deleteFinAllowanceBtn').addEventListener('click', deleteAllowanceFromModal);
  document.getElementById('finAllowanceInterval').addEventListener('change', updateAllowanceModalUi);
  document.getElementById('finAllowanceStart').addEventListener('change', updateAllowanceModalUi);
  document.getElementById('finAllowanceTrack').addEventListener('change', updateAllowanceModalUi);
  document.getElementById('finAllowanceKidSelect').addEventListener('change', () => { setAllowanceShowCheckbox(); updateAllowanceModalUi(); });
  document.getElementById('finAllowanceAmount').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); saveAllowanceFromModal(); } });
  wireModalOutsideClick('finAllowanceModal', closeAllowanceModal);

  // Balance
  document.querySelectorAll('.fin-pocket-kind-btn').forEach(b => b.addEventListener('click', () => { pocketKind = b.dataset.kind; updatePocketModalUi(); }));
  document.getElementById('closeFinPocketBtn').addEventListener('click', () => attemptCloseModal('finPocketModal', closePocketModal));
  document.getElementById('cancelFinPocketBtn').addEventListener('click', () => attemptCloseModal('finPocketModal', closePocketModal));
  document.getElementById('saveFinPocketBtn').addEventListener('click', savePocketFromModal);
  document.getElementById('finPocketAmount').addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); savePocketFromModal(); } });
  wireModalOutsideClick('finPocketModal', closePocketModal);
}

/* ---------- Short feedback at the bottom ---------- */
function finShowToast(text, isError = false) {
  const el = document.getElementById('finToast');
  if (!el) return;
  el.textContent = text;
  el.style.background = isError ? FIN_RED : '';
  el.classList.remove('hidden');
  clearTimeout(finToastTimer);
  finToastTimer = setTimeout(() => el.classList.add('hidden'), isError ? 5000 : 3500);
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('savings');
