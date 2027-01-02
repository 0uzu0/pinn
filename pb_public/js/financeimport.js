/* pinn. – js/financeimport.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares one
   global scope with index.html and the other files in js/.

   Contents (split out of js/savings.js in 2.9.9.1, otherwise unchanged): importing depot transactions from
   a file – CSV/PDF parsing (separator, header and column detection, ING depot PDF through a pdf.js loaded
   on demand), the import popup with its confirmation, and matching a booking to a savings goal by its text
   (finMatchGoalByText / finResolveSavingsLink, used by the savings evaluation in js/savings.js).

   Loads after js/savings.js and before js/contracts.js: the depot pages of js/savings.js only call
   openImportModal() when the user acts, but initSavingsAndAllowanceUi() in js/savings.js binds some
   handlers to these functions while it runs. */

/* ---------- Savings: import depot transactions from a file ----------
   CSV export from a depot/broker (e.g. Trade Republic, ING, Portfolio Performance). pinn. detects the
   separator, header row and columns itself (changeable), reads purchases/savings plan executions and
   sales with ISIN, real shares and amounts and assigns them per ISIN to an ETF savings goal
   (existing or new). Distributions, taxes and account movements without an ISIN are skipped.
   Stored in finance.etfTrades: { id, goal, isin, date, type: 'buy'|'sell', amount, shares, price, fee, source }.
   The ID is built from the transaction itself - importing the same file again does not create duplicates.
   For each savings goal pinn. remembers the last imported day (importedUntil): „Sparen“ bookings from the
   expenses (e.g. the monthly savings instalment) only count for this goal after that day - so nothing is
   counted twice and future purchases simply continue via the savings instalment. */
const FIN_IMPORT_FIELDS = [
  { id: 'date', get label() { return tk('fin.date'); }, re: /^(datum|date|buchungstag|buchungsdatum|handelstag|handelsdatum|ausf(\u00fc|ue)hrungs(tag|datum)|schlusstag|valuta|zeit|time|timestamp|ausf(\u00fc|ue)hrung)/ },
  { id: 'isin', label: 'ISIN', re: /isin/ },
  { id: 'shares', get label() { return tk('depot.shares'); }, re: /(st(\u00fc|ue)ck|anzahl|anteile|shares|quantity|menge|nominal)/ },
  { id: 'amount', get label() { return tk('depot.amount'); }, re: /(betrag|value|amount|kurswert|gesamt|total|summe|umsatz|^wert$|endbetrag|investiert)/ },
  { id: 'fee', get label() { return tk('depot.fees'); }, re: /(geb(\u00fc|ue)hr|fee|provision|entgelt|kosten|commission)/ },
  { id: 'price', get label() { return tk('depot.price2'); }, re: /(kurs|preis|price)/ },
  { id: 'type', get label() { return tk('contract.kind'); }, re: /(typ|type|^art|gesch(\u00e4|ae)ftsart|buchungsart|transaktion|vorgang|kategorie|category|richtung|action)/ },
  { id: 'name', label: tk('common.name'), re: /(name|wertpapier|bezeichnung|instrument|titel|security|asset|beschreibung|description|note|notiz|verwendungszweck)/ },
];
let finImport = null;

function finImportNum(v) {
  let s = String(v == null ? '' : v).replace(/，/g, ',').replace(/．/g, '.').replace(/[€$£¥￥元\s\u00a0\u3000]/g, '').replace(/[−–—]/g, '-').replace(/[A-Za-z]/g, '');
  if (!s || s === '-') return NaN;
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  else if (lc >= 0) s = (s.match(/,/g) || []).length > 1 ? s.replace(/,/g, '') : s.replace(',', '.');
  else if ((s.match(/\./g) || []).length > 1) s = s.replace(/\./g, '');
  const n = Number(s);
  return isFinite(n) ? n : NaN;
}
function finImportDate(v) {
  const s = String(v || '').trim();
  let m = /(\d{4})\s*[-/.]\s*(\d{1,2})\s*[-/.]\s*(\d{1,2})/.exec(s) || /(\d{4})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/.exec(s);
  if (m) { const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]); if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return `${y}-${pad2(mo)}-${pad2(d)}`; }
  m = /(\d{1,2})[./](\d{1,2})[./](\d{2,4})/.exec(s);
  if (m) {
    let y = Number(m[3]); if (y < 100) y += 2000;
    const mo = Number(m[2]), d = Number(m[1]);
    if (mo >= 1 && mo <= 12 && d >= 1 && d <= 31) return `${y}-${pad2(mo)}-${pad2(d)}`;
  }
  return '';
}
function finCsvParse(text, delim) {
  const rows = [];
  let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) {
      if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
      else cell += c;
    } else if (c === '"') q = true;
    else if (c === delim) { row.push(cell); cell = ''; }
    else if (c === '\n' || c === '\r') {
      if (c === '\r' && text[i + 1] === '\n') i++;
      row.push(cell); rows.push(row); row = []; cell = '';
    } else cell += c;
  }
  if (cell !== '' || row.length) { row.push(cell); rows.push(row); }
  return rows.map(r => r.map(x => x.trim())).filter(r => r.some(x => x !== ''));
}
function finDetectDelim(text) {
  const lines = text.split(/\r?\n/).filter(l => l.trim()).slice(0, 40);
  let best = ';', bestScore = -1;
  [';', ',', '\t', '|'].forEach(d => {
    const counts = lines.map(l => l.split(d).length - 1);
    const max = Math.max(0, ...counts);
    const consistent = counts.filter(c => c === max).length;
    const score = max > 0 ? consistent * 10 + max : 0;
    if (score > bestScore) { bestScore = score; best = d; }
  });
  return best;
}
function finNormHeader(h) { return String(h || '').toLowerCase().replace(/["']/g, '').replace(/\s+/g, ' ').trim(); }
function finImportAutoMap(header) {
  const map = {};
  const used = new Set();
  const norm = header.map(finNormHeader);
  FIN_IMPORT_FIELDS.forEach(f => {
    let idx = norm.findIndex((h, i) => !used.has(i) && h && f.re.test(h) && !(f.id === 'price' && /kurswert/.test(h)) && !(f.id === 'amount' && /wertpapier/.test(h)));
    if (idx >= 0) { map[f.id] = idx; used.add(idx); } else map[f.id] = -1;
  });
  return map;
}
function finImportFindHeader(rows) {
  for (let i = 0; i < Math.min(rows.length, 40); i++) {
    const norm = rows[i].map(finNormHeader);
    const hits = FIN_IMPORT_FIELDS.filter(f => norm.some(h => h && h.length < 60 && f.re.test(h))).length;
    if (hits >= 2 && !rows[i].some(c => finImportDate(c) && /\d/.test(c) && c.length < 30 && /\d{4}/.test(c))) return i;
  }
  return -1;
}
function finImportClassify(typeText, shares, amount) {
  const t = String(typeText || '').toLowerCase();
  if (/(dividend|aussch(\u00fc|ue)ttung|distribution|ertrag|aussch)/.test(t)) return 'div';
  if (/(verkauf|sell|sale|ver\u00e4u\u00dferung)/.test(t)) return 'sell';
  if (/(steuer|tax|vorabpauschale|zins|interest|einzahlung|deposit|auszahlung|withdraw|transfer|(\u00fc|ue)bertrag|split|kapitalma(\u00df|ss)nahme|corporate)/.test(t)) return 'skip';
  if (/(kauf|buy|sparplan|savings ?plan|purchase|order|ausf(\u00fc|ue)hrung|erwerb)/.test(t)) return 'buy';
  if (shares < 0) return 'sell';
  return 'buy';
}
function finHashId(str) {
  let h1 = 5381, h2 = 52711;
  for (let i = 0; i < str.length; i++) {
    const c = str.charCodeAt(i);
    h1 = (h1 * 33) ^ c; h2 = (h2 * 33) ^ c;
  }
  return 't' + (h1 >>> 0).toString(36) + (h2 >>> 0).toString(36);
}
// Evaluate the rows with the current column assignment
function finImportBuild() {
  const imp = finImport;
  const m = imp.map;
  const col = (r, k) => (m[k] >= 0 ? (r[m[k]] || '') : '');
  const existing = new Set(finance.etfTrades.map(t => t.id));
  const seen = {};
  const out = [];
  let skipped = 0;
  imp.rows.slice(imp.headerIdx + 1).forEach((r, i) => {
    let isin = finNormIsin(col(r, 'isin'));
    if (!finValidIsin(isin)) {
      isin = '';
      for (const c of r) {
        const mm = String(c).toUpperCase().match(/\b[A-Z]{2}[A-Z0-9]{9}[0-9]\b/g) || [];
        const ok = mm.find(finValidIsin);
        if (ok) { isin = ok; break; }
      }
    }
    const date = finImportDate(col(r, 'date'));
    if (!isin || !date) { skipped++; return; }
    let shares = finImportNum(col(r, 'shares'));
    let amount = finImportNum(col(r, 'amount'));
    let price = finImportNum(col(r, 'price'));
    let fee = Math.abs(finImportNum(col(r, 'fee'))) || 0;
    const kind = finImportClassify(col(r, 'type'), isFinite(shares) ? shares : 0, amount);
    shares = Math.abs(shares); amount = Math.abs(amount); price = Math.abs(price);
    if (!(amount > 0) && shares > 0 && price > 0) amount = shares * price;
    if (!(shares > 0) && amount > 0 && price > 0) shares = amount / price;
    if (!(price > 0) && shares > 0 && amount > 0) price = amount / shares;
    let net = amount;
    if (imp.feeAdd && fee) net = kind === 'sell' ? amount - fee : amount + fee;
    const keyBase = [isin, date, kind, (Math.round((amount || 0) * 100) / 100).toFixed(2), (Math.round((shares || 0) * 1e4) / 1e4).toFixed(4)].join('|');
    seen[keyBase] = (seen[keyBase] || 0) + 1;
    const id = finHashId(keyBase + '#' + seen[keyBase]);
    const usable = (kind === 'buy' || kind === 'sell') && net > 0;
    out.push({
      idx: i, id, isin, date, kind, name: String(col(r, 'name')).slice(0, 80),
      shares: shares > 0 ? Math.round(shares * 1e6) / 1e6 : 0,
      price: price > 0 ? Math.round(price * 1e4) / 1e4 : 0,
      amount: finRound(net), fee: finRound(fee),
      dup: existing.has(id), usable,
    });
  });
  imp.items = out;
  imp.skipped = skipped;
  // Groups per ISIN
  const groups = imp.groups || {};
  const next = {};
  out.forEach(it => {
    const g = next[it.isin] || { isin: it.isin, name: '', buy: 0, buySum: 0, sell: 0, sellSum: 0, div: 0, dup: 0 };
    if (!g.name && it.name && !finValidIsin(finNormIsin(it.name))) g.name = it.name;
    if (it.dup) g.dup++;
    else if (it.kind === 'buy' && it.usable) { g.buy++; g.buySum += it.amount; }
    else if (it.kind === 'sell' && it.usable) { g.sell++; g.sellSum += it.amount; }
    else if (it.kind === 'div') g.div++;
    next[it.isin] = g;
  });
  Object.values(next).forEach(g => {
    const prev = groups[g.isin];
    const goal = finance.savingsGoals.find(x => x.isin === g.isin && finGoalDepotId(x) === finImportDepotId);
    g.target = prev ? prev.target : (goal ? goal.id : 'new');
    const q = finQuotes[g.isin];
    if (!g.name && q && q.name) g.name = q.name;
  });
  imp.groups = next;
}
/* ---------- PDF import (e.g. ING depot transactions) ----------
   pdf.js is self-hosted under pb_public/vendor/ and is only loaded when a PDF is really chosen. The text is
   read line by line, grouped into transactions (every transaction starts with a date) and brought into the
   same table form as a CSV export - preview, assignment to the savings goals and duplicate detection then
   work exactly as with the CSV import. */
let finPdfJsPromise = null;
function finLoadScript(src) {
  return new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve();
    s.onerror = () => { s.remove(); reject(new Error('Nicht gefunden: ' + src)); };
    document.head.appendChild(s);
  });
}
function finLoadPdfJs() {
  if (window.pdfjsLib && window.pdfjsLib.getDocument) return Promise.resolve(window.pdfjsLib);
  if (finPdfJsPromise) return finPdfJsPromise;
  finPdfJsPromise = (async () => {
    // Module builds (pdf.js 4.x and newer)
    for (const v of [['vendor/pdfjs/pdf.min.mjs', 'vendor/pdfjs/pdf.worker.min.mjs'], ['vendor/pdf.min.mjs', 'vendor/pdf.worker.min.mjs']]) {
      try {
        const lib = await import(new URL(v[0], location.href).href);
        if (lib && lib.getDocument) { lib.GlobalWorkerOptions.workerSrc = new URL(v[1], location.href).href; return lib; }
      } catch (e) { /* next variant */ }
    }
    // Classic builds (pdf.js 3.x)
    for (const v of [['vendor/pdfjs/pdf.min.js', 'vendor/pdfjs/pdf.worker.min.js'], ['vendor/pdf.min.js', 'vendor/pdf.worker.min.js']]) {
      try {
        await finLoadScript(v[0]);
        const lib = window.pdfjsLib || window['pdfjs-dist/build/pdf'];
        if (lib && lib.getDocument) { lib.GlobalWorkerOptions.workerSrc = v[1]; return lib; }
      } catch (e) { /* next variant */ }
    }
    const err = new Error('pdf.js fehlt');
    err.code = 'nopdfjs';
    throw err;
  })();
  finPdfJsPromise.catch(() => { finPdfJsPromise = null; });
  return finPdfJsPromise;
}
// Text of the PDF as lines (text pieces of the same height on the page = one line)
async function finPdfToLines(buf) {
  const lib = await finLoadPdfJs();
  const doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const lines = [];
  for (let p = 1; p <= doc.numPages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const rows = [];
    tc.items.forEach(it => {
      const str = String(it.str || '').trim();
      if (!str || !it.transform) return;
      const x = it.transform[4], y = it.transform[5];
      let row = rows.find(r => Math.abs(r.y - y) < 3);
      if (!row) { row = { y, parts: [] }; rows.push(row); }
      row.parts.push({ x, str });
    });
    rows.sort((a, b) => b.y - a.y);
    rows.forEach(r => {
      const line = r.parts.sort((a, b) => a.x - b.x).map(q => q.str).join(' ').replace(/\s+/g, ' ').trim();
      if (line) lines.push(line);
    });
  }
  try { doc.destroy(); } catch (e) { /* ignore */ }
  return lines;
}
const FIN_PDF_DATE_RE = /\b\d{1,2}\.\d{1,2}\.(?:\d{4}|\d{2})\b/;
const FIN_PDF_TYPE_RE = /(sparplan\S*|wertpapierkauf|verkauf|kauf|aussch(?:\u00fc|ue)ttung|dividende|ertrag\S*|vorabpauschale|thesaurierung|steuer\S*|einlieferung|auslieferung|depot(?:\u00fc|ue)bertrag|(?:\u00fc|ue)bertrag|zinsen?)/i;
const FIN_PDF_NUM = '-?\\d{1,3}(?:\\.\\d{3})*,\\d{2,6}|-?\\d+,\\d{2,6}';
function finPdfFindIsin(text) {
  const all = String(text).toUpperCase().match(/\b[A-Z]{2}[A-Z0-9]{9}[0-9]\b/g) || [];
  return all.find(finValidIsin) || '';
}
// Does the text contain a transaction (type or number of pieces) - or is it only a header/footer?
function finPdfLooksLikeTrade(text) {
  return FIN_PDF_TYPE_RE.test(text) || /(st(?:\u00fc|ue)ck|stk\.?|anteile)/i.test(text);
}
function finPdfLinesToRows(lines) {
  // 1) Group transactions: every line with a date starts a new transaction, following lines belong to it.
  //    A line with only an ISIN (without a date) is the heading of a securities section.
  const records = [];
  let cur = null, sectionIsin = '', sectionName = '';
  lines.forEach(line => {
    const dm = line.match(FIN_PDF_DATE_RE);
    const isin = finPdfFindIsin(line);
    if (dm && finImportDate(dm[0])) {
      if (cur) records.push(cur);
      cur = { lines: [line], sectionIsin, sectionName };
    } else if (isin && (!cur || !finPdfLooksLikeTrade(cur.lines.join(' ')) || finPdfFindIsin(cur.lines.join(' ')))) {
      if (cur) { records.push(cur); cur = null; }
      sectionIsin = isin;
      sectionName = line.replace(new RegExp(isin, 'i'), ' ').replace(/\b(ISIN|WKN)\b[:\s]*([A-Z0-9]{6}\b)?/gi, ' ').replace(/[|:/]+/g, ' ').replace(/\s+/g, ' ').trim();
    } else if (cur && cur.lines.length < 8) {
      cur.lines.push(line);
    }
  });
  if (cur) records.push(cur);

  // 2) Evaluate every transaction
  const rows = [[tk('fin.date'), 'ISIN', tk('contract.kind'), tk('pantry.item.unitPlaceholder'), tk('depot.price2'), tk('depot.amount'), tk('common.name')]];
  const numRe = () => new RegExp('(' + FIN_PDF_NUM + ')', 'g');
  records.forEach(rec => {
    const text = rec.lines.join(' ');
    const date = finImportDate(text.match(FIN_PDF_DATE_RE)[0]);
    const ownIsin = finPdfFindIsin(text);
    const isin = ownIsin || rec.sectionIsin;
    const sectionName = (!ownIsin || ownIsin === rec.sectionIsin) ? rec.sectionName : '';
    if (!date || !isin) return;
    const typeM = text.match(FIN_PDF_TYPE_RE);
// Pieces: "St\u00fcck 1,234" / "1,234 St\u00fcck" / "Stk. 1,234" (umlauts escaped in the source)
    let shares = NaN;
    const sm = text.match(/(?<![\w,.])(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:,\d+)?)\s*(?:st(?:\u00fc|ue)ck|stk\.?|anteile)(?![a-z\u00e4\u00f6\u00fc])/i)
      || text.match(/(?:st(?:\u00fc|ue)ck|stk\.?|anteile|nominale?)\s*:?\s*(-?\d{1,3}(?:\.\d{3})*(?:,\d+)?|-?\d+(?:,\d+)?)(?![\d])/i);
    if (sm) shares = Math.abs(finImportNum(sm[1]));
    if (!typeM && !(shares > 0)) return; // e.g. headers/footers with a date
    // Amounts: preferably with EUR/€, otherwise all decimal numbers except the number of pieces
    const eur = [];
    const eurRe = new RegExp('(' + FIN_PDF_NUM + ')\\s*(?:EUR|€)|(?:EUR|€)\\s*(' + FIN_PDF_NUM + ')', 'gi');
    let m;
    while ((m = eurRe.exec(text))) { const v = Math.abs(finImportNum(m[1] || m[2])); if (v > 0) eur.push(v); }
    if (!eur.length) {
      const re = numRe();
      while ((m = re.exec(text))) {
        const v = Math.abs(finImportNum(m[1]));
        if (v > 0 && !(shares > 0 && Math.abs(v - shares) < 1e-9)) eur.push(v);
      }
    }
    if (!eur.length) return;
    const amount = Math.max(...eur);
    let price = NaN;
    const pm = text.match(new RegExp('kurs\\s*:?\\s*(?:EUR|€)?\\s*(' + FIN_PDF_NUM + ')', 'i'));
    if (pm) price = Math.abs(finImportNum(pm[1]));
    if (!(price > 0) && shares > 0 && eur.length > 1) {
      const target = amount / shares;
      const cand = eur.filter(v => v !== amount).sort((a, b) => Math.abs(a - target) - Math.abs(b - target))[0];
      if (cand && Math.abs(cand - target) / target < 0.1) price = cand;
    }
    let type = typeM ? typeM[0] : tk('depot.purchase');
    if (/thesaurierung/i.test(type)) type = tk('depot.accumulationTax');
    const name = (sectionName || text
      .replace(new RegExp(FIN_PDF_DATE_RE.source, 'g'), ' ')
      .replace(new RegExp(isin, 'gi'), ' ')
      .replace(numRe(), ' ')
      .replace(/\b(EUR|€|st(\u00fc|ue)ck|stk\.?|kurs|betrag|ISIN|WKN)\b/gi, ' ')
      .replace(FIN_PDF_TYPE_RE, ' ')
      .replace(/[:|]+/g, ' ')
      .replace(/\s+/g, ' ')).trim().slice(0, 80);
    rows.push([
      date, isin, type,
      shares > 0 ? String(shares) : '',
      price > 0 ? String(price) : '',
      String(amount),
      name,
    ]);
  });
  return rows;
}

let finImportDepotId = ''; // Depot into which is imported (new positions land here)
function finImportFillDepotSelect() {
  const ds = finDepots();
  if (!finDepot(finImportDepotId)) finImportDepotId = finFallbackDepotId();
  const sel = document.getElementById('finImportDepot');
  sel.innerHTML = ds.map(d => `<option value="${escapeHtml(d.id)}">${escapeHtml(finDepotLabel(d) + (d.type === 'junior' ? ' (Junior)' : ''))}</option>`).join('');
  sel.value = finImportDepotId;
  document.getElementById('finImportDepotWrap').classList.toggle('hidden', ds.length < 2);
}
// Different depot chosen: propose the assignment per ISIN again (existing position in the depot, otherwise new)
function finImportDepotChanged() {
  const did = document.getElementById('finImportDepot').value;
  if (!finDepot(did)) return;
  finImportDepotId = did;
  if (!finImport || !finImport.groups) return;
  Object.values(finImport.groups).forEach(g => {
    if (g.target === 'skip') return;
    const goal = finance.savingsGoals.find(x => x.isin === g.isin && finGoalDepotId(x) === did);
    g.target = goal ? goal.id : 'new';
  });
  renderImportBody();
}
function openImportModal(depotId = null) {
  finImportDepotId = (typeof depotId === 'string' && finDepot(depotId)) ? depotId : (finSavingsDepot || finFallbackDepotId());
  finImportFillDepotSelect();
  finImport = null;
  document.getElementById('finImportFile').value = '';
  document.getElementById('finImportFileLabel').textContent = tk('depot.selectCsvPdfFile');
  document.getElementById('finImportError').classList.add('hidden');
  document.getElementById('finImportBody').classList.add('hidden');
  document.getElementById('finImportBody').innerHTML = '';
  finImportUpdateButton();
  document.getElementById('finImportModal').classList.remove('hidden');
}
function closeImportModal() {
  document.getElementById('finImportModal').classList.add('hidden');
  finImport = null;
}
async function finImportReadFile(file) {
  const errEl = document.getElementById('finImportError');
  errEl.classList.add('hidden');
  if (!file) return;
  if (file.size > 5 * 1024 * 1024) { errEl.textContent = tk('depot.fileTooLargeMax'); errEl.classList.remove('hidden'); return; }
  if (/\.pdf$/i.test(file.name) || file.type === 'application/pdf') {
    const labelEl = document.getElementById('finImportFileLabel');
    labelEl.textContent = tk('depot.fileReading', { name: file.name });
    let rows = [];
    try {
      rows = finPdfLinesToRows(await finPdfToLines(await file.arrayBuffer()));
    } catch (err) {
      labelEl.textContent = tk('depot.selectCsvPdfFile');
      errEl.textContent = err && err.code === 'nopdfjs'
        ? tk('depot.pdfImportNotPossible')
        : (err && err.name === 'PasswordException' ? tk('depot.pdfReadFailedPw') : tk('depot.pdfReadFailed'));
      errEl.classList.remove('hidden');
      return;
    }
    labelEl.textContent = file.name;
    if (rows.length < 2) {
      errEl.textContent = tk('depot.noSecurityTransactionsWere');
      errEl.classList.remove('hidden');
      return;
    }
    finImport = { fileName: file.name, rows, headerIdx: 0, header: rows[0], map: finImportAutoMap(rows[0]), feeAdd: true, groups: null, excluded: new Set(), pdf: true };
    finImportBuild();
    renderImportBody();
    return;
  }
  document.getElementById('finImportFileLabel').textContent = file.name;
  const buf = await file.arrayBuffer();
  let text = '';
  try { text = new TextDecoder('utf-8', { fatal: true }).decode(buf); }
  catch (e) { text = new TextDecoder('windows-1252').decode(buf); }
  text = text.replace(/^\ufeff/, '');
  const delim = finDetectDelim(text);
  const rows = finCsvParse(text, delim);
  if (rows.length < 2) { errEl.textContent = tk('depot.noTableRowsWere'); errEl.classList.remove('hidden'); return; }
  let headerIdx = finImportFindHeader(rows);
  if (headerIdx < 0) headerIdx = 0;
  const header = rows[headerIdx];
  finImport = { fileName: file.name, rows, headerIdx, header, map: finImportAutoMap(header), feeAdd: true, groups: null, excluded: new Set() };
  finImportBuild();
  renderImportBody();
}
function renderImportBody() {
  const imp = finImport;
  const body = document.getElementById('finImportBody');
  if (!imp) { body.classList.add('hidden'); return; }
  const colOpts = (sel) => `<option value="-1">${escapeHtml(tk('depot.none'))}</option>` + imp.header.map((h, i) => `<option value="${i}" ${sel === i ? 'selected' : ''}>${escapeHtml(h || ((tk('depot.column') + ' ') + (i + 1)))}</option>`).join('');
  const missing = imp.map.date < 0 || (imp.map.amount < 0 && imp.map.shares < 0);
  const items = imp.items;
  const usable = items.filter(it => it.usable && !it.dup);
  const groups = Object.values(imp.groups);
  const multi = finDepots().length > 1;
  const depotSuffix = x => {
    if (!multi) return '';
    const d = finDepot(finGoalDepotId(x));
    return d ? ' – ' + (d.name || tk('depot.mainName')) : '';
  };
  const goalOpts = (g) => {
    const inDepot = x => finGoalDepotId(x) === finImportDepotId;
    const same = finance.savingsGoals.filter(x => x.isin === g.isin && inDepot(x));
    const sameElsewhere = finance.savingsGoals.filter(x => x.isin === g.isin && !inDepot(x));
    const others = finance.savingsGoals.filter(x => x.isin !== g.isin && inDepot(x));
    return [
      ...same.map(x => [x.id, `${x.icon || '📈'} ${x.name || x.isin} (${tk('depot.sameIsin')})`]),
      ['new', tk('depot.newPosition', { name: (g.name || g.isin).slice(0, 40) })],
      ...others.map(x => [x.id, `${x.icon || '🎯'} ${x.name || tk('depot.position')}${x.isin ? ' · ' + x.isin : ''}`]),
      ...sameElsewhere.map(x => [x.id, `${x.icon || '📈'} ${x.name || x.isin} (${tk('depot.sameIsin')}${depotSuffix(x)})`]),
      ['skip', tk('depot.donTImport')],
    ].map(([v, t]) => `<option value="${escapeHtml(v)}" ${g.target === v ? 'selected' : ''}>${escapeHtml(t)}</option>`).join('');
  };
  const kindLabel = { buy: tk('depot.purchase'), sell: tk('depot.sale'), div: tk('depot.distribution'), skip: tk('depot.skipped') };
  const rowsHtml = items.slice(0, 600).map(it => {
    const selectable = it.usable && !it.dup && (imp.groups[it.isin] || {}).target !== 'skip';
    const checked = selectable && !imp.excluded.has(it.id);
    return `
      <label class="flex items-center gap-2 py-1 text-xs border-t border-ink/5 first:border-t-0 ${selectable ? 'cursor-pointer' : 'opacity-45'}">
        <input type="checkbox" class="fin-imp-row w-4 h-4 shrink-0" data-id="${escapeHtml(it.id)}" ${checked ? 'checked' : ''} ${selectable ? '' : 'disabled'} />
        <span class="shrink-0 w-20">${escapeHtml(new Date(it.date + 'T00:00:00').toLocaleDateString(sysLocale()))}</span>
        <span class="shrink-0 w-20">${escapeHtml(it.dup ? tk('depot.alreadyThere') : kindLabel[it.kind])}</span>
        <span class="flex-1 min-w-0 truncate font-mono">${escapeHtml(it.isin)}</span>
        <span class="shrink-0 w-20 text-right">${it.shares ? finFmtShares(it.shares) : '–'}</span>
        <span class="shrink-0 w-20 text-right font-semibold">${it.amount ? fmtEur(it.amount) : '–'}</span>
      </label>`;
  }).join('');
  body.innerHTML = `
    <div class="rounded-xl bg-ink/5 px-3 py-2.5 text-sm">
      ${tk('depot.tradesFound', { n: '<b>' + usable.length + '</b>' })} · ${escapeHtml(tk('depot.isinsN', { n: groups.length }))}
      ${items.filter(i => i.dup).length ? ` ${tk('depot.alreadyImported', { v: items.filter(i => i.dup).length })}` : ''}
      ${imp.skipped ? `<span class="block text-xs text-ink/50 mt-0.5">${escapeHtml(tk('depot.rowsWithoutIsinDate', { v: imp.skipped }))}</span>` : ''}
    </div>

    <details class="mt-3 rounded-xl border border-ink/10 px-3 py-2" ${missing ? 'open' : ''}>
      <summary class="text-sm cursor-pointer select-none">${escapeHtml(tk('depot.mapColumns'))} ${missing ? '<span class="text-xs" style="color:' + FIN_RED + ('">' + escapeHtml(tk('depot.pleaseCheck')) + '</span>') : ('<span class="text-xs text-ink/45">' + escapeHtml(tk('depot.recognisedAutomatically')) + '</span>')}</summary>
      <div class="grid grid-cols-2 gap-2 mt-3">
        ${FIN_IMPORT_FIELDS.map(f => `
          <label class="block min-w-0">
            <span class="block text-[11px] uppercase tracking-wide text-ink/40 mb-0.5">${f.label}</span>
            <select class="fin-imp-map w-full rounded-lg border border-ink/15 px-2 py-1.5 text-sm bg-white" data-field="${f.id}">${colOpts(imp.map[f.id])}</select>
          </label>`).join('')}
      </div>
      <label class="flex items-center gap-2 text-xs mt-3 cursor-pointer select-none">
        <input id="finImpFeeAdd" type="checkbox" class="w-4 h-4" ${imp.feeAdd ? 'checked' : ''} ${imp.map.fee < 0 ? 'disabled' : ''} />
        <span>${escapeHtml(tk('depot.addFeesAmountOnly'))}</span>
      </label>
      <p class="text-[11px] text-ink/45 mt-2">${escapeHtml(tk('depot.headerRow', { row: imp.headerIdx + 1 }))}</p>
    </details>

    ${groups.length ? `<h4 class="text-xs uppercase tracking-wide text-ink/40 mt-4 mb-2">${escapeHtml(tk('depot.assignmentPerSecurity', { name: multi ? ' · ' + tk('depot.newPositionsInto', { name: (finDepot(finImportDepotId) || {}).name || tk('depot.mainName') }) : '' }))}</h4>
    <div class="flex flex-col gap-2">
      ${groups.map(g => `
        <div class="rounded-xl border border-ink/10 p-3">
          <div class="flex items-baseline justify-between gap-2">
            <span class="text-sm font-medium truncate">${escapeHtml(g.name || g.isin)}</span>
            <span class="shrink-0 text-xs font-mono text-ink/50">${escapeHtml(g.isin)}</span>
          </div>
          <div class="text-xs text-ink/50 mt-0.5">${escapeHtml(tk('depot.buysN', { n: g.buy }))} ${g.buy ? fmtEur(g.buySum) : ''}${g.sell ? ` ${tk('depot.sales', { v: g.sell, amount: fmtEur(g.sellSum) })}` : ''}${g.div ? ` ${tk('depot.distributionsNotCounted', { v: g.div })}` : ''}${g.dup ? ` ${tk('depot.alreadyImported', { v: g.dup })}` : ''}</div>
          <select class="fin-imp-goal w-full rounded-lg border border-ink/15 px-2 py-1.5 text-sm bg-white mt-2" data-isin="${escapeHtml(g.isin)}">${goalOpts(g)}</select>
        </div>`).join('')}
    </div>` : ('<p class="text-sm text-ink/50 mt-4">' + escapeHtml(tk('depot.noTransactionsWithIsin')) + '</p>')}

    ${items.length ? `<details class="mt-3 rounded-xl border border-ink/10 px-3 py-2">
      <summary class="text-sm cursor-pointer select-none">${escapeHtml(tk('depot.checkIndividualTransactions', { v: items.length }))}</summary>
      <div class="mt-2 max-h-72 overflow-y-auto">${rowsHtml}</div>
      ${items.length > 600 ? ('<p class="text-[11px] text-ink/45 mt-1">' + escapeHtml(tk('depot.first600RowsAre')) + '</p>') : ''}
    </details>` : ''}
    <p class="text-[11px] text-ink/45 mt-3">${escapeHtml(tk('depot.afterImportSavingsTransactions'))}</p>`;
  body.classList.remove('hidden');
  body.querySelectorAll('.fin-imp-map').forEach(sel => sel.addEventListener('change', () => {
    imp.map[sel.dataset.field] = Number(sel.value);
    finImportBuild(); renderImportBody();
  }));
  const feeBox = body.querySelector('#finImpFeeAdd');
  if (feeBox) feeBox.addEventListener('change', () => { imp.feeAdd = feeBox.checked; finImportBuild(); renderImportBody(); });
  body.querySelectorAll('.fin-imp-goal').forEach(sel => sel.addEventListener('change', () => {
    imp.groups[sel.dataset.isin].target = sel.value;
    renderImportBody();
  }));
  body.querySelectorAll('.fin-imp-row').forEach(cb => cb.addEventListener('change', () => {
    if (cb.checked) imp.excluded.delete(cb.dataset.id); else imp.excluded.add(cb.dataset.id);
    finImportUpdateButton();
  }));
  finImportUpdateButton();
}
function finImportSelected() {
  if (!finImport || !finImport.items) return [];
  return finImport.items.filter(it => it.usable && !it.dup && !finImport.excluded.has(it.id)
    && finImport.groups[it.isin] && finImport.groups[it.isin].target !== 'skip');
}
function finImportUpdateButton() {
  const btn = document.getElementById('saveFinImportBtn');
  const n = finImportSelected().length;
  btn.disabled = !n;
  btn.textContent = n ? tk('depot.importTransactions2', { n }) : tk('depot.import');
}
function saveImportFromModal() {
  const sel = finImportSelected();
  if (!sel.length) return;
  const goalFor = {};
  let goals = finance.savingsGoals.slice();
  const newGoals = [];
  Object.values(finImport.groups).forEach(g => {
    if (g.target === 'skip') return;
    const rows = sel.filter(it => it.isin === g.isin);
    if (!rows.length) return;
    if (g.target === 'new' || !goals.some(x => x.id === g.target)) {
      const first = rows.reduce((m, it) => (it.date < m ? it.date : m), rows[0].date);
      const goal = {
        id: 'g' + newRecordId().slice(0, 12), depot: finDepot(finImportDepotId) ? finImportDepotId : finFallbackDepotId(),
        created: first, name: (g.name || g.isin).slice(0, 40), icon: '📈',
        color: FIN_GOAL_COLORS[(goals.length + newGoals.length) % FIN_GOAL_COLORS.length],
        target: null, targetDate: '', startBalance: 0, isin: g.isin, startShares: 0,
      };
      newGoals.push(goal);
      goalFor[g.isin] = goal.id;
    } else {
      goalFor[g.isin] = g.target;
    }
  });
  goals = goals.concat(newGoals);
  const trades = sel.filter(it => goalFor[it.isin]).map(it => ({
    id: it.id, goal: goalFor[it.isin], isin: it.isin, date: it.date, type: it.kind,
    amount: it.amount, shares: it.shares, price: it.price, fee: it.fee, source: String(finImport.fileName || '').slice(0, 60),
  }));
  const maxByGoal = {};
  trades.forEach(t => { if (!maxByGoal[t.goal] || t.date > maxByGoal[t.goal]) maxByGoal[t.goal] = t.date; });
  goals = goals.map(g => {
    const mx = maxByGoal[g.id];
    if (!mx) return g;
    const upd = { ...g, importedUntil: (g.importedUntil && g.importedUntil > mx) ? g.importedUntil : mx };
    if (!upd.isin) { const t = trades.find(x => x.goal === g.id); if (t) upd.isin = t.isin; }
    const firstTrade = trades.filter(x => x.goal === g.id).reduce((m, x) => (x.date < m ? x.date : m), mx);
    if (!upd.created || firstTrade < upd.created) upd.created = firstTrade;
    return upd;
  });
  const existing = new Set(finance.etfTrades.map(t => t.id));
  finance.savingsGoals = goals;
  finance.etfTrades = finance.etfTrades.concat(trades.filter(t => !existing.has(t.id))).slice(-5000);
  persistState();
  closeImportModal();
  renderFinance();
  loadEtfQuotes(true, [...new Set(trades.map(t => t.isin))]);
  finShowToast(tk('depot.transactionsImported', { v: trades.length, v2: newGoals.length ? ', ' + tk('depot.positionsCreatedN', { n: newGoals.length }) : '' }));
}
function removeGoalImports(goalId) {
  const g = finGoal(goalId);
  const n = finance.etfTrades.filter(t => t.goal === goalId).length;
  if (!g || !n) return;
  if (!confirm(tk('depot.removeImportedTransactionsAfterwards', { n, name: g.name }))) return;
  finance.etfTrades = finance.etfTrades.filter(t => t.goal !== goalId);
  finance.savingsGoals = finance.savingsGoals.map(x => {
    if (x.id !== goalId) return x;
    const { importedUntil, ...rest } = x;
    return rest;
  });
  persistState();
  closeGoalModal();
  renderFinance();
  finShowToast(tk('depot.importedTransactionsRemoved'));
}
// „Sparen“ booking without a (valid) assignment: find the savings goal via the name / the ISIN in the description
function finMatchGoalByText(text, depotId = null) {
  const raw = String(text || '').trim();
  if (!raw) return null;
  const goals = depotId ? finGoalsInDepot(depotId) : finance.savingsGoals;
  const isins = raw.toUpperCase().match(/[A-Z]{2}[A-Z0-9]{9}[0-9]/g) || [];
  for (const i of isins) { const g = goals.find(x => x.isin === i); if (g) return g; }
  // General words such as „Sparrate“ or „ETF“ do not count
  const STOP = new Set(['sparrate', 'sparplan', 'spar', 'rate', 'etf', 'etfs', 'monatlich', 'monatliche', 'einzahlung', 'kauf', 'ucits', 'acc', 'dist', 'thes', 'aussch', 'f\u00fcr', 'fuer', 'den', 'die', 'der', 'und', 'in', 'auf']);
  const clean = str => String(str || '').toLowerCase().replace(/[^a-z0-9\u00e4\u00f6\u00fc\u00df]+/g, ' ').split(' ').filter(w => w && !STOP.has(w));
  const tWords = clean(raw);
  if (!tWords.length) return null;
  const t = tWords.join(' ');
  let best = null, bestScore = 0;
  goals.forEach(g => {
    const nWords = clean(g.name);
    if (!nWords.length) return;
    const n = nWords.join(' ');
    let score = 0;
    if (n.length >= 3 && (t.includes(n) || (t.length >= 4 && n.includes(t)))) score = 100 + n.length;
    else {
      const shared = nWords.filter(w => w.length >= 3 && tWords.includes(w)).length;
      if (shared >= 2 || (shared === 1 && nWords.length === 1)) score = shared * 10;
    }
    if (score > bestScore) { best = g; bestScore = score; }
  });
  return best;
}
function finResolveSavingsLink(e) {
  const l = finLinkParse(e.link);
  if (l && l.type === 'position' && finGoal(l.id)) return e.link;
  if (l && l.type === 'depot' && finDepot(l.id)) return e.link; // deliberately assigned to the depot only
  const g = finMatchGoalByText(e.title) || finMatchGoalByText(e.note);
  return g ? 'position:' + g.id : (e.link || '');
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('financeimport');
