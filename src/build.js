#!/usr/bin/env node
/* pinn. – build script for pb_public/index.html (src/build.js, since 1.101.0, bundling since the first-pass fork)

   The app page is no longer edited as one big file. Its HTML lives in small parts under src/:
     src/frame.html      the frame: <head> (meta tags, stylesheets, the few inline scripts), <body> with the
                          include markers, the main inline script and the list of <script src="js/…"> files
     src/parts/**.html    one file per screen, page (parts/pages/) or group of popups (parts/popups/)
     src/version.txt      the app version (one line, e.g. 1.101.0)
   This script puts them together, bundles the styles and scripts (src/bundle.js) and writes the result:
     pb_public/index.html          the page – it links vendor/pinn.css, carries the bundled CSS inline
                                   and names dist/app-1…n.js (default n=8)
     pb_public/dist/*              the script chunks (8 ordered startup chunks from src/chunks.js plus
                                    lazy-<group>.js, comments and indentation stripped by src/minify.js)
     pb_public/asset-manifest.json path → content hash (service worker, native shell, hot update)
   The finished files are committed to the repository as well, because pinn. installs and updates straight
   from the release ZIP – nothing is built on the NAS. Only Node.js is needed (no npm packages).

   Usage (from the repository folder):
     node src/build.js            build index.html, dist/ and asset-manifest.json
     node src/build.js --check    only compare: exit code 1 if the files do not match src/
                                  (for GitHub Actions and before every release)
   Startup chunk membership is stable: src/chunks.js maps each startup script to one of eight fixed
   ordered chunks. File size changes never move another file to a different chunk, and the old --chunks
   option was removed because resizing buckets would break that guarantee.

   Rules for the files in src/:
   - An include marker is a line that contains nothing but  <!-- @include <path> -->  (path relative to
     src/parts/). The whole line is replaced by the part, exactly as it is (indentation included). Parts may
     include other parts. Every file under src/parts/ must be used exactly once.
   - {{VERSION}} is replaced by the version from src/version.txt (APP_VERSION).
   - {{PINN_APP_PARTS}} is filled in from the <script src="js/…"> lines in document order,
     {{PINN_APP_STYLES}} from the bundles (the start check). A new file in pb_public/js/ or pb_public/css/
     therefore only needs its line in src/frame.html (JavaScript also registers itself in PINN_PARTS at
     its end). The build also regenerates the "# >>> app file targets" block of target_of() in
     pinn-setup.sh from the same script/style lists; --check compares that block as well. Core file
     names also reserve IDs in the community add-on kit, so the build refreshes its DATA block too.
   The build stops with a message if something does not fit (missing part, unused part, unknown placeholder,
   file missing in pb_public/, generated setup block missing or, with --check, stale). */

'use strict';
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const { bundle, parseLazy } = require('./bundle');
const { kitFileState } = require('../.github/scripts/addon-kit-data');
const { CORE_NS, I18N_PACKS, cssForView, i18nForView } = require('./view-assets');
const familyFields = require('./family-fields');

const ROOT = path.resolve(__dirname, '..');
const SRC = __dirname;
const PARTS_DIR = path.join(SRC, 'parts');
const FRAME = path.join(SRC, 'frame.html');
const VERSION_FILE = path.join(SRC, 'version.txt');
const OUT = path.join(ROOT, 'pb_public', 'index.html');
const DIST = path.join(ROOT, 'pb_public', 'dist');
const MANIFEST = path.join(ROOT, 'pb_public', 'asset-manifest.json');
const SETUP = path.join(ROOT, 'pinn-setup.sh');
const SETUP_START = '# >>> app file targets';
const SETUP_END = '# <<< app file targets';
const NOTICE = '<!-- Built by src/build.js from the files in src/ – please edit those, not this file. -->';
const INCLUDE_RE = /^\s*<!-- @include ([a-z0-9][a-z0-9/_-]*\.html) -->\s*$/;

// Chinese is the reference language: src/i18n/zh.i18n.js is canonical. The shell gets the core
// namespaces in pb_public/i18n/zh.i18n.js, every other namespace is written to a view pack.
function buildI18n() {
  const source = read(path.join(SRC, 'i18n', 'zh.i18n.js'));
  let all = null;
  try {
    vm.runInNewContext(source, { window: { PINN_I18N: { keys: (code, data) => {
      if (code !== 'zh') throw new Error('expected language "zh", got ' + code);
      if (all) throw new Error('more than one keys() call');
      all = data;
    } } } }, { timeout: 5000 });
  } catch (e) { fail('src/i18n/zh.i18n.js: ' + e.message); }
  if (!all || typeof all !== 'object') fail('src/i18n/zh.i18n.js did not call PINN_I18N.keys("zh", {...})');
  const coreNs = new Set(CORE_NS);
  const packByNs = new Map();
  for (const p of I18N_PACKS) {
    if (p.namespaces) for (const ns of p.namespaces) {
      if (coreNs.has(ns)) continue;
      if (packByNs.has(ns)) fail('i18n namespace "' + ns + '" is assigned to two view packs');
      packByNs.set(ns, p.name);
    }
  }
  const buckets = Object.fromEntries(I18N_PACKS.map(p => [p.name, {}]));
  const core = {};
  for (const key of Object.keys(all).sort()) {
    const ns = key.split('.')[0];
    let target = core;
    if (!coreNs.has(ns)) {
      const name = packByNs.get(ns) || 'extras';
      if (!buckets[name]) fail('i18n namespace "' + ns + '" has no view pack');
      target = buckets[name];
    }
    target[key] = all[key];
  }
  const file = (call, data) => {
    const keys = Object.keys(data).sort();
    return '/* pinn. – texts 中文 (zh), key based – generated from src/i18n/zh.i18n.js; edit the source */\n' +
      'window.PINN_I18N && window.PINN_I18N.' + call + '("zh", {\n' +
      keys.map((k, i) => '  ' + JSON.stringify(k) + ': ' + JSON.stringify(data[k]) + (i < keys.length - 1 ? ',' : '')).join('\n') +
      (keys.length ? '\n' : '') + '});\n';
  };
  const packs = I18N_PACKS.map(p => ({
    name: p.name, views: p.views, files: Object.keys(buckets[p.name]).map(k => 'zh-' + p.name + '.i18n.js'),
    content: file('addKeys', buckets[p.name])
  })).filter(p => Object.keys(p.content).length);
  // Drop empty packs but keep declarations in view-assets consistent (there always are keys in extras).
  return { core: file('keys', core), packs };
}

function fail(msg) {
  console.error('build: ' + msg);
  process.exit(1);
}
// Read a text file; Windows line endings (CRLF) are turned into LF, so the result is the same on every system
function read(file) {
  let text;
  try { text = fs.readFileSync(file, 'utf8'); } catch (e) { fail('cannot read ' + rel(file)); }
  return text.replace(/\r\n/g, '\n');
}
function rel(file) { return path.relative(ROOT, file).split(path.sep).join('/'); }

// Names currently listed in a generated target_of() branch (js or css)
function setupTargetNames(setup, folder) {
  const m = setup.match(new RegExp('\\n\\s*([a-z0-9|.]+)\\) echo "pb_public/' + folder + '/\\$1"'));
  return m ? m[1].split('|') : [];
}

// Replace the generated app-file branches of target_of() with the frame's script/style lists. The
// explicit case patterns stay plain POSIX sh, so pinn-setup.sh runs in a release ZIP without src/ or Node.js.
function renderSetupTargets(setup, scripts, styles) {
  const openAt = setup.indexOf(SETUP_START);
  const closeAt = openAt < 0 ? -1 : setup.indexOf(SETUP_END, openAt + SETUP_START.length);
  if (openAt < 0 || closeAt < 0 ||
      setup.indexOf(SETUP_START, openAt + 1) >= 0 || setup.indexOf(SETUP_END, closeAt + 1) >= 0) {
    fail('pinn-setup.sh: expected one "' + SETUP_START + '" / "' + SETUP_END + '" block in target_of()');
  }
  const lineStart = setup.lastIndexOf('\n', openAt) + 1;
  const indent = setup.slice(lineStart, openAt);
  const closeLineStart = setup.lastIndexOf('\n', closeAt) + 1;
  const closeLineEndRaw = setup.indexOf('\n', closeAt);
  const closeLineEnd = closeLineEndRaw < 0 ? setup.length : closeLineEndRaw;
  if (!/^[ \t]*$/.test(indent) || setup.slice(closeLineStart, closeAt) !== indent ||
      setup.slice(closeAt, closeLineEnd).trim() !== SETUP_END) {
    fail('pinn-setup.sh: the "' + SETUP_START + '" / "' + SETUP_END + '" markers must each be on their own line');
  }
  const block = [
    SETUP_START + ' - generated by src/build.js from src/frame.html, do not edit by hand',
    indent + scripts.map(n => n + '.js').join('|') + ') echo "pb_public/js/$1" ;;',
    indent + styles.map(n => n + '.css').join('|') + ') echo "pb_public/css/$1" ;;',
    indent + SETUP_END,
  ].join('\n');
  return setup.slice(0, lineStart) + indent + block + setup.slice(closeLineEnd);
}

// Short explanation for build --check when the generated setup block was changed by hand
function setupTargetDiff(current, wantedJs, wantedCss) {
  const changes = [];
  const part = (folder, now, wanted) => {
    if (!now.length) { changes.push(folder + ' list not found'); return; }
    const missing = wanted.filter(n => !now.includes(n));
    const extra = now.filter(n => !wanted.includes(n));
    const sample = list => list.slice(0, 8).join(', ') + (list.length > 8 ? ' … (' + list.length + ' total)' : '');
    if (missing.length) changes.push(folder + ' missing: ' + sample(missing));
    if (extra.length) changes.push(folder + ' not in src/frame.html: ' + sample(extra));
  };
  part('js', setupTargetNames(current, 'js'), wantedJs);
  part('css', setupTargetNames(current, 'css'), wantedCss);
  return changes.join('; ');
}

// All part files below src/parts/ (relative paths with "/")
function listParts(dir, prefix) {
  let out = [];
  if (!fs.existsSync(dir)) return out;
  for (const name of fs.readdirSync(dir).sort()) {
    const full = path.join(dir, name);
    const relName = prefix ? prefix + '/' + name : name;
    if (fs.statSync(full).isDirectory()) out = out.concat(listParts(full, relName));
    else if (name.endsWith('.html')) out.push(relName);
  }
  return out;
}

// Replace every include line by the content of its part (recursively)
function expand(text, from, used, stack) {
  const lines = text.split('\n');
  const out = [];
  lines.forEach((line, i) => {
    if (line.includes('@include') && !INCLUDE_RE.test(line)) {
      fail(from + ':' + (i + 1) + ': malformed include marker (expected a line with only  <!-- @include <path>.html -->)');
    }
    const m = line.match(INCLUDE_RE);
    if (!m) { out.push(line); return; }
    const name = m[1];
    if (stack.includes(name)) fail('include loop: ' + stack.concat(name).join(' → '));
    if (used.has(name)) fail(name + ' is included twice (second time in ' + from + ':' + (i + 1) + ')');
    const file = path.join(PARTS_DIR, name);
    if (!fs.existsSync(file)) fail(from + ':' + (i + 1) + ': part src/parts/' + name + ' not found');
    used.add(name);
    let part = read(file);
    if (part.endsWith('\n')) part = part.slice(0, -1);
    out.push(expand(part, 'src/parts/' + name, used, stack.concat(name)));
  });
  return out.join('\n');
}

// Names of the app files in document order, e.g. js/outlook.js?v=… → outlook
function fileNames(html, re) {
  const names = [];
  let m;
  while ((m = re.exec(html))) names.push(m[1]);
  return names;
}

function build() {
  if (process.argv.includes('--chunks')) fail('--chunks was removed: startup chunk membership is the fixed file -> group map in src/chunks.js');
  const familyProblems = familyFields.validate();
  if (familyProblems.length) fail('src/family-fields.js: ' + familyProblems.join('; '));
  const familyFiles = [
    { path: path.join(ROOT, 'pb_public', 'js', 'familyfields.js'), content: Buffer.from(familyFields.renderClient()) },
    { path: path.join(ROOT, 'pb_hooks', 'pinn-familyfields.js'), content: Buffer.from(familyFields.renderServer()) },
    { path: path.join(ROOT, 'docs', 'family-fields.md'), content: Buffer.from(familyFields.renderDocs()) },
  ];
  // The browser bundle must hash the freshly generated client table, not the previous file on disk.
  if (!process.argv.includes('--check')) {
    for (const item of familyFiles) {
      fs.mkdirSync(path.dirname(item.path), { recursive: true });
      fs.writeFileSync(item.path, item.content);
    }
  }
  const version = read(VERSION_FILE).trim();
  // The three upstream numbers plus an optional fourth = the fork's own release count (2.9.9.1, 2.9.9.2 …),
// so a fork release is always newer than the upstream version it is based on.
if (!/^\d+\.\d+\.\d+(\.\d+)?(-[0-9A-Za-z.]+)?$/.test(version)) fail('src/version.txt: "' + version + '" is not a version like 1.101.0 or 1.101.0.1');

  const frame = read(FRAME);
  const used = new Set();
  let html = expand(frame, 'src/frame.html', used, []);
  const unused = listParts(PARTS_DIR, '').filter(n => !used.has(n));
  if (unused.length) fail('parts not included anywhere: ' + unused.map(n => 'src/parts/' + n).join(', '));

  html = html.split('{{VERSION}}').join(version);
  const scriptRe = /<script(?: defer)? src="js\/([a-z0-9]+)\.js\?v=[^"]*"><\/script>/g;
  const styleRe = /<link rel="stylesheet" href="css\/([a-z0-9]+)\.css\?v=[^"]*">/g;
  // Every app file (the five synchronous head scripts and the deferred ones) for the start check …
  const allScripts = fileNames(html, /<script(?: defer)? src="js\/([a-z0-9]+)\.js\?v=[^"]*"><\/script>/g);
  // … and only the deferred ones for the bundle (the synchronous five must stay synchronous)
  const scripts = fileNames(html, scriptRe);
  const styles = fileNames(html, styleRe);
  // Lazy groups (@lazy markers in the frame): their files are bundled separately and are not startup parts,
  // so the start check (PINN_APP_PARTS) must not wait for them.
  let lazyNames;
  try { lazyNames = new Set(parseLazy(html).files); } catch (e) { fail(e.message); }
  const quote = list => list.map(n => "'" + n + "'").join(', ');
  if (html.split('{{PINN_APP_PARTS}}').length !== 2) fail('{{PINN_APP_PARTS}} must appear exactly once');
  if (html.split('{{PINN_APP_STYLES}}').length !== 2) fail('{{PINN_APP_STYLES}} must appear exactly once');

  // Every file must exist; the target_of() app lists in pinn-setup.sh are generated from the frame below
  const dupes = l => l.filter((n, i) => l.indexOf(n) !== i);
  if (dupes(allScripts).length) fail('js/ files loaded twice: ' + dupes(allScripts).join(', '));
  if (dupes(styles).length) fail('css/ files loaded twice: ' + dupes(styles).join(', '));
  const problems = [];
  for (const n of allScripts) {
    if (!fs.existsSync(path.join(ROOT, 'pb_public', 'js', n + '.js'))) problems.push('pb_public/js/' + n + '.js is missing');
  }
  for (const n of styles) {
    if (!fs.existsSync(path.join(ROOT, 'pb_public', 'css', n + '.css'))) problems.push('pb_public/css/' + n + '.css is missing');
  }
  if (problems.length) fail(problems.join('\n       '));
  const setup = read(SETUP);
  const wantedSetup = renderSetupTargets(setup, allScripts, styles);
  const kit = kitFileState(ROOT);
  // src/bundle.js concatenates the scripts: a 'use strict' at the start of one file would spread to the chunk
  for (const n of scripts) {
    if (/^['"]use strict['"];/.test(read(path.join(ROOT, 'pb_public', 'js', n + '.js')))) {
      fail('pb_public/js/' + n + '.js starts with "use strict" – bundling would apply it to the whole chunk');
    }
  }

  html = html.replace('{{PINN_APP_PARTS}}', () => quote(allScripts.filter(n => !lazyNames.has(n))));

  // Bundle: styles and the five synchronous head scripts inline into the page, the rest into the stable
  // dist/app-1…8.js groups from src/chunks.js. This also fills {{PINN_APP_STYLES}} and replaces every ?v=
  // by a content hash.
  const i18n = buildI18n();
  let out;
  try {
    out = bundle(html, { pub: path.join(ROOT, 'pb_public'), coreI18n: i18n.core, i18nPacks: i18n.packs });
  } catch (e) { fail(e.message); }
  html = out.html;

  const left = html.match(/\{\{[A-Z_]+\}\}/);
  if (left) fail('unknown placeholder ' + left[0]);

  const appVersion = html.match(/const APP_VERSION = '([^']*)';/g) || [];
  if (appVersion.length !== 1) fail('const APP_VERSION must appear exactly once (found ' + appVersion.length + ')');

  // Notice for anyone who opens the built file
  if (!html.startsWith('<!DOCTYPE html>\n')) fail('src/frame.html must start with <!DOCTYPE html>');
  html = html.replace('<!DOCTYPE html>\n', '<!DOCTYPE html>\n' + NOTICE + '\n');

  return {
    html, version, parts: used.size,
    files: out.files, manifest: out.manifest,
    scripts: out.scripts, chunks: out.chunkCount, styles: out.styles,
    lazy: out.lazy, lazyCss: out.lazyCss, i18nPacks: out.i18nPacks, chunkWarnings: out.chunkWarnings,
    setup: wantedSetup, setupChanged: wantedSetup !== setup,
    setupJs: allScripts.map(n => n + '.js'), setupCss: styles.map(n => n + '.css'),
    kitFile: kit.file, kitText: kit.next, kitChanged: kit.next !== kit.text,
    familyFiles,
  };
}

// First difference of two texts, for the message of --check
function firstDifference(a, b) {
  const x = a.split('\n'), y = b.split('\n');
  let i = 0;
  while (i < x.length && i < y.length && x[i] === y[i]) i++;
  const l = x[i] === undefined ? null : x[i], r = y[i] === undefined ? null : y[i];
  let col = 0;
  while (l !== null && r !== null && col < l.length && col < r.length && l[col] === r[col]) col++;
  const cut = t => t === null ? '(end of file)' : (col > 60 ? '…' : '') + t.slice(Math.max(0, col - 60), col + 100);
  return 'line ' + (i + 1) + ', column ' + (col + 1) + ':  file: ' + cut(l) + '  ↕  src/: ' + cut(r);
}

const result = build();
const generated = [{ path: OUT, content: Buffer.from(result.html) }]
  .concat(result.files.map(f => ({ path: path.join(ROOT, f.path), content: f.content })))
  .concat([{ path: MANIFEST, content: Buffer.from(JSON.stringify(result.manifest, null, 1) + '\n') }])
  .concat([{ path: result.kitFile, content: Buffer.from(result.kitText) }])
  .concat(result.familyFiles);

if (process.argv.includes('--check')) {
  const expectedPacks = new Set(result.files.filter(f => /^pb_public\/i18n\/zh-.*\.i18n\.js$/.test(f.path)).map(f => path.basename(f.path)));
  const i18nDir = path.join(ROOT, 'pb_public', 'i18n');
  const stalePacks = fs.readdirSync(i18nDir).filter(n => /^zh-.*\.i18n\.js$/.test(n) && !expectedPacks.has(n));
  if (stalePacks.length) {
    console.error('build: stale i18n pack file(s): ' + stalePacks.map(n => 'pb_public/i18n/' + n).join(', '));
    console.error('Run  node src/build.js  and commit the new files.');
    process.exit(1);
  }
  for (const item of generated) {
    const current = fs.existsSync(item.path) ? fs.readFileSync(item.path, 'utf8') : '';
    const wanted = item.content.toString('utf8');
    if (current !== wanted) {
      console.error('build: ' + rel(item.path) + ' does not match src/, first difference in ' + firstDifference(current, wanted));
      console.error('Run  node src/build.js  and commit the new files.');
      process.exit(1);
    }
  }
  const currentSetup = fs.existsSync(SETUP) ? fs.readFileSync(SETUP, 'utf8').replace(/\r\n/g, '\n') : '';
  if (currentSetup !== result.setup) {
    const changes = setupTargetDiff(currentSetup, result.setupJs, result.setupCss);
    console.error('build: pinn-setup.sh target_of app file lists do not match src/frame.html' +
      (changes ? '\n       ' + changes : ' (generated block text differs)'));
    console.error('Run  node src/build.js  to regenerate the "' + SETUP_START + '" block in pinn-setup.sh.');
    process.exit(1);
  }
  console.log('ok: ' + generated.length + ' file(s) match src/ (version ' + result.version + ')');
  process.exit(0);
}

fs.rmSync(DIST, { recursive: true, force: true });
const i18nOut = path.join(ROOT, 'pb_public', 'i18n');
const expectedPacks = new Set(result.files.filter(f => /^pb_public\/i18n\/zh-.*\.i18n\.js$/.test(f.path)).map(f => path.basename(f.path)));
for (const n of fs.readdirSync(i18nOut)) {
  if (/^zh-.*\.i18n\.js$/.test(n) && !expectedPacks.has(n)) fs.rmSync(path.join(i18nOut, n));
}
const writes = result.setupChanged
  ? generated.concat([{ path: SETUP, content: Buffer.from(result.setup) }])
  : generated;
for (const item of writes) {
  fs.mkdirSync(path.dirname(item.path), { recursive: true });
  fs.writeFileSync(item.path, item.content);
}
if (result.setupChanged) console.log('updated pinn-setup.sh target_of app file lists from src/frame.html');
if (result.kitChanged) console.log('updated addons/pinn-addon.js DATA block (reserved core file names)');
if (result.chunkWarnings && result.chunkWarnings.length)
  console.warn('build: ' + result.chunkWarnings.length + ' startup script(s) not listed in src/chunks.js, put in the last chunk "misc": ' + result.chunkWarnings.join(', '));
if (result.minifySkipped && result.minifySkipped.length)
  console.warn('build: ' + result.minifySkipped.length + ' script(s) left unminified (scanner bailed out): ' + result.minifySkipped.join(', '));
console.log('built ' + rel(OUT) + ' – version ' + result.version + ', ' + result.parts + ' parts, ' +
  result.scripts + ' js/ files in ' + result.chunks + ' chunk(s), ' + result.styles.join(' + ') + ', ' +
  result.lazy.length + ' lazy group(s) (' + result.lazy.map(g => g.group + ': ' + g.files.length + ' file(s), ' + g.bytes + ' bytes').join('; ') + '), ' +
  (result.html.match(/\n/g) || []).length + ' lines');
