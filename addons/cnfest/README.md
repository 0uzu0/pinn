# 🎊 pinn. add-on "China Holidays" (`cnfest`)

**English** · [中文](#中文)

Chinese legal holidays, make-up workdays and traditional lunar festivals, right in the calendar of pinn. – plus a countdown tile and
search. No server, no account, no network: the dates are part of the add-on.

- **Needs** pinn. 2.9.0 or newer.
- **Install:** Settings → Add-ons → switch on "China Holidays" (admins). The calendar picks up the marks with the next view change.
- **Calendar:** legal holidays (🏮, red), make-up workdays (⚙, grey) and lunar festivals (🎊, gold) are marked automatically, both as
  entries and as coloured dots in the month grid. Official schedules of the State Council Office for **2026 and 2027**; the lunar month
  table covers 2024–2029 (checked against the Spring Festival anchors). Entries and dots are generated for 2026-01-01 to 2027-12-31.
  Festivals that fall on a legal holiday or into a leap month are left out.
- **Festivals:** Lantern Festival (1/15), Longtaitou (2/2), Qixi (7/7), Double Ninth (9/9), Laba (12/8) and Little New Year (12/23),
  each on its lunar date.
- **Overview tile:** counts down to the next holiday – or shows "Holiday now" while it is on – with its date range, the number of days
  off and the make-up workdays that belong to it. A tap opens the dates of that holiday.
- **Search:** finds holidays and festivals by Chinese or English name or by a year written at the start (e.g. `2026`).
- **Settings → China holidays** (group Everyday): three switches for legal holidays, lunar festivals and make-up workdays. The hint
  "Switch calendar views once to apply" reminds that the calendar reads the marks again when the view changes.
- **Language:** Chinese names for users with the interface language 中文, English names otherwise. The add-on itself ships texts in
  English and Chinese.
- **Data:** only in the browser of the device – localStorage key `pinn.cnfest.opts` with the three switches (all on by default). Nothing
  is stored in the family data, there are no collections and no routes of its own.
- **Switch off:** Settings → Add-ons. The switches in the browser stay stored; clearing the site data of pinn. resets them.

What the add-on needs from pinn.: [COMPATIBILITY.md](COMPATIBILITY.md).

---

## 中文

把中国的法定假日、调休补班日和传统农历节日直接标进 pinn. 的日历，并提供倒计时概览磁贴和搜索。不需要服务器、账号或网络，日期数据就
在插件里。

- **需要** pinn. 2.9.0 或更新版本。
- **安装：** 设置 → 插件 → 开启「中国节假日」（管理员）。切换一次日历视图后标记即生效。
- **日历：** 法定假日（🏮 红色）、调休补班日（⚙ 灰色）和农历传统节日（🎊 金色）会自动标注，既显示为日程条目，也在月历格子里显示
  彩色圆点。法定安排采用国务院办公厅 **2026、2027 年**的通知；农历月表覆盖 2024–2029 年（已用春节锚点核对）。条目和圆点的生成
  范围为 2026-01-01 至 2027-12-31。落在法定假日或闰月里的节日不重复标注。
- **节日：** 元宵节（正月十五）、龙抬头（二月初二）、七夕（七月初七）、重阳（九月初九）、腊八（十二月初八）、小年（十二月二十三），
  均按农历日期推算。
- **概览磁贴：** 显示下一个假期的倒计时；假期中显示「假期中」，并列出日期范围、放假天数和该假期的调休补班日。点按可查看该假期的
  具体日期。
- **搜索：** 可按中文名、英文名或开头的年份（如 `2026`）查找法定假日和传统节日。
- **设置 → 中国节假日**（「日常」分组）：法定假日、农历传统节日、调休补班日三个开关。提示「切换一次日历视图后生效」是因为日历在
  切换视图时会重新读取标记。
- **语言：** 界面语言为中文时显示中文名称，其余显示英文名称。插件自带英文和中文文本。
- **数据：** 只保存在当前设备的浏览器里——localStorage 键 `pinn.cnfest.opts`，存三个开关（默认全开）。家庭数据里不保存任何内容，
  没有自己的集合，也没有服务端路由。
- **关闭：** 设置 → 插件。浏览器里的开关会保留；清除 pinn. 的站点数据后恢复默认。

插件需要 pinn. 提供什么：[COMPATIBILITY.md](COMPATIBILITY.md)。
