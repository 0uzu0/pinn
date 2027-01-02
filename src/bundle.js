#!/usr/bin/env node
/* pinn. – bundles the app page (src/bundle.js, used by src/build.js)

   The page is built from src/ and then bundled in the same run – there is no second build step and no
   separate "optimised" page:

     css/<a>.css  (41 in frame.html: 38 in the head, 3 at the end)  →  <style data-pinn-app="app"> inline
                                                                         in the page
                                                                       + <style data-pinn-app="app-tail">
                                                                         at the end
      5 sync <script src> in the head                  →  one <script data-pinn-head> inline in the page
     js/<a>.js    (153 startup defer scripts, order matters)  →  dist/app-1.js … dist/app-8.js
                    stable file -> chunk map in src/chunks.js (never by byte count)
     js/<a>.js    (6 lazy-group scripts)              →  dist/lazy-<group>.js (5 groups)
                     every bundled script goes through src/minify.js first (comments + indentation, no renaming)

   Why:
   - 41 stylesheets and 158 external scripts would mean 199 requests on a slow line before the app can
     start. Inlining all 41 styles and the 5 synchronous head scripts leaves 153 startup defer scripts,
     bundled into 8 requests. Order and semantics stay the same (classic scripts, one global scope, no
     runtime module loader); the 6 lazy-group scripts are served separately as 5 dist/lazy-<group>.js.
   - The startup chunks are an explicit ordered map in src/chunks.js: each script belongs to the same
     app-N.js regardless of its size or the size of files before it. A group must stay one contiguous run
     in src/frame.html order. An unlisted new script falls back to the last group ("misc"), which is safe
     when appended at the end; an order conflict stops the build instead of silently reordering code.
   - Every ?v= becomes a content hash instead of the global version, so an update re-downloads only the
     chunk that contains a changed file (plus other files whose own content changed). One startup chunk
     currently weighs 60.6–103.4 KiB gzip (all 8 total 703.7 KiB) instead of the whole startup set.
   - The service worker (pb_hooks/sw.pb.js) caches /dist/ like /js/ and /css/, and _alt/ files are not
     touched: the loose files stay in the repository as the source that this script reads.

   Exports: bundle(html, { pub }) -> { html, styles, headScripts, scripts, chunkCount, chunks, lazy,
   files, manifest, minifySkipped, chunkWarnings }, parseLazy(html), planStartupChunks(startupScripts).
   files: [{ path: 'pb_public/dist/app-1.js', content: Buffer }] – the caller writes them. */

'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { minify, minifyCss } = require('./minify');
const { STARTUP_CHUNK_ORDER, STARTUP_MISC_GROUP, STARTUP_CHUNK_OF } = require('./chunks');
const { CORE_CSS, THEME_CSS, CSS_GROUPS, cssForView, i18nForView } = require('./view-assets');

const CSS_TAG = /<link rel="stylesheet" href="css\/([a-z0-9]+)\.css\?v=[^"]*">\n?/g;
const SCRIPT_TAG = /<script defer src="js\/([a-z0-9]+)\.js\?v=[^"]*"><\/script>\n?/g;
// The synchronous head scripts: they have to run before the body is parsed, but they do not have to be
// five separate files – inline them and the parser never waits for the network (measured: FCP 1324 → 1032 ms
// on a 1.28 Mbit line, five round trips gone).
const SYNC_TAG = /<script src="js\/([a-z0-9]+)\.js\?v=[^"]*"><\/script>\n?/g;
const TAIL_PLACEHOLDER = '<!--OPT-TAIL-CSS-->';
// Lazy script groups (since 2.9.10.0): <!-- @lazy <name>: <file.js> … views=<view,…> deps=<group,…> -->
const LAZY_MARKER = /<!-- @lazy ([a-z][a-z0-9]*):\s*([^>]*?)-->/g;

// Reads the @lazy markers of the frame. Returns { groups: [{ name, files, views, deps }], files: [names] }.
// Throws on a malformed marker, a group or file declared twice, an unknown dependency or a dependency loop.
function parseLazy(html) {
  const groups = [];
  const seen = new Set();
  let m;
  LAZY_MARKER.lastIndex = 0;
  while ((m = LAZY_MARKER.exec(html))) {
    const name = m[1];
    if (seen.has(name)) throw new Error('lazy group "' + name + '" is declared twice');
    seen.add(name);
    const def = { name, files: [], views: [], deps: [] };
    for (const token of m[2].trim().split(/\s+/).filter(Boolean)) {
      const opt = token.match(/^(views|deps)=([a-z][a-z0-9]*(?:,[a-z][a-z0-9]*)*)$/);
      if (opt) { def[opt[1]] = opt[2].split(','); continue; }
      if (/^[a-z][a-z0-9]*\.js$/.test(token)) { def.files.push(token.replace(/\.js$/, '')); continue; }
      throw new Error('lazy group "' + name + '": cannot read "' + token + '" (expected file.js, views=… or deps=…)');
    }
    if (!def.files.length) throw new Error('lazy group "' + name + '" names no files');
    groups.push(def);
  }
  const all = new Set();
  for (const g of groups) for (const f of g.files) {
    if (all.has(f)) throw new Error('js/' + f + '.js is listed in more than one lazy group');
    all.add(f);
  }
  for (const g of groups) for (const d of g.deps) {
    if (d === g.name) throw new Error('lazy group "' + g.name + '" depends on itself');
    if (!seen.has(d)) throw new Error('lazy group "' + g.name + '" depends on unknown group "' + d + '"');
  }
  const mark = {};
  const visit = (n, trail) => {
    if (mark[n] === 2) return;
    if (mark[n] === 1) throw new Error('lazy group dependency loop: ' + trail.concat(n).join(' -> '));
    mark[n] = 1;
    for (const d of groups.find(g => g.name === n).deps) visit(d, trail.concat(n));
    mark[n] = 2;
  };
  groups.forEach(g => visit(g.name, []));
  return { groups, files: Array.from(all) };
}

function hash(buf) { return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10); }
function readText(file) { return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); }

// Stable file -> startup chunk assignment. Order in STARTUP_CHUNK_ORDER is both the output order and the
// execution order, so every group must be one contiguous run of src/frame.html. Returns { groups: [[tag, …],
// …], unlisted: [names] }; unlisted scripts (not in src/chunks.js) go to the last "misc" group.
function planStartupChunks(startup) {
  const startupNames = new Set(startup.map(s => s.name));
  for (const [file, group] of Object.entries(STARTUP_CHUNK_OF)) {
    if (!startupNames.has(file))
      throw new Error('src/chunks.js maps js/' + file + '.js to chunk "' + group + '", but it is not a startup script in src/frame.html (lazy-group files belong in @lazy only)');
  }
  const orderIndex = new Map();
  for (const id of STARTUP_CHUNK_ORDER) {
    if (orderIndex.has(id)) throw new Error('startup chunk "' + id + '" is declared twice in src/chunks.js');
    orderIndex.set(id, orderIndex.size);
  }
  if (orderIndex.get(STARTUP_MISC_GROUP) !== STARTUP_CHUNK_ORDER.length - 1)
    throw new Error('startup fallback chunk "' + STARTUP_MISC_GROUP + '" must be the last entry of STARTUP_CHUNK_ORDER');

  const buckets = STARTUP_CHUNK_ORDER.map(id => ({ id, files: [] }));
  const unlisted = [];
  let lastIndex = -1, lastName = '';
  for (const s of startup) {
    const explicit = Object.prototype.hasOwnProperty.call(STARTUP_CHUNK_OF, s.name);
    const id = explicit ? STARTUP_CHUNK_OF[s.name] : STARTUP_MISC_GROUP;
    if (!orderIndex.has(id))
      throw new Error('src/chunks.js maps js/' + s.name + '.js to unknown startup chunk "' + id + '"');
    const index = orderIndex.get(id);
    if (index < lastIndex) {
      throw new Error('startup script order conflict: js/' + s.name + '.js is mapped to chunk "' + id +
        '", but follows js/' + lastName + '.js in chunk "' + STARTUP_CHUNK_ORDER[lastIndex] +
        '" in src/frame.html – mapped chunks must stay contiguous in frame order (check src/chunks.js, including the default misc fallback)');
    }
    if (!explicit) unlisted.push(s.name);
    buckets[index].files.push(s);
    lastIndex = index;
    lastName = s.name;
  }
  for (const bucket of buckets) {
    if (!bucket.files.length)
      throw new Error('startup chunk "' + bucket.id + '" has no files; update src/chunks.js and STARTUP_CHUNK_ORDER instead of leaving a group empty');
  }
  return { groups: buckets.map(bucket => bucket.files), unlisted };
}

function matches(re, text) {
  const out = [];
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text))) out.push({ name: m[1], tag: m[0], index: m.index });
  return out;
}

// Classic scripts: the '\n;' between files keeps a missing semicolon at the end of a file from swallowing
// the next one (no newline is needed after the semicolon before the /* … */ marker).
// No file in pb_public/js/ starts with 'use strict' (checked by the build), so concatenation keeps the
// behaviour of separate <script> elements – same global scope, same order.
//
// Every file goes through src/minify.js first (comments and indentation only – no renaming, no line
// joins, so the code a browser runs is byte-for-byte the same program). The /* js/<name>.js */ marker
// is kept so a stack trace or a devtools search still points at the original file.
const skipped = [];
function joinJs(files) {
  return files.map(f => {
    const src = readText(f);
    const r = minify(src);
    if (!r.ok) skipped.push(path.basename(f));
    return '/* js/' + path.basename(f, '.js') + '.js */\n' + (r.ok ? r.code : src);
  }).join('\n;');
}


// All inline <script> blocks of the finished page (those without src) and their sha256 hashes
function inlineScriptHashes(html) {
  const hashes = [];
  const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) hashes.push("'sha256-" + crypto.createHash('sha256').update(m[2], 'utf8').digest('base64') + "'");
  return hashes;
}

function applyCsp(html) {
  const anchor = '<meta charset="UTF-8">';
  if (html.indexOf(anchor) < 0) throw new Error('meta charset="UTF-8" not found – cannot place the CSP meta tag');
  if (html.indexOf('Content-Security-Policy') >= 0) throw new Error('the frame already carries a Content-Security-Policy – the build writes it');
  const hashes = inlineScriptHashes(html);
  const policy = [
    "default-src 'self'",
    "script-src 'self' 'wasm-unsafe-eval' " + hashes.join(' '),
    "style-src 'self' 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self' data:",
    "media-src 'self' blob:",
    "connect-src 'self'",
    "worker-src 'self' blob:",
    "frame-src 'self' blob:",
    "object-src 'none'",
    "base-uri 'self'",
    "form-action 'self'",
  ].join('; ');
  return html.replace(anchor, anchor + '\n<meta http-equiv="Content-Security-Policy" content="' + policy.replace(/"/g, '&quot;') + '">');
}

function bundle(html, opts) {
  const pub = opts.pub;
  const files = [];
  const manifest = {};

  const css = matches(CSS_TAG, html);
  const scripts = matches(SCRIPT_TAG, html);
  if (!css.length || !scripts.length) throw new Error('no css/js tags found in the expanded frame');
  // Lazy groups: their files stay in the script list (order), but are built into dist/lazy-<group>.js instead
  // of the startup chunks.
  const lazy = parseLazy(html);
  const deferredNames = scripts.map(s => s.name);
  for (const g of lazy.groups) for (const f of g.files) {
    if (!deferredNames.includes(f)) throw new Error('lazy group "' + g.name + '": js/' + f + '.js is not a deferred <script> in the frame');
  }
  const lazyFileSet = new Set(lazy.files);

  const headEnd = html.indexOf('</head>');
  const headCss = css.filter(c => c.index < headEnd);
  const tailCss = css.filter(c => c.index >= headEnd);

  // ---------- styles ----------
  // The styles do not become a file: they go into the page. A render-blocking <link> costs a whole extra
  // round trip before the first paint - on a 1.28 Mbit line that is ~0.9 s, because the browser only
  // paints after the stylesheet has arrived and been parsed. Inline, it paints as soon as the HTML is
  // there. The price is that the styles are no longer a cacheable file of their own, which does not
  // matter here: the page itself is the shell, and pb_hooks/sw.pb.js keeps it in the shell cache.
  const styleBlock = (name, list) => {
    const raw = list.map(item => readText(path.join(pub, 'css', item.name + '.css'))).join('\n');
    const r = minifyCss(raw);
    if (!r.ok) skipped.push(name + ' (css)');
    const body = r.ok ? r.code : raw;
    return { name: name.replace(/\.css$/, ''), body, count: list.length, bytes: Buffer.byteLength(body) };
  };
  const lazyCssNames = new Set(CSS_GROUPS.flatMap(g => g.files));
  const themeCssNames = new Set(THEME_CSS);
  const coreHeadCss = headCss.filter(c => CORE_CSS.includes(c.name));
  const themeHeadCss = headCss.filter(c => themeCssNames.has(c.name));
  const unknownCss = headCss.filter(c => !CORE_CSS.includes(c.name) && !themeCssNames.has(c.name) && !lazyCssNames.has(c.name));
  if (unknownCss.length) throw new Error('unclassified stylesheets: ' + unknownCss.map(c => c.name + '.css').join(', '));
  const head = styleBlock('app.css', coreHeadCss);
  const theme = styleBlock('app-theme.css', themeHeadCss);
  const tail = tailCss.length ? styleBlock('app-tail.css', tailCss) : null;
  const lazyCssInfo = CSS_GROUPS.map(g => {
    const raw = g.files.map(n => readText(path.join(pub, 'css', n + '.css'))).join('\n');
    const r = minifyCss(raw);
    if (!r.ok) skipped.push('lazy-' + g.name + '.css');
    const body = r.ok ? r.code : raw;
    const name = 'lazy-' + g.name + '.css';
    const version = hash(body);
    files.push({ path: 'pb_public/dist/' + name, content: Buffer.from(body) });
    manifest['dist/' + name] = version;
    return { group: g.name, name, version, bytes: Buffer.byteLength(body), files: g.files, views: g.views, afterTheme: !!g.afterTheme };
  });

  // ---------- the synchronous head scripts, inline ----------
  const sync = matches(SYNC_TAG, html);
  let headInline = null;
  if (sync.length) {
    headInline = sync.map(item => {
      const src = readText(path.join(pub, 'js', item.name + '.js'));
      const r = minify(src);
      if (!r.ok) skipped.push('js/' + path.basename(item.name + '.js'));
      return r.ok ? r.code : src;
    }).join('\n;\n');
    let first = true;
    // Keep the place: the first tag becomes the inline block, the rest disappear, so the order relative
    // to pocketbase.umd.js and to the deferred i18n script stays exactly as in src/frame.html.
    html = html.replace(SYNC_TAG, () => {
      if (!first) return '';
      first = false;
      return '<script data-pinn-head>' + headInline + '</script>';
    });
  }

  // ---------- scripts ----------
  const startup = scripts.filter(s => !lazyFileSet.has(s.name));
  const plan = planStartupChunks(startup);
  const groups = plan.groups;

  const chunkInfo = groups.map((group, i) => {
    const body = joinJs(group.map(s => path.join(pub, 'js', s.name + '.js')));
    const name = 'app-' + (i + 1) + '.js';
    files.push({ path: 'pb_public/dist/' + name, content: Buffer.from(body) });
    manifest['dist/' + name] = hash(body);
    return { name, version: hash(body), bytes: Buffer.byteLength(body), files: group.map(s => s.name) };
  });

  // lazy groups: one file per group, files in the order of their <script> tags
  const lazyInfo = lazy.groups.map(g => {
    const ordered = scripts.filter(s => g.files.includes(s.name)).map(s => s.name);
    const body = joinJs(ordered.map(n => path.join(pub, 'js', n + '.js')));
    const name = 'lazy-' + g.name + '.js';
    const version = hash(body);
    files.push({ path: 'pb_public/dist/' + name, content: Buffer.from(body) });
    manifest['dist/' + name] = version;
    return { group: g.name, name, version, bytes: Buffer.byteLength(body), files: ordered, views: g.views, deps: g.deps };
  });

  // i18n packs: generated from the canonical texts in build.js and written next to the core file.
  const i18nInfo = (opts.i18nPacks || []).map(p => {
    const name = 'zh-' + p.name + '.i18n.js';
    const version = hash(Buffer.from(p.content));
    files.push({ path: 'pb_public/i18n/' + name, content: Buffer.from(p.content) });
    manifest['i18n/' + name] = version;
    return { name: p.name, src: 'i18n/' + name + '?v=' + version, files: p.files, views: p.views };
  });

  // ---------- rewrite the page ----------
  if (tailCss.length) html = html.replace(tailCss[0].tag, TAIL_PLACEHOLDER);
  html = html.replace(CSS_TAG, '').replace(SCRIPT_TAG, '');

  const cssTags = '<!-- ' + coreHeadCss.length + ' core stylesheets inline, ' + lazyCssInfo.length +
    ' view stylesheet groups on demand, put together by src/build.js -->\n' +
    '<style data-pinn-app="' + head.name + '">' + head.body + '</style>\n' +
    (themeHeadCss.length ? '<style data-pinn-app="' + theme.name + '">' + theme.body + '</style>\n' : '');
  const scriptTags = '<!-- ' + startup.length + ' app scripts in ' + chunkInfo.length + ' ordered chunks, bundled by src/build.js' +
    (lazyInfo.length ? '; ' + lazyInfo.length + ' lazy group(s) in dist/lazy-*.js' : '') + ' -->\n' +
    chunkInfo.map(c => '<script defer src="dist/' + c.name + '?v=' + c.version + '"></script>').join('\n') + '\n';

  html = html.replace('<link rel="stylesheet" href="vendor/pinn.css">',
    '<link rel="stylesheet" href="vendor/pinn.css">\n' + cssTags);
  if (tail) html = html.replace(TAIL_PLACEHOLDER, '<style data-pinn-app="' + tail.name + '">' + tail.body + '</style>');

  // The list of app parts sits in front of the (now removed) script block
  const marker = html.indexOf('<!-- App parts under pb_public/js/');
  if (marker < 0) throw new Error('comment block of the app parts not found');
  html = html.slice(0, marker) + scriptTags + html.slice(marker);

  // The lazy groups are announced to js/lazyload.js (src, files, views, deps). Their ?v= is already final.
  if (!/var PINN_LAZY = \{\};/.test(html)) throw new Error('var PINN_LAZY = {}; not found in the page – cannot fill in the lazy groups');
  const lazyConfig = {};
  for (const c of lazyInfo) lazyConfig[c.group] = { src: 'dist/' + c.name + '?v=' + c.version, files: c.files, views: c.views, deps: c.deps };
  html = html.replace(/var PINN_LAZY = \{\};/, 'var PINN_LAZY = ' + JSON.stringify(lazyConfig) + ';');

  // View resources (single source: src/view-assets.js): stylesheet groups and i18n namespace packs.
  if (!/var PINN_VIEW_ASSETS = \{\};/.test(html)) throw new Error('var PINN_VIEW_ASSETS = {}; not found in the page – cannot fill in the view assets');
  const viewConfig = {
    css: { groups: Object.fromEntries(lazyCssInfo.map(g => [g.group, { src: 'dist/' + g.name + '?v=' + g.version, files: g.files, views: g.views, afterTheme: g.afterTheme }])), views: cssForView() },
    i18n: { packs: Object.fromEntries(i18nInfo.map(p => [p.name, { src: p.src, files: p.files, views: p.views }])), views: i18nForView() }
  };
  html = html.replace(/var PINN_VIEW_ASSETS = \{\};/, 'var PINN_VIEW_ASSETS = ' + JSON.stringify(viewConfig) + ';');

  // The core texts are generated in memory by build.js; its hash must not be read from the old disk copy.
  if (opts.coreI18n) {
    const v = hash(Buffer.from(opts.coreI18n));
    files.push({ path: 'pb_public/i18n/zh.i18n.js', content: Buffer.from(opts.coreI18n) });
    manifest['i18n/zh.i18n.js'] = v;
    html = html.replace(/i18n\/zh\.i18n\.js\?v=[^"]+/, 'i18n/zh.i18n.js?v=' + v);
  }

  // ---------- content hashes for everything else (icons, vendor, i18n) ----------
  html = html.replace(/((?:src|href)=")([^"]+)"/g, (all, pre, url) => {
    if (/^(https?:|\/\/|data:|#)/.test(url)) return all;
    // The dist chunks were written by this run only in memory; their ?v= is the hash of the freshly
    // bundled content (set above) and must not be re-read from the previous build on disk.
    if (/^dist\//.test(url)) return all;
    const known = manifest[url.split('?')[0]];
    if (known) return pre + url.split('?')[0] + '?v=' + known + '"';
    const m = url.match(/^([^?]+\.(?:js|css|png|ico|svg|webp|json|woff2?))(?:\?v=[^&]*)?$/);
    if (!m) return all;
    const full = path.join(pub, m[1]);
    if (!fs.existsSync(full)) return all;
    const v = hash(fs.readFileSync(full));
    manifest[m[1]] = v;
    return pre + m[1] + '?v=' + v + '"';
  });

  // ---------- the start check looks at the bundles now ----------
  // base names – the start check looks for <style data-pinn-app="<name>"> in the page
  const styleNames = [head.name].concat(themeHeadCss.length ? [theme.name] : [], tail ? [tail.name] : []);
  html = html.replace(/var PINN_APP_STYLES = \[[^\]]*\];/, 'var PINN_APP_STYLES = ' + JSON.stringify(styleNames) + ';');

  // ---------- content security policy ----------
  // The page is a single file with inline scripts, so the policy needs the sha256 hash of every inline
  // <script> block. They are computed here from the finished page, so they can never fall out of step
  // with a build. The policy is delivered as a <meta http-equiv> tag – report-only is not allowed in a
  // meta tag, so it is enforced. The app has no eval, no new Function and no foreign origins; inline
  // event handlers (onerror on images, the reload button of the start check, the old i18n fallback) were
  // replaced by listeners in js/basics.js and src/frame.html. 'wasm-unsafe-eval' stays in script-src for
  // the PDF and OCR helpers (pdf.js, tesseract), which compile WebAssembly. style-src keeps
  // 'unsafe-inline' because the app sets style attributes in many places (check-csp.js guards the rest).
  html = applyCsp(html);

  return { html, styles: styleNames, headScripts: sync.length, scripts: startup.length, chunkCount: chunkInfo.length, chunks: chunkInfo,
    lazy: lazyInfo.map(c => ({ group: c.group, name: c.name, bytes: c.bytes, files: c.files, views: c.views, deps: c.deps })), lazyCss: lazyCssInfo, i18nPacks: i18nInfo, files, manifest,
    minifySkipped: skipped.slice(), chunkWarnings: plan.unlisted.map(name => 'js/' + name + '.js') };
}

module.exports = { bundle, parseLazy, planStartupChunks };
