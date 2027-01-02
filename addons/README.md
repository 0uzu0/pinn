# 🧩 为 pinn. 开发插件

pinn. 由一个核心应用加若干插件组成。插件自带页面、卡片、快捷方式与文案，如有需要还带自己的服务端部分。管理员在 **设置 → 插件** 中开关插件；pinn. 从本仓库下载插件，用 SHA-256 校验和核对每个文件，并能自动保持最新。本页介绍开发一个插件所需的全部内容。

**从 pinn. 1.x 迁来？** pinn. 2.0 将核心的集合、字段、值、路由与键全部改成了英文名。什么变成了什么、你的插件需要改哪些——见 [MIGRATION-2.0.md](../MIGRATION-2.0.md)（数据版：[migration-2.0.json](../migration-2.0.json)）。

**最快的起步方式：** 工具 [`pinn-addon.js`](pinn-addon.js) 能创建一个可运行的插件、完成检查并打包成社区版——见 [10. 社区插件](#10-社区插件)。

本文件夹里的插件都是真实可运行的示例——请对照本指南一起阅读：

| 插件 | 适合示范的内容 |
|---|---|
| [`board`](board/) | 自有页面、概览卡片、带自有集合的服务端钩子、铃铛条目、数据区 |
| [`chat`](chat/) | 自有页面、菜单角标、提供给核心的服务（`share.open`）、核心会调用的服务端模块 |
| [`review`](review/) | 没有自己的页面——核心页 Outlook（`outlook`）的附加页 |
| [`voice`](voice/) | 设置中的卡片、服务端路由 |
| [`school`](school/)、[`pets`](pets/) | 核心页面内的标签页（`family.pane.<tab>`）、带快捷小窗的快捷方式、定时任务 |
| [`vehicles`](vehicles/) | 带菜单位置（`before`）的自有页面、"从上次离开的地方继续"、核心会询问的服务（`vehicles.*`） |
| [`location`](location/) | 家庭页的一个标签页加上其他核心页面的局部（家庭卡片、档案、铃铛）、顶部横幅、核心会调用的服务端模块（`sosExtras`） |
| [`lending`](lending/) | 清单页上的自有标签页（`lists.tabs`）、搜索、带推送提醒的定时任务 |
| [`polls`](polls/) | 核心页面内的按钮（`data-addon-only`、`calendar.rendered`）、保存后应用会调用的路由 |
| [`kids`](kids/) | 带自有弹窗的全屏页面（模板写在脚本中）、核心弹窗中的一块区域（`data-addon-only`）、核心保留数据的同时向它询问服务（`kids.*`，核心经 `paCall('kids.…')` 调用）——插件关闭或尚在加载时核心会显示安全的替代内容 |
| [`health`](health/) | 在核心页面保留自有回退的同时提供该标签页的内容（`family.pane.health`；无插件时核心在此显示急救号码与急救卡）、图标下带数字的快捷方式与自有快捷小窗（`badge`、`sheet`、`sheetWire`）、核心功能会询问的服务（`health.travelMeds`）、自有集合 + 定时任务 |
| [`home`](home/) | 曾是核心页面的插件：旧菜单位置上的自有页面（`before: "home"`）、数据保留在核心中、提供给核心页面的服务（`house.*`，核心经 `paCall('house.…')` 调用）、核心页面上的卡片（`data-addon-only`）、带快捷小窗的快捷方式、搜索、任务操作 |
| [`security`](security/) | 没有自己的页面：带旧 ID（`legacyId`）的概览卡片、核心设置中的一张卡片、以及家庭仪表板上核心预留空位（`data-addon-only`）并向它询问（`security.*`，经 `paCall('security.…')`）的横幅——也出现在登录前的档案选择页；自有集合、计划任务和使用核心服务（智能家居）的路由 |
| [`baby`](baby/) | 自有页面及自己的文案文件与加载器、自有集合、离线队列、中英文推送提醒、家庭日历中的日程（`calAddonEventSave`）、带回路的其他插件服务（`health.openMeds`） |
| [`shifts`](shifts/) | 日历页面（`view.calendar`：pinn. 的日历加上自有顶栏）、日历中的自有条目与图层按钮（`calendar.events`、`calendar.hide`、`calendar.layers`）、核心弹窗（`fzOpenModal`）、自有集合、向 pinn. 日历写入的计划任务 |
| [`homeassistant`](homeassistant/) | 自有页面，房间与分组由服务端经 pinn. 的智能家居连接从 Home Assistant 填充（`pinn-smarthome.js` 的 `haOf`、`haRequest`）、服务端上的儿童与访客权限、长按移动卡片、`back.depth` / `back.step`、经自有路由的图片（`e.blob`） |
| [`contacts`](contacts/) | 访客经放行后才能看到的页面（`guests: "ask"`）、提供给核心的服务（`event.links`、`contacts.name`、`sos.below`）、核心输入框中的建议（`data-contact`）、应答核心的服务端模块（`birthdays`）、带离线队列的自有集合、供 CardDAV 与 Google 联系人使用的日历账户 |

这些插件在 pinn. 2.0 中统一改用了英文 ID（`abstimmung` → `polls` 等）：`kids`（1.177.0，2.0.3 前为 `kinder`）、`health`（1.178.0，2.0.2 前为 `gesundheit`）、`home`（1.179.0，2.0.3 前为 `zuhause`）、`security`（1.180.0，2.0.3 前为 `sicherheit`）。

## 1. 文件夹

```
addons/<id>/
├── addon.json          清单（见 2.）
├── VERSION             版本号，如 1.0.0（与 addon.json 中一致）
├── README.md           功能说明（中文）
├── COMPATIBILITY.md    使用了 pinn. 的哪些名称（见 7.）
├── pb_hooks/           服务端部分（可选）：<name>.pb.js（路由、定时任务、钩子）+ pinn-<name>.js（模块）
└── pb_public/
    ├── js/             应用脚本
    ├── css/            样式
    ├── i18n/           文案：<name>.<language>.js（本 fork 只维护中文 zh 一份）
    └── img/            图片（svg）
```

- `<id>`：小写字母和数字，2–24 个字符，如 `garden`。
- 文件在服务器上保持原路径：`addons/garden/pb_public/js/garden.js` 会变成 `pb_public/js/garden.js`。只允许
  `pb_hooks/<name>.js` 和 `pb_public/(js|css|i18n|img)/<name>.(js|css|json|svg)`。绝不覆盖 pinn. 或其他插件的文件——
  选用别人不会用的名字。
- 文件名使用英文、小写，应用文件**不带连字符**，并且永远避开广告拦截器会屏蔽的词（`ad`、`ads`、`push`,
  `track`、`analytics` …）。钩子文件带点：`garden.pb.js`，而不是 `garden_pb.js`。

## 2. 清单 addon.json

```json
{
  "id": "garden",
  "version": "1.0.0",
  "minCore": "2.0.4",
  "icon": "🌱",
  "name": { "en": "Garden", "zh": "花园" },
  "text": { "en": "Beds, watering plan and harvest.", "zh": "花坛、浇水计划和收获。" },
  "client": {
    "css": ["css/garden.css"],
    "js": ["js/garden.js"],
    "i18n": ["garden"],
    "view": { "id": "garden", "section": "gardenSection", "icon": "🌱", "after": "home", "guests": false, "kids": true },
    "links": ["garden"]
  },
  "server": { "module": "pinn-garden.js" },
  "data": { "collections": ["garden_photos"], "areas": [], "localStorage": ["pinn.garden."] },
  "requires": { "home": "2.0.0" },
  "permissions": ["tasks", "push"],
  "files": []
}
```

- `minCore`：能运行的最旧 pinn. 版本。pinn. 支持两种语言：英文（`en`）与中文（`zh`）。`name` 和 `text`
  两者都要有；`i18n` 文案文件在本 fork 中是 `<name>.zh.js` 一份。
- `former`（自 pinn. 2.0.2 起）：插件以前的名字——`{ "id": "<former ID>", "collections": [["<former name>", "<new name>",
  { "<former field>": "<new field>" }]] }`。pinn. 会自动用本插件替换按旧 ID 安装的插件（开关状态保持原样），
  并在新钩子启动前重命名这些集合及其字段、规则和索引。仅在插件更换 ID 或集合改名时需要；自 pinn. 2.0.5 起，
  以 ZIP 上传的私有插件同样适用（此前仅限来自目录的插件）；本仓库的插件在 pinn. 2.0 中正是这样换成英文 ID 的
  （`abstimmung` → `polls` …）。
- `client.js` / `client.css`：在应用启动后按此顺序加载；`client.i18n`：文案文件，在脚本**之前**加载。
- `client.view`（仅有页面时）：`section` = pinn. 为你创建的页面容器 id；自 1.188.0 起 `calendar: true` = 本页面就是
  pinn. 的日历（其所有视图），`view.show(bar)` 画在其顶栏而不是独立页面（示例 `shifts`）；`after` / `before` = 菜单中的位置
  （pinn. 某个页面的 id，如 `overview`、`calendar`、`recipes`、`lists`、`tasks`、`finance`、`documents`、`family`；旧德文 id
  仍然有效；自 1.179.0 起 `before` 也能匹配其他插件的菜单项，`"home"` = 菜单末尾，即 Home 变成插件之前所在的位置）；
  `guests` / `kids` = 访客账号 / 儿童档案可否打开。自 2.4.0（接口 16）起还有 `"guests": "ask"`：只有当你的插件以服务
  `guests.released(view)` 返回 `true` 时，访客才能看到页面；回答之前页面保持隐藏。请同时在你的服务端校验。
  `icon` = 菜单项的 emoji。自 1.181.0 起，底部菜单栏及其"更多"网格只显示线条图标，因此 emoji 必须在
  `pb_public/js/symbols*.js`（`SYM_MAP`）中有对应线条图标——`check-addons.js` 会报告缺失。
- `client.links`：插件处理的地址参数（来自推送消息或铃铛的 `/?garden=…`）。
- `data`：属于插件的数据——PocketBase 集合、家庭数据的数据区、浏览器存储前缀。设置中的"删除数据"
  会用到这份列表（总是先备份）。
- `requires`（自 1.192.0 起）：你的插件依赖的其他插件，各带所需最旧版本（`""` = 任意）。pinn. 会**先**加载它们，
  并在其中某个关闭、缺失或过旧时跳过你的插件。开启你的插件时会请管理员一并开启基础插件；关闭基础插件时
  会询问是否连你的插件一起关闭；需要更新基础插件的更新会先更新基础插件。仅限本仓库的公开插件，
  不允许循环——`check-addons.js` 会检查。
- `permissions`（自 1.192.0 起）：你的插件可以通过核心接口（3a. 和 5.）做什么。管理员在开启前会看到这份列表。
  已知：`tasks`（读取并创建任务）、`calendar`（读取日历、添加日程）、`shopping`（读取并加入购物清单）、
  `push`（发送通知）、`smarthome`（使用智能家居连接）、`location`（使用所有同意者的位置，自 2.7.1 起）、
  `network`（与互联网上的服务通信——仅展示）。
  接口中没有对应权限的函数会抛出指明该权限的错误；`check-addons.js` 会报告缺失。
- `locationUse`（自 2.8.0 起，仅在拥有 `location` 权限时）：`"personal"` = 某人的位置仅用于其本人并向其展示
  （如个人位置历史）；此时即使该人未与家庭共享，你的插件也能拿到。`"family"`（默认）= 其他人可以在你的插件中看到；
  此时只有家庭在地图上能看到此人时才会提供。pinn. 会在人们同意前说明是哪一种。
- `regions`（自 2.6.0 起）：插件面向的国家，各为两个大写字母（`["DE", "AT", "CH"]`）。无该字段或为 `[]`：所有
  国家。档案所属国家在 设置 → 语言与地区 中选择。
- `author`、`languages`、`link`（自 2.6.0 起）：仅社区插件需要，见 10.。
- `testedCore`（自 3.0.0 起，可选）：最后一次用哪个 pinn. 版本完整测过本插件（如 `"3.0.0"`）。核心版本变化后
  `check-addons.js` 会提示重新测试；字段缺失不会报错。
- `deprecatedIn`（自 3.0.0 起，可选）：从哪个 pinn. 版本起本插件被标记为弃用（如 `"3.0.0"`）。仅作声明，不会卸载插件。
- `budget`（自 3.0.0 起，可选）：本插件自己的体积上限，`{ "jsKiB": 80, "cssKiB": 16 }`（均可省略）。
  `check-addons.js` 把 `pb_public/js/` 或 `pb_public/css/` 下所有文件按顺序拼接后用 gzip 9 级压缩，超过上限即失败。
- `files` 由工具替你写入（见 6.）。

## 3. 在应用中注册

在脚本末尾告诉 pinn. 你的插件带来了什么。pinn. 从不按名字直接调用你的函数——它会在合适的时机询问插件，
而且每次调用都有防护：插件里的错误只会让自己那部分消失。

```js
(function gardenRegister() {
  if (!window.pinnAddon || typeof window.pinnAddon.register !== 'function') return;
  window.pinnAddon.register({
    id: 'garden',
    view: {
      label: () => tk('garden.title'),
      show: (sec) => { if (!sec.querySelector('.garden-root')) sec.innerHTML = '<div class="garden-root"></div>'; gardenRender(); },
      hide: () => { /* stop timers */ },
    },
    ready: () => { /* once, as soon as the family data is there */ },
    sync: () => { if (currentView === 'garden') gardenRender(); },   // the family data changed
    search: (words, q) => [{ icon: '🌱', title: 'Tomatoes', sub: tk('garden.title'), hay: 'tomatoes bed', run: () => setView('garden') }],
    link: (params) => { if (!params.get('garden')) return false; setView('garden'); return true; },
    help: { icon: '🌱', title: () => tk('garden.title'), quick: () => tk('garden.help.quick'), detail: () => tk('garden.help.detail') },
  });
})();
```

可注册的全部内容：

| 字段 | 用途 |
|---|---|
| `view` `{ show(el), hide(el), label() }` | 自有页面；`el` 即 `client.view.section` 的容器；日历页面（`client.view.calendar`）可加 `calendarMode()` → `'day'`/`'week'`/`'month'`/`'year'` = 打开时的视图（自 1.190.0 起，接口 10；示例 `shifts`） |
| `tiles` `[{ id, icon, label(), hint(), big, available(), render(body) }]` | 概览卡片 |
| `shortcuts` `[{ id, label(), c: [colour, colour], g: '<svg paths>', view, group, available(), run(), sheet(), sheetWire(root, close), badge(), open(), guests }]` | 快捷方式（可带快捷小窗）；自 pinn. 1.178.0 起还有 `badge()` = 图标下方的小字、`open()` = 快捷小窗的"打开"按钮、`guests: false` = 不对访客账号开放；带 pinn. `group` 的快捷方式会归入该组 |
| `search(words, q)` → `[{ icon, title, sub, hay, run }]` | 搜索结果 |
| `notices()` → `[{ key, icon, title, text, when, run }]` | 铃铛条目 |
| `settings` `[{ id, icon, title(), subtitle(), admin, render(body), group, section, keywords }]` | 设置中的自有卡片。自 pinn. 1.184.0 起设置页是一个菜单：`group` = 卡片位置（`pinnAddon.settingsGroups` 之一：`profile`、`appearance`、`start`、`notifications`、`family`、`everyday`、`tech`、`admin`、`help`——自 pinn. 2.0.0 起为英文 id，旧德文 id `profil`、`aussehen`、`mitteilungen`、`familie`、`alltag`、`haus`、`verwaltung`、`hilfe` 仍然有效；不填则归入"更多插件"），`section` = 小标题（文本或函数；与 pinn. 某标题相同的文本会共用该标题），`keywords` = 设置页搜索用的 `[词]`。`pinnAddon.openSettings('paSet_<id>_<card id>')` 直接打开到你的卡片（不再需要 `after`）；自 1.189.0 起，从你的页面调用时，设置的返回路径（按钮、手机、浏览器）会再次回到你的页面 |
| `lockSubs` `[[area id, label()]]` | 可被锁定的页面局部（菜单锁定） |
| `taskAction(task)` → `{ run }` \| `null` | 为插件创建的任务提供"勾选并输入" |
| `link(params)` → 处理了则返回 `true` | 深链（`client.links`） |
| `help` `{ icon, title(), quick(), detail() }` | 帮助中的章节（`quick`：每行一步，`detail`：`Title::Text` 块） |
| `exportLabels` `{ <collection>: () => label }` | 数据导出中的名称 |
| `ready()` / `sync()` | 应用就绪后启动一次 / 家庭数据更新后重绘 |
| `provides` `{ name: fn }` | 提供给 pinn. 和其他插件的服务（`pinnAddon.has(name)`、`pinnAddon.call(name, …args)`；`pinnAddon.callAll(name, …args)` 询问所有提供该名字的插件——自 pinn. 1.175.0 起） |
| `outlook` `{ kind, icon, color, due(date), defaultKey(), banner(key), render(body, key) }` | Outlook 的附加页；`kind` = 它在链接中的名字，如 `"year"`（pinn. 2.0.3 前该字段叫 `art`，仍然有效） |
| `bell` `{ <type>: { view, allowed(a), text(a, h), link(a, q) } }` | 服务端为插件记录的铃铛条目 |
| `navButtons` `[{ id, icon, label(), run(), badge(), available(), kids }]` | 底部菜单栏及其"更多"网格的自有按钮（自 1.192.0 起）：动作而非页面，如 `api.ui.openShortcut('water')`。每个档案在 设置 → 菜单栏 中像菜单一样选用；`badge()` = 数字或 `true` 表示圆点，`kids: false` = 不对儿童锁定的档案开放。角标变化后调用 `pinnAddon.refreshNav()` |

页面菜单项上的数字或圆点（侧边菜单与底部菜单栏，自 1.192.0 起）：`pinnAddon.badge('garden', 3)`——数字、短文本
（4 个字符）、`true` 表示圆点、`0` / `''` 表示没有。

### 页面生命周期（自 pinn. 3.0.0 起）

声明了 `client.view` 的插件在离开页面时由核心调用 `view.hide(el)`，因此必须在注册对象里提供 `hide()`：
停掉本页面的 `setInterval` / `setTimeout`、解绑为此页面添加的监听，并清空缓存的 DOM 引用。与具体页面无关的
应用级常驻轮询可以保留，但请在 `window` 的 `pagehide` 中清理，并在 `pageshow`（`event.persisted` 为真）时重新启动。
每个 `setInterval()` 的返回值都必须存进变量，并在同一个文件里用 `clearInterval(变量)` 清理——
`node .github/scripts/check-addons.js` 会拒绝没有 `hide()` 的自有页面，以及没有对应清理的定时器。
`window` / `document` 等全局目标上的 `addEventListener` 同样必须与 `removeEventListener` 或 `AbortController`
的 `signal` 成对；只有脚本加载时注册一次、随页面存活的委托监听可以例外（旧文件列在检查脚本的
`PERSISTENT_GLOBAL_LISTENERS` 中，新文件不再加入）。

注册对象还可以提供 `destroy()`：当插件被运行时卸载时调用，用来停掉不属于单个页面的应用级定时器、解绑 `window`/`document`
上的监听并释放缓存。`window.pinnAddon.unload('<id>')`（自 3.0.0 起）会先调用 `destroy()` 和 `view.hide(el)`，再移除
该插件的页面、概览卡片、菜单项、快捷方式、事件监听（`api.on` 注册的全部条目）以及带 `data-pa-addon` 的脚本和样式标签，
不需要刷新页面。卸载后刷新或重新拉取插件列表即可再次加载；插件自己写入的 `localStorage` 数据不会被删除。

### 由核心渲染的设置字段（自 pinn. 3.0.0 起）

设置卡片可以不写 `render(body)`，改为声明 `fields`，由 pinn. 按统一样式绘制表单，值保存在
`localStorage["pinn.<id>.settings"]`（属于插件声明的 `pinn.<id>.` 前缀，会随数据清理一起删除）：

```js
settings: [{
  id: 'main', icon: '🌱', title: () => tk('garden.title'), group: 'everyday',
  fields: [
    { key: 'notify', type: 'toggle', label: 'Remind me', default: true },
    { key: 'days', type: 'number', label: 'Water every N days', min: 1, max: 30, default: 3, hint: 'Days between reminders' },
    { key: 'mode', type: 'select', label: 'Mode', options: [{ value: 'light', label: 'Light' }, { value: 'full', label: 'Full' }], default: 'light' },
  ],
}]
```

支持的类型：`toggle`、`text`、`textarea`、`number`、`range`、`select`（`options` 可为字符串或 `{ value, label }`）、`color`；
通用属性：`key`、`label`、`hint`、`default`、`min`、`max`、`step`、`maxLength`、`placeholder`。`title`/`subtitle`/`label`/`hint`
都可以是函数。插件读取和写入这些值请用 `pinnAddon.api(id).settings.get(key, fallback)`、`.set(key, value)`、`.all()`（或
`pinnAddon.getSetting(id, key, fallback)`）；每次修改后核心还会触发事件 `settings.changed`（`{ addon, key, value }`，无需权限），
并调用注册对象上可选的 `settingsChanged(key, value)` 与 `sync()`。同一张卡片也可以同时声明 `fields` 和 `render(body)`，
核心先画字段再调用 `render`。

### 3a. 核心接口（自 1.192.0 起，接口版本 12）

不要使用下文的 pinn. 全局名称，而应使用这条固定、带版本号的通道。pinn. 内部变化时它保持不变，并且
只提供你在清单 `permissions` 中声明的能力。你拿到的一切都是副本——修改它不会改变 pinn. 的数据。

```js
const api = pinnAddon.api('garden');          // once, at the top of your script
api.user.current();                            // { id, name, memberId, familyId, admin, mainAdmin, guest, child, kidsOnly, lang }
api.members.list();                            // [{ id, name, label, color, child, userId }]
api.family.id(); api.family.flatShare();
api.ui.toast(text); await api.ui.confirm({ title, text, list, ok, danger }); api.ui.modal(html, onReady); api.ui.closeModal();
api.ui.openView('calendar'); api.ui.openSettings('paSet_garden_main'); api.ui.openShortcut('water'); api.ui.icon('🌱'); api.ui.escape(text);
api.format.money(12.5); api.format.date(iso); api.format.time(iso); api.format.relative(ms); api.format.today(); api.format.parseNumber('1,5');
api.nav.badge(2); api.nav.refresh();
await api.server.get('/beds');               // GET /api/pinn/garden/beds (signed in, JSON)
await api.server.post('/bed', { name });
api.t('garden.title');
// with "permissions": ["tasks"]
api.tasks.list({ open: true, mine: true }); await api.tasks.add({ title, dueDate, fromTime, toTime, notes, assignees: [memberId] | 'all' });
await api.tasks.done(taskId, true);
// with "calendar"
api.calendar.calendars(); api.calendar.events({ from, to }); api.calendar.save('watering-1', payload); api.calendar.remove('watering-1');
//   calendars(): [{ value, label, group }] – since 2.3.0 (interface 15) also the ones that are "View only" (group 'viewOnly', always last):
//   nobody writes there by hand, but add-ons may, for their own events (UID pinn-<id>-…)
// with "shopping"
api.shopping.lists(); api.shopping.items(listId); api.shopping.add({ name, qty, note, listId, important });
// events of the core
const stop = api.on('task.done', (task) => { … });   // stop() ends it
```

关于"仅查看"日历（自 2.3.0 起，接口 15）：手动不会往里写，但插件可以为自己的日程写入（UID `pinn-<id>-<…>`）。
服务端经 `pinn-calendars.js` 的 `createEvent`/`deleteEvent` 写入；应用内用 `calAddonEventSave`/`calAddonEventDelete`
操作自有 UID 的日程。`calWritableCalendars()` 会把它们排在最后，`group` 为 `'viewOnly'`。

自 2.9.0 起：插件在确认过的 `confirm()` 之后立即移除家庭数据区条目时，会出现"撤销"并自动进入回收站 30 天
（`js/undo.js`）。在移除前调用 `undoBegin(name)` 可无需提问地实现同样效果。

| 事件 | 载荷 | 所需权限 |
|---|---|---|
| `app.ready` | – | – |
| `view.changed` | 页面 id | – |
| `data.synced` | –（新的家庭数据） | – |
| `theme.changed` | `{ dark }` | – |
| `task.saved`、`task.done` | `{ id, title, notes, dueDate, fromTime, toTime, done, assignees }` | `tasks` |
| `event.saved` | `{ title, date, time, endDate, endTime, allDay, isNew }` | `calendar` |
| `shopping.added`、`shopping.checked` | `{ id, name, qty, listId }` / `{ id, name, done, listId }` | `shopping` |

监听器紧跟引发它们的 pinn. 步骤之后运行，绝不挡在中间。访客和儿童锁定的档案无法通过接口创建任何内容
（`tasks.add`、`calendar.save`、`shopping.add` 会抛错）。

**错误。** pinn. 对插件的每次调用都有防护。自 1.192.0 起，那里的错误——以及你的脚本文件中每个未捕获的错误——
都会连同你的 id、版本和位置（`view.show`、`tile water`、`on task.done` …）写入应用的错误日志
（设置 → 系统 → 错误日志，"插件"区），每条消息每个会话一次。


此外还可使用这些全局工具：`tk(key, vars)`（文案）、`escapeHtml`、`setView(view)`、`currentView`、`currentUser()`、`members`、`memberById`、`memberLabel`、`persistState()`、
`apiFetch(url, opts)`（已登录请求）、`isCurrentUserGuest()`、`childLockActive()`、`finShowToast(text)`；自 1.190.0 起可在家庭日历中写入自有 UID
`pinn-<id>-<…>` 的日程——`calWritableCalendars()`、`calAddonEventSave(uid, payload)`、`calAddonEventDelete(uid)`
（`js/offline.js`，走 pinn. 的队列，离线也可用；示例 `baby`）；`js/formwindow.js` 的弹窗与表单助手
（`fzOpenModal2(html, onReady)`、`fzCloseModal2()`、`fzIn`、`fzSel`、`fzVal`、`fzShowErr`、`fzCard` …）；横幅
`bwBand(key, html)`（`js/bannerpicker.js`）。带 `data-addon-only="<id>"` 的 pinn. 元素只在你插件开启时显示。

多个插件可同时占用的 pinn. 位置（pinn. 用 `callAll` 询问所有插件，自 1.175.0 起）：

| 服务 | 用途 |
|---|---|
| `sos.below(where)` → html、`sos.belowWire(box, where)` | SOS 按钮正下方的自有内容（`where`：`"family"` = 家庭 → 位置或概览，`"shortcut"` = "SOS" 快捷方式的快捷小窗）——如来自联系人的急救号码。保持简短：这是紧急情况。 |
| `sos.data(body)`、`sos.applied()`、`sos.poll()` → `"open"`/`"active"`/`""` | pinn. 的 SOS 查询（`/api/pinn/sos`）为插件携带更多数据；需要时请求更快轮询 |
| `view.changed(view)` | pinn. 的某个页面被打开 |
| `page.refresh(view)` → Promise | 有人下拉刷新（自 2.8.0 起，接口 19）：重新从服务器加载你的数据；pinn. 会等待该 Promise。每个页面都会被询问（`view` = 当前打开的页面）。示例：`shifts`、`health` |
| `family.tiles()` → `[{ id, icon, label(m), info(m), for(m), has(m), sub(m), open(m), html(m), lock, share, all }]` | 家庭成员页上的自有卡片（自 2.11.0 起，接口 20；`m` = 该成员）。只需 `id`、`icon`（`wxIcon` 绘制的图标名）、`label` 和 `open`。`for` = 卡片是否适合此人，`has` = 默认开启，否则在"添加"中以 `info` 文字提供；`sub` = 第二行；`html` = 带自有内容的宽卡片，可用 `fmpSwipeHtml(id, [{ label, html }])` 左右滑动切换多个值；`lock` = 菜单锁的所属区域。谁能看到卡片由每个人在 pinn. 中决定。若插件自行决定：`share: { label(m), open(m), seen(m, adult) }`。`all: { for(), sub(), open(), html() }` = "全部"下的卡片。设置用面板 `fmpSheet(title, html, onClick(event, element))`。这只负责页面排布，服务端仍须自行检查谁可以读取数据。示例：`health` |
| `lists.tabs()` → `[{ id, icon, label(), intro(), newLabel(), count(), render(el), create() }]` | 清单页上与"打包""礼物"并列的自有标签页（自 1.176.0 起）：`count` = 标签上的数字，`render(el)` 绘制标签页，`create` = "+ 新建"按钮。示例：`lending` |
| `calendar.rendered()` | 日历被重新绘制（自 1.176.0 起）——如更新自有按钮上的数字。示例：`polls` |
| `calendar.events()` → `[event]` | 日历中的自有条目（自 1.188.0 起，接口 8）：`{ id, date, time, endTime, title, description, pinnHoliday: 'addon', pinnColor, pinnBadge }`——只读，`description` 中的分配行把它们放进某人的泳道。示例：`shifts` |
| `calendar.hide()` → `function(event)` | 对日历中你的插件自行显示的事件返回 `true`（例如它写入日历的副本）（自 1.188.0 起） |
| `calendar.layers()` → `[{ id, icon, label(), on(), toggle() }]` | 日历视图按钮旁的圆形按钮，用来开关你的条目（自 1.188.0 起）；`toggle` 之后 pinn. 会重建事件 |
| `calendar.yearMarks(year)` → `{ 'YYYY-MM-DD': { fill: ['#rrggbb'], dots: ['#rrggbb'] } }` | 年视图（自 1.189.0 起，接口 9）：`fill` = 日期的圆形背景色（多个 = 等分扇形），`dots` = 数字下方的圆点（每天最多三个）。示例：`shifts`（仅在其自己的页面） |
| `kidpage.has(memberId)` → bool、`kidpage.open(memberId)`、`kidpage.keepOpen()` → bool、`kidpage.label(memberId)` → 文本 | 接管家庭成员的儿童页（自 1.191.0 起，接口 11）：点按成员时改为打开你的全屏页面；`keepOpen()` = 即使仪表盘要回到档案选择也保持打开；`label()` 重命名成员设置中的"仅儿童页"开关。示例：`baby`（夜间视图） |
| `dashboard.keepOpen()` → bool | 你的全屏视图在家庭仪表盘上无人操作也应保持打开时返回 `true`（自 2.2.0 起，接口 14）。关闭时，若 `isDashboardSession()` 为真则用 `returnToDashboard()` 引导返回。示例：`homeassistant`（墙面视图） |
| `event.links(event)` → `[{ label, href \| run() }]` | 日程弹窗中的自有按钮（自 2.4.0 起，接口 16）：`href` 打开链接，`run` 在弹窗关闭后调用你的函数。示例：`contacts`（路线、联系人） |
| `contacts.name(contactId)` → 文本、`contacts.googleReturn({ ok, text })` | 仅限 `contacts` 插件（自 2.4.0 起）：与礼物清单关联的联系人的名字（`contactId`）、同时请求了联系人的 Google 登录的回程 |
| `back.depth()` → number、`back.step()` | 手机与浏览器返回按钮中你页面内的层级（自 1.184.0 起）：`depth` = 打开了多少层（如显示你页面的详情时为 1），`step` = 返回一层。pinn. 自己维护历史——只要 `pinnAddon.backButton()` 为 `true`，绝不要用 `history.pushState` 添加自己的历史条目 |

**联系人建议**（自 2.4.0 起，接口 16）。在输入框上放 `data-contact="person"`（医生、工匠 …）或 `data-contact="place"`，
`contacts` 插件就会在输入时建议匹配的联系人。点一下即填入名字；若你指明字段，还会填入号码与地址：
`data-contact-tel="<号码字段 id>"`、`data-contact-address="<地址字段 id>"`；
`data-contact-urgent` 优先急救号码。这些字段会收到正常的 `input` 和 `change` 事件。没有该插件时什么都不发生。

## 4. 文案：英文与中文

`pb_public/i18n/<name>.<language>.js`，每种语言一个文件（`en` 和 `zh`），键与英文文件完全一致：

```js
// garden.en.js – the reference
window.PINN_I18N && window.PINN_I18N.addKeys('en', {
  "garden.title": "Garden",
  "garden.beds": { "one": "{n} bed", "other": "{n} beds" }
});

// garden.zh.js – same keys, Chinese text
window.PINN_I18N && window.PINN_I18N.addKeys('zh', {
  "garden.title": "花园",
  "garden.beds": { "other": "{n} 个花坛" }
});
```

- 代码中用 `tk('garden.title')`；HTML 中用 `data-tk="garden.title"`（元素内预置英文文案）和 `PINN_I18N.apply(el)`。
- 英文是基准与回退。pinn. 的文案键永远优先——你自己的文案键以插件 id 开头。
- 复数形式：`en` 用 `one` 和 `other`，`zh` 只有 `other`。两种语言各一个文件；pinn. 不加载第三种语言。
- 日期与数字用 `PINN_I18N.language.locale`（或 `sysLocale()`），不要写死 `'en-US'`；时间用设备所在时区。

## 5. 服务端部分（可选）

- `pb_hooks/garden.pb.js` 放路由、定时任务与钩子；**顶层不做任何声明**——共享代码放进模块
  `pb_hooks/pinn-garden.js`，由处理器用 `require(`${__hooks}/pinn-garden.js`)` 加载。
- 自有集合在自己的 `onBootstrap` 里创建——即使插件处于关闭状态也创建，这样数据始终可达：

```js
onBootstrap((e) => {
    e.next();
    try { require(`${__hooks}/pinn-addonapi.js`).forAddon("garden").schema.ensureCurrent(); } catch (err) { console.log("[Garden] App schema check failed: " + err.message); }
    try { require(`${__hooks}/pinn-garden.js`).ensureSchema(); } catch (err) { console.log("[Garden] Set-up failed: " + err.message); }
});

cronAdd("pinnGarden", "*/10 * * * *", () => {
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("garden");
    try {
        if (!api.isOn()) return;   // quiet while switched off
        require(`${__hooks}/pinn-garden.js`).runCron();
    } catch (err) { console.log("[Garden] Schedule error: " + err.message); }
});
```

- 路由以 `/api/pinn/<id>/…` 开头，校验登录（`e.auth`）与家庭归属，出错时以匹配的状态码回答 `{ error: "…" }`。
  公开路由在插件关闭时一律回答"未开启"。
- 清单中的 `server.module`：pinn. 可以调用你模块的这些导出函数——`afterAreaSave(area, familyId, saved, userId)`
  （你的某个数据区被保存）和 `bellAfterSave(oldData, newData, ctx)`（铃铛条目）。提醒时间一律用用户时区：
  `require(`${__hooks}/pinn-addonapi.js`).forAddon("garden").time.clockOfUser(profileId, familyId).wall()`。
  自 2.4.0（接口 16）起还有 `birthdays(familyId)` → `null`（不负责）或 `{ updated, list: [{ n, m, d, y, c, member }] }`：你的列表会替换
  概览上来自联系人的生日（`c` = 你的人员 id，`member` = 所属家庭成员，避免重复出现；成员由 pinn. 自己补充）。
  拥有 `location` 权限时还有（自 2.7.1 起，**自 2.8.0 起仅限同意了你插件的人**）：
  `positionSaved(position)`：一个新位置，来自 "Traccar Client" 或 pinn. 本身。`position` = `{ familyId, deviceId, memberId, name, type, sharing,
  lat, lon, time, accuracy, speed, course, battery, charging, source }`（`time` 为毫秒，`speed` 为 km/h，`source` `"app"` = Traccar Client，`"pinn"` = 应用本身）。
  `sharing: false` = 家庭看不到这个位置，因此只能展示给本人（仅限 `locationUse: "personal"`）。它可能是手机迟发的
  旧位置，所以以 `time` 为准。手机在等你的回答：这里只做存储，转发放到定时任务里。带 SIM 卡的 GPS 定位器
  上报给 Traccar，只出现在 `devices()` 中。
  `locationRevoked({ familyId, memberId, deviceIds })`（自 2.8.0 起）：该人（或儿童的父母）不再同意——删除你仍留存的数据。
- 插件安装或更新后，只要钩子有新增或修改，pinn. 会自行重启 PocketBase。
- **钩子的核心接口**（自 1.192.0 起，`pb_hooks/pinn-addonapi.js`）——用它代替 pinn. 的内部模块：

```js
routerAdd("GET", "/api/pinn/garden/beds", (e) => {
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("garden");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);                     // { id, name, familyId, memberId, role ("main_admin" | "admin" | "member" | "guest"), admin, mainAdmin, guest, child, kidsOnly, lang }
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    return e.json(200, { beds: [] });
}, $apis.requireAuth("profiles"));
```

  `api.family(familyId)` → `{ members: [{ id, name, child, userId }], users: [{ id, name, role, memberId, guest, lang }] }`，
  `api.clock(userId, familyId)` / `api.familyClock(familyId)` → 该人时区的挂钟 `{ y, m, d, wd, min, iso }`，
  `api.lang(userId)`、`api.notify(userIds, { title, text, url, tag, urgent })` 和 `api.notifyFamily(familyId, msg, { except, adminsOnly })`
  （推送 + 铃铛，权限 `push`，tag 前面会加上你的 id，插件关闭时不发送任何东西）、`api.smarthome()`（权限
  `smarthome`）、`api.log("error" | "warning" | "info", text, { familyId, userId, details })`（错误日志，"插件"区）。

   `api.location()`（自 2.7.1 起，权限 `location`）→ 来自 `location` 插件的位置；该插件缺失、关闭或版本低于
  2.1.0 时为 `null`：`devices(familyId)` → `[{ id, memberId, name, type, allowed, sharing, placeId, position }]`、`places(familyId)` → `[{ id, name, emoji, lat, lon, radius,
  home, shop }]`、`distance(lat1, lon1, lat2, lon2)` → 米。`placeId` 是此人当前所在的位置。
  **同意（自 2.8.0 起）：** 每个人都会针对每个插件被询问，并可在 设置 → 家庭 → 位置 中更改。未同意时 `allowed` 为 `false`，
  `position` 为 `null`，`positionSaved` 保持安静。儿童（18 岁以下）由父母选择关闭、开启或"由孩子决定"；无档案成员的
  定位器由管理员决定。位置带 `sharing: false` = 家庭看不到。孩子满 18 岁时，答案重新从"未同意"开始，且不会
  调用 `locationRevoked`，因此使用已存位置前先检查 `allowed`。声明 `"minCore": "2.8.0"` 与 `"requires": { "location": "2.1.0" }`。
  登录校验始终用 `$apis.requireAuth("profiles")`；角色为 `main_admin`、`admin`、`member`、`guest`。

### 5a. 服务端接口版本 20（自 pinn. 3.0.9 起）

接口版本为 **20**。除上面的 `isOn`、`user`、`family`、`clock`、`notify`、`smarthome`、`location`、`log`、`deny`、`off` 外，
`forAddon("<id>")` 提供以下命名空间。所有返回值都是普通对象、字符串、数字、布尔或数组的**副本**，不暴露 PocketBase 记录、
内部模块对象或可写的数据引用；唯一的例外是 `areas.updateArea` 的受控回调（见表格）。需要清单权限的函数缺少权限时会抛出
包含权限名和调用名的错误，与 `api.can()` / `api.deny()` 的声明模型一致。

| 命名空间与函数 | 权限 | 边界与用途 |
|---|---|---|
| `users.isGuest(e)`、`isAdmin(e)`、`isMainAdmin(e)`、`familyOf(e)`、`cleanMemberId(v)` | 无额外权限 | 判断当前登录账号/清理成员 id；参数仍是 `e` 或普通值，返回布尔/字符串，不返回记录对象。`familyOf` 失败返回 `""`。 |
| `users.data(familyId)` | 无额外权限 | 返回该家庭完整数据的深副本（只读快照）。调用方必须先用 `api.user(e)` 或自己的路由校验家庭归属；不得写回副本。 |
| `push.notifyUser(userId, msg)` | `push` | 给单个账号推送底层消息；`msg` 允许 `title/text/url/tag/urgent/raw/timed/until`，其余字段丢弃，`url` 仅站内相对路径，tag 清洗并限长。插件关闭时返回 0。 |
| `pushtext.langOfUser(u)`、`langOfFamily(familyId)`、`tk(code, key, vals, wg)`、`text(key, vals)` | 无额外权限 | 只读核心推送文案表；`u` 可传账号记录或 id。返回字符串/`null`，不返回内部字典。 |
| `time.clockOfUser(userId, familyId)`、`clockOfFamily(familyId)`、`berlinClock()` | 无额外权限 | 返回只读时钟对象，仅 `wall(utcMs?)` 与 `offsetMs(utcMs)`；不暴露可修改时区配置的对象。 |
| `tasks.listAll(familyId)`、`saveTask(body, actorUserId, familyId)`、`setDone(familyId, taskId, done, actorUserId)` | `tasks` | 输入和输出均深拷贝；只经核心任务服务写入，不走数据库集合。`actorUserId` 必须来自已校验的登录/授权上下文。 |
| `errorlog.error(area, text, opts)`、`warning`、`info`、`entry(area, level, text, opts)` | 无额外权限 | 仅写错误/安全日志；`opts` 只取 `familyId/family/userId/user/details`，核心会限制区域与长度；写日志失败不会抛出。 |
| `schema.ensureCurrent()` | 无额外权限 | 幂等执行核心表结构升级，返回副本；不会替代插件自己的 `ensureSchema()`。 |
| `addons.isOn(name?)`、`adoptFormerData()` | 无额外权限 | 只查询/迁移调用者自己：`isOn()` 无参或传自己的 id，其他 id 抛错；`adoptFormerData()` 固定当前插件，不能替别的插件迁移。 |
| `addons.locationConsent()`、`locationAddons()`、`tellAddon(target, event, payload)`、`positionSaved(position, ids)` | 仅 `location` 插件可用 | 这四个函数检查 `forAddon("location")` 身份，其他插件调用抛错；payload/返回均拷贝，不能读取内部回调函数。 |
| `areas.readMany(familyId, list)`、`ensureMoved(familyId)`、`updateArea(familyId, area, fn)` | 无额外权限 | `readMany` 返回深副本；`updateArea` 是唯一受控可变回调：`fn(data)` 只在核心的原子更新流程中获得本次修改副本，可原地修改并返回是否 changed，返回 `{ changed, before, after }` 副本；不能保存 `data` 引用。调用方必须校验家庭归属。 |
| `notices.afterSave(familyId, before, after, auth)`、`taskCreated(familyId, task, auth)` | 无额外权限 | 仅用于真实保存/创建后的通知入口；`before/after/task` 会拷贝，`auth` 用于通知归属；核心按用户偏好决定是否推送，不会让插件任意伪造通知。 |
| `calendars.icsAllForFamily(familyId)` | `calendar` | 返回整份 ICS 文本副本。 |
| `calendarSync.bytesToText(raw)`、`parseRecordData(raw)` | 无额外权限 | 纯解析辅助，不读数据库、不返回模块引用。 |
| `calendarSync.readCalendarText(familyId)` | `calendar` | 读取该家庭合并后的日历文本副本。 |
| `datafiles.readJson(path, former?, convert?)`、`adoptDir(dir, former)` | 无额外权限，但按插件归属校验路径 | 只允许 `/pb_data/pinn_<id>*`（含清单 `former.id`）；`location` 额外拥有核心旧定位文件（positions/tracks/Traccar/whereareyou）；拒绝 `..`、其他插件与核心文件。用于插件自己的持久化/旧文件名迁移。 |
| `vocab.value(kind, v)` | 无额外权限 | 只读词表规范化，返回字符串。 |
| `residence.get(familyId)`、`weather(familyId)` | `location` | 家庭住址/天气属于位置数据；返回深副本，需声明 `location` 权限。 |
| `sos.activeBrief(familyId)`、`trigger(familyId, info)`、`addTest(familyId, userId, info)` | 仅 `location` 插件可用 | 检查 `forAddon("location")` 身份；`info` 与返回均普通副本，不暴露 SOS 记录对象。 |
| `network.fromOutside(e)`、`lockKey(e)` | `network` | 网络来源/锁定键判断，返回布尔/字符串，不返回内部网络对象。 |
| `alarm.report(e, kind, opts)`、`countAndReport(e, kind, max, windowMs, opts)` | 无额外权限 | 安全告警入口；`kind` 限 `[a-z][a-z0-9_-]{0,30}`，`opts` 拷贝；`countAndReport` 的 `max` 限 1–1000、`windowMs` 限 1 秒–24 小时，返回次数。 |
| `map.shortAddress(lat, lon, language)`、`currentAddress(key, lat, lon, language)` | `network` | 地址反查；坐标必须是有限值且在经纬度范围内，`key` 截断到 100 字符，返回字符串。 |

**插件作者权限提示**：使用上面任何一个有权限列的函数，都要在 `addon.json` 的 `permissions` 中声明对应权限；否则调用会抛错并在
`check-addons.js` / 运行时暴露问题。`users.data`、`areas.*`、`notices.*` 没有额外权限，是因为它们只扩展“已按家庭授权”的业务，
调用方仍必须先做登录与家庭归属校验，不能拿任意 `familyId` 批量读取。

### 从直接 require 迁到 forAddon（对照表）

迁移目标：让插件钩子不再直接 `require` 核心内部模块，同时保持对外路由、推送文案与数据格式不变。步骤：

1. 在 `addon.json` 声明实际使用的权限（如 `push`、`tasks`、`calendar`、`location`、`network`）。权限列表会展示给管理员；
   不要为了省事声明未使用的权限。
2. 在共享模块（`pinn-<id>.js`）顶部或函数内用
   `const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("<id>");`
   初始化门面；`*.pb.js` 入口文件按该插件约定**不要放顶层声明**，在回调/handler 内调用 `forAddon`（或只从自有模块 require）。
3. 保留插件自有模块的 `require`（例如 `pinn-location.js`、`pinn-location-routes.js`、`pinn-location-use.js`）；它们不是核心内部模块，
   不进入 `check-addonapi` 基线。只替换 `pinn-users.js`、`pinn-push.js`、`pinn-time.js` 等核心模块的 require。
4. 按下面的对照表替换调用；逐函数检查参数顺序与返回形状，必要时把“记录对象”改成 id/普通对象（门面会做拷贝和校验）。
5. 递增插件 `VERSION` 与 `addon.json` 的 `version`，运行 `node .github/scripts/check-addons.js --write`；
   再运行 `node .github/scripts/check-addonapi.js`，只有在数量下降时用 `--write` 冻结基线。
6. 运行 `node .github/scripts/check-all.js`、真实 PocketBase `smoke-pocketbase.js` 与 e2e，确认路由、定时任务和旧数据迁移仍正常。

| 迁移前（直接 require 核心） | 迁移后（`api = forAddon("<id>")`） | 注意事项 |
|---|---|---|
| `require(`${__hooks}/pinn-users.js`)` | `api.users` | `.loadFamilyDataFor(familyId)` → `api.users.data(familyId)`；只拿副本，不拿 PocketBase 记录。 |
| `require(`${__hooks}/pinn-push.js`)` | `api.push` | `.notifyUser(userId, msg)` 需要 `push` 权限；msg 只保留允许的字段。 |
| `require(`${__hooks}/pinn-pushtext.js`)` | `api.pushtext` | `langOfUser/langOfFamily/tk/text` 纯读；不要拿内部词表对象。 |
| `require(`${__hooks}/pinn-time.js`)` | `api.time` | `.clockOfUser(...).wall()` / `.offsetMs(ms)` 保留；门面不暴露时区写入接口。 |
| `require(`${__hooks}/pinn-tasks.js`)` | `api.tasks` | `listAll/saveTask/setDone` 需要 `tasks` 权限；输入输出都是副本。 |
| `require(`${__hooks}/pinn-errorlog.js`)` | `api.errorlog` | `.entry(area, level, text, opts)`；`.error(area, text, opts)` 是便捷方法。 |
| `require(`${__hooks}/pinn-schema.js`)` | `api.schema` | 只调用 `.ensureCurrent()`；插件自己的表仍由自有 `ensureSchema()` 创建。 |
| `require(`${__hooks}/pinn-addons.js`)` | `api.addons` | 自己的 `isOn()`/`adoptFormerData()` 可直接用；location 专用函数只有 `location` 可调用。 |
| `require(`${__hooks}/pinn-areas.js`)` | `api.areas` | `readMany/ensureMoved/updateArea`；`updateArea` 回调内修改的是核心提供的本次副本。 |
| `require(`${__hooks}/pinn-notices.js`)` | `api.notices` | `afterSave/taskCreated` 只应在真实保存后调用，传入的 `auth` 仍是本次请求身份。 |
| `require(`${__hooks}/pinn-calendars.js`)` | `api.calendars` | `.icsAllForFamily(familyId)` 需要 `calendar` 权限。 |
| `require(`${__hooks}/calendar-sync.js`)` | `api.calendarSync` | `bytesToText/parseRecordData` 无权限；`readCalendarText` 需要 `calendar`。 |
| `require(`${__hooks}/pinn-datafiles.js`)` | `api.datafiles` | 只用自己插件的 `/pb_data/pinn_<id>*` 路径；旧文件名通过第二个参数传入。 |
| `require(`${__hooks}/pinn-vocab.js`)` | `api.vocab` | `.value(kind, value)`。 |
| `require(`${__hooks}/pinn-residence.js`)` | `api.residence` | `.get/.weather` 需要 `location` 权限；返回住址/天气副本。 |
| `require(`${__hooks}/pinn-sos.js`)` | `api.sos` | 仅 `location` 插件可调用 `activeBrief/trigger/addTest`。 |
| `require(`${__hooks}/pinn-network.js`)` | `api.network` | `.fromOutside/.lockKey` 需要 `network` 权限。 |
| `require(`${__hooks}/pinn-alarm.js`)` | `api.alarm` | `.report/.countAndReport`；保留 kind 与限流参数。 |
| `require(`${__hooks}/pinn-map.js`)` | `api.map` | `.shortAddress/.currentAddress` 需要 `network` 权限；坐标范围会被校验。 |

迁移完成后，`check-addonapi.js` 的基线数字应只降不升；已迁移的三个样板插件把 location、voice、health 的直接 require 全部清零
（插件自有模块之间仍可互相 require，不计入核心依赖）。

## 6. 规则与检查

- 插件**绝不修改 pinn. 的文件**，也绝不包裹 pinn. 的函数。需要核心提供新能力时，先为接口提 Issue 或 Pull Request。
- 服务端钩子**只通过 `pb_hooks/pinn-addonapi.js` 使用核心**（`require(`${__hooks}/pinn-addonapi.js`).forAddon("<id>")`），
  不要再直接 `require` 核心的内部模块（`pinn-users.js`、`pinn-push.js` …）。老的内置插件里这类写法已经冻结：
  `node .github/scripts/check-addonapi.js` 按 `.github/addon-api-baseline.json` 逐插件比对，数量只许降不许升，
  新插件从 0 开始——新增一处就会让检查失败。确实需要核心没有的能力，先在 `pinn-addonapi.js` 里加一个方法。
- 注释用英文。屏幕键盘弹出时每个输入框都必须保持可见——pinn. 的 `js/keyboard.js` 会对滚动容器内的每个
  普通字段做到这一点；如果你自建布局，请在手机上验证。
- pinn. 自己加载和保存的数据仍声明在 pinn. 中——关闭插件只会把它隐藏。
- 插件文件**每次**修改之后：

```sh
node .github/scripts/check-addons.js --write   # file list with SHA-256 checksums in addon.json + addons/catalog.json
node .github/scripts/check-all.js              # all checks (the same as GitHub Actions "Checks")
```

`check-addons.js` 会检查清单、`name` 和 `text` 的两种语言、允许的路径、校验和、每个脚本的 `node --check`、
你用到的每个文案键是否存在，以及目录（`addons/catalog.json`；`addons/katalog.json` 是 pinn. 2.0.2 之前版本的
冻结目录，永不再写入）。

## 7. 兼容性清单

`COMPATIBILITY.md` 列出你的插件用到的每一个 pinn. 名称（函数、变量、元素 id、provider、路由）。pinn. 改动其中一个时，
插件在同一步中一并适配。清单背后的工具：把 `pb_public/js/*.js` 的全局名称与脚本中的名称对比——完整示例见
[`vehicles/COMPATIBILITY.md`](vehicles/COMPATIBILITY.md)。

## 8. 本地试用

- 自 1.192.0 起最简单的方式：**设置 → 插件 → "上传私有插件（ZIP）"**（主管理员，或拥有更新权限的管理员）。
  把 `addons/<id>/` 文件夹打包为 ZIP（含 `addon.json`、`pb_hooks/`、`pb_public/`）；浏览器解压，服务器像下载一样
  检查路径与大小，绝不覆盖 pinn. 或其他插件的文件，自行计算校验和，并在带有钩子时重启 PocketBase。
  自 1.192.1 起同一按钮也能**更新或修复**已安装插件：pinn. 先比较 ZIP 与已装内容，然后显示"更新""修复"
  （同版本：只重写损坏或有差异的文件）或"版本更旧"，并给出变更、新增、移除与未变文件的数量。你的数据
  永不被触碰，只有 `former` 中列出的集合会得到新名字。之前的版本保留为备份——卡片中的"回到 x.y 版本"
  可以切回（并保留被替换的版本，因此可以再切回去）。来自 GitHub 的插件保持关联：GitHub 上的新 Release
  会照常替换 ZIP 版本。从 ZIP 新装的插件是私有的。
- 手动方式：把插件文件（相同路径）复制到一套 pinn. 测试安装中，把 `addon.json` 放为
  `pb_hooks/addons/<id>.json` 并带 `"private": true`，然后重启 PocketBase。"插件"卡片会将其显示为"私有"，
  你可以开关它。私有插件绝不进入目录，也不会从 GitHub 更新。
- 测试时覆盖插件开与关、管理员、访客与儿童档案、手机与电脑，并至少用另一种语言测试。

## 9. 发布

1. Fork 本仓库，添加 `addons/<id>/`，运行检查（6.），发起 Pull Request（模板：`.github/pull_request_template.md`，
   另见 [CONTRIBUTING.md](../.github/CONTRIBUTING.md)）。
2. 合并后，维护者创建标签为 `addon-<id>-<version>` 的 Release（目标：`main`）。从此每个 pinn. ≥ `minCore`
   都会在 设置 → 插件 中提供该插件。
3. 新版本：修改文件，提高 `addon.json` 与 `VERSION` 中的 `version`，运行 `check-addons.js --write`，撰写
   发布说明（中文），创建新 Release `addon-<id>-<新版本>`。开启"保持更新"的安装会在夜间自动更新。

## 10. 社区插件

分享插件不需要 Pull Request。**社区插件**（自 pinn. 2.6.0 起，接口 17）遵循与本文件夹插件相同的模式，
但由你自己在 [讨论区 "Add-ons" 分类](https://github.com/pinn-shost/pinn/discussions/categories/add-ons)
以 ZIP 形式提供。所有人通过 设置 → 插件 → "以 ZIP 上传插件" 安装。pinn. 显示为 **"Garden by Blacky25"**
并带版本号；pinn. 自带的插件没有 "by"。它永远不会自动更新：关注你讨论帖的人会得知新版本并上传新 ZIP。

### 工具

[`pinn-addon.js`](pinn-addon.js) 是一个无依赖的单文件工具；需要 [Node.js](https://nodejs.org) 18 或更高版本。

```sh
node pinn-addon.js new                      # asks for ID, name, languages, countries … and creates the folder garden/
node pinn-addon.js check garden             # checks everything below, also a ZIP: check garden-1.0.0.zip
node pinn-addon.js version garden 1.0.1     # new version in addon.json, VERSION and CHANGELOG.md
node pinn-addon.js pack garden              # writes garden-1.0.1.zip and garden-1.0.1.md (title and text for the discussion)
```

新建的插件立即可用：页面、卡片、文案，也可以带一个带自有集合和通知的服务端部分。
文件夹中的 `DEVELOP.md` 汇总了规则，也方便协助你的 AI 阅读。

### 清单

与 2. 相同，另有这些字段：

```json
{
  "id": "garden",
  "version": "1.0.0",
  "minCore": "2.6.0",
  "author": { "name": "Blacky25", "github": "Blacky25" },
  "languages": ["en", "zh"],
  "regions": ["CN"],
  "link": "https://github.com/pinn-shost/pinn/discussions/123",
  "name": { "en": "Garden", "zh": "花园" },
  "text": { "en": "Beds, watering plan and harvest.", "zh": "花坛、浇水计划和收获。" }
}
```

- `author.name`：显示在名字后面，最多 40 个字符；`author.github` 可选。
- `languages`：翻译成的语言，取自 pinn. 支持的语言：`en` 与 `zh`。**英文必须在其中。**`name`、`text`
  与文案文件恰好使用这些语言。
- `regions`：面向的国家，`[]` = 所有国家。语言与国家相互独立：面向中国节日的插件可以是
  `["zh", "en"]` 和 `["CN"]`，英文与中文的花园规划器可以是 `["en", "zh"]` 和 `[]`。
- `link`（可选）：你的讨论帖。只有打开之后才知道地址，所以下一版再加。
- `files` 不需要，pinn. 自行计算校验和。

**谁能看到：** 档案语言不在 `languages` 中或国家不在 `regions` 中的档案拿不到该插件：没有菜单项、没有
文件、没有通知。每个人都可以在 设置 → 插件 → "显示其他语言和国家的插件" 中为自己的档案更改。没有
翻译的文案将以英文显示。

### 命名

一切都以 ID 开头，因此不会与 pinn. 或其他插件冲突：文件（`garden.js`、`gardenplan.js`、`pinn-garden.js`）、文案键
（`garden.title`）、CSS 类、集合（`garden_items`）、路由（`/api/pinn/garden/…`）、链接（`?garden=`）和浏览器存储（`pinn.garden.`）。
pinn. 及其插件的 ID 已被占用；选择前先看看讨论区。以后绝不更换 ID：对 pinn. 来说那就是另一个插件。
每个脚本和样式表的第一行注释注明插件名与作者（"Garden by Blacky25"）。

### CSS 隔离

`client.css` 由核心在启动后追加到 `<head>`，位于核心样式之后，同优先级下后加载者生效。所以插件样式只允许作用于自己的元素：

- 不得选择核心界面：`#mainGrid`、`#sidebar`、`#settingsView`、日历/菜谱/任务/家庭等分区 id、`.pa-tile*`、`.pa-page`、`.nav-item`、`.bottom-tab-item`、`.ov-side-tile` 等（完整列表见 `.github/scripts/check-addons.js` 的 `CSS_CHROME`）。
- 不得把 Tailwind 工具类单独作为选择器主体（如 `.hidden { … }`、`.text-sm { … }`）；请写成自己的类，例如 `.garden-card.is-hidden`。
- 不得直接给 `html`、`body`、`*`、`html.dark` 写普通声明。`:root { --garden-*: … }` 与 `html.dark { --garden-*: … }` 只允许声明插件自己的自定义属性；页面级状态请用带自己类名的写法，例如 `html.garden-open body { … }`。
- 不要用 `!important` 覆盖核心组件样式。概览磁贴的字号由核心 `#mainGrid` 规则统一管理，插件只输出自己的结构。

前三条由 `node .github/scripts/check-addons.js` 强制检查（另见 `pinn-addon.js check`）。

pinn. 本身会拒绝上传以下社区插件：ID 属于 pinn.、没有英文文案，或文案键与集合不以 ID 开头。若已装有
同 ID 的他人插件，上传前会先询问。

### 版本与发布

1. `x.y.z`：末位用于修正，中位用于新功能，首位在旧数据或使用习惯改变时递增。绝不要提供两个版本号相同的不同
   ZIP：pinn. 会把它当作修复。
2. ZIP 命名为 `<id>-<version>.zip`。`pack` 会处理好。
3. 新插件：在 "Add-ons" 分类开一个讨论，标题 `Garden by Blacky25 1.0.0`，正文与 ZIP 来自 `pack`。
4. 新版本：`version`，把变更写入 `CHANGELOG.md`，`pack`，然后修改**同一个**讨论的标题、正文与 ZIP，并附一条简短评论。
5. 插件以 pinn. 的权限运行在别人的服务器上。保持代码可读（不要压缩混淆），不从其他服务器加载任何东西，
   在 `permissions` 中写明它做什么。

使用者众多的插件之后可以迁入本仓库（见 9.）：届时去掉 `author`、`languages` 和 `link`，改为中英文案并加上 `files`。
