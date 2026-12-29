// Duty Roster module (zhiban) — by DSH-Go
// Collection zhiban_cfg: per family { group (1-5), notify (bool) }
// Rotation (same as the 2026-12 sheet): group 1→2→3→4→5, one slot at a time from 2026-12-01 night = group 1.
// Weekday: night only; weekend / official holiday: day + night; make-up workdays count as weekdays.

const ZB_COL = "zhiban_cfg";
const ZB_MY_GROUP = 5; // 方桥·左浩
const ZB_START = "2026-12-01";
const ZB_HOL = [
    ["2026-01-01","2026-01-03"],["2026-02-15","2026-02-23"],["2026-04-04","2026-04-06"],["2026-05-01","2026-05-05"],["2026-06-19","2026-06-21"],["2026-09-25","2026-09-27"],["2026-10-01","2026-10-07"],
    ["2027-01-01","2027-01-03"],["2027-02-05","2027-02-13"],["2027-04-03","2027-04-05"],["2027-05-01","2027-05-05"],["2027-06-09","2027-06-09"],["2027-09-15","2027-09-15"],["2027-10-01","2027-10-07"]
];
const ZB_WORK = ["2026-01-04","2026-02-14","2026-02-28","2026-05-09","2026-09-20","2026-10-10","2027-01-31","2027-02-14","2027-05-08","2027-09-26","2027-10-09"];

function zbFindCol(name) { try { return $app.findCollectionByNameOrId(name); } catch (e) { return null; } }
function zbEnsureSchema() {
    const col = zbFindCol(ZB_COL);
    if (col) {
        try { if (!col.fields.getByName("last_notice")) { col.fields.add({ name: "last_notice", type: "text", max: 12 }); $app.save(col); } } catch (e) { /* ignore */ }
        return true;
    }
    try {
        $app.save(new Collection({
            type: "base", name: ZB_COL,
            fields: [
                { name: "family", type: "text", required: true, max: 30 },
                { name: "group", type: "number" },
                { name: "notify", type: "bool" },
                { name: "last_notice", type: "text", max: 12 },
                { name: "updated", type: "autodate", onCreate: true, onUpdate: true }
            ],
            listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null
        }));
        return true;
    } catch (err) { console.log("[zhiban] create collection failed: " + err.message); return false; }
}
function zbRecOf(familyId) {
    zbEnsureSchema();
    try { return $app.findFirstRecordByFilter(ZB_COL, "family = {:f}", { f: familyId }); } catch (e) { return null; }
}
function zbGetCfg(familyId) {
    const r = zbRecOf(familyId);
    return { group: ZB_MY_GROUP, notify: !r || r.get("notify") !== false };
}
function zbSaveCfg(familyId, body) {
    zbEnsureSchema();
    let r = zbRecOf(familyId);
    if (!r) { r = new Record(zbFindCol(ZB_COL)); r.set("family", familyId); }
    if (body.notify !== undefined) r.set("notify", body.notify !== false);
    $app.save(r);
    return zbGetCfg(familyId);
}

function zbDayNo(iso) { return Math.floor(Date.parse(iso + "T00:00:00Z") / 86400000); }
function zbAdd(iso, n) { return new Date(Date.parse(iso + "T00:00:00Z") + n * 86400000).toISOString().slice(0, 10); }
function zbDow(iso) { return new Date(iso + "T00:00:00Z").getUTCDay(); }
function zbInHol(iso) { for (let i = 0; i < ZB_HOL.length; i++) if (iso >= ZB_HOL[i][0] && iso <= ZB_HOL[i][1]) return true; return false; }
function zbIsRest(iso) {
    const wd = zbDow(iso);
    const w = ZB_WORK.indexOf(iso) >= 0;
    return (wd === 0 || wd === 6 || zbInHol(iso)) && !w;
}
function zbSeq(iso) {
    let idx = 0, d = ZB_START;
    while (d < iso) { idx += zbIsRest(d) ? 2 : 1; d = zbAdd(d, 1); }
    const g = (i) => (i % 5) + 1;
    if (zbIsRest(iso)) return [{ shift: "day", group: g(idx) }, { shift: "night", group: g(idx + 1) }];
    return [{ shift: "night", group: g(idx) }];
}
function zbOrdinal(iso, shift) {
    let n = 0, d = ZB_START, guard = 0;
    while (d <= iso && guard++ < 1200) {
        zbSeq(d).forEach(function (x) {
            if (x.group !== 5) return;
            if (d === iso && x.shift === shift) return;
            n++;
        });
        d = zbAdd(d, 1);
    }
    return n;
}
function zbWhoOn(iso, shift) { return (zbOrdinal(iso, shift) % 2 === 1) ? "方桥" : "左浩"; }
function zbMine(iso, group) { return zbSeq(iso).filter(x => x.group === group && zbWhoOn(iso, x.shift) === "左浩"); }

function zbTargetUsers(api, familyId) {
    const fam = api.family(familyId);
    const ids = [];
    try {
        (fam.members || []).forEach(function (m) {
            if (String(m.name || "").indexOf("左浩") >= 0 && m.userId) ids.push(m.userId);
        });
        if (!ids.length) (fam.users || []).forEach(function (u) {
            if (String(u.name || "").toLowerCase().indexOf("zuohao") >= 0 && !u.guest) ids.push(u.id);
        });
    } catch (e) { /* ignore */ }
    return ids;
}

function zbSendTomorrowMessage(api, familyId, iso, group) {
    const mine = zbMine(iso, group);
    if (!mine.length) return 0;
    const shifts = mine.map(function (s) { return s.shift === "day" ? "白班" : "夜班"; }).join("、");
    const title = "🛡 明天值班";
    const text = "⭐ 🛡 明天 " + shifts + " · 同组：方桥 13913363138";
    try { return api.notify(zbTargetUsers(api, familyId), { title: title, text: text, tag: "zhiban-" + iso, url: "/?zhiban=1" }) || 0; }
    catch (e) { console.log("[zhiban] notify failed: " + e.message); return 0; }
}

function zbRunCron() {
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("zhiban");
    if (!api.isOn()) return;
    let fams = [];
    try { fams = $app.findRecordsByFilter("families", "", "", 0, 0); } catch (e) { fams = []; }
    fams.forEach(function (f) {
        try {
            const fid = String(f.id || "");
            if (!fid) return;
            const cfg = zbGetCfg(fid);
            if (!cfg.notify) return;
            const w = api.familyClock(fid);
            const today = String(w.iso || "").slice(0, 10);
            if (!today) return;
            const rec = zbRecOf(fid);
            if (rec && String(rec.getString("last_notice") || "") === today) return; // 今天已推过
            zbSendTomorrowMessage(api, fid, zbAdd(today, 1), cfg.group);
            if (rec) { rec.set("last_notice", today); $app.save(rec); }
        } catch (e) { console.log("[zhiban] family skipped: " + e.message); }
    });
}

function zbSendTest(familyId) {
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("zhiban");
    const cfg = zbGetCfg(familyId);
    const w = api.familyClock(familyId);
    const today = String(w.iso || "").slice(0, 10);
    let d = today, guard = 0, hit = null;
    while (guard++ < 400) { const m = zbMine(d, cfg.group); if (m.length) { hit = { date: d, shift: m[0].shift }; break; } d = zbAdd(d, 1); }
    const text = hit ? ("🛡 值班表测试提醒：下次 " + hit.date + " " + (hit.shift === "day" ? "白班" : "夜班") + " · 同组：方桥 13913363138")
        : "🛡 值班表测试提醒";
    const sent = api.notify(zbTargetUsers(api, familyId), { title: "🛡 值班表（测试）", text: text, tag: "zhiban-test" });
    return { ok: true, sent: sent, text: text };
}

module.exports = { ensureSchema: zbEnsureSchema, getCfg: zbGetCfg, saveCfg: zbSaveCfg, runCron: zbRunCron, sendTest: zbSendTest, seq: zbSeq };
