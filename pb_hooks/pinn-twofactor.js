// pb_hooks/pinn-twofactor.js
// Not a *.pb.js file -> not loaded as a hook automatically, only pulled in via require().
//
// Two-factor sign-in (adopted from upstream v2.10.0, voluntary, every profile switches it on for itself): after the
// right password pinn. asks for a 6-digit code of an authenticator app (TOTP, RFC 6238: SHA-1, 30 seconds, 6 digits).
// Routes: twofactor.pb.js, the sign-in itself is in users.pb.js (/api/pinn/login).
//  - Stored in the hidden field "two_factor" of the profile as JSON:
//      secret   the shared secret, encrypted like the calendar passwords (pinn-apple.js)
//      codes    SHA-256 of the backup codes that are left (each works once)
//      devices  [{ h, until }] devices that are not asked again: SHA-256 of the cookie "pinn_trusted" and the end (ms)
//      step     last 30-second step that was used - the same code never works twice
//      since    time it was switched on (ms)
//  - The cookie "pinn_trusted" is HttpOnly and random. It alone is worth nothing, the password is still needed.
//  - Changing the password, signing out another device or all devices: every other device is asked again.
//  - Family dashboard: not asked there - the device itself was set up by an admin and has its own key and PINs.
//  - Lost phone: a backup code, or an admin switches it off in the profile. Main admin: an empty file pb_data/pinn_2fa_reset.
//  - Not part of the data export (the secret can only be read with the key of this server).

const TOTP = require(`${__hooks}/pinn-totp.js`);
const USERS = "profiles";
const FIELD = "two_factor";
const COOKIE = "pinn_trusted";
const TRUST_DAYS = 180;
const MAX_DEVICES = 20;
const BACKUP_CODES = 8;
const SETUP_MS = 15 * 60 * 1000;
const SETUP_PREFIX = "pinnTwoFactorSetup:";
const RESET_FILE = "/pb_data/pinn_2fa_reset";

function srvMsg(key, vals) { return require(`${__hooks}/pinn-messages.js`).msg(key, vals); }

// ---------------------------------------------------------------------------------------------
// Stored state
// ---------------------------------------------------------------------------------------------
function ensureField() { return require(`${__hooks}/pinn-users.js`).addField(USERS, { name: FIELD, type: "text", max: 20000, hidden: true }); }
function read(rec) {
    let raw = "";
    try { raw = rec.getString(FIELD); } catch (e) { raw = ""; }
    if (!raw) return null;
    const s = JSON.parse(raw);   // damaged content throws: better no sign-in than one without the second step
    return { secret: String(s.secret || ""), codes: s.codes || [], devices: s.devices || [], step: Number(s.step) || 0, since: Number(s.since) || 0 };
}
function write(rec, state) {
    rec.set(FIELD, state ? JSON.stringify(state) : "");
    $app.save(rec);
}
function isOn(rec) { try { return !!(rec && rec.getString(FIELD)); } catch (e) { return false; } }
function hashCode(rec, code) { return String($security.sha256("pinn-backup:" + rec.id + ":" + code)); }
function hashDevice(token) { return String($security.sha256("pinn-trusted:" + token)); }

function secretOf(state) {
    const d = require(`${__hooks}/pinn-apple.js`).decrypt(state.secret);
    return d ? d.text : "";
}
// Checks a code of the app or a backup code and uses it up (state is changed, the caller saves it). -> true/false
function useCode(rec, state, given) {
    const code = TOTP.cleanCode(given);
    if (!code) return false;
    const secret = secretOf(state);
    const step = secret ? TOTP.matchStep(secret, code, Date.now(), state.step) : 0;
    if (step) { state.step = step; return true; }
    const at = code.length === 8 ? state.codes.indexOf(hashCode(rec, code)) : -1;
    if (at < 0) return false;
    state.codes.splice(at, 1);
    return true;
}
function newBackupCodes(rec, state) {
    const list = [];
    for (let i = 0; i < BACKUP_CODES; i++) list.push($security.randomStringWithAlphabet(8, TOTP.CODE_CHARS));
    state.codes = list.map(c => hashCode(rec, c));
    return list.map(c => c.slice(0, 4) + "-" + c.slice(4));
}

// ---------------------------------------------------------------------------------------------
// Devices that are not asked again
// ---------------------------------------------------------------------------------------------
function trustedToken(e) {
    const t = require(`${__hooks}/pinn-sessions.js`).cookieValue(e, COOKIE);
    return /^[A-Za-z0-9]{40}$/.test(t) ? t : "";
}
function setTrustedCookie(e, token) {
    const parts = [COOKIE + "=" + token, "Path=/", "Max-Age=" + TRUST_DAYS * 86400, "HttpOnly", "SameSite=Lax"];
    if (require(`${__hooks}/pinn-sessions.js`).isHttps(e)) parts.push("Secure");
    e.response.header().add("Set-Cookie", parts.join("; "));
}
function trust(e, state) {
    const token = trustedToken(e) || $security.randomString(40), h = hashDevice(token), now = Date.now();
    state.devices = state.devices.filter(d => d.h !== h && d.until > now).slice(-(MAX_DEVICES - 1));
    state.devices.push({ h: h, until: now + TRUST_DAYS * 86400000 });
    setTrustedCookie(e, token);
}
function isTrusted(e, state) {
    const token = trustedToken(e);
    if (!token) return false;
    const h = hashDevice(token), now = Date.now();
    return state.devices.some(d => d.h === h && d.until > now);
}
// Ask every device again; e = the own request: its device stays (e.g. after changing the password)
function forgetDevices(userId, e) {
    try {
        const rec = $app.findRecordById(USERS, String(userId));
        const state = read(rec);
        if (!state || !state.devices.length) return;
        const token = e ? trustedToken(e) : "", keep = token ? hashDevice(token) : "";
        state.devices = state.devices.filter(d => keep && d.h === keep);
        write(rec, state);
    } catch (err) { console.log("[Two-factor] Devices not reset: " + err.message); }
}

// Whoever logs out is asked for the code again on this device. The cookie stays, other profiles may use it too.
function forgetThisDevice(e) {
    try {
        const token = trustedToken(e);
        if (!token || !e.auth) return;
        const rec = $app.findRecordById(USERS, e.auth.id), state = read(rec);
        if (!state) return;
        const h = hashDevice(token), rest = state.devices.filter(d => d.h !== h);
        if (rest.length === state.devices.length) return;
        state.devices = rest;
        write(rec, state);
    } catch (err) { console.log("[Two-factor] Device not reset: " + err.message); }
}

// ---------------------------------------------------------------------------------------------
// Sign-in (users.pb.js): the password was right. -> "ok" | "needed" | "wrong"
// ---------------------------------------------------------------------------------------------
function loginCheck(e, rec, code, remember) {
    if (!isOn(rec)) return "ok";
    if (rec.getString("role") === "main_admin" && resetByFile(rec)) return "ok";
    const state = read(rec);
    if (isTrusted(e, state)) return "ok";
    if (!TOTP.cleanCode(code)) return "needed";
    if (!useCode(rec, state, code)) return "wrong";
    if (remember) trust(e, state);
    write(rec, state);
    return "ok";
}
// Main admin without phone and backup codes: whoever may write into the folder pb_data owns the server
function resetByFile(rec) {
    try { $os.stat(RESET_FILE); } catch (e) { return false; }
    try { $os.remove(RESET_FILE); } catch (e) { return false; }   // must be gone, otherwise it would switch it off again and again
    write(rec, null);
    note("Two-factor sign-in of the main admin was switched off with the file pinn_2fa_reset.", "");
    return true;
}
function note(text, familyId) {
    try { require(`${__hooks}/pinn-errorlog.js`).warning("security", text, familyId ? { family: familyId } : {}); } catch (e) { console.log("[Two-factor] " + text); }
}

// ---------------------------------------------------------------------------------------------
// Settings of the own profile. Every function -> { status, body }
// ---------------------------------------------------------------------------------------------
function fail(status, key, more) { return { status: status, body: Object.assign({ error: srvMsg(key) }, more || {}) }; }
// Wrong passwords and codes in the settings lock like wrong PINs
function guarded(rec, check, key) {
    const dash = require(`${__hooks}/pinn-dashboard.js`), id = "twofactor:" + rec.id, wait = dash.lockedFor(id);
    if (wait) return { status: 429, body: { error: srvMsg("srv.tooManyFails", { wait: dash.waitText(wait) }), lock: wait } };
    if (check()) { dash.clearFails(id); return null; }
    sleep(400);
    dash.registerFail(id);
    return fail(400, key);
}
function own(e) { return $app.findRecordById(USERS, e.auth.id); }
function status(e) {
    const rec = own(e), state = read(rec), out = { on: !!state, since: state ? state.since : 0, codesLeft: state ? state.codes.length : 0 };
    const lib = require(`${__hooks}/pinn-users.js`);
    if (lib.isAdmin(e)) {
        out.profiles = {};
        const fam = lib.familyOf(e);
        if (lib.isMainAdmin(e)) $app.findRecordsByFilter(USERS, FIELD + " != ''", "", 0, 0).forEach(p => { out.profiles[p.id] = true; });
        else if (fam) $app.findRecordsByFilter(USERS, "family = {:f}", "", 0, 0, { f: fam }).forEach(p => { if (isOn(p)) out.profiles[p.id] = true; });
    }
    return { status: 200, body: out };
}
function start(e, body) {
    const rec = own(e);
    if (rec.getString("role") === "guest") return fail(403, "srv.notForGuests");
    if (isOn(rec)) return fail(400, "srv.notAllowed");
    const bad = guarded(rec, () => rec.validatePassword(String(body.password || "")), "srv.currentPasswordWrong");
    if (bad) return bad;
    const secret = $security.randomStringWithAlphabet(32, TOTP.BASE32);
    $app.store().set(SETUP_PREFIX + rec.id, Date.now() + "|" + secret);
    const label = encodeURIComponent("pinn.:" + rec.getString("username"));
    return { status: 200, body: { secret: secret, link: "otpauth://totp/" + label + "?secret=" + secret + "&issuer=pinn.&digits=6&period=30" } };
}
function confirm(e, body) {
    const rec = own(e), key = SETUP_PREFIX + rec.id;
    const p = String($app.store().get(key) || "").split("|");
    if (isOn(rec) || !p[1] || Date.now() - Number(p[0]) > SETUP_MS) return fail(400, "srv.twoFactorExpired", { expired: true });
    const state = { secret: "", codes: [], devices: [], step: 0, since: Date.now() };
    const bad = guarded(rec, () => { state.step = TOTP.matchStep(p[1], TOTP.cleanCode(body.code), Date.now(), 0); return state.step > 0; }, "srv.twoFactorWrong");
    if (bad) return bad;
    state.secret = require(`${__hooks}/pinn-apple.js`).encrypt(p[1]);
    const codes = newBackupCodes(rec, state);
    trust(e, state);
    write(rec, state);
    $app.store().remove(key);
    return { status: 200, body: { success: true, codes: codes } };
}
function renewCodes(e, body) {
    const rec = own(e), state = read(rec);
    if (!state) return fail(400, "srv.twoFactorExpired");
    const bad = guarded(rec, () => useCode(rec, state, body.code), "srv.twoFactorWrong");
    if (bad) return bad;
    const codes = newBackupCodes(rec, state);
    write(rec, state);
    return { status: 200, body: { success: true, codes: codes } };
}
function turnOff(e, body) {
    const rec = own(e), state = read(rec);
    if (!state) return { status: 200, body: { success: true } };
    const bad = guarded(rec, () => useCode(rec, state, body.code), "srv.twoFactorWrong");
    if (bad) return bad;
    write(rec, null);
    return { status: 200, body: { success: true } };
}
// An admin switches it off for somebody else (lost phone); the own one always needs a code
function turnOffFor(e, body) {
    const lib = require(`${__hooks}/pinn-users.js`);
    if (!lib.isAdmin(e)) return fail(403, "srv.adminsOnly");
    let rec = null;
    try { rec = $app.findRecordById(USERS, String(body.id || "")); } catch (err) { return fail(404, "srv.profileNotFound"); }
    if (rec.id === e.auth.id || rec.getString("role") === "main_admin" || !lib.canManage(e, rec)) return fail(403, "srv.notAllowed");
    if (isOn(rec)) {
        write(rec, null);
        note("Two-factor sign-in of “" + rec.getString("username") + "” was switched off by “" + e.auth.getString("username") + "”.", rec.getString("family"));
    }
    return { status: 200, body: { success: true } };
}

module.exports = {
    FIELD, sha1: TOTP.sha1, totp: TOTP.totp, matchStep: TOTP.matchStep, cleanCode: TOTP.cleanCode,
    ensureField, isOn, loginCheck, forgetDevices, forgetThisDevice, status, start, confirm, renewCodes, turnOff, turnOffFor, resetByFile,
};
