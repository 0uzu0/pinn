# 🛡 pinn. add-on "Duty Roster" (`zhiban`)

**English** · [中文](#中文)

A personal duty roster for a five-team rotation: it shows **my own** day and night shifts in a month calendar, in a list and on the
dashboard, puts them into the calendar of pinn. and can push a reminder for tomorrow's shift the evening before.

> **Set up for one person.** This version is fixed to group 5 "方桥 · 左浩" and to the member **左浩**: only his shifts are highlighted
> and only he receives reminders. The rotation starts on 2026-12-01. Another group or person needs a new version of the add-on (the
> roster constants are in the client and the server part).

- **Needs** pinn. 2.9.0 or newer.
- **Install:** Settings → Add-ons → switch on "Duty Roster" (admins). The page "Duty Roster" appears in the menu after Calendar, and an
  overview tile is added. Guests and children cannot use it.
- **Rotation:** five groups, 1 → 2 → 3 → 4 → 5, one slot after the other. On **working days** there is one night shift; on **weekends and
  official holidays** there is a day shift and a night shift. **Make-up workdays** count as working days (night only). The official
  holiday and make-up schedules of 2026 and 2027 are built in. Within group 5 the two members 方桥 and 左浩 take turns on every group-5
  slot; the day shift of 2027-01-01 is 方桥's. Shifts are calculated from 2026-12-01 on.
- **Page:** a month calendar (default) or a list view, with previous/next month buttons and today highlighted. Only the shifts of group 5
  are shown: ⭐白 / ⭐夜 are 左浩's own day/night shifts, 方白 / 方夜 are 方桥's. The header names the partner with his phone number, and
  the footer sums up the month: how many day and night shifts are mine. The legend is in Chinese.
- **Overview tile:** on a day with an own shift it says "On duty today" with the shift and the partner's contact; otherwise it counts
  down to the next own shift (date, weekday, day/night, "in n days") with the partner's contact. A tap opens the page.
- **Calendar of pinn.:** my own shifts are added as all-day entries (⭐ Day / ⭐ Night, partner's contact in the description) and as
  coloured dots in the month grid – day shifts `#C0392B`, night shifts `#7A3E9D`. Entries and dots are supplied for the period
  2026-12-01 to 2027-12-31. 方桥's shifts are not added to the calendar of pinn.
- **Push reminders:** in **Settings → Duty Roster** (group Everyday) a checkbox "Push reminders" (on by default) can be switched for the
  whole family and saved. The scheduled job `pinnZhiban` runs every day at **20:30** (server time): for each family with reminders on it
  looks at the next day and, if 左浩 has a shift then, sends **one** push to the profile that belongs to the member 左浩 – title
  "🛡 明天值班", the shift and the partner's phone number, tag `zhiban-<date>`, link `/?zhiban=1` (opens this page). A day is remembered
  in `last_notice`, so a repeated run does not send the same reminder twice. No reminder is sent while the add-on is switched off, when
  reminders are off, on days off and for 方桥's shifts. The push text is Chinese; the reminder needs at least one registered device of
  that profile. `POST /api/pinn/zhiban/test` sends a test push with the next own shift (not tied to 20:30) and returns
  `{ ok, sent, text }`.
- **Language:** the page, tile, settings and calendar entries follow the interface language (English or Chinese). Push texts are Chinese
  in both cases.
- **Data:** one private collection `zhiban_cfg` per family – `notify` (the reminder switch), `last_notice` (date of the last reminder),
  plus `family`, `group` (kept for older records, not used for the fixed group 5) and `updated`. It is created and extended automatically
  and can only be reached through the add-on's routes. For the reminder the add-on reads the family's members and user profiles through
  the add-on interface and uses the family's clock for "today". Nothing is stored in the browser.
- **Switch off:** Settings → Add-ons. The configuration stays in the collection, the job sends nothing while the add-on is off.
- **Deep link:** `?zhiban=1` opens the page (used by the push).

What the add-on needs from pinn.: [COMPATIBILITY.md](COMPATIBILITY.md).

---

## 中文

五组轮转的个人值班表：在月历、列表和概览磁贴里只显示**本人**的白班与夜班，并把班次标进 pinn. 日历；前一天晚上还可以推送次日的值班提醒。

> **只适用于一个人。** 当前版本固定为第 5 组「方桥 · 左浩」和成员**左浩**：只着重标记他的班次，也只给他推送提醒。轮转从 2026-12-01
> 开始计算。换组或换人需要修改插件的新版本（排班常量分布在客户端和服务端两部分）。

- **需要** pinn. 2.9.0 或更新版本。
- **安装：** 设置 → 插件 → 开启「值班表」（管理员）。菜单中「日历」之后出现「值班表」页面，概览上增加值班磁贴。访客和儿童不可使用。
- **轮转规则：** 五个组按 1 → 2 → 3 → 4 → 5 的顺序轮流值班。**工作日**只排夜班；**周末和法定节假日**排白班和夜班；**调休补班日**按
  工作日对待，只排夜班。内置 2026、2027 年国务院办公厅的放假与补班安排。第 5 组内方桥与左浩在每次轮到第 5 组时按顺序交替，
  2027-01-01 的白班为方桥。班次自 2026-12-01 起推算。
- **页面：** 月历视图（默认）与列表视图，可切换到上个月/下个月，今天会高亮。只显示第 5 组的班次：⭐白 / ⭐夜 是左浩自己的白班/夜班，
  方白 / 方夜 是方桥的。页头显示同组联系人及电话，页脚统计本月自己的白班数和夜班数。图例为中文。
- **概览磁贴：** 今天自己有班时显示「今天值班」及班次、同组联系人；否则显示距离下一次自己值班的倒计时（日期、星期、白班/夜班、
  「还有 n 天」）和同组联系人。点按打开值班表页面。
- **pinn. 日历：** 自己的班次会作为全天日程加入（⭐ 白班 / ⭐ 夜班，描述中带同组联系人），并在月历格子里显示彩色圆点——白班
  `#C0392B`、夜班 `#7A3E9D`。日程与圆点的提供范围为 2026-12-01 至 2027-12-31。方桥的班次不会写进 pinn. 日历。
- **推送提醒：** 在 **设置 → 值班表**（「日常」分组）勾选「手机推送提醒」（默认开启）并保存，设置对整个家庭生效。定时任务
  `pinnZhiban` 每天 **20:30**（服务器时间）运行：对每个开启提醒的家庭查看次日排班，若左浩次日有班，就给他的成员资料所绑定的用户发送
  **一条**推送——标题「🛡 明天值班」，内容为班次和同组联系人电话，标签 `zhiban-<date>`，链接 `/?zhiban=1`（打开本页面）。已推送的日期
  记录在 `last_notice`，同一天重复运行不会重发。插件关闭、提醒关闭、休息日或轮到方桥的班次都不会推送。推送文案为中文；该用户至少要有
  一台已注册通知的设备。`POST /api/pinn/zhiban/test` 会立即发送一条包含下一次自己班次的测试推送（不受 20:30 限制），返回
  `{ ok, sent, text }`。
- **语言：** 页面、磁贴、设置和日历条目跟随界面语言（英文或中文）。推送文案始终为中文。
- **数据：** 每个家庭一条私有集合记录 `zhiban_cfg`——`notify`（提醒开关）、`last_notice`（最近一次提醒日期），以及 `family`、`group`
  （为兼容旧记录保留，固定第 5 组并不读取它）和 `updated`。集合由插件自动创建和补充字段，只能通过插件自己的路由访问。发送提醒时插件
  通过插件接口读取家庭成员和用户资料，并用家庭时区的「今天」判断日期。浏览器端不保存任何数据。
- **关闭：** 设置 → 插件。配置保留在集合中；插件关闭期间定时任务不会发送任何推送。
- **直达链接：** `?zhiban=1` 直接打开值班表页面（供推送使用）。

插件需要 pinn. 提供什么：[COMPATIBILITY.md](COMPATIBILITY.md)。
