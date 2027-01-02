/* pinn. - real-browser smoke flows for a fresh PocketBase database
   (.github/e2e/smoke.js; started by .github/scripts/check-e2e.js)

   Five flows: all views, recipe detail and print-card dialog, task persistence,
   global search, and a service-worker offline start. The module receives Playwright
   from the runner so the repository itself needs no node_modules. */

'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const sleep = ms => new Promise(resolve => setTimeout(resolve, ms));

async function api(baseURL, route, options) {
  const opts = options || {};
  const headers = {};
  if (opts.body !== undefined) headers['content-type'] = 'application/json';
  if (opts.token) headers.authorization = opts.token;
  const res = await fetch(baseURL + route, {
    method: opts.method || 'GET',
    headers,
    body: opts.body === undefined ? undefined : JSON.stringify(opts.body),
  });
  const text = await res.text();
  let data = null;
  try { data = JSON.parse(text); } catch (err) { /* not JSON */ }
  if (!res.ok) throw new Error((opts.method || 'GET') + ' ' + route + ' answered ' + res.status + ': ' + text.slice(0, 300));
  return data;
}

async function bootstrapFamily(baseURL, runTag) {
  const family = 'E2E Home ' + runTag;
  const adminName = 'e2e' + runTag;
  const initialPassword = 'Pinn-' + crypto.randomBytes(12).toString('hex') + '!7aA';
  const password = 'Pinn-' + crypto.randomBytes(12).toString('hex') + '!9bB';
  const main = await api(baseURL, '/api/pinn/login', { method: 'POST', body: { mainAdmin: true, password: 'Admin' } });
  if (!main || !main.token) throw new Error('fresh PocketBase did not return a main-admin token');
  const created = await api(baseURL, '/api/pinn/families/create', {
    method: 'POST', token: main.token,
    body: { name: family, adminName, adminPassword: initialPassword },
  });
  if (!created || !created.success) throw new Error('family registration did not succeed: ' + JSON.stringify(created).slice(0, 200));
  const first = await api(baseURL, '/api/pinn/login', { method: 'POST', body: { family, username: adminName, password: initialPassword } });
  if (!first || !first.token) throw new Error('new family admin could not sign in');
  await api(baseURL, '/api/pinn/password', {
    method: 'POST', token: first.token,
    body: { oldPassword: initialPassword, newPassword: password },
  });
  return { family, adminName, password };
}

async function waitReady(page, timeout) {
  await page.waitForFunction(() => window.__pinnBootSettled === true, null, { timeout: timeout || 30000 });
}

async function run(opts) {
  const playwright = opts.playwright;
  const baseURL = opts.baseURL;
  const artifactsDir = opts.artifactsDir;
  const log = opts.log || console.log;
  const consoleErrors = [];
  const missingTextKeys = [];
  const pageErrors = [];
  const responseErrors = [];
  let browser = null;
  let context = null;
  let page = null;
  let offline = false;

  const failure = message => {
    const err = new Error(message);
    const responseLines = responseErrors.map(entry => entry.line + (entry.body ? ' body=' + entry.body : ''));
    err.details = [
      consoleErrors.length ? 'console errors:\n  ' + consoleErrors.join('\n  ') : '',
      missingTextKeys.length ? 'missing text keys:\n  ' + missingTextKeys.join('\n  ') : '',
      pageErrors.length ? 'page errors:\n  ' + pageErrors.join('\n  ') : '',
      responseLines.length ? 'HTTP error responses:\n  ' + responseLines.join('\n  ') : '',
    ].filter(Boolean).join('\n');
    return err;
  };
  const checkpoint = label => {
    const all = consoleErrors.concat(pageErrors, missingTextKeys);
    if (all.length) throw failure(label + ' reported browser errors or missing text:\n  ' + all.join('\n  '));
  };
  const visible = selector => page.locator(selector + ':visible').first();
  const openSidebar = async () => {
    if (!await page.evaluate(() => document.body.classList.contains('sidebar-open'))) {
      await visible('#menuToggle').click();
      await page.waitForFunction(() => document.body.classList.contains('sidebar-open'), null, { timeout: 5000 });
    }
  };
  const clickNav = async view => {
    await openSidebar();
    await visible('.nav-item[data-view="' + view + '"]').click();
  };

  try {
    const runTag = crypto.randomBytes(4).toString('hex');
    const account = await bootstrapFamily(baseURL, runTag);
    log('✓ fresh database bootstrapped (family + admin + changed start password)');

    const launchOptions = { headless: true, args: ['--disable-dev-shm-usage'] };
    if (process.env.PINN_E2E_EXECUTABLE) launchOptions.executablePath = process.env.PINN_E2E_EXECUTABLE;
    else if (process.env.PINN_E2E_CHANNEL) launchOptions.channel = process.env.PINN_E2E_CHANNEL;
    browser = await playwright.chromium.launch(launchOptions);
    if (opts.keepBrowser) opts.keepBrowser(browser);
    context = await browser.newContext({ viewport: { width: 1365, height: 900 }, serviceWorkers: 'allow' });
    context.setDefaultTimeout(15000);
    page = await context.newPage();
    page.on('console', msg => {
      if (msg.type() === 'error') consoleErrors.push((offline ? '[offline] ' : '') + msg.text());
      else if (msg.type() === 'warning' && msg.text().indexOf('[pinn.] text key missing:') === 0) {
        missingTextKeys.push(msg.text());
      }
    });
    page.on('pageerror', err => {
      pageErrors.push((offline ? '[offline] ' : '') + (err && err.stack ? err.stack.split('\n')[0] : String(err)));
    });
    page.on('response', res => {
      if (res.status() < 400) return;
      const entry = { line: res.status() + ' ' + res.request().method() + ' ' + res.url(), body: '' };
      responseErrors.push(entry);
      res.text().then(body => { entry.body = body.slice(0, 300); }).catch(() => { /* response body is not available */ });
    });

    await page.goto(baseURL + '/', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.locator('#loginScreen').waitFor({ state: 'visible', timeout: 30000 });
    await page.fill('#loginFamilyInput', account.family);
    await page.click('#loginFamilySubmit');
    await page.locator('#loginForm').waitFor({ state: 'visible' });
    await page.waitForFunction(name => {
      const select = document.getElementById('loginProfileSelect');
      return !!(select && Array.from(select.options).some(option => option.value === name));
    }, account.adminName);
    await page.selectOption('#loginProfileSelect', account.adminName);
    await page.fill('input#loginPassword', account.password);
    await page.click('#loginSubmit');
    await page.waitForFunction(() => window.__pinnBootSettled === true && document.getElementById('loginScreen').classList.contains('hidden'), null, { timeout: 45000 });
    checkpoint('login');
    log('✓ UI login on the fresh family');

    // a) every view: click through the navigation and check visible content + browser errors
    const views = [
      ['overview', '#mainGrid'],
      ['calendar', '#calendarSection'],
      ['recipes', '#recipeSection'],
      ['tasks', '#taskSection'],
      ['household', '#householdSection'],
      ['lists', '#shoppingSection'],
      ['pantry', '#pantrySection'],
      ['finance', '#financeSection'],
      ['documents', '#documentsSection'],
      ['family', '#familySection'],
      ['settings', '#settingsView'],
    ];
    for (const [view, selector] of views) {
      if (view === 'household') {
        await visible('#taskKindTabsMain [data-task-kind="household"]').click();
      } else {
        await clickNav(view);
      }
      const target = visible(selector);
      await target.waitFor({ state: 'visible', timeout: 15000 });
      await page.waitForTimeout(120);
      const text = (await target.innerText()).trim();
      if (!text) throw failure('view "' + view + '" has no visible text');
      checkpoint('view ' + view);
      log('✓ view ' + view + ' visible (' + text.length + ' chars)');
    }

    // b) recipes: list -> detail -> print-as-card dialog -> close (never print)
    await clickNav('recipes');
    await visible('#recipeSection').waitFor({ state: 'visible' });
    const recipeTitle = 'E2E Pasta ' + runTag;
    if (await page.locator('#recipeList .recipe-card').count() === 0) {
      await visible('#openRecipeModalBtn').click();
      await visible('#recipeModal').waitFor({ state: 'visible' });
      await visible('#recipeModal [data-mode="structured"]').click();
      await visible('#structuredFieldsBlock').waitFor({ state: 'visible' });
      await page.fill('#rTitle', recipeTitle);
      await page.fill('#rIngredients', '200 g pasta\n1 pinch salt');
      await page.fill('#rSteps', 'Boil the pasta until tender.');
      await visible('#saveRecipeBtn').click();
      await page.locator('#recipeModal').waitFor({ state: 'hidden' });
    }
    const card = visible('#recipeList .recipe-card');
    await card.waitFor({ state: 'visible', timeout: 15000 });
    if ((await card.innerText()).trim().length === 0) throw failure('recipe card is empty');
    await card.click();
    const detail = visible('#recipeDetailView');
    await detail.waitFor({ state: 'visible' });
    await page.waitForFunction(() => {
      const button = document.getElementById('recipeDetailShareBtn');
      return !!(button && typeof button.onclick === 'function');
    }, null, { timeout: 15000 });
    if (!await page.locator('#recipeDetailTitle').innerText().then(t => t.includes(recipeTitle))) {
      throw failure('recipe detail does not show the seeded recipe title');
    }
    await visible('#recipeDetailShareBtn').click();
    await visible('#fzModal').waitFor({ state: 'visible' });
    const closeButton = visible('#rpShareClose');
    await closeButton.waitFor({ state: 'visible' });
    if (!(await closeButton.innerText()).trim()) throw failure('print-card dialog has no visible close label');
    await closeButton.click();
    await page.locator('#fzModal').waitFor({ state: 'hidden' });
    checkpoint('recipe detail and print-card dialog');
    log('✓ recipe list -> detail -> print-card dialog -> close');

    // c) tasks: create a task, wait for the server save, reload and find it again
    await clickNav('tasks');
    await visible('#taskSection').waitFor({ state: 'visible' });
    await visible('#openTaskModalBtn').click();
    await visible('#taskModal').waitFor({ state: 'visible' });
    const taskTitle = 'E2E Task ' + runTag;
    await page.fill('#taskTitleInput', taskTitle);
    const responsePromise = page.waitForResponse(res => res.url().includes('/api/pinn/tasks/save') && res.request().method() === 'POST', { timeout: 20000 });
    await visible('#saveTask').click();
    const saveResponse = await responsePromise;
    if (!saveResponse.ok()) throw failure('task save answered HTTP ' + saveResponse.status());
    await page.locator('#taskModal').waitFor({ state: 'hidden' });
    await page.locator('#taskList').getByText(taskTitle, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
    checkpoint('task created');
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await waitReady(page);
    await clickNav('tasks');
    await visible('#taskSection').waitFor({ state: 'visible' });
    await page.locator('#taskList').getByText(taskTitle, { exact: true }).first().waitFor({ state: 'visible', timeout: 15000 });
    checkpoint('task after reload');
    log('✓ task created, saved to PocketBase, still visible after reload');

    // d) global search: open it and get a result for the task that was just persisted
    await openSidebar();
    await visible('#globalSearchBtn').click();
    const searchInput = visible('#globalSearchInput');
    await searchInput.waitFor({ state: 'visible' });
    await searchInput.fill(taskTitle);
    const row = visible('#globalSearchResults .gs-row');
    await row.waitFor({ state: 'visible', timeout: 15000 });
    if (!(await row.innerText()).trim()) throw failure('global search result row is empty');
    checkpoint('global search');
    await visible('#globalSearchClose').click();
    log('✓ global search opened and returned a result');

    // e) service worker: cache the shell, go offline, reload, still show the app (not a blank page)
    await page.evaluate(async () => { await navigator.serviceWorker.ready; });
    const controllerReady = async () => page.evaluate(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller));
    if (!await controllerReady()) {
      await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
      await waitReady(page);
      await page.waitForFunction(() => !!(navigator.serviceWorker && navigator.serviceWorker.controller), null, { timeout: 15000 });
    }
    await page.waitForFunction(async () => {
      try {
        const cache = await caches.open('pinn-app-v9');
        const shell = await cache.match('/');
        if (!shell) return false;
        const keys = await cache.keys();
        return keys.some(key => /\/dist\/app-1\.js/.test(key.url));
      } catch (err) { return false; }
    }, null, { timeout: 20000 });
    await context.setOffline(true);
    offline = true;
    const beforeOfflineConsole = consoleErrors.length;
    const beforeOfflinePage = pageErrors.length;
    await page.reload({ waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForFunction(() => {
      const login = document.getElementById('loginScreen');
      const app = document.getElementById('appShell');
      const shown = el => !!(el && !el.classList.contains('hidden') && el.getClientRects().length > 0);
      return (shown(login) || shown(app)) && document.body.innerText.trim().length > 0;
    }, null, { timeout: 30000 });
    const offlineConsole = consoleErrors.slice(beforeOfflineConsole);
    const offlinePage = pageErrors.slice(beforeOfflinePage);
    const unexpectedOffline = offlineConsole.filter(text => !/net::ERR_|Failed to load resource|Failed to fetch/i.test(text));
    if (offlinePage.length || unexpectedOffline.length) {
      throw failure('offline start reported unexpected browser errors:\n  ' + offlinePage.concat(unexpectedOffline).join('\n  '));
    }
    await context.setOffline(false);
    offline = false;
    log('✓ service worker served the cached app shell after an offline reload');
    log('✓ e2e flows passed: 11 views, recipe card dialog, task persistence, global search, offline shell');
  } catch (err) {
    const wrapped = err && err.details !== undefined ? err : failure(err && err.message ? err.message : String(err));
    try {
      const lines = [
        'e2e failure: ' + wrapped.message,
        'url: ' + (page && !page.isClosed() ? page.url() : '(no page)'),
        '',
        'console errors:',
        ...(consoleErrors.length ? consoleErrors.map(item => '  ' + item) : ['  (none)']),
        '',
        'page errors:',
        ...(pageErrors.length ? pageErrors.map(item => '  ' + item) : ['  (none)']),
        '',
        'HTTP error responses:',
        ...(responseErrors.length ? responseErrors.map(item => '  ' + item.line + (item.body ? ' body=' + item.body : '')) : ['  (none)']),
      ];
      fs.writeFileSync(path.join(artifactsDir, 'failure.txt'), lines.join('\n') + '\n');
      if (page && !page.isClosed()) {
        await page.screenshot({ path: path.join(artifactsDir, 'failure.png'), fullPage: true }).catch(() => null);
      }
    } catch (diagErr) { /* keep the original failure */ }
    throw wrapped;
  } finally {
    if (offline && context) { try { await context.setOffline(false); } catch (err) { /* ignore */ } }
    if (browser) { try { await browser.close(); } catch (err) { /* already closed */ } }
    else if (context) { try { await context.close(); } catch (err) { /* ignore */ } }
  }
}

module.exports = { run, bootstrapFamily };
