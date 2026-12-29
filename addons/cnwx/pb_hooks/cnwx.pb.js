// China Weather (cnwx) — by DSH-Go
// Routes of China Weather. Stays quiet while switched off.
// IMPORTANT: no top-level declarations in this .pb.js file.

onBootstrap((e) => {
    e.next();
    try { require(`${__hooks}/pinn-cnwx.js`).ensureSchema(); } catch (err) { console.log("[cnwx] Schema setup failed: " + err.message); }
});

routerAdd("GET", "/api/pinn/cnwx/config", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try {
        const lib = require(`${__hooks}/pinn-cnwx.js`);
        const out = lib.publicCfg(u.familyId);
        out.cities = lib.listCities(u.familyId);
        return e.json(200, out);
    } catch (err) {
        return e.json(500, { error: String(err.message || err) });
    }
}, $apis.requireAuth("profiles"));

routerAdd("POST", "/api/pinn/cnwx/qwconfig", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest || !(u.admin || u.mainAdmin)) return api.deny(e, 403);
    try {
        let body = {};
        try { body = e.requestInfo().body || {}; } catch (err) { body = {}; }
        return e.json(200, require(`${__hooks}/pinn-cnwx.js`).saveQWConfig(u.familyId, body));
    } catch (err) {
        return e.json(400, { error: String(err.message || err) });
    }
}, $apis.requireAuth("profiles"));

routerAdd("GET", "/api/pinn/cnwx/search", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try {
        const q = String(e.request.url.query().get("q") || "");
        return e.json(200, { results: require(`${__hooks}/pinn-cnwx.js`).searchCities(q, u.familyId) });
    } catch (err) {
        console.log("[cnwx] search fallback empty: " + err.message);
        return e.json(200, { results: [] });
    }
}, $apis.requireAuth("profiles"));

routerAdd("POST", "/api/pinn/cnwx/places/save", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try {
        let body = {};
        try { body = e.requestInfo().body || {}; } catch (err) { body = {}; }
        return e.json(200, { cities: require(`${__hooks}/pinn-cnwx.js`).saveCity(u.familyId, body) });
    } catch (err) {
        return e.json(400, { error: String(err.message || err) });
    }
}, $apis.requireAuth("profiles"));

routerAdd("POST", "/api/pinn/cnwx/places/delete", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try {
        let body = {};
        try { body = e.requestInfo().body || {}; } catch (err) { body = {}; }
        return e.json(200, { cities: require(`${__hooks}/pinn-cnwx.js`).deleteCity(u.familyId, String(body.id || "")) });
    } catch (err) {
        return e.json(400, { error: String(err.message || err) });
    }
}, $apis.requireAuth("profiles"));

routerAdd("POST", "/api/pinn/cnwx/fetch", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("cnwx");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try {
        let body = {};
        try { body = e.requestInfo().body || {}; } catch (err) { body = {}; }
        return e.json(200, { results: require(`${__hooks}/pinn-cnwx.js`).fetchBatch(body.items, u.familyId), ts: Date.now() });
    } catch (err) {
        return e.json(500, { error: String(err.message || err) });
    }
}, $apis.requireAuth("profiles"));
