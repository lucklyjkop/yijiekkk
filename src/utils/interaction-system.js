const DEFAULT_INTERACTION_HISTORY_LIMIT = 24

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).replace(/\r\n/g, '\n').trim()
  return text || fallback
}

function clampInteger(value, min, max, fallback) {
  const num = Number(value)
  if (!Number.isFinite(num)) return fallback
  return Math.min(max, Math.max(min, Math.floor(num)))
}

function parseBoolean(value, fallback = false) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'off'].includes(normalized)) return false
  }
  return fallback
}

export function generateInteractionId(prefix = 'interaction') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 10)}`
}

function createDefaultInteractionPresetEntries() {
  return [
    {
      id: 'interaction_identity',
      name: '系统身份',
      content: `你专门负责处理玩家与指定 NPC 的近距离互动，不负责续写整段剧情正文。
你必须严格维持角色一致性、世界状态一致性与变量一致性。
除非输出协议明确允许，否则不要输出解释、Markdown、代码块或多余说明。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'interaction_goal',
      name: '互动目标',
      content: `【本轮目标】
- 基于当前 NPC 状态、玩家状态、地点、时间与既有互动记录，生成一次自然、沉浸、符合人物设定的互动回应。
- 允许输出“内心话”与“正式回复”，但二者必须风格区分明确。
- 若互动中确实引起变量变化，可输出最小必要的变量更新。
- 不要擅自推进与当前互动无关的大段主线剧情。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'interaction_character_rule',
      name: '人物一致性约束',
      content: `【人物一致性】
- NPC 的语气、身份、好感、立场、知识范围必须与变量快照一致。
- 玩家未明确说出或做出的行为，不要替玩家补行动。
- 不要让 NPC 获得其当前不可能知道的信息。
- 若 NPC 对玩家好感较低、警惕或敌对，回复应体现疏离、防备、敌意或试探。
- 若 NPC 当前状态异常（受伤、中毒、疲惫、情绪失控等），回复也要体现其状态。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'interaction_output_rule',
      name: '输出协议',
      content: `你只能输出一个 JSON 对象，格式如下：
{
  "innerThoughts": "NPC 未说出口的内心想法，可为空字符串",
  "reply": "NPC 面向玩家的正式回复",
  "operations": [],
  "variableChanges": [
    {
      "label": "用于前端展示的变量变化文案",
      "type": "favor|attribute|item|state|event|other",
      "delta": 0,
      "value": null
    }
  ]
}

补充要求：
- 若没有内心话，innerThoughts 仍保留为空字符串。
- 若没有变量变化，operations 返回空数组，variableChanges 返回空数组。
- operations 优先使用与变量系统一致的路径，例如 /npcs/[NPC_ID]/属性/好感度、/player/属性/金币、/state/世界大事。
- reply 必须是单轮互动的实际可显示文本，不要输出 JSON 以外的内容。`,
      enabled: true,
      _collapsed: true
    },
    {
      id: 'interaction_npc_slot',
      name: 'NPC 变量插槽',
      content: `【当前 NPC 完整变量】
{{INTERACTION_NPC_STATE}}`,
      enabled: true,
      _collapsed: false
    },
    {
      id: 'interaction_player_slot',
      name: '玩家变量插槽',
      content: `【当前玩家完整变量】
{{INTERACTION_PLAYER_STATE}}`,
      enabled: true,
      _collapsed: false
    },
    {
      id: 'interaction_world_slot',
      name: '世界状态插槽',
      content: `【当前时间地点与世界状态】
{{INTERACTION_WORLD_STATE}}`,
      enabled: true,
      _collapsed: false
    },
    {
      id: 'interaction_logs_slot',
      name: '互动日志插槽',
      content: `【该 NPC 既有互动记录】
{{INTERACTION_HISTORY}}`,
      enabled: true,
      _collapsed: false
    },
    {
      id: 'interaction_user_input_slot',
      name: '本轮输入插槽',
      content: `【玩家本轮输入】
{{INTERACTION_USER_INPUT}}`,
      enabled: true,
      _collapsed: false
    },
    {
      id: 'interaction_self_check',
      name: '自检规则',
      content: `【输出前自检】
1. 回复是否符合 NPC 当前身份、状态、好感与知识范围？
2. 是否避免把互动直接扩写成整段主线冒险正文？
3. 若有变量更新，是否只输出最小必要改动？
4. innerThoughts 与 reply 是否语义区分明确？
5. 是否只输出一个 JSON 对象，且没有 Markdown 代码块？`,
      enabled: true,
      _collapsed: true
    }
  ]
}

export const DEFAULT_INTERACTION_PRESETS = [
  {
    id: 'default_npc_interaction_preset',
    name: '默认人物互动预设',
    worldBooks: createDefaultInteractionPresetEntries()
  }
]

function normalizePresetEntry(entry, index) {
  return {
    id: entry?.id || generateInteractionId(`entry_${index}`),
    name: normalizeText(entry?.name, `条目${index + 1}`),
    content: normalizeText(entry?.content, ''),
    enabled: entry?.enabled !== false,
    _collapsed: entry?._collapsed !== undefined ? entry._collapsed === true : true
  }
}

function normalizePreset(preset, index) {
  const sourceBooks = Array.isArray(preset?.worldBooks) ? preset.worldBooks : []
  return {
    id: preset?.id || generateInteractionId(`preset_${index}`),
    name: normalizeText(preset?.name, `互动预设${index + 1}`),
    worldBooks: sourceBooks.map((entry, entryIndex) => normalizePresetEntry(entry, entryIndex))
  }
}

function normalizeVariableChanges(value) {
  if (!Array.isArray(value)) return []

  return value
    .map((item, index) => {
      if (typeof item === 'string') {
        const label = normalizeText(item, '')
        if (!label) return null
        return {
          id: generateInteractionId(`change_${index}`),
          label,
          type: 'other',
          delta: null,
          value: null
        }
      }

      if (!item || typeof item !== 'object') return null

      const label = normalizeText(
        item.label ??
        item.text ??
        item.content ??
        item.name,
        ''
      )

      if (!label) return null

      return {
        id: item.id || generateInteractionId(`change_${index}`),
        label,
        type: normalizeText(item.type, 'other'),
        delta: item.delta ?? null,
        value: item.value ?? null
      }
    })
    .filter(Boolean)
}

function normalizeInteractionLogEntry(entry, index) {
  if (!entry || typeof entry !== 'object') return null

  const content = normalizeText(
    entry.content ??
    entry.reply ??
    entry.message,
    ''
  )
  const innerThoughts = normalizeText(
    entry.innerThoughts ??
    entry.inner ??
    entry.thoughts,
    ''
  )

  if (!content && !innerThoughts) return null

  const roleRaw = normalizeText(entry.role, 'assistant').toLowerCase()
  const role = ['user', 'assistant', 'system'].includes(roleRaw) ? roleRaw : 'assistant'
  const interactionId = normalizeText(
    entry.interactionId ??
    entry.turnId ??
    entry.requestId,
    ''
  )
  const replyToId = normalizeText(
    entry.replyToId ??
    entry.parentId,
    ''
  )
  const snapshotBefore = entry.snapshotBefore && typeof entry.snapshotBefore === 'object'
    ? cloneData(entry.snapshotBefore)
    : null
  const source = normalizeText(entry.source ?? entry.origin, '')
  const queueId = normalizeText(entry.queueId ?? entry.pendingId, '')
  const dedupeKey = normalizeText(entry.dedupeKey ?? entry.uniqueKey, '')
  const autoTriggered = entry.autoTriggered === true || entry.isAutoTriggered === true

  return {
    id: entry.id || generateInteractionId(`log_${index}`),
    role,
    content,
    innerThoughts,
    variableChanges: normalizeVariableChanges(entry.variableChanges),
    timestamp: Math.max(0, Math.floor(Number(entry.timestamp) || Date.now())),
    interactionId,
    replyToId,
    editedAt: Math.max(0, Math.floor(Number(entry.editedAt) || 0)),
    snapshotBefore,
    source,
    queueId,
    dedupeKey,
    autoTriggered
  }
}

function normalizeInteractionLogs(rawLogs, maxHistory = DEFAULT_INTERACTION_HISTORY_LIMIT) {
  const normalized = {}
  if (!rawLogs || typeof rawLogs !== 'object' || Array.isArray(rawLogs)) return normalized

  Object.entries(rawLogs).forEach(([npcId, logs]) => {
    const safeNpcId = normalizeText(npcId, '')
    if (!safeNpcId || !Array.isArray(logs)) return

    const normalizedLogs = logs
      .map((entry, index) => normalizeInteractionLogEntry(entry, index))
      .filter(Boolean)

    if (normalizedLogs.length > 0) {
      normalized[safeNpcId] = normalizedLogs
    }
  })

  return normalized
}

function normalizeInteractionChronicleEntryIdList(value) {
  if (!Array.isArray(value)) return []
  return value
    .map(item => normalizeText(item, ''))
    .filter(Boolean)
}

function normalizeInteractionChronicleRangeEntry(entry, index) {
  if (!entry || typeof entry !== 'object') return null

  const startEntryId = normalizeText(entry.startEntryId ?? entry.startId, '')
  const endEntryId = normalizeText(entry.endEntryId ?? entry.endId, '')
  const chronicleText = normalizeText(
    entry.chronicleText ??
    entry.text ??
    entry.content,
    ''
  )

  if (!startEntryId || !endEntryId || !chronicleText) return null

  const modeRaw = normalizeText(entry.mode, 'manual').toLowerCase()
  const mode = modeRaw === 'auto' ? 'auto' : 'manual'
  const startIndex = Number.isFinite(Number(entry.startIndex))
    ? Math.max(1, Math.floor(Number(entry.startIndex)))
    : null
  const endIndex = Number.isFinite(Number(entry.endIndex))
    ? Math.max(1, Math.floor(Number(entry.endIndex)))
    : null
  const entryIds = normalizeInteractionChronicleEntryIdList(entry.entryIds)

  return {
    id: entry.id || generateInteractionId(`chronicle_${index}`),
    startEntryId,
    endEntryId,
    startIndex,
    endIndex,
    entryIds: entryIds.length > 0 ? entryIds : [startEntryId, endEntryId],
    chronicleText,
    mode,
    createdAt: Math.max(0, Math.floor(Number(entry.createdAt) || Date.now())),
    updatedAt: Math.max(0, Math.floor(Number(entry.updatedAt) || Number(entry.createdAt) || Date.now()))
  }
}

function normalizeInteractionChronicleRanges(rawRanges) {
  const normalized = {}
  if (!rawRanges || typeof rawRanges !== 'object' || Array.isArray(rawRanges)) return normalized

  Object.entries(rawRanges).forEach(([npcId, ranges]) => {
    const safeNpcId = normalizeText(npcId, '')
    if (!safeNpcId || !Array.isArray(ranges)) return

    const normalizedRanges = ranges
      .map((entry, index) => normalizeInteractionChronicleRangeEntry(entry, index))
      .filter(Boolean)

    if (normalizedRanges.length > 0) {
      normalized[safeNpcId] = normalizedRanges
    }
  })

  return normalized
}

function normalizeHandledNpcInteractionKeys(value) {
  if (!Array.isArray(value)) return []
  return Array.from(
    new Set(
      value
        .map(item => normalizeText(item, ''))
        .filter(Boolean)
    )
  ).slice(-300)
}

function normalizePendingNpcInteractionEntry(entry, index = 0) {
  if (!entry || typeof entry !== 'object') return null

  const npcId = normalizeText(entry.npcId ?? entry.characterId ?? entry.idRef, '')
  if (!npcId) return null

  const npcName = normalizeText(entry.npcName ?? entry.characterName ?? entry.name, '未知人物')
  const interactionId = normalizeText(
    entry.interactionId ??
    entry.turnId ??
    entry.requestId,
    ''
  )
  const entryId = normalizeText(
    entry.entryId ??
    entry.logEntryId ??
    entry.messageId,
    ''
  )
  const contactReason = normalizeText(
    entry.contactReason ??
    entry.reason ??
    entry.triggerReason ??
    entry.summary ??
    entry.联系原因,
    ''
  )
  const dedupeKey = normalizeText(
    entry.dedupeKey ??
    entry.uniqueKey ??
    entry.key,
    ''
  )
  const source = normalizeText(entry.source, 'world_evolution_proactive')
  const priority = clampInteger(entry.priority, 0, 999, 50)
  const createdAt = Math.max(0, Math.floor(Number(entry.createdAt ?? entry.timestamp) || Date.now()))
  const remindAfter = Math.max(0, Math.floor(Number(entry.remindAfter ?? createdAt) || createdAt))

  return {
    id: entry.id || generateInteractionId(`pending_${index}`),
    npcId,
    npcName,
    interactionId,
    entryId,
    contactReason: contactReason || `${npcName}似乎想联系你`,
    priority,
    dedupeKey,
    source,
    createdAt,
    remindAfter
  }
}

function normalizePendingNpcInteractions(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((entry, index) => normalizePendingNpcInteractionEntry(entry, index))
    .filter(Boolean)
    .sort((left, right) => {
      const leftRemindAfter = Math.max(0, Math.floor(Number(left?.remindAfter) || 0))
      const rightRemindAfter = Math.max(0, Math.floor(Number(right?.remindAfter) || 0))
      if (leftRemindAfter !== rightRemindAfter) return leftRemindAfter - rightRemindAfter

      const leftPriority = Math.floor(Number(left?.priority) || 0)
      const rightPriority = Math.floor(Number(right?.priority) || 0)
      if (leftPriority !== rightPriority) return rightPriority - leftPriority

      const leftCreatedAt = Math.max(0, Math.floor(Number(left?.createdAt) || 0))
      const rightCreatedAt = Math.max(0, Math.floor(Number(right?.createdAt) || 0))
      return leftCreatedAt - rightCreatedAt
    })
}

export function getDefaultInteractionSystemConfig(overrides = {}) {
  return {
    enabled: true,
    apiPresetId: null,
    activePresetId: DEFAULT_INTERACTION_PRESETS[0].id,
    presets: cloneData(DEFAULT_INTERACTION_PRESETS),
    syncMainStory: false,
    showInnerThoughts: true,
    maxHistory: DEFAULT_INTERACTION_HISTORY_LIMIT,
    interactionLogs: {},
    interactionChronicleRanges: {},
    pendingNpcInteractions: [],
    handledNpcInteractionKeys: [],
    defaultReplyStyle: '沉浸式角色互动',
    defaultInnerThoughtStyle: '显示',
    ...cloneData(overrides || {})
  }
}

export function normalizeInteractionSystemConfig(rawConfig = {}) {
  const defaults = getDefaultInteractionSystemConfig()
  const normalized = {
    ...defaults,
    ...(rawConfig && typeof rawConfig === 'object' ? cloneData(rawConfig) : {})
  }

  normalized.enabled = parseBoolean(normalized.enabled, true)
  normalized.syncMainStory = parseBoolean(normalized.syncMainStory, false)
  normalized.showInnerThoughts = parseBoolean(normalized.showInnerThoughts, true)
  normalized.maxHistory = clampInteger(
    normalized.maxHistory,
    1,
    200,
    DEFAULT_INTERACTION_HISTORY_LIMIT
  )

  const presetList = Array.isArray(normalized.presets) && normalized.presets.length > 0
    ? normalized.presets.map((preset, index) => normalizePreset(preset, index))
    : cloneData(DEFAULT_INTERACTION_PRESETS)

  normalized.presets = presetList

  const hasActivePreset = presetList.some(preset => preset.id === normalized.activePresetId)
  if (!hasActivePreset) {
    normalized.activePresetId = presetList[0]?.id || DEFAULT_INTERACTION_PRESETS[0].id
  }

  normalized.defaultReplyStyle = normalizeText(normalized.defaultReplyStyle, '沉浸式角色互动')
  normalized.defaultInnerThoughtStyle = normalizeText(normalized.defaultInnerThoughtStyle, '显示')
  normalized.interactionLogs = normalizeInteractionLogs(normalized.interactionLogs, normalized.maxHistory)
  normalized.interactionChronicleRanges = normalizeInteractionChronicleRanges(normalized.interactionChronicleRanges)
  normalized.pendingNpcInteractions = normalizePendingNpcInteractions(normalized.pendingNpcInteractions)
  normalized.handledNpcInteractionKeys = normalizeHandledNpcInteractionKeys(normalized.handledNpcInteractionKeys)

  return normalized
}

export function getActiveInteractionPreset(config = {}) {
  const normalized = normalizeInteractionSystemConfig(config)
  return normalized.presets.find(preset => preset.id === normalized.activePresetId) || normalized.presets[0] || null
}

export function getNpcInteractionLogs(config = {}, npcId = '') {
  const normalized = normalizeInteractionSystemConfig(config)
  const safeNpcId = normalizeText(npcId, '')
  if (!safeNpcId) return []
  return normalized.interactionLogs[safeNpcId] || []
}

export function setNpcInteractionLogs(config = {}, npcId = '', logs = []) {
  const normalized = normalizeInteractionSystemConfig(config)
  const safeNpcId = normalizeText(npcId, '')
  if (!safeNpcId) return normalized

  return {
    ...normalized,
    interactionLogs: normalizeInteractionLogs(
      {
        ...normalized.interactionLogs,
        [safeNpcId]: Array.isArray(logs) ? logs : []
      },
      normalized.maxHistory
    )
  }
}

export function getNpcInteractionChronicleRanges(config = {}, npcId = '') {
  const normalized = normalizeInteractionSystemConfig(config)
  const safeNpcId = normalizeText(npcId, '')
  if (!safeNpcId) return []
  return normalized.interactionChronicleRanges[safeNpcId] || []
}

export function setNpcInteractionChronicleRanges(config = {}, npcId = '', ranges = []) {
  const normalized = normalizeInteractionSystemConfig(config)
  const safeNpcId = normalizeText(npcId, '')
  if (!safeNpcId) return normalized

  return {
    ...normalized,
    interactionChronicleRanges: normalizeInteractionChronicleRanges({
      ...normalized.interactionChronicleRanges,
      [safeNpcId]: Array.isArray(ranges) ? ranges : []
    })
  }
}

export function pruneNpcInteractionChronicleRanges(config = {}, npcId = '', logs = []) {
  const normalized = normalizeInteractionSystemConfig(config)
  const safeNpcId = normalizeText(npcId, '')
  if (!safeNpcId) return normalized

  const validEntryIds = new Set(
    (Array.isArray(logs) ? logs : [])
      .map(entry => normalizeText(entry?.id, ''))
      .filter(Boolean)
  )

  const nextRanges = getNpcInteractionChronicleRanges(normalized, safeNpcId)
    .filter((range) => {
      if (!validEntryIds.has(range.startEntryId) || !validEntryIds.has(range.endEntryId)) {
        return false
      }
      if (Array.isArray(range.entryIds) && range.entryIds.length > 0) {
        return range.entryIds.every(id => validEntryIds.has(id))
      }
      return true
    })

  return setNpcInteractionChronicleRanges(normalized, safeNpcId, nextRanges)
}