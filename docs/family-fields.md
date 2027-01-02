# 家庭数据字段说明

> 本表由 `node src/build.js` 从 `src/family-fields.js` 生成，请勿手改；修改字段表后重新构建。

字段总数 **62**，其中服务端区域字段 **61**、客户端旧数据例外 **1**。

`defaultFamilyData()`、服务端 `AREAS` 与 `applyFamilyData()` 的归一规则都来自同一份表；新增普通字段只需在表中登记一次。

| 区域 | 字段 | 默认值 | 归一规则 | 说明 |
| --- | --- | --- | --- | --- |
| `members` | `members` | `[]` | 数组；去掉示例成员（未被档案引用时） | 家庭成员档案 |
| `meal_plan` | `mealPlan` | `[]` | 保持原值的数组（缺省为空数组） | 每周餐单 |
| `recipes` | `recipes` | `[]` | 保持原值；补 categories[]（旧 category 迁移）并删除旧字段 | 家庭食谱 |
| `recipes` | `recipeFavorites` | `[]` | 数组过滤：id 为非空字符串 | 食谱收藏 |
| `recipes` | `recipeTrash` | `[]` | 数组过滤：id 且 recipe 为对象 | 已删除食谱（保留 7 天） |
| `recipes` | `recipeRatings` | `{}` | 仅普通对象（非数组），否则 {} | 成员对食谱的评分 |
| `recipes` | `recipeNotes` | `{}` | 仅普通对象（非数组），否则 {} | 食谱备注 |
| `recipes` | `recipeCollections` | `[]` | 数组过滤：id 且 ids 为数组 | 食谱合集 |
| `recipes` | `recipeMeta` | `{}` | 仅普通对象（非数组），否则 {} | 食谱饮食标签与烹饪历史 |
| `shopping` | `shoppingItems` | `[]` | 数组；分类 ID 经词汇表迁移 | 自购物品（非食谱食材） |
| `shopping` | `shoppingHistory` | `[]` | 数组；分类 ID 经词汇表迁移 | 购物历史与建议 |
| `shopping` | `shoppingLists` | `[]` | 数组过滤：id 且排除内置餐单；catOrder 经词汇表迁移并去重 | 自建购物清单 |
| `shopping` | `shoppingTransferred` | `[]` | 数组过滤：对象且有 id | 食材已转入购物清单的餐单 |
| `shopping` | `shoppingPlans` | `[]` | 数组过滤：id 且 listIds 为数组 | 任务关联的购物计划 |
| `shopping` | `shoppingListOrder` | `[]` | 数组过滤：非空字符串 | 购物清单排序 |
| `shopping` | `shoppingMealTarget` | `{"listId":"","mode":"mirror"}` | normalizeShoppingMealTarget：listId 字符串，mode 三选一，默认 mirror | 餐单食材目标清单 |
| `shopping` | `shoppingIngredientRules` | `[]` | normalizeShoppingIngredientRules：按规则清洗关键词、预设和字段 | 食材特殊清单规则 |
| `shopping` | `shoppingCategoryOrder` | `[]` | 非空字符串数组；分类 ID 经词汇表迁移并去重 | 购物分类排序 |
| `shopping` | `shoppingReceiptRules` | `[]` | 数组过滤：k 为字符串 | 小票学习规则 |
| `shopping` | `shoppingReceipts` | `[]` | 数组过滤：id 且 items 为数组 | 近 48 小时小票 |
| `shopping` | `shoppingPrices` | `[]` | 数组过滤：k 且 Number(p)>0 | 小票学习价格 |
| `pantry` | `pantryItems` | `[]` | 数组过滤：id、name；分类 ID 经词汇表迁移 | 储藏物品 |
| `pantry` | `pantryCategories` | `[]` | normalizePantryCategories：迁移、补默认分类并按顺序排列 | 储藏分类（空为默认） |
| `pantry` | `pantryLocations` | `[]` | 非空数组过滤 id；否则复制默认位置 | 储藏位置（空为默认） |
| `pantry` | `pantrySettings` | `{}` | normalizePantrySettings：mhdDays 仅限 1/2/3/5/7/14，否则 3 | 储藏设置（mhdDays） |
| `pinboard` | `pinboard` | `[]` | 数组过滤：id 为非空字符串；可选 board.normalize 钩子 | 留言板便签 |
| `lists` | `familyLists` | `[]` | normalizeFamilyLists：过滤类型、补 items[] | 打包、礼物、愿望等家庭清单 |
| `lists` | `listTemplates` | `[]` | normalizeListTemplates：过滤 id/type/sections[] | 自建清单模板 |
| `settings` | `documentCategories` | `[]` | 数组过滤：id 与 label | 文件分类 |
| `emergency` | `emergencyPasses` | `{}` | 对象（非数组），否则 {} | 成员紧急通行信息 |
| `school` | `schoolProfiles` | `[]` | 数组过滤：id 为非空字符串 | 学校与托育档案 |
| `school` | `schoolHomework` | `[]` | 数组过滤：id 为非空字符串 | 家庭作业 |
| `school` | `schoolLetters` | `[]` | schoolProfiles 规则 + memberIds 为数组 | 家长信与截止日期 |
| `school` | `schoolClosures` | `[]` | schoolProfiles 规则 + memberIds 为数组 | 学校关闭日 |
| `pets` | `pets` | `[]` | schoolProfiles 规则 + name 为非空字符串 | 宠物档案 |
| `pets` | `petLog` | `[]` | schoolProfiles 规则 + pet 与 day | 遛养、喂食与用药记录 |
| `loans` | `loans` | `[]` | schoolProfiles 规则 + thing | 借出与借入记录 |
| `polls` | `eventPolls` | `[]` | schoolProfiles 规则 + options 为数组 | 日期投票 |
| `tasks` | `tasks` | `[]` | 保持原值的数组（缺省为空数组） | 家庭任务 |
| `settings` | `lastName` | `""` | 非空且不是旧示例 Mustermann，否则空字符串 | 家庭姓氏 |
| `settings` | `housing` | `"family"` | shared_flat / 旧 wg 归一为 shared_flat，其余 family；同步 householdType | 居住类型（family/shared_flat） |
| `settings` | `darkMode` | `false` | 布尔化（表格默认 false） | 深色模式默认值（由设计模块应用） |
| `settings` | `themeColors` | `{"paper":"#FFFBFB","pine":"#00374A","mustard":"#A67B01"}` | 浅合并默认对象与传入对象 | 家庭主题色 |
| `settings` | `categoryActive` | `CATEGORIES` 全部为 `true` | 默认所有 CATEGORIES 为 true，再浅合并传入对象 | 启用的食谱分类 |
| `recipes` | `recipeCategories` | `[...CATEGORIES]` | 非空传入数组优先，否则复制 CATEGORIES | 食谱分类（初始为 CATEGORIES） |
| `calendar` | `appleCalendar` | `{"selectedCalendars":[],"calendarColors":{},"taskCalendarName":"","showTaskCalendarAsEvents":false}` | 浅合并默认对象；始终删除 email 与 appPassword | Apple 日历选择与颜色（不含凭据） |
| `settings` | `weatherLocation` | `{"lat":null,"lon":null,"label":""}` | 浅合并默认对象与传入对象 | 天气位置 |
| `household` | `rooms` | `[]` | 保持原值的数组（缺省为空数组） | 房间 |
| `household` | `roomSchedules` | `[]` | 保持原值的数组（缺省为空数组） | 房间清洁/维护排程 |
| `household` | `trashBins` | `[]` | 保持原值的数组（缺省为空数组） | 垃圾桶与清运日 |
| `household` | `smartDevices` | `[]` | normalizeSmartDevices：清洗设备、动作与类型字段 | 智能家居设备与动作 |
| `home` | `houseMaintenance` | `[]` | 数组过滤：id 为非空字符串 | 家居维护计划 |
| `household` | `cleaningCategories` | `[]` | 数组过滤 id；去掉未被排程使用的旧默认分类 | 清洁分类 |
| `settings` | `kitchenTools` | `[{"id":"ofen","label":"Oven","active":true},{"id":"mixer","label":"Mixer","active":true},{"id":"kuechenmaschine","label":"Food processor","active":true},{"id":"thermomix","label":"Thermomix","active":true},{"id":"airfryer","label":"Air fryer","active":true},{"id":"grill","label":"Grill","active":true}]` | 非空传入数组优先，否则复制默认厨房工具 | 厨房工具 |
| `settings` | `guestHiddenViews` | `[]` | 数组过滤：仅 GUEST_SELECTABLE_VIEWS 中存在的 id | 对访客额外隐藏的视图 |
| `settings` | `dashboardCounts` | `true` | 不是 false 即为 true | 档案选择页显示任务与未读数量 |
| —（客户端 legacy） | `finance` | `defaultFinance()` | legacy 例外：由 fundsOnFamilyData(data) 处理，不进服务端区域 | 旧家庭记录中的财务块（由资金模块处理） |
| `tasks` | `doneTaskCleanupDays` | `2` | 仅 2/1/0，否则 2 | 已完成任务保留天数 |
| `settings` | `defaultViewModeDesktop` | `"timeline"` | 字符串原值，否则 timeline | 桌面默认日历视图 |
| `settings` | `defaultViewScopeDesktop` | `"both"` | 字符串原值，否则 both | 桌面默认日历范围 |
| `settings` | `defaultViewModeMobile` | `"timeline"` | 字符串原值，否则 timeline | 手机默认日历视图 |
| `settings` | `defaultViewScopeMobile` | `"both"` | 字符串原值，否则 both | 手机默认日历范围 |

旧版 `wohnform: "wg"` 由 `housing` 规则归一为 `shared_flat`；`finance` 不进入服务端 `AREAS`，由 `fundsOnFamilyData(data)` 处理。
