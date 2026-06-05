import builtinWorldBookJson from '../../内置世界书预设/异界转生录默认内置世界书4.8_2026-05-31 (1).json'
import builtinPresetJson from '../../内置世界书预设/预设_预设_预设_【普赛克】异界转生录适配预设 5.2更新_2026-05-02 (1)_2026-05-05 (2)_2026-05-31 (1).json'
import builtinGeminiPresetJson from '../../预设_双人成行GEMIIN_小克_2026-06-03.json'

export const BUILTIN_WORLD_BOOK_ID = 'builtin_worldbook_yishijie_worldbook_1_5_fix4'
export const BUILTIN_WORLD_BOOK_VERSION = '4.8.1'
export const BUILTIN_PRESET_PACK_ID = 'builtin_preset_yishijie_psyche_5_2'
export const BUILTIN_PRESET_PACK_VERSION = '4.8.1'
export const BUILTIN_GEMINI_PRESET_PACK_ID = 'builtin_preset_gemiin_xiaoke_2026_06_03'
export const BUILTIN_GEMINI_PRESET_PACK_VERSION = '4.8.1'
export const BUILTIN_PRESET_PACK_IDS = [
  BUILTIN_PRESET_PACK_ID,
  BUILTIN_GEMINI_PRESET_PACK_ID
]
export const BUILTIN_THINKING_STRIP_REGEX = '<thinking>([\\s\\S]+?)</thinking>'

function clone(value, fallback = null) {
  try {
    return JSON.parse(JSON.stringify(value ?? fallback))
  } catch {
    return fallback
  }
}

function normalizeRegexScript(script = {}, index = 0) {
  const placement = Array.isArray(script.placement)
    ? script.placement.map(v => Number(v)).filter(v => Number.isFinite(v))
    : [2]
  const findRegex = script.findRegex ?? script.regex ?? ''
  const replaceString = script.replaceString ?? script.replacement ?? ''

  return {
    ...script,
    id: script.id || `builtin_regex_${index + 1}`,
    scriptName: script.scriptName || `Regex ${index + 1}`,
    findRegex: findRegex == null ? '' : String(findRegex),
    replaceString: replaceString == null ? '' : String(replaceString),
    trimStrings: Array.isArray(script.trimStrings) ? script.trimStrings : [],
    placement: placement.length > 0 ? [...new Set(placement)] : [2],
    disabled: script.disabled === true,
    markdownOnly: script.markdownOnly === true,
    promptOnly: script.promptOnly === true,
    runOnEdit: script.runOnEdit === true,
    substituteRegex: Number.isFinite(Number(script.substituteRegex)) ? Number(script.substituteRegex) : 0,
    minDepth: script.minDepth ?? null,
    maxDepth: script.maxDepth ?? null
  }
}

export function normalizeBuiltinThinkingStripRegexScripts(scripts = []) {
  return (Array.isArray(scripts) ? scripts : []).map((script) => {
    const scriptName = String(script?.scriptName || script?.name || '').trim()
    if (scriptName !== '去除思维') return script
    return {
      ...script,
      findRegex: BUILTIN_THINKING_STRIP_REGEX
    }
  })
}

function normalizePresetPrompts(json = {}) {
  const sourcePrompts = Array.isArray(json.prompts) ? json.prompts : []
  const promptById = new Map()

  sourcePrompts.forEach((prompt, index) => {
    const identifier = prompt.identifier || (prompt.name === 'Chat History' ? 'chatHistory' : `builtin_prompt_${index + 1}`)
    promptById.set(identifier, {
      name: prompt.name || 'Unnamed',
      role: prompt.role || 'system',
      content: prompt.content || '',
      identifier,
      injection_position: prompt.injection_position || 0,
      injection_depth: prompt.injection_depth || 0,
      enabled: prompt.enabled !== false
    })
  })

  const orderConfig = Array.isArray(json.prompt_order)
    ? json.prompt_order.find(item => item?.character_id === 100001 || item?.character_id === '100001') || json.prompt_order[0]
    : null
  const orderedPrompts = []

  if (orderConfig && Array.isArray(orderConfig.order)) {
    orderConfig.order.forEach((item) => {
      const identifier = item?.identifier
      if (!identifier || !promptById.has(identifier)) return
      const prompt = { ...promptById.get(identifier), enabled: item.enabled !== false }
      orderedPrompts.push(prompt)
      promptById.delete(identifier)
    })
  }

  const prompts = orderedPrompts.length
    ? [...orderedPrompts, ...promptById.values()]
    : [...promptById.values()]

  const hasChatHistory = prompts.some(prompt =>
    prompt.identifier === 'chatHistory' ||
    prompt.identifier === 'chat_history' ||
    prompt.name === 'Chat History'
  )

  if (!hasChatHistory) {
    prompts.push({
      name: 'Chat History',
      identifier: 'chatHistory',
      role: 'system',
      content: '',
      injection_position: 0,
      injection_depth: 0,
      enabled: true
    })
  }

  return prompts
}

export function isBuiltinPack(pack = {}) {
  const id = String(pack?.id || '').trim()
  return pack?.builtin === true || id === BUILTIN_WORLD_BOOK_ID || BUILTIN_PRESET_PACK_IDS.includes(id)
}

export function sortBuiltinFirst(list = []) {
  return [...(Array.isArray(list) ? list : [])].sort((a, b) => {
    const aBuiltin = isBuiltinPack(a) ? 0 : 1
    const bBuiltin = isBuiltinPack(b) ? 0 : 1
    if (aBuiltin !== bBuiltin) return aBuiltin - bBuiltin
    return Number(b.updatedAt || 0) - Number(a.updatedAt || 0)
  })
}

export function createBuiltinWorldBookPack() {
  const source = clone(builtinWorldBookJson, {})
  return {
    ...source,
    id: BUILTIN_WORLD_BOOK_ID,
    type: 'worldbook',
    name: source.name || '内置世界书',
    description: source.description || '',
    entries: Array.isArray(source.entries) ? source.entries : [],
    builtin: true,
    builtinLabel: '内置',
    builtinKind: 'worldbook',
    builtinVersion: BUILTIN_WORLD_BOOK_VERSION,
    builtinUserModified: false,
    originalData: source,
    createdAt: 1780233180000,
    updatedAt: 1780233180000
  }
}

function createBuiltinPresetPackFromJson(json, options = {}) {
  const source = clone(json, {})
  const regexSourceV1 = source?.extensions?.SPreset?.RegexBinding?.regexes
  const regexSourceV2 = source?.extensions?.regex_scripts
  const rawRegexScripts = (Array.isArray(regexSourceV1) && regexSourceV1.length > 0)
    ? regexSourceV1
    : (Array.isArray(regexSourceV2) ? regexSourceV2 : [])

  return {
    id: options.id,
    name: source.name || '内置预设',
    parameters: {
      temperature: source.temperature ?? 1,
      frequency_penalty: source.frequency_penalty ?? 0,
      presence_penalty: source.presence_penalty ?? 0,
      top_p: source.top_p ?? 1,
      top_k: source.top_k ?? 0,
      top_a: source.top_a ?? 1,
      min_p: source.min_p ?? 0,
      repetition_penalty: source.repetition_penalty ?? 1,
      max_tokens: source.openai_max_tokens ?? source.max_tokens ?? 4000,
      max_context: source.openai_max_context ?? source.context_length ?? 8192
    },
    prompts: normalizePresetPrompts(source),
    regex_scripts: normalizeBuiltinThinkingStripRegexScripts(rawRegexScripts.map((script, index) => normalizeRegexScript(script, index))),
    builtin: true,
    builtinLabel: '内置',
    builtinKind: 'preset',
    builtinVersion: options.version || BUILTIN_PRESET_PACK_VERSION,
    builtinUserModified: false,
    originalData: source,
    createdAt: options.createdAt || 1780233180000,
    updatedAt: options.updatedAt || options.createdAt || 1780233180000
  }
}

export function createBuiltinPresetPack() {
  return createBuiltinPresetPackFromJson(builtinPresetJson, {
    id: BUILTIN_PRESET_PACK_ID,
    version: BUILTIN_PRESET_PACK_VERSION,
    createdAt: 1780233180000
  })
}

export function createBuiltinGeminiPresetPack() {
  return createBuiltinPresetPackFromJson(builtinGeminiPresetJson, {
    id: BUILTIN_GEMINI_PRESET_PACK_ID,
    version: BUILTIN_GEMINI_PRESET_PACK_VERSION,
    createdAt: 1780473600000
  })
}

export function createBuiltinPresetPacks() {
  return [
    createBuiltinPresetPack(),
    createBuiltinGeminiPresetPack()
  ]
}

export function getBuiltinPresetPackFactory(id) {
  const packId = String(id || '').trim()
  if (packId === BUILTIN_PRESET_PACK_ID) return createBuiltinPresetPack
  if (packId === BUILTIN_GEMINI_PRESET_PACK_ID) return createBuiltinGeminiPresetPack
  return null
}

export function getBuiltinPresetPackVersion(id) {
  const packId = String(id || '').trim()
  if (packId === BUILTIN_GEMINI_PRESET_PACK_ID) return BUILTIN_GEMINI_PRESET_PACK_VERSION
  if (packId === BUILTIN_PRESET_PACK_ID) return BUILTIN_PRESET_PACK_VERSION
  return ''
}
