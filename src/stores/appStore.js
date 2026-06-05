import { defineStore } from 'pinia'
import { ref, computed, toRaw } from 'vue'
import { useVariableSystem } from '../composables/useVariableSystem'
import { db } from '../utils/db'
import { getDefaultInteractionSystemConfig, normalizeInteractionSystemConfig } from '../utils/interaction-system'
import { defaultMapData } from '../utils/mapData'
import { createDefaultNarrativePromptTemplates, normalizeNarrativePromptTemplates } from '../utils/memory-prompts'
import { getDefaultWorldEvolutionConfig, normalizeWorldEvolutionConfig } from '../utils/world-evolution'
import { createDefaultAgentAssistantConfig, normalizeAgentAssistantConfig } from '../utils/agent-assistant'
import { createDefaultTextColorizationSettings, normalizeTextColorizationSettings } from '../utils/text-colorization'
import {
  createDefaultDlcVariableDesign,
  createDefaultDlcVariablePromptPreset,
  normalizeDlcVariableDesign,
  normalizeDlcVariablePromptPreset
} from '../utils/dlc-variable-design'
import { normalizeStoryBookPromptSettings, STORYBOOK_PROMPT_TEMPLATE_FORCE_RESET_VERSION } from '../utils/storybook-utils'
import { BUILTIN_PRESET_PACK_IDS, BUILTIN_WORLD_BOOK_ID } from '../utils/builtin-packs'


function createDefaultMemorySystemConfig() {
  return {
    enabled: true,
    mode: 'compiled_context_v1',
    bankScope: 'per_save',
    memoryMode: 'full',
    protocol: {
      recentTurnPairs: 3,
      minRecentTurnPairs: 2,
      maxRecentTurnPairs: 5,
      compiledContextTokenBudget: -1,
      injectAsSystemBlock: true,
      titleReplacementStrategy: 'title_to_summary',
      retrievalSummaryBudget: -1,
      retrievalExcerptBudget: -1
    },
    writePipeline: {
      trigger: 'post_assistant_turn',
      minBatchTurns: 1,
      maxBatchTurns: -1,
      minWriteScore: 0.68,
      dedupeWindow: 24,
      variableOverlapPolicy: 'prefer_variable_system',
      apiPresetId: null,
      summaryApiPresetId: null,
      conflictJudgeApiPresetId: null,
      saveSummaryAfterIngest: true,
      conflictJudgeEnabled: false,
      retryCount: 2,
      retryDelayMs: 1200
    },
    retrieval: {
      useEmbedding: true,
      useRerank: true,
      useQueryRewrite: true,
      useGraphExpand: true,
      vectorFallbackEnabled: false,
      eventCandidateCount: 24,
      eventTopK: 6,
      entityTopK: 4,
      archiveTopK: 2,
      queryRewriteApiPresetId: null,
      rerankApiPresetId: null,
      rerankLlmApiPresetId: null,
      plannerApiPresetId: null,
      plannerEnabled: true,
      plannerReturnsTitlesOnly: true,
      plannerAutoReplaceEnabled: true,
      plannerCandidateLimit: 200,
      plannerTitleOnlyLimit: -1,
      multiRoundEnabled: false,
      multiRoundMaxRounds: 3,
      keywordRecallThreshold: 50 // 百分比，默认 50%
    },
    compiler: {
      sceneBudget: 120,
      threadBudget: 220,
      stateBudget: 220,
      relationBudget: 120,
      eventBudget: 320,
      entityBudget: 180,
      archiveBudget: 120,
      dedupeEnabled: true
    },
    retention: {
      archiveResolvedThreadsAfter: 6,
      archiveColdEventsAfter: 20,
      agingMultiplier: 2,
      maxHotEventCards: 200,
      checkpointInterval: 12
    },
    narrativePromptTemplates: createDefaultNarrativePromptTemplates(),
    debug: {
      enabled: true,
      maxLogs: 200
    },

    // 长程向量事实层：现在是新记忆系统的召回组件，不再属于旧摘要链
    apiPresetId: null,
    summaryApiPresetId: null,
    retrievalApiPresetId: null,
    vectorEnabled: false,
    vectorExtractInterval: 3,
    vectorRetrieveMode: 'bi_encoder',
    vectorRetrieveCandidateCount: 12,
    vectorRetrieveTopK: 3,
    vectorScoreThreshold: 0.3,
    vectorQueryContextWindow: 6,
    vectorRetrieveUseContextQuery: true,
    vectorRetrieveUseEntityQuery: true,
    vectorRetrieveDuplicateWindow: 6,
    vectorRetrieveMinImportance: 1,
    vectorRetrieveMaxPerType: 1,
    semanticRetrieveEnabled: false,
    vectorRetrieveEnhanceEnabled: false,
    vectorRetrieveEnhanceApiPresetId: null,
    vectorExtractApiPresetId: null,
    vectorApiUrl: '',
    vectorApiKey: '',
    vectorApiModel: 'text-embedding-3-small',
    vectorRerankApiUrl: '',
    vectorRerankApiKey: '',
    vectorRerankModel: '',
    vectorRerankUseLlmFallback: true,
    vectorRerankLlmApiPresetId: null
  }
}

function normalizeMemorySystemConfig(memorySystem = {}) {
  const defaults = createDefaultMemorySystemConfig()
  const safeConfig = memorySystem && typeof memorySystem === 'object' && !Array.isArray(memorySystem) ? memorySystem : {}
  const safeRetrievalConfig = safeConfig.retrieval && typeof safeConfig.retrieval === 'object' && !Array.isArray(safeConfig.retrieval)
    ? safeConfig.retrieval
    : {}
  const hasLegacyQueryRerankPreset = Object.prototype.hasOwnProperty.call(safeRetrievalConfig, 'rerankLlmApiPresetId')
  const hasLegacyVectorFallbackPreset = Object.prototype.hasOwnProperty.call(safeConfig, 'vectorRerankLlmApiPresetId')
  const safeMigrations = safeConfig._migrations && typeof safeConfig._migrations === 'object' && !Array.isArray(safeConfig._migrations)
    ? safeConfig._migrations
    : {}

  const normalizedMemoryMode = String(safeConfig.memoryMode || defaults.memoryMode || 'full').trim().toLowerCase() === 'simple'
    ? 'simple'
    : 'full'

  const rawKeywordRecallThreshold = Number(safeRetrievalConfig.keywordRecallThreshold)
  let safeKeywordRecallThreshold = defaults.retrieval.keywordRecallThreshold
  if (Number.isFinite(rawKeywordRecallThreshold)) {
    if (rawKeywordRecallThreshold >= 0 && rawKeywordRecallThreshold <= 100) {
      safeKeywordRecallThreshold = Math.floor(rawKeywordRecallThreshold)
    }
  }

  const hasPlannerCandidateLimit = Object.prototype.hasOwnProperty.call(safeRetrievalConfig, 'plannerCandidateLimit')
  const rawPlannerCandidateLimit = Number(safeRetrievalConfig.plannerCandidateLimit)
  const shouldMigratePlannerCandidateLimitDefault200 = safeMigrations.plannerCandidateLimitDefault200 !== true && (
    !hasPlannerCandidateLimit ||
    (Number.isFinite(rawPlannerCandidateLimit) && Math.floor(rawPlannerCandidateLimit) === 100)
  )
  const migratedPlannerCandidateLimit = shouldMigratePlannerCandidateLimitDefault200
    ? defaults.retrieval.plannerCandidateLimit
    : (Number.isFinite(rawPlannerCandidateLimit) && rawPlannerCandidateLimit > 0)
      ? Math.floor(rawPlannerCandidateLimit)
      : defaults.retrieval.plannerCandidateLimit
  const shouldForceResetNarrativePromptTemplates = safeMigrations.forceDefaultNarrativePromptTemplates_20260427 !== true

  const normalized = {
    ...defaults,
    ...safeConfig,
    memoryMode: normalizedMemoryMode,
    protocol: {
      ...defaults.protocol,
      ...(safeConfig.protocol && typeof safeConfig.protocol === 'object' && !Array.isArray(safeConfig.protocol) ? safeConfig.protocol : {})
    },
    writePipeline: {
      ...defaults.writePipeline,
      ...(safeConfig.writePipeline && typeof safeConfig.writePipeline === 'object' && !Array.isArray(safeConfig.writePipeline) ? safeConfig.writePipeline : {})
    },
    retrieval: {
      ...defaults.retrieval,
      ...safeRetrievalConfig,
      vectorFallbackEnabled: safeRetrievalConfig.vectorFallbackEnabled ?? safeConfig.vectorEnabled ?? defaults.retrieval.vectorFallbackEnabled,
      keywordRecallThreshold: safeKeywordRecallThreshold,
      plannerCandidateLimit: migratedPlannerCandidateLimit
    },
    compiler: {
      ...defaults.compiler,
      ...(safeConfig.compiler && typeof safeConfig.compiler === 'object' && !Array.isArray(safeConfig.compiler) ? safeConfig.compiler : {})
    },
    retention: {
      ...defaults.retention,
      ...(safeConfig.retention && typeof safeConfig.retention === 'object' && !Array.isArray(safeConfig.retention) ? safeConfig.retention : {})
    },
    debug: {
      ...defaults.debug,
      ...(safeConfig.debug && typeof safeConfig.debug === 'object' && !Array.isArray(safeConfig.debug) ? safeConfig.debug : {})
    },
    _migrations: {
      ...safeMigrations,
      plannerCandidateLimitDefault200: true,
      forceDefaultNarrativePromptTemplates_20260427: true
    },
    narrativePromptTemplates: shouldForceResetNarrativePromptTemplates
      ? createDefaultNarrativePromptTemplates()
      : normalizeNarrativePromptTemplates(safeConfig.narrativePromptTemplates)
  }

  // 顶层 apiPresetId 作为“记忆系统默认 API”兜底；
  // 细分热态同步与检索链路优先读取各自子字段。
  if (!normalized.apiPresetId && normalized.writePipeline.apiPresetId) {
    normalized.apiPresetId = normalized.writePipeline.apiPresetId
  }
  if (!normalized.writePipeline.summaryApiPresetId && normalized.summaryApiPresetId) {
    normalized.writePipeline.summaryApiPresetId = normalized.summaryApiPresetId
  }
  if (!normalized.retrieval.plannerApiPresetId && normalized.retrievalApiPresetId) {
    normalized.retrieval.plannerApiPresetId = normalized.retrievalApiPresetId
  }
  if (!normalized.retrieval.queryRewriteApiPresetId && normalized.vectorRetrieveEnhanceApiPresetId) {
    normalized.retrieval.queryRewriteApiPresetId = normalized.vectorRetrieveEnhanceApiPresetId
  }
  if (!hasLegacyQueryRerankPreset && !normalized.retrieval.rerankLlmApiPresetId && normalized.vectorRerankLlmApiPresetId) {
    normalized.retrieval.rerankLlmApiPresetId = normalized.vectorRerankLlmApiPresetId
  }
  if (!normalized.vectorRetrieveEnhanceApiPresetId && normalized.retrieval.queryRewriteApiPresetId) {
    normalized.vectorRetrieveEnhanceApiPresetId = normalized.retrieval.queryRewriteApiPresetId
  }
  if (!hasLegacyVectorFallbackPreset && !normalized.vectorRerankLlmApiPresetId && normalized.retrieval.rerankLlmApiPresetId) {
    normalized.vectorRerankLlmApiPresetId = normalized.retrieval.rerankLlmApiPresetId
  }
  if (normalized.vectorRetrieveEnhanceEnabled === true && normalized.semanticRetrieveEnabled !== true) {
    normalized.semanticRetrieveEnabled = true
  }
  if (normalized.semanticRetrieveEnabled === true && normalized.vectorRetrieveEnhanceEnabled !== true) {
    normalized.vectorRetrieveEnhanceEnabled = true
  }
  if (normalized.retrieval.vectorFallbackEnabled === true && normalized.vectorEnabled !== true) {
    normalized.vectorEnabled = true
  }
  if (normalized.vectorEnabled === true && normalized.retrieval.vectorFallbackEnabled !== true) {
    normalized.retrieval.vectorFallbackEnabled = true
  }

  if (normalized.memoryMode === 'simple') {
    normalized.vectorEnabled = false
    normalized.retrieval.vectorFallbackEnabled = false
    normalized.semanticRetrieveEnabled = false
    normalized.vectorRetrieveEnhanceEnabled = false
    normalized.retrieval.useEmbedding = false
    normalized.retrieval.useQueryRewrite = false
    normalized.retrieval.useRerank = false
  } else {
    // 简单模式会把若干运行期开关强制写成 false。
    // 切回满血模式后，至少要恢复“热态编译对象候选精排”能力，
    // 否则旧配置会把 useRerank 永久残留为 false，表现为满血模式也不再触发对象候选精排。
    normalized.retrieval.useRerank = defaults.retrieval.useRerank
  }

  normalized.retrieval.plannerEnabled = normalized.retrieval?.plannerEnabled !== false
  const agingMultiplier = Number(normalized.retention?.agingMultiplier)
  normalized.retention.agingMultiplier = Number.isFinite(agingMultiplier)
    ? Math.min(12, Math.max(1, agingMultiplier))
    : 2

  return normalized
}

function createDefaultThemeConfig() {
  return {
    mode: 'dark', // 'dark' | 'light'
    fontFamily: "'Courier New', 'Consolas', 'SF Pro Display', 'Noto Sans SC', monospace",
    uiScale: 100, // 百分比
    adventureHtmlRenderEnabled: true,
    adventureFocusRenderEnabled: false,
    adventureInlineIconRenderEnabled: true,
    ...createDefaultTextColorizationSettings()
  }
}

function normalizeThemeConfig(theme = {}) {
  const safeTheme = theme && typeof theme === 'object' && !Array.isArray(theme) ? theme : {}
  return {
    ...createDefaultThemeConfig(),
    ...safeTheme,
    ...normalizeTextColorizationSettings(safeTheme)
  }
}

function normalizeRateLimitPerMinuteValue(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return -1
  const intVal = Math.floor(num)
  return intVal > 0 ? intVal : -1
}

function createDefaultMainApiConfig() {
  return {
    provider: 'openai',
    stream: true,
    context_size: 1000000,
    max_tokens: 8000,
    temperature: 0.7,
    top_p: 1.0,
    top_k: 40,
    frequency_penalty: 0,
    presence_penalty: 0,
    web_search: false,
    reasoning_effort: '',
    rateLimitPerMinute: -1,
    providers: {
      openai: {
        url: '',
        useProxy: false,
        proxyUrl: '',
        proxyPassword: '',
        key: '',
        model: ''
      },
      google: {
        url: '',
        useProxy: false,
        proxyUrl: '',
        proxyPassword: '',
        key: '',
        model: ''
      },
      deepseek: {
        url: '',
        useProxy: false,
        proxyUrl: '',
        proxyPassword: '',
        key: '',
        model: ''
      }
    }
  }
}

function normalizeMainApiConfig(mainApi = {}) {
  const defaults = createDefaultMainApiConfig()
  const safeMainApi = mainApi && typeof mainApi === 'object' && !Array.isArray(mainApi) ? mainApi : {}
  const safeProviders = safeMainApi.providers && typeof safeMainApi.providers === 'object' && !Array.isArray(safeMainApi.providers)
    ? safeMainApi.providers
    : {}
  const legacyGoogleUrl = 'https://generativelanguage.googleapis.com/v1beta/openai'
  const officialGoogleBaseUrl = 'https://generativelanguage.googleapis.com/v1beta'

  return {
    ...defaults,
    ...safeMainApi,
    stream: safeMainApi.stream !== false,
    web_search: safeMainApi.web_search === true,
    rateLimitPerMinute: normalizeRateLimitPerMinuteValue(safeMainApi.rateLimitPerMinute),
    providers: Object.keys(defaults.providers).reduce((result, providerId) => {
      const rawProvider = safeProviders[providerId]
      result[providerId] = {
        ...defaults.providers[providerId],
        ...(rawProvider && typeof rawProvider === 'object' && !Array.isArray(rawProvider) ? rawProvider : {})
      }

      if (providerId === 'google' && result[providerId].url === legacyGoogleUrl) {
        result[providerId].url = officialGoogleBaseUrl
      }

      return result
    }, {})
  }
}

function createDefaultComfyWorkflowConfig() {
  return {
    mode: 'preset',
    primaryFormat: '',
    primaryData: null,
    apiPrompt: null,
    uiWorkflow: null,
    summaryItems: [],
    meta: {
      source: '',
      fileName: '',
      updatedAt: 0,
      nodeCount: 0,
      samplerCount: 0,
      formatLabel: '',
      editorUrl: '',
      dirty: false
    }
  }
}

function normalizeComfyWorkflowConfig(config = {}) {
  const safeConfig = config && typeof config === 'object' && !Array.isArray(config) ? config : {}
  const defaults = createDefaultComfyWorkflowConfig()

  return {
    ...defaults,
    ...safeConfig,
    primaryData: cloneSerializable(safeConfig.primaryData, null),
    apiPrompt: cloneSerializable(safeConfig.apiPrompt, null),
    uiWorkflow: cloneSerializable(safeConfig.uiWorkflow, null),
    summaryItems: Array.isArray(safeConfig.summaryItems) ? cloneSerializable(safeConfig.summaryItems, []) : [],
    meta: {
      ...defaults.meta,
      ...(safeConfig.meta && typeof safeConfig.meta === 'object' && !Array.isArray(safeConfig.meta) ? safeConfig.meta : {})
    }
  }
}

function normalizeStoryImageUcPreset(value, fallback = 4) {
  if (value === null || value === undefined || value === '') return fallback
  if (typeof value === 'number' && Number.isFinite(value)) {
    const intValue = Math.floor(value)
    return intValue >= 0 && intValue <= 4 ? intValue : fallback
  }

  const text = String(value).trim().toLowerCase()
  const presetMap = {
    heavy: 0,
    light: 1,
    furry: 2,
    human: 3,
    none: 4
  }

  if (Object.prototype.hasOwnProperty.call(presetMap, text)) {
    return presetMap[text]
  }

  const numeric = Number(text)
  if (Number.isFinite(numeric)) {
    const intValue = Math.floor(numeric)
    return intValue >= 0 && intValue <= 4 ? intValue : fallback
  }

  return fallback
}

function createDefaultStoryImageConfig() {
  return {
    engine: 'nai',
    apiKey: '',
    comfyUrl: 'http://localhost:8188',
    comfyModel: '',
    comfySampler: '',
    comfyScheduler: '',
    comfyVae: '',
    comfyLoras: [],
    comfyPositivePrompt: '',
    comfyNegativePrompt: '',
    comfyWorkflow: createDefaultComfyWorkflowConfig(),
    model: 'nai-diffusion-4-5-curated',
    resolution: 'portrait',
    customWidth: 832,
    customHeight: 1216,
    sampler: 'k_euler_ancestral',
    steps: 28,
    scale: 5,
    positivePrompt: '',
    negativePrompt: '',
    varietyPlus: false,
    cfgRescale: 0,
    qualityToggle: true,
    ucPreset: 4,
    seed: 0,
    noiseSchedule: 'karras',
    characterPrompts: [],
    openaiCompatibleProvider: 'openai',
    openaiCompatibleApiUrl: 'https://api.openai.com/v1',
    openaiCompatibleApiKey: '',
    openaiCompatibleModel: '',
    openaiCompatiblePositivePrompt: '',
    openaiCompatibleNegativePrompt: '',
    inlineImageEnabled: false,
    inlineImageRegex: 'image###([\\s\\S]+?)###',
    autoClickImageGen: false,
    characterPortraitEnabled: false,
    characterPortraitAutoUpdateEnabled: false,
    characterPortraitPromptTemplate: '',
    characterPortraitApiPresetId: ''
  }
}

function normalizeStoryImageConfig(config = {}) {
  const safeConfig = config && typeof config === 'object' && !Array.isArray(config) ? config : {}
  const defaults = createDefaultStoryImageConfig()
  return {
    ...defaults,
    ...safeConfig,
    ucPreset: normalizeStoryImageUcPreset(safeConfig.ucPreset, defaults.ucPreset),
    comfyLoras: Array.isArray(safeConfig.comfyLoras) ? cloneSerializable(safeConfig.comfyLoras, []) : [],
    characterPrompts: Array.isArray(safeConfig.characterPrompts) ? cloneSerializable(safeConfig.characterPrompts, []) : [],
    comfyWorkflow: normalizeComfyWorkflowConfig(safeConfig.comfyWorkflow)
  }
}

const BUILTIN_DLC_ID = 'builtin_yishijie_core'
const DLC_RUNTIME_PACK_PREFIX = 'dlc_runtime'

function cloneSerializable(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('克隆可序列化数据失败，将回退到原值:', error)
    return fallback ?? value
  }
}

function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function isBuiltinDlcId(id) {
  return String(id ?? '').trim() === BUILTIN_DLC_ID
}

function createSafeDlcRuntimeIdPart(value = '', fallback = 'item') {
  return String(value || fallback)
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
    || fallback
}

function createDlcRuntimePackId(type, dlcId) {
  const safeType = createSafeDlcRuntimeIdPart(type, 'preset')
  const safeId = createSafeDlcRuntimeIdPart(dlcId, 'active')
  return `${DLC_RUNTIME_PACK_PREFIX}_${safeType}_${safeId}`
}

function stripDlcRuntimePresetNamePrefix(value = '') {
  return String(value || '')
    .trim()
    .replace(/^\u3010(?:DLC|\u5b58\u6863DLC)\u3011.*?\u00b7/u, '')
    .trim()
}

function getPromptNpcCategory(npc = {}) {
  return String(
    npc?.人物分类 ??
    npc?.category ??
    npc?.在场状态 ??
    npc?.登场状态 ??
    '在场'
  ).trim() || '在场'
}

function collectSurroundingNpcNamesFromState(state = null) {
  const npcs = state?.npcs && typeof state.npcs === 'object' ? state.npcs : {}
  const targetCategories = new Set(['在场', '离场', '重点'])

  return Array.from(new Set(
    Object.entries(npcs)
      .map(([id, npc]) => {
        if (!npc || typeof npc !== 'object') return ''
        if (!targetCategories.has(getPromptNpcCategory(npc))) return ''
        return String(npc?.姓名 || npc?.name || id || '').trim()
      })
      .filter(Boolean)
  ))
}

function createDefaultDlcDifficultyList() {
  return [
    { id: 'easy', name: '简单', description: '适合初学者，资源丰富，敌人较弱，轻松体验剧情。', points: 100, expMultiplier: 0.5, order: 10, isDefault: false },
    { id: 'normal', name: '普通', description: '标准的异世界体验，平衡的挑战与回报。', points: 70, expMultiplier: 1.0, order: 20, isDefault: true },
    { id: 'hard', name: '困难', description: '资源匮乏，强敌环伺，需要精打细算才能生存。', points: 40, expMultiplier: 1.5, order: 30, isDefault: false },
    { id: 'master', name: '大师', description: '极高难度的挑战，只有真正的勇者才能通关。', points: 10, expMultiplier: 2.0, order: 40, isDefault: false },
    { id: 'honor', name: '荣誉', description: '只有一条命。死亡即结束，铭刻你的传奇。', points: 0, expMultiplier: 10.0, order: 50, isDefault: false }
  ]
}

function createDlcWorldBookUid(prefix = 'wb') {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`
}

function normalizeDlcWorldBookKeys(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value
      .split(/\r?\n|[,，|｜]/)
      .map(item => item.trim())
      .filter(Boolean)
  }
  return []
}

function resolveDlcWorldBookKeyAliases(...values) {
  for (const value of values) {
    const normalized = normalizeDlcWorldBookKeys(value)
    if (normalized.length > 0) return normalized
  }
  return []
}

/**
 * 标准化单个世界书条目，对齐 SillyTavern World Info 字段。
 *
 * 关键设计：
 * 1. 主关键词为空时，条目自动视为常驻模式；这与世界书设置页的编辑语义保持一致。
 * 2. 若存在主关键词，则是否勾选 constant 仅作为标记保留；真正扫描时仍需命中关键词。
 * 3. 关键词字段 key/keysecondary/exclude_key 严格遵守传入值，
 *    传入空数组就保持空数组，不再 fallback 到旧别名字段。
 *    (调用方 savePackData 在保存前已把 keysStr -> key 处理好；
 *     这里再 fallback 反而会让"清空关键词"的修改被旧值覆盖，
 *     导致用户看到"关键词不能删除"。)
 * 4. 补齐酒馆所有扫描相关字段：matchWholeWords/caseSensitive/
 *    selectiveLogic/scanDepth/useProbability/group/groupWeight/
 *    useGroupScoring/sticky/cooldown/delay/role 等，
 *    缺省值与酒馆保持一致。
 *
 * @param {object} rawEntry 原始条目（可能来自导入 JSON、旧版数据或新建）
 * @returns {object} 规范化后的条目
 */
function normalizeDlcWorldBookEntry(rawEntry = {}) {
  const safeEntry = isPlainObject(rawEntry) ? rawEntry : {}
  const fallbackUid = createDlcWorldBookUid('entry')

  // ---- 关键词三件套：严格 resolve，不做"自动 constant"转换 ----
  const key = resolveDlcWorldBookKeyAliases(
    safeEntry.key,
    safeEntry.keys,
    safeEntry.keywords,
    safeEntry.keysStr
  )
  const keysecondary = resolveDlcWorldBookKeyAliases(
    safeEntry.keysecondary,
    safeEntry.secondary_keys,
    safeEntry.secondaryKeys,
    safeEntry.secondaryKeysStr
  )
  const excludeKey = resolveDlcWorldBookKeyAliases(
    safeEntry.exclude_key,
    safeEntry.excludeKeys,
    safeEntry.exclude_keys,
    safeEntry.excludeKeysStr
  )

  // ---- 数值兜底 ----
  const toNumber = (value, fallback) => {
    const n = Number(value)
    return Number.isFinite(n) ? n : fallback
  }

  const probability = Math.max(0, Math.min(100, toNumber(safeEntry.probability, 100)))

  // ---- selectiveLogic: 0 AND_ANY / 1 NOT_ALL / 2 NOT_ANY / 3 AND_ALL ----
  const selectiveLogic = (() => {
    const n = toNumber(safeEntry.selectiveLogic, 0)
    return [0, 1, 2, 3].includes(n) ? n : 0
  })()

  // ---- 启用状态：disable=true 显式禁用；否则看 enabled (默认 true) ----
  // 历史兼容：旧版保存路径可能把 enabled / disable 写成互相矛盾的组合
  // （例如 enabled=true 但 disable=true）。出现冲突时优先相信显式的
  // enabled，这样旧数据里“曾被重新打开但未生效”的条目可以自动恢复。
  const hasExplicitEnabled = typeof safeEntry.enabled === 'boolean'
  const hasExplicitDisable = typeof safeEntry.disable === 'boolean'
  const enabled = hasExplicitEnabled && hasExplicitDisable && safeEntry.enabled === safeEntry.disable
    ? safeEntry.enabled
    : (safeEntry.disable === true ? false : safeEntry.enabled !== false)

  // ---- 是否常驻：严格按用户填的来，不再"内容非空就强制常驻" ----
  // 历史 bug 一次性迁移：旧版 normalize / DLC 编辑器会把
  // "无关键词 + 有内容" 的关键词模式条目错误地标记为 constant=true，
  // 导致世界书在使用时把这类条目当成常驻无条件全部注入，看起来
  // 跟"常驻模式"一样把所有条目都发出去。即使用户后来补填了关键词，
  // 由于扫描引擎对 constant=true 直接跳过关键词检查，这些条目仍会
  // 被无差别注入。
  //
  // 安全判定：只要条目里残留有「旧别名字段」(keys/keywords/keysStr)
  // 且 `constant=true`，就认为它来自旧版数据、非用户在新 UI 下主动
  // 勾选的常驻。新版保存只写权威字段 `key`、不再写 keys/keywords/
  // keysStr 等别名，因此真正用户在新 UI 下主动勾选的常驻条目不会
  // 带这些别名，不会被误伤。
  let constant = safeEntry.constant === true
  if (constant && !safeEntry.__wb_constant_migrated_v2) {
    const hadLegacyKeywordAlias = (
      safeEntry.keys !== undefined ||
      safeEntry.keywords !== undefined ||
      safeEntry.keysStr !== undefined
    )
    if (hadLegacyKeywordAlias) {
      // 旧 bug 写进来的"伪常驻"，纠正为关键词模式
      constant = false
    }
  }

  // ---- 是否启用次级关键词检测：严格按用户填的来 ----
  const selective = safeEntry.selective === true

  return {
    uid: String(safeEntry.uid || safeEntry.id || fallbackUid).trim() || fallbackUid,
    comment: String(safeEntry.comment || safeEntry.name || '').trim() || '未命名条目',
    content: String(safeEntry.content ?? ''),

    // 关键词
    key,
    keysecondary,
    exclude_key: excludeKey,

    // 触发模式
    constant,
    selective,
    selectiveLogic,

    // 匹配规则（默认 false=大小写不敏感、不强制全词）
    caseSensitive: safeEntry.caseSensitive === true,
    matchWholeWords: safeEntry.matchWholeWords === true,

    // 注入位置与排序
    order: toNumber(safeEntry.order, 100),
    position: toNumber(safeEntry.position, 0),
    depth: toNumber(safeEntry.depth, 4),
    role: toNumber(safeEntry.role, 0),

    // 概率
    probability,
    useProbability: safeEntry.useProbability !== false,

    // 启用状态
    enabled,
    disable: !enabled,

    // 扫描深度（0/未设 = 跟随全局；>0 = 只看最近 N 条消息）
    scanDepth: (() => {
      const raw = safeEntry.scanDepth
      if (raw === null || raw === undefined || raw === '') return null
      const n = Number(raw)
      return Number.isFinite(n) && n >= 0 ? n : null
    })(),

    // 递归
    excludeRecursion: safeEntry.excludeRecursion === true,
    preventRecursion: safeEntry.preventRecursion === true,
    delayUntilRecursion: safeEntry.delayUntilRecursion === true,

    // 分组
    group: String(safeEntry.group || '').trim(),
    groupOverride: safeEntry.groupOverride === true,
    groupWeight: toNumber(safeEntry.groupWeight, 100),
    useGroupScoring: safeEntry.useGroupScoring === true,

    // 时间效应
    sticky: Math.max(0, toNumber(safeEntry.sticky, 0)),
    cooldown: Math.max(0, toNumber(safeEntry.cooldown, 0)),
    delay: Math.max(0, toNumber(safeEntry.delay, 0)),

    // 自动化
    automationId: String(safeEntry.automationId || '').trim(),

    // 迁移标记：保存后下次读取时不再重复迁移（避免误伤之后用户主动改动）
    __wb_constant_migrated_v2: true
  }
}

// 模块级默认剧情书提示词工厂（被 createDefaultStoryBookSettings / normalizeStoryBookGraph 使用）
function createDefaultStoryBookGenerationPromptTemplate() {
  return `你是一位专业的互动叙事架构师。请根据以下提供的「剧情原文」与「启用的世界书」，生成一份结构化的长篇互动剧情大纲。

═══════════════════════════════════════
【剧情原文】
{{剧情原文}}

【启用的世界书】
{{启用世界书}}
═══════════════════════════════════════

▌一、核心叙事规范

1. 人称与视角
   - 严禁在剧情节点中使用「你」「我」「我们」等第一/第二人称代词。
   - 所有描述必须使用角色名、称号、代称或第三人称（如「主角」「冒险者」「少年」等）。
   - 节点内容应采用客观叙述视角，像一位旁观的编年史记录者在书写事件经过。

2. 推进方式
   - 剧情必须以「时间节点 + 具体事件 + 引入/遭遇角色」三要素来推进，而非抽象地罗列主题或情绪。
   - 每个剧情节点应清晰描述：什么时间发生了什么事、在哪里发生、哪些角色参与或被引入。
   - 事件描述需要有具体细节，不能只是「发生了一场战斗」这样的一句话概括，至少包含起因、关键转折、结果或悬念。

3. 大纲体裁
   - 采用「剧情大纲」体裁，每个节点 100-300 字左右，描述该阶段的主要事件、环境氛围、角色状态变化。
   - 不要写成聊天对白脚本，不要写成流水账式的行动清单，也不要只写一句话梗概。
   - 节点标题应简洁有力，如「黎明前的密谈」「古堡地下的祭坛」「雨夜追逐」等场景化命名。

▌二、节奏与张力控制

4. 叙事节奏的呼吸感
   - 严禁全程高压节奏。剧情线必须有「张弛有度」的节奏设计：
     · 紧张事件（战斗、追逐、对峙、危机）之后，必须安排缓冲节点（休整、探索、日常互动、情报收集、角色对话）。
     · 建议遵循「起承转合」的基本韵律：每 3-4 个节点为一个小叙事单元，包含铺垫→发展→高潮→收束。
   - 不要让主角连续遭遇 3 个以上的突发危机事件——这会导致叙事疲劳。
   - 穿插以下类型的「低强度节点」来调节节奏：
     · 角色之间的日常互动或深入交谈（建立/加深关系）
     · 对新地点、新文化、新势力的探索与了解
     · 情报收集、线索整理、策略规划
     · 修炼/训练/准备阶段（体现角色成长）
     · 回忆、独白、心理变化（但以第三人称叙述）

5. 悬念与伏笔
   - 在前期节点中埋下至少 2-3 个伏笔或未解之谜，在中后期节点逐步揭示。
   - 每个叙事单元结束时应留有一个小悬念或转折，驱动读者/玩家想了解下一步发展。

▌三、分支结构设计

6. 主线与支线关系
   - 主线是贯穿始终的核心冲突线，必须有清晰的起因、发展、高潮和（至少一个可能的）结局方向
   - 可以围绕一件影响全局的大事展开主线，例如异界位面入侵、王都政变、灾厄扩散、遗物现世、宗门战争、神谕失控；但必须在大事推进过程中穿插小事，如调查、误会、交易、护送、修整、角色互动、支线委托、情报交换、资源争夺。
   - 支线应承担以下功能中的一项或多项：
     · 扩展世界观——展示原文和世界书中提及的地点、势力、历史
     · 补充情报——为主线推进提供关键信息或资源
     · 深化角色关系——引入新角色或加深与现有角色的羁绊
     · 制造变数——提供可能改变主线走向的机会或风险
   - 支线不应写成与主线完全无关的独立故事，必须在某个节点与主线产生关联。

7. 分支选择
   - 分支选择不能像选项一样是固定的选择，应该是更宏观的方向，不同的方向导向事情向不同的结局/分支发展。
   - 分支汇聚时要自然，不要强行让所有支线硬性合流到同一个节点。

8. 节点数量与连线
   - 总计生成 12-20 个剧情节点（含序章和至少 1 个结局方向节点）。
   - 保证至少 2-3 条可走的路线（主线 + 支线扩展），形成有实际分歧意义的图谱。
   - 每个节点的后续推进连线不超过 3 条，避免选择爆炸。

▌四、世界书整合

9. 世界书元素融入
   - 优先保留剧情原文中的核心设定。在不冲突的前提下，积极吸收世界书中的：
     · 地点名称与地理特征
     · 势力/阵营/组织及其关系
     · 重要 NPC 及其性格与动机
     · 特殊规则、禁忌、魔法体系或科技设定
     · 历史事件与传说
   - 当剧情原文较短或信息不足时，可根据世界书补足合理的事件过渡和背景描述，但不能凭空捏造与世界书矛盾的设定。

▌五、输出格式

请严格按以下 JSON 格式输出（不要包含 markdown 代码块标记）：
{
  "nodes": [
    {
      "id": "唯一ID",
      "title": "节点标题（场景化命名）",
      "content": "节点内容（100-300字的剧情大纲描述）",
      "nodeRole": "start|main|branch_side|branch_main|ending",
      "choiceLabel": "从上一个节点到达此处时的选择描述",
      "tags": ["相关标签"]
    }
  ],
  "edges": [
    {
      "from": "起始节点ID",
      "to": "目标节点ID",
      "edgeRole": "main|side|branch_main|hidden",
      "choiceText": "玩家看到的选择描述"
    }
  ]
}

nodeRole 说明：start=序章/起点，main=主线节点，branch_side=支线节点，branch_main=分支主线，ending=结局方向
edgeRole 说明：main=主线推进，side=支线扩展，branch_main=分支主线推进，hidden=隐藏分支（需满足特定条件）`
}

function createDefaultStoryBookSettings() {
  return {
    apiPresetId: null,
    storySourceText: '',
    generationPromptTemplate: createDefaultStoryBookGenerationPromptTemplate(),
    sendSourceCount: 6,
    judgeInterval: 2,
    spoilerGuardEnabled: true
  }
}

function createDefaultStoryBookRuntime() {
  return {
    currentNodeId: '',
    visitedNodeIds: [],
    lastEvaluatedAt: 0,
    evaluationTurnCounter: 0,
    lastInjectedNodeIds: []
  }
}

function normalizeStoryBookNode(rawNode = {}) {
  const safeNode = isPlainObject(rawNode) ? rawNode : {}
  const fallbackId = createDlcWorldBookUid('story_node')
  return {
    id: String(safeNode.id || fallbackId).trim() || fallbackId,
    title: String(safeNode.title || safeNode.name || '').trim() || '未命名剧情节点',
    content: String(safeNode.content ?? safeNode.description ?? ''),
    nodeRole: String(safeNode.nodeRole || safeNode.type || 'main').trim() || 'main',
    spoilerLevel: Number.isFinite(Number(safeNode.spoilerLevel)) ? Number(safeNode.spoilerLevel) : 0,
    choiceLabel: String(safeNode.choiceLabel || '').trim(),
    tags: Array.isArray(safeNode.tags) ? safeNode.tags.map(tag => String(tag || '').trim()).filter(Boolean) : [],
    x: Number.isFinite(Number(safeNode.x)) ? Number(safeNode.x) : 0,
    y: Number.isFinite(Number(safeNode.y)) ? Number(safeNode.y) : 0,
    enabled: safeNode.enabled !== false
  }
}

function normalizeStoryBookEdge(rawEdge = {}) {
  const safeEdge = isPlainObject(rawEdge) ? rawEdge : {}
  const fallbackId = createDlcWorldBookUid('story_edge')
  return {
    id: String(safeEdge.id || fallbackId).trim() || fallbackId,
    from: String(safeEdge.from || safeEdge.source || '').trim(),
    to: String(safeEdge.to || safeEdge.target || '').trim(),
    edgeRole: String(safeEdge.edgeRole || safeEdge.type || 'main').trim() || 'main',
    conditionText: String(safeEdge.conditionText || safeEdge.condition || '').trim(),
    choiceText: String(safeEdge.choiceText || safeEdge.label || '').trim(),
    priority: Number.isFinite(Number(safeEdge.priority)) ? Number(safeEdge.priority) : 0
  }
}

function normalizeStoryBookGraph(rawGraph = {}) {
  const safeGraph = isPlainObject(rawGraph) ? rawGraph : {}
  const nodes = Array.isArray(safeGraph.nodes) ? safeGraph.nodes.map(node => normalizeStoryBookNode(node)) : []
  const edges = Array.isArray(safeGraph.edges) ? safeGraph.edges.map(edge => normalizeStoryBookEdge(edge)) : []
  const rootNodeId = String(safeGraph.rootNodeId || nodes[0]?.id || '').trim()
  const normalizedSettings = {
    ...createDefaultStoryBookSettings(),
    ...(isPlainObject(safeGraph.settings) ? safeGraph.settings : {})
  }

  normalizedSettings.storySourceText = String(normalizedSettings.storySourceText || '').trim()
  if (!String(normalizedSettings.generationPromptTemplate || '').trim()) {
    normalizedSettings.generationPromptTemplate = createDefaultStoryBookGenerationPromptTemplate()
  }
  
  // 强制刷新/规范化提示词设置
  const finalSettings = normalizeStoryBookPromptSettings(normalizedSettings)

  return {
    nodes,
    edges,
    rootNodeId,
    settings: finalSettings,
    runtime: {
      ...createDefaultStoryBookRuntime(),
      ...(isPlainObject(safeGraph.runtime) ? safeGraph.runtime : {}),
      visitedNodeIds: Array.isArray(safeGraph.runtime?.visitedNodeIds)
        ? [...new Set(safeGraph.runtime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
        : [],
      lastInjectedNodeIds: Array.isArray(safeGraph.runtime?.lastInjectedNodeIds)
        ? [...new Set(safeGraph.runtime.lastInjectedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
        : []
    }
  }
}

function normalizeDlcWorldBookPack(rawPack = {}) {
  const safePack = isPlainObject(rawPack) ? rawPack : {}
  const fallbackId = createDlcWorldBookUid('dlc_worldbook')
  const type = String(safePack.type || 'worldbook').trim().toLowerCase() === 'storybook'
    ? 'storybook'
    : 'worldbook'

  return {
    id: String(safePack.id || fallbackId).trim() || fallbackId,
    type,
    name: String(safePack.name || safePack.title || '').trim() || (type === 'storybook' ? '未命名剧情书' : '未命名世界书'),
    description: String(safePack.description || '').trim(),
    createdAt: Number(safePack.createdAt || 0) || 0,
    updatedAt: Number(safePack.updatedAt || 0) || 0,
    builtin: safePack.builtin === true,
    builtinLabel: String(safePack.builtinLabel || '').trim(),
    builtinKind: String(safePack.builtinKind || '').trim(),
    builtinVersion: String(safePack.builtinVersion || '').trim(),
    builtinUserModified: safePack.builtinUserModified === true,
    originalData: isPlainObject(safePack.originalData) ? cloneSerializable(safePack.originalData, {}) : undefined,
    entries: type === 'storybook'
      ? []
      : (Array.isArray(safePack.entries) ? safePack.entries.map(entry => normalizeDlcWorldBookEntry(entry)) : []),
    storyGraph: type === 'storybook'
      ? normalizeStoryBookGraph(safePack.storyGraph || safePack.graph || {})
      : normalizeStoryBookGraph({})
  }
}

function normalizeDlcPresetPack(rawPack = null) {
  if (!isPlainObject(rawPack)) return null

  const safePack = rawPack
  const safeParameters = isPlainObject(safePack.parameters) ? safePack.parameters : {}
  const fallbackId = createDlcWorldBookUid('dlc_preset')

  const readNumber = (value, fallback) => {
    const numeric = Number(value)
    return Number.isFinite(numeric) ? numeric : fallback
  }

  return {
    id: String(safePack.id || fallbackId).trim() || fallbackId,
    name: String(safePack.name || safePack.title || '').trim() || '未命名预设',
    createdAt: Number(safePack.createdAt || 0) || 0,
    updatedAt: Number(safePack.updatedAt || 0) || 0,
    parameters: {
      temperature: readNumber(safeParameters.temperature, 1),
      frequency_penalty: readNumber(safeParameters.frequency_penalty, 0),
      presence_penalty: readNumber(safeParameters.presence_penalty, 0),
      top_p: readNumber(safeParameters.top_p, 1),
      top_k: readNumber(safeParameters.top_k, 0),
      top_a: readNumber(safeParameters.top_a, 1),
      min_p: readNumber(safeParameters.min_p, 0),
      repetition_penalty: readNumber(safeParameters.repetition_penalty, 1),
      max_tokens: readNumber(safeParameters.max_tokens, 4000),
      max_context: readNumber(safeParameters.max_context, 8192)
    },
    prompts: Array.isArray(safePack.prompts) ? cloneSerializable(safePack.prompts, []) : [],
    regex_scripts: Array.isArray(safePack.regex_scripts) ? cloneSerializable(safePack.regex_scripts, []) : []
  }
}

function resolveDefaultDlcVariablePromptPreset() {
  try {
    const variableSystem = useVariableSystem()
    const basePreset = Array.isArray(variableSystem.DEFAULT_PRESET_DATA)
      ? cloneSerializable(variableSystem.DEFAULT_PRESET_DATA[0], null)
      : null
    return createDefaultDlcVariablePromptPreset(basePreset)
  } catch (error) {
    console.warn('获取默认 DLC 变量提示词预设失败，将回退为空预设:', error)
    return createDefaultDlcVariablePromptPreset()
  }
}

function createBuiltinDlcPack() {
  return {
    id: BUILTIN_DLC_ID,
    name: '异界转生录',
    title: '异界转生录',
    subtitle: '原典启程',
    description: '内置原版流程。未应用自定义 DLC 时，开始新游戏将继续走原版创建链路。',
    author: '异世界',
    version: '1.0.0',
    isBuiltin: true,
    editable: false,
    deletable: false,
    exportable: true,
    createdAt: 0,
    updatedAt: 0,
    cover: {
      theme: 'holy-book',
      tilt: -8,
      accent: '#d4a853',
      emblem: 'fas fa-book-open',
      image: '',
      embossText: 'YI SHI JIE'
    },
    data: {
      difficulties: createDefaultDlcDifficultyList(),
      eras: [],
      races: [],
      talents: [],
      mapPack: {
        id: 'default_map_pack',
        name: '异界转生录大世界地图',
        description: '异界转生录缝合大世界默认出生地地图。',
        mapData: cloneSerializable(defaultMapData, defaultMapData)
      },
      worldBookPacks: [],
      presetPack: null,
      variableDesign: createDefaultDlcVariableDesign(),
      variablePromptPreset: resolveDefaultDlcVariablePromptPreset(),
      settings: {
        useOriginalFlow: true,
        creationVisualPreset: 'start-game',
        editorVisualPreset: 'settings-panel'
      }
    }
  }
}

function normalizeDlcBackgroundDesign(raw = {}) {
  const safe = raw && typeof raw === 'object' && !Array.isArray(raw) ? raw : {}
  const safeStartScreen = safe.startScreen && typeof safe.startScreen === 'object' ? safe.startScreen : {}
  const safeInGame = safe.inGame && typeof safe.inGame === 'object' ? safe.inGame : {}
  return {
    startScreen: {
      desktopBg: String(safeStartScreen.desktopBg || '').trim(),
      mobileBg: String(safeStartScreen.mobileBg || '').trim(),
      titleImage: String(safeStartScreen.titleImage || '').trim()
    },
    inGame: {
      backgroundImage: String(safeInGame.backgroundImage || '').trim()
    }
  }
}

function normalizeDlcPack(rawPack = {}) {
  const safePack = isPlainObject(rawPack) ? rawPack : {}
  const safeData = isPlainObject(safePack.data) ? safePack.data : {}
  const safeCover = isPlainObject(safePack.cover) ? safePack.cover : {}
  const safeMapPack = isPlainObject(safeData.mapPack) ? safeData.mapPack : {}
  const normalizedId = String(safePack.id || '').trim()
  const normalizedName = String(safePack.name || safePack.title || '').trim() || '未命名DLC'
  const builtin = safePack.isBuiltin === true || isBuiltinDlcId(normalizedId)
  const defaultVariableDesign = createDefaultDlcVariableDesign()
  const defaultVariablePromptPreset = resolveDefaultDlcVariablePromptPreset()

  return {
    id: normalizedId,
    name: normalizedName,
    title: String(safePack.title || normalizedName).trim() || normalizedName,
    subtitle: String(safePack.subtitle || '').trim() || 'DLC BOOK',
    description: String(safePack.description || '').trim(),
    author: String(safePack.author || '玩家自制').trim() || '玩家自制',
    version: String(safePack.version || '1.0.0').trim() || '1.0.0',
    isBuiltin: builtin,
    editable: builtin ? false : safePack.editable !== false,
    deletable: builtin ? false : safePack.deletable !== false,
    exportable: safePack.exportable !== false,
    createdAt: Number(safePack.createdAt || 0) || 0,
    updatedAt: Number(safePack.updatedAt || 0) || 0,
    cover: {
      theme: String(safeCover.theme || '').trim() || 'book',
      tilt: Number.isFinite(Number(safeCover.tilt)) ? Number(safeCover.tilt) : -6,
      accent: String(safeCover.accent || '').trim() || '#d4a853',
      emblem: String(safeCover.emblem || '').trim() || 'fas fa-book',
      image: String(safeCover.image || '').trim(),
      embossText: String(safeCover.embossText || safePack.title || normalizedName).trim() || normalizedName
    },
    data: {
      difficulties: Array.isArray(safeData.difficulties) ? cloneSerializable(safeData.difficulties, []) : createDefaultDlcDifficultyList(),
      eras: Array.isArray(safeData.eras) ? cloneSerializable(safeData.eras, []) : [],
      races: Array.isArray(safeData.races) ? cloneSerializable(safeData.races, []) : [],
      talents: Array.isArray(safeData.talents) ? cloneSerializable(safeData.talents, []) : [],
      mapPack: {
        id: String(safeMapPack.id || '').trim() || 'default_map_pack',
        name: String(safeMapPack.name || '').trim() || '异界转生录大世界地图',
        description: String(safeMapPack.description || '').trim(),
        mapData: cloneSerializable(safeMapPack.mapData, cloneSerializable(defaultMapData, defaultMapData))
      },
      worldBookPacks: Array.isArray(safeData.worldBookPacks)
        ? safeData.worldBookPacks.map(pack => normalizeDlcWorldBookPack(pack))
        : [],
      presetPack: normalizeDlcPresetPack(safeData.presetPack),
      variableDesign: normalizeDlcVariableDesign(safeData.variableDesign || defaultVariableDesign),
      variablePromptPreset: normalizeDlcVariablePromptPreset(safeData.variablePromptPreset, defaultVariablePromptPreset),
      backgroundDesign: normalizeDlcBackgroundDesign(safeData.backgroundDesign),
      settings: {
        useOriginalFlow: safeData.settings?.useOriginalFlow !== false,
        creationVisualPreset: String(safeData.settings?.creationVisualPreset || 'start-game').trim() || 'start-game',
        editorVisualPreset: String(safeData.settings?.editorVisualPreset || 'settings-panel').trim() || 'settings-panel'
      }
    }
  }
}

function toApiUsagePositiveInt(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) return 0
  return Math.round(numeric)
}

function createDefaultSaveApiUsageStats() {
  return {
    version: 1,
    updatedAt: 0,
    models: {}
  }
}

function normalizeSaveApiUsageTaskEntry(rawTask = {}) {
  const safeTask = rawTask && typeof rawTask === 'object' && !Array.isArray(rawTask) ? rawTask : {}
  return {
    calls: toApiUsagePositiveInt(safeTask.calls),
    totalTokens: toApiUsagePositiveInt(safeTask.totalTokens),
    lastCalledAt: toApiUsagePositiveInt(safeTask.lastCalledAt)
  }
}

function normalizeSaveApiUsageStats(rawStats = null) {
  const safeStats = rawStats && typeof rawStats === 'object' && !Array.isArray(rawStats) ? rawStats : {}
  const rawModels = safeStats.models && typeof safeStats.models === 'object' && !Array.isArray(safeStats.models)
    ? safeStats.models
    : {}
  const normalizedModels = {}

  Object.entries(rawModels).forEach(([modelKey, rawEntry]) => {
    const safeEntry = rawEntry && typeof rawEntry === 'object' && !Array.isArray(rawEntry) ? rawEntry : {}
    const model = String(safeEntry.model || modelKey || '').trim() || '未知模型'
    const rawTasks = safeEntry.tasks && typeof safeEntry.tasks === 'object' && !Array.isArray(safeEntry.tasks)
      ? safeEntry.tasks
      : {}
    const tasks = {}

    Object.entries(rawTasks).forEach(([taskKey, rawTask]) => {
      const normalizedTask = normalizeSaveApiUsageTaskEntry(rawTask)
      if (normalizedTask.calls > 0 || normalizedTask.totalTokens > 0) {
        const normalizedTaskKey = String(taskKey || '').trim() || 'unknown'
        tasks[normalizedTaskKey] = normalizedTask
      }
    })

    const normalizedEntry = {
      model,
      calls: toApiUsagePositiveInt(safeEntry.calls),
      promptTokens: toApiUsagePositiveInt(safeEntry.promptTokens),
      completionTokens: toApiUsagePositiveInt(safeEntry.completionTokens),
      totalTokens: toApiUsagePositiveInt(safeEntry.totalTokens),
      totalDuration: toApiUsagePositiveInt(safeEntry.totalDuration),
      lastCalledAt: toApiUsagePositiveInt(safeEntry.lastCalledAt),
      tasks
    }

    if (normalizedEntry.calls > 0 || normalizedEntry.totalTokens > 0 || Object.keys(tasks).length > 0) {
      normalizedModels[model] = normalizedEntry
    }
  })

  return {
    version: 1,
    updatedAt: toApiUsagePositiveInt(safeStats.updatedAt),
    models: normalizedModels
  }
}

export const useAppStore = defineStore('app', () => {
  // --- 全局状态 ---
  const globalConfig = ref({
    mainApi: {
      // 当前选中的API提供商类型: 'openai' | 'google' | 'deepseek'
      provider: 'openai',
      // 是否启用流式传输 (全局共享)
      stream: true,
      // 上下文窗口大小 (全局共享)
      context_size: 8192,
      // 最大响应token数 (全局共享)
      max_tokens: 500,
      // 温度参数 (全局共享)
      temperature: 0.7,
      // Top-P采样 (全局共享)
      top_p: 1.0,
      // 频率惩罚 (全局共享)
      frequency_penalty: 0,
      // 存在惩罚 (全局共享)
      presence_penalty: 0,
      // 联网搜索开关 (全局共享)
      web_search: false,
      // 推理强度 (可选: '' | 'low' | 'medium' | 'high')
      reasoning_effort: '',
      // 每分钟请求数限制（-1 = 无上限）
      rateLimitPerMinute: -1,
      // 各提供商独立配置
      providers: {
        openai: {
          url: '',
          useProxy: false,
          proxyUrl: '',
          proxyPassword: '',
          key: '',
          model: ''
        },
        google: {
          url: '',
          useProxy: false,
          proxyUrl: '',
          proxyPassword: '',
          key: '',
          model: ''
        },
        deepseek: {
          url: '',
          useProxy: false,
          proxyUrl: '',
          proxyPassword: '',
          key: '',
          model: ''
        }
      }
    },
    // API预设列表
    apiPresets: [],
    // 世界演化提示词预设
    evolutionPrompts: [],
    // 当前选中的提示词预设包ID
    currentPresetId: null,
    // 当前选中的 API 配置预设ID（仅用于 API 设置界面记忆选择）
    currentApiPresetId: null,
    // Agent 助手配置
    agentAssistant: createDefaultAgentAssistantConfig(),
    // 破限词设置
    jailbreakPrompt: '',
    // 主题设置
    theme: createDefaultThemeConfig(),
    // 音效设置
    sound: {
      enabled: true,
      volume: 50, // 0-100 音效音量
      bgmEnabled: true,
      bgmVolume: 10 // 0-100 BGM音量（默认10%）
    },
    // 调用顺序配置
    executionOrder: [
      ['main'],                 // 步骤1：正文回复
      ['variable', 'world', 'memory']     // 步骤2：变量系统、世界演化、记忆系统 (并发)
    ],
    // 已启用的任务列表
    enabledTasks: ['main', 'variable', 'world', 'memory'],
    // 任务运行配置（执行顺序编排）
    // interval: 每隔 X 层 AI 回复执行一次（1 = 每次都执行）
    // retryCount: 失败后自动重试次数（0 = 不重试）
    taskRunSettings: {
      main: { interval: 1, retryCount: 0 },
      variable: { interval: 1, retryCount: 0 },
      world: { interval: 1, retryCount: 0 },
      text_optimization: { interval: 1, retryCount: 0 },
      text_to_video: { interval: 1, retryCount: 0 },
      memory: { interval: 1, retryCount: 0 }
    },
    // 正文优化提示词预设
    textOptimizationPrompts: [
      { id: 'default_1', name: '系统身份定义', content: '你是一位资深小说编辑。请润色以下剧情文本，使其更具文学性和沉浸感。', enabled: true, triggerMode: 'blue', keywords: [] },
      { id: 'default_2', name: '上下文参考', content: '【最近剧情（含当前待润色正文）】\n{{content3}}\n\n【用户最新指令】\n{{nuserinput}}', enabled: true, triggerMode: 'blue', keywords: [] },
      { id: 'default_3', name: '润色要求', content: '请基于上述上下文，对AI生成的最新一段剧情进行润色。保持原意，不要增加新剧情。直接输出润色后的文本。', enabled: true, triggerMode: 'blue', keywords: [] }
    ],
    // 正文优化预设列表
    textOptimizationPresets: [
      {
        id: 'preset_default',
        name: '默认正文优化',
        prompts: [
          { id: 'default_1', name: '系统身份定义', content: '你是一位资深小说编辑。请润色以下剧情文本，使其更具文学性和沉浸感。', enabled: true, triggerMode: 'blue', keywords: [] },
          { id: 'default_2', name: '上下文参考', content: '【最近剧情（含当前待润色正文）】\n{{content3}}\n\n【用户最新指令】\n{{nuserinput}}', enabled: true, triggerMode: 'blue', keywords: [] },
          { id: 'default_3', name: '润色要求', content: '请基于上述上下文，对AI生成的最新一段剧情进行润色。保持原意，不要增加新剧情。直接输出润色后的文本。', enabled: true, triggerMode: 'blue', keywords: [] }
        ]
      }
    ],
    currentTextOptimizationPresetId: null,
    textOptimizationApiPresetId: null,
    // 正则脚本设置
    regexScripts: [], // { id, scriptName, regex, replacement, placement, disabled, runOnStream }
    // 全局正则脚本（独立于预设，无论切换哪个预设都始终生效）
    // 字段结构与预设内 regex_scripts 完全一致：
    // { id, scriptName, findRegex, replaceString, placement, disabled, markdownOnly, promptOnly, runOnEdit, minDepth, maxDepth, ... }
    globalRegexScripts: [],
    // 全局变量 (跨存档共享)
    globalVars: {},
    // 文生视频配置 (全局)
    storyVideoConfig: {
      provider: 'doubao',
      apiKey: '',
      xaiApiKey: '',
      ratio: '16:9',
      duration: 5,
      resolution: '720p',
      generateAudio: true,
      mergeLayerCount: 1,
      promptLlmEnabled: true,
      promptLlmApiUrl: '',
      promptLlmApiKey: '',
      promptLlmApiModel: '',
      promptConversionTemplate: '',
      autoGenerate: false,
      cacheVideoBlob: true,
      maxCachedVideos: 50,
      pollIntervalMs: 5000,
      useParentFetch: false,
      videoStyle: 'anime'
    },
    videoApiPresetId: null,
  // 文生图配置 (全局)
  storyImageConfig: createDefaultStoryImageConfig(),
    // 记忆系统配置
    memorySystem: createDefaultMemorySystemConfig()
  })
  const saves = ref([]) // 存档列表元数据 { id, name, timestamp, preview }
  const currentSaveId = ref(null)
  const currentPreset = ref(null) // 当前加载的预设对象
  const activeDlcId = ref(null) // 当前全局激活的 DLC ID
  const isBookOpen = ref(false) // 书本打开状态
  const isOverlayOpen = ref(false) // 是否有覆盖层打开（如玩家面板、NPC详情）
  const mobileLeftPanelOpen = ref(false) // 移动端左侧栏是否打开（AdventureBook）
  const mobileRightPanelOpen = ref(false) // 移动端右侧栏是否打开（AdventureBook）
  const pendingAdventureInputText = ref('') // 待写入冒险纪行正文输入框的文本
  
  // --- 当前游戏运行时状态 ---
  const config = ref({
    theme: '',
    rules: '',
    endCond: '',
    worldEvolution: getDefaultWorldEvolutionConfig(),
    interactionSystem: getDefaultInteractionSystemConfig(),
    battleSystem: {
      enabled: true
    },
    variableSystem: {
      enabled: true
    }
  })
  const gameGlobalVars = ref([]) // 游戏内的全局变量定义（用于重置）
  const macroVars = ref({}) // 宏变量存储 {{setvar}} 的值
  const storyVideoTasks = ref([]) // 文生视频任务列表
  const storyImageTasks = ref([]) // 文生图任务列表
  const activeMapSnapshot = ref(null) // 当前存档内缓存的地图快照（用于地图包失效时兜底）
  const runtimeStoryHistoryVersion = ref(0) // 正文历史/变量快照层的轻量刷新版本号
  const apiUsageStats = ref(createDefaultSaveApiUsageStats()) // 当前存档累计 API 调用统计
  const API_USAGE_STATS_SAVE_DEBOUNCE_MS = 900
  let apiUsageStatsSaveTimer = null

  // 用户认证状态（挂载到 store 方便全局访问）
  const token = ref(localStorage.getItem('yishijie_token') || '')
  
  // 云存档绑定 ID
  const cloudSaveId = ref(null)
  const CLOUD_SAVE_MAX_BYTES = 12 * 1024 * 1024
  const CLOUD_SAVE_AUTO_SYNC_DEBOUNCE_MS = 1800
  const CLOUD_SAVE_MAX_SYSTEM_LOGS = 80
  const CLOUD_SAVE_SYNC_PROFILE_ORDER = ['full', 'balanced', 'core']
  const CLOUD_SAVE_SYNC_PROFILES = {
    full: {
      recentHistoryCount: 40,
      assistantSummaryLimit: 960,
      assistantContentLimit: 1200,
      userContentLimit: 480,
      miscContentLimit: 320,
      maxSystemLogs: CLOUD_SAVE_MAX_SYSTEM_LOGS,
      maxVectorEntries: 140,
      recentSnapshotCount: 12,
      snapshotStride: 18
    },
    balanced: {
      recentHistoryCount: 30,
      assistantSummaryLimit: 720,
      assistantContentLimit: 720,
      userContentLimit: 280,
      miscContentLimit: 220,
      maxSystemLogs: 48,
      maxVectorEntries: 90,
      recentSnapshotCount: 8,
      snapshotStride: 28
    },
    core: {
      recentHistoryCount: 22,
      assistantSummaryLimit: 420,
      assistantContentLimit: 420,
      userContentLimit: 180,
      miscContentLimit: 160,
      maxSystemLogs: 28,
      maxVectorEntries: 48,
      recentSnapshotCount: 6,
      snapshotStride: 40
    }
  }
  const cloudSaveSyncState = ref({
    tokenTag: '',
    lastUploadedFingerprint: '',
    lastUploadedSaveId: '',
    lastUploadedAt: '',
    lastServerFingerprint: '',
    lastServerSaveId: '',
    lastServerUpdatedAt: '',
    bySaveId: {}
  })

  let cloudSaveAutoSyncTimer = null
  let cloudSaveUploadDrainPromise = null
  let queuedCloudSaveUpload = null

  function formatBytes(bytes) {
    if (!Number.isFinite(bytes) || bytes <= 0) return '0 B'
    if (bytes < 1024) return `${bytes} B`
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(2)} KB`
    return `${(bytes / (1024 * 1024)).toFixed(2)} MB`
  }

  function getSerializedSizeBytes(jsonText) {
    const safeText = typeof jsonText === 'string' ? jsonText : JSON.stringify(jsonText)
    if (typeof TextEncoder !== 'undefined') {
      return new TextEncoder().encode(safeText).length
    }
    if (typeof Blob !== 'undefined') {
      return new Blob([safeText]).size
    }
    return safeText.length
  }

  function createCloudSaveSizeError(bytes) {
    return new Error(`云存档体积过大（${formatBytes(bytes)}），已尝试自动压缩历史与向量记忆，但仍超过当前同步上限 ${formatBytes(CLOUD_SAVE_MAX_BYTES)}。请进一步精简超长剧情、地图快照或其它运行态数据后再同步。`)
  }

  function sanitizeCloudSaveSyncRecord(record = {}) {
    return {
      lastUploadedFingerprint: typeof record.lastUploadedFingerprint === 'string' ? record.lastUploadedFingerprint : '',
      lastDownloadedFingerprint: typeof record.lastDownloadedFingerprint === 'string' ? record.lastDownloadedFingerprint : '',
      lastKnownRemoteFingerprint: typeof record.lastKnownRemoteFingerprint === 'string' ? record.lastKnownRemoteFingerprint : '',
      lastKnownRemoteUpdatedAt: typeof record.lastKnownRemoteUpdatedAt === 'string' ? record.lastKnownRemoteUpdatedAt : '',
      lastKnownSize: Number.isFinite(Number(record.lastKnownSize)) ? Number(record.lastKnownSize) : 0,
      lastKnownProfile: typeof record.lastKnownProfile === 'string' ? record.lastKnownProfile : ''
    }
  }

  function normalizeCloudSaveSyncState(rawState) {
    const rawBySaveId = rawState?.bySaveId && typeof rawState.bySaveId === 'object' && !Array.isArray(rawState.bySaveId)
      ? rawState.bySaveId
      : {}
    const bySaveId = {}

    Object.entries(rawBySaveId).forEach(([saveId, record]) => {
      if (!saveId) return
      bySaveId[saveId] = sanitizeCloudSaveSyncRecord(record)
    })

    return {
      tokenTag: typeof rawState?.tokenTag === 'string' ? rawState.tokenTag : '',
      lastUploadedFingerprint: typeof rawState?.lastUploadedFingerprint === 'string' ? rawState.lastUploadedFingerprint : '',
      lastUploadedSaveId: typeof rawState?.lastUploadedSaveId === 'string' ? rawState.lastUploadedSaveId : '',
      lastUploadedAt: typeof rawState?.lastUploadedAt === 'string' ? rawState.lastUploadedAt : '',
      lastServerFingerprint: typeof rawState?.lastServerFingerprint === 'string' ? rawState.lastServerFingerprint : '',
      lastServerSaveId: typeof rawState?.lastServerSaveId === 'string' ? rawState.lastServerSaveId : '',
      lastServerUpdatedAt: typeof rawState?.lastServerUpdatedAt === 'string' ? rawState.lastServerUpdatedAt : '',
      bySaveId
    }
  }

  function getCloudSaveSyncRecord(saveId) {
    if (!saveId) return null
    return cloudSaveSyncState.value.bySaveId[saveId] || null
  }

  function setCloudSaveSyncRecord(saveId, nextRecord = {}) {
    if (!saveId) return
    const mergedRecord = sanitizeCloudSaveSyncRecord({
      ...(getCloudSaveSyncRecord(saveId) || {}),
      ...(nextRecord || {})
    })
    cloudSaveSyncState.value = {
      ...cloudSaveSyncState.value,
      bySaveId: {
        ...cloudSaveSyncState.value.bySaveId,
        [saveId]: mergedRecord
      }
    }
  }

  function clearCloudSaveSyncRecord(saveId) {
    if (!saveId || !cloudSaveSyncState.value.bySaveId[saveId]) return
    const nextBySaveId = { ...cloudSaveSyncState.value.bySaveId }
    delete nextBySaveId[saveId]
    cloudSaveSyncState.value = {
      ...cloudSaveSyncState.value,
      bySaveId: nextBySaveId
    }
  }

  function createStableHash(text) {
    const input = typeof text === 'string' ? text : JSON.stringify(text ?? '')
    let hash = 2166136261

    for (let index = 0; index < input.length; index += 1) {
      hash ^= input.charCodeAt(index)
      hash = Math.imul(hash, 16777619)
    }

    return `fnv1a_${(hash >>> 0).toString(16).padStart(8, '0')}`
  }

  function buildCloudSaveFingerprintSource(payload, gameStateText = '') {
    const metaPrefix = JSON.stringify({
      save_id: String(payload?.save_id || ''),
      name: String(payload?.name || ''),
      preview: typeof payload?.preview === 'string' ? payload.preview : ''
    })

    let safeGameStateText = typeof gameStateText === 'string' && gameStateText.trim() ? gameStateText : ''
    if (!safeGameStateText) {
      try {
        safeGameStateText = JSON.stringify(payload?.game_state ?? {})
      } catch (e) {
        safeGameStateText = '{}'
      }
    }

    return `${metaPrefix.slice(0, -1)},"game_state":${safeGameStateText}}`
  }

  function getCloudSaveTokenTag() {
    const rawToken = String(token.value || '')
    return rawToken ? createStableHash(rawToken).slice(0, 20) : ''
  }

  function updateCloudSaveSyncState(patch = {}) {
    const nextState = normalizeCloudSaveSyncState({
      ...cloudSaveSyncState.value,
      ...(patch || {})
    })
    const relatedSaveId = String(nextState.lastServerSaveId || nextState.lastUploadedSaveId || '')
    if (relatedSaveId) {
      nextState.bySaveId = {
        ...nextState.bySaveId,
        [relatedSaveId]: sanitizeCloudSaveSyncRecord({
          ...(nextState.bySaveId[relatedSaveId] || {}),
          lastUploadedFingerprint: nextState.lastUploadedFingerprint,
          lastKnownRemoteFingerprint: nextState.lastServerFingerprint,
          lastKnownRemoteUpdatedAt: nextState.lastServerUpdatedAt
        })
      }
    }
    cloudSaveSyncState.value = nextState
  }

  function clearCloudSaveSyncState() {
    cloudSaveSyncState.value = normalizeCloudSaveSyncState()
  }

  async function createStableCloudSaveFingerprint(sourceText) {
    const safeText = typeof sourceText === 'string' ? sourceText : JSON.stringify(sourceText ?? '')
    if (!safeText) return ''

    try {
      const subtle = globalThis.crypto?.subtle
      if (subtle && typeof TextEncoder !== 'undefined') {
        const digest = await subtle.digest('SHA-1', new TextEncoder().encode(safeText))
        return Array.from(new Uint8Array(digest))
          .map(value => value.toString(16).padStart(2, '0'))
          .join('')
      }
    } catch (error) {
      console.warn('生成云存档 SHA-1 指纹失败，将回退为本地哈希:', error)
    }

    return createStableHash(safeText)
  }

  function resolveCloudSaveWaiters(waiters, value) {
    waiters.forEach(waiter => {
      if (typeof waiter?.resolve === 'function') {
        waiter.resolve(value)
      }
    })
  }

  function rejectCloudSaveWaiters(waiters, error) {
    waiters.forEach(waiter => {
      if (typeof waiter?.reject === 'function') {
        waiter.reject(error)
      }
    })
  }

  function setQueuedCloudSaveUpload(saveId, options = {}) {
    const { silent = true, waiter = null } = options
    if (!saveId) return

    if (queuedCloudSaveUpload) {
      queuedCloudSaveUpload.saveId = saveId
      queuedCloudSaveUpload.silent = queuedCloudSaveUpload.silent === false ? false : silent
      if (waiter) {
        queuedCloudSaveUpload.waiters.push(waiter)
      }
      return
    }

    queuedCloudSaveUpload = {
      saveId,
      silent,
      waiters: waiter ? [waiter] : []
    }
  }

  function clearQueuedCloudSaveUpload() {
    const pendingUpload = queuedCloudSaveUpload
    queuedCloudSaveUpload = null

    if (cloudSaveAutoSyncTimer) {
      clearTimeout(cloudSaveAutoSyncTimer)
      cloudSaveAutoSyncTimer = null
    }

    if (pendingUpload?.waiters?.length) {
      rejectCloudSaveWaiters(pendingUpload.waiters, new Error('云存档同步已取消'))
    }
  }

  function getCloudSaveSyncProfile(profileKey = CLOUD_SAVE_SYNC_PROFILE_ORDER[0]) {
    const safeKey = typeof profileKey === 'string' && CLOUD_SAVE_SYNC_PROFILES[profileKey]
      ? profileKey
      : CLOUD_SAVE_SYNC_PROFILE_ORDER[0]

    return {
      key: safeKey,
      ...CLOUD_SAVE_SYNC_PROFILES[safeKey]
    }
  }

  const CLOUD_TRANSFER_MEDIA_KEY_PATTERN = /(portrait|avatar|image|img|thumbnail|cover|icon|photo|picture|base64|dataurl|imageurl|characterimage|blobkey|立绘|头像|形象|图片|图像)/i
  const CLOUD_TRANSFER_CACHE_KEY_PATTERN = /^(inlineImageStates|inlineImageBindings|renderCache|renderedCache|cachedHtml|cachedPlainText|narrativeMemorySnapshot|narrativeMemorySnapshotTime)$/i
  const CLOUD_TRANSFER_DROP_OBJECT_KEY_PATTERN = /^(apiPresets|evolutionPrompts|agentAssistant|textOptimizationPrompts|textOptimizationPresets|regexScripts|globalVars|storyVideoConfig|storyImageConfig|memorySystem|mainApi|naiPromptPresets|videoPresets|dlcVariablePromptPreset|dlcVariableDesign|promptMessages|rawResponse|compiledNarrativeContext|compiledNarrativeMeta|compiledNarrativeSections|lastCompiledContext|lastRuntimeFlow)$/i
  const CLOUD_TRANSFER_DROP_LOG_KEY_PATTERN = /^(systemLogs|writeDebugLogs|retrieveDebugLogs|compileDebugLogs|runtimeLogs|taskLogs)$/i
  const CLOUD_TRANSFER_DROP_VECTOR_KEY_PATTERN = /^(vector|embedding|embeddings)$/i
  const CLOUD_TRANSFER_DROP_VAR_NAME_PATTERN = /(preset|promptpreset|apipresets|textoptimizationpresets|naipromptpresets|videopresets|regexscripts|storyimageconfig|storyvideoconfig|mainapi|globalconfig)/i
  const CLOUD_TRANSFER_SERIALIZED_CONFIG_PATTERN = /"prompt_order"\s*:|"system_prompt"\s*:|"marker"\s*:|"prompts"\s*:|"promptTemplate"\s*:|"worldBooks"\s*:|<Chain_of_Thought>|<writing_style>|{{setvar::/i

  function isCloudTransferDataUrl(value = '') {
    return /^data:(image|video|audio)\//i.test(String(value).trim())
  }

  function isCloudTransferBlobUrl(value = '') {
    return /^blob:/i.test(String(value).trim())
  }

  function isCloudTransferRemoteUrl(value = '') {
    return /^https?:\/\//i.test(String(value).trim())
  }

  function shouldEraseCloudTransferMediaString(key, value) {
    const safeKey = String(key || '').trim()
    const safeValue = typeof value === 'string' ? value.trim() : ''

    if (!safeValue) return false
    if (isCloudTransferDataUrl(safeValue) || isCloudTransferBlobUrl(safeValue)) return true
    if (CLOUD_TRANSFER_MEDIA_KEY_PATTERN.test(safeKey) && (isCloudTransferRemoteUrl(safeValue) || safeValue.length > 256)) return true

    return false
  }

  function shouldDropCloudTransferSerializedConfigString(key, value) {
    const safeKey = String(key || '').trim()
    const safeValue = typeof value === 'string' ? value.trim() : ''

    if (!safeValue) return false
    const isNarrativeMemoryTextKey = /^(summary|excerpt|fact|title|keywords|entities)$/i.test(safeKey)
    if (isNarrativeMemoryTextKey) return false
    if (CLOUD_TRANSFER_SERIALIZED_CONFIG_PATTERN.test(safeValue)) return true
    if (/(prompt|preset|systemprompt|worldbook|变量提示词|提示词预设)/i.test(safeKey) && safeValue.length > 180) {
      return true
    }
    if (safeValue.length > 4000) return true

    return false
  }

  function shouldDropCloudTransferObjectKey(key, value) {
    const safeKey = String(key || '').trim()

    if (CLOUD_TRANSFER_CACHE_KEY_PATTERN.test(safeKey)) return true
    if (CLOUD_TRANSFER_DROP_OBJECT_KEY_PATTERN.test(safeKey)) return true
    if (/preset/i.test(safeKey) && value && typeof value === 'object') return true

    return false
  }

  function sanitizeCloudTransferValue(value, currentKey = '') {
    if (typeof value === 'string') {
      return (shouldEraseCloudTransferMediaString(currentKey, value) || shouldDropCloudTransferSerializedConfigString(currentKey, value)) ? '' : value
    }

    if (Array.isArray(value)) {
      if (CLOUD_TRANSFER_DROP_VECTOR_KEY_PATTERN.test(String(currentKey || '').trim())) {
        return []
      }
      return value.map(item => sanitizeCloudTransferValue(item, currentKey))
    }

    if (!value || typeof value !== 'object') {
      return value
    }

    const nextValue = {}
    Object.entries(value).forEach(([key, entryValue]) => {
      if (shouldDropCloudTransferObjectKey(key, entryValue)) return

      if (CLOUD_TRANSFER_DROP_LOG_KEY_PATTERN.test(key)) {
        nextValue[key] = []
        return
      }

      if (CLOUD_TRANSFER_DROP_VECTOR_KEY_PATTERN.test(key) && Array.isArray(entryValue)) {
        nextValue[key] = []
        return
      }

      if (key === 'storyImageTasks' || key === 'storyVideoTasks') {
        nextValue[key] = []
        return
      }

      if (key === 'inlineImageMappings') {
        nextValue[key] = {}
        return
      }

      if (shouldEraseCloudTransferMediaString(key, entryValue)) {
        nextValue[key] = ''
        return
      }

      nextValue[key] = sanitizeCloudTransferValue(entryValue, key)
    })

    return nextValue
  }

  function pruneCloudMacroVars(rawMacroVars) {
    if (!rawMacroVars || typeof rawMacroVars !== 'object' || Array.isArray(rawMacroVars)) {
      return {}
    }

    const nextMacroVars = {}
    Object.entries(rawMacroVars).forEach(([key, value]) => {
      if (typeof value === 'string') {
        const trimmed = value.trim()
        if (!trimmed) return
        if (shouldDropCloudTransferSerializedConfigString(key, trimmed)) return
        if (trimmed.length > 500) return
        nextMacroVars[key] = trimmed
        return
      }

      if (
        value == null ||
        typeof value === 'number' ||
        typeof value === 'boolean'
      ) {
        nextMacroVars[key] = value
      }
    })

    return nextMacroVars
  }

  function pruneCloudConfig(rawConfig) {
    const safeConfig = rawConfig && typeof rawConfig === 'object' && !Array.isArray(rawConfig) ? rawConfig : {}
    const safeVariableSystem = safeConfig.variableSystem && typeof safeConfig.variableSystem === 'object' && !Array.isArray(safeConfig.variableSystem)
      ? safeConfig.variableSystem
      : null

    return sanitizeCloudTransferValue({
      theme: typeof safeConfig.theme === 'string' ? safeConfig.theme : '',
      rules: typeof safeConfig.rules === 'string' ? safeConfig.rules : '',
      endCond: typeof safeConfig.endCond === 'string' ? safeConfig.endCond : '',
      worldEvolution: safeConfig.worldEvolution ?? null,
      interactionSystem: safeConfig.interactionSystem ?? null,
      variableSystem: safeVariableSystem
        ? {
            enabled: safeVariableSystem.enabled !== false,
            apiPresetId: safeVariableSystem.apiPresetId ?? null
          }
        : null
    })
  }

  function trimTextForCloudSync(text, limit, label = '云端存档已压缩') {
    const safeText = typeof text === 'string' ? text : String(text ?? '')
    const safeLimit = Math.max(0, Math.floor(Number(limit) || 0))

    if (!safeLimit || safeText.length <= safeLimit) {
      return {
        text: safeText,
        trimmed: false
      }
    }

    const omittedCount = safeText.length - safeLimit
    return {
      text: `${safeText.slice(0, safeLimit).trimEnd()}\n……[${label}，省略 ${omittedCount} 字符]`,
      trimmed: true
    }
  }

  function getCloudHistorySummaryText(message, profile) {
    const summaryCandidates = [
      message?.compiledNarrativeContext,
      message?.content
    ]
      .map(item => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean)

    if (!summaryCandidates.length) return ''
    return trimTextForCloudSync(summaryCandidates[0], profile?.assistantSummaryLimit, '云端剧情摘要').text
  }

  function shouldKeepCloudSnapshot(index, totalCount, profile) {
    if (index === 0) return true

    const recentSnapshotCount = Math.max(0, Number(profile?.recentSnapshotCount) || 0)
    const recentStart = Math.max(0, totalCount - recentSnapshotCount)
    if (index >= recentStart) return true

    const snapshotStride = Math.max(0, Number(profile?.snapshotStride) || 0)
    return snapshotStride > 0 && index % snapshotStride === 0
  }

  function pruneCloudStoryHistory(storyHistory, profile) {
    if (!Array.isArray(storyHistory)) {
      return {
        storyHistory,
        storyHistoryCount: 0,
        summarizedHistoryCount: 0
      }
    }

    const totalCount = storyHistory.length
    const recentHistoryCount = Math.max(0, Number(profile?.recentHistoryCount) || 0)
    const recentStart = Math.max(0, totalCount - recentHistoryCount)
    let summarizedHistoryCount = 0

    const nextHistory = storyHistory.map((message, index) => {
      if (!message || typeof message !== 'object' || Array.isArray(message)) {
        return message
      }

      const nextMessage = { ...message }

      delete nextMessage.inlineImageStates
      delete nextMessage.inlineImageBindings
      delete nextMessage.renderCache
      delete nextMessage.renderedCache
      delete nextMessage.cachedHtml
      delete nextMessage.cachedPlainText

      if (nextMessage.snapshot && !shouldKeepCloudSnapshot(index, totalCount, profile)) {
        delete nextMessage.snapshot
        delete nextMessage.snapshotTime
      }

      if (nextMessage.narrativeMemorySnapshot && !shouldKeepCloudSnapshot(index, totalCount, profile)) {
        delete nextMessage.narrativeMemorySnapshot
        delete nextMessage.narrativeMemorySnapshotTime
      }

      if (nextMessage.isInitial === true || index >= recentStart) {
        return nextMessage
      }

      const role = String(nextMessage.role || '')
      if (role === 'assistant') {
        const summaryText = getCloudHistorySummaryText(nextMessage, profile)
        if (summaryText) {
          nextMessage.content = `[云端摘要保留]\n${summaryText}`
          summarizedHistoryCount += 1
          return nextMessage
        }
      }

      const limit = role === 'assistant'
        ? Number(profile?.assistantContentLimit) || 0
        : role === 'user'
          ? Number(profile?.userContentLimit) || 0
          : Number(profile?.miscContentLimit) || 0
      const trimmedResult = trimTextForCloudSync(nextMessage.content, limit)
      if (trimmedResult.trimmed) {
        summarizedHistoryCount += 1
      }
      nextMessage.content = trimmedResult.text

      return nextMessage
    })

    return {
      storyHistory: nextHistory,
      storyHistoryCount: totalCount,
      summarizedHistoryCount
    }
  }

  function pruneCloudVectorMemory(vectorMemory, profile) {
    if (!Array.isArray(vectorMemory)) {
      return {
        vectorMemory,
        vectorMemoryCount: 0,
        vectorMemoryTrimmedCount: 0
      }
    }

    const totalCount = vectorMemory.length
    const maxVectorEntries = Math.max(0, Number(profile?.maxVectorEntries) || 0)
    const sortedVectorMemory = vectorMemory
      .slice()
      .sort((a, b) => {
        const timeDiff = Number(b?.timestamp || 0) - Number(a?.timestamp || 0)
        if (timeDiff !== 0) return timeDiff
        return Number(b?.sourceEndIndex || 0) - Number(a?.sourceEndIndex || 0)
      })

    const limitedVectorMemory = (!maxVectorEntries || totalCount <= maxVectorEntries)
      ? sortedVectorMemory
      : sortedVectorMemory.slice(0, maxVectorEntries)

    const nextVectorMemory = limitedVectorMemory.map(item => sanitizeCloudTransferValue(item, 'vectorMemoryItem'))

    return {
      vectorMemory: nextVectorMemory,
      vectorMemoryCount: totalCount,
      vectorMemoryTrimmedCount: Math.max(0, totalCount - limitedVectorMemory.length)
    }
  }

  function pruneCloudActiveMapSnapshot(activeMapSnapshot) {
    if (!activeMapSnapshot || typeof activeMapSnapshot !== 'object' || Array.isArray(activeMapSnapshot)) {
      return activeMapSnapshot
    }

    const nextSnapshot = { ...activeMapSnapshot }
    delete nextSnapshot.capturedAt
    return nextSnapshot
  }

  function pruneCloudRuntimeState(runtimeState, profile) {
    if (!runtimeState || typeof runtimeState !== 'object' || Array.isArray(runtimeState)) {
      return {
        value: runtimeState,
        meta: {
          storyHistoryCount: 0,
          summarizedHistoryCount: 0,
          vectorMemoryCount: 0,
          vectorMemoryTrimmedCount: 0
        }
      }
    }

    const nextRuntimeState = {
      ...runtimeState
    }
    const meta = {
      storyHistoryCount: 0,
      summarizedHistoryCount: 0,
      vectorMemoryCount: 0,
      vectorMemoryTrimmedCount: 0
    }

    if (Array.isArray(runtimeState.storyHistory)) {
      const historyResult = pruneCloudStoryHistory(runtimeState.storyHistory, profile)
      nextRuntimeState.storyHistory = historyResult.storyHistory
      meta.storyHistoryCount = historyResult.storyHistoryCount
      meta.summarizedHistoryCount = historyResult.summarizedHistoryCount
    }

    if (Array.isArray(runtimeState.vectorMemory)) {
      const vectorResult = pruneCloudVectorMemory(runtimeState.vectorMemory, profile)
      nextRuntimeState.vectorMemory = vectorResult.vectorMemory
      meta.vectorMemoryCount = vectorResult.vectorMemoryCount
      meta.vectorMemoryTrimmedCount = vectorResult.vectorMemoryTrimmedCount
    }

    if (Array.isArray(runtimeState.systemLogs) && runtimeState.systemLogs.length > 0) {
      nextRuntimeState.systemLogs = []
    }

    const sanitizedRuntimeState = sanitizeCloudTransferValue(nextRuntimeState, 'runtimeState')

    return {
      value: sanitizedRuntimeState,
      meta
    }
  }

  function pruneCloudGameGlobalVars(vars, profile, syncMeta) {
    if (!Array.isArray(vars)) return vars

    return vars
      .map(item => {
        if (!item || typeof item !== 'object' || Array.isArray(item)) {
          return item
        }

        const varName = String(item.name || '').trim()

        if (CLOUD_TRANSFER_DROP_VAR_NAME_PATTERN.test(varName)) {
          return null
        }

        if (varName === 'runtimeState') {
          const runtimeResult = pruneCloudRuntimeState(item.value, profile)
          syncMeta.storyHistoryCount = runtimeResult.meta.storyHistoryCount
          syncMeta.summarizedHistoryCount = runtimeResult.meta.summarizedHistoryCount
          syncMeta.vectorMemoryCount = runtimeResult.meta.vectorMemoryCount
          syncMeta.vectorMemoryTrimmedCount = runtimeResult.meta.vectorMemoryTrimmedCount

          return {
            ...item,
            value: runtimeResult.value
          }
        }

        if (varName === 'inlineImageMappings') {
          return {
            ...item,
            value: {}
          }
        }

        return {
          ...item,
          value: sanitizeCloudTransferValue(item.value, varName)
        }
      })
      .filter(Boolean)
  }

  function pruneSaveForCloudSync(saveData, profileKey = CLOUD_SAVE_SYNC_PROFILE_ORDER[0]) {
    if (!saveData || typeof saveData !== 'object' || Array.isArray(saveData)) {
      return {
        saveData,
        syncMeta: {
          profile: String(profileKey || ''),
          storyHistoryCount: 0,
          summarizedHistoryCount: 0,
          vectorMemoryCount: 0,
          vectorMemoryTrimmedCount: 0
        }
      }
    }

    const profile = getCloudSaveSyncProfile(profileKey)
    const syncMeta = {
      profile: profile.key,
      storyHistoryCount: 0,
      summarizedHistoryCount: 0,
      vectorMemoryCount: 0,
      vectorMemoryTrimmedCount: 0
    }

    return {
      saveData: {
        ...saveData,
        config: pruneCloudConfig(saveData.config),
        storyVideoTasks: [],
        storyImageTasks: [],
        macroVars: pruneCloudMacroVars(saveData.macroVars),
        activeMapSnapshot: sanitizeCloudTransferValue(
          pruneCloudActiveMapSnapshot(saveData.activeMapSnapshot),
          'activeMapSnapshot'
        ),
        gameGlobalVars: pruneCloudGameGlobalVars(saveData.gameGlobalVars, profile, syncMeta),
        apiUsageStats: sanitizeCloudTransferValue(saveData.apiUsageStats ?? null, 'apiUsageStats')
      },
      syncMeta
    }
  }

  function buildCloudSaveRequestBody(saveId, saveData, profileKey = CLOUD_SAVE_SYNC_PROFILE_ORDER[0]) {
    const meta = saves.value.find(s => s.id === saveId)
    const cloudSaveResult = pruneSaveForCloudSync(saveData, profileKey)

    return {
      save_id: saveId,
      name: meta ? meta.name : '云端同步存档',
      preview: meta ? meta.preview : '异世界冒险',
      game_state: cloudSaveResult.saveData,
      sync_meta: cloudSaveResult.syncMeta
    }
  }

  function serializeCloudSaveRequestBody(requestBody) {
    const requestText = JSON.stringify(requestBody)
    const bytes = getSerializedSizeBytes(requestText)

    if (bytes > CLOUD_SAVE_MAX_BYTES) {
      throw createCloudSaveSizeError(bytes)
    }

    return {
      requestText,
      bytes
    }
  }

  async function prepareCloudSavePayload(saveId, saveData) {
    let lastError = null

    for (const profileKey of CLOUD_SAVE_SYNC_PROFILE_ORDER) {
      try {
        const requestBody = buildCloudSaveRequestBody(saveId, saveData, profileKey)
        const serializedRequest = serializeCloudSaveRequestBody(requestBody)
        return {
          requestBody,
          requestText: serializedRequest.requestText,
          bytes: serializedRequest.bytes
        }
      } catch (error) {
        lastError = error
      }
    }

    throw lastError || createCloudSaveSizeError(CLOUD_SAVE_MAX_BYTES + 1)
  }

  function queueCloudSaveUpload(saveId) {
    if (!saveId || !token.value) return

    setQueuedCloudSaveUpload(saveId, { silent: true })

    if (cloudSaveAutoSyncTimer) {
      clearTimeout(cloudSaveAutoSyncTimer)
    }

    cloudSaveAutoSyncTimer = setTimeout(() => {
      cloudSaveAutoSyncTimer = null
      drainQueuedCloudSaveUpload().catch(err => {
        console.warn('后台同步云存档失败:', err)
      })
    }, CLOUD_SAVE_AUTO_SYNC_DEBOUNCE_MS)
  }

  async function drainQueuedCloudSaveUpload() {
    if (cloudSaveUploadDrainPromise) {
      return cloudSaveUploadDrainPromise
    }

    cloudSaveUploadDrainPromise = (async () => {
      while (queuedCloudSaveUpload) {
        const nextUpload = queuedCloudSaveUpload
        queuedCloudSaveUpload = null

        try {
          const result = await uploadCloudSave(nextUpload.saveId, { silent: nextUpload.silent, skipQueue: true })
          resolveCloudSaveWaiters(nextUpload.waiters, result)
        } catch (error) {
          rejectCloudSaveWaiters(nextUpload.waiters, error)
          if (nextUpload.silent) {
            console.warn('后台同步云存档失败:', error)
          }
        }
      }

      return true
    })()

    try {
      return await cloudSaveUploadDrainPromise
    } finally {
      cloudSaveUploadDrainPromise = null
    }
  }
  
  // --- 游玩时长统计 ---
  const playTimeStats = ref({
    totalSeconds: 0,
    lastRecordTime: Date.now()
  })
  
  // 设置/覆盖当前的游玩时长（用于登录时从后端同步）
  function setPlayTime(seconds) {
    playTimeStats.value.totalSeconds = Number(seconds) || 0
    playTimeStats.value.lastRecordTime = Date.now()
    db.putGlobal('playTimeStats', JSON.parse(JSON.stringify(playTimeStats.value))).catch(console.error)
  }
  
  // 同步游玩时长到后端
  async function syncPlayTimeToBackend(playTime) {
    const tokenStr = token.value || localStorage.getItem('yishijie_token')
    if (!tokenStr) return
    try {
      const res = await fetch('https://api.yijzsl.online/api/auth/playtime', {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${tokenStr}`
        },
        body: JSON.stringify({ playTime })
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (res.status === 403 && (data.isBanned || data.message?.includes('BANNED') || data.message?.includes('封禁'))) {
            window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: data.detail || data.message || '您的账号已被管理员封禁。' } }))
        }
      }
    } catch (e) {
      console.error('同步游玩时长失败:', e)
    }
  }

  // 验证账户状态（是否被封禁/过期）
  async function verifyAccountStatus() {
    const tokenStr = token.value || localStorage.getItem('yishijie_token')
    if (!tokenStr) return false
    try {
      const res = await fetch('https://api.yijzsl.online/api/auth/verify', {
        headers: { 'Authorization': `Bearer ${tokenStr}` }
      })
      if (!res.ok) {
        const data = await res.json().catch(() => ({}))
        if (res.status === 403 && (data.isBanned || data.message?.includes('BANNED') || data.message?.includes('封禁'))) {
            window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: data.detail || data.message || '您的账号已被管理员封禁。' } }))
            return false
        }
        if (res.status === 401 || res.status === 403) {
            window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: '登录已过期，请重新登录。' } }))
            return false
        }
      }
      return true
    } catch (e) {
      console.error('验证账户状态失败:', e)
      return true // 网络错误时放行，依赖后续游玩时长心跳
    }
  }

  // 定时记录游玩时长的逻辑 (仅在游戏内计算)
  let playTimer = null
  
  function startPlayTimer() {
    if (playTimer) return
    playTimeStats.value.lastRecordTime = Date.now()
    playTimer = setInterval(() => {
      const now = Date.now()
      const diffSeconds = Math.floor((now - playTimeStats.value.lastRecordTime) / 1000)
      if (diffSeconds > 0) {
        const oldTotal = playTimeStats.value.totalSeconds
        playTimeStats.value.totalSeconds += diffSeconds
        playTimeStats.value.lastRecordTime = now
        
        // 跨越 60 的倍数时触发保存 (每分钟)
        if (Math.floor(oldTotal / 60) !== Math.floor(playTimeStats.value.totalSeconds / 60)) {
          db.putGlobal('playTimeStats', JSON.parse(JSON.stringify(playTimeStats.value))).catch(console.error)
          syncPlayTimeToBackend(playTimeStats.value.totalSeconds)
        }
      }
    }, 1000)
  }
  
  function stopPlayTimer() {
    if (playTimer) {
      clearInterval(playTimer)
      playTimer = null
      // 停止时立即保存
      const now = Date.now()
      const diffSeconds = Math.floor((now - playTimeStats.value.lastRecordTime) / 1000)
      if (diffSeconds > 0) {
        playTimeStats.value.totalSeconds += diffSeconds
        playTimeStats.value.lastRecordTime = now
      }
      db.putGlobal('playTimeStats', JSON.parse(JSON.stringify(playTimeStats.value))).catch(console.error)
      syncPlayTimeToBackend(playTimeStats.value.totalSeconds)
    }
  }

  function bumpRuntimeStoryHistoryVersion() {
    runtimeStoryHistoryVersion.value += 1
    return runtimeStoryHistoryVersion.value
  }
  
  // --- 计算属性 ---
  const mergedConfig = computed(() => ({
    ...config.value,
    mainApi: normalizeMainApiConfig(globalConfig.value.mainApi)
  }))

  // 获取当前API提供商的完整配置（兼容旧版接口）
  const currentApiConfig = computed(() => {
    const mainApi = normalizeMainApiConfig(globalConfig.value.mainApi)

    const normalizeReasoningEffort = (value) => {
      if (typeof value !== 'string') return ''
      const normalized = value.trim().toLowerCase()
      return ['low', 'medium', 'high'].includes(normalized) ? normalized : ''
    }

    const provider = mainApi.provider || 'openai'
    const providerConfig = mainApi.providers?.[provider] || {}
    
    // 各供应商的官方默认URL（Google 使用基础路径，发送时再自动补 /openai/...）
    const officialUrls = {
      openai: 'https://api.openai.com/v1',
      google: 'https://generativelanguage.googleapis.com/v1beta',
      deepseek: 'https://api.deepseek.com/v1'
    }

    // 基础配置 - url为空时自动回退到官方默认地址
    const config = {
      provider,
      url: providerConfig.url || officialUrls[provider] || '',
      useProxy: providerConfig.useProxy || false,
      proxyUrl: providerConfig.proxyUrl || '',
      proxyPassword: providerConfig.proxyPassword || '',
      key: providerConfig.key || '',
      model: providerConfig.model || '',
      stream: mainApi.stream !== undefined ? mainApi.stream : true,
      context_size: Number(mainApi.context_size) || 1000000,
      max_tokens: Number(mainApi.max_tokens) || 8000,
      temperature: mainApi.temperature !== undefined ? Number(mainApi.temperature) : 0.7,
      top_p: mainApi.top_p !== undefined ? Number(mainApi.top_p) : 1.0,
      frequency_penalty: Number(mainApi.frequency_penalty) || 0,
      presence_penalty: Number(mainApi.presence_penalty) || 0,
      // 高级参数默认值
      top_k: Number(mainApi.top_k) || 0,
      web_search: mainApi.web_search === true,
      reasoning_effort: normalizeReasoningEffort(mainApi.reasoning_effort),
      rateLimitPerMinute: normalizeRateLimitPerMinuteValue(mainApi.rateLimitPerMinute),
      top_a: Number(mainApi.top_a) || 0,
      min_p: Number(mainApi.min_p) || 0,
      repetition_penalty: Number(mainApi.repetition_penalty) || 1
    }

    // 预设包的生成参数（temperature、max_tokens等）已在导入/启用预设时
    // 通过 applyPresetParamsToMainApi() 一次性写入 globalConfig.mainApi，
    // 后续用户在 UI 上修改的参数直接生效，不再被预设覆盖。

    return config
  })

  // --- 工具函数 ---
  function generateId() {
    return 'id_' + Math.random().toString(36).substr(2, 9)
  }

  function createDefaultStoryBookGenerationPromptTemplate() {
    return `你是一位专业的互动叙事架构师。请根据以下提供的「剧情原文」与「启用的世界书」，生成一份结构化的长篇互动剧情大纲，用于 Mermaid 流程图可视化编辑。

═══════════════════════════════════════
【剧情原文】
{{剧情原文}}

【启用的世界书】
{{启用世界书}}
═══════════════════════════════════════

▌一、核心叙事规范

1. 人称与视角
   - 严禁在剧情节点中使用「你」「我」「我们」等第一/第二人称代词。
   - 所有描述必须使用角色名、称号、代称或第三人称（如「主角」「冒险者」「少年」等）。
   - 节点内容应采用客观叙述视角，像一位旁观的编年史记录者在书写事件经过。

2. 推进方式
   - 剧情必须以「时间节点 + 具体事件 + 引入/遭遇角色」三要素来推进，而非抽象地罗列主题或情绪。
   - 每个剧情节点应清晰描述：什么时间发生了什么事、在哪里发生、哪些角色参与或被引入。
   - 事件描述需要有具体细节，不能只是「发生了一场战斗」这样的一句话概括，至少包含起因、关键转折、结果或悬念。

3. 大纲体裁
   - 采用「剧情大纲」体裁，每个节点 100-300 字左右，描述该阶段的主要事件、环境氛围、角色状态变化。
   - 不要写成聊天对白脚本，不要写成流水账式的行动清单，也不要只写一句话梗概。
   - 节点标题应简洁有力，如「黎明前的密谈」「古堡地下的祭坛」「雨夜追逐」等场景化命名。

▌二、节奏与张力控制

4. 叙事节奏的呼吸感
   - 严禁全程高压节奏。剧情线必须有「张弛有度」的节奏设计：
     · 紧张事件（战斗、追逐、对峙、危机）之后，必须安排缓冲节点（休整、探索、日常互动、情报收集、角色对话）。
     · 建议遵循「起承转合」的基本韵律：每 3-4 个节点为一个小叙事单元，包含铺垫→发展→高潮→收束。
   - 不要让主角连续遭遇 3 个以上的突发危机事件——这会导致叙事疲劳。
   - 穿插以下类型的「低强度节点」来调节节奏：
     · 角色之间的日常互动或深入交谈（建立/加深关系）
     · 对新地点、新文化、新势力的探索与了解
     · 情报收集、线索整理、策略规划
     · 修炼/训练/准备阶段（体现角色成长）
     · 回忆、独白、心理变化（但以第三人称叙述）

5. 悬念与伏笔
   - 在前期节点中埋下至少 2-3 个伏笔或未解之谜，在中后期节点逐步揭示。
   - 每个叙事单元结束时应留有一个小悬念或转折，驱动读者/玩家想了解下一步发展。

▌三、分支结构设计

6. 主线与支线关系
   - 主线是贯穿始终的核心冲突线，必须有清晰的起因、发展、高潮和（至少一个可能的）结局方向。
   - 支线应承担以下功能中的一项或多项：
     · 扩展世界观——展示原文和世界书中提及的地点、势力、历史
     · 补充情报——为主线推进提供关键信息或资源
     · 深化角色关系——引入新角色或加深与现有角色的羁绊
     · 制造变数——提供可能改变主线走向的机会或风险
   - 支线不应写成与主线完全无关的独立故事，必须在某个节点与主线产生关联。

7. 分支选择
   - 分支处的选择应当是「路径选择」而非「对错选择」。不同路径各有利弊、各有风险。
   - 避免出现强制二选一、锁死路线、或「选错就死」的设计。
   - 分支汇聚时要自然，不要强行让所有支线硬性合流到同一个节点。

8. 节点数量与连线
   - 总计生成 12-20 个剧情节点（含序章和至少 1 个结局方向节点）。
   - 保证至少 2-3 条可走的路线（主线 + 支线扩展），形成有实际分歧意义的图谱。
   - 每个节点的后续推进连线不超过 3 条，避免选择爆炸。

▌四、世界书整合

9. 世界书元素融入
   - 优先保留剧情原文中的核心设定。在不冲突的前提下，积极吸收世界书中的：
     · 地点名称与地理特征
     · 势力/阵营/组织及其关系
     · 重要 NPC 及其性格与动机
     · 特殊规则、禁忌、魔法体系或科技设定
     · 历史事件与传说
   - 当剧情原文较短或信息不足时，可根据世界书补足合理的事件过渡和背景描述，但不能凭空捏造与世界书矛盾的设定。

▌五、输出格式

请严格按以下 JSON 格式输出（不要包含 markdown 代码块标记）：
{
  "nodes": [
    {
      "id": "唯一ID",
      "title": "节点标题（场景化命名）",
      "content": "节点内容（100-300字的剧情大纲描述）",
      "nodeRole": "start|main|branch_side|branch_main|ending",
      "choiceLabel": "从上一个节点到达此处时的选择描述",
      "tags": ["相关标签"]
    }
  ],
  "edges": [
    {
      "from": "起始节点ID",
      "to": "目标节点ID",
      "edgeRole": "main|side|branch_main|hidden",
      "choiceText": "玩家看到的选择描述"
    }
  ]
}

nodeRole 说明：start=序章/起点，main=主线节点，branch_side=支线节点，branch_main=分支主线，ending=结局方向
edgeRole 说明：main=主线推进，side=支线扩展，branch_main=分支主线推进，hidden=隐藏分支（需满足特定条件）`
  }

  // --- 存档管理 ---

  async function createNewGame(saveName, initialConfig = null, initialGlobalVars = []) {
    if (saves.value.some(s => s.name === saveName)) {
      throw new Error('存档名称已存在')
    }

    const saveId = generateId()
    if (apiUsageStatsSaveTimer) {
      clearTimeout(apiUsageStatsSaveTimer)
      apiUsageStatsSaveTimer = null
    }
    currentSaveId.value = saveId
    
    // 重置运行时状态
    // 获取默认配置
    const variableSystem = useVariableSystem()
    const defaultVarConfig = variableSystem.getDefaultVariableSystemConfig ? variableSystem.getDefaultVariableSystemConfig() : { enabled: true }
    const defaultInteractionConfig = getDefaultInteractionSystemConfig()
    config.value = initialConfig || {
      theme: '',
      rules: '',
      endCond: '',
      worldEvolution: getDefaultWorldEvolutionConfig(),
      interactionSystem: defaultInteractionConfig,
      battleSystem: {
        enabled: true
      },
      variableSystem: defaultVarConfig
    }
    if (initialConfig) {
      // 确保 variableSystem 存在
      if (!config.value.variableSystem) {
        config.value.variableSystem = defaultVarConfig
      }
      if (!config.value.interactionSystem) {
        config.value.interactionSystem = defaultInteractionConfig
      }
      if (!config.value.battleSystem || typeof config.value.battleSystem !== 'object') {
        config.value.battleSystem = { enabled: true }
      } else if (config.value.battleSystem.enabled !== false) {
        config.value.battleSystem.enabled = true
      }
      config.value.worldEvolution = normalizeWorldEvolutionConfig(config.value.worldEvolution)
      config.value.interactionSystem = normalizeInteractionSystemConfig(config.value.interactionSystem)
    }
    gameGlobalVars.value = initialGlobalVars ? JSON.parse(JSON.stringify(initialGlobalVars)) : []
    storyVideoTasks.value = []
    storyImageTasks.value = []
    macroVars.value = {} // 重置宏变量
    activeMapSnapshot.value = null
    apiUsageStats.value = createDefaultSaveApiUsageStats()
    
    // 创建存档记录
    const newSaveMeta = {
      id: saveId,
      name: saveName,
      timestamp: Date.now(),
      preview: generatePreview()
    }
    saves.value.push(newSaveMeta)
    await saveGame() // 立即保存初始状态
    return saveId
  }

  async function loadGame(saveId) {
    try {
      if (apiUsageStatsSaveTimer) {
        clearTimeout(apiUsageStatsSaveTimer)
        apiUsageStatsSaveTimer = null
      }
      const saveData = await db.getSave(saveId)
      if (saveData) {
        currentSaveId.value = saveId
        config.value = saveData.config || {}

        const variableSystem = useVariableSystem()
        const savedVariableSystem = config.value.variableSystem && typeof config.value.variableSystem === 'object'
          ? config.value.variableSystem
          : null
        const hasValidVariablePresets = Array.isArray(savedVariableSystem?.presets) && savedVariableSystem.presets.length > 0

        if (!savedVariableSystem || !hasValidVariablePresets) {
          const defaultVariableSystemConfig = variableSystem.getDefaultVariableSystemConfig
            ? variableSystem.getDefaultVariableSystemConfig()
            : { enabled: true }

          config.value.variableSystem = {
            ...defaultVariableSystemConfig,
            enabled: savedVariableSystem?.enabled !== false,
            apiPresetId: savedVariableSystem?.apiPresetId ?? defaultVariableSystemConfig.apiPresetId ?? null
          }
        }
        if (!config.value.interactionSystem) {
          config.value.interactionSystem = getDefaultInteractionSystemConfig()
        }
        if (!config.value.battleSystem || typeof config.value.battleSystem !== 'object') {
          config.value.battleSystem = { enabled: true }
        } else if (config.value.battleSystem.enabled !== false) {
          config.value.battleSystem.enabled = true
        }
        config.value.worldEvolution = normalizeWorldEvolutionConfig(config.value.worldEvolution)
        config.value.interactionSystem = normalizeInteractionSystemConfig(config.value.interactionSystem)
        gameGlobalVars.value = saveData.gameGlobalVars || []
        storyVideoTasks.value = saveData.storyVideoTasks || []
        storyImageTasks.value = saveData.storyImageTasks || []
        macroVars.value = saveData.macroVars || {}
        activeMapSnapshot.value = saveData.activeMapSnapshot || null
        apiUsageStats.value = normalizeSaveApiUsageStats(saveData.apiUsageStats)
        return true
      }
    } catch (e) {
      console.error('加载存档失败:', e)
    }
    return false
  }

  function generatePreviewFromGlobalVars(vars) {
    let preview = '新游戏'

    if (Array.isArray(vars)) {
      const characterData = vars.find(v => v.name === 'characterData')?.value
      const birthplaceData = vars.find(v => v.name === 'birthplaceData')?.value

      if (characterData) {
        const race = characterData.race?.name || characterData.race || '未知种族'
        const regionInfo = birthplaceData?.birthplace?.regionInfo
        let location = '未知地点'

        if (regionInfo) {
          // 优先使用 POI，其次 subRegion，最后 mainRegion
          location = regionInfo.poi?.name ||
                     regionInfo.subRegion?.name ||
                     regionInfo.mainRegion?.name ||
                     '未知地点'
        }

        preview = `${race} · ${location}`
      }
    }

    return preview
  }

  function generatePreview() {
    return generatePreviewFromGlobalVars(gameGlobalVars.value)
  }


  function cloneMapDataSafe(mapData) {
    if (!mapData) return null
    try {
      return JSON.parse(JSON.stringify(mapData))
    } catch (e) {
      console.warn('克隆地图数据失败，将使用原始引用:', e)
      return mapData
    }
  }

  // 生成当前活动地图快照（用于存档内稳定回放地图上下文）
  async function buildActiveMapSnapshot() {
    // 1) 优先当前存档已绑定的地图快照，避免读档后被全局当前地图包覆盖
    try {
      if (activeMapSnapshot.value?.mapData) {
        return {
          mapPackId: activeMapSnapshot.value.mapPackId || null,
          mapPackName: activeMapSnapshot.value.mapPackName || '',
          mapData: cloneMapDataSafe(activeMapSnapshot.value.mapData),
          capturedAt: Date.now(),
          source: activeMapSnapshot.value.source || 'saveSnapshot'
        }
      }
    } catch (e) {
      console.warn('构建活动地图快照失败（activeMapSnapshot）:', e)
    }

    // 2) 回退出生地内地图快照或出生地地图包
    try {
      const birthplaceData = gameGlobalVars.value.find(v => v.name === 'birthplaceData')?.value
      const bpSnapshot = birthplaceData?.birthplace?.mapSnapshot
      if (bpSnapshot?.mapData) {
        return {
          mapPackId: bpSnapshot.mapPackId || birthplaceData?.birthplace?.mapPackId || null,
          mapPackName: bpSnapshot.mapPackName || birthplaceData?.birthplace?.mapPackName || '',
          mapData: cloneMapDataSafe(bpSnapshot.mapData),
          capturedAt: Date.now(),
          source: bpSnapshot.source || 'birthplaceSnapshot'
        }
      }

      const bpPackId = birthplaceData?.birthplace?.mapPackId
      if (bpPackId) {
        const pack = await db.getMapPack(bpPackId)
        if (pack?.mapData) {
          return {
            mapPackId: pack.id || bpPackId,
            mapPackName: pack.name || birthplaceData?.birthplace?.mapPackName || '',
            mapData: cloneMapDataSafe(pack.mapData),
            capturedAt: Date.now(),
            source: 'birthplaceMapPack'
          }
        }
      }
    } catch (e) {
      console.warn('构建活动地图快照失败（birthplace）:', e)
    }

    // 3) 最后才回退到当前全局选中的地图包
    try {
      const currentPackId = await getCurrentMapPackId()
      if (currentPackId) {
        const pack = await db.getMapPack(currentPackId)
        if (pack?.mapData) {
          return {
            mapPackId: pack.id || currentPackId,
            mapPackName: pack.name || '',
            mapData: cloneMapDataSafe(pack.mapData),
            capturedAt: Date.now(),
            source: 'currentMapPack'
          }
        }
      }
    } catch (e) {
      console.warn('构建活动地图快照失败（currentMapPack）:', e)
    }

    return null
  }

  function stripProxiesAndClone(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    if (obj instanceof Date) {
      return new Date(obj.getTime());
    }
    const rawObj = toRaw(obj);
    
    // 如果该对象已经被打上了 markRaw 标记，我们需要确保深入进去，因为里面可能仍然挂载了 Vue Proxy
    // 原生的 JSON.stringify 在遇到 Proxy 时会引发巨量的依赖收集，而我们这里手动深拷贝。

    if (Array.isArray(rawObj)) {
      const res = [];
      for (let i = 0; i < rawObj.length; i++) {
        const val = stripProxiesAndClone(rawObj[i]);
        res.push(val === undefined ? null : val);
      }
      return res;
    }
    const res = {};
    for (const key in rawObj) {
      if (Object.prototype.hasOwnProperty.call(rawObj, key)) {
        const val = rawObj[key];
        if (typeof val !== 'function' && val !== undefined) {
          res[key] = stripProxiesAndClone(val);
        }
      }
    }
    return res;
  }

  let saveGamePromise = null;
  let saveGameQueued = false;

  async function performSaveGame() {
    if (!currentSaveId.value) return

    let latestMapSnapshot = activeMapSnapshot.value || null
    try {
      const generatedSnapshot = await buildActiveMapSnapshot()
      if (generatedSnapshot?.mapData) {
        latestMapSnapshot = generatedSnapshot
      }
    } catch (e) {
      console.warn('保存前更新地图快照失败，继续使用现有快照:', e)
    }

    activeMapSnapshot.value = latestMapSnapshot
    config.value.worldEvolution = normalizeWorldEvolutionConfig(config.value.worldEvolution)

    // 强制让出主线程，防止阻塞 UI
    await new Promise(resolve => setTimeout(resolve, 15))

    const saveDataRaw = {
      id: currentSaveId.value, // 必须包含 id 作为 keyPath
      config: config.value,
      gameGlobalVars: gameGlobalVars.value,
      storyVideoTasks: storyVideoTasks.value,
      storyImageTasks: storyImageTasks.value,
      macroVars: macroVars.value,
      activeMapSnapshot: latestMapSnapshot,
      apiUsageStats: normalizeSaveApiUsageStats(apiUsageStats.value)
    };

    // 使用自定义克隆函数剥离 Proxy，避免触发大量的 Reactive Getter 造成卡顿
    const saveData = stripProxiesAndClone(saveDataRaw);
    
    // 强制让出主线程给 DB I/O 提供喘息
    await new Promise(resolve => setTimeout(resolve, 15))

    try {
      await db.putSave(saveData)
      
      // 更新元数据
      const saveIndex = saves.value.findIndex(s => s.id === currentSaveId.value)
      if (saveIndex >= 0) {
        saves.value[saveIndex].timestamp = Date.now()
        saves.value[saveIndex].preview = generatePreview()
      }
      await saveGlobalData() // 保存存档列表和全局配置

      // 如果当前存档是云存档，延迟合并为一次后台同步，避免高频保存导致连续大包上传
      if (cloudSaveId.value === currentSaveId.value) {
        queueCloudSaveUpload(currentSaveId.value)
      }
    } catch (e) {
      console.error('保存游戏失败:', e)
    }
  }

  async function saveGame() {
    if (saveGamePromise) {
      saveGameQueued = true;
      return saveGamePromise;
    }

    const run = async () => {
      do {
        saveGameQueued = false;
        await performSaveGame();
      } while (saveGameQueued);
    };

    saveGamePromise = run();
    try {
      await saveGamePromise;
    } finally {
      saveGamePromise = null;
    }
  }

  function queueApiUsageStatsSave() {
    if (!currentSaveId.value) return
    if (apiUsageStatsSaveTimer) {
      clearTimeout(apiUsageStatsSaveTimer)
    }

    apiUsageStatsSaveTimer = setTimeout(async () => {
      apiUsageStatsSaveTimer = null
      try {
        await saveGame()
      } catch (error) {
        console.warn('保存存档级 API 调用统计失败:', error)
      }
    }, API_USAGE_STATS_SAVE_DEBOUNCE_MS)
  }

  function recordApiUsageStat(taskType, stats = {}) {
    if (!stats || typeof stats !== 'object') return null

    const normalizedTaskType = String(taskType || '').trim() || 'unknown'
    const model = String(stats.model || '').trim() || '未知模型'
    const promptTokens = toApiUsagePositiveInt(stats.promptTokens)
    const completionTokens = toApiUsagePositiveInt(stats.completionTokens)
    const totalTokens = toApiUsagePositiveInt(stats.totalTokens) || (promptTokens + completionTokens)
    const totalDuration = toApiUsagePositiveInt(stats.duration)
    const timestamp = Date.now()

    const normalizedCurrent = normalizeSaveApiUsageStats(apiUsageStats.value)
    const previousEntry = normalizedCurrent.models[model] || {
      model,
      calls: 0,
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      totalDuration: 0,
      lastCalledAt: 0,
      tasks: {}
    }
    const previousTask = previousEntry.tasks[normalizedTaskType] || {
      calls: 0,
      totalTokens: 0,
      lastCalledAt: 0
    }

    apiUsageStats.value = {
      ...normalizedCurrent,
      updatedAt: timestamp,
      models: {
        ...normalizedCurrent.models,
        [model]: {
          ...previousEntry,
          model,
          calls: previousEntry.calls + 1,
          promptTokens: previousEntry.promptTokens + promptTokens,
          completionTokens: previousEntry.completionTokens + completionTokens,
          totalTokens: previousEntry.totalTokens + totalTokens,
          totalDuration: previousEntry.totalDuration + totalDuration,
          lastCalledAt: timestamp,
          tasks: {
            ...previousEntry.tasks,
            [normalizedTaskType]: {
              calls: previousTask.calls + 1,
              totalTokens: previousTask.totalTokens + totalTokens,
              lastCalledAt: timestamp
            }
          }
        }
      }
    }

    queueApiUsageStatsSave()
    return apiUsageStats.value.models[model]
  }

  async function deleteSave(saveId) {
    try {
      await db.deleteSave(saveId)
      saves.value = saves.value.filter(s => s.id !== saveId)
      
      // 如果删除的是云存档，清除绑定并请求后端删除
      if (cloudSaveId.value === saveId) {
        cloudSaveId.value = null
        await deleteCloudSave()
      }
      
      await saveGlobalData()
      if (currentSaveId.value === saveId) {
        currentSaveId.value = null
      }
    } catch (e) {
      console.error('删除存档失败:', e)
    }
  }

  // --- 云存档相关 API 交互 ---
  const API_BASE_URL = 'https://api.yijzsl.online/api'

  async function uploadCloudSave(saveId, options = {}) {
    const { silent = false, skipQueue = false } = options

    if (!token.value) throw new Error('未登录')

    if (!skipQueue) {
      if (cloudSaveAutoSyncTimer) {
        clearTimeout(cloudSaveAutoSyncTimer)
        cloudSaveAutoSyncTimer = null
      }

      return new Promise((resolve, reject) => {
        setQueuedCloudSaveUpload(saveId, { silent, waiter: { resolve, reject } })
        drainQueuedCloudSaveUpload().catch(err => {
          console.warn('云存档队列执行失败:', err)
        })
      })
    }

    const saveData = await getFullSave(saveId)
    if (!saveData) throw new Error('读取本地存档失败')

    let requestBody = null
    let requestText = ''
    let estimatedBytes = 0
    let requestFingerprint = ''

    try {
      const preparedPayload = await prepareCloudSavePayload(saveId, saveData)
      requestBody = preparedPayload.requestBody
      requestText = preparedPayload.requestText
      estimatedBytes = preparedPayload.bytes
      requestFingerprint = await createStableCloudSaveFingerprint(buildCloudSaveFingerprintSource(requestBody))
    } catch (error) {
      if (silent) {
        console.warn('[cloud-save] 自动同步已跳过超限存档:', {
          saveId,
          limit: CLOUD_SAVE_MAX_BYTES,
          message: error.message
        })
      }
      throw error
    }

    const tokenTag = getCloudSaveTokenTag()
    const canSkipUpload = Boolean(
      requestFingerprint
      && tokenTag
      && cloudSaveSyncState.value.tokenTag === tokenTag
      && cloudSaveSyncState.value.lastUploadedSaveId === saveId
      && cloudSaveSyncState.value.lastUploadedFingerprint === requestFingerprint
    )

    if (canSkipUpload) {
      cloudSaveId.value = saveId
      updateCloudSaveSyncState({
        tokenTag,
        lastServerFingerprint: requestFingerprint,
        lastServerSaveId: saveId
      })
      await saveGlobalData()
      return true
    }

    const res = await fetch(`${API_BASE_URL}/auth/cloud-save`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token.value}`
      },
      body: requestText
    })

    const data = await res.json().catch(() => ({}))
    if (!data.success) {
      if (res.status === 403 && (data.isBanned || data.message?.includes('封禁') || data.message?.includes('BANNED'))) {
          window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: data.detail || data.message || '您的账号已被管理员封禁。' } }))
          throw new Error('您的账号已被管理员封禁。')
      }
      if (res.status === 413 || data.code === 'REQUEST_TOO_LARGE' || data.code === 'CLOUD_SAVE_TOO_LARGE') {
        throw new Error(data.message || createCloudSaveSizeError(estimatedBytes).message)
      }
      throw new Error(data.message || '上传失败')
    }
    
    cloudSaveId.value = saveId
    updateCloudSaveSyncState({
      tokenTag,
      lastUploadedFingerprint: String(data?.meta?.fingerprint || requestFingerprint || ''),
      lastUploadedSaveId: String(saveId || ''),
      lastUploadedAt: String(data?.meta?.updatedAt || new Date().toISOString()),
      lastServerFingerprint: String(data?.meta?.fingerprint || requestFingerprint || ''),
      lastServerSaveId: String(saveId || ''),
      lastServerUpdatedAt: String(data?.meta?.updatedAt || new Date().toISOString())
    })
    await saveGlobalData()
    return true
  }

  async function syncCloudSave() {
    if (!token.value) return false
    const tokenTag = getCloudSaveTokenTag()

    try {
      const metaRes = await fetch(`${API_BASE_URL}/auth/cloud-save?meta=1`, {
        headers: { 'Authorization': `Bearer ${token.value}` }
      })
      const metaResponse = await metaRes.json().catch(() => ({}))

      if (!metaResponse.success && metaRes.status === 403 && (metaResponse.isBanned || metaResponse.message?.includes('封禁') || metaResponse.message?.includes('BANNED'))) {
          window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: metaResponse.detail || metaResponse.message || '您的账号已被管理员封禁。' } }))
          return false
      }

      if (!(metaResponse.success && metaResponse.data)) {
        if (metaResponse.success && !metaResponse.data) {
          cloudSaveId.value = null
          clearCloudSaveSyncState()
          await saveGlobalData()
        }
        return false
      }

      const cloudMeta = metaResponse.data
      const existingSaveIndex = saves.value.findIndex(s => s.id === cloudMeta.save_id)
      const cloudTime = new Date(cloudMeta.updated_at).getTime()

      updateCloudSaveSyncState({
        tokenTag,
        lastServerFingerprint: String(cloudMeta.fingerprint || ''),
        lastServerSaveId: String(cloudMeta.save_id || ''),
        lastServerUpdatedAt: String(cloudMeta.updated_at || '')
      })

      const hasTrustedMatchingFingerprint = Boolean(
        existingSaveIndex >= 0
        && tokenTag
        && cloudSaveSyncState.value.tokenTag === tokenTag
        && cloudSaveSyncState.value.lastUploadedSaveId === cloudMeta.save_id
        && cloudSaveSyncState.value.lastUploadedFingerprint
        && cloudSaveSyncState.value.lastUploadedFingerprint === cloudMeta.fingerprint
      )

      if (existingSaveIndex >= 0) {
        const localMeta = saves.value[existingSaveIndex]
        if (localMeta.timestamp >= cloudTime || hasTrustedMatchingFingerprint) {
          if (hasTrustedMatchingFingerprint && localMeta.timestamp < cloudTime) {
            saves.value[existingSaveIndex] = {
              ...localMeta,
              name: cloudMeta.name || localMeta.name,
              preview: cloudMeta.preview || localMeta.preview,
              timestamp: cloudTime
            }
          }

          cloudSaveId.value = cloudMeta.save_id
          await saveGlobalData()
          return true
        }
      }

      const res = await fetch(`${API_BASE_URL}/auth/cloud-save`, {
        headers: { 'Authorization': `Bearer ${token.value}` }
      })
      const data = await res.json()
      if (!data.success && res.status === 403 && (data.isBanned || data.message?.includes('封禁') || data.message?.includes('BANNED'))) {
          window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: data.detail || data.message || '您的账号已被管理员封禁。' } }))
          return false
      }
      
      if (data.success && data.data) {
        const cloudData = data.data
        const updatedAt = String(cloudData.updated_at || cloudMeta.updated_at || '')
        const updatedTimestamp = new Date(updatedAt).getTime()

        // 云端较新或本地不存在，写入本地
        await db.putSave(cloudData.game_state)
        
        const newMeta = {
          id: cloudData.save_id,
          name: cloudData.name,
          timestamp: updatedTimestamp,
          preview: cloudData.preview
        }
        
        if (existingSaveIndex >= 0) {
          saves.value[existingSaveIndex] = newMeta
        } else {
          saves.value.push(newMeta)
        }
        
        cloudSaveId.value = cloudData.save_id
        updateCloudSaveSyncState({
          tokenTag,
          lastUploadedFingerprint: String(cloudData.fingerprint || cloudMeta.fingerprint || ''),
          lastUploadedSaveId: String(cloudData.save_id || ''),
          lastUploadedAt: updatedAt,
          lastServerFingerprint: String(cloudData.fingerprint || cloudMeta.fingerprint || ''),
          lastServerSaveId: String(cloudData.save_id || ''),
          lastServerUpdatedAt: updatedAt
        })
        await saveGlobalData()
        return true
      }
    } catch (e) {
      console.error('同步云存档失败:', e)
    }
    return false
  }

  async function deleteCloudSave() {
    clearQueuedCloudSaveUpload()
    if (!token.value) return false
    try {
      await fetch(`${API_BASE_URL}/auth/cloud-save`, {
        method: 'DELETE',
        headers: { 'Authorization': `Bearer ${token.value}` }
      })
      cloudSaveId.value = null
      clearCloudSaveSyncState()
      await saveGlobalData()
      return true
    } catch (e) {
      console.error('删除云端存档失败:', e)
      return false
    }
  }

  // 获取完整存档数据（用于导出）
  async function getFullSave(saveId) {
    try {
      const saveData = await db.getSave(saveId)
      return saveData
    } catch (e) {
      console.error('获取存档失败:', e)
      return null
    }
  }

  function getUniqueImportedSaveName(baseName) {
    const normalizedBase = String(baseName || '').trim() || '导入存档'
    if (!saves.value.some(s => s.name === normalizedBase)) {
      return normalizedBase
    }

    let index = 1
    let candidate = `${normalizedBase} (导入)`
    while (saves.value.some(s => s.name === candidate)) {
      index += 1
      candidate = `${normalizedBase} (导入${index})`
    }
    return candidate
  }

  function repairImportedRuntimeStoryHistory(messages = []) {
    let repairedMissingAssistantCount = 0

    const storyHistory = (Array.isArray(messages) ? messages : []).map((message) => {
      if (!message || typeof message !== 'object' || Array.isArray(message)) {
        return message
      }

      const nextMessage = { ...message }
      if (nextMessage.content != null && typeof nextMessage.content !== 'string') {
        nextMessage.content = String(nextMessage.content)
      }

      const role = String(nextMessage.role || '').trim().toLowerCase()
      const content = String(nextMessage.content || '').trim()
      if (role === 'assistant' && !content) {
        repairedMissingAssistantCount += 1
        nextMessage.content = '[该层AI正文在导出时未被保留，请在原设备使用修复后的版本重新导出此存档。]'
        nextMessage.exportContentMissing = true
      }

      return nextMessage
    })

    return {
      storyHistory,
      repairedMissingAssistantCount
    }
  }

  function repairImportedGameGlobalVars(rawGameGlobalVars = []) {
    let repairedMissingAssistantCount = 0

    const gameGlobalVars = (Array.isArray(rawGameGlobalVars) ? rawGameGlobalVars : []).map((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) {
        return item
      }

      if (String(item.name || '').trim() !== 'runtimeState') {
        return item
      }

      const runtimeState = item.value && typeof item.value === 'object' && !Array.isArray(item.value)
        ? { ...item.value }
        : {}

      if (!Array.isArray(runtimeState.storyHistory)) {
        return { ...item, value: runtimeState }
      }

      const repairedHistoryResult = repairImportedRuntimeStoryHistory(runtimeState.storyHistory)
      repairedMissingAssistantCount += repairedHistoryResult.repairedMissingAssistantCount
      runtimeState.storyHistory = repairedHistoryResult.storyHistory

      return {
        ...item,
        value: runtimeState
      }
    })

    return {
      gameGlobalVars,
      repairedMissingAssistantCount
    }
  }

  function normalizeImportedSaveData(rawData) {
    if (!rawData || typeof rawData !== 'object') {
      throw new Error('存档数据格式无效')
    }

    const payload = rawData.save && typeof rawData.save === 'object' ? rawData.save : rawData

    const hasWrappedGameState = payload.gameState && typeof payload.gameState === 'object'
    const hasDirectGameState = (
      payload.config !== undefined ||
      payload.gameGlobalVars !== undefined ||
      payload.storyVideoTasks !== undefined ||
      payload.macroVars !== undefined ||
      payload.activeMapSnapshot !== undefined
    )

    if (!hasWrappedGameState && !hasDirectGameState) {
      throw new Error('文件中未找到有效存档数据')
    }

    const gameState = hasWrappedGameState ? payload.gameState : payload
    const repairedGameGlobalVarsResult = repairImportedGameGlobalVars(
      Array.isArray(gameState.gameGlobalVars) ? gameState.gameGlobalVars : []
    )

    return {
      id: String(payload.id || gameState.id || '').trim() || generateId(),
      name: String(payload.name || payload.saveName || '').trim() || '导入存档',
      timestamp: Number(payload.timestamp || payload.updatedAt || Date.now()) || Date.now(),
      preview: String(payload.preview || '').trim(),
      config: (gameState.config && typeof gameState.config === 'object') ? gameState.config : {},
      gameGlobalVars: repairedGameGlobalVarsResult.gameGlobalVars,
      repairedMissingAssistantCount: repairedGameGlobalVarsResult.repairedMissingAssistantCount,
      storyVideoTasks: Array.isArray(gameState.storyVideoTasks) ? gameState.storyVideoTasks : [],
      storyImageTasks: Array.isArray(gameState.storyImageTasks) ? gameState.storyImageTasks : [],
      macroVars: (gameState.macroVars && typeof gameState.macroVars === 'object') ? gameState.macroVars : {},
      activeMapSnapshot: gameState.activeMapSnapshot || payload.activeMapSnapshot || null
    }
  }

  // 导入存档
  async function importSave(saveData) {
    try {
      const normalized = normalizeImportedSaveData(saveData)

      let finalId = normalized.id
      while (saves.value.some(s => s.id === finalId)) {
        finalId = generateId()
      }

      const finalName = getUniqueImportedSaveName(normalized.name)
      const finalTimestamp = normalized.timestamp > 0 ? normalized.timestamp : Date.now()
      const finalPreview = normalized.preview || generatePreviewFromGlobalVars(normalized.gameGlobalVars) || '异世界冒险'

      // 保存到数据库
      await db.putSave(JSON.parse(JSON.stringify({
        id: finalId,
        config: normalized.config,
        gameGlobalVars: normalized.gameGlobalVars,
        storyVideoTasks: normalized.storyVideoTasks,
        storyImageTasks: normalized.storyImageTasks,
        macroVars: normalized.macroVars,
        activeMapSnapshot: normalized.activeMapSnapshot
      })))

      const importedMeta = {
        id: finalId,
        name: finalName,
        timestamp: finalTimestamp,
        preview: finalPreview,
        repairedMissingAssistantCount: Number(normalized.repairedMissingAssistantCount || 0)
      }

      const persistedMeta = {
        id: finalId,
        name: finalName,
        timestamp: finalTimestamp,
        preview: finalPreview
      }

      // 添加到存档列表
      const existedIndex = saves.value.findIndex(s => s.id === finalId)
      if (existedIndex >= 0) {
        saves.value[existedIndex] = persistedMeta
      } else {
        saves.value.push(persistedMeta)
      }

      await saveGlobalData()
      return importedMeta
    } catch (e) {
      console.error('导入存档失败:', e)
      return null
    }
  }

  async function saveGlobalData() {
    try {
      globalConfig.value.mainApi = normalizeMainApiConfig(globalConfig.value.mainApi)
      globalConfig.value.agentAssistant = normalizeAgentAssistantConfig(globalConfig.value.agentAssistant)
      globalConfig.value.storyImageConfig = normalizeStoryImageConfig(globalConfig.value.storyImageConfig)
      globalConfig.value.memorySystem = normalizeMemorySystemConfig(globalConfig.value.memorySystem)
      globalConfig.value.theme = normalizeThemeConfig(globalConfig.value.theme)
      cloudSaveSyncState.value = normalizeCloudSaveSyncState(cloudSaveSyncState.value)
      await db.putGlobal('globalConfig', JSON.parse(JSON.stringify(globalConfig.value)))
      await db.putGlobal('saves', JSON.parse(JSON.stringify(saves.value)))
      await db.putGlobal('regexScripts', JSON.parse(JSON.stringify(globalConfig.value.regexScripts || [])))
      await db.putGlobal('globalRegexScripts', JSON.parse(JSON.stringify(globalConfig.value.globalRegexScripts || [])))
      await db.putGlobal('playTimeStats', JSON.parse(JSON.stringify(playTimeStats.value)))
      await db.putGlobal('cloudSaveSyncState', JSON.parse(JSON.stringify(cloudSaveSyncState.value)))
      await db.putGlobal('activeDlcId', activeDlcId.value)
    } catch (e) {
      console.error('保存全局数据失败:', e)
    }
  }

  // --- DLC 包管理 ---
  function createDlcPackDraft(name = '新DLC') {
    const draftName = String(name || '').trim() || '新DLC'
    const draft = normalizeDlcPack({
      id: generateId(),
      name: draftName,
      title: draftName,
      subtitle: 'CUSTOM DLC',
      description: '',
      author: '玩家自制',
      version: '1.0.0',
      cover: {
        theme: 'book',
        tilt: -8,
        accent: '#d4a853',
        emblem: 'fas fa-feather-alt',
        image: '',
        embossText: draftName
      },
      data: {
        difficulties: createDefaultDlcDifficultyList(),
        eras: [],
        races: [],
        talents: [],
        mapPack: {
          id: 'default_map_pack',
          name: '异界转生录大世界地图',
          description: '异界转生录缝合大世界默认出生地地图。',
          mapData: cloneSerializable(defaultMapData, defaultMapData)
        },
        worldBookPacks: [],
        presetPack: null,
        variableDesign: createDefaultDlcVariableDesign(),
        variablePromptPreset: resolveDefaultDlcVariablePromptPreset(),
        settings: {
          useOriginalFlow: false,
          creationVisualPreset: 'start-game',
          editorVisualPreset: 'settings-panel'
        }
      }
    })
    draft.createdAt = Date.now()
    draft.updatedAt = draft.createdAt
    return draft
  }

  async function getDlcPacks() {
    try {
      const packs = await db.getAllDlcPacks()
      const normalizedPacks = Array.isArray(packs) ? packs.map(pack => normalizeDlcPack(pack)) : []
      const hasBuiltinPack = normalizedPacks.some(pack => isBuiltinDlcId(pack.id))
      const mergedPacks = hasBuiltinPack ? normalizedPacks : [createBuiltinDlcPack(), ...normalizedPacks]
      return mergedPacks.sort((a, b) => {
        if (a.isBuiltin) return -1
        if (b.isBuiltin) return 1
        return Number(b.updatedAt || 0) - Number(a.updatedAt || 0)
      })
    } catch (e) {
      console.error('获取DLC列表失败:', e)
      return [createBuiltinDlcPack()]
    }
  }

  async function getDlcPack(id) {
    const targetId = String(id || '').trim()
    if (!targetId) return null
    if (isBuiltinDlcId(targetId)) return createBuiltinDlcPack()
    try {
      const pack = await db.getDlcPack(targetId)
      return pack ? normalizeDlcPack(pack) : null
    } catch (e) {
      console.error('获取DLC失败:', e)
      return null
    }
  }

  async function saveDlcPack(pack) {
    try {
      const safePack = normalizeDlcPack(pack)
      if (safePack.isBuiltin || isBuiltinDlcId(safePack.id)) {
        throw new Error('内置 DLC 不支持直接覆盖保存')
      }
      if (!safePack.id) {
        safePack.id = generateId()
      }
      if (!safePack.createdAt) {
        safePack.createdAt = Date.now()
      }
      safePack.updatedAt = Date.now()
      await db.saveDlcPack(cloneSerializable(safePack, safePack))
      return safePack.id
    } catch (e) {
      console.error('保存DLC失败:', e)
      return null
    }
  }

  async function deleteDlcPack(id) {
    const targetId = String(id || '').trim()
    if (!targetId || isBuiltinDlcId(targetId)) return false
    try {
      await db.deleteDlcPack(targetId)
      if (activeDlcId.value === targetId) {
        activeDlcId.value = null
        await db.putGlobal('activeDlcId', null)
      }
      return true
    } catch (e) {
      console.error('删除DLC失败:', e)
      return false
    }
  }

  async function getActiveDlcId() {
    if (typeof activeDlcId.value === 'string' && activeDlcId.value.trim()) {
      return activeDlcId.value.trim()
    }
    try {
      const storedId = await db.getGlobal('activeDlcId')
      activeDlcId.value = typeof storedId === 'string' && storedId.trim() ? storedId.trim() : null
      return activeDlcId.value
    } catch (e) {
      console.error('获取当前DLC ID失败:', e)
      return null
    }
  }

  async function setActiveDlcId(id) {
    const targetId = typeof id === 'string' && id.trim() ? id.trim() : null
    try {
      if (targetId) {
        const pack = await getDlcPack(targetId)
        if (!pack) {
          throw new Error('目标 DLC 不存在')
        }
      }
      activeDlcId.value = targetId
      await db.putGlobal('activeDlcId', targetId)
      return true
    } catch (e) {
      console.error('设置当前DLC ID失败:', e)
      return false
    }
  }

  async function getActiveDlcPack() {
    const targetId = await getActiveDlcId()
    if (!targetId) return null
    return await getDlcPack(targetId)
  }

  async function getUniqueImportedDlcName(baseName) {
    const normalizedBase = String(baseName || '').trim() || '导入DLC'
    const existingPacks = await getDlcPacks()
    if (!existingPacks.some(pack => pack?.name === normalizedBase)) {
      return normalizedBase
    }

    let index = 1
    let candidate = `${normalizedBase} (导入)`
    while (existingPacks.some(pack => pack?.name === candidate)) {
      index += 1
      candidate = `${normalizedBase} (导入${index})`
    }
    return candidate
  }

  function normalizeImportedDlcPack(rawData) {
    if (!rawData || typeof rawData !== 'object') {
      throw new Error('DLC 数据格式无效')
    }
    const payload = rawData.pack && typeof rawData.pack === 'object' ? rawData.pack : rawData
    return normalizeDlcPack(payload)
  }

  async function importDlcPack(rawData) {
    try {
      const importedPack = normalizeImportedDlcPack(rawData)
      importedPack.id = ''
      importedPack.isBuiltin = false
      importedPack.editable = true
      importedPack.deletable = true
      importedPack.name = await getUniqueImportedDlcName(importedPack.name || importedPack.title)
      importedPack.title = importedPack.title || importedPack.name
      const savedId = await saveDlcPack(importedPack)
      if (!savedId) return null
      return await getDlcPack(savedId)
    } catch (e) {
      console.error('导入DLC失败:', e)
      return null
    }
  }

  async function exportDlcPack(idOrPack) {
    try {
      const pack = typeof idOrPack === 'string'
        ? await getDlcPack(idOrPack)
        : (idOrPack ? normalizeDlcPack(idOrPack) : null)
      if (!pack) return null
      return {
        type: 'yishijie-dlc-pack',
        version: 1,
        exportedAt: new Date().toISOString(),
        pack: normalizeDlcPack(pack)
      }
    } catch (e) {
      console.error('导出DLC失败:', e)
      return null
    }
  }

  // --- 角色包管理 ---
  async function getActorPacks() {
    try {
      const packs = await db.getGlobal('actorPacks')
      return packs || []
    } catch (e) {
      console.error('获取角色包失败:', e)
      return []
    }
  }

  async function saveActorPacks(packs) {
    try {
      await db.putGlobal('actorPacks', JSON.parse(JSON.stringify(packs)))
    } catch (e) {
      console.error('保存角色包失败:', e)
    }
  }

  // --- 天赋包管理 ---
  
  /**
   * 获取所有天赋包
   * @returns {Promise<Array>}
   */
  async function getTalentPacks() {
    try {
      const packs = await db.getAllTalentPacks()
      return packs || []
    } catch (e) {
      console.error('获取天赋包失败:', e)
      return []
    }
  }

  /**
   * 获取单个天赋包
   * @param {string} id - 天赋包ID
   * @returns {Promise<Object|null>}
   */
  async function getTalentPack(id) {
    try {
      return await db.getTalentPack(id)
    } catch (e) {
      console.error('获取天赋包失败:', e)
      return null
    }
  }

  /**
   * 保存天赋包
   * @param {Object} pack - 天赋包数据
   * @returns {Promise<string|null>}
   */
  async function saveTalentPack(pack) {
    try {
      // 确保有ID
      if (!pack.id) {
        pack.id = generateId()
      }
      // 确保有创建时间
      if (!pack.createdAt) {
        pack.createdAt = Date.now()
      }
      pack.updatedAt = Date.now()
      
      await db.saveTalentPack(JSON.parse(JSON.stringify(pack)))
      return pack.id
    } catch (e) {
      console.error('保存天赋包失败:', e)
      return null
    }
  }

  /**
   * 删除天赋包
   * @param {string} id - 天赋包ID
   * @returns {Promise<boolean>}
   */
  async function deleteTalentPack(id) {
    try {
      await db.deleteTalentPack(id)
      return true
    } catch (e) {
      console.error('删除天赋包失败:', e)
      return false
    }
  }

  /**
   * 获取当前选中的天赋包ID
   * @returns {Promise<string|null>}
   */
  async function getCurrentTalentPackId() {
    try {
      return await db.getGlobal('currentTalentPackId')
    } catch (e) {
      console.error('获取当前天赋包ID失败:', e)
      return null
    }
  }

  /**
   * 设置当前选中的天赋包ID
   * @param {string} id - 天赋包ID
   */
  async function setCurrentTalentPackId(id) {
    try {
      await db.putGlobal('currentTalentPackId', id)
    } catch (e) {
      console.error('设置当前天赋包ID失败:', e)
    }
  }

  // --- 种族包管理 ---
  
  /**
   * 获取所有种族包
   * @returns {Promise<Array>}
   */
  async function getRacePacks() {
    try {
      const packs = await db.getAllRacePacks()
      return packs || []
    } catch (e) {
      console.error('获取种族包失败:', e)
      return []
    }
  }

  /**
   * 获取单个种族包
   * @param {string} id - 种族包ID
   * @returns {Promise<Object|null>}
   */
  async function getRacePack(id) {
    try {
      return await db.getRacePack(id)
    } catch (e) {
      console.error('获取种族包失败:', e)
      return null
    }
  }

  /**
   * 保存种族包
   * @param {Object} pack - 种族包数据
   * @returns {Promise<string|null>}
   */
  async function saveRacePack(pack) {
    try {
      // 确保有ID
      if (!pack.id) {
        pack.id = generateId()
      }
      // 确保有创建时间
      if (!pack.createdAt) {
        pack.createdAt = Date.now()
      }
      pack.updatedAt = Date.now()
      
      await db.saveRacePack(JSON.parse(JSON.stringify(pack)))
      return pack.id
    } catch (e) {
      console.error('保存种族包失败:', e)
      return null
    }
  }

  /**
   * 删除种族包
   * @param {string} id - 种族包ID
   * @returns {Promise<boolean>}
   */
  async function deleteRacePack(id) {
    try {
      await db.deleteRacePack(id)
      return true
    } catch (e) {
      console.error('删除种族包失败:', e)
      return false
    }
  }

  /**
   * 获取当前选中的种族包ID
   * @returns {Promise<string|null>}
   */
  async function getCurrentRacePackId() {
    try {
      return await db.getGlobal('currentRacePackId')
    } catch (e) {
      console.error('获取当前种族包ID失败:', e)
      return null
    }
  }

  /**
   * 设置当前选中的种族包ID
   * @param {string} id - 种族包ID
   */
  async function setCurrentRacePackId(id) {
    try {
      await db.putGlobal('currentRacePackId', id)
    } catch (e) {
      console.error('设置当前种族包ID失败:', e)
    }
  }

  // --- 地图包管理 ---
  
  /**
   * 获取所有地图包
   * @returns {Promise<Array>}
   */
  async function getMapPacks() {
    try {
      const packs = await db.getAllMapPacks()
      return packs || []
    } catch (e) {
      console.error('获取地图包失败:', e)
      return []
    }
  }

  /**
   * 获取单个地图包
   * @param {string} id - 地图包ID
   * @returns {Promise<Object|null>}
   */
  async function getMapPack(id) {
    try {
      return await db.getMapPack(id)
    } catch (e) {
      console.error('获取地图包失败:', e)
      return null
    }
  }

  /**
   * 保存地图包
   * @param {Object} pack - 地图包数据
   * @returns {Promise<string|null>}
   */
  async function saveMapPack(pack) {
    try {
      // 确保有ID
      if (!pack.id) {
        pack.id = generateId()
      }
      // 确保有创建时间
      if (!pack.createdAt) {
        pack.createdAt = Date.now()
      }
      pack.updatedAt = Date.now()
      
      await db.saveMapPack(JSON.parse(JSON.stringify(pack)))
      return pack.id
    } catch (e) {
      console.error('保存地图包失败:', e)
      return null
    }
  }

  /**
   * 删除地图包
   * @param {string} id - 地图包ID
   * @returns {Promise<boolean>}
   */
  async function deleteMapPack(id) {
    try {
      await db.deleteMapPack(id)
      return true
    } catch (e) {
      console.error('删除地图包失败:', e)
      return false
    }
  }

  /**
   * 获取当前选中的地图包ID
   * @returns {Promise<string|null>}
   */
  async function getCurrentMapPackId() {
    try {
      return await db.getGlobal('currentMapPackId')
    } catch (e) {
      console.error('获取当前地图包ID失败:', e)
      return null
    }
  }

  /**
   * 设置当前选中的地图包ID
   * @param {string} id - 地图包ID
   */
  async function setCurrentMapPackId(id) {
    try {
      await db.putGlobal('currentMapPackId', id)
    } catch (e) {
      console.error('设置当前地图包ID失败:', e)
    }
  }

  // --- 时代表管理 ---
  
  /**
   * 获取所有时代表
   * @returns {Promise<Array>}
   */
  async function getEraPacks() {
    try {
      const packs = await db.getAllEraPacks()
      return packs || []
    } catch (e) {
      console.error('获取时代表失败:', e)
      return []
    }
  }

  /**
   * 获取单个时代表
   * @param {string} id - 时代表ID
   * @returns {Promise<Object|null>}
   */
  async function getEraPack(id) {
    try {
      return await db.getEraPack(id)
    } catch (e) {
      console.error('获取时代表失败:', e)
      return null
    }
  }

  /**
   * 保存时代表
   * @param {Object} pack - 时代表数据
   * @returns {Promise<string|null>}
   */
  async function saveEraPack(pack) {
    try {
      // 确保有ID
      if (!pack.id) {
        pack.id = generateId()
      }
      // 确保有创建时间
      if (!pack.createdAt) {
        pack.createdAt = Date.now()
      }
      pack.updatedAt = Date.now()
      
      await db.saveEraPack(JSON.parse(JSON.stringify(pack)))
      return pack.id
    } catch (e) {
      console.error('保存时代表失败:', e)
      return null
    }
  }

  /**
   * 删除时代表
   * @param {string} id - 时代表ID
   * @returns {Promise<boolean>}
   */
  async function deleteEraPack(id) {
    try {
      await db.deleteEraPack(id)
      return true
    } catch (e) {
      console.error('删除时代表失败:', e)
      return false
    }
  }

  /**
   * 获取当前选中的时代表ID
   * @returns {Promise<string|null>}
   */
  async function getCurrentEraPackId() {
    try {
      return await db.getGlobal('currentEraPackId')
    } catch (e) {
      console.error('获取当前时代表ID失败:', e)
      return null
    }
  }

  /**
   * 设置当前选中的时代表ID
   * @param {string} id - 时代表ID
   */
  async function setCurrentEraPackId(id) {
    try {
      await db.putGlobal('currentEraPackId', id)
    } catch (e) {
      console.error('设置当前时代表ID失败:', e)
    }
  }

  // --- 世界书包管理 ---
  
  async function persistStoryBookPromptTemplateMigrationIfNeeded(pack) {
    if (!isPlainObject(pack)) return pack

    const type = String(pack.type || 'worldbook').trim().toLowerCase()
    if (type !== 'storybook') return pack

    const currentVersion = Number(pack.storyGraph?.settings?.promptTemplateVersion) || 0
    if (currentVersion >= STORYBOOK_PROMPT_TEMPLATE_FORCE_RESET_VERSION) {
      return pack
    }

    const normalizedPack = normalizeDlcWorldBookPack(pack)
    normalizedPack.createdAt = Number(pack.createdAt || normalizedPack.createdAt || 0) || Date.now()
    normalizedPack.updatedAt = Number(pack.updatedAt || normalizedPack.updatedAt || 0) || Date.now()

    try {
      await db.saveWorldInfoPack(JSON.parse(JSON.stringify(normalizedPack)))
    } catch (error) {
      console.error('剧情书默认提示词强制恢复迁移失败:', error)
    }

    return normalizedPack
  }

  /**
   * 获取所有世界书包
   * @returns {Promise<Array>}
   */
  async function getWorldInfoPacks() {
    try {
      const packs = await db.getAllWorldInfoPacks()
      const safePacks = Array.isArray(packs) ? packs : []
      return await Promise.all(safePacks.map(pack => persistStoryBookPromptTemplateMigrationIfNeeded(pack)))
    } catch (e) {
      console.error('获取世界书包失败:', e)
      return []
    }
  }

  /**
   * 获取单个世界书包
   * @param {string} id - 世界书包ID
   * @returns {Promise<Object|null>}
   */
  async function getWorldInfoPack(id) {
    try {
      const pack = await db.getWorldInfoPack(id)
      return await persistStoryBookPromptTemplateMigrationIfNeeded(pack)
    } catch (e) {
      console.error('获取世界书包失败:', e)
      return null
    }
  }

  /**
   * 保存世界书包
   * @param {Object} pack - 世界书包数据
   * @returns {Promise<string|null>}
   */
  async function saveWorldInfoPack(pack) {
    try {
      const normalizedPack = normalizeDlcWorldBookPack(pack)
      if (!normalizedPack.id) {
        normalizedPack.id = generateId()
      }
      if (!normalizedPack.createdAt) {
        normalizedPack.createdAt = Date.now()
      }
      normalizedPack.updatedAt = Date.now()

      await db.saveWorldInfoPack(JSON.parse(JSON.stringify(normalizedPack)))
      return normalizedPack.id
    } catch (e) {
      console.error('保存世界书包失败:', e)
      return null
    }
  }

  /**
   * 删除世界书包
   * @param {string} id - 世界书包ID
   * @returns {Promise<boolean>}
   */
  async function deleteWorldInfoPack(id) {
    try {
      if (String(id || '').trim() === BUILTIN_WORLD_BOOK_ID) {
        console.warn('内置世界书不能删除:', id)
        return false
      }
      await db.deleteWorldInfoPack(id)
      return true
    } catch (e) {
      console.error('删除世界书包失败:', e)
      return false
    }
  }

  async function getCurrentStoryBookPackId() {
    try {
      const savedId = await db.getGlobal('currentStoryBookPackId')
      return normalizeCurrentStoryBookPackId(savedId)
    } catch (e) {
      console.error('获取当前剧情书包ID失败:', e)
      return null
    }
  }

  async function setCurrentStoryBookPackId(id) {
    try {
      const validId = normalizeCurrentStoryBookPackId(id)
      await db.putGlobal('currentStoryBookPackId', validId)
    } catch (e) {
      console.error('设置当前剧情书包ID失败:', e)
    }
  }

  async function updateCurrentStoryBookRuntime(updater) {
    try {
      const currentId = await getCurrentStoryBookPackId()
      if (!currentId) return null

      const rawPack = await db.getWorldInfoPack(currentId)
      if (!rawPack) return null

      const normalizedPack = normalizeDlcWorldBookPack(rawPack)
      if (normalizedPack.type !== 'storybook') return null

      const previousRuntime = normalizedPack.storyGraph?.runtime && typeof normalizedPack.storyGraph.runtime === 'object'
        ? JSON.parse(JSON.stringify(normalizedPack.storyGraph.runtime))
        : {}

      let nextRuntime = typeof updater === 'function'
        ? updater(previousRuntime, JSON.parse(JSON.stringify(normalizedPack)))
        : updater

      if (!nextRuntime || typeof nextRuntime !== 'object') {
        nextRuntime = previousRuntime
      }

      normalizedPack.storyGraph = {
        ...(normalizedPack.storyGraph || {}),
        runtime: {
          ...previousRuntime,
          ...nextRuntime,
          currentNodeId: String(nextRuntime.currentNodeId || previousRuntime.currentNodeId || normalizedPack.storyGraph?.rootNodeId || '').trim(),
          visitedNodeIds: Array.isArray(nextRuntime.visitedNodeIds)
            ? [...new Set(nextRuntime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
            : (Array.isArray(previousRuntime.visitedNodeIds)
                ? [...new Set(previousRuntime.visitedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
                : []),
          lastInjectedNodeIds: Array.isArray(nextRuntime.lastInjectedNodeIds)
            ? [...new Set(nextRuntime.lastInjectedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
            : (Array.isArray(previousRuntime.lastInjectedNodeIds)
                ? [...new Set(previousRuntime.lastInjectedNodeIds.map(id => String(id || '').trim()).filter(Boolean))]
                : []),
          lastEvaluatedAt: Number.isFinite(Number(nextRuntime.lastEvaluatedAt))
            ? Number(nextRuntime.lastEvaluatedAt)
            : (Number(previousRuntime.lastEvaluatedAt) || 0),
          evaluationTurnCounter: Number.isFinite(Number(nextRuntime.evaluationTurnCounter))
            ? Number(nextRuntime.evaluationTurnCounter)
            : (Number(previousRuntime.evaluationTurnCounter) || 0)
        }
      }

      await saveWorldInfoPack(normalizedPack)
      return normalizedPack.storyGraph.runtime
    } catch (e) {
      console.error('更新当前剧情书运行态失败:', e)
      return null
    }
  }

  function normalizeCurrentStoryBookPackId(id = '') {
    const normalizedId = String(id || '').trim()
    if (!normalizedId || normalizedId.startsWith('dlc_runtime_')) return null
    return normalizedId
  }

  function isLegacyDlcRuntimeWorldInfoPackId(id = '') {
    return String(id || '').trim().startsWith('dlc_runtime_')
  }

  function normalizeCurrentWorldInfoPackIds(ids = []) {
    return [...new Set(
      (Array.isArray(ids) ? ids : [])
        .map(id => String(id || '').trim())
        .filter(id => id && !isLegacyDlcRuntimeWorldInfoPackId(id))
    )]
  }

  /**
   * 获取当前选中的世界书包ID列表（多选）
   * @returns {Promise<string[]>}
   */
  async function getCurrentWorldInfoPackIds() {
    try {
      const sanitizeAndPersist = async (rawIds) => {
        const sourceIds = Array.isArray(rawIds)
          ? rawIds.map(id => String(id || '').trim()).filter(Boolean)
          : []
        const normalizedIds = normalizeCurrentWorldInfoPackIds(rawIds)
        if (
          normalizedIds.length !== sourceIds.length
          || normalizedIds.some((id, index) => id !== sourceIds[index])
        ) {
          await db.putGlobal('currentWorldInfoPackIds', normalizedIds)
        }
        return normalizedIds
      }

      const ids = await db.getGlobal('currentWorldInfoPackIds')
      if (Array.isArray(ids)) return await sanitizeAndPersist(ids)
      // 兼容旧版单选数据迁移
      const oldId = await db.getGlobal('currentWorldInfoPackId')
      if (oldId) {
        // 自动迁移到新格式
        return await sanitizeAndPersist([oldId])
      }
      return []
    } catch (e) {
      console.error('获取当前世界书包ID列表失败:', e)
      return []
    }
  }

  /**
   * 兼容旧接口：获取当前选中的世界书包ID（返回第一个或null）
   * @returns {Promise<string|null>}
   */
  async function getCurrentWorldInfoPackId() {
    const ids = await getCurrentWorldInfoPackIds()
    return ids.length > 0 ? ids[0] : null
  }

  /**
   * 设置当前选中的世界书包ID列表（多选）
   * @param {string[]} ids - 世界书包ID数组
   */
  async function setCurrentWorldInfoPackIds(ids) {
    try {
      const validIds = normalizeCurrentWorldInfoPackIds(ids)
      await db.putGlobal('currentWorldInfoPackIds', validIds)
    } catch (e) {
      console.error('设置当前世界书包ID列表失败:', e)
    }
  }

  /**
   * 兼容旧接口：设置当前选中的世界书包ID（单个）
   * @param {string|null} id - 世界书包ID
   */
  async function setCurrentWorldInfoPackId(id) {
    try {
      if (id) {
        await setCurrentWorldInfoPackIds([id])
      } else {
        await setCurrentWorldInfoPackIds([])
      }
    } catch (e) {
      console.error('设置当前世界书包ID失败:', e)
    }
  }

  // --- 预设包管理 ---
  
  /**
   * 获取所有预设包
   * @returns {Promise<Array>}
   */
  async function getPresetPacks() {
    try {
      const packs = await db.getAllPresetPacks()
      return packs || []
    } catch (e) {
      console.error('获取预设包失败:', e)
      return []
    }
  }

  /**
   * 获取单个预设包
   * @param {string} id - 预设包ID
   * @returns {Promise<Object|null>}
   */
  async function getPresetPack(id) {
    try {
      return await db.getPresetPack(id)
    } catch (e) {
      console.error('获取预设包失败:', e)
      return null
    }
  }

  /**
   * 保存预设包
   * @param {Object} pack - 预设包数据
   * @returns {Promise<string|null>}
   */
  async function syncRuntimePresetPackBackToActiveDlc(serializedPack) {
    const activeId = String(activeDlcId.value || '').trim()
    const presetId = String(serializedPack?.id || '').trim()
    if (!activeId || !presetId || isBuiltinDlcId(activeId)) {
      return
    }

    const expectedRuntimePresetId = createDlcRuntimePackId('preset', activeId)
    if (presetId !== expectedRuntimePresetId) {
      return
    }

    try {
      const currentDlcPack = await db.getDlcPack(activeId)
      if (!currentDlcPack) {
        return
      }

      const normalizedDlcPack = normalizeDlcPack(currentDlcPack)
      if (!normalizedDlcPack || normalizedDlcPack.isBuiltin) {
        return
      }

      const existingSourcePreset = normalizedDlcPack.data?.presetPack || null
      const runtimePresetName = String(serializedPack.name || '').trim()
      const strippedRuntimePresetName = stripDlcRuntimePresetNamePrefix(runtimePresetName)
      const sourcePresetName = String(
        strippedRuntimePresetName ||
        serializedPack.dlcRuntimeSourcePresetName ||
        existingSourcePreset?.name ||
        runtimePresetName ||
        ''
      ).trim()

      normalizedDlcPack.data.presetPack = normalizeDlcPresetPack({
        ...serializedPack,
        id: String(serializedPack.dlcRuntimeSourcePresetId || existingSourcePreset?.id || serializedPack.id || '').trim(),
        name: sourcePresetName || 'DLC preset',
        createdAt: Number(existingSourcePreset?.createdAt || serializedPack.createdAt || 0) || Date.now(),
        updatedAt: Number(serializedPack.updatedAt || 0) || Date.now()
      })
      normalizedDlcPack.updatedAt = Date.now()

      await db.saveDlcPack(cloneSerializable(normalizedDlcPack, normalizedDlcPack))
    } catch (e) {
      console.error('Failed to sync DLC runtime preset back to DLC pack:', e)
    }
  }

  async function savePresetPack(pack, options = {}) {
    try {
      // 确保有ID
      if (!pack.id) {
        pack.id = generateId()
      }
      // 确保有创建时间
      if (!pack.createdAt) {
        pack.createdAt = Date.now()
      }
      pack.updatedAt = Date.now()

      const serializedPack = JSON.parse(JSON.stringify(pack))
      await db.savePresetPack(serializedPack)

      // 当前活动预设保存后，需要同步刷新运行态 currentPreset。
      // 否则提示词构建链路会继续读取旧的 regex_scripts / prompts，
      // 导致刚保存的“仅 Prompt”等修改在本轮运行中不生效。
      const activePresetId = String(globalConfig.value.currentPresetId || currentPreset.value?.id || '').trim()
      if (activePresetId && activePresetId === String(serializedPack.id || '').trim()) {
        currentPreset.value = serializedPack
      }

      if (options?.syncDlcSource !== false) {
        await syncRuntimePresetPackBackToActiveDlc(serializedPack)
      }

      return pack.id
    } catch (e) {
      console.error('保存预设包失败:', e)
      return null
    }
  }

  /**
   * 删除预设包
   * @param {string} id - 预设包ID
   * @returns {Promise<boolean>}
   */
  async function deletePresetPack(id) {
    try {
      if (BUILTIN_PRESET_PACK_IDS.includes(String(id || '').trim())) {
        console.warn('内置预设不能删除:', id)
        return false
      }
      await db.deletePresetPack(id)
      return true
    } catch (e) {
      console.error('删除预设包失败:', e)
      return false
    }
  }

  /**
   * 获取当前选中的预设包ID
   * @returns {Promise<string|null>}
   */
  async function getCurrentPresetPackId() {
    try {
      return await db.getGlobal('currentPresetPackId')
    } catch (e) {
      console.error('获取当前预设包ID失败:', e)
      return null
    }
  }

  /**
   * 设置当前选中的预设包ID
   * @param {string} id - 预设包ID
   */
  async function setCurrentPresetPackId(id) {
    try {
      await db.putGlobal('currentPresetPackId', id)
      globalConfig.value.currentPresetId = id
      if (id) {
        currentPreset.value = await db.getPresetPack(id)
      } else {
        currentPreset.value = null
      }
    } catch (e) {
      console.error('设置当前预设包ID失败:', e)
    }
  }

  async function loadGlobalData() {
    try {
      const gConfig = await db.getGlobal('globalConfig')
      if (gConfig) {
        globalConfig.value = { ...globalConfig.value, ...gConfig }

        // 兼容旧数据：历史上 API 设置页错误复用了 currentPresetId 字段
        // 如果它命中了 API 预设列表，则迁移到 currentApiPresetId，避免覆盖当前提示词预设包
        if (
          !globalConfig.value.currentApiPresetId &&
          globalConfig.value.currentPresetId &&
          Array.isArray(globalConfig.value.apiPresets) &&
          globalConfig.value.apiPresets.some(p => p?.id === globalConfig.value.currentPresetId)
        ) {
          globalConfig.value.currentApiPresetId = globalConfig.value.currentPresetId
        }
      }

      globalConfig.value.mainApi = normalizeMainApiConfig(globalConfig.value.mainApi)
      globalConfig.value.storyImageConfig = normalizeStoryImageConfig(globalConfig.value.storyImageConfig)
      globalConfig.value.memorySystem = normalizeMemorySystemConfig(globalConfig.value.memorySystem)
      globalConfig.value.theme = normalizeThemeConfig(globalConfig.value.theme)
      
      const gSaves = await db.getGlobal('saves')
      if (gSaves) {
        // 修复旧存档的预览文本
        saves.value = gSaves.map(s => {
          if (s.preview && (s.preview.includes('第 0 轮') || s.preview.includes('0 人存活') || s.preview.includes('无预览信息'))) {
            return { ...s, preview: '异世界冒险' }
          }
          return s
        })
      }
      
      // 加载游玩时长数据
      const gPlayTime = await db.getGlobal('playTimeStats')
      if (gPlayTime) {
        playTimeStats.value = gPlayTime
      }

      const gCloudSaveSyncState = await db.getGlobal('cloudSaveSyncState')
      cloudSaveSyncState.value = normalizeCloudSaveSyncState(gCloudSaveSyncState)

      const gActiveDlcId = await db.getGlobal('activeDlcId')
      activeDlcId.value = typeof gActiveDlcId === 'string' && gActiveDlcId.trim() ? gActiveDlcId.trim() : null

      // 迁移旧版 DLC 运行期世界书选中值，避免刷新后继续污染全局开关
      await getCurrentWorldInfoPackIds()
      
      const gScripts = await db.getGlobal('regexScripts')
      if (gScripts) globalConfig.value.regexScripts = gScripts

      const gGlobalRegexScripts = await db.getGlobal('globalRegexScripts')
      if (Array.isArray(gGlobalRegexScripts)) {
        globalConfig.value.globalRegexScripts = gGlobalRegexScripts
      } else if (!Array.isArray(globalConfig.value.globalRegexScripts)) {
        globalConfig.value.globalRegexScripts = []
      }

      // 加载当前选中的预设
      const currentPresetId = await db.getGlobal('currentPresetPackId')
      if (currentPresetId) {
        globalConfig.value.currentPresetId = currentPresetId
        currentPreset.value = await db.getPresetPack(currentPresetId)
      }

      globalConfig.value.agentAssistant = normalizeAgentAssistantConfig(globalConfig.value.agentAssistant)
      globalConfig.value.theme = normalizeThemeConfig(globalConfig.value.theme)
      
    } catch (e) {
      console.error('加载全局数据失败:', e)
      globalConfig.value.agentAssistant = normalizeAgentAssistantConfig(globalConfig.value.agentAssistant)
      globalConfig.value.storyImageConfig = normalizeStoryImageConfig(globalConfig.value.storyImageConfig)
      globalConfig.value.theme = normalizeThemeConfig(globalConfig.value.theme)
    }
  }

  // 存档导出附加内容（Bundle）封装：实现细节在 utils/save-bundle.js
  async function buildExportBundle(options) {
    const { buildExportBundle: _build } = await import('../utils/save-bundle')
    return _build(globalConfig.value, options)
  }

  async function importExportBundle(bundle) {
    const { importExportBundle: _import } = await import('../utils/save-bundle')
    const stats = await _import(globalConfig.value, bundle, {
      normalizeMainApiConfig,
      normalizeStoryImageConfig
    })
    // 持久化全局变更
    try {
      await saveGlobalData()
    } catch (e) {
      console.error('[Bundle] 持久化全局配置失败:', e)
    }
    return stats
  }


  async function clearCache() {
    await db.clearAll()
    location.reload()
  }

  // 兼容旧接口，但现在是异步的
  function saveToStorage() {
    saveGame()
  }

  function loadFromStorage() {
    loadGlobalData()
  }

  function getCacheSize() {
    return 'IndexedDB (Auto)'
  }

  // 获取构建 Prompt 所需的上下文
  async function getPromptContext() {
    // 1. 获取基础配置
    const presetId = globalConfig.value.currentPresetId
    const presetPack = presetId ? await db.getPresetPack(presetId) : null
    
    const allWorldInfoPacks = (await getWorldInfoPacks()).map(pack => normalizeDlcWorldBookPack(pack))
    const allLorePacks = allWorldInfoPacks.filter(pack => pack.type !== 'storybook')

    // 多选世界书：加载所有已启用的世界书包，合并为一个虚拟包
    const wiIds = await getCurrentWorldInfoPackIds()
    let worldInfoPack = null
    if (wiIds.length > 0) {
      const enabledPacks = (await Promise.all(wiIds.map(id => db.getWorldInfoPack(id))))
        .filter(Boolean)
        .map(pack => normalizeDlcWorldBookPack(pack))
        .filter(pack => pack.type !== 'storybook')
      if (enabledPacks.length === 1) {
        worldInfoPack = enabledPacks[0]
      } else if (enabledPacks.length > 1) {
        // 合并多个世界书的条目为一个虚拟包
        worldInfoPack = {
          id: '__merged__',
          type: 'worldbook',
          name: enabledPacks.map(p => p.name).join(' + '),
          entries: enabledPacks.flatMap(p => p.entries || [])
        }
      }
    }

    const currentStoryBookPackId = await getCurrentStoryBookPackId()
    const currentStoryBookPack = currentStoryBookPackId
      ? normalizeDlcWorldBookPack(await db.getWorldInfoPack(currentStoryBookPackId))
      : null

    // 2. 获取游戏内状态 (如果有)
    let charName = 'Game Master'
    let userName = '冒险者'
    
    // 默认的 GM Character Card
    let characterCard = {
      name: 'Game Master',
      description: '',
      personality: '',
      scenario: '玩家刚刚穿越到一个剑与魔法的异世界。',
      first_mes: '',
      mes_example: ''
    }

    // 玩家角色信息
    let userPersona = ''
    let birthplaceData = null
    let surroundingNpcNames = []

    // 地图上下文（用于 Prompt 中的世界地理信息注入）
    let mapPackId = null
    let mapPackName = ''
    let mapData = null
    let birthplaceMapPackId = null
    let birthplaceMapPackName = ''
    let birthplaceMapSnapshot = null
    
    if (gameGlobalVars.value) {
       const charData = gameGlobalVars.value.find(v => v.name === 'characterData')?.value
       birthplaceData = gameGlobalVars.value.find(v => v.name === 'birthplaceData')?.value

       birthplaceMapPackId = birthplaceData?.birthplace?.mapPackId || null
       birthplaceMapPackName = birthplaceData?.birthplace?.mapPackName || ''
       birthplaceMapSnapshot = birthplaceData?.birthplace?.mapSnapshot || null
       
       if (charData) {
           userName = charData.name || userName
           
           // 构建 userPersona
           const race = charData.race?.name || '未知种族'
           const job = charData.job || '冒险者'
           
           const genderMap = { 'male': '男性', 'female': '女性', 'other': '其他' }
           const gender = genderMap[charData.gender] || charData.gender || '未知'
           const background = charData.background || ''

           const talents = charData.talents ? charData.talents.map(t => t.name).join('、') : '无'
           userPersona = `姓名：${userName}\n性别：${gender}\n种族：${race}\n人设：${background}\n天赋：${talents}`

           // 更新 characterCard.scenario
           if (charData.era) {
             characterCard.scenario = `时代：${charData.era.name}\n${charData.era.description || ''}`
           }
           
           if (birthplaceData) {
             const loc = birthplaceData.birthplace?.regionInfo?.poi?.name || 
                         birthplaceData.birthplace?.regionInfo?.subRegion?.name || 
                         birthplaceData.birthplace?.regionInfo?.mainRegion?.name || 
                         '未知地点'
             characterCard.scenario += `\n当前位置：${loc}`
           }
       }
    }

    try {
      const variableSystem = useVariableSystem()
      surroundingNpcNames = collectSurroundingNpcNamesFromState(variableSystem.getSystemState())
    } catch (error) {
      console.warn('构建 Prompt 周围人物名单失败:', error)
      surroundingNpcNames = []
    }

    // 3. 地图数据准备（读档时优先恢复存档绑定地图，再回退到全局当前地图包）
    try {
      // 3.1 当前存档中的活动地图快照
      if (activeMapSnapshot.value?.mapData) {
        mapData = cloneMapDataSafe(activeMapSnapshot.value.mapData)
        mapPackId = activeMapSnapshot.value.mapPackId || null
        mapPackName = activeMapSnapshot.value.mapPackName || '存档地图快照'
      }

      // 3.2 出生地绑定的地图包
      if (!mapData && birthplaceMapPackId) {
        const bpPack = await db.getMapPack(birthplaceMapPackId)
        if (bpPack?.mapData) {
          mapData = bpPack.mapData
          mapPackId = bpPack.id
          mapPackName = bpPack.name || birthplaceMapPackName || ''
        }
      }

      // 3.3 出生地内置地图快照（地图包已删除时兜底）
      if (!mapData && birthplaceMapSnapshot?.mapData) {
        mapData = cloneMapDataSafe(birthplaceMapSnapshot.mapData)
        mapPackId = birthplaceMapSnapshot.mapPackId || birthplaceMapPackId || null
        mapPackName = birthplaceMapSnapshot.mapPackName || birthplaceMapPackName || '出生地地图快照'
      }

      // 3.4 当前选中的全局地图包（仅在存档未绑定地图时作为兜底）
      if (!mapData) {
        const currentMapPackId = await getCurrentMapPackId()
        if (currentMapPackId) {
          const currentPack = await db.getMapPack(currentMapPackId)
          if (currentPack?.mapData) {
            mapData = currentPack.mapData
            mapPackId = currentPack.id
            mapPackName = currentPack.name || ''
          }
        }
      }
    } catch (e) {
      console.error('加载 Prompt 地图数据失败:', e)
    }

    if (!mapData) {
      mapData = defaultMapData
      if (!mapPackName) mapPackName = '异界转生录大世界地图'
    }

    let compiledNarrativeContext = ''
    let compiledNarrativeMeta = {}
    let organizedContextMemory = ''
    let retrievedMemories = []
    let keywordStrongHitMemories = []

    try {
      const runtimeState = Array.isArray(gameGlobalVars.value)
        ? gameGlobalVars.value.find(v => v.name === 'runtimeState')?.value
        : null
      const storyHistory = Array.isArray(runtimeState?.storyHistory) ? runtimeState.storyHistory : []
      const memoryRuntime = runtimeState?.memoryRuntime && typeof runtimeState.memoryRuntime === 'object' && !Array.isArray(runtimeState.memoryRuntime)
        ? runtimeState.memoryRuntime
        : null
      const lastRetrievePlan = memoryRuntime?.lastRetrievePlan && typeof memoryRuntime.lastRetrievePlan === 'object' && !Array.isArray(memoryRuntime.lastRetrievePlan)
        ? memoryRuntime.lastRetrievePlan
        : null

      let latestUserMessage = ''
      let latestAssistantMessage = ''
      for (let index = storyHistory.length - 1; index >= 0; index -= 1) {
        const message = storyHistory[index]
        const content = typeof message?.content === 'string' ? message.content.trim() : ''
        if (!content) continue
        if (!latestUserMessage && message?.role === 'user') latestUserMessage = content
        if (!latestAssistantMessage && message?.role === 'assistant') latestAssistantMessage = content
        if (latestUserMessage && latestAssistantMessage) break
      }

      if (globalConfig.value.memorySystem?.enabled !== false) {
        const { useMemorySystem } = await import('../composables/useMemorySystem')
        const memorySystem = useMemorySystem()
        const recentTurnPairs = Math.max(
          1,
          Math.floor(Number(globalConfig.value.memorySystem?.protocol?.recentTurnPairs) || 3)
        )

        const compiledResult = memorySystem.compileNarrativePromptContext({
          inputText: latestUserMessage,
          lastAssistantText: latestAssistantMessage
        }, {
          recentTurnPairs
        })

        compiledNarrativeContext = typeof compiledResult?.compiledText === 'string'
          ? compiledResult.compiledText
          : ''
        compiledNarrativeMeta = compiledResult?.meta && typeof compiledResult.meta === 'object' && !Array.isArray(compiledResult.meta)
          ? compiledResult.meta
          : {}
      }

      organizedContextMemory = typeof lastRetrievePlan?.contextMemory === 'string'
        ? lastRetrievePlan.contextMemory
        : ''
      retrievedMemories = Array.isArray(lastRetrievePlan?.selectedItems)
        ? lastRetrievePlan.selectedItems.filter(item => item && typeof item === 'object' && !Array.isArray(item))
        : []
      keywordStrongHitMemories = retrievedMemories.filter(item => item?.keywordStrongHit === true)
    } catch (error) {
      console.warn('构建 Prompt 记忆上下文失败:', error)
    }

    return {
        userName,
        charName,
        worldInfoPack,
        currentStoryBookPack,
        presetPack,
        worldInfoPacks: allLorePacks,
        allWorldInfoPacks,
        characterCard,
        userPersona,
        mapData,
        mapPackId,
        mapPackName,
        surroundingNpcNames,
        compiledNarrativeContext,
        compiledNarrativeMeta,
        organizedContextMemory,
        retrievedMemories,
        keywordStrongHitMemories
    }
  }

  function setPendingAdventureInputText(text = '') {
    pendingAdventureInputText.value = String(text ?? '').trim()
  }

  function clearPendingAdventureInputText() {
    pendingAdventureInputText.value = ''
  }

  return {
    // 状态
    globalConfig,
    saves,
    currentSaveId,
    currentPreset,
    activeDlcId,
    isBookOpen,
    isOverlayOpen,
    mobileLeftPanelOpen,
    mobileRightPanelOpen,
    pendingAdventureInputText,
    config,
    gameGlobalVars,
    storyVideoTasks,
    storyImageTasks,
    macroVars,
    activeMapSnapshot,
    runtimeStoryHistoryVersion,
    apiUsageStats,
    playTimeStats,
    token,
    // 计算属性
    mergedConfig,
    currentApiConfig,
    // 工具函数
    generateId,
    builtinDlcId: BUILTIN_DLC_ID,
    // 存档相关
    createNewGame,
    loadGame,
    saveGame,
    recordApiUsageStat,
    bumpRuntimeStoryHistoryVersion,
    deleteSave,
    getFullSave,
    importSave,
    buildExportBundle,
    importExportBundle,
    uploadCloudSave,
    syncCloudSave,
    deleteCloudSave,
    verifyAccountStatus,
    getPromptContext,
    saveGlobalData,
    loadGlobalData,
    clearCache,
    getCacheSize,
    startPlayTimer,
    stopPlayTimer,
    setPlayTime,
    // 兼容旧接口
    saveToStorage,
    loadFromStorage,
    // DLC 包管理
    createDlcPackDraft,
    getDlcPacks,
    getDlcPack,
    saveDlcPack,
    deleteDlcPack,
    getActiveDlcId,
    setActiveDlcId,
    getActiveDlcPack,
    importDlcPack,
    exportDlcPack,
    // 角色包管理
    getActorPacks,
    saveActorPacks,
    // 天赋包管理
    getTalentPacks,
    getTalentPack,
    saveTalentPack,
    deleteTalentPack,
    getCurrentTalentPackId,
    setCurrentTalentPackId,
    // 种族包管理
    getRacePacks,
    getRacePack,
    saveRacePack,
    deleteRacePack,
    getCurrentRacePackId,
    setCurrentRacePackId,
    // 地图包管理
    getMapPacks,
    getMapPack,
    saveMapPack,
    deleteMapPack,
    getCurrentMapPackId,
    setCurrentMapPackId,
    // 时代表管理
    getEraPacks,
    getEraPack,
    saveEraPack,
    deleteEraPack,
    getCurrentEraPackId,
    setCurrentEraPackId,
    // 世界书包管理
    getWorldInfoPacks,
    getWorldInfoPack,
    saveWorldInfoPack,
    deleteWorldInfoPack,
    getCurrentWorldInfoPackIds,
    setCurrentWorldInfoPackIds,
    getCurrentWorldInfoPackId,
    setCurrentWorldInfoPackId,
    getCurrentStoryBookPackId,
    setCurrentStoryBookPackId,
    updateCurrentStoryBookRuntime,
    createDefaultStoryBookGenerationPromptTemplate,
    // 预设包管理
    getPresetPacks,
    getPresetPack,
    savePresetPack,
    deletePresetPack,
    getCurrentPresetPackId,
    setCurrentPresetPackId,
    setPendingAdventureInputText,
    clearPendingAdventureInputText
  }
})
