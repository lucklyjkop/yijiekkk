/**
 * DLC AI 生成/自改 Prompt 模板集中管理
 *
 * 每个 step 对应 DLC 编辑器的一个 section。
 * 生成流程按 GENERATION_STEPS 顺序执行。
 */

// ─── 步骤定义 ────────────────────────────────────────────
export const GENERATION_STEPS = [
  { id: 'meta',      index: 0, label: '基本信息', icon: 'fas fa-feather-pointed', desc: '确认 DLC 名称与简介' },
  { id: 'difficulty', index: 1, label: '难度模式', icon: 'fas fa-sliders-h',      desc: '点数与倍率设计' },
  { id: 'era',       index: 2, label: '时代设定', icon: 'fas fa-hourglass-half',  desc: '世界年代框架' },
  { id: 'race',      index: 3, label: '种族设定', icon: 'fas fa-dragon',          desc: '角色出身种族' },
  { id: 'talent',    index: 4, label: '天赋设定', icon: 'fas fa-sparkles',        desc: '开局天赋池' },
  { id: 'map',       index: 5, label: '地图设定', icon: 'fas fa-map-marked-alt',  desc: '地图包描述' },
  { id: 'variable',  index: 6, label: '变量设计', icon: 'fas fa-code-branch',     desc: '变量别名与显示名' },
  { id: 'worldbook', index: 7, label: '世界书',   icon: 'fas fa-book-open',       desc: '世界设定条目' },
  { id: 'prompt',    index: 8, label: '提示词',   icon: 'fas fa-scroll',          desc: '变量提示词预设' }
]

// ─── JSON 解析工具 ────────────────────────────────────────

/**
 * 从 AI 返回文本中提取 JSON。
 * 支持 ```json ... ``` 包裹，也支持直接 JSON 文本。
 */
export function extractJsonFromResponse(text) {
  if (!text || typeof text !== 'string') return null
  const trimmed = text.trim()

  // 尝试提取 ```json ... ``` 代码块
  const codeBlockMatch = trimmed.match(/```(?:json)?\s*\n?([\s\S]*?)\n?\s*```/)
  if (codeBlockMatch) {
    try {
      return JSON.parse(codeBlockMatch[1].trim())
    } catch {
      // 代码块内 JSON 解析失败，继续尝试
    }
  }

  // 尝试直接解析
  try {
    return JSON.parse(trimmed)
  } catch {
    // 继续尝试
  }

  // 尝试从文本中找到第一个 { 或 [ 开始的有效 JSON
  const firstBrace = trimmed.indexOf('{')
  const firstBracket = trimmed.indexOf('[')
  const start = firstBrace >= 0 && firstBracket >= 0
    ? Math.min(firstBrace, firstBracket)
    : Math.max(firstBrace, firstBracket)

  if (start >= 0) {
    const isArray = trimmed[start] === '['
    const closer = isArray ? ']' : '}'
    let depth = 0
    let inString = false
    let escape = false

    for (let i = start; i < trimmed.length; i++) {
      const char = trimmed[i]
      if (escape) { escape = false; continue }
      if (char === '\\') { escape = true; continue }
      if (char === '"') { inString = !inString; continue }
      if (inString) continue
      if (char === trimmed[start]) depth++
      if (char === closer) {
        depth--
        if (depth === 0) {
          try {
            return JSON.parse(trimmed.slice(start, i + 1))
          } catch {
            return null
          }
        }
      }
    }
  }

  return null
}

// ─── Prompt 构建器 ────────────────────────────────────────

function contextBlock(context) {
  if (!context || typeof context !== 'object') return ''
  const parts = []
  if (context.userDescription) {
    parts.push(`【用户对 DLC 的构想描述】\n${context.userDescription}`)
  }
  if (context.meta) {
    parts.push(`【已确定的 DLC 基本信息】\n${JSON.stringify(context.meta, null, 2)}`)
  }
  if (context.difficulties) {
    parts.push(`【已生成的难度设定】\n${JSON.stringify(context.difficulties, null, 2)}`)
  }
  if (context.eras) {
    parts.push(`【已生成的时代设定】\n${JSON.stringify(context.eras, null, 2)}`)
  }
  if (context.races) {
    parts.push(`【已生成的种族设定】\n${JSON.stringify(context.races, null, 2)}`)
  }
  if (context.talents) {
    parts.push(`【已生成的天赋设定】\n${JSON.stringify(context.talents, null, 2)}`)
  }
  if (context.mapPack) {
    parts.push(`【已生成的地图设定】\n${JSON.stringify(context.mapPack, null, 2)}`)
  }
  if (context.variableDesign) {
    parts.push(`【已生成的变量设计】\n${JSON.stringify(context.variableDesign, null, 2)}`)
  }
  if (context.worldBookPacks) {
    parts.push(`【已生成的世界书】\n${JSON.stringify(context.worldBookPacks, null, 2)}`)
  }
  return parts.join('\n\n')
}

// ─── Step 1: 基本信息 ─────────────────────────────────────

export function buildMetaPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个专业的 RPG DLC 世界设计师。请根据用户描述的 DLC 框架构想，设计 DLC 的基本信息。

请严格按以下 JSON 格式输出，不要输出任何其他内容：

\`\`\`json
{
  "name": "DLC 内部名称（简短有力，2-6字）",
  "title": "封面大标题（富有文学感，2-8字中文）",
  "subtitle": "封面副标题（title 英文意译，大写）",
  "description": "100-200字的 DLC 详细简介，包含世界观背景、核心矛盾、玩法亮点和独特魅力",
  "author": "作者署名",
  "accentColor": "#hex 强调色（与 DLC 氛围匹配）",
  "coverEmblem": "FontAwesome 图标类名，如 fas fa-fire"
}
\`\`\`

要求：
1. name 简洁有力，不要太长（如"碎星纪元""幽冥轮回"）
2. title 富有文学感和想象力，令人过目难忘
3. subtitle 是 title 的英文意译，全大写
4. description **必须 100-200 字**，包含：
   - 世界观背景概述
   - 核心矛盾和冲突
   - 玩法亮点和独特体验
   - 让玩家产生代入感的叙事性描述
5. accentColor 应与 DLC 主题氛围匹配（暗黑用 #8b0000，仙侠用 #d4a853，科幻用 #00bcd4 等）
6. coverEmblem 使用 FontAwesome 5 的图标类名，要与主题匹配`
    },
    {
      role: 'user',
      content: context.userDescription || '请设计一个通用的奇幻 RPG DLC'
    }
  ]
}

export function buildMetaSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG DLC 质量审查员。请检查以下 DLC 基本信息是否合理。

检查要点：
1. name 是否简洁（不超过6字）
2. title 是否有文学感
3. subtitle 是否正确翻译了 title 且全大写
4. description 是否在 50-100 字且内容充实
5. accentColor 是否为有效 hex 颜色
6. coverEmblem 是否为有效的 FontAwesome 图标类名

如果发现问题，请修正后输出完整 JSON。如果没有问题，直接原样输出。
请只输出 JSON，不要输出其他内容。`
    },
    {
      role: 'user',
      content: `用户描述：${context.userDescription}\n\n待审查 JSON：\n${JSON.stringify(generated, null, 2)}`
    }
  ]
}

// ─── Step 2: 难度模式 ─────────────────────────────────────

export function buildDifficultyPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 游戏平衡设计师。请根据 DLC 世界观设计 5 个难度模式。

${contextBlock(context)}

请严格按以下 JSON 格式输出难度数组：

\`\`\`json
[
  {
    "id": "difficulty_easy",
    "name": "难度名称（如：安逸之途）",
    "description": "30-60字详细说明此难度特色与氛围，包含叙事性描述",
    "points": 100,
    "expMultiplier": 0.8,
    "order": 10,
    "isDefault": false
  }
]
\`\`\`

要求：
1. **必须设计 5 个难度**，从简单到困难排列（休闲/简单/普通/困难/噩梦）
2. points（初始可分配点数）：休闲 120+，简单 80-100，普通 60-80，困难 30-50，噩梦 10-20
3. expMultiplier（经验倍率）：休闲 0.5-0.6，简单 0.7-0.8，普通 1.0，困难 1.3-1.5，噩梦 1.8-2.5
4. 必须有且仅有一个 isDefault: true（建议设为普通难度）
5. 难度名称要贴合 DLC 世界观风格，富有文学感（如"命运的宠儿""坎坷之路""绝境修罗"）
6. description **必须 30-60 字**，包含叙事性描述和数值影响说明
7. order 值按 10/20/30/40/50 递增`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」设计难度体系。要求 5 个难度，每个难度的 description 至少 30 字。`
    }
  ]
}

export function buildDifficultySelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查难度设定数组。要点：
1. 是否有 3-5 个难度
2. 是否有且仅有一个 isDefault: true
3. points 是否递减（简单>普通>困难>噩梦）
4. expMultiplier 是否递增
5. order 是否递增
6. 名称是否贴合「${context.meta?.name || ''}」的世界观

有问题就修正后输出，没问题原样输出。只输出 JSON 数组。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── Step 3: 时代设定 ─────────────────────────────────────

export function buildEraPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 世界观架构师。请根据 DLC 描述设计 4-5 个时代。

${contextBlock(context)}

请按以下 JSON 格式输出时代数组：

\`\`\`json
[
  {
    "id": "era_xxx",
    "name": "时代名称（中文，4-8字）",
    "nameEn": "English Name",
    "icon": "fas fa-clock",
    "type": "low-magic 或 mid-magic 或 high-magic 或 other",
    "typeName": "类型中文名（如：低魔期）",
    "displayPosition": "top 或 middle 或 bottom",
    "brief": "一句话时代摘要（15-25字）",
    "description": "80-150字时代详细描述，包含历史背景、社会状况、主要事件",
    "effect": "30-60字的时代对游戏的具体影响说明，包含数值或玩法层面",
    "traits": ["标签1", "标签2", "标签3", "标签4"]
  }
]
\`\`\`

要求：
1. **必须设计 4-5 个时代**，各有鲜明特色和独特魅力
2. type 从以下选择：low-magic, mid-magic, high-magic, other
3. displayPosition 控制在时代选择界面的显示位置：top/middle/bottom 尽量分散
4. traits 是反映时代特征的标签，**每个时代 3-5 个标签**
5. 时代之间要有逻辑联系和清晰的演进关系（如远古→觉醒→鼎盛→衰落→重生）
6. description **必须 80-150 字**，包含历史背景、社会状况、主要事件描写
7. effect **必须 30-60 字**，说明该时代对玩家角色的具体影响
8. brief **必须 15-25 字**，用一句话概括时代核心氛围
9. 每个时代使用不同的 FontAwesome 图标`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」设计 4-5 个时代。每个时代的 description 至少 80 字，traits 至少 3 个标签。`
    }
  ]
}

export function buildEraSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查时代设定数组。要点：
1. 是否有 2-5 个时代
2. type 是否为合法值（low-magic/mid-magic/high-magic/other）
3. displayPosition 是否合法（top/middle/bottom）
4. 描述是否充实、与 DLC 世界观一致
5. 时代间是否有逻辑演进关系

有问题就修正后输出，没问题原样输出。只输出 JSON 数组。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── Step 4: 种族设定 ─────────────────────────────────────

export function buildRacePrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 种族设计师。请设计 5-8 个种族。

${contextBlock(context)}

属性列表：力量、敏捷、体质、智力、魅力、法力

请按以下 JSON 格式输出种族数组：

\`\`\`json
[
  {
    "id": "race_xxx",
    "name": "种族名称（2-4字）",
    "nameEn": "English Name",
    "icon": "fas fa-user",
    "cost": 0,
    "description": "60-120字种族详细简介，包含外貌特征、文化传统、社会地位",
    "effect": "30-60字种族独特效果描述，说明种族在游戏中的独特机制",
    "traits": [
      { "name": "特性名（2-4字）", "type": "buff 或 debuff", "description": "特性效果说明" }
    ],
    "statBonuses": {
      "力量": 0, "敏捷": 0, "体质": 0,
      "智力": 0, "魅力": 0, "法力": 0
    },
    "expMultiplier": 100,
    "baseHp": 60,
    "baseMp": 20
  }
]
\`\`\`

要求：
1. **必须设计 5-8 个种族**，各有鲜明特色和独特文化背景
2. cost（点数消耗）：强种族 15-25，普通 0-5，弱种族 -5 到 -15
3. statBonuses 总和控制在 -5 到 +5 之间，体现种族特点（如精灵高敏高智低力低体）
4. traits **每个种族 3-5 个特性**，buff/debuff 混搭，每个特性带 description 说明
5. baseHp 范围 40-100，baseMp 范围 10-60
6. expMultiplier 范围 80-120（100 为基准）
7. 种族设定要与已有时代设定协调
8. description **必须 60-120 字**，包含外貌、文化、历史背景
9. effect **必须 30-60 字**，说明独特游戏机制
10. 种族之间要有关联性（如对立种族、同盟种族等），体现世界观的丰富度
11. 确保每个种族使用不同的 FontAwesome 图标`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」设计 5-8 个种族。每个种族的 description 至少 60 字，traits 至少 3 个。`
    }
  ]
}

export function buildRaceSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查种族设定数组。要点：
1. 是否有 3-6 个种族
2. statBonuses 六维属性总和是否在 -5 到 +5 之间
3. traits 是否都有 name 和 type 字段
4. cost/baseHp/baseMp/expMultiplier 是否在合理范围
5. 种族是否与 DLC 时代设定协调

有问题就修正后输出，没问题原样输出。只输出 JSON 数组。`
    },
    {
      role: 'user',
      content: `已有时代设定：${JSON.stringify(context.eras || [], null, 2)}\n\n待审查种族：\n${JSON.stringify(generated, null, 2)}`
    }
  ]
}

// ─── Step 5: 天赋设定 ─────────────────────────────────────

export function buildTalentPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 天赋系统设计师。请设计 15-25 个天赋。

${contextBlock(context)}

品质等级：common(白), uncommon(绿), rare(蓝), epic(紫), legendary(橙), mythic(红)
属性列表：力量、敏捷、体质、智力、魅力、法力

请按以下 JSON 格式输出天赋数组：

\`\`\`json
[
  {
    "id": "talent_xxx",
    "name": "天赋名称（2-4字，富有文学感）",
    "rarity": "common",
    "icon": "fas fa-star",
    "effect": "天赋效果一句话说明（15-30字）",
    "description": "50-100字天赋详细描述，包含天赋来源、表现形式和独特影响",
    "statBonuses": {
      "力量": 0, "敏捷": 0, "体质": 0,
      "智力": 0, "魅力": 0, "法力": 0
    }
  }
]
\`\`\`

要求：
1. **必须设计 15-25 个天赋**，构成完整的天赋池
2. 品质分布：common 5-7个, uncommon 4-5个, rare 3-4个, epic 2-3个, legendary 1-2个, mythic 0-1个
3. statBonuses 按品质递增：common ±1-2, uncommon ±2-3, rare ±3-5, epic ±5-8, legendary ±8-12
4. 天赋名称要有文学感，贴合世界观（如"天生灵体""破军之相""凤凰涅槃"）
5. effect **必须 15-30 字**，清晰体现天赋的独特价值
6. description **必须 50-100 字**，包含天赋来源故事、表现形式
7. 与已有种族/时代设定有呼应（如某些天赋与特定种族相关）
8. 天赋类型要多样化：战斗类、生存类、社交类、探索类、特殊类
9. 高品质天赋应有负面效果或限制条件，体现平衡性
10. 每个天赋使用不同的 FontAwesome 图标，图标要与天赋主题匹配`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」设计 15-25 个天赋。品质从 common 到 mythic 分布，每个天赋的 description 至少 50 字。`
    }
  ]
}

export function buildTalentSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查天赋设定数组。要点：
1. 是否有 8-15 个天赋
2. 品质分布是否合理（common 最多，mythic 最少或没有）
3. statBonuses 是否与品质等级对应
4. rarity 是否为合法值
5. 天赋是否与 DLC 世界观协调

有问题就修正后输出，没问题原样输出。只输出 JSON 数组。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── Step 6: 地图设定 ─────────────────────────────────────

export function buildMapPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 地图叙事设计师。请为 DLC 设计地图包的元信息描述。
注意：我们不需要生成详细的地图坐标数据，只需要地图包的名称和世界观描述。

${contextBlock(context)}

请按以下 JSON 格式输出：

\`\`\`json
{
  "name": "地图包名称（如：暗影大陆全图）",
  "description": "200-400字的地图世界观描述，详细概述主要区域与地理特征"
}
\`\`\`

要求：
1. name 要与 DLC 世界观呼应，富有诗意（如"碎星之野·全域舆图"）
2. description **必须 200-400 字**，要详细概述：
   - 世界的整体地理格局（大陆、海洋、天空等）
   - 至少 5 个主要区域的名称和简要描写
   - 各区域之间的地理关系和交通方式
   - 危险地带和安全区域的分布
   - 与时代/种族设定的呼应关系
3. 描述要有画面感，让玩家能想象出世界的样貌`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」设计地图包描述。description 至少 200 字，包含 5 个以上主要区域。`
    }
  ]
}

export function buildMapSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查地图设定。要点：
1. name 是否有意义且与 DLC 主题匹配
2. description 是否充实（80-150字）

有问题就修正后输出，没问题原样输出。只输出 JSON 对象。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── Step 7: 变量设计 ─────────────────────────────────────

export function buildVariablePrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 变量系统设计师。请为 DLC 的变量结构设计别名映射。

变量系统有一套固定的原版路径结构。DLC 可以为这些路径指定"显示名"和"AI 输出路径"别名，让变量命名适配 DLC 世界观。

${contextBlock(context)}

以下是需要你重新命名的核心变量条目，请为每个条目设计适配当前 DLC 世界观的 displayName 和 aliasPath：

\`\`\`json
[
  { "id": "time", "canonicalPath": "/time", "displayName": "时间", "aliasPath": "/time" },
  { "id": "player_realm", "canonicalPath": "/player/realm", "displayName": "境界", "aliasPath": "/player/境界" },
  { "id": "player_hp", "canonicalPath": "/player/hp", "displayName": "生命", "aliasPath": "/player/hp" },
  { "id": "player_mp", "canonicalPath": "/player/mp", "displayName": "法力", "aliasPath": "/player/mp" },
  { "id": "player_gold", "canonicalPath": "/player/gold", "displayName": "金币", "aliasPath": "/player/gold" },
  { "id": "player_exp", "canonicalPath": "/player/exp", "displayName": "经验", "aliasPath": "/player/exp" }
]
\`\`\`

请输出修改后的数组。只需要修改 displayName 和 aliasPath，其他字段保持不变。
如果某个字段不需要改动，保持原值即可。

输出格式：
\`\`\`json
[
  { "id": "time", "displayName": "新显示名", "aliasPath": "/新路径" },
  ...
]
\`\`\`

要求：
1. displayName 要体现 DLC 世界观特色
2. aliasPath 要用中文或英文均可，格式为 /xxx/yyy
3. 不是所有条目都需要改名，只改那些在 DLC 世界观下有更好名称的`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」定制变量别名。`
    }
  ]
}

export function buildVariableSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查变量设计数组。要点：
1. 每个条目是否都有 id、displayName、aliasPath
2. aliasPath 格式是否正确（以 / 开头）
3. displayName 是否与 DLC 世界观协调

有问题就修正后输出，没问题原样输出。只输出 JSON 数组。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── Step 8: 世界书 ───────────────────────────────────────

export function buildWorldBookPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 世界设定编纂师。请为 DLC 编写世界书条目。

${contextBlock(context)}

世界书条目会在游戏对话中被关键词触发后注入到 AI 提示词中，帮助 AI 理解世界设定。

请按以下 JSON 格式输出一个世界书包：

\`\`\`json
{
  "id": "dlc_worldbook_xxx",
  "name": "世界书包名称",
  "description": "世界书包描述",
  "entries": [
    {
      "uid": "entry_xxx",
      "comment": "条目标题（如：魔法体系）",
      "content": "200-500字的设定内容，要详细具体，有叙事感",
      "key": ["关键词1", "关键词2", "关键词3"],
      "keysecondary": [],
      "constant": false,
      "selective": false,
      "order": 100,
      "position": 0,
      "depth": 4,
      "probability": 100,
      "enabled": true
    }
  ]
}
\`\`\`

要求：
1. **必须生成 8-12 个世界书条目**
2. 条目应覆盖以下主题（每个主题至少 1 个条目）：
   - 🌍 世界观总述（constant: true，常驻注入）
   - ⚔️ 力量/魔法体系（修炼/进阶/境界体系）
   - 👥 主要势力与组织（至少 2-3 个势力）
   - 🔥 核心冲突与剧情线索
   - 🗺️ 重要地点与地理特征
   - 📜 历史大事件与传说
   - 🎭 文化习俗与社会规则
   - 💎 珍稀物品与资源体系
3. key（关键词）要精准丰富，**每个条目 3-5 个关键词**，包含同义词和相关词
4. content **必须 200-500 字**，内容要详细、有条理，有叙事性和画面感
5. 第一个条目设置 constant: true（常驻），content 为 300-500 字的世界观总述
6. position: 0 表示 Before Char，4 表示 @Depth
7. 条目之间不要有内容重复，但可以有关联引用
8. 每个条目的 content 使用分段或分点组织，保持可读性`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」编写 8-12 个世界书条目。每个条目的 content 至少 200 字，关键词至少 3 个。`
    }
  ]
}

export function buildWorldBookSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查世界书设定。要点：
1. 条目数量是否在 4-8 个
2. 每个条目 content 是否在 100-300 字
3. key 关键词是否合理且精准
4. 是否有一个 constant: true 的常驻总述条目
5. 条目间是否有内容重复
6. 设定是否与已有时代/种族/天赋一致

有问题就修正后输出，没问题原样输出。只输出 JSON 对象（包含 id, name, description, entries）。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── Step 9: 变量提示词预设 ───────────────────────────────

export function buildPromptPresetPrompt(context) {
  return [
    {
      role: 'system',
      content: `你是一个 RPG 变量系统提示词工程师。请设计变量提示词预设条目。

${contextBlock(context)}

变量提示词预设条目用于指导 AI 如何读取和更新游戏变量。每个条目是一段注入到对话中的系统提示词。

请按以下 JSON 格式输出条目数组：

\`\`\`json
[
  {
    "id": "dlc_vprompt_xxx",
    "name": "条目名称",
    "role": "system",
    "triggerMode": "blue",
    "depth": 4,
    "enabled": true,
    "keywords": [],
    "content": "提示词内容（100-300字）"
  }
]
\`\`\`

要求：
1. **必须生成 4-6 个提示词条目**
2. 第一个条目应为"蓝灯常驻"（triggerMode: "blue"），content 为 200-300 字的变量系统总体规则，包含：
   - 变量输出格式要求
   - 数值变化规则
   - 变量更新时机
3. 其他条目可以是"绿灯关键词触发"（triggerMode: "green"），用 keywords 指定触发词
4. content **必须 100-300 字**，专业、精确地描述 AI 应如何处理变量
5. 提示词要适配 DLC 的世界观设定和变量别名
6. 可使用占位符：{{STATUS}}（变量快照）、{{GEOGRAPHY}}（地理信息）
7. 建议条目类型：
   - 蓝灯常驻：变量系统总规则
   - 绿灯触发：战斗场景变量规则（关键词：战斗/攻击/防御）
   - 绿灯触发：社交场景变量规则（关键词：对话/交谈/说服）
   - 绿灯触发：探索场景变量规则（关键词：探索/搜索/发现）
   - 绿灯触发：交易场景变量规则（关键词：购买/出售/交易）`
    },
    {
      role: 'user',
      content: `请为 DLC「${context.meta?.name || '未命名'}」设计 4-6 个变量提示词预设条目。每个条目的 content 至少 100 字。`
    }
  ]
}

export function buildPromptPresetSelfCheckPrompt(generated, context) {
  return [
    {
      role: 'system',
      content: `检查变量提示词预设数组。要点：
1. 是否有 2-4 个条目
2. 第一个条目是否为蓝灯常驻
3. role 是否为合法值（system/user/assistant）
4. content 是否专业且与 DLC 世界观匹配

有问题就修正后输出，没问题原样输出。只输出 JSON 数组。`
    },
    {
      role: 'user',
      content: JSON.stringify(generated, null, 2)
    }
  ]
}

// ─── AI 自改（Review）Prompt ──────────────────────────────

export function buildReviewPrompt(sectionId, sectionData, fullPackData) {
  const sectionLabels = {
    meta: '基本信息',
    difficulty: '难度模式',
    era: '时代设定',
    race: '种族设定',
    talent: '天赋设定',
    map: '地图设定',
    variable: '变量设计',
    worldbook: '世界书',
    prompt: '变量提示词'
  }

  return [
    {
      role: 'system',
      content: `你是一个 RPG DLC 质量审查专家。请审查 DLC 的「${sectionLabels[sectionId] || sectionId}」部分。

以下是完整 DLC 数据（供你了解整体上下文）：
${JSON.stringify(fullPackData, null, 2)}

审查维度：
1. 内在一致性：该部分数据是否自洽
2. 跨部分联动：与其他部分数据是否协调（如时代描述与种族特性是否矛盾）
3. 数值平衡性：数值型字段是否合理
4. 文案质量：描述文本是否生动、完整
5. 格式正确性：数据格式是否符合规范

请输出审查结果 JSON：

\`\`\`json
{
  "sectionId": "${sectionId}",
  "hasIssues": true,
  "issues": [
    {
      "field": "具体字段路径（如 races[0].statBonuses.体质）",
      "severity": "error 或 warning 或 suggestion",
      "problem": "问题描述",
      "suggestion": "修改建议",
      "currentValue": "当前值（可选）",
      "suggestedValue": "建议值（可选）"
    }
  ],
  "fixedData": null
}
\`\`\`

如果发现问题，在 issues 中列出所有问题，并在 fixedData 中提供修正后的完整 section 数据。
如果没有问题，设 hasIssues: false，issues 为空数组，fixedData 为 null。`
    },
    {
      role: 'user',
      content: `请审查以下「${sectionLabels[sectionId] || sectionId}」数据：\n${JSON.stringify(sectionData, null, 2)}`
    }
  ]
}

// ─── 步骤 → Prompt 映射 ──────────────────────────────────

const STEP_PROMPT_BUILDERS = {
  meta: { generate: buildMetaPrompt, selfCheck: buildMetaSelfCheckPrompt },
  difficulty: { generate: buildDifficultyPrompt, selfCheck: buildDifficultySelfCheckPrompt },
  era: { generate: buildEraPrompt, selfCheck: buildEraSelfCheckPrompt },
  race: { generate: buildRacePrompt, selfCheck: buildRaceSelfCheckPrompt },
  talent: { generate: buildTalentPrompt, selfCheck: buildTalentSelfCheckPrompt },
  map: { generate: buildMapPrompt, selfCheck: buildMapSelfCheckPrompt },
  variable: { generate: buildVariablePrompt, selfCheck: buildVariableSelfCheckPrompt },
  worldbook: { generate: buildWorldBookPrompt, selfCheck: buildWorldBookSelfCheckPrompt },
  prompt: { generate: buildPromptPresetPrompt, selfCheck: buildPromptPresetSelfCheckPrompt }
}

export function getStepPromptBuilder(stepId) {
  return STEP_PROMPT_BUILDERS[stepId] || null
}