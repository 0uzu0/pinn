# 🌤 pinn. add-on "China Weather" (`cnwx`)

**English** · [中文](#中文)

A weather page for the places a family in China cares about: several cities side by side, current conditions, hourly and daily forecast,
air quality, official weather warnings (with QWeather) and everyday tips that are calculated locally. Works without an API key on
Open-Meteo; a QWeather key is optional.

- **Needs** pinn. 2.9.0 or newer.
- **Install:** Settings → Add-ons → switch on "China Weather" (admins). The page "China Weather" then sits in the menu after Calendar, and
  an overview tile shows the weather of the home city.
- **Who may use it:** every signed-in family member except guests. Children may use the page. The provider settings card is visible to
  admins only.
- **Cities:** up to **12** per family. The first time the page is opened it starts with a home city card taken from the family's residence
  (coordinates and city name); if none is stored it falls back to 南京 (31.653715, 119.023425). More places are added through the search –
  Chinese or pinyin names work, and districts are found as well. Cities can be removed again, but the last remaining one stays.
- **Search:** with a QWeather key configured, QWeather GeoAPI is asked first; otherwise the add-on uses its built-in list of Chinese
  cities, then Open-Meteo geocoding, then Photon (komoot) when few results came back. Failures of a single external service are ignored.
- **Page:** one card per city with the current temperature, what it feels like, humidity, wind, precipitation and an air quality badge
  (优 / 良 / 轻度 / 中度 / 重度 / 严重) with PM2.5 and PM10; official warnings when the source delivers them; **local tips** on cooling,
  chance of rain, gusts, air quality and UV; a clothing tip; a 24-hour forecast and a 7-day outlook with highs and lows, rain probability
  and rainfall, plus sunrise and sunset. Tabs switch between cities; the data can be refreshed by hand and is silently reloaded every 15 minutes while the
  page is open.
- **Overview tile:** shows the home city (the first card) with current conditions, the next few days and the air quality badge. A tap
  opens the page.
- **Data sources:** Open-Meteo is the default and needs no key (`api.open-meteo.com` for weather, `air-quality-api.open-meteo.com` for air
  quality, `geocoding-api.open-meteo.com` for search; Photon at `photon.komoot.io` as a further search source). Optional: QWeather
  (和风天气) with an API key from the QWeather console – choose "QWeather" as the provider, enter the API Host and the key. The host must
  start with `https://` and belong to `qweather.com` or `qweatherapi.com` (default `https://api.qweather.com`; newer console keys often
  need their dedicated host such as `https://xxxxx.re.qweatherapi.com`). The key is sent to QWeather as `X-QW-Api-Key`.
- **Settings → China Weather** (group Tech, admins only): provider, API Host and API key. A saved key is never shown again; an empty key
  field keeps it. The same form is available in the page itself (gear button). "Save" confirms with a short message.
- **Cache:** on the server, weather is cached for 15 minutes and air quality for 30 minutes, keyed by the coordinates rounded to two
  decimals (the cache is shared by all families, since the data depends only on the place). The page itself does not keep data in the browser.
- **Privacy:** all requests to the weather services are made by the pinn. server, not by the browser. The QWeather key is stored
  server-side in the family's configuration record and never sent back to the browser – the configuration route only reports whether a
  key exists (`hasKey`). Only coordinates and place names are transmitted to the weather services.
- **Data:** two private collections, `cnwx_cities` (the family's city cards) and `cnwx_cfg` (provider, API Host, API key). They are read
  and written only through the add-on's own routes; their API rules are all empty. Switching the add-on off keeps both collections, and
  no request reaches the weather services while it is off.
- **Deep link:** `?cnwx=1` opens the weather page (used by the bell, widgets and pushes).

What the add-on needs from pinn.: [COMPATIBILITY.md](COMPATIBILITY.md).

---

## 中文

给中国的家庭用的多城市天气页：同屏查看多个城市，实时天气、逐小时与多日预报、空气质量、官方气象预警（配置和风天气时），以及本地
规则计算的生活提示。默认使用无需密钥的 Open-Meteo，和风天气密钥为可选项。

- **需要** pinn. 2.9.0 或更新版本。
- **安装：** 设置 → 插件 → 开启「中国天气」（管理员）。菜单中「日历」之后会出现「中国天气」页面，概览上会有首页城市的天气磁贴。
- **谁可以使用：** 除访客外的所有已登录家庭成员；儿童也可使用。数据源设置卡只有管理员能看到。
- **城市：** 每个家庭最多 **12** 个。首次打开页面时会根据家庭住址自动添加一张「家」的城市卡片（坐标与城市名）；若未保存住址，则
  回退到 南京（31.653715, 119.023425）。通过搜索添加更多城市，中文或拼音均可，也能搜到区县。城市可以移除，但最后一张会保留。
- **搜索：** 配置了和风密钥时先查询和风 GeoAPI；其余情况依次使用插件内置的中国城市词典、Open-Meteo 地理编码，结果较少时再用
  Photon（komoot）。某个外部服务出错时会被忽略，不影响其余来源。
- **页面：** 每个城市一张卡片，显示当前气温、体感温度、湿度、风速、降水量，以及空气质量徽标（优 / 良 / 轻度 / 中度 / 重度 /
  严重）和 PM2.5、PM10；数据源提供时显示官方预警；还有关于降温、降雨概率、阵风、空气质量、紫外线的**本地生活提示**、穿衣建议、
  24 小时预报与 7 天预报（最高/最低温、降雨概率、降雨量）以及日出日落。顶部标签切换城市；可手动刷新，页面打开期间每 15 分钟静默更新一次。
- **概览磁贴：** 显示首页城市（第一张卡片）的实况、未来几天的迷你预报和空气质量徽标；点按打开天气页。
- **数据来源：** 默认 Open-Meteo，无需密钥（天气 `api.open-meteo.com`、空气质量 `air-quality-api.open-meteo.com`、搜索
  `geocoding-api.open-meteo.com`；搜索的补充来源为 `photon.komoot.io`）。可选：和风天气，在设置中把数据源选为「和风天气（QWeather）」，
  填入 API Host 和和风控制台申请的 API Key。API Host 必须以 `https://` 开头且属于 `qweather.com` 或 `qweatherapi.com` 域名
  （默认 `https://api.qweather.com`；新版控制台的密钥通常需使用专属域名，如 `https://xxxxx.re.qweatherapi.com`）。密钥通过请求头
  `X-QW-Api-Key` 发送。
- **设置 → 中国天气**（「科技」分组，仅管理员）：数据源、API Host、API Key。已保存的密钥不会回显，留空表示保持不变；页面内的
  齿轮按钮提供同样的表单，保存后会有提示。
- **缓存：** 在服务端按坐标（保留两位小数）缓存，天气 15 分钟、空气质量 30 分钟；数据只与地点有关，因此所有家庭共用同一份缓存。
  浏览器端不保存天气数据。
- **隐私：** 所有天气请求都由 pinn. 服务器发出，浏览器不直连第三方。和风密钥只保存在服务端的家庭配置记录中，绝不回传给浏览器——
  配置接口只返回是否已有密钥（`hasKey`）。发往天气服务的只有坐标和地名。
- **数据：** 两个私有集合 `cnwx_cities`（家庭的城市卡片）和 `cnwx_cfg`（数据源、API Host、API Key）。它们只通过插件自己的路由
  读写，API 规则全部为空。关闭插件后两个集合保留，但不会再向天气服务发出请求。
- **直达链接：** `?cnwx=1` 直接打开天气页（供通知铃铛、小组件和推送使用）。

插件需要 pinn. 提供什么：[COMPATIBILITY.md](COMPATIBILITY.md)。
