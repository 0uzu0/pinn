/* pinn. – view resources: which i18n namespaces and stylesheets stay in the shell and which are loaded
   on demand for a view. Shared by src/build.js, src/bundle.js, .github/scripts/check-keys.js and the
   browser runtime (the build writes the lists into src/frame.html). Keep selectors and views in sync. */
'use strict';

const registry = require('../pb_public/js/viewregistry.js');
const VIEWS = ['overview', 'calendar', 'recipes', 'tasks', 'household', 'lists', 'pantry', 'finance', 'documents', 'family', 'settings'];
registry.all().forEach(v => { if (!VIEWS.includes(v.id)) VIEWS.push(v.id); });
const ALL = VIEWS.slice();

// Namespaces that the shell itself needs on every page (navigation, account, settings, server texts, etc.).
const CORE_NS = ['app', 'nav', 'navbar', 'common', 'account', 'login', 'overview', 'dashboard', 'settings', 'srv', 'std', 'lazy', 'push', 'weather', 'weekday', 'holiday', 'security', 'rotation', 'invite', 'pet', 'home', 'loc', 'unit', 'sys', 'gh', 'stars', 'quiet', 'chat', 'undo', 'refresh', 'clash', 'dashBg', 'dashc', 'avatar', 'bw', 'sr', 'zr', 'lock', 'lockc', 'quick', 'trash', 'guests', 'ride', 'bday', 'offline', 'devices', 'tfa'];

// The namespaces are a partition: every key belongs to exactly one pack (or the core).
const I18N_PACKS = [
  { name: 'lists', namespaces: ['lists', 'qdone', 'shop'], views: ALL },
  { name: 'recipes', namespaces: ['recipe', 'meal', 'rp', 'cook', 'pantry', 'cat'], views: ['overview', 'recipes', 'pantry', 'lists', 'tasks', 'household', 'calendar', 'settings'] },
  { name: 'finance', namespaces: ['fin', 'fund', 'depot', 'contract', 'doc', 'bimp', 'pocket', 'vehicle', 'pdf'], views: ['overview', 'finance', 'documents', 'household', 'tasks', 'lists', 'family', 'settings'] },
  { name: 'people', namespaces: ['family', 'member', 'kid', 'household', 'emergency', 'sos', 'famTile', 'event', 'invite', 'pet', 'fmp'], views: ['overview', 'family', 'documents', 'finance', 'settings', 'tasks', 'household', 'lists'] },
  { name: 'calendar', namespaces: ['calForm', 'calLink', 'cal', 'repeat', 'holiday', 'outlook', 'wx'], views: ['overview', 'calendar', 'tasks', 'household', 'family', 'lists', 'settings'] },
  { name: 'extras', namespaces: null, views: ALL } // every namespace not listed above (help, smart, add-ons, maintenance, …)
];

// Rich page styles stay on demand; base, layout, overview and the theme overrides stay in the page.
const CORE_CSS = ['supplement', 'powersave', 'tokens', 'base', 'ui', 'mobile', 'sidebar', 'dashboard', 'overview', 'familytile', 'weather', 'weathericons'];
const THEME_CSS = ['darkcolors'];
const CSS_GROUPS = [
  { name: 'finance', files: ['finance', 'contracts', 'vehicles', 'documents', 'savings'], views: ['finance', 'documents', 'household', 'tasks', 'lists'] },
  { name: 'recipes', files: ['cooking'], views: ['recipes', 'pantry'] },
  { name: 'settings', files: ['settings', 'residence', 'settingsmenu'], views: ['settings'] },
  { name: 'family', files: ['family', 'emergency'], views: ['family'] },
  { name: 'calendar', files: ['calendarlanes'], views: ['calendar'] },
  { name: 'lists', files: ['lists'], views: ['lists', 'recipes', 'pantry'] },
  { name: 'globalextras', files: ['notices', 'shortcuts', 'celebrations', 'symbolcolors', 'banner', 'familypage', 'menubar', 'comfort', 'pullrefresh', 'tabarrows', 'streaks', 'timewheel'], views: ALL },
  { name: 'winterlook', files: ['winterlook'], views: ALL, afterTheme: true }
];

function cssForView() {
  return Object.fromEntries(VIEWS.map(v => {
    const e = registry.byId[v];
    const names = e && e.css ? (Array.isArray(e.css) ? e.css : String(e.css).split(',')) : CSS_GROUPS.filter(g => g.views.includes(v)).map(g => g.name);
    return [v, names.slice()];
  }));
}
function i18nForView() {
  return Object.fromEntries(VIEWS.map(v => {
    const e = registry.byId[v];
    const names = e && e.i18n ? (Array.isArray(e.i18n) ? e.i18n : String(e.i18n).split(',')) : I18N_PACKS.filter(g => g.views.includes(v)).map(g => g.name);
    return [v, names.slice()];
  }));
}

module.exports = { VIEWS, CORE_NS, I18N_PACKS, CORE_CSS, THEME_CSS, CSS_GROUPS, cssForView, i18nForView };
