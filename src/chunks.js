#!/usr/bin/env node
/* pinn. – stable startup chunk map (src/chunks.js, used by src/bundle.js)

   Startup scripts are the deferred <script> tags in src/frame.html that are not @lazy files. Each one
   belongs to exactly one ordered chunk: dist/app-1.js … dist/app-8.js. The mapping is by script name, so
   a changed file only changes the hash of the chunk it belongs to.

   Rules:
   - STARTUP_CHUNK_ORDER is the runtime order. A group must be one contiguous run in src/frame.html:
     every file of app-N comes before every file of app-(N+1), so the global execution order is unchanged.
   - STARTUP_CHUNK_OF is the file -> group table (script names without "js/" or ".js"). Every mapped
     name must still be an active startup script. Lazy-group files belong in src/frame.html @lazy only.
   - An unlisted startup script falls back to the last group ("misc") and the build prints a notice. It
     must be appended after all scripts of earlier groups; otherwise the build stops with an order error
     and the script has to be registered in the group whose run contains its frame position.
   - Keep every group populated: empty groups are rejected instead of silently changing app-N numbering.
   - Do not reorder files or groups here without preserving src/frame.html dependency order. */

'use strict';

const STARTUP_CHUNK_ORDER = [
  'shell',
  'account-state',
  'calendar-recipes',
  'tasks-system',
  'settings-sync',
  'finance-docs',
  'family-shell',
  'misc',
];

const STARTUP_MISC_GROUP = STARTUP_CHUNK_ORDER[STARTUP_CHUNK_ORDER.length - 1];

// File -> group. App numbers follow STARTUP_CHUNK_ORDER above (app-1.js, app-2.js, …).
const STARTUP_CHUNK_OF = {
  // app-1.js (shell): shell, shared UI, icon/sprite lookup and login/dashboard chrome
  weathericons: 'shell',
  symbols: 'shell',
  symbols2: 'shell',
  symbols3: 'shell',
  scenes: 'shell',
  banner: 'shell',
  bannerscenes: 'shell',
  bannerpicker: 'shell',
  symbolpicker: 'shell',
  basics: 'shell',
  polls: 'shell',
  perfmarks: 'shell',
  lazyload: 'shell',
  popups: 'shell',
  connection: 'shell',
  user: 'shell',
  viewregistry: 'shell',
  alerts: 'shell',
  apikeys: 'shell',
  vocab: 'shell',
  servermessages: 'shell',
  serveraccess: 'shell',
  keyboard: 'shell',
  loginscreen: 'shell',
  dashboard: 'shell',
  dashboardbackground: 'shell',
  profilepicker: 'shell',
  pinentry: 'shell',
  dashboardsession: 'shell',
  dashboardaccount: 'shell',
  // app-2.js (account-state): account/admin, state, persistence, overview and family sync
  familyadmin: 'account-state',
  setupstart: 'account-state',
  export: 'account-state',
  mainadmin: 'account-state',
  login: 'account-state',
  account: 'account-state',
  profiles: 'account-state',
  familyfields: 'account-state',
  state: 'account-state',
  uistate: 'account-state',
  routeparams: 'account-state',
  recipeimages: 'account-state',
  merge: 'account-state',
  persist: 'account-state',
  design: 'account-state',
  langsettings: 'account-state',
  standardnames: 'account-state',
  overview: 'account-state',
  familytile: 'account-state',
  birthdayparty: 'account-state',
  weathertile: 'account-state',
  birthdays: 'account-state',
  overviewsettings: 'account-state',
  familysync: 'account-state',
  areas: 'account-state',
  undo: 'account-state',
  // app-3.js (calendar-recipes): calendar, members, meal plan, recipes and shopping
  calendarsources: 'calendar-recipes',
  icsparser: 'calendar-recipes',
  timelayout: 'calendar-recipes',
  eventdetails: 'calendar-recipes',
  calendarfile: 'calendar-recipes',
  weather: 'calendar-recipes',
  residence: 'calendar-recipes',
  holidays: 'calendar-recipes',
  members: 'calendar-recipes',
  profilepicture: 'calendar-recipes',
  member: 'calendar-recipes',
  kidsdata: 'calendar-recipes',
  calendarview: 'calendar-recipes',
  calendartouch: 'calendar-recipes',
  mealplan: 'calendar-recipes',
  recipeparser: 'calendar-recipes',
  recipedialog: 'calendar-recipes',
  recipeframe: 'calendar-recipes',
  recipeamounts: 'calendar-recipes',
  shopping: 'calendar-recipes',
  shoppinglists: 'calendar-recipes',
  shoppinginput: 'calendar-recipes',
  recipes: 'calendar-recipes',
  recipeactions: 'calendar-recipes',
  // app-4.js (tasks-system): tasks and household, offline, views and system maintenance
  offline: 'tasks-system',
  taskextras: 'tasks-system',
  appbadge: 'tasks-system',
  trips: 'tasks-system',
  taskdata: 'tasks-system',
  household: 'tasks-system',
  rotation: 'tasks-system',
  tasksteps: 'tasks-system',
  tasks: 'tasks-system',
  smarthome: 'tasks-system',
  events: 'tasks-system',
  clashes: 'tasks-system',
  quickentry: 'tasks-system',
  views: 'tasks-system',
  versioncheck: 'tasks-system',
  backups: 'tasks-system',
  devices: 'tasks-system',
  unlock: 'tasks-system',
  menulock: 'tasks-system',
  errorlog: 'tasks-system',
  versionlog: 'tasks-system',
  // app-5.js (settings-sync): settings and themes, calendar sync, finance entry and pantry/scan
  invites: 'settings-sync',
  autodark: 'settings-sync',
  calsync: 'settings-sync',
  calendaraccount: 'settings-sync',
  calendarservice: 'settings-sync',
  settings: 'settings-sync',
  barcodescan: 'settings-sync',
  financeexpense: 'settings-sync',
  finrec: 'settings-sync',
  toast: 'settings-sync',
  finance: 'settings-sync',
  funds: 'settings-sync',
  pantry: 'settings-sync',
  // app-6.js (finance-docs): finance, savings, contracts and documents
  pantry2: 'finance-docs',
  savings: 'finance-docs',
  savingsetf: 'finance-docs',
  allowance: 'finance-docs',
  financeimport: 'finance-docs',
  contractdocs: 'finance-docs',
  contractdialogs: 'finance-docs',
  contractform: 'finance-docs',
  contracts: 'finance-docs',
  formwindow: 'finance-docs',
  docoutbox: 'finance-docs',
  documents: 'finance-docs',
  // app-7.js (family-shell): document preview, lists/search, family map and shortcut chrome
  resume: 'family-shell',
  pdfreader: 'family-shell',
  family: 'family-shell',
  appstart: 'family-shell',
  listpopups: 'family-shell',
  lists: 'family-shell',
  globalsearch: 'family-shell',
  familymap: 'family-shell',
  familysos: 'family-shell',
  emergencycard: 'family-shell',
  timezone: 'family-shell',
  shortcuts: 'family-shell',
  quickwindows: 'family-shell',
  menubar: 'family-shell',
  // app-8.js (misc): plugins, notices, help and other utilities (fallback for unlisted scripts)
  notices: 'misc',
  help: 'misc',
  extensions: 'misc',
  extensionapi: 'misc',
  outlook: 'misc',
};

module.exports = { STARTUP_CHUNK_ORDER, STARTUP_MISC_GROUP, STARTUP_CHUNK_OF };
