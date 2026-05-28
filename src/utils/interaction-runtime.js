import {
  generateInteractionId,
  getActiveInteractionPreset,
  normalizeInteractionSystemConfig
} from './interaction-system'

function cloneData(value) {
  return JSON.parse(JSON.stringify(value))
}

function normalizeText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).replace(/\r\n/g, '\n').trim()
  return text || fallback
}

function stringifyJsonBlock(value, fallback = '无') {
  if (value === undefined || value === null) return fallback
  try {
    return JSON.stringify(value, null, 2)
  } catch (error) {
    return fallback
  }
}

function replacePlaceholders(text, replacements = {}) {
  let result = String(text ?? '')
  Object.entries(replacements).forEach(([key, value]) => {
    result = result.split(key).join(String(value ?? ''))
  })
  return result
}

function normalizeRole(role) {
  const normalized = normalizeText(role, 'assistant').toLowerCase()
  if (['user', 'assistant', 'system'].includes(normalized)) return normalized
  return 'assistant'
}

function normalizeInteractionChangeEntry(item, index = 0) {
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
}

function normalizeInteractionChangeList(value) {
  if (!Array.isArray(value)) return []
  return value
    .map((item, index) => normalizeInteractionChangeEntry(item, index))
    .filter(Boolean)
}

function formatChangeListForPrompt(changes = []) {
  const normalized = normalizeInteractionChangeList(changes)
  if (normalized.length === 0) return '无变量变化'
  return normalized
    .map(change => `- [${change.type || 'other'}] ${change.label}`)
    .join('\n')
}

export function formatInteractionHistoryForPrompt(logs = []) {
  const safeLogs = Array.isArray(logs) ? logs : []
  if (safeLogs.length === 0) return '暂无历史互动记录。'

  return safeLogs
    .map((entry, index) => {
      const role = normalizeRole(entry?.role)
      const roleLabel = role === 'user'
        ? '玩家'
        : role === 'system'
          ? '系统'
          : 'NPC'
      const content = normalizeText(entry?.content, '（空）')
      const innerThoughts = normalizeText(entry?.innerThoughts, '')
      const changesText = formatChangeListForPrompt(entry?.variableChanges)

      const lines = [
        `### 第${index + 1}条`,
        `身份: ${roleLabel}`,
        `内容: ${content}`
      ]

      if (innerThoughts && role !== 'user') {
        lines.push(`内心话: ${innerThoughts}`)
      }

      if (changesText !== '无变量变化') {
        lines.push(`变量变化:\n${changesText}`)
      }

      return lines.join('\n')
    })
    .join('\n\n')
}

function buildWorldStateBlock(variableState = {}) {
  const safeState = variableState && typeof variableState === 'object' ? variableState : {}
  return {
    time: safeState.time ?? null,
    location: safeState.location ?? null,
    state: safeState.state ?? {}
  }
}

function buildNpcPromptState(character = {}, variableState = {}, npcId = '') {
  const safeState = variableState && typeof variableState === 'object' ? variableState : {}
  const stateNpc = safeState?.npcs?.[npcId]
  if (stateNpc && typeof stateNpc === 'object') {
    return cloneData(stateNpc)
  }

  if (character && typeof character === 'object') {
    const cloned = cloneData(character)
    if (cloned.portraitUrl) delete cloned.portraitUrl
    return cloned
  }

  return {}
}

export function buildInteractionPromptPayload(options = {}) {
  const {
    interactionConfig,
    character = {},
    variableState = {},
    interactionLogs = [],
    userInput = ''
  } = options

  const normalizedConfig = normalizeInteractionSystemConfig(interactionConfig)
  const preset = getActiveInteractionPreset(normalizedConfig)
  const npcId = normalizeText(character?.id ?? character?.姓名 ?? character?.name, '')
  const npcState = buildNpcPromptState(character, variableState, npcId)
  const playerState = cloneData(variableState?.player || {})
  const worldState = buildWorldStateBlock(variableState)
  const historyText = formatInteractionHistoryForPrompt(interactionLogs)

  const replacements = {
    '{{INTERACTION_NPC_STATE}}': stringifyJsonBlock(npcState, '{}'),
    '{{NPC_STATE}}': stringifyJsonBlock(npcState, '{}'),
    '{{INTERACTION_PLAYER_STATE}}': stringifyJsonBlock(playerState, '{}'),
    '{{PLAYER_STATE}}': stringifyJsonBlock(playerState, '{}'),
    '{{INTERACTION_WORLD_STATE}}': stringifyJsonBlock(worldState, '{}'),
    '{{WORLD_STATE}}': stringifyJsonBlock(worldState, '{}'),
    '{{INTERACTION_HISTORY}}': historyText,
    '{{HISTORY}}': historyText,
    '{{INTERACTION_USER_INPUT}}': normalizeText(userInput, '（空输入）'),
    '{{USER_INPUT}}': normalizeText(userInput, '（空输入）'),
    '{{NPC_ID}}': npcId || 'unknown_npc',
    '{{NPC_NAME}}': normalizeText(character?.姓名 ?? character?.name, '未知人物')
  }

  const promptBlocks = (preset?.worldBooks || [])
    .filter(entry => entry?.enabled !== false)
    .map(entry => replacePlaceholders(entry.content, replacements))
    .map(block => block.trim())
    .filter(Boolean)

  const promptText = promptBlocks.join('\n\n')

  return {
    config: normalizedConfig,
    preset,
    npcId,
    npcState,
    playerState,
    worldState,
    historyText,
    promptText,
    messages: [
      {
        role: 'system',
        content: promptText
      },
      {
        role: 'user',
        content: normalizeText(userInput, '（空输入）')
      }
    ]
  }
}

function extractBalancedJsonObject(text) {
  const source = String(text ?? '')
  const start = source.indexOf('{')
  if (start === -1) return ''

  let depth = 0
  let inString = false
  let isEscaped = false

  for (let index = start; index < source.length; index += 1) {
    const char = source[index]

    if (inString) {
      if (isEscaped) {
        isEscaped = false
      } else if (char === '\\') {
        isEscaped = true
      } else if (char === '"') {
        inString = false
      }
      continue
    }

    if (char === '"') {
      inString = true
      continue
    }

    if (char === '{') {
      depth += 1
      continue
    }

    if (char === '}') {
      depth -= 1
      if (depth === 0) {
        return source.slice(start, index + 1)
      }
    }
  }

  return ''
}

function inferChangeTypeFromPath(path = '') {
  const safePath = normalizeText(path, '')
  if (!safePath) return 'other'
  if (safePath.includes('好感')) return 'favor'
  if (safePath.includes('物品') || safePath.includes('inventory') || safePath.includes('背包')) return 'item'
  if (safePath.includes('世界大事') || safePath.includes('worldEvents')) return 'event'
  if (safePath.includes('属性')) return 'attribute'
  if (safePath.includes('状态') || safePath.includes('state')) return 'state'
  return 'other'
}

function summarizeOperationLabel(operation = {}) {
  const op = normalizeText(operation?.op, 'replace')
  const path = normalizeText(operation?.path, '')
  const value = operation?.value

  if (!path) return '变量已更新'

  if (path.includes('好感')) {
    return op === 'remove'
      ? '好感相关记录已移除'
      : `好感度变更为 ${value ?? '新值'}`
  }

  if (path.includes('世界大事') || path.includes('worldEvents')) {
    if (op === 'add') return '世界大事已新增'
    if (op === 'remove') return '世界大事已移除'
    return '世界大事已更新'
  }

  if (path.includes('物品') || path.includes('inventory') || path.includes('背包')) {
    const itemName = normalizeText(value?.名称 ?? value?.name ?? value, '')
    if (op === 'add') return itemName ? `获得物品：${itemName}` : '物品已新增'
    if (op === 'remove') return itemName ? `失去物品：${itemName}` : '物品已移除'
    return itemName ? `物品已更新：${itemName}` : '物品已更新'
  }

  const pathParts = path.split('/').filter(Boolean)
  const fieldName = pathParts[pathParts.length - 1] || '变量'
  if (op === 'add') return `${fieldName} 已新增`
  if (op === 'remove') return `${fieldName} 已移除`
  return `${fieldName} 已更新`
}

function inferChangesFromOperations(operations = []) {
  if (!Array.isArray(operations)) return []

  return operations
    .map((operation, index) => {
      if (!operation || typeof operation !== 'object') return null
      return {
        id: generateInteractionId(`change_${index}`),
        label: summarizeOperationLabel(operation),
        type: inferChangeTypeFromPath(operation.path),
        delta: null,
        value: operation.value ?? null
      }
    })
    .filter(Boolean)
}

export function parseInteractionResponse(rawText) {
  const jsonText = extractBalancedJsonObject(rawText)
  if (!jsonText) {
    return {
      innerThoughts: '',
      reply: normalizeText(rawText, ''),
      operations: [],
      variableChanges: [],
      rawText: normalizeText(rawText, ''),
      parseError: new Error('未找到可解析的 JSON 对象')
    }
  }

  try {
    const parsed = JSON.parse(jsonText)
    const operations = Array.isArray(parsed?.operations)
      ? parsed.operations
      : Array.isArray(parsed?.ops)
        ? parsed.ops
        : Array.isArray(parsed?.variablePatch)
          ? parsed.variablePatch
          : []

    const variableChanges = normalizeInteractionChangeList(
      Array.isArray(parsed?.variableChanges)
        ? parsed.variableChanges
        : Array.isArray(parsed?.changes)
          ? parsed.changes
          : []
    )

    return {
      innerThoughts: normalizeText(
        parsed?.innerThoughts ??
        parsed?.thoughts ??
        parsed?.inner,
        ''
      ),
      reply: normalizeText(
        parsed?.reply ??
        parsed?.content ??
        parsed?.message,
        ''
      ),
      operations,
      variableChanges: variableChanges.length > 0
        ? variableChanges
        : inferChangesFromOperations(operations),
      rawText: normalizeText(rawText, '')
    }
  } catch (error) {
    return {
      innerThoughts: '',
      reply: normalizeText(rawText, ''),
      operations: [],
      variableChanges: [],
      rawText: normalizeText(rawText, ''),
      parseError: error
    }
  }
}