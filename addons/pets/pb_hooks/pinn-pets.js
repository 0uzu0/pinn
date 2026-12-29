// pb_hooks/pinn-pets.js
// Not a *.pb.js -> NOT loaded automatically as a hook, only included via require().
// Part of the add-on "pets" (Pets, since pinn. 1.173.0; until add-on 2.0.0 "haustiere" with pinn-haustiere.js).
//
// Reminders for the pets of the family (family data → pets):
//   pets: [{ id, name, emoji, birth, gone, push, owners: [member IDs], feeder: { on, every, last, entity, below },
//            care: [{ id, type, title, last, every (days, 0 = once), next }] }]
//   A care item is due on the date "next" – or, if it is missing, "last" + "every" days.
//
// Gentle like the other reminders: the schedule reads the (large) family data at most once
// a day per family – and again only if it changed since. Markers in
// pb_data/pinn_pets.json, entries older than two days are dropped. No message after 21:00.
// Time: since 1.150.3 the day and the hour follow the time zone of the receiving profile (pinn-time.js).

const STATUS_FILE = "/pb_data/pinn_pets.json";
const STATUS_FORMER = "/pb_data/pinn_haustiere.json";   // until 2.0.0: { familien, gesendet }
const SEND_UNTIL_HOUR = 21;
const DEFAULT_TIME = "07:00";
const DAY_MS = 24 * 60 * 60 * 1000;

module.exports = { runCron, runFeederCron, duesFromData };

// ---------------------------------------------------------------------------------------------
// Time of day (clock of the receiving profile, pinn-time.js)
// ---------------------------------------------------------------------------------------------
function wallNow(clock) { return require(`${__hooks}/pinn-time.js`).wallOf(clock); }
function toMin(hhmm) {
    const m = /^(\d{1,2}):(\d{2})$/.exec(String(hhmm || ""));
    return m ? Number(m[1]) * 60 + Number(m[2]) : null;
}
function isIso(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")); }
function utcOf(iso) { const p = iso.split("-").map(Number); return Date.UTC(p[0], p[1] - 1, p[2]); }
function addDays(iso, n) { return new Date(utcOf(iso) + n * DAY_MS).toISOString().slice(0, 10); }
function diffDays(a, b) { return Math.round((utcOf(b) - utcOf(a)) / DAY_MS); }
function isLeap(y) { return (y % 4 === 0 && y % 100 !== 0) || y % 400 === 0; }

// ---------------------------------------------------------------------------------------------
// Markers in pb_data
// ---------------------------------------------------------------------------------------------
function readFile(path) {
    try { return JSON.parse(require(`${__hooks}/calendar-sync.js`).bytesToText($os.readFile(path))); } catch (e) { return null; }
}
// A state file until 2.0.0 is taken over once (what was sent today is not sent again) and then removed
function dropFormer(path) { try { $os.remove(path); } catch (e) { /* not there */ } }
function readStatus() {
    let o = readFile(STATUS_FILE);
    if (!o || typeof o !== "object") {
        const f = readFile(STATUS_FORMER);
        o = { families: {}, sent: (f && f.gesendet) || {} };
        if (f) o.former = true;
    }
    if (!o.families || typeof o.families !== "object") o.families = {};
    if (!o.sent || typeof o.sent !== "object") o.sent = {};
    // entries older than two days are dropped (keys contain the local date)
    const limit = Date.now() - 2 * 86400000;
    Object.keys(o.sent).forEach(k => { if (!(Number(o.sent[k]) > limit)) delete o.sent[k]; });
    Object.keys(o.families).forEach(k => { if (!(Number(o.families[k] && o.families[k].at) > limit)) delete o.families[k]; });
    return o;
}
function writeStatus(s) {
    const former = s.former; delete s.former;
    try { $os.writeFile(STATUS_FILE, JSON.stringify(s), 420); if (former) dropFormer(STATUS_FORMER); }
    catch (e) { console.log("[Pets] " + STATUS_FILE + " not writable: " + e.message); }
}

// ---------------------------------------------------------------------------------------------
// What is due today? [{ pet, name, emoji, owners, kind: 'care'|'birthday'|'feeder', title, days, age }]
// ---------------------------------------------------------------------------------------------
function nextDue(c) {
    if (!c) return "";
    if (isIso(c.next)) return c.next;
    const every = Number(c.every) || 0;
    if (isIso(c.last) && every > 0) return addDays(c.last, every);
    return "";
}
function duesFromData(data, w) {
    const pets = Array.isArray(data && data.pets) ? data.pets : [];
    const out = [];
    pets.forEach(p => {
        if (!p || !p.id || p.gone || p.push === false) return;
        const base = { pet: String(p.id), name: String(p.name || ""), emoji: String(p.emoji || "🐾"), owners: Array.isArray(p.owners) ? p.owners.map(String) : [] };
        (Array.isArray(p.care) ? p.care : []).forEach(c => {
            const due = nextDue(c);
            if (!due) return;
            const days = diffDays(w.iso, due);
            // 3 days before, on the day itself, then once a week
            if (days === 3 || days === 0 || (days < 0 && (-days) % 7 === 0 && days >= -84)) {
                out.push(Object.assign({}, base, { kind: "care", type: String(c.type || ""), title: String(c.title || ""), days: days }));
            }
        });
        // Pet feeder (1.62): refill every x days - on the due day and then daily for up to two weeks
        const fd = p.feeder;
        if (fd && fd.on && Number(fd.every) > 0 && isIso(fd.last)) {
            const days = diffDays(w.iso, addDays(fd.last, Number(fd.every)));
            if (days <= 0 && days >= -14) out.push(Object.assign({}, base, { kind: "feeder", days: days }));
        }
        const mm = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(p.birth || ""));
        if (mm) {
            let bm = Number(mm[2]), bd = Number(mm[3]);
            if (bm === 2 && bd === 29 && !isLeap(w.y)) bd = 28;
            if (bm === w.m && bd === w.d) {
                const age = w.y - Number(mm[1]);
                out.push(Object.assign({}, base, { kind: "birthday", age: age > 0 && age < 60 ? age : null }));
            }
        }
    });
    return out;
}
function duesToday(familyId, status, w) {
    const lib = require(`${__hooks}/pinn-users.js`);
    const stamp = lib.familyDataStamp(familyId);
    const ck = familyId + "|" + w.iso;   // the list depends on the local date
    const c = status.families[ck];
    if (c && c.stamp === stamp && Array.isArray(c.list)) return c;
    let data = {};
    try { data = lib.loadFamilyDataFor(familyId) || {}; } catch (e) { data = {}; }
    const members = Array.isArray(data.members) ? data.members : [];
    const children = members.filter(m => m && m.childLock).map(m => String(m.id));
    const out = { stamp: stamp, list: duesFromData(data, w), children: children, at: Date.now() };
    status.families[ck] = out;
    status.dirty = true;
    return out;
}

// ---------------------------------------------------------------------------------------------
// Texts (language of the profile)
// ---------------------------------------------------------------------------------------------
// (the rule of pinn.: language of the personal design, without one German)
const LANGS = ["en", "zh"];
function langOf(u) {
    const l = require(`${__hooks}/pinn-pushtext.js`).langOfUser(u);
    return LANGS.indexOf(l) >= 0 ? l : "en";
}
// English source texts with the keys push.pet.* of pinn. (pinn-pushtext.js): pinn. builds every
// push message in English and translates it into the language of the receiving profile when sending.
function tx(lang, k, vars) {
    let s = null;
    try { s = require(`${__hooks}/pinn-pushtext.js`).tk(lang, "push.pet." + k, vars || {}, false); } catch (e) { s = null; }
    if (s === null || s === undefined) {
        try { s = require(`${__hooks}/pinn-pushtext.js`).tk("zh", "push.pet." + k, vars || {}, false); } catch (e2) { s = null; }
    }
    if (s === null || s === undefined) s = "push.pet." + k;
    if (vars) s = String(s).replace(/\{(\w+)\}/g, (m, n) => (vars[n] != null ? String(vars[n]) : ""));
    return s;
}
const CARE_ICON = { vaccination: "💉", deworming: "🪱", parasites: "🛡️", vet: "🩺", medication: "💊", teeth: "🦷", claws: "✂️", grooming: "🛁", cleaning: "🧽", other: "📌" };
function message(lang, list) {
    if (list.length === 1) {
        const x = list[0];
        if (x.kind === "birthday") return { title: "🎂 " + tx(lang, "birthday", { name: x.name }), text: x.age ? tx(lang, "birthdayAge", { name: x.name, n: x.age }) : tx(lang, "birthdayText") };
        if (x.kind === "feeder") return { title: "🍽️ " + x.name + ": " + tx(lang, "feeder"), text: x.days === 0 ? tx(lang, "refillToday") : tx(lang, "refillLate", { n: -x.days }) };
        const when = x.days === 0 ? tx(lang, "today") : x.days > 0 ? tx(lang, "in3") : tx(lang, "overdue", { n: -x.days });
        return { title: (CARE_ICON[x.type] || "🐾") + " " + x.name + ": " + x.title, text: when };
    }
    const parts = list.map(x => {
        if (x.kind === "birthday") return "🎂 " + x.name;
        if (x.kind === "feeder") return "🍽️ " + x.name + ": " + tx(lang, "feeder");
        const when = x.days === 0 ? tx(lang, "shortToday") : x.days > 0 ? tx(lang, "shortIn3") : tx(lang, "shortOverdue");
        return x.name + ": " + x.title + " (" + when + ")";
    });
    return { title: tx(lang, "more"), text: parts.join(" · ") };
}

// ---------------------------------------------------------------------------------------------
// Sending
// ---------------------------------------------------------------------------------------------
function allUsers() {
    try { return $app.findRecordsByFilter("profiles", "family != ''", "", 0, 0); } catch (e) { return []; }
}
function sendTime(push, u) {
    let st = null;
    try { st = push.readSettings(u); } catch (e) { st = null; }
    const t = toMin(st && st.summaryTime);
    return t == null ? toMin(DEFAULT_TIME) : t;
}

function runCron() {
    const Z = require(`${__hooks}/pinn-time.js`);
    const status = readStatus();
    const users = allUsers().filter(u => {
        const r = u.getString("role");
        return r !== "main_admin" && r !== "guest";
    });
    let push = null;
    let sent = 0;
    users.forEach(u => {
        const familyId = u.getString("family");
        if (!familyId) return;
        // wall clock of the receiving profile (its own time zone)
        const w = wallNow(Z.clockOfUser(u.id, familyId));
        if (w.hour >= SEND_UNTIL_HOUR) return;
        const nowMin = w.hour * 60 + w.min;
        if (nowMin < 4 * 60) return;
        const key = w.iso + "|" + u.id;
        if (status.sent[key]) return;
        const info = duesToday(familyId, status, w);
        if (!info.list.length) return;
        const me = u.getString("member");
        const mine = info.list.filter(x => {
            if (x.owners.length) return x.owners.indexOf(me) >= 0;
            return info.children.indexOf(me) < 0; // without caregivers: no children with parental controls
        });
        if (!mine.length) return;
        if (!push) push = require(`${__hooks}/pinn-push.js`);
        if (nowMin < sendTime(push, u)) return;
        status.sent[key] = Date.now();
        status.dirty = true;
        const msg = message(langOf(u), mine);
        try {
            sent += push.notifyUser(u.id, {
                title: msg.title, text: msg.text,
                url: "/?pet=" + encodeURIComponent(mine[0].pet),
                tag: "pets-" + w.iso, urgency: "normal",
            }) || 0;
        } catch (e) {
            console.log("[Pets] Push: " + e.message);
        }
    });
    if (status.dirty) { delete status.dirty; writeStatus(status); }
    if (sent) console.log("[Pets] " + sent + " reminder(s) sent.");
    return { sent: sent };
}

// ---------------------------------------------------------------------------------------------
// Pet feeder with a fill level sensor in Home Assistant (1.62)
// Every 10 minutes (only families with Home Assistant and a feeder sensor): if the level is low,
// one push to the people caring for the pet - again only after it was refilled (level back up).
// Not at night: a low level found after 21:30 is reported at 07:00. Markers in pb_data/pinn_pet_feeder.json.
// ---------------------------------------------------------------------------------------------
const FEEDER_FILE = "/pb_data/pinn_pet_feeder.json";
const FEEDER_FORMER = "/pb_data/pinn_futter.json";   // until 2.0.0: { familien, leer: { <pet>: { seit, gesendet } } }
function readFeederStatus() {
    let o = readFile(FEEDER_FILE);
    if (!o || typeof o !== "object") {
        const f = readFile(FEEDER_FORMER), empty = (f && f.leer) || {};
        o = { families: {}, empty: {} };
        Object.keys(empty).forEach(k => { const x = empty[k] || {}; o.empty[k] = { since: Number(x.seit) || 0, sent: Number(x.gesendet) || 0 }; });
        if (f) o.former = true;
    }
    if (!o.families || typeof o.families !== "object") o.families = {};
    if (!o.empty || typeof o.empty !== "object") o.empty = {};
    return o;
}
function feederLow(st, below) {
    const v = String(st.state || "").trim();
    if (!v || v === "unknown" || v === "unavailable") return false;
    if (/^binary_sensor\./.test(st.entity)) return v === "on";
    if (/^-?\d+([.,]\d+)?$/.test(v)) return parseFloat(v.replace(",", ".")) <= (Number(below) > 0 ? Number(below) : 20);
    return /(low|empty|insufficient|lack|shortage|faible|bajo|vuoto|poco)/i.test(v);
}
function feedersOf(familyId, status) {
    const lib = require(`${__hooks}/pinn-users.js`);
    const stamp = lib.familyDataStamp(familyId);
    const c = status.families[familyId];
    if (c && c.stamp === stamp && Array.isArray(c.list)) return c;
    let data = {};
    try { data = lib.loadFamilyDataFor(familyId) || {}; } catch (e) { data = {}; }
    const members = Array.isArray(data.members) ? data.members : [];
    const list = (Array.isArray(data.pets) ? data.pets : []).filter(p => p && p.id && !p.gone && p.feeder && p.feeder.on && p.feeder.entity).map(p => ({
        pet: String(p.id), name: String(p.name || ""), owners: Array.isArray(p.owners) ? p.owners.map(String) : [],
        entity: String(p.feeder.entity), below: Number(p.feeder.below) || 0,
    }));
    const out = { stamp: stamp, list: list, children: members.filter(m => m && m.childLock).map(m => String(m.id)) };
    status.families[familyId] = out;
    status.dirty = true;
    return out;
}
function runFeederCron() {
    let recs = [];
    try { recs = $app.findRecordsByFilter("smarthome_credentials", "ha != ''", "", 0, 0); } catch (e) { return { skipped: "no Home Assistant" }; }
    if (!recs.length) return { skipped: "no Home Assistant" };
    const Z = require(`${__hooks}/pinn-time.js`);
    const status = readFeederStatus();
    const smart = require(`${__hooks}/pinn-smarthome.js`);
    let push = null, sent = 0;
    const seen = {};
    recs.forEach(rec => {
        const familyId = rec.getString("family");
        // "daytime" follows the clock of the family (admin's time zone, see pinn-time.js)
        const wf = wallNow(Z.clockOfFamily(familyId));
        const nowMin = wf.hour * 60 + wf.min;
        const daytime = nowMin >= 7 * 60 && nowMin <= 21 * 60 + 30;
        const info = feedersOf(familyId, status);
        info.list.forEach(f => {
            seen[f.pet] = true;
            let st = null;
            try { st = smart.haStateOf(familyId, f.entity); } catch (e) { return; }
            if (!feederLow(st, f.below)) {
                if (status.empty[f.pet]) { delete status.empty[f.pet]; status.dirty = true; }
                return;
            }
            const mark = status.empty[f.pet] || (status.empty[f.pet] = { since: Date.now(), sent: 0 });
            status.dirty = true;
            if (mark.sent || !daytime) return;
            mark.sent = Date.now();
            let users = [];
            try { users = $app.findRecordsByFilter("profiles", "family = {:f}", "", 0, 0, { f: familyId }); } catch (e) { users = []; }
            if (!push) push = require(`${__hooks}/pinn-push.js`);
            users.forEach(u => {
                const r = u.getString("role");
                if (r === "main_admin" || r === "guest") return;
                const me = u.getString("member");
                if (f.owners.length ? f.owners.indexOf(me) < 0 : info.children.indexOf(me) >= 0) return;
                const lang = langOf(u);
                const v = st.state && /^-?\d/.test(st.state) ? st.state + (st.unit ? " " + st.unit : "") : "";
                try {
                    sent += push.notifyUser(u.id, {
                        title: "🍽️ " + f.name + ": " + tx(lang, "empty"), text: v ? tx(lang, "emptyText", { v: v }) : tx(lang, "emptyText0"),
                        url: "/?pet=" + encodeURIComponent(f.pet), tag: "feeder-" + f.pet, urgency: "high",
                    }) || 0;
                } catch (e) { console.log("[Pets] Push: " + e.message); }
            });
        });
    });
    Object.keys(status.empty).forEach(k => { if (!seen[k]) { delete status.empty[k]; status.dirty = true; } });
    if (status.dirty) {
        delete status.dirty;
        const former = status.former; delete status.former;
        try { $os.writeFile(FEEDER_FILE, JSON.stringify(status), 420); if (former) dropFormer(FEEDER_FORMER); } catch (e) { console.log("[Pets] " + FEEDER_FILE + " not writable: " + e.message); }
    }
    return { sent: sent };
}
