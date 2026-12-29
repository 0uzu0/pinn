# Duty Roster add-on – what it needs from pinn. (compatibility ledger)

New in version 1.3.3 (`addons/zhiban/`, release tag `addon-zhiban-<version>`, list `addons/catalog.json`), needs **pinn. 2.9.0 or newer**
(`minCore`, client and server interface version 19). It changes no file of pinn. If a pinn. change touches one of the points below, the
add-on must be adapted in the same step (new add-on version, `node .github/scripts/check-addons.js --write`).

## Own files

| File | Purpose |
| --- | --- |
| `addons/zhiban/addon.json` | Manifest: texts, page, tile, settings card, link parameter, permission `push`, collection |
| `addons/zhiban/VERSION` | Version of the add-on |
| `addons/zhiban/pb_hooks/zhiban.pb.js` | Routes under `/api/pinn/zhiban/*`, daily job `pinnZhiban`, schema bootstrap (no top-level declarations) |
| `addons/zhiban/pb_hooks/pinn-zhiban.js` | Rotation, configuration, reminder text, recipient lookup, cron and test push |
| `addons/zhiban/pb_public/js/zhiban.js` | Page, overview tile, settings card, help, calendar providers, registration |
| `addons/zhiban/pb_public/css/zhiban.css` | Styles of page, tile and calendar grid |
| `addons/zhiban/pb_public/i18n/zhiban.en.js`, `zhiban.zh.js` | Texts (English, Chinese) |

Reserved names: add-on id and page/tile id `zhiban`, page section `zhibanSection`, settings card `main`, manifest `client.links`
parameter `zhiban` (`?zhiban=1`), CSS prefix `zb-` (plus state classes `duty`, `empty`, `is-today`, `mine`, `other`, `primary`,
`today`, `night`), data attributes `data-zb-mode`, `data-zb-prev`, `data-zb-next`, `data-zb-notify`, `data-zb-save`, dataset flag
`zbWired`, text keys `zhiban.*`, collection `zhiban_cfg`, routes `/api/pinn/zhiban/config` (GET, POST) and `/api/pinn/zhiban/test`
(POST), server module `pinn-zhiban.js`, cron job `pinnZhiban`, calendar event ids `zhiban-<date>-<day|night>`, push tags
`zhiban-<date>` and `zhiban-test`, the calendar flag `pinnHoliday: "addon"` with `pinnColor` / `pinnBadge`, and the colours `#C0392B`
(day shift) and `#7A3E9D` (night shift).

## What the add-on uses from pinn.

### 1. Add-on interface (client)

`window.pinnAddon.api('zhiban')` (js/extensionapi.js) with `api.ui.escape`, `api.ui.toast(text, isError)`, `api.ui.openView('zhiban')`,
`api.format.today()`, `api.server.get('/config')` and `api.server.post('/config', { notify })`. Registered with
`window.pinnAddon.register({ id, view, tiles, settings, link, help, provides })`. No client permission of `PA_PERMS` is requested or
needed; the manifest permission `push` is for the server's `api.notify` only.

- `view: { label, show(el), hide() }`: the page renders into the given `el`; the section comes from `client.view.section`
  (`zhibanSection`), the icon from the manifest (`🛡`).
- `tiles[0]` (`id: 'zhiban'`, `icon: '🛡'`): `label`, `hint`, `available`, `render(body)`; uses `api.format.today()` and opens the page
  with `api.ui.openView('zhiban')`.
- `settings[0]` (`id: 'main'`, group `everyday`): `title`, `subtitle`, `keywords`, `render(body)`; reads `GET /config` →
  `{ group, notify }` and writes `POST /config` with `{ notify }`, confirms with `api.ui.toast`.
- `link(p)`: returns `false` unless `p.get('zhiban')` is set, otherwise opens the page with `api.ui.openView('zhiban')`. Together with
  `client.links: ["zhiban"]` in the manifest this serves pushes, the bell and the address `?zhiban=1` (also at start-up).
- `help`: `icon`, `title`, `quick`, `detail` (`::` blocks).
- `provides['calendar.events']()` returns my own shifts for 2026-12-01 … 2027-12-31 as all-day event objects: `id`, `date`,
  `time: ''`, `endTime: null`, `title` (`⭐ ` + day/night), `description` (partner and phone via `tk('zhiban.team', …)`), `memberId: null`,
  `location: ''`, `fullDayFiller: false`, `pinnHref: ''`, `pinnCalName: ''`, `isRecurring: false`, `pinnHoliday: 'addon'`, `pinnColor`,
  `pinnBadge`.
- `provides['calendar.yearMarks'](year)` returns `{ 'YYYY-MM-DD': { dots: [colour] } }` for my own shifts.

### 2. Globals of pinn.

`tk` (js/languages.js) for all own texts, including the calendar entry titles and the partner line. No other global.

### 3. Add-on interface (server)

`require(`${__hooks}/pinn-addonapi.js`).forAddon("zhiban")` with `isOn()`, `off(e)`, `deny(e, status)`, `user(e)` (`familyId`, `guest`),
`family(familyId)` → `{ members: [{ name, userId, … }], users: [{ id, name, guest, … }], … }` (recipient lookup), `familyClock(familyId)`
(`.iso` = today in the family's time zone) and `notify(userIds, { title, text, tag, url })`. `notify` requires the manifest permission
`push`; without it the add-on API throws. The cron wrapper additionally checks
`require(`${__hooks}/pinn-addons.js`).isOn("zhiban")`.

All routes carry `$apis.requireAuth("profiles")` and use `forAddon("zhiban")`: 401 without a profile, 403 for guests, 403
`{ error, off: true }` while switched off, 500 `{ error }` on unexpected failures. There is no admin restriction – any signed-in,
non-guest family member may read the switch, change it for the family and trigger the test push. `GET /config` → `{ group: 5, notify }`;
`POST /config` `{ notify }` → same shape; `POST /test` → `{ ok: true, sent, text }` (`sent` = number of devices reached, 0 if none).

### 4. Globals and data of pinn. (server)

PocketBase/JSVM: `onBootstrap`, `cronAdd`, `routerAdd`, `$apis.requireAuth("profiles")`, `$app.findCollectionByNameOrId`, `$app.save`,
`$app.findFirstRecordByFilter`, `$app.findRecordsByFilter`, `new Collection`, `new Record`, `e.json`, `e.requestInfo()`, `require`,
`console.log`.

- Collection `zhiban_cfg` (created lazily by `ensureSchema`, private: all API rules empty, used only through the add-on's code):
  `family` (text, required, max 30), `group` (number; kept for older records, not read – the group is fixed to 5 in code),
  `notify` (bool; missing record or missing field means on), `last_notice` (text, max 12; date `YYYY-MM-DD` of the last reminder sent),
  `updated` (autodate, onCreate/onUpdate). `ensureSchema` adds `last_notice` to an existing collection without it; further fields must be
  added the same way.
- The cron job reads the ids of all records of the core collection `families` with `$app.findRecordsByFilter("families", "", "", 0, 0)`
  and skips a family when its `notify` is off. It relies on `api.familyClock` for "today" and on `api.family` for members and users.
- Push: title `🛡 明天值班`, text with the shift and partner phone, tag `zhiban-<date>`, url `/?zhiban=1`; the test push uses tag
  `zhiban-test`. The job runs on the schedule `30 20 * * *` (20:30 server time of the pinn. instance) and is idempotent per day through
  `last_notice`.
- Roster constants (intentionally hard-coded, changing them is a new add-on version): on the server `ZB_MY_GROUP = 5`,
  `ZB_START = "2026-12-01"`, holiday and make-up workday tables for 2026/2027, recipient member name `左浩` (fallback profile name
  containing `zuohao`), partner name and phone in the push text; on the client `MY_GROUP = 5`, `START = "2026-12-01"`,
  `LAST = "2027-12-31"`, the same holiday/workday tables and the five team rosters (`TEAMS`, including leads and phone numbers).

## 经验法则

pinn. 可以自由演进，只要第 1–4 节点名的客户端接口、全局 `tk`、服务端 `forAddon` 方法（尤其 `family`、`familyClock`、`notify`）、
清单权限 `push` 与 PocketBase 全局保持可用。若重命名或移除其中任何一项，需同步调整本插件并升版本，再运行
`node .github/scripts/check-addons.js --write` 更新清单、`addons/pinn-addon.js` 与目录。若 `zhiban_cfg` 需要新字段，必须像
`last_notice` 一样在 `ensureSchema` 中为已有集合补加，且不能破坏默认开启提醒的行为。排班规则、日期表和人员常量属于本插件自身，
改动它们同时要改客户端与服务端两处。

## History

- 1.3.3 (pinn. 2.9.0): first version in the official catalogue. Five-team rotation for group 5 (方桥 · 左浩), month/list page, overview
  tile, own shifts in the calendar of pinn. (2026-12-01 … 2027-12-31), daily 20:30 reminder for tomorrow's own shift, test route. The
  manifest declares the permission `push` and the link parameter `zhiban`; the English help text now describes the single evening
  reminder the job actually sends.
