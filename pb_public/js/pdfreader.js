/* pinn. – js/pdfreader.js
   Part of the pinn. web app (pb_public/index.html). Loaded as a classic <script>, no build step:
   all top-level functions and variables share one global scope with the inline script in
   index.html and the other files in js/. Load order matters – see index.html.
   Loaded first of the files in js/, right before js/appstart.js and js/pinnwand.js (js/outlook.js
   stays last and starts the app with bootApp()).

   Contents (moved unchanged from index.html in 1.47.0, only the comments were translated):
   - Reading PDFs (pdf…) – lines of a PDF with font size, dates and amounts, invoice/receipt
     detection; pre-fills documents (docAutofillFromPdf) and expenses (expenseAutofillFromPdf)
   - Recipes from PDF (recipeFromPdfLines, importRecipeFromPdf) and with AI (Google Gemini, recipeAi…)
   - Recipes from photos with text recognition (Tesseract.js, recipeOcr…, importRecipeFromPhotos)
   index.html only calls these functions later (when the user acts or from bootApp), never while it
   is still loading – that is why this file may come after the inline script. */

/* ==========================================================
   Reading PDFs: invoices/receipts and recipes
   ----------------------------------------------------------
   Uses the same pdf.js reader as the depot import (self-hosted under
   pb_public/vendor/pdfjs/, only loaded with the first PDF). Everything runs on the device -
   the PDF does not leave it.
   - Documents: when a PDF is added to a document, empty fields are pre-filled:
     title, category, date, issuer/shop, purchase date, price, manufacturer warranty,
     "valid until" and the invoice number as a note.
   - Finances: a PDF receipt on a new expense fills in amount, description, date and shop.
   - Recipes: "Read PDF" in the recipe popup recognises title, ingredients, preparation, servings
     and times.
   Scanned PDFs without a text layer cannot be read this way (no text recognition).
   ========================================================== */
const PDF_MONTHS = { january: 1, jan: 1, february: 2, feb: 2, march: 3, mar: 3, april: 4, apr: 4, may: 5, june: 6, jun: 6, july: 7, jul: 7, august: 8, aug: 8, september: 9, sep: 9, sept: 9, october: 10, oct: 10, november: 11, nov: 11, december: 12, dec: 12 };

// Lines of a PDF with font size: [{ text, size, page }]
async function pinnPdfLines(file, maxPages = 6) {
  const lib = await finLoadPdfJs();
  const buf = await file.arrayBuffer();
  const doc = await lib.getDocument({ data: new Uint8Array(buf), isEvalSupported: false }).promise;
  const lines = [];
  const pages = Math.min(doc.numPages, maxPages);
  for (let p = 1; p <= pages; p++) {
    const page = await doc.getPage(p);
    const tc = await page.getTextContent();
    const rows = [];
    tc.items.forEach(it => {
      const str = String(it.str || '').replace(/\s+/g, ' ').trim();
      if (!str || !it.transform) return;
      const x = it.transform[4], y = it.transform[5];
      const size = Math.abs(it.transform[3]) || Math.abs(it.height) || 0;
      let row = rows.find(r => Math.abs(r.y - y) < Math.max(2.5, Math.min(r.size, size || r.size) * 0.45));
      if (!row) { row = { y, size, parts: [] }; rows.push(row); }
      row.size = Math.max(row.size, size);
      row.parts.push({ x, str });
    });
    rows.sort((a, b) => b.y - a.y);
    rows.forEach(r => {
      const text = r.parts.sort((a, b) => a.x - b.x).map(q => q.str).join(' ').replace(/\s+/g, ' ').trim();
      if (text) lines.push({ text, size: Math.round(r.size * 10) / 10, page: p, x0: Math.round(Math.min(...r.parts.map(q => q.x))) });
    });
  }
  try { doc.destroy(); } catch (e) { /* ignore */ }
  return lines;
}
function pinnPdfErrorText(err) {
  if (err && err.code === 'nopdfjs') return tk('pdf.err.noPdfJs');
  if (err && /password/i.test(String(err.name || '') + String(err.message || ''))) return tk('pdf.err.password');
  return tk('pdf.err.unreadable');
}
function pinnIsPdfFile(f) { return !!f && (/pdf/i.test(f.type || '') || /\.pdf$/i.test(f.name || '')); }

/* ---------- Small helpers: dates & amounts ---------- */
function pdfIsoOk(y, m, d) {
  if (!(m >= 1 && m <= 12 && d >= 1 && d <= 31 && y >= 1950 && y <= 2100)) return '';
  const t = new Date(Date.UTC(y, m - 1, d));
  if (t.getUTCMonth() !== m - 1) return '';
  return y + '-' + pad2(m) + '-' + pad2(d);
}
function pdfDatesIn(text) {
  const out = [];
  const s = String(text || '');
  let m;
  const reNum = /(^|[^\d])(\d{1,2})\.\s?(\d{1,2})\.\s?(\d{4}|\d{2})(?!\d)/g;
  while ((m = reNum.exec(s))) {
    let y = Number(m[4]);
    if (m[4].length === 2) y += y > 60 ? 1900 : 2000;
    const iso = pdfIsoOk(y, Number(m[3]), Number(m[2]));
    if (iso) out.push({ iso, at: m.index });
  }
  const reIso = /(^|[^\d])((?:19|20)\d{2})[-/.](\d{1,2})[-/.](\d{1,2})(?!\d)/g;
  const reCnDate = /(^|[^\d])((?:19|20)\d{2})\s*年\s*(\d{1,2})\s*月\s*(\d{1,2})\s*日?/g;
  while ((m = reCnDate.exec(s))) {
    const iso = pdfIsoOk(Number(m[2]), Number(m[3]), Number(m[4]));
    if (iso) out.push({ iso, at: m.index });
  }
  while ((m = reIso.exec(s))) {
    const iso = pdfIsoOk(Number(m[2]), Number(m[3]), Number(m[4]));
    if (iso) out.push({ iso, at: m.index });
  }
  const reTxt = /(^|[^\d])(\d{1,2})\.?\s+(january|jan|february|feb|march|mar|april|apr|may|june|jun|july|jul|august|aug|september|sept|sep|october|oct|november|nov|december|dec)\.?\s+(\d{4})(?!\d)/gi;
  while ((m = reTxt.exec(s))) {
    const iso = pdfIsoOk(Number(m[4]), PDF_MONTHS[m[3].toLowerCase()] || 0, Number(m[2]));
    if (iso) out.push({ iso, at: m.index });
  }
  return out.sort((a, b) => a.at - b.at).map(x => x.iso);
}
function pdfAmountValue(raw) {
  let s = String(raw || '').replace(/[\s\u00a0\u3000€$£¥￥元]/g, '');
  s = s.replace(/^(CNY|RMB|EUR|USD)/i, '').replace(/(CNY|RMB|EUR|USD)$/i, '').replace(/\u2212/g, '-');
  const lc = s.lastIndexOf(','), ld = s.lastIndexOf('.');
  if (lc >= 0 && ld >= 0) {
    s = lc > ld ? s.replace(/\./g, '').replace(',', '.') : s.replace(/,/g, '');
  } else if (lc >= 0) {
    s = /^[+-]?\d{1,3}(,\d{3})+$/.test(s) ? s.replace(/,/g, '') : s.replace(',', '.');
  }
  const n = Number(s);
  if (!Number.isFinite(n) || Math.abs(n) >= 1e10) return NaN;
  return Math.round(n * 100) / 100;
}
// Amounts in a line (German "1.234,56 €", Chinese "¥1,234.56" / "128.50元" / "12,50元", English "1,234.56" etc.).
// Claims non-overlapping character spans in priority order so a number is never read twice or split apart.
function pdfAmountsIn(text) {
  const claims = [];
  const s = String(text || '');
  const NUM = '[+-]?\\d{1,3}(?:[.,]\\d{3})+[.,]\\d{1,2}|[+-]?\\d{1,3}(?:\\.\\d{3})+,\\d{1,2}|[+-]?\\d+\\.\\d{1,2}|[+-]?\\d+,\\d{1,2}|[+-]?\\d+';
  const claim = (start, end, raw) => {
    for (let i = 0; i < claims.length; i++) {
      if (start < claims[i].end && end > claims[i].start) return;
    }
    const v = pdfAmountValue(raw);
    if (Number.isFinite(v)) claims.push({ start, end, v });
  };
  const rePre = new RegExp('(?:¥|￥|€|\\$|£|CNY|RMB|EUR|USD|人民币)\\s*(' + NUM + ')(?!\\d)(?![.,]\\d)', 'gi');
  let m;
  while ((m = rePre.exec(s))) claim(m.index, m.index + m[0].length, m[1]);
  const rePost = new RegExp('(' + NUM + ')\\s*(?:¥|￥|€|元|人民币|CNY|RMB|EUR)(?![A-Za-z])', 'gi');
  while ((m = rePost.exec(s))) claim(m.index, m.index + m[0].length, m[1]);
  const reDe = /(^|[^\d.,])(-?\d{1,3}(?:\.\d{3})+,\d{2}|-?\d+,\d{1,2})(?![\d,])(?!\s*%)/g;
  while ((m = reDe.exec(s))) claim(m.index + m[1].length, m.index + m[0].length, m[2]);
  const reEnBare = /(^|[^\d.,])(-?\d{1,3}(?:,\d{3})+\.\d{2}|-?\d+\.\d{2})(?![\d,])(?![.,]\d)(?!\s*%)/g;
  while ((m = reEnBare.exec(s))) claim(m.index + m[1].length, m.index + m[0].length, m[2]);
  return claims.sort((a, b) => a.start - b.start).map(c => c.v);
}
function pdfCleanName(s) {
  return String(s || '')
    .split(/\s[·|•]\s|\s{2,}|,\s*(?=\S*\d)|\s-\s(?=.*\d{4,5})/)[0]
    .replace(/\b(invoice|receipt|delivery note|page \d+.*)$/i, '')
    .replace(/[\s,;:·|-]+$/, '')
    .trim()
    .slice(0, 60);
}

/* ---------- Invoices & receipts ---------- */
const PDF_KNOWN_SHOPS = [
  ['amazon', 'Amazon'], ['media ?markt', 'MediaMarkt'], ['saturn', 'Saturn'], ['otto(?:\\.de)?\\b(?! ?gmbh & co)', 'Otto'], ['ikea', 'IKEA'],
  ['lidl', 'Lidl'], ['aldi', 'Aldi'], ['rewe', 'REWE'], ['edeka', 'Edeka'], ['kaufland', 'Kaufland'], ['netto', 'Netto'], ['penny', 'Penny'],
  ['rossmann', 'Rossmann'], ['dm-drogerie', 'dm'], ['obi', 'OBI'], ['bauhaus', 'Bauhaus'], ['hornbach', 'Hornbach'], ['toom', 'toom'],
  ['apple', 'Apple'], ['zalando', 'Zalando'], ['cyberport', 'Cyberport'], ['notebooksbilliger', 'notebooksbilliger.de'], ['alternate', 'Alternate'],
  ['conrad', 'Conrad'], ['thomann', 'Thomann'], ['tchibo', 'Tchibo'], ['decathlon', 'Decathlon'], ['euronics', 'Euronics'], ['expert', 'expert'],
  ['galeria', 'Galeria'], ['xxxlutz', 'XXXLutz'], ['poco', 'POCO'], ['h&m', 'H&M'], ['douglas', 'Douglas'], ['fressnapf', 'Fressnapf'],
  ['ebay', 'eBay'], ['check24', 'Check24'], ['telekom', 'Telekom'], ['vodafone', 'Vodafone'], ['1&1', '1&1'], ['bosch', 'Bosch'],
  // Common merchants and service providers in China
  ['山姆', '山姆会员店'], ['盒马', '盒马'], ['永辉', '永辉超市'], ['沃尔玛', '沃尔玛'], ['大润发', '大润发'], ['华润万家', '华润万家'],
  ['京东', '京东'], ['天猫', '天猫'], ['淘宝', '淘宝'], ['拼多多', '拼多多'], ['苏宁易购', '苏宁易购'],
  ['美团', '美团'], ['饿了么', '饿了么'], ['肯德基', '肯德基'], ['麦当劳', '麦当劳'], ['星巴克', '星巴克'], ['瑞幸', '瑞幸咖啡'],
  ['中国移动', '中国移动'], ['中国联通', '中国联通'], ['中国电信', '中国电信'], ['国家电网', '国家电网'],
];
const PDF_DOC_TYPES = [
  ['order confirmation', 'Order confirmation'], ['bestellbest', 'Order confirmation'], ['insurance policy', 'Insurance policy'],
  ['tax assessment', 'Tax assessment'], ['salary statement', 'Salary statement'], ['payslip', 'Salary statement'], ['payroll', 'Salary statement'],
  ['warranty certificate', 'Warranty certificate'], ['warranty card', 'Warranty certificate'], ['receipt', 'Receipt'], ['cash receipt', 'Receipt'],
  ['doctor letter', 'Doctor letter'], ['findings report', 'Findings'], ['medical report', 'Findings'], ['official notice', 'Notice'], ['bank statement', 'Bank statement'],
  ['report card', 'Report card'], ['delivery note', 'Delivery note'], ['credit note', 'Credit note'], ['reminder', 'Reminder'], ['receipt slip', 'Receipt'],
  ['invoice', 'Invoice'], ['offer', 'Offer'], ['policy', 'Policy'], ['contract', 'Contract'],
  // Chinese document types (returned in Chinese so generated document titles read naturally)
  ['增值税发票', '发票'], ['电子发票', '发票'], ['普通发票', '发票'], ['专用发票', '发票'], ['发票', '发票'],
  ['购物小票', '收据'], ['小票', '收据'], ['收据', '收据'], ['订单确认', '订单确认'], ['订单详情', '订单确认'],
  ['电子账单', '账单'], ['银行流水', '账单'], ['对账单', '账单'], ['账单', '账单'], ['保单', '保单'], ['保险合同', '保险合同'],
  ['保修卡', '保修卡'], ['质保卡', '保修卡'], ['体检报告', '体检报告'], ['检验报告', '报告'], ['诊断证明', '证明'], ['处方', '处方'],
  ['劳动合同', '合同'], ['租房合同', '租赁合同'], ['租赁合同', '租赁合同'], ['合同', '合同'], ['成绩单', '成绩单'],
  ['工资条', '工资单'], ['薪资单', '工资单'], ['报价单', '报价单'], ['送货单', '送货单'], ['催款通知', '催款通知'],
];
// Category detection for the default document categories: [category, pattern, weight]
const PDF_CATEGORY_HINTS = [
  ['health', /\b(doctor|physician|practice|patient|diagnosis|findings|clinic|hospital|therapy|laboratory|vaccination|dentist|orthodontic|physiotherapy|pharmacy|health insurance|sick leave)/g, 2],
  ['purchases', /\b(invoice|receipt|purchase|item|order|delivery note|warranty|guarantee|vat|sales tax|shipping cost|shopping cart|serial number)/g, 1],
  ['insurance', /\b(insurance|policy|policyholder|premium invoice|claim report|claim number)/g, 2],
  ['taxes', /\b(tax office|tax assessment|income tax|tax-?id|tax number|citizens bureau|district office|authority|notice of assessment)/g, 2],
  ['housing', /\b(rent|rental agreement|landlord|utility costs|operating costs|utility provider|heating costs|advance payment|meter reading|electricity|natural gas|property tax|apartment)/g, 1.5],
  ['work', /\b(salary statement|payslip|payroll|employer|employment contract|gross salary|net salary|income tax)/g, 2],
  ['bank', /\b(bank statement|deposit statement|credit agreement|loan|account balance|credit card statement)/g, 1.5],
  ['school', /\b(report card|school|school year|form teacher|kindergarten|daycare|parent letter|semester|promotion)/g, 2],
  ['vehicles', /\b(vehicle|licence plate|number plate|roadworthiness test|inspection|workshop|chassis|vin)/g, 1.5],
  ['pets', /\b(vet|veterinary|animal clinic|dog|cat|pet|pet passport|chip number)/g, 2],
  ['ids', /\b(id card|passport|birth certificate|marriage certificate|certificate|driving licence|residence permit)/g, 2],
  ['manuals', /\b(user manual|operating instructions|assembly instructions|safety instructions)/g, 2.5],
  // Chinese category hints (no word boundary around CJK characters)
  ['health', /医院|门诊|急诊|诊所|药店|药房|体检|诊断|处方|挂号|口腔|牙科|病历|疫苗/g, 2],
  ['purchases', /发票|收据|小票|购物|商品名称|订单编号|送货单|保修|质保|价税合计/g, 1],
  ['insurance', /保险费|保费|保单|投保人|理赔|交强险|商业险/g, 2],
  ['taxes', /税务局|纳税|个人所得税|完税证明|印花税|缴税|社保费/g, 2],
  ['housing', /房租|租金|物业|物业费|水费|电费|燃气|供暖|暖气|房东|水电费/g, 1.5],
  ['work', /工资|薪资|薪酬|工资条|年终奖|劳动合同|社保公积金/g, 2],
  ['bank', /银行|信用卡|贷款|流水|对账单|借记卡|还款/g, 1.5],
  ['school', /学校|学费|幼儿园|成绩单|班主任|开学|培训费/g, 2],
  ['vehicles', /车牌|车辆年检|年检|4S店|汽车保养|维修费|加油站|行驶证|驾驶证/g, 1.5],
  ['pets', /宠物医院|宠物|兽医|猫砂|猫粮|狗粮|犬粮/g, 2],
  ['ids', /身份证|护照|结婚证|出生医学证明|户口本|居住证/g, 2],
  ['manuals', /使用说明书|产品说明书|安装指南|操作手册|安全须知/g, 2.5],
];
function pdfFindIssuer(lines) {
  const head = lines.slice(0, 40).map(l => l.text);
  const all = lines.map(l => l.text).join('\n').toLowerCase();
  // Known shops (the most frequent mention wins)
  let best = null;
  PDF_KNOWN_SHOPS.forEach(([pat, name]) => {
    const re = new RegExp('(^|[^a-z0-9])' + pat + '($|[^a-z])', 'g');
    const n = (all.match(re) || []).length;
    if (n && (!best || n > best.n)) best = { n, name };
  });
  if (best) return best.name;
  // Company, practice, authority in the header of the invoice
  const company = head.find(t => /\b(GmbH|AG|KG|UG|SE|OHG|Inc\.?|Ltd\.?|LLC|B\.V\.|S\.A\.)($|\s|,)/.test(t) && !/(register court|commercial register|vat-?id|managing director|registered office)/i.test(t));
  if (company) return pdfCleanName(company);
  const companyCn = head.find(x => /[\u4e00-\u9fff]{2,26}(?:有限责任公司|股份有限公司|有限公司)/.test(x) && x.length <= 40 && !/(发票|收据|账单|日期|合计|纳税人识别号)/.test(x));
  if (companyCn) return pdfCleanName(companyCn.replace(/^(?:名称|销售方|单位名称|开票方)\s*[:：]\s*/, ''));
  const inst = head.find(t => /^(practice|dr\.|pharmacy|clinic|hospital|utility|tax office|city |municipality|vet|veterinary|dentist)/i.test(t)) || head.find(t => /[\u4e00-\u9fff]{2,22}(?:医院|卫生院|诊所|大药房|药房|药店|供电公司|水务集团|燃气公司|税务局|物业|幼儿园|学校)/.test(t) && t.length <= 30);
  if (inst) return pdfCleanName(inst);
  return '';
}
function pdfFindDate(lines) {
  const texts = lines.map(l => l.text);
  const today = finTodayIso();
  const ok = iso => iso && iso <= vtAddDays(today, 1) && iso >= '1990-01-01';
  const labels = [/(开票日期|开票时间|交易日期|消费日期|发票日期|出票日期)\s*[:：]?/, /(invoice date|billing date|receipt date)/i, /(purchase date|delivery date|service date|order date|issue date|issued on|date of issue)/i, /\bdate\b/i, /(?:开票|交易|消费)?日期\s*[:：]/];
  for (const re of labels) {
    for (let i = 0; i < texts.length; i++) {
      if (!re.test(texts[i]) || /(birth|due date|payable by|valid until|到期|有效期至|截止|还款日期)/i.test(texts[i])) continue;
      const d = [...pdfDatesIn(texts[i]), ...(texts[i + 1] ? pdfDatesIn(texts[i + 1]) : [])].find(ok);
      if (d) return d;
    }
  }
  for (const t of texts.slice(0, 50)) {
    if (/(birth|due date|payable by|valid until|since|到期|有效期至|截止|还款日期)/i.test(t)) continue;
    const d = pdfDatesIn(t).find(ok);
    if (d) return d;
  }
  return '';
}
function pdfFindTotal(lines) {
  const texts = lines.map(l => l.text);
  const strong = /(grand total|invoice total|final total|amount payable|total payable|payment amount|total amount|gross amount|total gross|total price|invoice sum|end total|total)|价税合计|应付金额|实付金额|合计金额|应收金额|合计|总计|实付|应付/i;
  const weak = /\b(sum|total|amount|cash|card payment)\b|消费金额|收款金额|总金额|总额|金额/i;
  const bad = /(subtotal|net amount|vat|sales tax|tax|discount|shipping|down payment|already paid|tendered|change|deposit)|不含税|未税|税额|增值税额|小计|优惠|折扣|立减|押金|定金|找零/i;
  const pick = (re, avoidBad) => {
    let found = [];
    texts.forEach((t, i) => {
      if (!re.test(t) || (avoidBad && bad.test(t))) return;
      let a = pdfAmountsIn(t);
      if (!a.length && texts[i + 1]) a = pdfAmountsIn(texts[i + 1]);
      found = found.concat(a.filter(v => v > 0));
    });
    return found.length ? Math.max(...found) : 0;
  };
  const v = pick(strong, false) || pick(weak, true);
  if (v) return Math.round(v * 100) / 100;
  const euro = texts.filter(t => /€|EUR|¥|￥|元|CNY/i.test(t)).flatMap(pdfAmountsIn).filter(x => x > 0);
  return euro.length ? Math.max(...euro) : 0;
}
function pdfFindProduct(lines) {
  const texts = lines.map(l => l.text);
  const hi = texts.findIndex(t => (/\b(item|description|product|position|service)\b/i.test(t) && /(qty|quantity|price|amount|each|unit|€|eur|sum|total)/i.test(t)) || (/(商品|项目名称|货物名称|品名)/.test(t) && /(数量|单价|金额|规格)/.test(t) && t.length < 60));
  if (hi < 0) return '';
  for (const raw of texts.slice(hi + 1, hi + 6)) {
    if (/(sum|total|shipping|vat|tax|subtotal|discount|page)/i.test(raw) || /(合计|小计|价税|税额|总计|优惠|页码)/.test(raw)) break;
    const t = raw
      .replace(/-?\d{1,3}(?:\.\d{3})*,\d{2}\s*(€|eur)?/gi, ' ')
      .replace(/\b\d+(?:[.,]\d+)?\s*(x|pcs?\.?|pieces?|st\.)(?=\s|$)/gi, ' ')
      .replace(/(^|\s)(pos\.?\s*)?\d{1,3}(?=\s)/gi, ' ')
      .replace(/\b[A-Z0-9-]*\d[A-Z0-9-]{4,}\b/g, ' ')
      .replace(/(?:[¥￥]\s*)?\d{1,3}(?:,\d{3})*\.\d{2}\s*(?:元)?/g, ' ')
      .replace(/[€¥￥|]/g, ' ').replace(/元(?=$|\s)/g, ' ')
      .replace(/\s+/g, ' ')
      .trim();
    if (t.length >= 2 && (/[a-z]{3}/i.test(t) || /[\u4e00-\u9fff]{2}/.test(t))) return t.slice(0, 70);
  }
  return '';
}
function pdfParseInvoice(lines) {
  const texts = lines.map(l => l.text);
  const all = texts.join('\n');
  const lower = all.toLowerCase();
  const r = { issuer: '', date: '', total: 0, invoiceNo: '', type: '', category: '', guaranteeYears: 0, guaranteeDate: '', validUntil: '', product: '' };
  // Type of document (earliest mention in the header)
  let typeAt = Infinity;
  const head = texts.slice(0, 30).join('\n').toLowerCase();
  PDF_DOC_TYPES.forEach(([pat, name]) => {
    const m = new RegExp('(^|[^a-z])' + pat, 'i').exec(head);
    if (m && m.index < typeAt) { typeAt = m.index; r.type = name; }
  });
  // Category
  let bestScore = 0;
  PDF_CATEGORY_HINTS.forEach(([cat, re, w]) => {
    const n = (lower.match(re) || []).length;
    const score = Math.min(n, 6) * w;
    if (score > bestScore) { bestScore = score; r.category = cat; }
  });
  if (bestScore < 2) r.category = '';
  r.issuer = pdfFindIssuer(lines);
  r.date = pdfFindDate(lines);
  r.total = pdfFindTotal(lines);
  const no = /(?:invoice\s*(?:no|number)|receipt\s*(?:no|number)|order\s*(?:no|number))\.?\s*:?\s*#?\s*([A-Z0-9][A-Z0-9\-\/.]{2,30})/i.exec(all);
  if (no && /\d/.test(no[1])) r.invoiceNo = no[1].replace(/[.\-/]+$/, '');
  if (!r.invoiceNo) { const cnNo = /(?:发票号码|发票编号|收据编号|单据编号)\s*[:：]?\s*([0-9A-Z]{6,30})/i.exec(all); if (cnNo && /\d/.test(cnNo[1])) r.invoiceNo = cnNo[1]; }
  const g = /(\d{1,2})\s*(?:years?|yrs?\.?)\s*(?:manufacturer-?)?warranty/i.exec(all) || /warranty(?: period| duration)?\s*:?\s*(\d{1,2})\s*year/i.exec(all);
  if (g) { const y = Number(g[1]); if (y >= 1 && y <= 10) r.guaranteeYears = y; }
  if (!r.guaranteeYears) { const gn = /(?:保修|质保)(?:期)?\s*[:：]?\s*(\d{1,2})\s*年|(\d{1,2})\s*年(?:免费)?(?:保修|质保)/.exec(all); if (gn) { const y = Number(gn[1] || gn[2]); if (y >= 1 && y <= 10) r.guaranteeYears = y; } }
  const gd = /garantie\s*bis\s*:?\s*([0-9.\-]+\s*\w*\s*\d{0,4})/i.exec(all);
  if (gd) r.guaranteeDate = pdfDatesIn(gd[1])[0] || '';
  const vu = /(valid\s*until|expiry date|expires on|validity until|next (?:roadworthiness|inspection) test)\s*:?\s*([^\n]{0,30})/i.exec(all) || /(有效期至|保修期至|保修至|质保至)\s*[:：]?\s*([^\n]{0,30})/.exec(all);
  if (vu) r.validUntil = pdfDatesIn(vu[2])[0] || '';
  r.product = pdfFindProduct(lines);
  return r;
}

/* ---------- Documents: pre-fill the popup ---------- */
async function docAutofillFromPdf(file) {
  const info = document.getElementById('docPdfInfo');
  const show = (text, warn) => { info.textContent = text; info.classList.toggle('warn', !!warn); info.classList.remove('hidden'); };
  show(tk('pdf.reading'));
  let lines = [];
  try { lines = await pinnPdfLines(file, 4); }
  catch (err) { if (docDraft) show(pinnPdfErrorText(err), true); return; }
  if (!docDraft) return;
  if (lines.filter(l => (/[\u4e00-\u9fff]{3}|[a-z]{3}/i.test(l.text))).length < 3) { show(tk('pdf.noText'), true); return; }
  const r = pdfParseInvoice(lines);
  const filled = [];
  const set = (id, val) => { const el = document.getElementById(id); if (el && !el.value.trim() && val) { el.value = val; return true; } return false; };
  // Category only for new documents and only as long as none has been chosen manually
  // Recognise the vehicle by licence plate or VIN
  const fzHit = (!isCurrentUserGuest() && finance) ? paCall('vehicles.matchInText', lines.map(l => l.text).join('\n')) : null; // add-on "vehicles"
  if (fzHit && !docDraft.vehTouched && !docDraft.vehicles.includes(fzHit.id)) {
    docDraft.vehicles = [fzHit.id];
    if (docDraft.isNew && !docDraft.catTouched && !r.category) r.category = 'vehicles';
    filled.push(tk('pdf.field.vehicle', { name: docVehName(fzHit) }));
  }
  if (docDraft.isNew && !docDraft.catTouched && r.category && docCategories().some(c => c.id === r.category) && docDraft.catId !== r.category) {
    docDraft.catId = r.category;
    renderDocCategoryPicker();
    filled.push(tk('pdf.field.category'));
  }
  docSuggestVehicle();
  renderDocVehiclePicker();
  const cat = docCategory(docDraft.catId);
  const buy = cat.fields === 'purchase' || docDraft.buyFields;
  if (buy) document.getElementById('docBuyBlock').open = true;
  if (cat.fields === 'expiry' && !docDraft.buyFields) document.getElementById('docExpiryBlock').open = true;
  // Title
  const titleEl = document.getElementById('docTitleInput');
  if (docDraft.vehicleDocType) {
    // Uploaded on a vehicle: keep the vehicle title, append shop/garage or item
    const add = (['invoice', 'receipt'].includes(docDraft.vehicleDocType) && r.product) ? r.product : r.issuer;
    if (add && docDraft.fzTitle && titleEl.value === docDraft.fzTitle) { titleEl.value = (docDraft.fzTitle + ' · ' + add).slice(0, 200); filled.push(tk('pdf.field.title')); }
  } else {
    let title = '';
    if (cat.fields === 'purchase' && r.product) title = r.product;
    else if (r.type && r.issuer) title = `${r.type} ${r.issuer}`;
    else title = r.type || r.issuer || '';
    if (title && (!titleEl.value.trim() || titleEl.value === docDraft.autoTitle)) { titleEl.value = title.slice(0, 200); docDraft.autoTitle = ''; filled.push(tk('pdf.field.title')); }
  }
  if (r.date && !docDraft.dateTouched) {
    document.getElementById('docDateInput').value = r.date;
    filled.push(tk('pdf.field.date'));
  }
  if (set('docIssuerInput', r.issuer)) filled.push(DOC_ISSUER_HINTS[cat.id] ? DOC_ISSUER_HINTS[cat.id][0] : tk('pdf.field.issuer'));
  if (buy) {
    const buyEl = document.getElementById('docBuyDateInput');
    if (r.date && (!buyEl.value || (docDraft.autoBuy && buyEl.value === docDraft.autoBuy)) && buyEl.value !== r.date) {
      buyEl.value = r.date;
      docDraft.autoBuy = '';
      onDocBuyDateChanged();
      filled.push(tk('pdf.field.purchaseDate'), tk('pdf.field.warranty'));
    }
    if (r.total > 0 && set('docPriceInput', euroInputValue(r.total))) filled.push(tk('pdf.field.price', { amount: fmtEur(r.total) }));
    const gSel = document.getElementById('docGuaranteeSelect');
    if (!gSel.value) {
      if (r.guaranteeDate) { gSel.value = 'x'; document.getElementById('docGuaranteeDateInput').value = r.guaranteeDate; filled.push(tk('pdf.field.guarantee')); }
      else if (r.guaranteeYears && [1, 2, 3, 5, 10].includes(r.guaranteeYears)) { gSel.value = String(r.guaranteeYears); filled.push(tk('pdf.field.guarantee')); }
    }
  }
  const expEl = document.getElementById('docExpiryInput');
  if (r.validUntil && (!expEl.value || (docDraft.autoExpiry && expEl.value === docDraft.autoExpiry)) && expEl.value !== r.validUntil) {
    expEl.value = r.validUntil;
    docDraft.autoExpiry = '';
    document.getElementById('docExpiryBlock').open = true;
    filled.push(tk('pdf.field.validUntil'));
  }
  if (r.invoiceNo) {
    const noLine = /(bestell|auftrag|订单)/i.test(r.type) ? tk('pdf.orderNo', { no: r.invoiceNo }) : tk('pdf.invoiceNo', { no: r.invoiceNo });
    const noteEl = document.getElementById('docNoteInput');
    if (!noteEl.value.trim()) { noteEl.value = noLine; filled.push(tk('pdf.field.invoiceNo')); }
    else if (docDraft.vehicleDocType && !noteEl.value.includes(r.invoiceNo)) { noteEl.value = (noLine + '\n' + noteEl.value).slice(0, 4000); filled.push(tk('pdf.field.invoiceNo')); }
  }
  updateDocEditUi();
  if (filled.length) show(tk('pdf.takenFromPdf', { fields: filled.join(', ') }));
  else show(tk('pdf.nothingInPdf'), true);
}

/* ---------- Finances: pre-fill a new expense from a PDF receipt ---------- */
async function expenseAutofillFromPdf(file) {
  const amountEl = document.getElementById('expenseAmountInput');
  if (!amountEl || amountEl.value.trim()) return; // only for new, still empty expenses
  finShowToast(tk('pdf.readingReceipt'));
  let lines = [];
  try { lines = await pinnPdfLines(file, 3); }
  catch (err) { finShowToast(pinnPdfErrorText(err), true); return; }
  const modal = document.getElementById('expenseModal');
  if (!modal || modal.classList.contains('hidden') || amountEl.value.trim()) return;
  if (lines.filter(l => (/[\u4e00-\u9fff]{3}|[a-z]{3}/i.test(l.text))).length < 3) { finShowToast(tk('pdf.noTextReceipt'), true); return; }
  const r = pdfParseInvoice(lines);
  const filled = [];
  if (r.total > 0) {
    amountEl.value = euroInputValue(r.total);
    amountEl.dispatchEvent(new Event('input', { bubbles: true }));
    filled.push(fmtEur(r.total));
  }
  const titleEl = document.getElementById('expenseTitleInput');
  const title = r.product || (r.issuer ? (r.type && !['Invoice', 'Receipt', '发票', '收据'].includes(r.type) ? r.type + ' ' : '') + r.issuer : '');
  if (title && !titleEl.value.trim()) { titleEl.value = title.slice(0, 200); filled.push(tk('pdf.field.description')); }
  if (r.date) { document.getElementById('expenseDateInput').value = r.date; filled.push(tk('pdf.field.date')); }
  const storeEl = document.getElementById('expenseStoreInput');
  if (r.issuer && storeEl && !storeEl.value.trim()) { storeEl.value = r.issuer; filled.push(tk('pdf.field.store')); }
  const noteEl = document.getElementById('expenseNoteInput');
  if (r.invoiceNo && noteEl && !noteEl.value.trim()) noteEl.value = tk('pdf.invoiceNo', { no: r.invoiceNo });
  finShowToast(filled.length ? tk('pdf.takenFromReceipt', { fields: filled.join(', ') }) : tk('pdf.nothingInReceipt'), !filled.length);
}

/* ---------- Recipes ---------- */
const RECIPE_PDF_TIME = /(\d+(?:[.,]\d+)?)\s*(?:(?:min(?:\.|utes?)?|hours?|hrs?\.?|h)\b|分钟|小时|分)/i;
function recipePdfMinutes(text) {
  const s = String(text || '');
  const m = RECIPE_PDF_TIME.exec(s);
  if (!m) return 0;
  const v = parseFloat(m[1].replace(',', '.')) || 0;
  return Math.round(/^(h|hr|小时)/i.test(m[2]) ? v * 60 : v);
}
function recipeFromPdfLines(rawLines) {
  const noise = /(https?:\/\/|www\.|©|copyright|all rights|^page\s+\d+|^\d+\s*(\/|of)\s*\d+$|^\d+$|print recipe|^print$|^share$|rate now|comments?\b|^\s*$)/i;
  const lines = rawLines.filter(l => !noise.test(l.text) && !/^\d{1,2}\.\d{1,2}\.\d{2,4}(,?\s*\d{1,2}:\d{2})?$/.test(l.text));
  if (!lines.length) return null;
  const ingHead = t => (/^ingredients\b/i.test(t) && t.length < 50 && !RECIPE_PDF_TIME.test(t)) || (/^(食材|配料|原料|用料|食材清单|所需食材)\s*[:：]?\s*$/.test(t) || /^(食材|配料|原料|用料)\s*[:：]/.test(t));
  const stepHead = t => (/^(preparation|instructions|method|steps|directions)\b\s*:?/i.test(t) && t.length < 50 && !RECIPE_PDF_TIME.test(t)) || (/^(做法|步骤|烹饪步骤|制作过程|制作方法|制作步骤|操作步骤)\s*[:：]?\s*$/.test(t));
  const metaLine = t => /^(份量|分量|几人份|准备时间|预备时间|烹饪时间|制作时间|总时间|难度|热量|卡路里)\s*[:：]?/.test(t) || /^(servings|serves|difficulty|calories|kcal|nutrition|per serving|energy|protein|fat|carbohydrates|total time|work time|prep time|preparation time|cooking time|baking time|cook time|rest time|waiting time)\b/i.test(t)
    || (/((prep time|cooking time|baking time|total time|rest time|cook time)|准备时间|烹饪时间|制作时间|总时间)/i.test(t) && RECIPE_PDF_TIME.test(t) && t.length < 90);
  // Title: largest font high up on page 1
  const top = lines.filter(l => l.page === 1).slice(0, 12).filter(l => (/[a-z]{3}/i.test(l.text) || /[\u4e00-\u9fff]{2}/.test(l.text)) && !ingHead(l.text) && !stepHead(l.text) && !metaLine(l.text));
  let titleLine = top[0] || lines[0];
  top.forEach(l => { if (l.size > titleLine.size + 0.5) titleLine = l; });
  const title = titleLine.text.replace(/\s*[-–|]\s*(recipe|chefkoch).*$/i, '').slice(0, 120);
  const all = lines.map(l => l.text);
  const allText = all.join('\n');

  // Servings & times
  let servings = 0;
  const sv = /(?:serves|makes|enough for|ingredients for)\s*(\d{1,2})\s*(?:people|persons|servings|pieces)/i.exec(allText)
    || /(\d{1,2})\s*(?:servings|serving|people|persons)\b/i.exec(allText)
    || /(?:servings|serves|yield)\s*:?\s*(\d{1,2})\b/i.exec(allText)
    || /(\d{1,2})(?:\s*[-~至]\s*\d{1,2})?\s*人份/.exec(allText)
    || /(?:份量|分量)\s*[:：]?\s*(\d{1,2})/.exec(allText);
  if (sv) servings = Math.max(1, Math.min(40, Number(sv[1]) || 0));
  let prep = 0, cook = 0;
  all.forEach(t => {
    const parts = t.split(/(?=prep time|preparation time|cooking time|cook time|baking time|rest time|total time|准备时间|预备时间|烹饪时间|制作时间)/i);
    parts.forEach(p => {
      if (!prep && /^(prep time|preparation time|work time|active time|准备时间|预备时间)/i.test(p)) prep = recipePdfMinutes(p);
      else if (!cook && /^(cooking time|cook time|baking time|烹饪时间|制作时间)/i.test(p)) cook = recipePdfMinutes(p);
    });
  });

  const clean = t => t.replace(/^[-*•·▪►✓☐□]\s*/, '').replace(/^(?:step\s*)?\d+\s*[.):]\s*/i, '').replace(/^(?:step\s*)?\d+[、)]\s*/i, '').replace(/^第[一二三四五六七八九十百\d]+步\s*[:：.]?\s*/, '').trim();
  const iIdx = all.findIndex(ingHead);
  const sIdx = all.findIndex(stepHead);
  let ingLines = [];
  let stepLines = [];
  if (iIdx >= 0 && sIdx >= 0) {
    if (iIdx < sIdx) { ingLines = all.slice(iIdx + 1, sIdx); stepLines = all.slice(sIdx + 1); }
    else { stepLines = all.slice(sIdx + 1, iIdx); ingLines = all.slice(iIdx + 1); }
  } else if (iIdx >= 0) {
    const rest = all.slice(iIdx + 1);
    const cut = rest.findIndex(t => t.length > 60 && /[.!]$/.test(t));
    ingLines = cut >= 0 ? rest.slice(0, cut) : rest;
    stepLines = cut >= 0 ? rest.slice(cut) : [];
  } else if (sIdx >= 0) {
    ingLines = all.slice(0, sIdx).filter(t => t !== titleLine.text);
    stepLines = all.slice(sIdx + 1);
  } else {
    const parsed = parseRecipeText([titleLine.text, ...all.filter(t => t !== titleLine.text && !metaLine(t))].join('\n'));
    return { title, ingredients: parsed.ingredients, steps: parsed.steps, servings, prep, cook };
  }
  const ingredients = ingLines
    .filter(t => !metaLine(t) && t !== titleLine.text)
    .map(clean)
    .filter(t => t && !/:$/.test(t) && t.length <= 90);
  // Steps: join wrapped lines together again
  const steps = [];
  stepLines.filter(t => !metaLine(t)).forEach(raw => {
    const isNew = /^([-*•·▪►]|(step\s*)?\d+(?:\s*[.):](?!\d)|[、]))/i.test(raw) || /^第[一二三四五六七八九十百\d]+步/.test(raw);
    const t = clean(raw);
    if (!t) return;
    const prev = steps[steps.length - 1];
    if (!prev || isNew || (/[.!?:]$/.test(prev) && /^[A-Z]/.test(t))) steps.push(t);
    else if (/-$/.test(prev) && /^[a-z]/.test(t)) steps[steps.length - 1] = prev.slice(0, -1) + t;
    else steps[steps.length - 1] = prev + ' ' + t;
  });
  return { title, ingredients, steps, servings, prep, cook };
}
// Result quality, to compare two evaluations
function recipeImportScore(r) {
  if (!r) return 0;
  return (r.title ? 1 : 0) + Math.min(r.ingredients.length, 40) + Math.min(r.steps.length, 30) * 1.5
    - r.ingredients.filter(t => t.length > 80).length * 2;
}
// Scanned PDF (no text layer): render the pages as an image with pdf.js and read them with text recognition
async function recipeOcrPdfPages(file, maxPages, show) {
  const lib = await finLoadPdfJs();
  const doc = await lib.getDocument({ data: new Uint8Array(await file.arrayBuffer()), isEvalSupported: false }).promise;
  const count = Math.min(doc.numPages, maxPages);
  clearTimeout(recipeOcrIdleTimer);
  let current = 1;
  recipeOcrProgress = (m) => {
    if (m && m.status === 'recognizing text') show(tk('recipe.import.readingScanned', { page: count > 1 ? ' ' + tk('recipe.import.page', { current, n: count }) : '', pct: Math.round((m.progress || 0) * 100) }));
    else if (m && /loading language|loading tesseract|initializ/i.test(m.status || '')) show(tk('recipe.import.loadingTextRecognition'));
  };
  const pages = [];
  try {
    const worker = await recipeOcrGetWorker();
    try { await worker.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' }); } catch (e) { /* optional */ }
    for (let p = 1; p <= count; p++) {
      current = p;
      const page = await doc.getPage(p);
      const base = page.getViewport({ scale: 1 });
      const scale = Math.min(3, 2200 / Math.max(base.width, base.height));
      const vp = page.getViewport({ scale });
      const canvas = document.createElement('canvas');
      canvas.width = Math.round(vp.width); canvas.height = Math.round(vp.height);
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, canvas.width, canvas.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      let res;
      try { res = await worker.recognize(canvas, {}, { text: true, blocks: true }); }
      catch (e) { res = await worker.recognize(canvas); }
      pages.push(recipeOcrLines((res && res.data) || {}, p));
    }
  } finally {
    recipeOcrProgress = null;
    recipeOcrScheduleIdle();
    try { doc.destroy(); } catch (e) { /* ignore */ }
  }
  return pages;
}
/* ---------- Recipes with AI (Google Gemini) ----------
   If PINN_GEMINI_KEY is set on the server, the recipe popup shows the checkbox "Evaluate with
   AI" (remembered per device, on by default). Text, photos, PDF or a recipe link are then sent
   to /api/pinn/ai/recipe on your own server, which talks to Google Gemini - the app loads no
   foreign code and does not know the key. If the AI fails (offline, quota, no recipe
   recognised), pinn. evaluates on the device as before.
*/
const LS_RECIPE_AI = 'pinn.recipeAi';
const RECIPE_AI_MAX_PDF = 12 * 1024 * 1024;
let recipeAiStatus = null;         // { active, model } from the server
let recipeAiStatusPromise = null;
let recipeAiBusy = false;

function recipeAiLoadStatus() {
  recipeAiUpdateToggle();
  if (recipeAiStatus || recipeAiStatusPromise || !navigator.onLine) return recipeAiStatusPromise || Promise.resolve(recipeAiStatus);
  recipeAiStatusPromise = (async () => {
    try {
      const res = await apiFetch('/api/pinn/ai/status', { cache: 'no-store' });
      if (res.ok) recipeAiStatus = await res.json();
    } catch (e) { /* offline - try again later */ }
    recipeAiStatusPromise = null;
    recipeAiUpdateToggle();
    return recipeAiStatus;
  })();
  return recipeAiStatusPromise;
}
function recipeAiWanted() {
  try { return localStorage.getItem(LS_RECIPE_AI) !== '0'; } catch (e) { return true; }
}
function recipeAiEnabled() {
  return !!(recipeAiStatus && recipeAiStatus.active && navigator.onLine && recipeAiWanted());
}
function recipeAiUpdateToggle() {
  const wrap = document.getElementById('recipeAiToggleWrap');
  const hint = document.getElementById('recipeAiHint');
  const box = document.getElementById('recipeAiToggle');
  const active = !!(recipeAiStatus && recipeAiStatus.active);
  if (wrap) wrap.style.display = active ? 'flex' : 'none';
  if (box) box.checked = recipeAiWanted();
  if (hint) hint.style.display = active && recipeAiWanted() ? '' : 'none';
  const ta = document.getElementById('importText');
  if (ta && !ta.dataset.basePlaceholder) ta.dataset.basePlaceholder = ta.placeholder;
  if (ta) ta.placeholder = active && recipeAiWanted()
      ? tk('recipe.import.pastePlaceholder') + '\nhttps://www.example.com/recipe/…\n\n' + ta.dataset.basePlaceholder
    : ta.dataset.basePlaceholder;
}
(function initRecipeAiToggle() {
  const box = document.getElementById('recipeAiToggle');
  if (box) box.addEventListener('change', () => {
    try { localStorage.setItem(LS_RECIPE_AI, box.checked ? '1' : '0'); } catch (e) { /* ignore */ }
    recipeAiUpdateToggle();
  });
})();

function recipeAiShowInfo(text, isErr) {
  const info = document.getElementById('recipePdfInfo');
  if (!info) return;
  info.textContent = text;
  info.classList.toggle('text-red-500', !!isErr);
  info.classList.toggle('text-ink/50', !isErr);
  info.classList.remove('hidden');
}

function recipeAiReadBase64(blob) {
  return new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || '').replace(/^data:[^,]*,/, ''));
    fr.onerror = () => reject(fr.error || new Error(tk('recipe.import.fileNotReadable')));
    fr.readAsDataURL(blob);
  });
}
async function recipeAiFilePart(file, mime) {
  return { mime: mime || file.type || 'application/octet-stream', data: await recipeAiReadBase64(file), name: file.name || '' };
}
// Shrink the photo to max. 2000 px (long side) as JPEG - saves upload and quota, the
// text stays easy to read. If the image cannot be decoded (e.g. HEIC on a PC), the
// original is sent along as long as it is not too big.
async function recipeAiImagePart(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => reject(new Error(tk('recipe.import.imageNotReadable')));
      i.src = url;
    });
    const scale = Math.min(1, 2000 / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(img.naturalWidth * scale));
    canvas.height = Math.max(1, Math.round(img.naturalHeight * scale));
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise(res => canvas.toBlob(res, 'image/jpeg', 0.85));
    if (!blob) throw new Error(tk('recipe.import.imageCannotConverted'));
    return { mime: 'image/jpeg', data: await recipeAiReadBase64(blob), name: file.name || '' };
  } catch (e) {
    const t = String(file.type || '').toLowerCase();
    if (/^image\/(jpeg|png|webp|heic|heif)$/.test(t) && file.size <= 4 * 1024 * 1024) return recipeAiFilePart(file, t);
    throw e;
  } finally {
    URL.revokeObjectURL(url);
  }
}

// Take the AI result into the form (categories/devices only if the family has them)
function recipeAiApply(r) {
  document.getElementById('importText').value = '';
  document.getElementById('rTitle').value = r.title || document.getElementById('rTitle').value || tk('recipe.edit.newTitle');
  document.getElementById('rIngredients').value = (r.ingredients || []).join('\n');
  document.getElementById('rSteps').value = (r.steps || []).join('\n');
  if (r.servings) setFormServings(r.servings);
  if (r.prepTime) document.getElementById('rPrep').value = r.prepTime;
  if (r.cookTime) document.getElementById('rCook').value = r.cookTime;
  const cats = (r.categories || []).map(n => recipeCategories.find(c => c.toLowerCase() === String(n).toLowerCase())).filter(Boolean);
  if (cats.length) { pendingRecipeCategories = [...new Set(cats)]; renderRecipeCategoriesPicker(); }
  const tools = (r.tools || []).map(n => kitchenTools.find(t => String(t.label || '').toLowerCase() === String(n).toLowerCase())).filter(Boolean).map(t => t.id);
  if (tools.length) { pendingRecipeTools = [...new Set([...pendingRecipeTools, ...tools])]; renderRecipeToolsPicker(); }
  if (r.image && typeof r.image === 'string' && r.image.startsWith('data:image/') && !pendingRecipeImage) {
    pendingRecipeImage = r.image;
    renderRecipeImagePreview();
  }
  const info = document.getElementById('recipePdfInfo');
  if (info) info.classList.add('hidden');
  setRecipeInputMode('structured');
  checkIngredientsQuantityWarning();
}

// App language and measuring system for the AI (the server never translates a recipe on its own)
function recipeAiLocale() {
  const out = { language: 'en', measures: 'metric', temperature: 'C' };
  try { if (window.PINN_I18N && PINN_I18N.language && PINN_I18N.language.code) out.language = PINN_I18N.language.code; } catch (e) { /* default */ }
  try {
    if (window.PINN_REGION) {
      if (PINN_REGION.massUnit) out.measures = PINN_REGION.massUnit;
      if (PINN_REGION.tempUnit) out.temperature = PINN_REGION.tempUnit;
    }
  } catch (e) { /* default */ }
  return out;
}

// Sends text/files to the AI. true = form filled, false = please evaluate yourself.
async function recipeAiImport(payload, label) {
  if (recipeAiBusy) return false;
  recipeAiBusy = true;
  const analyzeBtn = document.getElementById('analyzeBtn');
  const saveBtn = document.getElementById('saveRecipeBtn');
  const btnLabel = analyzeBtn ? analyzeBtn.textContent : '';
  if (analyzeBtn) { analyzeBtn.disabled = true; analyzeBtn.textContent = tk('recipe.import.aiReading'); }
  if (saveBtn) saveBtn.disabled = true;
  const steps = [tk('recipe.import.aiReadingRecipe'), tk('recipe.import.sortingIngredients'), tk('recipe.import.preparingMethod'), tk('recipe.import.almostDone')];
  let n = 0;
  recipeAiShowInfo(label === tk('recipe.ai.page') ? tk('recipe.import.loadingRecipePage') : steps[0]);
  const ticker = setInterval(() => { n = Math.min(n + 1, steps.length - 1); recipeAiShowInfo(steps[n]); }, 5000);
  try {
    const body = {
      text: payload.text || '',
      files: payload.files || [],
      categories: recipeCategories.filter(c => categoryActive[c] !== false),
      tools: kitchenTools.filter(t => t.active !== false).map(t => t.label).filter(Boolean),
      // Since 1.164.1: the recipe keeps its own language; the app language is only the fallback,
      // units and oven temperature follow the region (Settings -> Language & region).
      ...recipeAiLocale(),
    };
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 150000) : null;
    let res;
    try {
      res = await apiFetch('/api/pinn/ai/recipe', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
        signal: ctrl ? ctrl.signal : undefined,
      });
    } finally { if (timer) clearTimeout(timer); }
    let data = {};
    try { data = await res.json(); } catch (e) { data = {}; }
    if (!res.ok || !data.recipe) throw new Error(data.error || tk('home.serverError', { status: res.status }));
    const r = data.recipe;
    recipeAiApply(r);
    finShowToast(tk('recipe.import.aiDone', { info: recipeImportSummary(r, true) }));
    return true;
  } catch (err) {
    const msg = err && err.name === 'AbortError' ? tk('school.aiTookTooLong') : (err && err.message ? err.message : tk('home.unknownError'));
    console.warn('AI import:', err);
    recipeAiShowInfo(label === tk('recipe.ai.page')
      ? tk('recipe.import.linkFailed', { msg })
      : tk('recipe.import.aiUnavailable', { msg }), true);
    if (label !== tk('recipe.ai.page')) finShowToast(tk('recipe.import.aiUnavailableShort'), true);
    return false;
  } finally {
    clearInterval(ticker);
    recipeAiBusy = false;
    if (analyzeBtn) { analyzeBtn.disabled = false; analyzeBtn.textContent = btnLabel || tk('recipe.edit.analyse'); }
    if (saveBtn) saveBtn.disabled = false;
  }
}

async function importRecipeFromPdf(file) {
  const info = document.getElementById('recipePdfInfo');
  const show = (text, isErr) => { info.textContent = text; info.classList.toggle('text-red-500', !!isErr); info.classList.toggle('text-ink/50', !isErr); info.classList.remove('hidden'); };
  if (!pinnIsPdfFile(file)) { show(tk('recipe.import.pleaseChoosePdfFile'), true); return; }
  if (recipeAiEnabled() && file.size <= RECIPE_AI_MAX_PDF) {
    let part = null;
    try { part = await recipeAiFilePart(file, 'application/pdf'); } catch (e) { part = null; }
    if (part && await recipeAiImport({ files: [part] }, 'PDF')) return;
  }
  show(tk('pdf.reading'));
  let lines = [];
  try { lines = await pinnPdfLines(file, 6); }
  catch (err) { show(pinnPdfErrorText(err), true); return; }

  let r = null;
  let allText = '';
  let scanned = false;
  if (lines.filter(l => (/[\u4e00-\u9fff]{3}|[a-z]{3}/i.test(l.text))).length < 3) {
    // No text layer (scanned/photographed) -> text recognition as with photos
    scanned = true;
    let pages;
    try { pages = await recipeOcrPdfPages(file, 6, show); }
    catch (err) { show(err && (err.code === 'noocr' || err.code === 'noocrdata') ? tk('recipe.import.pdfScanned') + ' ' + recipeOcrErrorText(err) : pinnPdfErrorText(err), true); return; }
    const res = recipeFromOcrPages(pages, { keepOrder: true });
    r = res.recipe;
    allText = res.lines.map(l => l.text).join('\n');
    if (res.lines.filter(l => (/[\u4e00-\u9fff]{3}|[a-z]{3}/i.test(l.text))).length < 3) { show(tk('recipe.import.noReadableTextWas'), true); return; }
  } else {
    // Same evaluator as for photos (headings, subheadings, numbering, quantities);
    // for safety also the previous PDF evaluator - the better result wins.
    const noise = /(©|copyright|alle rechte|^seite\s+\d+|^\d+\s*(\/|von)\s*\d+$|^\d+$|^\d{1,2}\.\d{1,2}\.\d{2,4}(,?\s*\d{1,2}:\d{2})?$)/i;
    const byPage = new Map();
    lines.forEach(l => {
      if (noise.test(l.text)) return;
      if (!byPage.has(l.page)) byPage.set(l.page, []);
      byPage.get(l.page).push({ text: l.text, size: l.size, page: l.page, x0: typeof l.x0 === 'number' ? l.x0 : null, y0: null, y1: null, conf: null });
    });
    const pages = [...byPage.keys()].sort((a, b) => a - b).map(k => byPage.get(k));
    let rNew = null, rOld = null;
    try { rNew = recipeFromOcrPages(pages, { keepOrder: true }).recipe; } catch (e) { console.warn('PDF reading (new):', e); }
    try { rOld = recipeFromPdfLines(lines); } catch (e) { console.warn('PDF reading (old):', e); }
    r = recipeImportScore(rNew) >= recipeImportScore(rOld) ? rNew : rOld;
    allText = lines.map(l => l.text).join('\n');
  }

  if (!r || (!r.ingredients.length && !r.steps.length)) {
    // Nothing usable recognised: put the text into the free-text field for reworking
    document.getElementById('importText').value = allText;
    show(tk('recipe.import.ingredientsMethodWereNot'), true);
    return;
  }
  document.getElementById('importText').value = '';
  document.getElementById('rTitle').value = r.title || tk('recipe.imported');
  document.getElementById('rIngredients').value = r.ingredients.join('\n');
  document.getElementById('rSteps').value = r.steps.join('\n');
  if (r.servings) setFormServings(r.servings);
  if (r.prep) document.getElementById('rPrep').value = r.prep;
  if (r.cook) document.getElementById('rCook').value = r.cook;
  info.classList.add('hidden');
  setRecipeInputMode('structured');
  checkIngredientsQuantityWarning();
  finShowToast(tk(scanned ? 'recipe.import.scannedPdfDone' : 'recipe.import.pdfDone', { info: recipeImportSummary(r) }));
}
(function initPdfAutofill() {
  const inp = document.getElementById('recipePdfInput');
  if (inp) inp.addEventListener('change', (e) => {
    const f = e.target.files && e.target.files[0];
    e.target.value = '';
    if (f) importRecipeFromPdf(f);
  });
})();

/* ---------- Recipes from photos (text recognition / OCR) ----------
   Photo(s) of a recipe (cookbook, magazine, recipe card, screenshot) are read directly on the
   device with Tesseract.js - no image leaves the device, no code from foreign servers.
   Tesseract is self-hosted under pb_public/vendor/tesseract/ and only loaded with the first photo;
   Tesseract then caches the language file on the device (IndexedDB).
   The recognised lines (with text height for title detection) go through the same evaluator
   as the PDF import (recipeFromPdfLines). Several photos = several pages, in selection order. */
const RECIPE_OCR_BASE = 'vendor/tesseract/';
let recipeOcrLibPromise = null;
let recipeOcrWorkerPromise = null;
let recipeOcrProgress = null;   // current progress callback (the logger is fixed to the worker)
let recipeOcrIdleTimer = null;

function recipeOcrLoadScript(src) {
  return new Promise((resolve, reject) => {
    const el = document.createElement('script');
    el.src = src;
    el.onload = () => resolve();
    el.onerror = () => { el.remove(); reject(new Error('Loading failed: ' + src)); };
    document.head.appendChild(el);
  });
}
function recipeOcrLoadLib() {
  if (window.Tesseract && window.Tesseract.createWorker) return Promise.resolve(window.Tesseract);
  if (recipeOcrLibPromise) return recipeOcrLibPromise;
  recipeOcrLibPromise = (async () => {
    for (const src of [RECIPE_OCR_BASE + 'tesseract.min.js', 'vendor/tesseract.min.js']) {
      try { await recipeOcrLoadScript(src); if (window.Tesseract && window.Tesseract.createWorker) return window.Tesseract; }
      catch (e) { /* try the next path */ }
    }
    const err = new Error(tk('recipe.import.tesseractMissing'));
    err.code = 'noocr';
    throw err;
  })();
  recipeOcrLibPromise.catch(() => { recipeOcrLibPromise = null; });
  return recipeOcrLibPromise;
}
function recipeOcrGetWorker() {
  if (recipeOcrWorkerPromise) return recipeOcrWorkerPromise;
  recipeOcrWorkerPromise = (async () => {
    const T = await recipeOcrLoadLib();
    const abs = (rel) => new URL(rel, location.href).href;
    const opts = {
      workerPath: abs(RECIPE_OCR_BASE + 'worker.min.js'),
      corePath: abs(RECIPE_OCR_BASE + 'core'),
      langPath: abs(RECIPE_OCR_BASE + 'lang'),
      workerBlobURL: false,
      gzip: true,
      logger: (m) => { if (recipeOcrProgress) recipeOcrProgress(m); },
    };
    // Simplified Chinese + German model for Chinese text with numbers/Latin brand names;
    // falls back cleanly on installations that have not downloaded chi_sim yet.
    let lastErr = null;
    for (const langs of ['chi_sim+deu', 'chi_sim', 'deu']) {
      try { return await T.createWorker(langs, 1, opts); }
      catch (e) { lastErr = e; }
    }
    const err = new Error('Tesseract-Worker: ' + (lastErr && lastErr.message ? lastErr.message : lastErr));
    err.code = 'noocrdata';
    throw err;
  })();
  recipeOcrWorkerPromise.catch(() => { recipeOcrWorkerPromise = null; });
  return recipeOcrWorkerPromise;
}
// After 2 minutes without a photo, end the worker - saves memory on the phone
function recipeOcrScheduleIdle() {
  clearTimeout(recipeOcrIdleTimer);
  recipeOcrIdleTimer = setTimeout(async () => {
    const pr = recipeOcrWorkerPromise;
    recipeOcrWorkerPromise = null;
    if (pr) { try { (await pr).terminate(); } catch (e) { /* ignore */ } }
  }, 120000);
}
function recipeOcrErrorText(err) {
  if (err && err.code === 'noocr') return tk('recipe.import.photoRecognitionNotPossible');
  if (err && err.code === 'noocrdata') return tk('recipe.import.photoRecognitionNotPossible2');
  if (err && err.code === 'noimage') return tk('recipe.import.photoCouldNotOpened');
  return tk('recipe.import.photoFailed', { msg: err && err.message ? err.message : err });
}
// Shrink/enlarge the photo to an easily readable size, greyscale + a bit more contrast
async function recipeOcrPrepareImage(file) {
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise((resolve, reject) => {
      const i = new Image();
      i.onload = () => resolve(i);
      i.onerror = () => { const e = new Error(tk('recipe.edit.image')); e.code = 'noimage'; reject(e); };
      i.src = url;
    });
    const w0 = img.naturalWidth || img.width, h0 = img.naturalHeight || img.height;
    const long = Math.max(w0, h0) || 1;
    let scale = 1;
    if (long > 2400) scale = 2400 / long;
    else if (long < 1400) scale = Math.min(2, 1400 / long);
    const w = Math.round(w0 * scale), h = Math.round(h0 * scale);
    const canvas = document.createElement('canvas');
    canvas.width = w; canvas.height = h;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, w, h);
    ctx.drawImage(img, 0, 0, w, h);
    try {
      const data = ctx.getImageData(0, 0, w, h);
      const px = data.data;
      for (let i = 0; i < px.length; i += 4) {
        let g = 0.299 * px[i] + 0.587 * px[i + 1] + 0.114 * px[i + 2];
        g = (g - 128) * 1.35 + 128;
        g = g < 0 ? 0 : g > 255 ? 255 : g;
        px[i] = px[i + 1] = px[i + 2] = g;
      }
      ctx.putImageData(data, 0, 0);
    } catch (e) { /* continue without preparation */ }
    return canvas;
  } finally {
    URL.revokeObjectURL(url);
  }
}
// Lines from the Tesseract result (v5: data.lines, v6: data.blocks -> paragraphs -> lines),
// with position (x0/y0/y1) and confidence - the evaluator needs the position for headings,
// the status bar and for joining several screenshots.
function recipeOcrLines(data, page) {
  let raw = Array.isArray(data.lines) ? data.lines.slice() : [];
  if (!raw.length && Array.isArray(data.blocks)) {
    data.blocks.forEach(b => (b.paragraphs || []).forEach(p => (p.lines || []).forEach(l => raw.push(l))));
  }
  let out = raw.map(l => ({
    text: String(l.text || '').replace(/[|¦]/g, ' ').replace(/\s+/g, ' ').trim(),
    x0: l.bbox ? l.bbox.x0 : null,
    y0: l.bbox ? l.bbox.y0 : null,
    y1: l.bbox ? l.bbox.y1 : null,
    size: l.bbox ? Math.max(0, l.bbox.y1 - l.bbox.y0) : 0,
    conf: typeof l.confidence === 'number' ? l.confidence : null,
    page,
  }));
  if (!out.length && data.text) {
    out = String(data.text).split('\n').map(t => ({ text: t.replace(/\s+/g, ' ').trim(), x0: null, y0: null, y1: null, size: 0, conf: null, page }));
  }
  return out.filter(l => l.text);
}

// Smooth out typical OCR mix-ups, remove web addresses/decoration
function recipeOcrFixText(t) {
  return String(t)
    .replace(/\b(?:https?:\/\/)?(?:www\.)?[a-z0-9-]+\.(?:de|com|at|ch|net|org|eu|info)(?:\/\S*)?\b/gi, ' ')
    .replace(/^[«»"'`„“]+\s*/, '')
    .replace(/(\d)\s+9\b(?=\s+[A-Z])/g, '$1 g')      // "250 9 flour" -> "250 g flour"
    .replace(/(\d)g\b/g, '$1 g')
    .replace(/(\d)\s*ml\b/gi, '$1 ml')
    .replace(/\s*[—–_=~-]{3,}\s*$/, '')                // Divider lines after headings
    .replace(/\s{2,}/g, ' ')
    .trim();
}

const RECIPE_OCR_ING_HEAD = /^(ingredients|ingredient list|shopping list|you need|what you need)\b[\s:]*(for\b.*)?$|^(食材|配料|原料|用料|食材清单|所需食材|材料)\s*[:：]?\s*$/i;
const RECIPE_OCR_STEP_HEAD = /^(preparation|instructions|directions|method|steps|preparation steps)\b[\s:]*$|^(做法|步骤|烹饪步骤|制作过程|制作方法|制作步骤|操作步骤|烹饪方法)\s*[:：]?\s*$/i;
const RECIPE_OCR_FOOTER = /^(like this|save it|favorites|favorites list|save\b|.*\bstars\b.*:\)|keywords?\b|tags|comment|print recipe|print$|share$|rate now|you might also like|related recipes|newsletter|advertising|ad\b)/i;
const RECIPE_OCR_NOISE = /^(smaller|normal|larger)(\s+(smaller|normal|larger))*$/i;

// Comparison key and similarity (bigram Dice) - robust against single misread letters
function recipeOcrKey(t) {
  return String(t).toLowerCase().replace(/[^a-z0-9\u4e00-\u9fff]/g, '');
}
function recipeOcrSimilar(a, b) {
  const x = recipeOcrKey(a), y = recipeOcrKey(b);
  if (x.length < 6 || y.length < 6) return x === y && x.length > 0;
  if (x === y) return true;
  const short = x.length < y.length ? x : y, long = short === x ? y : x;
  if (short.length >= 14 && long.includes(short)) return true;
  const grams = s => { const m = new Map(); for (let i = 0; i < s.length - 1; i++) { const g = s.slice(i, i + 2); m.set(g, (m.get(g) || 0) + 1); } return m; };
  const gx = grams(x), gy = grams(y);
  let hit = 0;
  gx.forEach((n, g) => { hit += Math.min(n, gy.get(g) || 0); });
  return (2 * hit) / (x.length + y.length - 2) >= 0.8;
}

// Clean up one page: status bar (clock at the top) with everything above it, footer area (save, keywords …),
// uncertain fragments and web addresses removed.
function recipeOcrCleanPage(lines) {
  let ls = lines.slice();
  const bar = ls.slice(0, 6).find(l => /^\d{1,2}[:.]\d{2}\b/.test(l.text) && l.y1 !== null);
  if (bar) {
    const limit = bar.y1 + 4;
    ls = ls.filter(l => l === bar ? false : (l.y0 === null || l.y0 > limit));
  }
  // Only cut off the footer area if it really is at the bottom (after the steps or in the lower half)
  const firstStep = ls.findIndex(l => /^(step\s*)?\d{1,2}\s*[.):]\s+[A-Z]/.test(l.text) || /^\d{1,2}[、.)]\s*[\u4e00-\u9fff]/.test(l.text) || RECIPE_OCR_STEP_HEAD.test(recipeOcrFixText(l.text)));
  const footIdx = ls.findIndex((l, i) => (i > ls.length * 0.4 || (firstStep >= 0 && i > firstStep)) && RECIPE_OCR_FOOTER.test(recipeOcrFixText(l.text)));
  if (footIdx >= 0) ls = ls.slice(0, footIdx);
  return ls
    .map(l => ({ ...l, text: recipeOcrFixText(l.text) }))
    .filter(l => l.text && (/[a-z]{2}|\d/i.test(l.text) || /[\u4e00-\u9fff]{2}/.test(l.text))
      && !RECIPE_OCR_NOISE.test(l.text)
      && !(l.conf !== null && l.conf < 45)
      && !(l.conf !== null && l.conf < 70 && l.text.length < 12));
}

// Join several photos/screenshots into one text:
// 1. page with title/"Ingredients" first (no matter in which order they were selected)
// 2. take overlapping areas (screenshots scroll on) only once
function recipeOcrMergePages(pages, opts = {}) {
  const clean = pages.map(recipeOcrCleanPage).filter(p => p.length);
  if (!clean.length) return [];
  if (opts.keepOrder) {
    // PDF: pages are already sorted correctly; take recurring header/footer lines only once
    const onPages = new Map();
    clean.forEach((p, pi) => new Set(p.map(l => recipeOcrKey(l.text))).forEach(k => { if (!onPages.has(k)) onPages.set(k, new Set()); onPages.get(k).add(pi); }));
    const seen = new Set();
    const out = [];
    clean.forEach(p => p.forEach(l => {
      const k = recipeOcrKey(l.text);
      if (clean.length > 1 && k.length >= 4 && onPages.get(k).size > 1) { if (seen.has(k)) return; seen.add(k); }
      out.push(l);
    }));
    return out;
  }
  const score = p => {
    const i = p.findIndex(l => RECIPE_OCR_ING_HEAD.test(l.text));
    return i >= 0 ? 2 : (p.some(l => RECIPE_OCR_STEP_HEAD.test(l.text)) ? 1 : 0);
  };
  let rest = clean.map((p, i) => ({ p, i, s: score(p) }));
  rest.sort((a, b) => b.s - a.s || a.i - b.i);
  let merged = rest.shift().p.slice();
  while (rest.length) {
    // Next page: the one with the best overlap with the current end, otherwise selection order
    let best = null;
    rest.forEach((cand, ci) => {
      const tail = merged.slice(-40);
      let firstB = -1, lastB = -1, firstA = -1, misses = 0, hits = 0;
      for (let b = 0; b < cand.p.length; b++) {
        const a = tail.findIndex(l => recipeOcrSimilar(l.text, cand.p[b].text));
        if (a >= 0) {
          if (firstB < 0) { firstB = b; firstA = merged.length - tail.length + a; }
          lastB = b; hits++; misses = 0;
        } else if (firstB >= 0 && ++misses >= 3) break;
        else if (firstB < 0 && b >= 6) break;
      }
      const ok = hits >= 2;
      if (!best || (ok && (!best.ok || hits > best.hits))) best = { ci, ok, hits, firstA, firstB };
    });
    const cand = rest.splice(best.ci, 1)[0];
    if (best.ok) merged = merged.slice(0, best.firstA).concat(cand.p.slice(best.firstB)); // the new page replaces the (possibly cut off) end
    else merged = merged.concat(cand.p);
  }
  return merged;
}

function recipeFromOcrPages(pages, opts = {}) {
  const lines = recipeOcrMergePages(pages, opts);
  if (!lines.length) return { lines, recipe: null };
  const texts = lines.map(l => l.text);
  const allText = texts.join('\n');
  const isIngHead = t => RECIPE_OCR_ING_HEAD.test(t);
  const isStepHead = t => RECIPE_OCR_STEP_HEAD.test(t);
  const metaLine = t => /^(份量|分量|几人份|准备时间|预备时间|烹饪时间|制作时间|总时间|难度|热量|卡路里)\s*[:：]?/.test(t) || /^(servings|serves|difficulty|calories|kcal|nutrition|per serving|energy|protein|fat|carbohydrates|total time|work time|prep time|preparation time|cooking time|baking time|cook time|rest time|waiting time)\b/i.test(t)
    || (/((prep time|cooking time|baking time|total time|rest time|cook time)|准备时间|烹饪时间|制作时间|总时间)/i.test(t) && RECIPE_PDF_TIME.test(t) && t.length < 90);

  const iIdx = texts.findIndex(isIngHead);
  let sIdx = texts.findIndex((t, i) => isStepHead(t) && i > iIdx);
  if (sIdx < 0) sIdx = texts.findIndex(isStepHead);

  // Title: largest font before the ingredients (or in the first lines)
  const headEnd = iIdx > 0 ? iIdx : Math.min(lines.length, 8);
  const titleCands = lines.slice(0, headEnd).filter(l => (/[a-z]{3}/i.test(l.text) || /[\u4e00-\u9fff]{2}/.test(l.text)) && !metaLine(l.text) && !isIngHead(l.text) && !isStepHead(l.text) && !/^\d+\s*[.)、]/.test(l.text));
  let titleLine = titleCands[0] || null;
  titleCands.forEach(l => { if (l.size > titleLine.size * 1.15) titleLine = l; });
  const title = titleLine ? titleLine.text.replace(/\s*[-–|]\s*(recipe|chefkoch).*$/i, '').slice(0, 120) : '';

  // Servings & times
  let servings = 0;
  const sv = /(?:serves|makes|enough for|ingredients for)\s*(\d{1,2})\s*(?:people|persons|servings|pieces)/i.exec(allText)
    || /(\d{1,2})\s*(?:servings|serving|people|persons)\b/i.exec(allText)
    || /(?:servings|serves|yield)\s*:?\s*(\d{1,2})\b/i.exec(allText)
    || /(\d{1,2})(?:\s*[-~至]\s*\d{1,2})?\s*人份/.exec(allText)
    || /(?:份量|分量)\s*[:：]?\s*(\d{1,2})/.exec(allText);
  if (sv) servings = Math.max(1, Math.min(40, Number(sv[1]) || 0));
  let prep = 0, cook = 0;
  texts.forEach(t => {
    t.split(/(?=prep time|preparation time|cooking time|cook time|baking time|rest time|total time|准备时间|预备时间|烹饪时间|制作时间)/i).forEach(p => {
      if (!prep && /^(prep time|preparation time|work time|active time|准备时间|预备时间)/i.test(p)) prep = recipePdfMinutes(p);
      else if (!cook && /^(cooking time|cook time|baking time|烹饪时间|制作时间)/i.test(p)) cook = recipePdfMinutes(p);
    });
  });

  // Determine the areas
  let ingPart = [], stepPart = [];
  const after = (i) => lines.slice(i + 1);
  if (iIdx >= 0 && sIdx >= 0) {
    if (iIdx < sIdx) { ingPart = lines.slice(iIdx + 1, sIdx); stepPart = after(sIdx); }
    else { stepPart = lines.slice(sIdx + 1, iIdx); ingPart = after(iIdx); }
  } else if (iIdx >= 0) {
    // No preparation heading: ingredients end at the first numbered step / long sentence
    const r = after(iIdx);
    const cut = r.findIndex(l => /^\d{1,2}\s*[.)]\s+[A-Z]/.test(l.text) || /^\d{1,2}[、.)]\s*[\u4e00-\u9fff]/.test(l.text) || (l.text.length > 60 && /[.!。！]$/.test(l.text)));
    ingPart = cut >= 0 ? r.slice(0, cut) : r;
    stepPart = cut >= 0 ? r.slice(cut) : [];
  } else if (sIdx >= 0) {
    ingPart = lines.slice(0, sIdx).filter(l => l !== titleLine);
    stepPart = after(sIdx);
  } else {
    const parsed = parseRecipeText(texts.filter(t => !metaLine(t)).join('\n'));
    return { lines, recipe: { title: title || parsed.title, ingredients: parsed.ingredients, steps: parsed.steps, servings, prep, cook } };
  }

  // Ingredients: remove bullet characters (also misread as "e", "¢", "o"), skip subheadings
  // ("For the broth", "For the dough:"). Decimal quantities like "4.5-6" are left untouched.
  const bullet = /^([-*•·▪►✓☐□°¢©®]|[eoc](?=\s+[\dA-Z½¼¾]))\s*/;
  const ingredients = [];
  const bulletX = ingPart.filter(l => bullet.test(l.text) && l.x0 !== null).map(l => l.x0);
  const ingX = bulletX.length ? Math.min(...bulletX) : null;
  ingPart.forEach(l => {
    const raw = l.text;
    if (metaLine(raw)) return;
    const hasBullet = bullet.test(raw);
    const t = raw.replace(bullet, '').trim();
    if (!t) return;
  const isSub = !hasBullet && (/:$/.test(t) || /^for\s+(the|a|an|\d)?/i.test(t) || (ingX !== null && l.x0 !== null && l.x0 < ingX - 12 && !/\d/.test(t)));
    if (isSub) return;
    // Line break within an ingredient (indented, without a bullet, starting in lower case)
    const prev = ingredients[ingredients.length - 1];
    if (prev && !hasBullet && ingX !== null && l.x0 !== null && l.x0 > ingX + 12 && /^[a-z(]/.test(t)) { ingredients[ingredients.length - 1] = prev + ' ' + t; return; }
    if (t.length <= 110) ingredients.push(t);
  });

  // Steps: with numbered instructions only split at the numbers; subheadings
  // (lines like "Then cook the fricassee") are further left than the numbers and are skipped.
  const numRe = /^(step\s*)?(\d{1,2})\s*(?:[.):](?:\s+|(?!\d))|、\s*)(?=\S)/i;
  const numbered = stepPart.filter(l => numRe.test(l.text));
  const numX = numbered.filter(l => l.x0 !== null).map(l => l.x0);
  const minNumX = numX.length ? Math.min(...numX) : null;
  const steps = [];
  stepPart.forEach((l, idx) => {
    const raw = l.text.replace(/^[-*•·▪►]\s*/, '');
    if (!raw || metaLine(raw)) return;
    const isNum = numRe.test(raw);
    const t = raw.replace(numRe, '').trim();
    if (!t) return;
    const prev = steps[steps.length - 1];
    if (numbered.length >= 2) {
      if (!isNum) {
        const next = stepPart[idx + 1];
        const leftOfNumbers = minNumX !== null && l.x0 !== null && l.x0 < minNumX - 8;
        const headingLike = !/[.!?,;]$/.test(t) && t.length < 70 && (!next || numRe.test(next.text));
        if (leftOfNumbers || (!prev && headingLike) || (headingLike && /[.!?]$/.test(prev || '') && l.x0 === null)) return; // Subheading
      }
      if (isNum || !prev) steps.push(t);
      else if (/-$/.test(prev) && /^[a-z]/.test(t)) steps[steps.length - 1] = prev.slice(0, -1) + t;
      else steps[steps.length - 1] = prev + ' ' + t;
      return;
    }
    const isNew = isNum || /^[-*•·▪►]/.test(l.text);
    if (!prev || isNew || (/[.!?:]$/.test(prev) && /^[A-Z]/.test(t))) steps.push(t);
    else if (/-$/.test(prev) && /^[a-z]/.test(t)) steps[steps.length - 1] = prev.slice(0, -1) + t;
    else steps[steps.length - 1] = prev + ' ' + t;
  });

  return { lines, recipe: { title, ingredients, steps, servings, prep, cook } };
}

async function importRecipeFromPhotos(files) {
  const info = document.getElementById('recipePdfInfo');
  const show = (text, isErr) => { info.textContent = text; info.classList.toggle('text-red-500', !!isErr); info.classList.toggle('text-ink/50', !isErr); info.classList.remove('hidden'); };
  const images = [...files].filter(f => f && (/^image\//i.test(f.type) || /\.(jpe?g|png|webp|heic|heif|gif|bmp)$/i.test(f.name || ''))).slice(0, 6);
  if (!images.length) { show(tk('recipe.import.choosePhoto'), true); return; }
  if (recipeAiEnabled()) {
    show(tk('recipe.import.preparingPhotos', { n: images.length }));
    const parts = [];
    for (const img of images) {
      try { const part = await recipeAiImagePart(img); if (part) parts.push(part); } catch (e) { /* then without this photo */ }
    }
    if (parts.length === images.length && await recipeAiImport({ files: parts }, images.length > 1 ? 'Fotos' : 'Foto')) return;
  }
  if (!navigator.onLine && !recipeOcrWorkerPromise && !(window.Tesseract && window.Tesseract.createWorker)) {
    show(tk('recipe.import.needNasForOcr'), true);
    return;
  }
  clearTimeout(recipeOcrIdleTimer);
  show(tk('recipe.import.preparingOcr'));
  let worker;
  let current = 1;
  recipeOcrProgress = (m) => {
    if (!m) return;
    const pageInfo = images.length > 1 ? ' ' + tk('recipe.import.photoOf', { current, n: images.length }) : '';
    if (m.status === 'recognizing text') show(tk('recipe.import.recognising', { page: pageInfo, pct: Math.round((m.progress || 0) * 100) }));
    else if (/loading language|loading tesseract|initializ/i.test(m.status || '')) show(tk('recipe.import.loadingTextRecognition'));
  };
  const pages = [];
  try {
    worker = await recipeOcrGetWorker();
    try { await worker.setParameters({ tessedit_pageseg_mode: '3', preserve_interword_spaces: '1' }); } catch (e) { /* optional */ }
    for (let i = 0; i < images.length; i++) {
      current = i + 1;
      show(images.length > 1 ? tk('recipe.import.preparingPhotoN', { current, n: images.length }) : tk('recipe.import.preparingPhotos', { n: 1 }));
      const canvas = await recipeOcrPrepareImage(images[i]);
      let res;
      try { res = await worker.recognize(canvas, {}, { text: true, blocks: true }); }
      catch (e) { res = await worker.recognize(canvas); }
      pages.push(recipeOcrLines((res && res.data) || {}, i + 1));
    }
  } catch (err) {
    recipeOcrProgress = null;
    show(recipeOcrErrorText(err), true);
    return;
  }
  recipeOcrProgress = null;
  recipeOcrScheduleIdle();

  const { lines, recipe: r } = recipeFromOcrPages(pages);
  if (lines.filter(l => (/[\u4e00-\u9fff]{3}|[a-z]{3}/i.test(l.text))).length < 3) {
    show(tk('recipe.import.hardlyAnyTextCould'), true);
    return;
  }
  if (!r || (!r.ingredients.length && !r.steps.length)) {
    document.getElementById('importText').value = lines.map(l => l.text).join('\n');
    show(tk('recipe.import.ingredientsMethodWereNot2'), true);
    return;
  }
  document.getElementById('importText').value = '';
  document.getElementById('rTitle').value = r.title || tk('recipe.import.recipeFromPhoto');
  document.getElementById('rIngredients').value = r.ingredients.join('\n');
  document.getElementById('rSteps').value = r.steps.join('\n');
  if (r.servings) setFormServings(r.servings);
  if (r.prep) document.getElementById('rPrep').value = r.prep;
  if (r.cook) document.getElementById('rCook').value = r.cook;
  info.classList.add('hidden');
  setRecipeInputMode('structured');
  checkIngredientsQuantityWarning();
  finShowToast(tk('recipe.import.photoDone', { info: recipeImportSummary(r) }));
}
// Short summary of an imported recipe: "12 ingredients, 5 steps, 4 servings"
function recipeImportSummary(r, withImage) {
  const parts = [tk('recipe.import.ingredientsN', { n: r.ingredients.length }), tk('recipe.import.stepsN', { n: r.steps.length })];
  if (r.servings) parts.push(tk('recipe.import.servingsN', { n: Number(r.servings) || 0, v: r.servings }));
  if (withImage && r.image) parts.push(tk('recipe.import.withImage'));
  return parts.join(', ');
}
(function initPhotoAutofill() {
  const inp = document.getElementById('recipePhotoInput');
  if (inp) inp.addEventListener('change', (e) => {
    const files = e.target.files ? [...e.target.files] : [];
    e.target.value = '';
    if (files.length) importRecipeFromPhotos(files);
  });
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('pdfreader');
