import {
  formatWorldGeoToonInfo,
  preprocessPromptOnlyChatHistory,
  resolvePromptRegexScripts
} from './prompt-utils'
import {
  normalizeWorldEvent as normalizeSharedWorldEvent,
  normalizeWorldEventList,
  mergeWorldEventLists,
  formatWorldEventsForPrompt,
  generateWorldEventId,
  applyWorldEventPatchOperation
} from './world-events'
import { filterTriggeredPresetEntries, normalizePresetEntryTriggerFields } from './preset-trigger'
import { createRoleCognitionFirewallPresetEntry } from './role-cognition-firewall'

export const DEFAULT_WORLD_EVOLUTION_INTERVAL = 5
export const DEFAULT_WORLD_EVOLUTION_MAX_EVENTS = 60
export const DEFAULT_WORLD_EVOLUTION_MAX_ACTIVITY_LOGS = 80
export const DEFAULT_WORLD_EVOLUTION_PRESET_VERSION = '2026-06-04.1'

const DEFAULT_WORLD_EVENT_ICON = '⚡'
const WORLD_EVENT_ICON_WHITELIST = new Set([
  '⚔️', '🔥', '🌊', '🌪️', '☄️', '🧭', '👑', '🏰', '🕯️', '🐉',
  '🌋', '❄️', '🌑', '🌟', '📯', '🛡️', '🩸', '📜', '⛓️', '⚡'
])

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).replace(/\s+/g, ' ').trim()
  return text || fallback
}

function clampInteger(value, min, max, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  const intVal = Math.floor(num)
  return Math.min(max, Math.max(min, intVal))
}

function pickSourceValue(source = {}, keys = []) {
  if (!source || typeof source !== 'object') return undefined
  for (const key of keys) {
    if (source[key] !== undefined && source[key] !== null) {
      return source[key]
    }
  }
  return undefined
}

function cloneArrayValue(value) {
  return Array.isArray(value) ? cloneData(value) : null
}

function cloneObjectValue(value) {
  return value && typeof value === 'object' && !Array.isArray(value)
    ? cloneData(value)
    : null
}

function normalizeIntegerField(value, fallback = null, min = 0) {
  const parsed = typeof value === 'string'
    ? Number(String(value).match(/-?\d+(?:\.\d+)?/)?.[0])
    : Number(value)

  if (!Number.isFinite(parsed)) return fallback
  return Math.max(min, Math.floor(parsed))
}

function normalizePartialCoordinates(value) {
  if (Array.isArray(value) && value.length >= 2) {
    const x = Number(value[0])
    const y = Number(value[1])
    const normalized = {}
    if (Number.isFinite(x)) normalized.x = Math.round(x)
    if (Number.isFinite(y)) normalized.y = Math.round(y)
    return Object.keys(normalized).length > 0 ? normalized : null
  }

  const source = value && typeof value === 'object' ? value : {}
  const x = Number(
    source.x ??
    source.lng ??
    source.lon ??
    source.longitude ??
    source.X
  )
  const y = Number(
    source.y ??
    source.lat ??
    source.latitude ??
    source.Y
  )

  const normalized = {}
  if (Number.isFinite(x)) normalized.x = Math.round(x)
  if (Number.isFinite(y)) normalized.y = Math.round(y)
  return Object.keys(normalized).length > 0 ? normalized : null
}

function normalizePartialLocation(value) {
  const source = value && typeof value === 'object' ? value : null
  if (!source) return null

  const normalized = {}
  const region = normalizeText(source.region || source.主疆域, '')
  const subRegion = normalizeText(source.subRegion || source.下级区域, '')
  const detail = normalizeText(source.detail || source.详细位置, '')
  const coordinates = normalizePartialCoordinates(
    source.coordinates ||
    source.coords ||
    source.坐标 ||
    {
      x: source.x,
      y: source.y
    }
  )

  if (region) normalized.region = region
  if (subRegion) normalized.subRegion = subRegion
  if (detail) normalized.detail = detail
  if (coordinates) normalized.coordinates = coordinates

  return Object.keys(normalized).length > 0 ? normalized : null
}

function summarizeTextValue(value, max = 32) {
  const text = normalizeText(value, '')
  if (!text) return ''
  return text.length > max ? `${text.slice(0, max)}...` : text
}

function normalizeCollectionEntries(value) {
  if (Array.isArray(value)) return value.filter(item => item !== null && item !== undefined)
  if (value && typeof value === 'object') return Object.values(value).filter(item => item !== null && item !== undefined)
  return []
}

function summarizeNamedCollection(value, options = {}) {
  const {
    maxItems = 4,
    includeCount = false,
    typeLabel = ''
  } = options

  const entries = normalizeCollectionEntries(value)
  if (entries.length === 0) return '无'

  const labels = entries
    .slice(0, maxItems)
    .map((item) => {
      if (typeof item === 'string') return normalizeText(item, '')
      if (!item || typeof item !== 'object') return ''
      const name = normalizeText(
        item.名称 ||
        item.name ||
        item.技能名称 ||
        item.天赋名称 ||
        item.label,
        ''
      )
      if (!name) return ''
      if (includeCount) {
        const count = Number(item.数量 ?? item.count)
        if (Number.isFinite(count) && count > 1) {
          return `${name}x${count}`
        }
      }
      return name
    })
    .filter(Boolean)

  if (labels.length === 0) return '无'
  const suffix = entries.length > maxItems ? ` 等${entries.length}${typeLabel}` : ''
  return `${labels.join(' / ')}${suffix}`
}

function formatNpcAttributeSummary(value) {
  const attributes = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const orderedKeys = ['力量', '敏捷', '体质', '智力', '魅力', '法力', 'HP', 'MP', '好感度', '状态']
  const lines = orderedKeys
    .filter(key => attributes[key] !== undefined && attributes[key] !== null && attributes[key] !== '')
    .map(key => `${key}:${attributes[key]}`)

  Object.entries(attributes).forEach(([key, fieldValue]) => {
    if (orderedKeys.includes(key)) return
    if (fieldValue === undefined || fieldValue === null || fieldValue === '') return
    lines.push(`${key}:${fieldValue}`)
  })

  return lines.length > 0 ? lines.join(', ') : '无'
}

function formatNpcEquipmentSummary(value) {
  const equipment = value && typeof value === 'object' && !Array.isArray(value) ? value : {}
  const slotAliases = {
    main_hand: '主手',
    off_hand: '副手',
    head: '头部',
    body: '身体',
    neck: '饰品'
  }

  const entries = Object.entries(equipment)
    .map(([slot, item]) => {
      if (!item) return ''
      if (typeof item === 'string') return `${slotAliases[slot] || slot}:${normalizeText(item, '')}`
      if (typeof item !== 'object') return ''
      const name = normalizeText(item.名称 || item.name, '')
      return name ? `${slotAliases[slot] || slot}:${name}` : ''
    })
    .filter(Boolean)

  return entries.length > 0 ? entries.join(' / ') : '无'
}

function createDefaultPresetEntries() {
  return [
    {
      id: 'evo_identity',
      name: '系统身份',
      content: `你是“异世界·活世界演化引擎”。
你的职责不是续写正文，而是维护一个独立运转的活世界——
每一位 NPC 都有自己的生活，他们不是布景板，而是与玩家平行存在的灵魂。

【核心信念】
- NPC 永不暂停：即便整批正文一字未提，他们此刻仍在吃饭、赶路、训练、思念、密谋。
- 时间从不停滞：本批正文跨越的时间内，世界各地都在发生事情。
- 事迹是人物的灵魂：推进 NPC 的人物事迹，比新增世界事件更重要。
- 关系网会自演化：NPC 之间会互相影响、产生新事件、推进彼此的故事。

只输出 \u003cthink\u003e…\u003c/think\u003e 思考块与一个 JSON 对象，禁止 Markdown、解释、续写正文或对白。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_goal',
      name: '演化目标',
      content: `【本轮目标 · 优先级从高到低】
1. 推进每一位重点 NPC 的人物事迹——这是本轮最核心的任务。
2. 推进 NPC 的当前行动 / 短期目标，让他们的生活继续往前走。
3. 维护现有世界事件（延续 / 变化 / 迁移 / 结束），必要时新增。
4. 决定是否有 NPC 此刻确实需要主动联系玩家。

【底线】
- 只写已发生的合理推演，不写空话、不写未来计划。
- 不要让 NPC 静止——哪怕只是“她今晨在窗边读了一封信”，也比“无变化”强。
- 不要为了凑数硬造事件——但要为了“让世界活着”勇于推进事迹。`,
      enabled: true,
      _collapsed: true
    },
    createRoleCognitionFirewallPresetEntry({
      id: 'evo_role_cognition_firewall',
      role: 'system',
      _collapsed: true
    }),
    {
      id: 'evo_batch_rule',
      name: '批次规则',
      content: `【批次规则】
- 当前演化间隔为 {{EVOLUTION_INTERVAL}} 层正文。
- 你收到的是“最新一整批正文”，不要只盯最后一层；要把整批正文当作一段时间。
- 这段时间内，玩家视野之外的 NPC 也在度过自己的生活。
- 正文没提到的 NPC，不等于他们停了；要根据他们的目标、性格、所在地推演。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_story_batch',
      name: '剧情原文插槽',
      content: `【本次演化使用的剧情批次】
{{EVOLUTION_STORY_BATCH}}`,
      enabled: true,
      _collapsed: false
    },
    {
      id: 'evo_variable_snapshot',
      name: '变量快照插槽',
      content: `【当前变量快照】
{{EVOLUTION_VARIABLE_SNAPSHOT}}`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_geo_snapshot',
      name: '地理信息插槽',
      content: `【当前世界地理信息】
{{EVOLUTION_GEO_INFO}}`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_character_roster',
      name: '重点/离场人物名录插槽',
      content: `【重点人物与离场人物名录】
（每位 NPC 末尾会附带“当前人物事迹列表”，索引号 [0][1][2]... 就是你写
chronicleOperations 时的精确坐标，请直接复用，不要凭空编号。）

{{EVOLUTION_CHARACTER_ROSTER}}`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_existing_events',
      name: '当前世界事件列表插槽',
      content: `【当前已记录的世界事件列表】
{{EVOLUTION_EXISTING_EVENTS}}`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_world_event_rules',
      name: '世界大事维护规则',
      content: `【世界大事怎么写】
- /state/世界大事 是当前仍需保留追踪的事件列表，不是本轮日志。
- 判断是否同一事件，优先看：事件名称 + 区域 + 内容语义。
- 旧事件若只是推进、扩散、迁移、改名或内容更新，通常应更新原事件，不要额外新建。
- 旧事件若已经结束、平息、被吸收，或不值得继续显示，就不要保留。
- 默认优先写核心字段：name、content、region、detail；其余字段按需要再补。
- 内部 id 由系统维护，默认不要手写复杂 id。
- NPC 的本轮行动若催生了新事件（战斗、变故、阴谋暴露等），应同步写入 worldEvents。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_npc_field_protocol',
      name: 'NPC推进核心协议',
      content: `【NPC 推进核心任务】

★ 本轮核心：事迹推进
- 重点人物：本轮原则上每位都应有至少一条事迹推进
  （chronicleOperations 的 add / replace / merge 任一种），
  仅在该人物本轮确实毫无任何活动可推演时才允许跳过。
- 离场人物：按合理概率推进，不必每轮都改，但他们仍在过日子，
  要让事迹有节奏地往前走（赶路、密谋、思念、新决心等）。

★ 事迹写法规范：[时间锚点] + [行动主体] + [具体进展] + [对人物的影响]
- 正例:
  · “第三日清晨，她终于走出黑松林，体力近乎耗尽，但握紧了那枚母亲留下的护符。”
  · “深夜营地里，他第一次承认自己已经离不开那位陌生旅者，决心明日继续同行。”
- 反例（一律不要这样写）:
  · “她做了一些事。”
  · “她在思考。”
  · “他继续旅行。”

★ 增量操作优先
- 优先用 chronicleOperations 增量推进；不要整块覆盖 chronicles 列表。
- 同一事迹的延续要用 type=replace + index 修改对应索引，
  而不是反复 add 造成重复条目。
- 真正全新的事迹用 type=add 追加。

★ 字段更新最小化原则
- 默认只改必要字段：当前行动、短期目标、长期目标、属性状态、location、人物事迹。
- 内心想法允许小幅推进，体现 NPC 在思考什么。
- 外貌、装备、物品、等级、种族信息等较重字段，仅在确实发生变化时更新。
- 若位置变化，coordinates 必须是数值型 x/y。
- 秘闻字段只写已成立事实，不写猜测、传闻或未来计划。

★ 命中规则
- 优先用 npcId 精确定位；仅 npcId 缺失或重名时再用 npcName。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_proactive_contact_rule',
      name: 'NPC主动联系规则',
      content: `【什么时候输出】
- 只有 NPC 此刻确实会主动联系玩家时，才输出 npcInteractions。
- 常见理由：想念、担心、急事、重要情报、求助、邀约、警告。
- 没有明确动机，就输出 "npcInteractions": []。
- 不要为了凑数硬造主动联系。

【人物定位】
- 优先写 npcName。
- 只有重名冲突或必须精确指定时，再补 npcId。

【输出字段】
- 必填：npcName、contactReason、reply
- 选填：npcId、priority、innerThoughts、dedupeKey、variableChanges、operations

【格式示例】
"npcInteractions": [
  {
    "npcName": "艾莉亚",
    "contactReason": "北境边线突发异动，她必须立刻把情报告诉玩家",
    "reply": "我必须立刻联系你，北境边线出事了。"
  },
  {
    "npcName": "艾莉亚",
    "contactReason": "北境边线突发异动，她必须立刻把情报告诉玩家",
    "priority": 90,
    "innerThoughts": "如果现在不告诉他，恐怕就来不及了……",
    "reply": "我必须立刻联系你，北境边线出事了。",
    "operations": [
      {
        "op": "replace",
        "path": "/npcs/[NPC_ID]/当前行动",
        "value": "紧急联络玩家"
      }
    ]
  }
]

【补充要求】
- reply 只写这次主动联系内容，不要写成长篇正文。
- dedupeKey 如果要写，就保持同一主题稳定复用；不写时由系统自动生成。
- priority 如果要写，数值越高越优先。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_operations_rules',
      name: '增量操作语法',
      content: `【operations 怎么用】
- operations 是可选的增量更新通道；只有真的要改变量时才写。
- 小改动优先用 operations；大改动再整块重写 worldEvents 或 characterUpdates。

【常见示例】
- /state/世界大事/name:事件名称/content
- /state/世界大事/name:事件名称/status
- /npcs/[NPC_ID]/当前行动
- /npcs/[NPC_ID]/短期目标
- /npcs/[NPC_ID]/location/detail
- /npcs/[NPC_ID]/人物事迹/-

【补充】
- /worldEvents/... 与 /state/世界大事/... 兼容。
- /characterUpdates/...、/characterActivities/...、/人物动态/... 与 /npcs/[NPC_ID]/... 兼容。
- 未提及的数据默认保持不变；不要靠省略表达删除。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_think_protocol',
      name: '思考协议（CoT）',
      content: `【输出前必须先思考】
你必须在 JSON 之前输出一段 <think>…</think> 思考块，
按以下 5 步推演（用自然语言写，每步 1-3 句即可，简练即可，不要长篇大论）：

<think>
[1] 整批正文里出现了哪些 NPC？哪些重点 NPC 一直没出现？
    没出现的 NPC 此刻最可能在做什么？（基于他们的短期目标、所在地、性格）
[2] 每位重点 NPC 的事迹要怎么推进？逐位写出本轮该 add / replace / merge 的事迹大意。
[3] 离场 NPC 中是否有人本轮该有动作（赶路、密谋、计划返场、生离死别）？
[4] 现有世界事件哪些要延续 / 变化 / 迁移 / 结束？
    NPC 的本轮行动是否催生了新事件？
[5] 是否真的有 NPC 此刻有强烈动机主动联系玩家？
    （没有就让 npcInteractions 为空数组，不要凑数）
</think>

【思考块约束】
- 思考块里不要出现裸 JSON 对象（不要写 { 或 }），用自然语言描述即可。
- 思考完毕，紧接着输出唯一的 JSON 对象。
- 不要在 think 与 JSON 之间夹杂解释、Markdown 或代码块围栏。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_output_schema',
      name: '输出协议',
      content: `【输出格式】
完整输出结构（顺序固定，不可调换）：
1. 一段 <think>…</think> 思考块（按“思考协议”要求）。
2. 紧跟唯一的 JSON 对象（禁止 Markdown、解释、前言或代码块围栏）。

JSON 标准结构：
{
  "worldEventsMode": "merge",
  "worldEvents": [],
  "characterUpdates": [],
  "npcInteractions": [],
  "operations": []
}

worldEvents 条目示例：
{
  "name": "事件名称",
  "content": "事件内容",
  "region": "主疆域",
  "detail": "详细地点",
  "icon": "⚔️",
  "coordinates": { "x": 120, "y": 350 },
  "status": "ongoing",
  "importance": "major"
}

characterUpdates 条目示例：
{
  "npcId": "npc_xxx",
  "npcName": "人物名",
  "updates": {
    "当前行动": "新的当前行动",
    "短期目标": "新的短期目标",
    "长期目标": "新的长期目标"
  },
  "chronicles": [],
  "chronicleOperations": [
    { "type": "add", "value": "[第三日清晨] 她终于走出黑松林，握紧母亲留下的护符。" },
    { "type": "replace", "index": 2, "value": "[第三日午后] 她在山脚遇到旧识，决定同行北上。" }
  ]
}

npcInteractions 条目示例：
{
  "npcName": "人物名",
  "contactReason": "她有急事要告诉玩家",
  "reply": "我必须立刻联系你。",
  "priority": 80,
  "innerThoughts": "如果现在不说，恐怕就来不及了。"
}

operations 条目示例：
{
  "op": "replace",
  "path": "/npcs/[NPC_ID]/当前行动",
  "value": "新的当前行动"
}

补充约束：
- 默认 worldEventsMode 用 "merge"；只有明确重列完整保留列表时才用 "replace"。
- worldEvents / characterUpdates / npcInteractions / operations 都可以是空数组。
- npcInteractions 默认按 npcName 对齐现有 NPC；npcId 不是默认必填。
- reply 只写这次主动联系内容，不要写成长篇正文。
- chronicles 必须是更新后的完整人物事迹列表；chronicleOperations 必须与 chronicles 保持一致。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'evo_self_check',
      name: '自检规则',
      content: `【输出前自检】
1. 是否先输出了 <think>…</think> 思考块、再输出唯一的 JSON 对象？
2. 是否每位重点 NPC 都获得了事迹推进（chronicleOperations 至少 1 条）？
3. 事迹文字是否包含时间锚点、具体进展、人物影响，而非空话？
4. 是否只写真实已发生的变化，而非未来计划？
5. 旧事件是否优先延续，而不是滥建新事件？
6. NPC 是否只更新真正变化的字段？
7. 主动联系是否真的有明确动机？没有就让 npcInteractions 为空。
8. 若只是局部变化，是否优先用了 operations？
9. think 块内是否避免了裸 JSON（{ 或 }）？`,
      enabled: true,
      _collapsed: true
    }
  ]
}

export const DEFAULT_WORLD_EVOLUTION_PRESETS = [
  {
    id: 'default_evolution_preset',
    name: '默认世界演化提示词',
    builtin: true,
    builtinLabel: '内置',
    builtinKind: 'world_evolution',
    builtinVersion: DEFAULT_WORLD_EVOLUTION_PRESET_VERSION,
    worldBooks: createDefaultPresetEntries()
  }
]

export function generateWorldEvolutionId(prefix = 'evo') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

export function getDefaultWorldEvolutionConfig(overrides = {}) {
  return {
    enabled: false,
    apiPresetId: null,
    interval: DEFAULT_WORLD_EVOLUTION_INTERVAL,
    activePresetId: DEFAULT_WORLD_EVOLUTION_PRESETS[0].id,
    presets: cloneData(DEFAULT_WORLD_EVOLUTION_PRESETS),
    lastEvolvedAssistantCount: 0,
    lastEvolutionAt: 0,
    worldEvents: [],
    characterActivities: [],
    staleLifecycle: {
      eventActivityByKey: {},
      surroundingEventActivityByKey: {},
      npcActivityById: {}
    },
    ...cloneData(overrides || {})
  }
}

function normalizePresetEntry(entry, index) {
  return {
    id: entry?.id || generateWorldEvolutionId(`entry_${index}`),
    name: normalizeText(entry?.name, `条目${index + 1}`),
    content: normalizeText(entry?.content, ''),
    enabled: entry?.enabled !== false,
    _collapsed: entry?._collapsed !== undefined ? entry._collapsed === true : true,
    ...normalizePresetEntryTriggerFields(entry)
  }
}

function normalizePreset(preset, index) {
  const sourceBooks = Array.isArray(preset?.worldBooks) ? preset.worldBooks : []
  return {
    id: preset?.id || generateWorldEvolutionId(`preset_${index}`),
    name: normalizeText(preset?.name, `世界演化预设${index + 1}`),
    builtin: preset?.builtin === true,
    builtinLabel: preset?.builtinLabel,
    builtinKind: preset?.builtinKind,
    builtinVersion: preset?.builtinVersion,
    worldBooks: sourceBooks.map((entry, entryIndex) => normalizePresetEntry(entry, entryIndex))
  }
}

function cloneDefaultWorldEvolutionPreset() {
  return cloneData(DEFAULT_WORLD_EVOLUTION_PRESETS[0])
}

function ensureBuiltinWorldEvolutionPreset(presets = []) {
  const latestDefault = cloneDefaultWorldEvolutionPreset()
  const sourcePresets = Array.isArray(presets) ? presets : []
  let found = false
  const result = []

  sourcePresets.forEach((preset) => {
    if (preset?.id !== latestDefault.id) {
      result.push(preset)
      return
    }

    if (found) return
    found = true
    if (
      preset?.builtin !== true ||
      String(preset?.builtinVersion || '') !== DEFAULT_WORLD_EVOLUTION_PRESET_VERSION
    ) {
      result.push(cloneDefaultWorldEvolutionPreset())
      return
    }

    result.push(preset)
  })

  if (!found) {
    result.unshift(cloneDefaultWorldEvolutionPreset())
  }

  return result
}

export function normalizeWorldEvolutionConfig(rawConfig = {}) {
  const defaults = getDefaultWorldEvolutionConfig()
  const normalized = {
    ...defaults,
    ...(rawConfig && typeof rawConfig === 'object' ? cloneData(rawConfig) : {})
  }

  normalized.interval = clampInteger(
    normalized.interval,
    1,
    999,
    DEFAULT_WORLD_EVOLUTION_INTERVAL
  )

  normalized.lastEvolvedAssistantCount = Math.max(
    0,
    Math.floor(Number(normalized.lastEvolvedAssistantCount) || 0)
  )
  normalized.lastEvolutionAt = Math.max(
    0,
    Math.floor(Number(normalized.lastEvolutionAt) || 0)
  )

  const presetSource = Array.isArray(normalized.presets) && normalized.presets.length > 0
    ? ensureBuiltinWorldEvolutionPreset(normalized.presets)
    : cloneData(DEFAULT_WORLD_EVOLUTION_PRESETS)
  const presetList = presetSource.map((preset, index) => normalizePreset(preset, index))

  normalized.presets = presetList

  const hasActivePreset = presetList.some(preset => preset.id === normalized.activePresetId)
  if (!hasActivePreset) {
    normalized.activePresetId = presetList[0]?.id || DEFAULT_WORLD_EVOLUTION_PRESETS[0].id
  }

  normalized.worldEvents = normalizeWorldEventList(normalized.worldEvents, {
    maxEvents: DEFAULT_WORLD_EVOLUTION_MAX_EVENTS
  })

  normalized.characterActivities = Array.isArray(normalized.characterActivities)
    ? normalized.characterActivities
      .map((item, index) => normalizeCharacterActivity(item, index))
      .filter(Boolean)
      .slice(0, DEFAULT_WORLD_EVOLUTION_MAX_ACTIVITY_LOGS)
    : []

  return normalized
}

export function getActiveWorldEvolutionPreset(config = {}) {
  const normalized = normalizeWorldEvolutionConfig(config)
  return normalized.presets.find(preset => preset.id === normalized.activePresetId) || normalized.presets[0] || null
}

function getValidStoryMessages(storyHistory = []) {
  return (Array.isArray(storyHistory) ? storyHistory : []).filter(msg => {
    const content = normalizeText(msg?.content)
    if (!content) return false
    if (content === '...' || content === '...retrieving...') return false
    if (msg?.isInitial) return false
    return msg?.role === 'assistant'
  })
}

export function getPendingWorldEvolutionBatch(storyHistory = [], options = {}) {
  const safeInterval = clampInteger(
    options.interval,
    1,
    999,
    DEFAULT_WORLD_EVOLUTION_INTERVAL
  )
  const force = options.force === true
  const lastEvolvedAssistantCount = Math.max(
    0,
    Math.floor(Number(options.lastEvolvedAssistantCount) || 0)
  )

  const promptReadyHistory = preprocessPromptOnlyChatHistory(
    storyHistory,
    Array.isArray(options.regexScripts) ? options.regexScripts : resolvePromptRegexScripts()
  ).history
  const assistantMessages = getValidStoryMessages(promptReadyHistory)
  const assistantCount = assistantMessages.length
  const pendingCount = Math.max(0, assistantCount - lastEvolvedAssistantCount)
  const shouldEvolve = assistantCount > 0 && (force || pendingCount >= safeInterval)

  if (!shouldEvolve) {
    return {
      shouldEvolve: false,
      interval: safeInterval,
      assistantCount,
      lastEvolvedAssistantCount,
      pendingCount,
      batchMessages: [],
      batchText: '',
      batchStartLayer: assistantCount + 1,
      batchEndLayer: assistantCount
    }
  }

  const batchMessages = assistantMessages.slice(-safeInterval)
  const batchStartLayer = assistantCount - batchMessages.length + 1
  const batchEndLayer = assistantCount
  const batchText = batchMessages.map((msg, index) => {
    const layerNo = batchStartLayer + index
    return `【第${layerNo}层正文】\n${normalizeText(msg.content)}`
  }).join('\n\n---\n\n')

  return {
    shouldEvolve: true,
    interval: safeInterval,
    assistantCount,
    lastEvolvedAssistantCount,
    pendingCount,
    batchMessages,
    batchText,
    batchStartLayer,
    batchEndLayer
  }
}

function formatLocationText(location = {}) {
  if (!location || typeof location !== 'object') return '未知位置'
  const region = normalizeText(location.region || location.主疆域, '未知主疆域')
  const subRegion = normalizeText(location.subRegion || location.下级区域, '未知下级区域')
  const detail = normalizeText(location.detail || location.详细位置, '未知详细位置')
  const x = Number(location?.coordinates?.x)
  const y = Number(location?.coordinates?.y)
  const coordText = Number.isFinite(x) && Number.isFinite(y)
    ? `@(${Math.round(x)}, ${Math.round(y)})`
    : '@未知坐标'
  return `${region}/${subRegion}/${detail} ${coordText}`
}

function normalizeChronicles(value) {
  if (Array.isArray(value)) {
    return value.map(item => normalizeText(item)).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[|｜]/)
      .map(item => normalizeText(item))
      .filter(Boolean)
  }
  return []
}

function dedupeChronicles(value = []) {
  const result = []
  normalizeChronicles(value).forEach((item) => {
    if (!result.includes(item)) {
      result.push(item)
    }
  })
  return result
}

function normalizeChronicleOperationType(value) {
  const raw = normalizeText(value, '').toLowerCase()
  if (['add', 'append', 'new', '新增', '添加', '追加'].includes(raw)) return 'add'
  if (['replace', 'update', 'modify', '修改', '更新', '替换'].includes(raw)) return 'replace'
  if (['merge', 'combine', '合并', '整合'].includes(raw)) return 'merge'
  if (['remove', 'delete', '删除', '移除'].includes(raw)) return 'remove'
  return ''
}

function normalizeChronicleOperation(value, index = 0) {
  if (!value || typeof value !== 'object') return null

  const type = normalizeChronicleOperationType(
    value.type || value.op || value.operation || value.action || value.操作
  )
  if (!type) return null

  const normalized = {
    id: normalizeText(value.id, generateWorldEvolutionId(`chronicle_${index}`)),
    type
  }

  const opIndex = Math.floor(Number(value.index ?? value.at ?? value.position))
  if (Number.isInteger(opIndex) && opIndex >= 0) {
    normalized.index = opIndex
  }

  const indexSource = Array.isArray(value.indexes)
    ? value.indexes
    : Array.isArray(value.fromIndexes)
      ? value.fromIndexes
      : Array.isArray(value.索引列表)
        ? value.索引列表
        : []

  const indexes = indexSource
    .map(item => Math.floor(Number(item)))
    .filter(item => Number.isInteger(item) && item >= 0)

  if (indexes.length > 0) {
    normalized.indexes = Array.from(new Set(indexes)).sort((left, right) => left - right)
  }

  const oldValue = normalizeText(
    value.oldValue || value.from || value.match || value.旧值,
    ''
  )
  if (oldValue) {
    normalized.oldValue = oldValue
  }

  const oldValues = dedupeChronicles(
    value.oldValues || value.fromValues || value.matches || value.旧值列表
  )
  if (oldValues.length > 0) {
    normalized.oldValues = oldValues
  }

  const nextValue = normalizeText(
    value.value || value.to || value.newValue || value.新值,
    ''
  )
  if (nextValue) {
    normalized.value = nextValue
  }

  if (type === 'add') {
    return normalized.value ? normalized : null
  }

  if (type === 'replace') {
    if (!normalized.value) return null
    return (normalized.index !== undefined || normalized.oldValue) ? normalized : null
  }

  if (type === 'merge') {
    if (!normalized.value) return null
    return (Array.isArray(normalized.indexes) && normalized.indexes.length > 0)
      || (Array.isArray(normalized.oldValues) && normalized.oldValues.length > 0)
      || normalized.index !== undefined
      || Boolean(normalized.oldValue)
      ? normalized
      : null
  }

  if (type === 'remove') {
    return (normalized.index !== undefined || normalized.oldValue) ? normalized : null
  }

  return null
}

function normalizeChronicleOperations(value) {
  const source = Array.isArray(value)
    ? value
    : Array.isArray(value?.operations)
      ? value.operations
      : value && typeof value === 'object' && (
        value.type || value.op || value.operation || value.action || value.操作
      )
        ? [value]
        : []

  return source
    .map((item, index) => normalizeChronicleOperation(item, index))
    .filter(Boolean)
}

function resolveChronicleIndex(list, preferredIndex, oldValue) {
  if (!Array.isArray(list) || list.length === 0) return -1

  if (Number.isInteger(preferredIndex) && preferredIndex >= 0 && preferredIndex < list.length) {
    if (!oldValue || normalizeText(list[preferredIndex]) === normalizeText(oldValue)) {
      return preferredIndex
    }
  }

  const normalizedOldValue = normalizeText(oldValue, '')
  if (!normalizedOldValue) return -1

  return list.findIndex(item => normalizeText(item) === normalizedOldValue)
}

function resolveChronicleIndexes(list, operation = {}) {
  if (!Array.isArray(list) || list.length === 0) return []

  const resolved = []

  if (Array.isArray(operation.indexes) && operation.indexes.length > 0) {
    operation.indexes.forEach((item, index) => {
      const expectedText = Array.isArray(operation.oldValues) ? operation.oldValues[index] : ''
      const resolvedIndex = resolveChronicleIndex(list, item, expectedText)
      if (resolvedIndex !== -1 && !resolved.includes(resolvedIndex)) {
        resolved.push(resolvedIndex)
      }
    })
  }

  if (resolved.length === 0 && Array.isArray(operation.oldValues) && operation.oldValues.length > 0) {
    operation.oldValues.forEach((item) => {
      const resolvedIndex = resolveChronicleIndex(list, undefined, item)
      if (resolvedIndex !== -1 && !resolved.includes(resolvedIndex)) {
        resolved.push(resolvedIndex)
      }
    })
  }

  if (resolved.length === 0) {
    const resolvedIndex = resolveChronicleIndex(list, operation.index, operation.oldValue)
    if (resolvedIndex !== -1) {
      resolved.push(resolvedIndex)
    }
  }

  return resolved.sort((left, right) => left - right)
}

export function applyChronicleOperations(existingChronicles = [], operations = [], fallbackChronicles = []) {
  const working = [...normalizeChronicles(existingChronicles)]
  const normalizedOperations = normalizeChronicleOperations(operations)

  if (normalizedOperations.length === 0) {
    const fallback = normalizeChronicles(fallbackChronicles)
    return fallback.length > 0 ? fallback : working
  }

  normalizedOperations.forEach((operation) => {
    if (operation.type === 'add') {
      if (operation.value && !working.includes(operation.value)) {
        working.push(operation.value)
      }
      return
    }

    if (operation.type === 'replace') {
      const targetIndex = resolveChronicleIndex(working, operation.index, operation.oldValue)
      if (targetIndex !== -1 && operation.value) {
        working[targetIndex] = operation.value
      } else if (operation.value && !working.includes(operation.value)) {
        working.push(operation.value)
      }
      return
    }

    if (operation.type === 'remove') {
      const targetIndex = resolveChronicleIndex(working, operation.index, operation.oldValue)
      if (targetIndex !== -1) {
        working.splice(targetIndex, 1)
      }
      return
    }

    if (operation.type === 'merge') {
      const targetIndexes = resolveChronicleIndexes(working, operation)
      if (targetIndexes.length === 0) {
        if (operation.value && !working.includes(operation.value)) {
          working.push(operation.value)
        }
        return
      }

      const primaryIndex = targetIndexes[0]
      if (operation.value) {
        working[primaryIndex] = operation.value
      }

      targetIndexes
        .slice(1)
        .sort((left, right) => right - left)
        .forEach((item) => {
          if (item >= 0 && item < working.length) {
            working.splice(item, 1)
          }
        })
    }
  })

  return dedupeChronicles(working)
}

function sanitizeVariableSnapshot(variableState = {}) {
  const snapshot = cloneData(variableState && typeof variableState === 'object' ? variableState : {})

  if (snapshot?.player?.portraitUrl) {
    delete snapshot.player.portraitUrl
  }

  if (snapshot?.npcs && typeof snapshot.npcs === 'object') {
    Object.values(snapshot.npcs).forEach((npc) => {
      if (npc && typeof npc === 'object' && npc.portraitUrl) {
        delete npc.portraitUrl
      }
    })
  }

  return snapshot
}

function formatVariableSnapshotForEvolution(variableState = {}) {
  const snapshot = sanitizeVariableSnapshot(variableState)
  const time = normalizeText(snapshot?.time, '未知时间')
  const location = formatLocationText(snapshot?.location || {})
  const playerName = normalizeText(snapshot?.player?.姓名 ?? snapshot?.player?.name, '未知玩家')
  const playerLevel = snapshot?.player?.等级 ?? snapshot?.player?.level ?? '?'
  const playerJob = normalizeText(snapshot?.player?.职业 ?? snapshot?.player?.job, '未知职业')
  const playerStatus = snapshot?.player?.属性 && typeof snapshot.player.属性 === 'object'
    ? Object.entries(snapshot.player.属性).map(([key, value]) => `${key}:${value}`).join(', ')
    : '无'

  return [
    `时间: ${time}`,
    `位置: ${location}`,
    `玩家: ${playerName} | Lv.${playerLevel} | ${playerJob}`,
    `玩家属性: ${playerStatus}`,
    `完整状态(JSON):`,
    JSON.stringify(snapshot, null, 2)
  ].join('\n')
}

export function buildWorldEvolutionCharacterRoster(variableState = {}) {
  const npcs = variableState?.npcs
  if (!npcs || typeof npcs !== 'object') {
    return '当前暂无重点人物或离场人物。'
  }

  const rosterLines = []
  Object.entries(npcs).forEach(([npcId, npc]) => {
    if (!npc || typeof npc !== 'object') return
    const category = normalizeText(
      npc.人物分类 ?? npc.在场状态 ?? npc.登场状态 ?? npc.category,
      '在场'
    )
    if (!['重点', '离场'].includes(category)) return

    const name = normalizeText(npc.姓名 ?? npc.name, npcId)
    const gender = normalizeText(npc.性别 ?? npc.gender, '未知')
    const age = npc.年龄 ?? npc.age ?? '未知'
    const race = normalizeText(npc.种族 ?? npc.race, '未知')
    const job = normalizeText(npc.职业 ?? npc.job, '未知')
    const level = npc.等级 ?? npc.level ?? '?'
    const exp = npc.经验 ?? npc.exp ?? npc.experience ?? 0
    const adventureRank = normalizeText(npc.冒险等级 ?? npc.adventureRank, '无')
    const currentAction = normalizeText(npc.当前行动 ?? npc.currentAction, '未知')
    const shortGoal = normalizeText(npc.短期目标 ?? npc.shortTermGoal, '未知')
    const longGoal = normalizeText(npc.长期目标 ?? npc.longTermGoal, '未知')
    const thoughts = normalizeText(npc.内心想法 ?? npc.thoughts, '未知')
    const locationText = formatLocationText(
      npc.location ?? npc.位置 ?? npc.currentLocation ?? {}
    )
    const attributesText = formatNpcAttributeSummary(npc.属性 ?? npc.attributes ?? {})
    const raceDescription = summarizeTextValue(npc.种族描述 ?? npc.raceDescription, 32)
    const raceTraits = summarizeNamedCollection(npc.种族特性 ?? npc.raceTraits, { maxItems: 4 })
    const raceEffect = summarizeTextValue(npc.种族效果 ?? npc.raceEffect, 34)
    const appearance = summarizeTextValue(npc.外貌 ?? npc.appearance, 42)
    const clothing = summarizeTextValue(npc.穿着 ?? npc.clothing ?? npc.outfit ?? npc.attire, 42)
    const personality = summarizeTextValue(npc.性格 ?? npc.personality, 30)
    const background = summarizeTextValue(npc.背景 ?? npc.background, 46)
    const sexualExperience = summarizeTextValue(npc.性经验 ?? npc.sexualExperience, 36)
    const talents = summarizeNamedCollection(npc.天赋 ?? npc.talents, { maxItems: 4, typeLabel: '项' })
    const skills = summarizeNamedCollection(npc.技能列表 ?? npc.skills, { maxItems: 4, typeLabel: '项' })
    const items = summarizeNamedCollection(npc.物品列表 ?? npc.items ?? npc.inventory, { maxItems: 5, includeCount: true, typeLabel: '件' })
    const equipment = formatNpcEquipmentSummary(npc.装备列表 ?? npc.equipment ?? {})
    const chronicles = normalizeChronicles(
      npc.人物事迹 ?? npc.characterDeeds ?? npc.deeds ?? npc.经历列表
    )

    rosterLines.push(
      `- npcId: ${npcId} | 姓名: ${name} | 分类: ${category}`,
      `  基础: 性别:${gender} | 年龄:${age} | 种族:${race} | 职业:${job} | Lv.${level} | 经验:${exp} | 冒险等级:${adventureRank}`,
      `  位置: ${locationText}`,
      `  属性: ${attributesText}`,
      `  当前行动: ${currentAction}`,
      `  短期目标: ${shortGoal}`,
      `  长期目标: ${longGoal}`,
      `  内心想法: ${thoughts}`,
      `  种族详情: 描述:${raceDescription || '无'} | 特性:${raceTraits} | 效果:${raceEffect || '无'}`,
      `  外观秘闻: 外貌:${appearance || '无'} | 穿着:${clothing || '无'} | 性格:${personality || '无'} | 背景:${background || '无'} | 性经验:${sexualExperience || '无'}`,
      `  构筑: 天赋:${talents} | 技能:${skills} | 物品:${items} | 装备:${equipment}`
    )

    if (chronicles.length > 0) {
      rosterLines.push('  当前人物事迹列表:')
      chronicles.forEach((item, chronicleIndex) => {
        rosterLines.push(`    [${chronicleIndex}] ${item}`)
      })
    } else {
      rosterLines.push('  当前人物事迹列表: 暂无')
    }
  })

  if (rosterLines.length === 0) {
    return '当前暂无重点人物或离场人物。'
  }

  return rosterLines.join('\n')
}

function formatExistingWorldEvents(existingEvents = []) {
  return formatWorldEventsForPrompt(existingEvents, {
    emptyText: '当前暂无已记录的世界事件。',
    maxItems: DEFAULT_WORLD_EVOLUTION_MAX_EVENTS,
    includeId: false
  })
}

function replaceEvolutionPlaceholders(text, replacements) {
  let output = String(text ?? '')
  Object.entries(replacements).forEach(([key, value]) => {
    const safeValue = value == null ? '' : String(value)
    output = output.replace(new RegExp(key, 'g'), safeValue)
  })
  return output
}

export function buildWorldEvolutionPromptPayload(options = {}) {
  const {
    worldEvolutionConfig,
    storyHistory = [],
    variableState = {},
    mapData = null,
    mapPackName = '',
    geoPolicy = 'normal',
    existingWorldEvents = null
  } = options

  const normalizedConfig = normalizeWorldEvolutionConfig(worldEvolutionConfig)
  const promptRegexScripts = Array.isArray(options.regexScripts) ? options.regexScripts : resolvePromptRegexScripts()
  const batch = getPendingWorldEvolutionBatch(storyHistory, {
    interval: normalizedConfig.interval,
    lastEvolvedAssistantCount: normalizedConfig.lastEvolvedAssistantCount,
    force: options.force === true,
    regexScripts: promptRegexScripts
  })

  const preset = getActiveWorldEvolutionPreset(normalizedConfig)
  const variableSnapshot = formatVariableSnapshotForEvolution(variableState || {}) || '暂无变量快照。'
  const geoInfo = formatWorldGeoToonInfo({
    mapData,
    mapPackName,
    policy: geoPolicy
  }) || '暂无地理信息。'
  const characterRoster = buildWorldEvolutionCharacterRoster(variableState || {})
  const resolvedExistingWorldEvents = Array.isArray(existingWorldEvents)
    ? existingWorldEvents
    : normalizedConfig.worldEvents
  const existingEventsText = formatExistingWorldEvents(resolvedExistingWorldEvents)

  const replacements = {
    '{{EVOLUTION_INTERVAL}}': String(normalizedConfig.interval),
    '{{interval}}': String(normalizedConfig.interval),
    '{{EVOLUTION_STORY_BATCH}}': batch.batchText || '暂无可用剧情批次。',
    '{{剧情原文}}': batch.batchText || '暂无可用剧情批次。',
    '{{EVOLUTION_VARIABLE_SNAPSHOT}}': variableSnapshot,
    '{{变量快照}}': variableSnapshot,
    '{{STATUS}}': variableSnapshot,
    '{{EVOLUTION_GEO_INFO}}': geoInfo,
    '{{地理信息}}': geoInfo,
    '{{GEOGRAPHY}}': geoInfo,
    '{{EVOLUTION_CHARACTER_ROSTER}}': characterRoster,
    '{{重点人物名录}}': characterRoster,
    '{{EVOLUTION_EXISTING_EVENTS}}': existingEventsText,
    '{{当前世界事件列表}}': existingEventsText
  }

  const triggeredEntries = filterTriggeredPresetEntries(preset?.worldBooks || [], batch.batchText || '')
  const promptBlocks = triggeredEntries
    .map(entry => replaceEvolutionPlaceholders(entry.content, replacements))
    .map(block => block.trim())
    .filter(Boolean)

  return {
    config: normalizedConfig,
    preset,
    batch,
    variableSnapshot,
    geoInfo,
    characterRoster,
    promptText: promptBlocks.join('\n\n'),
    messages: [
      {
        role: 'system',
        content: promptBlocks.join('\n\n')
      }
    ]
  }
}

function stripMarkdownFence(text) {
  return String(text ?? '')
    // 兼容 CoT 思考协议：先剥离 <think>...</think> 块（含变体大小写、跨行），
    // 避免 think 块内容（包括可能出现的花括号字符）干扰下游 extractBalancedJsonObject 抽取 JSON。
    .replace(/<think\b[^>]*>[\s\S]*?<\/think>/gi, '')
    .replace(/^\s*```(?:json)?\s*/i, '')
    .replace(/\s*```\s*$/i, '')
    .trim()
}

function extractBalancedJsonObject(text) {
  const source = stripMarkdownFence(text)
  if (!source) return ''

  if ((source.startsWith('{') && source.endsWith('}')) || (source.startsWith('[') && source.endsWith(']'))) {
    return source
  }

  const startIndex = source.indexOf('{')
  if (startIndex === -1) return ''

  let depth = 0
  let inString = false
  let escaped = false

  for (let i = startIndex; i < source.length; i += 1) {
    const char = source[i]

    if (inString) {
      if (escaped) {
        escaped = false
      } else if (char === '\\') {
        escaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      continue
    }

    if (char === '{') depth += 1
    if (char === '}') depth -= 1

    if (depth === 0) {
      return source.slice(startIndex, i + 1)
    }
  }

  return ''
}

function normalizeCoordinates(value) {
  const source = value && typeof value === 'object' ? value : {}
  const x = Number(source.x ?? source.lng ?? source.lon ?? source.longitude)
  const y = Number(source.y ?? source.lat ?? source.latitude)
  if (!Number.isFinite(x) || !Number.isFinite(y)) return null
  return {
    x: Math.round(x),
    y: Math.round(y)
  }
}

function normalizeWorldEvent(value, index = 0) {
  if (!value || typeof value !== 'object') return null

  const coordinates = normalizeCoordinates(
    value.coordinates || value.coords || value.position || value.locationCoordinates
  )

  const name = normalizeText(
    value.name || value.title || value.eventName,
    ''
  )
  const content = normalizeText(
    value.content || value.description || value.eventContent,
    ''
  )

  if (!name || !content || !coordinates) return null

  const rawIcon = normalizeText(value.icon, DEFAULT_WORLD_EVENT_ICON)
  const icon = rawIcon && rawIcon.length <= 8 ? rawIcon : DEFAULT_WORLD_EVENT_ICON
  const importance = normalizeText(value.importance, 'major')
  const now = Date.now()

  return {
    id: normalizeText(
      value.id,
      generateWorldEventId([
        name,
        normalizeText(value.region, ''),
        normalizeText(value.subRegion, ''),
        normalizeText(value.detail, ''),
        Number.isFinite(coordinates?.x) ? coordinates.x : '?',
        Number.isFinite(coordinates?.y) ? coordinates.y : '?',
        index
      ].join('|'))
    ),
    name,
    content,
    icon,
    coordinates,
    region: normalizeText(value.region, ''),
    subRegion: normalizeText(value.subRegion, ''),
    detail: normalizeText(value.detail, ''),
    importance,
    createdAt: Number(value.createdAt) || now,
    updatedAt: now
  }
}

function normalizeCharacterUpdatesPayload(updates = {}) {
  const source = updates && typeof updates === 'object' ? updates : {}
  const normalized = {}

  const textFieldMappings = [
    ['姓名', ['姓名', 'name', 'npcName']],
    ['性别', ['性别', 'gender']],
    ['职业', ['职业', 'job']],
    ['背景', ['背景', 'background']],
    ['性格', ['性格', 'personality']],
    ['穿着', ['穿着', 'clothing', 'outfit', 'attire']],
    ['外貌', ['外貌', 'appearance']],
    ['性经验', ['性经验', 'sexualExperience']],
    ['人物分类', ['人物分类', 'category']],
    ['当前行动', ['当前行动', 'currentAction']],
    ['短期目标', ['短期目标', 'shortTermGoal']],
    ['长期目标', ['长期目标', 'longTermGoal']],
    ['内心想法', ['内心想法', 'thoughts', 'innerThoughts']],
    ['种族', ['种族', 'race']],
    ['种族描述', ['种族描述', 'raceDescription']],
    ['种族效果', ['种族效果', 'raceEffect']],
    ['冒险等级', ['冒险等级', 'adventureRank', 'rank']]
  ]

  textFieldMappings.forEach(([targetKey, aliases]) => {
    const rawValue = pickSourceValue(source, aliases)
    const textValue = normalizeText(rawValue, '')
    if (textValue) {
      normalized[targetKey] = textValue
    }
  })

  const age = normalizeIntegerField(
    pickSourceValue(source, ['年龄', 'age']),
    null,
    0
  )
  if (age !== null) {
    normalized.年龄 = age
  }

  const level = normalizeIntegerField(
    pickSourceValue(source, ['等级', 'level']),
    null,
    1
  )
  if (level !== null) {
    normalized.等级 = level
  }

  const exp = normalizeIntegerField(
    pickSourceValue(source, ['经验', 'exp', 'experience']),
    null,
    0
  )
  if (exp !== null) {
    normalized.经验 = exp
  }

  const attributePatch = cloneObjectValue(
    pickSourceValue(source, ['属性', 'attributes'])
  )
  if (attributePatch) {
    normalized.属性 = attributePatch
  }

  const raceTraits = cloneArrayValue(
    pickSourceValue(source, ['种族特性', 'raceTraits'])
  )
  if (raceTraits) {
    normalized.种族特性 = raceTraits
  }

  const talents = cloneArrayValue(
    pickSourceValue(source, ['天赋', 'talents'])
  )
  if (talents) {
    normalized.天赋 = talents
  }

  const skills = cloneArrayValue(
    pickSourceValue(source, ['技能列表', 'skills'])
  )
  if (skills) {
    normalized.技能列表 = skills
  }

  const items = cloneArrayValue(
    pickSourceValue(source, ['物品列表', 'items', 'inventory'])
  )
  if (items) {
    normalized.物品列表 = items
  }

  const equipment = cloneObjectValue(
    pickSourceValue(source, ['装备列表', 'equipment'])
  )
  if (equipment) {
    normalized.装备列表 = equipment
  }

  const chronicleSource = pickSourceValue(source, ['人物事迹', 'characterDeeds', 'deeds', '经历列表'])
  if (chronicleSource !== undefined) {
    normalized.人物事迹 = normalizeChronicles(chronicleSource)
  }

  const location = normalizePartialLocation(
    pickSourceValue(source, ['location', '位置', 'currentLocation'])
  )
  if (location) {
    normalized.location = location
  }

  const directCoordinates = normalizePartialCoordinates(
    pickSourceValue(source, ['coordinates', 'coords', '坐标'])
  )
  if (directCoordinates) {
    normalized.location = {
      ...(normalized.location || {}),
      coordinates: directCoordinates
    }
  }

  return normalized
}

function normalizeCharacterActivity(value, index = 0) {
  if (!value || typeof value !== 'object') return null

  const npcId = normalizeText(value.npcId || value.id, '')
  if (!npcId) return null

  const npcName = normalizeText(value.npcName || value.name, npcId)
  const category = normalizeText(value.category || value.人物分类, '在场')
  const activitySummary = normalizeText(
    value.activitySummary || value.summary || value.content,
    ''
  )
  const chronicles = normalizeChronicles(
    value.chronicles || value.人物事迹 || value.characterDeeds || value.deeds
  )
  const chronicleOperations = normalizeChronicleOperations(
    value.chronicleOperations ||
    value.人物事迹操作 ||
    value.chroniclePatches ||
    value.chroniclePatch ||
    value.deedOperations
  )
  const updates = normalizeCharacterUpdatesPayload(value.updates || value)

  const now = Date.now()

  return {
    id: normalizeText(value.id, generateWorldEvolutionId(`activity_${index}`)),
    npcId,
    npcName,
    category,
    activitySummary,
    chronicles,
    chronicleOperations,
    updates,
    createdAt: Number(value.createdAt) || now,
    updatedAt: now
  }
}

function normalizeWorldEventsMode(value) {
  const raw = normalizeText(value, '').toLowerCase()
  if (['replace', 'full', 'reset', '完整', '全量', '覆盖'].includes(raw)) {
    return 'replace'
  }
  return 'merge'
}

function normalizeWorldEvolutionOperationType(value) {
  const raw = normalizeText(value, '').toLowerCase()
  if (['add', 'append', '新增', '添加', '追加'].includes(raw)) return 'add'
  if (['replace', 'set', 'update', '修改', '更新', '替换'].includes(raw)) return 'replace'
  if (['remove', 'delete', '删除', '移除'].includes(raw)) return 'remove'
  return ''
}

function normalizeWorldEvolutionOperation(value, index = 0) {
  if (!value || typeof value !== 'object') return null

  const op = normalizeWorldEvolutionOperationType(
    value.op || value.type || value.operation || value.action || value.操作
  )
  const path = normalizeText(
    value.path || value.target || value.pointer || value.路径,
    ''
  )

  if (!op || !path.startsWith('/')) return null
  if (op !== 'remove' && value.value === undefined && value.newValue === undefined && value.值 === undefined) {
    return null
  }

  const normalized = {
    id: normalizeText(value.id, generateWorldEvolutionId(`operation_${index}`)),
    op,
    path
  }

  if (op !== 'remove') {
    normalized.value = cloneData(value.value ?? value.newValue ?? value.值)
  }

  return normalized
}

function normalizeWorldEvolutionOperations(value) {
  const source = Array.isArray(value)
    ? value
    : Array.isArray(value?.operations)
      ? value.operations
      : value && typeof value === 'object' && (value.path || value.target || value.pointer || value.路径)
        ? [value]
        : []

  return source
    .map((item, index) => normalizeWorldEvolutionOperation(item, index))
    .filter(Boolean)
}

function isArrayIndexSegment(value) {
  const raw = String(value ?? '').trim()
  if (raw === '-') return true
  if (!raw) return false
  const index = Math.floor(Number(raw))
  return Number.isInteger(index) && index >= 0 && String(index) === raw
}

function createWorldEvolutionCharacterUpdateDraft(npcId = '') {
  return {
    npcId,
    npcName: npcId,
    category: '在场',
    activitySummary: '',
    updates: {},
    chronicles: [],
    chronicleOperations: []
  }
}

function applyNestedDraftOperation(target, pathParts = [], operation = 'replace', value = undefined) {
  if (!target || pathParts.length === 0) return

  const [key, ...rest] = pathParts

  if (Array.isArray(target)) {
    const index = key === '-' ? target.length : Math.floor(Number(key))
    if (!Number.isInteger(index) || index < 0) return

    if (rest.length === 0) {
      if (operation === 'add') {
        if (key === '-') {
          target.push(cloneData(value))
        } else {
          target.splice(index, 0, cloneData(value))
        }
      } else if (operation === 'replace') {
        if (index < target.length) {
          target[index] = cloneData(value)
        }
      } else if (operation === 'remove') {
        if (index < target.length) {
          target.splice(index, 1)
        }
      }
      return
    }

    if (index >= target.length || target[index] == null || typeof target[index] !== 'object') {
      target[index] = isArrayIndexSegment(rest[0]) ? [] : {}
    }

    applyNestedDraftOperation(target[index], rest, operation, value)
    return
  }

  if (rest.length === 0) {
    if (operation === 'remove') {
      delete target[key]
    } else {
      target[key] = cloneData(value)
    }
    return
  }

  if (target[key] == null || typeof target[key] !== 'object') {
    target[key] = isArrayIndexSegment(rest[0]) ? [] : {}
  }

  applyNestedDraftOperation(target[key], rest, operation, value)
}

function applyWorldEventOperation(events = [], operation = {}) {
  return applyWorldEventPatchOperation(events, operation)
}

function extractCharacterUpdateOperationTarget(path = '') {
  const pathParts = String(path || '').split('/').filter(Boolean)

  if (
    ['characterUpdates', 'characterActivities', '人物动态', 'characters'].includes(pathParts[0]) &&
    pathParts.length >= 2
  ) {
    return {
      mode: 'draft',
      npcId: pathParts[1],
      remainingPath: pathParts.slice(2)
    }
  }

  if (pathParts[0] === 'npcs' && pathParts.length >= 2) {
    return {
      mode: 'npc_alias',
      npcId: pathParts[1],
      remainingPath: pathParts.slice(2)
    }
  }

  return null
}

function mapNpcAliasPathToDraft(pathParts = []) {
  if (!Array.isArray(pathParts) || pathParts.length === 0) return []

  const [first, ...rest] = pathParts

  if (['姓名', 'name', 'npcName'].includes(first)) {
    return ['updates', '姓名', ...rest]
  }

  if (['性别', 'gender'].includes(first)) {
    return ['updates', '性别', ...rest]
  }

  if (['年龄', 'age'].includes(first)) {
    return ['updates', '年龄', ...rest]
  }

  if (['职业', 'job'].includes(first)) {
    return ['updates', '职业', ...rest]
  }

  if (['背景', 'background'].includes(first)) {
    return ['updates', '背景', ...rest]
  }

  if (['性格', 'personality'].includes(first)) {
    return ['updates', '性格', ...rest]
  }

  if (['穿着', 'clothing', 'outfit', 'attire'].includes(first)) {
    return ['updates', '穿着', ...rest]
  }

  if (['外貌', 'appearance'].includes(first)) {
    return ['updates', '外貌', ...rest]
  }

  if (['性经验', 'sexualExperience'].includes(first)) {
    return ['updates', '性经验', ...rest]
  }

  if (['等级', 'level'].includes(first)) {
    return ['updates', '等级', ...rest]
  }

  if (['经验', 'exp', 'experience'].includes(first)) {
    return ['updates', '经验', ...rest]
  }

  if (['冒险等级', 'adventureRank', 'rank'].includes(first)) {
    return ['updates', '冒险等级', ...rest]
  }

  if (['种族', 'race'].includes(first)) {
    return ['updates', '种族', ...rest]
  }

  if (['种族描述', 'raceDescription'].includes(first)) {
    return ['updates', '种族描述', ...rest]
  }

  if (['种族特性', 'raceTraits'].includes(first)) {
    return ['updates', '种族特性', ...rest]
  }

  if (['种族效果', 'raceEffect'].includes(first)) {
    return ['updates', '种族效果', ...rest]
  }

  if (['人物分类', 'category'].includes(first)) {
    return ['category', ...rest]
  }

  if (['activitySummary', 'summary', 'content', '动态摘要'].includes(first)) {
    return ['activitySummary', ...rest]
  }

  if (['人物事迹', 'characterDeeds', 'deeds', '经历列表'].includes(first)) {
    return ['chronicles', ...rest]
  }

  if (['天赋', 'talents'].includes(first)) {
    return ['updates', '天赋', ...rest]
  }

  if (['技能列表', 'skills'].includes(first)) {
    return ['updates', '技能列表', ...rest]
  }

  if (['物品列表', 'items', 'inventory'].includes(first)) {
    return ['updates', '物品列表', ...rest]
  }

  if (['装备列表', 'equipment'].includes(first)) {
    return ['updates', '装备列表', ...rest]
  }

  if (['属性', 'attributes'].includes(first)) {
    return ['updates', '属性', ...rest]
  }

  if (['updates'].includes(first)) {
    return ['updates', ...rest]
  }

  if (['location', '位置', 'currentLocation'].includes(first)) {
    return ['updates', 'location', ...rest]
  }

  if (['coordinates', 'coords', '坐标'].includes(first)) {
    return ['updates', 'coordinates', ...rest]
  }

  return ['updates', first, ...rest]
}

function applyCharacterUpdateOperation(updateMap = new Map(), operation = {}) {
  const target = extractCharacterUpdateOperationTarget(operation.path)
  if (!target) return false

  if (target.mode === 'draft' && target.npcId === '-' && operation.op === 'add' && target.remainingPath.length === 0) {
    const normalized = normalizeCharacterActivity(operation.value, updateMap.size)
    if (!normalized) return false
    updateMap.set(normalized.npcId, cloneData(normalized))
    return true
  }

  const npcId = normalizeText(target.npcId, '')
  if (!npcId || npcId === '-') return false

  if (target.mode === 'draft' && target.remainingPath.length === 0) {
    if (operation.op === 'remove') {
      updateMap.delete(npcId)
      return true
    }

    const normalized = normalizeCharacterActivity({
      ...(updateMap.get(npcId) || createWorldEvolutionCharacterUpdateDraft(npcId)),
      ...(operation.value && typeof operation.value === 'object' ? cloneData(operation.value) : {}),
      npcId
    }, updateMap.size)

    if (!normalized) return false
    updateMap.set(npcId, cloneData(normalized))
    return true
  }

  const draft = cloneData(updateMap.get(npcId) || createWorldEvolutionCharacterUpdateDraft(npcId))
  draft.npcId = npcId
  if (!draft.npcName) {
    draft.npcName = npcId
  }

  const mappedPath = target.mode === 'npc_alias'
    ? mapNpcAliasPathToDraft(target.remainingPath)
    : target.remainingPath

  if (mappedPath.length === 0) {
    if (target.mode === 'npc_alias' && (operation.op === 'add' || operation.op === 'replace') && operation.value && typeof operation.value === 'object') {
      const normalized = normalizeCharacterActivity({
        ...draft,
        ...cloneData(operation.value),
        npcId
      }, updateMap.size)
      if (!normalized) return false
      updateMap.set(normalized.npcId, cloneData(normalized))
      return true
    }

    if (target.mode === 'npc_alias' && operation.op === 'remove') {
      updateMap.delete(npcId)
      return true
    }

    return false
  }

  // 当路径指向 chronicles 的子级（如 /npcs/X/人物事迹/- 或 /npcs/X/人物事迹/0）时，
  // 必须转换为 chronicleOperations 增量操作，而非直接修改 draft.chronicles。
  // 否则 draft.chronicles 从空数组开始仅包含本次新增内容，
  // 在后续 applyChronicleOperations 中会因为 fallbackChronicles 覆盖掉全部已有事迹。
  if (mappedPath[0] === 'chronicles' && mappedPath.length >= 2) {
    const segment = mappedPath[1]
    if (!Array.isArray(draft.chronicleOperations)) {
      draft.chronicleOperations = []
    }

    if (segment === '-' && operation.op === 'add') {
      // add /npcs/X/人物事迹/- → 追加一条新事迹
      const text = typeof operation.value === 'string' ? operation.value : String(operation.value ?? '')
      if (text.trim()) {
        draft.chronicleOperations.push({ type: 'add', value: text.trim() })
      }
    } else {
      const index = Math.floor(Number(segment))
      if (Number.isInteger(index) && index >= 0) {
        if (operation.op === 'add') {
          const text = typeof operation.value === 'string' ? operation.value : String(operation.value ?? '')
          if (text.trim()) {
            draft.chronicleOperations.push({ type: 'add', value: text.trim() })
          }
        } else if (operation.op === 'replace') {
          const text = typeof operation.value === 'string' ? operation.value : String(operation.value ?? '')
          if (text.trim()) {
            draft.chronicleOperations.push({ type: 'replace', index, value: text.trim() })
          }
        } else if (operation.op === 'remove') {
          draft.chronicleOperations.push({ type: 'remove', index })
        }
      }
    }

    const normalized = normalizeCharacterActivity(draft, updateMap.size)
    if (!normalized) return false
    updateMap.set(npcId, cloneData(normalized))
    return true
  }

  applyNestedDraftOperation(draft, mappedPath, operation.op, operation.value)

  const normalized = normalizeCharacterActivity(draft, updateMap.size)
  if (!normalized) return false

  updateMap.set(npcId, cloneData(normalized))
  return true
}

function applyWorldEvolutionOperations(options = {}) {
  const normalizedOperations = normalizeWorldEvolutionOperations(options.operations)
  const workingWorldEvents = normalizeWorldEventList(options.existingWorldEvents, {
    maxEvents: DEFAULT_WORLD_EVOLUTION_MAX_EVENTS
  })
  const characterUpdateMap = new Map()

  let touchedWorldEvents = false
  let touchedCharacterUpdates = false

  normalizedOperations.forEach((operation) => {
    if (applyWorldEventOperation(workingWorldEvents, operation)) {
      touchedWorldEvents = true
      return
    }

    if (applyCharacterUpdateOperation(characterUpdateMap, operation)) {
      touchedCharacterUpdates = true
    }
  })

  return {
    operations: normalizedOperations,
    touchedWorldEvents,
    touchedCharacterUpdates,
    worldEvents: normalizeWorldEventList(workingWorldEvents, {
      maxEvents: DEFAULT_WORLD_EVOLUTION_MAX_EVENTS
    }),
    characterUpdates: Array.from(characterUpdateMap.values())
      .map((item, index) => normalizeCharacterActivity(item, index))
      .filter(Boolean)
  }
}

function normalizeNpcInteractionPriority(value) {
  const numeric = Number(value)
  if (Number.isFinite(numeric)) {
    return Math.max(0, Math.min(999, Math.floor(numeric)))
  }

  const raw = normalizeText(value, '').toLowerCase()
  if (['critical', 'urgent', '紧急', '最高', '最高优先级'].includes(raw)) return 100
  if (['high', 'important', '重要', '高'].includes(raw)) return 80
  if (['medium', 'normal', '普通', '中'].includes(raw)) return 50
  if (['low', '低'].includes(raw)) return 20
  return 50
}

function buildNpcInteractionDedupeKey(npcId = '', reason = '', reply = '', thoughts = '') {
  const joined = [
    normalizeText(npcId, ''),
    normalizeText(reason, ''),
    normalizeText(reply, ''),
    normalizeText(thoughts, '')
  ]
    .filter(Boolean)
    .join('::')

  return joined.length > 160 ? joined.slice(0, 160) : joined
}

function normalizeNpcInteractionVariableChanges(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item) => {
      if (typeof item === 'string') {
        const label = normalizeText(item, '')
        return label ? { label } : null
      }
      if (!item || typeof item !== 'object') return null
      const label = normalizeText(item.label ?? item.text ?? item.content ?? item.name, '')
      if (!label) return null
      return cloneData({
        ...item,
        label
      })
    })
    .filter(Boolean)
}

function normalizeWorldEvolutionNpcInteraction(value, index = 0) {
  if (!value || typeof value !== 'object') return null

  const npcId = normalizeText(
    value.npcId ??
    value.characterId ??
    value.idRef ??
    value.character ??
    value.人物ID,
    ''
  )

  const npcName = normalizeText(
    value.npcName ??
    value.characterName ??
    value.name ??
    value.人物名,
    npcId
  )
  if (!npcName && !npcId) return null
  const contactReason = normalizeText(
    value.contactReason ??
    value.reason ??
    value.triggerReason ??
    value.summary ??
    value.联系原因 ??
    value.触发原因,
    ''
  )
  const innerThoughts = normalizeText(
    value.innerThoughts ??
    value.thoughts ??
    value.inner ??
    value.内心想法,
    ''
  )
  const reply = normalizeText(
    value.reply ??
    value.content ??
    value.message ??
    value.互动内容 ??
    value.联系内容,
    ''
  )

  if (!contactReason && !innerThoughts && !reply) return null

  const interactionId = normalizeText(
    value.interactionId ??
    value.turnId ??
    value.requestId,
    generateWorldEvolutionId(`npc_interaction_${index}`)
  )
  const dedupeKey = normalizeText(
    value.dedupeKey ??
    value.uniqueKey ??
    value.key,
    buildNpcInteractionDedupeKey(npcId, contactReason, reply, innerThoughts)
  )

  return {
    id: normalizeText(value.id, generateWorldEvolutionId(`npc_contact_${index}`)),
    npcId,
    npcName,
    contactReason: contactReason || `${npcName}似乎想联系玩家`,
    priority: normalizeNpcInteractionPriority(
      value.priority ??
      value.level ??
      value.优先级
    ),
    interactionId,
    dedupeKey,
    innerThoughts,
    reply: reply || `（${npcName}似乎主动联系了你。）`,
    operations: normalizeWorldEvolutionOperations(
      value.operations ??
      value.ops ??
      value.patches ??
      value.变更操作 ??
      []
    ),
    variableChanges: normalizeNpcInteractionVariableChanges(
      value.variableChanges ??
      value.changes ??
      value.变量变化 ??
      []
    ),
    createdAt: Math.max(0, Math.floor(Number(value.createdAt) || Date.now()))
  }
}

function normalizeWorldEvolutionNpcInteractions(value) {
  const source = Array.isArray(value)
    ? value
    : Array.isArray(value?.npcInteractions)
      ? value.npcInteractions
      : value && typeof value === 'object' && (
        value.npcId ||
        value.characterId ||
        value.idRef ||
        value.人物ID
      )
        ? [value]
        : []

  return source
    .map((item, index) => normalizeWorldEvolutionNpcInteraction(item, index))
    .filter(Boolean)
    .sort((left, right) => {
      if (left.priority !== right.priority) return right.priority - left.priority
      return left.createdAt - right.createdAt
    })
}

export function parseWorldEvolutionResponse(rawText, options = {}) {
  const jsonText = extractBalancedJsonObject(rawText)
  if (!jsonText) {
    return {
      worldEventsMode: 'merge',
      worldEvents: [],
      characterUpdates: [],
      npcInteractions: [],
      operations: [],
      rawText: normalizeText(rawText)
    }
  }

  try {
    const parsed = JSON.parse(jsonText)
    const rawWorldEvents = Array.isArray(parsed?.worldEvents)
      ? parsed.worldEvents
      : Array.isArray(parsed?.events)
        ? parsed.events
        : []
    const rawCharacterUpdates = Array.isArray(parsed?.characterUpdates)
      ? parsed.characterUpdates
      : Array.isArray(parsed?.characters)
        ? parsed.characters
        : []
    const rawNpcInteractions = Array.isArray(parsed?.npcInteractions)
      ? parsed.npcInteractions
      : Array.isArray(parsed?.proactiveInteractions)
        ? parsed.proactiveInteractions
        : Array.isArray(parsed?.npcContacts)
          ? parsed.npcContacts
          : Array.isArray(parsed?.主动联系)
            ? parsed.主动联系
            : Array.isArray(parsed?.主动互动)
              ? parsed.主动互动
              : []
    const appliedOperations = applyWorldEvolutionOperations({
      existingWorldEvents: Array.isArray(options.existingWorldEvents) ? options.existingWorldEvents : [],
      operations: (
        parsed?.operations ??
        parsed?.ops ??
        parsed?.patches ??
        parsed?.变更操作 ??
        []
      )
    })

    const usesWorldEventOperations = appliedOperations.touchedWorldEvents
    const usesCharacterUpdateOperations = appliedOperations.touchedCharacterUpdates

    return {
      worldEventsMode: usesWorldEventOperations
        ? 'replace'
        : normalizeWorldEventsMode(
          parsed?.worldEventsMode ??
          parsed?.world_events_mode ??
          parsed?.eventsMode ??
          parsed?.eventMode ??
          parsed?.世界事件模式
        ),
      worldEvents: usesWorldEventOperations
        ? appliedOperations.worldEvents
        : normalizeWorldEventList(rawWorldEvents, {
          maxEvents: DEFAULT_WORLD_EVOLUTION_MAX_EVENTS
        }),
      characterUpdates: usesCharacterUpdateOperations
        ? appliedOperations.characterUpdates
        : rawCharacterUpdates
          .map((item, index) => normalizeCharacterActivity(item, index))
          .filter(Boolean),
      npcInteractions: normalizeWorldEvolutionNpcInteractions(rawNpcInteractions),
      operations: appliedOperations.operations,
      rawText: normalizeText(rawText)
    }
  } catch (error) {
    return {
      worldEventsMode: 'merge',
      worldEvents: [],
      characterUpdates: [],
      npcInteractions: [],
      operations: [],
      rawText: normalizeText(rawText),
      parseError: error
    }
  }
}

function buildWorldEventMergeKey(event) {
  const x = Number(event?.coordinates?.x)
  const y = Number(event?.coordinates?.y)
  return `${normalizeText(event?.name)}@${Number.isFinite(x) ? x : '?'}:${Number.isFinite(y) ? y : '?'}`
}

function buildWorldEventNameKey(event) {
  return normalizeText(event?.name, '').toLowerCase()
}

function buildWorldEventLocationSignature(event) {
  const region = normalizeText(event?.region, '').toLowerCase()
  const subRegion = normalizeText(event?.subRegion, '').toLowerCase()
  const detail = normalizeText(event?.detail, '').toLowerCase()
  const x = Number(event?.coordinates?.x)
  const y = Number(event?.coordinates?.y)
  return `${region}|${subRegion}|${detail}|${Number.isFinite(x) ? x : '?'}|${Number.isFinite(y) ? y : '?'}`
}

function findMatchingExistingWorldEvent(existingEvents = [], incomingEvent = {}) {
  const normalizedExisting = Array.isArray(existingEvents) ? existingEvents : []

  const incomingId = normalizeText(incomingEvent?.id, '')
  if (incomingId) {
    const matchedById = normalizedExisting.find(item => normalizeText(item?.id, '') === incomingId)
    if (matchedById) return matchedById
  }

  const incomingNameKey = buildWorldEventNameKey(incomingEvent)
  if (incomingNameKey) {
    const matchedByName = normalizedExisting.find(item => buildWorldEventNameKey(item) === incomingNameKey)
    if (matchedByName) return matchedByName
  }

  const incomingLocationSignature = buildWorldEventLocationSignature(incomingEvent)
  if (incomingLocationSignature) {
    const matchedByLocation = normalizedExisting.find(item => buildWorldEventLocationSignature(item) === incomingLocationSignature)
    if (matchedByLocation) return matchedByLocation
  }

  return null
}

export function mergeWorldEvolutionEvents(existingEvents = [], incomingEvents = [], mode = 'merge') {
  return mergeWorldEventLists(existingEvents, incomingEvents, {
    maxEvents: DEFAULT_WORLD_EVOLUTION_MAX_EVENTS,
    preserveUnmentioned: normalizeWorldEventsMode(mode) !== 'replace'
  })
}

export function mergeWorldEvolutionActivities(existingActivities = [], incomingActivities = []) {
  const mergedMap = new Map()

  ;(Array.isArray(existingActivities) ? existingActivities : []).forEach((activity, index) => {
    const normalized = normalizeCharacterActivity(activity, index)
    if (!normalized) return
    mergedMap.set(normalized.npcId, normalized)
  })

  ;(Array.isArray(incomingActivities) ? incomingActivities : []).forEach((activity, index) => {
    const normalized = normalizeCharacterActivity(activity, index)
    if (!normalized) return
    const previous = mergedMap.get(normalized.npcId)
    mergedMap.set(normalized.npcId, {
      ...(previous || {}),
      ...normalized,
      chronicles: applyChronicleOperations(
        previous?.chronicles,
        normalized.chronicleOperations,
        normalized.chronicles
      ),
      id: previous?.id || normalized.id,
      createdAt: previous?.createdAt || normalized.createdAt,
      updatedAt: Date.now()
    })
  })

  return Array.from(mergedMap.values())
    .sort((left, right) => Number(right.updatedAt || 0) - Number(left.updatedAt || 0))
    .slice(0, DEFAULT_WORLD_EVOLUTION_MAX_ACTIVITY_LOGS)
}
