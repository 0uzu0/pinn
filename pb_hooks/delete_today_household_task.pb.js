// pb_hooks/delete_today_household_task.pb.js
// Deletes - if present - TODAY's household task of a rule (title = rule key).
// Called when a household rule is changed or deleted. Expects a POST with
// {title: "..."} in the body.
// Tasks live in the PocketBase collection "aufgaben" (pinn-tasks.js), no longer in the
// Apple tasks calendar.

routerAdd("POST", "/api/delete-today-household-task", (e) => {
    const srvMsg = require(`${__hooks}/pinn-messages.js`).msg;
    const body = require(`${__hooks}/pinn-routes.js`).input(e);
    if (!body.title) return e.json(400, require(`${__hooks}/pinn-routes.js`).answer(e, { error: srvMsg("srv.fieldMissing", { field: "title" }) }));
    try {
        const deleted = require(`${__hooks}/pinn-tasks.js`).deleteTodayHouseholdTask(e.auth.getString("family"), body.title, body.titles);
        return e.json(200, require(`${__hooks}/pinn-routes.js`).answer(e, { success: true, deleted: deleted }));
    } catch (err) {
        return e.json(200, require(`${__hooks}/pinn-routes.js`).answer(e, { error: err.message }));
    }
}, $apis.requireAuth("profiles"));
