// pb_hooks/pinn-lang.js
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require().
//
// Language of a profile / family and the language for requests to external services.
//
// Since 2.0.5 the server asks the external services (address search, map, prices, calendar files) in the language of
// the family instead of always in German. The language comes from the personal design of the profile
// ("language": en, zh, de, …); if there is no language there, from the country of the design ("country": DE, CN, …);
// if neither is known, English.
//
//   langOfUser(userRec)   - language of one profile record
//   langOfFamily(familyId) - language of the first admin of the family (for things that belong to the whole family)
//   countryOfUser(userRec) / countryOfFamily(familyId) - country of the design (e.g. "CN")
//   acceptLanguage(lang)  - value for the "Accept-Language" header and for the "accept-language" parameter
//   localeOf(lang)        - locale of a language (e.g. "zh" -> "zh-CN")
//
// The language of a family is kept for 10 minutes in the store, like the language for the push texts
// (pinn-pushtext.js) - the lookup runs often and does not change often.

// Language of a country (the language the addresses and names of that country are written in)
const COUNTRY_LANG = {
    DE: "de", AT: "de", CH: "de", LI: "de", LU: "de", BE: "fr", NL: "nl", FR: "fr", IT: "it", ES: "es", PT: "pt",
    PL: "pl", CZ: "cs", SK: "sk", HU: "hu", RO: "ro", BG: "bg", GR: "el", SE: "sv", NO: "no", DK: "da", FI: "fi",
    IS: "is", IE: "en", GB: "en", US: "en", CA: "en", AU: "en", NZ: "en", CN: "zh", TW: "zh", HK: "zh", MO: "zh",
    JP: "ja", KR: "ko", RU: "ru", UA: "uk", TR: "tr", IN: "en", BR: "pt", MX: "es", AR: "es", ZA: "en", IL: "he",
    SA: "ar", TH: "th", ID: "id", MY: "en", SG: "en", PH: "en", VN: "vi",
};
const LANGS = ["en", "de", "fr", "es", "it", "pt", "nl", "pl", "cs", "sk", "hu", "ro", "bg", "el", "sv", "no", "da",
    "fi", "is", "ja", "ko", "ru", "uk", "tr", "zh", "th", "id", "vi", "he", "ar"];
const LOCALES = {
    de: "de-DE", en: "en-GB", fr: "fr-FR", es: "es-ES", it: "it-IT", pt: "pt-PT", nl: "nl-NL", pl: "pl-PL",
    cs: "cs-CZ", sk: "sk-SK", hu: "hu-HU", ro: "ro-RO", bg: "bg-BG", el: "el-GR", sv: "sv-SE", no: "nb-NO",
    da: "da-DK", fi: "fi-FI", is: "is-IS", ja: "ja-JP", ko: "ko-KR", ru: "ru-RU", uk: "uk-UA", tr: "tr-TR",
    zh: "zh-CN", th: "th-TH", id: "id-ID", vi: "vi-VN", he: "he-IL", ar: "ar-SA",
};

// "zh-Hans" -> "zh", "de_DE" -> "de"; unknown -> ""
function cleanLang(v) {
    const c = String(v == null ? "" : v).trim().toLowerCase().split(/[-_]/)[0].replace(/[^a-z]/g, "");
    return LANGS.indexOf(c) >= 0 ? c : "";
}
function localeOf(lang) { return LOCALES[cleanLang(lang)] || "en-GB"; }
// Header / parameter for the external services: the language of the user first, English as a second
function acceptLanguage(lang) {
    const c = cleanLang(lang);
    if (!c) return "en-GB,en;q=0.8";
    if (c === "en") return "en-GB,en;q=0.9";
    return LOCALES[c] + "," + c + ";q=0.9,en;q=0.6";
}

// Language and country of one profile (from the personal design)
function designOf(userRec) {
    try { return require(`${__hooks}/pinn-design.js`).readDesign(userRec).values || {}; } catch (e) { return {}; }
}
function countryOfUser(userRec) {
    const v = designOf(userRec);
    const c = String(v.country || "").trim().toUpperCase();
    return /^[A-Z]{2}$/.test(c) ? c : "";
}
function langOfUser(userRec) {
    const v = designOf(userRec);
    const l = cleanLang(v.language);
    if (l) return l;
    const c = countryOfUser(userRec);
    return (c && COUNTRY_LANG[c]) || "en";
}
// Language of the signed-in profile of a request
function langOfAuth(e) {
    try {
        const rec = e && e.auth ? e.auth : null;
        if (rec && rec.collection && rec.collection().name === "profiles") {
            const v = designOf(rec);
            const l = cleanLang(v.language);
            if (l) return l;
            const c = countryOfUser(rec);
            if (c && COUNTRY_LANG[c]) return COUNTRY_LANG[c];
        }
    } catch (e) { /* no profile */ }
    return "";
}
// Language for a request: the language of the signed-in profile, otherwise the language of the family
function langForRequest(e, familyId) {
    const l = langOfAuth(e);
    if (l) return l;
    if (familyId) return langOfFamily(familyId);
    return "en";
}

// Language of a family: the language of its first admin, then of any other profile of the family
const FAM_KEY = "pinnLangFam:";
const FAM_TTL_MS = 600000;
function langOfFamily(familyId) {
    const fam = String(familyId || "");
    if (!fam) return "en";
    try {
        const raw = $app.store().get(FAM_KEY + fam);
        if (raw) { const c = JSON.parse(String(raw)); if (c && Date.now() - c.t < FAM_TTL_MS) return c.l || "en"; }
    } catch (e) { /* read again */ }
    let lang = "";
    try {
        const recs = $app.findRecordsByFilter("profiles", "family = {:f} && (role = 'admin' || role = 'main_admin')", "created", 1, 0, { f: fam });
        if (recs && recs.length) lang = langOfUser(recs[0]);
    } catch (e) { lang = ""; }
    if (!lang) {
        try {
            const recs = $app.findRecordsByFilter("profiles", "family = {:f}", "created", 1, 0, { f: fam });
            if (recs && recs.length) lang = langOfUser(recs[0]);
        } catch (e) { lang = ""; }
    }
    if (!lang) lang = "en";
    try { $app.store().set(FAM_KEY + fam, JSON.stringify({ l: lang, t: Date.now() })); } catch (e) { /* no cache */ }
    return lang;
}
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
    LANGS, COUNTRY_LANG, cleanLang, localeOf, acceptLanguage,
    langOfUser, langOfAuth, langForRequest, langOfFamily, countryOfUser, countryOfFamily,
};
