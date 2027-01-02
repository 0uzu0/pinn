/* pinn. – Standard names of stored data (js/standardnames.js)
   Since 1.119.1. Classic script, no build step, loaded right after js/langsettings.js.
   pinn. stores the names of its predefined categories, storage locations, kitchen appliances, funds and the
   titles of automatic household tasks as they were created: in German up to 1.193, the names the server creates
   since 2.0.0 in English (STD_NAME_KEYS_EN – funds, waste types, task titles, stand-ins like "Unknown"). The data is
   NEVER changed – only the display is translated (English standard names in German, too):
   - i18nT(name)          a stored name -> name in the app language, if it is one of the known standard names
                          (STD_NAME_KEYS). Renamed or own names are returned unchanged. Also translates the
   titles of automatic household tasks ("Reinigung: Bad", "\ud83d\uddd1\ufe0f Restm\u00fcll rausbringen: Bad").
   - stdUnit(unit, n)     a German package unit („Dose“, „Packungen“ …) -> singular/plural in the app language,
                          or '' if it is not a known unit (js/pantry.js → unitForCount uses it).
   The texts are the keys std.* in pb_public/i18n/<code>.i18n.js (no flat share variants). In German nothing
   is looked up. New standard name: add a line here and the key in all language files
   (.github/CONTRIBUTING.md → "Texts"). */

// German standard name (as stored) -> text key
const STD_NAME_KEYS = {
   'Fr\u00fchst\u00fcck': 'std.recipeCat.breakfast',
  'Mittagessen': 'std.recipeCat.lunch',
  'Abendessen': 'std.recipeCat.dinner',
  'Warme Speisen': 'std.recipeCat.hotDishes',
  'Kalte Speisen': 'std.recipeCat.coldDishes',
   'Kuchen & S\u00fc\u00dfes': 'std.recipeCat.cakesSweets',
  'Snacks': 'std.recipeCat.snacks',
   'Getr\u00e4nke': 'std.recipeCat.drinks',
  'Lebensmittel': 'std.finCat.groceries',
  'Drogerie': 'std.finCat.drugstore',
  'Baumarkt': 'std.finCat.diy',
  'Haushalt & Wohnen': 'std.finCat.household',
  'Kleidung': 'std.finCat.clothing',
  'Gesundheit': 'std.finCat.health',
   'Auto & Mobilit\u00e4t': 'std.finCat.transport',
  'Essen gehen': 'std.finCat.diningOut',
  'Freizeit': 'std.finCat.leisure',
  'Kinder': 'std.finCat.children',
  'Geschenke': 'std.finCat.gifts',
   'Abos & Vertr\u00e4ge': 'std.finCat.subscriptions',
  'Versicherungen': 'std.finCat.insurance',
  'Sparen': 'std.finCat.savings',
  'Einnahmen': 'std.finCat.income',
  'Sonstiges': 'std.finCat.other',
  'Strom & Gas': 'std.contractCat.energy',
  'Internet & Telefon': 'std.contractCat.internet',
  'Handy': 'std.contractCat.mobile',
  'Streaming & Abos': 'std.contractCat.streaming',
  'Wohnen': 'std.contractCat.housing',
  'Sport & Freizeit': 'std.contractCat.leisure',
  'Kredite & Finanzierung': 'std.contractCat.loans',
  'Zeitung & Magazine': 'std.contractCat.press',
  'Steuern & Abgaben': 'std.contractCat.taxes',
  'Sonstige': 'std.contractCat.other',
   'Obst & Gem\u00fcse': 'std.pantryCat.fruitVeg',
   'Milch & K\u00e4se': 'std.pantryCat.dairy',
  'Fleisch & Fisch': 'std.pantryCat.meatFish',
  'Brot & Backwaren': 'std.pantryCat.bread',
  'Nudeln, Reis & Co.': 'std.pantryCat.pastaRice',
  'Konserven': 'std.pantryCat.canned',
  'Backen': 'std.pantryCat.baking',
   'Gew\u00fcrze & \u00d6le': 'std.pantryCat.spices',
   'S\u00fc\u00dfes & Snacks': 'std.pantryCat.sweets',
   'Tiefk\u00fchl': 'std.pantryCat.frozen',
  'Drogerie & Hygiene': 'std.pantryCat.toiletries',
  'Haushalt & Putzen': 'std.pantryCat.household',
   'K\u00fchlschrank': 'std.place.fridge',
  'Gefrierschrank': 'std.place.freezer',
  'Vorratsschrank': 'std.place.cupboard',
  'Keller': 'std.place.cellar',
  'Bad': 'std.place.bathroom',
  'Kaufbelege & Garantie': 'std.docCat.purchases',
  'Ausweise & Urkunden': 'std.docCat.ids',
  'Wohnen & Nebenkosten': 'std.docCat.housing',
  'Auto & Fahrzeuge': 'std.docCat.vehicles',
  'Arbeit & Gehalt': 'std.docCat.work',
   'Steuern & Beh\u00f6rden': 'std.docCat.taxes',
  'Bank & Finanzen': 'std.docCat.bank',
  'Schule & Zeugnisse': 'std.docCat.school',
  'Bedienungsanleitungen': 'std.docCat.manuals',
  'Haustiere': 'std.docCat.pets',
  'Backofen': 'std.tool.oven',
  'Mixer': 'std.tool.blender',
   'K\u00fcchenmaschine': 'std.tool.foodProcessor',
  'Thermomix': 'std.tool.thermomix',
   'Hei\u00dfluftfritteuse': 'std.tool.airfryer',
  'Grill': 'std.tool.grill',
  'Reinigung': 'std.cleanCat.cleaning',
   'Aufr\u00e4umen': 'std.cleanCat.tidying',
   'Restm\u00fcll': 'std.waste.general',
   'Biom\u00fcll': 'std.waste.organic',
   'Papierm\u00fcll': 'std.waste.paper',
  'Gelber Sack': 'std.waste.recycling',
  'Altglas': 'std.waste.glass',
  'Haushaltskasse': 'std.misc.householdFund',
  'Kasse': 'std.misc.fund',
  'Rezepte Familie': 'std.misc.recipePool',
  'Unbekannt': 'std.misc.unknown',
   'M\u00fcll': 'std.misc.waste',
  'Mama': 'std.role.mum',
  'Papa': 'std.role.dad',
  'Kind': 'std.role.child',
  'Oma': 'std.role.grandma',
  'Opa': 'std.role.grandpa',
};
// English standard names the server writes since 2.0.0 (pinn-textcore.js taskTitle, pinn-funds.js) ->
// text key – translated in every language, German included
const STD_NAME_KEYS_EN = {
  // Recipe categories (client default CATEGORIES, js/state.js, since the Chinese localization)
  'Breakfast': 'std.recipeCat.breakfast',
  'Lunch': 'std.recipeCat.lunch',
  'Dinner': 'std.recipeCat.dinner',
  'Hot dishes': 'std.recipeCat.hotDishes',
  'Cold dishes': 'std.recipeCat.coldDishes',
  'Cakes & sweets': 'std.recipeCat.cakesSweets',
  'Snacks': 'std.recipeCat.snacks',
  'Drinks': 'std.recipeCat.drinks',
  // Finance categories (client default FIN_DEFAULT_CATEGORIES, js/state.js; former default names stay readable for
  // data that has not been migrated yet, e.g. from an older device)
  'Groceries': 'std.finCat.groceries',
  'Staple foods': 'std.finCat.staples',
  'Snack foods': 'std.finCat.snacks',
  'Beverages': 'std.finCat.drinks',
  'Drugstore': 'std.finCat.drugstore',
  'Personal care': 'std.finCat.drugstore',
  'DIY store': 'std.finCat.diy',
  'Home & DIY': 'std.finCat.diy',
  'Household & living': 'std.finCat.household',
  'Clothing': 'std.finCat.clothing',
  'Health': 'std.finCat.health',
  'Car & mobility': 'std.finCat.transport',
  'Transport': 'std.finCat.transport',
  'Eating out': 'std.finCat.diningOut',
  'Leisure': 'std.finCat.leisure',
  'Children': 'std.finCat.children',
  'Gifts': 'std.finCat.gifts',
  'Subscriptions & contracts': 'std.finCat.subscriptions',
  'Phone & subscriptions': 'std.finCat.subscriptions',
  'Insurance': 'std.finCat.insurance',
  'Savings': 'std.finCat.savings',
  'Income': 'std.finCat.income',
  'Other': 'std.finCat.other',
  'Housing & utilities': 'std.finCat.housing',
  'Education': 'std.finCat.education',
  // Everyday finance categories (client default FIN_DEFAULT_CATEGORIES, js/state.js, since 3.0.7)
  'Food & dining': 'std.finCat.food',
  'Home & daily': 'std.finCat.homeDaily',
  'Phone & digital': 'std.finCat.telecom',
  'Clothing & beauty': 'std.finCat.clothingBeauty',
  'Learning & leisure': 'std.finCat.learning',
  'Gifts & social': 'std.finCat.social',
  'Fixed costs': 'std.finCat.fixed',
  'Salary': 'std.finCat.salary',
  'Subsidies': 'std.finCat.subsidy',
  'Investment income': 'std.finCat.investmentIncome',
  'Other income': 'std.finCat.otherIncome',
  'Other miscellaneous': 'std.finCat.otherMisc',
  // Contract categories (client default VT_DEFAULT_CATEGORIES, js/state.js)
  'Electricity & gas': 'std.contractCat.energy',
  'Internet & phone': 'std.contractCat.internet',
  'Mobile phone': 'std.contractCat.mobile',
  'Streaming & subscriptions': 'std.contractCat.streaming',
  'Housing': 'std.contractCat.housing',
  'Sport & leisure': 'std.contractCat.leisure',
  'Loans & financing': 'std.contractCat.loans',
  'Newspapers & magazines': 'std.contractCat.press',
  'Taxes & charges': 'std.contractCat.taxes',
  // Pantry categories and storage locations (client defaults, js/state.js)
  'Fruit & vegetables': 'std.pantryCat.fruitVeg',
  'Milk & cheese': 'std.pantryCat.dairy',
  'Meat & fish': 'std.pantryCat.meatFish',
  'Bread & baked goods': 'std.pantryCat.bread',
  'Pasta, rice & co.': 'std.pantryCat.pastaRice',
  'Canned food': 'std.pantryCat.canned',
  'Baking': 'std.pantryCat.baking',
  'Spices & oils': 'std.pantryCat.spices',
  'Sweets & snacks': 'std.pantryCat.sweets',
  'Frozen': 'std.pantryCat.frozen',
  'Drugstore & hygiene': 'std.pantryCat.toiletries',
  'Household & cleaning': 'std.pantryCat.household',
  // Everyday pantry groups (client default PANTRY_DEFAULT_CATEGORIES, js/state.js, since 3.0.7)
  'Fruits': 'std.pantryCat.fruit',
  'Fresh meat & eggs': 'std.pantryCat.fresh',
  'Dairy & soy': 'std.pantryCat.dairySoy',
  'Vegetables': 'std.pantryCat.veg',
  'Grains, oil & seasoning': 'std.pantryCat.staples',
  'Frozen & instant food': 'std.pantryCat.instant',
  'Snacks & drinks': 'std.pantryCat.snacks',
  'Canned & pickled food': 'std.pantryCat.canned',
  'Non-food & other': 'std.pantryCat.nonfood',
  'Fridge': 'std.place.fridge',
  'Freezer': 'std.place.freezer',
  'Pantry cupboard': 'std.place.cupboard',
  'Cellar': 'std.place.cellar',
  'Bathroom': 'std.place.bathroom',
  // Kitchen tools (client default kitchenTools, js/state.js)
  'Oven': 'std.tool.oven',
  'Blender': 'std.tool.blender',
  'Food processor': 'std.tool.foodProcessor',
  'Thermomix': 'std.tool.thermomix',
  'Air fryer': 'std.tool.airfryer',
  'Grill': 'std.tool.grill',
  'General waste': 'std.waste.general',
  'Organic waste': 'std.waste.organic',
  'Paper waste': 'std.waste.paper',
  'Recycling bag': 'std.waste.recycling',
  'Waste glass': 'std.waste.glass',
  'Cleaning': 'std.cleanCat.cleaning',
  'Household fund': 'std.misc.householdFund',
  'Fund': 'std.misc.fund',
  'Family': 'app.family',
  'Unknown': 'std.misc.unknown',
  'Waste': 'std.misc.waste',
};
STD_NAME_KEYS['Familie'] = 'app.family';
// German package unit (singular and plural, lower case) -> text key with the forms one/other
const STD_UNIT_KEYS = {
   'st\u00fcck': 'std.unit.piece',
  'dose': 'std.unit.can',
  'dosen': 'std.unit.can',
  'packung': 'std.unit.pack',
  'packungen': 'std.unit.pack',
  'flasche': 'std.unit.bottle',
  'flaschen': 'std.unit.bottle',
  'kiste': 'std.unit.crate',
  'kisten': 'std.unit.crate',
  'rolle': 'std.unit.roll',
  'rollen': 'std.unit.roll',
  'tube': 'std.unit.tube',
  'tuben': 'std.unit.tube',
  'glas': 'std.unit.jar',
   'gl\u00e4ser': 'std.unit.jar',
   't\u00fcte': 'std.unit.bag',
   't\u00fcten': 'std.unit.bag',
  'tafel': 'std.unit.slab',
  'tafeln': 'std.unit.slab',
  'schachtel': 'std.unit.box',
  'schachteln': 'std.unit.box',
  'beutel': 'std.unit.pouch',
  'becher': 'std.unit.tub',
  'spray': 'std.unit.spray',
  'sprays': 'std.unit.spray',
   'spr\u00fchflasche': 'std.unit.sprayBottle',
   'spr\u00fchflaschen': 'std.unit.sprayBottle',
  'paket': 'std.unit.package',
  'pakete': 'std.unit.package',
  'karton': 'std.unit.carton',
  'kartons': 'std.unit.carton',
  'sack': 'std.unit.sack',
   's\u00e4cke': 'std.unit.sack',
  'netz': 'std.unit.net',
  'netze': 'std.unit.net',
  'bund': 'std.unit.bunch',
  'kopf': 'std.unit.head',
   'k\u00f6pfe': 'std.unit.head',
  'zehe': 'std.unit.clove',
  'zehen': 'std.unit.clove',
  'scheibe': 'std.unit.slice',
  'scheiben': 'std.unit.slice',
  'stange': 'std.unit.stick',
  'stangen': 'std.unit.stick',
  'kanister': 'std.unit.canister',
  'eimer': 'std.unit.bucket',
  'riegel': 'std.unit.bar',
  'kapsel': 'std.unit.capsule',
  'kapseln': 'std.unit.capsule',
  'tablette': 'std.unit.tablet',
  'tabletten': 'std.unit.tablet',
  'portion': 'std.unit.portion',
  'portionen': 'std.unit.portion',
   'p\u00e4ckchen': 'std.unit.sachet',
};

function stdLangIsGerman() { return !window.PINN_I18N || PINN_I18N.current === 'de'; }
// Text of a key, or '' if the language file does not have it (then the stored name stays)
function stdKeyText(key, vals) { return window.PINN_I18N && PINN_I18N.has && PINN_I18N.has(key) ? tk(key, vals) : ''; }
// Only the bare name: standard name -> translation, otherwise null. onlyEn: only the English names (German app:
// German names are shown as stored)
function stdNameKey(name, onlyEn) {
  if (Object.prototype.hasOwnProperty.call(STD_NAME_KEYS_EN, name)) return STD_NAME_KEYS_EN[name];
  if (onlyEn) return '';
  return Object.prototype.hasOwnProperty.call(STD_NAME_KEYS, name) ? STD_NAME_KEYS[name] : '';
}
function stdNameOnly(name, onlyEn) {
  const key = stdNameKey(name, onlyEn);
  return key ? (stdKeyText(key) || null) : null;
}
// Titles of automatic household tasks (js/textcore.js taskTitle – English since 2.0.0, German before):
// "<icon> Take out <waste type>: <room>" / "<icon> <waste type> rausbringen: <room>" and "<cleaning category>: <room>"
function stdTaskTitle(t, onlyEn) {
  const w = PINN_TEXTKERN.taskTitle.parseWaste(t);
  if (w && !(onlyEn && w.former)) {
    const out = stdKeyText('std.task.takeOut', { waste: stdNameOnly(w.label) || w.label, room: w.room ? (stdNameOnly(w.room, onlyEn) || w.room) : (stdKeyText('std.misc.unknown') || '') });
    return out ? w.icon + ' ' + out : null;
  }
  const m = /^([^:]{2,40}): (.+)$/.exec(t);
  if (m) {
    const key = stdNameKey(m[1], onlyEn);
    const cat = key ? stdKeyText(key) : '';
    if (cat && /^std\.cleanCat\./.test(key)) return cat + ': ' + (stdNameOnly(m[2], onlyEn) || m[2]);
  }
  return null;
}
// Stored name -> display name in the app language (spaces at the edges are kept). In German only the English
// standard names (since 2.0.0) are translated – German ones are shown as stored.
function i18nT(s) {
  if (typeof s !== 'string' || !s) return s;
  const onlyEn = stdLangIsGerman();
  const core = s.trim();
  if (!core) return s;
  const out = stdNameOnly(core, onlyEn) || stdTaskTitle(core, onlyEn);
  if (!out) return s;
  return s.slice(0, s.indexOf(core)) + out + s.slice(s.indexOf(core) + core.length);
}
// German package unit -> unit in the app language with the right singular/plural ('' = unknown or German)
function stdUnit(unit, n) {
  if (stdLangIsGerman()) return '';
  const key = STD_UNIT_KEYS[String(unit || '').trim().toLowerCase()];
  return key ? stdKeyText(key, { n: Number(n) }) : '';
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('standardnames');
