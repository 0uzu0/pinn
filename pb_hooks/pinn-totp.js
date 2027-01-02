// pb_hooks/pinn-totp.js
// Not a *.pb.js file -> not loaded as a hook automatically, only pulled in via require().
//
// Pure TOTP functions (RFC 6238: SHA-1, 30 seconds, 6 digits). They work without PocketBase,
// so .github/scripts/check-hooks.js can test them with the values of RFC 6238 (see check-hooks.js).
// The business logic of the two-factor sign-in lives in pinn-twofactor.js.

const BASE32 = "ABCDEFGHIJKLMNOPQRSTUVWXYZ234567";
const CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";

// SHA-1 of a list of bytes -> list of 20 bytes (the server only offers SHA-256 and SHA-512 for HMAC)
function sha1(bytes) {
    const rol = (x, n) => ((x << n) | (x >>> (32 - n))) >>> 0;
    const m = bytes.slice(), bits = bytes.length * 8;
    m.push(0x80);
    while (m.length % 64 !== 56) m.push(0);
    for (let i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (bits >>> (i * 8)) & 255);
    let h = [0x67452301, 0xEFCDAB89, 0x98BADCFE, 0x10325476, 0xC3D2E1F0];
    for (let o = 0; o < m.length; o += 64) {
        const w = [];
        for (let i = 0; i < 16; i++) w.push(((m[o + i * 4] << 24) | (m[o + i * 4 + 1] << 16) | (m[o + i * 4 + 2] << 8) | m[o + i * 4 + 3]) >>> 0);
        for (let i = 16; i < 80; i++) w.push(rol((w[i - 3] ^ w[i - 8] ^ w[i - 14] ^ w[i - 16]) >>> 0, 1));
        let [a, b, c, d, e] = h;
        for (let i = 0; i < 80; i++) {
            const f = i < 20 ? (b & c) | (~b & d) : i < 40 ? b ^ c ^ d : i < 60 ? (b & c) | (b & d) | (c & d) : b ^ c ^ d;
            const k = i < 20 ? 0x5A827999 : i < 40 ? 0x6ED9EBA1 : i < 60 ? 0x8F1BBCDC : 0xCA62C1D6;
            const t = (rol(a, 5) + (f >>> 0) + e + k + w[i]) % 4294967296;
            e = d; d = c; c = rol(b, 30); b = a; a = t;
        }
        h = [h[0] + a, h[1] + b, h[2] + c, h[3] + d, h[4] + e].map(x => x % 4294967296);
    }
    const out = [];
    h.forEach(x => { for (let i = 3; i >= 0; i--) out.push((x >>> (i * 8)) & 255); });
    return out;
}
function hmacSha1(key, msg) {
    let k = key.length > 64 ? sha1(key) : key.slice();
    while (k.length < 64) k.push(0);
    return sha1(k.map(x => x ^ 0x5c).concat(sha1(k.map(x => x ^ 0x36).concat(msg))));
}
function fromBase32(text) {
    const out = [];
    let buf = 0, n = 0;
    String(text || "").toUpperCase().split("").forEach(ch => {
        const v = BASE32.indexOf(ch);
        if (v < 0) return;
        buf = (buf << 5) | v; n += 5;
        if (n >= 8) { n -= 8; out.push((buf >> n) & 255); buf &= (1 << n) - 1; }
    });
    return out;
}
function totp(secret, step) {
    const msg = [0, 0, 0, 0];
    for (let i = 3; i >= 0; i--) msg.push(Math.floor(step / Math.pow(256, i)) & 255);
    const h = hmacSha1(fromBase32(secret), msg), o = h[19] & 15;
    const n = ((h[o] & 127) << 24 | h[o + 1] << 16 | h[o + 2] << 8 | h[o + 3]) % 1000000;
    return ("000000" + n).slice(-6);
}
// Constant-time comparison of two code strings
function sameText(a, b) {
    if (a.length !== b.length) return false;
    let d = 0;
    for (let i = 0; i < a.length; i++) d |= a.charCodeAt(i) ^ b.charCodeAt(i);
    return d === 0;
}
// -> the step the code belongs to (one step before and after now is fine), 0 = wrong or already used
function matchStep(secret, code, now, lastStep) {
    if (!/^\d{6}$/.test(code)) return 0;
    const step = Math.floor(now / 30000);
    for (const s of [step, step - 1, step + 1]) if (s > (lastStep || 0) && sameText(totp(secret, s), code)) return s;
    return 0;
}
// Typed codes: without spaces and dashes, lower case
function cleanCode(v) { return String(v || "").replace(/[\s-]+/g, "").toLowerCase().slice(0, 20); }

module.exports = { BASE32, CODE_CHARS, sha1, hmacSha1, fromBase32, totp, matchStep, sameText, cleanCode };
