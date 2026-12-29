// pb_hooks/pinn-errorlog.js
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require()
// (routes and schedule in errorlog.pb.js).
//
// Admin error log: errors of the server hooks (calendar sync, push, waste calendar, sign-in ...)
// end up, in addition to the Docker log, in the locked collection "protokoll". Admins see them in the
// app under Settings → System → "Error log", the main admin via "🧾 Error log".
//
//  - Identical messages (same area, same family, same text) within 24 hours
//    are merged into ONE entry - with a counter ("12×") and the time of the last occurrence.
//    This way a sync error that returns every 15 minutes does not fill the database.
//  - fixed(area, family): if something works again (e.g. the next sync), the open
//    errors of this area are marked as "ok again". So that this does not query
//    the database on every successful run, the memory remembers whether there are any open errors at all.
//  - Retention: 30 days, 1000 entries at most (cleaned up at night, see errorlog.pb.js).
//  - Visibility: main admin everything; family admins the entries of their family - and the entries
//    without a family (server in general) if there is only one family on the server.
//  - An error while logging itself is only logged and never changes the actual flow.

// English message for the app, translated there (since 2.0.0, pinn-messages.js)
function srvMsg(key, vals) { return require(`${__hooks}/pinn-messages.js`).msg(key, vals); }
const COL = "error_log";
// Areas and levels with English values since 2.0.0 (former values: pinn-former.js – callers such as add-ons may still use
// them, a former route address answers with them). "security" since 1.152.0 (pinn-alarm.js), "addons" since 1.192.0 (errors of add-ons)
const AREAS = ["sync", "push", "waste", "sign_in", "security", "system", "addons"];
const LEVELS = ["error", "warning", "info"];
function areaOf(a) { return require(`${__hooks}/pinn-former.js`).value("logArea", String(a || "")); }
function levelOf(l) { return require(`${__hooks}/pinn-former.js`).value("level", String(l || "")); }
const SUMMARIZE_MS = 24 * 60 * 60 * 1000;
const KEEP_DAYS = 30;
const MAX_ENTRIES = 1000;
const OPEN_PREFIX = "pinnLogOpen:";
const SCHEMA_KEY = "pinnLogSchema";

function findCol(name) {
    try { return $app.findCollectionByNameOrId(name); } catch (e) { return null; }
}

// ---------------------------------------------------------------------------------------------
// Einrichtung
// ---------------------------------------------------------------------------------------------
function ensureSchema() {
    try { if ($app.store().get(SCHEMA_KEY) === "1") return true; } catch (e) { /* check again */ }
    if (findCol(COL)) {
        try { $app.store().set(SCHEMA_KEY, "1"); } catch (e) { /* ignore */ }
        return true;
    }
    try {
        $app.save(new Collection({
            type: "base",
            name: COL,
            fields: [
                { name: "area", type: "text", max: 20 },
                { name: "level", type: "text", max: 10 },
                { name: "message", type: "text", max: 500 },
                { name: "details", type: "text", max: 4000 },
                { name: "family", type: "text", max: 40 },
                { name: "profile", type: "text", max: 40 },
                { name: "key", type: "text", max: 64 },
                { name: "count", type: "number" },
                { name: "last_seen", type: "text", max: 30 },
                { name: "fixed", type: "bool" },
                { name: "created", type: "autodate", onCreate: true, onUpdate: false },
                { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
            ],
            indexes: [
                "CREATE INDEX `idx_error_log_key` ON `" + COL + "` (`key`)",
                "CREATE INDEX `idx_error_log_last_seen` ON `" + COL + "` (`last_seen`)",
                "CREATE INDEX `idx_error_log_family` ON `" + COL + "` (`family`)",
            ],
            listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
        }));
        console.log("[Error log] Collection \"" + COL + "\" created.");
        try { $app.store().set(SCHEMA_KEY, "1"); } catch (e) { /* ignore */ }
        return true;
    } catch (err) {
        console.log("[Error log] Collection \"" + COL + "\" could not be created: " + err.message);
        return false;
    }
}

// ---------------------------------------------------------------------------------------------
// Writing
// ---------------------------------------------------------------------------------------------
function clean(s, max) {
    return String(s === undefined || s === null ? "" : s).replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F]/g, "").trim().slice(0, max);
}
// For merging: long numbers (timestamps, sizes) and IDs do not count as a difference
function normForKey(s) {
    return String(s || "").toLowerCase().replace(/\d{4,}/g, "#").replace(/[a-z0-9]{15}/g, "~").replace(/\s+/g, " ").trim();
}
function familyOfUser(userId) {
    if (!userId) return "";
    try { return $app.findRecordById("profiles", String(userId)).getString("family"); } catch (e) { return ""; }
}

// opts: { family, user, details } (until 2.0.0 { familie, benutzer, details } – still accepted, e.g. from add-ons)
function entry(area, level, message, opts) {
    const o = Object.assign({}, opts || {});
    if (o.family === undefined && o.familie !== undefined) o.family = o.familie;
    if (o.user === undefined && o.benutzer !== undefined) o.user = o.benutzer;
    const b = AREAS.indexOf(areaOf(area)) >= 0 ? areaOf(area) : "system";
    const st = LEVELS.indexOf(levelOf(level)) >= 0 ? levelOf(level) : "error";
    const msg = clean(message, 500);
    if (!msg) return;
    try {
        if (!ensureSchema()) return;
        let fam = clean(o.family, 40);
        const user = clean(o.user, 40);
        if (!fam && user) fam = familyOfUser(user);
        const details = clean(o.details, 4000);
        const key = $security.sha256(b + "|" + st + "|" + fam + "|" + normForKey(msg)).slice(0, 48);
        const now = new Date();
        const nowIso = now.toISOString();
        let rec = null;
        try {
            rec = $app.findFirstRecordByFilter(COL, "key = {:k} && last_seen >= {:t}", {
                k: key, t: new Date(now.getTime() - SUMMARIZE_MS).toISOString(),
            });
        } catch (e) { rec = null; }
        if (rec) {
            rec.set("count", (rec.getInt("count") || 1) + 1);
            rec.set("last_seen", nowIso);
            rec.set("message", msg);
            if (details) rec.set("details", details);
            rec.set("fixed", false);
        } else {
            rec = new Record($app.findCollectionByNameOrId(COL));
            rec.set("area", b);
            rec.set("level", st);
            rec.set("message", msg);
            rec.set("details", details);
            rec.set("family", fam);
            rec.set("profile", user);
            rec.set("key", key);
            rec.set("count", 1);
            rec.set("last_seen", nowIso);
            rec.set("fixed", false);
        }
        $app.save(rec);
        if (st === "error") {
            try { $app.store().set(OPEN_PREFIX + b + ":" + fam, "1"); } catch (e) { /* ignore */ }
        }
    } catch (err) {
        console.log("[Error log] Entry not saved: " + err.message);
    }
}
function error(area, message, opts) { entry(area, "error", message, opts); }
function warning(area, message, opts) { entry(area, "warning", message, opts); }
function info(area, message, opts) { entry(area, "info", message, opts); }

// It worked again: mark open errors of this area (and this family) as "ok again".
// Only queries the database if an error of this area has been logged since the start - or
// once after a restart (then the memory is empty and there could be old open ones).
function fixed(area, family) {
    area = areaOf(area);
    const fam = clean(family, 40);
    const key = OPEN_PREFIX + area + ":" + fam;
    let flag = null;
    try { flag = $app.store().get(key); } catch (e) { flag = null; }
    if (flag === "0") return;
    try {
        if (findCol(COL)) {
            const recs = $app.findRecordsByFilter(COL, "area = {:b} && family = {:f} && level = 'error' && fixed = false", "", 200, 0, { b: area, f: fam });
            recs.forEach(r => {
                r.set("fixed", true);
                try { $app.save(r); } catch (e) { /* next time */ }
            });
        }
        $app.store().set(key, "0");
    } catch (err) {
        console.log("[Error log] Marking failed: " + err.message);
    }
}

// ---------------------------------------------------------------------------------------------
// Reading (for the routes)
// ---------------------------------------------------------------------------------------------
function onlyOneFamily() {
    try { return $app.countRecords("families") <= 1; } catch (e) { return false; }
}
// Filter (SQL-like for PocketBase) for what the signed-in user may see. null = nothing.
function viewFilter(e) {
    const lib = require(`${__hooks}/pinn-users.js`);
    if (lib.isMainAdmin(e)) return { filter: "id != ''", params: {}, all: true };
    if (!lib.isAdmin(e) || lib.isGuest(e)) return null;
    const fam = lib.familyOf(e);
    if (!fam) return null;
    if (onlyOneFamily()) return { filter: "(family = {:f} || family = '')", params: { f: fam }, all: true };
    return { filter: "family = {:f}", params: { f: fam }, all: false };
}

// ---------------------------------------------------------------------------------------------
// Language of the entries (since 1.153.2)
// ---------------------------------------------------------------------------------------------
// The server writes its messages in English (since 2.0.0; entries written before that stay as they are). The text is
// handed through unchanged here: merging of identical messages keeps working, and the app (js/errorlog.js)
// translates messages of pinn-messages.js when they are displayed, in every language.
function inLanguage(text, lang) {
    return String(text || "");
}

function familiesNames() {
    const out = {};
    try { $app.findRecordsByFilter("families", "", "", 0, 0).forEach(f => { out[f.id] = f.getString("name"); }); } catch (e) { /* ignore */ }
    return out;
}

function list(e, opts) {
    const view = viewFilter(e);
    if (!view) throw new Error(srvMsg("srv.logAdminsOnly"));
    if (!findCol(COL)) return { entries: [], all: view.all, mainAdmin: require(`${__hooks}/pinn-users.js`).isMainAdmin(e) };
    const o = opts || {};
    let filter = view.filter;
    const params = Object.assign({}, view.params);
    if (o.area && AREAS.indexOf(areaOf(o.area)) >= 0) {
        filter += " && area = {:b}";
        params.b = areaOf(o.area);
    }
    const F = require(`${__hooks}/pinn-former.js`);
    const old = require(`${__hooks}/pinn-routes.js`).former(e);
    const limit = Math.max(1, Math.min(500, parseInt(o.limit, 10) || 300));
    let recs = [];
    try { recs = $app.findRecordsByFilter(COL, filter, "-last_seen", limit, 0, params); } catch (err) { recs = []; }
    const isMain = require(`${__hooks}/pinn-users.js`).isMainAdmin(e);
    const names = isMain ? familiesNames() : {};
    return {
        mainAdmin: isMain,
        all: view.all,
        entries: recs.map(r => ({
            id: r.id,
            // English values since 2.0.0; former values ("muell", "fehler" …) through a former address (pinn-routes.js)
            area: old ? F.formerValue("logArea", r.getString("area")) : r.getString("area"),
            level: old ? F.formerValue("level", r.getString("level")) : r.getString("level"),
            message: inLanguage(r.getString("message"), o.language),
            details: inLanguage(r.getString("details"), o.language),
            family: r.getString("family"),
            familyName: r.getString("family") ? (names[r.getString("family")] || "") : "",
            count: r.getInt("count") || 1,
            first: r.getString("created"),
            lastSeen: r.getString("last_seen"),
            fixed: r.getBool("fixed"),
        })),
    };
}

// Short version for Settings → System: open errors of the last 7 days and the latest entry
function short(e) {
    const view = viewFilter(e);
    if (!view) return { allowed: false };
    if (!findCol(COL)) return { allowed: true, open: 0, warnings: 0, latest: "" };
    const since = new Date(Date.now() - 7 * 86400000).toISOString();
    let open = 0, warnings = 0, newest = "";
    try {
        open = $app.findRecordsByFilter(COL, view.filter + " && level = 'error' && fixed = false && last_seen >= {:s}", "", 0, 0, Object.assign({ s: since }, view.params)).length;
        warnings = $app.findRecordsByFilter(COL, view.filter + " && level = 'warning' && last_seen >= {:s}", "", 0, 0, Object.assign({ s: since }, view.params)).length;
        const last = $app.findRecordsByFilter(COL, view.filter, "-last_seen", 1, 0, view.params);
        if (last.length) newest = last[0].getString("last_seen");
    } catch (err) { /* leave empty */ }
    return { allowed: true, open: open, warnings: warnings, latest: newest };
}

// Delete: kind = "fixed" (only ok again / warnings / notices), "all" or a single id (former values "behoben", "alle" too)
function clear(e, kind, id) {
    kind = require(`${__hooks}/pinn-former.js`).value("errorLogClear", String(kind || ""));
    const view = viewFilter(e);
    if (!view) throw new Error(srvMsg("srv.logAdminsOnly"));
    if (!findCol(COL)) return 0;
    let filter = view.filter;
    const params = Object.assign({}, view.params);
    if (id) { filter += " && id = {:id}"; params.id = String(id); }
    else if (kind === "fixed") filter += " && (fixed = true || level != 'error')";
    let n = 0;
    try {
        $app.findRecordsByFilter(COL, filter, "", 2000, 0, params).forEach(r => {
            try { $app.delete(r); n++; } catch (err) { /* ignore */ }
        });
    } catch (err) { /* ignore */ }
    return n;
}

// At night: delete old entries, limit the total number
function cleanup() {
    if (!findCol(COL)) return;
    try {
        const limit = new Date(Date.now() - KEEP_DAYS * 86400000).toISOString();
        $app.db().newQuery("DELETE FROM `" + COL + "` WHERE last_seen < {:g}").bind({ g: limit }).execute();
        $app.db().newQuery("DELETE FROM `" + COL + "` WHERE id NOT IN (SELECT id FROM `" + COL + "` ORDER BY last_seen DESC LIMIT " + MAX_ENTRIES + ")").execute();
    } catch (err) {
        console.log("[Error log] Tidying up failed: " + err.message);
    }
}

module.exports = {
    COL, AREAS,
    ensureSchema, entry, error, warning, info, fixed, familyOfUser,
    list, short, clear, cleanup, inLanguage,
};

// Former German export names, kept so that add-ons written before 1.193.0 keep working (see MIGRATION-2.0.md).
Object.assign(module.exports, {
    BEREICHE: ["sync", "push", "muell", "anmeldung", "sicherheit", "system", "addons"],
    eintrag: module.exports.entry,
    fehler: module.exports.error,
    warnung: module.exports.warning,
    behoben: module.exports.fixed,
    liste: module.exports.list,
    kurz: module.exports.short,
    leeren: module.exports.clear,
    aufraeumen: module.exports.cleanup
});
