// pb_hooks/pinn-addons-validate.js
// The pure rules of an add-on manifest: which paths an add-on may own, who made a community add-on, the
// languages and countries it is made for, and whether it fits a profile. Nothing here touches $os, $app
// or the add-on state, so the rules can be tested on their own - and the download path, the ZIP path and
// the catalogue judge by the same code. Loaded by pinn-addons.js; nothing else requires it directly.

const LANGS = ["en", "zh"];

// Only files of the add-on's own kind, never a sub folder of pb_hooks, never index.html
function allowedPath(rel) {
    rel = String(rel || "");
    if (rel.indexOf("..") >= 0 || rel.indexOf("//") >= 0) return false;
    if (/^pb_hooks\/[a-z0-9][a-z0-9._-]*\.js$/.test(rel)) return true;
    return /^pb_public\/(js|css|i18n|img)\/[a-z0-9][a-z0-9._-]*\.(js|css|json|svg)$/.test(rel);
}
// Who made a community add-on (since 2.6.0). Names that look like pinn. itself are dropped: only the catalogue holds add-ons of pinn.
function cleanAuthor(a) {
    const o = typeof a === "string" ? { name: a } : (a && typeof a === "object" ? a : {});
    const github = /^[A-Za-z0-9](?:[A-Za-z0-9-]{0,38})$/.test(String(o.github || "")) ? String(o.github) : "";
    const name = String(o.name || github).replace(/[\u0000-\u001F\u007F-\u009F\u200B-\u200F\u202A-\u202E\u2060-\u2069<>]/g, "").replace(/\s+/g, " ").trim().slice(0, 40);
    if (!name || [name, github].some(x => /^pinn(app|shost|official|team)?$/.test(x.toLowerCase().replace(/[^a-z0-9]/g, "")))) return null;
    return { name: name, github: github };
}
function sameAuthor(a, b) {
    if (!a || !b) return !a && !b;
    if (a.github && b.github) return a.github.toLowerCase() === b.github.toLowerCase();
    return a.name.toLowerCase() === b.name.toLowerCase();
}
// Languages of an add-on: [] = no limit; a list always has English
function cleanLanguages(l) {
    // the stored manifest is read through here again: [] has to stay [] (2.6.0 made ["en"] of it)
    if (!Array.isArray(l) || !l.length) return [];
    const out = LANGS.filter(x => x === "en" || l.indexOf(x) >= 0);
    return out.length === LANGS.length ? [] : out;
}
// Countries (ISO, two letters): [] = everywhere
function cleanRegions(l) {
    return (Array.isArray(l) ? l : []).map(x => String(x).toUpperCase()).filter((x, i, a) => /^[A-Z]{2}$/.test(x) && a.indexOf(x) === i).slice(0, 80);
}
function cleanLink(u) {
    return /^https:\/\/github\.com\/[A-Za-z0-9_.\/-]{1,200}(#[A-Za-z0-9_-]{1,60})?$/.test(String(u || "")) ? String(u) : "";
}
// Is the add-on made for the language and country of a profile? (values = its design settings; unknown = yes)
function fitsProfile(man, values) {
    if (!man) return true;
    const w = values || {};
    if (w.addonsAnywhere === true) return true;
    const lang = String(w.language || "").slice(0, 2).toLowerCase(), country = String(w.country || "").toUpperCase();
    const ls = man.languages || [], rs = man.regions || [];
    return !(ls.length && lang && ls.indexOf(lang) < 0) && !(rs.length && country && rs.indexOf(country) < 0);
}
function cleanLangMap(m, max) {
    const out = {};
    if (!m || typeof m !== "object") return out;
    LANGS.forEach(l => { if (typeof m[l] === "string" && m[l].trim()) out[l] = m[l].trim().slice(0, max || 300); });
    return out;
}

module.exports = { LANGS, allowedPath, cleanAuthor, sameAuthor, cleanLanguages, cleanRegions, cleanLink, fitsProfile, cleanLangMap };
