# China Holidays add-on – what it needs from pinn. (compatibility ledger)

New in version 1.0.0 (`addons/cnfest/`, release tag `addon-cnfest-<version>`, list `addons/catalog.json`), needs **pinn. 2.9.0 or newer**
(`minCore`, client interface version 19). It changes no file of pinn. If a pinn. change touches one of the points below, the add-on must be
adapted in the same step (new add-on version, `node .github/scripts/check-addons.js --write`).

## Own files

| File | Purpose |
| --- | --- |
| `addons/cnfest/addon.json` | Manifest: texts, tile, settings card, client files, calendar providers, own storage key |
| `addons/cnfest/VERSION` | Version of the add-on |
| `addons/cnfest/pb_public/js/cnfest.js` | Holiday data, calculation, tile, settings card, search, help, calendar marks |
| `addons/cnfest/pb_public/css/cnfest.css` | Styles of the tile, settings card and holiday popup |
| `addons/cnfest/pb_public/i18n/cnfest.en.js`, `cnfest.zh.js` | Texts (English, Chinese) |

Reserved names: add-on id and tile id `cnfest`, settings card `main`, CSS prefix `cnfest-`, data attributes `data-cnfest-open` and
`data-cnfest-opt`, dataset flags `cnfestWired` / `cnfestOpt`, localStorage key `pinn.cnfest.opts`, text keys `cnfest.*`, calendar event ids
`cnfest-<off|work|fest>-<YYYY-MM-DD>`, the calendar flag `pinnHoliday: "addon"` together with `pinnColor` and `pinnBadge`, and the three
colours `#C0392B` (legal holiday), `#7A8A99` (make-up workday), `#B9842E` (lunar festival).

## What the add-on uses from pinn.

### 1. Add-on interface

`window.pinnAddon.api('cnfest')` (js/extensionapi.js) with `api.ui.escape`, `api.ui.modal(html, onReady)`, `api.format.today()` and
`api.user.current()` – only its field `.lang` is read. Registered with `window.pinnAddon.register({ id, tiles, settings, search, help,
provides })`. No permission of `PA_PERMS` is requested or needed; none of the calls is permission-gated.

- `tiles[0]` (`id: 'cnfest'`, `icon: '🎊'`): `label`, `hint`, `available()` and `render(body)`; the tile asks `api.format.today()` for the
  current date and opens its popup with `api.ui.modal`.
- `settings[0]` (`id: 'main'`, group `everyday`): `title`, `subtitle`, `keywords`, `render(body)`; the three switches are written straight
  to localStorage `pinn.cnfest.opts` (`{ legal, fest, work }`, all `true` by default). The card only works with the `body` element it is
  given and toggles its own `data-cnfest-opt` switches.
- `search(words, q)` returns up to six `{ icon, title, sub, hay, run() }` items; `run()` opens the holiday popup via `api.ui.modal`.
- `help`: `icon`, `title`, `quick`, `detail` (the `::` blocks are rendered by pinn.).
- `provides['calendar.events']()` returns event objects with `id, date, time: '', endTime: null, title, memberId: null, location: '',
  description: '', fullDayFiller: false, pinnHref: '', pinnCalName: '', isRecurring: false, pinnHoliday: 'addon', pinnColor, pinnBadge`.
  The range is fixed to 2026-01-01 … 2027-12-31.
- `provides['calendar.yearMarks'](year)` returns `{ 'YYYY-MM-DD': { dots: [colour] } }` for legal holidays and make-up workdays.

### 2. Globals of pinn.

`tk` (js/languages.js) for the add-on's own texts. `api.format.today()` decides which holiday is "next"; the interface language
(`api.user.current().lang === 'zh'`) only selects Chinese or English names.

### 3. Data of pinn.

None. No server module, no routes, no collections, no areas, no family or user data is read or written. The only storage is the browser's
localStorage under the add-on's own key `pinn.cnfest.opts`.

## 经验法则

pinn. 可以自由演进，只要上面第 1、2 节点名的接口与全局保持可用。若重命名或移除其中任何一项，需同步调整本插件并升版本，再运行
`node .github/scripts/check-addons.js --write` 更新清单、`addons/pinn-addon.js` 与目录。插件不保存任何家庭数据，因此没有数据迁移；
浏览器里的 `pinn.cnfest.opts` 仅是本机的三个开关，格式变化时插件自行容错并回落为全开。

## History

- 1.0.0 (pinn. 2.9.0): first version in the official catalogue. Official holiday and make-up workday schedules for 2026 and 2027, lunar
  month table 2024–2029, six lunar festivals, overview tile, settings card, search and calendar marks.
