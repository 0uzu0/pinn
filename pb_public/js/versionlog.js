/* pinn. – Version log (js/versionlog.js)
   Part of the app code that used to be a single block in index.html. Classic script, no build step:
   it is loaded right after the inline script of index.html and before the other files in js/
   (the load order is listed at the bottom of index.html and in pinn-setup.sh).
   Contents: the terminal that shows the version log (openChangelogTerminal, commands, boot animation).
   The entries themselves (window.PINN_CHANGELOG) are Chinese only and live in pb_public/i18n/versionlog.zh.js.
   That file is NOT part of the first screen: changelogLoadTexts() fetches it on demand (first open of the log,
   or when the bell needs the news) and js/notices.js redraws when it has arrived.
   NEW VERSION: add the entry at the top of window.PINN_CHANGELOG in pb_public/i18n/versionlog.zh.js; the version
   number itself is set in src/version.txt (src/build.js writes it into APP_VERSION of pb_public/index.html). */

/* ==========================================================
   Version log (changelog) – texts, loaded on demand
   ==========================================================
   The entries are Chinese only and live in i18n/versionlog.zh.js (window.PINN_CHANGELOG, newest entry first).
   Until that file has arrived changelogData() is empty; the terminal and the bell ask changelogLoadTexts()
   for it and redraw when the promise resolves with true.
   - An entry: { v, date: 'YYYY-MM-DD', title, points: [[type, text], …] } – type: 'new' = new feature (+),
     'info' = change (~), 'fix' = correction (*). Only versions from 2.0 on have a Chinese text; the older
     German entries are no longer shipped.
   - changelogEntry() still reads the former German fields ({ v, datum, titel, punkte }, type 'neu').
   ========================================================== */
const CHANGELOG_FILE = 'i18n/versionlog.zh.js';
let changelogLoadPromise = null;
// The entries that have been loaded so far ([] until the file has arrived)
function changelogData() {
  return Array.isArray(window.PINN_CHANGELOG) ? window.PINN_CHANGELOG : [];
}
// Loads the entries once. Resolves with true when they are there and with false when the file could not be
// loaded (offline: the next call tries again).
function changelogLoadTexts() {
  if (changelogData().length) return Promise.resolve(true);
  if (!changelogLoadPromise) {
    changelogLoadPromise = new Promise(res => {
      const sc = document.createElement('script');
      sc.src = CHANGELOG_FILE + '?v=' + encodeURIComponent(APP_VERSION);
      sc.onload = () => res(changelogData().length > 0);
      sc.onerror = () => res(false);
      document.head.appendChild(sc);
    }).then(ok => { if (!ok) changelogLoadPromise = null; return ok; });
  }
  return changelogLoadPromise;
}
// An entry in the current form (former German fields and the type 'neu' are taken as well)
function changelogEntry(e) {
  e = e || {};
  const points = (e.points || e.punkte || []).map(([type, text]) => [type === 'neu' ? 'new' : type, text]);
  return { v: String(e.v || ''), date: e.date || e.datum || '', title: e.title || e.titel || '', points };
}
// Title and points of an entry (the entries are Chinese; the former German fields are still read)
function changelogText(e) {
  const x = changelogEntry(e);
  return { title: x.title, points: x.points };
}
const CHANGELOG_UI = {
  dialog: '版本日志', close: '关闭', skip: '▸ 点击跳过', placeholder: '输入命令 …', inputLabel: '终端命令',
  chipLatest: 'latest', chipList: 'list', guest: '访客', family: '家庭', memTest: '内存测试', connect: '正在连接 nas',
  loading: '正在加载更新日志', found: '个条目', legend: '图例：', new: '新增', changed: '变更', fixed: '修复',
  loadFailed: '更新日志加载失败，请检查网络后重试。', type: '输入', forCommands: '用于命令。',
  commands: '可用命令', installed: '已安装：', notFound: '未找到版本“{v}”。', local: '本地',
  versions: '版本', entries: '条目', resolution: '分辨率', network: '网络', niceTry: '想得美。',
  reported: '此事件将报告给家人。', hello: '你好', denied: '拒绝访问。', history: '历史保持原样。',
  unknown: '未找到命令：', typeDash: '– 输入', locale: 'zh-CN',
  help: [['help', '这份帮助'], ['latest', '显示最新版本'], ['list', '简要列出所有版本'], ['log', '完整的更新日志'],
    ['v 0.xx', '显示指定版本'], ['neofetch', '系统信息'], ['whoami / date', '当前用户与时间'], ['clear', '清空屏幕'], ['exit', '关闭终端']],
};
function clT(key) {
  // In a flat share the copyright line names the flatshare, not the family
  if (key === 'family' && window.PINN_I18N && window.PINN_I18N.livingType === 'shared_flat') return '合租';
  return CHANGELOG_UI[key];
}
// Static texts of the terminal (src/parts/versionlog.html keeps the English ones)
function changelogApplyLang() {
  const set = (id, attr, val) => { const el = document.getElementById(id); if (el) { if (attr) el.setAttribute(attr, val); else el.textContent = val; } };
  set('changelogTerminal', 'aria-label', clT('dialog'));
  set('changelogTermDot', 'aria-label', clT('close'));
  set('changelogTermClose', 'aria-label', clT('close'));
  set('changelogTermSkip', '', clT('skip'));
  set('changelogTermInput', 'placeholder', clT('placeholder'));
  set('changelogTermInput', 'aria-label', clT('inputLabel'));
  document.querySelectorAll('#changelogTermChips .term-chip').forEach(b => {
    if (b.dataset.cmd === 'latest') b.textContent = clT('chipLatest');
    if (b.dataset.cmd === 'list') b.textContent = clT('chipList');
  });
}

const changelogTerm = {
  run: 0,          // Run number: closing/restarting cancels old animations
  fast: false,     // true = skip the animation
  history: [],
  histPos: 0,
  inited: false,
  booting: false,
  bootPromise: null,
};

function termEsc(t) {
  return String(t).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function termUserName() {
  try {
    const u = currentUser();
    const n = (u && (u.username || u.name)) || clT('guest');
    return String(n).toLowerCase().replace(/\s+/g, '').replace(/[^a-z0-9äöüß._-]/g, '') || clT('guest');
  } catch (e) { return clT('guest'); }
}
function termPromptHtml() {
  return `<span class="t-prompt-user">${termEsc(termUserName())}@pinn</span><span class="t-dim">:</span><span class="t-prompt-path">~/changelog</span><span class="t-dim">$</span>`;
}
function termScreen() { return document.getElementById('changelogTermScreen'); }
function termScrollDown() { const s = termScreen(); if (s) s.scrollTop = s.scrollHeight; }
function termSleep(ms, runId) {
  if (changelogTerm.fast || ms <= 0) return Promise.resolve(runId === changelogTerm.run);
  return new Promise(res => setTimeout(() => res(runId === changelogTerm.run), ms));
}
function termLine(html, cls) {
  const div = document.createElement('div');
  div.className = 't-line' + (cls ? ' ' + cls : '');
  div.innerHTML = html == null ? '' : html;
  termScreen().appendChild(div);
  termScrollDown();
  return div;
}
async function termType(el, text, runId, speed) {
  for (let i = 0; i < text.length; i++) {
    if (runId !== changelogTerm.run) return false;
    if (changelogTerm.fast) { el.textContent += text.slice(i); break; }
    el.textContent += text[i];
    termScrollDown();
    await termSleep(speed || 28, runId);
  }
  return runId === changelogTerm.run;
}
// "Type" a command with prompt
async function termEcho(cmd, runId, animate) {
  const line = termLine(termPromptHtml() + ' <span class="t-white"></span>');
  const target = line.querySelector('.t-white');
  if (animate) return termType(target, cmd, runId, 38);
  target.textContent = cmd;
  return true;
}

function termEntryNodes(e) {
  const nodes = [];
  e = changelogEntry(e);
  const L = changelogText(e);
  const head = document.createElement('div');
  head.className = 't-ver';
  head.innerHTML = `<span class="t-ver-num">v${termEsc(e.v)}</span><span class="t-ver-rule"></span><span class="t-ver-date">${termEsc(e.date)}</span>`;
  nodes.push(head);
  const title = document.createElement('div');
  title.className = 't-ver-title';
  title.textContent = '» ' + L.title;
  nodes.push(title);
  const sym = { new: '+', fix: '*', info: '~' };
  L.points.forEach(([type, text]) => {
    const it = document.createElement('div');
    it.className = 't-item';
    it.innerHTML = `<span class="t-sym ${sym[type] ? type : ''}">${sym[type] || '-'}</span><span>${termEsc(text)}</span>`;
    nodes.push(it);
  });
  return nodes;
}
async function termPrintEntries(entries, runId) {
  for (const e of entries) {
    for (const n of termEntryNodes(e)) {
      if (runId !== changelogTerm.run) return false;
      termScreen().appendChild(n);
      termScrollDown();
      if (!(await termSleep(45, runId))) return false;
    }
  }
  return true;
}
function termFindEntry(q) {
  const s = String(q || '').trim().replace(/^v/i, '');
  if (!s) return null;
  const toNum = x => { const m = String(x).match(/^(\d+)\.(\d+)/); return m ? [Number(m[1]), Number(m[2])] : null; };
  const n = toNum(s);
  if (!n) return null;
  return changelogData().find(e => {
    const parts = e.v.split('–').map(x => toNum(x.trim())).filter(Boolean);
    if (!parts.length) return false;
    const lo = parts[0], hi = parts[parts.length - 1];
    const val = n[0] * 1000 + n[1];
    return val >= lo[0] * 1000 + lo[1] && val <= hi[0] * 1000 + hi[1];
  }) || null;
}

async function termBoot() {
  changelogTerm.booting = true;
  try { await termBootSequence(); } finally { changelogTerm.booting = false; }
}
async function termBootSequence() {
  const runId = ++changelogTerm.run;
  const skip = document.getElementById('changelogTermSkip');
  if (skip) skip.style.display = changelogTerm.fast ? 'none' : '';
  termScreen().innerHTML = '';

  const entries = changelogData();
  if (!entries.length) {
    termLine('<span class="t-red">' + termEsc(clT('loadFailed')) + '</span>');
    termBootDone();
    return;
  }
  const boot = [
    ['<span class="t-dim">pinn. BIOS v' + termEsc(APP_VERSION) + ' · (c) ' + termEsc(clT('family')) + '</span>', 90],
    ['<span class="t-dim">' + termEsc((clT('memTest') + ' ').padEnd(21, '.')) + ' </span><span class="t-ok">OK</span>', 110],
    ['<span class="t-dim">' + termEsc((clT('connect') + ' ').padEnd(21, '.')) + ' </span><span class="t-ok">OK</span>', 110],
    ['<span class="t-dim">pocketbase ........... </span><span class="t-ok">OK</span>', 110],
  ];
  for (const [html, ms] of boot) {
    termLine(html);
    if (!(await termSleep(ms, runId))) return;
  }
  // Progress bar
  const bar = termLine('');
  const total = 20;
  for (let i = 0; i <= total; i++) {
    if (runId !== changelogTerm.run) return;
    bar.innerHTML = `<span class="t-dim">${termEsc(clT('loading'))} </span><span class="t-bar">[${'█'.repeat(i)}${'░'.repeat(total - i)}]</span> <span class="t-amber">${Math.round(i / total * 100)}%</span>`;
    if (!(await termSleep(22, runId))) return;
  }
  termLine('<span class="t-ok">[ OK ]</span> <span class="t-dim">' + entries.length + ' ' + termEsc(clT('found')) + '</span>');
  termLine('');
  if (!(await termSleep(150, runId))) return;
  if (!(await termEcho('cat CHANGELOG', runId, true))) return;
  if (!(await termSleep(180, runId))) return;
  termLine('');
  if (!(await termPrintEntries(entries, runId))) return;
  termLine('');
  termLine(`<span class="t-dim">${termEsc(clT('legend'))} </span><span class="t-sym new">+</span><span class="t-dim"> ${termEsc(clT('new'))}  </span><span class="t-sym info">~</span><span class="t-dim"> ${termEsc(clT('changed'))}  </span><span class="t-sym fix">*</span><span class="t-dim"> ${termEsc(clT('fixed'))}</span>`);
  termLine(`<span class="t-dim">${termEsc(clT('type'))} </span><span class="t-cyan">help</span><span class="t-dim"> ${termEsc(clT('forCommands'))}</span>`);
  termLine('');
  termBootDone();
}
function termBootDone() {
  changelogTerm.fast = true;
  const skip = document.getElementById('changelogTermSkip');
  if (skip) skip.style.display = 'none';
}


async function termRun(raw) {
  const cmdLine = String(raw || '').trim();
  // If the boot sequence is still running: finish it instantly, then run the command
  if (changelogTerm.booting && changelogTerm.bootPromise) {
    changelogTerm.fast = true;
    await changelogTerm.bootPromise;
  }
  termBootDone();
  const runId = ++changelogTerm.run;
  await termEcho(cmdLine, runId, false);
  if (!cmdLine) return;
  const [cmd, ...args] = cmdLine.split(/\s+/);
  const c = cmd.toLowerCase();
  const arg = args.join(' ');
  const entries = changelogData();
  if (!entries.length && ['latest', 'new', 'list', 'ls', 'log', 'cat', 'changelog'].includes(c)) {
    termLine(`<span class="t-red">${termEsc(clT('loadFailed'))}</span>`);
    termLine('');
    return;
  }

  if (c === 'help' || c === '?') {
    termLine(`<span class="t-white t-bold">${termEsc(clT('commands'))}</span>`);
    clT('help').forEach(([k, d]) => termLine(`  <span class="t-cyan">${termEsc(k.padEnd(14, ' '))}</span><span class="t-dim">${termEsc(d)}</span>`));
  } else if (c === 'latest' || c === 'new') {
    await termPrintEntries([entries[0]], runId);
  } else if (c === 'list' || c === 'ls') {
    entries.forEach(e => termLine(`<span class="t-amber">v${termEsc(e.v).padEnd(12, ' ')}</span><span class="t-white">${termEsc(changelogText(e).title)}</span>`));
  } else if (c === 'log' || c === 'cat' || c === 'changelog') {
    await termPrintEntries(entries, runId);
  } else if (c === 'v' || c === 'version' || c === 'show' || /^v?\d+\.\d+/.test(c)) {
    const q = /^v?\d+\.\d+/.test(c) ? c : arg;
    if (!q) { termLine(`<span class="t-dim">${termEsc(clT('installed'))}</span><span class="t-amber">v${termEsc(APP_VERSION)}</span>`); }
    else {
      const e = termFindEntry(q);
      if (e) await termPrintEntries([e], runId);
      else termLine(`<span class="t-red">${termEsc(clT('notFound').replace('{v}', q))}</span> <span class="t-dim">${termEsc(clT('type'))}</span> <span class="t-cyan">${termEsc(clT('chipList'))}</span>`);
    }
  } else if (c === 'clear' || c === 'cls') {
    termScreen().innerHTML = '';
    return;
  } else if (c === 'exit' || c === 'quit' || c === 'q' || c === 'logout') {
    termLine('<span class="t-dim">logout</span>');
    setTimeout(closeChangelogTerminal, 250);
    return;
  } else if (c === 'whoami') {
    termLine(`<span class="t-white">${termEsc(termUserName())}</span>`);
  } else if (c === 'date') {
    termLine(`<span class="t-white">${termEsc(new Date().toLocaleString(clT('locale'), { weekday: 'long', day: '2-digit', month: 'long', year: 'numeric', hour: '2-digit', minute: '2-digit' }))}</span>`);
  } else if (c === 'neofetch') {
    termLine([
      '       _                ',
      ' _ __ (_)_ __  _ __     ',
      "| '_ \\| | '_ \\| '_ \\    ",
      '| |_) | | | | | | | |_  ',
      '| .__/|_|_| |_|_| |_(_) ',
      '|_|                     ',
    ].map(termEsc).join('\n'), 't-ascii t-ok');
    const online = navigator.onLine ? '<span class="t-ok">online</span>' : '<span class="t-amber">offline</span>';
    const info = [
      ['os', 'pinn. v' + APP_VERSION],
      ['host', location.host || clT('local')],
      ['backend', 'PocketBase @ NAS'],
      ['user', termUserName()],
      [clT('versions'), String(entries.length) + ' ' + clT('entries')],
      [clT('resolution'), `${window.innerWidth}×${window.innerHeight}`],
    ];
    info.forEach(([k, v]) => termLine(`<span class="t-cyan t-bold">${termEsc(k.padEnd(10, ' '))}</span><span class="t-white">${termEsc(v)}</span>`));
    termLine(`<span class="t-cyan t-bold">${termEsc(clT('network').padEnd(10, ' '))}</span>${online}`);
  } else if (c === 'sudo') {
    termLine(`<span class="t-red">${termEsc(clT('niceTry'))}</span> <span class="t-dim">${termEsc(clT('reported'))}</span>`);
  } else if (c === 'echo') {
    termLine(`<span class="t-white">${termEsc(arg)}</span>`);
  } else if (c === 'hi' || c === 'hello') {
    termLine(`<span class="t-white">${termEsc(clT('hello'))} ${termEsc(termUserName())} 👋</span>`);
  } else if (c === 'rm') {
    termLine(`<span class="t-red">${termEsc(clT('denied'))}</span> <span class="t-dim">${termEsc(clT('history'))}</span>`);
  } else {
    termLine(`<span class="t-red">${termEsc(clT('unknown'))}${termEsc(cmd)}</span> <span class="t-dim">${termEsc(clT('typeDash'))}</span> <span class="t-cyan">help</span>`);
  }
  termLine('');
}

function initChangelogTerminal() {
  if (changelogTerm.inited) return;
  changelogTerm.inited = true;
  const input = document.getElementById('changelogTermInput');
  const screen = termScreen();
  document.getElementById('changelogTermClose').addEventListener('click', closeChangelogTerminal);
  document.getElementById('changelogTermDot').addEventListener('click', closeChangelogTerminal);
  // Tapping the screen skips the boot animation
  screen.addEventListener('click', () => { if (!changelogTerm.fast) changelogTerm.fast = true; });
  document.getElementById('changelogTermChips').addEventListener('click', (ev) => {
    const b = ev.target.closest('.term-chip');
    if (!b) return;
    termRun(b.dataset.cmd);
  });
  input.addEventListener('keydown', (ev) => {
    if (ev.key === 'Enter') {
      ev.preventDefault();
      const val = input.value;
      input.value = '';
      if (val.trim()) { changelogTerm.history.push(val.trim()); }
      changelogTerm.histPos = changelogTerm.history.length;
      termRun(val);
    } else if (ev.key === 'ArrowUp') {
      if (!changelogTerm.history.length) return;
      ev.preventDefault();
      changelogTerm.histPos = Math.max(0, changelogTerm.histPos - 1);
      input.value = changelogTerm.history[changelogTerm.histPos] || '';
    } else if (ev.key === 'ArrowDown') {
      if (!changelogTerm.history.length) return;
      ev.preventDefault();
      changelogTerm.histPos = Math.min(changelogTerm.history.length, changelogTerm.histPos + 1);
      input.value = changelogTerm.history[changelogTerm.histPos] || '';
    }
  });
  // Keep the end of the log visible when the keyboard opens/closes
  input.addEventListener('focus', () => [100, 350, 700].forEach(ms => setTimeout(termScrollDown, ms)));
  if (window.visualViewport) window.visualViewport.addEventListener('resize', () => {
    if (!document.getElementById('changelogTerminal').classList.contains('hidden')) termScrollDown();
  });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && !document.getElementById('changelogTerminal').classList.contains('hidden')) closeChangelogTerminal();
  });
}

function openChangelogTerminal() {
  initChangelogTerminal();
  changelogApplyLang();
  const overlay = document.getElementById('changelogTerminal');
  document.getElementById('changelogTermPrompt').innerHTML = `<span class="t-prompt-user">${termEsc(termUserName())}@pinn</span><span class="t-dim">$</span>`;
  document.getElementById('changelogTermTitle').textContent = `${termUserName()}@pinn: ~/changelog`;
  overlay.classList.remove('hidden', 'term-off');
  void overlay.offsetWidth; // Restart the animation
  overlay.classList.add('term-on');
  changelogTerm.histPos = changelogTerm.history.length;
  // Small delay so the boot sequence starts after the switch-on effect
  changelogTerm.fast = !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);
  const delay = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 380;
  changelogTerm.booting = true;
  // The entries are loaded first (only once, at most until the switch-on effect is over)
  changelogTerm.bootPromise = Promise.all([changelogLoadTexts(), new Promise(res => setTimeout(res, delay))]).then(() => termBoot()).catch(() => {});
}
function closeChangelogTerminal() {
  const overlay = document.getElementById('changelogTerminal');
  if (!overlay || overlay.classList.contains('hidden')) return;
  changelogTerm.run++; // Stop running animations
  const input = document.getElementById('changelogTermInput');
  if (input) { input.value = ''; input.blur(); }
  overlay.classList.remove('term-on');
  overlay.classList.add('term-off');
  const reduce = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  setTimeout(() => {
    overlay.classList.add('hidden');
    overlay.classList.remove('term-off');
    termScreen().innerHTML = '';
  }, reduce ? 0 : 320);
}

document.getElementById('openChangelogBtn').addEventListener('click', openChangelogTerminal);
(function () {
  const sideBtn = document.getElementById('sidebarVersionBtn');
  if (!sideBtn) return;
  sideBtn.addEventListener('click', openChangelogTerminal);
  sideBtn.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' || ev.key === ' ') { ev.preventDefault(); openChangelogTerminal(); } });
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('versionlog');
