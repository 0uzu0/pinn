// Temporary helper for l10n-audit: inserts "#wg" variant lines into an i18n file WITHOUT rewriting
// the rest of the file (other agents patch the same files concurrently).
// Usage: node .tmp-l10n/insert-wg.js <i18n-file> <map.json>
// The map holds { "<baseKey>": <value> } - the value is written as a #wg line right after the base key.
'use strict';
const fs = require('fs');
const path = require('path');

const file = path.resolve(process.argv[2]);
const map = JSON.parse(fs.readFileSync(path.resolve(process.argv[3]), 'utf8'));

let text = fs.readFileSync(file, 'utf8');
const hadFinalNewline = text.endsWith('\n');
let lines = text.split('\n');

const entries = Object.entries(map);
const added = [];
const skipped = [];

for (const [base, value] of entries) {
  const wgKey = base + '#wg';
  if (lines.some(l => l.trimStart().startsWith('"' + wgKey + '"'))) { skipped.push(wgKey + ' (already there)'); continue; }
  const baseLine = /^(\s*)"([^"]+)":/.exec(lines.find(l => l.trimStart().startsWith('"' + base + '"')) || '');
  const idx = lines.findIndex(l => l.trimStart().startsWith('"' + base + '"'));
  if (idx < 0) { skipped.push(wgKey + ' (base key not found)'); continue; }
  const indent = baseLine ? baseLine[1] : '  ';
  // is the base key the last entry of the object?
  let j = idx + 1;
  while (j < lines.length && lines[j].trim() === '') j++;
  const isLast = j >= lines.length || lines[j].trim().startsWith('});');
  if (isLast) lines[idx] = lines[idx].replace(/,\s*$/, '') + ',';
  const newLine = indent + JSON.stringify(wgKey) + ': ' + JSON.stringify(value) + (isLast ? '' : ',');
  lines.splice(idx + 1, 0, newLine);
  added.push(wgKey);
}

text = lines.join('\n');
if (!hadFinalNewline) text = text.replace(/\n$/, '');
fs.writeFileSync(file, text, 'utf8');

console.log('file: ' + file);
console.log('  added: ' + added.length + (added.length ? '\n    ' + added.join('\n    ') : ''));
if (skipped.length) console.log('  skipped: ' + skipped.length + '\n    ' + skipped.join('\n    '));
