// pb_hooks/pinn-former.js
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require().
//
// No-op shim. The former (German) field names of stored data were removed from pinn.: every route has one English
// address and the app speaks English only, so this module keeps only its exported functions (same names and
// signatures as before) as pass-throughs, so that the modules that still call it keep working unchanged:
//   - area(name) / formerArea(name)      the area name as it is
//   - value(kind, v) / formerValue       the value as it is
//   - toNew(domain, data) / toFormer     the data as it is
//   - key / formerKeyOf                  the key as it is
//   - hasFormer(domain, data)            always false
//   - withFormer(domain, obj)           the object as it is
//   - areaDataToFormer / areaDataToNew   the data as it is
//   - areaKeysToFormer                   the key list as it is
// The tables (AREA_NAMES, VALUE_FIELDS, VALUES, DATA) are empty; DATA keeps the "settings" entry with empty keys
// because callers iterate over it. Stored data is English everywhere since the German names were removed.

const AREA_NAMES = {};
const VALUE_FIELDS = [];
const VALUES = {};
const DATA = { settings: { keys: {} } };

// Area name of either kind -> the English name (every name stays as it is)
function area(name) {
    return String(name || "");
}
function formerArea(name) {
    return String(name || "");
}
// A value of a fixed set (VALUES[kind]) -> English; unknown values stay (the tables are empty)
function value(kind, v) {
    return v;
}
function formerValue(kind, v) {
    return v;
}
// Stored data (either names) -> English keys and values (identity: no former names any more)
function toNew(domain, data) { return data; }
// English data -> the former keys and values (identity: no former names any more)
function toFormer(domain, data) { return data; }
// A key of a domain (top level): the key as it is
function key(domain, k) { return k; }
function formerKeyOf(domain, k) { return k; }
// Does the data still contain a former key (top level or below)? -> always false
function hasFormer(domain, data) {
    return false;
}

// Adds the former top-level keys as read-only, NOT enumerable getters: no former keys any more, the object is
// returned unchanged.
function withFormer(domain, obj) {
    return obj;
}

// Area data at the border: { key: value } of an area -> the data as it is
function areaDataToFormer(areaName, data) {
    return data;
}
function areaDataToNew(areaName, data) {
    return data;
}
// Key lists of an area: the list as it is
function areaKeysToFormer(areaName, keys) {
    return keys;
}

function own(map, key) { return !!map && Object.prototype.hasOwnProperty.call(map, key); }

module.exports = {
    AREA_NAMES, VALUE_FIELDS, VALUES, DATA,
    area, formerArea, value, formerValue, toNew, toFormer, key, formerKeyOf, hasFormer, withFormer,
    areaDataToFormer, areaDataToNew, areaKeysToFormer,
};
