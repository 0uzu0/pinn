// pb_hooks/delete_household_tasks.pb.js
// Deletes ALL automatically generated household tasks (cleaning/tidying/taking out the bins).
// Self-created tasks stay untouched.
// Tasks live in the PocketBase collection "aufgaben" (pinn-tasks.js), no longer in the
// Apple tasks calendar.

routerAdd("POST", "/api/delete-household-tasks", (e) => {
    try {
        const deletedCount = require(`${__hooks}/pinn-tasks.js`).deleteHouseholdTasks(e.auth.getString("family"));
        return e.json(200, require(`${__hooks}/pinn-routes.js`).answer(e, { success: true, deletedCount: deletedCount }));
    } catch (err) {
        return e.json(200, require(`${__hooks}/pinn-routes.js`).answer(e, { error: err.message }));
    }
}, $apis.requireAuth("profiles"));
