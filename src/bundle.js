#!/usr/bin/env node
/* pinn. – bundles the app page (src/bundle.js, used by src/build.js)

   The page is built from src/ and then bundled in the same run – there is no second build step and no
   separate "optimised" page:

     css/<a>.css  (39 in frame.html, 36 in the head)  →  <style data-pinn-app="app"> inline in the page
                                                        + <style data-pinn-app="app-tail"> at the end
     5 sync <script src> in the head                  →  one <script data-pinn-head> inline in the page
     js/<a>.js    (137 defer scripts, order matters)  →  dist/app-1.js … dist/app-<n>.js
                     every one of them through src/minify.js first (comments + indentation, no renaming)

   Why:
   - 39 stylesheets and 137 scripts are 176 round trips on a slow line before the app can start. The same
     code in two style files and n script files runs in exactly the same order (classic scripts, one global
     scope, no bundler), but the browser needs only 2 + n requests.
   - Every ?v= becomes a content hash instead of the global version, so an update re-downloads only the
     files that really changed (one chunk, ~130 KB gzip) instead of all 1.4 MB.
   - The service worker (pb_hooks/sw.pb.js) caches /dist/ like /js/ and /css/, and _alt/ files are not
     touched: the loose files stay in the repository as the source that this script reads.

   Exports: bundle(html, { pub, chunks }) -> { html, styles, scripts, chunks, files, manifest }
   files: [{ path: 'pb_public/dist/app-1.js', content: Buffer }] – the caller writes them. */

'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { minify, minifyCss } = require('./minify');

const CSS_TAG = /<link rel="stylesheet" href="css\/([a-z0-9]+)\.css\?v=[^"]*">\n?/g;
const SCRIPT_TAG = /<script defer src="js\/([a-z0-9]+)\.js\?v=[^"]*"><\/script>\n?/g;
// The synchronous head scripts: they have to run before the body is parsed, but they do not have to be
// five separate files – inline them and the parser never waits for the network (measured: FCP 1324 → 1032 ms
// on a 1.28 Mbit line, five round trips gone).
const SYNC_TAG = /<script src="js\/([a-z0-9]+)\.js\?v=[^"]*"><\/script>\n?/g;
const TAIL_PLACEHOLDER = '<!--OPT-TAIL-CSS-->';

function hash(buf) { return crypto.createHash('sha256').update(buf).digest('hex').slice(0, 10); }
function readText(file) { return fs.readFileSync(file, 'utf8').replace(/\r\n/g, '\n'); }

function matches(re, text) {
  const out = [];
  let m;
  re.lastIndex = 0;
  while ((m = re.exec(text))) out.push({ name: m[1], tag: m[0], index: m.index });
  return out;
}

// Classic scripts: '\n;\n' keeps a missing semicolon at the end of a file from swallowing the next one.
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
  }).join('\n;\n');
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
  const count = Math.max(1, opts.chunks || 8);
  const files = [];
  const manifest = {};

  const css = matches(CSS_TAG, html);
  const scripts = matches(SCRIPT_TAG, html);
  if (!css.length || !scripts.length) throw new Error('no css/js tags found in the expanded frame');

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
  const head = styleBlock('app.css', headCss);
  const tail = tailCss.length ? styleBlock('app-tail.css', tailCss) : null;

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
  const total = scripts.reduce((n, s) => n + fs.statSync(path.join(pub, 'js', s.name + '.js')).size, 0);
  const target = total / count;
  const groups = [];
  let current = [], size = 0;
  for (const s of scripts) {
    current.push(s);
    size += fs.statSync(path.join(pub, 'js', s.name + '.js')).size;
    if (size >= target && groups.length < count - 1) { groups.push(current); current = []; size = 0; }
  }
  if (current.length) groups.push(current);

  const chunkInfo = groups.map((group, i) => {
    const body = joinJs(group.map(s => path.join(pub, 'js', s.name + '.js')));
    const name = 'app-' + (i + 1) + '.js';
    files.push({ path: 'pb_public/dist/' + name, content: Buffer.from(body) });
    manifest['dist/' + name] = hash(body);
    return { name, version: hash(body), bytes: Buffer.byteLength(body), files: group.map(s => s.name) };
  });

  // ---------- rewrite the page ----------
  if (tailCss.length) html = html.replace(tailCss[0].tag, TAIL_PLACEHOLDER);
  html = html.replace(CSS_TAG, '').replace(SCRIPT_TAG, '');

  const cssTags = '<!-- ' + headCss.length + ' stylesheets inline, put together by src/build.js -->\n' +
    '<style data-pinn-app="' + head.name + '">' + head.body + '</style>\n';
  const scriptTags = '<!-- ' + scripts.length + ' app scripts in ' + chunkInfo.length + ' ordered chunks, bundled by src/build.js -->\n' +
    chunkInfo.map(c => '<script defer src="dist/' + c.name + '?v=' + c.version + '"></script>').join('\n') + '\n';

  html = html.replace('<link rel="stylesheet" href="vendor/pinn.css">',
    '<link rel="stylesheet" href="vendor/pinn.css">\n' + cssTags);
  if (tail) html = html.replace(TAIL_PLACEHOLDER, '<style data-pinn-app="' + tail.name + '">' + tail.body + '</style>');

  // The list of app parts sits in front of the (now removed) script block
  const marker = html.indexOf('<!-- App parts under pb_public/js/');
  if (marker < 0) throw new Error('comment block of the app parts not found');
  html = html.slice(0, marker) + scriptTags + html.slice(marker);

  // ---------- content hashes for everything else (icons, vendor, i18n) ----------
  html = html.replace(/((?:src|href)=")([^"]+)"/g, (all, pre, url) => {
    if (/^(https?:|\/\/|data:|#)/.test(url)) return all;
    // The dist chunks were written by this run only in memory; their ?v= is the hash of the freshly
    // bundled content (set above) and must not be re-read from the previous build on disk.
    if (/^dist\//.test(url)) return all;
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
  const styleNames = [head.name].concat(tail ? [tail.name] : []);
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

  return { html, styles: styleNames, headScripts: sync.length, scripts: scripts.length, chunkCount: chunkInfo.length, chunks: chunkInfo, files, manifest, minifySkipped: skipped.slice() };
}

module.exports = { bundle };
