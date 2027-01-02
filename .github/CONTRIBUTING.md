# Contributing to pinn.

## 🇬🇧 English

Thank you for helping! Bug reports, ideas, translations and code are all welcome.

- **Bugs and ideas:** open an issue. For bugs please add your pinn. version (Settings → Updates), the device and browser, what happened, what you expected and the steps to get there.
- **Security problems:** please do **not** open a public issue – report them privately as described in [SECURITY.md](SECURITY.md).
- **Questions and feedback:** Discussions are the right place.

### How the code is organised

pinn. has **no external bundler, no module loader and no npm dependencies**: the small build and bundle scripts in `src/` use only Node.js built-ins, and the repository still contains the finished page like an installation on the NAS:

| Folder / file | What it is |
|---|---|
| `pb_public/index.html` | The app page – **built** from `src/`, do not edit it by hand |
| `src/` | Sources of the page: `frame.html` (frame), `parts/` (screens, pages, popups), `version.txt`, `build.js` – see [src/README.md](../src/README.md) |
| `pb_public/js/` | App code as plain `<script>` files (no modules) |
| `pb_public/css/` | Stylesheets |
| `pb_public/i18n/` | Texts by key, one file per language (`en.i18n.js`, `zh.i18n.js`) – English is the reference (since 1.111.0, see [Texts](#texts)) |
| `pb_hooks/` | Server: PocketBase hooks (`*.pb.js`) and their shared modules (`pinn-*.js`) |
| `addons/` | Add-ons, one folder each – see the [add-on guide](../addons/README.md) |
| `docker/` | The ready-made image and the Portainer stack |
| `pinn-setup.sh`, `pinn-maintenance.sh` | Installation/update and the maintenance container (POSIX `sh`) |
| `.github/` | GitHub Actions (`workflows/check.yml`), the checks (`scripts/`), this file, images |

### Rules that matter here

1. **One global scope.** All files in `pb_public/js/` and the inline scripts of `index.html` share one global scope, in the order of the `<script src>` lines in `src/frame.html`. A top-level `let`/`const`/`class` name may exist only once in the whole page, and a file may only use other files' names *at load time* if those files load earlier.
2. **New app file** `pb_public/js/<name>.js` (or `css/<name>.css`) needs its line in `src/frame.html` and, for JavaScript, at the end `(window.PINN_PARTS = window.PINN_PARTS || []).push('<name>');` (the start check uses it). `src/build.js` fills in the start check, regenerates the `target_of()` app lists in `pinn-setup.sh` from `src/frame.html` and refreshes the reserved IDs in the `DATA` block of `addons/pinn-addon.js`; never edit the block between `# >>> app file targets` and `# <<< app file targets` by hand – `node src/build.js --check` verifies it. Avoid names containing *push*, *ad*, *track* or *analytics* – ad blockers block such files. If you **rename or remove** an app file, also add its old path to `OBSOLETE` in `pinn-setup.sh`, so that updates tidy it up on the NAS (it is moved to `_alt/`, not deleted).
3. **HTML** is changed in `src/`, then `node src/build.js`. Keep element IDs – the scripts use them.
4. **Hooks** are named with a dot (`example.pb.js`, not `example_pb.js`). Shared code goes into a module that is not a `*.pb.js` and is loaded with ``require(`${__hooks}/pinn-example.js`)``.
5. **Everything in English.** Since 2.0.0 the whole project is English: functions and variables, files, comments, database collections and fields, stored values, API routes, keys of answers, add-on IDs, storage keys, element IDs and text keys. Please keep it that way. The former German names still work for older add-ons and app windows – they are forwarded (`js/oldnames.js`, an alias block at the end of each server module, `pb_hooks/pinn-zeit.js` → `pinn-time.js` …) – but never use them in new code. What became what is in [MIGRATION-2.0.md](../MIGRATION-2.0.md), also the few names that stay German on purpose. Every text the user sees comes from a **key** (see [Texts](#texts)) – no visible texts written into the code. Dates are formatted with `PINN_I18N.language.locale`, never with a fixed `'de-DE'`.
6. **Input fields:** the page must move up when the on-screen keyboard appears (see `js/keyboard.js`).
7. **Child lock:** the editor functions `openTaskModal`, `openEditTaskModal`, `openAddEventModal`, `openMealModal`, `openPinboardEditor` and `openKidRoutineEditor` are wrapped after loading – never hand them over directly at load time (`addEventListener('click', openTaskModal)`), always call them inside a function (`() => openTaskModal()`).
8. The **version number** and the version log (`js/versionlog.js`) are maintained by the maintainer when a release is made – please leave them as they are in pull requests.

### Texts

Every text of the app comes from a **text key** (since 1.111.0; complete since 1.119.3, when the old dictionaries in `pb_public/lang/` were removed). The code asks for a text by its key, the language file of the chosen language delivers it.

- **In JavaScript:** `tk('settings.region.title')` returns the text in the user's language. With values: `tk('tasks.open', { n: 3 })` – placeholders have names (`{n}`, `{name}`, `{date}`).
- **In HTML (`src/`):** `<span data-tk="settings.region.title">Language &amp; region</span>` – keep the English text inside, so the HTML stays readable (`check-keys.js` makes sure it matches). Attributes: `data-tk-attr="placeholder:lists.add.hint;title:common.save"`. Markup from the language file: `data-tk-html="key"`. For HTML you add later, call `PINN_I18N.apply(element)`.
- **Files:** `pb_public/i18n/<code>.i18n.js`, one line per key, sorted. `en.i18n.js` is the reference; every language that can be chosen needs every key.
- **Plurals:** a text can be an object with plural forms, chosen by the value `n`: `{ "one": "{n} open task", "other": "{n} open tasks" }`. Which forms a language needs is listed in `FORMS` of `pb_public/js/textcore.js` – Russian, for example, needs `one`, `few` and `many`. The same file exists as `pb_hooks/pinn-textcore.js` for the server; both must stay identical.
- **Flat share:** a variant `"<key>#wg"` is used when a household is set to flat share (family members → flatmates). Inside `[data-no-term]` (sign-in, main admin, the switch between family and flat share) the variant is never used, and keys starting with `login.`, `mainAdmin.`, `settings.household.` or `maint.` (backups & updates – they always concern every family on the server) get none. The family emoji follows the same rule: `PINN_I18N.famIcon()` in JavaScript, `data-fam-ico` in HTML.
- **When HTML texts are filled in:** once, right before the app scripts run (`src/frame.html` calls `PINN_I18N.apply(document.body)`). A script may change the text of an element with `data-tk` afterwards – it is not overwritten again.
- **Key names:** `area.part.name` in English, e.g. `settings.region.country`, `emergency.police`, `common.save`.
- **Adding texts:** write the text in both languages that can be chosen, English and Chinese. `node .github/scripts/i18n-keys.js put <map.json>` writes many keys at once (`{ "<key>": { "en": "…", "zh": "…" } }`, `null` removes a key) and adds the flat share variant `#wg` automatically; one text by hand: `set <key> <lang> "<text>"`; `remove <key>`; `format`. The header of the script explains the options.
- **Push messages of the server:** the modules in `pb_hooks/` build their messages in English with `text('push.<key>', { … })` of `pb_hooks/pinn-pushtext.js`. For every recipient pinn. recognises the English text again and sends it in their language, from the same files (keys starting with `push.`, read on the server through `pinn-textcore.js`). A new push message needs its `push.` key in every language file (`check-hooks.js` tests it).
- **Messages of the server to the app** (errors, hints): add a key `srv.<name>` in all languages with `i18n-keys.js put`, then write `msg('srv.<name>', { … })` from `pinn-messages.js` in the hook. The server answers in English, `apiFetch` shows the message in the language of the app. `pb_hooks/pinn-messages.js` and `pb_public/js/servermessages.js` are the same file and written by `i18n-keys.js` – do not edit them by hand.
- **Standard names** (categories, storage places, kitchen appliances, units, funds, titles of automatic household tasks) are stored once and shown translated: `i18nT(name)`, package units with `unitForCount`. `js/standardnames.js` maps the known names (German ones of older versions, English ones since 2.0.0) to keys `std.*`; renamed or own names stay unchanged. Never translate the stored value itself.
- **Version log:** German and English only. A new entry in `js/versionlog.js` also needs its English text in `pb_public/i18n/versionlog.en.js` (loaded only when the log or the news in the bell are shown); every other language shows English.
- **A new language:** add a line to `PINN_LANGUAGES` in `pb_public/js/languages.js` (with `hidden: true` until it is complete), a plural rule to `RULES`/`FORMS` in both text core files and a file `pb_public/i18n/<code>.i18n.js`. A hidden language can be tried out on one device with `localStorage.setItem('pinn.languages.all', '1')` in the browser console – keys it does not have yet show the English text. A new language is translated step by step: `node .github/scripts/i18n-keys.js todo <lang> todo.json [prefix …]` writes the keys still missing (with the English text) into a file, `lang <lang> <map.json>` writes the translated texts of that one language (plural forms and placeholders are checked, `#wg` is added). The text check shows the progress of a hidden language as a warning. Also add the language to the own text tables of `setupwizard.js`, `dataexport.js`, `js/setupstart.js` and `js/export.js` (and to `META.language` in `pb_hooks/pinn-setupwizard.js`) and – for the flat share variants – to `TERMS` in `i18n-keys.js`.

### Add-ons

Want to build an add-on (own page, tiles, texts, server part) instead of changing the core? Everything you need – folder, manifest,
registration, texts, server, checks and publishing – is in the **[add-on guide](../addons/README.md)**.
You can share it without a pull request: as a [community add-on](../addons/README.md#10-community-add-ons) in the discussions, with the tool `addons/pinn-addon.js`.

### Routes and stored values

- **Routes** have English addresses: `/api/pinn/<area>/<action>`. Read the body with `input(e)` and answer with `answer(e, { … })` from `pinn-routes.js`; query parameters and headers come through `pinn-params.js`. In the app call routes with `apiFetch` only (it sends the sign-in and `X-Pinn-Api: 2`). A new route needs nothing else.
- **Never remove a former address** (`ROUTES` in `pinn-routes.js`): open app windows, shortcuts, calendar subscriptions and add-ons still use them. Through such an address the answer has the former names as well.
- **Handlers of PocketBase run isolated**: they cannot see variables at the top level of a `*.pb.js` file, nor loop variables. Load what you need inside the handler with `require()`.
- **Fixed values in stored data** (types, states, categories …) are English. If you rename one, add the former value to `js/vocab.js` **and** `pb_hooks/pinn-vocab.js` (both files must be identical) and append a step to `MIGRATIONS`, so that older backups and offline changes are still understood.

### Database changes

The database schema lives in one place, `pb_hooks/pinn-schema.js` (since 1.110.0):

- **New collection or field:** add it to the module's ensure function. A new module adds its ensure function to `CHECKS` – these run on every start and only add what is missing.
- **Anything else** (renaming or removing fields, moving or cleaning up data, dropping old collections): append a step to `MIGRATIONS` with the next version number, e.g. `{ version: 2, name: "remove-old-view", up: () => … }`. Each step runs exactly once and is recorded in the collection `pinn_schema`. Never change, reorder or remove a released step – add a new one. Use `$app.runInTransaction((txApp) => { … })` for data changes (only `txApp` inside), make every step safe to repeat after a partial run and keep a backup copy of anything you delete or rewrite.
- `check-hooks.js` checks both lists and runs the steps against a simulated database. The header of `pinn-schema.js` has the details.

### Checks

Every push and pull request runs [`workflows/check.yml`](workflows/check.yml). Run the same checks on your computer before opening a pull request (Node.js 18 or newer, nothing to install):

```sh
node src/build.js                      # after changing anything in src/
node .github/scripts/check-all.js      # all checks
node .github/scripts/check-all.js ~/pocketbase   # … plus the PocketBase smoke test (path of a PocketBase program)
```

The real-browser smoke test is separate from `check-all.js`. It needs Playwright outside the repository
and a PocketBase program; without Playwright it prints `e2e skipped (playwright not installed)` and exits
with 0:

```sh
NODE_PATH="$HOME/.cache/pinn-e2e-pw/node_modules" node .github/scripts/check-e2e.js ~/pocketbase
```

See [`.github/e2e/README.md`](e2e/README.md) for installing Playwright, using a local Chrome/Edge, and the
temporary `/pb_data` link the hooks need. On Linux/macOS create that dedicated symlink first if `/pb_data`
does not exist; Windows uses a temporary junction automatically.

| Check | What it finds |
|---|---|
| `node src/build.js --check` | `pb_public/index.html`, its `dist/` bundles or the generated `target_of()` app lists in `pinn-setup.sh` do not match `src/` (forgot to build, edited a built file, or edited the generated setup block by hand) |
| `check-syntax.js` | Syntax errors in app files, language files, hooks, inline scripts, JSON and shell scripts (`sh -n`) |
| `check-lint.js` | Missing registration, files that are never loaded, global names declared twice, hook files named with `_`, `require()` of hook modules that do not exist, merge conflict markers |
| `check-hooks.js` | Runs every hook in a sandbox that stands in for PocketBase: hooks that fail while loading, routes or cron jobs registered twice, invalid cron schedules, top-level declarations in `*.pb.js` (handlers cannot see them), functions used from a `pinn-*.js` module that it does not export, unit tests of the update check. `--list` prints all routes |
| `smoke-pocketbase.js` | Second job on GitHub: starts a real PocketBase (version from `docker-compose.yaml`) with an empty database and sends a request to every route – fails if PocketBase does not start, the app page is missing or a protected route answers 404; public routes that need a configuration or the internet only give a warning |
| `check-e2e.js` | Optional browser job on GitHub: Playwright in headless Chromium drives all eleven views, the recipe print-card dialog, task creation and reload persistence, global search and the service-worker offline shell against a fresh temporary PocketBase. Playwright is installed outside the repository; missing Playwright is a clean skip with exit 0. Screenshots, browser errors, `pocketbase.log` and `runner.log` are kept on failure |
| `check-keys.js` | Text keys (`pb_public/i18n/`): every key of `en.i18n.js` exists in every language that can be chosen, plural forms and placeholders are complete, every key used in the code (`tk('…')`, `data-tk`) exists and the English text in the HTML matches; the two text core files are identical and their plural rules agree with Node.js; `js/languages.js` is tried out in a simulated page |
| `check-setup.js` | The clean-up list `OBSOLETE` of `pinn-setup.sh`: fails if it names a file that is still part of the repository, still loaded by the app or not a plain path below `pb_public/` or `pb_hooks/`; runs the shell block in a temporary folder to prove it moves only the listed files |
| `check-addons.js` | Add-ons: manifest, checksums, texts in English and Chinese, allowed paths, catalogue |
| `check-comments.js` | Comments that still look German (words with ä/ö/ü/ß or common German words) in JavaScript, HTML sources, CSS, shell scripts and configuration files. Quoted text (`"…"`, `„…“`) and field lists in `{ … }` do not count – a German example belongs in quotes. `--list` prints the whole comment |

A known, intended exception is listed at the top of `check-lint.js` (`KNOWN_DUPLICATE_FUNCTIONS`). The checks above cannot sign in or use real data – the optional browser smoke signs in only on a freshly created throwaway database. Please also try your change in a real installation and say in the pull request how you tested it.

### Pull requests

1. Fork the repository and create a branch.
2. Make your change – small, focused pull requests are easier to review.
3. Build (`node src/build.js`) and run `node .github/scripts/check-all.js`.
4. Describe what you changed and how you tested it; add a screenshot for visible changes.

By contributing you agree that your contribution is published under the [license](../LICENSE) of this project.

---

## 🇩🇪 Deutsch

Danke fürs Mithelfen! Fehlerberichte, Ideen, Übersetzungen und Code sind gleichermaßen willkommen.

- **Fehler und Ideen:** ein Issue anlegen. Bei Fehlern bitte die pinn.-Version (Einstellungen → Updates), Gerät und Browser, was passiert ist, was passieren sollte und die Schritte dorthin angeben.
- **Sicherheitsprobleme:** bitte **kein** öffentliches Issue – vertraulich melden, wie in [SECURITY.md](SECURITY.md) beschrieben.
- **Fragen und Feedback:** gern in den Discussions.

### Aufbau des Codes

pinn. hat **keinen externen Bundler, keinen Modul-Loader und keine npm-Abhängigkeiten**: Die kleinen Build- und Bundle-Skripte in `src/` nutzen nur Node.js-Bordmittel, und das Repository enthält die fertige Seite trotzdem wie eine Installation auf dem NAS:

| Ordner / Datei | Was es ist |
|---|---|
| `pb_public/index.html` | Die App-Seite – wird aus `src/` **gebaut**, nicht von Hand ändern |
| `src/` | Quellen der Seite: `frame.html` (Rahmen), `parts/` (Bildschirme, Seiten, Popups), `version.txt`, `build.js` – siehe [src/README.md](../src/README.md) |
| `pb_public/js/` | App-Code als einfache `<script>`-Dateien (keine Module) |
| `pb_public/css/` | Gestaltung |
| `pb_public/i18n/` | Texte nach Schlüssel, eine Datei je Sprache (`en.i18n.js`, `zh.i18n.js`) – Englisch ist die Vorlage (seit 1.111.0, siehe [Texte](#texte)) |
| `pb_hooks/` | Server: PocketBase-Hooks (`*.pb.js`) und gemeinsame Module (`pinn-*.js`) |
| `addons/` | Add-ons, je ein Ordner – siehe [Add-on-Anleitung](../addons/README.md#deutsch) |
| `docker/` | Das fertige Image und der Portainer-Stack |
| `pinn-setup.sh`, `pinn-maintenance.sh` | Installation/Update und der Wartungs-Container (POSIX-`sh`) |
| `.github/` | GitHub Actions (`workflows/check.yml`), die Prüfungen (`scripts/`), diese Datei, Bilder |

### Regeln, auf die es ankommt

1. **Ein gemeinsamer globaler Bereich.** Alle Dateien in `pb_public/js/` und die Inline-Skripte der `index.html` teilen sich einen globalen Bereich, in der Reihenfolge der `<script src>`-Zeilen in `src/frame.html`. Ein `let`/`const`/`class`-Name auf oberster Ebene darf es auf der ganzen Seite nur einmal geben, und eine Datei darf Namen anderer Dateien *beim Laden* nur benutzen, wenn diese vorher laden.
2. **Neue App-Datei** `pb_public/js/<name>.js` (oder `css/<name>.css`) braucht ihre Zeile in `src/frame.html` und bei JavaScript am Ende `(window.PINN_PARTS = window.PINN_PARTS || []).push('<name>');` (darauf baut die Startprüfung). `src/build.js` trägt sie in die Startprüfung ein, schreibt die `target_of()`-App-Listen in `pinn-setup.sh` aus `src/frame.html` neu und aktualisiert die reservierten IDs im `DATA`-Block von `addons/pinn-addon.js`; den Block zwischen `# >>> app file targets` und `# <<< app file targets` nie von Hand ändern – `node src/build.js --check` prüft ihn. Namen mit *push*, *ad*, *track* oder *analytics* vermeiden – Werbeblocker sperren solche Dateien. Wird eine App-Datei **umbenannt oder entfernt**, ihren alten Pfad auch in `OBSOLETE` in `pinn-setup.sh` eintragen, damit Updates sie auf dem NAS aufräumen (sie wird nach `_alt/` verschoben, nicht gelöscht).
3. **HTML** wird in `src/` geändert, danach `node src/build.js`. Element-IDs beibehalten – die Skripte nutzen sie.
4. **Hooks** werden mit Punkt benannt (`example.pb.js`, nicht `example_pb.js`). Gemeinsamer Code kommt in ein Modul, das kein `*.pb.js` ist, und wird mit ``require(`${__hooks}/pinn-example.js`)`` geladen.
5. **Alles auf Englisch.** Seit 2.0.0 ist das ganze Projekt englisch: Funktionen und Variablen, Dateien, Kommentare, Sammlungen und Felder der Datenbank, gespeicherte Werte, API-Routen, Schlüssel der Antworten, Add-on-IDs, Speicher-Schlüssel, Element-IDs und Textschlüssel. Bitte so beibehalten. Die früheren deutschen Namen gehen für ältere Add-ons und App-Fenster weiter, sie werden umgeleitet (`js/oldnames.js`, ein Alias-Block am Ende jedes Server-Moduls, `pb_hooks/pinn-zeit.js` → `pinn-time.js` …) – in neuem Code nie verwenden. Was zu was geworden ist, steht in [MIGRATION-2.0.md](../MIGRATION-2.0.md), auch die wenigen Namen, die absichtlich deutsch bleiben. Jeder sichtbare Text kommt über einen **Schlüssel** (siehe [Texte](#texte)) – keine sichtbaren Texte fest im Code. Datumsangaben mit `PINN_I18N.language.locale` formatieren, nie mit festem `'de-DE'`.
6. **Eingabefelder:** Die Seite muss hochrutschen, wenn die Bildschirmtastatur erscheint (siehe `js/keyboard.js`).
7. **Kindersicherung:** Die Editor-Funktionen `openTaskModal`, `openEditTaskModal`, `openAddEventModal`, `openMealModal`, `openPinboardEditor` und `openKidRoutineEditor` werden nach dem Laden abgesichert – nie beim Laden direkt weiterreichen (`addEventListener('click', openTaskModal)`), immer in einer Funktion aufrufen (`() => openTaskModal()`).
8. **Versionsnummer** und Versions-Log (`js/versionlog.js`) pflegt der Maintainer beim Release – in Pull Requests bitte unverändert lassen.

### Texte

Jeder Text der App kommt über einen **Text-Schlüssel** (seit 1.111.0; vollständig seit 1.119.3, als die alten Wörterbücher in `pb_public/lang/` entfernt wurden). Der Code fragt einen Text über seinen Schlüssel ab, die Sprachdatei der gewählten Sprache liefert ihn.

- **In JavaScript:** `tk('settings.region.title')` liefert den Text in der Sprache des Profils. Mit Werten: `tk('tasks.open', { n: 3 })` – Platzhalter haben Namen (`{n}`, `{name}`, `{date}`).
- **In HTML (`src/`):** `<span data-tk="settings.region.title">Language &amp; region</span>` – den englischen Text drin lassen, damit das HTML lesbar bleibt (`check-keys.js` prüft, dass er passt). Attribute: `data-tk-attr="placeholder:lists.add.hint;title:common.save"`. Markup aus der Sprachdatei: `data-tk-html="key"`. Für HTML, das später dazukommt, `PINN_I18N.apply(element)` aufrufen.
- **Dateien:** `pb_public/i18n/<code>.i18n.js`, eine Zeile je Schlüssel, sortiert. `en.i18n.js` ist die Vorlage; jede wählbare Sprache braucht jeden Schlüssel.
- **Mehrzahl:** Ein Text kann ein Objekt mit Mehrzahlformen sein, gewählt über den Wert `n`: `{ "one": "{n} open task", "other": "{n} open tasks" }`. Welche Formen eine Sprache braucht, steht in `FORMS` in `pb_public/js/textcore.js` – Russisch braucht zum Beispiel `one`, `few` und `many`. Dieselbe Datei liegt als `pb_hooks/pinn-textcore.js` für den Server; beide müssen gleich bleiben.
- **WG:** Eine Variante `"<key>#wg"` gilt, wenn ein Haushalt auf WG steht (Familienmitglieder → Mitbewohner). Innerhalb von `[data-no-term]` (Anmeldung, Hauptadmin, Umschalter Familie/WG) wird sie nie benutzt, und Schlüssel, die mit `login.`, `mainAdmin.`, `settings.household.` oder `maint.` beginnen (Sicherungen & Updates – sie betreffen immer alle Familien auf dem Server), bekommen keine. Das Familien-Emoji folgt derselben Regel: `PINN_I18N.famIcon()` in JavaScript, `data-fam-ico` im HTML.
- **Wann HTML-Texte eingesetzt werden:** einmal, direkt bevor die App-Skripte laufen (`src/frame.html` ruft `PINN_I18N.apply(document.body)` auf). Ändert ein Skript danach den Text eines Elements mit `data-tk`, wird er nicht wieder überschrieben.
- **Schlüsselnamen:** `bereich.teil.name` auf Englisch, z. B. `settings.region.country`, `emergency.police`, `common.save`.
- **Texte ergänzen:** den Text in beiden wählbaren Sprachen schreiben, Englisch und Chinesisch. `node .github/scripts/i18n-keys.js put <map.json>` schreibt viele Schlüssel auf einmal (`{ "<key>": { "en": "…", "zh": "…" } }`, `null` entfernt einen Schlüssel) und legt die WG-Variante `#wg` automatisch an; einen Text von Hand: `set <key> <lang> "<text>"`; `remove <key>`; `format`. Der Kopf des Skripts erklärt die Optionen.
- **Push-Nachrichten des Servers:** Die Module in `pb_hooks/` bauen ihre Meldungen auf Englisch mit `text('push.<key>', { … })` aus `pb_hooks/pinn-pushtext.js`. pinn. erkennt den englischen Text für jeden Empfänger wieder und schickt ihn in dessen Sprache, aus denselben Dateien (Schlüssel mit `push.` vorne, am Server gelesen über `pinn-textcore.js`). Eine neue Push-Nachricht braucht ihren `push.`-Schlüssel in jeder Sprachdatei (`check-hooks.js` prüft das).
- **Meldungen des Servers an die App** (Fehler, Hinweise): einen Schlüssel `srv.<name>` in allen Sprachen mit `i18n-keys.js put` anlegen, dann im Hook `msg('srv.<name>', { … })` aus `pinn-messages.js` schreiben. Der Server antwortet englisch, `apiFetch` zeigt die Meldung in der Sprache der App. `pb_hooks/pinn-messages.js` und `pb_public/js/servermessages.js` sind dieselbe Datei und werden von `i18n-keys.js` geschrieben – nicht von Hand ändern.
- **Standardnamen** (Kategorien, Lagerorte, Küchengeräte, Einheiten, Kassen, Titel automatischer Haushaltsaufgaben) werden einmal gespeichert und übersetzt angezeigt: `i18nT(name)`, Packungseinheiten mit `unitForCount`. `js/standardnames.js` ordnet die bekannten Namen (deutsche aus älteren Versionen, englische seit 2.0.0) den Schlüsseln `std.*` zu; umbenannte oder eigene Namen bleiben unverändert. Den gespeicherten Wert selbst nie übersetzen.
- **Versions-Log:** nur Deutsch und Englisch. Ein neuer Eintrag in `js/versionlog.js` braucht auch seinen englischen Text in `pb_public/i18n/versionlog.en.js` (lädt erst, wenn das Log oder die Neuigkeiten in der Glocke gezeigt werden); alle anderen Sprachen zeigen Englisch.
- **Neue Sprache:** eine Zeile in `PINN_LANGUAGES` in `pb_public/js/languages.js` (mit `hidden: true`, bis sie vollständig ist), eine Mehrzahlregel in `RULES`/`FORMS` beider Textkern-Dateien und eine Datei `pb_public/i18n/<code>.i18n.js`. Eine versteckte Sprache lässt sich auf einem Gerät mit `localStorage.setItem('pinn.languages.all', '1')` in der Browser-Konsole ausprobieren – Schlüssel, die ihr noch fehlen, zeigen den englischen Text. Eine neue Sprache wird schrittweise übersetzt: `node .github/scripts/i18n-keys.js todo <lang> todo.json [präfix …]` schreibt die noch fehlenden Schlüssel (mit englischem Text) in eine Datei, `lang <lang> <map.json>` schreibt die übersetzten Texte nur dieser Sprache (Mehrzahlformen und Platzhalter werden geprüft, `#wg` wird ergänzt). Die Textprüfung zeigt den Fortschritt einer versteckten Sprache als Warnung. Außerdem die Sprache in die eigenen Texttabellen von `setupwizard.js`, `dataexport.js`, `js/setupstart.js` und `js/export.js` (und in `META.language` in `pb_hooks/pinn-setupwizard.js`) eintragen und – für die WG-Varianten – in `TERMS` in `i18n-keys.js`.

### Add-ons

Du möchtest lieber ein Add-on bauen (eigene Seite, Kacheln, Texte, Server-Teil), statt den Kern zu ändern? Alles Nötige – Ordner, Manifest,
Anmeldung, Texte, Server, Prüfungen und Veröffentlichen – steht in der **[Add-on-Anleitung](../addons/README.md#deutsch)**.
Teilen geht auch ohne Pull Request: als Community-Add-on in den Diskussionen, mit dem Werkzeug `addons/pinn-addon.js`.

### Routen und gespeicherte Werte

- **Routen** haben englische Adressen: `/api/pinn/<bereich>/<aktion>`. Die Anfrage mit `input(e)` lesen und mit `answer(e, { … })` aus `pinn-routes.js` antworten; Adress-Parameter und Kopfzeilen kommen über `pinn-params.js`. In der App Routen nur mit `apiFetch` aufrufen (schickt Anmeldung und `X-Pinn-Api: 2` mit). Mehr braucht eine neue Route nicht.
- **Eine alte Adresse nie entfernen** (`ROUTES` in `pinn-routes.js`): Offene App-Fenster, Kurzbefehle, Kalender-Abos und Add-ons nutzen sie noch. Über eine alte Adresse enthält die Antwort auch die früheren Namen.
- **Handler von PocketBase laufen isoliert**: Sie sehen weder Variablen auf oberster Ebene einer `*.pb.js`-Datei noch Schleifen-Variablen. Was gebraucht wird, im Handler mit `require()` laden.
- **Feste Werte in gespeicherten Daten** (Arten, Zustände, Kategorien …) sind englisch. Wird einer umbenannt, den früheren Wert in `js/vocab.js` **und** `pb_hooks/pinn-vocab.js` eintragen (beide Dateien müssen gleich sein) und einen Schritt an `MIGRATIONS` hängen, damit ältere Sicherungen und Offline-Änderungen weiter verstanden werden.

### Änderungen an der Datenbank

Das Datenbank-Schema steht an einer Stelle, in `pb_hooks/pinn-schema.js` (seit 1.110.0):

- **Neue Sammlung oder neues Feld:** in die ensure-Funktion des Moduls. Ein neues Modul trägt seine ensure-Funktion in `CHECKS` ein – diese laufen bei jedem Start und ergänzen nur, was fehlt.
- **Alles andere** (Felder umbenennen oder entfernen, Daten verschieben oder aufräumen, alte Sammlungen löschen): einen Schritt mit der nächsten Versionsnummer ans Ende von `MIGRATIONS` hängen, z. B. `{ version: 2, name: "remove-old-view", up: () => … }`. Jeder Schritt läuft genau einmal und wird in der Sammlung `pinn_schema` vermerkt. Veröffentlichte Schritte nie ändern, umsortieren oder löschen – stattdessen einen neuen anlegen. Datenänderungen in `$app.runInTransaction((txApp) => { … })` (darin nur `txApp`), jeden Schritt so bauen, dass er nach einem halben Durchlauf wiederholt werden kann, und von allem, was gelöscht oder umgeschrieben wird, eine Sicherungskopie behalten.
- `check-hooks.js` prüft beide Listen und spielt die Schritte gegen eine nachgebildete Datenbank durch. Einzelheiten stehen im Kopf von `pinn-schema.js`.

### Prüfungen

Jeder Push und jeder Pull Request startet [`workflows/check.yml`](workflows/check.yml). Dieselben Prüfungen laufen vor einem Pull Request auch am eigenen Rechner (Node.js ab 18, nichts zu installieren):

```sh
node src/build.js                      # nach jeder Änderung in src/
node .github/scripts/check-all.js      # alle Prüfungen
node .github/scripts/check-all.js ~/pocketbase   # … und zusätzlich der PocketBase-Test (Pfad zu einem PocketBase-Programm)
```

Der echte Browser-Smoke-Test läuft getrennt von `check-all.js`. Er braucht Playwright außerhalb des
Repositorys und ein PocketBase-Programm; ohne Playwright gibt er `e2e skipped (playwright not installed)`
aus und endet mit 0:

```sh
NODE_PATH="$HOME/.cache/pinn-e2e-pw/node_modules" node .github/scripts/check-e2e.js ~/pocketbase
```

Siehe [`.github/e2e/README.md`](e2e/README.md) für die Playwright-Installation, ein lokales Chrome/Edge und
den temporären `/pb_data`-Link, den die Hooks brauchen. Unter Linux/macOS muss dieser eigene Symlink
angelegt werden, falls `/pb_data` nicht existiert; Windows legt automatisch einen temporären Junction an.

| Prüfung | Was sie findet |
|---|---|
| `node src/build.js --check` | `pb_public/index.html`, die `dist/`-Bündel oder die erzeugten `target_of()`-App-Listen in `pinn-setup.sh` passen nicht zu `src/` (Bauen vergessen, eine erzeugte Datei geändert oder den erzeugten Setup-Block von Hand bearbeitet) |
| `check-syntax.js` | Syntaxfehler in App-Dateien, Sprachdateien, Hooks, Inline-Skripten, JSON und Shell-Skripten (`sh -n`) |
| `check-lint.js` | Fehlende Anmeldung, Dateien, die nie geladen werden, doppelt vergebene globale Namen, Hook-Dateien mit `_`, `require()` auf Hook-Module, die es nicht gibt, übrig gebliebene Konflikt-Markierungen |
| `check-hooks.js` | Führt jeden Hook in einer Nachbildung von PocketBase aus: Hooks, die beim Laden abbrechen, doppelt angelegte Routen oder Cron-Jobs, ungültige Zeitpläne, Deklarationen auf oberster Ebene in `*.pb.js` (Handler sehen sie nicht), Funktionen aus einem `pinn-*.js`-Modul, die es gar nicht exportiert, Tests der Update-Erkennung. `--list` zeigt alle Routen |
| `smoke-pocketbase.js` | Zweiter Job auf GitHub: startet einen echten PocketBase (Version aus `docker-compose.yaml`) mit leerer Datenbank und ruft jede Route auf – schlägt fehl, wenn PocketBase nicht startet, die App-Seite fehlt oder eine geschützte Route mit 404 antwortet; öffentliche Routen, die eine Einrichtung oder das Internet brauchen, geben nur eine Warnung |
| `check-e2e.js` | Optionaler Browser-Job auf GitHub: Playwright in Headless-Chromium bedient alle elf Ansichten, den Rezept-Druckkarten-Dialog, das Anlegen und Wiederfinden einer Aufgabe nach dem Neuladen, die globale Suche und die Offline-Shell des Service Workers gegen ein frisches temporäres PocketBase. Playwright wird außerhalb des Repositorys installiert; fehlt es, ist das ein sauberer Skip mit Exit 0. Screenshots, Browserfehler, `pocketbase.log` und `runner.log` bleiben bei Fehlern erhalten |
| `check-keys.js` | Text-Schlüssel (`pb_public/i18n/`): jeder Schlüssel aus `en.i18n.js` in jeder wählbaren Sprache, Mehrzahlformen und Platzhalter vollständig, jeder im Code benutzte Schlüssel (`tk('…')`, `data-tk`) vorhanden und der englische Text im HTML passend; die beiden Textkern-Dateien sind gleich und ihre Mehrzahlregeln stimmen mit Node.js überein; `js/languages.js` wird in einer nachgebildeten Seite ausprobiert |
| `check-setup.js` | Die Aufräumliste `OBSOLETE` in `pinn-setup.sh`: schlägt fehl, wenn sie eine Datei nennt, die noch im Repository liegt, von der App noch geladen wird oder kein einfacher Pfad unter `pb_public/` oder `pb_hooks/` ist; führt den Shell-Block in einem Temp-Ordner aus und beweist, dass nur Dateien der Liste verschoben werden |
| `check-addons.js` | Add-ons: Manifest, Prüfsummen, Texte auf Englisch und Chinesisch, erlaubte Pfade, Katalog |
| `check-comments.js` | Kommentare, die noch deutsch aussehen (Wörter mit ä/ö/ü/ß oder häufige deutsche Wörter), in JavaScript, HTML-Quellen, CSS, Shell-Skripten und Konfigurationsdateien. Text in Anführungszeichen (`"…"`, `„…“`) und Feldlisten in `{ … }` zählen nicht – ein deutsches Beispiel gehört in Anführungszeichen. `--list` zeigt den ganzen Kommentar |

Eine bekannte, gewollte Ausnahme steht oben in `check-lint.js` (`KNOWN_DUPLICATE_FUNCTIONS`). Die Prüfungen oben können sich nicht anmelden und haben keine echten Daten – der optionale Browser-Smoke meldet sich nur in einer frisch angelegten Wegwerf-Datenbank an. Bitte die Änderung auch in einer echten Installation ausprobieren und im Pull Request schreiben, wie getestet wurde.

### Pull Requests

1. Repository forken und einen Branch anlegen.
2. Änderung machen – kleine, klar abgegrenzte Pull Requests lassen sich leichter prüfen.
3. Bauen (`node src/build.js`) und `node .github/scripts/check-all.js` laufen lassen.
4. Beschreiben, was geändert und wie getestet wurde; bei sichtbaren Änderungen ein Bildschirmfoto anhängen.

Mit einem Beitrag bist du einverstanden, dass er unter der [Lizenz](../LICENSE) dieses Projekts veröffentlicht wird.

## 本 fork（0uzu0/pinn）：分支、发版与上游同步

**分支模型。** `main` 是**上游镜像**（跟随 `pinn-shost/pinn` 的 `main`，由 `sync-upstream.yml` 每天快进到上游）；`china-dev` 是本 fork 的**开发、集成与发布分支**。日常开发进 `china-dev`，Release 的 tag 也打在 `china-dev` 的提交上，`image.yml` 按 tag 构建，不要求 `main` 上有代码。**永远不要把 `china-dev` 合进 `main`**（会把上游镜像污染掉，导致 `main` 无法继续快进）；要同步上游时，方向永远是 **`main` → `china-dev`**。

插件目录也按这个模型走：`pb_hooks/pinn-addons.js` 默认从 **`china-dev`** 分支下载 `addons/catalog.json`（可用环境变量 `PINN_ADDON_BRANCH` 覆盖，仓库地址用 `PINN_REPO` 覆盖），再按目录里的 `entry.tag` 从 tag 下载每个插件文件并核对 SHA-256。所以推完 `china-dev` 和 `addon-*` tag，插件商店就能用；**不需要**、也**不应该**为了插件目录去合 `main`。

**版本号。** 自 3.0.0 起本 fork 以独立的语义化版本发布（`3.0.0`、`3.0.1`、`3.1.0` …），与上游的三段号/四位号规则脱钩；2.x 阶段的前三位跟上游对齐、第 4 位是本 fork 的发布序号（`2.9.9.1`、`2.9.9.2` …）。无论哪种形式，**新版本必须严格大于已安装版本**（`release.js` 强制检查，`compareVersions` 逐位比较，所以 `3.0.0 > 2.9.10.3`）。与上游同步时保持 fork 的版本号，不要取上游的 `version.txt`；`release.js` 同时接受 `X.Y.Z` 与 `X.Y.Z.N`。

不要用 `-cn` 这类后缀做正式版：`compareVersions` 里带后缀的版本**排在同号无后缀版本之下**（`2.9.9-cn.1 < 2.9.9`，`pb_hooks/pinn-system.js` 的 `compareSuffix`），更新提示会反过来认为上游更“新”，`prereleaseState()` 还会把当前安装当成预发布版。第 4 位没有这两个副作用。

**发版（一条命令）。**

```sh
node src/release.js 2.9.9.2            # 先干跑：版本是否更大、versionlog 是否已有目标版本条目、树是否干净、检查是否全绿，并列出远端还缺的插件 tag 命令
node src/release.js 2.9.9.2 --write    # 校验 versionlog 条目后在 china-dev 上改版本（version.txt + languages.js 的 FILE_VERSION）、构建、检查、提交、打 tag
git push origin china-dev
git push origin v2.9.9.2               # 以及脚本列出的远端缺失的 addon-* tag（不要只推 --tags 里的无关本地 tag）
```

`src/version.txt` 与 `pb_public/js/languages.js` 的 `FILE_VERSION` 必须一致（`check-keys.js` 会在不一致时失败），所以两处都由脚本改，不手改。**所有** `addons/catalog.json` 里的插件 tag 都要在远端存在（哪怕这次没改那个插件），且 tag 指向的提交里那份 `addons/<id>/addon.json` 的 SHA-256 和版本号要与目录一致，否则安装器会报 404 或校验失败。`release.js` 末尾会自动比对 `origin` 上已有的 tag，只打印还缺的 `git tag` / `git push origin <tags>` 命令；`--write` 会直接拒绝在 `main` 分支上发版。

**发布后核对线上。** 推完 `china-dev`、tag 和发布 Release 之后跑：

```sh
node src/verify-release.js      # 只读公开数据，不用登录；设了 GITHUB_TOKEN 可提高 GitHub API 限额
```

它逐项检查并打印缺的那一步该跑什么：`v<版本>` tag 是否在远端且在 `china-dev` 上；GitHub Release 是否已发布（且不是预发布）；
`addons/catalog.json` 里全部 `addon-<id>-<version>` tag 是否都在远端，**并实际下载每个 tag 下的 `addon.json` 核对 SHA-256 与版本号**；
GitHub 上 `china-dev` 分支的 `addons/catalog.json` 是否与本地一致（**不查 `main`**）；ghcr.io 上是否已有 `:<版本>`、`:<主>.<次>`、`:latest`、
`:sha-<短哈希>` 镜像标签。退出码 0 才算线上就绪。

**镜像标签与触发条件。** `image.yml` 只在「发布 tag 以 `v` 开头的 Release」或手动 Run workflow 时运行——给 `addon-*` tag 发 GitHub Release 不会触发镜像构建，避免插件发版覆盖镜像标签。非预发布的 Release `v2.9.9.1`（打在 `china-dev` 提交上即可）会推 `:2.9.9.1`、`:2.9`、`:v2.9.9.1`、`:latest`、`:sha-<短哈希>`；手动 Run workflow 只推 `:manual`、`:<分支>`、`:sha-<短哈希>`，**不会**动 `:latest`。四段版本号不是合法 semver，`image.yml` 用 `type=match` 从 tag 名截版本（`type=semver` 只会打一句 warning 然后跳过，一个版本标签都不推）。

**同步上游（方向：`main` → `china-dev`）。** 上游是 `https://github.com/pinn-shost/pinn.git` 的 `main` 分支（上游没有 `china-dev`）。`.github/workflows/sync-upstream.yml`（名称 `Sync upstream main`）每天 03:17 CST（UTC 19:17）或手动运行时依次做两件事：
1. `mirror`：把本仓库 `main` 从 `pinn-shost/pinn` `main` **快进**（如果 `main` 出现了非上游提交导致分叉，拒绝强推并报错，保护镜像纯净）；
2. `check`：拉 `origin/main` 到本地，在 `china-dev` 上跑 `src/sync-upstream.js --dry-run --against origin/main` 做内存试合并（准确列出全部冲突文件，兼容 git ≥ 2.30）——**绝不自动合并或推送 `china-dev`**；`china-dev` 已包含 `main` 时直接结束、不建 issue；有未合入提交时才创建或追加评论到唯一一个标题为 `[Upstream] pinn-shost/pinn sync report` 的 issue；若 ref 解析失败等环境错误（退出码 2 或 3）则直接报错退出，不会把环境问题误报成合并冲突。

本地直接合并 `main` 进 `china-dev`（保留合并提交，下次 `git merge origin/main` 不会重复冲突）：

```sh
git checkout china-dev && git pull origin china-dev
git fetch origin main
git merge --no-ff origin/main
node src/build.js && node .github/scripts/check-all.js
git push origin china-dev
```

也可以用脚本走 `upstream/main`（`pinn-shost/pinn` 的 `main`，与同步后的 `origin/main` 相同）：

```sh
node src/sync-upstream.js --dry-run    # 拉 upstream/main 并在内存试合并，列出冲突文件，不动工作区
node src/sync-upstream.js --apply      # 从 china-dev 切出 sync/upstream-<日期> 合并，干净则自动 build + check-all 并提交（不 push）
```

`main` → `china-dev` 合并时常见的冲突与正确解法：`src/version.txt` 与 `pb_public/js/languages.js`（`FILE_VERSION`）→ **取 china-dev（fork）的版本号**，不要降成上游版本；`pb_public/index.html` 和 `pb_public/dist/*` → 不手改，解完 `src/` 后跑 `node src/build.js` 重建；`pb_public/js/versionlog.js` → **保留 china-dev 的中文懒加载版**（上游德文大数组不要拿回来）；`pb_public/i18n/versionlog.en.js` → fork 已改为纯中文并在 `7828dbd` 删了此文件，冲突时执行 `git rm pb_public/i18n/versionlog.en.js` 保持删除；上游新修复的中文日志补进 `pb_public/i18n/versionlog.zh.js`。收尾固定跑 `node src/build.js --check` 与 `node .github/scripts/check-all.js`。

**本 fork 本土化与清理规则（合并 `main` → `china-dev` 时必须保持，2.9.9.3 起）：**

- **已删除的文件/目录保持删除**：`.github/FUNDING.yml`（上游打赏配置）以及 `.github/assets/{addons,screenshots,banners}` 下除 `zh` 以外的全部语言图片（仅保留 `addons/zh/`、`screenshots/zh/` 和 `banners/zh.webp`）。上游若更新了被删图片产生 `modify/delete` 冲突，一律 `git rm` 保持删除。
- **时区默认中国**：`pb_hooks/pinn-time.js` 的 `DEFAULT_ZONE` 为 `Asia/Shanghai`（`berlinClock()` 只是保留给老插件/钩子的函数名，内部已返回默认服务器时钟，不要改名）；`docker/Dockerfile`、根 `docker-compose.yaml`（含 `pocketbase` 与 `x-backup-config`）、`docker/docker-compose.portainer.yaml`、`pinn-maintenance.sh` 的默认 `TZ` 均为 `Asia/Shanghai`。改默认时区时同步跑 `.github/scripts/check-hooks.js` 的时区单测。
- **更新与安装脚本中文、指向本仓库**：`pinn-maintenance.sh` 的 `REPO` 默认 `0uzu0/pinn`（不要改回上游），调 `pinn-setup.sh` 用 `--lang zh`；`pinn-setup.sh` 的 `m()` 表必须保留全部 `zh:` 词条，新增消息键时要同步补 `zh:`（同时保留 `de/en/fr/es` 以防兼容测试）；`docker/Dockerfile` 的 `ENV PINN_REPO=0uzu0/pinn` 保留。
- **OCR 中文模型与下载清单同步**：`docker/fetch-libs.sh` 与 `pinn-setup.sh` 的库下载块必须同时下载 `deu.traineddata.gz` 和 `chi_sim.traineddata.gz`（版本共用 `$TESSERACT_DEU_VERSION`）；`pdfreader.js` 的 `recipeOcrGetWorker()` 语言回退链 `chi_sim+deu → chi_sim → deu` 保留。`image.yml` 容器内 `ls` 校验包含中文模型文件。
- **前端仓库链接与 PDF 中文规则**：`src/parts/pages/settings.html`、`src/parts/popups/system.html`、`pb_public/js/backups.js` 中的仓库链接与回退 `repo` 指向 `0uzu0/pinn`（`src/release.js`、`src/sync-upstream.js`、同步工作流里的 `pinn-shost/pinn` 是上游地址，**不要**替换）；`pdfreader.js` 与 `financeimport.js` 的中文发票/金额/日期/食谱规则合并冲突时保留，且所有 `< 3` 文本层门槛同时接受汉字行。推送文案兼容（`pinn-pushtext.js`、`oldnames.js`、`NT_WORDS` 等）严禁随意改名或改匹配模式。

**换行符。** `.gitattributes` 已是 `* text=auto eol=lf` 且逐类型列全，`check-addons.js` 与服务端 `pinn-addons.js` 在算哈希前把 CRLF 归一，Windows 上不要再手工改行尾；新增文件类型不必再单独加规则，除非它是二进制（那时标 `binary`）。

**新增/拆分一个 `pb_public/js` 启动脚本（四步；安装名单由构建自动生成，缺一步 `check-all` 会拦）。**

1. 文件名只用小写字母和数字，**不要用连字符**：`src/frame.html` 的脚本/样式行只解析 `js/[a-z0-9]+\.js` 与 `css/[a-z0-9]+\.css`，带连字符的文件不会被加载或打包；生成到 `pinn-setup.sh` 的 `target_of` 名单也只接受这些名字。
2. `src/frame.html` 里按依赖顺序加 `<script defer src="js/名字.js?v={{VERSION}}"></script>`；被拆出来的块若在加载期就被别的文件的 IIFE 绑定（例如 `initSavingsAndAllowanceUi`），新文件必须排在那个文件之后。
3. 在 `src/chunks.js` 的 `STARTUP_CHUNK_OF` 登记所属启动组（`shell`、`account-state`、`calendar-recipes`、`tasks-system`、`settings-sync`、`finance-docs`、`family-shell`、`misc`）。每组必须对应原脚本清单中的一段连续区间；未登记的新启动脚本默认归入最后一组 `misc` 并由构建打印提示（只有追加在末尾才不破坏顺序），若映射顺序冲突构建会直接失败。懒加载组脚本不要登记。
4. 文件末尾 `(window.PINN_PARTS = window.PINN_PARTS || []).push('名字');` —— 启动自检按这个列表报告缺失文件。

然后运行 `node src/build.js`：它除了填写启动清单 `PINN_APP_PARTS`/`PINN_APP_STYLES`，还会重写 `pinn-setup.sh` 的 `target_of()` 中 `# >>> app file targets` 到 `# <<< app file targets` 之间的 js/css 安装名单（生成区有注释标明，**不要手改**），并同步刷新 `addons/pinn-addon.js` 的 `DATA` 预留 ID 块。`node src/build.js --check` 会核对这些生成物与 `src/frame.html` 一致，不一致时报错并提示重新运行构建。所以启动脚本只需改 `src/frame.html`、`src/chunks.js` 与新文件末尾三处（懒加载脚本只改 `src/frame.html` 声明与新文件末尾），`pinn-setup.sh` 与 `addons/pinn-addon.js` 都不再手改；新增 CSS 文件同理，只需在 `src/frame.html` 加对应 `<link>` 一行。

拆分原则：**整块逐字搬**，只动注释和 `PINN_PARTS`；搬完先 `node src/build.js` 再 `node .github/scripts/check-all.js`，并在浏览器里确认搬走的函数仍然可达（`typeof window.<名字> === 'function'`）。

**新增或修改一个家庭数据字段（字段单源，3.0.9 起；只改字段表，勿手改生成物）。**

1. 在 `src/family-fields.js` 的 `FIELDS` 中登记一次：`key`（客户端全局变量名）、`area`（服务端 `AREAS` 区域，客户端 legacy 例外填 `null` 并标 `legacy: true`）、`rule`（归一规则 id，必须存在于 `RULES` 与 `RULE_TEXT`）、`desc`（中文说明）。普通默认值写 `default`；动态默认值用 `defaultKind`（`finance` / `categoryActive` / `categories`）。变量名与字段名不同时写 `state`（如 `housing -> householdType`，不需要赋值的填 `state: null`）；需要副作用时写 `hook`（`household` / `funds` / `formerGetters`）。新归一规则要同时在 `RULES`、`RULE_TEXT` 与 `src/family-fields-runtime.js` 的 switch 中实现；新区域加入 `AREA_ORDER`。
2. 运行 `node src/build.js`。它会按表生成 `pb_public/js/familyfields.js`（客户端表及 `defaults()`/`apply()`）、`pb_hooks/pinn-familyfields.js`（服务端 `AREAS`）和 [`docs/family-fields.md`](../docs/family-fields.md)（字段说明表），并重新构建 `index.html`、`dist/*`、`asset-manifest.json`。`pb_public/js/state.js` 的 `defaultFamilyData()`、`pb_public/js/persist.js` 的 `applyFamilyData()` 与 `pb_hooks/pinn-areas.js` 都只转发到生成物；`familyfields.js` 必须在 `state.js` 前加载（已在 `src/frame.html` 与 `src/chunks.js` 的 `account-state` 组登记）。
3. 运行 `node .github/scripts/check-areas.js` 与 `node .github/scripts/check-all.js`。`check-areas.js` 会校验表本身、两份生成物与源表一致、服务端实际导出的 `AREAS` 是生成物，以及 `defaultFamilyData()` 的键顺序与默认值符合源表；它不再维护第二份字段白名单，当前基线是 62 字段（17 区域 61 键 + 1 个声明在源表里的 `finance` 客户端 legacy 例外）。

这张表只负责客户端家庭数据的默认值与载入归一；**不替代** `pb_hooks/pinn-schema.js` 的持久化/集合迁移、`pinn-schema.js` 的 16 步升级、离线队列与合并逻辑。若新增字段需要落库或参与合并，还要按对应章节改这些地方。字段总览见 [`docs/family-fields.md`](../docs/family-fields.md)。


## 本 fork 的提交信息与追加检查（2.9.9.1 起）

**提交信息**（`check-commitmsg.js`，只在 PR 上跑，检查 PR 里的提交）：首行二选一——`type(scope): 摘要`（type 限 `feat fix perf refactor docs test ci chore build style`，scope 小写可省），或像上游那样以大写字母开头的句子。两种都要求不超过 100 字符、句末不加句号；`Merge ...`、`Revert ...`、`fixup! ...` 以及上游的发版提交标题（如 `v2.9.1`）放行（否则把 `main` 合进 `china-dev` 开 PR 时会误伤上游提交）。

**真实浏览器冒烟（B-0，单独运行，不进默认 `check-all`）**：`node .github/scripts/check-e2e.js <pocketbase 路径>` 用 headless Chromium 在真实 PocketBase 全新临时库上跑五条链路——11 个视图、食谱详情及“打印为卡片”弹窗开关、任务新建并刷新仍在、全局搜索、Service Worker 离线刷新；脚本在 `.github/e2e/smoke.js`，CI 为独立 `browser-e2e` job。Playwright 临时装在仓库外、不写进 `package.json`/lock；未安装时只输出一行 `e2e skipped (playwright not installed)` 并 exit 0。失败会在临时目录留下截图、浏览器错误、`pocketbase.log`、`runner.log` 并打印路径。具体安装、浏览器通道、`PINN_E2E_*` 环境变量和 hooks 所需的 `/pb_data` 临时别名（Linux/macOS 符号链接，Windows 自动 junction）见 [`.github/e2e/README.md`](e2e/README.md)。

**`check-all.js` 新增的八项**（均登记在 `.github/workflows/check.yml`）：

| 脚本 | 拦什么 | 基线文件 / 说明 |
|---|---|---|
| `check-addonapi.js` | 插件钩子新出现的对核心内部模块的直接 `require` | `.github/addon-api-baseline.json`（`--write` 只在数量下降时更新；2027-01-02 C-1 起接口 v20、基线 192 → 109） |
| `check-areas.js` | 家庭字段单源表 `src/family-fields.js` 与生成物/运行时不一致：表校验、客户端 `pb_public/js/familyfields.js` 的字段表（键、规则、默认值、钩子）、服务端 `pb_hooks/pinn-familyfields.js` 与 `pb_hooks/pinn-areas.js` 实际导出的 `AREAS`、`pb_public/js/state.js` 的 `defaultFamilyData()` 键顺序与默认值 | 单一来源 `src/family-fields.js`；`node src/build.js` 生成 `pb_public/js/familyfields.js`、`pb_hooks/pinn-familyfields.js` 与 [`docs/family-fields.md`](../docs/family-fields.md)。`finance` 是源表里声明的客户端 legacy 例外（旧家庭记录的 `data.finance`，由 `pb_public/js/funds.js` 的 `fundsOnFamilyData()` 处理，不进服务端区域）；通过时输出字段/区域/例外计数，计数由表推导而非硬编码。新增字段步骤见上文“新增或修改一个家庭数据字段” |
| `check-csp.js` | `pb_public/index.html` 的 CSP 与内联脚本哈希对不上、策略里出现 `unsafe-inline`/`unsafe-eval`、应用与插件前端源码出现内联事件属性或 `javascript:`，或 Caddy 缺安全头 | 扫 `src/**/*.html`、`pb_public/**/*.js`（不含 `dist/`）与 `addons/**/pb_public` 的 js/html（跳过纯注释行，共 240 个文件），覆盖 104 种 HTML 事件属性名（单/双/反引号、`setAttribute('on…')`）与 Caddy 5 个安全头。策略由 `src/bundle.js` 在构建时写入 `<meta http-equiv="Content-Security-Policy">`（meta 不支持 Report-Only，所以是强制执行，已在 PocketBase 0.40.3 真后端 + Chromium 登录后各视图实测 0 违规）；不许 `eval`/`new Function`，图片的 onerror 用 `data-pinn-rm-on-error` / `data-pinn-rm-narrow`（监听在 `js/basics.js`）；改插件文件后必须升该插件 `VERSION`/`addon.json` 并跑 `check-addons.js --write` |
| `check-html-safety.js` | 新出现的 `innerHTML = \`…${…}\`` 且该行没有转义函数 | `.github/html-safety-baseline.json`（`--write` 只在数量下降时更新） |
| `check-ratchet.js` | 3.0 风格存量 ratchet：`pb_public/css` 的 `!important` 或硬编码 hex 色值超过基线（`tokens.css` 的颜色 token 定义不计），或 `pb_public/js` 出现 `setInterval(` 而没有同文件 `clearInterval(` 的新文件（仅 3 个常驻计时器白名单） | `.github/ratchet-baseline.json`：`!important`、硬编码 hex、无清理定时器文件数三项总数只许下降；`--write` 仅在总数不升且至少一项下降时改写，报错列出超基线文件、行号与片段及修复方式 |
| `check-secrets.js` | 仓库里出现真实的 token / 私钥 | 占位符（`ghp_xxxx…`）自动跳过；误报在同行加 `// secrets-ok: 原因` |
| `check-web.js` | 前端纯函数（`merge.js`、`recipeamounts.js`、`icsparser.js`）回归 | 用 `node:vm` 直接载入原文件，不做打包也不 mock 业务 |
| `check-workflows.js` | `.github/workflows/*.yml` 缺 `on:`/`jobs:`，或 `name:`/`run:` 值没加引号却含 `: `（会让 GitHub 直接拒跑整个 workflow） | 纯 Node 零依赖、跨平台（Windows CI 也能跑）；`run: \|` 多行块内部自动跳过 |

基线检查都按"只许降不许升"维护：改到比基线少时跑一次 `--write` 把新数字冻住；`check-ratchet.js --write` 一旦发现任一总数上升会报错并拒绝改写。安全响应头（`X-Content-Type-Options`、`X-Frame-Options`、`Referrer-Policy`、`Permissions-Policy`、`HSTS`）在 `caddy/Caddyfile`；CSP 由构建写进页面的 `<meta>`（`script-src` 带各内联脚本哈希与 `'wasm-unsafe-eval'`，`style-src` 保留 `'unsafe-inline'`，`object-src 'none'`，`base-uri 'self'`）。**约束**：以后写前端代码不能用内联事件属性、`eval`、`new Function`、跨域资源；`check-csp.js` 会拦。

## 3.0 架构约定（3.0.0 起）

完整说明见 [docs/架构与开发指南.md](../docs/架构与开发指南.md)，这里只列日常改动必须记住的规则：

- **设计 token**：`pb_public/css/tokens.css` 先于 `base.css` 加载，定义字号（`--fs-xs` 11 / `--fs-sm` 12 / `--fs-body` 13 / `--fs-md` 14 / `--fs-title` 18 / `--fs-big` 21 / `--fs-hero` 28）、行高、字重、间距（`--sp-*`，4px 网格）、圆角（`--r-*`）、阴影（`--e-*`）、动效（`--dur-fast/base/slow`、`--ease`）与语义色（`--c-*`）。新样式只用 token，不新增 `!important` 或硬编码 hex；旧规则迁移时保持计算值不变；深色主题由 `darkcolors.css` 覆盖语义色。`check-ratchet.js` 冻结现有 `!important` 与硬编码 hex 总数（不含 `tokens.css`），只许下降。
- **共享 UI**：通用组件样式放 `pb_public/css/ui.css`（`.ui-page-head*`、`.ui-card`、`.ui-row*`、`.ui-state`、`.ui-skel`、`.ui-pop-in/out`、`.pinn-view-in`）。空状态/错误状态用 `window.PinnUI.state({ kind, icon, title, text, actionLabel })`，加载骨架用 `window.PinnUI.loading(text)`（内联在 `src/frame.html`，避免增加启动块）；动态文本由调用方转义。加载超过 150 ms 才显示骨架。
- **启动块映射**：`src/chunks.js` 的 `STARTUP_CHUNK_ORDER` / `STARTUP_CHUNK_OF` 是唯一分组表：8 个固定启动块，每组在 `src/frame.html` 脚本顺序中是一段连续区间，保持整体执行顺序；改一个文件的大小不会让其它文件挪块，只有它所在的 `dist/app-N.js` 哈希变化。构建会拒绝未知/已移入懒组的映射项、空组和破坏顺序的映射；未登记的启动脚本默认落入最后一组 `misc` 并打印提示。不要改回按字节均衡切，也不能用 `--chunks` 重分块。
- **缓存与体积**：预算文件 `.github/perf-budget.json`（gzip 9，KiB=1024B）：`index.html` 138 KiB（实测 134.9）、`zh.i18n.js` 38 KiB（实测 37.6）、单启动块 105 KiB（最大 99.5）、启动 8 块合计 663 KiB（实测 662.7，只降不升）；含 `vendor/pinn.css` 5.7 与 PocketBase SDK 9.2 的首屏下载总重约 849.98 KiB（精确 870381 B），不得超过 850 KiB。懒加载 JS/CSS 与按视图 i18n 分片不计入启动预算。登录期需要的 `devices` 命名空间保留在 `CORE_NS`；启动早期渲染依赖的文案通过 `lazyEnsureViewTexts('overview')` 与 `lazyWhenTextsReady(fn)` 延后，不能出现裸 key。新增外壳小逻辑优先内联进 `src/frame.html`（内联脚本哈希由构建自动生成）或合并现有文件，不要调高预算；改动后必须 `node src/build.js && node .github/scripts/check-all.js`，并一起提交 `pb_public/index.html`、`pb_public/dist/*`、`pb_public/asset-manifest.json`。
- **核心视图注册表（`window.PinnViews`，3.0.9 起）**：`pb_public/js/viewregistry.js` 是核心页面元数据的单一来源，当前登记 `pantry` 与 `documents` 两个样板页；其余 9 个核心视图仍走 `showSection`/`renderFor` 的旧分支，未登记的视图完全保持旧行为。注册项字段：`id`、`section`（页面 section id，亦为 `PINN_VIEW_ENTER` 默认目标）、`icon`、`key`（导航/帮助文案键）、`navOrder`（侧栏位置）、`menuOrder`（`ALL_MENU_TABS`/帮助章节顺序）、`guests`/`kids`（`allow`/`locked`）、`render`（全局函数名，或直接函数）、`after`（渲染后调用的全局函数名数组）、`enter`（可选，进页动画目标元素）、`keywords`（全局搜索菜单关键词）、`former`（旧 id 别名，`vocab.js` 与服务端 `pb_hooks/pinn-vocab.js` 同时登记）、`css`/`i18n`/`lazy`/`js`（按需资源元数据，`css`/`i18n` 为逗号分隔的包名；`src/view-assets.js` 优先读注册项，未提供时回退旧的 `CSS_GROUPS`/`I18N_PACKS` 规则）；`nav`/`menu`/`menuLock`/`help` 默认开启，显式 `false` 才排除；`help` 为 `[quickKey, detailKey]`（或 `false`），未提供时查 `help.js` 的 `HLP_REGISTERED_KEYS`。渲染入口 `PinnViews.render(v)` 只对当前 `currentView` 生效（`safeRender` 隔离后按 `after` 顺序调用）；侧栏由 `syncSidebar()` 在 defer 执行时按 `navOrder` 插入尚无静态标记的注册项（现有静态 9 项保留，`pantry`/`documents` 由注册表生成），`views.js` 的通用分支按 `section` 显隐并调用 `onEnter`/`render`。新增核心页典型只改 3 个文件：①在 `viewregistry.js` 增加条目；②新增/修改视图模块（含 `render*` 与 `PINN_PARTS.push('名字')`）；③在 `src/frame.html` 放 `<section id="…Section">` 占位并按需追加 `<script defer>`/`@lazy`/`<link>`（若新脚本非追加到脚本清单末尾，再按上一节登记 `src/chunks.js` 的所属启动组；若用新的 CSS/i18n 包名，再更新 `src/view-assets.js` 的包定义并重建）。盘点规则：统一 grep `pb_public/js` 与 `src/parts` 中区分大小写的精确字面量 `['"](documents|pantry)['"]`；3.0.9 基线 documents 3 个文件、pantry 6 个文件。允许例外：`viewregistry.js`（声明）、`vocab.js`（旧别名及其服务端回退副本）、`documents.js`（`DOC_COLLECTION` 集合名/业务字段，任务约定不改业务模块内部）、`pantry.js`（模块自注册及给 `check-lint` 的 `PINN_PARTS.push('pantry')` 要求）、`receipts.js`（小票归属/选择器业务字段）、`shoppinglists.js`（清单筛选键 `pantry` 的业务语义）、`src/parts/pages/settings/notifications.html`（`data-set-part` 设置分区，不是导航）。新增页面时不要在新文件里复制导航/锁/帮助/搜索的视图 id 字面量，一律读 `window.PinnViews.byId.<id>`/`all()`。
- **懒加载组与视图资源**：在 `src/frame.html` 脚本列表用 `<!-- @lazy <group>: <files> views=<views> deps=<groups> -->` 声明，由 `src/bundle.js` 生成 `dist/lazy-<group>.js`；现有七组：`receipts`（lists）、`cooking`（recipes，依赖 receipts）、`bankimport`（finance）、`settingsmenu`（settings，含扩展卡/回收站/二维码）、`pantryref`（pantry）、`calendarviews`（calendar）、`globalextras`（全部视图的全局增强）。CSS 与 i18n 命名空间的保留/按视图加载清单由 `src/view-assets.js` 从 `viewregistry.js` 的 `css`/`i18n` 读取，未登记视图沿用旧 `CSS_GROUPS`/`I18N_PACKS` 映射，构建写入 `PINN_VIEW_ASSETS`。启动代码/插件脚本引用懒组顶层名字必须 `typeof fn === 'function'` 守卫，或先 `lazyEnsureGroup('组名')`（跨组调用例外登记在 `check-lazy.js` 的 `LAZY_CROSS_OK`）；`check-lazy.js` 会拦未守卫引用并核对 i18n 分片覆盖。
- **URL 参数**：统一用 `window.PinnRoute`（`pb_public/js/routeparams.js`）：`PinnRoute.get(name, fallback)`、`PinnRoute.query()`、`PinnRoute.view()`、`PinnRoute.url({ view, sub, id })`、`PinnRoute.clear(...)`。新链接用 `?view=&sub=&id=`；不要在新代码里直接读 `location.search` 或手改地址栏。
- **轮询与性能标记**：常驻后台轮询用 `PinnPoll.every(fn, ms)`（可见时按 ms，隐藏时降为 2×ms，返回 `{ stop() }`）；页面专属轮询用 `viewPoll(views, fn, ms)`；不要裸 `setInterval` 且不清理，必须使用时在同一文件保存句柄并 `clearInterval`（`check-ratchet.js` 仅放行 `appbadge.js`、`recipeactions.js`、`versioncheck.js` 三个常驻计时器）。性能打点用 `window.PinnPerf`（`mark(name)`、`measure(name, startMark)`、`viewDone(view, start)`、`entries()`，User Timing，不上报）；启动、切页与懒组加载自动打点。
- **动效与降级**：切页 `pinn-view-in` 180 ms、弹窗进入 `ui-pop-in` 200 ms / 退出 `ui-pop-out` 150 ms、状态淡入 120 ms、懒加载遮罩延迟 150 ms。不要在单个 CSS 里再写零散的 `prefers-reduced-motion` 媒体查询——`base.css` 统一处理，`html.pinn-lowend`（`idlemode.js` 按 `deviceMemory <= 2` 或 `hardwareConcurrency <= 4` 添加）共用同一套降级；布局和内容可见性不得依赖动画完成。
- **插件契约**：自有页面必须提供 `view.hide(el)`，卸载时提供 `destroy()`（`window.pinnAddon.unload(id)` 先调两者再移除资源）；设置项声明为 `settings` 数组由核心渲染，值通过 `pinnAddon.api(id).settings.get/set/all` 读写，修改后核心触发 `settings.changed`；CSS 限制在 `#paPage_<id>` / `#paTile_<id>_*` 作用域。服务端钩子只通过 `pb_hooks/pinn-addonapi.js` 的 `forAddon("<id>")` 使用核心（接口版本 20，新增命名空间与权限边界见 [addons/README.md](../addons/README.md) 第 5a 节），不要再直接 `require` 核心内部模块；`location`、`voice`、`health` 已作为迁移样板清零直接依赖，基线 192 → 109。详细字段、权限与从直接 require 迁移的对照表见 [addons/README.md](../addons/README.md)。
- **发版**：发版前必须先在 `pb_public/i18n/versionlog.zh.js` 顶部的 `window.PINN_CHANGELOG` 加入目标版本的条目（新版本在前）；`src/release.js` 在干跑和 `--write` 时都会校验，缺失会直接失败并指出文件与版本。校验通过后，脚本 `node src/release.js <版本> --write` 才会改 `src/version.txt` 与 `pb_public/js/languages.js` 的 `FILE_VERSION`、构建、跑全量检查并提交、打 `v<版本>` tag。随后 `git push origin china-dev`、`git push origin v<版本>`，由 GitHub Release 触发 `image.yml` 构建镜像。
