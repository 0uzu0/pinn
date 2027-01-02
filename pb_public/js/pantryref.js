/* pinn. – Pantry: reference storage times (js/pantryref.js)
   Lazy module of the pantry view (group "pantryref", see src/frame.html and js/lazyload.js).
   Shows a hint in the pantry item popup: how long a food keeps in the fridge, in the freezer and at
   room temperature. Common kitchen guidance only, not food-safety advice – the best-before date on
   the package always wins. The table is matched by keywords in the item name (Chinese first, plus
   common German and English words) and falls back to the item's category. */

// [keywords, fridge, freezer, room] – codes: "<n>d" days, "<n>w" weeks, "<n>m" months, "<n>y" years,
// a range like "3-5d", or "" when that kind of storage is not shown. Order matters: first match wins,
// so specific entries come before general ones (eggs before poultry, butter before oil …).
const PANTRY_REF_ROWS = [
  [['速冻', '冷冻', '冰淇淋', '冰激凌', '雪糕', '冰棍', '汤圆', 'tiefkühl', 'gefroren', 'eiscreme', 'frozen'], '', '2-6m', ''],
  [['酱油', '醋', '蚝油', '鱼露', '料酒', '番茄酱', '豆瓣酱', '黄豆酱', '味噌', 'sojasauce', 'essig', 'ketchup', 'senf', 'vinegar', 'mustard'], '6-12m', '', '1-2y'],
  [['鸡蛋', '鸭蛋', '鹌鹑蛋', '鹅蛋', '皮蛋', '咸蛋', '蛋液', '蛋清', '蛋黄', '蛋类', 'eier', 'eiern', 'egg', 'eggs'], '3-5w', '', ''],
  [['牛奶', '鲜奶', '纯牛奶', '鲜牛奶', 'milch', 'milk'], '3-5d', '', ''],
  [['酸奶', '夸克', 'joghurt', 'quark', 'yogurt'], '1-2w', '', ''],
  [['奶酪', '芝士', '干酪', 'käse', 'cheese'], '2-4w', '', ''],
  [['黄油', 'butter'], '1-2m', '6-9m', ''],
  [['奶油', '淡奶油', '鲜奶油', 'sahne', 'schlagsahne', 'creme fraiche', 'cream'], '1-2w', '', ''],
  [['豆浆', 'sojamilch', 'soymilk'], '2-3d', '', ''],
  [['豆腐', '豆干', '豆皮', 'tofu'], '3-5d', '3-5m', ''],
  [['牛油果', '鳄梨', 'avocado', 'avokado'], '3-5d', '', ''],
  [['菠菜', '生菜', '小白菜', '青菜', '油菜', '油麦菜', '空心菜', '茼蒿', '芹菜', '韭菜', '香菜', '娃娃菜', '大白菜', '卷心菜', '包菜', '甘蓝', 'spinat', 'salat', 'kohl', 'chinakohl'], '3-5d', '8-12m', ''],
  [['食用油', '橄榄油', '花生油', '菜籽油', '玉米油', '葵花籽油', '香油', '芝麻油', '椰子油', '油', 'öl', 'olivenöl', 'sonnenblumenöl', 'oil'], '', '', '1-2y'],
  [['果汁', '橙汁', '苹果汁', 'saft', 'juice'], '3-5d', '', '3-6m'],
  [['啤酒', '红酒', '葡萄酒', '白酒', '黄酒', '米酒', 'bier', 'wein', 'beer', 'wine'], '', '', '6-12m'],
  [['大米', '小米', '黑米', '糯米', '糙米', '薏米', '面粉', '挂面', '意面', '意大利面', '通心粉', '燕麦', '杂粮', '红豆', '绿豆', '玉米面', '玉米淀粉', '玉米糁', 'reis', 'mehl', 'nudeln', 'haferflocken', 'pasta', 'rice', 'flour', 'noodle', 'noodles'], '', '', '6-12m'],
  [['西兰花', '西蓝花', '花菜', '菜花', 'brokkoli', 'blumenkohl', 'broccoli'], '3-5d', '10-12m', ''],
  [['胡萝卜', '红萝卜', 'karotte', 'möhre', 'karotten', 'carrot'], '2-4w', '10-12m', ''],
  [['番茄', '西红柿', 'tomate', 'tomaten', 'tomato'], '1-2w', '', '5-7d'],
  [['黄瓜', '青椒', '彩椒', '甜椒', '茄子', '西葫芦', 'gurke', 'paprika', 'aubergine', 'zucchini'], '1-2w', '', ''],
  [['玉米', 'mais', 'corn'], '3-5d', '8-12m', ''],
  [['豆角', '四季豆', '豌豆', '毛豆', '荷兰豆', 'erbsen'], '3-5d', '8-12m', ''],
  [['土豆', '马铃薯', 'kartoffel', 'kartoffeln', 'potato'], '', '', '2-4w'],
  [['洋葱', 'zwiebel', 'zwiebeln', 'onion'], '', '', '1-2m'],
  [['大蒜', '蒜', '姜', '生姜', 'knoblauch', 'ingwer', 'garlic', 'ginger'], '', '', '1-3m'],
  [['蘑菇', '香菇', '平菇', '金针菇', '口蘑', '杏鲍菇', '木耳', 'pilz', 'pilze', 'champignon'], '5-7d', '8-12m', ''],
  [['苹果', 'apfel', 'äpfel', 'apple'], '2-4w', '', ''],
  [['香蕉', 'banane', 'bananen', 'banana'], '', '', '3-5d'],
  [['葡萄干', '红枣', '枣', 'datteln', 'dattel', 'feigen', 'trockenobst', 'rosinen', 'raisins', 'dates'], '', '', '6-12m'],
  [['草莓', '蓝莓', '树莓', '黑莓', '葡萄', '樱桃', '桑葚', 'erdbeere', 'erdbeeren', 'blaubeere', 'blaubeeren', 'traube', 'trauben', 'kirschen', 'beeren', 'berry', 'berries'], '3-7d', '8-12m', ''],
  [['橙子', '橘子', '柑橘', '柚子', '柠檬', '橙', 'apfelsine', 'orange', 'zitrone', 'mandarine', 'lemon'], '2-4w', '', ''],
  [['西瓜', '哈密瓜', '甜瓜', 'melone', 'wassermelone'], '3-5d', '', '5-7d'],
  [['坚果', '花生', '核桃', '腰果', '杏仁', '开心果', '瓜子', '松子', '榛子', 'nüsse', 'mandeln', 'walnüsse', 'erdnüsse', 'cashew', 'nuts', 'almonds', 'peanut'], '', '1y', '3-6m'],
  [['桃', '梨', '李子', '杏', 'pfirsich', 'birne', 'peach', 'pear'], '3-5d', '', ''],
  [['肉馅', '绞肉', '肉末', '肉糜', 'hackfleisch', 'hack', 'mince', 'ground meat'], '1-2d', '3-4m', ''],
  [['猪肉', '牛肉', '羊肉', '猪', '牛', '羊', '里脊', '五花', '排骨', '牛排', '猪排', '羊排', '肉排', 'schwein', 'rind', 'lamm', 'steak', 'kotelett', 'beef', 'pork', 'lamb'], '1-3d', '4-12m', ''],
  [['鸡', '火鸡', 'huhn', 'hähnchen', 'hühnchen', 'pute', 'geflügel', 'chicken', 'turkey'], '1-2d', '9-12m', ''],
  [['鱼', '虾', '蟹', '鱿鱼', '章鱼', '三文鱼', '鳕鱼', '金枪鱼', '蛤', '牡蛎', '扇贝', '海鲜', 'fisch', 'lachs', 'garnele', 'garnelen', 'muschel', 'krabbe', 'shrimp', 'fish', 'salmon', 'tuna', 'seafood'], '1-2d', '3-6m', ''],
  [['香肠', '火腿', '培根', '腊肠', '午餐肉', '肉丸', '熟食肉', 'wurst', 'schinken', 'speck', 'salami', 'bacon'], '3-5d', '2-3m', ''],
  [['面包', '吐司', '馒头', '花卷', '包子', 'brot', 'toast', 'brötchen', 'semmel', 'bread'], '', '2-3m', '2-3d'],
  [['剩菜', '剩饭', '熟食', '便当', '剩', 'reste', 'leftover'], '3-4d', '2-3m', ''],
  [['米饭', '熟米饭', '熟面条', '煮面条', '炒饭'], '3-4d', '1-2m', ''],
  [['蛋糕', '派', '挞', '布丁', '慕斯', 'kuchen', 'torte', 'cake', 'pudding'], '3-5d', '2-3m', ''],
  [['黄豆', '黑豆', '鹰嘴豆', '扁豆', '芸豆', 'linsen', 'kichererbsen', 'lentils', 'chickpeas', 'beans'], '', '', '1-2y'],
  [['蜂蜜', 'honig', 'honey'], '', '', '2y'],
  [['罐头', '罐装', 'dose', 'konserve', 'canned'], '3-4d', '', '1-2y'],
  [['巧克力', '糖果', '薯片', '饼干', 'schokolade', 'chips', 'kekse', 'keks', 'chocolate', 'candy', 'sweets'], '', '', '3-6m'],
  [['咖啡', '茶叶', '茶', 'kaffee', 'kaffeebohnen', 'tee', 'coffee', 'tea'], '', '', '6-12m'],
];

// Fallback by pantry category (standard groups since 3.0.7): [fridge, freezer, room] in the same code format; missing = no hint.
const PANTRY_REF_CATS = {
  fresh: ['1-3d', '3-6m', ''],
  dairy: ['3-7d', '1-3m', ''],
  veg: ['3-7d', '8-12m', ''],
  fruit: ['3-7d', '8-12m', ''],
  staples: ['', '', '6-12m'],
  instant: ['', '2-6m', ''],
  snacks: ['', '', '3-6m'],
  canned: ['', '', '1-2y'],
};

function pantryRefFor(name) {
  const n = String(name || '').trim().toLowerCase();
  if (!n) return null;
  for (let i = 0; i < PANTRY_REF_ROWS.length; i++) {
    const row = PANTRY_REF_ROWS[i];
    if (row[0].some(k => n.includes(k))) return { fridge: row[1], freezer: row[2], room: row[3] };
  }
  return null;
}
function pantryRefForCategory(catId) {
  const c = PANTRY_REF_CATS[String(catId || '')];
  return c ? { fridge: c[0], freezer: c[1], room: c[2], generic: true } : null;
}
// Name first, then the category; non-food categories never get a hint.
function pantryRefLookup(name, catId) {
  const raw = String(catId || '');
  const cat = (typeof PINN_VOCAB !== 'undefined' && PINN_VOCAB && PINN_VOCAB.value) ? PINN_VOCAB.value('pantryCategory', raw) : raw;
  if (cat === 'nonfood' || cat === 'toiletries' || cat === 'household' || cat === 'other') return null;
  return pantryRefFor(name) || (String(name || '').trim() ? pantryRefForCategory(cat) : null);
}
// Which reference column belongs to a storage location of the pantry.
function pantryRefStorage(locationId) {
  const id = String(locationId || '');
  if (id === 'fridge') return 'fridge';
  if (id === 'freezer') return 'freezer';
  if (id === 'cupboard' || id === 'cellar') return 'room';
  return null;
}
// Lower bound of a code in days ("3-5d" -> 3, "8-12m" -> 240); null when there is no code.
function pantryRefDays(code) {
  const m = String(code || '').match(/^(\d+)(?:-(\d+))?([dwmy])$/);
  if (!m) return null;
  const per = { d: 1, w: 7, m: 30, y: 365 };
  return Number(m[1]) * per[m[3]];
}
function pantryRefSpan(code) {
  const m = String(code || '').match(/^(\d+)(?:-(\d+))?([dwmy])$/);
  if (!m) return '';
  const n = m[2] ? m[1] + '\u2013' + m[2] : m[1];
  const key = { d: 'pantry.ref.d', w: 'pantry.ref.w', m: 'pantry.ref.m', y: 'pantry.ref.y' }[m[3]];
  return tk(key, { n: n });
}
function pantryRefText(ref) {
  if (!ref) return '';
  const parts = [];
  [['fridge', 'pantry.ref.fridge'], ['freezer', 'pantry.ref.freezer'], ['room', 'pantry.ref.room']].forEach(([k, key]) => {
    if (ref[k]) parts.push(tk(key) + ' ' + pantryRefSpan(ref[k]));
  });
  if (!parts.length) return '';
  return tk('pantry.ref.title') + (ref.generic ? tk('pantry.ref.generic') : '') + parts.join(' \u00b7 ');
}
function pantryRefHintEl() {
  let el = document.getElementById('pantryRefHint');
  if (el) return el;
  const input = document.getElementById('pantryBestBeforeInput');
  if (!input || !input.parentNode) return null;
  el = document.createElement('p');
  el.id = 'pantryRefHint';
  el.className = 'text-[11px] text-ink/50 mt-1.5 leading-relaxed';
  input.parentNode.insertAdjacentElement('afterend', el);
  return el;
}
// Fills the best-before field with today + the lower bound of the reference for the chosen location.
function pantryRefFill(location) {
  const storage = pantryRefStorage(location);
  if (!storage) return;
  const draft = typeof pantryDraft === 'object' && pantryDraft ? pantryDraft : {};
  const catId = typeof pantryCategory === 'function' ? pantryCategory(draft.category).id : draft.category;
  const ref = pantryRefLookup(document.getElementById('pantryNameInput').value, catId);
  const days = ref && ref[storage] ? pantryRefDays(ref[storage]) : null;
  if (!days) return;
  const d = new Date();
  d.setDate(d.getDate() + days);
  const pad = n => String(n).padStart(2, '0');
  document.getElementById('pantryBestBeforeInput').value = d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
}
// Updates the hint line in the open item popup (name, category and location may change while editing).
function pantryRefUpdate() {
  const modal = document.getElementById('pantryItemModal');
  if (!modal || modal.classList.contains('hidden')) return;
  const el = pantryRefHintEl();
  if (!el) return;
  const draft = typeof pantryDraft === 'object' && pantryDraft ? pantryDraft : {};
  const catId = typeof pantryCategory === 'function' ? pantryCategory(draft.category).id : draft.category;
  const ref = pantryRefLookup(document.getElementById('pantryNameInput').value, catId);
  const text = pantryRefText(ref);
  if (!text) { el.innerHTML = ''; el.classList.add('hidden'); return; }
  const storage = pantryRefStorage(draft.location);
  const days = storage && ref[storage] ? pantryRefDays(ref[storage]) : null;
  el.classList.remove('hidden');
  el.innerHTML = '<span>' + escapeHtml(text) + '</span>'
    + '<span class="block text-ink/35 mt-0.5">' + escapeHtml(tk('pantry.ref.note')) + '</span>'
    + (days ? '<button type="button" id="pantryRefFillBtn" class="mt-1 text-pine hover:underline" title="' + escapeHtml(tk('pantry.ref.fillTitle')) + '">' + escapeHtml(tk('pantry.ref.fill')) + '</button>' : '');
  const btn = document.getElementById('pantryRefFillBtn');
  if (btn) btn.addEventListener('click', () => pantryRefFill(draft.location));
}

// Wiring: the popup exists in the page from the start, so a MutationObserver on its class is enough.
(function pantryRefInit() {
  if (typeof document === 'undefined' || typeof document.getElementById !== 'function') return;
  const modal = document.getElementById('pantryItemModal');
  if (!modal) return;
  const nameInput = document.getElementById('pantryNameInput');
  if (nameInput) nameInput.addEventListener('input', pantryRefUpdate);
  ['pantryLocationPicker', 'pantryCategoryPicker'].forEach(id => {
    const picker = document.getElementById(id);
    if (picker) picker.addEventListener('click', () => setTimeout(pantryRefUpdate, 0));
  });
  if (typeof MutationObserver === 'function') {
    new MutationObserver(() => { if (!modal.classList.contains('hidden')) pantryRefUpdate(); }).observe(modal, { attributes: true, attributeFilter: ['class'] });
  }
  if (!modal.classList.contains('hidden')) pantryRefUpdate();
})();
(window.PINN_PARTS = window.PINN_PARTS || []).push('pantryref');
