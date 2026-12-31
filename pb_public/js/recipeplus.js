/* pinn. – Recipes plus (js/recipeplus.js, since 1.170.0)
   Part of the pinn. web app (pb_public/index.html). Classic script, no build step: all top-level names share one
   global scope with the other files in js/ (prefix rp…, CSS classes rp-… in css/cooking.css).

   Extras on the recipe detail page and in the recipe list:
   - stars per family member (recipeRatings), "kids like it" when every rated child gave 4 or 5 stars;
     liked recipes come a little earlier in "week from the pantry" (rpRatingBonus, js/mealplan.js)
   - own notes per recipe (recipeNotes), also shown in the cooking mode (js/cookmode.js)
   - diet tags (vegetarian, vegan, gluten-free, lactose-free, nut-free): set by hand or guessed from the ingredients
     (keyword lists in several languages); warning when a family member's allergies (emergency pass) clash
   - price per serving from the prices of the e-receipts (shoppingPrices, learned in js/receipts.js)
   - collections (recipeCollections), cooking history (meal plan + recipeMeta.cooked), plan leftovers
   - print (full page or index card), share as file for another pinn. household or as text, import such a file.
   Everything is a guess where it says so – nothing here changes the recipe itself. */

/* ---------- Small helpers ---------- */
function rpSave() { if (typeof persistState === 'function') persistState(); }
function rpMeta(id) { return (recipeMeta && recipeMeta[id]) || {}; }
function rpSetMeta(id, patch) {
  const cur = rpMeta(id);
  recipeMeta = { ...(recipeMeta || {}), [id]: { ...cur, ...patch } };
}
function rpRecipe(id) { return recipes.find(r => r.id === id) || null; }
function rpNewId(p) { return p + Date.now().toString(36) + Math.random().toString(36).slice(2, 6); }
function rpLow(s) { return typeof kbLow === 'function' ? kbLow(s) : String(s || '').toLowerCase(); }
function rpIsKid(m) { return !!(m && (m.childLock || (typeof isKidPageEnabled === 'function' && isKidPageEnabled(m)))); }
function rpAvatar(m, size) {
  const s = size || 26;
  return `<span class="rp-av" style="width:${s}px;height:${s}px">${memberAvatarInnerHTML(m)}</span>`;
}
function rpStarsHtml(n) {
  let h = '';
  for (let i = 1; i <= 5; i++) h += `<span class="${i <= n ? 'rp-star-on' : 'rp-star-off'}">★</span>`;
  return h;
}

/* ---------- Ratings ---------- */
function rpRatings(id) { return (recipeRatings && recipeRatings[id]) || {}; }
function rpAvg(id) {
  const r = rpRatings(id);
  const vals = Object.keys(r).filter(k => memberById(k)).map(k => Number(r[k]) || 0).filter(v => v > 0);
  if (!vals.length) return null;
  const kids = Object.keys(r).filter(k => rpIsKid(memberById(k)) && Number(r[k]) > 0);
  return {
    avg: Math.round(vals.reduce((a, b) => a + b, 0) / vals.length * 10) / 10, n: vals.length,
    kidsLike: kids.length > 0 && kids.every(k => Number(r[k]) >= 4),
  };
}
// A little head start for family favourites, a small step back for disliked ones (0 when nobody rated)
function rpRatingBonus(id) { const a = rpAvg(id); return a ? (a.avg - 3) * 0.08 : 0; }
function rpSetRating(id, memberId, stars) {
  const cur = { ...rpRatings(id) };
  if (stars > 0) cur[memberId] = stars; else delete cur[memberId];
  recipeRatings = { ...(recipeRatings || {}), [id]: cur };
  if (!Object.keys(cur).length) { const all = { ...recipeRatings }; delete all[id]; recipeRatings = all; }
  rpSave();
}
function rpOpenRate(id, memberId) {
  const m = memberById(memberId);
  if (!m) return;
  const cur = Number(rpRatings(id)[memberId]) || 0;
  fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">${escapeHtml(tk('rp.rate.title', { name: memberLabel(m) }))}</h3>
    <p class="text-xs text-ink/50 mb-3">${escapeHtml((rpRecipe(id) || {}).title || '')}</p>
    <div class="flex justify-center gap-1 mb-4">${[1, 2, 3, 4, 5].map(n => `<button type="button" data-rpstar="${n}" class="rp-star-btn ${n <= cur ? 'rp-star-on' : 'rp-star-off'}" aria-label="${n}">★</button>`).join('')}</div>
    <div class="flex items-center gap-2">
      ${cur ? `<button type="button" data-rpstar="0" class="text-xs text-ink/55 hover:underline">${escapeHtml(tk('rp.rate.remove'))}</button>` : ''}
      <div class="flex-1"></div>
      <button type="button" id="rpRateCancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${escapeHtml(tk('common.cancel'))}</button>
    </div>`, (b) => {
    b.querySelectorAll('[data-rpstar]').forEach(btn => btn.addEventListener('click', () => {
      rpSetRating(id, memberId, Number(btn.dataset.rpstar));
      fzCloseModal2();
      rpRefreshDetail(id);
    }));
    document.getElementById('rpRateCancel').addEventListener('click', fzCloseModal2);
  });
}

/* ---------- Notes ---------- */
function rpNotes(id) { return Array.isArray(recipeNotes && recipeNotes[id]) ? recipeNotes[id] : []; }
function rpAddNote(id, text) {
  const t = String(text || '').trim().slice(0, 500);
  if (!t) return;
  const me = currentMember();
  const list = [...rpNotes(id), { id: rpNewId('n'), t, by: me ? me.id : '', at: Date.now() }].slice(-30);
  recipeNotes = { ...(recipeNotes || {}), [id]: list };
  rpSave();
}
function rpDelNote(id, noteId) {
  const list = rpNotes(id).filter(n => n.id !== noteId);
  const all = { ...(recipeNotes || {}) };
  if (list.length) all[id] = list; else delete all[id];
  recipeNotes = all;
  rpSave();
}
function rpNotesListHtml(id, compact) {
  return rpNotes(id).map(n => {
    const m = memberById(n.by);
    const when = new Date(n.at).toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short', year: 'numeric' });
    return `<div class="rp-note">
      <div class="flex-1 min-w-0"><div class="text-sm whitespace-pre-wrap">${escapeHtml(n.t)}</div>
      <div class="text-[11px] text-ink/40 mt-0.5">${escapeHtml([m ? memberLabel(m) : '', when].filter(Boolean).join(' · '))}</div></div>
      ${compact ? '' : `<button type="button" class="rp-x" data-rpdelnote="${escapeHtml(n.id)}" aria-label="${escapeHtml(tk('common.delete'))}">×</button>`}
    </div>`;
  }).join('');
}

/* ---------- Diet tags and allergens ----------
   Keywords are compared after kbLow (lower case, accents removed); entries with up to 3 letters must stand as their own
   word ("ei", "egg", "cod"), longer ones may be part of a compound ("weizenmehl", "schlagsahne"). */
const RP_ALG = {
  gluten: ['mehl', 'weizen', 'dinkel', 'roggen', 'gerste', 'hafer', 'nudel', 'spaghetti', 'pasta', 'brot', 'br\u00f6tchen', 'semmel', 'paniermehl',
'couscous', 'bulgur', 'grie\u00df', 'bl\u00e4tterteig', 'flour', 'wheat', 'bread', 'noodle', 'barley', 'farine', 'bl\u00e9', 'p\u00e2tes', 'harina', 'trigo',
    'farina', 'grano', 'pane', 'farinha', 'trigo', 'tarwe', 'brood', 'mąka', 'pszen', 'chleb', 'мука', 'хлеб', 'макарон', 'un', 'buğday',
'ekmek', 'борошно', 'хліб', 'mouka', 'p\u0161eni', 'chl\u00e9b', 'mj\u00f6l', 'vete', 'br\u00f6d', 'hvede', 'br\u00f8d', 'jauho', 'vehn\u00e4', 'leip\u00e4', 'liszt',
    'búza', 'kenyér', '小麦', '面粉', '面条', '面包', '小麦粉', 'パン', 'うどん', '밀가루', '빵', '국수'],
  milk: ['milch', 'sahne', 'butter', 'k\u00e4se', 'quark', 'joghurt', 'jogurt', 'schmand', 'cr\u00e8me fra\u00eeche', 'mascarpone', 'mozzarella', 'parmesan',
    'ricotta', 'feta', 'gouda', 'milk', 'cream', 'cheese', 'yogurt', 'yoghurt', 'lait', 'crème', 'fromage', 'beurre', 'leche', 'nata', 'queso',
    'mantequilla', 'latte', 'panna', 'formaggio', 'burro', 'leite', 'queijo', 'manteiga', 'melk', 'kaas', 'boter', 'mleko', 'śmietan', 'masło',
'молок', 'сливк', 'сыр', 's\u00fct', 'peynir', 'tereya\u011f', 'вершк', 'ml\u00e9ko', 'smetan', 's\u00fdr', 'm\u00e1slo', 'mj\u00f6lk', 'gr\u00e4dde', 'sm\u00f6r', 'm\u00e6lk',
    'fløde', 'smør', 'fløte', 'maito', 'kerma', 'juusto', 'tejszín', 'sajt', '牛奶', '奶油', '奶酪', '黄油', '牛乳', 'バター', 'チーズ', '生クリーム',
    '우유', '버터', '치즈', '크림'],
  egg: ['ei', 'eier', 'eigelb', 'eiwei\u00df', 'egg', 'eggs', '\u0153uf', '\u0153ufs', 'huevo', 'huevos', 'uovo', 'uova', 'ovo', 'ovos', 'eieren', 'jajko',
'jajka', 'яйц', 'yumurta', 'vejce', 'vaj\u00ed\u010dk', '\u00e4gg', '\u00e6g', '\u00e6ggeblomme', 'muna', 'munaa', 'toj\u00e1s', '鸡蛋', '蛋', '卵', '玉子', '달걀', '계란'],
  nuts: ['nuss', 'n\u00fcsse', 'mandel', 'cashew', 'pistazie', 'pekan', 'macadamia', 'nut', 'nuts', 'almond', 'hazelnut', 'walnut', 'pistachio', 'noix',
    'noisette', 'amande', 'nuez', 'almendra', 'avellana', 'noce', 'mandorla', 'nocciola', 'amêndoa', 'noot', 'amandel', 'orzech', 'migdał', 'орех',
'миндал', 'f\u0131nd\u0131k', 'ceviz', 'badem', 'горіх', 'мигдал', 'o\u0159ech', 'mandle', 'n\u00f6t', 'n\u00f8d', 'n\u00f8tt', 'p\u00e4hkin\u00e4', 'manteli', 'di\u00f3', 'mogyor\u00f3',
    'mandula', '坚果', '核桃', '杏仁', 'ナッツ', 'アーモンド', 'くるみ', '견과', '호두', '아몬드'],
  peanut: ['erdnuss', 'peanut', 'cacahuète', 'cacahuete', 'maní', 'arachidi', 'amendoim', 'pinda', 'orzeszki ziemne', 'арахис', 'yer fıstığı',
'арахіс', 'ara\u0161\u00edd', 'jordn\u00f6t', 'jordn\u00f8d', 'pean\u00f8tt', 'maap\u00e4hkin\u00e4', 'f\u00f6ldimogyor\u00f3', '花生', 'ピーナッツ', '땅콩'],
  fish: ['fisch', 'lachs', 'thunfisch', 'forelle', 'kabeljau', 'sardelle', 'sardine', 'garnele', 'shrimp', 'fish', 'salmon', 'tuna', 'cod', 'anchov',
    'prawn', 'poisson', 'saumon', 'thon', 'pescado', 'salmón', 'atún', 'pesce', 'salmone', 'tonno', 'peixe', 'salmão', 'zalm', 'tonijn', 'ryba',
    'łosoś', 'tuńczyk', 'рыба', 'лосос', 'тунец', 'balık', 'somon', 'риба', 'losos', 'fisk', 'lax', 'laks', 'kala', 'lohi', 'lazac',
    '鱼', '三文鱼', '魚', 'サーモン', '생선', '연어', '참치'],
  soy: ['soja', 'tofu', 'soy', 'soia', 'соя', 'soya', 'сої', 'sója', 'soija', 'szója', '大豆', '豆腐', '酱油', '醤油', '간장', '두부'],
  meat: ['fleisch', 'huhn', 'h\u00e4hnchen', 'h\u00fchnchen', 'rind', 'schwein', 'speck', 'schinken', 'wurst', 'salami', 'lamm', 'pute', 'bacon', 'chicken',
    'beef', 'pork', 'ham', 'sausage', 'lamb', 'turkey', 'meat', 'viande', 'poulet', 'bœuf', 'porc', 'jambon', 'carne', 'pollo', 'cerdo', 'jamón',
    'manzo', 'maiale', 'prosciutto', 'frango', 'porco', 'vlees', 'kip', 'mięso', 'kurczak', 'wołow', 'wieprz', 'boczek', 'мясо', 'куриц',
'говядин', 'свинин', 'фарш', 'tavuk', 's\u0131\u011f\u0131r', 'k\u0131yma', 'м\'ясо', 'курк', 'maso', 'ku\u0159e', 'hov\u011bz\u00ed', 'vep\u0159ov', 'k\u00f6tt', 'kyckling', 'fl\u00e4sk',
    'kød', 'kylling', 'svin', 'kjøtt', 'liha', 'kana', 'nauta', 'sianliha', 'hús', 'csirke', 'marha', 'sertés', '肉', '鸡', '牛肉', '猪肉', '鶏',
    '豚', '고기', '닭', '소고기', '돼지'],
  animal: ['honig', 'honey', 'miel', 'miele', 'gelatine', 'gelatin', 'gélatine', 'gelatina', 'мёд', 'mёд', 'bal', 'мед', 'med', 'hunaja', 'méz', '蜂蜜', 'はちみつ', '꿀'],
};
// Words that look like an allergen but are none ("Kokosmilch", "Muskatnuss", "Erdnussbutter" is no dairy)
const RP_ALG_NOT = {
  milk: ['kokosmilch', 'hafermilch', 'sojamilch', 'mandelmilch', 'reismilch', 'laktosefrei', 'vegan', 'pflanz', 'erdnussbutter', 'kakaobutter',
    'coconut milk', 'oat milk', 'soy milk', 'almond milk', 'peanut butter', 'cocoa butter', 'lait de coco', 'leche de coco', 'latte di cocco',
    'kokosmelk', 'mleko kokos', 'кокосов'],
  nuts: ['muskatnuss', 'kokosnuss', 'kokos', 'nutmeg', 'coconut', 'noix de coco', 'muscade', 'nuez moscada', 'noce moscata', 'muskat', 'erdnuss', 'peanut'],
  gluten: ['glutenfrei', 'gluten-free', 'sans gluten', 'senza glutine', 'sin gluten', 'maismehl', 'reismehl', 'mandelmehl', 'kartoffelmehl',
    'buchweizen', 'kichererbsenmehl', 'corn flour', 'rice flour', 'almond flour'],
  meat: ['fleischtomate', 'vegan', 'vegetar', 'veggie', 'pflanz', 'rindenmulch'],
  fish: ['fischsauce vegan'],
};
// Extra words that only occur in allergy notes ("Laktoseintoleranz", "Z\u00f6liakie")
const RP_ALG_NOTE = {
  milk: ['laktose', 'lactose', 'lattosio', 'lactosa', 'laktoz', 'лактоз', 'laktóz', 'laktoosi', '乳糖', '유당', 'kuhmilch'],
  gluten: ['gluten', 'z\u00f6liakie', 'celiac', 'coeliac', 'c\u0153liaque', 'celiaca', 'celiachia', 'глютен', 'gluteeni', 'glut\u00e9n', '麸质', 'グルテン', '글루텐'],
};
const RP_DIETS = [
  { id: 'veg', icon: '🥕', no: ['meat', 'fish'] },
  { id: 'vegan', icon: '🌱', no: ['meat', 'fish', 'milk', 'egg', 'animal'] },
  { id: 'gf', icon: '🌾', no: ['gluten'] },
  { id: 'lf', icon: '🥛', no: ['milk'] },
  { id: 'nf', icon: '🥜', no: ['nuts', 'peanut'] },
];
const RP_ALG_SHOWN = ['gluten', 'milk', 'egg', 'nuts', 'peanut', 'fish', 'soy'];
// Pre-lowercased allergen tables and one compiled matcher per allergen.
// Before, every word was run through kbLow() again on every call: 418 words for each ingredient line of
// every recipe (about 740,000 normalizations for 140 recipes), which blocked the first opening of the
// recipes page for hundreds of milliseconds. Now each word is lowered once and one regex tests a whole allergen.
const RP_ALG_LOW = {};
Object.keys(RP_ALG).forEach(a => { RP_ALG_LOW[a] = RP_ALG[a].map(rpLow); });
const RP_ALG_NOT_LOW = {};
Object.keys(RP_ALG_NOT).forEach(a => { RP_ALG_NOT_LOW[a] = RP_ALG_NOT[a].map(rpLow); });
const rpWordCache = new Map();
// CJK words and words longer than 3 characters match anywhere, shorter Latin words only as whole words.
function rpWordInfo(k) {
  let info = rpWordCache.get(k);
  if (info) return info;
  const plain = KB_CJK.test(k) || Array.from(k).length > 3;
  info = { k, plain, re: plain ? null : new RegExp('(?:^|[^\\p{L}])' + kbEsc(k) + '(?![\\p{L}])', 'u') };
  if (rpWordCache.size < 4000) rpWordCache.set(k, info);
  return info;
}
function rpWordHit(low, info) {
  return info.plain ? low.includes(info.k) : info.re.test(low);
}
const rpLowWordCache = new Map();
function rpLowWord(w) {
  const s = String(w);
  let k = rpLowWordCache.get(s);
  if (k === undefined) {
    k = rpLow(s);
    if (rpLowWordCache.size < 4000) rpLowWordCache.set(s, k);
  }
  return k;
}
function rpHasWord(low, w) {
  return rpWordHit(low, rpWordInfo(rpLowWord(w)));
}
// All words of one allergen in a single regex: one test per ingredient line instead of one test per word.
const rpAlgReCache = new Map();
function rpAlgRe(alg) {
  let re = rpAlgReCache.get(alg);
  if (re !== undefined) return re;
  const plain = [], bounded = [];
  (RP_ALG_LOW[alg] || []).forEach(w => {
    const info = rpWordInfo(rpLowWord(w));
    (info.plain ? plain : bounded).push(kbEsc(info.k));
  });
  const parts = [];
  if (plain.length) parts.push('(?:' + plain.join('|') + ')');
  if (bounded.length) parts.push('(?:^|[^\\p{L}])(?:' + bounded.join('|') + ')(?![\\p{L}])');
  re = parts.length ? new RegExp(parts.join('|'), 'u') : null;
  rpAlgReCache.set(alg, re);
  return re;
}
function rpTextHas(low, alg, extraWords) {
  const base = RP_ALG_LOW[alg] || [];
  const hasExtra = !!(extraWords && extraWords.length);
  if (!base.length && !hasExtra) return false;
  const re = rpAlgRe(alg);
  if (!((re !== null && re.test(low)) || (hasExtra && extraWords.some(w => rpHasWord(low, w))))) return false;
  const not = RP_ALG_NOT_LOW[alg] || [];
  if (!not.length) return true;
  // the allergen counts if it still shows up once the harmless phrases are taken out
  let rest = low;
  not.forEach(n => { if (rest.indexOf(n) !== -1) rest = rest.split(n).join(' '); });
  return (re !== null && re.test(rest)) || (hasExtra && extraWords.some(w => rpHasWord(rest, w)));
}
const rpAlgCache = new Map();
const RP_ALG_KEYS = Object.keys(RP_ALG);
function rpDetected(r) {
  const key = r.id + '|' + (r.ingredients || []).join('\n');
  if (rpAlgCache.has(key)) return rpAlgCache.get(key);
  const lines = (r.ingredients || []).filter(l => l && !isLikelyGroupHeader(l)).map(rpLow);
  const found = new Set();
  // Same rules as rpTextHas(low, allergen), but the compiled matcher and the exception list are looked
  // up once per allergen instead of once per ingredient line (the first recipes render tests ~16,000 lines).
  for (const a of RP_ALG_KEYS) {
    const re = rpAlgRe(a);
    if (re === null) continue;
    const not = RP_ALG_NOT_LOW[a] || [];
    for (let i = 0; i < lines.length; i++) {
      const low = lines[i];
      if (!re.test(low)) continue;
      let rest = low;
      for (let j = 0; j < not.length; j++) { const n = not[j]; if (rest.indexOf(n) !== -1) rest = rest.split(n).join(' '); }
      if (re.test(rest)) { found.add(a); break; }
    }
  }
  if (rpAlgCache.size > 400) rpAlgCache.clear();
  rpAlgCache.set(key, found);
  return found;
}
// Diet tags: set by hand (recipeMeta.diet) or guessed; { tags: [...], guessed }
const rpDietCache = new Map();
function rpDiet(r) {
  const m = rpMeta(r.id);
  if (Array.isArray(m.diet)) return { tags: m.diet, guessed: false };
  const found = rpDetected(r);
  const lines = (r.ingredients || []).filter(l => l && !isLikelyGroupHeader(l));
  if (!lines.length) return { tags: [], guessed: true };
  const dietKey = 'auto|' + r.id + '|' + lines.join('\n');
  if (rpDietCache.has(dietKey)) return rpDietCache.get(dietKey);
  const res = { tags: RP_DIETS.filter(d => !d.no.some(a => found.has(a))).map(d => d.id), guessed: true };
  if (rpDietCache.size > 500) rpDietCache.clear();
  rpDietCache.set(dietKey, res);
  return res;
}
// Allergens that remain after the diet tags set by hand ("lactose-free version" removes milk)
function rpAllergens(r) {
  const found = new Set(rpDetected(r));
  const m = rpMeta(r.id);
  if (Array.isArray(m.diet)) RP_DIETS.filter(d => m.diet.includes(d.id)).forEach(d => d.no.forEach(a => found.delete(a)));
  return found;
}
// Family members whose allergy note (emergency pass) clashes – not shown while the health area is locked
const rpClashCache = new Map();
function rpAllergyClashes(r) {
  if (typeof mlsHidden === 'function' && mlsHidden(['family', 'family:gesundheit'])) return [];
  const passes = (typeof emergencyPasses === 'object' && emergencyPasses) || {};
  let noteSig = '';
  members.forEach(m => { noteSig += m.id + ':' + (((passes[m.id] || {}).allergies) || '') + ';'; });
  const ckey = r.id + '|' + (r.ingredients || []).join('\n') + '|' + noteSig;
  if (rpClashCache.has(ckey)) return rpClashCache.get(ckey);
  const has = rpAllergens(r);
  const out = [];
  if (has.size) {
    members.forEach(m => {
      const note = rpLow((passes[m.id] || {}).allergies || '');
      if (!note) return;
      const hit = RP_ALG_SHOWN.filter(a => has.has(a) && rpTextHas(note, a, RP_ALG_NOTE[a]));
      if (hit.length) out.push({ m, hit });
    });
  }
  if (rpClashCache.size > 300) rpClashCache.clear();
  rpClashCache.set(ckey, out);
  return out;
}
function rpDietLabel(id) { return tk('rp.diet.' + id); }
function rpAlgLabel(id) { return tk('rp.alg.' + id); }
function rpOpenDiet(id) {
  const r = rpRecipe(id);
  if (!r) return;
  const cur = rpDiet(r).tags;
  fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">${escapeHtml(tk('rp.diet.title'))}</h3>
    <p class="text-xs text-ink/50 mb-3">${escapeHtml(tk('rp.diet.hint'))}</p>
    <div class="flex flex-col gap-1 mb-4">${RP_DIETS.map(d => `<label class="rp-check"><input type="checkbox" data-rpdiet="${d.id}" ${cur.includes(d.id) ? 'checked' : ''}/> <span>${d.icon} ${escapeHtml(rpDietLabel(d.id))}</span></label>`).join('')}</div>
    <div class="flex items-center gap-2">
      ${Array.isArray(rpMeta(id).diet) ? `<button type="button" id="rpDietAuto" class="text-xs text-ink/55 hover:underline">${escapeHtml(tk('rp.diet.auto'))}</button>` : ''}
      <div class="flex-1"></div>
      <button type="button" id="rpDietCancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${escapeHtml(tk('common.cancel'))}</button>
      <button type="button" id="rpDietSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(tk('common.save'))}</button>
    </div>`, (b) => {
    document.getElementById('rpDietCancel').addEventListener('click', fzCloseModal2);
    const auto = document.getElementById('rpDietAuto');
    if (auto) auto.addEventListener('click', () => { const m = { ...rpMeta(id) }; delete m.diet; recipeMeta = { ...recipeMeta, [id]: m }; rpSave(); fzCloseModal2(); rpRefreshDetail(id); });
    document.getElementById('rpDietSave').addEventListener('click', () => {
      rpSetMeta(id, { diet: Array.from(b.querySelectorAll('[data-rpdiet]:checked')).map(x => x.dataset.rpdiet) });
      rpSave(); fzCloseModal2(); rpRefreshDetail(id);
    });
  });
}

/* ---------- Cooking history and leftovers ---------- */
function rpCookedDates(id) {
  const today = isoDate(new Date());
  const set = new Set((rpMeta(id).cooked || []).filter(Boolean));
  mealPlan.forEach(p => { if (p.recipeId === id && p.cooked && p.date <= today) set.add(p.date); });
  return Array.from(set).sort();
}
function rpLastCooked(id) { const d = rpCookedDates(id); return d.length ? d[d.length - 1] : ''; }
// Cooking mode finished: tick today's planned meal of this recipe, otherwise note today in the history
function rpLogCooked(id, mealId) {
  const today = isoDate(new Date());
  let entry = mealId ? mealPlan.find(p => String(p.id) === String(mealId)) : null;
  if (!entry) entry = mealPlan.find(p => p.recipeId === id && p.date === today && !p.cooked);
  if (entry) { entry.cooked = true; entry.cookedAt = Date.now(); }
  else if (rpRecipe(id)) rpSetMeta(id, { cooked: [...(rpMeta(id).cooked || []).filter(d => d !== today), today].slice(-60) });
  rpSave();
  if (typeof renderRecipeWeekSlider === 'function') renderRecipeWeekSlider();
}
function rpDaysAgo(iso) { return Math.max(0, Math.round((new Date(isoDate(new Date()) + 'T12:00:00') - new Date(iso + 'T12:00:00')) / 86400000)); }
function rpHistoryText(id) {
  const d = rpCookedDates(id);
  if (!d.length) return tk('rp.hist.never');
  const last = d[d.length - 1];
  return tk('rp.hist.cooked', { n: d.length }) + ' · ' + (rpDaysAgo(last) === 0 ? tk('rp.hist.today')
    : tk('rp.hist.last', { date: new Date(last + 'T12:00:00').toLocaleDateString(sysLocale(), { day: 'numeric', month: 'short', year: rpDaysAgo(last) > 300 ? 'numeric' : undefined }) }));
}
function rpPlanLeftovers(id, fromDate, mealType) {
  const r = rpRecipe(id);
  if (!r) return;
  const base = fromDate ? new Date(fromDate + 'T12:00:00') : new Date();
  base.setDate(base.getDate() + 1);
  const day = isoDate(base);
  fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">🍲 ${escapeHtml(tk('rp.leftovers.plan'))}</h3>
    <p class="text-xs text-ink/50 mb-3">${escapeHtml(tk('rp.leftovers.hint', { name: r.title }))}</p>
    <div class="grid grid-cols-2 gap-2 mb-4">
      ${fzIn('rpLoDate', tk('rp.leftovers.day'), day, { type: 'date' })}
      ${fzSel('rpLoType', tk('rp.leftovers.meal'), MEAL_TYPES.map(t => [t.id, t.label]), mealType === 'breakfast' ? 'lunch' : (mealType || 'lunch'))}
    </div>
    <div class="flex items-center gap-2">
      <div class="flex-1"></div>
      <button type="button" id="rpLoCancel" class="px-3 py-2 rounded-lg text-sm text-ink/60 hover:text-ink">${escapeHtml(tk('common.cancel'))}</button>
      <button type="button" id="rpLoSave" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(tk('rp.leftovers.add'))}</button>
    </div>`, () => {
    document.getElementById('rpLoCancel').addEventListener('click', fzCloseModal2);
    document.getElementById('rpLoSave').addEventListener('click', () => {
      const date = fzVal('rpLoDate') || day;
      // No recipe ID on purpose: leftovers must not put the ingredients on the shopping list a second time
      mealPlan.push({ id: 'p' + Date.now(), date, mealType: fzVal('rpLoType') || 'lunch', recipeId: null, title: tk('rp.leftovers.title', { name: r.title }), servings: null, leftoverOf: r.id });
      saveMealPlan();
      fzCloseModal2();
      if (typeof renderCalendar === 'function') renderCalendar();
      if (typeof renderRecipeWeekSlider === 'function') renderRecipeWeekSlider();
      finShowToast(tk('rp.leftovers.done', { day: new Date(date + 'T12:00:00').toLocaleDateString(sysLocale(), { weekday: 'long' }) }));
    });
  });
}

/* ---------- Prices from e-receipts ---------- */
const RP_PRICES_MAX = 600;
function rpPackSize(raw) {
  const m = /(\d+(?:[.,]\d+)?)\s*(kg|g|gr|l|ltr|ml|cl)(?![\p{L}])/iu.exec(String(raw || ''));
  if (!m) return null;
  const n = Number(m[1].replace(',', '.'));
  const u = m[2].toLowerCase();
  if (!n) return null;
  if (u === 'kg') return { u: 'kg', n };
  if (u === 'g' || u === 'gr') return { u: 'kg', n: n / 1000 };
  if (u === 'l' || u === 'ltr') return { u: 'l', n };
  if (u === 'ml') return { u: 'l', n: n / 1000 };
  return { u: 'l', n: n / 100 };
}
// Called by js/receipts.js when a receipt is applied or kept: price per kg, litre or piece
function rpLearnPrices(items, store, date) {
  if (!Array.isArray(items) || typeof kbKey !== 'function') return;
  const now = Date.now();
  let list = (shoppingPrices || []).slice();
  items.forEach(x => {
    if (!x || x.kind !== 'item' || !(x.price > 0)) return;
    const k = kbKey(x.raw || x.name);
    if (!k) return;
    let p, u;
    const size = rpPackSize(x.raw || x.name);
    if (x.kg > 0) { u = 'kg'; p = x.price / x.kg; }
    else if (size) { u = size.u; p = x.price / (x.qty || 1) / size.n; }
    else { u = 'pc'; p = x.price / (x.qty || 1); }
    if (!(p > 0) || !isFinite(p)) return;
    list = list.filter(e => e.k !== k);
    list.push({ k, n: String(x.name || x.raw).slice(0, 80), p: Math.round(p * 1000) / 1000, u, at: now, s: store || '', d: date || '' });
  });
  list.sort((a, b) => (b.at || 0) - (a.at || 0));
  shoppingPrices = list.slice(0, RP_PRICES_MAX);
  rpPriceIdx = null;
  rpFindPriceCache = new Map();
}
let rpPriceIdx = null; // { stamp, rows: [{ e, toks, rt, flat }], index: Map piece -> [row numbers] }
let rpFindPriceCache = new Map();
function rpPriceRows() {
  const stamp = (shoppingPrices || []).length + '|' + ((shoppingPrices || [])[0] || {}).at;
  if (rpPriceIdx && rpPriceIdx.stamp === stamp) return rpPriceIdx.rows;
  const rows = (shoppingPrices || []).map(e => {
    const toks = kbTokens(e.n);
    return { e, toks, rt: toks.concat(toks.map(t => KB_SYN[t]).filter(Boolean)), flat: toks.join(' ') };
  });
  // Inverted index of 1-3 character pieces: a price lookup only scores rows that can contain the name at all.
  const index = new Map();
  rows.forEach((row, i) => {
    const seen = new Set();
    row.toks.forEach(t => {
      const ch = Array.from(t);
      for (let len = 1; len <= 3; len++) for (let j = 0; j + len <= ch.length; j++) seen.add(ch.slice(j, j + len).join(''));
    });
    seen.forEach(g => { const arr = index.get(g); if (arr) arr.push(i); else index.set(g, [i]); });
  });
  rpPriceIdx = { stamp, rows, index };
  rpFindPriceCache = new Map();
  return rows;
}
// Same as kbScore(receiptName, name) but with the tokens of both sides already at hand.
function rpScoreTokens(rt, ct) {
  if (!rt.length || !ct.length) return 0;
  const best = ct.map(c => Math.max(...rt.map(r => kbSim(r, c))));
  const top = Math.max(...best);
  if (top < 0.7) return 0;
  return kbRound(0.7 * top + 0.3 * (best.reduce((a, b) => a + b, 0) / best.length));
}
function rpFindPrice(name) {
  if (rpFindPriceCache.has(name)) return rpFindPriceCache.get(name);
  const toks = kbTokens(name);
  let res = null;
  if (toks.length) {
    // cheap pre-check: a piece of 3 letters (or a CJK pair) of a word must appear in the receipt name
    const grams = new Set();
    toks.forEach(t => { const ch = Array.from(t); if (ch.length <= 3) grams.add(t); else for (let i = 0; i + 3 <= ch.length; i++) grams.add(ch.slice(i, i + 3).join('')); });
    const rows = rpPriceRows();
    const cand = new Set();
    grams.forEach(g => { const arr = rpPriceIdx.index.get(g); if (arr) arr.forEach(i => cand.add(i)); });
    let best = null, bestS = 0;
    [...cand].sort((a, b) => a - b).forEach(i => {
      const row = rows[i];
      const s = rpScoreTokens(row.rt, toks);
      if (s > bestS || (s === bestS && best && row.e.at > best.at)) { bestS = s; best = row.e; }
    });
    if (bestS >= KB_SURE) res = best;
  }
  if (rpFindPriceCache.size >= 4000) rpFindPriceCache.clear();
  rpFindPriceCache.set(name, res);
  return res;
}
const RP_BASICS = /^(salz|pfeffer|wasser|salt|pepper|water|sel|poivre|eau|sal|pimienta|agua|sale|pepe|acqua|zout|peper|sól|pieprz|woda|соль|перец|вода|tuz|biber|su|сіль|перець|sůl|pepř|voda|vatten|vand|vann|suola|pippuri|vesi|só|bors|víz|盐|水|塩|소금|물)\b/iu;
const rpCostCache = new Map();
function rpCost(r, servings) {
  const sv = servings || r.servings || 2;
  const pr = shoppingPrices || [];
  const ings = r.ingredients || [];
  const key = r.id + '|' + sv + '|' + pr.length + '|' + ((pr[0] || {}).at || '') + '|' + ((pr[pr.length - 1] || {}).at || '');
  if (rpCostCache.has(key)) {
    const hit = rpCostCache.get(key);
    if (hit.ingLen === ings.length && hit.firstIng === ings[0] && hit.lastIng === ings[ings.length - 1]) return hit.res;
  }
  const factor = sv / (r.servings || 2);
  const rows = [];
  let total = 0, known = 0, count = 0;
  (r.ingredients || []).forEach(line => {
    if (!line || isLikelyGroupHeader(line)) return;
    const name = mealIngredientName(line);
    if (!name || RP_BASICS.test(name) || (typeof isToTasteIngredient === 'function' && isToTasteIngredient(line))) return;
    count++;
    // Look up the price first: without a known price the quantity is never used for the cost, so the
    // (comparatively expensive) quantity/unit parsing can be skipped for that line.
    const price = (shoppingPrices || []).length ? rpFindPrice(name) : null;
    const q = price ? parseLeadingQuantity(line) : null;
    let cost = null;
    if (q && price) {
      const amount = (q.min + q.max) / 2 * factor;
      const ru = recipeUnitAt(q.rest || '');
      const unit = ru ? ru.unit : '';
      const kg = unit === 'g' ? amount / 1000 : unit === 'kg' ? amount : unit === 'mg' ? amount / 1e6 : unit === 'ml' ? amount / 1000 : unit === 'l' ? amount : null;
      if ((price.u === 'kg' || price.u === 'l') && kg !== null) cost = price.p * kg;
else if (price.u === 'pc' && (!ru || (unit === 'pc' && /^(?:st|stk|st\u00fcck|piece|pieces|pc|pcs|szt|шт|ks|kpl|db|adet|個|个|개)/i.test(ru.text)))) cost = price.p * amount;
    }
    if (cost !== null) { total += cost; known++; }
    rows.push({ line: factor === 1 ? line : scaleIngredientLine(line, factor), cost, price });
  });
  const res = { total: kbRound(total), per: known ? kbRound(total / sv) : 0, known, count, rows, servings: sv };
  if (rpCostCache.size >= 3000) {
    let drop = 600;
    for (const k of rpCostCache.keys()) { rpCostCache.delete(k); if (--drop <= 0) break; }
  }
  rpCostCache.set(key, { res, ingLen: ings.length, firstIng: ings[0], lastIng: ings[ings.length - 1] });
  return res;
}
function rpOpenCost(id, servings) {
  const r = rpRecipe(id);
  if (!r) return;
  const c = rpCost(r, servings);
  fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">${escapeHtml(tk('rp.price.title'))}</h3>
    <p class="text-xs text-ink/50 mb-3">${escapeHtml(tk('rp.price.hint'))}</p>
    <div class="flex flex-col gap-1 mb-3">${c.rows.map(x => `<div class="flex items-baseline gap-2 text-sm">
      <span class="flex-1 min-w-0">${escapeHtml(x.line)}${x.price ? `<span class="block text-[11px] text-ink/40">${escapeHtml(x.price.n + (x.price.s ? ' · ' + x.price.s : ''))}</span>` : ''}</span>
      <span class="shrink-0 ${x.cost === null ? 'text-ink/30' : ''}">${x.cost === null ? '?' : escapeHtml(fmtEur(x.cost))}</span></div>`).join('')}</div>
    <div class="text-sm font-medium border-t border-ink/10 pt-2">${escapeHtml(tk('rp.price.sum', { total: fmtEur(c.total), per: fmtEur(c.per), n: c.servings }))}</div>
    <p class="text-[11px] text-ink/45 mt-1">${escapeHtml(tk('rp.price.cover', { known: c.known, count: c.count }))}</p>
    <div class="flex mt-4"><div class="flex-1"></div><button type="button" id="rpCostClose" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(tk('common.close'))}</button></div>`, () => {
    document.getElementById('rpCostClose').addEventListener('click', fzCloseModal2);
  });
}

/* ---------- Collections ---------- */
function rpCollectionsOf(id) { return (recipeCollections || []).filter(c => c.ids.includes(id)); }
function rpOpenCollections(id) {
  const draw = () => {
    const cols = recipeCollections || [];
    fzOpenModal2(`
      <h3 class="font-head text-lg mb-1 pr-6">${escapeHtml(tk('rp.col.title'))}</h3>
      <p class="text-xs text-ink/50 mb-3">${escapeHtml(tk('rp.col.hint'))}</p>
      <div class="flex flex-col gap-1 mb-3">${cols.length ? cols.map(c => `<div class="flex items-center gap-2">
        <label class="rp-check flex-1 min-w-0"><input type="checkbox" data-rpcol="${escapeHtml(c.id)}" ${c.ids.includes(id) ? 'checked' : ''}/> <span class="truncate">${escapeHtml(c.name)}</span> <span class="text-[11px] text-ink/35">${c.ids.length}</span></label>
        <button type="button" class="rp-x" data-rpcolren="${escapeHtml(c.id)}" aria-label="${escapeHtml(tk('rp.col.rename'))}" title="${escapeHtml(tk('rp.col.rename'))}">✎</button>
        <button type="button" class="rp-x" data-rpcoldel="${escapeHtml(c.id)}" aria-label="${escapeHtml(tk('common.delete'))}" title="${escapeHtml(tk('common.delete'))}">×</button>
      </div>`).join('') : `<p class="text-sm text-ink/40 italic">${escapeHtml(tk('rp.col.none'))}</p>`}</div>
      <div class="flex gap-2 mb-4">
        <input id="rpColNew" maxlength="40" placeholder="${escapeHtml(tk('rp.col.newPh'))}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-3 py-2 text-base" />
        <button type="button" id="rpColAdd" class="px-3 py-2 rounded-lg border border-pine text-pine text-sm font-medium">${escapeHtml(tk('rp.col.add'))}</button>
      </div>
      <div class="flex"><div class="flex-1"></div><button type="button" id="rpColDone" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(tk('common.done'))}</button></div>`, (b) => {
      b.querySelectorAll('[data-rpcol]').forEach(x => x.addEventListener('change', () => {
        recipeCollections = (recipeCollections || []).map(c => c.id !== x.dataset.rpcol ? c : { ...c, ids: x.checked ? [...c.ids.filter(i => i !== id), id] : c.ids.filter(i => i !== id) });
        rpSave();
      }));
      b.querySelectorAll('[data-rpcolren]').forEach(x => x.addEventListener('click', () => {
        const c = recipeCollections.find(y => y.id === x.dataset.rpcolren);
        const name = c ? prompt(tk('rp.col.rename'), c.name) : null;
        if (!name || !name.trim()) return;
        recipeCollections = recipeCollections.map(y => y.id === c.id ? { ...y, name: name.trim().slice(0, 40) } : y);
        rpSave(); draw();
      }));
      b.querySelectorAll('[data-rpcoldel]').forEach(x => x.addEventListener('click', () => {
        const c = recipeCollections.find(y => y.id === x.dataset.rpcoldel);
        if (!c) return;
        undoBegin(c.name);
        recipeCollections = recipeCollections.filter(y => y.id !== c.id);
        if (rpFilterCol === c.id) rpFilterCol = '';
        rpSave(); draw();
      }));
      const add = () => {
        const name = fzVal('rpColNew');
        if (!name) return;
        recipeCollections = [...(recipeCollections || []), { id: rpNewId('c'), name: name.slice(0, 40), ids: [id] }];
        rpSave(); draw();
      };
      document.getElementById('rpColAdd').addEventListener('click', add);
      document.getElementById('rpColNew').addEventListener('keydown', e => { if (e.key === 'Enter') { e.preventDefault(); add(); } });
      document.getElementById('rpColDone').addEventListener('click', () => { fzCloseModal2(); rpRefreshDetail(id); if (typeof renderRecipeFilters === 'function') renderRecipeFilters(); });
    });
  };
  draw();
}

/* ---------- Recipe list: filters, sorting, badges ---------- */
let rpFilterCol = '';
let rpFilterDietVal = '';
function rpFilterActive() { return !!(rpFilterCol || rpFilterDietVal); }
function rpSafeForAll(r) { return !rpAllergyClashes(r).length; }
function rpFilterRecipes(arr) {
  let out = arr;
  if (rpFilterCol) { const c = (recipeCollections || []).find(x => x.id === rpFilterCol); out = c ? out.filter(r => c.ids.includes(r.id)) : out; }
  if (rpFilterDietVal === 'safe') out = out.filter(rpSafeForAll);
  else if (rpFilterDietVal) out = out.filter(r => rpDiet(r).tags.includes(rpFilterDietVal));
  return out;
}
function rpSortRecipes(arr, how) {
  const coll = new Intl.Collator(sysLocale());
  const t = (a, b) => coll.compare(a.title, b.title);
  if (how === 'rated') {
    const avg = new Map();
    arr.forEach(r => { const a = rpAvg(r.id); avg.set(r.id, a ? a.avg : 0); });
    return arr.sort((a, b) => (avg.get(b.id) || 0) - (avg.get(a.id) || 0) || t(a, b));
  }
  if (how === 'longAgo') {
    // One pass over the meal plan instead of rebuilding the cooked-date set per comparison
    const today = isoDate(new Date());
    const lastInPlan = new Map();
    mealPlan.forEach(p => {
      if (!p || !p.cooked || !p.recipeId || !p.date || p.date > today) return;
      const k = String(p.recipeId);
      if (!lastInPlan.has(k) || p.date > lastInPlan.get(k)) lastInPlan.set(k, p.date);
    });
    const lastMap = new Map();
    arr.forEach(r => {
      let best = lastInPlan.get(String(r.id)) || '';
      const extra = (rpMeta(r.id).cooked || []).filter(Boolean);
      extra.forEach(d => { if (d > best) best = d; });
      lastMap.set(r.id, best || '0');
    });
    return arr.sort((a, b) => (lastMap.get(a.id) || '0').localeCompare(lastMap.get(b.id) || '0') || t(a, b));
  }
  // cheapest: recipes without a price at the end
  const perMap = new Map();
  arr.forEach(r => { const c = rpCost(r); perMap.set(r.id, c.known ? c.per : Infinity); });
  return arr.sort((a, b) => perMap.get(a.id) - perMap.get(b.id) || t(a, b));
}
function rpRenderFilters() {
  const cs = document.getElementById('rpCollectionFilter');
  const ds = document.getElementById('rpDietFilter');
  if (!cs || !ds) return;
  const cols = recipeCollections || [];
  if (rpFilterCol && !cols.some(c => c.id === rpFilterCol)) rpFilterCol = '';
  cs.innerHTML = `<option value="">${escapeHtml(tk('rp.col.all'))}</option>` + cols.map(c => `<option value="${escapeHtml(c.id)}">${escapeHtml(c.name)}</option>`).join('');
  cs.value = rpFilterCol;
  cs.classList.toggle('hidden', !cols.length);
  ds.innerHTML = `<option value="">${escapeHtml(tk('rp.diet.all'))}</option>` + RP_DIETS.map(d => `<option value="${d.id}">${d.icon} ${escapeHtml(rpDietLabel(d.id))}</option>`).join('')
    + `<option value="safe">✓ ${escapeHtml(tk('rp.diet.safe'))}</option>`;
  ds.value = rpFilterDietVal;
}
function rpCardBadgesHtml(r) {
  const parts = [];
  const a = rpAvg(r.id);
  if (a) parts.push(`<span class="rp-badge rp-badge-star">★ ${escapeHtml(String(a.avg).replace('.', ','))}</span>`);
  if (a && a.kidsLike) parts.push(`<span class="rp-badge">${escapeHtml(tk('rp.kidsLike'))}</span>`);
  const c = (shoppingPrices || []).length ? rpCost(r) : null;
  if (c && c.known) parts.push(`<span class="rp-badge">≈ ${escapeHtml(tk('rp.price.perShort', { amount: fmtEur(c.per) }))}</span>`);
  const d = rpDiet(r).tags.filter(x => x === 'vegan' || x === 'veg');
  if (d.length) { const dd = RP_DIETS.find(x => x.id === (d.includes('vegan') ? 'vegan' : 'veg')); parts.push(`<span class="rp-badge" title="${escapeHtml(rpDietLabel(dd.id))}">${dd.icon} ${escapeHtml(rpDietLabel(dd.id))}</span>`); }
  if (rpAllergyClashes(r).length) parts.push(`<span class="rp-badge rp-badge-warn">⚠︎ ${escapeHtml(tk('rp.alg.warnShort'))}</span>`);
  return parts.length ? `<div class="flex flex-wrap gap-1 mt-1">${parts.join('')}</div>` : '';
}
if (typeof document !== 'undefined') {
  const cs = document.getElementById('rpCollectionFilter');
  if (cs) cs.addEventListener('change', () => { rpFilterCol = cs.value; renderFullRecipeList(); });
  const ds = document.getElementById('rpDietFilter');
  if (ds) ds.addEventListener('change', () => { rpFilterDietVal = ds.value; renderFullRecipeList(); });
  const ib = document.getElementById('rpImportBtn');
  if (ib) ib.addEventListener('click', rpPickImport);
}

/* ---------- Detail page ---------- */
let rpDetailRecipe = null; // { id, pub }
function rpRefreshDetail(id) {
  const view = document.getElementById('recipeDetailView');
  if (!view || view.classList.contains('hidden') || !rpDetailRecipe || rpDetailRecipe.id !== id) return;
  const r = rpRecipe(id);
  if (r) rpDetailExtras(r, null);
  if (typeof renderFullRecipeList === 'function' && currentView === 'recipes') renderFullRecipeList();
}
function rpDetailExtras(r, pub) {
  rpDetailRecipe = { id: r.id, pub: pub ? pub.id : '' };
  const cookBtn = document.getElementById('recipeDetailCookBtn');
  if (cookBtn) cookBtn.onclick = () => kmOpen(r, { servings: typeof recipeDetailCurrentServings !== 'undefined' ? recipeDetailCurrentServings : r.servings });
  const shareBtn = document.getElementById('recipeDetailShareBtn');
  if (shareBtn) shareBtn.onclick = () => rpOpenShare(r);
  const info = document.getElementById('rpDetailInfo');
  const notes = document.getElementById('rpDetailNotes');
  if (!info || !notes) return;
  if (pub) { info.innerHTML = ''; notes.innerHTML = ''; return; }
  const id = r.id;
  const ratings = rpRatings(id);
  const avg = rpAvg(id);
  const sv = typeof recipeDetailCurrentServings !== 'undefined' ? recipeDetailCurrentServings : r.servings;
  const cost = (shoppingPrices || []).length ? rpCost(r, sv) : null;
  const diet = rpDiet(r);
  const algs = Array.from(rpAllergens(r)).filter(a => RP_ALG_SHOWN.includes(a));
  const clashes = rpAllergyClashes(r);
  const cols = rpCollectionsOf(id);
  info.innerHTML = `
    <div class="rp-box">
      <div class="flex items-center justify-between gap-2 mb-1.5">
        <span class="rp-detail-sub-h">${escapeHtml(tk('rp.rate.heading'))}</span>
        ${avg ? `<span class="text-xs text-ink/60">★ ${escapeHtml(String(avg.avg).replace('.', ','))} (${avg.n})${avg.kidsLike ? ' · ' + escapeHtml(tk('rp.kidsLike')) : ''}</span>` : ''}
      </div>
      <div class="flex flex-wrap gap-1.5">${members.map(m => `<button type="button" class="rp-rate" data-rprate="${escapeHtml(m.id)}" title="${escapeHtml(memberLabel(m))}">${rpAvatar(m, 22)}<span class="rp-rate-stars">${ratings[m.id] ? rpStarsHtml(Number(ratings[m.id])) : `<span class="text-ink/35">${escapeHtml(tk('rp.rate.tap'))}</span>`}</span></button>`).join('')}</div>
    </div>
    <div class="rp-box rp-rows">
      <button type="button" class="rp-row" data-rpact="hist"><span class="rp-row-ico">🕐</span><span class="flex-1 min-w-0">${escapeHtml(rpHistoryText(id))}</span></button>
      ${cost && cost.known ? `<button type="button" class="rp-row" data-rpact="cost"><span class="rp-row-ico">${escapeHtml((typeof window.PINN_REGION !== 'undefined' && window.PINN_REGION.symbol) || '\u00a5')}</span><span class="flex-1 min-w-0">≈ ${escapeHtml(tk('rp.price.per', { amount: fmtEur(cost.per) }))} <span class="text-[11px] text-ink/40">${escapeHtml(tk('rp.price.cover', { known: cost.known, count: cost.count }))}</span></span><span class="text-ink/30">›</span></button>` : ''}
      <button type="button" class="rp-row" data-rpact="diet"><span class="rp-row-ico">🥗</span><span class="flex-1 min-w-0">${diet.tags.length ? diet.tags.map(t => { const d = RP_DIETS.find(x => x.id === t); return `<span class="rp-chip">${d.icon} ${escapeHtml(rpDietLabel(t))}</span>`; }).join(' ') : `<span class="text-ink/45">${escapeHtml(tk('rp.diet.none'))}</span>`}${diet.guessed && diet.tags.length ? ` <span class="text-[11px] text-ink/40">${escapeHtml(tk('rp.guessed'))}</span>` : ''}
        ${algs.length ? `<span class="block text-[11px] text-ink/50 mt-0.5">${escapeHtml(tk('rp.alg.contains', { list: algs.map(rpAlgLabel).join(', ') }))}</span>` : ''}</span><span class="text-ink/30">›</span></button>
      ${clashes.length ? `<div class="rp-warn">⚠︎ ${clashes.map(c => escapeHtml(tk('rp.alg.clash', { name: memberLabel(c.m), list: c.hit.map(rpAlgLabel).join(', ') }))).join('<br>')}</div>` : ''}
      <button type="button" class="rp-row" data-rpact="col"><span class="rp-row-ico">📚</span><span class="flex-1 min-w-0">${cols.length ? cols.map(c => `<span class="rp-chip">${escapeHtml(c.name)}</span>`).join(' ') : `<span class="text-ink/45">${escapeHtml(tk('rp.col.addTo'))}</span>`}</span><span class="text-ink/30">›</span></button>
      <button type="button" class="rp-row" data-rpact="left"><span class="rp-row-ico">🍲</span><span class="flex-1 min-w-0">${escapeHtml(tk('rp.leftovers.plan'))}</span><span class="text-ink/30">›</span></button>
    </div>`;
  info.onclick = (e) => {
    const rb = e.target.closest('[data-rprate]');
    if (rb) { rpOpenRate(id, rb.dataset.rprate); return; }
    const a = e.target.closest('[data-rpact]');
    if (!a) return;
    const act = a.dataset.rpact;
    if (act === 'cost') rpOpenCost(id, typeof recipeDetailCurrentServings !== 'undefined' ? recipeDetailCurrentServings : r.servings);
    else if (act === 'diet') rpOpenDiet(id);
    else if (act === 'col') rpOpenCollections(id);
    else if (act === 'left') rpPlanLeftovers(id, isoDate(new Date()), 'dinner');
    else if (act === 'hist') rpOpenHistory(id);
  };
  notes.innerHTML = `
    <h3 class="rp-detail-h3 rp-notes-h">${escapeHtml(tk('rp.notes.title'))}</h3>
    <div class="flex flex-col gap-1.5 mb-2">${rpNotesListHtml(id) || `<p class="text-sm text-ink/35 italic">${escapeHtml(tk('rp.notes.none'))}</p>`}</div>
    <div class="flex gap-2">
      <input id="rpNoteInput" maxlength="500" placeholder="${escapeHtml(tk('rp.notes.ph'))}" class="flex-1 min-w-0 rounded-lg border border-ink/15 px-3 py-2 text-base" />
      <button type="button" id="rpNoteAdd" class="px-3 py-2 rounded-lg border border-pine text-pine text-sm font-medium shrink-0">${escapeHtml(tk('rp.notes.add'))}</button>
    </div>`;
  const add = () => { const v = fzVal('rpNoteInput'); if (!v) return; rpAddNote(id, v); rpDetailExtras(rpRecipe(id) || r, null); };
  document.getElementById('rpNoteAdd').onclick = add;
  document.getElementById('rpNoteInput').onkeydown = (e) => { if (e.key === 'Enter') { e.preventDefault(); add(); } };
  notes.onclick = (e) => {
    const d = e.target.closest('[data-rpdelnote]');
    if (d) { undoBegin(''); rpDelNote(id, d.dataset.rpdelnote); rpDetailExtras(rpRecipe(id) || r, null); }
  };
}
function rpOpenHistory(id) {
  const d = rpCookedDates(id).slice().reverse();
  fzOpenModal2(`
    <h3 class="font-head text-lg mb-1 pr-6">${escapeHtml(tk('rp.hist.title'))}</h3>
    <p class="text-xs text-ink/50 mb-3">${escapeHtml(rpHistoryText(id))}</p>
    <div class="flex flex-col gap-1 mb-4 max-h-[50vh] overflow-y-auto">${d.length ? d.map(x => `<div class="text-sm">${escapeHtml(new Date(x + 'T12:00:00').toLocaleDateString(sysLocale(), { weekday: 'short', day: 'numeric', month: 'long', year: 'numeric' }))}</div>`).join('') : `<p class="text-sm text-ink/40 italic">${escapeHtml(tk('rp.hist.never'))}</p>`}</div>
    <div class="flex items-center gap-2">
      <button type="button" id="rpHistToday" class="text-xs text-pine hover:underline">${escapeHtml(tk('rp.hist.addToday'))}</button>
      <div class="flex-1"></div>
      <button type="button" id="rpHistClose" class="px-4 py-2 rounded-lg bg-pine text-white text-sm font-medium">${escapeHtml(tk('common.close'))}</button>
    </div>`, () => {
    document.getElementById('rpHistClose').addEventListener('click', fzCloseModal2);
    document.getElementById('rpHistToday').addEventListener('click', () => { rpLogCooked(id); fzCloseModal2(); rpRefreshDetail(id); });
  });
}

/* ---------- Print, share, import ---------- */
function rpScaledLines(r, servings) {
  const f = (servings || r.servings || 2) / (r.servings || 2);
  return (r.ingredients || []).map(l => (f === 1 || isLikelyGroupHeader(l)) ? l : scaleIngredientLine(l, f));
}
function rpPrintHtml(r, card, servings) {
  const sv = servings || r.servings || 2;
  const lines = rpScaledLines(r, sv);
  const notes = rpRecipe(r.id) ? rpNotes(r.id) : [];
  const steps = r.steps || [];
  const time = totalTime(r) ? formatRecipeDuration(totalTime(r)) : '';
  const cats = (r.categories || []).filter(Boolean).slice(0, 2).map(c => (typeof i18nT === 'function' ? i18nT(c) : c));
  const meta = [tk('recipe.persons', { n: sv }), time, ...cats].filter(Boolean);
  const totalChars = lines.join('').length + steps.join('').length;
  const compactClass = (lines.length + steps.length >= 24 || totalChars >= 950) ? ' rp-card-compact' : '';
  let stepNo = 0;
  const ingHtml = lines.map(l => isLikelyGroupHeader(l)
    ? `<div class="rp-p-group">${escapeHtml(l)}</div>`
    : `<div class="rp-p-line rp-p-ingline"><span class="rp-p-bullet" aria-hidden="true"></span><span class="rp-p-ingtext">${escapeHtml(l)}</span></div>`).join('');
  const stepHtml = steps.map(l => isLikelyGroupHeader(l)
    ? `<div class="rp-p-group">${escapeHtml(l)}</div>`
    : `<div class="rp-p-line rp-p-stepline"><span class="rp-p-num">${++stepNo}</span><span class="rp-p-steptext">${escapeHtml(l)}</span></div>`).join('');
  // Use the same full-size source the detail hero already loaded: browser cache hit and crisp A4 print resolution.
  const photo = r.image ? `<img class="rp-card-photo" src="${escapeHtml(typeof recipeImageSrc === 'function' ? recipeImageSrc(r.image, false) : r.image)}" alt="" />` : '';
  return `<div class="rp-print rp-print-card"><div class="rp-card-sheet${compactClass}">
    <div class="rp-card-head">
      <div class="rp-card-head-text">
        <div class="rp-card-brand">pinn. · ${escapeHtml(tk('recipe.title'))}</div>
        <h1>${escapeHtml(r.title || '')}</h1>
        <div class="rp-card-meta">${meta.map(m => `<span class="rp-meta-pill">${escapeHtml(m)}</span>`).join('')}</div>
      </div>
      ${photo}
    </div>
    <div class="rp-p-cols">
      <div class="rp-p-ing"><h2>${escapeHtml(tk('recipe.ingredients'))}</h2><div class="rp-p-ingbox">${ingHtml}</div></div>
      <div class="rp-p-steps"><h2>${escapeHtml(tk('recipe.method'))}</h2><div class="rp-p-steplist">${stepHtml}</div></div>
    </div>
    ${notes.length ? `<div class="rp-p-notes"><span class="rp-p-notes-h">${escapeHtml(tk('rp.notes.title'))}</span>${notes.slice(0, 4).map(n => `<span class="rp-p-note-item">• ${escapeHtml(n.t)}</span>`).join('')}</div>` : ''}
    <div class="rp-p-foot"><span class="rp-p-brand">pinn.</span><span>${escapeHtml(isoDate(new Date()))}</span></div>
  </div></div>`;
}
function rpPrint(r, card, servings) {
  let root = document.getElementById('rpPrintRoot');
  if (!root) { root = document.createElement('div'); root.id = 'rpPrintRoot'; document.body.appendChild(root); }
  root.innerHTML = rpPrintHtml(r, true, servings);
  let st = document.getElementById('rpPrintPage');
  if (!st) { st = document.createElement('style'); st.id = 'rpPrintPage'; document.head.appendChild(st); }
  st.textContent = '@page { size: A4 portrait; margin: 11mm; }';
  document.body.classList.add('rp-printing');
  let cleaned = false;
  const done = () => {
    if (cleaned) return;
    cleaned = true;
    document.body.classList.remove('rp-printing');
    root.innerHTML = '';
    st.textContent = '';
    window.removeEventListener('afterprint', done);
  };
  window.addEventListener('afterprint', done);
  let started = false;
  const go = () => {
    if (started || cleaned) return;
    started = true;
    try { window.print(); } finally { setTimeout(done, 1500); }
  };
  const img = root.querySelector('img');
  if (img && !img.complete) { img.onload = go; img.onerror = go; setTimeout(go, 2500); } else if (img && img.decode) { img.decode().then(go, go); setTimeout(go, 1500); } else go();
}
function rpOpenShare(r) {
  const sv = typeof recipeDetailCurrentServings !== 'undefined' ? recipeDetailCurrentServings : r.servings;
  fzOpenModal(`
    <h3 class="font-head font-bold rp-share-modal-title">${escapeHtml(tk('rp.print.card'))}</h3>
    <p class="rp-share-modal-sub">${escapeHtml(tk('rp.print.cardSub'))}</p>
    <div class="rp-card-preview">${rpPrintHtml(r, true, sv)}</div>
    <div class="rp-card-preview-actions">
      <button type="button" id="rpShareClose" class="rp-card-btn-sec">${escapeHtml(tk('common.close'))}</button>
      <button type="button" id="rpSharePrintBtn" class="rp-card-btn-primary">🖨 ${escapeHtml(tk('rp.print.card'))}</button>
    </div>`, () => {
    document.getElementById('rpShareClose').addEventListener('click', fzCloseModal);
    document.getElementById('rpSharePrintBtn').addEventListener('click', () => {
      fzCloseModal();
      rpPrint(r, true, sv);
    });
  });
}
function rpPickImport() {
  const inp = document.createElement('input');
  inp.type = 'file';
  inp.accept = '.json,application/json';
  inp.addEventListener('change', () => { const f = inp.files && inp.files[0]; if (f) rpImportFile(f); });
  inp.click();
}
async function rpImportFile(file) {
  let data;
  try { data = JSON.parse(await file.text()); } catch (e) { data = null; }
  const d = data && data.type === 'pinn-recipe' && data.recipe && typeof data.recipe === 'object' ? data.recipe : null;
  if (!d || !d.title) { finShowToast(tk('rp.import.bad'), true); return; }
  const str = v => String(v || '').slice(0, 2000);
  const arr = v => (Array.isArray(v) ? v : []).filter(x => typeof x === 'string').slice(0, 200).map(str);
  if (recipes.some(x => (x.title || '').trim().toLowerCase() === String(d.title).trim().toLowerCase()) && !confirm(tk('rp.import.exists', { name: d.title }))) return;
  let image = null, imageRecordId = null;
  if (typeof data.image === 'string' && data.image.startsWith('data:image/')) {
    try { const up = await uploadRecipeImage(data.image); image = up.path; imageRecordId = up.recordId; } catch (e) { console.warn('Picture of the imported recipe not saved:', e); }
  }
  const lower = v => String(v || '').trim().toLowerCase();
  const tools = [];
  arr(d.tools).forEach(label => { const t = kitchenTools.find(k => lower(k.label) === lower(label)); if (t && !tools.includes(t.id)) tools.push(t.id); });
  const categories = [];
  arr(d.categories).forEach(c => { const own = recipeCategories.find(x => lower(x) === lower(c)); if (own && !categories.includes(own)) categories.push(own); });
  const copy = {
    id: 'r' + Date.now(), title: str(d.title).slice(0, 200), ingredients: arr(d.ingredients), steps: arr(d.steps),
    servings: Math.max(1, Math.min(99, parseInt(d.servings, 10) || 2)), prepTime: Math.max(0, parseInt(d.prepTime, 10) || 0),
    cookTime: Math.max(0, parseInt(d.cookTime, 10) || 0), categories, image, imageRecordId, tools, createdAt: Date.now(), public: false,
    source: { file: true },
  };
  const frame = image && d.imageFrame ? normRecipeImageFrame(d.imageFrame) : null;
  if (frame) copy.imageFrame = frame;
  recipes.unshift(copy);
  if (Array.isArray(d.diet)) rpSetMeta(copy.id, { diet: d.diet.filter(x => RP_DIETS.some(y => y.id === x)) });
  saveRecipes();
  renderRecipesForCurrentView();
  openRecipeDetailPage(copy.id);
  finShowToast(tk('rp.import.done', { name: copy.title }));
}

// Marks this file as loaded – the start check in index.html reports missing app files
(window.PINN_PARTS = window.PINN_PARTS || []).push('recipeplus');
