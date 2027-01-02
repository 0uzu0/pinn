(function (root) {
  // Each generated row is [key, rule, default, hook?]. The compact rows keep this startup
  // script within the size budget; FIELDS expands them once.
  const FIELDS = (/*__FIELDS__*/ []).map(r => ({ key: r[0], rule: r[1] || r[0], default: r[2], hook: r[3] }));
  const I = Array.isArray;
  const A = (v, f) => I(v) ? (f ? v.filter(f) : v) : [];
  const F = f => v => A(v, x => x && f(x));
  const U = (id, i, a) => a.indexOf(id) === i;
  const V = v => (typeof PINN_VOCAB !== 'undefined' && PINN_VOCAB && PINN_VOCAB.value) ? PINN_VOCAB.value('pantryCategory', v) : v;
  const shopItems = v => {
    const list = A(v);
    list.forEach(it => { if (it && it.cat) it.cat = V(it.cat); });
    return list;
  };

  const clone = value => JSON.parse(JSON.stringify(value));
  function skList(value) { return A(value, x => x && typeof x.id === 'string' && x.id); }
  const K = f => v => skList(v).filter(f);
  function categoryList() { return typeof CATEGORIES !== 'undefined' ? CATEGORIES : []; }
  const plainObj = v => v && typeof v === 'object' && !I(v) ? v : {};
  const merge = (v, f) => ({ ...clone(f.default), ...(v || {}) });

  function defaults() {
    const out = {};
    FIELDS.forEach(f => {
      if (f.rule === 'finance') out[f.key] = (typeof defaultFinance === 'function') ? defaultFinance() : {};
      else if (f.rule === 'categoryActive') out[f.key] = Object.fromEntries(categoryList().map(c => [c, true]));
      else if (f.rule === 'recipeCategories') out[f.key] = categoryList().slice();
      else out[f.key] = clone(f.default);
    });
    return out;
  }

  const R = {
    members: F(m => !(isExampleMember(m) && !profileForMember(m.id))),
    rawArray: v => v || [],
    recipes: v => {
      const list = v || [];
      list.forEach(r => {
        if (!r.categories) r.categories = r.category ? [r.category] : [];
        delete r.category;
      });
      return list;
    },
    recipeFavorites: F(x => typeof x.id === 'string' && x.id),
    recipeTrash: F(x => x.id && x.recipe && typeof x.recipe === 'object'),
    plainObject: plainObj,
    emergencyPasses: plainObj,
    recipeCollections: F(x => x.id && I(x.ids)),
    shoppingItems: shopItems,
    shoppingHistory: shopItems,
    shoppingLists: v => {
      const list = F(l => l.id && l.id !== SHOPPING_MEAL_LIST_ID && l.id !== 'essensplanung')(v);
      list.forEach(l => {
        if (I(l.catOrder)) l.catOrder = l.catOrder.map(V).filter(U);
      });
      return list;
    },
    byId: F(x => x.id),
    shoppingPlans: F(x => x.id && I(x.listIds)),
    nonEmptyString: v => A(v, x => typeof x === 'string' && x),
    shoppingMealTarget: v => normalizeShoppingMealTarget(v),
    shoppingIngredientRules: v => normalizeShoppingIngredientRules(v),
    shoppingCategoryOrder: v => A(v, x => typeof x === 'string' && x).map(V).filter(U),
    receiptRules: F(x => typeof x.k === 'string'),
    receipts: F(x => x.id && I(x.items)),
    shoppingPrices: F(x => x.k && Number(x.p) > 0),
    pantryItems: v => {
      const list = A(v, x => x && x.id && x.name);
      list.forEach(p => { p.category = V(p.category); });
      return list;
    },
    pantryCategories: v => normalizePantryCategories(v),
    pantryLocations: v => (I(v) && v.length) ? A(v, x => x && x.id) : PANTRY_DEFAULT_LOCATIONS.map(c => ({ ...c })),
    pantrySettings: v => normalizePantrySettings(v),
    pinboard: v => {
      let list = A(v, n => n && typeof n.id === 'string' && n.id);
      if (typeof paHas === 'function' && paHas('board.normalize')) {
        const nb = paCall('board.normalize', list);
        if (I(nb)) list = nb;
      }
      return list;
    },
    familyLists: v => normalizeFamilyLists(v),
    listTemplates: v => normalizeListTemplates(v),
    documentCategories: F(x => x.id && x.label),
    schoolProfiles: skList,
    schoolLetters: K(x => I(x.memberIds)),
    pets: K(x => typeof x.name === 'string' && x.name),
    petLog: K(x => x.pet && x.day),
    loans: K(x => x.thing),
    eventPolls: K(x => I(x.options)),
    lastName: v => (v && v !== 'Mustermann') ? v : '',
    housing: (v, f, d) => (v === 'shared_flat' || d.wohnform === 'wg') ? 'shared_flat' : 'family',
    bool: v => !!v,
    mergeDefault: merge,
    categoryActive: v => ({ ...Object.fromEntries(categoryList().map(c => [c, true])), ...(v || {}) }),
    recipeCategories: v => (v && v.length) ? v : categoryList().slice(),
    appleCalendar: (v, f) => {
      const out = merge(v, f);
      delete out.email;
      delete out.appPassword;
      return out;
    },
    smartDevices: v => normalizeSmartDevices(v),
    houseMaintenance: F(m => typeof m.id === 'string' && m.id),
    cleaningCategories: v => {
      let list = A(v, c => c && c.id);
      const used = new Set(roomSchedules.map(x => x.category));
      const oldDefaults = { reinigung: 'Reinigung', aufraeumen: 'Aufräumen' };
      list = list.filter(c => !(oldDefaults[c.id] === c.label && !used.has(c.id)));
      return list;
    },
    kitchenTools: (v, f) => (v && v.length) ? v : clone(f.default),
    guestHiddenViews: v => A(v, id => GUEST_SELECTABLE_VIEWS.includes(id)),
    dashboardCounts: v => v !== false,
    finance: () => undefined,
    doneTaskCleanupDays: v => [2, 1, 0].includes(v) ? v : 2,
    viewMode: v => v || 'timeline',
    viewScope: v => v || 'both',
  };

  function afterField(field, data) {
    if (field.hook === 'household') applyHouseholdType(true);
    else if (field.hook === 'formerGetters') {
      if (window.PINN_VOCAB) PINN_VOCAB.formerGetters({ familyLists: familyLists, recipes: recipes, shoppingLists: shoppingLists, trashBins: trashBins, roomSchedules: roomSchedules, houseMaintenance: houseMaintenance });
    } else if (field.hook === 'funds') fundsOnFamilyData(data);
  }

  function apply(data) {
    data = data || {};
    const values = {};
    FIELDS.forEach(f => {
      const value = R[f.rule](data[f.key], f, data);
      values[f.key] = value;
      if (f.key !== 'darkMode' && f.key !== 'finance') window[f.key === 'housing' ? 'householdType' : f.key] = value;
      if (f.hook) afterField(f, data);
    });
    return values;
  }

  root.PINNFamilyFields = Object.freeze({
    FIELDS,
    defaults,
    apply,
  });
})(window);
