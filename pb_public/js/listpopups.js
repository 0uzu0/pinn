/* pinn. – js/listpopups.js
   Part of the pinn. web app (pb_public/index.html). Classic <script>, no build step: everything shares
   one global scope with index.html and the other files in js/.

   Popups of the lists (split out of js/lists.js in 2.9.9.1, otherwise unchanged): new/edit list with the
   template pane (own templates, birthday lists, persons and days), starting a packing list from a calendar
   appointment, new/edit item, and "missing → onto a shopping list". Names start with ls… (lsListCtx,
   lsItemCtx, lsOpenListModal, lsOpenItemModal, lsOpenShopModal …).

   Loads right before js/lists.js: nothing here runs while the file loads, but the wiring at the end of
   js/lists.js binds the popup buttons and the outside-click handlers while it loads. */
/* ---------- Popup: new list / edit list ---------- */
let lsListCtx = null; // { mode, type, tpl, listId, icon, owner, persons, nameAuto }

function lsTplItemCount(tpl) {
  return (tpl.sections || []).reduce((s, [, arr]) => s + (arr || []).length, 0);
}
function lsTplHasPersonal(tpl) {
  return (tpl.sections || []).some(([, arr]) => (arr || []).some(x => typeof x === 'string' ? x.startsWith('@') : !!(x && x.personal)));
}
function lsTplName(tpl) {
  const now = new Date();
  let year = now.getFullYear();
  if (tpl.date === 'xmas' && now.getMonth() === 11 && now.getDate() > 26) year++;
  return lsTplText(tpl.name, { year }).replace('{jahr}', year);
}
function lsTplDate(tpl) {
  if (tpl.date === 'xmas') {
    const now = new Date();
    let y = now.getFullYear();
    if (now.getMonth() === 11 && now.getDate() > 26) y++;
    return `${y}-12-24`;
  }
  return tpl.dateValue || '';
}
function lsBirthdayTemplates() {
  if (typeof upcomingBirthdays !== 'function') return [];
  try {
    return upcomingBirthdays(60).slice(0, 4).map(b => ({
      id: 'bday:' + b.n, icon: '🎂', name: tk('lists.birthdayOf', { name: b.n }), forName: b.n, contactId: b.c || '', dateValue: lsYmd(b.next),
      hint: birthdayWhenText(b.diff) + (b.age ? ' · ' + tk('lists.turnsAge', { n: b.age }) : ''), sections: [],
    }));
  } catch (e) { return []; }
}

function lsOpenListModal(listId) {
  const l = listId ? lsGetList(listId) : null;
  const type = l ? l.type : listsTab;
  const t = lsType(type);
  if (t.id === 'shopping') return;
  lsListCtx = { mode: l ? 'edit' : 'new', type, tpl: null, listId: l ? l.id : null, icon: l ? (l.icon || t.icon) : t.icon, owner: l ? (l.memberId || '') : '', persons: [], nameAuto: !l, hidden: l && Array.isArray(l.hiddenFrom) ? l.hiddenFrom.slice() : [],
    prefill: !l && type === 'pack' ? lsPackPrefill : null };
  lsPackPrefill = null;
  document.getElementById('lsListError').classList.add('hidden');
  document.getElementById('lsListModal').classList.remove('hidden');
  if (l) {
    document.getElementById('lsListTitle').textContent = tk('lists.editNamed', { name: t.one });
    document.getElementById('lsListSubtitle').textContent = '';
    lsShowListForm(l);
  } else {
    document.getElementById('lsListTitle').textContent = t.newOne;
    document.getElementById('lsListSubtitle').textContent = lsListCtx.prefill ? lsPrefillLabel(lsListCtx.prefill) : (t.wish ? tk('lists.chooseKind') : tk('lists.chooseTemplate'));
    lsRenderTplPane();
  }
}
function lsRenderTplPane() {
  const ctx = lsListCtx;
  const t = lsType(ctx.type);
  document.getElementById('lsTplPane').classList.remove('hidden');
  document.getElementById('lsFormPane').classList.add('hidden');
  const tplBtn = (tpl, own) => {
    const n = lsTplItemCount(tpl);
    const name = t.wish ? (tpl.occasion ? tk('lists.wishOccasion', { occasion: lsTplText(tpl.occasion) }) : t.one) : lsTplName(tpl);
    const small = tpl.hint || (n ? tk('lists.nEntries', { n }) : (t.wish ? tk('lists.emptySmall') : tk('lists.forCollecting')));
    return `<button type="button" class="ls-tpl" data-tpl="${escapeHtml(tpl.id)}">
      <span class="ls-tpl-ic">${escapeHtml(tpl.icon || t.icon)}</span>
      <span class="ls-tpl-tx"><span>${escapeHtml(name)}</span><small>${escapeHtml(small)}</small></span>
      ${own ? `<span class="ls-tpl-del" data-deltpl="${escapeHtml(tpl.id)}" role="button" aria-label="${escapeHtml(tk('lists.deleteTpl'))}" title="${escapeHtml(tk('lists.deleteTpl'))}">×</span>` : ''}
    </button>`;
  };
  let html = '';
  if (!t.wish) {
    html += `<div class="ls-tpl-grid"><button type="button" class="ls-tpl" data-tpl="__empty"><span class="ls-tpl-ic">✏️</span><span class="ls-tpl-tx"><span>${escapeHtml(tk('lists.emptyList'))}</span><small>${escapeHtml(tk('lists.fillYourself'))}</small></span></button></div>`;
  }
  const own = listTemplates.filter(x => x.type === ctx.type);
  if (own.length) html += `<div class="ls-tpl-head">${escapeHtml(tk('lists.ownTemplates'))}</div><div class="ls-tpl-grid">${own.map(x => tplBtn(x, true)).join('')}</div>`;
  if (t.gift) {
    const bdays = lsBirthdayTemplates();
    if (bdays.length) html += `<div class="ls-tpl-head">${escapeHtml(tk('lists.birthdaySoon'))}</div><div class="ls-tpl-grid">${bdays.map(x => tplBtn(x, false)).join('')}</div>`;
  }
  const builtIn = LIST_TEMPLATES[ctx.type] || [];
  const sugId = ctx.prefill ? lsPrefillTemplate(ctx.prefill) : '';
  const sug = sugId ? builtIn.find(x => x.id === sugId) : null;
  if (sug) html = `<div class="ls-tpl-head">${escapeHtml(tk('lists.suggestion'))}</div><div class="ls-tpl-grid">${tplBtn(sug, false)}</div>` + html;
  if (builtIn.length) html += `<div class="ls-tpl-head">${escapeHtml(t.wish ? tk('lists.kind') : tk('lists.templates'))}</div><div class="ls-tpl-grid">${builtIn.map(x => tplBtn(x, false)).join('')}</div>`;
  const grid = document.getElementById('lsTplGrid');
  grid.innerHTML = html;
  grid.querySelectorAll('[data-deltpl]').forEach(x => x.addEventListener('click', (e) => {
    e.stopPropagation();
    const tpl = listTemplates.find(v => v.id === x.dataset.deltpl);
    if (!tpl) return;
    undoBegin(tpl.name);
    listTemplates = listTemplates.filter(v => v.id !== tpl.id);
    persistState();
    lsRenderTplPane();
  }));
  grid.querySelectorAll('[data-tpl]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.tpl;
    let tpl = null;
    if (id === '__empty') tpl = { id: '__empty', icon: t.icon, name: '', sections: [] };
    else tpl = listTemplates.find(x => x.id === id) || lsBirthdayTemplates().find(x => x.id === id) || (LIST_TEMPLATES[ctx.type] || []).find(x => x.id === id);
    if (!tpl) return;
    ctx.tpl = tpl;
    ctx.icon = tpl.icon || t.icon;
    lsShowListForm(null);
  }));
}
function lsShowListForm(l) {
  const ctx = lsListCtx;
  const t = lsType(ctx.type);
  const tpl = ctx.tpl;
  const isNew = ctx.mode === 'new';
  document.getElementById('lsTplPane').classList.add('hidden');
  document.getElementById('lsFormPane').classList.remove('hidden');
  if (isNew) document.getElementById('lsListSubtitle').textContent = tpl && tpl.id !== '__empty' && !t.wish ? tk('lists.templateNamed', { name: lsTplName(tpl) }) : '';
  const pf = isNew ? ctx.prefill : null;

  const nameEl = document.getElementById('lsListName');
  nameEl.placeholder = t.wish ? tk('lists.ph.wishName') : t.gift ? tk('lists.ph.giftName') : t.id === 'pack' ? tk('lists.ph.packName') : tk('shop.list.name');
  if (l) nameEl.value = l.name || '';
  else if (t.wish) nameEl.value = '';
  else nameEl.value = pf && pf.title ? pf.title : (tpl && tpl.id !== '__empty' ? lsTplName(tpl) : '');

  // Icon
  const icons = [...new Set([ctx.icon, ...(LS_ICONS[ctx.type] || [])])];
  const iconsEl = document.getElementById('lsListIcons');
  const drawIcons = () => {
    iconsEl.innerHTML = icons.map(ic => `<button type="button" class="ls-pick emoji${ic === ctx.icon ? ' active' : ''}" data-ic="${escapeHtml(ic)}">${escapeHtml(ic)}</button>`).join('');
    iconsEl.querySelectorAll('[data-ic]').forEach(b => b.addEventListener('click', () => { ctx.icon = b.dataset.ic; drawIcons(); }));
  };
  drawIcons();

  // Wish list: whose
  const ownerWrap = document.getElementById('lsListOwnerWrap');
  ownerWrap.classList.toggle('hidden', !t.wish);
  if (t.wish) {
    if (isNew && !ctx.owner) { const me = currentMember(); ctx.owner = me ? me.id : ''; }
    const ownerEl = document.getElementById('lsListOwner');
    const autoName = id => {
      const m = memberById(id);
      if (!m) return '';
      return tpl && tpl.occasion ? tk('lists.wishOccasionOf', { occasion: lsTplText(tpl.occasion), name: memberLabelRaw(m) }) : tk('lists.wishOf', { name: memberLabelRaw(m) });
    };
    const drawOwner = () => {
      ownerEl.innerHTML = members.map(m => `<button type="button" class="ls-pick${ctx.owner === m.id ? ' active' : ''}" data-ow="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('')
        || '<span class="text-xs text-ink/40">' + escapeHtml(tk('lists.noMembers')) + '</span>';
      ownerEl.querySelectorAll('[data-ow]').forEach(b => b.addEventListener('click', () => {
        ctx.owner = b.dataset.ow;
        if (ctx.nameAuto) nameEl.value = autoName(ctx.owner);
        drawOwner();
      }));
    };
    drawOwner();
    if (isNew && ctx.owner && !nameEl.value) nameEl.value = autoName(ctx.owner);
  }
  nameEl.oninput = () => { ctx.nameAuto = false; };

  // Date
  const dateWrap = document.getElementById('lsListDateWrap');
  dateWrap.classList.toggle('hidden', !t.date);
  document.getElementById('lsListDateLabel').textContent = t.date || tk('lists.modal.date');
  document.getElementById('lsListDate').value = l ? (l.date || '') : (tpl ? lsTplDate(tpl) : '');

  // Persons (only when creating a packing list with personal items)
  const showPersons = isNew && t.members && tpl && lsTplHasPersonal(tpl) && members.length > 0;
  document.getElementById('lsListPersonsWrap').classList.toggle('hidden', !showPersons);
  if (showPersons) {
    if (!ctx.persons.length) ctx.persons = members.filter(m => !lsIsPet(m)).map(m => m.id);
    const pEl = document.getElementById('lsListPersons');
    const drawP = () => {
      pEl.innerHTML = members.map(m => `<button type="button" class="ls-pick${ctx.persons.includes(m.id) ? ' active' : ''}" data-pp="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
      pEl.querySelectorAll('[data-pp]').forEach(b => b.addEventListener('click', () => {
        const id = b.dataset.pp;
        ctx.persons = ctx.persons.includes(id) ? ctx.persons.filter(x => x !== id) : [...ctx.persons, id];
        drawP();
      }));
    };
    drawP();
  }
  const showDays = isNew && tpl && tpl.days;
  document.getElementById('lsListDaysWrap').classList.toggle('hidden', !showDays);
  document.getElementById('lsListDays').value = showDays ? '7' : '';

  // Private
  const privWrap = document.getElementById('lsListPrivateWrap');
  privWrap.classList.toggle('hidden', !!t.wish);
  privWrap.classList.toggle('flex', !t.wish);
  const privEl = document.getElementById('lsListPrivate');
  privEl.checked = l ? !!l.privateTo : !!t.privateDefault;
  // Gifts that are not private: choose who must never see the list (the recipients)
  const hidWrap = document.getElementById('lsListHiddenWrap');
  const hidEl = document.getElementById('lsListHidden');
  const drawHidden = () => {
    hidWrap.classList.toggle('hidden', !t.gift || privEl.checked);
    hidEl.innerHTML = members.filter(m => !lsIsPet(m)).map(m => `<button type="button" class="ls-pick${ctx.hidden.includes(m.id) ? ' active' : ''}" data-hid="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
    hidEl.querySelectorAll('[data-hid]').forEach(b => b.addEventListener('click', () => {
      const id = b.dataset.hid;
      ctx.hidden = ctx.hidden.includes(id) ? ctx.hidden.filter(x => x !== id) : [...ctx.hidden, id];
      drawHidden();
    }));
  };
  privEl.onchange = drawHidden;
  drawHidden();

  document.getElementById('lsListDeleteBtn').classList.toggle('hidden', isNew);
  document.getElementById('lsListBackBtn').classList.toggle('hidden', !isNew);
  document.getElementById('lsListSaveBtn').textContent = isNew ? tk('common.create') : tk('common.save');
  lsTripInit(l);
  if (pf) lsApplyPrefill(pf);
  if (isNew && !isMobile() && !t.wish && !pf) setTimeout(() => { nameEl.focus(); nameEl.select(); }, 50);
  armModalSnapshot('lsListModal');
}
function lsCloseListModal() {
  document.getElementById('lsListModal').classList.add('hidden');
  lsListCtx = null;
}
function lsBuildItems(tpl, persons, days) {
  const items = [];
  const now = Date.now();
  let n = 0;
  (tpl.sections || []).forEach(([sec, arr]) => (arr || []).forEach(raw => {
    let text = typeof raw === 'string' ? raw : (raw && raw.text) || '';
    let personal = typeof raw === 'string' ? false : !!(raw && raw.personal);
    if (text.startsWith('@')) { personal = true; text = text.slice(1); }
    text = lsTplText(text);
    if (text.includes('{t}')) text = days > 0 ? text.replace('{t}', days) : text.replace(/\s*\(\{t\}×?\)/, '').replace('{t}', '').trim();
    if (!text) return;
    const mk = memberId => {
      const it = { id: lsId('fi'), text, done: false, createdAt: now + (n++) };
      if (sec) it.section = lsTplText(sec);
      if (memberId) it.memberId = memberId;
      if (tpl.forName) it.forName = tpl.forName;
      if (tpl.contactId) it.contactId = tpl.contactId;
      if (lsListCtx && lsListCtx.type === 'gift') it.status = 'idea';
      return it;
    };
    if (personal && persons.length) persons.forEach(pid => items.push(mk(pid)));
    else items.push(mk(''));
  }));
  return items;
}
function lsSaveListFromModal() {
  const ctx = lsListCtx;
  if (!ctx) return;
  const t = lsType(ctx.type);
  const err = document.getElementById('lsListError');
  let name = document.getElementById('lsListName').value.trim();
  if (t.wish && !ctx.owner) { err.textContent = tk('lists.chooseOwner'); err.classList.remove('hidden'); return; }
  if (!name) {
    if (t.wish) { const m = memberById(ctx.owner); name = tk('lists.wishOf', { name: m ? memberLabelRaw(m) : '' }).trim(); }
    else { err.textContent = tk('common.needName'); err.classList.remove('hidden'); return; }
  }
  let date = t.date ? (document.getElementById('lsListDate').value || '') : '';
  const trip = lsTripData();
  if (t.id === 'pack') date = trip ? (trip.dateOnly || trip.from) : '';
  const tripTips = trip && !trip.dateOnly && ctx.mode === 'new' && document.getElementById('lsTripTips').checked ? (ctx.tripTips || []) : [];
  const priv = !t.wish && document.getElementById('lsListPrivate').checked;
  const data = { name, icon: ctx.icon || t.icon };
  if (date) data.date = date;
  if (t.wish) data.memberId = ctx.owner;
  if (ctx.mode === 'edit') {
    lsUpdateList(ctx.listId, l => {
      const c = { ...l, ...data };
      if (!date) delete c.date;
      if (t.id === 'pack') { if (trip && !trip.dateOnly) c.trip = trip; else delete c.trip; }
      if (priv) c.privateTo = lsMyUserId(); else delete c.privateTo;
      if (t.gift && !priv && ctx.hidden.length) c.hiddenFrom = ctx.hidden.slice(); else delete c.hiddenFrom;
      return c;
    });
    lsCloseListModal();
    lsCommit();
    try { refreshTripCalendar(); } catch (e) { /* ignore */ }
    return;
  }
  const tpl = ctx.tpl || { sections: [] };
  const days = Math.max(0, Math.min(99, parseInt(document.getElementById('lsListDays').value, 10) || 0));
  const persons = t.members ? ctx.persons.filter(id => memberById(id)) : [];
  const l = { id: lsId('fl'), type: ctx.type, ...data, createdAt: Date.now(), createdBy: lsMyUserId(), items: lsBuildItems(tpl, persons, days) };
  if (tpl.forName) l.forName = tpl.forName;
  if (tpl.contactId) l.contactId = tpl.contactId;
  if (priv) l.privateTo = lsMyUserId();
  if (t.gift && !priv && ctx.hidden.length) l.hiddenFrom = ctx.hidden.slice();
  if (trip && !trip.dateOnly) l.trip = trip;
  if (ctx.prefill && ctx.prefill.key) l.eventKey = String(ctx.prefill.key).slice(0, 140);
  if (tripTips.length) {
    const have = new Set(l.items.map(i => normalizeForGrouping(i.text || '')));
    const now = Date.now();
    tripTips.filter(x => !have.has(normalizeForGrouping(x))).forEach((text, i) => l.items.push({ id: lsId('fi'), text, done: false, section: tk('lists.weatherTips'), createdAt: now + 1000 + i }));
  }
  familyLists = [...familyLists, l];
  lsCloseListModal();
  persistState();
  lsOpenList(l.id);
  try { refreshTripCalendar(); } catch (e) { /* ignore */ }
}
function lsDeleteListFromModal() {
  const ctx = lsListCtx;
  const l = ctx && lsGetList(ctx.listId);
  if (!l) return;
  // A packing list with destination and dates is a trip: it also disappears from the calendar and from the year in review
  if (l.type === 'pack' && tripValid(l) && !confirm(tk('lists.confirmDelete', { name: l.name || lsType(l.type).one, n: l.items.length }) + '\n\n' + tk('lists.confirmDeleteTrip', { range: tripRangeText(l) }))) return;
  undoBegin(l.name || lsType(l.type).one);
  familyLists = familyLists.filter(x => x.id !== l.id);
  lsCloseListModal();
  listsDetailId = null;
  lsCommit();
  try { refreshTripCalendar(); } catch (e) { /* ignore */ }
}

/* ---------- Packing list from a calendar appointment (1.62) ----------
   From the event popup ("Create packing list") or the push of pb_hooks/pinn-packinglist.js
   (/?packingList=1&title=…&from=…&until=…&place=…&kind=…&key=…; until 2.0.0 German parameters): opens a new packing list with a
   suggested template; name, period and destination search are filled in already. */
var lsPackPrefill = null; // { title, from, until, place, kind, key }
function lsStartPackFromEvent(pf) {
  if (!isViewAllowed('lists') || isCurrentUserGuest()) return;
  const iso = v => (/^\d{4}-\d{2}-\d{2}$/.test(String(v || '')) ? String(v) : '');
  const from = iso(pf.from), until = iso(pf.until) >= from ? iso(pf.until) : from;
  setView('lists');
  listsTab = 'pack';
  listsDetailId = null;
  try { renderShoppingList(); } catch (e) { /* ignore */ }
  lsPackPrefill = { title: String(pf.title || '').slice(0, 80), from: from, until: until, place: String(pf.place || '').slice(0, 80), kind: String(pf.kind || ''), key: String(pf.key || '') || (String(pf.title || '') + '|' + from) };
  lsOpenListModal(null);
}
function lsPrefillLabel(pf) {
  const fmt = d => new Date(d + 'T12:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short' });
  return '🗓️ ' + (pf.title || '') + (pf.from ? ' · ' + fmt(pf.from) + (pf.until && pf.until !== pf.from ? ' – ' + fmt(pf.until) : '') : '');
}
function lsPrefillTemplate(pf) {
  const t = String(pf.title || '').toLowerCase();
  if (PINN_VOCAB.value('listTemplate', pf.kind) === 'business') return 'business';
  if (/ski|snowboard/.test(t)) return 'winter';
  if (/camping|zelt/.test(t)) return 'camping';
  const days = pf.from && pf.until ? daysBetweenDateStrs(pf.from, pf.until) + 1 : 0;
  return days && days <= 3 ? 'citytrip' : 'summer';
}
function lsApplyPrefill(pf) {
  const ctx = lsListCtx;
  if (!ctx || !ctx.trip) return;
  if (pf.from) { ctx.trip.from = pf.from; document.getElementById('lsTripFrom').value = pf.from; }
  if (pf.until) { ctx.trip.to = pf.until; document.getElementById('lsTripTo').value = pf.until; }
  ctx.nameAuto = false;
  try { lsTripDays(); } catch (e) { /* ignore */ }
  const place = document.getElementById('lsTripPlace');
  if (place && pf.place && !ctx.trip.place) {
    place.value = pf.place;
    place.dispatchEvent(new Event('input'));
  }
}

/* ---------- Popup: edit item ---------- */
let lsItemCtx = null; // { listId, itemId, memberId, forMember, status }
function lsOpenItemModal(listId, itemId) {
  const l = lsGetList(listId);
  const it = l && l.items.find(i => i.id === itemId);
  if (!it) return;
  const t = lsType(l.type);
  lsItemCtx = { listId, itemId, memberId: it.memberId || '', forMember: (t.gift && it.memberId) ? it.memberId : '', giver: (t.gift && it.giverId && memberById(it.giverId)) ? it.giverId : '', status: it.status || 'idea' };
  document.getElementById('lsItemTitle').textContent = t.gift ? tk('lists.item.editGift') : t.wish ? tk('lists.item.editWish') : tk('lists.item.editTitle');
  document.getElementById('lsItemText').value = it.text || '';
  document.getElementById('lsItemNote').value = it.note || '';
  document.getElementById('lsItemError').classList.add('hidden');

  document.getElementById('lsItemSectionWrap').classList.toggle('hidden', !t.sections);
  if (t.sections) {
    document.getElementById('lsItemSection').value = it.section || '';
    const secs = [...new Set(l.items.map(i => i.section || '').filter(Boolean))];
    document.getElementById('lsItemSectionList').innerHTML = secs.map(s => `<option value="${escapeHtml(s)}"></option>`).join('');
  }
  // Packing list: for whom
  const whoWrap = document.getElementById('lsItemWhoWrap');
  whoWrap.classList.toggle('hidden', !t.members);
  if (t.members) {
    const whoEl = document.getElementById('lsItemWho');
    const draw = () => {
      whoEl.innerHTML = `<button type="button" class="ls-pick${!lsItemCtx.memberId ? ' active' : ''}" data-who="">${escapeHtml(tk('lists.shared'))}</button>`
        + members.map(m => `<button type="button" class="ls-pick${lsItemCtx.memberId === m.id ? ' active' : ''}" data-who="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
      whoEl.querySelectorAll('[data-who]').forEach(b => b.addEventListener('click', () => { lsItemCtx.memberId = b.dataset.who; draw(); }));
    };
    draw();
  }
  // Gift: for whom, status
  const forWrap = document.getElementById('lsItemForWrap');
  forWrap.classList.toggle('hidden', !t.gift);
  document.getElementById('lsItemStatusWrap').classList.toggle('hidden', !t.gift);
  if (t.gift) {
    const forEl = document.getElementById('lsItemFor');
    const nameIn = document.getElementById('lsItemForName');
    nameIn.value = it.memberId ? '' : lsForName(it);
    lsItemCtx.forNameWas = nameIn.value;
    const drawFor = () => {
      forEl.innerHTML = members.map(m => `<button type="button" class="ls-pick${lsItemCtx.forMember === m.id ? ' active' : ''}" data-for="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
      forEl.querySelectorAll('[data-for]').forEach(b => b.addEventListener('click', () => {
        lsItemCtx.forMember = lsItemCtx.forMember === b.dataset.for ? '' : b.dataset.for;
        if (lsItemCtx.forMember) nameIn.value = '';
        drawFor();
      }));
    };
    nameIn.oninput = () => { if (nameIn.value.trim() && lsItemCtx.forMember) { lsItemCtx.forMember = ''; drawFor(); } };
    drawFor();
    const stEl = document.getElementById('lsItemStatus');
    const drawSt = () => {
      stEl.innerHTML = LS_GIFT_STATUS.map(s => `<button type="button" class="ls-pick${lsItemCtx.status === s.id ? ' active' : ''}" data-st="${s.id}">${s.icon} ${escapeHtml(s.label)}</button>`).join('');
      stEl.querySelectorAll('[data-st]').forEach(b => b.addEventListener('click', () => { lsItemCtx.status = b.dataset.st; drawSt(); }));
    };
    drawSt();
  }
  // Gift: who gives it (shown in the overview "Who gives what")
  document.getElementById('lsItemGiverWrap').classList.toggle('hidden', !t.gift);
  if (t.gift) {
    document.getElementById('lsItemNames').replaceChildren(...lsKnownNames().map(n => { const o = document.createElement('option'); o.value = n; return o; }));
    const gvEl = document.getElementById('lsItemGiver');
    const gvName = document.getElementById('lsItemGiverName');
    gvName.value = lsItemCtx.giver ? '' : (it.giverName || '');
    const drawGv = () => {
      gvEl.innerHTML = `<button type="button" class="ls-pick${!lsItemCtx.giver && !gvName.value.trim() ? ' active' : ''}" data-gv="">${escapeHtml(tk('lists.giver.open'))}</button>`
        + members.filter(m => !lsIsPet(m)).map(m => `<button type="button" class="ls-pick${lsItemCtx.giver === m.id ? ' active' : ''}" data-gv="${escapeHtml(m.id)}">${m.avatar ? escapeHtml(m.avatar) + ' ' : ''}${escapeHtml(memberLabel(m))}</button>`).join('');
      gvEl.querySelectorAll('[data-gv]').forEach(b => b.addEventListener('click', () => { lsItemCtx.giver = b.dataset.gv; gvName.value = ''; drawGv(); }));
    };
    gvName.oninput = () => { if (gvName.value.trim()) lsItemCtx.giver = ''; drawGv(); };
    drawGv();
  }
  const showPL = t.gift || t.wish;
  const plWrap = document.getElementById('lsItemPriceLinkWrap');
  plWrap.classList.toggle('hidden', !showPL);
  plWrap.classList.toggle('grid', showPL);
  const p = lsPrice(it.price);
  document.getElementById('lsItemPrice').value = p !== null ? numDec(String(p)) : '';
  document.getElementById('lsItemLink').value = it.link || '';

  // Important (since 1.167.0)
  const impCheck = document.getElementById('lsItemImportant');
  impCheck.checked = !!it.important;
  document.getElementById('lsItemImportantRow').classList.toggle('is-on', impCheck.checked);
  document.getElementById('lsItemShopBtn').classList.toggle('hidden', !t.toShop);
  document.getElementById('lsItemModal').classList.remove('hidden');
  armModalSnapshot('lsItemModal');
}
function lsCloseItemModal() {
  document.getElementById('lsItemModal').classList.add('hidden');
  lsItemCtx = null;
}
function lsSaveItemFromModal() {
  const ctx = lsItemCtx;
  if (!ctx) return;
  const l = lsGetList(ctx.listId);
  if (!l) { lsCloseItemModal(); return; }
  const t = lsType(l.type);
  const text = document.getElementById('lsItemText').value.trim();
  const err = document.getElementById('lsItemError');
  if (!text) { err.textContent = tk('lists.item.needText'); err.classList.remove('hidden'); return; }
  const priceRaw = document.getElementById('lsItemPrice').value.trim();
  if (priceRaw && lsPrice(priceRaw) === null && (t.gift || t.wish)) { err.textContent = tk('lists.item.badPrice'); err.classList.remove('hidden'); return; }
  lsUpdateItem(l.id, ctx.itemId, i => {
    const c = { ...i, text };
    const set = (k, v) => { if (v) c[k] = v; else delete c[k]; };
    set('note', document.getElementById('lsItemNote').value.trim());
    set('important', document.getElementById('lsItemImportant').checked);
    if (t.sections) set('section', document.getElementById('lsItemSection').value.trim());
    if (t.members) set('memberId', ctx.memberId);
    if (t.gift) {
      // a typed name of the family is the member itself (so that the secrecy rules apply)
      const typedFor = ctx.forMember ? '' : document.getElementById('lsItemForName').value.trim();
      const forM = typedFor && typedFor !== ctx.forNameWas ? lsMemberByName(typedFor, members) : null;
      set('memberId', forM ? forM.id : ctx.forMember);
      const forName = forM ? '' : typedFor;
      set('forName', forName);
      if (forName !== ctx.forNameWas) delete c.contactId; // another person: no longer the linked contact
      c.status = ctx.status || 'idea';
      const typedGiver = ctx.giver ? '' : document.getElementById('lsItemGiverName').value.trim();
      const giverM = typedGiver ? lsMemberByName(typedGiver, members.filter(m => !lsIsPet(m))) : null;
      set('giverId', giverM ? giverM.id : ctx.giver);
      set('giverName', giverM ? '' : typedGiver);
    }
    if (t.gift || t.wish) {
      const pr = lsPrice(priceRaw);
      if (pr !== null) c.price = pr; else delete c.price;
      set('link', document.getElementById('lsItemLink').value.trim());
    }
    return c;
  });
  lsCloseItemModal();
  lsCommit();
}
function lsDeleteItemFromModal() {
  const ctx = lsItemCtx;
  const l = ctx && lsGetList(ctx.listId);
  const it = l && l.items.find(i => i.id === ctx.itemId);
  if (!it) return;
  undoBegin(it.text);
  lsUpdateList(l.id, x => ({ ...x, items: x.items.filter(i => i.id !== it.id) }));
  lsCloseItemModal();
  lsCommit();
}

/* ---------- Missing → onto a shopping list ---------- */
function lsOpenShopModal() {
  const ctx = lsItemCtx;
  const l = ctx && lsGetList(ctx.listId);
  const it = l && l.items.find(i => i.id === ctx.itemId);
  if (!it) return;
  const text = document.getElementById('lsItemText').value.trim() || it.text;
  document.getElementById('lsShopSubtitle').textContent = tk('lists.shop.subtitle', { name: text, list: l.name || lsType(l.type).one });
  const hideMeal = typeof shoppingMealListHidden === 'function' && shoppingMealListHidden();
  const lists = allShoppingLists().filter(sl => !(hideMeal && sl.id === SHOPPING_MEAL_LIST_ID));
  const mainShop = shoppingMainShopId();
  const grid = document.getElementById('lsShopGrid');
  grid.innerHTML = lists.map(sl => `<button type="button" class="ls-shop-btn${sl.id === mainShop ? ' border-pine' : ''}" data-sl="${escapeHtml(sl.id)}">${shoppingListLogoHtml(sl, 32)}<span>${escapeHtml(sl.name || tk('shop.shareTitle'))}${sl.id === mainShop ? ' ⭐' : ''}</span></button>`).join('')
    || '<p class="text-sm text-ink/40">' + escapeHtml(tk('lists.shop.none')) + '</p>';
  grid.querySelectorAll('[data-sl]').forEach(b => b.addEventListener('click', () => {
    const sid = b.dataset.sl;
    const curText = document.getElementById('lsItemText').value.trim() || it.text;
    shoppingItems = [...shoppingItems, {
      id: 'si' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      name: curText, qty: '', note: tk('lists.forPerson', { name: l.name || lsType(l.type).one }), done: false, createdAt: Date.now(),
      listId: sid === SHOPPING_MEAL_LIST_ID ? '' : sid,
    }];
    lsUpdateItem(l.id, it.id, i => ({ ...i, shopListId: sid }));
    document.getElementById('lsShopModal').classList.add('hidden');
    lsCloseItemModal();
    lsCommit();
  }));
  document.getElementById('lsShopModal').classList.remove('hidden');
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('listpopups');
