'use strict';

/* pinn. – single source of the family data fields (src/family-fields.js)

   Every family data field is described once here: its server area, default value, and the
   normalisation rule used when applying data to the client state. src/build.js generates:
     pb_public/js/familyfields.js     browser table + defaults()/apply()
     pb_hooks/pinn-familyfields.js    server AREAS (used by pinn-areas.js)
     docs/family-fields.md            field reference table
   Adding a simple field is one entry in FIELDS. The field key is also the client global
   name unless "state" names another one (housing -> householdType) or is null (no global). */

const AREA_ORDER = [
  'recipes', 'meal_plan', 'shopping', 'pantry', 'pinboard', 'lists', 'school', 'pets',
  'loans', 'polls', 'home', 'members', 'emergency', 'settings', 'tasks', 'household', 'calendar',
];

// Rule ids understood by src/family-fields-runtime.js. Keep this list in sync when a rule is added.
const RULES = [
  'members', 'rawArray', 'recipes', 'recipeFavorites', 'recipeTrash', 'plainObject',
  'recipeCollections', 'shoppingItems', 'shoppingHistory', 'shoppingLists', 'byId',
  'shoppingPlans', 'nonEmptyString', 'shoppingMealTarget', 'shoppingIngredientRules',
  'shoppingCategoryOrder', 'receiptRules', 'receipts', 'shoppingPrices', 'pantryItems',
  'pantryCategories', 'pantryLocations', 'pantrySettings', 'pinboard', 'familyLists',
  'listTemplates', 'documentCategories', 'emergencyPasses', 'schoolProfiles', 'schoolLetters',
  'pets', 'petLog', 'loans', 'eventPolls', 'lastName', 'housing', 'bool', 'mergeDefault',
  'categoryActive', 'recipeCategories', 'appleCalendar', 'smartDevices', 'houseMaintenance',
  'cleaningCategories', 'kitchenTools', 'guestHiddenViews', 'dashboardCounts', 'finance',
  'doneTaskCleanupDays', 'viewMode', 'viewScope',
];

const RULE_TEXT = {
  members: '数组；去掉示例成员（未被档案引用时）',
  rawArray: '保持原值的数组（缺省为空数组）',
  recipes: '保持原值；补 categories[]（旧 category 迁移）并删除旧字段',
  recipeFavorites: '数组过滤：id 为非空字符串',
  recipeTrash: '数组过滤：id 且 recipe 为对象',
  plainObject: '仅普通对象（非数组），否则 {}',
  recipeCollections: '数组过滤：id 且 ids 为数组',
  shoppingItems: '数组；分类 ID 经词汇表迁移',
  shoppingHistory: '数组；分类 ID 经词汇表迁移',
  shoppingLists: '数组过滤：id 且排除内置餐单；catOrder 经词汇表迁移并去重',
  byId: '数组过滤：对象且有 id',
  shoppingPlans: '数组过滤：id 且 listIds 为数组',
  nonEmptyString: '数组过滤：非空字符串',
  shoppingMealTarget: 'normalizeShoppingMealTarget：listId 字符串，mode 三选一，默认 mirror',
  shoppingIngredientRules: 'normalizeShoppingIngredientRules：按规则清洗关键词、预设和字段',
  shoppingCategoryOrder: '非空字符串数组；分类 ID 经词汇表迁移并去重',
  receiptRules: '数组过滤：k 为字符串',
  receipts: '数组过滤：id 且 items 为数组',
  shoppingPrices: '数组过滤：k 且 Number(p)>0',
  pantryItems: '数组过滤：id、name；分类 ID 经词汇表迁移',
  pantryCategories: 'normalizePantryCategories：迁移、补默认分类并按顺序排列',
  pantryLocations: '非空数组过滤 id；否则复制默认位置',
  pantrySettings: 'normalizePantrySettings：mhdDays 仅限 1/2/3/5/7/14，否则 3',
  pinboard: '数组过滤：id 为非空字符串；可选 board.normalize 钩子',
  familyLists: 'normalizeFamilyLists：过滤类型、补 items[]',
  listTemplates: 'normalizeListTemplates：过滤 id/type/sections[]',
  documentCategories: '数组过滤：id 与 label',
  emergencyPasses: '对象（非数组），否则 {}',
  schoolProfiles: '数组过滤：id 为非空字符串',
  schoolLetters: 'schoolProfiles 规则 + memberIds 为数组',
  pets: 'schoolProfiles 规则 + name 为非空字符串',
  petLog: 'schoolProfiles 规则 + pet 与 day',
  loans: 'schoolProfiles 规则 + thing',
  eventPolls: 'schoolProfiles 规则 + options 为数组',
  lastName: '非空且不是旧示例 Mustermann，否则空字符串',
  housing: 'shared_flat / 旧 wg 归一为 shared_flat，其余 family；同步 householdType',
  bool: '布尔化（表格默认 false）',
  mergeDefault: '浅合并默认对象与传入对象',
  categoryActive: '默认所有 CATEGORIES 为 true，再浅合并传入对象',
  recipeCategories: '非空传入数组优先，否则复制 CATEGORIES',
  appleCalendar: '浅合并默认对象；始终删除 email 与 appPassword',
  smartDevices: 'normalizeSmartDevices：清洗设备、动作与类型字段',
  houseMaintenance: '数组过滤：id 为非空字符串',
  cleaningCategories: '数组过滤 id；去掉未被排程使用的旧默认分类',
  kitchenTools: '非空传入数组优先，否则复制默认厨房工具',
  guestHiddenViews: '数组过滤：仅 GUEST_SELECTABLE_VIEWS 中存在的 id',
  dashboardCounts: '不是 false 即为 true',
  finance: 'legacy 例外：由 fundsOnFamilyData(data) 处理，不进服务端区域',
  doneTaskCleanupDays: '仅 2/1/0，否则 2',
  viewMode: '字符串原值，否则 timeline',
  viewScope: '字符串原值，否则 both',
};

// Order follows defaultFamilyData() (the historical client object). Fields with area null are
// client-only legacy fields. "state" names the mutable client variable, null means no variable.
const FIELDS = [
  { key: 'members', area: 'members', rule: 'members', default: [], desc: '家庭成员档案' },
  { key: 'mealPlan', area: 'meal_plan', rule: 'rawArray', default: [], desc: '每周餐单' },
  { key: 'recipes', area: 'recipes', rule: 'recipes', default: [], desc: '家庭食谱' },
  { key: 'recipeFavorites', area: 'recipes', rule: 'recipeFavorites', default: [], desc: '食谱收藏' },
  { key: 'recipeTrash', area: 'recipes', rule: 'recipeTrash', default: [], desc: '已删除食谱（保留 7 天）' },
  { key: 'recipeRatings', area: 'recipes', rule: 'plainObject', default: {}, desc: '成员对食谱的评分' },
  { key: 'recipeNotes', area: 'recipes', rule: 'plainObject', default: {}, desc: '食谱备注' },
  { key: 'recipeCollections', area: 'recipes', rule: 'recipeCollections', default: [], desc: '食谱合集' },
  { key: 'recipeMeta', area: 'recipes', rule: 'plainObject', default: {}, desc: '食谱饮食标签与烹饪历史' },
  { key: 'shoppingItems', area: 'shopping', rule: 'shoppingItems', default: [], desc: '自购物品（非食谱食材）' },
  { key: 'shoppingHistory', area: 'shopping', rule: 'shoppingHistory', default: [], desc: '购物历史与建议' },
  { key: 'shoppingLists', area: 'shopping', rule: 'shoppingLists', default: [], desc: '自建购物清单' },
  { key: 'shoppingTransferred', area: 'shopping', rule: 'byId', default: [], desc: '食材已转入购物清单的餐单' },
  { key: 'shoppingPlans', area: 'shopping', rule: 'shoppingPlans', default: [], desc: '任务关联的购物计划' },
  { key: 'shoppingListOrder', area: 'shopping', rule: 'nonEmptyString', default: [], desc: '购物清单排序' },
  { key: 'shoppingMealTarget', area: 'shopping', rule: 'shoppingMealTarget', default: { listId: '', mode: 'mirror' }, desc: '餐单食材目标清单' },
  { key: 'shoppingIngredientRules', area: 'shopping', rule: 'shoppingIngredientRules', default: [], desc: '食材特殊清单规则' },
  { key: 'shoppingCategoryOrder', area: 'shopping', rule: 'shoppingCategoryOrder', default: [], desc: '购物分类排序' },
  { key: 'shoppingReceiptRules', area: 'shopping', rule: 'receiptRules', default: [], desc: '小票学习规则' },
  { key: 'shoppingReceipts', area: 'shopping', rule: 'receipts', default: [], desc: '近 48 小时小票' },
  { key: 'shoppingPrices', area: 'shopping', rule: 'shoppingPrices', default: [], desc: '小票学习价格' },
  { key: 'pantryItems', area: 'pantry', rule: 'pantryItems', default: [], desc: '储藏物品' },
  { key: 'pantryCategories', area: 'pantry', rule: 'pantryCategories', default: [], desc: '储藏分类（空为默认）' },
  { key: 'pantryLocations', area: 'pantry', rule: 'pantryLocations', default: [], desc: '储藏位置（空为默认）' },
  { key: 'pantrySettings', area: 'pantry', rule: 'pantrySettings', default: {}, desc: '储藏设置（mhdDays）' },
  { key: 'pinboard', area: 'pinboard', rule: 'pinboard', default: [], desc: '留言板便签' },
  { key: 'familyLists', area: 'lists', rule: 'familyLists', default: [], desc: '打包、礼物、愿望等家庭清单' },
  { key: 'listTemplates', area: 'lists', rule: 'listTemplates', default: [], desc: '自建清单模板' },
  { key: 'documentCategories', area: 'settings', rule: 'documentCategories', default: [], desc: '文件分类' },
  { key: 'emergencyPasses', area: 'emergency', rule: 'emergencyPasses', default: {}, desc: '成员紧急通行信息' },
  { key: 'schoolProfiles', area: 'school', rule: 'schoolProfiles', default: [], desc: '学校与托育档案' },
  { key: 'schoolHomework', area: 'school', rule: 'schoolProfiles', default: [], desc: '家庭作业' },
  { key: 'schoolLetters', area: 'school', rule: 'schoolLetters', default: [], desc: '家长信与截止日期' },
  { key: 'schoolClosures', area: 'school', rule: 'schoolLetters', default: [], desc: '学校关闭日' },
  { key: 'pets', area: 'pets', rule: 'pets', default: [], desc: '宠物档案' },
  { key: 'petLog', area: 'pets', rule: 'petLog', default: [], desc: '遛养、喂食与用药记录' },
  { key: 'loans', area: 'loans', rule: 'loans', default: [], desc: '借出与借入记录' },
  { key: 'eventPolls', area: 'polls', rule: 'eventPolls', default: [], desc: '日期投票' },
  { key: 'tasks', area: 'tasks', rule: 'rawArray', default: [], desc: '家庭任务' },
  { key: 'lastName', area: 'settings', rule: 'lastName', default: '', desc: '家庭姓氏' },
  { key: 'housing', area: 'settings', rule: 'housing', default: 'family', state: 'householdType', hook: 'household', desc: '居住类型（family/shared_flat）' },
  { key: 'darkMode', area: 'settings', rule: 'bool', default: false, state: null, desc: '深色模式默认值（由设计模块应用）' },
  { key: 'themeColors', area: 'settings', rule: 'mergeDefault', default: { paper: '#FFFBFB', pine: '#00374A', mustard: '#A67B01' }, desc: '家庭主题色' },
  { key: 'categoryActive', area: 'settings', rule: 'categoryActive', defaultKind: 'categoryActive', desc: '启用的食谱分类' },
  { key: 'recipeCategories', area: 'recipes', rule: 'recipeCategories', defaultKind: 'categories', desc: '食谱分类（初始为 CATEGORIES）' },
  { key: 'appleCalendar', area: 'calendar', rule: 'appleCalendar', default: { selectedCalendars: [], calendarColors: {}, taskCalendarName: '', showTaskCalendarAsEvents: false }, desc: 'Apple 日历选择与颜色（不含凭据）' },
  { key: 'weatherLocation', area: 'settings', rule: 'mergeDefault', default: { lat: null, lon: null, label: '' }, desc: '天气位置' },
  { key: 'rooms', area: 'household', rule: 'rawArray', default: [], desc: '房间' },
  { key: 'roomSchedules', area: 'household', rule: 'rawArray', default: [], desc: '房间清洁/维护排程' },
  { key: 'trashBins', area: 'household', rule: 'rawArray', default: [], desc: '垃圾桶与清运日' },
  { key: 'smartDevices', area: 'household', rule: 'smartDevices', default: [], desc: '智能家居设备与动作' },
  { key: 'houseMaintenance', area: 'home', rule: 'houseMaintenance', default: [], hook: 'formerGetters', desc: '家居维护计划' },
  { key: 'cleaningCategories', area: 'household', rule: 'cleaningCategories', default: [], desc: '清洁分类' },
  { key: 'kitchenTools', area: 'settings', rule: 'kitchenTools', default: [
    { id: 'ofen', label: 'Oven', active: true },
    { id: 'mixer', label: 'Mixer', active: true },
    { id: 'kuechenmaschine', label: 'Food processor', active: true },
    { id: 'thermomix', label: 'Thermomix', active: true },
    { id: 'airfryer', label: 'Air fryer', active: true },
    { id: 'grill', label: 'Grill', active: true },
  ], desc: '厨房工具' },
  { key: 'guestHiddenViews', area: 'settings', rule: 'guestHiddenViews', default: [], desc: '对访客额外隐藏的视图' },
  { key: 'dashboardCounts', area: 'settings', rule: 'dashboardCounts', default: true, desc: '档案选择页显示任务与未读数量' },
  { key: 'finance', area: null, rule: 'finance', defaultKind: 'finance', state: null, hook: 'funds', legacy: true, desc: '旧家庭记录中的财务块（由资金模块处理）' },
  { key: 'doneTaskCleanupDays', area: 'tasks', rule: 'doneTaskCleanupDays', default: 2, desc: '已完成任务保留天数' },
  { key: 'defaultViewModeDesktop', area: 'settings', rule: 'viewMode', default: 'timeline', desc: '桌面默认日历视图' },
  { key: 'defaultViewScopeDesktop', area: 'settings', rule: 'viewScope', default: 'both', desc: '桌面默认日历范围' },
  { key: 'defaultViewModeMobile', area: 'settings', rule: 'viewMode', default: 'timeline', desc: '手机默认日历视图' },
  { key: 'defaultViewScopeMobile', area: 'settings', rule: 'viewScope', default: 'both', desc: '手机默认日历范围' },
];

function validate() {
  const errors = [];
  const seen = new Set();
  const areas = new Set(AREA_ORDER);
  FIELDS.forEach((f, i) => {
    if (!f || typeof f.key !== 'string' || !f.key) errors.push('FIELDS[' + i + ']: missing key');
    else if (seen.has(f.key)) errors.push('duplicate field "' + f.key + '"');
    else seen.add(f.key);
    if (!f || typeof f.desc !== 'string' || !f.desc.trim()) errors.push('field "' + (f && f.key) + '": missing desc');
    if (!f || !RULES.includes(f.rule)) errors.push('field "' + (f && f.key) + '": unknown rule "' + (f && f.rule) + '"');
    if (!f || f.area === null) {
      if (!f || !f.legacy) errors.push('field "' + (f && f.key) + '": area null needs legacy:true');
    } else if (!areas.has(f.area)) errors.push('field "' + (f && f.key) + '": unknown area "' + f.area + '"');
    if (f && f.defaultKind && !['finance', 'categoryActive', 'categories'].includes(f.defaultKind)) {
      errors.push('field "' + f.key + '": unknown defaultKind "' + f.defaultKind + '"');
    }
    if (f && !f.defaultKind && !Object.prototype.hasOwnProperty.call(f, 'default')) {
      errors.push('field "' + f.key + '": missing default');
    }
    if (f && f.hook && !['household', 'formerGetters', 'funds'].includes(f.hook)) {
      errors.push('field "' + f.key + '": unknown hook "' + f.hook + '"');
    }
  });
  const has = id => FIELDS.some(f => f.rule === id);
  RULES.forEach(id => { if (!has(id)) errors.push('rule "' + id + '" has no field (remove it from RULES or use it)'); });
  return errors;
}

function areasFromFields() {
  const areas = {};
  const unknown = [];
  AREA_ORDER.forEach(name => {
    const keys = FIELDS.filter(f => f.area === name).map(f => f.key);
    if (keys.length) areas[name] = keys;
  });
  FIELDS.forEach(f => { if (f.area !== null && !areas[f.area]) unknown.push(f.key + ': area "' + f.area + '" missing from AREA_ORDER'); });
  if (unknown.length) throw new Error(unknown.join('; '));
  return areas;
}

function renderClient() {
  const fields = FIELDS.map(f => {
    const row = [f.key, f.rule === f.key ? null : f.rule, Object.prototype.hasOwnProperty.call(f, 'default') ? f.default : null];
    if (f.hook) row[3] = f.hook;
    return row;
  });
  let text = require('fs').readFileSync(require('path').join(__dirname, 'family-fields-runtime.js'), 'utf8').replace(/\r\n/g, '\n');
  text = text.replace('/*__FIELDS__*/ []', JSON.stringify(fields));
  return '/* pinn. – family fields table and runtime (generated by src/build.js from src/family-fields.js; do not edit) */\n' + text +
    "\n(window.PINN_PARTS = window.PINN_PARTS || []).push('familyfields');\n";
}

function renderServer() {
  return '/* pinn. – server family areas (generated by src/build.js from src/family-fields.js; do not edit) */\n' +
    "'use strict';\n" +
    'const AREAS = ' + JSON.stringify(areasFromFields(), null, 2) + ';\n' +
    'module.exports = { AREAS };\n';
}

function renderDocs() {
  const cell = s => String(s).replace(/\|/g, '\\|').replace(/\n/g, ' ');
  const lines = [
    '# 家庭数据字段说明',
    '',
    '> 本表由 `node src/build.js` 从 `src/family-fields.js` 生成，请勿手改；修改字段表后重新构建。',
    '',
    '字段总数 **' + FIELDS.length + '**，其中服务端区域字段 **' + FIELDS.filter(f => f.area !== null).length + '**、客户端旧数据例外 **' + FIELDS.filter(f => f.area === null).length + '**。',
    '',
    '`defaultFamilyData()`、服务端 `AREAS` 与 `applyFamilyData()` 的归一规则都来自同一份表；新增普通字段只需在表中登记一次。',
    '',
    '| 区域 | 字段 | 默认值 | 归一规则 | 说明 |',
    '| --- | --- | --- | --- | --- |',
  ];
  FIELDS.forEach(f => {
    let def;
    if (f.defaultKind === 'finance') def = '`defaultFinance()`';
    else if (f.defaultKind === 'categoryActive') def = '`CATEGORIES` 全部为 `true`';
    else if (f.defaultKind === 'categories') def = '`[...CATEGORIES]`';
    else def = '`' + JSON.stringify(f.default) + '`';
    const area = f.area === null ? '—（客户端 legacy）' : '`' + f.area + '`';
    lines.push('| ' + area + ' | `' + f.key + '` | ' + cell(def) + ' | ' + cell(RULE_TEXT[f.rule] || f.rule) + ' | ' + cell(f.desc) + ' |');
  });
  lines.push('', '旧版 `wohnform: "wg"` 由 `housing` 规则归一为 `shared_flat`；`finance` 不进入服务端 `AREAS`，由 `fundsOnFamilyData(data)` 处理。', '');
  return lines.join('\n');
}

function areasForCheck() {
  return areasFromFields();
}

module.exports = { FIELDS, AREAS: areasForCheck(), AREA_ORDER, RULES, validate, renderClient, renderServer, renderDocs };
