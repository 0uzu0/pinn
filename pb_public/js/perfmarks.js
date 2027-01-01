/* pinn. – lightweight performance marks (js/perfmarks.js, since 2.9.10.4)
   Records a few key paths with the User Timing API (boot, view switches, lazy script groups) so they
   show up in the browser performance panel. Nothing is reported or sent anywhere; PinnPerf.entries()
   returns the collected measures for manual inspection. */
(function () {
  'use strict';
  var supported = typeof performance !== 'undefined' && typeof performance.mark === 'function' && typeof performance.measure === 'function';
  var prefix = 'pinn:';
  function mark(name) {
    if (!supported) return;
    try { performance.mark(prefix + name); } catch (e) { /* quota or unsupported */ }
  }
  function measure(name, startMark) {
    if (!supported) return null;
    try {
      var endMark = prefix + name + ':end';
      performance.mark(endMark);
      var m = performance.measure(prefix + name, prefix + startMark, endMark);
      return m && typeof m.duration === 'number' ? Math.round(m.duration * 10) / 10 : null;
    } catch (e) { return null; }
  }
  function viewDone(view, start) {
    if (!supported || !start) return;
    try { performance.measure(prefix + 'view:' + view, { start: start, end: performance.now() }); } catch (e) { /* ignore */ }
  }
  function entries() {
    if (!supported || typeof performance.getEntriesByType !== 'function') return [];
    return performance.getEntriesByType('measure').filter(function (m) { return m.name.indexOf(prefix) === 0; }).map(function (m) {
      return { name: m.name, duration: Math.round(m.duration * 10) / 10, start: Math.round(m.startTime) };
    });
  }
  window.PinnPerf = { mark: mark, measure: measure, viewDone: viewDone, entries: entries };
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('perfmarks');
