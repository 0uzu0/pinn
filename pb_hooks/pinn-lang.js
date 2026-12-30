// pb_hooks/pinn-lang.js
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require().
//
// Language of a profile / family and the language for requests to external services.
//
// This fork ships Chinese only: the runtime (pb_public/js/languages.js, PINN_LANGUAGES) offers only "zh", and the
// server follows the same single-language design. Every profile and every family is treated as Simplified Chinese,
// whatever language or country is stored in the personal design, so outbound requests (map and address search,
// weather texts, ETF quotes, waste calendar headers, AI) always ask for Chinese. The country of the design is still
// read, because emergency numbers and similar features depend on it.
//
//   cleanLang(v)          - "zh-Hans" / "zh_CN" / "zh-CN" -> "zh"; any other language -> ""
//   langOfUser(userRec)   - language of one profile record (always "zh")
//   langOfFamily(familyId) - language of the family (always "zh", no lookup or cache needed)
//   langOfAuth(e)         - "zh" when the request is signed in as a profiles record, otherwise ""
//   langForRequest(e, familyId) - language for a request (always "zh")
//   countryOfUser(userRec) / countryOfFamily(familyId) - country of the design (e.g. "CN")
//   acceptLanguage(lang)  - value for the "Accept-Language" header and for the "accept-language" parameter
//   localeOf(lang)        - locale of the language ("zh-CN")
//
// Loading the module touches no database; only countryOfFamily() reads profiles via $app.

// "zh-Hans" -> "zh", "zh_CN" -> "zh", "zh-CN" -> "zh"; any other language -> ""
function cleanLang(v) {
    const c = String(v == null ? "" : v).trim().toLowerCase().split(/[-_]/)[0].replace(/[^a-z]/g, "");
    return c === "zh" ? "zh" : "";
}
// Locale of the only language: Simplified Chinese
function localeOf(lang) { return "zh-CN"; }
// Header / parameter for the external services: Simplified Chinese first, English as a second
function acceptLanguage(lang) { return "zh-CN,zh;q=0.9,en;q=0.6"; }

// Country of one profile (from the personal design) - still needed for emergency numbers etc.
function designOf(userRec) {
    try { return require(`${__hooks}/pinn-design.js`).readDesign(userRec).values || {}; } catch (e) { return {}; }
}
function countryOfUser(userRec) {
    const v = designOf(userRec);
    const c = String(v.country || "").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(c) ? c : "";
}
// Language of one profile: Chinese only
function langOfUser(userRec) { return "zh"; }
// Language of the signed-in profile of a request: "zh" for a profiles record, otherwise ""
function langOfAuth(e) {
    try {
        const rec = e && e.auth ? e.auth : null;
        if (rec && rec.collection && rec.collection().name === "profiles") return "zh";
    } catch (e) { /* no profile */ }
    return "";
}
// Language for a request: Chinese only
function langForRequest(e, familyId) { return "zh"; }

// Language of a family: Chinese only (no profile lookup, no cache)
function langOfFamily(familyId) { return "zh"; }
function countryOfFamily(familyId) {
    const fam = String(familyId || "");
    if (!fam) return "";
    try {
        const recs = $app.findRecordsByFilter("profiles", "family = {:f}", "created", 1, 0, { f: fam });
        if (recs && recs.length) {
            const c = countryOfUser(recs[0]);
            if (c) return c;
        }
    } catch (e) { /* no country */ }
    return "";
}

module.exports = {
    cleanLang, localeOf, acceptLanguage,
    langOfUser, langOfAuth, langForRequest, langOfFamily, countryOfUser, countryOfFamily,
};
