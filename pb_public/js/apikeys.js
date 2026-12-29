/* pinn. – keys of the API (since 2.0.0, stage E2). Kept as a no-op shim after the German field names were removed:
   every route has one English address and requests and answers carry English keys only, so the conversion table is
   empty and every function returns its input unchanged. This exact file exists twice: pb_public/js/apikeys.js (app)
   and pb_hooks/pinn-apikeys.js (server) – check-keys.js makes sure both are byte-identical.
   - Server, requests: toNew(body) – a copy of the body (no former keys to convert any more).
   - Server, answers built from stored data: deepNew(answer) – a deep copy.
   - Server, answers: withFormer(answer) – a deep copy without added keys.
   - App: formerGetters(answer) – apiFetch calls it; it adds nothing (PINN_FORMER_READS stays empty).
   Values below OPAQUE keys are user data or have their own translation (area data, design values, push settings,
   manifests, files) – nothing below them is touched.
   New route: English keys only, nothing to add here. */
(function (root) {
  'use strict';
  var KEYS = {};
  // Keys whose values are never converted (user data, data with its own translation, maps keyed by names or ids)
  var OPAQUE = ["data", "values", "settings", "manifest", "requires", "name", "text", "client", "style", "records", "meta",
    "localStorage", "permissions"];

  var own = function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); };
  var opaque = {};
  OPAQUE.forEach(function (k) { opaque[k] = true; });
  // English key -> former keys (one English key may stand for more than one former key)
  var FORMER = {};
  Object.keys(KEYS).forEach(function (k) { (FORMER[KEYS[k]] = FORMER[KEYS[k]] || []).push(k); });
  Object.keys(KEYS).forEach(function (k) { if (own(opaque, KEYS[k])) opaque[k] = true; });

  function isList(v) { return Array.isArray(v); }
  // Plain objects only – never objects of the server runtime (records, responses) or of the browser
  function isPlain(v) {
    if (!v || typeof v !== 'object' || isList(v)) return false;
    var p = Object.getPrototypeOf(v);
    return p === Object.prototype || p === null;
  }

  // Request -> English keys (top level). Returns a copy; anything that is not a plain object stays as it is.
  function toNew(body) {
    if (!body || typeof body !== 'object' || isList(body)) return body;
    var out = {};
    var keys = Object.keys(body);
    keys.forEach(function (k) {
      var n = own(KEYS, k) ? KEYS[k] : k;
      if (n !== k && keys.indexOf(n) >= 0) return;   // the English key was sent as well: it wins
      out[n] = body[k];
    });
    return out;
  }

  // Deep copy with English keys – only for answers that hold no user data (e.g. the system status, whose parts the
  // server keeps with their former keys)
  function deepNew(v, depth) {
    depth = depth || 0;
    if (depth > 12) return v;
    if (isList(v)) return v.map(function (x) { return deepNew(x, depth + 1); });
    if (!isPlain(v)) return v;
    var out = toNew(v);
    Object.keys(out).forEach(function (k) { if (!own(opaque, k)) out[k] = deepNew(out[k], depth + 1); });
    return out;
  }

  // Former keys of an English key: those of the table plus, for one answer, its own (more = { english: "former" | [former …] }
  // – for keys whose former name points elsewhere in the table, e.g. the waste calendar "calendar" was "kalender",
  // which the table keeps for "calendars")
  function formersOf(k, more) {
    var list = own(FORMER, k) ? FORMER[k] : [];
    if (more && own(more, k)) list = list.concat(isList(more[k]) ? more[k] : [more[k]]);
    return list;
  }

  // Answer -> copy in which every English key of the table also carries its former key(s)
  function withFormer(v, depth, more) {
    depth = depth || 0;
    if (depth > 12) return v;
    if (isList(v)) return v.map(function (x) { return withFormer(x, depth + 1, more); });
    if (!isPlain(v)) return v;
    var out = {};
    Object.keys(v).forEach(function (k) {
      out[k] = own(opaque, k) ? v[k] : withFormer(v[k], depth + 1, more);
    });
    Object.keys(v).forEach(function (k) {
      formersOf(k, more).forEach(function (f) { if (!own(out, f)) out[f] = out[k]; });
    });
    return out;
  }

  // App (and server modules called by add-ons): adds the former keys as hidden getters (in place) – for add-ons that
  // read answers with the former keys
  var reads = {};
  function formerGetters(v, depth, more) {
    depth = depth || 0;
    if (depth > 12 || !v || typeof v !== 'object') return v;
    if (isList(v)) { v.forEach(function (x) { formerGetters(x, depth + 1, more); }); return v; }
    if (!isPlain(v)) return v;
    Object.keys(v).forEach(function (k) {
      if (!own(opaque, k)) formerGetters(v[k], depth + 1, more);
      formersOf(k, more).forEach(function (f) {
        if (own(v, f)) return;
        try {
          Object.defineProperty(v, f, {
            configurable: true, enumerable: false,
            get: function () { reads[f] = (reads[f] || 0) + 1; return v[k]; },
            set: function (x) { v[k] = x; },
          });
        } catch (e) { /* frozen */ }
      });
    });
    return v;
  }

  // English key of a former one (or the key itself)
  function key(k) { return own(KEYS, k) ? KEYS[k] : k; }

  var api = { KEYS: KEYS, OPAQUE: OPAQUE, FORMER: FORMER, toNew: toNew, deepNew: deepNew, withFormer: withFormer, formerGetters: formerGetters,
    key: key, reads: reads };
  if (typeof module === 'object' && module && module.exports) module.exports = api;
  else if (root) {
    root.PINN_API_KEYS = api;
    root.PINN_FORMER_READS = reads;
    // Marks this file as loaded – the start check in index.html reports missing app files
    (root.PINN_PARTS = root.PINN_PARTS || []).push('apikeys');
  }
})(typeof window !== 'undefined' ? window : this);
