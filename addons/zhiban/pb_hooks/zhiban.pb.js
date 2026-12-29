// Duty Roster (zhiban) — by DSH-Go
// Routes + cron for the Duty Roster add-on. Logic lives in pinn-zhiban.js.
// No top-level declarations (PocketBase isolates every handler).

onBootstrap((e) => {
    e.next();
    try { require(`${__hooks}/pinn-zhiban.js`).ensureSchema(); } catch (err) { console.log("[zhiban] Schema setup failed: " + err.message); }
});

cronAdd("pinnZhiban", "30 20 * * *", () => {
    try {
        if (!require(`${__hooks}/pinn-addons.js`).isOn("zhiban")) return;
        require(`${__hooks}/pinn-zhiban.js`).runCron();
    } catch (err) { console.log("[zhiban] cron error: " + err.message); }
});

routerAdd("GET", "/api/pinn/zhiban/config", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("zhiban");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try { return e.json(200, require(`${__hooks}/pinn-zhiban.js`).getCfg(u.familyId)); }
    catch (err) { return e.json(500, { error: String(err.message || err) }); }
}, $apis.requireAuth("profiles"));

routerAdd("POST", "/api/pinn/zhiban/config", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("zhiban");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try {
        let body = {};
        try { body = e.requestInfo().body || {}; } catch (err) { body = {}; }
        return e.json(200, require(`${__hooks}/pinn-zhiban.js`).saveCfg(u.familyId, body));
    } catch (err) { return e.json(400, { error: String(err.message || err) }); }
}, $apis.requireAuth("profiles"));

routerAdd("POST", "/api/pinn/zhiban/test", (e) => {
    e.response.header().set("Cache-Control", "no-store");
    const api = require(`${__hooks}/pinn-addonapi.js`).forAddon("zhiban");
    if (!api.isOn()) return api.off(e);
    const u = api.user(e);
    if (!u) return api.deny(e, 401);
    if (u.guest) return api.deny(e, 403);
    try { return e.json(200, require(`${__hooks}/pinn-zhiban.js`).sendTest(u.familyId)); }
    catch (err) { return e.json(500, { error: String(err.message || err) }); }
}, $apis.requireAuth("profiles"));
