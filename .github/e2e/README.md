# Browser smoke test

`smoke.js` contains the real-browser flows used by `.github/scripts/check-e2e.js`. The runner starts a
fresh temporary PocketBase with this checkout's `pb_hooks/` and `pb_public/`, bootstraps a family through
the real API, signs in through the real login form, and drives headless Chromium with Playwright.

## What is covered

1. All eleven views (overview, calendar, recipes, tasks, household, lists, pantry, finance, documents,
   family, settings) are visible, contain rendered content and produce no console or page errors.
2. A recipe can be created, opened in the detail view and the print-card dialog can be opened and closed
   without printing.
3. A task can be created and checked; after a page reload it is still shown from PocketBase.
4. Global search opens and returns the newly created task.
5. After the service worker has cached the shell, an offline reload still renders the app shell.

Playwright is not an application dependency and is not written to `package.json` or a lockfile. If it is
not resolvable, the runner prints exactly `e2e skipped (playwright not installed)` and exits with 0.

## Run locally

Install Playwright in a directory outside the repository and install its Chromium once:

```sh
npm install --prefix "$HOME/.cache/pinn-e2e-pw" --no-save playwright@1.65.1
"$HOME/.cache/pinn-e2e-pw/node_modules/.bin/playwright" install chromium
```

Then run the browser smoke with a PocketBase program (the version used by `docker-compose.yaml`):

```sh
NODE_PATH="$HOME/.cache/pinn-e2e-pw/node_modules" \
  node .github/scripts/check-e2e.js /path/to/pocketbase
```

On Windows, a local Chrome/Edge can be used instead of installing Chromium:

```powershell
$env:NODE_PATH = "$env:LOCALAPPDATA\npm-cache\_npx\<hash>\node_modules"
$env:PINN_E2E_EXECUTABLE = 'C:\Program Files\Google\Chrome\Application\chrome.exe'
node .github/scripts/check-e2e.js C:\path\to\pocketbase.exe
```

`PINN_PLAYWRIGHT` can point at an installed Playwright package, and `PINN_E2E_CHANNEL=chrome` or
`msedge` selects an installed browser channel. `PINN_E2E_PORT`, `PINN_E2E_TMP` and
`PINN_E2E_TIMEOUT_MS` override the port, temporary root and hard time limit.

### `/pb_data`

PocketBase JavaScript hooks use the absolute container path `/pb_data/...` for their JSON data files.
The runner therefore points `/pb_data` at the run's fresh temporary database:

- Windows: it creates a temporary junction at `<checkout drive>:\pb_data` and removes it afterwards.
  That path must not already exist as real data; run the test on a clean checkout drive or remove an
  old leftover junction.
- Linux/macOS: the CI job creates `/pb_data` as a symlink to a dedicated temporary directory. Locally,
  if `/pb_data` does not exist, create that symlink first (the runner refuses to clear a real
  `/pb_data` directory or a symlink whose target does not contain `pinn-e2e` in its name):

```sh
mkdir -p "$HOME/.cache/pinn-e2e-pb-data"
sudo ln -s "$HOME/.cache/pinn-e2e-pb-data" /pb_data
```

The database, uploaded test data and hook JSON files stay in the temporary directory. Successful runs
remove it; failures keep `artifacts/` with screenshots, `pocketbase.log` and `runner.log` and print
`e2e artifacts saved in: <path>`.

## Failure diagnostics

Every failed checkpoint records the console errors, uncaught page errors and HTTP error responses with
their response body. A page screenshot is saved to `artifacts/` and its path is printed in the error.
The hard time limit defaults to 180 seconds.
