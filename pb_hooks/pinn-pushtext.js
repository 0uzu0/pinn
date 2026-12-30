// pb_hooks/pinn-pushtext.js
// Not a *.pb.js file -> PocketBase does NOT load it as a hook by itself, it is only included with require().
//
// Push texts of the server in Chinese and matching the household type (family or flat share).
//
// Every push of the server goes through pinn-push.js#notifyUserDetailed. There each message is rewritten once per
// recipient with localize(userId, msg) - before it goes into the queue for the phone and under the notification bell.
// This fork ships Chinese only: text(key, values) builds the Chinese text of a "push." key, and every recipient gets
// Chinese texts. The German patterns of the old texts stay (DE_GROUPS) for add-ons and older modules that still send
// German texts; they are translated into Chinese. Chinese texts built from the same keys are recognised again by
// patterns made from the Chinese source texts (zhTables) and rewritten for the household type.
//
// The texts are in pb_public/i18n/zh.i18n.js. Plural forms and placeholders are filled by pinn-textcore.js - the same
// table the app uses. A flat share uses the variant "<key>#wg" of the language file (created by
// .github/scripts/i18n-keys.js from the TERMS of js/languages.js).
//
//  - Language: Chinese only; langOfUser and langOfFamily always return "zh".
//  - Household type: from the family settings (key "housing": 'family' or 'shared_flat'; until 2.0.0 "wohnform":
//    'familie' or 'wg'). Only this one field is read
//    via SQL (json_extract), not the big family data; the result stays cached until the family data changes.
//  - Freely entered content (names, event titles, note texts, addresses) stays unchanged. Whatever matches no
//    pattern stays as it is (Chinese, German, or already translated by the module itself) - an unknown message is never lost.
//    For a flat share such texts still get the Chinese flat share terms (applyTerms, same rules as TERMS in js/languages.js).

const LANG = "zh";

// ---------------------------------------------------------------------------------------------
// Language and household type of the recipient
// ---------------------------------------------------------------------------------------------
function langOfUser(userRec) { return LANG; }

// Language of a family: Chinese only (texts the server writes for the whole family, e.g. the assignment line of
// household tasks). No profile lookup or cache needed.
function langOfFamily(familyId) { return LANG; }

const WF_KEY = "pinnLivingType:";
// -> "family" | "shared_flat"
function livingTypeOf(familyId) {
    if (!familyId) return "family";
    let stamp = "";
    try { stamp = require(`${__hooks}/pinn-users.js`).familyDataStamp(familyId); } catch (e) { stamp = ""; }
    try {
        const raw = $app.store().get(WF_KEY + familyId);
        if (raw) {
            const c = JSON.parse(String(raw));
            if (c && c.s === stamp && stamp) return c.w === "shared_flat" ? "shared_flat" : "family";
        }
    } catch (e) { /* read again */ }
    let w = "";
    try {
        // In the area "settings" (pinn-areas.js); data not rewritten yet still has the former key
        const areas = require(`${__hooks}/pinn-areas.js`);
        w = areas.fieldText(familyId, "settings", "housing") || areas.fieldText(familyId, "settings", "wohnform");
    } catch (e) {
        // SQLite without JSON functions (should not exist): read the family data once
        try { w = String((require(`${__hooks}/pinn-users.js`).loadFamilyDataFor(familyId) || {}).housing || ""); } catch (e2) { w = ""; }
    }
    w = require(`${__hooks}/pinn-former.js`).value("housing", w) === "shared_flat" ? "shared_flat" : "family";
    try { $app.store().set(WF_KEY + familyId, JSON.stringify({ s: stamp, w: w })); } catch (e) { /* never mind */ }
    return w;
}

// ---------------------------------------------------------------------------------------------
// Flat share terms for texts without a text key (same rules as the app: js/languages.js → TERMS)
// ---------------------------------------------------------------------------------------------
const FAM_EMOJI = /\uD83D\uDC68\u200D\uD83D\uDC69\u200D\uD83D\uDC67(?:\u200D\uD83D\uDC66)?/g;
const WG_EMOJI = "\uD83E\uDDD1\u200D\uD83E\uDD1D\u200D\uD83E\uDDD1";
// Chinese flat share terms (same rules as the app: js/languages.js -> TERMS.zh)
const TERMS = {
    zh: { keep: /家庭医生/g, rules: [
        [/家庭成员/g, "室友"],
        [/全家/g, "整个合租"],
        [/家庭/g, "合租"],
    ] },
};
const TERM_HINT = /\u5BB6\u5EAD|\u5168\u5BB6|\uD83D\uDC68\u200D\uD83D\uDC69/;
function applyTerms(s, lang) {
    // Chinese terms only; lang stays in the signature for existing callers.
    const T = TERMS.zh;
    if (!s || !TERM_HINT.test(s)) return s;
    const kept = [];
    s = s.replace(T.keep, m => { kept.push(m); return "\u0001" + (kept.length - 1) + "\u0002"; });
    for (let i = 0; i < T.rules.length; i++) s = s.replace(T.rules[i][0], T.rules[i][1]);
    s = s.replace(FAM_EMOJI, WG_EMOJI);
    if (kept.length) s = s.replace(/\u0001(\d+)\u0002/g, (m, i) => kept[+i]);
    return s;
}
// ---------------------------------------------------------------------------------------------
// Language files (pb_public/i18n/zh.i18n.js) – only the keys "push.…" are kept
// ---------------------------------------------------------------------------------------------
const CORE = require(`${__hooks}/pinn-textcore.js`);
const PREFIX = "push.";
// Inside the container pb_public is /pb_public; next to the hooks for tests and other set-ups
const I18N_DIRS = ["/pb_public/i18n", `${__hooks}/../pb_public/i18n`];
const STORE_KEY = "pinnPushTexts:" + LANG;
let LOADED = {};   // per JavaScript engine of PocketBase; the shared app store keeps it for the others

function bytesText(raw) {
    try {
        if (typeof toString === "function") {
            const t = toString(raw);
            if (typeof t === "string" && t.indexOf("[object") !== 0) return t;
        }
    } catch (e) { /* fall back */ }
    return String(raw || "");
}
function readLangFile(code) {
    for (let i = 0; i < I18N_DIRS.length; i++) {
        try { return bytesText($os.readFile(I18N_DIRS[i] + "/" + code + ".i18n.js")); } catch (e) { /* next place */ }
    }
    return "";
}
// The language file is a script: window.PINN_I18N.keys("<code>", { … }). It is run with a stand-in window.
function parseLangFile(src) {
    let data = null;
    if (!src) return null;
    const win = { PINN_I18N: { keys: (c, d) => { data = d; } } };
    try { (new Function("window", src))(win); } catch (e) { console.log("[Push] Language file not readable: " + e.message); return null; }
    if (!data || typeof data !== "object") return null;
    const out = {};
    for (const k in data) if (Object.prototype.hasOwnProperty.call(data, k) && k.indexOf(PREFIX) === 0) out[k] = data[k];
    return out;
}
function texts() {
    if (LOADED[LANG]) return LOADED[LANG];
    let t = null;
    try { const raw = $app.store().get(STORE_KEY); if (raw) t = JSON.parse(String(raw)); } catch (e) { t = null; }
    if (!t) {
        t = parseLangFile(readLangFile(LANG));
        if (t && Object.keys(t).length) { try { $app.store().set(STORE_KEY, JSON.stringify(t)); } catch (e) { /* never mind */ } }
        else t = {};
    }
    LOADED[LANG] = t;
    return t;
}
// Forget the cached texts (after an update of the language files without a restart, and for tests)
function resetTexts() {
    LOADED = {};
    ZH_CACHE = null;
    try { $app.store().remove(STORE_KEY); } catch (e) { /* never mind */ }
}

// Chinese text of a key; null if the key does not exist. The language code is ignored (Chinese only).
// wg = flat share: the variant "<key>#wg" wins.
function tk(code, key, vals, wg) {
    const t = texts();
    const e = wg && t[key + "#wg"] !== undefined ? t[key + "#wg"] : t[key];
    return e !== undefined ? CORE.text(e, LANG, vals || {}) : null;
}

// ---------------------------------------------------------------------------------------------
// Patterns of the German texts (before 2.0.0 the modules sent German; add-ons may still do so)
// A rule is [pattern, key, values] – values name the placeholders of the text:
//   "<n>" = part n unchanged (names, titles …) · "{n}" = part n, translated as well (if a pattern fits)
//   "[n]" = part n as a list of names („A, B und C“) · a number = fixed value (e.g. n: 1)
// Instead of key and values a function (g, h) may build the text: h.k(key, values), h.t(part), h.names(part).
// The first group whose tag fits is used; then the patterns that apply everywhere (SHARED).
// ---------------------------------------------------------------------------------------------
const WEEKDAYS = { So: "push.wd.sun", Mo: "push.wd.mon", Di: "push.wd.tue", Mi: "push.wd.wed", Do: "push.wd.thu", Fr: "push.wd.fri", Sa: "push.wd.sat" };

// Words and phrases that also appear as part of other texts (valid everywhere)
const EXACT = {
    "Morgen": "push.word.tomorrowCap",
    "heute": "push.word.today",
    "morgen": "push.word.tomorrow",
    "Zuhause": "push.word.home",
    "Ohne Titel": "push.word.untitled",
    "Standort noch unbekannt": "push.word.locationUnknown",
    "Standort bekannt": "push.word.locationKnown",
    "heute Morgen": "push.word.thisMorning",
    "heute Mittag": "push.word.thisLunchtime",
    "heute Nachmittag": "push.word.thisAfternoon",
    "heute Abend": "push.word.thisEvening",
    "Jemand": "push.word.someone",
    "Der Hilferuf": "push.word.callForHelp",
    "Dein Einkauf": "push.word.yourShopping",
    "Ein Ausgleich": "push.word.aSettlement",
    "Neue Umfrage": "push.word.newPoll",
    "Countdown": "push.word.countdown",
};

// Patterns valid everywhere (date, time, duration …)
const SHARED = [
    [/^(So|Mo|Di|Mi|Do|Fr|Sa), (\d\d)\.(\d\d)\.(?: (\d\d:\d\d))?$/, (g, h) => {
        const v = { wd: h.k(WEEKDAYS[g[1]]), d: Number(g[2]), m: Number(g[3]), time: g[4] || "" };
        return h.k(g[4] ? "push.date.weekdayTime" : "push.date.weekday", v);
    }],
    [/^(\d\d)\.(\d\d)\.(\d{4})$/, "push.date.full", { d: "<1>", m: "<2>", y: "<3>" }],
    [/^(\d\d:\d\d) Uhr$/, "push.time", { time: "<1>" }],
    [/^In (\d+) Minuten$/, "push.inMinutes", { n: "<1>" }],
    [/^In ([\d.]+) Stunden?$/, "push.inHours", { n: "<1>" }],
    [/^Morgen, ([^·]+)$/, "push.tomorrowComma", { when: "{1}" }],
    [/^in (\d+) Tagen$/, "push.inDays", { n: "<1>" }],
    [/^(\d+) Std\. (\d+) Min\.$/, "push.durHM", { h: "<1>", m: "<2>" }],
    [/^(\d+) Min\.$/, "push.durMin", { n: "<1>" }],
];

// Patterns per kind of message (tag)
const DE_GROUPS = [
    // --- Test message (Settings → Notifications) ---
    { tag: /^test$/, rules: [
        [/^Hallo (.+)! 👋$/, "push.test.hello", { name: "<1>" }],
        [/^Benachrichtigungen von pinn\. kommen auf diesem Gerät an\.$/, "push.test.arrives", {}],
    ] },
    // --- Event reminder ---
    { tag: /^event-/, rules: [
        [/^(.+) um (\d\d:\d\d)$/, "push.event.at", { title: "<1>", time: "<2>" }],
        [/^mit ([^·]+)$/, "push.event.with", { names: "[1]" }],
    ] },
    // --- Daily summary ---
    { tag: /^daily-/, rules: [
        [/^Guten Morgen, (.+)!$/, "push.daily.morning", { name: "<1>" }],
        [/^Hallo, (.+)!$/, "push.daily.hello", { name: "<1>" }],
        [/^Guten Abend, (.+)!$/, "push.daily.evening", { name: "<1>" }],
        [/^Heute steht für dich nichts im Kalender\.$/, "push.daily.nothing", {}],
        [/^([^·]*) \((\d+)x nicht erledigt\)$/, "push.daily.notDone", { task: "<1>", n: "<2>" }],
        [/^Mittag: ([^·]+)$/, "push.daily.lunch", { meal: "{1}" }],
        [/^Abend: ([^·]+)$/, "push.daily.dinner", { meal: "{1}" }],
    ] },
    // --- New assignment (event/task) ---
    { tag: /^assignment-/, rules: [
        [/^Neue Aufgabe für dich$/, "push.assign.task", {}],
        [/^Neuer Termin für dich$/, "push.assign.event", {}],
        [/^fällig ([^·]+)$/, "push.assign.due", { when: "{1}" }],
        [/^von ([^·]+)$/, "push.assign.from", { name: "<1>" }],
    ] },
    // --- Children: task done / everything done ---
    { tag: /^child-/, rules: [
        [/^(.+) hat eine Aufgabe erledigt ✅$/, "push.kid.taskDone", { name: "<1>" }],
        [/^(.+) hat alles geschafft! 🏆$/, "push.kid.allDone", { name: "<1>" }],
        [/^Alle Aufgaben bis jetzt sind erledigt\.$/, "push.kid.allSoFar", {}],
        [/^Alle Aufgaben bis jetzt sind erledigt – zuletzt „([\s\S]*)“\.$/, "push.kid.allSoFarLast", { task: "<1>" }],
        [/^Alle Aufgaben für jetzt sind erledigt – zuletzt „([\s\S]*)“\.$/, "push.kid.allNowLast", { task: "<1>" }],
        [/^Alle Aufgaben für (heute Morgen|heute Mittag|heute Nachmittag|heute Abend) sind erledigt – zuletzt „([\s\S]*)“\.$/, "push.kid.allPeriodLast", { period: "{1}", task: "<2>" }],
    ] },
    // --- Someone has done all tasks ---
    { tag: /^all-done-/, rules: [
        [/^(.+) hat alle Aufgaben erledigt 🎉$/, "push.allDone.title", { name: "<1>" }],
        [/^Alle Aufgaben bis jetzt sind abgehakt – zuletzt „([\s\S]*)“\.$/, "push.allDone.lastChecked", { task: "<1>" }],
    ] },
    // --- New pinn. version for the admins who may install updates (pinn-system.js#updateHinweise) ---
    { tag: /^update-/, rules: [
        [/^pinn\. (\S+) ist da$/, "push.update.title", { version: "<1>" }],
        [/^Installiert ist (\S+)\. Antippen, um das Update unter Einstellungen → System zu installieren\.$/, "push.update.text", { installed: "<1>" }],
    ] },
    // --- SOS ---
    { tag: /^sos-/, rules: [
        [/^SOS: (.+) braucht Hilfe!$/, "push.sos.title", { name: "{1}" }],
        [/^Erneuter Hilferuf: (.+) braucht Hilfe!$/, "push.sos.again", { name: "{1}" }],
        [/^TEST: (.+) braucht Hilfe!$/, "push.sos.test", { name: "{1}" }],
        [/^(.+) \(Test\)$/, "push.sos.testSuffix", { name: "<1>" }],
        [/^Dein Hilferuf wurde gesendet$/, "push.sos.sent", {}],
        [/^Entwarnung: (.+)$/, "push.sos.allClear", { name: "{1}" }],
        [/^([\s\S]+)\. Tippe für Karte, Anruf und Notruf ([^.]+)\.$/, "push.sos.tapFor", { where: "{1}", number: "<2>" }],
        [/^([\s\S]+)\. Nur ein Test – nur du bekommst diese Meldung\.$/, "push.sos.testOnly", { where: "{1}" }],
        [/^Deine Familie wurde alarmiert \((\d+) Geräte?\) und sieht deinen Standort\.$/, "push.sos.familyAlerted", { n: "<1>" }],
        [/^Kein Gerät deiner Familie ist für Push angemeldet – bitte zusätzlich anrufen \(([^)]+)\)\.$/, "push.sos.noDevices", { number: "<1>" }],
        [/^(.+) hat den Hilferuf von (\d\d:\d\d) Uhr beendet\.$/, "push.sos.ended", { name: "<1>", time: "<2>" }],
        [/^([\s\S]+) · (\d\d:\d\d) Uhr( \(± \d+ m\))?$/, "push.sos.whereTime", { where: "{1}", time: "<2>", accuracy: "<3>" }],
        [/^Standort (-?\d+\.\d+), (-?\d+\.\d+)$/, "push.sos.coords", { lat: "<1>", lon: "<2>" }],
    ] },
    // --- Location (add-on "location", pinn-location.js; tags "ortung-…" and "laden-…" until 2.0.3): location sharing changed ---
    { tag: /^location-share-/, rules: [
        [/^Standort geteilt$/, "push.share.on", {}],
        [/^Standort nicht mehr geteilt$/, "push.share.off", {}],
        [/^(.+) hat deine Standortfreigabe in pinn\. eingeschaltet\.$/, "push.share.turnedOn", { name: "<1>" }],
        [/^(.+) hat deine Standortfreigabe in pinn\. ausgeschaltet\.$/, "push.share.turnedOff", { name: "<1>" }],
    ] },
    // --- Location: "I'm on my way home" ---
    { tag: /^location-way-/, rules: [
        [/^(.+) ist unterwegs nach Hause$/, "push.wayHome.onWay", { name: "<1>" }],
        [/^(.+) ist zu Hause angekommen$/, "push.wayHome.arrived", { name: "<1>" }],
        [/^Antippen für Live-Standort, Karte und Anruf\. Meldung kommt beim Ankommen\.$/, "push.wayHome.tap", {}],
        [/^Heimweg beendet \((.+)\)\.$/, "push.wayHome.ended", { info: "{1}" }],
    ] },
    { tag: /^location-once-/, rules: [] },
    // --- Location: arriving at / leaving a place ---
    { tag: /^location-/, rules: [
        [/^(.+) \((\d\d:\d\d) Uhr\)$/, "push.place.titleTime", { title: "{1}", time: "<2>" }],
        [/^(.+) ist zu Hause angekommen\.$/, "push.place.arrivedHome", { name: "<1>" }],
        [/^(.+) ist bei „(.+)“ angekommen\.$/, "push.place.arrivedAt", { name: "<1>", place: "<2>" }],
        [/^(.+) hat das Zuhause verlassen\.$/, "push.place.leftHome", { name: "<1>" }],
        [/^(.+) hat „(.+)“ verlassen\.$/, "push.place.left", { name: "<1>", place: "<2>" }],
    ] },
    // --- Location: shopping checked off automatically at the shop ---
    { tag: /^shopping-/, rules: [
        [/^Einkauf abgehakt$/, "push.shop.checked", {}],
        [/^(.+) ist erledigt \((\d+) Min\. bei (.+)\)\. Tippe hier, um den Betrag einzutragen\.$/, "push.shop.doneTap", { task: "{1}", min: "<2>", shop: "<3>" }],
    ] },
    // --- Location: arrived at a shop ---
    { tag: /^shop-/, rules: [
        [/^Du bist bei (.+)$/, "push.store.youreAt", { shop: "<1>" }],
        [/^Geplant: (.+)\. Tippe hier für die Einkaufsliste\.$/, "push.store.planned", { items: "<1>" }],
        [/^Tippe hier für die Einkaufsliste\.$/, "push.store.tapList", {}],
    ] },
    // --- Board: reaction / votes / reply / reminder / new note (add-on "board", pinn-board.js; tags "pinnwand-…" until 2.0.3) ---
    { tag: /^(?:board-reaction|pinnwand-reaktion)-/, rules: [
        [/^Reaktion auf deinen Zettel$/, "push.board.reaction", {}],
        [/^([\s\S]+) – „([\s\S]*)“$/, "push.board.reactionLine", { names: "[1]", text: "<2>" }],
    ] },
    { tag: /^(?:board-vote|pinnwand-stimme)-/, rules: [
        [/^Neue Stimmen$/, "push.board.votes", {}],
        [/^(.+) hat abgestimmt – „([\s\S]*)“$/, "push.board.voted", { name: "<1>", text: "<2>" }],
        [/^(.+) haben abgestimmt – „([\s\S]*)“$/, "push.board.votedMany", { names: "[1]", text: "<2>" }],
    ] },
    { tag: /^(?:board-reply|pinnwand-antwort)-/, rules: [
        [/^(.+) hat geantwortet$/, "push.board.replied", { name: "<1>" }],
    ] },
    { tag: /^(?:board-reminder|pinnwand-erinnerung)-/, rules: [
        [/^Erinnerung von der Pinnwand$/, "push.board.reminder", {}],
    ] },
    { tag: /^(?:board|pinnwand)-/, rules: [
        [/^(.+) \(für ([^()]+)\)$/, "push.board.forNames", { title: "{1}", names: "[2]" }],
        [/^(.+) sagt Danke$/, "push.board.thanks", { name: "<1>" }],
        [/^(.+): neue Liste$/, "push.board.newList", { name: "<1>" }],
        [/^(.+) hat ein Foto angepinnt$/, "push.board.photo", { name: "<1>" }],
        [/^Umfrage von (.+)$/, "push.board.poll", { name: "<1>" }],
        [/^(.+) hat etwas angepinnt$/, "push.board.pinned", { name: "<1>" }],
        [/^Einfach so\. 💛$/, "push.board.justBecause", {}],
        [/^([^:]+): Einfach so\. 💛$/, "push.board.justBecauseTo", { names: "[1]" }],
        [/^Tippe zum Ansehen\.$/, "push.board.tapView", {}],
        [/^([\s\S]+) – jetzt abstimmen$/, "push.board.voteNow", { question: "{1}" }],
        [/^Heute!( – [\s\S]*)?$/, "push.board.today", { rest: "<1>" }],
        [/^Morgen!( – [\s\S]*)?$/, "push.board.tomorrow", { rest: "<1>" }],
        [/^Noch (\d+) Tage( – [\s\S]*)?$/, "push.board.daysLeft", { n: "<1>", rest: "<2>" }],
        [/^Neuer Countdown von (.+)$/, "push.board.countdownFrom", { name: "<1>" }],
    ] },
    // --- Documents: expiry, manufacturer's warranty, statutory warranty ---
    { tag: /^document-/, rules: [
        [/^Läuft ab: (.+)$/, "push.doc.expires", { title: "<1>" }],
        [/^Garantie endet: (.+)$/, "push.doc.warrantyEnds", { title: "<1>" }],
        [/^Gewährleistung endet: (.+)$/, "push.doc.statWarrantyEnds", { title: "<1>" }],
        [/^Gültig bis (\S+) \((.+?)\) – rechtzeitig verlängern oder erneuern\.$/, "push.doc.validUntil", { date: "{1}", when: "{2}" }],
        [/^Die Herstellergarantie endet am (\S+) \((.+?)\)\. Mängel am besten vorher melden\.$/, "push.doc.mfrWarranty", { date: "{1}", when: "{2}" }],
        [/^Die gesetzliche Gewährleistung endet am (\S+) \((.+?)\)\. Mängel vorher beim Händler reklamieren\.$/, "push.doc.statWarranty", { date: "{1}", when: "{2}" }],
    ] },
    // --- Contracts: notice period, end of contract, own reminder ---
    { tag: /^contract-/, rules: [
        [/^Letzte Chance: (.+) kündigen$/, "push.contract.lastChance", { name: "<1>" }],
        [/^Kündigungsfrist: (.+)$/, "push.contract.notice", { name: "<1>" }],
        [/^Vertrag endet: (.+)$/, "push.contract.ends", { name: "<1>" }],
        [/^Kündigung bis (\S+) \((.+?)\) zum (\S+) – sonst verlängert er sich um einen Monat\.$/, "push.contract.cancelBy", { date: "{1}", when: "{2}", end: "{3}", n: 1 }],
        [/^Kündigung bis (\S+) \((.+?)\) zum (\S+) – sonst verlängert er sich um (\d+) Monate\.$/, "push.contract.cancelBy", { date: "{1}", when: "{2}", end: "{3}", n: "<4>" }],
        [/^Der Vertrag endet am (\S+) \((.+?)\)\.$/, "push.contract.endsOn", { date: "{1}", when: "{2}" }],
        [/^Erinnerung zu diesem Vertrag$/, "push.contract.reminder", {}],
    ] },
    // --- Pantry: best-before date (pinn-pantry.js) ---
    { tag: /^pantry-/, rules: [
        [/^Läuft heute ab: (.+)$/, "push.pantry.today", { item: "<1>" }],
        [/^Läuft morgen ab: (.+)$/, "push.pantry.tomorrow", { item: "<1>" }],
        [/^Läuft bald ab: (.+)$/, "push.pantry.soon", { item: "<1>" }],
        [/^Abgelaufen: (.+)$/, "push.pantry.expired", { item: "<1>" }],
        [/^(\d+) Vorrats-Artikel laufen bald ab$/, "push.pantry.many", { n: "<1>" }],
        [/^([^·]+) \(heute\)$/, "push.pantry.itemToday", { item: "<1>" }],
        [/^([^·]+) \(morgen\)$/, "push.pantry.itemTomorrow", { item: "<1>" }],
        [/^([^·]+) \(in (\d+) Tagen\)$/, "push.pantry.itemInDays", { item: "<1>", n: "<2>" }],
        [/^([^·]+) \(seit gestern abgelaufen\)$/, "push.pantry.itemYesterday", { item: "<1>" }],
        [/^([^·]+) \(seit (\d+) Tagen abgelaufen\)$/, "push.pantry.itemDaysAgo", { item: "<1>", n: "<2>" }],
        [/^Tippe hier für Rezeptideen mit dem, was da ist\.$/, "push.pantry.tapIdeas", {}],
    ] },
    // --- Extra reminder for tasks (pinn-push.js) – the task title stays unchanged ---
    { tag: /^task-reminder-/, rules: [
        [/^Heute fällig – du bist dran\.$/, "push.task.dueYourTurn", {}],
        [/^Heute fällig\.$/, "push.task.due", {}],
    ] },
    // --- Bin collection the day before (pinn-push.js) – the waste types stay as in the calendar ---
    { tag: /^waste-/, rules: [
        [/^Morgen ist Müllabfuhr$/, "push.waste.tomorrow", {}],
        [/^Du bist dran: (.+)$/, "push.waste.yourTurn", { bins: "<1>" }],
        [/^Dran: (.+)$/, "push.waste.turn", { names: "<1>" }],
    ] },
    // --- Security: profile locked after too many wrong passwords (pinn-sessions.js) ---
    { tag: /^security-/, rules: [
        [/^🔒 Anmeldung gesperrt$/, "push.security.locked", {}],
        [/^Zu viele falsche Passwörter für „(.+)“\. Das Profil ist vorübergehend gesperrt – die Sperre lässt sich unter Konto → Profile verwalten aufheben\.$/, "push.security.tooMany", { name: "<1>" }],
        // since 1.152.0: security warnings with the visitor details (pinn-alarm.js)
        [/^🚨 Sicherheitswarnung$/, "push.security.alertTitle", {}],
        [/^Viele falsche Anmeldeversuche von einer Adresse – sie ist vorübergehend gesperrt\.$/, "push.security.ipLocked", {}],
        [/^Zu viele falsche PINs für „(.+)“ am Familien-Dashboard – das Profil ist vorübergehend gesperrt\.$/, "push.security.pinLocked", { name: "<1>" }],
        [/^Jemand hat versucht, sich aus dem Internet mit dem Start-Passwort anzumelden – abgewiesen\.$/, "push.security.startPassword", {}],
        [/^Zugriffsversuche auf die PocketBase-Verwaltung aus dem Internet – abgewiesen\.$/, "push.security.adminAccess", {}],
        [/^Viele Ortungsmeldungen mit unbekannten Geräte-IDs – die Adresse wird 1 Stunde ignoriert\.$/, "push.security.locationGuess", {}],
        [/^Viele ungültige Zugangsschlüssel \(Familien-Dashboard, Widget oder Smart Home\) von einer Adresse – abgewiesen\.$/, "push.security.keyGuess", {}],
        [/^Adresse: (.+) \(aus dem Internet\)$/, "push.security.addrOutside", { ip: "<1>" }],
        [/^Adresse: (.+) \(Heimnetz\)$/, "push.security.addrInside", { ip: "<1>" }],
        [/^Gerät: (.+)$/, "push.security.device", { name: "<1>" }],
        [/^Versuche: (\d+)$/, "push.security.attempts", { n: "<1>" }],
        [/^Alle Angaben im Fehlerprotokoll \(Sicherheit\)\.$/, "push.security.seeLog", {}],
    ] },
    // --- Funds: settlement recorded / added to a fund ---
    { tag: /^settlement-/, rules: [
        [/^Ausgleich: (.+)$/, "push.settle.title", { text: "<1>" }],
        [/^([\s\S]+) wurde für dich eingetragen\.$/, "push.settle.recorded", { what: "{1}" }],
    ] },
    // --- Lending list (add-on "lending", pinn-lending.js; tag "ausleihe-" until 2.0.2): several things in one message are joined with " · " ---
    { tag: /^loan-/, rules: [
        [/^Ausleihe$/, "push.loan.title", {}],
        [/^Morgen zurückgeben: „(.+)“ an (.+)$/, "push.loan.borrowTomorrow", { thing: "<1>", name: "<2>" }],
        [/^Heute zurückgeben: „(.+)“ an (.+)$/, "push.loan.borrowToday", { thing: "<1>", name: "<2>" }],
        [/^Überfällig: „(.+)“ an (.+) zurückgeben$/, "push.loan.borrowOverdue", { thing: "<1>", name: "<2>" }],
        [/^Heute fällig: (.+) gibt „(.+)“ zurück$/, "push.loan.lendToday", { name: "<1>", thing: "<2>" }],
        [/^(.+) hat „(.+)“ noch nicht zurückgegeben$/, "push.loan.lendOverdue", { name: "<1>", thing: "<2>" }],
    ] },
    // --- Date polls in the calendar (add-on "polls", pinn-polls.js; tag "abstimmung-" until 2.0.2); date and time of the decided date
    //     are translated piece by piece ---
    { tag: /^poll-/, rules: [
        [/^Terminabstimmung: (.+)$/, "push.poll.newTitle", { title: "<1>" }],
        [/^(.+) hat eine Terminabstimmung gestartet – bitte antworte\.$/, "push.poll.newText", { name: "<1>" }],
        [/^Alle haben geantwortet: (.+)$/, "push.poll.completeTitle", { title: "<1>" }],
        [/^Du kannst jetzt den Termin festlegen\.$/, "push.poll.completeText", {}],
        [/^Termin steht: (.+)$/, "push.poll.decidedTitle", { title: "<1>" }],
    ] },
    { tag: /^fund-/, rules: [
        [/^(.+) hat dich zur Kasse „(.+)“ hinzugefügt\.$/, "push.fund.added", { name: "{1}", fund: "<2>" }],
        [/^(.+) hat dich zur Kasse „(.+)“ hinzugefügt\. Ausgaben werden geteilt\.$/, "push.fund.addedShared", { name: "{1}", fund: "<2>" }],
    ] },
];

// ---------------------------------------------------------------------------------------------
// Chinese source texts (the keys "push." of pb_public/i18n/zh.i18n.js)
// ---------------------------------------------------------------------------------------------
// The Chinese text of a key – what the modules send. Unknown key: the key itself (never an empty message).
function text(key, vals) {
    const r = tk(LANG, key, vals || {}, false);
    return r === null ? String(key) : r;
}
// A list of names: "A, B and C" (recognised again by the patterns; the Chinese list uses push.namesAnd)
function names(list) {
    const l = (list || []).map(x => String(x || "")).filter(Boolean);
    if (l.length <= 1) return l.join("");
    return text("push.namesAnd", { a: l.slice(0, -1).join(", "), b: l[l.length - 1] });
}

// Patterns made from the Chinese source texts. Every German rule names its key and how each placeholder is handled; the
// Chinese rule of the same key uses the same handling. Extra rules for keys without a German pattern: ZH_EXTRA (tag → [key, spec]).
// Placeholders with numbers or times only match numbers or times, so that a general text cannot swallow a whole message.
const NUM_SLOTS = { n: 1, d: 1, m: 1, y: 1, h: 1, min: 1, ml: 1, goal: 1, count: 1, uv: 1, lat: 1, lon: 1, age: 1 };
const EMPTY_SLOTS = { rest: 1, accuracy: 1 };
// Parts of a message are joined with " · " and line breaks – a placeholder never runs across them, so that e.g.
// "Lunch: A · Dinner: B" is two parts. Exception: "where" of the SOS texts, which contains " · " itself.
const WIDE_SLOTS = { where: 1 };
function slotPattern(name) {
    if (name === "time") return "(\\d{1,2}:\\d\\d)";
    if (NUM_SLOTS[name]) return "(-?[\\d.,]+)";
    if (WIDE_SLOTS[name]) return "([\\s\\S]+?)";
    if (EMPTY_SLOTS[name]) return "((?:(?! · )[^\\n])*?)";
    return "((?:(?! · )[^\\n])+?)";
}
function escapeRe(s) { return s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&"); }
// modes: { name: "<" | "{" | "[" } · fixed: values that are not part of the text (e.g. n: 1 of a singular form)
function templateRules(key, modes, fixed) {
    const entry = texts()[key];
    if (entry === undefined || entry === null) return [];
    const forms = typeof entry === "string" ? [entry] : Object.keys(entry).map(f => entry[f]).filter(x => typeof x === "string");
    const out = [];
    forms.forEach(tpl => {
        const order = [];
        let re = "^", last = 0, literal = 0;
        const slot = /\{(\w+)\}/g;
        let m;
        while ((m = slot.exec(tpl))) {
            re += escapeRe(tpl.slice(last, m.index));
            literal += m.index - last;
            re += slotPattern(m[1]);
            order.push(m[1]);
            last = m.index + m[0].length;
        }
        re += escapeRe(tpl.slice(last)) + "$";
        literal += tpl.length - last;
        if (!literal) return; // a text that is only placeholders would match everything
        const spec = {};
        for (const f in (fixed || {})) spec[f] = fixed[f];
        order.forEach((name, i) => {
            const mode = (modes || {})[name] || "<";
            spec[name] = mode === "{" ? "{" + (i + 1) + "}" : mode === "[" ? "[" + (i + 1) + "]" : "<" + (i + 1) + ">";
        });
        // plural text without {n} (e.g. "… for one month"): n = 1
        if (typeof entry !== "string" && order.indexOf("n") < 0 && spec.n === undefined) spec.n = 1;
        let rx;
        try { rx = new RegExp(re); } catch (e) { return; }
        out.push({ rule: [rx, key, spec], literal: literal });
    });
    return out;
}
function modesOf(spec) {
    const modes = {}, fixed = {};
    for (const name in (spec || {})) {
        const v = spec[name];
        if (typeof v === "number") { fixed[name] = v; continue; }
        const c = String(v).charAt(0);
        modes[name] = c === "{" || c === "[" ? c : "<";
    }
    return { modes: modes, fixed: fixed };
}
function buildRules(list) {
    let all = [];
    const seen = {};
    list.forEach(([key, spec]) => {
        if (seen[key]) return;
        seen[key] = true;
        const mf = modesOf(spec);
        delete mf.fixed.n;  // the Chinese text says the number itself
        all = all.concat(templateRules(key, mf.modes, mf.fixed));
    });
    all.sort((a, b) => b.literal - a.literal);
    return all.map(x => x.rule);
}
// Rules without a German pattern (keys of the Chinese source texts that never had a German pattern)
const ZH_EXTRA = [
    { tag: /^birthday-/, rules: [
        ["push.birthday.one", { name: "<" }], ["push.birthday.oneAge", { name: "<", age: "<" }],
        ["push.birthday.many", { names: "[" }], ["push.birthday.congrats", {}],
    ] },
    { tag: /^outlook-/, rules: [
        ["push.outlook.weekTitle", {}], ["push.outlook.weekText", { range: "<" }],
        ["push.outlook.financeTitle", { month: "<" }], ["push.outlook.financeText", { next: "<", prev: "<" }],
    ] },
    { tag: /^packing-list-/, rules: [
        ["push.packing.title", { name: "<" }], ["push.packing.text", { n: "<" }], ["push.packing.textDone", {}],
    ] },
    { tag: /^location-share-/, rules: [
        ["push.share.shares", { name: "<" }], ["push.share.untilTime", { until: "<" }], ["push.share.untilHome", {}],
        ["push.share.untilStopped", {}], ["push.share.welcomeHome", {}], ["push.share.endedHome", {}],
    ] },
    { tag: /^location-addon-/, rules: [
        ["push.addonUse.title", {}], ["push.addonUse.on", { name: "<", addon: "<" }], ["push.addonUse.off", { name: "<", addon: "<" }], ["push.addonUse.self", { addon: "<" }],
    ] },
    { tag: /^location-once-/, rules: [["push.share.sentOnce", { name: "<" }], ["push.share.where", { where: "<" }]] },
    { tag: /^test$/, rules: [["push.test.title", {}]] },
];
const ZH_SHARED_SPEC = [
    ["push.date.weekdayTime", { wd: "{" }], ["push.date.weekday", { wd: "{" }], ["push.date.full", {}], ["push.time", {}],
    ["push.inMinutes", {}], ["push.inHours", {}], ["push.tomorrowComma", { when: "{" }], ["push.inDays", {}],
    ["push.durHM", {}], ["push.durMin", {}],
];
let ZH_CACHE = null;
function zhTables() {
    if (ZH_CACHE) return ZH_CACHE;
    const groups = DE_GROUPS.map(g => ({ tag: g.tag, rules: buildRules(g.rules.filter(r => typeof r[1] === "string").map(r => [r[1], r[2]])) }));
    ZH_EXTRA.forEach(x => {
        const extra = buildRules(x.rules);
        const g = groups.find(y => String(y.tag) === String(x.tag));
        // in front: "location-addon-" has to win over the general group "location-"
        if (g) g.rules = g.rules.concat(extra); else groups.unshift({ tag: x.tag, rules: extra });
    });
    const exact = {};
    Object.keys(EXACT).map(k => EXACT[k]).concat(Object.keys(WEEKDAYS).map(k => WEEKDAYS[k])).forEach(key => {
        const t = tk("zh", key, {}, false);
        if (t !== null && !Object.prototype.hasOwnProperty.call(exact, t)) exact[t] = key;
    });
    ZH_CACHE = { groups: groups, shared: buildRules(ZH_SHARED_SPEC), exact: exact };
    return ZH_CACHE;
}

// ---------------------------------------------------------------------------------------------
// Translator
// ---------------------------------------------------------------------------------------------
const LETTER = /[A-Za-zÄÖÜäöüßÀ-ÿ0-9]/;
// Edges without letters (emojis, ❗, spaces) that are cut off for the second attempt
const EDGE = /^([^A-Za-zÄÖÜäöüßÀ-ÿ0-9„"“(¡¿]*)([\s\S]*?)([^A-Za-zÄÖÜäöüßÀ-ÿ0-9“”"').!?…]*)$/;

// The tag as sent and in its former spelling (add-ons not adapted to 2.0 still send former tags; the
// groups of add-ons keep the tags of their add-on)
function groupIn(list, tag) {
    const t = String(tag || "");
    let V = null;
    try { V = require(`${__hooks}/pinn-vocab.js`); } catch (e) { V = null; }
    const forms = V ? [t, V.tag(t), V.formerTag(t)] : [t];
    for (let i = 0; i < list.length; i++) if (forms.some(f => list[i].tag.test(f))) return list[i];
    return null;
}
function groupFor(tag) { return groupIn(DE_GROUPS, tag); }

// German patterns translate older German messages (add-ons, queued texts) into Chinese; the Chinese source-text
// patterns rewrite Chinese messages for the household type and translate embedded parts.
function makeTranslator(tag, wg) {
    const zh = zhTables();
    const zhGroup = groupIn(zh.groups, tag);
    const deGroup = groupFor(tag);
    const zhRules = (zhGroup ? zhGroup.rules : []).concat(zh.shared);
    // Former German texts first: their patterns are precise (e.g. "<title> um <time>"), a template of the
    // Chinese source texts would otherwise swallow parts of the German sentence into a placeholder.
    const rules = (deGroup ? deGroup.rules : []).concat(zhGroup ? zhGroup.rules : [], zh.shared, SHARED);
    const k = (key, vals) => tk(LANG, key, vals, wg);
    // "A, B und C" / "A, B and C" -> the list of names of the language
    const listOf = s => {
        let i = s.lastIndexOf(" and "), len = 5;
        if (i < 0) { i = s.lastIndexOf(" und "); len = 5; }
        if (i < 0) return s;
        const r = k("push.namesAnd", { a: s.slice(0, i), b: s.slice(i + len) });
        return r === null ? s : r;
    };
    function fill(rule, g, depth) {
        const h = { k: (key, vals) => k(key, vals), t: v => valueOf(v, depth), names: listOf };
        if (typeof rule[1] === "function") return rule[1](g, h);
        const spec = rule[2] || {};
        const vals = {};
        for (const name in spec) {
            const s = spec[name];
            if (typeof s === "number") { vals[name] = s; continue; }
            const m = /^([<{[])(\d)[>}\]]$/.exec(String(s));
            if (!m) { vals[name] = s; continue; }
            const part = g[+m[2]] || "";
            vals[name] = m[1] === "{" ? h.t(part) : m[1] === "[" ? listOf(part) : part;
        }
        return k(rule[1], vals);
    }
    // onlyZh: only the Chinese source-text patterns (their placeholders never run across " · ")
    function core(s, depth, onlyZh) {
        if (!s || !LETTER.test(s)) return null;
        if (Object.prototype.hasOwnProperty.call(zh.exact, s)) return k(zh.exact[s], {});
        if (!onlyZh && Object.prototype.hasOwnProperty.call(EXACT, s)) return k(EXACT[s], {});
        const list = onlyZh ? zhRules : rules;
        for (let i = 0; i < list.length; i++) {
            const m = list[i][0].exec(s);
            if (m) return fill(list[i], m, depth + 1);
        }
        return null;
    }
    // Whole text, otherwise without emojis/signs at the edges
    function loose(s, depth, onlyZh) {
        if (depth > 6) return null;
        const r = core(s, depth, onlyZh);
        if (r !== null) return r;
        const m = EDGE.exec(s);
        if (m && (m[1] || m[3]) && m[2]) {
            const c = core(m[2], depth, onlyZh);
            if (c !== null) return m[1] + c + m[3];
        }
        return null;
    }
    // Part of another text: translated if a pattern fits, otherwise unchanged
    function valueOf(v, depth) {
        const r = loose(String(v || ""), depth);
        return r === null ? String(v || "") : r;
    }
    // Whole message text: as a whole, otherwise line by line and part by part (" · ").
    // Pieces without a pattern keep their text (flat share: with the flat share terms).
    function whole(s, depth) {
        // Lines are always separate parts; parts joined with " · " too, when every part is known on its own
        // (otherwise a pattern of the whole text may still fit, e.g. the SOS text with "place · time")
        if (s.indexOf("\n") >= 0) return s.split("\n").map(x => whole(x, depth + 1)).join("\n");
        if (s.indexOf(" · ") >= 0 && depth < 6) {
            const e = loose(s, depth, true);
            if (e !== null) return e;
            const parts = s.split(" · ").map(x => loose(x, depth + 1));
            if (parts.every(x => x !== null)) return parts.join(" · ");
        }
        const r = loose(s, depth);
        if (r !== null) return r;
        if (s.indexOf("\n") >= 0) return s.split("\n").map(x => whole(x, depth + 1)).join("\n");
        if (s.indexOf(" · ") >= 0) return s.split(" · ").map(x => whole(x, depth + 1)).join(" · ");
        return wg ? applyTerms(s, LANG) : s;
    }
    return s => whole(String(s || ""), 0);
}
function translateFor(lang, livingType, msg) {
    const out = Object.assign({}, msg);
    const wg = livingType === "shared_flat" || livingType === "wg";
    const tr = makeTranslator(msg.tag, wg);
    if (msg.title) out.title = tr(msg.title);
    if (msg.titel) out.titel = tr(msg.titel);   // former key (a message that did not pass pinn-vocab.js pushToNew)
    if (msg.text) out.text = tr(msg.text);
    return out;
}

// Rewrite a message for a profile. Errors never change anything: then the original text stays.
function localize(userId, msg) {
    if (!msg || !userId) return msg;
    try {
        const user = $app.findRecordById("profiles", String(userId));
        const lang = langOfUser(user);
        const livingType = livingTypeOf(user.getString("family"));
        return translateFor(lang, livingType, msg);
    } catch (e) {
        console.log("[Push] Text not translated: " + e.message);
        return msg;
    }
}

// Stand-in text for the device with this push address (language of its profile), used when a device is
// woken up but the message can no longer be fetched
function fallbackForEndpoint(endpoint) {
    try {
        const subscription = $app.findFirstRecordByFilter("push_subscriptions", "endpoint = {:e}", { e: String(endpoint || "") });
        const user = $app.findRecordById("profiles", subscription.getString("profile"));
        const lang = langOfUser(user);
        const t = tk(lang, "push.fallback", {}, livingTypeOf(user.getString("family")) === "shared_flat");
        return { tag: "pinn-allgemein", url: "/", title: "pinn.", text: t || text("push.fallback") };
    } catch (e) { return null; }
}

// EN_EXTRA and enTables keep their former export names; they hold the Chinese source-text rules and tables.
module.exports = { localize, translateFor, fallbackForEndpoint, livingTypeOf, langOfUser, langOfFamily, applyTerms, tk, text, names, resetTexts, DE_GROUPS, SHARED, EXACT, EN_EXTRA: ZH_EXTRA, enTables: zhTables };

// GROUPS = the German patterns (name before 2.0.0)
module.exports.GROUPS = DE_GROUPS;

// Former German export names, kept so that add-ons written before 1.193.0 keep working (see MIGRATION-2.0.md).
// wohnformOf answers with the former values ('familie' | 'wg').
Object.assign(module.exports, {
    wohnformOf: (familyId) => require(`${__hooks}/pinn-former.js`).formerValue("housing", module.exports.livingTypeOf(familyId))
});
