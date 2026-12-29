# China Weather add-on – what it needs from pinn. (compatibility ledger)

New in version 1.5.1 (`addons/cnwx/`, release tag `addon-cnwx-<version>`, list `addons/catalog.json`), needs **pinn. 2.9.0 or newer**
(`minCore`, client and server interface version 19). It changes no file of pinn. If a pinn. change touches one of the points below, the
add-on must be adapted in the same step (new add-on version, `node .github/scripts/check-addons.js --write`).

## Own files

| File | Purpose |
| --- | --- |
| `addons/cnwx/addon.json` | Manifest: texts, page, tile, admin settings card, link parameter, collections |
| `addons/cnwx/VERSION` | Version of the add-on |
| `addons/cnwx/pb_hooks/cnwx.pb.js` | Routes under `/api/pinn/cnwx/*`, schema bootstrap (no top-level declarations) |
| `addons/cnwx/pb_hooks/pinn-cnwx.js` | Storage, configuration, place search, weather/air-quality fetching and caching |
| `addons/cnwx/pb_public/js/cnwx.js` | Page, overview tile, admin settings card, help, registration |
| `addons/cnwx/pb_public/css/cnwx.css` | Styles of page, tile, forms and cards |
| `addons/cnwx/pb_public/i18n/cnwx.en.js`, `cnwx.zh.js` | Texts (English, Chinese) |

Reserved names: add-on id and page/tile id `cnwx`, page section `cnwxSection`, settings card `cnwxqw`, manifest `client.links` parameter
`cnwx` (`?cnwx=1`), CSS prefixes `cnwx-` and `wx-`, data attributes `data-cnwx-*` (`add`, `card-save`, `closecfg`, `day`, `delcur`,
`form`, `open`, `qwsave`, `refresh`, `role`, `sel`, `toggleadd`, `togglecfg`), dataset flags `cnwxWired`, `cnwxTileWired`, `cnwxAdd`,
`cnwxDay`, `cnwxSel`, `cnt`, text keys `cnwx.*`, collections `cnwx_cities` and `cnwx_cfg`, routes `/api/pinn/cnwx/config`,
`/api/pinn/cnwx/qwconfig`, `/api/pinn/cnwx/search`, `/api/pinn/cnwx/places/save`, `/api/pinn/cnwx/places/delete`,
`/api/pinn/cnwx/fetch`, server module `pinn-cnwx.js`, cache keys `cnwx_wx_<lat>_<lon>` and `cnwx_aqi_<lat>_<lon>`, and the separate
QWeather cache key built in `getQwWeather` (rounded coordinates).

## What the add-on uses from pinn.

### 1. Add-on interface (client)

`window.pinnAddon.api('cnwx')` (js/extensionapi.js) with `api.ui.escape`, `api.ui.toast(text, isError)`, `api.ui.confirm({ title, text,
ok, danger })`, `api.ui.openView('cnwx')`, `api.format.locale()`, `api.server.get(path)` and `api.server.post(path, body)`. Registered
with `window.pinnAddon.register({ id, view, tiles, settings, link, help })`. No permission of `PA_PERMS` is requested: `api.server` is not
permission-gated, the manifest declares no `permissions`.

- `view: { label, show(el), hide() }`: the page draws itself into the `el` it is given and removes its timer in `hide()`. The page
  section comes from `client.view.section` (`cnwxSection`), the icon from the manifest (`🌤`).
- `tiles[0]` (`id: 'cnwx'`, `icon: '🌤'`): `label`, `hint`, `available`, `render(body)`; shows the first city from `/config` and `/fetch`.
- `settings[0]` (`id: 'cnwxqw'`, group `tech`, `admin: true`): `title`, `subtitle`, `keywords`, `render(body)`; posts the provider form
  to `/qwconfig`.
- `link(p)`: returns `false` unless `p.get('cnwx')` is set, otherwise opens the page with `api.ui.openView('cnwx')`.
- `help`: `icon`, `title`, `quick`, `detail` (`::` blocks).
- Server calls via `api.server`: `GET /config` → `{ provider, hasKey, apiHost, cities }`; `POST /qwconfig` → `{ provider, hasKey, apiHost }`
  (admin only); `GET /search?q=…` → `{ results }`; `POST /places/save` `{ label, name, admin1, country, lat, lon }` → `{ cities }`;
  `POST /places/delete` `{ id }` → `{ cities }`; `POST /fetch` `{ items: [{ key, lat, lon }] }` → `{ results, ts }`. Errors come back as
  `{ error }` with an HTTP status and are thrown by `api.server` as `Error` with `status` and `data`.

### 2. Globals of pinn.

`tk` (js/languages.js) for own texts; `api.format.locale()` for number/date formatting. Weather glyphs come from js/weathericons.js:
`weatherIconForCode(code, night)` and `wxIcon(name)` – both are called inside `typeof`/`try` guards and the page falls back to its own
emoji when they are missing, so they are optional helpers rather than hard requirements.

### 3. Add-on interface (server)

`require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx")` in `cnwx.pb.js` with `isOn()`, `off(e)`, `deny(e, status)` and `user(e)`
(`id`, `familyId`, `guest`, `admin`, `mainAdmin`). `pinn-cnwx.js` itself does not call the add-on API; it receives `familyId` from the
routes. `onBootstrap` calls `ensureSchema()` inside try/catch. All routes carry `$apis.requireAuth("profiles")`, answer `Cache-Control:
no-store`, and return 401 without a profile, 403 for guests and for non-admins on `/qwconfig`, 403 `{ error, off: true }` while the
add-on is switched off, and `{ error }` with 500 on unexpected failures.

### 4. Globals and data of pinn. (server)

PocketBase/JSVM as used by all pinn. hooks: `onBootstrap`, `routerAdd`, `$apis.requireAuth("profiles")`, `$app.findCollectionByNameOrId`,
`$app.save`, `$app.findFirstRecordByFilter`, `$app.findRecordsByFilter`, `$app.delete`, `$app.store()` (get/set), `$http.send`,
`new Collection`, `new Record`, `e.json`, `e.requestInfo()`, `e.request.url.query()`, `e.response.header()`, `require`, `console.log`.

- Collections (created lazily by `ensureSchema`, private: all API rules empty, used only through the routes): `cnwx_cities` with
  `family` (text, required, max 30), `label` (text, max 40), `name` (text, max 80), `admin1` (text, max 80), `country` (text, max 40),
  `lat`, `lon` (number, required), `sort` (number), `created` (autodate, onCreate); `cnwx_cfg` with `family` (text, required, max 30),
  `provider` (text, max 20), `apiHost` (text, max 120), `apiKey` (text, max 150), `updated` (autodate, onCreate/onUpdate). Adding a field
  must keep `ensureSchema` able to extend an existing collection.
- Other pinn. modules: `require(`${__hooks}/pinn-residence.js`).get(familyId)` (fields `lat`, `lon`, `city`) for the initial home city,
  called inside try/catch. No other add-on, no tasks/calendar/shopping provider is used.
- Cache in `$app.store()`: `cnwx_wx_<lat>_<lon>` (15 min), `cnwx_aqi_<lat>_<lon>` (30 min) and a QWeather key of the same shape built in
  `getQwWeather` (15 min), with coordinates rounded to two decimals. Cache failures are swallowed.
- External HTTP (server only): Open-Meteo forecast, air quality and geocoding APIs, Photon (komoot), QWeather weather and GeoAPI hosts
  (https only, restricted to `qweather.com` / `qweatherapi.com`). The QWeather key is stored in `cnwx_cfg.apiKey` and never returned to the
  browser; `publicCfg` only exposes `hasKey`.

## 经验法则

pinn. 可以自由演进，只要第 1–4 节点名的客户端接口、全局（含可选天气图标函数）、服务端 `forAddon` 方法、PocketBase 全局与住址模块
保持可用。若重命名或移除其中任何一项，需同步调整本插件并升版本，再运行 `node .github/scripts/check-addons.js --write` 更新清单、
`addons/pinn-addon.js` 与目录。若集合字段变化，`ensureSchema` 必须能迁移已有家庭的 `cnwx_cities` / `cnwx_cfg` 记录，且不得把已保存的
`apiKey` 回传给浏览器。

## History

- 1.5.1 (pinn. 2.9.0): first version in the official catalogue. Multi-city page (up to 12 places, seeded from the family residence),
  Open-Meteo by default, optional QWeather with server-side key, official warnings, local rule-based tips, overview tile, admin settings
  card, 15/30-minute server cache, `?cnwx=1` deep link.
