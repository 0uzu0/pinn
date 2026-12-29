// pb_hooks/pinn-sleepmsg.js (module of the add-on "Baby", since add-on 1.2.0)
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require().
//
// Push messages of the add-on "Baby" besides the sleep / feeding reminders (those live in pinn-sleep.js):
//  - "Somebody logged something": a new record in baby_entries (feeding, diaper, medicine, bath ...) or a sleep that starts / ends
//    goes to everybody of the family who switched it on - except the person who logged it. Entries that are logged late
//    (older than 3 hours, e.g. sent after being offline) stay quiet.
//  - Warning thresholds: no feeding (not while the child sleeps) or no diaper for longer than the hours set for the child.
//    Checked every 5 minutes; one message per last entry, remembered in the field "warn_sent" of the child, so a restart of
//    the server does not repeat it.
// Settings (written by the app, js/sleep.js): the thresholds in the field "modules" of the child (modules.warn = { feed, diaper }
// hours, 0 = off); who wants which message in "notify" ({ u, l, ..., warn: bool, log: bool }).
// Texts: the 20 languages of pinn.

const KIDS = "sleep_children";
const LOGS = "sleep_logs";
const ENTRIES = "baby_entries";
const HOUR = 3600000;

// Texts via pinn-pushtext.js (keys push.baby.log.* in the i18n of pinn., zh is the reference):
// every push message is translated into the language of the receiving profile when sending.
function tx(lang, k, vars) {
    let s = null;
    try { s = require(`${__hooks}/pinn-pushtext.js`).tk(lang, "push.baby.log." + k, vars || {}, false); } catch (e) { s = null; }
    if (s === null || s === undefined) {
        try { s = require(`${__hooks}/pinn-pushtext.js`).tk("zh", "push.baby.log." + k, vars || {}, false); } catch (e2) { s = null; }
    }
    if (s === null || s === undefined) s = "push.baby.log." + k;
    return s;
}
function fill(s, vars) { Object.keys(vars).forEach(k => { s = s.split("{" + k + "}").join(vars[k]); }); return s; }
function jsonOf(raw, empty) { try { const v = JSON.parse(raw || ""); return v && typeof v === "object" ? v : empty; } catch (e) { return empty; } }
function on() { try { return require(`${__hooks}/pinn-sleep.js`).addonOn(); } catch (e) { return false; } }
function dur(lang, ms) {
    const min = Math.max(1, Math.round(ms / 60000));
    const h = Math.floor(min / 60), m = min % 60;
    return h ? h + " " + tx(lang, "h") + (m ? " " + m + " " + tx(lang, "m") : "") : m + " " + tx(lang, "m");
}
function config(kid) {
    const m = jsonOf(kid.getString("modules"), {});
    const list = jsonOf(kid.getString("notify"), []);
    return { warn: m.warn && typeof m.warn === "object" ? m.warn : {}, subs: Array.isArray(list) ? list : [] };
}
// People of the same family who want this kind of message ("warn" = warnings, "log" = somebody logged something), without the author
function recipients(kid, flag, exceptUser) {
    const out = [];
    config(kid).subs.forEach(s => {
        if (!s || !s.u || !s[flag] || s.u === exceptUser) return;
        let user = null;
        try { user = $app.findRecordById("profiles", String(s.u)); } catch (e) { user = null; }
        if (!user || user.getString("family") !== kid.getString("family")) return;
        out.push({ u: String(s.u), l: String(s.l || "en") });
    });
    return out;
}
function send(people, build) {
    let sent = 0;
    people.forEach(p => {
        try { require(`${__hooks}/pinn-push.js`).notifyUser(p.u, build(p.l)); sent++; } catch (e) { console.log("[Baby] Push failed: " + e.message); }
    });
    return sent;
}
function authorName(by) {
    if (!by) return "";
    try { return $app.findRecordById("profiles", String(by)).getString("username") || ""; } catch (e) { return ""; }
}
function kidOf(rec) {
    try { return $app.findRecordById(KIDS, rec.getString("child")); } catch (e) { return null; }
}
// "Medicine: Name" - the kind of entry, plus the one detail that helps (medicine name, milestone, bottle amount, temperature)
function whatText(rec, lang) {
    const d = jsonOf(rec.getString("data"), {});
    const type = rec.getString("type");
    const base = tx(lang, type) || type;
    let more = "";
    if (type === "feed" && d.kind === "bottle" && Number(d.ml) > 0) more = Math.round(Number(d.ml)) + " ml";
    else if (type === "medicine") more = String(d.name || "").slice(0, 40);
    else if (type === "milestone") more = String(d.title || "").slice(0, 60);
    else if (type === "temp" && Number(d.c) > 0) more = d.c + " °C";
    return more ? base + ": " + more : base;
}

// A new record in baby_entries
function onEntry(rec) {
    if (!on()) return 0;
    const kid = kidOf(rec);
    if (!kid) return 0;
    const start = Date.parse(rec.getString("start"));
    if (isNaN(start) || Date.now() - start > 3 * HOUR) return 0;   // entered late (e.g. sent after being offline): no message
    const by = rec.getString("by");
    const people = recipients(kid, "log", by);
    if (!people.length) return 0;
    const who = authorName(by);
    const type = rec.getString("type");
    return send(people, (lang) => {
        const what = whatText(rec, lang);
        return { title: (ICON[type] || "👶") + " " + (kid.getString("name") || "?"), text: who ? who + ": " + what : what,
            url: "/?pinnsleep=" + kid.id, tag: "sleep-log-" + kid.id };
    });
}
// A sleep starts (started = true) or ends (started = false)
function onSleep(rec, started) {
    if (!on()) return 0;
    const kid = kidOf(rec);
    if (!kid) return 0;
    const start = Date.parse(rec.getString("start"));
    if (isNaN(start) || Date.now() - start > 12 * HOUR) return 0;
    const by = rec.getString("by");
    const people = recipients(kid, "log", by);
    if (!people.length) return 0;
    return send(people, (lang) => {
        const night = rec.getString("kind") === "night";
        const name = kid.getString("name") || "?";
        return { title: (started ? (night ? "🌙" : "😴") : "☀️") + " " + name, text: fill(started ? tx(lang, "asleep") : tx(lang, "awake"), { name: name }) + (started ? " (" + (night ? tx(lang, "night") : tx(lang, "nap")) + ")" : ""),
            url: "/?pinnsleep=" + kid.id, tag: "sleep-log-" + kid.id };
    });
}

function lastOf(kidId, type) {
    try { return $app.findRecordsByFilter(ENTRIES, "child = {:c} && type = {:t}", "-start", 1, 0, { c: kidId, t: type })[0] || null; } catch (e) { return null; }
}
function asleep(kidId) {
    try { $app.findFirstRecordByFilter(LOGS, "child = {:c} && end = ''", { c: kidId }); return true; } catch (e) { return false; }
}
// Every 5 minutes: thresholds exceeded?
function runWarnings(nowMs) {
    if (!on()) return 0;
    const now = nowMs || Date.now();
    let rows = [];
    try { rows = $app.findRecordsByFilter(KIDS, "id != ''", "", 0, 0); } catch (e) { return 0; }
    let sent = 0;
    rows.forEach(kid => {
        try {
            const cfg = config(kid);
            const marks = jsonOf(kid.getString("warn_sent"), {});
            let changed = false;
            ["feed", "diaper"].forEach(type => {
                const hours = Number(cfg.warn[type]);
                if (!(hours > 0) || hours > 48) return;
                const last = lastOf(kid.id, type);
                if (!last) return;
                if (type === "feed" && last.getString("end") === "") return;   // a breastfeeding runs right now
                const at = Date.parse(last.getString("end") || last.getString("start"));
                if (isNaN(at) || now - at < hours * HOUR || now - at > 3 * 24 * HOUR) return;   // not yet, or the log is old: stay quiet
                if (type === "feed" && asleep(kid.id)) return;                                   // no feeding warning while the child sleeps
                const stamp = last.getString("start");
                if (marks[type] === stamp) return;
                marks[type] = stamp; changed = true;
                sent += send(recipients(kid, "warn", ""), (lang) => {
                    const v = { name: kid.getString("name") || "?", t: dur(lang, now - at) };
                    return type === "feed" ? { title: fill(tx(lang, "wfT"), v), text: fill(tx(lang, "wfX"), v), url: "/?pinnsleep=" + kid.id + "&pinntab=feed", tag: "sleep-warn-feed-" + kid.id }
                        : { title: fill(tx(lang, "wdT"), v), text: fill(tx(lang, "wdX"), v), url: "/?pinnsleep=" + kid.id + "&pinntab=diaper", tag: "sleep-warn-diaper-" + kid.id };
                });
            });
            if (changed) { kid.set("warn_sent", marks); $app.save(kid); }
        } catch (err) { console.log("[Baby] Warning check failed: " + err.message); }
    });
    return sent;
}

module.exports = { onEntry, onSleep, runWarnings, whatText, dur };
