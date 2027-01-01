/* pinn. – Single reader/writer for address parameters (js/routeparams.js, since 2.9.10.5)
   Until now every page parsed ?xxx= on its own and rewrote the address bar by hand. PinnRoute is the one
   place for that: read a parameter safely, get the target view, build a canonical deep link
   (?view=&sub=&id=) and remove consumed parameters again. Callers keep their legacy parameter names for
   now; new links should use view/sub/id. */
(function () {
  function query(search) {
    try { return new URLSearchParams(typeof search === 'string' ? search : location.search); }
    catch (e) { return new URLSearchParams(''); }
  }
  function get(name, fallback) {
    var v = query().get(name);
    return v === null || v === '' ? (fallback === undefined ? '' : fallback) : v;
  }
  // Target view of a link: canonical ?view=, legacy ?page= (widget tiles), old names resolved by viewNew.
  function view() {
    var raw = get('view') || get('page');
    if (!raw) return '';
    try { if (typeof viewNew === 'function') raw = viewNew(raw); } catch (e) { /* keep the raw value */ }
    return String(raw || '').toLowerCase();
  }
  // Canonical deep link: only the parts that are set, in the order view, sub, id.
  function url(parts) {
    var q = new URLSearchParams();
    ['view', 'sub', 'id'].forEach(function (k) {
      var v = parts && parts[k] != null ? String(parts[k]) : '';
      if (v) q.set(k, v);
    });
    var s = q.toString();
    return s ? '?' + s : '';
  }
  // Removes consumed parameters from the address bar but keeps the page, all other parameters and the hash.
  // Without names every parameter is removed. Former parameter names (PINN_VOCAB) go as well.
  function clear(names) {
    var list = names == null ? [] : (Array.isArray(names) ? names : [names]);
    var q = query();
    if (!list.length) q = new URLSearchParams('');
    list.forEach(function (name) {
      if (window.PINN_VOCAB && typeof window.PINN_VOCAB.dropParam === 'function') window.PINN_VOCAB.dropParam(q, name);
      else q.delete(name);
    });
    var rest = q.toString();
    try { history.replaceState(null, '', location.pathname + (rest ? '?' + rest : '') + location.hash); }
    catch (e) { /* ignore */ }
  }
  window.PinnRoute = { query: query, get: get, view: view, url: url, clear: clear };
  (window.PINN_PARTS = window.PINN_PARTS || []).push('routeparams');
})();
