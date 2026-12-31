#!/usr/bin/env node
/* pinn. – checks and tests for the server hooks in pb_hooks/ (.github/scripts/check-hooks.js, since 1.102.0)

   Usage:  node .github/scripts/check-hooks.js [--list] [--routes-json <file>]

   PocketBase loads every pb_hooks/*.pb.js at start. Mistakes there only show up on the NAS, so this script runs
   the hooks in a sandbox that stands in for PocketBase (routerAdd, cronAdd, onBootstrap, $app, $apis …) –
   without a database and without network:
   1. Every *.pb.js runs without an error and registers its routes, cron jobs and event hooks with functions.
      A route (method + path) or cron job name registered twice fails; paths must start with "/", methods must be
      known, cron expressions must have 5 valid fields. --list prints all routes, --routes-json writes them to a
      file (for smoke-pocketbase.js).
   2. *.pb.js files declare nothing at the top level: PocketBase runs every handler in its own isolated context,
      so a handler can never see a function or variable declared outside of it – shared code belongs in a
      module (pinn-*.js) that the handler loads with require().
   3. Every shared module (pb_hooks/*.js that is not a *.pb.js) loads, and every property used directly on a
      require() of it – require(`${__hooks}/x.js`).name, a variable holding it (x.name) or { name } = require(…) –
      is exported by that module.
   4. Unit tests: version compare of the update check and reading APP_VERSION from the built
      pb_public/index.html (pinn-system.js) – the update button depends on both.
      Push texts (pinn-pushtext.js, since 1.117.0): the German messages of the modules are recognised and come out
      in the recipient's language from pb_public/i18n (text keys "push.…"), plural forms and flat share variants
      included; a key named by a pattern exists in every language file.
   5. Database schema (pinn-schema.js, since 1.110.0): every module that creates collections or fields is part of
      the start-up checks, the migration list is ascending, unique and named, and the runner is tested against a
      simulated database (fresh install, second start, failing step, newer database, failing check). */

'use strict';
const fs = require('fs');
const vm = require('vm');
const path = require('path');
const { ROOT, rel, read, exists, filesIn, lineOf, scan, reporter } = require('./common');

const r = reporter('Hooks');
const HOOKS = path.join(ROOT, 'pb_hooks');
const METHODS = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'HEAD', 'OPTIONS'];

// ---------- sandbox ----------
// A value that accepts everything: any property, any call, "new" – stands in for $app, $apis, Record …
function anything() {
  const fn = function () {};
  return new Proxy(fn, {
    get(t, key) {
      if (key === Symbol.toPrimitive) return () => '';
      if (key === Symbol.iterator) return function* () {};
      if (key === 'then') return undefined; // not a Promise
      return anything();
    },
    apply() { return anything(); },
    construct() { return anything(); },
  });
}
// A value that throws on any use (for "loading must not touch the server")
function forbidden(name) {
  return new Proxy(function () {}, {
    get(t, key) { if (key === Symbol.toPrimitive) return () => name; throw new Error(name + '.' + String(key) + ' used while loading'); },
    apply() { throw new Error(name + '() used while loading'); },
  });
}
// Line in a hook file from the current stack (for messages)
function callerLine(file) {
  const m = String(new Error().stack).split('\n').find(l => l.includes(file));
  const n = m && m.match(/:(\d+):\d+\)?$/);
  return n ? file + ':' + n[1] : file;
}

// Escapes every character with a special meaning in a regular expression (backslash included)
function reEscape(text) { return String(text).replace(/[\\^$.*+?()[\]{}|]/g, '\\$&'); }

const PB_NAMES = ['$app', '$apis', '$os', '$http', '$security', '$dbx', '$filesystem', '$mails', '$template', '$tokens',
  'DynamicModel', 'Record', 'Collection', 'ApiError', 'BadRequestError', 'NotFoundError', 'ForbiddenError',
  'UnauthorizedError', 'TooManyRequestsError', 'InternalServerError', 'MailerMessage', 'Cookie', 'SubscriptionMessage',
  'sleep', 'readerToString', 'arrayOf', 'migrate'];

const moduleCache = new Map();
// Run a pb_hooks module like PocketBase's require() does (shared code, not a *.pb.js)
function loadModule(name, globals) {
  const key = name + (globals ? '#custom' : '');
  if (!globals && moduleCache.has(key)) return moduleCache.get(key);
  const file = path.join(HOOKS, name);
  if (!exists(file)) throw new Error('require(' + name + '): no such file in pb_hooks/');
  const sandbox = baseSandbox();
  Object.assign(sandbox, globals || {});
  sandbox.module = { exports: {} };
  sandbox.exports = sandbox.module.exports;
  if (!globals) moduleCache.set(key, sandbox.module.exports);
  vm.runInNewContext(read(file), sandbox, { filename: rel(file) });
  if (!globals) moduleCache.set(key, sandbox.module.exports);
  return sandbox.module.exports;
}
function baseSandbox() {
  const s = { __hooks: HOOKS, console, toString: v => String(v) };
  PB_NAMES.forEach(n => { s[n] = anything(); });
  s.require = id => loadModule(String(id).replace(HOOKS + '/', '').replace(/^\.\//, ''));
  return s;
}

// ---------- 1 + 2: run every *.pb.js ----------
const routes = new Map();   // "GET /api/x" → where
const routeInfo = [];       // for --routes-json (used by smoke-pocketbase.js)
const crons = new Map();    // id → where
const events = {};          // onBootstrap … → count
const CRON_RANGES = [[0, 59], [0, 23], [1, 31], [1, 12], [0, 7]];
function validCron(expr) {
  if (/^@(yearly|annually|monthly|weekly|daily|midnight|hourly)$/.test(expr)) return true;
  const fields = expr.trim().split(/\s+/);
  if (fields.length !== 5) return false;
  return fields.every((f, i) => f.split(',').every(part => {
    const m = part.match(/^(\*|(\d+)(?:-(\d+))?)(?:\/(\d+))?$/);
    if (!m) return false;
    const [lo, hi] = CRON_RANGES[i];
    const nums = [m[2], m[3]].filter(x => x !== undefined).map(Number);
    if (m[4] !== undefined && Number(m[4]) < 1) return false;
    return nums.every(x => x >= lo && x <= hi) && (nums.length < 2 || nums[0] <= nums[1]);
  }));
}

const pbFiles = filesIn('pb_hooks', n => n.endsWith('.pb.js'));
pbFiles.forEach(file => {
  const name = rel(file);
  const code = read(file);
  const s = scan(code);

  // 2) nothing declared at the top level
  code.split('\n').forEach((text, i) => {
    if (s.topLines.has(i) && /^\s*(?:async\s+)?(?:function\b|let\b|const\b|var\b|class\b)/.test(text)) {
      r.fail(name + ':' + (i + 1), 'top-level declaration in a hook file – PocketBase handlers cannot see it; move it into a pinn-*.js module and require() it inside the handler');
    }
  });

  // 1) run it
  const sandbox = baseSandbox();
  sandbox.module = { exports: {} };
  sandbox.exports = sandbox.module.exports;
  sandbox.routerAdd = (method, route, handler, ...middlewares) => {
    const at = callerLine(name);
    const m = String(method).toUpperCase();
    if (!METHODS.includes(m)) r.fail(at, 'unknown HTTP method "' + method + '"');
    if (typeof route !== 'string' || !route.startsWith('/')) r.fail(at, 'route "' + route + '" must start with "/"');
    if (typeof handler !== 'function') r.fail(at, 'route ' + m + ' ' + route + ' has no handler function');
    const key = m + ' ' + route;
    if (routes.has(key)) r.fail(at, 'route ' + key + ' is already registered at ' + routes.get(key));
    else { routes.set(key, at); routeInfo.push({ method: m, path: route, middleware: middlewares.length > 0, at }); }
  };
  sandbox.routerUse = sandbox.routerPre = (handler) => {
    if (typeof handler !== 'function' && typeof handler !== 'object') r.fail(callerLine(name), 'routerUse without a handler');
    events.routerUse = (events.routerUse || 0) + 1;
  };
  sandbox.cronAdd = (id, expr, handler) => {
    const at = callerLine(name);
    if (!validCron(String(expr))) r.fail(at, 'cron job "' + id + '": invalid schedule "' + expr + '"');
    if (typeof handler !== 'function') r.fail(at, 'cron job "' + id + '" has no handler function');
    if (crons.has(id)) r.fail(at, 'cron job "' + id + '" is already registered at ' + crons.get(id));
    else crons.set(id, at);
  };
  sandbox.cronRemove = () => {};
  // Event hooks (onBootstrap, onRecordCreateRequest …): every on… name the file uses
  new Set(s.masked.match(/\bon[A-Z][A-Za-z]*(?=\s*\()/g) || []).forEach(hook => {
    sandbox[hook] = (handler) => {
      if (typeof handler !== 'function') r.fail(callerLine(name), hook + ' without a handler function');
      events[hook] = (events[hook] || 0) + 1;
    };
  });
  try {
    vm.runInNewContext(code, sandbox, { filename: name });
  } catch (e) {
    r.fail(name, 'fails while PocketBase loads it: ' + e.message);
  }
});
const eventCount = Object.values(events).reduce((a, b) => a + b, 0);
r.info(pbFiles.length + ' hook files: ' + routes.size + ' routes, ' + crons.size + ' cron jobs, ' + eventCount + ' event hooks');
if (process.argv.includes('--list')) {
  [...routes.keys()].sort((a, b) => a.split(' ')[1].localeCompare(b.split(' ')[1]) || a.localeCompare(b))
    .forEach(k => r.info('  ' + k.padEnd(52) + ' ' + routes.get(k)));
}

// English routes since 2.0.0 (pb_hooks/pinn-routes.js): every former address is registered with the same methods as its
// new address, and no route of the table is missing
(() => {
  let R = null;
  try { R = loadModule('pinn-routes.js'); } catch (e) { r.fail('pb_hooks/pinn-routes.js', 'fails while loading: ' + e.message); return; }
  const methodsOf = (p) => routeInfo.filter(x => x.path === p).map(x => x.method).sort().join(',');
  let n = 0;
  Object.keys(R.ROUTES || {}).forEach(newName => {
    const old = R.ROUTES[newName];
    const a = methodsOf(newName), b = methodsOf(old);
    if (!a) r.fail('pb_hooks/pinn-routes.js', 'route ' + newName + ' is in ROUTES but not registered');
    else if (a !== b) r.fail('pb_hooks/pinn-routes.js', 'former address ' + old + ' (' + (b || 'missing') + ') does not match ' + newName + ' (' + a + ')');
    else n++;
    if (!R.isFormerPath(old.replace(/\{[^}]+\}/g, '1')) || R.isFormerPath(newName.replace(/\{[^}]+\}/g, '1'))) r.fail('pb_hooks/pinn-routes.js', 'isFormerPath is wrong for ' + old + ' / ' + newName);
  });
  // a German-looking route of the core that has no new address (routes of add-ons follow with their own versions)
  const addonHookFiles = new Set();
  try {
    fs.readdirSync(path.join(ROOT, 'addons')).forEach(id => {
      const d = path.join(ROOT, 'addons', id, 'pb_hooks');
      if (fs.existsSync(d)) fs.readdirSync(d).forEach(f => addonHookFiles.add(f));
    });
  } catch (e) { /* no add-ons folder */ }
  routeInfo.forEach(x => {
    if (addonHookFiles.has(path.basename(String(x.at).split(':')[0]))) return;
    // "looks German": the umlaut digraphs only count as their own segment (hyphen or slash boundaries), so English
    // words with "ue" (rescue, due, guest) do not trip the check
    if (/^\/api\/pinn\//.test(x.path) && !R.isFormerPath(x.path.replace(/\{[^}]+\}/g, '1')) && !Object.prototype.hasOwnProperty.call(R.ROUTES || {}, x.path) &&
        /(^|\/|-)(ae|oe|ue)(\/|-|$)|liste|loeschen|speichern|einstellungen|kalender|aufgaben|bereich|muell|zuhause|sitzung|kasse|erweiterung|einrichtung/.test(x.path)) {
      r.fail(x.at, 'route ' + x.path + ' looks German but has no English address in pinn-routes.js');
    }
  });
  r.info(n + ' routes with an English and a former address');
})();

const jsonAt = process.argv.indexOf('--routes-json');
if (jsonAt > 0 && process.argv[jsonAt + 1]) fs.writeFileSync(process.argv[jsonAt + 1], JSON.stringify(routeInfo, null, 1));

// ---------- 3: shared modules load and export what is used ----------
const modFiles = filesIn('pb_hooks', n => n.endsWith('.js') && !n.endsWith('.pb.js'));
const exportsOf = new Map();
modFiles.forEach(file => {
  const name = path.basename(file);
  try { exportsOf.set(name, loadModule(name)); }
  catch (e) { r.fail(rel(file), 'fails while loading: ' + e.message); }
});
const REQ = String.raw`require\(\s*(?:\x60\$\{__hooks\}\/([\w.-]+)\x60|__hooks\s*\+\s*["']\/([\w.-]+)["'])\s*\)`;
let usages = 0;
// End of the block that contains position i (bare code: strings and comments already blanked)
function blockEnd(bare, i) {
  let depth = 0;
  for (let j = i; j < bare.length; j++) {
    if (bare[j] === '{') depth++;
    else if (bare[j] === '}' && --depth < 0) return j;
  }
  return bare.length;
}
filesIn('pb_hooks', n => n.endsWith('.js')).forEach(file => {
  const sc = scan(read(file));
  const code = sc.masked, bare = sc.bare;
  const check = (mods, prop, index) => {
    usages++;
    const known = mods.filter(m => exportsOf.has(m));
    if (!known.length) return; // module missing or not loadable – reported elsewhere
    if (!known.some(m => Object.prototype.hasOwnProperty.call(Object(exportsOf.get(m)), prop))) {
      r.fail(rel(file) + ':' + lineOf(code, index), '"' + prop + '" is not exported by ' + known.join(' / '));
    }
  };
  let m;
  // require(…).name
  const direct = new RegExp(REQ + String.raw`\s*\.\s*([A-Za-z_$][\w$]*)`, 'g');
  while ((m = direct.exec(code))) check([m[1] || m[2]], m[3], m.index);
  // const { a, b: c } = require(…)
  const destr = new RegExp(String.raw`(?:const|let|var)\s+\{([^}]*)\}\s*=\s*` + REQ, 'g');
  while ((m = destr.exec(code))) {
    const mod = m[2] || m[3];
    m[1].split(',').map(x => x.split(':')[0].trim()).filter(Boolean).forEach(prop => check([mod], prop, m.index));
  }
  // x = require(…) (with or without const/let/var)  →  x.name, from there to the end of the block of x
  const bind = new RegExp(String.raw`(?<![\w$.])(?:(const|let|var)\s+)?([A-Za-z_$][\w$]*)\s*=\s*` + REQ + String.raw`(?!\s*\.)`, 'g');
  while ((m = bind.exec(code))) {
    const alias = m[2], mod = m[3] || m[4];
    let scopeFrom = m.index;
    if (!m[1]) { // plain assignment: the variable was declared earlier (let x = null; … x = require(…))
      const decl = bare.slice(0, m.index).search(new RegExp(String.raw`(?:let|var)\s+` + reEscape(alias) + String.raw`\b(?![\s\S]*(?:let|var)\s+` + reEscape(alias) + String.raw`\b)`));
      if (decl >= 0) scopeFrom = decl;
    }
    const end = blockEnd(bare, scopeFrom);
    const use = new RegExp(String.raw`(?<![\w$.])` + reEscape(alias) + String.raw`\s*\.\s*([A-Za-z_$][\w$]*)`, 'g');
    use.lastIndex = m.index + m[0].length;
    let u;
    while ((u = use.exec(bare)) && u.index < end) check([mod], u[1], u.index);
  }
});
r.info(modFiles.length + ' shared modules, ' + usages + ' uses of their exports checked');

// ---------- 4: unit tests ----------
let tests = 0;
function test(label, fn) {
  tests++;
  try { const msg = fn(); if (msg) r.fail('test "' + label + '"', msg); }
  catch (e) { r.fail('test "' + label + '"', e.message); }
}
const eq = (got, want) => (JSON.stringify(got) === JSON.stringify(want) ? '' : 'expected ' + JSON.stringify(want) + ', got ' + JSON.stringify(got));

// Google service account (since 2.7.0): reading the key file and the signature, compared with the crypto module of Node
(function googleService() {
  const crypto = require('crypto');
  const sha256 = t => crypto.createHash('sha256').update(t).digest('hex');
  let lib = null;
  test('pinn-google-service.js loads without touching the server', () => { lib = loadModule('pinn-google-service.js', { $app: forbidden('$app'), $os: forbidden('$os'), $http: forbidden('$http'), $security: { sha256 } }); });
  if (!lib) return;
  const { privateKey, publicKey } = crypto.generateKeyPairSync('rsa', { modulusLength: 2048 });
  const pem = type => privateKey.export({ type, format: 'pem' });
  const email = 'pinn@garden-1.iam.gserviceaccount.com';
  test('jwt() – Google can verify the signature (PKCS#8 and PKCS#1, several texts)', () => eq(['pkcs8', 'pkcs1'].flatMap(t => [0, 1, 2, 3].map(i => {
    const p = lib.jwt({ email: 'a'.repeat(i) + email, key: pem(t) }, 1.8e12 + i * 1000).split('.');
    const body = JSON.parse(Buffer.from(p[1], 'base64url'));
    return p.length === 3 && body.exp - body.iat === 3600 && body.iss === 'a'.repeat(i) + email
      && crypto.verify('sha256', Buffer.from(p[0] + '.' + p[1]), publicKey, Buffer.from(p[2], 'base64url'));
  })), Array(8).fill(true)));
  test('parseFile() – only the key file of a service account', () => {
    const good = { type: 'service_account', client_email: email, private_key: pem('pkcs8'), token_uri: 'https://evil.example' };
    const ok = t => { try { return Object.keys(lib.parseFile(t)).join(); } catch (e) { return 'no'; } };
    return eq([good, { ...good, type: 'authorized_user' }, { ...good, client_email: 'me@gmail.com' }, { ...good, private_key: 'x' }].map(o => ok(JSON.stringify(o))).concat(ok(''), ok('{')), ['email,key', 'no', 'no', 'no', 'no', 'no']);
  });
  test('cleanCalendarId() – address, calendar ID or a link of Google Calendar', () => eq([' me@gmail.com ', 'abc123@group.calendar.google.com', 'https://calendar.google.com/calendar/embed?src=me%40gmail.com&ctz=UTC',
    'https://calendar.google.com/calendar/u/0?cid=' + Buffer.from('me@gmail.com').toString('base64url'), 'https://calendar.google.com/calendar/ical/me%40gmail.com/public/basic.ics', 'hello', '../x@y'].map(lib.cleanCalendarId),
  ['me@gmail.com', 'abc123@group.calendar.google.com', 'me@gmail.com', 'me@gmail.com', 'me@gmail.com', '', '']));
})();

// Community add-ons (since 2.6.0): who made it, languages and countries (pinn-addons.js)
(function communityAddons() {
  let lib = null;
  test('pinn-addons.js loads without touching the server', () => {
    lib = loadModule('pinn-addons.js', { $app: forbidden('$app'), $os: forbidden('$os'), $http: forbidden('$http'), $security: forbidden('$security') });
  });
  if (!lib) return;
  test('cleanAuthor() – nobody can call an add-on one of pinn.', () => eq([lib.cleanAuthor({ name: ' Bob ', github: 'bob-1' }), lib.cleanAuthor('Eve'), lib.cleanAuthor({ name: 'pinn.' }), lib.cleanAuthor({ name: 'Bob', github: 'pinn-shost' }), lib.cleanAuthor({ name: '<b>x</b>' }).name, lib.cleanAuthor(null)],
    [{ name: 'Bob', github: 'bob-1' }, { name: 'Eve', github: '' }, null, null, 'bx/b', null]));
  test('cleanLanguages() / cleanRegions()', () => eq([lib.cleanLanguages(['zh']), lib.cleanLanguages(['en', 'de']), lib.cleanLanguages(undefined), lib.cleanLanguages(lib.LANGS), lib.cleanLanguages(['xx']), lib.cleanRegions(['de', 'AT', 'AT', 'x', 5])],
    [[], ['en'], [], [], ['en'], ['DE', 'AT']]));
  test('cleanManifest() – cleaning a stored manifest again changes nothing (all languages stay all languages)', () => {
    const texts = Object.fromEntries(lib.LANGS.map(l => [l, 'Garden']));
    return eq([lib.LANGS, ['en', 'de'], ['en'], ['zh'], undefined].map(languages => {
      const once = lib.cleanManifest({ id: 'garden', version: '1.0.0', minCore: '2.6.0', name: texts, text: texts, author: { name: 'Bob', github: 'bob' }, languages, regions: ['DE'], link: 'https://github.com/pinn-shost/pinn/discussions/1' }, 'garden');
      const twice = lib.cleanManifest(JSON.parse(JSON.stringify(once)), 'garden');
      return [JSON.stringify(once) === JSON.stringify(twice), twice.languages, lib.fitsProfile(twice, { language: 'zh', country: 'DE' })];
    }), [[true, [], true], [true, ['en'], false], [true, ['en'], false], [true, [], true], [true, [], true]]);
  });
  test('fitsProfile() – hidden for other languages and countries, unless the profile shows all', () => {
    const man = { languages: ['zh', 'en'], regions: ['DE', 'AT'] };
    return eq([{ language: 'zh', country: 'DE' }, { language: 'es', country: 'DE' }, { language: 'zh', country: 'CH' }, { language: 'es', country: 'ES', addonsAnywhere: true }, {}].map(w => lib.fitsProfile(man, w))
      .concat([lib.fitsProfile({ languages: [], regions: [] }, { language: 'es', country: 'ES' }), lib.fitsProfile({ languages: ['en', 'zh'] }, { language: 'zh', country: 'BR' })]),
    [true, false, false, true, true, true, true]);
  });
})();

// The pure manifest rules (pinn-addons-validate.js, since 2.9.9.1): allowedPath decides which files an
// add-on may own, so a path trick there would reach the whole server - and pinn-addons.js must hand on
// the very same functions instead of a second copy that can drift.
(function addonValidate() {
  let v = null, lib = null;
  test('pinn-addons-validate.js loads without touching the server', () => {
    v = loadModule('pinn-addons-validate.js', { $app: forbidden('$app'), $os: forbidden('$os'), $http: forbidden('$http') });
  });
  if (!v) return;
  test('allowedPath() – only an add-on\'s own files, never a way out of its folder', () => eq(
    ['pb_hooks/garden.js', 'pb_hooks/garden.pb.js', 'pb_public/js/garden.js', 'pb_public/css/garden.css',
      'pb_public/i18n/garden.json', 'pb_public/img/garden.svg', 'pb_hooks/Garten.js', 'pb_hooks/sub/garden.js',
      'pb_hooks/../pb_hooks/x.js', 'pb_public/js/../../index.html', 'pb_public/js/garden.png', 'index.html',
      'pb_public/js//garden.js', 'pb_public/js/a b.js', ''].map(p => v.allowedPath(p)),
    [true, true, true, true, true, true, false, false, false, false, false, false, false, false, false]));
  // loadModule gives every sandbox its own copy, so identity would always be false - the guard is that
  // pinn-addons.js keeps no own definition of these six rules and only passes the module on.
  test('pinn-addons.js keeps no second copy of these rules', () => {
    const src = read(path.join(HOOKS, 'pinn-addons.js'));
    return eq(['function allowedPath', 'function cleanAuthor', 'function sameAuthor', 'function cleanLanguages',
      'function cleanRegions', 'function cleanLink', 'function fitsProfile', 'function cleanLangMap']
      .map(n => src.includes(n)), [false, false, false, false, false, false, false, false]);
  });
})();

// The add-on state (pinn-addons-state.js, since 2.9.9.1): the file handling was moved out of pinn-addons.js
// with the paths and functions handed in. Tested here with a file in memory - and with the check that
// readState() really calls back into adoptFormer(), because that call is what takes the 2.0.2 layout over.
(function addonState() {
  let lib = null, file = null, writes = 0, adopts = 0;
  test('pinn-addons-state.js loads without touching the server', () => {
    lib = loadModule('pinn-addons-state.js', { $app: forbidden('$app'), $os: forbidden('$os') });
  });
  if (!lib) return;
  lib.configure({
    F_STATE: '/pb_data/pinn_addons/state.json',
    readJson: () => file,
    writeJson: (p, o) => { file = JSON.parse(JSON.stringify(o)); },
    storeSet: () => { writes++; },
    nowIso: () => '2026-12-30T00:00:00.000Z',
    coreVersion: () => '2.9.9.1',
    idNew: id => (id === 'pinnwand' ? 'board' : id),
    idFormer: id => (id === 'board' ? 'pinnwand' : id),
    installedId: id => id,
  });
  lib.setAdopt(() => { adopts++; });

  test('emptyState() / state() – a known empty shape when there is no file yet', () => eq(
    [lib.emptyState(), lib.state(), lib.readState()],
    [{ v: 2, since: '2.9.9.1', created: '2026-12-30T00:00:00.000Z', addons: {}, deleted: {}, carved: {} },
      { v: 2, since: '2.9.9.1', created: '2026-12-30T00:00:00.000Z', addons: {}, deleted: {}, carved: {} }, null]));
  test('readState() – takes the old layout over before it answers (adoptFormer via setAdopt)', () => {
    const before = adopts;
    lib.readState();
    return eq(adopts - before, 1);
  });
  test('state() – missing sub objects are filled, isOn() is on for unknown add-ons', () => {
    file = { addons: { board: { on: false } } };
    const s = lib.state();
    return eq([s.deleted, s.carved, lib.isOn('board'), lib.isOn('unknown'), file.addons.board.on],
      [{}, {}, false, true, false]);
  });
  test('stateEntry() – found under the English ID, the former ID and the stored ID', () => eq(
    [lib.stateEntry(file, 'board'), lib.stateEntry(file, 'pinnwand'), lib.stateEntry(file, 'garden'), lib.stateEntry(null, 'board')],
    [{ on: false }, { on: false }, null, null]));
  test('saveState() – writes the file and remembers the time', () => {
    const before = writes;
    lib.saveState({ v: 2, addons: { garden: { on: true } }, deleted: {}, carved: {} });
    return eq([writes - before, file.addons.garden.on], [1, true]);
  });
  test('stateToNew() – the 2.0.2 file with German keys becomes the English one', () => eq(
    lib.stateToNew({ seit: '1.170.0', angelegt: 'A', geloescht: { x: 1 }, ausgegliedert: { pinnwand: '2.0.0' },
      addons: { pinnwand: { an: false, quelle: 'katalog', am: 'B', ausstehend: true } } }),
    { since: '1.170.0', created: 'A', deleted: { x: 1 }, carved: { board: '2.0.0' },
      addons: { pinnwand: { on: false, source: 'catalog', at: 'B', pending: true } }, v: 2 }));
})();

if (!exists(path.join(HOOKS, 'pinn-system.js'))) {
  r.fail('pb_hooks/pinn-system.js', 'missing');
} else {
  let sys = null;
  test('pinn-system.js loads without touching the server', () => {
    sys = loadModule('pinn-system.js', { $app: forbidden('$app'), $os: forbidden('$os'), $http: forbidden('$http'), $security: forbidden('$security') });
  });
  if (sys) {
    // Version compare: 1 = first is newer, -1 = older, 0 = same
    const cases = [
      ['1.100.0', '1.99.0', 1], ['1.99.0', '1.100.0', -1], ['v1.100.0', '1.99.0', 1], ['1.102.0', 'v1.102.0', 0],
      ['1.102.0', '1.101.0', 1], ['1.101.1', '1.101.0', 1], ['2.0.0', '1.999.9', 1], ['1.24', '1.23.9', 1],
      ['1.100.0-beta.1', '1.99.0', 1], ['1.100.0-beta.1', '1.100.0', -1], ['1.100.0', '1.100.0-rc.1', 1],
      ['1.67.0-beta.2', '1.67.0-beta.10', -1], ['1.67.0-rc.1', '1.67.0-beta.9', 1], ['1.67.0-beta.1', '1.67.0-beta.1', 0],
    ];
    test('compareVersions() – version compare of the update check', () => cases
      .map(([a, b, want]) => { const got = sys.compareVersions(a, b); return got === want ? '' : a + ' vs ' + b + ': expected ' + want + ', got ' + got; })
      .filter(Boolean).join('; '));

    // Automatic updates (since 1.138.0): when is a run due, next planned run, clean-up of a stored setting
    // Without a zone table from a profile, times use the server default zone Asia/Shanghai (UTC+8, no DST all year)
    const cst = (y, mo, d, h, m) => new Date(Date.UTC(y, mo, d, h, m) - 8 * 3600000);
    const mon = (h, m) => cst(2026, 10, 9, h, m);   // Monday 9 Nov 2026, 04:00 CST = previous day 20:00 UTC
    const plan = (o) => Object.assign({ on: true, rhythm: 'daily', day: 1, time: '04:30', last: null }, o || {});
    test('autoDue() – due from the chosen time for three hours, once a day (default Asia/Shanghai)', () => [
      ['before the time', sys.autoDue(plan(), mon(4, 29)), false],
      ['at the time', sys.autoDue(plan(), mon(4, 30)), true],
      ['end of the window', sys.autoDue(plan(), mon(7, 29)), true],
      ['after the window', sys.autoDue(plan(), mon(7, 30)), false],
      ['already done today', sys.autoDue(plan({ last: { date: '2026-11-09', result: 'none' } }), mon(5, 0)), false],
      ['done yesterday', sys.autoDue(plan({ last: { date: '2026-11-08', result: 'none' } }), mon(5, 0)), true],
      ['switched off', sys.autoDue(plan({ on: false }), mon(5, 0)), false],
      ['weekly, right day', sys.autoDue(plan({ rhythm: 'weekly', day: 1 }), mon(5, 0)), true],
      ['weekly, other day', sys.autoDue(plan({ rhythm: 'weekly', day: 3 }), mon(5, 0)), false],
      ['window ends at midnight', sys.autoDue(plan({ time: '23:30' }), mon(23, 59)), true],
      ['summer (no DST in China), at the time', sys.autoDue(plan(), cst(2026, 6, 6, 4, 30)), true],
      ['summer (no DST in China), before the time', sys.autoDue(plan(), cst(2026, 6, 6, 4, 29)), false],
      ['UTC 20:40 on Nov 8 is 04:40 on Nov 9 in Shanghai', sys.autoDue(plan(), new Date(Date.UTC(2026, 10, 8, 20, 40))), true],
      ['UTC 03:40 is 11:40 in Shanghai (outside window)', sys.autoDue(plan(), new Date(Date.UTC(2026, 10, 9, 3, 40))), false],
      ['saved before the time, same day', sys.autoDue(plan({ time: '14:00', saved: mon(13, 50).getTime() }), mon(14, 0)), true],
      ['saved after the time, same day', sys.autoDue(plan({ time: '14:00', saved: mon(14, 10).getTime() }), mon(14, 15)), false],
      ['saved after the time, next day', sys.autoDue(plan({ time: '14:00', saved: mon(14, 10).getTime() }), cst(2026, 10, 10, 14, 0)), true],
    ].map(([label, got, want]) => (got === want ? '' : label + ': expected ' + want + ', got ' + got)).filter(Boolean).join('; '));
    test('autoNext() – next planned run', () => {
      const d = sys.autoNext(plan(), mon(5, 0));
      const w = sys.autoNext(plan({ rhythm: 'weekly', day: 3 }), mon(5, 0));
      const s = sys.autoNext(plan(), cst(2026, 6, 6, 5, 0));
      const t = sys.autoNext(plan({ time: '14:00' }), mon(13, 0));
      const u = sys.autoNext(plan({ time: '14:00', last: { date: '2026-11-09', result: 'none' } }), mon(13, 0));
      return eq([d && d.getTime(), w && w.getTime(), s && s.getTime(), t && t.getTime(), u && u.getTime(), sys.autoNext(plan({ on: false }), mon(5, 0))],
        [cst(2026, 10, 10, 4, 30).getTime(), cst(2026, 10, 11, 4, 30).getTime(), cst(2026, 6, 7, 4, 30).getTime(),
          cst(2026, 10, 9, 14, 0).getTime(), cst(2026, 10, 10, 14, 0).getTime(), null]);
    });
    // Since 1.146.0: time zone table from the app (here New York: EST -300 until 14 Mar 2027 07:00 UTC, then EDT -240)
    const nyZone = { zone: 'America/New_York', transitions: [[Math.floor(Date.UTC(2026, 10, 1, 6) / 1000), -300], [Math.floor(Date.UTC(2027, 2, 14, 7) / 1000), -240]], until: Math.floor(Date.UTC(2029, 10, 1) / 1000) };
    test('autoDue() – time zone of the region (New York)', () => [
      ['04:30 New York in winter = 09:30 UTC', sys.autoDue(sys.autoClean(plan(nyZone)), new Date(Date.UTC(2026, 10, 9, 9, 30))), true],
      ['04:30 Berlin is not due', sys.autoDue(sys.autoClean(plan(nyZone)), new Date(Date.UTC(2026, 10, 9, 3, 30))), false],
      ['04:30 New York in summer = 08:30 UTC', sys.autoDue(sys.autoClean(plan(nyZone)), new Date(Date.UTC(2027, 5, 1, 8, 30))), true],
      ['broken table is dropped', !!sys.autoClean(plan({ zone: 'a b', transitions: [[1, 5000]] })).zone, false],
    ].map(([label, got, want]) => (got === want ? '' : label + ': expected ' + want + ', got ' + got)).filter(Boolean).join('; '));
    // Profiles with an explicit zone table (e.g. a family member abroad) still follow DST of that table
    const deZone = { zone: 'Europe/Berlin', transitions: [[Math.floor(Date.UTC(2026, 9, 25, 1) / 1000), 60], [Math.floor(Date.UTC(2027, 2, 28, 1) / 1000), 120]], until: Math.floor(Date.UTC(2029, 9, 28, 1) / 1000) };
    test('autoDue() – explicit time zone table with DST (Europe/Berlin)', () => [
      ['04:30 Berlin in winter = 03:30 UTC', sys.autoDue(sys.autoClean(plan(deZone)), new Date(Date.UTC(2026, 10, 9, 3, 30))), true],
      ['03:29 UTC is 04:29 in Berlin (one minute before window)', sys.autoDue(sys.autoClean(plan(deZone)), new Date(Date.UTC(2026, 10, 9, 3, 29))), false],
      ['04:30 Berlin in summer = 02:30 UTC', sys.autoDue(sys.autoClean(plan(deZone)), new Date(Date.UTC(2027, 5, 1, 2, 30))), true],
    ].map(([label, got, want]) => (got === want ? '' : label + ': expected ' + want + ', got ' + got)).filter(Boolean).join('; '));
    test('autoClean() – broken values fall back to the defaults', () => eq(
      sys.autoClean({ on: 'yes', rhythm: 'x', day: 9, time: '25:99', last: { result: 'boom' } }),
      { on: false, rhythm: 'daily', day: 1, time: '04:30', saved: 0, last: null }));
    // A file stored before 2.0.0 (German keys and values) is understood (stage F2c)
    test('autoClean() – a plan stored before 2.0.0', () => eq(
      sys.autoClean({ an: true, rhythmus: 'woechentlich', tag: 3, zeit: '05:15', gespeichert: 7,
        letzter: { datum: '2026-11-09', zeit: 9, ergebnis: 'keine', version: '1.2.3', code: 'beschaeftigt', jobId: 'x' } }),
      { on: true, rhythm: 'weekly', day: 3, time: '05:15', saved: 7,
        last: { date: '2026-11-09', time: 9, result: 'none', version: '1.2.3', code: 'busy', jobId: 'x' } }));

    // installedVersion() reads APP_VERSION from the built pb_public/index.html
    const indexFile = path.join(ROOT, 'pb_public', 'index.html');
    const versionFile = path.join(ROOT, 'src', 'version.txt');
    if (exists(indexFile) && exists(versionFile)) {
      test('installedVersion() finds the version of src/version.txt in pb_public/index.html', () => {
        const html = fs.readFileSync(indexFile, 'utf8');
        const store = new Map();
        const s2 = loadModule('pinn-system.js', {
          $os: { stat: () => { throw new Error('no stat in the test'); }, readFile: p => { if (p !== '/pb_public/index.html') throw new Error('unexpected file ' + p); return html; } },
          $app: { store: () => ({ get: k => store.get(k), set: (k, v) => store.set(k, v) }) },
          require: () => { throw new Error('use the fallback'); },
        });
        return eq(s2.installedVersion(), read(versionFile).trim());
      });
    }
  }
}
// ---------- 5: database schema (pinn-schema.js) ----------
if (!exists(path.join(HOOKS, 'pinn-schema.js'))) {
  r.fail('pb_hooks/pinn-schema.js', 'missing');
} else {
  const schemaCode = read(path.join(HOOKS, 'pinn-schema.js'));
  const listed = new Set((schemaCode.match(/\$\{__hooks\}\/(pinn-[\w-]+\.js)/g) || []).map(x => x.split('/').pop()));
  modFiles.forEach(file => {
    const name = path.basename(file);
    if (name === 'pinn-schema.js') return;
    const bare = scan(read(file)).bare;
    if (/\bnew\s+Collection\s*\(|\.fields\.add\s*\(/.test(bare) && !listed.has(name)) {
      r.fail(rel(file), 'creates collections or fields but is not part of the start-up checks in pb_hooks/pinn-schema.js');
    }
  });

  // A simulated database: collections by name, records of "pinn_schema", a store, the error log
  function fakeDb(names, applied) {
    const cols = new Set(names);
    const rows = (applied || []).map(v => ({ version: v }));
    const store = new Map();
    const log = [];
    const calls = [];
    const stub = label => new Proxy({}, { get: (t, fn) => () => { calls.push(label + '.' + String(fn)); return true; } });
    const modules = {};
    const globals = {
      $app: {
        store: () => ({ get: k => store.get(k), set: (k, v) => store.set(k, v) }),
        findCollectionByNameOrId: n => { if (!cols.has(n)) throw new Error('missing'); return { name: n }; },
        findRecordsByFilter: (n) => { if (n !== 'pinn_schema' || !cols.has(n)) throw new Error('missing'); return rows.map(x => ({ get: k => x[k] })); },
        save: x => { if (x && x.__col) rows.push(Object.assign({}, x.data)); else if (x && x.name) cols.add(x.name); },
      },
      Collection: function (def) { Object.assign(this, def); },
      Record: function () { this.__col = true; this.data = {}; this.set = (k, v) => { this.data[k] = v; }; },
      console: { log: () => {} },
      require: id => {
        const n = String(id).split('/').pop();
        if (n === 'pinn-errorlog.js') {
          return new Proxy({}, { get: (t, fn) => (...a) => { if (fn === 'error' || fn === 'warning') log.push(fn + ': ' + a[1]); calls.push('pinn-errorlog.js.' + String(fn)); return true; } });
        }
        if (n === 'pinn-system.js') return { installedVersion: () => '9.9.9', ensureSchema: () => { calls.push('pinn-system.js.ensureSchema'); } };
        // the table of former names (2.0.0) is plain data – the real module
        if (n === 'pinn-former.js') return modules[n] || (modules[n] = loadModule('pinn-former.js', {}));
        return modules[n] || (modules[n] = stub(n));
      },
    };
    return { globals, cols, rows, store, log, calls, modules };
  }
  let lib = null;
  test('pinn-schema.js loads without touching the server', () => {
    lib = loadModule('pinn-schema.js', { $app: forbidden('$app'), $os: forbidden('$os'), require: () => { throw new Error('require while loading'); } });
  });
  if (lib) {
    test('MIGRATIONS: versions 1, 2, 3 … in order, each with a name and an up() function', () => {
      const bad = [];
      lib.MIGRATIONS.forEach((m, i) => {
        if (m.version !== i + 1) bad.push('position ' + (i + 1) + ' has version ' + m.version);
        if (!m.name || typeof m.name !== 'string') bad.push('version ' + m.version + ' has no name');
        if (typeof m.up !== 'function') bad.push('version ' + m.version + ' has no up()');
      });
      if (lib.latest() !== lib.MIGRATIONS.length) bad.push('latest() is ' + lib.latest());
      return bad.join('; ');
    });
    const all = lib.BASELINE_COLLECTIONS;
    test('fresh database: all checks in order, then every step once, recorded', () => {
      const db = fakeDb(all);
      const s2 = loadModule('pinn-schema.js', db.globals);
      const st = s2.ensureCurrent();
      const order = db.calls.filter(c => !c.startsWith('pinn-errorlog.js.error')).map(c => c.split('.js.')[0]);
      if (order[0] !== 'pinn-errorlog' || order[1] !== 'pinn-users') return 'checks start with ' + order.slice(0, 2).join(', ');
      if (order.indexOf('pinn-finance') > order.indexOf('pinn-funds')) return 'pinn-finance must come before pinn-funds';
      if (!db.cols.has('pinn_schema')) return 'collection pinn_schema not created';
      return eq({ ok: st.ok, version: st.version, rows: db.rows.map(x => x.version), app: db.rows[0] && db.rows[0].app }, { ok: true, version: lib.latest(), rows: lib.MIGRATIONS.map(m => m.version), app: '9.9.9' });
    });
    test('second call and second start: nothing runs again', () => {
      const db = fakeDb(all.concat('pinn_schema'), lib.MIGRATIONS.map(m => m.version));
      const s2 = loadModule('pinn-schema.js', db.globals);
      s2.ensureCurrent();
      const n = db.calls.length;
      const st = s2.ensureCurrent();
      if (db.calls.length !== n) return 'second ensureCurrent() ran again';
      return eq({ ok: st.ok, version: st.version, rows: db.rows.length }, { ok: true, version: lib.latest(), rows: lib.MIGRATIONS.length });
    });
    test('step 1 with a missing collection: not recorded, reported, retried on the next start', () => {
      const db = fakeDb(all.filter(n => n !== 'ortung'));
      const st = loadModule('pinn-schema.js', db.globals).ensureCurrent();
      if (st.ok || st.step !== 1 || db.rows.length) return 'expected a failed step 1, got ' + JSON.stringify(st);
      if (!db.log.some(l => l.includes('ortung'))) return 'error log does not name the missing collection';
      db.cols.add('ortung'); db.store.clear();
      const st2 = loadModule('pinn-schema.js', db.globals).ensureCurrent();
      return eq({ ok: st2.ok, rows: db.rows.length }, { ok: true, rows: lib.MIGRATIONS.length });
    });
    test('database newer than the code: no step runs, warning in the error log', () => {
      const db = fakeDb(all.concat('pinn_schema'), [1, 999]);
      const st = loadModule('pinn-schema.js', db.globals).ensureCurrent();
      if (!st.newer || st.version !== 999) return 'expected newer with version 999, got ' + JSON.stringify(st);
      if (db.rows.length !== 2) return 'a step ran on a newer database';
      return db.log.some(l => l.startsWith('warning')) ? '' : 'no warning in the error log';
    });
    test('a failing check is reported but does not stop the other checks or the steps', () => {
      const db = fakeDb(all);
      db.modules['pinn-residence.js'] = { ensureSchema: () => { throw new Error('kaputt'); } };
      const st = loadModule('pinn-schema.js', db.globals).ensureCurrent();
      if (!db.calls.some(c => c.startsWith('pinn-trash.js'))) return 'checks after the failing one did not run';
      return eq({ ok: st.ok, checks: st.checks, rows: db.rows.length, logged: db.log.some(l => l.includes('kaputt')) }, { ok: false, checks: ['residence'], rows: lib.MIGRATIONS.length, logged: true });
    });
  }
}

// Push texts of the server: patterns → text keys of pb_public/i18n (since 1.117.0)
if (exists(path.join(HOOKS, 'pinn-pushtext.js'))) {
  let pt = null;
  const memStore = new Map();
  test('pinn-pushtext.js loads and reads the language files next to the hooks', () => {
    pt = loadModule('pinn-pushtext.js', {
      $os: { readFile: p => { if (String(p).startsWith('/pb_public')) throw new Error('not in a container'); return fs.readFileSync(p); } },
      toString: b => (Buffer.isBuffer(b) ? b.toString('utf8') : String(b)),
      $app: { store: () => ({ get: k => memStore.get(k), set: (k, v) => memStore.set(k, v), remove: k => memStore.delete(k) }) },
    });
    return pt.tk('zh', 'push.sos.title', { name: 'Anna' }) === 'SOS：Anna 需要帮助！' ? '' : 'push.sos.title not found in zh.i18n.js';
  });
  if (pt) {
    test('push messages in Chinese (plural forms, names, dates)', () => {
      const m = { tag: 'sos-1', titel: 'SOS: Anna braucht Hilfe!', text: 'Deine Familie wurde alarmiert (1 Gerät) und sieht deinen Standort.' };
      const t = { tag: 'termin-1', titel: 'Zahnarzt um 14:30', text: 'In 15 Minuten · mit Anna, Ben und Carla' };
      return eq([pt.translateFor('zh', 'familie', m).text, pt.translateFor('zh', 'familie', t).text, pt.translateFor('zh', 'familie', { tag: 'tagesuebersicht-1', titel: 'Mo, 03.11. 09:00' }).titel],
        ['你的家人已收到提醒（1 台设备），并能看到你的位置。', '15 分钟后 · 与 Anna, Ben和Carla', '周一 11月3日 09:00']);
    });
    test('a former language such as German falls back to Chinese', () => {
      const m = { tag: 'sos-1', titel: 'SOS: Anna braucht Hilfe!', text: 'Deine Familie wurde alarmiert (1 Gerät) und sieht deinen Standort.' };
      return eq(pt.translateFor('de', 'familie', m).text, '你的家人已收到提醒（1 台设备），并能看到你的位置。');
    });
    test('flat share: the "#wg" variant is used, texts without a pattern keep their words', () => {
      const m = { tag: 'sos-1', titel: 'Dein Hilferuf wurde gesendet', text: 'Deine Familie wurde alarmiert (2 Geräte) und sieht deinen Standort.' };
      const r = pt.translateFor('zh', 'wg', m);
      return eq([r.titel, r.text], ['你的求救已发送', '合租已收到提醒（2 台设备），并能看到你的位置。']);
    });
    test('security warning with visitor details (since 1.152.0) is translated line by line', () => {
      const m = { tag: 'sicherheit-ipsperre-server', titel: '🚨 Sicherheitswarnung', text: 'Viele falsche Anmeldeversuche von einer Adresse – sie ist vorübergehend gesperrt.\nAdresse: 203.0.113.7 (aus dem Internet)\nGerät: iPhone · Safari\nVersuche: 20\nAlle Angaben im Fehlerprotokoll (Sicherheit).' };
      const r = pt.translateFor('zh', 'familie', m);
      const z = pt.translateFor('zh', 'familie', m);
      return eq([r.titel, r.text], ['🚨 安全警告', '同一地址多次登录失败——已暂时封锁。\n地址：203.0.113.7（来自互联网）\n设备：iPhone · Safari\n尝试次数：20\n完整信息见错误日志（安全）。']);
    });
    test('update notice for admins (since 1.118.1) is translated', () => {
      const m = { tag: 'update-1.119.0', titel: '🆕 pinn. 1.119.0 ist da', text: 'Installiert ist 1.118.1. Antippen, um das Update unter Einstellungen → System zu installieren.' };
      const r = pt.translateFor('zh', 'familie', m);
      return eq([r.titel, r.text], ['🆕 pinn. 1.119.0 已发布', '当前版本：1.118.1。点按即可在 设置 → 系统 中安装更新。']);
    });
    test('push messages in Chinese (plural forms, dates, names, flat share terms)', () => {
      const sos = n => pt.translateFor('zh', 'familie', { tag: 'sos-1', titel: 'SOS: Anna braucht Hilfe!', text: 'Deine Familie wurde alarmiert (' + n + ' Gerät' + (n === 1 ? '' : 'e') + ') und sieht deinen Standort.' });
      const pantry = pt.translateFor('zh', 'familie', { tag: 'vorrat-1', titel: '3 Vorrats-Artikel laufen bald ab', text: 'Milch (in 2 Tagen) · Joghurt (seit 21 Tagen abgelaufen) · Käse (seit gestern abgelaufen)' });
      const day = pt.translateFor('zh', 'familie', { tag: 'tagesuebersicht-1', titel: 'Mo, 03.11. 09:00', text: 'Mittag: Pizza' });
      const board = pt.translateFor('zh', 'familie', { tag: 'pinnwand-1', titel: 'Noch 21 Tage – Urlaub', text: 'Einfach so. 💛' });
      const ev = pt.translateFor('zh', 'familie', { tag: 'termin-1', titel: 'Zahnarzt um 14:30', text: 'In 15 Minuten · mit Anna, Ben und Carla' });
      const kid = pt.translateFor('zh', 'familie', { tag: 'kind-1', titel: 'Max hat alles geschafft! 🏆', text: 'Alle Aufgaben für heute Abend sind erledigt – zuletzt „Zähne putzen“.' });
      const wg = pt.translateFor('zh', 'wg', { tag: 'sos-1', titel: 'x', text: 'Kein Gerät deiner Familie ist für Push angemeldet – bitte zusätzlich anrufen (112).' });
      return eq([sos(1).text, sos(3).text, sos(5).text, pantry.titel, pantry.text, day.titel, board.titel, ev.titel, kid.titel, wg.text],
        ['你的家人已收到提醒（1 台设备），并能看到你的位置。', '你的家人已收到提醒（3 台设备），并能看到你的位置。', '你的家人已收到提醒（5 台设备），并能看到你的位置。',
          '3 项储藏物品即将过期', 'Milch（2 天后） · Joghurt（21 天前已过期） · Käse（昨天已过期）', '周一 11月3日 09:00', '还有 21 天 – Urlaub', 'Zahnarzt 14:30', 'Max 全部完成了！🏆', '你合租中没有任何设备注册了通知——请同时拨打电话（112）。']);
    });
    test('push messages of the add-on "board" (Chinese since 3.0, tags board-…) pass through in Chinese', () => {
      const r1 = pt.translateFor('zh', 'family', { tag: 'board-reply-n1', title: '💬 Anna 回复了', text: '“牛奶” – 好' });
      const r2 = pt.translateFor('zh', 'family', { tag: 'board-n1', title: '📌 Anna 钉上了一些东西', text: '点按查看。' });
      const r3 = pt.translateFor('zh', 'family', { tag: 'board-vote-n1', title: '📊 新的投票', text: 'Ben 投了票——“Pizza?”' });
      const r4 = pt.translateFor('zh', 'family', { tag: 'board-reminder-n1', title: '⏰ 来自留言板的提醒', text: '来自留言板的提醒' });
      return eq([r1.title || r1.titel, r2.title || r2.titel, r2.text, r3.title || r3.titel, r3.text, r4.text],
        ['💬 Anna 回复了', '📌 Anna 钉上了一些东西', '点按查看。', '📊 新的投票', 'Ben 投了票——“Pizza?”', '来自留言板的提醒']);
    });
    test('the Chinese language file keeps every push key with its own text', () => {
      const push = new Set((fs.readFileSync(path.join(ROOT, 'pb_public/i18n/zh.i18n.js'), 'utf8').match(/^  "push\.[^"#]+":/gm) || []).map(x => x.replace(/^\s*"|":$/g, '')));
      return push.size >= 150 ? '' : 'only ' + push.size + ' push keys in zh.i18n.js';
    });
    test('every key of the push patterns exists in every language file', () => {
      const keys = new Set();
      pt.GROUPS.forEach(g => g.rules.forEach(rule => { if (typeof rule[1] === 'string') keys.add(rule[1]); }));
      pt.SHARED.forEach(rule => { if (typeof rule[1] === 'string') keys.add(rule[1]); });
      Object.keys(pt.EXACT).forEach(w => keys.add(pt.EXACT[w]));
      const langs = ['zh'];
      const missing = [];
      keys.forEach(k => langs.forEach(l => { if (pt.tk(l, k, { n: 2 }, false) === null) missing.push(l + ':' + k); }));
      return missing.length ? 'missing ' + missing.slice(0, 5).join(', ') : '';
    });
  }
}

// Voice control (pinn-voice.js of the add-on "voice"): Chinese only since the localization - the recognition layer keeps the older languages' word lists, but answers come from zh
if (exists(path.join(HOOKS, 'pinn-voice.js'))) {
  let vs = null;
  test('pinn-voice.js loads and still parses German, English and Chinese sentences', () => {
    vs = loadModule('pinn-voice.js', {});
    return eq([vs.intentOf('Milch und Eier auf die Einkaufsliste').kind, vs.intentOf('Add milk and eggs to the shopping list').items.length, vs.intentOf('把牛奶和鸡蛋加到购物清单').items.length], ['shop', 2, 2]);
  });
  if (vs) {
    // Chinese since the localization: add, read the list, task, day overview, answer texts
    test('voice control in zh: add, quantities, read the list, task, day overview, help, answer texts', () => {
      const bad = [];
      const cs = vs.cleanSentence;
      const items = r => (r.items || []).map(x => (x.qty ? x.qty + ' ' : '') + x.name).join('|');
      const add = vs.intentOf(cs('把两包意大利面加到超市清单'));
      if (add.kind !== 'shop' || items(add) !== '2包 意大利面') bad.push('add ' + JSON.stringify(add));
      if (vs.intentOf(cs('购物清单上有什么？')).kind !== 'list') bad.push('list');
      const t = vs.intentOf(cs('提醒我明天把垃圾桶拿出去'));
      if (t.kind !== 'task' || !t.iso || !t.rest) bad.push('task ' + JSON.stringify(t));
      const d = vs.intentOf(cs('今天有什么安排？'));
      if (d.kind !== 'day' || d.offset !== 0) bad.push('day ' + JSON.stringify(d));
      if (vs.intentOf(cs('把两床被子放到购物清单')).items[0].name !== '被子') bad.push('quantities');
      if (vs.intentOf(cs('说点别的什么')).kind !== 'help') bad.push('help');
      // answer texts: zh exists and every placeholder used by a zh text is a known one
      const L = vs.texts.zh;
      if (!L) bad.push('texts zh');
      else Object.keys(L).forEach(k => { if (typeof L[k] === 'string') { const m = L[k].match(/\{(\w)\}/g) || []; m.forEach(p => { if (!/^\{[lNPidnteowm]\}$/.test(p)) bad.push('zh ' + k + ' placeholder ' + p); }); } });
      if (!vs.widgetTexts.zh) bad.push('widget texts zh');
      return bad.length ? 'wrong: ' + bad.join(', ') : '';
    });
    test('voice control still parses the older European sentences (recognition layer kept)', () => {
      const bad = [];
      const cs = vs.cleanSentence;
      const items = r => (r.items || []).map(x => (x.qty ? x.qty + ' ' : '') + x.name).join('|');
      const a = vs.intentOf('Добавь молоко и яйца в список покупок');
      const b = vs.intentOf('Zet twee pakken pasta op het lijstje van Albert Heijn');
      const c = vs.intentOf('Aggiungi latte e uova alla lista della spesa');
      if (a.kind !== 'shop' || a.items.map(x => x.name).join() !== 'Молоко,Яйца') bad.push('ru add ' + JSON.stringify(a));
      if (b.kind !== 'shop' || items(b) !== '2 pakken Pasta') bad.push('nl add ' + JSON.stringify(b));
      if (c.kind !== 'shop' || items(c) !== 'Latte|Uova') bad.push('it add ' + JSON.stringify(c));
      if (vs.intentOf(cs('Was steht auf der Einkaufsliste?')).kind !== 'list') bad.push('de list');
      if (vs.intentOf(cs('What\'s on the shopping list?')).kind !== 'list') bad.push('en list');
      return bad.length ? 'wrong: ' + bad.join(', ') : '';
    });
    test('voice control still parses tr, pl, uk quantities and list names (recognition layer kept)', () => {
      const bad = [];
      const cs = vs.cleanSentence;
      const items = r => (r.items || []).map(x => (x.qty ? x.qty + ' ' : '') + x.name).join('|');
      // [sentence, language of the profile, expected items, expected list name]
      const addCases = [
        ['Süt ve yumurtayı alışveriş listesine ekle', 'tr', 'Süt|Yumurta', ''], ['Migros listesine iki paket makarna ekle', 'tr', '2 paket Makarna', 'Migros'],
        ['Listeye 2 litre süt ekle', 'tr', '2 l Süt', ''], ['Bize ekmek almamız lazım', 'tr', 'Ekmek', ''], ['İki kilo elma satın al', 'tr', '2 kg Elma', ''],
        ['Dodaj mleko i jajka do listy zakupów', 'pl', 'Mleko|Jajka', ''], ['Dodaj dwie butelki mleka do listy zakupów w Biedronce', 'pl', '2 butelki Mleko', 'Biedronce'],
        ['Dodaj do listy zakupów chleb', 'pl', 'Chleb', ''], ['Wpisz 2 kg jabłek na listę Lidl', 'pl', '2 kg Jabłka', 'Lidl'], ['Potrzebujemy mleka i jajek', 'pl', 'Mleko|Jajka', ''],
        ['Додай молоко і яйця до списку покупок', 'uk', 'Молоко|Яйця', ''], ['Додай два пакети макаронів до списку Сільпо', 'uk', '2 пакети Макарони', 'Сільпо'],
        ['Запиши 2 літри молока у список покупок', 'uk', '2 л Молоко', ''], ['Купи хліб і молоко', 'uk', 'Хліб|Молоко', ''], ['Нам потрібно молоко та яйця', 'uk', 'Молоко|Яйця', ''],
        ['Hey Siri, pinn: Dodaj masło do listy zakupów', 'pl', 'Masło', ''],
      ];
      addCases.forEach(c => { const r = vs.intentOf(cs(c[0]), c[1]); if (r.kind !== 'shop' || items(r) !== c[2] || (r.store || '') !== c[3]) bad.push('add ' + c[0] + ' -> ' + JSON.stringify(r)); });
      if (vs.intentOf(cs('Migros listesinde neler var?'), 'tr').store !== 'migros' || vs.intentOf(cs('Co jest na liście Lidl?'), 'pl').store !== 'lidl' || vs.intentOf(cs('Що в списку Сільпо?'), 'uk').store !== 'сільпо') bad.push('list name');
      return bad.length ? 'wrong: ' + bad.join(', ') : '';
    });
    // Widget data (since 1.140.0, ticking off since 1.141.0): zh widget texts, a wrong link is refused, the route exists
    test('widget data: zh texts, wrong link refused (403), route GET /api/pinn/widget', () => {
      const bad = [];
      const W = vs.widgetTexts.zh;
      if (!W) bad.push('texts zh');
      else ['shop', 'events', 'tasks', 'none', 'empty', 'more', 'household', 'finish'].forEach(k => { if (!W[k]) bad.push('zh.' + k); });
      if (W && !/\{n\}/.test(W.more)) bad.push('zh more');
      const r = vs.widgetData('zu-kurz', 'heute', 'json');
      if (r.ok !== false || r.status !== 403) bad.push('wrong link');
      if (!routes.has('GET /api/pinn/widget')) bad.push('route');
      // Ticking off from the widget (since 1.141.0): wrong link refused, bad kind refused, route exists
      if (vs.widgetTick('zu-kurz', 'task', 'abc123', true).status !== 403) bad.push('tick wrong link');
      if (!routes.has('POST /api/pinn/widget/abhaken')) bad.push('tick route');
      return bad.length ? 'wrong: ' + bad.join(', ') : '';
    });
  }
}

// This fork (Chinese only): language of requests, emergency numbers, map language and the only weather source (QWeather)
(function forkZhOnly() {
  // --- Language: Chinese only, outbound requests ask for Chinese; the country of the profile is still read
  let lang = null;
  test('pinn-lang.js loads without the server', () => {
    lang = loadModule('pinn-lang.js', { $app: forbidden('$app'), $os: forbidden('$os'), $http: forbidden('$http') });
  });
  if (lang) {
    const prof = { get: k => (k === 'design_settings' ? { values: { country: 'cn' } } : undefined), getString: () => '', collection: () => ({ name: 'profiles' }) };
    const other = { get: () => ({ values: { country: 'deutschland' } }) };
    test('pinn-lang.js – Chinese only: former languages fall back to Chinese, country still read from the profile', () => eq([
      lang.cleanLang('zh-Hans'), lang.cleanLang('zh_CN'), lang.cleanLang('de'), lang.cleanLang('en-GB'), lang.cleanLang(null),
      lang.langOfUser({ get: () => ({ values: { language: 'de', country: 'DE' } }) }), lang.langOfFamily('fam-1'), lang.langForRequest(null, 'fam-1'), lang.localeOf('de'),
      lang.acceptLanguage('de'), lang.langOfAuth({ auth: prof }), lang.langOfAuth({ auth: { collection: () => ({ name: 'admins' }) } }), lang.langOfAuth(null),
      lang.countryOfUser(prof), lang.countryOfUser(other),
    ], ['zh', 'zh', '', '', '', 'zh', 'zh', 'zh', 'zh-CN', 'zh-CN,zh;q=0.9,en;q=0.6', 'zh', '', '', 'CN', '']));
  }

  // --- Map: address search and short addresses ask for Chinese names, whatever language the caller passes
  let mp = null;
  const mapCalls = [], mapStore = new Map();
  test('pinn-map.js loads with a stub for the map service', () => {
    mp = loadModule('pinn-map.js', {
      $app: { store: () => ({ get: k => mapStore.get(k), set: (k, v) => mapStore.set(k, v) }) },
      $http: {
        send: o => {
          mapCalls.push(o);
          const u = String(o.url);
          return { statusCode: 200, raw: JSON.stringify(u.includes('/search?') ? [{ display_name: '北京市', lat: '39.9', lon: '116.4' }] : { address: { road: '长安街', house_number: '1', city: '北京市', postcode: '100000' } }) };
        },
      },
      $os: forbidden('$os'),
    });
  });
  if (mp) {
    test('map search: accept-language zh in URL and header, no former language leaks into the request', () => {
      const r = mp.search('北京', NaN, NaN, 'de');
      const c = mapCalls[0] || {};
      const u = String(c.url);
      return eq([r.results.length, r.results[0] && r.results[0].name, /[?&]accept-language=zh(&|$)/.test(u), /[?&]accept-language=de(&|$)/.test(u), c.headers && c.headers['Accept-Language']], [1, '北京市', true, false, 'zh-CN,zh;q=0.9,en;q=0.6']);
    });
    test('short address: Chinese address, cached per language parameter', () => {
      const a = mp.shortAddress(39.9042, 116.4074, 'zh');
      const b = mp.shortAddress(39.9042, 116.4074, 'de');
      const c = mapCalls[1] || {};
      return eq([a, b, mapCalls.length, /[?&]accept-language=zh&/.test(String(c.url)), c.headers && c.headers['Accept-Language']], ['长安街 1, 100000 北京市', '长安街 1, 100000 北京市', 2, true, 'zh-CN,zh;q=0.9,en;q=0.6']);
    });
  }

  // --- SOS: emergency numbers follow the country of the profile, China as the fallback for this fork
  let sos = null;
  let designValues = {};
  test('pinn-sos.js loads with stubbed profiles', () => {
    sos = loadModule('pinn-sos.js', {
      $app: { findRecordById: (col, id) => ({ id: id, get: k => (k === 'design_settings' ? { values: designValues } : undefined) }) },
      $http: forbidden('$http'), $os: forbidden('$os'),
    });
  });
  if (sos) {
    const at = c => {
      designValues = c === null ? {} : { country: c };
      const r = sos.emergencyCallFor('u1');
      return r.text + '|' + r.police + '/' + r.rescue + '/' + r.fire;
    };
    test('emergency numbers by country: China 110/120/119, Germany 110/112, USA 911, unknown -> China (not Germany)', () => eq([at('CN'), at(null), at('DE'), at('US'), at('AT')], [
      '110/120/119|110/120/119', '110/120/119|110/120/119', '110/112|110/112/112', '911|911/911/911', '133/144/122|133/144/122',
    ]));
    test('emergency numbers set by the profile win over the country table', () => {
      designValues = { country: 'CN', emergencyPolice: '991', emergencyRescue: '992' };
      return eq(sos.emergencyCallFor('u1').text, '991/992/119');
    });
  }

  // --- Weather: QWeather is the only source. No key -> clear message and no request; the key never leaves the server.
  function weatherEnv() {
    const mem = new Map();
    let data = '';
    const calls = [];
    const reply = (statusCode, obj) => ({ statusCode: statusCode, raw: JSON.stringify(obj) });
    const http = {
      send: o => {
        calls.push(o);
        const u = String(o.url);
        if (u.includes('/weather/v1/current/')) return reply(200, { now: { temp: { value: 18 }, feelsLike: { value: 17 }, condition: { code: '101' }, wind: { speed: { value: 2, unit: 'm/s' } }, humidity: { value: 0.45 }, uvIndex: { value: 4 } }, metadata: { attributions: ['QWeather'] } });
        if (u.includes('/weather/v1/daily/')) return reply(200, { days: [{ forecastStartTime: '2026-12-30T00:00+08:00', temperatureMax: 6, temperatureMin: -4, daytime: { forecastStartTime: '2026-12-30T08:00+08:00', condition: { code: '101' }, temperatureMax: 6, precipitation: { probability: 0.2, amount: 0 }, wind: { speed: { value: 2, unit: 'm/s' }, direction: { degree: 180 } }, windGustMax: { value: 5, unit: 'm/s' }, uvIndexMax: 2, astro: { sunrise: '2026-12-30T07:31+08:00', sunset: '2026-12-30T16:58+08:00' } }, nighttime: { condition: { code: '150' }, temperatureMin: -4 } }] });
        if (u.includes('/weather/v1/hourly/')) return reply(200, { hours: [{ forecastTime: new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10) + 'T09:00+08:00', temperature: { value: 12 }, feelsLike: { value: 11 }, condition: { code: '100' }, precipitation: { probability: 0 }, wind: { speed: { value: 1, unit: 'm/s' } } }] });
        if (u.includes('/airquality/')) return reply(200, { indexes: [], pollutants: [] });
        if (u.includes('/weatheralert/')) return reply(200, { alerts: [] });
        return reply(404, {});
      },
    };
    const app = {
      store: () => ({ get: k => mem.get(k), set: (k, v) => mem.set(k, v), remove: k => mem.delete(k) }),
      findCollectionByNameOrId: n => ({ name: n }),
      findFirstRecordByFilter: () => {
        if (!data) throw new Error('no record');
        return { getString: k => (k === 'data' ? data : ''), set: (k, v) => { if (k === 'data') data = String(v); } };
      },
      save: rec => { data = rec.getString('data'); },
    };
    const globals = { $app: app, $http: http, $os: forbidden('$os'), Record: class { constructor() { this.v = {}; } set(k, v) { this.v[k] = v; } getString(k) { return this.v[k] == null ? '' : String(this.v[k]); } } };
    return { globals, calls, seed: obj => { data = JSON.stringify(obj); }, read: () => JSON.parse(data || '{}') };
  }
  let wr = null, wx = null;
  test('pinn-residence.js loads with a fake residence collection and weather service', () => {
    wr = weatherEnv();
    wx = loadModule('pinn-residence.js', wr.globals);
  });
  if (wx && wr) {
    const admin = { auth: { id: 'u1', collection: () => ({ name: 'profiles' }), getString: k => ({ role: 'admin', family: 'fam-1' }[k] || '') } };
    const member = { auth: { id: 'u2', collection: () => ({ name: 'profiles' }), getString: k => ({ role: 'member', family: 'fam-1' }[k] || '') } };
    const throwsWith = (fn, part) => { try { fn(); return 'no error'; } catch (e) { return e.message.includes(part) ? '' : ('wrong error: ' + e.message); } };
    test('weather without a QWeather key: clear message, no request at all', () => {
      wr.seed({ lat: 39.9042, lon: 116.4074, city: '北京', title: '家', weather: {} });
      return throwsWith(() => wx.weather('fam-1'), '请家庭管理员在') || eq(wr.calls.length, 0);
    });
    test('weather settings: admins only, invalid host refused, the key never leaves the server', () => {
      const bad = [];
      const m1 = throwsWith(() => wx.setWeatherConfig(member, { apiKey: 'k' }), '只有家庭管理员');
      if (m1) bad.push('member: ' + m1);
      const m2 = throwsWith(() => wx.setWeatherConfig(admin, { apiHost: 'http://evil.example' }), 'qweather.com');
      if (m2) bad.push('host: ' + m2);
      const res = wx.setWeatherConfig(admin, { apiHost: 'https://abc123.re.qweatherapi.com/', apiKey: ' secret-key-123 ' });
      const o = res.options.weather;
      if (JSON.stringify(res).includes('secret-key-123')) bad.push('key in answer');
      if (!(o.provider === 'qweather' && o.hasKey === true && o.apiHost === 'https://abc123.re.qweatherapi.com')) bad.push('options ' + JSON.stringify(o));
      if (wr.read().weather.apiKey !== 'secret-key-123') bad.push('key not stored');
      if (wx.optionsOf('fam-1').weather.apiKey !== undefined) bad.push('optionsOf leaks key');
      return bad.join('; ');
    });
    test('weather: QWeather only (host, path, key header, zh-hans), Chinese rows mapped, cached, no Open-Meteo', () => {
      const w = wx.weather('fam-1');
      const urls = wr.calls.map(c => String(c.url));
      const host = 'https://abc123.re.qweatherapi.com/';
      const bad = [];
      if (w.source !== 'qweather') bad.push('source ' + w.source);
      if (!(w.current.temp === 18 && w.current.feels === 17 && w.current.code === 1 && w.current.humidity === 45 && w.current.wind === 7)) bad.push('current ' + JSON.stringify(w.current));
      if (!(w.days.length === 1 && w.days[0].date === '2026-12-30' && w.days[0].code === 1 && w.days[0].max === 6 && w.days[0].min === -4 && w.days[0].rain === 20 && w.days[0].wind === 7 && w.days[0].gusts === 18 && w.days[0].direction === 180 && w.days[0].sunrise === '' && w.days[0].sunset === '')) bad.push('day ' + JSON.stringify(w.days[0]));
      if (w.attribution !== 'QWeather · QWeather') bad.push('attribution ' + w.attribution);
      if (urls.length !== 4 || !urls.every(u => u.startsWith(host))) bad.push('urls ' + urls.join(' '));
      if (urls.some(u => /open-meteo|meteoblue|met\.no/i.test(u))) bad.push('other source');
      if (urls.some(u => !/[?&]lang=zh-hans(&|$)/.test(u))) bad.push('lang missing: ' + urls.join(' '));
      if (!wr.calls.every(c => c.headers && c.headers['X-QW-Api-Key'] === 'secret-key-123')) bad.push('key header');
      const n = wr.calls.length;
      wx.weather('fam-1');
      if (wr.calls.length !== n) bad.push('second call not cached');
      return bad.join('; ');
    });
    test('weatherDay: hours of a day in range come from QWeather hourly, days before today have no hours', () => {
      const today = new Date(Date.now() + 8 * 3600 * 1000).toISOString().slice(0, 10);
      const h = wx.weatherDay('fam-1', today, NaN, NaN);
      const past = new Date(Date.UTC(Number(today.slice(0, 4)), Number(today.slice(5, 7)) - 1, Number(today.slice(8, 10)) - 3)).toISOString().slice(0, 10);
      const p = wx.weatherDay('fam-1', past, NaN, NaN);
      return eq([h.hours && h.hours.length, h.hours && h.hours[0] && h.hours[0].h, h.hours && h.hours[0] && h.hours[0].temp, h.hours && h.hours[0] && h.hours[0].code, h.hours && h.hours[0] && h.hours[0].isDay, p.hours.length, p.outOfRange],
        [1, '09', 12, 0, true, 0, true]);
    });
    test('removing the home address keeps the weather settings (the key stays on the server)', () => {
      const r = wx.remove(admin);
      return eq([r.home, r.options.weather.hasKey, wr.read().weather.apiKey], [null, true, 'secret-key-123']);
    });
  }
})();

// The file of a hook module: in the core or in one of the add-ons of this repository ('' if there is none)
function hookFile(name) {
  if (exists(path.join(HOOKS, name))) return path.join(HOOKS, name);
  const dir = path.join(ROOT, 'addons');
  const id = exists(dir) ? fs.readdirSync(dir).find(d => exists(path.join(dir, d, 'pb_hooks', name))) : '';
  return id ? path.join(dir, id, 'pb_hooks', name) : '';
}

r.info(tests + ' unit tests');


r.done();
