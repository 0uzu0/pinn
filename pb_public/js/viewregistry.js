/* pinn. - declarative registry for core views (js/viewregistry.js)
   A core view adds one entry here; the sidebar, menu list, help chapters, lock lists,
   search entries and the generic showSection path read their view data from this table.
   Only views listed here use the generic path - every other view keeps its old branch. */
(function (root) {
'use strict';
var E = [
 { id: 'pantry', section: 'pantrySection', icon: '🥫', key: 'nav.pantry', navOrder: 60, menuOrder: 40, guests: 'allow', kids: 'allow', render: 'renderPantry',
   keywords: 'lebensmittel lager vorratskammer', former: ['vorrat'], css: 'recipes,lists,globalextras,winterlook', i18n: 'lists,recipes,extras', lazy: 'pantryref', js: 'pantry,pantry2,pantryref' },
 { id: 'documents', section: 'documentsSection', icon: '🗂️', key: 'nav.documents', navOrder: 90, menuOrder: 90, guests: 'locked', kids: 'locked', render: 'renderDocuments', after: ['loadDocuments', 'docFlush'],
   keywords: 'unterlagen belege rechnungen', former: ['dokumente'], css: 'finance,globalextras,winterlook', i18n: 'lists,finance,people,extras', lazy: '', js: 'documents,docoutbox' }
];
var B = {};
E.forEach(v => { B[v.id] = v; });
var O = { overview: 10, calendar: 20, tasks: 30, family: 40, recipes: 50, lists: 70, finance: 80 };
function ord(id) { return (B[id] && B[id].navOrder) || O[id] || 1000; }
function all() { return E.slice(); }
function render(v) {
  if (!v || root.currentView !== v.id) return;
  var f = typeof v.render === 'function' ? v.render : root[v.render];
  if (typeof f !== 'function') return;
  root.safeRender(v.id, f);
  (v.after || []).forEach(n => { if (typeof root[n] === 'function') root[n](); });
}
function sync() {
  var s = document.getElementById('sidebarScroll');
  if (!s) return;
  var slot = s.querySelector('[data-nav-slot="home"]');
  all().sort((a, b) => ord(a.id) - ord(b.id)).forEach(v => {
    if (v.nav === false) return;
    var b = s.querySelector('[data-view="lists"]').cloneNode(false);
    b.dataset.tk = v.key; b.dataset.view = v.id;
    var r = [...s.querySelectorAll('.nav-item[data-view]')].find(x => ord(x.dataset.view) > ord(v.id));
    s.insertBefore(b, r || slot);
  });
}
var api = { byId: B, all: all, render: render };
if (typeof module === 'object' && module.exports) { module.exports = api; return; }
root.PinnViews = api;
if (typeof document !== 'undefined') sync();
(root.PINN_PARTS = root.PINN_PARTS || []).push('viewregistry');
})(typeof window !== 'undefined' ? window : this);
