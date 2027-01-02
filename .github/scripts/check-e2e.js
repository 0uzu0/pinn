#!/usr/bin/env node
/* pinn. - real-browser smoke test runner (Playwright, headless Chromium)
   (.github/scripts/check-e2e.js)

   Usage:
     node .github/scripts/check-e2e.js <path to the pocketbase program>

   Optional environment:
     PINN_PLAYWRIGHT        path or module name of an installed playwright package
     PINN_E2E_EXECUTABLE    browser executable, for example a local Chrome
     PINN_E2E_CHANNEL       playwright browser channel, for example chrome or msedge
     PINN_E2E_PORT          fixed port (otherwise a free port is chosen)
     PINN_E2E_TMP           directory for the temporary PocketBase data and artifacts
     PINN_E2E_TIMEOUT_MS    hard time limit, default 180000 (three minutes)

   Playwright is not an app dependency. If the module is not installed, the runner prints
   "e2e skipped (playwright not installed)" and exits with 0. Every run gets a fresh,
   temporary PocketBase database; nothing is written into the repository.
   The hooks use the container path /pb_data. On Windows the runner creates a temporary
   junction for that path on the checkout drive; on POSIX /pb_data must be a symlink to a
   dedicated temporary directory (see .github/e2e/README.md). */

'use strict';
const fs = require('fs');
const os = require('os');
const net = require('net');
const path = require('path');
const { spawn } = require('child_process');
const { ROOT } = require('./common');

const SKIP_MESSAGE = 'e2e skipped (playwright not installed)';
const TIMEOUT_MS = Math.max(30000, Number(process.env.PINN_E2E_TIMEOUT_MS) || 180000);
const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

function loadPlaywright() {
  const name = process.env.PINN_PLAYWRIGHT || 'playwright';
  try {
    const mod = require(name);
    return mod && mod.chromium ? mod : (mod && mod.default && mod.default.chromium ? mod.default : null);
  } catch (err) {
    if (err && err.code === 'MODULE_NOT_FOUND') return null;
    throw err;
  }
}

function freePort() {
  return new Promise((resolve, reject) => {
    const server = net.createServer();
    server.unref();
    server.on('error', reject);
    server.listen(0, '127.0.0.1', () => {
      const port = server.address().port;
      server.close(() => resolve(port));
    });
  });
}

function candidateRoots() {
  if (process.env.PINN_E2E_TMP) return [{ dir: path.resolve(process.env.PINN_E2E_TMP), explicit: true }];
  const list = [{ dir: os.tmpdir(), explicit: false }];
  // On some Windows setups PocketBase cannot open a database below the user Temp folder.
  // A sibling of the checkout stays outside the repository and usually shares its drive.
  const sibling = path.join(path.dirname(ROOT), '.pinn-e2e-tmp');
  if (path.resolve(sibling) !== path.resolve(list[0].dir)) list.push({ dir: sibling, explicit: false });
  return list;
}

function stopPocketBase(child) {
  return new Promise(resolve => {
    if (!child || child.exitCode !== null) return resolve();
    let done = false;
    const finish = () => {
      if (done) return;
      done = true;
      resolve();
    };
    child.once('exit', finish);
    try { child.kill(); } catch (err) { /* already gone */ }
    setTimeout(() => {
      if (child.exitCode === null) {
        try { child.kill('SIGKILL'); } catch (err) { /* ignore */ }
      }
      finish();
    }, 2000);
  });
}

function clearDirectory(dir) {
  if (!fs.existsSync(dir)) return;
  for (const name of fs.readdirSync(dir)) {
    fs.rmSync(path.join(dir, name), { recursive: true, force: true });
  }
}

function removeLink(alias) {
  try { fs.unlinkSync(alias); }
  catch (err) { try { fs.rmdirSync(alias); } catch (err2) { /* link already gone */ } }
}

/* The hooks address their JSON files as /pb_data/... (the container layout). Point that
   absolute path at this run's fresh database for the duration of the test. */
function prepareDataDirectory(runDir) {
  const target = path.join(runDir, 'pb_data');
  if (process.platform === 'win32') {
    const alias = path.join(path.parse(ROOT).root, 'pb_data');
    let stat = null;
    try { stat = fs.lstatSync(alias); } catch (err) { /* absent */ }
    if (stat) {
      let real = '';
      try { real = fs.realpathSync(alias); } catch (err) { real = ''; }
      if (!stat.isSymbolicLink() || !/pinn-e2e/i.test(real)) {
        throw new Error('e2e needs ' + alias + ' as its temporary junction, but that path already exists. Remove it or choose another checkout drive.');
      }
      removeLink(alias);
    }
    fs.mkdirSync(target, { recursive: true });
    fs.symlinkSync(target, alias, 'junction');
    return {
      dataArg: alias,
      target,
      cwd: target,
      cleanupData: () => { removeLink(alias); try { fs.rmSync(target, { recursive: true, force: true }); } catch (err) { /* ignore */ } },
    };
  }

  const alias = '/pb_data';
  try {
    const stat = fs.lstatSync(alias);
    if (!stat.isSymbolicLink()) {
      throw new Error('e2e refuses to use existing /pb_data directory; point /pb_data at a dedicated empty temporary directory instead');
    }
    const real = fs.realpathSync(alias);
    if (!/pinn-e2e/i.test(real)) {
      throw new Error('e2e refuses to clear /pb_data because its target is not a dedicated pinn-e2e directory: ' + real);
    }
    clearDirectory(alias);
    return { dataArg: alias, target: real, cwd: real, cleanupData: () => clearDirectory(alias) };
  } catch (err) {
    if (err && (err.code === 'ENOENT' || err.code === 'ENOTDIR')) {
      fs.mkdirSync(target, { recursive: true });
      try {
        fs.symlinkSync(target, alias, 'dir');
      } catch (linkErr) {
        throw new Error('e2e needs /pb_data for the app hooks. Create a symlink first, for example: sudo ln -s "$HOME/.cache/pinn-e2e-pb-data" /pb_data (after creating that directory), then run again.');
      }
      return {
        dataArg: alias,
        target,
        cwd: target,
        cleanupData: () => { removeLink(alias); try { fs.rmSync(target, { recursive: true, force: true }); } catch (err2) { /* ignore */ } },
      };
    }
    throw err;
  }
}

async function startPocketBase(pbProgram, port) {
  const baseURL = 'http://127.0.0.1:' + port;
  let lastError = null;
  for (const candidate of candidateRoots()) {
    let runDir = null;
    try {
      fs.mkdirSync(candidate.dir, { recursive: true });
      runDir = fs.mkdtempSync(path.join(candidate.dir, 'pinn-e2e-'));
    } catch (err) {
      lastError = err;
      continue;
    }
    const artifactsDir = path.join(runDir, 'artifacts');
    fs.mkdirSync(artifactsDir);
    let data;
    try {
      data = prepareDataDirectory(runDir);
    } catch (err) {
      try { fs.rmSync(runDir, { recursive: true, force: true }); } catch (rmErr) { /* ignore */ }
      throw err;
    }

    const args = ['serve', '--http=127.0.0.1:' + port, '--dir=' + data.dataArg,
      '--publicDir=' + path.join(ROOT, 'pb_public'), '--hooksDir=' + path.join(ROOT, 'pb_hooks'), '--hooksWatch=false'];
    const child = spawn(pbProgram, args, { cwd: data.cwd, env: Object.assign({}, process.env), stdio: ['ignore', 'pipe', 'pipe'], windowsHide: true });
    let log = '';
    let exited = null;
    child.stdout.on('data', d => { log += d; });
    child.stderr.on('data', d => { log += d; });
    child.on('exit', code => { exited = code; });
    child.on('error', err => { log += '\nspawn error: ' + err.message + '\n'; exited = -1; });

    let healthy = false;
    for (let i = 0; i < 120 && exited === null; i++) {
      try {
        const res = await fetch(baseURL + '/api/health');
        if (res.status === 200) { healthy = true; break; }
      } catch (err) { /* server is still starting */ }
      await sleep(250);
    }

    if (healthy) return { child, runDir, artifactsDir, log: () => log, baseURL, cleanupData: data.cleanupData };

    await stopPocketBase(child);
    try { data.cleanupData(); } catch (cleanupErr) { /* ignore */ }
    const databaseFailure = /unable to open database file/i.test(log);
    if (!exited && !log) lastError = new Error('PocketBase did not answer /api/health in time');
    else lastError = new Error((exited !== null ? 'PocketBase stopped during start (exit code ' + exited + ')' : 'PocketBase did not answer /api/health in time') + (log ? '\n--- PocketBase log ---\n' + log.slice(-4000) : ''));
    try { fs.rmSync(runDir, { recursive: true, force: true }); } catch (err) { /* ignore */ }
    if (!databaseFailure || candidate.explicit) break;
    lastError.message += '\n(trying the next temporary directory)';
    console.log('temporary directory not usable by PocketBase, trying fallback');
  }
  throw lastError || new Error('could not create a temporary run directory');
}

async function main() {
  const playwright = loadPlaywright();
  if (!playwright) {
    console.log(SKIP_MESSAGE);
    return 0;
  }

  const pbProgram = process.argv[2] || process.env.PINN_POCKETBASE || '';
  if (!pbProgram || !fs.existsSync(pbProgram)) {
    console.error('usage: node .github/scripts/check-e2e.js <path to the pocketbase program>');
    return 2;
  }

  const started = Date.now();
  const port = Number(process.env.PINN_E2E_PORT) || await freePort();
  let server = null;
  let browser = null;
  let timer = null;
  let artifactsDir = null;
  let failure = null;
  const runnerLog = [];
  const print = msg => { runnerLog.push(String(msg)); console.log(msg); };

  try {
    print('starting fresh PocketBase for e2e');
    server = await startPocketBase(pbProgram, port);
    artifactsDir = server.artifactsDir;
    print('✓ PocketBase ready at ' + server.baseURL);

    const smoke = require('../e2e/smoke');
    const deadline = started + TIMEOUT_MS;
    const timeout = new Promise((resolve, reject) => {
      timer = setTimeout(() => reject(new Error('e2e run exceeded ' + TIMEOUT_MS + ' ms')), Math.max(1, deadline - Date.now()));
    });
    const run = smoke.run({
      playwright,
      baseURL: server.baseURL,
      artifactsDir,
      deadline,
      log: print,
      keepBrowser: b => { browser = b; },
    });
    await Promise.race([run, timeout]);
    print('✓ e2e browser smoke test passed');
  } catch (err) {
    failure = err || new Error('unknown e2e failure');
    if (browser) { try { await browser.close(); } catch (closeErr) { /* already closed */ } }
  } finally {
    if (timer) clearTimeout(timer);
  }

  const pbLog = server ? server.log() : '';
  if (failure) {
    if (!artifactsDir) {
      const root = path.resolve(process.env.PINN_E2E_TMP || os.tmpdir());
      try {
        fs.mkdirSync(root, { recursive: true });
        artifactsDir = fs.mkdtempSync(path.join(root, 'pinn-e2e-failed-'));
      } catch (err) { artifactsDir = root; }
    }
    try {
      fs.writeFileSync(path.join(artifactsDir, 'pocketbase.log'), pbLog);
      fs.writeFileSync(path.join(artifactsDir, 'runner.log'), runnerLog.concat(['', String(failure.stack || failure)]).join('\n') + '\n');
    } catch (err) { /* keep the original failure */ }
    console.error('✗ ' + failure.message);
    if (failure.details) console.error(failure.details);
    console.error('e2e artifacts saved in: ' + artifactsDir);
  }

  await stopPocketBase(server && server.child);
  if (server) {
    try { server.cleanupData(); } catch (err) { /* ignore */ }
    if (!failure) {
      try { fs.rmSync(server.runDir, { recursive: true, force: true }); } catch (err) { /* ignore */ }
    }
  }
  return failure ? 1 : 0;
}

main().then(code => {
  process.exitCode = code;
  // Playwright keeps a few handles alive briefly after a hard timeout; do not wait forever.
  setTimeout(() => process.exit(code), 500).unref();
}, err => {
  console.error(err && err.stack ? err.stack : err);
  process.exit(1);
});
