/* pinn. – shared polling scheduler (js/polls.js, since 2.9.10.4)
   Background polls used to be independent setInterval timers. PinnPoll.every(fn, ms) runs fn every ms
   while the page is visible and at half the frequency (ms * 2) while it is hidden. A job keeps running
   when fn throws, just like setInterval did; stop() removes it. viewPoll() in js/basics.js stays the
   separate scheduler for page-only timers. */
(function () {
  'use strict';
  var jobs = [];
  var bound = false;
  function isHidden() { return typeof document !== 'undefined' && document.visibilityState === 'hidden'; }
  function schedule(job) {
    clearTimeout(job.timer);
    job.timer = setTimeout(function () { run(job); }, isHidden() ? job.ms * 2 : job.ms);
  }
  function run(job) {
    if (job.stopped) return;
    try { job.fn(); } finally { if (!job.stopped) schedule(job); }
  }
  function every(fn, ms) {
    var job = { fn: fn, ms: ms, timer: 0, stopped: false };
    jobs.push(job);
    schedule(job);
    if (!bound && typeof document !== 'undefined') {
      bound = true;
      document.addEventListener('visibilitychange', function () {
        jobs.forEach(function (j) { if (!j.stopped) schedule(j); });
      });
    }
    return {
      stop: function () {
        job.stopped = true;
        clearTimeout(job.timer);
        var i = jobs.indexOf(job);
        if (i !== -1) jobs.splice(i, 1);
      }
    };
  }
  window.PinnPoll = { every: every };
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('polls');
