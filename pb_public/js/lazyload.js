/* pinn. – lazy script groups (js/lazyload.js)
   Some feature modules are not part of the startup bundle any more: src/frame.html lists them in
   <!-- @lazy <group>: <files> views=<views> deps=<groups> --> markers, src/bundle.js builds them into
   dist/lazy-<group>.js and writes window.PINN_LAZY = { group: { src, files, views, deps } } into the page.
   This file is a startup part: it only loads a group when a view needs it (lazyRequestView, called by
   setView before the view changes) or when a startup module asks for it explicitly (lazyEnsureGroup).
   Each group is requested once; a failed request is forgotten so the next attempt tries again. After the
   page is idle all groups are fetched in the background, unless the browser asks to save data. */
(function () {
  'use strict';
  var groups = window.PINN_LAZY || {};
  var viewAssets = window.PINN_VIEW_ASSETS || { css: { groups: {}, views: {} }, i18n: { packs: {}, views: {} } };
  var state = {};   // group name -> { status: 'loading' | 'done', promise }
  var cssState = {};
  var i18nState = {};
  var textsReady = false;
  var textWaiters = [];
  var viewSeq = 0;  // only the latest navigation is followed

  function lazyIsLoaded(name) {
    return !!(state[name] && state[name].status === 'done');
  }

  function lazyGroupsForView(view) {
    return Object.keys(groups).filter(function (name) {
      return (groups[name].views || []).indexOf(view) !== -1;
    });
  }

  // One script tag per group; the group is only done when every file registered itself in PINN_PARTS
  // (a truncated or broken response never counts as loaded).
  function fetchGroup(name) {
    var def = groups[name];
    return new Promise(function (resolve, reject) {
      if (window.PinnPerf) PinnPerf.mark('lazy:' + name + ':start');
      var el = document.createElement('script');
      el.src = def.src;
      el.async = true;
      el.setAttribute('data-lazy-group', name);
      el.onload = function () {
        if (window.PinnPerf) PinnPerf.measure('lazy:' + name, 'lazy:' + name + ':start');
        var parts = window.PINN_PARTS || [];
        var missing = (def.files || []).filter(function (f) { return parts.indexOf(f) === -1; });
        if (missing.length) {
          el.remove();
          reject(new Error('lazy group ' + name + ' did not register: ' + missing.join(', ')));
          return;
        }
        resolve(name);
      };
      el.onerror = function () {
        el.remove();
        reject(new Error('lazy group ' + name + ' failed to load: ' + def.src));
      };
      document.head.appendChild(el);
    });
  }

  function lazyEnsureGroup(name) {
    if (!groups[name]) return Promise.reject(new Error('unknown lazy group: ' + name));
    var st = state[name];
    if (st && st.status === 'done') return Promise.resolve(name);
    if (st && st.promise) return st.promise;
    st = state[name] = { status: 'loading', promise: null };
    var deps = (groups[name].deps || []).map(lazyEnsureGroup);
    st.promise = Promise.all(deps).then(function () {
      return fetchGroup(name);
    }).then(function () {
      st.status = 'done';
      st.promise = null;
      return name;
    }, function (err) {
      if (state[name] === st) delete state[name]; // a later navigation may try again
      throw err;
    });
    return st.promise;
  }

  function lazyEnsureView(view) {
    return Promise.all(lazyGroupsForView(view).map(lazyEnsureGroup));
  }

  function lazyCssForView(view) {
    var css = viewAssets.css || {};
    return ((css.views || {})[view] || []).filter(function (name) { return !!(css.groups || {})[name]; });
  }

  function lazyI18nForView(view) {
    if (window.PINN_I18N && PINN_I18N.current !== 'zh') return [];
    var i18n = viewAssets.i18n || {};
    return ((i18n.views || {})[view] || []).filter(function (name) { return !!(i18n.packs || {})[name]; });
  }

  function ensureCss(name) {
    var css = viewAssets.css || {};
    var def = (css.groups || {})[name];
    if (!def) return Promise.reject(new Error('unknown view stylesheet: ' + name));
    if (cssState[name]) {
      if (cssState[name].status === 'done') return Promise.resolve(name);
      return cssState[name].promise;
    }
    var st = cssState[name] = { status: 'loading', promise: null };
    st.promise = new Promise(function (resolve, reject) {
      var el = document.createElement('link');
      el.rel = 'stylesheet';
      el.href = def.src;
      el.setAttribute('data-view-css', name);
      el.onload = function () { resolve(name); };
      el.onerror = function () { el.remove(); delete cssState[name]; reject(new Error('view stylesheet failed: ' + def.src)); };
      // View page styles go before the theme overrides (dark mode), so their cascade still wins.
      // A theme layer (winter look) is appended after the theme block to keep its former cascade order.
      var theme = document.querySelector('style[data-pinn-app="app-theme"]');
      var head = theme && theme.parentNode ? theme.parentNode : document.head;
      if (def.afterTheme && theme) head.insertBefore(el, theme.nextSibling);
      else head.insertBefore(el, theme || null);
    }).then(function () { st.status = 'done'; st.promise = null; return name; });
    return st.promise;
  }

  function ensureI18n(name) {
    var i18n = viewAssets.i18n || {};
    var def = (i18n.packs || {})[name];
    if (!def) return Promise.reject(new Error('unknown i18n pack: ' + name));
    if (i18nState[name]) {
      if (i18nState[name].status === 'done') return Promise.resolve(name);
      return i18nState[name].promise;
    }
    var st = i18nState[name] = { status: 'loading', promise: null };
    st.promise = new Promise(function (resolve, reject) {
      var el = document.createElement('script');
      el.src = def.src;
      el.async = true;
      el.setAttribute('data-i18n-pack', name);
      el.onload = function () {
        if (window.PINN_I18N && typeof PINN_I18N.apply === 'function') PINN_I18N.apply(document);
        resolve(name);
      };
      el.onerror = function () { el.remove(); delete i18nState[name]; reject(new Error('i18n pack failed: ' + def.src)); };
      document.head.appendChild(el);
    }).then(function () { st.status = 'done'; st.promise = null; return name; });
    return st.promise;
  }

  function lazyEnsureAssets(view) {
    var css = lazyCssForView(view);
    var i18n = lazyI18nForView(view);
    var work = css.map(ensureCss).concat(i18n.map(ensureI18n));
    return Promise.all(work);
  }

  // The shell renders a few translated labels during boot before setView() loads the first view.
  // Fetch that view's text packs first so none of those early labels falls back to a raw key.
  function lazyEnsureViewTexts(view) {
    return Promise.all(lazyI18nForView(view).map(ensureI18n)).then(function (result) {
      if (view === 'overview' && !textsReady) {
        textsReady = true;
        var pending = textWaiters;
        textWaiters = [];
        pending.forEach(function (fn) {
          try { fn(); } catch (err) { try { console.warn('[pinn.] deferred text init failed', err); } catch (e) { /* no console */ } }
        });
      }
      return result;
    });
  }

  // Startup modules that build translated DOM immediately defer that work until the first text packs exist.
  function lazyWhenTextsReady(fn) {
    if (typeof fn !== 'function') return;
    if (textsReady) { fn(); return; }
    textWaiters.push(fn);
  }

  function lazyLoadFailed() {
    var text = typeof tk === 'function' ? tk('lazy.loadFailed') : '加载失败，请检查网络后重试。';
    var box = document.getElementById('lazyLoadNotice');
    if (!box) {
      box = document.createElement('div');
      box.id = 'lazyLoadNotice';
      box.setAttribute('role', 'alert');
      box.style.cssText = 'position:fixed;left:50%;bottom:28px;transform:translateX(-50%);max-width:90vw;padding:10px 16px;border-radius:10px;background:#2f2a24;color:#fff;font-size:14px;line-height:1.4;z-index:100000;box-shadow:0 6px 20px rgba(0,0,0,.25);text-align:center;';
      document.body.appendChild(box);
    }
    box.textContent = text;
    clearTimeout(lazyLoadFailed.timer);
    lazyLoadFailed.timer = setTimeout(function () { box.remove(); }, 5000);
  }

  // The loading overlay itself lives in the inline boot script (window.pinnLazyBusy) so its code stays in
  // the page instead of a startup chunk; here only the two state changes are requested.
  function lazyBusy(on) {
    if (typeof window.pinnLazyBusy === 'function') window.pinnLazyBusy(on);
  }

  // Called by setView before anything changes. Returns true when the view has to wait for its scripts:
  // the navigation is then resumed by setView(view) once they are there (only if it is still the latest).
  function lazyRequestView(view) {
    var seq = ++viewSeq;
    var names = lazyGroupsForView(view);
    var cssNames = lazyCssForView(view);
    var packNames = lazyI18nForView(view);
    var pending = names.filter(function (n) { return !lazyIsLoaded(n); })
      .concat(cssNames.filter(function (n) { return !(cssState[n] && cssState[n].status === 'done'); }))
      .concat(packNames.filter(function (n) { return !(i18nState[n] && i18nState[n].status === 'done'); }));
    if (!pending.length) { lazyBusy(false); return false; }
    lazyBusy(true);
    Promise.all([Promise.all(names.map(lazyEnsureGroup)), lazyEnsureAssets(view)]).then(function () {
      if (seq !== viewSeq) return; // the user navigated somewhere else in the meantime
      lazyBusy(false);
      if (typeof setView === 'function') setView(view);
    }, function (err) {
      if (seq !== viewSeq) return;
      lazyBusy(false);
      try { console.warn('[pinn.] lazy view failed: ' + view, err); } catch (e) { /* no console */ }
      lazyLoadFailed();
    });
    return true;
  }

  function lazyPrefetchAll() {
    // Do not compete with the boot downloads on a slow connection: wait until the app is on screen.
    if (!window.__pinnBootSettled) { setTimeout(lazyPrefetchAll, 1500); return; }
    var conn = navigator.connection || navigator.mozConnection || navigator.webkitConnection;
    if (conn && conn.saveData) return;
    var names = Object.keys(groups);
    var i = 0;
    (function next() {
      if (i >= names.length) return;
      var name = names[i++];
      lazyEnsureGroup(name).then(next, next);
    })();
  }

  function schedulePrefetch() {
    if (typeof window.requestIdleCallback === 'function') window.requestIdleCallback(function () { lazyPrefetchAll(); }, { timeout: 6000 });
    else setTimeout(lazyPrefetchAll, 2500);
  }
  if (document.readyState === 'complete') schedulePrefetch();
  else window.addEventListener('load', schedulePrefetch, { once: true });

  window.lazyIsLoaded = lazyIsLoaded;
  window.lazyGroupsForView = lazyGroupsForView;
  window.lazyEnsureGroup = lazyEnsureGroup;
  window.lazyEnsureView = lazyEnsureView;
  window.lazyEnsureViewTexts = lazyEnsureViewTexts;
  window.lazyWhenTextsReady = lazyWhenTextsReady;
  window.lazyRequestView = lazyRequestView;
  window.lazyPrefetchAll = lazyPrefetchAll;
  window.lazyLoadFailed = lazyLoadFailed;
  (window.PINN_PARTS = window.PINN_PARTS || []).push('lazyload');
})();
