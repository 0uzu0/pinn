// pb_hooks/pinn-addons-state.js
// The state of the add-ons - one JSON file per installation: on/off, "keep up to date", installed version,
// the bookkeeping of deleted add-ons and of the carved-out functions.
//
// No globals of PocketBase are used here: pinn-addons.js calls configure() with the paths, the id rules and
// the file access, and setAdopt() with the one-time adoption of the 2.0.2 layout. That keeps the module
// testable without a server (check-hooks.js does exactly that).
//
// State file: /pb_data/pinn_addons/state.json (until 2.0.2 /pb_data/pinn_erweiterungen/zustand.json)

const D = {
    F_STATE: "",
    readJson: () => null,
    writeJson: () => {},
    storeSet: () => {},
    nowIso: () => new Date().toISOString(),
    coreVersion: () => "",
    idNew: id => String(id || ""),
    idFormer: id => String(id || ""),
    installedId: id => String(id || ""),
    adopt: () => {},
};

// Called once by pinn-addons.js with the real paths and functions.
function configure(deps) { Object.assign(D, deps || {}); }

// Called right after adoptFormer() is defined: readState() takes the old layout over once before it answers.
function setAdopt(fn) { D.adopt = typeof fn === "function" ? fn : () => {}; }




function emptyState() { return { v: 2, since: D.coreVersion() || "", created: D.nowIso(), addons: {}, deleted: {}, carved: {} }; }
// The state file until 2.0.2 (zustand.json) had German keys and values: converted once (adoptFormer)
const STATE_KEYS = { seit: "since", angelegt: "created", geloescht: "deleted", ausgegliedert: "carved" };
const ENTRY_KEYS = { an: "on", quelle: "source", am: "at", geaendert: "changed", ausstehend: "pending" };
const SOURCES = { katalog: "catalog", lokal: "local", bestand: "stock" };
function renamedKeys(o, map) {
const out = {};
Object.keys(o || {}).forEach(k => { const n = map[k] || k; if (!(n in out) || n === k) out[n] = o[k]; });
return out;
}
function stateToNew(s) {
if (!s || typeof s !== "object") return s;
const out = renamedKeys(s, STATE_KEYS);
const ids = (map) => { const o = {}; Object.keys(map || {}).forEach(id => { o[D.idNew(id)] = map[id]; }); return o; };
out.addons = {};
Object.keys(s.addons || {}).forEach(id => {
    const a = renamedKeys(s.addons[id] || {}, ENTRY_KEYS);
    if (typeof a.source === "string" && SOURCES[a.source]) a.source = SOURCES[a.source];
    out.addons[id] = a;   // the ID stays: the add-on is still installed under it (replaceFormer moves it)
});
out.deleted = Object.assign({}, out.deleted || {});
out.carved = ids(out.carved);
out.v = 2;
return out;
}
function readState() {
D.adopt();
const s = D.readJson(D.F_STATE);
if (!s || typeof s !== "object" || !s.addons) return null;
if (!s.deleted || typeof s.deleted !== "object") s.deleted = {};
if (!s.carved || typeof s.carved !== "object") s.carved = {};
return s;
}
function state() { return readState() || emptyState(); }
function saveState(s) { D.writeJson(D.F_STATE, s); D.storeSet("pinnAddonStateAt", Date.now()); }
// Entry of the state of an add-on, also when it is asked with its other ID (English / former)
function stateEntry(s, id) {
if (!s || !s.addons) return null;
const a = D.installedId(id);
return s.addons[a] || s.addons[D.idNew(id)] || s.addons[D.idFormer(id)] || null;
}
// Is the add-on switched on? Called by the hooks of the add-ons (cheap: the file is small; unknown add-on = on, so a hook of an
// add-on that was installed by hand keeps working until somebody switches it off)
function isOn(id) {
try {
    const s = readState();
    if (!s) return true;
    const a = stateEntry(s, id);
    return !a || a.on !== false;
} catch (e) { return true; }
}



module.exports = { configure, setAdopt, emptyState, readState, state, saveState, stateEntry, isOn, renamedKeys, stateToNew };
