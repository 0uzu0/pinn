/* pinn. – js/globalsearch.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Global search (split out of js/lists.js in 2.9.9.1, otherwise unchanged): the magnifier in the sidebar
   next to Account & Settings opens a search bar at the bottom in the style of the shopping input,
   suggestions appear above it while typing, the best one right above the field, and tapping one opens
   the matching page including the entry – no extra search page. Guests only find what they are allowed
   to see (isViewAllowed). All functions start with gs…, the wiring is initGlobalSearch.

   Loads right after js/lists.js: the collected sources include lists, menus, tasks, pantry and more from
   the other modules, but nothing here runs while the file loads except the keyboard wiring at the end,
   which only needs document and DOM ids from index.html. */
/* ==========================================================
   Global search
   ----------------------------------------------------------
   The magnifier in the sidebar (next to Account & Settings) opens a search bar at the bottom in the
   style of the shopping input. Suggestions appear above it while typing - the best one right above
   the field. Tapping one opens the matching page including the entry. No separate search page.
   Guests only find what they are allowed to see (isViewAllowed).
   ========================================================== */
let gsOpen = false;
let gsResults = [];
let gsActive = 0;
let gsRenderTimer = null;

const GS_MENU_KEYWORDS = {
  overview: 'start home dashboard wetter',
  pinnwand: 'nachrichten zettel notizen umfrage',
  calendar: 'termine kalender woche monat',
  recipes: 'essen kochen gerichte',
  pantry: 'lebensmittel lager vorratskammer',
lists: 'einkauf einkaufsliste einkaufen laden listen packliste packen koffer urlaub geschenke wunschzettel w\u00fcnsche checkliste ideen',
  tasks: 'todo erledigen',
household: 'putzen r\u00e4ume m\u00fcll m\u00fclltonnen',
finance: 'ausgaben budget sparen depot etf vertr\u00e4ge taschengeld geld',
  documents: 'unterlagen belege rechnungen',
fahrzeuge: 'auto fahrrad tanken t\u00fcv hu',
family: 'notfall notfallpass ortung standort karte live gps tracker hund katze haustiere tiere tierarzt impfung gassi f\u00fcttern unterwegs heimweg zuhause blutgruppe allergien medikamente',
};
// Maximum number of hits per kind, so that one kind does not fill the list on its own
const GS_TYPE_CAP = { menu: 4, settings: 4, account: 3, event: 6, task: 5, recipe: 6, precipe: 3, list: 4, item: 5, pantry: 5, pin: 4, doc: 5, contract: 4, recurring: 3, expense: 5, vehicle: 3, room: 3, member: 3, birthday: 3 };
const GS_TYPE_BIAS = { menu: 0, account: 1, settings: 2, member: 3, event: 4, task: 5, recipe: 6, list: 7, item: 8, pantry: 9, pin: 10, doc: 11, contract: 12, vehicle: 13, room: 14, birthday: 15, recurring: 16, expense: 17, precipe: 18 };
const GS_MAX_RESULTS = 30;

function gsNorm(str) {
return String(str == null ? '' : str).toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\u00df/g, 'ss');
}
function gsWords(q) { return gsNorm(q).split(/\s+/).filter(Boolean); }

// Score: smaller = better, -1 = no hit
function gsScore(title, hay, words, qn, deep) {
  const t = gsNorm(title);
  const h = t + ' ' + gsNorm(hay);
  if (words.every(w => h.includes(w))) {
    if (t === qn) return 0;
    if (t.startsWith(qn)) return 1;
    if (new RegExp('(^|[\\s\\-/(„"\'.,])' + qn.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).test(t)) return 2;
    if (t.includes(qn)) return 3;
    if (words.every(w => t.includes(w))) return 4;
    return 6;
  }
  if (deep && qn.length >= 3) {
    const d = h + ' ' + gsNorm(deep);
    if (words.every(w => d.includes(w))) return 8;
  }
  return -1;
}

function gsHiddenWithin(el, root) {
  let n = el;
  while (n && n !== root) {
    if (n.classList && n.classList.contains('hidden')) return true;
    n = n.parentElement;
  }
  return false;
}
function gsFmtDate(iso, withYear) {
  if (!/^\d{4}-\d{2}-\d{2}/.test(iso || '')) return '';
  const d = new Date(iso.slice(0, 10) + 'T00:00:00');
  const opts = { weekday: 'short', day: 'numeric', month: 'short' };
  if (withYear || d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
  return d.toLocaleDateString(sysLocale(), opts);
}
function gsDaysFromToday(iso) {
  const d = new Date(String(iso).slice(0, 10) + 'T00:00:00');
  return Math.round((d - new Date(new Date().toDateString())) / 86400000);
}
function gsJumpToDay(iso) {
  dayOffset = gsDaysFromToday(iso);
  calendarMode = 'day';
  currentView = 'calendar';
  setView('calendar');
  document.querySelectorAll('.mode-btn').forEach(b => b.classList.toggle('active', b.dataset.mode === 'day'));
}
function gsScrollTo(el) {
  if (!el) return;
  setTimeout(() => {
    try { el.scrollIntoView({ block: 'start', behavior: 'smooth' }); } catch (e) { el.scrollIntoView(); }
    if (window.scrollX || window.scrollY) window.scrollTo(0, 0);
  }, 60);
}

/* ---------- Sources ---------- */
function gsCollect(q) {
  const qn = gsNorm(q).trim();
  const words = gsWords(q);
  if (!words.length) return [];
  const out = [];
  const guest = typeof isCurrentUserGuest === 'function' && isCurrentUserGuest();
  const allowed = v => typeof isViewAllowed !== 'function' || isViewAllowed(v);
  const add = (type, o, title, hay, deep) => {
    // Other language: show and search the translated standard name, the stored text stays findable
    if (typeof title === 'string' && typeof i18nT === 'function') {
      const tt = i18nT(title);
      if (tt !== title) { hay = (hay || '') + ' ' + title; title = tt; }
    }
    const score = gsScore(title, hay, words, qn, deep);
    if (score < 0) return;
    out.push({ type, title: String(title || ''), score, tie: 0, ...o });
  };
  const safe = (fn) => { try { fn(); } catch (e) { /* source not ready yet - skip it */ } };

  // Menu items
  safe(() => {
    ALL_MENU_TABS.filter(t => allowed(t.id)).forEach(t => {
      add('menu', { icon: t.icon, typeLabel: tk('search.type.menu'), sub: tk('search.openPage'), run: () => setView(t.id) }, t.label, GS_MENU_KEYWORDS[t.id] || '');
    });
    add('menu', { icon: '👤', typeLabel: tk('search.type.menu'), sub: tk('search.accountSub'), run: () => setView('account') }, tk('search.account'), 'profil passwort pin abmelden benutzer');
    if (settingsFullAccess()) add('menu', { icon: '⚙️', typeLabel: tk('search.type.menu'), sub: tk('search.settingsSub'), run: () => setView('settings') }, tk('search.settings'), 'optionen design');
    add('menu', { icon: '📜', typeLabel: tk('search.type.menu'), sub: tk('search.changelogSub'), run: () => openChangelogTerminal() }, tk('search.changelog'), 'changelog updates version neuigkeiten');
    add('menu', { icon: '💡', typeLabel: tk('search.type.menu'), sub: tk('help.subtitle'), run: () => hlpOpen({}) }, tk('help.title'), 'hilfe help anleitung tutorial ayuda aide');
  });

  // Settings: every entry of the menu of the settings page with its way, its search words and the text of its card
  // (js/settingsmenu.js, since 1.184.0)
  if (settingsFullAccess() && typeof setmSearchItems === 'function') safe(() => {
    setmSearchItems().forEach(it => {
      add('settings', {
        icon: '⚙️', typeLabel: tk('search.settings'), sub: it.path,
        run: it.open,
      }, it.name, it.path + ' ' + it.keywords, it.text);
    });
  });

  // Account ("Logged in as" at the top of the settings): change password
  safe(() => {
    const root = document.getElementById('accountCard');
    const pwBtn = document.getElementById('openChangePasswordBtn');
    if (pwBtn && !gsHiddenWithin(pwBtn, root)) {
      add('account', { icon: '🔑', typeLabel: tk('search.account'), sub: tk('search.newPassword'), run: () => { setView('account'); pwBtn.click(); } }, tk('account.changePassword'), 'kennwort');
    }
  });

  // Family members
  if (!guest) safe(() => {
    members.forEach(m => {
      const label = memberLabel(m);
      add('member', {
        icon: '🧑', typeLabel: tk('search.type.family'), sub: (m.role && label !== m.role ? m.role + ' · ' : '') + tk('search.memberSub'),
        run: () => { if (allowed('family')) famOpenMember(m.id); else openMemberModal(m.id); },
      }, label, [m.name, m.role].join(' '));
    });
    // pets: add-on "Pets" since 1.173.0 (its search)
  });

  // Events: only one hit per event (series) - the next upcoming one, otherwise the last one
  if (allowed('calendar')) safe(() => {
    const today = isoDate(new Date());
    const best = new Map();
    events.forEach(ev => {
      if (!ev || !ev.date) return;
      const key = ev.pinnHref || ('t:' + ev.title);
      const cur = best.get(key);
      if (!cur) { best.set(key, ev); return; }
      const evUp = ev.date >= today, curUp = cur.date >= today;
      if (evUp && (!curUp || ev.date < cur.date)) best.set(key, ev);
      else if (!evUp && !curUp && ev.date > cur.date) best.set(key, ev);
    });
    best.forEach(ev => {
      const days = gsDaysFromToday(ev.date);
      const when = days === 0 ? tk('lists.when.today') : days === 1 ? tk('lists.when.tomorrow') : gsFmtDate(ev.date);
      const time = ev.fullDayFiller || !ev.time ? tk('search.allDay') : tk('cal.timeAt', { time: ev.time });
      const sub = [when, time, ev.location, ev.isRecurring ? 'wiederkehrend' : ''].filter(Boolean).join(' · ');
      const o = {
        icon: '📅', typeLabel: tk('search.type.event'), sub,
        run: () => {
          gsJumpToDay(ev.date);
          setTimeout(() => {
            try { showEventDetail(ev, document.getElementById('gsEventAnchor')); armCloseOnNextInteraction(); } catch (e) { /* show the day only */ }
          }, 120);
        },
      };
      const before = out.length;
      add('event', o, ev.title, [ev.location, ev.description, calendarLabel(ev.pinnCalName)].join(' '));
      if (out.length > before) out[out.length - 1].tie = days >= 0 ? days : 100000 - days;
    });
  });

  // Tasks
  if (allowed('tasks') || allowed('household')) safe(() => {
    taskRecords.forEach(a => {
      if (!a || !a.title) return;
      const isHousehold = !!a.household;
      if (isHousehold ? !allowed('household') : !allowed('tasks')) return;
      const sub = [a.done ? tk('lists.type.done') : (a.dueDate ? tk('search.due', { date: gsFmtDate(a.dueDate) }) : ''), a.fromTime ? tk('cal.timeAt', { time: a.fromTime + (a.toTime ? '–' + a.toTime : '') }) : '', isHousehold ? tk('search.household') : ''].filter(Boolean).join(' · ');
      const before = out.length;
      add('task', {
        icon: a.done ? '☑️' : '✅', typeLabel: tk('search.type.task'), sub,
        run: () => {
          if (isHousehold) { setView('household'); return; }
          setView('tasks');
          openEditTaskModal({ id: a.id });
        },
      }, a.title, typeof stripAssignedLine === 'function' ? stripAssignedLine(a.notes || '') : (a.notes || ''));
      if (out.length > before) out[out.length - 1].tie = a.done ? 100000 : Math.abs(gsDaysFromToday(a.dueDate || isoDate(new Date())));
    });
  });

  // Recipes (own ones, also by ingredients) and public ones
  if (allowed('recipes')) safe(() => {
    recipes.forEach(r => {
      if (!r || !r.title) return;
      const fav = typeof recipeFavorites !== 'undefined' && recipeFavorites.some(f => f.id === r.id);
      add('recipe', {
        icon: fav ? '❤️' : '🍽', typeLabel: tk('search.type.recipe'), sub: (r.categories || []).map(i18nT).join(', ') || tk('search.openRecipe'),
        run: () => { setView('recipes'); openRecipeDetailPage(r.id); },
      }, r.title, (Array.isArray(r.ingredients) ? r.ingredients : []).join(' '));
    });
    if (Array.isArray(publicRecipes)) publicRecipes.forEach(e => {
      if (!e || e.eigene || !e.data || !e.data.title) return;
      add('precipe', {
        icon: '🌍', typeLabel: tk('search.type.publicRecipe'), sub: tk('search.otherFamily'),
        run: () => { setView('recipes'); openRecipeDetailPage(null, e); },
      }, e.data.title, (Array.isArray(e.data.ingredients) ? e.data.ingredients : []).join(' '));
    });
  });

  // Shopping: lists and open items
  if (allowed('lists')) safe(() => {
    const lists = allShoppingLists();
    lists.forEach(l => {
      const open = shoppingItemsOfList(l.id).filter(x => !x.done).length;
      add('list', {
        icon: '🛒', typeLabel: tk('shop.shareTitle'), sub: open ? tk('shop.nOpen', { n: open }) : tk('lists.emptySmall'),
        run: () => { setView('lists'); openShoppingList(l.id); },
      }, l.name || tk('shop.shareTitle'), [l.store, l.domain].join(' '));
    });
    shoppingItems.forEach(it => {
      if (!it || it.done || !it.name) return;
      const listId = itemListId(it);
      const l = getShoppingList(listId);
      add('item', {
        icon: '🧺', typeLabel: tk('search.onList'), sub: [l ? l.name : '', it.qty, it.note].filter(Boolean).join(' · '),
        run: () => { setView('lists'); openShoppingList(listId); },
      }, it.name, it.note || '');
    });
    // Packing lists, gifts, wish lists, checklists, ideas
    familyLists.filter(lsVisible).map(lsView).forEach(l => {
      const t = lsType(l.type);
      const open = lsOpenItems(l).length;
      add('list', {
        icon: l.icon || t.icon, typeLabel: t.one, sub: open ? open + ' offen' : (l.items.length ? 'alles erledigt' : 'leer'),
        run: () => { setView('lists'); lsOpenList(l.id); },
      }, l.name || t.one, t.label + ' ' + (l.forName || ''));
      lsOpenItems(l).forEach(it => {
        if (!it || !it.text) return;
        add('item', {
          icon: t.icon, typeLabel: tk('search.onNamed', { name: t.one }), sub: [l.name, it.section, it.note].filter(Boolean).join(' · '),
          run: () => { setView('lists'); lsOpenList(l.id); },
        }, it.text, [it.note, it.forName].filter(Boolean).join(' '));
      });
    });
  });

  // Pantry
  if (allowed('pantry')) safe(() => {
    pantryItems.forEach(p => {
      if (!p || !p.name) return;
      const loc = typeof pantryLocation === 'function' ? pantryLocation(p.location) : null;
      const qty = [p.qty, p.unit].filter(x => x !== '' && x != null).join(' ');
      add('pantry', {
        icon: '🥫', typeLabel: tk('pantry.title'), sub: [qty, loc ? loc.label : ''].filter(Boolean).join(' · ') || tk('search.pantryItem'),
        run: () => { setView('pantry'); openPantryItemModal(p.id); },
      }, p.name, [p.note, loc ? loc.label : ''].join(' '));
    });
  });

  // Documents
  if (allowed('documents') && !guest) safe(() => {
    docAll().forEach(d => {
      if (!d) return;
      const cat = docCategory(d.category);
      add('doc', {
        icon: cat.icon || '🗂️', typeLabel: tk('search.type.doc'), sub: [i18nT(cat.label), d.issuer, vtFmt(d.date)].filter(Boolean).join(' · '),
        run: () => { setView('documents'); openDocDetail(d.id); },
      }, d.title || tk('search.type.doc'), [d.issuer, d.note, i18nT(cat.label), ...(d.files || [])].join(' '));
    });
  });

  // Finances: contracts, recurring transactions, transactions
  if (allowed('finance') && !guest && finance) safe(() => {
    const today = finTodayIso();
    vtContracts().forEach(c => {
      if (!c) return;
      const cat = vtCategory(c.category);
      add('contract', {
        icon: '📄', typeLabel: tk('search.type.contract'), sub: [c.provider, cat.label].filter(Boolean).join(' · '),
        run: () => { setView('finance'); openContractDetail(c.id); },
      }, c.name || c.provider || tk('search.type.contract'), [c.provider, c.customerNo, c.contractNo, c.note, cat.label].join(' '));
    });
    (finance.recurring || []).forEach(r => {
      if (!r || (r.contract && vtContract(r.contract))) return;
      const cat = finCategory(r.category);
      const amt = finRecurringAmountFor(r, today);
      add('recurring', {
        icon: '🔁', typeLabel: tk('search.type.recurring'), sub: [amt < 0 ? '+ ' + fmtEur(-amt) : fmtEur(amt), cat.label, r.until && r.until < today ? tk('search.ended') : ''].filter(Boolean).join(' · '),
        run: () => { setView('finance'); openExpenseModal({ recurring: r }); },
      }, r.title || cat.label, [r.note, cat.label].join(' '));
    });
    expenses.forEach(e => {
      if (!e || e.recurringId) return;
      const cat = finCategory(e.category);
      const before = out.length;
      add('expense', {
        icon: cat.icon || '💶', typeLabel: tk('search.type.expense'), sub: [vtFmt(e.date), finIsIncome(e) ? '+ ' + fmtEur(-e.amount) : fmtEur(e.amount), cat.label].filter(Boolean).join(' · '),
        run: () => { setView('finance'); openExpenseModal({ expense: e }); },
      }, finEntryTitle(e), [e.store, e.note, cat.label, ...((e.items || []).map(i => i && (i.name || i.text)))].join(' '));
      if (out.length > before) out[out.length - 1].tie = -gsDaysFromToday(e.date || today);
    });
  });

  // Vehicles: since 1.174.0 the add-on "vehicles" (search of the add-on interface)

  // Household: rooms
  if (allowed('household')) safe(() => {
    rooms.forEach(r => {
      if (!r || !r.name) return;
      add('room', { icon: r.icon || '🧹', typeLabel: tk('search.type.room'), sub: tk('search.household'), run: () => setView('household') }, r.name, '');
    });
  });

  // Birthdays (address book of the family, iCloud and Google contacts)
  safe(() => {
    const now = new Date(new Date().toDateString());
    (birthdayData && birthdayData.list || []).forEach(b => {
      let next = birthdayInYear(now.getFullYear(), b.m, b.d);
      if (next < now) next = birthdayInYear(now.getFullYear() + 1, b.m, b.d);
      const iso = isoDate(next);
      const days = gsDaysFromToday(iso);
      const age = b.y ? next.getFullYear() - b.y : null;
      const when = days === 0 ? tk('lists.when.today') : days === 1 ? tk('lists.when.tomorrow') : next.toLocaleDateString(sysLocale(), { day: 'numeric', month: 'long' });
      const before = out.length;
      add('birthday', {
        icon: '🎂', typeLabel: tk('search.type.birthday'), sub: when + (age ? ' · ' + tk('lists.turnsAge', { n: age }) : ''),
        run: () => { if (allowed('calendar')) gsJumpToDay(iso); else setView('overview'); },
      }, b.n, 'birthday');
      if (out.length > before) out[out.length - 1].tie = days;
    });
  });

  // Locked menus/areas (js/menulock.js, since 1.168.0): their entries are left out; menu items stay (they ask to unlock)
  if (typeof mlsHidden === 'function') {
    const lockOf = {
      event: 'calendar', task: 'tasks', recipe: 'recipes', precipe: 'recipes', list: 'lists', item: 'lists', pantry: 'pantry',
      doc: 'documents', contract: ['finance', 'finance:contracts'], recurring: ['finance', 'finance:expenses'],
      expense: ['finance', 'finance:expenses'], vehicle: 'vehicles', member: 'family', birthday: 'family',
    };
    for (let i = out.length - 1; i >= 0; i--) if (lockOf[out[i].type] && mlsHidden(lockOf[out[i].type])) out.splice(i, 1);
  }
  // Hits of add-ons (js/extensions.js, since 1.171.0) - the add-on returns its entries, the core scores them
  if (typeof paSearch === 'function') safe(() => {
    paSearch(words, q).forEach(h => {
      add('addon', { icon: h.icon, typeLabel: paName(h.addon), sub: h.sub, run: h.run }, h.title, h.hay);
    });
  });
  // Sort, limit per kind
  out.sort((a, b) => a.score - b.score || (GS_TYPE_BIAS[a.type] || 0) - (GS_TYPE_BIAS[b.type] || 0) || a.tie - b.tie || a.title.localeCompare(b.title, 'de'));
  const counts = {};
  const res = [];
  for (const r of out) {
    counts[r.type] = (counts[r.type] || 0) + 1;
    if (counts[r.type] > (GS_TYPE_CAP[r.type] || 5)) continue;
    res.push(r);
    if (res.length >= GS_MAX_RESULTS) break;
  }
  // Help topics (js/help.js): shown as their own group below the user's own entries
  try {
    if (typeof hlpSearch === 'function') hlpSearch(words, qn).forEach(h => res.push(h));
  } catch (e) { /* help is optional */ }
  return res;
}

/* ---------- Display ---------- */
function gsHighlight(title, q) {
  const qn = gsNorm(q).trim();
  const tn = gsNorm(title);
  const i = qn ? tn.indexOf(qn) : -1;
  if (i < 0 || tn.length !== title.length) return escapeHtml(title);
  return escapeHtml(title.slice(0, i)) + '<mark>' + escapeHtml(title.slice(i, i + qn.length)) + '</mark>' + escapeHtml(title.slice(i + qn.length));
}
function gsRender() {
  const input = document.getElementById('globalSearchInput');
  const box = document.getElementById('globalSearchResults');
  const q = input.value;
  if (!q.trim()) {
    gsResults = [];
    box.innerHTML = '';
    box.classList.remove('gs-show');
    gsSyncLayout();
    return;
  }
  gsResults = gsCollect(q);
  gsActive = 0;
  if (!gsResults.length) {
    box.innerHTML = `<div class="gs-empty">${escapeHtml(tk('search.noHits', { q: q.trim() }))}</div>`;
  } else {
    // column-reverse: the first (best) hit is at the bottom, right above the search field.
    // Help topics come last in the list and therefore sit above the user's own entries, under their own header.
    const rowHtml = (r, i) => `
      <button type="button" class="gs-row${i === gsActive ? ' gs-active' : ''}" role="option" data-gs="${i}">
        <span class="gs-ico">${escapeHtml(r.icon || '•')}</span>
        <span class="gs-txt">
          <span class="gs-title">${gsHighlight(r.title, q)}</span>
          <span class="gs-sub"><span class="gs-type">${escapeHtml(r.typeLabel)}</span>${r.sub ? ' · ' + escapeHtml(r.sub) : ''}</span>
        </span>
        <span class="gs-chev" aria-hidden="true">›</span>
      </button>`;
    const ownRows = [];
    const helpRows = [];
    gsResults.forEach((r, i) => (r.group === 'help' ? helpRows : ownRows).push(rowHtml(r, i)));
    let html = ownRows.join('');
    if (helpRows.length) {
      if (ownRows.length) html += `<div class="gs-group">${escapeHtml(tk('search.group.own'))}</div>`;
      html += helpRows.join('') + `<div class="gs-group gs-group-help">${escapeHtml(tk('search.group.help'))}</div>`;
    }
    box.innerHTML = html;
  }
  box.classList.add('gs-show');
  box.scrollTop = box.scrollHeight;
  gsSyncLayout();
}
function gsScheduleRender() {
  clearTimeout(gsRenderTimer);
  gsRenderTimer = setTimeout(gsRender, 60);
}
function gsSetActive(i) {
  if (!gsResults.length) return;
  gsActive = Math.max(0, Math.min(gsResults.length - 1, i));
  document.querySelectorAll('#globalSearchResults .gs-row').forEach(row => {
    const on = Number(row.dataset.gs) === gsActive;
    row.classList.toggle('gs-active', on);
    if (on) row.scrollIntoView({ block: 'nearest' });
  });
}
function gsRunResult(i) {
  const r = gsResults[i];
  if (!r) return;
  closeGlobalSearch();
  setTimeout(() => {
    try { r.run(); } catch (e) { console.error('Search: could not open the entry', e); }
  }, 30);
}

/* ---------- Keyboard (iPhone/iPad): the search bar floats right above the keyboard ---------- */
function gsSyncLayout() {
  if (!gsOpen) return;
  const wrap = document.getElementById('globalSearch');
  const box = document.getElementById('globalSearchResults');
  const field = document.getElementById('globalSearchField');
  const input = document.getElementById('globalSearchInput');
  const kb = getKeyboardState();
  let space;
  if (kb.open && document.activeElement === input) {
    wrap.classList.add('gs-kb');
    wrap.style.top = kb.bottom + 'px';
    wrap.style.bottom = 'auto';
    wrap.style.transform = 'translateY(-100%)';
    space = kb.height;
  } else {
    wrap.classList.remove('gs-kb');
    wrap.style.top = '';
    wrap.style.bottom = '';
    wrap.style.transform = '';
    space = window.innerHeight;
  }
  const maxH = Math.max(120, Math.min(space * (kb.open ? 1 : 0.62), space) - field.offsetHeight - (kb.open ? 40 : 110));
  box.style.maxHeight = maxH + 'px';
}

/* ---------- Open / close ---------- */
function openGlobalSearch() {
  if (!familyRecordId) return;
  if (typeof setSidebar === 'function') setSidebar(false);
  const wrap = document.getElementById('globalSearch');
  const input = document.getElementById('globalSearchInput');
  gsOpen = true;
  document.getElementById('globalSearchBackdrop').classList.add('gs-open');
  wrap.classList.add('gs-open');
  input.value = '';
  gsRender();
  input.focus(); // synchronously in the tap event, so that iOS opens the keyboard
  [0, 100, 300, 600, 900].forEach(ms => setTimeout(gsSyncLayout, ms));
  // Fetch data in the background that is otherwise only loaded when its page is opened
  if (!isCurrentUserGuest()) {
    const reRender = () => { if (gsOpen && input.value.trim()) gsRender(); };
    try { if (!expensesLoaded) Promise.resolve(loadExpenses()).then(reRender).catch(() => {}); } catch (e) { /* ignore */ }
    try { Promise.resolve(loadDocuments()).then(reRender).catch(() => {}); } catch (e) { /* ignore */ }
  }
}
function closeGlobalSearch() {
  if (!gsOpen) return;
  gsOpen = false;
  clearTimeout(gsRenderTimer);
  const wrap = document.getElementById('globalSearch');
  const input = document.getElementById('globalSearchInput');
  input.blur();
  wrap.classList.remove('gs-open', 'gs-kb');
  wrap.style.top = '';
  wrap.style.bottom = '';
  wrap.style.transform = '';
  document.getElementById('globalSearchBackdrop').classList.remove('gs-open');
  const box = document.getElementById('globalSearchResults');
  box.innerHTML = '';
  box.classList.remove('gs-show');
  input.value = '';
  gsResults = [];
  setTimeout(() => { if (typeof syncGlobalKeyboardLayout === 'function') syncGlobalKeyboardLayout(); }, 150);
}

(function initGlobalSearch() {
  const btn = document.getElementById('globalSearchBtn');
  const input = document.getElementById('globalSearchInput');
  const box = document.getElementById('globalSearchResults');
  if (!btn || !input || !box) return;
  btn.addEventListener('click', (e) => { e.stopPropagation(); openGlobalSearch(); });
  document.getElementById('globalSearchClose').addEventListener('click', closeGlobalSearch);
  document.getElementById('globalSearchBackdrop').addEventListener('click', closeGlobalSearch);
  input.addEventListener('input', gsScheduleRender);
  input.addEventListener('focus', () => [0, 100, 300, 600].forEach(ms => setTimeout(gsSyncLayout, ms)));
  input.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') { e.preventDefault(); closeGlobalSearch(); }
    else if (e.key === 'Enter') { e.preventDefault(); clearTimeout(gsRenderTimer); gsRender(); gsRunResult(gsActive); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); gsSetActive(gsActive + 1); }   // up = next hit
    else if (e.key === 'ArrowDown') { e.preventDefault(); gsSetActive(gsActive - 1); }
  });
  // Tapping a suggestion must not leave the search field first - otherwise the keyboard
  // closes, the bar slides away and the tap lands next to it.
  box.addEventListener('mousedown', (e) => e.preventDefault());
  box.addEventListener('click', (e) => {
    const row = e.target.closest('.gs-row');
    if (row) gsRunResult(Number(row.dataset.gs));
  });
  if (window.visualViewport) {
    window.visualViewport.addEventListener('resize', gsSyncLayout);
    window.visualViewport.addEventListener('scroll', gsSyncLayout);
  }
  window.addEventListener('resize', gsSyncLayout);
  // On a computer: Ctrl/⌘ + K opens the search
  document.addEventListener('keydown', (e) => {
    if ((e.metaKey || e.ctrlKey) && !e.altKey && (e.key === 'k' || e.key === 'K')) {
      if (!familyRecordId || document.getElementById('appRoot').classList.contains('hidden')) return;
      e.preventDefault();
      if (gsOpen) closeGlobalSearch(); else openGlobalSearch();
    }
  });
})();

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('globalsearch');
