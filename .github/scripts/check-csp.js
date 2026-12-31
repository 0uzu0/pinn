#!/usr/bin/env node
/* pinn. – checks the content security policy of the built page (.github/scripts/check-csp.js, since 2.9.9.1)

   pb_public/index.html carries a <meta http-equiv="Content-Security-Policy"> that src/bundle.js writes at
   build time, with the sha256 hash of every inline <script> block. This check makes sure the page and its
   policy still agree, and that nothing the policy would block slips back in:
     1. the meta tag exists, script-src has neither 'unsafe-inline' nor 'unsafe-eval' (but 'wasm-unsafe-eval'
        for pdf.js / tesseract), object-src is 'none' and base-uri is 'self'
     2. every inline <script> block is covered by exactly one hash in script-src (and no hash is left over)
     3. no inline event handler attributes (onclick="…", onclick='…', onerror="…", setAttribute('onclick', …))
        in the app sources AND in the web part of the add-ons (addons/<id>/pb_public) – add-on pages render
        into the same document and obey the same policy. An earlier version of this check only looked at
        src/ and pb_public/js and therefore missed onclick="event.stopPropagation()" in pets.js.
     4. no javascript: URLs (also blocked by script-src)
     5. the security headers in caddy/Caddyfile are still present (X-Content-Type-Options, X-Frame-Options,
        Referrer-Policy, Permissions-Policy, Strict-Transport-Security) */

'use strict';
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { ROOT, reporter, walk } = require('./common');

const r = reporter('Content security policy');
const PAGE = path.join(ROOT, 'pb_public', 'index.html');
let html = '';
try { html = fs.readFileSync(PAGE, 'utf8'); } catch (e) { r.fail('pb_public/index.html', 'cannot be read: ' + e.message); }

// Standard HTML event handler attribute names without the leading "on". Bounded on the left by start of
// line or whitespace / '<' / quote / backtick / '=' / '+' so that "data-addon-only=" or "common=" in a text
// never matches.
const EVENTS = 'abort|afterprint|animationcancel|animationend|animationiteration|animationstart|auxclick|beforeinput|beforeprint|beforetoggle|beforeunload|blur|cancel|canplay|canplaythrough|change|click|close|compositionend|compositionstart|compositionupdate|contextmenu|copy|cuechange|cut|dblclick|drag|dragend|dragenter|dragleave|dragover|dragstart|drop|durationchange|emptied|ended|error|focus|focusin|focusout|formdata|fullscreenchange|fullscreenerror|gotpointercapture|input|invalid|keydown|keypress|keyup|load|loadeddata|loadedmetadata|loadstart|lostpointercapture|mousedown|mouseenter|mouseleave|mousemove|mouseout|mouseover|mouseup|paste|pause|play|playing|pointercancel|pointerdown|pointerenter|pointerleave|pointermove|pointerout|pointerover|pointerup|progress|ratechange|reset|resize|scroll|scrollend|securitypolicyviolation|seeked|seeking|select|selectionchange|selectstart|slotchange|stalled|submit|suspend|timeupdate|toggle|touchcancel|touchend|touchmove|touchstart|transitioncancel|transitionend|transitionrun|transitionstart|unhandledrejection|unload|volumechange|waiting|wheel';
const HANDLER = new RegExp(String.raw`(?:^|[\s<'"\`=+])on(?:` + EVENTS + String.raw`)\s*=\s*\\?['"]`, 'gi');
const SET_ATTR = new RegExp(String.raw`\bsetAttribute\(\s*\\?['"` + String.fromCharCode(96) + String.raw`']on[a-z]+`, 'gi');
const JS_URL = /(?:href|src|action)\s*=\s*['"]?\s*javascript:/gi;
const JS_URL_ESC = /javascript\s*:\s*[a-z_$]/gi;

const meta = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]*)">/);
if (!meta) {
  r.fail('pb_public/index.html', 'no Content-Security-Policy meta tag – run  node src/build.js');
} else {
  const policy = meta[1];
  const scriptSrc = (policy.split(';').map(s => s.trim()).find(s => s.startsWith('script-src ')) || '');
  if (!scriptSrc) r.fail('pb_public/index.html', 'the policy has no script-src');
  if (/'unsafe-inline'/.test(scriptSrc)) r.fail('pb_public/index.html', "script-src must not contain 'unsafe-inline'");
  if (/'unsafe-eval'/.test(scriptSrc)) r.fail('pb_public/index.html', "script-src must not contain 'unsafe-eval'");
  if (!/object-src 'none'/.test(policy)) r.fail('pb_public/index.html', "the policy must contain object-src 'none'");
  if (!/base-uri 'self'/.test(policy)) r.fail('pb_public/index.html', "the policy must contain base-uri 'self'");

  const listed = new Set((scriptSrc.match(/'sha256-[A-Za-z0-9+/=]+'/g) || []).map(s => s.slice(1, -1)));
  const inline = [];
  const re = /<script(?![^>]*\bsrc=)([^>]*)>([\s\S]*?)<\/script>/g;
  let m;
  while ((m = re.exec(html))) inline.push('sha256-' + crypto.createHash('sha256').update(m[2], 'utf8').digest('base64'));
  for (const h of inline) if (!listed.has(h)) r.fail('pb_public/index.html', 'inline script without a matching hash in script-src (' + h.slice(0, 24) + '…)');
  for (const h of listed) if (!inline.includes(h)) r.fail('pb_public/index.html', 'script-src lists a hash that no inline script matches any more (' + h.slice(0, 24) + '…)');
  r.info(inline.length + ' inline script block(s), ' + listed.size + ' hash(es) in script-src, style-src keeps \'unsafe-inline\'');
}

// 3 + 4. inline handlers and javascript: URLs would be blocked by the policy
const sources = walk(path.join(ROOT, 'src'), n => n.endsWith('.html'))
  .concat(walk(path.join(ROOT, 'pb_public'), (n, full) => n.endsWith('.js') && !full.includes('/dist/')))
  .concat(walk(path.join(ROOT, 'addons'), (n, full) => (n.endsWith('.js') || n.endsWith('.html')) && full.includes('/pb_public/')));

let handlers = 0;
for (const file of sources) {
  const src = fs.readFileSync(file, 'utf8');
  const lines = src.split('\n');
  lines.forEach((line, i) => {
    const where = path.relative(ROOT, file).split(path.sep).join('/') + ':' + (i + 1);
    // Pure comment lines explaining why inline handlers are banned do not execute
    const trimmed = line.trim();
    if (/^(\/\/|\*|\/\*)/.test(trimmed) && !/innerHTML/.test(trimmed)) return;
    HANDLER.lastIndex = 0; SET_ATTR.lastIndex = 0; JS_URL.lastIndex = 0;
    let m;
    while ((m = HANDLER.exec(line))) {
      handlers++;
      r.fail(where, 'inline event handler ' + m[0].trim().slice(0, 40) + '… – blocked by the CSP; use addEventListener or the data-pinn-rm-* attributes of js/basics.js');
    }
    while ((m = SET_ATTR.exec(line))) {
      handlers++;
      r.fail(where, 'setAttribute of an event handler ' + m[0] + ' – blocked by the CSP; use addEventListener');
    }
    for (const re2 of [JS_URL, JS_URL_ESC]) {
      re2.lastIndex = 0;
      while ((m = re2.exec(line))) {
        r.fail(where, 'javascript: URL – blocked by the CSP; use addEventListener');
        break;
      }
    }
  });
}
r.info(sources.length + ' source file(s) checked (app + add-ons), ' + handlers + ' inline handler(s)');

// 5. Caddy security headers
const caddyFile = path.join(ROOT, 'caddy', 'Caddyfile');
if (fs.existsSync(caddyFile)) {
  const caddy = fs.readFileSync(caddyFile, 'utf8');
  ['X-Content-Type-Options', 'X-Frame-Options', 'Referrer-Policy', 'Permissions-Policy', 'Strict-Transport-Security'].forEach(h => {
    if (caddy.indexOf(h) < 0) r.fail('caddy/Caddyfile', 'security header ' + h + ' is missing');
  });
}
r.done();
