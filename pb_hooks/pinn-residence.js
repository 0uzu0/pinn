// pb_hooks/pinn-residence.js
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require().
//
// The family's "Home" (Settings → Home)
//
// What it is for:
//  - Weather (overview, clock line, dashboard) only uses these coordinates now - the app no longer asks for the
//    location on start (iOS does not remember the permission for home screen apps).
//  - Federal state -> statutory public holidays (calculated by the app itself) and school holidays (here via the
//    server, OpenHolidays API) in the calendar.
//  - Sunrise/sunset (calculated by the app itself from the coordinates, also offline).
//  - Location: the place "Home" for push on arrival/departure is created or moved automatically
//    (add-on "Location", pinn-location.js -> syncHome), the family map starts at Home.
//
// Only this server talks to third-party servers, never the app:
//  - Address suggestions while typing: Photon (photon.komoot.io, OpenStreetMap, made for search-as-you-type),
//    as a fallback Nominatim.
//  - Weather: QWeather (和风天气) only - current weather, 30-day forecast, air quality, weather warnings; an admin
//    saves the API key (and if needed the API Host) in the settings. Without a key there is no weather. Cached for
//    15 minutes per place, in the language of the family; the hourly course of a day only on request (tap on the
//    day, cached for 30 min.). The days before today: the daily forecast is remembered day by day (40 days).
//  - Holiday weather (packing list with destination and period): the forecast of the destination up to 30 days;
//    beyond the forecast of the service there are no typical values any more.
//  - School holidays: OpenHolidays API (openholidaysapi.org), cached per federal state and year in pb_data/pinn_holidays
//    (until 2.0.0 pinn_ferien - renamed once, pinn-datafiles.js)
//    (14 days, without a connection the last state is kept).
//
// Data per family: collection "residence" (locked, only via the routes in residence.pb.js), field "data":
//   { lat, lon, title, addition, address, city, postcode, country, state, stateName,
//     calendar: { holidays, schoolHolidays }, weather: { apiHost, apiKey, updatedAt, places [] }, by, revision }
// (until 2.0.0 with the former keys titel, zusatz, adresse, ort, plz, land, bundesland, bundeslandName,
// kalender { feiertage, ferien }, von, stand – readData still reads them)
// Answers have English keys since stage E2b; residence.pb.js adds the former ones for former addresses (FORMER_KEYS).
// get() and weather() are also called by add-ons not adapted to 2.0 (Location, Health): their results carry the former
// keys as hidden getters (formerGetters of pinn-apikeys.js).

// English message for the app, translated there (since 2.0.0, pinn-messages.js)
function srvMsg(key, vals) { return require(`${__hooks}/pinn-messages.js`).msg(key, vals); }
const COL = "residence";
const HOLIDAYS_DIR = "/pb_data/pinn_holidays";
const HOLIDAYS_DIR_FORMER = "/pb_data/pinn_ferien";
// Folder of the cache; a former folder is renamed first (never create the new one next to it)
function ensureHolidaysDir() {
    try { require(`${__hooks}/pinn-datafiles.js`).adoptDir(HOLIDAYS_DIR, HOLIDAYS_DIR_FORMER); } catch (e) { /* ignore */ }
    try { $os.mkdirAll(HOLIDAYS_DIR, 493); } catch (e) { /* ignore */ }
}
const UA = "pinn-familienapp/1.0 (selbst gehostet)";
const WEATHER_TTL_MS = 15 * 60 * 1000;
const SEARCH_TTL_MS = 24 * 60 * 60 * 1000;
const HOLIDAYS_TTL_MS = 14 * 24 * 60 * 60 * 1000;
const HOLIDAYS_EMPTY_TTL_MS = 2 * 24 * 60 * 60 * 1000;

const COUNTRIES = {
    BW: "Baden-W\u00fcrttemberg", BY: "Bayern", BE: "Berlin", BB: "Brandenburg", HB: "Bremen", HH: "Hamburg",
    HE: "Hessen", MV: "Mecklenburg-Vorpommern", NI: "Niedersachsen", NW: "Nordrhein-Westfalen",
    RP: "Rheinland-Pfalz", SL: "Saarland", SN: "Sachsen", ST: "Sachsen-Anhalt", SH: "Schleswig-Holstein", TH: "Th\u00fcringen",
};
// further spellings (English, without umlauts) as Photon/Nominatim sometimes return them
const COUNTRIES_ALIAS = {
    "bavaria": "BY", "lower saxony": "NI", "north rhine-westphalia": "NW", "north rhine westphalia": "NW",
    "rhineland-palatinate": "RP", "saxony": "SN", "saxony-anhalt": "ST", "thuringia": "TH", "hesse": "HE",
    "mecklenburg-western pomerania": "MV", "mecklenburg-west pomerania": "MV", "baden-wuerttemberg": "BW",
    "baden-wurttemberg": "BW", "thueringen": "TH", "thuringen": "TH", "free state of bavaria": "BY",
};

// ---------------------------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------------------------
function findCol(name) {
    try { return $app.findCollectionByNameOrId(name); } catch (e) { return null; }
}
function bodyText(res) {
    try { if (typeof res.raw === "string" && res.raw) return res.raw; } catch (e) { /* continue */ }
    try { return toString(res.body); } catch (e) { /* continue */ }
    return "";
}
function parseJson(res) {
    try { return JSON.parse(bodyText(res) || ""); } catch (e) { /* continue */ }
    try { if (res.json !== undefined && res.json !== null) return res.json; } catch (e) { /* ignore */ }
    return null;
}
function readText(path) {
    try { return require(`${__hooks}/calendar-sync.js`).bytesToText($os.readFile(path)); } catch (e) { return ""; }
}
function readJsonFile(path) {
    try {
        const o = JSON.parse(readText(path));
        return (o && typeof o === "object") ? o : null;
    } catch (e) { return null; }
}
function writeJsonFile(path, obj) {
    try { $os.writeFile(path, JSON.stringify(obj), 420); } catch (e) { console.log("[Zuhause] " + path + " could not be saved: " + e.message); }
}
function cleanText(v, max) { return String(v == null ? "" : v).replace(/[\u0000-\u001f]/g, " ").replace(/\s+/g, " ").trim().slice(0, max || 120); }
function round6(n) { return Math.round(Number(n) * 1e6) / 1e6; }
function validCoords(lat, lon) {
    lat = Number(lat); lon = Number(lon);
    return isFinite(lat) && isFinite(lon) && Math.abs(lat) <= 85 && Math.abs(lon) <= 180 && !(lat === 0 && lon === 0);
}
function cacheGet(key, ttl) {
    try {
        const c = $app.store().get(key);
        if (c && Date.now() - c.ts < ttl) return c.data;
    } catch (e) { /* continue */ }
    return null;
}
function cacheSet(key, data) {
    try { $app.store().set(key, { ts: Date.now(), data: data }); } catch (e) { /* ignore */ }
}
function httpGet(url, timeout) {
    return $http.send({ url: url, method: "GET", headers: { "User-Agent": UA, "Accept": "application/json" }, timeout: timeout || 12 });
}
// The language for the address search: always Chinese (Nominatim accept-language "zh")
function searchLang(familyId) {
    return "zh";
}
// Photon knows only de, en, fr and it - everything else (including Chinese) falls back to English;
// Nominatim gets the language as accept-language parameter (Chinese, see searchLang)
const PHOTON_LANGS = ["de", "en", "fr", "it"];
function photonLang(lang) { return PHOTON_LANGS.indexOf(lang) >= 0 ? lang : "en"; }

function stateCode(name) {
    const raw = String(name || "").trim();
    if (!raw) return "";
    if (/^DE-[A-Z]{2}$/.test(raw)) return COUNTRIES[raw.slice(3)] ? raw.slice(3) : "";
    if (COUNTRIES[raw.toUpperCase()]) return raw.toUpperCase();
    const n = raw.toLowerCase();
    const hit = Object.keys(COUNTRIES).find(k => COUNTRIES[k].toLowerCase() === n);
    if (hit) return hit;
    const plain = n.replace(/\u00e4/g, "ae").replace(/\u00f6/g, "oe").replace(/\u00fc/g, "ue").replace(/\u00df/g, "ss");
    const hit2 = Object.keys(COUNTRIES).find(k => COUNTRIES[k].toLowerCase().replace(/\u00e4/g, "ae").replace(/\u00f6/g, "oe").replace(/\u00fc/g, "ue") === plain);
    if (hit2) return hit2;
    return COUNTRIES_ALIAS[n] || COUNTRIES_ALIAS[plain] || "";
}

// ---------------------------------------------------------------------------------------------
// Collection "zuhause" (one record per family)
// ---------------------------------------------------------------------------------------------
function ensureSchema() {
    if (findCol(COL)) return;
    try {
        $app.save(new Collection({
            type: "base",
            name: COL,
            fields: [
                { name: "family", type: "text", max: 40, required: true },
                { name: "data", type: "text", max: 20000 },
                { name: "created", type: "autodate", onCreate: true, onUpdate: false },
                { name: "updated", type: "autodate", onCreate: true, onUpdate: true },
            ],
            indexes: ["CREATE UNIQUE INDEX `idx_residence_family` ON `" + COL + "` (`family`)"],
            listRule: null, viewRule: null, createRule: null, updateRule: null, deleteRule: null,
        }));
        console.log("[Zuhause] Collection \"" + COL + "\" created.");
    } catch (err) {
        console.log("[Home] Could not create the collection: " + err.message);
    }
    ensureHolidaysDir();
}

function loadRec(familyId) {
    if (!familyId || !findCol(COL)) return null;
    try { return $app.findFirstRecordByFilter(COL, "family = {:f}", { f: String(familyId) }); } catch (e) { return null; }
}
// Stored with English keys since 2.0.0 (pinn-former.js, domain "residence"); readData also reads data with the former keys.
function readData(rec) {
    if (!rec) return null;
    const F = require(`${__hooks}/pinn-former.js`);
    try {
        const d = F.toNew("residence", JSON.parse(rec.getString("data") || "{}"));
        return (d && typeof d === "object") ? d : null;
    } catch (e) { return null; }
}
function defaultCalendar() { return { holidays: true, schoolHolidays: true }; }
// Former names of answer keys that the key table (pinn-apikeys.js) maps elsewhere ("kalender" -> "calendars" there, the
// sunrise/sunset of a weather day, the hours "tag" = daytime, the error of the holiday weather "fehler" that must not be
// "error": postJson would throw)
const FORMER_KEYS = { calendar: "kalender", sunrise: "auf", sunset: "unter", isDay: "tag", forecastError: "fehler", by: "von" };
// Former names as hidden getters (add-ons not adapted to 2.0 read results of this module directly)
function withFormerNames(obj) {
    try { return require(`${__hooks}/pinn-apikeys.js`).formerGetters(obj, 0, FORMER_KEYS); } catch (e) { return obj; }
}

// The family's Home (or null). calendar is always set, even without an address.
function get(familyId) {
    const d = readData(loadRec(familyId));
    if (!d || !validCoords(d.lat, d.lon)) return null;
    return withFormerNames(publicHome(d));
}
// Calendar options and federal state - also exist without an address (federal state chosen by hand)
function optionsOf(familyId) {
    const d = readData(loadRec(familyId)) || {};
    const bl = COUNTRIES[d.state] ? d.state : "";
    return withFormerNames(Object.assign(defaultCalendar(), (d.calendar && typeof d.calendar === "object") ? d.calendar : {},
        { state: bl, stateName: bl ? COUNTRIES[bl] : "", weather: publicWeather(d) }));
}
function info(familyId) {
    return { home: get(familyId), options: optionsOf(familyId) };
}
function publicHome(d) {
    const country = String(d.country || "").toUpperCase();
    const bl = COUNTRIES[d.state] ? d.state : "";
    return {
        lat: round6(d.lat), lon: round6(d.lon),
        title: d.title || "", addition: d.addition || "", address: d.address || "",
        city: d.city || "", postcode: d.postcode || "", country: country,
        state: bl, stateName: bl ? COUNTRIES[bl] : "",
        calendar: Object.assign(defaultCalendar(), (d.calendar && typeof d.calendar === "object") ? d.calendar : {}),
        revision: Number(d.revision) || 0,
    };
}
function writeData(familyId, data) {
    ensureSchema();
    let rec = loadRec(familyId);
    if (!rec) {
        rec = new Record(findCol(COL));
        rec.set("family", String(familyId));
    }
    rec.set("data", JSON.stringify(require(`${__hooks}/pinn-former.js`).toNew("residence", data)));
    $app.save(rec);
}

// ---------------------------------------------------------------------------------------------
// Save / options / remove (family admins only)
// ---------------------------------------------------------------------------------------------
function requireAdmin(e) {
    const lib = require(`${__hooks}/pinn-users.js`);
    const familyId = lib.familyOf(e);
    if (!familyId) throw new Error(srvMsg("srv.profileNoFamily"));
    if (!lib.isAdmin(e)) throw new Error(srvMsg("srv.residenceAdminOnly"));
    return familyId;
}

// Request bodies: English keys (route input() converts the former ones; toNew here for direct calls of add-ons)
function bodyOf(body) { return require(`${__hooks}/pinn-apikeys.js`).toNew(body || {}); }

function save(e, body) {
    const familyId = requireAdmin(e);
    const b = bodyOf(body);
    if (!validCoords(b.lat, b.lon)) throw new Error(srvMsg("srv.chooseAddressSuggestion"));
    const old = readData(loadRec(familyId)) || {};
    const d = {
        lat: round6(b.lat), lon: round6(b.lon),
        title: cleanText(b.title, 120), addition: cleanText(b.addition, 160),
        city: cleanText(b.city, 80), postcode: cleanText(b.postcode, 12),
        country: cleanText(b.country, 2).toUpperCase(),
        state: stateCode(b.state) || "",
        calendar: Object.assign(defaultCalendar(), (old.calendar && typeof old.calendar === "object") ? old.calendar : {}),
        by: e.auth ? e.auth.id : "", revision: Date.now(),
    };
    if (old.weather && typeof old.weather === "object") d.weather = old.weather;
    d.address = cleanText(b.address, 300) || [d.title, d.addition].filter(Boolean).join(", ");
    // Federal state/country missing (e.g. "Use current location" without an address) -> look it up ourselves
    if (!d.country || (d.country === "DE" && !d.state)) {
        try {
            const hit = reverse(d.lat, d.lon, searchLang(familyId)).results[0];
            if (hit) {
                if (!d.country) d.country = hit.country;
                if (!d.state) d.state = hit.state;
                if (!d.title) { d.title = hit.title; d.addition = hit.addition; d.city = hit.city; d.postcode = hit.postcode; d.address = hit.address; }
            }
        } catch (err) { /* save without a federal state - selectable in the settings */ }
    }
    if (!d.title) d.title = "Home";
    writeData(familyId, d);
    afterChange(familyId);
    return info(familyId);
}

function setOptions(e, body) {
    const familyId = requireAdmin(e);
    const b = bodyOf(body);
    const d = readData(loadRec(familyId)) || {};
    const k = Object.assign(defaultCalendar(), (d.calendar && typeof d.calendar === "object") ? d.calendar : {});
    if (b.holidays !== undefined) k.holidays = !!b.holidays;
    if (b.schoolHolidays !== undefined) k.schoolHolidays = !!b.schoolHolidays;
    d.calendar = k;
    if (b.state !== undefined) {
        const bl = stateCode(b.state);
        d.state = bl;
        if (bl && !d.country) d.country = "DE";
    }
    d.revision = Date.now();
    writeData(familyId, d);
    return info(familyId);
}

// Weather source settings (admins only). The API key is stored on the server and never returned to the app.
function setWeatherConfig(e, body) {
    const familyId = requireAdmin(e);
    const b = bodyOf(body);
    const d = readData(loadRec(familyId)) || {};
    const w = (d.weather && typeof d.weather === "object") ? Object.assign({}, d.weather) : {};
    if (b.apiHost !== undefined) w.apiHost = validQWeatherHost(b.apiHost);
    if (b.clearKey === true || b.clearKey === "true" || b.clearKey === 1) w.apiKey = "";
    else if (b.apiKey !== undefined) {
        const key = String(b.apiKey || "").replace(/\s+/g, "").slice(0, 150);
        if (key) w.apiKey = key;
    }
    w.updatedAt = Date.now();
    d.weather = w;
    d.revision = Date.now();
    writeData(familyId, d);
    return info(familyId);
}

function remove(e) {
    const familyId = requireAdmin(e);
    const d = readData(loadRec(familyId)) || {};
    // Calendar options and federal state stay (public holidays can still be shown)
    const keep = { calendar: Object.assign(defaultCalendar(), d.calendar || {}), state: d.state || "", country: d.country || "", revision: Date.now() };
    if (d.weather && typeof d.weather === "object") keep.weather = d.weather;
    writeData(familyId, keep);
    return info(familyId);
}

function afterChange(familyId) {
    // the place "Home" lives in the add-on "Location" (since pinn. 1.175.0) - only while it is installed (also when switched off)
    try {
        const o = require(`${__hooks}/pinn-addons.js`).serverModule("location", { evenOff: true });
        if (o && typeof o.syncHome === "function") o.syncHome(familyId, get(familyId));
    } catch (err) { console.log("[Home] Location not synced: " + err.message); }
}

// ---------------------------------------------------------------------------------------------
// Address search (suggestions while typing) and address to coordinates
// ---------------------------------------------------------------------------------------------
function hitFromParts(p) {
    const street = p.street ? (p.street + (p.housenumber ? " " + p.housenumber : "")) : "";
    const place = p.city || "";
    let title = street || p.name || place;
    if (p.name && street && p.name !== p.street && p.name !== street) title = p.name + ", " + street;
    const postcodeCity = [p.postcode, place].filter(Boolean).join(" ");
    const country = String(p.countrycode || "").toUpperCase();
    const state = country === "DE" ? stateCode(p.stateIso || p.state) : "";
    const extraParts = [];
    if (postcodeCity && postcodeCity !== title) extraParts.push(postcodeCity);
    if (p.state && p.state !== place) extraParts.push(p.state);
    if (country && country !== "DE" && p.country) extraParts.push(p.country);
    const extra = extraParts.join(", ");
    return {
        title: cleanText(title, 120), addition: cleanText(extra, 160),
        address: cleanText([title, extra].filter(Boolean).join(", "), 300),
        city: cleanText(place, 80), postcode: cleanText(p.postcode, 12),
        lat: round6(p.lat), lon: round6(p.lon), country: country,
        state: state, stateName: state ? COUNTRIES[state] : "",
    };
}
function fromPhoton(f) {
    const p = (f && f.properties) || {};
    const c = (f && f.geometry && f.geometry.coordinates) || [];
    return hitFromParts({
        name: p.name, street: p.street, housenumber: p.housenumber, postcode: p.postcode,
        city: p.city || p.town || p.village || p.locality || p.district || p.county || (p.type === "city" ? p.name : ""),
        state: p.state, country: p.country, countrycode: p.countrycode,
        lat: Number(c[1]), lon: Number(c[0]),
    });
}
function fromNominatim(t) {
    const a = (t && t.address) || {};
    return hitFromParts({
        name: t.name && t.name !== a.road ? t.name : "", street: a.road || a.pedestrian || a.footway || "", housenumber: a.house_number,
        postcode: a.postcode, city: a.city || a.town || a.village || a.municipality || a.suburb || a.county || "",
        state: a.state, stateIso: a["ISO3166-2-lvl4"], country: a.country, countrycode: a.country_code,
        lat: Number(t.lat), lon: Number(t.lon),
    });
}
function uniqueHits(list) {
    const seen = {};
    return list.filter(h => {
        if (!validCoords(h.lat, h.lon) || !h.title) return false;
        const k = h.address.toLowerCase();
        if (seen[k]) return false;
        seen[k] = true;
        return true;
    });
}

function suggest(e, q, far) {
    const text = cleanText(q, 160);
    if (text.length < 3) return { results: [] };
    // For weighting: the family's existing Home (nearby hits first) - not for travel destinations
    let bias = "";
    if (!far) try {
        const home = get(require(`${__hooks}/pinn-users.js`).familyOf(e));
        if (home) bias = "&lat=" + home.lat + "&lon=" + home.lon;
    } catch (err) { bias = ""; }
    const key = "pinnResidenceSearch:" + text.toLowerCase() + bias;
    const lang = searchLang(require(`${__hooks}/pinn-users.js`).familyOf(e));
    const cacheKey = key + ":" + lang;
    const cached = cacheGet(cacheKey, SEARCH_TTL_MS);
    if (cached) return cached;
    let hits = [];
    let error = "";
    try {
        const res = httpGet("https://photon.komoot.io/api/?limit=8&lang=" + photonLang(lang) + "&q=" + encodeURIComponent(text) + bias, 8);
        if (res.statusCode === 200) {
            const j = parseJson(res);
            hits = uniqueHits(((j && j.features) || []).map(fromPhoton));
        } else error = "Status " + res.statusCode;
    } catch (err) { error = err.message; }
    if (!hits.length && error) {
        // Fallback: Nominatim (only if Photon does not respond - Nominatim is not meant for search-as-you-type)
        try {
            const res = httpGet("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&limit=6&accept-language=" + encodeURIComponent(lang) + "&q=" + encodeURIComponent(text), 10);
            if (res.statusCode === 200) {
                const j = parseJson(res);
                hits = uniqueHits((Array.isArray(j) ? j : []).map(fromNominatim));
                error = "";
            }
        } catch (err) { /* stays on error */ }
    }
    if (error && !hits.length) throw new Error(srvMsg("srv.addressSearchUnavailable"));
    const data = { results: hits.slice(0, 6) };
    cacheSet(cacheKey, data);
    return data;
}

// lang: the language of the family (address search in the language of the family)
function reverse(lat, lon, lang) {
    if (!validCoords(lat, lon)) return { results: [] };
    const la = round6(lat), lo = round6(lon);
    const key = "pinnResidenceAddress:" + la.toFixed(5) + "," + lo.toFixed(5);
    lang = (String(lang || "").trim().slice(0, 2).toLowerCase()) || "en";
    const cacheKey = key + ":" + lang;
    const cached = cacheGet(cacheKey, SEARCH_TTL_MS);
    if (cached) return cached;
    let hits = [];
    try {
        const res = httpGet("https://photon.komoot.io/reverse?lang=" + photonLang(lang) + "&lat=" + la + "&lon=" + lo, 8);
        if (res.statusCode === 200) {
            const j = parseJson(res);
            hits = uniqueHits(((j && j.features) || []).map(fromPhoton));
        }
    } catch (err) { hits = []; }
    if (!hits.length || (hits[0].country === "DE" && !hits[0].state)) {
        try {
            const res = httpGet("https://nominatim.openstreetmap.org/reverse?format=jsonv2&addressdetails=1&zoom=18&accept-language=" + encodeURIComponent(lang) + "&lat=" + la + "&lon=" + lo, 10);
            if (res.statusCode === 200) {
                const j = parseJson(res);
                if (j && j.lat) {
                    const h = fromNominatim(j);
                    if (validCoords(h.lat, h.lon)) hits = [h].concat(hits);
                }
            }
        } catch (err) { /* ignore */ }
    }
    // Keep the device's coordinates (not those of the house number found)
    hits = hits.slice(0, 1).map(h => Object.assign({}, h, { lat: la, lon: lo }));
    const data = { results: hits };
    if (hits.length) cacheSet(key, data);
    return data;
}

// ---------------------------------------------------------------------------------------------
// Weather (QWeather v1, via the server) - the only weather source. The texts are always Simplified Chinese.
const FORECAST_DAYS = 30;        // QWeather daily: up to 30 days ahead
const HOURLY_DAYS = 9;           // the hourly endpoint covers 240 hours (about 10 days)
const PAST_KEEP_DAYS = 40;       // own history (the daily forecast is remembered day by day)
const DAY_MS = 24 * 60 * 60 * 1000;
const QWEATHER_DEFAULT_HOST = "https://api.qweather.com";
// Public weather settings for the app: never include the API key
function publicWeather(d) {
    const w = (d && d.weather && typeof d.weather === "object") ? d.weather : {};
    return {
        provider: "qweather",
        hasKey: !!String(w.apiKey || "").trim(),
        apiHost: String(w.apiHost || "").trim().replace(/\/+$/, ""),
    };
}
// Server-side weather settings with a safe default host
function weatherConfigOf(d) {
    const w = (d && d.weather && typeof d.weather === "object") ? d.weather : {};
    let host = String(w.apiHost || "").trim().replace(/\/+$/, "");
    if (!/^https:\/\/[a-z0-9][a-z0-9.-]*\.(qweather\.com|qweatherapi\.com)$/i.test(host)) host = QWEATHER_DEFAULT_HOST;
    return { apiHost: host, apiKey: String(w.apiKey || "").trim(), updatedAt: Number(w.updatedAt) || 0 };
}
function validQWeatherHost(value) {
    const h = String(value || "").trim().replace(/\/+$/, "");
    if (!h) return "";
    if (!/^https:\/\/[a-z0-9][a-z0-9.-]*\.(qweather\.com|qweatherapi\.com)$/i.test(h)) throw new Error(srvMsg("srv.qweatherHostInvalid"));
    return h;
}
// Dates of the weather (forecast boundary, past days): calendar days in China (UTC+8)
function isoDay(v) { return /^\d{4}-\d{2}-\d{2}$/.test(String(v || "")) ? String(v) : ""; }
function addDays(iso, n) {
    const p = iso.split("-").map(Number);
    const d = new Date(Date.UTC(p[0], p[1] - 1, p[2]) + n * DAY_MS);
    return d.toISOString().slice(0, 10);
}
function daysBetween(a, b) {
    const pa = a.split("-").map(Number), pb = b.split("-").map(Number);
    return Math.round((Date.UTC(pb[0], pb[1] - 1, pb[2]) - Date.UTC(pa[0], pa[1] - 1, pa[2])) / DAY_MS);
}
function todayIso() { return new Date(Date.now() + 8 * 60 * 60 * 1000).toISOString().slice(0, 10); }
// The place of the weather: the family's Home, otherwise the given coordinates (if valid)
function placeOf(familyId, fallbackLat, fallbackLon) {
    const home = familyId ? get(familyId) : null;
    if (home) return { lat: home.lat, lon: home.lon, label: home.city || home.title || "家", home: true };
    if (validCoords(fallbackLat, fallbackLon)) return { lat: Number(fallbackLat), lon: Number(fallbackLon), label: "", home: false };
    return null;
}

// ==========================================================
// QWeather v1: the requests and the answers
// ==========================================================
// The weather texts are always Simplified Chinese; "zh-hans" is the QWeather API language code for it.
function qwLang(familyId) {
    return "zh-hans";
}
function qwHttp(url, headers, timeout) {
    const res = $http.send({
        url: url, method: "GET", timeout: timeout || 14,
        headers: Object.assign({ "User-Agent": UA, "Accept": "application/json" }, headers || {}),
    });
    return { statusCode: res.statusCode, data: parseJson(res) };
}
// One request to QWeather. The path is "…/{lat}/{lon}" (this order, otherwise the service answers 404).
// A key with two dots is a JWT and only goes as bearer token, every other key as header; the query parameter
// is only tried when the header is not accepted (401). The language comes with every request - when the
// service does not accept it (400/422), the same request runs once more without it.
function qwFetch(cfg, path, lang) {
    const key = cfg.apiKey;
    if (!key) throw new Error(srvMsg("srv.forecastUnavailable"));
    const host = cfg.apiHost || QWEATHER_DEFAULT_HOST;
    const url = host + path + (lang ? (path.indexOf("?") >= 0 ? "&" : "?") + "lang=" + encodeURIComponent(lang) : "");
    const jwt = String(key).split(".").length === 3;
    const headers = jwt ? { "Authorization": "Bearer " + key } : { "X-QW-Api-Key": key };
    let r = qwHttp(url, headers, 14);
    if (r.statusCode === 401 && !jwt) r = qwHttp(url + (path.indexOf("?") >= 0 ? "&" : "?") + "key=" + encodeURIComponent(key), {}, 14);
    if ((r.statusCode === 400 || r.statusCode === 422) && lang) return qwFetch(cfg, path, "");
    if (r.statusCode !== 200 || !r.data) {
        const ed = r.data && r.data.error ? (r.data.error.title || r.data.error.detail || "") : "";
        throw new Error("QWeather HTTP " + r.statusCode + (ed ? (" (" + String(ed).slice(0, 60) + ")") : ""));
    }
    return r.data;
}
// A value of the service (a plain number or an object with a value)
function qwNum(v) {
    if (v == null || v === "") return null;
    if (typeof v === "object" && v.value != null) v = v.value;
    const n = Number(v);
    return isFinite(n) ? n : null;
}
function qwRound(v) {
    const n = qwNum(v);
    return n == null ? null : Math.round(n);
}
// Percentages and shares of the service are numbers between 0 and 1
function qwPct(v) {
    const n = qwNum(v);
    if (n == null) return null;
    return Math.round(n <= 1.0001 ? n * 100 : n);
}
// Wind speed in km/h (the app shows km/h, the service usually gives m/s)
function qwKmh(v) {
    const n = qwNum(v);
    if (n == null) return null;
    const unit = String((v && typeof v === "object" && v.unit) || "m/s").toLowerCase();
    let factor = 3.6;
    if (unit.indexOf("km") === 0) factor = 1;
    else if (unit.indexOf("mph") >= 0) factor = 1.609344;
    else if (unit.indexOf("kt") >= 0 || unit.indexOf("kn") >= 0) factor = 1.852;
    return Math.round(n * factor);
}
// The times of the service with localTime=true carry the local date and time of the place
function qwClock(iso) {
    const m = String(iso || "").match(/^(\d{4}-\d{2}-\d{2})T(\d{2}):(\d{2})/);
    if (!m) return { date: "", hm: "", hour: 0 };
    return { date: m[1], hm: m[2] + ":" + m[3], hour: Number(m[2]) };
}
// The weather codes of QWeather as the codes of the app (WMO). "999" (unknown) stays empty.
const QW_WMO = {
    "100": 0, "150": 0, "101": 1, "102": 2, "103": 1, "104": 3,
    "300": 80, "301": 80, "302": 95, "303": 95, "304": 96, "305": 61, "306": 63, "307": 65, "308": 65, "309": 51,
    "310": 65, "311": 65, "312": 65, "313": 66, "314": 61, "315": 65, "316": 65, "317": 65, "318": 65, "399": 63,
    "400": 71, "401": 73, "402": 75, "403": 75, "404": 66, "405": 66, "406": 80, "407": 80, "408": 71, "409": 73, "410": 75, "499": 71,
    "900": 0, "901": 3,
};
for (let c = 500; c <= 515; c++) QW_WMO[String(c)] = 45;   // fog and haze (500-515)
function qwCodeToWmo(code) {
    const c = String(code == null ? "" : code);
    if (!c || c === "999") return null;
    return Object.prototype.hasOwnProperty.call(QW_WMO, c) ? QW_WMO[c] : null;
}
// The date of a day of the forecast: the day starts in the evening before (the service gives the start of the
// night in the time zone of the place), so the daytime part decides the date.
function qwDayDate(row) {
    const day = row || {};
    const start = String(day.forecastStartTime || "");
    const dayTime = String((day.daytime && day.daytime.forecastStartTime) || "");
    let d = start.slice(0, 10);
    const d2 = dayTime.slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(d2) && d2 !== d && Number(dayTime.slice(11, 13)) < 12) d = d2;
    return /^\d{4}-\d{2}-\d{2}$/.test(d) ? d : "";
}
// The wind direction of a day (daytime first, then the night)
function qwDirection(day, night) {
    const dirs = [day && day.wind && day.wind.direction, night && night.wind && night.wind.direction];
    for (let i = 0; i < dirs.length; i++) {
        if (dirs[i] && dirs[i].degree != null && isFinite(Number(dirs[i].degree))) {
            return Math.round(((Number(dirs[i].degree) % 360) + 360) % 360);
        }
    }
    return null;
}
// One day of the forecast: { date, code, max, min, rain, mm, wind, gusts, direction, uv, sunrise, sunset }
function qwDayRow(d) {
    const day = (d && d.daytime) || {}, night = (d && d.nighttime) || {};
    const c1 = day.condition || {}, c2 = night.condition || {};
    const p1 = day.precipitation || {}, p2 = night.precipitation || {};
    const mm1 = qwNum(p1.amount), mm2 = qwNum(p2.amount);
    const probs = [qwPct(p1.probability), qwPct(p2.probability)].filter(v => v != null);
    const winds = [qwKmh(day.wind && day.wind.speed), qwKmh(night.wind && night.wind.speed)].filter(v => v != null);
    const gusts = [qwKmh(day.windGustMax), qwKmh(night.windGustMax)].filter(v => v != null);
    const code = c1.code != null ? c1.code : (c2.code != null ? c2.code : null);
    return {
        date: qwDayDate(d),
        code: code ? qwCodeToWmo(code) : null,
        max: qwRound(d.temperatureMax != null ? d.temperatureMax : day.temperatureMax),
        min: qwRound(d.temperatureMin != null ? d.temperatureMin : night.temperatureMin),
        feelsMax: null,
        feelsMin: null,
        rain: probs.length ? Math.max.apply(null, probs) : null,
        mm: (mm1 == null && mm2 == null) ? null : Math.round(((mm1 || 0) + (mm2 || 0)) * 10) / 10,
        rainHours: null,
        wind: winds.length ? Math.max.apply(null, winds) : null,
        gusts: gusts.length ? Math.max.apply(null, gusts) : null,
        direction: qwDirection(day, night),
        uv: qwRound(d.uvIndexMax),
        sun: null,
        sunrise: d.astro ? qwClock(d.astro.sunrise).hm : "",
        sunset: d.astro ? qwClock(d.astro.sunset).hm : "",
    };
}
// The weather right now: { temp, feels, code, uv, wind, humidity }
function qwCurrentRow(nowD) {
    const cur = nowD || {};
    const cond = cur.condition || {};
    return {
        temp: qwRound(cur.temp != null ? cur.temp : cur.temperature),
        feels: qwRound(cur.feelsLike),
        code: cond.code != null ? qwCodeToWmo(cond.code) : null,
        uv: qwRound(cur.uvIndex != null ? cur.uvIndex : cur.uvIndexMax),
        wind: qwKmh(cur.wind && cur.wind.speed),
        humidity: qwPct(cur.humidity),
    };
}
// One warning of the weather service (flat, so that the app can show it without knowing the service)
function qwAlertRow(a) {
    if (!a) return null;
    const ev = a.eventType || {};
    const mt = a.messageType || {};
    const col = a.color || {};
    return Object.assign({}, a, {
        title: a.headline || a.title || ev.name || "",
        text: a.description || a.text || a.criteria || "",
        event: ev.name || a.event || "",
        eventCode: ev.code || a.eventCode || "",
        colorCode: String(col.code || a.colorCode || "").toLowerCase(),
        colorHex: (col.red != null) ? ("rgb(" + col.red + "," + col.green + "," + col.blue + ")") : "",
        state: mt.code || a.state || "",
        sender: a.senderName || a.sender || "",
        severity: a.severity || "",
        effective: a.effectiveTime || a.start || "",
        expire: a.expireTime || a.end || "",
        issued: a.issuedTime || "",
    });
}
// Who the data is from (the service asks for it: it has to be shown with the data)
function qwAttributionText(meta) {
    const list = meta && Array.isArray(meta.attributions) ? meta.attributions.map(a => String(a || "")).filter(Boolean) : [];
    return list.length ? ("QWeather · " + list.join(" · ")) : "QWeather";
}

// The daily forecast of a place (cached for 15 minutes)
function qwDailyRows(rl, ro, cfg, familyId, days) {
    const n = days || FORECAST_DAYS;
    const lang = qwLang(familyId);
    const key = "pinnWeatherQwDaily:" + rl + "," + ro + ":" + n + ":" + cfg.updatedAt + ":" + lang;
    const cached = cacheGet(key, WEATHER_TTL_MS);
    if (cached) return cached;
    const j = qwFetch(cfg, "/weather/v1/daily/" + rl + "/" + ro + "?days=" + n + "&localTime=true", lang);
    const rows = (Array.isArray(j.days) ? j.days : []).map(d => qwDayRow(d || {})).filter(r => r && r.date).slice(0, n);
    cacheSet(key, rows);
    return rows;
}
// Everything of one place: current weather, forecast, air quality, warnings
function qwWeather(rl, ro, cfg, familyId) {
    const lang = qwLang(familyId);
    const key = "pinnWeatherQw:" + rl + "," + ro + ":" + cfg.updatedAt + ":" + lang;
    const cached = cacheGet(key, WEATHER_TTL_MS);
    if (cached) return cached;
    const curJ = qwFetch(cfg, "/weather/v1/current/" + rl + "/" + ro + "?localTime=true", lang);
    const current = qwCurrentRow(curJ.now || curJ.current || curJ);
    const days = qwDailyRows(rl, ro, cfg, familyId, FORECAST_DAYS);
    if (current.temp == null || !days.length) throw new Error("QWeather returned incomplete weather data");
    // The air quality and the warnings are extras: if the service does not answer them, the app shows less.
    let aqi = null;
    try {
        const aq = qwFetch(cfg, "/airquality/v1/current/" + rl + "/" + ro, lang);
        if (aq && (Array.isArray(aq.indexes) || Array.isArray(aq.pollutants))) {
            aqi = { indexes: Array.isArray(aq.indexes) ? aq.indexes : [], pollutants: Array.isArray(aq.pollutants) ? aq.pollutants : [] };
        }
    } catch (err) { console.log("[Home] Air quality not available: " + err.message); }
    let warnings = [];
    let attribution = qwAttributionText(curJ.metadata);
    try {
        const al = qwFetch(cfg, "/weatheralert/v1/current/" + rl + "/" + ro + "?localTime=true", lang);
        const list = Array.isArray(al) ? al : (Array.isArray(al.alerts) ? al.alerts : []);
        warnings = list.map(qwAlertRow).filter(a => {
            if (!a) return false;
            const s = String(a.state || "").toLowerCase();
            return s !== "cancel" && s !== "cancelled" && s !== "canceled";
        }).slice(0, 4);
        const meta = (al && al.metadata) || null;
        if (meta && Array.isArray(meta.attributions) && meta.attributions.length && attribution === "QWeather") attribution = qwAttributionText(meta);
    } catch (err) { console.log("[Home] Weather warnings not available: " + err.message); }
    const data = { current: current, days: days, aqi: aqi, warnings: warnings, attribution: attribution };
    cacheSet(key, data);
    return data;
}

// ==========================================================
// The days before today: QWeather has no history, so the daily forecast is remembered day by day
// ==========================================================
function pastKey(rl, ro) { return "pinnWxPast:" + rl + "," + ro; }
function pastRead(rl, ro) {
    try { const v = $app.store().get(pastKey(rl, ro)); return (v && typeof v === "object") ? v : {}; } catch (e) { return {}; }
}
function pastWrite(rl, ro, map) {
    try { $app.store().set(pastKey(rl, ro), map); } catch (e) { /* no store */ }
}
// The forecast of today becomes the weather of the day when it is over
function pastRemember(rl, ro, rows) {
    const map = pastRead(rl, ro);
    const today = todayIso();
    (rows || []).forEach(r => {
        if (!r || !r.date || r.date > today) return;
        map[r.date] = { date: r.date, mm: r.mm == null ? 0 : r.mm, max: r.max == null ? null : r.max, min: r.min == null ? null : r.min, code: r.code == null ? null : r.code };
    });
    const keys = Object.keys(map).sort();
    while (keys.length > PAST_KEEP_DAYS) { delete map[keys.shift()]; }
    pastWrite(rl, ro, map);
    return map;
}
// The days before today: { date, mm, max, min }
function pastRows(rl, ro) {
    const map = pastRead(rl, ro);
    const today = todayIso();
    return Object.keys(map).sort().filter(d => d < today).map(d => map[d]).filter(r => r && r.date);
}

// -> { city, home, source "qweather", current { temp, feels, code, uv, wind, humidity }, days [day rows],
//      past [{ date, mm, max, min }], pastSince, aqi, warnings, attribution } or { noPlace: true }.
// Also called by the add-on "Health" and by the smart home.
function weather(familyId, fallbackLat, fallbackLon) {
    const pl = placeOf(familyId, fallbackLat, fallbackLon);
    if (!pl) return withFormerNames({ noPlace: true });
    // round to ~1 km: same cache for everyone, and the weather does not need to be more exact
    const rl = Math.round(pl.lat * 100) / 100, ro = Math.round(pl.lon * 100) / 100;
    const d = familyId ? (readData(loadRec(familyId)) || {}) : {};
    const cfg = weatherConfigOf(d);
    if (!cfg.apiKey) throw new Error(srvMsg("srv.forecastUnavailable"));
    const qw = qwWeather(rl, ro, cfg, familyId);
    // the days before today come from the forecast of the past days
    pastRemember(rl, ro, qw.days);
    const past = pastRows(rl, ro);
    const data = {
        source: "qweather",
        city: pl.label, home: pl.home,
        current: qw.current,
        days: qw.days,
        past: past,
        pastSince: past.length ? past[0].date : "",
        aqi: qw.aqi,
        warnings: qw.warnings,
        attribution: qw.attribution,
    };
    // a copy: the cached object stays as it is
    return withFormerNames(JSON.parse(JSON.stringify(data)));
}

// ==========================================================
// The hourly course of a day (only on request: tap on a day in the weather view)
// ==========================================================
function qwHourly(rl, ro, day, diff, cfg, familyId) {
    if (diff < 0 || diff > HOURLY_DAYS) return null;
    const key = "pinnWeatherQwDay:" + rl + "," + ro + ":" + day + ":" + cfg.updatedAt + ":" + qwLang(familyId);
    const cached = cacheGet(key, 30 * 60 * 1000);
    if (cached) return cached;
    const hours = Math.min(240, Math.max(24, (diff + 1) * 24));
    const j = qwFetch(cfg, "/weather/v1/hourly/" + rl + "/" + ro + "?hours=" + hours + "&localTime=true", qwLang(familyId));
    const rows = [];
    (Array.isArray(j.hours) ? j.hours : (Array.isArray(j.hourly) ? j.hourly : [])).forEach(h => {
        const t = qwClock(h && h.forecastTime);
        if (t.date !== day) return;
        const cond = (h && h.condition) || {};
        const pr = (h && h.precipitation) || {};
        const mm = qwNum(pr.amount);
        rows.push({
            h: ("0" + t.hour).slice(-2),
            temp: qwRound(h && h.temperature),
            feels: qwRound(h && h.feelsLike),
            rain: pr.probability != null ? qwPct(pr.probability) : (mm > 0 ? 60 : 0),
            mm: mm == null ? null : Math.round(mm * 10) / 10,
            code: cond.code != null ? qwCodeToWmo(cond.code) : null,
            wind: qwKmh(h && h.wind && h.wind.speed),
            isDay: t.hour >= 7 && t.hour <= 18,
        });
    });
    if (!rows.length) return null;
    const data = { date: day, hours: rows };
    cacheSet(key, data);
    return data;
}

function weatherDay(familyId, date, lat, lon) {
    const day = isoDay(date);
    if (!day) throw new Error(srvMsg("srv.invalidDate"));
    const custom = validCoords(lat, lon);
    let pl = null;
    if (custom) pl = { lat: Number(lat), lon: Number(lon) };
    else pl = placeOf(familyId);
    if (!pl) return { noPlace: true, hours: [] };
    const today = todayIso();
    const diff = daysBetween(today, day);
    if (diff < -1 || diff > FORECAST_DAYS) return { hours: [], outOfRange: true };
    const rl = Math.round(pl.lat * 100) / 100, ro = Math.round(pl.lon * 100) / 100;
    if (familyId) {
        try {
            const cfg = weatherConfigOf(readData(loadRec(familyId)) || {});
            if (cfg.apiKey && diff >= 0 && diff <= HOURLY_DAYS) {
                const qw = qwHourly(rl, ro, day, diff, cfg, familyId);
                if (qw) return qw;
            }
        } catch (err) {
            console.log("[Home] Hourly forecast not available: " + err.message);
        }
    }
    // Past days and days the hourly endpoint does not reach any more: the app shows the day without hours.
    return { hours: [], outOfRange: diff < 0 || diff > HOURLY_DAYS };
}

// ==========================================================
// Holiday weather (packing list with destination and period): the forecast of the destination
// ==========================================================
// -> { from, until, days [rows with source "forecast" (former "prognose"), uncertain], forecastError, forecastUntil }
// or { …, over: true }. Beyond the forecast of the service there are no typical values any more (QWeather
// has no archive) - the app then shows the trip without values for the far days.
function tripWeather(familyId, lat, lon, fromValue, until) {
    if (!validCoords(lat, lon)) throw new Error(srvMsg("srv.destinationNoCoords"));
    const from = isoDay(fromValue), to = isoDay(until) || isoDay(fromValue);
    if (!from || !to || to < from) throw new Error(srvMsg("srv.chooseValidPeriod"));
    if (daysBetween(from, to) > 60) throw new Error(srvMsg("srv.periodTooLong"));
    const today = todayIso();
    if (to < today) return { from: from, until: to, days: [], over: true };
    const last = addDays(today, FORECAST_DAYS - 1);
    const start = from < today ? today : from;
    const d = familyId ? (readData(loadRec(familyId)) || {}) : {};
    const cfg = weatherConfigOf(d);
    if (!cfg.apiKey) throw new Error(srvMsg("srv.forecastUnavailable"));
    let days = [];
    let error = "";
    if (start <= last) {
        const fEnd = to < last ? to : last;
        const rl = Math.round(lat * 100) / 100, ro = Math.round(lon * 100) / 100;
        days = qwDailyRows(rl, ro, cfg, familyId, FORECAST_DAYS)
            .filter(r => r && r.date >= start && r.date <= fEnd)
            .map(r => Object.assign({}, r, { source: "forecast", uncertain: daysBetween(today, r.date) >= 7 }));
    }
    // Further ahead than the forecast of the service: there are no typical values any more.
    if (addDays(last, 1) <= to) error = srvMsg("srv.typicalUnavailable");
    return { from: from, until: to, days: days, forecastError: error, forecastUntil: last };
}

// ==========================================================
// Further cities for the weather view (the server keeps them for the whole family)
// ==========================================================
function weatherPlaces(familyId) {
    const d = readData(loadRec(familyId)) || {};
    const w = (d.weather && typeof d.weather === "object") ? d.weather : {};
    const list = Array.isArray(w.places) ? w.places : [];
    return list.map(p => ({
        id: String(p.id != null ? p.id : ""),
        title: p.title || "", addition: p.addition || "",
        lat: p.lat == null ? null : Number(p.lat), lon: p.lon == null ? null : Number(p.lon),
        country: p.country || "",
    })).filter(p => p.title);
}
function saveWeatherPlaces(familyId, list) {
    const d = readData(loadRec(familyId)) || {};
    const w = (d.weather && typeof d.weather === "object") ? Object.assign({}, d.weather) : {};
    w.places = list;
    d.weather = w;
    d.revision = Date.now();
    writeData(familyId, d);
    return list;
}
// A new city (admins only)
function addWeatherPlace(e, body) {
    const familyId = requireAdmin(e);
    const b = bodyOf(body);
    const lat = Number(b.lat), lon = Number(b.lon);
    if (!validCoords(lat, lon)) throw new Error(srvMsg("srv.chooseAddressSuggestion"));
    const title = cleanText(b.title, 120);
    if (!title) throw new Error(srvMsg("srv.chooseAddressSuggestion"));
    const id = b.id ? String(b.id) : (String(round6(lat)) + "," + String(round6(lon)));
    const place = {
        id: id, title: title, addition: cleanText(b.addition, 160),
        lat: round6(lat), lon: round6(lon), country: cleanText(b.country, 2).toUpperCase(),
    };
    const list = weatherPlaces(familyId).filter(p => String(p.id) !== id);
    list.push(place);
    return saveWeatherPlaces(familyId, list);
}
// A city removed (admins only)
function removeWeatherPlace(e, body) {
    const familyId = requireAdmin(e);
    const b = bodyOf(body);
    const id = String(b.id || "");
    return saveWeatherPlaces(familyId, weatherPlaces(familyId).filter(p => String(p.id) !== id));
}

// ---------------------------------------------------------------------------------------------
// School holidays (OpenHolidays API, via the server, cached per federal state and year)
// ---------------------------------------------------------------------------------------------
function nameOf(arr) {
    if (!Array.isArray(arr) || !arr.length) return "";
    const de = arr.find(n => n && String(n.language).toUpperCase() === "DE") || arr[0];
    return cleanText(de && de.text, 80);
}
// -> { state, year, schoolHolidays [{ name, from, until }], revision, old? (stale copy) }
// Cache file pb_data/pinn_holidays/DE-<state>_<year>.json { ts, schoolHolidays } (until 2.0.0 "ferien" with von/bis – still read)
function cachedHolidays(c) {
    const list = c && (Array.isArray(c.schoolHolidays) ? c.schoolHolidays : (Array.isArray(c.ferien) ? c.ferien : null));
    return list ? list.map(h => ({ name: h.name, from: h.from || h.von, until: h.until || h.bis })) : null;
}
function schoolHolidays(state, year) {
    const bl = stateCode(state);
    const y = parseInt(year, 10);
    if (!bl) return { state: "", year: y, schoolHolidays: [] };
    if (!(y >= 2000 && y <= 2100)) throw new Error(srvMsg("srv.invalidYear"));
    ensureHolidaysDir();
    const path = HOLIDAYS_DIR + "/DE-" + bl + "_" + y + ".json";
    const cached = readJsonFile(path);
    const cachedList = cachedHolidays(cached);
    const ttl = cachedList && cachedList.length ? HOLIDAYS_TTL_MS : HOLIDAYS_EMPTY_TTL_MS;
    if (cachedList && Date.now() - Number(cached.ts || 0) < ttl) {
        return { state: bl, year: y, schoolHolidays: cachedList, revision: cached.ts };
    }
    // do not retry on every call if the service is currently not responding
    const lockKey = "pinnHolidaysAttempt:" + bl + ":" + y;
    if (cacheGet(lockKey, 30 * 60 * 1000) && cached) {
        return { state: bl, year: y, schoolHolidays: cachedList || [], revision: cached.ts, old: true };
    }
    cacheSet(lockKey, true);
    try {
        const url = "https://openholidaysapi.org/SchoolHolidays?countryIsoCode=DE&languageIsoCode=DE" +
            "&subdivisionCode=DE-" + bl + "&validFrom=" + y + "-01-01&validTo=" + y + "-12-31";
        const res = httpGet(url, 15);
        if (res.statusCode !== 200) throw new Error("Status " + res.statusCode);
        const j = parseJson(res);
        const list = (Array.isArray(j) ? j : []).map(h => ({
            name: nameOf(h.name) || "Ferien",
            from: String(h.startDate || "").slice(0, 10),
            until: String(h.endDate || h.startDate || "").slice(0, 10),
        })).filter(h => /^\d{4}-\d{2}-\d{2}$/.test(h.from) && /^\d{4}-\d{2}-\d{2}$/.test(h.until) && h.until >= h.from);
        list.sort((a, b) => a.from < b.from ? -1 : a.from > b.from ? 1 : 0);
        const out = { ts: Date.now(), schoolHolidays: list };
        writeJsonFile(path, out);
        return { state: bl, year: y, schoolHolidays: list, revision: out.ts };
    } catch (err) {
        console.log("[Home] School holidays " + bl + " " + y + " not loaded: " + err.message);
        if (cached) return { state: bl, year: y, schoolHolidays: cachedList || [], revision: cached.ts, old: true };
        throw new Error(srvMsg("srv.schoolHolidaysUnavailable"));
    }
}

module.exports = {
    COL, COUNTRIES, FORMER_KEYS, ensureSchema, get, optionsOf, info, save, setOptions, setWeatherConfig, remove, suggest, reverse, weather, weatherDay, tripWeather, weatherPlaces, addWeatherPlace, removeWeatherPlace, schoolHolidays, stateCode,
};

// Former German export names, kept so that add-ons written before 1.193.0 keep working (see MIGRATION-2.0.md).
Object.assign(module.exports, {
    LAENDER: module.exports.COUNTRIES
});
