#!/usr/bin/env node
/* pinn. – checks the GitHub workflow files (.github/scripts/check-workflows.js, since 2.9.9.1)

   GitHub Actions refuses to run a whole workflow file if its YAML is invalid, which silently disables
   every check in that file. The commonest mistake here is an unquoted name/run value that contains
   ": " (a colon plus space), for example:
     - name: Commit messages (type(scope): summary)        <-- invalid YAML, GitHub rejects the file
     - name: "Commit messages (type(scope): summary)"      <-- OK
   A real YAML parser is not available offline, so this check verifies the two essentials plus that
   exact rule on every plain (unquoted, non block-scalar) value line, and skips the inside of run: | blocks.

   Usage: node .github/scripts/check-workflows.js [folder with .yml files] */

'use strict';
const path = require('path');
const fs = require('fs');
const { ROOT, rel, walk, reporter } = require('./common');

const r = reporter('GitHub workflows');
const dir = process.argv[2] ? path.resolve(process.argv[2]) : path.join(ROOT, '.github', 'workflows');
const files = walk(dir, name => /\.ya?ml$/i.test(name));

if (!files.length) r.fail(rel(dir), 'no .yml workflow files found');

for (const file of files) {
  const text = fs.readFileSync(file, 'utf8');
  if (!/^(?:on|'on'|"on")\s*:/m.test(text)) r.fail(rel(file), 'missing top-level on: trigger');
  if (!/^jobs\s*:/m.test(text)) r.fail(rel(file), 'missing top-level jobs: section');

  const lines = text.split(/\r?\n/);
  let literalIndent = null;
  lines.forEach((raw, i) => {
    const where = rel(file) + ':' + (i + 1);
    const indent = raw.match(/^\s*/)[0].length;
    if (literalIndent !== null) {
      if (!raw.trim() || indent > literalIndent) return; // inside a run: | or description: > block
      literalIndent = null;
    }
    const trimmed = raw.trim();
    if (!trimmed || trimmed.startsWith('#')) return;
    if (/^(?:-\s+)?[A-Za-z_][A-Za-z0-9_-]*:\s*[|>][+-]?\s*(?:#.*)?$/.test(raw)) {
      literalIndent = indent;
      return;
    }
    // key: value on a single line (allow "- name: ...")
    const m = raw.match(/^\s*(?:-\s+)?([A-Za-z_][A-Za-z0-9_-]*):\s+(\S.*?)\s*$/);
    if (!m) return;
    let val = m[2];
    // strip a trailing comment that starts after whitespace ("  # ...")
    const hashIdx = val.search(/\s+#/);
    if (hashIdx >= 0) val = val.slice(0, hashIdx).trimEnd();
    if (/^["'{[]/.test(val)) return;
    if (val.indexOf(': ') >= 0 || /:$/.test(val)) {
      r.fail(where, 'unquoted ' + m[1] + ' value contains ": " or ends with ":" – wrap it in double quotes (YAML forbids it in plain text and GitHub will refuse the whole file)');
    }
  });
}

r.info(files.length + ' workflow file(s) checked (' + (files.length ? files.map(f => path.basename(f)).join(', ') : 'none') + ')');
r.done('every workflow has on:/jobs: and no unquoted ": " values');
