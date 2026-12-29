/* pinn. – Server access with login (js/serveraccess.js)
   Part of the app code that used to be a single block in index.html. Classic script, no build step:
   it is loaded right after the inline script of index.html and before the other files in js/
   (the load order is listed at the bottom of index.html and in pinn-setup.sh).
   Contents: apiFetch, which calls the own server routes with the login token and handles an expired or remotely ended login (authExpiredHandled), and applySessionOnlyRule for the stay-signed-in rule. Almost every part of the app uses apiFetch, but only at runtime.
   The messages of the server (fields error, hint, message of a JSON answer) are shown in the app language:
   since 2.0.0 the server writes them in English with msg('srv.<name>', …) (pb_hooks/pinn-messages.js), and
   PINN_SERVER_MESSAGES.match (js/servermessages.js, the same file) finds the key and the values again. Unknown texts stay as they are. */

// Call own server routes with the login. If the login has expired, go back to the
// login screen (pending changes stay saved locally and are sent afterwards).
let authExpiredHandled = false;
function serverMessageText(s, depth) {
  if (typeof s !== 'string' || !window.PINN_I18N) return s;
  // several messages in one answer are separated by a line break – each one translated on its own
  if (s.indexOf('\n') !== -1) return s.split('\n').map(part => serverMessageText(part, depth)).join(' ');
  const m = window.PINN_SERVER_MESSAGES ? PINN_SERVER_MESSAGES.match(s) : null;
  if (!m || !PINN_I18N.has(m.key)) return s;
  // values may be messages themselves ("Could not save: {error}") – translated as well, two levels deep
  const vals = {};
  for (const k of Object.keys(m.vals)) vals[k] = (depth || 0) < 2 ? serverMessageText(m.vals[k], (depth || 0) + 1) : m.vals[k];
  return tk(m.key, vals);
}
// Translates the message fields of a JSON answer (the object itself is changed and returned)
function localizeServerAnswer(data) {
  if (data && typeof data === 'object' && !Array.isArray(data)) {
    for (const f of ['error', 'hint', 'hinweis', 'message', 'fehler', 'roomsError', 'raeumeFehler', 'forecastError']) if (typeof data[f] === 'string') data[f] = serverMessageText(data[f]);
  }
  return data;
}
async function apiFetch(url, opts = {}) {
  const headers = { ...(opts.headers || {}) };
  // Since 2.0.0 the server answers in English (area names, values, keys); without this header it answers like before
  // (app windows of older versions, pb_hooks/pinn-routes.js)
  headers['X-Pinn-Api'] = '2';
  const signedIn = !!pb.authStore.token;
  if (signedIn) headers['Authorization'] = pb.authStore.token;
  const res = await fetch(url, { ...opts, headers });
  try {
    const json = res.json.bind(res);
    // English keys since 2.0.0 (stage E2); the former keys are added as hidden getters for add-ons
    // not adapted to 2.0 – the core reads the English ones (js/apikeys.js)
    res.json = async () => {
      const data = localizeServerAnswer(await json());
      try { if (window.PINN_API_KEYS) PINN_API_KEYS.formerGetters(data); } catch (e) { /* as it is */ }
      return data;
    };
  } catch (e) { /* read-only Response: messages stay untranslated */ }
  // without a login there is no session that could have expired (sign-in screen, profile selection of the dashboard):
  // a 401 then is just the answer – reloading here made the family dashboard reload again and again (1.174.0)
  if (res.status === 401 && !signedIn) return res;
  if (res.status === 401 && pinnSignedOutHeader(res)) { handleRemoteLogout(); return res; }
  if (res.status === 401 && !authExpiredHandled) {
    authExpiredHandled = true;
    if (isDashboardDevice()) { returnToDashboard(); return res; } // dashboard: simply back to the profile selection
    pb.authStore.clear();
    alert(tk('app.sessionHasExpiredPlease'));
    location.reload();
  }
  return res;
}

// Stay signed in not set: the login only counts while the app is open.
function applySessionOnlyRule() {
  try {
    if (localStorage.getItem(LS_SESSION_ONLY) === '1' && !sessionStorage.getItem(SS_SESSION_ALIVE)) {
      pb.authStore.clear();
      localStorage.removeItem(LS_SESSION_ONLY);
    }
  } catch (e) { /* storage not available */ }
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('serveraccess');
