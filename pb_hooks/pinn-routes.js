// pb_hooks/pinn-routes.js
// Not a *.pb.js file -> it is NOT loaded automatically as a hook, only pulled in via require().
//
// Helpers for every route of pinn: the request body with English keys (input), the answer with English keys
// (answer), the fixed values of a request or answer (value) and the data of a domain (data). The former (German)
// route addresses, values, keys and names were removed together with the German field names (the tables of
// pinn-former.js, pinn-apikeys.js and pinn-vocab.js stay as no-op shims so that old stored data and add-ons keep
// loading); every route has exactly one English address.

// Path of a request ("" if unknown)
function pathOf(e) {
    try { return String(e.request.url.path || ""); } catch (err) { return ""; }
}
// Does the request come from the app of 2.0.0 or newer? apiFetch (js/serveraccess.js) sends "X-Pinn-Api: 2".
function fromNewApp(e) {
    try { return Number(e.request.header.get("X-Pinn-Api") || 0) >= 2; } catch (err) { return false; }
}
// Former (German) addresses no longer exist.
function former(e) { return false; }
// A former path is never one.
function isFormerPath(p) { return false; }

// A fixed value for the answer (pinn-former.js VALUES, e.g. "role"): English (the module is a no-op shim,
// formerValue returns the value as it is)
function value(e, kind, v) {
    return require(`${__hooks}/pinn-former.js`).formerValue(kind, v);
}
// Data of a domain (pinn-former.js DATA, e.g. "push"): English (the module is a no-op shim, toFormer returns the
// data as it is)
function data(e, domain, d) {
    return require(`${__hooks}/pinn-former.js`).toFormer(domain, d);
}

// Object keys of answers and requests (table in pinn-apikeys.js):
//   e.json(200, answer(e, { list: … }))  - English keys
//   const body = input(e)                - the request body with English keys
// The answer keeps its keys as they are: the table of pinn-apikeys.js is an identity shim since the German field
// names were removed. more (the answer's own former names of keys) is accepted but unused.
function answer(e, v, more) {
    return v;
}
function input(e) {
    let body = null;
    try { body = e.requestInfo().body; } catch (err) { body = null; }
    return require(`${__hooks}/pinn-apikeys.js`).toNew(body || {});
}

module.exports = { former, fromNewApp, isFormerPath, pathOf, value, data, answer, input };
