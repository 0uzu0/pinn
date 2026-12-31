// pb_hooks/pinn-time.js
// Central clock per profile (since 1.150.0). All reminders and schedules that depend on the time of day
// must use this module instead of a fixed time zone: the times follow the region of the person
// (and so the summer / winter time rules of that region).
//
// How it works: the PocketBase JavaScript engine has no time zone database. So the app sends the time zone
// of the device (e.g. "America/New_York") together with a small table of its UTC offsets for the next years:
//   zone: "America/New_York", transitions: [[utc seconds, offset minutes], ...], until: utc seconds (end of the table)
// (first row = offset from then on, then one row per change between summer and winter time).
// The table is stored per profile in pb_data/pinn_time.json:  { profiles: { <profile id>: { zone, transitions, until, set } } }
// (until 2.0.0 pinn_zeit.json with { benutzer: { <id>: { zone, wechsel, bis, gesetzt } } } - taken over once, pinn-datafiles.js)
// Past the end of the table the same date one year earlier is used (the app renews the table quietly).
//
// Which clock applies:
//   1. clockOfUser(profileId, familyId)  - the table of that profile; without one the table of a family admin,
//      then of any other profile of the family; without any table the default zone of the server (see below).
//   2. clockOfFamily(familyId)           - for messages that belong to the whole family (birthdays, pets ...).
//   3. berlinClock()                     - fallback only (the default zone of the server).
//
// Default zone of the server: Asia/Shanghai (China Standard Time, UTC+8) in this fork. Another country
// can override it with PINN_ZONE (e.g. "Europe/Berlin") or TZ. Without a table of a profile
// (e.g. a profile that never opened the app on a phone) reminders then follow the time zone of the server
// and not UTC. The zone name is only used for the display; the offset comes from the small table below,
// because the JavaScript engine of PocketBase has no time zone database.
//
// A clock object: { zone, offsetMs(utcMs), wall(utcMs?) -> { y, m (0-11), d, wd (0 = Sunday), min, iso },
//                   toUtc(y, m, d, minutes) -> utcMs }
//
// Usage in a new feature: const Z = require(`${__hooks}/pinn-time.js`); const w = Z.clockOfUser(u.id, familyId).wall();

// English message for the app, translated there (since 2.0.0, pinn-messages.js)
function srvMsg(key, vals) { return require(`${__hooks}/pinn-messages.js`).msg(key, vals); }
const FILE = "/pb_data/pinn_time.json";
const FILE_FORMER = "/pb_data/pinn_zeit.json";
const ZONE_RE = /^[A-Za-z][A-Za-z0-9_+\-]*(\/[A-Za-z0-9_+\-]+){0,3}$/;
const YEAR_S = 31556952;       // average year in seconds (365.2425 days)
const MAX_ENTRIES = 2000;
const cache = { at: 0, data: null };
const famCache = {};           // family id -> { at, table }; the lookup runs often (every cron run), so it is kept for a minute
const FAM_TTL_MS = 60000;

// Known zones: offset in minutes (standard time), the extra minutes in the summer time and the rule of the change
//   "none" = no daylight saving time, "eu" = last Sunday of March/October (01:00 UTC),
//   "us"  = 2nd Sunday of March (07:00 UTC) / 1st Sunday of November (06:00 UTC)
const ZONES = {
    "UTC": { off: 0, dst: 0, rule: "none" },
    "Europe/Berlin": { off: 60, dst: 60, rule: "eu" },
    "Europe/Vienna": { off: 60, dst: 60, rule: "eu" },
    "Europe/Zurich": { off: 60, dst: 60, rule: "eu" },
    "Europe/Paris": { off: 60, dst: 60, rule: "eu" },
    "Europe/Madrid": { off: 60, dst: 60, rule: "eu" },
    "Europe/Rome": { off: 60, dst: 60, rule: "eu" },
    "Europe/Amsterdam": { off: 60, dst: 60, rule: "eu" },
    "Europe/Brussels": { off: 60, dst: 60, rule: "eu" },
    "Europe/Prague": { off: 60, dst: 60, rule: "eu" },
    "Europe/Warsaw": { off: 60, dst: 60, rule: "eu" },
    "Europe/Stockholm": { off: 60, dst: 60, rule: "eu" },
    "Europe/Oslo": { off: 60, dst: 60, rule: "eu" },
    "Europe/Helsinki": { off: 120, dst: 60, rule: "eu" },
    "Europe/Athens": { off: 120, dst: 60, rule: "eu" },
    "Europe/Bucharest": { off: 120, dst: 60, rule: "eu" },
    "Europe/London": { off: 0, dst: 60, rule: "eu" },
    "Europe/Lisbon": { off: 0, dst: 60, rule: "eu" },
    "Europe/Moscow": { off: 180, dst: 0, rule: "none" },
    "Asia/Shanghai": { off: 480, dst: 0, rule: "none" },
    // China Standard Time aliases reported by some browsers, operating systems and TZ settings (all UTC+8, no DST)
    "Asia/Chongqing": { off: 480, dst: 0, rule: "none" },
    "Asia/Harbin": { off: 480, dst: 0, rule: "none" },
    "Asia/Urumqi": { off: 480, dst: 0, rule: "none" },
    "Asia/Kashgar": { off: 480, dst: 0, rule: "none" },
    "Asia/Beijing": { off: 480, dst: 0, rule: "none" },
    "Asia/Hong_Kong": { off: 480, dst: 0, rule: "none" },
    "Asia/Macau": { off: 480, dst: 0, rule: "none" },
    "Asia/Taipei": { off: 480, dst: 0, rule: "none" },
    "Asia/Singapore": { off: 480, dst: 0, rule: "none" },
    "Asia/Kuala_Lumpur": { off: 480, dst: 0, rule: "none" },
    "Asia/Tokyo": { off: 540, dst: 0, rule: "none" },
    "Asia/Seoul": { off: 540, dst: 0, rule: "none" },
    "Asia/Kolkata": { off: 330, dst: 0, rule: "none" },
    "Asia/Dubai": { off: 240, dst: 0, rule: "none" },
    "Australia/Perth": { off: 480, dst: 0, rule: "none" },
    "Australia/Brisbane": { off: 600, dst: 0, rule: "none" },
    "America/New_York": { off: -300, dst: 60, rule: "us" },
    "America/Chicago": { off: -360, dst: 60, rule: "us" },
    "America/Denver": { off: -420, dst: 60, rule: "us" },
    "America/Los_Angeles": { off: -480, dst: 60, rule: "us" },
    "America/Sao_Paulo": { off: -180, dst: 0, rule: "none" },
};
const DEFAULT_ZONE = "Asia/Shanghai";
const zoneCache = { at: 0, name: "" };

// The zone of the server: PINN_ZONE (e.g. "Asia/Shanghai"), then TZ (only if it names a known zone and is not
// the "UTC" of a container), then Asia/Shanghai.
function defaultZone() {
    const now = Date.now();
    if (zoneCache.at && now - zoneCache.at < 60000) return zoneCache.name;
    let name = "";
    try { name = String($os.getenv("PINN_ZONE") || "").trim(); } catch (e) { name = ""; }
    if (!name) {
        try { name = String($os.getenv("TZ") || "").trim(); } catch (e) { name = ""; }
        if (name === "UTC") name = "";   // the container runs in UTC - that is not the country of the server
    }
    if (!ZONES[name]) name = DEFAULT_ZONE;
    zoneCache.name = name;
    zoneCache.at = now;
    return name;
}

// 2nd Sunday of a month (UTC)
function secondSundayUtc(year, month) {
    const first = new Date(Date.UTC(year, month, 1));
    const day = 1 + ((7 - first.getUTCDay()) % 7) + 7;
    return Date.UTC(year, month, day, 1, 0, 0);
}
// 1st Sunday of a month (UTC)
function firstSundayUtc(year, month) {
    const first = new Date(Date.UTC(year, month, 1));
    const day = 1 + ((7 - first.getUTCDay()) % 7);
    return Date.UTC(year, month, day, 1, 0, 0);
}
// Offset of a known zone at this moment (ms)
function zoneOffsetMs(zone, utcMs) {
    const z = ZONES[String(zone || "")];
    if (!z) return 0;
    let off = z.off;
    if (z.dst) {
        const y = new Date(utcMs).getUTCFullYear();
        let start = 0, end = 0;
        if (z.rule === "us") {
            start = secondSundayUtc(y, 2) + 6 * 3600000;    // 07:00 UTC
            end = firstSundayUtc(y, 10) + 5 * 3600000;      // 06:00 UTC
        } else {
            start = lastSundayUtc(y, 2);                    // 01:00 UTC
            end = lastSundayUtc(y, 9);                     // 01:00 UTC
        }
        if (utcMs >= start && utcMs < end) off = z.off + z.dst;
    }
    return off * 60000;
}

function pad2(n) { return (n < 10 ? "0" : "") + n; }

// ---------------------------------------------------------------------------------------------
// Last Sunday at 01:00 UTC of a month (used by the European daylight-saving rule in zoneOffsetMs)
// ---------------------------------------------------------------------------------------------
function lastSundayUtc(year, month) {
    const last = new Date(Date.UTC(year, month + 1, 0));
    return Date.UTC(year, month, last.getUTCDate() - last.getUTCDay(), 1, 0, 0);
}

// ---------------------------------------------------------------------------------------------
// Table check and clock
// ---------------------------------------------------------------------------------------------
// Strict check of a table from the app; anything odd -> null
function cleanTable(r) {
    if (!r || typeof r !== "object") return null;
    const zone = String(r.zone || "");
    const t = r.transitions || r.wechsel;   // former key from an app older than 2.0.0
    if (!ZONE_RE.test(zone) || zone.length > 64 || !Array.isArray(t) || !t.length || t.length > 60) return null;
    const out = [];
    for (let i = 0; i < t.length; i++) {
        const row = t[i];
        if (!Array.isArray(row) || row.length !== 2) return null;
        const sec = Math.floor(Number(row[0])), min = Math.round(Number(row[1]));
        if (!isFinite(sec) || !isFinite(min) || Math.abs(min) > 18 * 60) return null;
        if (out.length && sec <= out[out.length - 1][0]) return null;
        out.push([sec, min]);
    }
    let until = Math.floor(Number(r.until !== undefined ? r.until : r.bis) || 0);
    if (until < out[out.length - 1][0]) until = out[out.length - 1][0];
    return { zone, transitions: out, until: until };
}

// Clock of a table (null table -> the default zone of the server)
function makeClock(table) {
    const t = table && table.transitions;
    const has = Array.isArray(t) && t.length > 0;
    const until = has ? Math.max(Number(table.until) || 0, t[t.length - 1][0]) : 0;
    const defZone = has ? table.zone : defaultZone();
    function offsetMs(utcMs) {
        if (!has) return zoneOffsetMs(defZone, utcMs);
        let s = Math.floor(utcMs / 1000);
        if (s > until) s -= Math.ceil((s - until) / YEAR_S) * YEAR_S;
        let off = t[0][1];
        for (let i = 0; i < t.length && t[i][0] <= s; i++) off = t[i][1];
        return off * 60000;
    }
    function wall(utcMs) {
        const ms = utcMs === undefined ? Date.now() : Number(utcMs);
        const w = new Date(ms + offsetMs(ms));
        const y = w.getUTCFullYear(), m = w.getUTCMonth(), d = w.getUTCDate();
        return { y, m, d, wd: w.getUTCDay(), min: w.getUTCHours() * 60 + w.getUTCMinutes(), iso: y + "-" + pad2(m + 1) + "-" + pad2(d) };
    }
    // Wall clock of this zone -> moment (ms since 1970)
    function toUtc(y, m, d, minutes) {
        const local = Date.UTC(y, m, d, 0, minutes, 0, 0);
        return local - offsetMs(local - offsetMs(local));
    }
    return { zone: defZone, offsetMs, wall, toUtc, until: has ? until : 0, standard: !has };
}

// Fallback clock of the server (without a table of a profile): the zone of the server (PINN_ZONE / TZ / Asia/Shanghai)
// Historical name kept for add-on compatibility: returns the default server clock (Asia/Shanghai by default here).
function berlinClock() { return makeClock(null); }

// ---------------------------------------------------------------------------------------------
// Storage
// ---------------------------------------------------------------------------------------------
function readAll() {
    const now = Date.now();
    if (cache.data && now - cache.at < 30000) return cache.data;
    let o = null;
    try { o = require(`${__hooks}/pinn-datafiles.js`).readJson(FILE, FILE_FORMER); } catch (e) { o = null; }
    if (!o || typeof o !== "object" || !o.profiles || typeof o.profiles !== "object") o = { profiles: {} };
    cache.data = o;
    cache.at = now;
    return o;
}
function writeAll(o) {
    try {
        const tmp = FILE + ".new";
        $os.writeFile(tmp, JSON.stringify(o), 0o644);
        $os.rename(tmp, FILE);
        try { require(`${__hooks}/pinn-datafiles.js`).written(FILE, FILE_FORMER); } catch (e) { /* removed on the next start */ }
        cache.data = o;
        cache.at = Date.now();
        return true;
    } catch (e) {
        console.log("[Zeit] " + FILE + " not writable: " + e.message);
        return false;
    }
}

function tableOf(userId) {
    const row = readAll().profiles[String(userId || "")];
    return row ? cleanTable(row) : null;
}

// Table of a family admin, then of any other profile of the family (for family-wide messages)
function familyTable(familyId) {
    const fam = String(familyId || "");
    if (!fam) return null;
    const hit = famCache[fam];
    if (hit && Date.now() - hit.at < FAM_TTL_MS) return hit.table;
    const table = familyTableLookup(fam);
    famCache[fam] = { at: Date.now(), table };
    return table;
}
function familyTableLookup(fam) {
    let users = [];
    try { users = $app.findRecordsByFilter("profiles", "family = {:f}", "", 0, 0, { f: fam }); } catch (e) { users = []; }
    users.sort((a, b) => (a.getString("role") === "admin" ? 0 : 1) - (b.getString("role") === "admin" ? 0 : 1));
    for (let i = 0; i < users.length; i++) {
        if (users[i].getString("role") === "guest") continue;
        const t = tableOf(users[i].id);
        if (t) return t;
    }
    return null;
}

function clockOfUser(userId, familyId) {
    const own = tableOf(userId);
    if (own) return makeClock(own);
    return makeClock(familyTable(familyId));
}
function clockOfFamily(familyId) {
    return makeClock(familyTable(familyId));
}

// Wall clock in the shape the reminder modules use: { y, m (1-12), d, wd (0 = Sunday), hour, min, minutes (of the day), iso }
// clock = result of clockOfUser / clockOfFamily (without one: default server zone, Asia/Shanghai in this fork)
function wallOf(clock, utcMs) {
    const w = (clock || makeClock(null)).wall(utcMs);
    return { y: w.y, m: w.m + 1, d: w.d, wd: w.wd, hour: Math.floor(w.min / 60), min: w.min % 60, minutes: w.min, iso: w.iso };
}

// View for the app: { zone, until, isDefault }
function view(userId) {
    const t = tableOf(userId);
    return t ? { zone: t.zone, until: t.until, isDefault: false } : { zone: defaultZone(), until: 0, isDefault: true };
}

// Save the table of one profile (data: { zone, transitions, until }, former keys wechsel/bis of an older app as well); throws on an invalid table
function setForUser(userId, data) {
    const id = String(userId || "");
    if (!/^[A-Za-z0-9_-]{1,40}$/.test(id)) throw new Error(srvMsg("srv.unknownPerson"));
    const t = cleanTable(data);
    if (!t) throw new Error(srvMsg("srv.unknownTimeZone"));
    const all = readAll();
    const old = all.profiles[id];
    const next = { profiles: Object.assign({}, all.profiles) };
    next.profiles[id] = { zone: t.zone, transitions: t.transitions, until: t.until, set: Date.now() };
    const ids = Object.keys(next.profiles);
    if (ids.length > MAX_ENTRIES) {
        // keep the newest entries
        ids.sort((a, b) => (next.profiles[b].set || 0) - (next.profiles[a].set || 0));
        const keep = {};
        ids.slice(0, MAX_ENTRIES).forEach(k => { keep[k] = next.profiles[k]; });
        next.profiles = keep;
    }
    if (old && old.zone === t.zone && JSON.stringify(old.transitions) === JSON.stringify(t.transitions) && Number(old.until) === t.until) {
        return view(id);   // nothing changed
    }
    if (!writeAll(next)) throw new Error(srvMsg("srv.timeZoneNotSaved"));
    Object.keys(famCache).forEach(k => { delete famCache[k]; });
    return view(id);
}

module.exports = { FILE, cleanTable, makeClock, berlinClock, defaultZone, zoneOffsetMs, clockOfUser, clockOfFamily, wallOf, view, setForUser };
