#!/usr/bin/env node
/* pinn. – conservative JavaScript minifier (no dependencies, no renaming)

   Used by src/bundle.js for the chunk text. Only two things are removed: comments, and redundant
   horizontal whitespace. Nothing is renamed and no newline is ever deleted, so automatic semicolon
   insertion and every `return\n value` style line break keep their exact meaning – the output differs
   from the input only in bytes that a JavaScript lexer discards anyway.

   Why not mangle / why not terser: mangling buys ~6 % more gzip than this does (647 KB vs 695 KB on the
   current bundle) but needs a real parser in the build, and pinn's build is deliberately
   "node + nothing else". Comment and indentation removal is where 92 % of the win is.

   Strings, template literals (including ${ } nesting), regular expressions and regex character classes
   are copied verbatim, byte for byte. A regex/division ambiguity is resolved with the usual previous-
   significant-token rule; if the scanner ever leaves that heuristic (unterminated literal, stray
   backslash at EOF), the whole file is returned unchanged and `ok:false` is reported, so the build can
   print a warning instead of shipping something broken.

   api: minify(src) -> { code, ok, saved }   */
'use strict';

// After these the next `/` starts a regex; after anything else it is a division.
const REGEX_AFTER_WORD = new Set([
  'return', 'typeof', 'instanceof', 'in', 'of', 'new', 'delete', 'void', 'case', 'do', 'else', 'yield',
  'await', 'throw'
]);

function isIdStart(c) { return /[A-Za-z_$]/.test(c); }
function isIdPart(c) { return /[A-Za-z0-9_$]/.test(c); }
function isDigit(c) { return c >= '0' && c <= '9'; }

function minify(src) {
  const n = src.length;
  let i = 0;
  let out = '';
  let ok = true;
  // last significant token, for the regex/division decision
  let lastToken = '';      // '', word, ')', ']', '}', '++', '--', 'literal', 'op'
  let lastWord = '';
  let lastCharOut = '';

  const emit = (s) => { out += s; if (s) lastCharOut = s[s.length - 1]; };
  const atLineStart = () => {
    const k = out.length;
    for (let j = k - 1; j >= 0; j--) {
      const c = out[j];
      if (c === '\n') return true;
      if (c !== ' ' && c !== '\t') return false;
    }
    return true;
  };

  while (i < n) {
    const c = src[i];

    // ---- line comment: drop the text, keep the line break
    // `//` and `/*` are always comments – an empty regex literal does not exist, so these two-character
    // sequences can never be the start of a regular expression (ES lexical grammar: Comment wins).
    if (c === '/' && src[i + 1] === '/') {
      i += 2;
      while (i < n && src[i] !== '\n') i++;
      continue;
    }
    // ---- block comment
    if (c === '/' && src[i + 1] === '*') {
      let j = i + 2;
      let hadNl = false;
      while (j < n && !(src[j] === '*' && src[j + 1] === '/')) {
        if (src[j] === '\n') hadNl = true;
        j++;
      }
      if (j >= n) { ok = false; break; }             // unterminated -> give up on this file
      i = j + 2;
      if (hadNl) emit('\n'); else emit(' ');
      continue;
    }

    // ---- strings and template literals: copy verbatim
    if (c === '"' || c === "'") {
      const q = c;
      let j = i + 1;
      while (j < n) {
        const d = src[j];
        if (d === '\\') { j += 2; continue; }
        if (d === q) { j++; break; }
        if (d === '\n') { ok = false; break; }        // unterminated
        j++;
      }
      if (!ok) break;
      emit(src.slice(i, j));
      i = j;
      lastToken = 'literal'; lastWord = '';
      continue;
    }
    if (c === '`') {
      let j = i + 1;
      let depth = 0;
      while (j < n) {
        const d = src[j];
        if (d === '\\') { j += 2; continue; }
        if (depth === 0 && d === '`') { j++; break; }
        if (depth === 0 && d === '$' && src[j + 1] === '{') { depth = 1; j += 2; continue; }
        if (depth > 0) {
          if (d === '{') depth++;
          else if (d === '}') depth--;
        }
        j++;
      }
      if (j > n) { ok = false; break; }
      emit(src.slice(i, j));
      i = j;
      lastToken = 'literal'; lastWord = '';
      continue;
    }

    // ---- regex literal
    if (c === '/' && regexAllowed()) {
      let j = i + 1;
      let inClass = false;
      let closed = false;
      while (j < n) {
        const d = src[j];
        if (d === '\\') { j += 2; continue; }
        if (d === '\n') break;
        if (inClass) { if (d === ']') inClass = false; j++; continue; }
        if (d === '[') { inClass = true; j++; continue; }
        if (d === '/') { j++; closed = true; break; }
        j++;
      }
      if (!closed) { ok = false; break; }
      while (j < n && /[a-z]/i.test(src[j])) j++;      // flags
      emit(src.slice(i, j));
      i = j;
      lastToken = 'literal'; lastWord = '';
      continue;
    }

    // ---- whitespace
    if (c === ' ' || c === '\t' || c === '\r') {
      let j = i;
      while (j < n && (src[j] === ' ' || src[j] === '\t' || src[j] === '\r')) j++;
      i = j;
      if (!atLineStart()) emit(' ');                  // indent and trailing spaces go away
      continue;
    }
    if (c === '\n') {
      let j = i;
      while (j < n && (src[j] === '\n' || src[j] === '\r' || src[j] === ' ' || src[j] === '\t')) j++;
      emit('\n');                                     // never drop a line break, only blank lines
      i = j;
      continue;
    }

    // ---- identifiers, keywords, numbers
    if (isIdStart(c) || c === '\\') {
      let j = i + 1;
      while (j < n && isIdPart(src[j])) j++;
      const w = src.slice(i, j);
      emit(w);
      i = j;
      lastToken = 'word'; lastWord = w;
      continue;
    }
    if (isDigit(c) || (c === '.' && isDigit(src[i + 1]))) {
      let j = i + 1;
      while (j < n && (isIdPart(src[j]) || src[j] === '.')) j++;
      emit(src.slice(i, j));
      i = j;
      lastToken = 'literal'; lastWord = '';
      continue;
    }

    // ---- everything else: copy, and classify for the next regex decision
    if (c === ')' || c === ']') { emit(c); i++; lastToken = c; lastWord = ''; continue; }
    if (c === '}') { emit(c); i++; lastToken = '}'; lastWord = ''; continue; }
    if ((c === '+' || c === '-') && src[i + 1] === c) { emit(c + c); i += 2; lastToken = c + c; lastWord = ''; continue; }
    emit(c); i++; lastToken = 'op'; lastWord = '';
  }

  if (!ok) return { code: src, ok: false, saved: 0 };
  return { code: out, ok: true, saved: src.length - out.length };

  function regexAllowed() {
    if (lastToken === '' || lastToken === 'op' || lastToken === '{' || lastToken === '}' ||
        lastToken === ';' || lastToken === ',') return true;
    if (lastToken === 'word') return REGEX_AFTER_WORD.has(lastWord);
    if (lastToken === ')' || lastToken === ']' || lastToken === 'literal' ||
        lastToken === '++' || lastToken === '--') return false;
    return true;
  }
}


// ---- styles: the same idea, but CSS has no automatic semicolon insertion to worry about, so the only
// thing that is removed here is comments and indentation. Words are never joined: `calc(1px - 2px)` and
// `a, b` keep every space that was inside a line, and quoted strings (content:"/*", url("a;b")) are
// copied verbatim. A file with an unterminated string or comment is returned unchanged.
function minifyCss(src) {
  const n = src.length;
  let out = '';
  let i = 0;
  let q = null;
  while (i < n) {
    const c = src[i];
    if (q) {
      out += c;
      if (c === '\\') { out += src[i + 1] || ''; i += 2; continue; }
      if (c === q) q = null;
      i++;
      continue;
    }
    if (c === '"' || c === "'") { q = c; out += c; i++; continue; }
    if (c === '/' && src[i + 1] === '*') {
      const j = src.indexOf('*/', i + 2);
      if (j < 0) return { code: src, ok: false, saved: 0 };
      // a comment that spanned lines stays as one line break, so the structure is still readable
      // a comment can separate two values (`margin:0/*x*/5px`), so it leaves one space (or the line
      // break it covered) behind – never nothing
      out += src.slice(i, j).indexOf('\n') >= 0 ? '\n' : ' ';
      i = j + 2;
      continue;
    }
    if (c === '\n') {
      let j = i;
      while (j < n && /[\n\r \t]/.test(src[j])) j++;
      out += '\n';
      i = j;
      continue;
    }
    if (c === ' ' || c === '\t' || c === '\r') {
      let j = i;
      while (j < n && (src[j] === ' ' || src[j] === '\t' || src[j] === '\r')) j++;
      // indentation at the start of a line and trailing spaces before a line break are dropped
      const atStart = out === '' || out.endsWith('\n');
      const nextIsNl = j >= n || src[j] === '\n';
      if (!atStart && !nextIsNl) out += ' ';
      i = j;
      continue;
    }
    out += c;
    i++;
  }
  if (q) return { code: src, ok: false, saved: 0 };
  return { code: out, ok: true, saved: src.length - out.length };
}

module.exports = { minify, minifyCss };
if (require.main === module) {
  const fs = require('fs');
  for (const f of process.argv.slice(2)) {
    const src = fs.readFileSync(f, 'utf8');
    const isCss = /\.css$/.test(f);
    const r = isCss ? minifyCss(src) : minify(src);
    console.log((r.ok ? 'ok   ' : 'SKIP ') + f + '  ' + src.length + ' -> ' + r.code.length);
    if (r.ok && process.argv.includes('-w')) fs.writeFileSync(f, r.code);
  }
}
