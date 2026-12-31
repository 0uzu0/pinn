#!/usr/bin/env node
/* pinn. – build script for pb_public/index.html (src/build.js, since 1.101.0, bundling since the first-pass fork)

   The app page is no longer edited as one big file. Its HTML lives in small parts under src/:
     src/frame.html      the frame: <head> (meta tags, stylesheets, the few inline scripts), <body> with the
                          include markers, the main inline script and the list of <script src="js/…"> files
     src/parts/**.html    one file per screen, page (parts/pages/) or group of popups (parts/popups/)
     src/version.txt      the app version (one line, e.g. 1.101.0)
   This script puts them together, bundles the styles and scripts (src/bundle.js) and writes the result:
     pb_public/index.html          the page – it names dist/app.css, dist/app-tail.css, dist/app-1…n.js
     pb_public/dist/*              the script chunks (n ordered chunks, comments and indentation
                                   stripped by src/minify.js); the styles are inline in the page
     pb_public/asset-manifest.json path → content hash (service worker, native shell, hot update)
   The finished files are committed to the repository as well, because pinn. installs and updates straight
   from the release ZIP – nothing is built on the NAS. Only Node.js is needed (no npm packages).

   Usage (from the repository folder):
     node src/build.js            build index.html, dist/ and asset-manifest.json
     node src/build.js --check    only compare: exit code 1 if the files do not match src/
                                  (for GitHub Actions and before every release)
     node src/build.js --chunks 4 number of script chunks (default 8: on a slow line eight chunks are as
                                  fast as four in a cold start, and an update only pulls the chunk that
                                  contains a changed file)

   Rules for the files in src/:
   - An include marker is a line that contains nothing but  <!-- @include <path> -->  (path relative to
     src/parts/). The whole line is replaced by the part, exactly as it is (indentation included). Parts may
     include other parts. Every file under src/parts/ must be used exactly once.
   - {{VERSION}} is replaced by the version from src/version.txt (APP_VERSION).
   - {{PINN_APP_PARTS}} is filled in from the <script src="js/…"> lines in document order,
     {{PINN_APP_STYLES}} from the bundles (the start check). A new file in pb_public/js/ or pb_public/css/
     therefore only needs its line in src/frame.html – plus its name in pinn-setup.sh (checked here).
   The build stops with a message if something does not fit (missing part, unused part, unknown placeholder,
   file missing in pb_public/, file not listed in pinn-setup.sh). */

'use strict';
const fs = require('fs');
const path = require('path');
const { bundle, parseLazy } = require('./bundle');

const ROOT = path.resolve(__dirname, '..');
const SRC = __dirname;
const PARTS_DIR = path.join(SRC, 'parts');
const FRAME = path.join(SRC, 'frame.html');
const VERSION_FILE = path.join(SRC, 'version.txt');
const OUT = path.join(ROOT, 'pb_public', 'index.html');
const DIST = path.join(ROOT, 'pb_public', 'dist');
const MANIFEST = path.join(ROOT, 'pb_public', 'asset-manifest.json');
const SETUP = path.join(ROOT, 'pinn-setup.sh');
const NOTICE = '<!-- Built by src/build.js from the files in src/ – please edit those, not this file. -->';
const INCLUDE_RE = /^\s*<!-- @include ([a-z0-9][a-z0-9/_-]*\.html) -->\s*$/;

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

  // Every file must exist and be known to pinn-setup.sh (it sorts loose files by name)
  const dupes = l => l.filter((n, i) => l.indexOf(n) !== i);
  if (dupes(allScripts).length) fail('js/ files loaded twice: ' + dupes(allScripts).join(', '));
  if (dupes(styles).length) fail('css/ files loaded twice: ' + dupes(styles).join(', '));
  const setup = read(SETUP);
  const caseLine = folder => {
    const m = setup.match(new RegExp('\\n\\s*([a-z0-9|.]+)\\) echo "pb_public/' + folder + '/\\$1"'));
    return m ? m[1].split('|') : [];
  };
  const setupJs = caseLine('js'), setupCss = caseLine('css');
  const problems = [];
  for (const n of allScripts) {
    if (!fs.existsSync(path.join(ROOT, 'pb_public', 'js', n + '.js'))) problems.push('pb_public/js/' + n + '.js is missing');
    if (!setupJs.includes(n + '.js')) problems.push(n + '.js is not listed in pinn-setup.sh (function target_of)');
  }
  for (const n of styles) {
    if (!fs.existsSync(path.join(ROOT, 'pb_public', 'css', n + '.css'))) problems.push('pb_public/css/' + n + '.css is missing');
    if (!setupCss.includes(n + '.css')) problems.push(n + '.css is not listed in pinn-setup.sh (function target_of)');
  }
  if (problems.length) fail(problems.join('\n       '));
  // src/bundle.js concatenates the scripts: a 'use strict' at the start of one file would spread to the chunk
  for (const n of scripts) {
    if (/^['"]use strict['"];/.test(read(path.join(ROOT, 'pb_public', 'js', n + '.js')))) {
      fail('pb_public/js/' + n + '.js starts with "use strict" – bundling would apply it to the whole chunk');
    }
  }

  html = html.replace('{{PINN_APP_PARTS}}', () => quote(allScripts.filter(n => !lazyNames.has(n))));

  // Bundle: styles and the five synchronous head scripts inline into the page, the rest into dist/app-1…n.js.
  // This also fills {{PINN_APP_STYLES}} and replaces every ?v= by a content hash.
  const chunkArg = process.argv.indexOf('--chunks');
  const chunks = chunkArg >= 0 ? Math.max(1, parseInt(process.argv[chunkArg + 1], 10) || 8) : 8;
  let out;
  try {
    out = bundle(html, { pub: path.join(ROOT, 'pb_public'), chunks });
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
    lazy: out.lazy,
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
  .concat([{ path: MANIFEST, content: Buffer.from(JSON.stringify(result.manifest, null, 1) + '\n') }]);

if (process.argv.includes('--check')) {
  for (const item of generated) {
    const current = fs.existsSync(item.path) ? fs.readFileSync(item.path, 'utf8') : '';
    const wanted = item.content.toString('utf8');
    if (current !== wanted) {
      console.error('build: ' + rel(item.path) + ' does not match src/, first difference in ' + firstDifference(current, wanted));
      console.error('Run  node src/build.js  and commit the new files.');
      process.exit(1);
    }
  }
  console.log('ok: ' + generated.length + ' file(s) match src/ (version ' + result.version + ')');
  process.exit(0);
}

fs.rmSync(DIST, { recursive: true, force: true });
for (const item of generated) {
  fs.mkdirSync(path.dirname(item.path), { recursive: true });
  fs.writeFileSync(item.path, item.content);
}
if (result.minifySkipped && result.minifySkipped.length)
  console.warn('build: ' + result.minifySkipped.length + ' script(s) left unminified (scanner bailed out): ' + result.minifySkipped.join(', '));
console.log('built ' + rel(OUT) + ' – version ' + result.version + ', ' + result.parts + ' parts, ' +
  result.scripts + ' js/ files in ' + result.chunks + ' chunk(s), ' + result.styles.join(' + ') + ', ' +
  result.lazy.length + ' lazy group(s) (' + result.lazy.map(g => g.group + ': ' + g.files.length + ' file(s), ' + g.bytes + ' bytes').join('; ') + '), ' +
  (result.html.match(/\n/g) || []).length + ' lines');
