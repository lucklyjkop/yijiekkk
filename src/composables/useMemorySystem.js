import { computed, toRaw } from 'vue'
import { useAppStore } from '../stores/appStore'
import { createDefaultNarrativePromptTemplates, normalizeNarrativePromptTemplates } from '../utils/memory-prompts'
import { preprocessPromptOnlyChatHistory, resolvePromptRegexScripts } from '../utils/prompt-utils'
import { useApi } from './useApi'

const NARRATIVE_INGEST_LOCKS = new Map()

function waitForMemoryDelay(ms = 0) {
  const safeMs = Math.max(0, Math.floor(Number(ms) || 0))
  if (safeMs <= 0) return Promise.resolve()
  return new Promise((resolve) => setTimeout(resolve, safeMs))
}

function withNarrativeIngestLock(bankId, task, options = {}) {
  const lockKey = String(bankId || '__default__').trim() || '__default__'
  const existingJob = NARRATIVE_INGEST_LOCKS.get(lockKey)
  const shouldEnqueue = options?.enqueue === true && Boolean(existingJob)

  if (existingJob && !shouldEnqueue) {
    return existingJob
  }

  let job = null
  const runTask = () => task({
    lockKey,
    hadPreviousJob: Boolean(existingJob),
    queued: shouldEnqueue
  })

  job = (
    shouldEnqueue
      ? Promise.resolve(existingJob).catch(() => undefined).then(runTask)
      : Promise.resolve().then(runTask)
  ).finally(() => {
    if (NARRATIVE_INGEST_LOCKS.get(lockKey) === job) {
      NARRATIVE_INGEST_LOCKS.delete(lockKey)
    }
  })

  NARRATIVE_INGEST_LOCKS.set(lockKey, job)
  return job
}

export function useMemorySystem() {
  const store = useAppStore()
  const { callAI, fetchEmbedding, fetchEmbeddingBatch, parseJSON, fetchRerank } = useApi()

  /**
   * 记忆运行态发生变更后，通知 UI 层刷新。
   * persistGameState 使用 toRaw 绕过 Pinia 代理直接替换 gameGlobalVars 条目，
   * 导致 MemorySettings / VariableSettings 的 computed 依赖失效；
   * 通过 bump 版本号让依赖 runtimeStoryHistoryVersion 的 computed 重新求值。
   */
  function notifyMemoryRuntimeChanged() {
    try {
      if (typeof store.bumpRuntimeStoryHistoryVersion === 'function') {
        store.bumpRuntimeStoryHistoryVersion()
      }
    } catch (_e) {
      // 静默失败，不影响记忆系统主流程
    }
  }

  function getMemoryPromptCurrentTime() {
    const variableSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
    const legacyVariableState = store.gameGlobalVars.find(v => v.name === 'variableState')?.value
    const activeState = (variableSystemState && typeof variableSystemState === 'object')
      ? variableSystemState
      : (legacyVariableState && typeof legacyVariableState === 'object' ? legacyVariableState : null)

    const currentTime = activeState?.time || activeState?.时间 || activeState?.player?.时间 || activeState?.player?.time || ''
    if (currentTime) return currentTime
    if (activeState) return '未知时间'

    const now = new Date()
    return now.toLocaleString('zh-CN', { hour12: false })
  }

  function getActiveMemoryVariableState() {
    const gameGlobalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
    const variableSystemState = gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
    const legacyVariableState = gameGlobalVars.find(v => v.name === 'variableState')?.value
    return (variableSystemState && typeof variableSystemState === 'object')
      ? variableSystemState
      : (legacyVariableState && typeof legacyVariableState === 'object' ? legacyVariableState : null)
  }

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
        eventCandidateCount: 32,
        eventTopK: 8,
        entityTopK: 6,
        archiveTopK: 4,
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
        dedupeEnabled: true,
        // 候选池 limit：控制热态编译各层的候选上限
        hotThreadLimit: 4,
        hotStateLimit: 5,
        hotRelationLimit: 3,
        hotEventLimit: 3,
        hotEntityLimit: 4,
        threadCandidateLimit: 10,
        stateCandidateLimit: 14,
        relationCandidateLimit: 10,
        eventCandidateLimit: 16,
        entityCandidateLimit: 10,
        archiveCandidateLimit: 6,
        // 精排候选池与入选上限
        rerankCandidateTotalLimit: 24,
        rerankSelectedTotalLimit: 16,
        rerankSelectedThreadLimit: 4,
        rerankSelectedStateLimit: 4,
        rerankSelectedRelationLimit: 3,
        rerankSelectedEventLimit: 8,
        rerankSelectedEntityLimit: 6,
        rerankSelectedArchiveLimit: 4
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

      apiPresetId: null,
      summaryApiPresetId: null,
      retrievalApiPresetId: null,
      vectorEnabled: false,
      vectorExtractInterval: 3,
      vectorRetrieveMode: 'bi_encoder',
      vectorRetrieveCandidateCount: 24,
      vectorRetrieveTopK: 6,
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

  function normalizeMemorySystemConfig(rawConfig = {}) {
    const defaults = createDefaultMemorySystemConfig()
    const safeConfig = rawConfig && typeof rawConfig === 'object' && !Array.isArray(rawConfig) ? rawConfig : {}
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
      // 简单模式切回满血模式时，需要恢复热态编译的对象候选精排能力；
      // 否则旧存档/旧配置里残留的 useRerank=false 会让满血模式也一直走“未触发对象候选精排”分支。
      normalized.retrieval.useRerank = defaults.retrieval.useRerank
    }

    normalized.retrieval.plannerEnabled = normalized.retrieval?.plannerEnabled !== false
    const agingMultiplier = Number(normalized.retention?.agingMultiplier)
    normalized.retention.agingMultiplier = Number.isFinite(agingMultiplier)
      ? Math.min(12, Math.max(1, agingMultiplier))
      : 2

    return normalized
  }

  function mergeMemorySystemConfig(baseConfig = {}, overrideConfig = {}) {
    const base = normalizeMemorySystemConfig(baseConfig)
    const overrides = overrideConfig && typeof overrideConfig === 'object' && !Array.isArray(overrideConfig) ? overrideConfig : {}
    const hasOwnOverride = (key) => Object.prototype.hasOwnProperty.call(overrides, key)
    const hasOwnNestedOverride = (group, key) => (
      group &&
      typeof group === 'object' &&
      !Array.isArray(group) &&
      Object.prototype.hasOwnProperty.call(group, key)
    )

    return normalizeMemorySystemConfig({
      ...base,
      ...overrides,
      protocol: {
        ...base.protocol,
        ...(overrides.protocol && typeof overrides.protocol === 'object' && !Array.isArray(overrides.protocol) ? overrides.protocol : {})
      },
      writePipeline: {
        ...base.writePipeline,
        ...(overrides.writePipeline && typeof overrides.writePipeline === 'object' && !Array.isArray(overrides.writePipeline) ? overrides.writePipeline : {})
      },
      retrieval: {
        ...base.retrieval,
        ...(overrides.retrieval && typeof overrides.retrieval === 'object' && !Array.isArray(overrides.retrieval) ? overrides.retrieval : {})
      },
      compiler: {
        ...base.compiler,
        ...(overrides.compiler && typeof overrides.compiler === 'object' && !Array.isArray(overrides.compiler) ? overrides.compiler : {})
      },
      retention: {
        ...base.retention,
        ...(overrides.retention && typeof overrides.retention === 'object' && !Array.isArray(overrides.retention) ? overrides.retention : {})
      },
      debug: {
        ...base.debug,
        ...(overrides.debug && typeof overrides.debug === 'object' && !Array.isArray(overrides.debug) ? overrides.debug : {})
      },
      narrativePromptTemplates: {
        ...base.narrativePromptTemplates,
        ...(overrides.narrativePromptTemplates && typeof overrides.narrativePromptTemplates === 'object' && !Array.isArray(overrides.narrativePromptTemplates) ? overrides.narrativePromptTemplates : {})
      },
      apiPresetId: hasOwnOverride('apiPresetId')
        ? overrides.apiPresetId
        : base.apiPresetId,
      summaryApiPresetId: hasOwnOverride('summaryApiPresetId')
        ? overrides.summaryApiPresetId
        : base.summaryApiPresetId,
      retrievalApiPresetId: hasOwnOverride('retrievalApiPresetId')
        ? overrides.retrievalApiPresetId
        : base.retrievalApiPresetId,
      vectorRetrieveEnhanceApiPresetId: hasOwnOverride('vectorRetrieveEnhanceApiPresetId')
        ? overrides.vectorRetrieveEnhanceApiPresetId
        : (
            hasOwnNestedOverride(overrides.retrieval, 'queryRewriteApiPresetId')
              ? overrides.retrieval.queryRewriteApiPresetId
              : base.vectorRetrieveEnhanceApiPresetId
          ),
      vectorRerankLlmApiPresetId: hasOwnOverride('vectorRerankLlmApiPresetId')
        ? overrides.vectorRerankLlmApiPresetId
        : base.vectorRerankLlmApiPresetId
    })
  }

  function createDefaultNarrativeMemoryRuntime() {
    return {
      version: 'compiled_context_v2',
      bankId: typeof store.currentSaveId === 'string' ? store.currentSaveId : '',
      lastIngestCursor: 0,
      lastIngestAttemptAt: 0,
      lastIngestSuccessAt: 0,
      lastIngestFailure: null,
      lastRebuildAt: 0,
      entityCanonicalVersion: 2,
      sceneAnchor: null,
      activeThreads: [],
      stateSlots: [],
      relationEdges: [],
      relationNetwork: [],
      eventCards: [],
      entityCards: [],
      archiveCards: [],
      mutationLog: [],
      checkpoints: [],
      lastCompiledContext: null,
      lastRuntimeFlow: null,
      lastSummarySave: null,
      summarySaveHistory: [],
      lastRetrievePlan: null,
      writeDebugLogs: [],
      retrieveDebugLogs: [],
      compileDebugLogs: []
    }
  }

  function normalizeNarrativeMemoryRuntime(memoryRuntime) {
    const defaults = createDefaultNarrativeMemoryRuntime()
    const safeRuntime = memoryRuntime && typeof memoryRuntime === 'object' && !Array.isArray(memoryRuntime) ? memoryRuntime : {}

    const normalizeObjectArray = (value, limit = 2000000) => { // 移除上限
      if (!Array.isArray(value)) return []
      return value
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .map(item => ({ ...item }))
    }

    const requestedVersion = typeof safeRuntime.version === 'string' ? safeRuntime.version.trim() : ''
    if (requestedVersion && requestedVersion !== defaults.version) {
      return { ...defaults }
    }

    return {
      ...defaults,
      ...safeRuntime,
      version: typeof safeRuntime.version === 'string' && safeRuntime.version.trim()
        ? safeRuntime.version.trim()
        : defaults.version,
      bankId: typeof safeRuntime.bankId === 'string' && safeRuntime.bankId.trim()
        ? safeRuntime.bankId.trim()
        : defaults.bankId,
      lastIngestCursor: Math.max(0, Math.floor(Number(safeRuntime.lastIngestCursor) || 0)),
      lastIngestAttemptAt: Math.max(0, Math.floor(Number(safeRuntime.lastIngestAttemptAt) || 0)),
      lastIngestSuccessAt: Math.max(0, Math.floor(Number(safeRuntime.lastIngestSuccessAt) || 0)),
      lastIngestFailure: safeRuntime.lastIngestFailure && typeof safeRuntime.lastIngestFailure === 'object' && !Array.isArray(safeRuntime.lastIngestFailure)
        ? {
            occurredAt: Math.max(0, Math.floor(Number(safeRuntime.lastIngestFailure.occurredAt) || 0)),
            message: typeof safeRuntime.lastIngestFailure.message === 'string' ? safeRuntime.lastIngestFailure.message : '',
            sourceStartIndex: Number.isFinite(Number(safeRuntime.lastIngestFailure.sourceStartIndex))
              ? Math.floor(Number(safeRuntime.lastIngestFailure.sourceStartIndex))
              : null,
            sourceEndIndex: Number.isFinite(Number(safeRuntime.lastIngestFailure.sourceEndIndex))
              ? Math.floor(Number(safeRuntime.lastIngestFailure.sourceEndIndex))
              : null,
            cursor: Math.max(0, Math.floor(Number(safeRuntime.lastIngestFailure.cursor) || 0)),
            pendingCount: Math.max(0, Math.floor(Number(safeRuntime.lastIngestFailure.pendingCount) || 0)),
            attempt: Math.max(1, Math.floor(Number(safeRuntime.lastIngestFailure.attempt) || 1)),
            maxAttempts: Math.max(1, Math.floor(Number(safeRuntime.lastIngestFailure.maxAttempts) || 1)),
            source: typeof safeRuntime.lastIngestFailure.source === 'string' ? safeRuntime.lastIngestFailure.source : '',
            status: safeRuntime.lastIngestFailure.status === 'resolved' ? 'resolved' : 'active',
            resolvedAt: Math.max(0, Math.floor(Number(safeRuntime.lastIngestFailure.resolvedAt) || 0))
          }
        : null,
      lastRebuildAt: Math.max(0, Math.floor(Number(safeRuntime.lastRebuildAt) || 0)),
      entityCanonicalVersion: Math.max(0, Math.floor(Number(safeRuntime.entityCanonicalVersion) || 0)),
      sceneAnchor: safeRuntime.sceneAnchor && typeof safeRuntime.sceneAnchor === 'object' && !Array.isArray(safeRuntime.sceneAnchor)
        ? { ...safeRuntime.sceneAnchor }
        : null,
      activeThreads: normalizeObjectArray(safeRuntime.activeThreads),
      stateSlots: normalizeObjectArray(safeRuntime.stateSlots),
      relationEdges: normalizeObjectArray(safeRuntime.relationEdges),
      relationNetwork: normalizeObjectArray(safeRuntime.relationNetwork),
      eventCards: normalizeObjectArray(safeRuntime.eventCards),
      entityCards: normalizeObjectArray(safeRuntime.entityCards),
      archiveCards: normalizeObjectArray(safeRuntime.archiveCards),
      mutationLog: normalizeObjectArray(safeRuntime.mutationLog),
      checkpoints: normalizeObjectArray(safeRuntime.checkpoints),
      lastCompiledContext: safeRuntime.lastCompiledContext && typeof safeRuntime.lastCompiledContext === 'object' && !Array.isArray(safeRuntime.lastCompiledContext)
        ? createStoredCompiledContextSnapshot(safeRuntime.lastCompiledContext)
        : null,
      lastRuntimeFlow: safeRuntime.lastRuntimeFlow && typeof safeRuntime.lastRuntimeFlow === 'object' && !Array.isArray(safeRuntime.lastRuntimeFlow)
        ? { ...safeRuntime.lastRuntimeFlow }
        : null,
      lastSummarySave: safeRuntime.lastSummarySave && typeof safeRuntime.lastSummarySave === 'object' && !Array.isArray(safeRuntime.lastSummarySave)
        ? createNarrativeSummarySaveRecord(safeRuntime.lastSummarySave)
        : null,
      summarySaveHistory: (Array.isArray(safeRuntime.summarySaveHistory) ? safeRuntime.summarySaveHistory : [])
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .map(item => createNarrativeSummarySaveRecord(item)),
      lastRetrievePlan: safeRuntime.lastRetrievePlan && typeof safeRuntime.lastRetrievePlan === 'object' && !Array.isArray(safeRuntime.lastRetrievePlan)
        ? createStoredRetrievePlanSnapshot(safeRuntime.lastRetrievePlan)
        : null,
      writeDebugLogs: normalizeObjectArray(safeRuntime.writeDebugLogs, 200),
      retrieveDebugLogs: normalizeObjectArray(safeRuntime.retrieveDebugLogs, 200),
      compileDebugLogs: normalizeObjectArray(safeRuntime.compileDebugLogs, 200)
    }
  }

  // Default configuration
  const defaultConfig = createDefaultMemorySystemConfig()

  // Get config from store or defaults
  const config = computed(() => normalizeMemorySystemConfig(store.globalConfig.memorySystem || {}))

  // Save config
  function saveConfig(newConfig) {
    store.globalConfig.memorySystem = mergeMemorySystemConfig(store.globalConfig.memorySystem || {}, newConfig)
    store.saveGame() // Persist to local storage via store
  }

  function buildPromptReadyChatHistory(chatHistory = []) {
    return preprocessPromptOnlyChatHistory(
      Array.isArray(chatHistory) ? chatHistory : [],
      resolvePromptRegexScripts()
    ).history
  }

  function buildPromptReadySelectedEntries(selectedEntries = []) {
    const safeEntries = Array.isArray(selectedEntries) ? selectedEntries : []
    const promptReadyMessages = buildPromptReadyChatHistory(
      safeEntries.map((entry) => entry?.msg)
    )

    return safeEntries.map((entry, index) => ({
      ...entry,
      msg: promptReadyMessages[index] && typeof promptReadyMessages[index] === 'object'
        ? promptReadyMessages[index]
        : entry?.msg
    }))
  }

  function resolveVectorFactArrayFromPayload(payload) {
    if (Array.isArray(payload)) return payload
    if (!payload || typeof payload !== 'object') return null

    const candidateKeys = ['facts', 'data', 'result', 'results', 'items', 'memories', 'entries']
    for (const key of candidateKeys) {
      if (Array.isArray(payload[key])) {
        return payload[key]
      }
    }

    // 兼容模型直接返回单条事实对象
    if (payload.fact || payload.content) {
      return [payload]
    }

    // 解析成功但未包含可识别事实数组，不视为执行失败，只按“无新事实”处理
    return []
  }

  function isUsableMemoryPlayerNameCandidate(value) {
    const text = String(value ?? '').trim()
    if (!text) return false
    if (/^\{\{[^{}]+\}\}$/.test(text)) return false
    if (/^\[(?:玩家|主角|玩家输入)#\d+\]$/.test(text)) return false
    if (/^(?:玩家|主角|玩家输入)#\d+$/.test(text)) return false
    if (/^(?:玩家|主角|主人公|我方主角|当前主角|我方|player|protagonist|adventurer|冒险者|未知玩家)$/i.test(text)) return false
    return true
  }

  function getCurrentMemoryPlayerName() {
    const gameGlobalVars = Array.isArray(store.gameGlobalVars) ? store.gameGlobalVars : []
    const activeState = getActiveMemoryVariableState()
    const characterData = gameGlobalVars.find(v => v.name === 'characterData')?.value

    const candidate = [
      activeState?.player?.姓名,
      activeState?.player?.name,
      characterData?.name,
      characterData?.姓名
    ]
      .map(value => String(value ?? '').trim())
      .find(isUsableMemoryPlayerNameCandidate)

    return candidate || '冒险者'
  }

  function getCurrentMemoryRuntimeLocationLabel() {
    const activeState = getActiveMemoryVariableState()
    const location = (
      activeState?.location && typeof activeState.location === 'object' && !Array.isArray(activeState.location)
    )
      ? activeState.location
      : (
          activeState?.player?.location && typeof activeState.player.location === 'object' && !Array.isArray(activeState.player.location)
            ? activeState.player.location
            : (
                activeState?.player?.位置 && typeof activeState.player.位置 === 'object' && !Array.isArray(activeState.player.位置)
                  ? activeState.player.位置
                  : null
              )
        )

    return normalizeNarrativeText(
      location?.detail || location?.详细位置 || location?.subRegion || location?.下级区域 || location?.region || location?.主疆域 || '未知地点',
      120
    )
  }

  function getCurrentMemoryRuntimePresentEntities() {
    const activeState = getActiveMemoryVariableState()
    const playerName = getCurrentMemoryPlayerName()
    const npcs = activeState?.npcs && typeof activeState.npcs === 'object' ? activeState.npcs : {}
    const presentNpcNames = Object.values(npcs)
      .map((npc) => {
        if (!npc || typeof npc !== 'object') return ''
        const category = String(
          npc?.人物分类 ??
          npc?.在场状态 ??
          npc?.登场状态 ??
          npc?.category ??
          '在场'
        ).trim() || '在场'
        if (!['在场', '重点'].includes(category)) return ''
        return String(npc?.姓名 ?? npc?.name ?? '').trim()
      })
      .filter(Boolean)

    return normalizeStringArray([playerName, ...presentNpcNames], { limit: 8 })
  }

  function replaceNarrativePlayerPlaceholders(value, playerName = getCurrentMemoryPlayerName()) {
    const resolvedPlayerName = String(playerName ?? '').trim() || '冒险者'
    return String(value ?? '')
      .replace(/\[(?:玩家|主角|玩家输入)#\d+\]/g, () => resolvedPlayerName)
      .replace(/(?:玩家|主角|玩家输入)#\d+/g, () => resolvedPlayerName)
  }

  function replaceNarrativePlayerReferences(value, playerName = getCurrentMemoryPlayerName()) {
    const resolvedPlayerName = String(playerName ?? '').trim() || '冒险者'
    return replaceNarrativePlayerPlaceholders(String(value ?? ''), resolvedPlayerName)
      .replace(/我方主角/g, resolvedPlayerName)
      .replace(/当前主角/g, resolvedPlayerName)
      .replace(/玩家输入/g, resolvedPlayerName)
      .replace(/主人公/g, resolvedPlayerName)
      .replace(/\bprotagonist\b/gi, resolvedPlayerName)
      .replace(/\bplayer\b/gi, resolvedPlayerName)
      .replace(/主角(?!名)/g, resolvedPlayerName)
      .replace(/玩家(?!们|名字|名)/g, resolvedPlayerName)
  }

  function normalizeNarrativePlayerText(value, maxLength = 240) {
    return normalizeNarrativeText(replaceNarrativePlayerReferences(value), maxLength)
  }

  function normalizeNarrativePlayerTextArray(value, { limit = 8, maxLength = 120 } = {}) {
    return normalizeStringArray(value, { limit: Math.max(limit * 2, limit) })
      .map(item => normalizeNarrativePlayerText(item, maxLength))
      .filter(Boolean)
      .filter((item, index, arr) => arr.findIndex(existing => (
        normalizeNarrativeSearchText(existing) === normalizeNarrativeSearchText(item)
      )) === index)
      .slice(0, limit)
  }

  // Replace variables in memory prompts
  function replacePromptVariables(promptContent, textContent) {
    if (!promptContent) return ''
    
    const playerName = getCurrentMemoryPlayerName()
    const currentTime = getMemoryPromptCurrentTime()
    
    const birthplaceData = store.gameGlobalVars.find(v => v.name === 'birthplaceData')?.value
    let locationInfo = '未知地点'
    if (birthplaceData?.birthplace?.regionInfo) {
      const regionInfo = birthplaceData.birthplace.regionInfo
      locationInfo = regionInfo.poi?.name || regionInfo.subRegion?.name || regionInfo.mainRegion?.name || '未知地点'
    }

    const macroVars = store.macroVars || {}
    let variableSnapshot = Object.entries(macroVars).map(([k, v]) => `${k}: ${v}`).join('\n')
    if (!variableSnapshot) variableSnapshot = '无'

    let result = promptContent
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{当前时间\}\}/g, currentTime)
      .replace(/\{\{地理信息\}\}/g, locationInfo)
      .replace(/\{\{变量快照\}\}/g, variableSnapshot)
      
    if (result.includes('{{剧情原文}}')) {
      result = result.replace(/\{\{剧情原文\}\}/g, textContent || '')
    }

    return result
  }

  function normalizeNarrativeEntityLabel(value, maxLength = 120) {
    const text = normalizeNarrativeText(replaceNarrativePlayerPlaceholders(value), maxLength)
    if (!text) return ''
    return text
      .replace(/^[\[\]（）()【】「」『』"“”'‘’]+/, '')
      .replace(/[\[\]（）()【】「」『』"“”'‘’]+$/, '')
      .trim()
  }

  function isNarrativeGenericPlayerName(value, playerName = getCurrentMemoryPlayerName()) {
    const normalizedKey = normalizeNarrativeSearchText(replaceNarrativePlayerPlaceholders(value))
    if (!normalizedKey) return false

    const playerKey = normalizeNarrativeSearchText(playerName)
    if (playerKey && normalizedKey === playerKey) return true

    const genericKeys = [
      '玩家',
      '主角',
      '主人公',
      '我方主角',
      '我方',
      '玩家输入',
      'player',
      'protagonist'
    ].map(item => normalizeNarrativeSearchText(item))

    return genericKeys.includes(normalizedKey)
  }

  function looksLikeNarrativeDescriptorName(value) {
    const text = normalizeNarrativeEntityLabel(value, 80)
    if (!text) return false
    return /^(?:老实人|好人|坏人|玩家|主角|主人公|我方主角|玩家输入|npc|角色|人物|某人|对方|男人|女人|少年|少女|老人|小孩|孩子|路人|陌生人|客人|店主|老板|掌柜|商人|守卫|卫兵|村民|村长|骑士|法师|老师|师父|弟子|公主|王子|皇帝|国王|女王|冒险者|勇者|敌人|友方|同伴|队友)$/.test(text)
  }

  function getNarrativeVariableNpcNames() {
    const variableState = Array.isArray(store.gameGlobalVars)
      ? store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
      : null
    const npcEntries = variableState?.npcs && typeof variableState.npcs === 'object' && !Array.isArray(variableState.npcs)
      ? Object.values(variableState.npcs)
      : []

    return normalizeStringArray(
      npcEntries
        .map(npc => normalizeNarrativeEntityLabel(npc?.姓名 ?? npc?.name ?? '', 120))
        .filter(Boolean),
      { limit: 200 }
    )
  }

  function scoreNarrativeEntityCandidate(candidate, { npcNameMap = new Map(), playerName = getCurrentMemoryPlayerName() } = {}) {
    const safeCandidate = normalizeNarrativeEntityLabel(candidate, 120)
    if (!safeCandidate) return Number.NEGATIVE_INFINITY

    const key = normalizeNarrativeSearchText(safeCandidate)
    if (!key) return Number.NEGATIVE_INFINITY

    if (isNarrativeGenericPlayerName(safeCandidate, playerName)) {
      return 1000
    }

    let score = 0
    if (npcNameMap.has(key)) score += 800
    if (/^[\u4e00-\u9fa5]{2,6}$/.test(safeCandidate)) score += 80
    if (/^[A-Za-z][A-Za-z\s'-]{1,20}$/.test(safeCandidate)) score += 60
    if (safeCandidate.length >= 2 && safeCandidate.length <= 8) score += 20
    if (/[0-9]/.test(safeCandidate)) score -= 30
    if (/[\s,，.。!！?？:：;；/\\|]/.test(safeCandidate)) score -= 15
    if (looksLikeNarrativeDescriptorName(safeCandidate)) score -= 160

    return score
  }

  function createNarrativeEntityCanonicalContext(memoryRuntime = null, options = {}) {
    const playerName = getCurrentMemoryPlayerName()
    const npcNameMap = new Map(
      getNarrativeVariableNpcNames().map(name => [normalizeNarrativeSearchText(name), name])
    )
    const aliasToCanonical = new Map()
    const ambiguousKeys = new Set()

    const registerAlias = (alias, canonicalName) => {
      const safeAlias = normalizeNarrativeEntityLabel(alias, 120)
      const safeCanonicalName = normalizeNarrativeEntityLabel(canonicalName, 120)
      if (!safeAlias || !safeCanonicalName) return

      const aliasKey = normalizeNarrativeSearchText(safeAlias)
      const canonicalKey = normalizeNarrativeSearchText(safeCanonicalName)
      if (!aliasKey || !canonicalKey) return

      if (ambiguousKeys.has(aliasKey)) return

      const existing = aliasToCanonical.get(aliasKey)
      if (existing && normalizeNarrativeSearchText(existing) !== canonicalKey) {
        ambiguousKeys.add(aliasKey)
        aliasToCanonical.delete(aliasKey)
        return
      }

      aliasToCanonical.set(aliasKey, safeCanonicalName)
    }

    const registerCanonical = (canonicalName, aliases = []) => {
      const safeCanonicalName = isNarrativeGenericPlayerName(canonicalName, playerName)
        ? playerName
        : normalizeNarrativeEntityLabel(canonicalName, 120)
      if (!safeCanonicalName) return ''

      registerAlias(safeCanonicalName, safeCanonicalName)
      normalizeStringArray(aliases, { limit: 24 }).forEach(alias => registerAlias(alias, safeCanonicalName))
      return safeCanonicalName
    }

    const resolveExistingCanonical = (value) => {
      const safeValue = normalizeNarrativeEntityLabel(value, 120)
      if (!safeValue) return ''

      if (isNarrativeGenericPlayerName(safeValue, playerName)) {
        return playerName
      }

      const key = normalizeNarrativeSearchText(safeValue)
      if (!key) return safeValue

      if (npcNameMap.has(key)) return npcNameMap.get(key)
      if (!ambiguousKeys.has(key) && aliasToCanonical.has(key)) return aliasToCanonical.get(key)
      return ''
    }

    const choosePreferredName = (candidates = []) => {
      const safeCandidates = normalizeStringArray(
        candidates.map(candidate => normalizeNarrativeEntityLabel(candidate, 120)).filter(Boolean),
        { limit: 12 }
      )
      if (safeCandidates.length === 0) return ''

      const mappedCandidate = safeCandidates
        .map(candidate => resolveExistingCanonical(candidate))
        .find(Boolean)
      if (mappedCandidate) return mappedCandidate

      let bestCandidate = safeCandidates[0]
      let bestScore = Number.NEGATIVE_INFINITY

      safeCandidates.forEach((candidate) => {
        const score = scoreNarrativeEntityCandidate(candidate, { npcNameMap, playerName })
        if (score > bestScore) {
          bestScore = score
          bestCandidate = candidate
        }
      })

      return isNarrativeGenericPlayerName(bestCandidate, playerName) ? playerName : bestCandidate
    }

    const resolveCanonical = (value, { fallback = '' } = {}) => {
      const safeValue = normalizeNarrativeEntityLabel(value, 120)
      if (!safeValue) return fallback
      return resolveExistingCanonical(safeValue) || safeValue
    }

    const canonicalizeArray = (values, { limit = 8 } = {}) => {
      const safeValues = normalizeStringArray(values, { limit: Math.max(limit * 2, limit) })
      return normalizeStringArray(
        safeValues
          .map(value => resolveCanonical(value))
          .filter(Boolean),
        { limit }
      )
    }

    const normalizeAliasList = (canonicalName, values, { limit = 8 } = {}) => {
      const safeCanonicalName = normalizeNarrativeEntityLabel(canonicalName, 120)
      if (!safeCanonicalName) return []

      const aliases = normalizeStringArray(values, { limit: Math.max(limit * 3, limit) })
        .map(alias => normalizeNarrativeEntityLabel(alias, 120))
        .filter(Boolean)
        .filter(alias => normalizeNarrativeSearchText(alias) !== normalizeNarrativeSearchText(safeCanonicalName))

      const normalizedAliases = normalizeStringArray(aliases, { limit })
      registerCanonical(safeCanonicalName, normalizedAliases)
      return normalizedAliases
    }

    registerCanonical(playerName, ['玩家', '主角', '主人公', '我方主角', '我方', '玩家输入', 'player', 'protagonist'])
    npcNameMap.forEach((name) => registerCanonical(name))

    const existingEntityCards = Array.isArray(memoryRuntime?.entityCards) ? memoryRuntime.entityCards : []
    existingEntityCards.forEach((entity) => {
      registerCanonical(entity?.name, entity?.aliases)
    })

    const batchEntities = Array.isArray(options.batchEntities) ? options.batchEntities : []
    batchEntities.forEach((item) => {
      const rawName = normalizeNarrativeEntityLabel(item?.name || item?.label || item?.id || '', 120)
      const rawAliases = normalizeStringArray(mergeStringArrays(item?.aliases, item?.altNames), { limit: 12 })
        .map(alias => normalizeNarrativeEntityLabel(alias, 120))
        .filter(Boolean)
      const canonicalName = choosePreferredName([rawName, ...rawAliases])
      if (canonicalName) {
        registerCanonical(canonicalName, [rawName, ...rawAliases])
      }
    })

    return {
      playerName,
      npcNameMap,
      choosePreferredName,
      resolveCanonical,
      canonicalizeArray,
      normalizeAliasList,
      registerCanonical
    }
  }

  // Calculate cosine similarity between two vectors
  function cosineSimilarity(vecA, vecB) {
    if (!vecA || !vecB || vecA.length !== vecB.length || vecA.length === 0) return 0
    let dotProduct = 0
    let normA = 0
    let normB = 0
    for (let i = 0; i < vecA.length; i++) {
      dotProduct += vecA[i] * vecB[i]
      normA += vecA[i] * vecA[i]
      normB += vecB[i] * vecB[i]
    }
    if (normA === 0 || normB === 0) return 0
    return dotProduct / (Math.sqrt(normA) * Math.sqrt(normB))
  }

  // Helper to safely get the current runtime state
  function getRuntimeStateEntry() {
    return store.gameGlobalVars.find(v => v.name === 'runtimeState') || null
  }

  function normalizeRuntimeState(runtimeState) {
    if (!runtimeState || typeof runtimeState !== 'object' || Array.isArray(runtimeState)) {
      return null
    }

    if (!Array.isArray(runtimeState.storyHistory)) {
      runtimeState.storyHistory = []
    }

    if (!Array.isArray(runtimeState.vectorMemory)) {
      runtimeState.vectorMemory = []
    } else {
      runtimeState.vectorMemory = runtimeState.vectorMemory
        .map((item, index) => normalizeVectorMemoryItem(item, index))
        .filter(Boolean)
    }

    if (!Number.isFinite(Number(runtimeState.lastVectorExtractLayer)) || Number(runtimeState.lastVectorExtractLayer) < 0) {
      runtimeState.lastVectorExtractLayer = 0
    } else {
      runtimeState.lastVectorExtractLayer = Math.floor(Number(runtimeState.lastVectorExtractLayer))
    }

    if (runtimeState.vectorExtractCursorMode !== 'extractable_count') {
      runtimeState.vectorExtractCursorMode = 'raw_index'
    }

    const normalizedMemoryRuntime = normalizeNarrativeMemoryRuntime(runtimeState.memoryRuntime)
    if (runtimeState.memoryRuntime && typeof runtimeState.memoryRuntime === 'object' && !Array.isArray(runtimeState.memoryRuntime)) {
      Object.keys(runtimeState.memoryRuntime).forEach((key) => {
        if (!(key in normalizedMemoryRuntime)) {
          delete runtimeState.memoryRuntime[key]
        }
      })
      Object.assign(runtimeState.memoryRuntime, normalizedMemoryRuntime)
    } else {
      runtimeState.memoryRuntime = normalizedMemoryRuntime
    }

    if (Number(runtimeState.memoryRuntime?.entityCanonicalVersion || 0) < 2) {
      normalizeNarrativeRuntimeEntityNames(runtimeState.memoryRuntime, { force: true })
    }

    return runtimeState
  }

  function getRuntimeState(options = {}) {
    const { createIfMissing = false } = options
    let runtimeStateEntry = getRuntimeStateEntry()

    if (!runtimeStateEntry) {
      if (!createIfMissing) return null
      runtimeStateEntry = {
        name: 'runtimeState',
        value: {
          storyHistory: [],
          vectorMemory: [],
          lastVectorExtractLayer: 0,
          vectorExtractCursorMode: 'extractable_count',
          memoryRuntime: createDefaultNarrativeMemoryRuntime()
        }
      }
      store.gameGlobalVars.push(runtimeStateEntry)
    } else if (!runtimeStateEntry.value || typeof runtimeStateEntry.value !== 'object' || Array.isArray(runtimeStateEntry.value)) {
      runtimeStateEntry.value = {
        storyHistory: [],
        vectorMemory: [],
        lastVectorExtractLayer: 0,
        vectorExtractCursorMode: 'extractable_count',
        memoryRuntime: createDefaultNarrativeMemoryRuntime()
      }
    }

    return normalizeRuntimeState(runtimeStateEntry.value)
  }

  function getNarrativeRuntimeState(options = {}) {
    const runtimeState = getRuntimeState(options)
    if (!runtimeState) return null

    if (!runtimeState.memoryRuntime || typeof runtimeState.memoryRuntime !== 'object' || Array.isArray(runtimeState.memoryRuntime)) {
      runtimeState.memoryRuntime = createDefaultNarrativeMemoryRuntime()
    }

    if (!runtimeState.memoryRuntime.bankId && typeof store.currentSaveId === 'string') {
      runtimeState.memoryRuntime.bankId = store.currentSaveId
    }

    return runtimeState.memoryRuntime
  }

  function stripProxiesAndClone(obj) {
    if (obj === null || typeof obj !== 'object') {
      return obj;
    }
    if (obj instanceof Date) {
      return new Date(obj.getTime());
    }
    const rawObj = toRaw(obj);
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

  function cloneRuntimeSnapshotValue(value, fallback = null) {
    try {
      if (value === undefined) return fallback
      return stripProxiesAndClone(value)
    } catch (error) {
      return fallback
    }
  }

  function formatNarrativeStorageRange(sourceStartIndex = null, sourceEndIndex = null) {
    const start = Number.isFinite(Number(sourceStartIndex)) ? Math.floor(Number(sourceStartIndex)) : null
    const end = Number.isFinite(Number(sourceEndIndex)) ? Math.floor(Number(sourceEndIndex)) : start
    if (start === null && end === null) return ''
    if (start !== null && end !== null) {
      return start === end ? `#${start}` : `#${start}-${end}`
    }
    return `#${start ?? end}`
  }

  function normalizeNarrativeStorageReferenceIds(values = [], limit = 12) {
    return Array.from(new Set(
      (Array.isArray(values) ? values : [])
        .map(value => String(value ?? '').trim())
        .filter(Boolean)
    )).slice(0, Math.max(1, limit))
  }

  function buildNarrativeStorageReferenceText(label = '已压缩原文引用', meta = {}) {
    const rangeLabel = formatNarrativeStorageRange(meta?.sourceStartIndex, meta?.sourceEndIndex)
    const referenceIds = normalizeNarrativeStorageReferenceIds(
      meta?.sourceMessageIds ?? meta?.referenceIds ?? [],
      meta?.referenceLimit ?? 12
    )
    const parts = [
      rangeLabel ? `range=${rangeLabel}` : '',
      referenceIds.length > 0 ? `ids=${referenceIds.join(',')}` : '',
      Number.isFinite(Number(meta?.messageCount)) && Number(meta.messageCount) > 0
        ? `count=${Math.floor(Number(meta.messageCount))}`
        : '',
      Number.isFinite(Number(meta?.candidateCount)) && Number(meta.candidateCount) > 0
        ? `candidates=${Math.floor(Number(meta.candidateCount))}`
        : ''
    ].filter(Boolean)
    return `[${label}]${parts.length > 0 ? ` ${parts.join(' ')}` : ''}`
  }

  function compactNarrativePromptMessagesForStorage(promptMessages = [], meta = {}) {
    const safeMessages = Array.isArray(promptMessages)
      ? promptMessages.filter(item => item && typeof item === 'object' && !Array.isArray(item))
      : []

    if (safeMessages.length === 0) return []

    return safeMessages.map((item, index) => ({
      role: typeof item.role === 'string' && item.role.trim()
        ? item.role.trim()
        : 'user',
      content: buildNarrativeStorageReferenceText(
        meta?.label || '已压缩提示词引用',
        {
          ...meta,
          messageCount: safeMessages.length,
          referenceLimit: meta?.referenceLimit ?? 12
        }
      ),
      refIndex: index
    }))
  }

  function compactNarrativePromptTextForStorage(text = '', meta = {}) {
    const safeText = typeof text === 'string' ? text.trim() : ''
    if (!safeText) return ''
    return buildNarrativeStorageReferenceText(meta?.label || '已压缩提示词引用', meta)
  }

  function buildNarrativeSourcePreviewReferences(selectedEntries = []) {
    const refs = (Array.isArray(selectedEntries) ? selectedEntries : [])
      .map((entry) => {
        const messageId = String(entry?.msg?.id ?? '').trim()
        if (messageId) return `id:${messageId}`
        const index = Number.isFinite(Number(entry?.index)) ? Math.floor(Number(entry.index)) : null
        return index !== null ? `idx:${index}` : ''
      })
      .filter(Boolean)

    return Array.from(new Set(refs)).slice(-3)
  }

  function createStoredRetrievePlanSnapshot(plan = {}) {
    const safePlan = plan && typeof plan === 'object' && !Array.isArray(plan) ? plan : {}
    return {
      ...safePlan,
      promptMessages: compactNarrativePromptMessagesForStorage(safePlan.promptMessages, {
        label: '检索规划提示词引用',
        referenceIds: safePlan.selectedIds,
        candidateCount: Array.isArray(safePlan.candidates) ? safePlan.candidates.length : 0
      })
    }
  }

  function createStoredCompiledContextMeta(meta = {}) {
    const safeMeta = meta && typeof meta === 'object' && !Array.isArray(meta) ? meta : {}
    const referenceIds = normalizeNarrativeStorageReferenceIds(
      Array.isArray(safeMeta.queryRerankCandidateEntries)
        ? safeMeta.queryRerankCandidateEntries.map(item => item?.id || item?.itemId || '')
        : [],
      12
    )

    return {
      ...safeMeta,
      queryRerankPromptText: compactNarrativePromptTextForStorage(safeMeta.queryRerankPromptText, {
        label: '重排提示词引用',
        referenceIds,
        candidateCount: Array.isArray(safeMeta.queryRerankCandidateEntries) ? safeMeta.queryRerankCandidateEntries.length : 0
      }),
      queryRerankPromptMessages: compactNarrativePromptMessagesForStorage(safeMeta.queryRerankPromptMessages, {
        label: '重排提示词引用',
        referenceIds,
        candidateCount: Array.isArray(safeMeta.queryRerankCandidateEntries) ? safeMeta.queryRerankCandidateEntries.length : 0
      })
    }
  }

  function createStoredCompiledContextSnapshot(snapshot = {}) {
    const safeSnapshot = snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot) ? snapshot : {}
    return stripProxiesAndClone({
      ...safeSnapshot,
      meta: createStoredCompiledContextMeta(safeSnapshot.meta)
    })
  }

  function createNarrativeRuntimeSnapshot(snapshotSource = null) {
    const sourceRuntime = snapshotSource && typeof snapshotSource === 'object' && !Array.isArray(snapshotSource)
      ? normalizeNarrativeMemoryRuntime(snapshotSource)
      : getNarrativeRuntimeState({ createIfMissing: true })
    if (!sourceRuntime) return null

    const normalizedRuntime = normalizeNarrativeMemoryRuntime(sourceRuntime)
    return cloneRuntimeSnapshotValue({
      version: 1,
      savedAt: Date.now(),
      runtime: {
        version: normalizedRuntime.version,
        bankId: normalizedRuntime.bankId,
        lastIngestCursor: normalizedRuntime.lastIngestCursor,
        lastIngestSuccessAt: normalizedRuntime.lastIngestSuccessAt,
        lastRebuildAt: normalizedRuntime.lastRebuildAt,
        entityCanonicalVersion: normalizedRuntime.entityCanonicalVersion,
        sceneAnchor: normalizedRuntime.sceneAnchor,
        activeThreads: normalizedRuntime.activeThreads,
        stateSlots: normalizedRuntime.stateSlots,
        relationEdges: normalizedRuntime.relationEdges,
        eventCards: normalizedRuntime.eventCards,
        entityCards: normalizedRuntime.entityCards,
        archiveCards: normalizedRuntime.archiveCards,
        lastSummarySave: normalizedRuntime.lastSummarySave,
        summarySaveHistory: normalizedRuntime.summarySaveHistory
      }
    }, null)
  }

  function restoreNarrativeRuntimeSnapshot(snapshot = null, options = {}) {
    const runtimeState = getRuntimeState({ createIfMissing: options.createIfMissing !== false })
    if (!runtimeState) return null

    const currentRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!currentRuntime) return null

    const snapshotRecord = snapshot && typeof snapshot === 'object' && !Array.isArray(snapshot)
      ? snapshot
      : null
    const snapshotRuntime = snapshotRecord?.runtime && typeof snapshotRecord.runtime === 'object' && !Array.isArray(snapshotRecord.runtime)
      ? snapshotRecord.runtime
      : snapshotRecord
    if (!snapshotRuntime || typeof snapshotRuntime !== 'object' || Array.isArray(snapshotRuntime)) {
      return null
    }

    const restoredRuntime = normalizeNarrativeMemoryRuntime({
      ...createDefaultNarrativeMemoryRuntime(),
      ...cloneRuntimeSnapshotValue(snapshotRuntime, {}),
      bankId: currentRuntime.bankId || snapshotRuntime.bankId || (typeof store.currentSaveId === 'string' ? store.currentSaveId : ''),
      // 摘要修复属于“快照外”的运行态变更：重发时继续沿用当前最新摘要历史，
      // 再由后续按索引回退统一裁剪，避免旧 assistant 快照把历史失败摘要重新带回来。
      lastSummarySave: currentRuntime.lastSummarySave,
      summarySaveHistory: currentRuntime.summarySaveHistory,
      lastIngestAttemptAt: 0,
      lastIngestFailure: null,
      lastCompiledContext: null,
      lastRuntimeFlow: null,
      lastRetrievePlan: null,
      mutationLog: [],
      checkpoints: [],
      writeDebugLogs: [],
      retrieveDebugLogs: [],
      compileDebugLogs: []
    })

    runtimeState.memoryRuntime = restoredRuntime
    return runtimeState.memoryRuntime
  }

  function rollbackStoryResendMemoryState(options = {}) {
    const rollbackIndex = Math.max(0, Math.floor(Number(options?.messageIndex) || 0))
    const runtimeState = getRuntimeState({ createIfMissing: true })
    if (!runtimeState) {
      return {
        success: false,
        rollbackIndex,
        restoredSnapshot: false,
        narrativeRollback: {
          success: false,
          removedCount: 0,
          removedSummaryCount: 0,
          rollbackIndex,
          restoredFromCheckpoint: false
        },
        vectorRollback: {
          success: false,
          removedCount: 0,
          rollbackCursor: 0,
          rollbackIndex
        }
      }
    }

    const narrativeSnapshot = options?.narrativeSnapshot && typeof options.narrativeSnapshot === 'object' && !Array.isArray(options.narrativeSnapshot)
      ? options.narrativeSnapshot
      : null

    let restoredSnapshot = false
    if (narrativeSnapshot) {
      restoredSnapshot = Boolean(restoreNarrativeRuntimeSnapshot(narrativeSnapshot, { createIfMissing: true }))
    }

    // 对正文重发统一执行“快照快速恢复 + 按索引再收口”：
    // 这样既保留快照路径的秒回性能，又确保摘要/缓存/向量游标不会残留越界状态。
    const narrativeRollback = rollbackNarrativeMemoryFromIndex(rollbackIndex)
    const vectorRollback = rollbackVectorMemoryFromMessageIndex(
      resolveNarrativeSourceMessages(options?.messages),
      rollbackIndex
    )

    return {
      success: Boolean(restoredSnapshot || narrativeRollback?.success || vectorRollback?.success),
      rollbackIndex,
      restoredSnapshot,
      narrativeRollback,
      vectorRollback
    }
  }

  function setLatestRuntimeFlowSnapshot(snapshot) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!memoryRuntime) return null

    if (!snapshot || typeof snapshot !== 'object' || Array.isArray(snapshot)) {
      memoryRuntime.lastRuntimeFlow = null
      return null
    }

    const safeMeta = snapshot.meta && typeof snapshot.meta === 'object' && !Array.isArray(snapshot.meta)
      ? snapshot.meta
      : {}

    memoryRuntime.lastRuntimeFlow = cloneRuntimeSnapshotValue({
      version: 1,
      savedAt: Math.max(0, Math.floor(Number(snapshot.savedAt) || Date.now())),
      source: typeof snapshot.source === 'string' ? snapshot.source.trim() : '',
      queryText: typeof snapshot.queryText === 'string' ? snapshot.queryText : '',
      recentTurnCount: Math.max(0, Math.floor(Number(snapshot.recentTurnCount) || 0)),
      compiledText: typeof snapshot.compiledText === 'string' ? snapshot.compiledText : '',
      tokenEstimate: Math.max(0, Math.floor(Number(snapshot.tokenEstimate) || 0)),
      organizedContextMemory: typeof snapshot.organizedContextMemory === 'string' ? snapshot.organizedContextMemory : '',
      retrievedMemories: Array.isArray(snapshot.retrievedMemories)
        ? snapshot.retrievedMemories
            .filter(item => item && typeof item === 'object' && !Array.isArray(item))
            .slice(0, 12)
            .map((item, index) => ({
              id: typeof item.id === 'string' && item.id.trim() ? item.id.trim() : `retrieved_memory_${index + 1}`,
              title: typeof item.title === 'string' ? item.title : '',
              summary: typeof item.summary === 'string' ? item.summary : '',
              excerpt: typeof item.excerpt === 'string' ? item.excerpt : '',
              fact: typeof item.fact === 'string' ? item.fact : '',
              score: Number.isFinite(Number(item.score)) ? Number(item.score) : null,
              keywords: Array.isArray(item.keywords) ? item.keywords.slice(0, 8) : [],
              entities: Array.isArray(item.entities) ? item.entities.slice(0, 8) : [],
              primaryType: typeof item.primaryType === 'string' ? item.primaryType : '',
              secondaryTypes: Array.isArray(item.secondaryTypes) ? item.secondaryTypes.slice(0, 6) : [],
              timestamp: Number.isFinite(Number(item.timestamp)) ? Number(item.timestamp) : 0
            }))
        : [],
      meta: safeMeta
    }, null)

    return memoryRuntime.lastRuntimeFlow
  }

  function resolveNarrativeSourceMessages(messages = null) {
    if (Array.isArray(messages)) return messages
    const runtimeState = getRuntimeStateEntry()?.value
    // 为了防止巨大的响应式数组带来卡顿，脱壳获取其真实内容进行遍历和读取
    return Array.isArray(runtimeState?.storyHistory) ? (toRaw(runtimeState.storyHistory) || []) : []
  }

  function peekNarrativeRuntimeState() {
    const runtimeState = getRuntimeStateEntry()?.value
    const memoryRuntime = runtimeState?.memoryRuntime
    return memoryRuntime && typeof memoryRuntime === 'object' && !Array.isArray(memoryRuntime)
      ? memoryRuntime
      : null
  }

  function getNarrativeIngestBacklog(messages = null) {
    const safeMessages = resolveNarrativeSourceMessages(messages)
    const memoryRuntime = peekNarrativeRuntimeState()
    const lastIngestCursor = Math.max(0, Math.floor(Number(memoryRuntime?.lastIngestCursor) || 0))
    const stableEndIndex = getNarrativeStableIngestEndIndex(safeMessages)

    let totalIngestibleCount = 0
    let processedIngestibleCount = 0
    let processedLayerCount = 0
    let pendingCount = 0
    let pendingLayerCount = 0
    let pendingStartIndex = null
    let pendingEndIndex = null

    if (stableEndIndex < 0) {
      return {
        totalMessages: safeMessages.length,
        totalIngestibleCount: 0,
        processedIngestibleCount: 0,
        processedLayerCount: 0,
        pendingCount: 0,
        pendingLayerCount: 0,
        pendingStartIndex: null,
        pendingEndIndex: null,
        lastIngestCursor
      }
    }

    for (let index = 0; index <= stableEndIndex; index += 1) {
      const msg = safeMessages[index]
      if (!isNarrativeIngestibleMessage(msg)) continue

      totalIngestibleCount += 1

      if (index < lastIngestCursor) {
        processedIngestibleCount += 1
        if (msg?.role === 'assistant') processedLayerCount += 1
        continue
      }

      pendingCount += 1
      if (pendingStartIndex == null) pendingStartIndex = index
      pendingEndIndex = index
      if (msg?.role === 'assistant') pendingLayerCount += 1
    }

    return {
      totalMessages: safeMessages.length,
      totalIngestibleCount,
      processedIngestibleCount,
      processedLayerCount,
      pendingCount,
      pendingLayerCount,
      pendingStartIndex,
      pendingEndIndex,
      lastIngestCursor
    }
  }

  function getNarrativeIngestStatus(messages = null) {
    const memoryRuntime = peekNarrativeRuntimeState()
    const backlog = getNarrativeIngestBacklog(messages)
    const lastFailure = memoryRuntime?.lastIngestFailure && typeof memoryRuntime.lastIngestFailure === 'object' && !Array.isArray(memoryRuntime.lastIngestFailure)
      ? { ...memoryRuntime.lastIngestFailure }
      : null
    const lockKey = String(memoryRuntime?.bankId || '__default__').trim() || '__default__'

    return {
      ...backlog,
      isLocked: NARRATIVE_INGEST_LOCKS.has(lockKey),
      lastFailure,
      lastIngestAttemptAt: Math.max(0, Math.floor(Number(memoryRuntime?.lastIngestAttemptAt) || 0)),
      lastIngestSuccessAt: Math.max(0, Math.floor(Number(memoryRuntime?.lastIngestSuccessAt) || 0)),
      lastRebuildAt: Math.max(0, Math.floor(Number(memoryRuntime?.lastRebuildAt) || 0))
    }
  }

  function getNarrativeSummarySyncStatus(messages = null) {
    const memoryRuntime = peekNarrativeRuntimeState()
    const lastIngestCursor = Math.max(0, Math.floor(Number(memoryRuntime?.lastIngestCursor) || 0))
    const summaryEnabled = config.value.writePipeline?.saveSummaryAfterIngest !== false

    const history = Array.isArray(memoryRuntime?.summarySaveHistory)
      ? memoryRuntime.summarySaveHistory.filter(item => item && typeof item === 'object' && !Array.isArray(item))
      : []

    const pendingFailedRecords = getPendingNarrativeSummaryErrorRecords(history)
    const successRecords = history.filter(item => item.status !== 'error')

    let latestSuccessEndIndex = -1
    let latestSuccessSavedAt = 0
    for (const record of successRecords) {
      const endIdx = Number(record.sourceEndIndex)
      if (Number.isFinite(endIdx) && endIdx > latestSuccessEndIndex) {
        latestSuccessEndIndex = endIdx
      }
      const savedAt = Number(record.savedAt) || 0
      if (savedAt > latestSuccessSavedAt) latestSuccessSavedAt = savedAt
    }

    return {
      summaryEnabled,
      totalRecords: history.length,
      failedCount: pendingFailedRecords.length,
      successCount: successRecords.length,
      hasTailGap: false,
      pendingRepairCount: pendingFailedRecords.length,
      latestSuccessEndIndex,
      latestSuccessSavedAt,
      lastIngestCursor,
      latestFailedError: pendingFailedRecords.length > 0
        ? (pendingFailedRecords[pendingFailedRecords.length - 1].error || '')
        : ''
    }
  }

  function normalizePositiveInt(value, fallback = 1) {
    const num = Number(value)
    if (!Number.isFinite(num) || num <= 0) return Math.max(1, Math.floor(fallback || 1))
    return Math.max(1, Math.floor(num))
  }

  function normalizeScoreThreshold(value, fallback = 0.3) {
    const num = Number(value)
    if (!Number.isFinite(num)) {
      return Math.min(1, Math.max(0, Number(fallback) || 0))
    }
    return Math.min(1, Math.max(0, num))
  }

  function normalizeStringArray(value, { fallback = [], limit = 8 } = {}) {
    const source = Array.isArray(value)
      ? value
      : (typeof value === 'string' ? value.split(/[、,，;；/｜|]+|\s+/g) : [])

    const normalized = Array.from(new Set(
      source
        .map(item => String(item ?? '').trim())
        .filter(Boolean)
    )).slice(0, limit === Infinity ? undefined : limit)

    if (normalized.length > 0) return normalized

    return Array.isArray(fallback)
      ? Array.from(new Set(
          fallback
            .map(item => String(item ?? '').trim())
            .filter(Boolean)
        )).slice(0, limit)
      : []
  }

  function hasNarrativeReferenceSupport(value, referenceValues = []) {
    const text = normalizeNarrativeSearchText(value)
    if (!text) return false

    return normalizeStringArray(referenceValues, { limit: 24 }).some((item) => (
      normalizeNarrativeSearchText(item) === text
    ))
  }

  function buildNarrativeIngestReferenceContext(memoryRuntime = null) {
    const sceneAnchor = memoryRuntime?.sceneAnchor && typeof memoryRuntime.sceneAnchor === 'object' && !Array.isArray(memoryRuntime.sceneAnchor)
      ? memoryRuntime.sceneAnchor
      : null
    const runtimeTimeLabel = normalizeNarrativeText(getMemoryPromptCurrentTime(), 80)
    const runtimeLocationLabel = getCurrentMemoryRuntimeLocationLabel()
    const runtimePresentEntities = getCurrentMemoryRuntimePresentEntities()

    const activeThreads = Array.isArray(memoryRuntime?.activeThreads)
      ? memoryRuntime.activeThreads
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .filter(item => !['resolved', 'failed', 'superseded'].includes(normalizeNarrativeThreadStatus(item?.status)))
        .sort((left, right) => (
          (Number(right?.updatedAt || 0) - Number(left?.updatedAt || 0)) ||
          (Number(right?.sourceEndIndex || 0) - Number(left?.sourceEndIndex || 0))
        ))
        .slice(0, 6)
        .map(item => ({
          id: normalizeNarrativeText(item?.id || '', 80),
          title: normalizeNarrativeText(item?.title || '', 120),
          goal: normalizeNarrativeText(item?.goal || '', 120),
          status: normalizeNarrativeThreadStatus(item?.status),
          relatedEntities: normalizeStringArray(item?.relatedEntities, { limit: 4 }),
          relatedItems: normalizeStringArray(item?.relatedItems, { limit: 3 }),
          relatedLocations: normalizeStringArray(item?.relatedLocations, { limit: 3 })
        }))
      : []
    const relationNetwork = selectNarrativeRelationNetworkItems(
      Array.isArray(memoryRuntime?.relationNetwork) ? memoryRuntime.relationNetwork : [],
      {
        presentEntities: normalizeStringArray([
          ...(Array.isArray(sceneAnchor?.presentEntities) ? sceneAnchor.presentEntities : []),
          ...runtimePresentEntities
        ], { limit: 8 }),
        limit: 10
      }
    ).map(item => ({
      id: normalizeNarrativeText(item?.id || '', 120),
      sourceEntityId: normalizeNarrativeText(item?.sourceEntityId || '', 80),
      targetEntityId: normalizeNarrativeText(item?.targetEntityId || '', 80),
      relationType: normalizeNarrativeRelationType(item?.relationType || item?.type),
      summary: normalizeNarrativeText(item?.summary || '', 180),
      strength: clampNumber(item?.strength, { fallback: 0.6, min: 0, max: 1 }),
      status: normalizeNarrativeRelationStatus(item?.status),
      updatedAt: Math.max(0, Math.floor(Number(item?.updatedAt) || 0))
    }))

    return {
      timeLabels: normalizeStringArray([sceneAnchor?.timeLabel, runtimeTimeLabel], { limit: 4 }),
      locationLabels: normalizeStringArray([sceneAnchor?.locationLabel, runtimeLocationLabel], { limit: 4 }),
      presentEntities: normalizeStringArray([
        ...(Array.isArray(sceneAnchor?.presentEntities) ? sceneAnchor.presentEntities : []),
        ...runtimePresentEntities
      ], { limit: 8 }),
      previousSceneAnchor: sceneAnchor
        ? {
            timeLabel: normalizeNarrativeText(sceneAnchor.timeLabel || '', 80),
            locationLabel: normalizeNarrativeText(sceneAnchor.locationLabel || '', 120),
            presentEntities: normalizeStringArray(sceneAnchor.presentEntities, { limit: 8 }),
            immediateGoal: normalizeNarrativeText(sceneAnchor.immediateGoal || '', 120)
          }
        : null,
      runtimeTimeLabel,
      runtimeLocationLabel,
      runtimePresentEntities,
      activeThreads,
      relationNetwork
    }
  }

  function formatNarrativeIngestReferenceBlock(referenceContext = null) {
    const safeContext = referenceContext && typeof referenceContext === 'object' ? referenceContext : {}
    const previousSceneAnchor = safeContext.previousSceneAnchor && typeof safeContext.previousSceneAnchor === 'object'
      ? safeContext.previousSceneAnchor
      : null
    const lines = [
      '【只读参考锚点】',
      '- 下列信息只用于防止 scenePatch 写错，不代表本批剧情已经发生变化。',
      '- 如果【剧情文本】没有明确写出变化，不要把这些参考内容原样写进 scenePatch。'
    ]

    if (previousSceneAnchor && [
      previousSceneAnchor.timeLabel,
      previousSceneAnchor.locationLabel,
      Array.isArray(previousSceneAnchor.presentEntities) ? previousSceneAnchor.presentEntities.length : 0,
      previousSceneAnchor.immediateGoal
    ].some(Boolean)) {
      lines.push('- 上一轮稳定场景：')
      if (previousSceneAnchor.timeLabel) lines.push(`  - 时间：${previousSceneAnchor.timeLabel}`)
      if (previousSceneAnchor.locationLabel) lines.push(`  - 地点：${previousSceneAnchor.locationLabel}`)
      if (Array.isArray(previousSceneAnchor.presentEntities) && previousSceneAnchor.presentEntities.length > 0) {
        lines.push(`  - 在场实体：${previousSceneAnchor.presentEntities.join('、')}`)
      }
      if (previousSceneAnchor.immediateGoal) lines.push(`  - 当前目标：${previousSceneAnchor.immediateGoal}`)
    }

    if (safeContext.runtimeTimeLabel) lines.push(`- 当前运行态时间参考：${safeContext.runtimeTimeLabel}`)
    if (safeContext.runtimeLocationLabel) lines.push(`- 当前运行态地点参考：${safeContext.runtimeLocationLabel}`)
    if (Array.isArray(safeContext.runtimePresentEntities) && safeContext.runtimePresentEntities.length > 0) {
      lines.push(`- 当前运行态在场实体参考：${safeContext.runtimePresentEntities.join('、')}`)
    }

    if (Array.isArray(safeContext.activeThreads) && safeContext.activeThreads.length > 0) {
      lines.push('- 当前活跃线程参考（若本批推进、完成、失败、搁置或替代其中某条，优先沿用同一线程 id 并更新状态）：')
      safeContext.activeThreads.forEach((item) => {
        const refs = [
          ...(Array.isArray(item?.relatedEntities) ? item.relatedEntities : []),
          ...(Array.isArray(item?.relatedItems) ? item.relatedItems : []),
          ...(Array.isArray(item?.relatedLocations) ? item.relatedLocations : [])
        ]
        const refText = refs.length > 0 ? `｜关联:${refs.join('、')}` : ''
        const goalText = item?.goal ? `｜目标:${item.goal}` : ''
        lines.push(`  - [${item?.id || 'thread'}] ${item?.title || item?.goal || '未命名线程'}｜状态:${item?.status || 'open'}${goalText}${refText}`)
      })
    }

    if (Array.isArray(safeContext.relationNetwork) && safeContext.relationNetwork.length > 0) {
      lines.push('- 当前已写入人物关系网参考（若同一人物对已存在，优先维护/更新原有人物对，不要重复新建）：')
      safeContext.relationNetwork.forEach((item) => {
        const summaryText = item?.summary ? `｜${item.summary}` : ''
        const strengthText = Number.isFinite(Number(item?.strength)) ? `｜强度:${Number(item.strength).toFixed(2)}` : ''
        lines.push(`  - ${item?.sourceEntityId || '未知'} ↔ ${item?.targetEntityId || '未知'}：${item?.relationType || '关系'}${summaryText}${strengthText}`)
      })
    }

    return lines.join('\n')
  }

  function buildNarrativeIngestScenePatchRulesBlock() {
    return [
      '【scenePatch 写入约束】',
      '- scenePatch 只记录“本批剧情明确发生的场景变化”，不是重写完整场景。',
      '- 只有当本批剧情明确写出地点变化时，才允许填写 locationLabel；否则留空字符串。',
      '- 只有当本批剧情明确写出时间变化时，才允许填写 timeLabel；否则留空字符串。',
      '- presentEntities 只填写本批明确出现、或只读参考锚点中已稳定在场且本批未被否定的实体；没有把握时返回 []。',
      '- 如果地点、时间、在场实体没有明确证据，请留空，不要根据角色原著设定、世界书常识、出生地、默认地图或推测补空。',
      '- 只读参考锚点只用于防止写反、写乱；如果本批没有明确变化，不要把参考内容原样重写进 scenePatch。'
    ].join('\n')
  }

  function areNarrativeStringArraysEquivalent(left = [], right = []) {
    const leftItems = normalizeStringArray(left, { limit: 64 })
    const rightItems = normalizeStringArray(right, { limit: 64 })
    return leftItems.length === rightItems.length && leftItems.every((item, index) => (
      normalizeNarrativeSearchText(item) === normalizeNarrativeSearchText(rightItems[index])
    ))
  }

  function normalizeVectorFactType(value) {
    const raw = String(value || '').trim().toLowerCase()
    const typeMap = {
      task: 'task',
      quest: 'task',
      mission: 'task',
      contract: 'task',
      promise: 'task',
      任务: 'task',
      承诺: 'task',

      character: 'character',
      role: 'character',
      person: 'character',
      npc: 'character',
      角色: 'character',
      人物: 'character',

      relationship: 'relationship',
      relation: 'relationship',
      relations: 'relationship',
      bond: 'relationship',
      关系: 'relationship',

      location: 'location',
      place: 'location',
      area: 'location',
      region: 'location',
      地点: 'location',
      区域: 'location',

      faction: 'faction',
      organization: 'faction',
      org: 'faction',
      camp: 'faction',
      阵营: 'faction',
      势力: 'faction',
      组织: 'faction',

      event: 'event',
      incident: 'event',
      节点: 'event',
      事件: 'event',

      clue: 'clue',
      intel: 'clue',
      secret: 'clue',
      evidence: 'clue',
      truth: 'clue',
      线索: 'clue',
      情报: 'clue',
      真相: 'clue',

      item: 'item',
      object: 'item',
      gear: 'item',
      key: 'item',
      物品: 'item',
      装备: 'item',
      钥匙: 'item',

      ability: 'ability',
      skill: 'ability',
      spell: 'ability',
      trait: 'ability',
      能力: 'ability',
      技能: 'ability',
      法术: 'ability',
      资格: 'ability',

      status: 'status',
      state: 'status',
      debuff: 'status',
      buff: 'status',
      状态: 'status',
      伤势: 'status',

      rule: 'rule',
      restriction: 'rule',
      condition: 'rule',
      禁令: 'rule',
      规则: 'rule',
      条件: 'rule',
      限制: 'rule',

      world: 'world',
      world_state: 'world',
      public_state: 'world',
      世界: 'world',
      局势: 'world',

      other: 'other',
      其他: 'other'
    }
    return typeMap[raw] || 'other'
  }

  function normalizeVectorTypeList(value, { fallback = [], limit = 4, exclude = [] } = {}) {
    const excluded = new Set((Array.isArray(exclude) ? exclude : [exclude]).filter(Boolean))
    return normalizeStringArray(value, { fallback, limit })
      .map(item => normalizeVectorFactType(item))
      .filter(item => item && item !== 'other' && !excluded.has(item))
      .filter((item, index, arr) => arr.indexOf(item) === index)
      .slice(0, limit)
  }

  function normalizeVectorEntityField(value, fallback = []) {
    return normalizeStringArray(value, { fallback, limit: 8 })
  }

  function buildVectorFallbackEntitySlots(primaryType, entities = []) {
    const slots = {
      characters: [],
      locations: [],
      factions: [],
      items: [],
      abilities: [],
      events: [],
      rules: [],
      timeMarkers: []
    }

    switch (primaryType) {
      case 'character':
      case 'relationship':
        slots.characters = entities.slice(0, 4)
        break
      case 'location':
        slots.locations = entities.slice(0, 4)
        break
      case 'faction':
        slots.factions = entities.slice(0, 4)
        break
      case 'item':
        slots.items = entities.slice(0, 4)
        break
      case 'ability':
        slots.abilities = entities.slice(0, 4)
        break
      case 'event':
      case 'world':
        slots.events = entities.slice(0, 4)
        break
      case 'rule':
        slots.rules = entities.slice(0, 4)
        break
      default:
        break
    }

    return slots
  }

  function collectVectorSlotEntities(slots = {}) {
    return normalizeStringArray([
      ...(Array.isArray(slots.characters) ? slots.characters : []),
      ...(Array.isArray(slots.locations) ? slots.locations : []),
      ...(Array.isArray(slots.factions) ? slots.factions : []),
      ...(Array.isArray(slots.items) ? slots.items : []),
      ...(Array.isArray(slots.abilities) ? slots.abilities : []),
      ...(Array.isArray(slots.events) ? slots.events : []),
      ...(Array.isArray(slots.rules) ? slots.rules : []),
      ...(Array.isArray(slots.timeMarkers) ? slots.timeMarkers : [])
    ], { limit: 16 })
  }

  function normalizeVectorFactImportance(value, fallback = 3) {
    const num = Math.floor(Number(value))
    if (!Number.isFinite(num)) return fallback
    return Math.min(5, Math.max(1, num))
  }

  function normalizeVectorFactTimeScope(value) {
    const raw = String(value || '').trim().toLowerCase()
    const scopeMap = {
      short: 'short',
      short_term: 'short',
      短期: 'short',
      mid: 'mid',
      middle: 'mid',
      medium: 'mid',
      mid_term: 'mid',
      中期: 'mid',
      long: 'long',
      long_term: 'long',
      长期: 'long'
    }
    return scopeMap[raw] || 'mid'
  }

  function normalizeVectorFactState(value) {
    const raw = String(value || '').trim().toLowerCase()
    const stateMap = {
      active: 'active',
      ongoing: 'active',
      生效中: 'active',
      持续中: 'active',
      resolved: 'resolved',
      done: 'resolved',
      finished: 'resolved',
      已解决: 'resolved',
      已完成: 'resolved',
      expired: 'expired',
      invalid: 'expired',
      已失效: 'expired',
      已过期: 'expired',
      unknown: 'unknown',
      未知: 'unknown'
    }
    return stateMap[raw] || 'unknown'
  }

  function normalizeVectorFact(item) {
    if (!item || typeof item !== 'object') return null

    const fact = String(item.fact || item.content || '').trim()
    if (!fact) return null

    const keywords = normalizeStringArray(item.keywords, { limit: 6 })
    const rawEntities = normalizeStringArray(item.entities, { fallback: keywords, limit: 12 })
    const primaryType = normalizeVectorFactType(item.primaryType || item.primary_type || item.type)
    const fallbackSlots = buildVectorFallbackEntitySlots(primaryType, rawEntities)

    const characters = normalizeVectorEntityField(item.characters, fallbackSlots.characters)
    const locations = normalizeVectorEntityField(item.locations, fallbackSlots.locations)
    const factions = normalizeVectorEntityField(item.factions, fallbackSlots.factions)
    const items = normalizeVectorEntityField(item.items, fallbackSlots.items)
    const abilities = normalizeVectorEntityField(item.abilities, fallbackSlots.abilities)
    const events = normalizeVectorEntityField(item.events, fallbackSlots.events)
    const rules = normalizeVectorEntityField(item.rules, fallbackSlots.rules)
    const timeMarkers = normalizeVectorEntityField(item.timeMarkers || item.time_markers, fallbackSlots.timeMarkers)

    const slotEntities = collectVectorSlotEntities({
      characters,
      locations,
      factions,
      items,
      abilities,
      events,
      rules,
      timeMarkers
    })

    const entities = normalizeStringArray(rawEntities, {
      fallback: [...keywords, ...slotEntities],
      limit: 12
    })

    const secondaryTypes = normalizeVectorTypeList(
      item.secondaryTypes || item.secondary_types || item.types,
      { exclude: [primaryType], limit: 4 }
    )

    return {
      fact,
      keywords: keywords.length > 0 ? keywords : entities.slice(0, 4),
      entities,
      type: primaryType,
      primaryType,
      secondaryTypes,
      characters,
      locations,
      factions,
      items,
      abilities,
      events,
      rules,
      timeMarkers,
      importance: normalizeVectorFactImportance(item.importance, 3),
      timeScope: normalizeVectorFactTimeScope(item.timeScope || item.time_scope),
      state: normalizeVectorFactState(item.state || item.status)
    }
  }

  function normalizeVectorMemoryItem(item, index = 0) {
    if (!item || typeof item !== 'object') return null

    const normalizedFact = normalizeVectorFact(item)
    if (!normalizedFact) return null

    const layer = Number.isFinite(Number(item.layer)) ? Math.floor(Number(item.layer)) : -1
    const sourceStartIndex = Number.isFinite(Number(item.sourceStartIndex))
      ? Math.floor(Number(item.sourceStartIndex))
      : layer
    const sourceEndIndex = Number.isFinite(Number(item.sourceEndIndex))
      ? Math.floor(Number(item.sourceEndIndex))
      : layer
    const title = normalizeNarrativeText(item.title || normalizedFact.fact || '', 120)
    const summary = normalizeNarrativeText(item.summary || normalizedFact.fact || '', 240)
    const excerpt = normalizeNarrativeText(item.excerpt || item.fact || normalizedFact.fact || '', 180)
    const sendPriority = Math.round(clampNumber(item.sendPriority ?? item.importance, {
      fallback: normalizeVectorFactImportance(item.importance, 3),
      min: 1,
      max: 5
    }))

    return {
      ...item,
      ...normalizedFact,
      id: item.id || `legacy_vec_${index}_${Math.max(0, sourceStartIndex)}`,
      title: title || normalizeNarrativeText(normalizedFact.fact || '', 120),
      summary: summary || title || '',
      excerpt: excerpt || summary || title || '',
      sendPriority,
      memoryVersion: String(item.memoryVersion || item.version || 'compiled_context_v2'),
      vector: Array.isArray(item.vector) ? item.vector : [],
      layer,
      sourceStartIndex,
      sourceEndIndex,
      sourceBatchId: String(item.sourceBatchId || ''),
      timestamp: Number.isFinite(Number(item.timestamp)) ? Number(item.timestamp) : 0
    }
  }

  function resolveApiConfigByPreset(presetId, fallbackConfig = store.currentApiConfig) {
    let resolved = { ...(fallbackConfig || store.currentApiConfig || {}) }
    const targetPresetId = presetId == null ? '' : String(presetId).trim()
    if (!targetPresetId) return resolved

    const preset = store.globalConfig.apiPresets?.find(p => p.id === targetPresetId)
    if (preset?.data) {
      const pData = preset.data
      const provider = pData.provider || resolved.provider
      resolved = { ...resolved, ...pData, provider }
      if (provider && pData.providers?.[provider]) {
        resolved = { ...resolved, ...pData.providers[provider] }
      }
    }

    return resolved
  }

  function buildVectorChatApiConfig(presetId = null) {
    const targetPresetId = presetId || config.value.apiPresetId || null
    const chatApiConfig = resolveApiConfigByPreset(targetPresetId)
    return {
      ...chatApiConfig,
      stream: false,
      skipPromptBuild: true
    }
  }

  function buildNarrativeChatApiConfig() {
    const targetPresetId = config.value.writePipeline?.apiPresetId || config.value.apiPresetId || null
    return buildVectorChatApiConfig(targetPresetId)
  }

  function buildNarrativeConflictJudgeApiConfig() {
    const targetPresetId =
      config.value.writePipeline?.conflictJudgeApiPresetId ||
      config.value.writePipeline?.apiPresetId ||
      config.value.apiPresetId ||
      null
    return buildVectorChatApiConfig(targetPresetId)
  }

  function buildNarrativeSummaryApiConfig() {
    const targetPresetId =
      config.value.writePipeline?.summaryApiPresetId ||
      config.value.writePipeline?.apiPresetId ||
      config.value.apiPresetId ||
      null
    return buildVectorChatApiConfig(targetPresetId)
  }

  function buildNarrativeRetrievePlannerApiConfig() {
    const targetPresetId =
      config.value.retrieval?.plannerApiPresetId ||
      config.value.apiPresetId ||
      null
    return buildVectorChatApiConfig(targetPresetId)
  }

  function serializeNarrativePromptPayload(value, fallback = '[]') {
    try {
      const serialized = JSON.stringify(value ?? null, null, 2)
      return serialized && serialized !== 'null' ? serialized : fallback
    } catch (error) {
      return fallback
    }
  }

  function collectNarrativePlannerPromptKeywords(item = {}) {
    return normalizeStringArray([
      ...(Array.isArray(item?.keywords) ? item.keywords : []),
      ...(Array.isArray(item?.matchedKeywords) ? item.matchedKeywords : []),
      ...(Array.isArray(item?.retrievalKeywords) ? item.retrievalKeywords : []),
      ...(Array.isArray(item?.entityRefs) ? item.entityRefs : []),
      ...(Array.isArray(item?.entities) ? item.entities : [])
    ], { limit: Infinity })
  }

  function buildNarrativeRetrievePlannerSummaryHistoryPromptItems(items = []) {
    const safeItems = Array.isArray(items) ? items : []
    const rawPlannerCandidateLimit = Number(config.value.retrieval?.plannerCandidateLimit)
    const plannerSummaryFullLimit = (Number.isFinite(rawPlannerCandidateLimit) && rawPlannerCandidateLimit > 0)
      ? Math.floor(rawPlannerCandidateLimit)
      : 200

    return safeItems
      .map((item, index) => {
        const title = normalizeNarrativeText(
          item?.title || item?.arcTitle || item?.name || '',
          Number.POSITIVE_INFINITY
        )
        const summary = normalizeNarrativeText(
          resolveNarrativePlannerContent(item, 'summary') || title,
          Number.POSITIVE_INFINITY
        )
        const keywords = collectNarrativePlannerPromptKeywords(item)
        const includeSummary = index < plannerSummaryFullLimit

        if (!title && (!includeSummary || !summary) && keywords.length === 0) return null

        // 仅发送 title / summary / keywords，超出完整候选上限的只发 title / keywords
        const promptItem = {}
        if (title) promptItem.title = title
        if (includeSummary && summary) {
          promptItem.summary = summary
        }
        if (keywords.length > 0) {
          promptItem.keywords = keywords
        }
        return promptItem
      })
      .filter(Boolean)
  }

  /**
   * 按层分组格式化摘要历史，并输出为 JSON 字符串。
   * 每层只发送存在的分类，不发送空分类。
   * 新三类：otherCharacterMemories / playerMemories / itemMemories
   * 旧三类兼容：events / archives / vectorMemories
   */
  function buildLayeredSummaryHistoryText(memoryRuntime) {
    const playerName = getCurrentMemoryPlayerName()
    const history = Array.isArray(memoryRuntime?.summarySaveHistory)
      ? memoryRuntime.summarySaveHistory
        .filter(item => item && typeof item === 'object' && !Array.isArray(item) && item.status !== 'error')
      : []

    if (history.length === 0) return '[]'

    const sorted = history
      .map(record => createNarrativeSummarySaveRecord(record))
      .sort((a, b) => {
        const aStart = Number.isFinite(Number(a?.sourceStartIndex)) ? Number(a.sourceStartIndex) : Number.MAX_SAFE_INTEGER
        const bStart = Number.isFinite(Number(b?.sourceStartIndex)) ? Number(b.sourceStartIndex) : Number.MAX_SAFE_INTEGER
        return aStart - bStart
      })

    const layers = []
    const rawPlannerCandidateLimit = Number(config.value.retrieval?.plannerCandidateLimit)
    const plannerSummaryFullLimit = (Number.isFinite(rawPlannerCandidateLimit) && rawPlannerCandidateLimit > 0)
      ? Math.floor(rawPlannerCandidateLimit)
      : 200
    const countSummaryMemoryItems = (record) => {
      const payload = record?.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
        ? record.payload
        : {}
      return [
        payload?.otherCharacterMemories,
        payload?.playerMemories,
        payload?.itemMemories,
        payload?.events,
        payload?.archives,
        payload?.vectorMemories
      ].reduce((total, items) => total + (Array.isArray(items) ? items.filter(Boolean).length : 0), 0)
    }
    const totalSummaryMemoryCount = sorted.reduce((total, record) => total + countSummaryMemoryItems(record), 0)
    const compactBeforeIndex = Math.max(0, totalSummaryMemoryCount - plannerSummaryFullLimit)
    let emittedSummaryMemoryCount = 0

    const formatMemoryItems = (items = [], fallbackKeywords = []) => (Array.isArray(items) ? items : [])
      .filter(Boolean)
      .map(item => {
        // 仅发送 title / summary / keywords，移除 id 字段以避免 AI 误把 id 当成 title 输出
        const result = {}
        const includeSummary = emittedSummaryMemoryCount >= compactBeforeIndex
        if (item?.title) result.title = String(item.title).trim()
        if (includeSummary && item?.summary) result.summary = String(item.summary).trim()
        const keywords = Array.isArray(item?.keywords) && item.keywords.length > 0
          ? item.keywords.filter(Boolean)
          : (Array.isArray(fallbackKeywords) ? fallbackKeywords.filter(Boolean) : [])
        result.keywords = keywords
        emittedSummaryMemoryCount += 1
        return result
      })
      .filter(item => Object.keys(item).length > 0)

    sorted.forEach((record, index) => {
      const layerNum = index + 1
      const payload = record?.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
        ? record.payload
        : {}

      const layerObject = {
        layer: layerNum,
        playerMemoryLabel: `${playerName}记忆`
      }

      const fallbackKeywords = extractNarrativeSummaryRecordKeywords(record)

      const otherCharacterMemories = formatMemoryItems(payload?.otherCharacterMemories, fallbackKeywords)
      const playerMemories = formatMemoryItems(payload?.playerMemories, fallbackKeywords)
      const itemMemories = formatMemoryItems(payload?.itemMemories, fallbackKeywords)

      if (otherCharacterMemories.length > 0) layerObject.otherCharacterMemories = otherCharacterMemories
      if (playerMemories.length > 0) layerObject.playerMemories = playerMemories
      if (itemMemories.length > 0) layerObject.itemMemories = itemMemories

      // 旧三类兼容：仅在旧记录仍存在时附带，避免老摘要完全丢失
      const legacyEvents = formatMemoryItems(payload?.events, fallbackKeywords)
      const legacyArchives = formatMemoryItems(payload?.archives, fallbackKeywords)
      const legacyVectorMemories = formatMemoryItems(payload?.vectorMemories, fallbackKeywords)

      if (legacyEvents.length > 0) layerObject.events = legacyEvents
      if (legacyArchives.length > 0) layerObject.archives = legacyArchives
      if (legacyVectorMemories.length > 0) layerObject.vectorMemories = legacyVectorMemories

      if (Object.keys(layerObject).some(key => !['layer', 'playerMemoryLabel'].includes(key))) {
        layers.push(layerObject)
      }
    })

    if (layers.length === 0) return '[]'

    return serializeNarrativePromptPayload(
      layers.sort((a, b) => Number(b.layer || 0) - Number(a.layer || 0)),
      '[]'
    )
  }

  function buildNarrativeRetrievePlannerPromptCandidates(candidates = []) {
    const safeCandidates = Array.isArray(candidates)
      ? candidates.filter((item) => {
          const source = String(item?.source || '')
          return !(source.startsWith('compiled_') || source.startsWith('hot_compiled_'))
        })
      : []
    const rawPlannerCandidateLimit = Number(config.value.retrieval?.plannerCandidateLimit)
    const plannerCandidateLimit = (Number.isFinite(rawPlannerCandidateLimit) && rawPlannerCandidateLimit > 0)
      ? Math.floor(rawPlannerCandidateLimit)
      : 200

    return safeCandidates
      .map((item, index) => {
        const title = normalizeNarrativeText(
          item?.title || item?.name || '',
          Number.POSITIVE_INFINITY
        )
        const includeSummary = index < plannerCandidateLimit && item?.titleOnly !== true
        const summary = includeSummary
          ? normalizeNarrativeText(
              item?.content || resolveNarrativePlannerContent(item, 'summary') || title,
              Number.POSITIVE_INFINITY
            )
          : ''

        const keywords = collectNarrativePlannerPromptKeywords(item)
        if (!title && !summary && keywords.length === 0) return null

        // 仅发送 title / summary / keywords，超出完整候选上限的只发 title / keywords
        const promptItem = {}
        if (title) promptItem.title = title
        if (includeSummary && summary) {
          promptItem.summary = summary
        }
        if (keywords.length > 0) {
          promptItem.keywords = keywords
        }
        return promptItem
      })
      .filter(Boolean)
  }

  function getNarrativeSummaryPromptTemplate() {
    return String(config.value.narrativePromptTemplates?.summary || '').trim()
      || createDefaultNarrativePromptTemplates().summary
      || '你是编译式叙事记忆系统的历史摘要保存器。请输出合法 JSON。'
  }

  function getNarrativeConflictJudgePromptTemplate() {
    return String(config.value.narrativePromptTemplates?.conflictJudge || '').trim()
      || createDefaultNarrativePromptTemplates().conflictJudge
      || '你是编译式叙事记忆系统的冲突裁决器。请输出合法 JSON。'
  }

  function getNarrativeRetrievePlannerPromptTemplate() {
    return String(config.value.narrativePromptTemplates?.retrievePlanner || '').trim()
      || createDefaultNarrativePromptTemplates().retrievePlanner
      || '你是编译式叙事记忆系统的发送前检索规划器。请输出合法 JSON。'
  }

  function getMultiRoundRetrievePlannerPromptTemplate() {
    return String(config.value.narrativePromptTemplates?.multiRoundRetrievePlanner || '').trim()
      || createDefaultNarrativePromptTemplates().multiRoundRetrievePlanner
      || '你是编译式叙事记忆系统的多轮检索整理器。请输出合法 JSON。'
  }

  function getMultiRoundRetrievePlannerFinalPromptTemplate() {
    return String(config.value.narrativePromptTemplates?.multiRoundRetrievePlannerFinal || '').trim()
      || createDefaultNarrativePromptTemplates().multiRoundRetrievePlannerFinal
      || '你是编译式叙事记忆系统的多轮检索整理器（最后一轮）。请输出合法 JSON。'
  }

  function replaceNarrativeSummaryPromptVariables(template, payload = {}) {
    const playerName = getCurrentMemoryPlayerName()
    const currentTime = getMemoryPromptCurrentTime()
    return String(template || '')
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{当前时间\}\}/g, currentTime)
      .replace(/\{\{batchText\}\}/g, String(payload?.batchText || ''))
      .replace(/\{\{memoryItems\}\}/g, '')
  }

  function replaceNarrativeRetrievePlannerPromptVariables(template, payload = {}) {
    const playerName = getCurrentMemoryPlayerName()
    return String(template || '')
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{inputText\}\}/g, String(payload?.inputText || ''))
      .replace(/\{\{recentContext\}\}/g, String(payload?.recentContext || ''))
      .replace(/\{\{compiledNarrativeContext\}\}/g, String(payload?.compiledNarrativeContext || ''))
      .replace(/\{\{compiledNarrativeSections\}\}/g, serializeNarrativePromptPayload(payload?.compiledNarrativeSections, '{}'))
      .replace(/\{\{semanticAnalysis\}\}/g, serializeNarrativePromptPayload(payload?.semanticAnalysis, '{}'))
      .replace(
        /\{\{summaryHistory\}\}/g,
        payload?._layeredSummaryHistoryText
          || serializeNarrativePromptPayload(
            buildNarrativeRetrievePlannerSummaryHistoryPromptItems(payload?.summaryHistory),
            '[]'
          )
      )
      .replace(
        /\{\{memoryCandidates\}\}/g,
        serializeNarrativePromptPayload(
          buildNarrativeRetrievePlannerPromptCandidates(payload?.memoryCandidates),
          '[]'
        )
      )
      .replace(/\{\{previousResults\}\}/g, String(payload?.previousResults || '（无前序检索结果）'))
      .replace(/\{\{currentRound\}\}/g, String(payload?.currentRound || 1))
      .replace(/\{\{maxRounds\}\}/g, String(payload?.maxRounds || 3))
  }

  function buildVectorEnhanceApiConfig() {
    const targetPresetId = config.value.vectorRetrieveEnhanceApiPresetId || config.value.apiPresetId || null
    return buildVectorChatApiConfig(targetPresetId)
  }

  function getVectorRetrieveEnhancePromptTemplate() {
    return String(config.value.narrativePromptTemplates?.vectorQueryRewrite || '').trim()
      || createDefaultNarrativePromptTemplates().vectorQueryRewrite
      || '你是编译式叙事记忆系统的长程向量查询改写器。请输出合法 JSON 查询包。'
  }

  function replaceVectorRetrieveEnhancePromptVariables(template, queryPackage) {
    const playerName = getCurrentMemoryPlayerName()
    const recentContext = buildUniqueContextText([
      queryPackage?.recentContext,
      queryPackage?.recentSummary,
      queryPackage?.contextText
    ])
    return String(template || '')
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{inputText\}\}/g, String(queryPackage?.inputText || ''))
      .replace(/\{\{lastAssistantText\}\}/g, String(queryPackage?.lastAssistantText || ''))
      .replace(/\{\{recentSummary\}\}/g, String(queryPackage?.recentSummary || ''))
      .replace(/\{\{recentContext\}\}/g, String(recentContext || ''))
      .replace(/\{\{hotContextSummary\}\}/g, String(queryPackage?.hotContextText || ''))
      .replace(/\{\{entityTerms\}\}/g, Array.isArray(queryPackage?.entityTerms) ? queryPackage.entityTerms.join('、') : '')
      .replace(/\{\{timeTerms\}\}/g, Array.isArray(queryPackage?.timeTerms) ? queryPackage.timeTerms.join('、') : '')
  }

  function normalizeEnhancedRewriteResult(payload = {}) {
    const intent = String(payload?.intent || payload?.queryIntent || 'unknown').trim() || 'unknown'
    return {
      semanticQuery: normalizeVectorQueryText(payload?.semanticQuery || payload?.query || '', 500),
      entityFocus: normalizeStringArray(payload?.entityFocus, { limit: 4 }),
      timeFocus: normalizeStringArray(payload?.timeFocus, { limit: 3 }),
      locationFocus: normalizeStringArray(payload?.locationFocus, { limit: 4 }),
      threadHints: normalizeStringArray(payload?.threadHints, { limit: 6 }),
      stateHints: normalizeStringArray(payload?.stateHints, { limit: 6 }),
      needHistoricalCause: payload?.needHistoricalCause === true,
      needRelationshipFocus: payload?.needRelationshipFocus === true,
      intent
    }
  }

  async function rewriteVectorRetrieveQuery(queryPackage) {
    const promptTemplate = getVectorRetrieveEnhancePromptTemplate()
    const promptContent = replaceVectorRetrieveEnhancePromptVariables(promptTemplate, queryPackage)
    const enhanceApiConfig = buildVectorEnhanceApiConfig()
    const response = await callAI(enhanceApiConfig, [{ role: 'user', content: promptContent }], null, null)
    const parsed = parseJSON(response?.content || '')
    return {
      rewrite: normalizeEnhancedRewriteResult(parsed),
      rawContent: response?.content || '',
      stats: response?.stats || null
    }
  }

  async function analyzeSemanticRetrieveQuery(queryInput = {}) {
    const queryPackage = normalizeVectorRetrieveInput(queryInput)
    const semanticRetrieveEnabled =
      config.value.semanticRetrieveEnabled === true ||
      config.value.vectorRetrieveEnhanceEnabled === true
    // 防御性检查：向量事实库未启用时语义分析没有下游消费者，直接跳过
    const vectorEnabled = config.value.vectorEnabled === true

    if (!semanticRetrieveEnabled || !vectorEnabled || !queryPackage.inputText) {
      return {
        used: false,
        queryPackage,
        semanticAnalysis: null,
        promptMessages: [],
        rawContent: '',
        stats: null,
        variants: []
      }
    }

    const promptTemplate = getVectorRetrieveEnhancePromptTemplate()
    const promptContent = replaceVectorRetrieveEnhancePromptVariables(promptTemplate, queryPackage)
    const rewriteResult = await rewriteVectorRetrieveQuery(queryPackage)

    return {
      used: true,
      queryPackage,
      semanticAnalysis: rewriteResult.rewrite || null,
      promptMessages: [{ role: 'user', content: promptContent }],
      rawContent: rewriteResult.rawContent || '',
      stats: rewriteResult.stats || null,
      variants: buildEnhancedVectorQueryVariants(queryPackage, rewriteResult.rewrite)
    }
  }

  function buildEnhancedVectorQueryVariants(queryPackage, rewriteResult) {
    const variants = []
    const pushVariant = (source, inputText, extra = {}) => {
      const normalizedText = normalizeVectorQueryText(inputText, 500)
      if (!normalizedText) return
      variants.push({
        source,
        inputText: normalizedText,
        contextText: queryPackage.contextText,
        recentContext: queryPackage.recentContext || '',
        recentSummary: queryPackage.recentSummary,
        lastAssistantText: queryPackage.lastAssistantText,
        entityTerms: normalizeStringArray(extra.entityTerms ?? queryPackage.entityTerms, { limit: 12 }),
        timeTerms: normalizeStringArray(extra.timeTerms ?? queryPackage.timeTerms, { limit: 8 }),
        locationTerms: normalizeStringArray(extra.locationTerms ?? queryPackage.locationTerms, { limit: 8 }),
        threadHints: normalizeStringArray(extra.threadHints ?? queryPackage.threadHints, { limit: 6 }),
        stateHints: normalizeStringArray(extra.stateHints ?? queryPackage.stateHints, { limit: 6 }),
        hotContextText: normalizeVectorQueryText(queryPackage.hotContextText || '', 1600),
        hotEntityTerms: normalizeStringArray(queryPackage.hotEntityTerms, { limit: 16 }),
        hotEventTitles: normalizeStringArray(queryPackage.hotEventTitles, { limit: 12 }),
        needRecentConversation: queryPackage.needRecentConversation !== false,
        needHistoricalCause: extra.needHistoricalCause ?? (queryPackage.needHistoricalCause === true),
        needRelationshipFocus: extra.needRelationshipFocus ?? (queryPackage.needRelationshipFocus === true),
        queryIntent: String(extra.queryIntent || queryPackage.queryIntent || 'unknown'),
        queryIntentConfidence: Number(extra.queryIntentConfidence ?? queryPackage.queryIntentConfidence ?? 0),
        contextWindow: queryPackage.contextWindow
      })
    }

    pushVariant('raw_query', queryPackage.inputText)

    if (rewriteResult?.semanticQuery) {
      pushVariant('semantic_query', rewriteResult.semanticQuery, {
        entityTerms: [...(queryPackage.entityTerms || []), ...(rewriteResult.entityFocus || [])],
        timeTerms: [...(queryPackage.timeTerms || []), ...(rewriteResult.timeFocus || [])],
        locationTerms: [...(queryPackage.locationTerms || []), ...(rewriteResult.locationFocus || [])],
        threadHints: [...(queryPackage.threadHints || []), ...(rewriteResult.threadHints || [])],
        stateHints: [...(queryPackage.stateHints || []), ...(rewriteResult.stateHints || [])],
        needHistoricalCause: rewriteResult.needHistoricalCause === true,
        needRelationshipFocus: rewriteResult.needRelationshipFocus === true,
        queryIntent: rewriteResult.intent || queryPackage.queryIntent
      })
    }

    if (Array.isArray(rewriteResult?.entityFocus) && rewriteResult.entityFocus.length > 0) {
      pushVariant('entity_focus', rewriteResult.entityFocus.join('、'), {
        entityTerms: [...(queryPackage.entityTerms || []), ...rewriteResult.entityFocus]
      })
    }

    if (Array.isArray(rewriteResult?.timeFocus) && rewriteResult.timeFocus.length > 0) {
      pushVariant('time_focus', rewriteResult.timeFocus.join('、'), {
        timeTerms: [...(queryPackage.timeTerms || []), ...rewriteResult.timeFocus],
        queryIntent: rewriteResult.intent || queryPackage.queryIntent
      })
    }

    if (Array.isArray(rewriteResult?.locationFocus) && rewriteResult.locationFocus.length > 0) {
      pushVariant('location_focus', rewriteResult.locationFocus.join('、'), {
        locationTerms: [...(queryPackage.locationTerms || []), ...rewriteResult.locationFocus],
        queryIntent: rewriteResult.intent || queryPackage.queryIntent
      })
    }

    return variants
  }

  function buildVectorEmbeddingApiConfig() {
    let embedApiConfig = { ...store.currentApiConfig }
    if (config.value.vectorApiUrl?.trim()) embedApiConfig.url = config.value.vectorApiUrl.trim()
    if (config.value.vectorApiKey?.trim()) {
      embedApiConfig.key = config.value.vectorApiKey.trim()
      embedApiConfig.useProxy = false
    }
    if (config.value.vectorApiModel?.trim()) embedApiConfig.model = config.value.vectorApiModel.trim()
    return embedApiConfig
  }

  function buildVectorRerankApiConfig() {
    let rerankApiConfig = { ...store.currentApiConfig }
    if (config.value.vectorRerankApiUrl?.trim()) rerankApiConfig.url = config.value.vectorRerankApiUrl.trim()
    if (config.value.vectorRerankApiKey?.trim()) {
      rerankApiConfig.key = config.value.vectorRerankApiKey.trim()
      rerankApiConfig.useProxy = false
    }
    if (config.value.vectorRerankModel?.trim()) rerankApiConfig.model = config.value.vectorRerankModel.trim()
    return rerankApiConfig
  }

  function canUseDedicatedRerankApi() {
    return Boolean(config.value.vectorRerankApiUrl?.trim() && config.value.vectorRerankModel?.trim())
  }

  function createVectorRetrieveMeta(overrides = {}) {
    const mode = config.value.vectorRetrieveMode === 'retrieve_rerank' ? 'retrieve_rerank' : 'bi_encoder'
    return {
      mode,
      rerankAttempted: false,
      rerankApplied: false,
      rerankSource: mode === 'retrieve_rerank' ? 'none' : 'bi_encoder',
      candidateCountRequested: mode === 'retrieve_rerank'
        ? normalizePositiveInt(config.value.vectorRetrieveCandidateCount, 12)
        : normalizePositiveInt(config.value.vectorRetrieveTopK, 3),
      candidateCountUsed: 0,
      threshold: normalizeScoreThreshold(config.value.vectorScoreThreshold, 0.3),
      finalCount: 0,
      validMemoryCount: 0,
      roughMatchCount: 0,
      preFilterCount: 0,
      postFilterCount: 0,
      filteredOutCount: 0,
      typeLimitedCount: 0,
      filterReasonStats: {},
      selectedTypeCounts: {},
      routeTargetTypes: [],
      routeScores: {},
      routeEntityBuckets: {},
      routeFallback: false,
      routeBudgetTrimmedCount: 0,
      routeBudgetCounts: {},
      channelStats: {
        inputVectorHits: 0,
        contextVectorHits: 0,
        entityKeywordHits: 0
      },
      queryPackagePreview: {
        inputText: '',
        contextText: '',
        recentSummary: '',
        entityTerms: [],
        timeTerms: [],
        queryIntent: 'unknown',
        queryIntentConfidence: 0,
        contextWindow: normalizePositiveInt(config.value.vectorQueryContextWindow, 6)
      },
      fallbackReason: '',
      errors: [],
      ...overrides
    }
  }

  function normalizeVectorQueryText(value, maxLength = 400) {
    const text = String(value || '').replace(/\s+/g, ' ').trim()
    if (!text) return ''
    if (!Number.isFinite(Number(maxLength)) || maxLength <= 0 || text.length <= maxLength) return text
    return text.slice(0, Math.max(1, Math.floor(maxLength))).trimEnd()
  }

  function normalizeVectorSearchText(value) {
    return String(value || '')
      .toLowerCase()
      .replace(/[\s\r\n\t,，.。!！?？;；:："“”'‘’`~\-_/\\|\(\)\[\]\{\}<>《》【】]/g, '')
      .trim()
  }

  function normalizeVectorRetrieveInput(input) {
    if (typeof input === 'string') {
      return {
        inputText: normalizeVectorQueryText(input, 500),
        contextText: '',
        recentContext: '',
        recentSummary: '',
        lastAssistantText: '',
        entityTerms: [],
        timeTerms: [],
        locationTerms: [],
        threadHints: [],
        stateHints: [],
        hotContextText: '',
        hotEntityTerms: [],
        hotEventTitles: [],
        needRecentConversation: true,
        needHistoricalCause: false,
        needRelationshipFocus: false,
        queryIntent: 'unknown',
        queryIntentConfidence: 0,
        contextWindow: normalizePositiveInt(config.value.vectorQueryContextWindow, 6)
      }
    }

    const inputText = normalizeVectorQueryText(input?.inputText || input?.query || '', 500)
    const contextText = normalizeVectorQueryText(input?.contextText || '', 1200)
    const recentContext = normalizeVectorQueryText(input?.recentContext || '', 1600)
    const recentSummary = normalizeVectorQueryText(input?.recentSummary || '', 1200)
    const lastAssistantText = normalizeVectorQueryText(input?.lastAssistantText || '', 500)
    const entityTerms = normalizeStringArray(input?.entityTerms, { limit: 12 })
    const timeTerms = normalizeStringArray(input?.timeTerms, { limit: 8 })
    const locationTerms = normalizeStringArray(input?.locationTerms, { limit: 8 })
    const threadHints = normalizeStringArray(input?.threadHints, { limit: 6 })
    const stateHints = normalizeStringArray(input?.stateHints, { limit: 6 })
    const hotContextText = normalizeVectorQueryText(input?.hotContextText || '', 1600)
    const hotEntityTerms = normalizeStringArray(input?.hotEntityTerms, { limit: 16 })
    const hotEventTitles = normalizeStringArray(input?.hotEventTitles, { limit: 12 })
    const needRecentConversation = input?.needRecentConversation !== false
    const needHistoricalCause = input?.needHistoricalCause === true
    const needRelationshipFocus = input?.needRelationshipFocus === true
    const queryIntent = String(input?.queryIntent || 'unknown').trim() || 'unknown'
    const queryIntentConfidence = Number.isFinite(Number(input?.queryIntentConfidence)) ? Number(input.queryIntentConfidence) : 0
    const contextWindow = normalizePositiveInt(
      input?.contextWindow || config.value.vectorQueryContextWindow,
      defaultConfig.vectorQueryContextWindow
    )

    return {
      inputText,
      contextText,
      recentContext,
      recentSummary,
      lastAssistantText,
      entityTerms,
      timeTerms,
      locationTerms,
      threadHints,
      stateHints,
      hotContextText,
      hotEntityTerms,
      hotEventTitles,
      needRecentConversation,
      needHistoricalCause,
      needRelationshipFocus,
      queryIntent,
      queryIntentConfidence,
      contextWindow
    }
  }

  function buildVectorRerankQueryText(queryInput) {
    const queryPackage = normalizeVectorRetrieveInput(queryInput)
    const lines = [`当前输入：${queryPackage.inputText || '无'}`]
    if (queryPackage.lastAssistantText) lines.push(`上一条剧情：${queryPackage.lastAssistantText}`)
    if (queryPackage.recentSummary) lines.push(`最近剧情摘要：${queryPackage.recentSummary}`)
    if (queryPackage.entityTerms.length > 0) lines.push(`关键实体：${queryPackage.entityTerms.join('、')}`)
    if (queryPackage.timeTerms.length > 0) lines.push(`时间词：${queryPackage.timeTerms.join('、')}`)
    if (queryPackage.queryIntent && queryPackage.queryIntent !== 'unknown') lines.push(`查询意图：${queryPackage.queryIntent}`)
    return lines.join('\n')
  }

  function buildVectorRerankDocumentText(item) {
    const primaryType = normalizeVectorFactType(item?.primaryType || item?.type)
    const secondaryTypes = normalizeVectorTypeList(item?.secondaryTypes || [], { exclude: [primaryType], limit: 4 })
    const entities = normalizeStringArray(item?.entities, { limit: 8 })
    const keywords = normalizeStringArray(item?.keywords, { limit: 6 })
    return [
      `事实：${String(item?.fact || '').trim()}`,
      `主分类：${primaryType}`,
      secondaryTypes.length > 0 ? `次分类：${secondaryTypes.join('、')}` : '',
      `重要度：${normalizeVectorFactImportance(item?.importance, 3)}`,
      `状态：${String(item?.state || 'unknown')}`,
      entities.length > 0 ? `实体：${entities.join('、')}` : '',
      keywords.length > 0 ? `关键词：${keywords.join('、')}` : '',
      Array.isArray(item?.characters) && item.characters.length > 0 ? `角色：${item.characters.join('、')}` : '',
      Array.isArray(item?.locations) && item.locations.length > 0 ? `地点：${item.locations.join('、')}` : '',
      Array.isArray(item?.factions) && item.factions.length > 0 ? `势力：${item.factions.join('、')}` : '',
      Array.isArray(item?.items) && item.items.length > 0 ? `物品：${item.items.join('、')}` : '',
      Array.isArray(item?.abilities) && item.abilities.length > 0 ? `能力：${item.abilities.join('、')}` : '',
      Array.isArray(item?.events) && item.events.length > 0 ? `事件：${item.events.join('、')}` : '',
      Array.isArray(item?.rules) && item.rules.length > 0 ? `规则：${item.rules.join('、')}` : '',
      Array.isArray(item?.timeMarkers) && item.timeMarkers.length > 0 ? `时间：${item.timeMarkers.join('、')}` : ''
    ].filter(Boolean).join('\n')
  }

  function getVectorMemorySearchTerms(memory) {
    return normalizeStringArray(
      [
        ...(Array.isArray(memory?.keywords) ? memory.keywords : []),
        ...(Array.isArray(memory?.entities) ? memory.entities : []),
        ...(Array.isArray(memory?.characters) ? memory.characters : []),
        ...(Array.isArray(memory?.locations) ? memory.locations : []),
        ...(Array.isArray(memory?.factions) ? memory.factions : []),
        ...(Array.isArray(memory?.items) ? memory.items : []),
        ...(Array.isArray(memory?.abilities) ? memory.abilities : []),
        ...(Array.isArray(memory?.events) ? memory.events : []),
        ...(Array.isArray(memory?.rules) ? memory.rules : []),
        ...(Array.isArray(memory?.timeMarkers) ? memory.timeMarkers : [])
      ],
      { limit: 24 }
    )
  }

  function computeVectorKeywordScore(memory, queryPackage) {
    const terms = getVectorMemorySearchTerms(memory)
    if (terms.length === 0) {
      return { score: 0, matchedTerms: [] }
    }

    const combinedText = [
      queryPackage.inputText,
      queryPackage.contextText,
      queryPackage.recentSummary,
      queryPackage.lastAssistantText
    ].filter(Boolean).join('\n').toLowerCase()

    const entitySet = new Set(
      normalizeStringArray(queryPackage.entityTerms, { limit: 12 }).map(term => term.toLowerCase())
    )

    const matchedTerms = terms.filter(term => {
      const lower = String(term || '').toLowerCase()
      return lower && (combinedText.includes(lower) || entitySet.has(lower))
    })

    return {
      score: matchedTerms.length === 0
        ? 0
        : Math.min(1, matchedTerms.length / Math.max(1, Math.min(terms.length, 3))),
      matchedTerms: Array.from(new Set(matchedTerms)).slice(0, 6)
    }
  }

  const VECTOR_MEMORY_ROUTE_DEFINITIONS = {
    task: { label: '任务', keywords: ['任务', '委托', '约定', '承诺', '目标', '交易', '契约', '报酬'] },
    character: { label: '角色', keywords: ['谁', '角色', '人物', '身份', '来历', '背景', '名字'] },
    relationship: { label: '关系', keywords: ['关系', '态度', '信任', '敌意', '同盟', '背叛', '立场'] },
    location: { label: '地点', keywords: ['地点', '位置', '在哪', '去哪里', '入口', '通道', '区域'] },
    faction: { label: '势力', keywords: ['势力', '组织', '阵营', '教团', '公会', '家族', '军团'] },
    event: { label: '事件', keywords: ['事件', '发生', '事故', '袭击', '会议', '仪式', '节点'] },
    clue: { label: '线索', keywords: ['线索', '情报', '秘密', '真相', '密码', '证据', '弱点'] },
    item: { label: '物品', keywords: ['物品', '道具', '装备', '钥匙', '信物', '资源'] },
    ability: { label: '能力', keywords: ['能力', '技能', '法术', '资格', '天赋', '解锁'] },
    status: { label: '状态', keywords: ['状态', '受伤', '诅咒', '封印', '追捕', '暴露', '增益', '减益'] },
    rule: { label: '规则', keywords: ['规则', '条件', '限制', '禁令', '要求', '前提', '通行'] },
    world: { label: '世界', keywords: ['世界', '局势', '战争', '环境', '大事', '公共状态'] }
  }

  const VECTOR_MEMORY_ROUTE_PRIORITY = {
    task: 120,
    clue: 115,
    relationship: 110,
    character: 105,
    location: 100,
    item: 98,
    faction: 96,
    status: 94,
    ability: 92,
    rule: 90,
    event: 88,
    world: 86,
    other: 10
  }

  function createEmptyVectorRouteEntityBuckets() {
    return {
      characters: [],
      locations: [],
      factions: [],
      items: [],
      abilities: [],
      events: [],
      rules: [],
      timeMarkers: [],
      unknown: []
    }
  }

  function guessVectorRouteEntityBucket(term = '') {
    const text = String(term || '').trim()
    if (!text) return 'unknown'
    if (/(教团|公会|军团|家族|阵营|势力|宗门|学会|协会|门派|组织|府)$/u.test(text)) return 'factions'
    if (/(城|镇|村|塔|宫|殿|山|河|湖|港|岛|林|谷|堡|馆|楼|桥|街|巷|地牢|遗迹|要塞|神殿)$/u.test(text)) return 'locations'
    if (/(钥匙|卷轴|符文|印记|令牌|武器|盔甲|装备|道具|宝石|地图|信物|凭证)$/u.test(text)) return 'items'
    if (/(术|法|技|诀|阵|咒|天赋|能力|资格)$/u.test(text)) return 'abilities'
    if (/(规则|条件|限制|禁令|约束|前提)$/u.test(text)) return 'rules'
    if (/(事件|袭击|会议|仪式|审判|庆典|事故|大战|政变)$/u.test(text)) return 'events'
    if (/(日|天|月|年|时|阶段|期限)$/u.test(text)) return 'timeMarkers'
    return 'unknown'
  }

  function computeVectorTimeMarkerScore(memory, queryPackage) {
    const memoryTimeTerms = normalizeStringArray(memory?.timeMarkers, { limit: 8 }).map(term => String(term).toLowerCase())
    const queryTimeTerms = normalizeStringArray(queryPackage?.timeTerms, { limit: 8 }).map(term => String(term).toLowerCase())
    if (memoryTimeTerms.length === 0 || queryTimeTerms.length === 0) {
      return { score: 0, matchedTimeTerms: [] }
    }

    const matchedTimeTerms = queryTimeTerms.filter(term =>
      memoryTimeTerms.some(memTerm => memTerm.includes(term) || term.includes(memTerm))
    )

    return {
      score: matchedTimeTerms.length === 0
        ? 0
        : Math.min(1, matchedTimeTerms.length / Math.max(1, Math.min(memoryTimeTerms.length, queryTimeTerms.length))),
      matchedTimeTerms: Array.from(new Set(matchedTimeTerms)).slice(0, 4)
    }
  }

  function buildVectorQueryRoute(queryPackage) {
    const combinedText = [
      queryPackage.inputText,
      queryPackage.contextText,
      queryPackage.recentSummary,
      queryPackage.lastAssistantText
    ].filter(Boolean).join('\n').toLowerCase()

    const scores = Object.fromEntries(
      Object.keys(VECTOR_MEMORY_ROUTE_DEFINITIONS).map(type => [type, 0])
    )

    Object.entries(VECTOR_MEMORY_ROUTE_DEFINITIONS).forEach(([type, definition]) => {
      definition.keywords.forEach((keyword) => {
        const lower = keyword.toLowerCase()
        if (combinedText.includes(lower)) {
          scores[type] += lower.length >= 3 ? 1.2 : 0.8
        }
      })
    })

    const entityBuckets = createEmptyVectorRouteEntityBuckets()
    normalizeStringArray(queryPackage.entityTerms, { limit: 12 }).forEach((term) => {
      const bucket = guessVectorRouteEntityBucket(term)
      entityBuckets[bucket].push(term)
    })
    normalizeStringArray(queryPackage.locationTerms, { limit: 8 }).forEach((term) => {
      entityBuckets.locations.push(term)
    })

    entityBuckets.characters = Array.from(new Set(entityBuckets.characters))
    entityBuckets.locations = Array.from(new Set(entityBuckets.locations))
    entityBuckets.factions = Array.from(new Set(entityBuckets.factions))
    entityBuckets.items = Array.from(new Set(entityBuckets.items))
    entityBuckets.abilities = Array.from(new Set(entityBuckets.abilities))
    entityBuckets.events = Array.from(new Set(entityBuckets.events))
    entityBuckets.rules = Array.from(new Set(entityBuckets.rules))
    entityBuckets.timeMarkers = Array.from(new Set(entityBuckets.timeMarkers))
    entityBuckets.unknown = Array.from(new Set(entityBuckets.unknown))

    if (entityBuckets.characters.length > 0 || entityBuckets.unknown.length > 0) {
      scores.character += 1
      scores.relationship += 0.8
    }
    if (entityBuckets.locations.length > 0) scores.location += 1.5
    if (entityBuckets.factions.length > 0) scores.faction += 1.5
    if (entityBuckets.items.length > 0) scores.item += 1.5
    if (entityBuckets.abilities.length > 0) scores.ability += 1.5
    if (entityBuckets.events.length > 0) scores.event += 1.2
    if (entityBuckets.rules.length > 0) scores.rule += 1.2
    if (entityBuckets.timeMarkers.length > 0) scores.event += 0.8
    if (normalizeStringArray(queryPackage.threadHints, { limit: 6 }).length > 0) scores.task += 1.1
    if (normalizeStringArray(queryPackage.stateHints, { limit: 6 }).length > 0) scores.status += 1.1

    const intentBoostMap = {
      task_query: ['task', 'clue', 'rule', 'item'],
      relationship_query: ['relationship', 'character'],
      character_query: ['character', 'relationship'],
      location_query: ['location', 'clue', 'event'],
      item_query: ['item', 'rule', 'status'],
      rule_query: ['rule', 'task', 'item'],
      status_query: ['status', 'rule', 'item'],
      event_query: ['event', 'world', 'faction'],
      time_query: ['event', 'task', 'rule']
    }
    ;(intentBoostMap[queryPackage.queryIntent] || []).forEach((type, index) => {
      scores[type] = Number(scores[type] || 0) + Math.max(0.6, 1.8 - index * 0.35)
    })

    const sortedScores = Object.entries(scores)
      .filter(([, score]) => score > 0)
      .sort((left, right) => {
        if (right[1] !== left[1]) return right[1] - left[1]
        return Number(VECTOR_MEMORY_ROUTE_PRIORITY[right[0]] || 0) - Number(VECTOR_MEMORY_ROUTE_PRIORITY[left[0]] || 0)
      })

    const topScore = Number(sortedScores[0]?.[1] || 0)
    const targetPrimaryTypes = sortedScores
      .filter(([type, score], index) => {
        if (index === 0) return true
        if (score >= 1.2) return true
        if (topScore > 0 && (topScore - score) <= 0.5 && Number(VECTOR_MEMORY_ROUTE_PRIORITY[type] || 0) >= 100) {
          return true
        }
        return false
      })
      .slice(0, 3)
      .map(([type]) => type)

    const routeScores = Object.fromEntries(
      sortedScores.slice(0, 6).map(([type, score]) => [type, Number(score.toFixed(2))])
    )

    return {
      targetPrimaryTypes,
      routeScores,
      entityBuckets,
      routeFallback: targetPrimaryTypes.length === 0
    }
  }

  function hasVectorRouteEntityMatch(source = [], target = []) {
    if (!Array.isArray(source) || !Array.isArray(target) || source.length === 0 || target.length === 0) return false
    const sourceSet = new Set(source.map(item => String(item || '').toLowerCase()).filter(Boolean))
    return target.some(item => sourceSet.has(String(item || '').toLowerCase()))
  }

  function isMemoryMatchedByRoute(memory, routePlan) {
    if (!routePlan || routePlan.routeFallback) return true

    const keywordStrongHit = memory?.keywordStrongHit === true ||
      (Array.isArray(memory?.matchChannels) && memory.matchChannels.includes('keyword_threshold'))
    if (keywordStrongHit) return true

    const primaryType = normalizeVectorFactType(memory?.primaryType || memory?.type)
    const secondaryTypes = normalizeVectorTypeList(memory?.secondaryTypes || [], {
      exclude: [primaryType],
      limit: 8
    })

    if (routePlan.targetPrimaryTypes.includes(primaryType)) return true
    if (secondaryTypes.some(type => routePlan.targetPrimaryTypes.includes(type))) return true

    const buckets = routePlan.entityBuckets || {}
    if (hasVectorRouteEntityMatch(memory?.characters, [...(buckets.characters || []), ...(buckets.unknown || [])])) return true
    if (hasVectorRouteEntityMatch(memory?.locations, buckets.locations)) return true
    if (hasVectorRouteEntityMatch(memory?.factions, buckets.factions)) return true
    if (hasVectorRouteEntityMatch(memory?.items, buckets.items)) return true
    if (hasVectorRouteEntityMatch(memory?.abilities, buckets.abilities)) return true
    if (hasVectorRouteEntityMatch(memory?.events, buckets.events)) return true
    if (hasVectorRouteEntityMatch(memory?.rules, buckets.rules)) return true

    return false
  }

  function isMemoryCoveredByRecentContext(memory, queryPackage) {
    const recentContextText = normalizeVectorSearchText(
      [
        queryPackage.hotContextText,
        queryPackage.lastAssistantText,
        queryPackage.recentSummary
      ].filter(Boolean).join('\n')
    )
    if (!recentContextText) return false

    const normalizedFact = normalizeVectorSearchText(memory?.fact)
    if (normalizedFact && normalizedFact.length >= 8 && recentContextText.includes(normalizedFact)) {
      return true
    }

    const normalizedSummary = normalizeVectorSearchText(memory?.summary || memory?.excerpt || memory?.title)
    if (normalizedSummary && normalizedSummary.length >= 8 && recentContextText.includes(normalizedSummary)) {
      return true
    }

    const terms = getVectorMemorySearchTerms(memory).filter(term => String(term || '').trim().length >= 2)
    if (terms.length === 0) return false

    const matchedTerms = terms.filter(term => recentContextText.includes(normalizeVectorSearchText(term)))
    return matchedTerms.length >= Math.min(2, terms.length) && normalizeVectorFactImportance(memory?.importance, 3) < 4
  }

  function appendVectorFilterReason(filterReasonStats, reasonKey) {
    const key = String(reasonKey || 'unknown')
    filterReasonStats[key] = Number(filterReasonStats[key] || 0) + 1
  }

  function buildVectorSelectionReasons(memory) {
    const reasons = []
    const matchChannels = Array.isArray(memory?.matchChannels) ? memory.matchChannels : []
    if (matchChannels.includes('input_vector')) reasons.push('命中当前输入')
    if (matchChannels.includes('context_vector')) reasons.push('命中最近剧情')
    if (matchChannels.includes('entity_keyword') && Array.isArray(memory?.matchedTerms) && memory.matchedTerms.length > 0) {
      reasons.push(`命中实体:${memory.matchedTerms.slice(0, 3).join('、')}`)
    }
    if (matchChannels.includes('keyword_threshold') && Array.isArray(memory?.matchedKeywords) && memory.matchedKeywords.length > 0) {
      reasons.push(`关键词强命中:${memory.matchedKeywords.slice(0, 4).join('、')}`)
    }
    const importance = normalizeVectorFactImportance(memory?.importance, 3)
    if (importance >= 4) reasons.push(`重要度${importance}`)
    return reasons
  }

  function applyVectorTypeLimit(candidates, topK) {
    const finalMemories = []
    const typeCounts = new Map()
    let skippedByTypeLimit = 0
    const maxPerType = normalizePositiveInt(config.value.vectorRetrieveMaxPerType, 1)

    for (const item of candidates || []) {
      const type = String(item?.primaryType || item?.type || 'other')
      const currentCount = typeCounts.get(type) || 0
      const keywordStrongHit = item?.keywordStrongHit === true ||
        (Array.isArray(item?.matchChannels) && item.matchChannels.includes('keyword_threshold'))
      if (!keywordStrongHit && currentCount >= maxPerType) {
        skippedByTypeLimit += 1
        continue
      }
      finalMemories.push({
        ...item,
        selectionReasons: buildVectorSelectionReasons(item)
      })
      typeCounts.set(type, currentCount + 1)
      if (finalMemories.length >= topK) break
    }

    return {
      finalMemories,
      skippedByTypeLimit,
      selectedTypeCounts: Object.fromEntries(typeCounts.entries())
    }
  }

  const VECTOR_MEMORY_ROUTE_BUDGET = {
    task: 6,
    clue: 6,
    relationship: 4,
    character: 4,
    location: 4,
    item: 4,
    status: 4,
    faction: 3,
    event: 3,
    rule: 3,
    ability: 3,
    world: 2,
    other: 2
  }

  function applyVectorCategoryBudget(candidates, limit = 12) {
    const kept = []
    const keptCounts = new Map()
    let trimmedCount = 0
    const maxLimit = Math.max(1, Math.floor(Number(limit) || 12))

    for (const item of candidates || []) {
      const type = String(item?.primaryType || item?.type || 'other')
      const budget = Number(VECTOR_MEMORY_ROUTE_BUDGET[type] || VECTOR_MEMORY_ROUTE_BUDGET.other || maxLimit)
      const currentCount = keptCounts.get(type) || 0
      const keywordStrongHit = item?.keywordStrongHit === true ||
        (Array.isArray(item?.matchChannels) && item.matchChannels.includes('keyword_threshold'))
      if (!keywordStrongHit && currentCount >= budget) {
        trimmedCount += 1
        continue
      }
      kept.push(item)
      keptCounts.set(type, currentCount + 1)
      if (kept.length >= maxLimit) break
    }

    return {
      candidates: kept,
      trimmedCount,
      keptCounts: Object.fromEntries(keptCounts.entries())
    }
  }

  function normalizeLlmRerankItems(payload) {
    const rawItems = Array.isArray(payload)
      ? payload
      : Array.isArray(payload?.results)
        ? payload.results
        : Array.isArray(payload?.data)
          ? payload.data
          : []

    return rawItems
      .map((item, index) => {
        const itemIndex = Number(
          item?.index ??
          item?.document_index ??
          item?.documentIndex ??
          item?.candidate_index ??
          index
        )
        const score = Number(
          item?.score ??
          item?.relevance_score ??
          item?.relevanceScore ??
          item?.similarity ??
          0
        )

        return {
          index: itemIndex,
          score: Number.isFinite(score) ? score : 0
        }
      })
      .filter(item => Number.isInteger(item.index) && item.index >= 0)
  }

  function buildVectorLlmRerankMessages(query, candidates) {
    const promptTemplate = String(
      config.value.narrativePromptTemplates?.vectorRerank ||
      createDefaultNarrativePromptTemplates().vectorRerank ||
      ''
    )
    const queryText = buildVectorRerankQueryText(query)
    const candidateText = candidates.map((item, index) => {
      const keywords = Array.isArray(item.keywords) && item.keywords.length > 0
        ? item.keywords.join('、')
        : '无'
      const entities = Array.isArray(item.entities) && item.entities.length > 0
        ? item.entities.join('、')
        : '无'
      const matchedTerms = Array.isArray(item.matchedTerms) && item.matchedTerms.length > 0
        ? item.matchedTerms.join('、')
        : '无'
      const roughScore = item.roughScore != null && Number.isFinite(Number(item.roughScore))
        ? Number(item.roughScore).toFixed(4)
        : '0.0000'
      const entityScore = item.entityScore != null && Number.isFinite(Number(item.entityScore))
        ? Number(item.entityScore).toFixed(4)
        : '0.0000'
      return `候选#${index}\n事实: ${item.fact}\n类型: ${item.type || 'other'}\n重要度: ${normalizeVectorFactImportance(item.importance, 3)}\n状态: ${item.state || 'unknown'}\n实体: ${entities}\n关键词: ${keywords}\n命中实体: ${matchedTerms}\n粗排得分: ${roughScore}\n实体召回得分: ${entityScore}`
    }).join('\n\n')

    const playerName = getCurrentMemoryPlayerName()
    const promptContent = promptTemplate
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{query\}\}/g, queryText)
      .replace(/\{\{candidates\}\}/g, candidateText)

    return [{ role: 'user', content: promptContent }]
  }

  function applyRerankScores(candidates, rerankItems, source) {
    if (!Array.isArray(candidates) || candidates.length === 0) return []

    const rerankMap = new Map()
    for (const item of rerankItems || []) {
      const idx = Number(item?.index)
      if (!Number.isInteger(idx) || idx < 0 || idx >= candidates.length) continue
      const score = Number(item?.score)
      rerankMap.set(idx, Number.isFinite(score) ? score : 0)
    }

    return candidates
      .map((item, index) => {
        const hasRerankScore = rerankMap.has(index)
        const rerankScore = hasRerankScore ? rerankMap.get(index) : null
        const finalScore = hasRerankScore ? rerankScore : item.roughScore
        return {
          ...item,
          score: finalScore,
          finalScore,
          rerankScore,
          rerankMatched: hasRerankScore,
          rerankSource: source
        }
      })
      .sort((a, b) => {
        const aMatched = a.rerankMatched ? 1 : 0
        const bMatched = b.rerankMatched ? 1 : 0
        if (aMatched !== bMatched) return bMatched - aMatched
        return (Number(b.finalScore) - Number(a.finalScore))
          || (Number(b.roughScore) - Number(a.roughScore))
          || (Number(b.timestamp) - Number(a.timestamp))
      })
  }

  async function rerankMemoriesWithLlm(queryInput, candidates) {
    const llmMessages = buildVectorLlmRerankMessages(queryInput, candidates)
    const llmApiConfig = buildVectorChatApiConfig(config.value.vectorRerankLlmApiPresetId || config.value.apiPresetId || null)
    const response = await callAI(llmApiConfig, llmMessages, null, null)
    const rawContent = response?.content || String(response || '')
    const parsed = parseJSON(rawContent)
    return {
      items: normalizeLlmRerankItems(parsed),
      rawContent,
      stats: response?.stats || null
    }
  }

  function isSummarizableMessage(msg) {
    if (!msg || typeof msg !== 'object') return false
    if (!msg.content || msg.content === '...' || msg.content === '...retrieving...' || msg.isInitial) return false
    if (msg.role === 'system' || msg.type === 'system') return false
    if (msg.role === 'assistant') return true
    if (msg.type === 'narration' || msg.type === 'dialogue') return true
    return false
  }

  function getMessageStableId(msg, index) {
    if (msg?.id !== undefined && msg?.id !== null && String(msg.id).trim()) {
      return String(msg.id).trim()
    }
    return `idx_${index}`
  }

  function buildLargeSummaryBatchId(memberMessageIds = []) {
    const first = String(memberMessageIds[0] || 'start').replace(/[^a-zA-Z0-9_-]/g, '_')
    const last = String(memberMessageIds[memberMessageIds.length - 1] || 'end').replace(/[^a-zA-Z0-9_-]/g, '_')
    return `memory_batch_${first}_${last}`
  }

  function getSummarizableEntries(messages) {
    if (!Array.isArray(messages)) return []

    const entries = []
    for (let index = 0; index < messages.length; index++) {
      const msg = messages[index]
      if (!isSummarizableMessage(msg)) continue
      entries.push({ index, floor: index + 1, msg })
    }

    const total = entries.length
    return entries.map((entry, order) => ({
      ...entry,
      order,
      depth: total - 1 - order // 0 = 最新一层
    }))
  }

  function isVectorExtractableMessage(msg) {
    if (!msg || typeof msg !== 'object') return false
    const content = typeof msg.content === 'string' ? msg.content.trim() : ''
    if (!content || content === '...' || content === '...retrieving...') return false
    if (msg.role === 'system' || msg.type === 'system' || msg.isInitial) return false
    return true
  }

  function getVectorExtractableEntries(messages) {
    if (!Array.isArray(messages)) return []
    const entries = []
    for (let index = 0; index < messages.length; index++) {
      const msg = messages[index]
      if (!isVectorExtractableMessage(msg)) continue
      entries.push({ index, msg })
    }
    return entries
  }

  function resolveVectorExtractCursor(messages, runtimeState) {
    const extractableEntries = getVectorExtractableEntries(messages)
    let cursor = Math.floor(Number(runtimeState?.lastVectorExtractLayer) || 0)
    if (!Number.isFinite(cursor) || cursor < 0) cursor = 0

    const cursorMode = runtimeState?.vectorExtractCursorMode

    // 兼容旧存档/切档场景：
    // 旧版本 lastVectorExtractLayer 使用“原始消息索引语义”，
    // 这里统一迁移为“已处理的有效剧情层数量语义”。
    if (cursorMode !== 'extractable_count') {
      cursor = extractableEntries.filter(entry => entry.index < cursor).length
      if (runtimeState && typeof runtimeState === 'object') {
        runtimeState.lastVectorExtractLayer = cursor
        runtimeState.vectorExtractCursorMode = 'extractable_count'
      }
    } else if (cursor > extractableEntries.length) {
      cursor = extractableEntries.length
      if (runtimeState && typeof runtimeState === 'object') {
        runtimeState.lastVectorExtractLayer = cursor
      }
    }

    return { extractableEntries, cursor }
  }

  function rollbackVectorMemoryFromMessageIndex(messages, messageIndex) {
    const runtimeState = getRuntimeState({ createIfMissing: true })
    if (!runtimeState) {
      return { success: false, removedCount: 0, rollbackCursor: 0, rollbackIndex: 0 }
    }

    const rollbackIndex = Math.max(0, Math.floor(Number(messageIndex) || 0))
    const extractableEntries = getVectorExtractableEntries(messages)
    const rollbackCursor = extractableEntries.filter(entry => entry.index < rollbackIndex).length

    let removedCount = 0
    if (Array.isArray(runtimeState.vectorMemory) && runtimeState.vectorMemory.length > 0) {
      const nextVectorMemory = runtimeState.vectorMemory.filter(mem => {
        if (!mem || typeof mem !== 'object') return true
        if (Number.isFinite(mem.sourceEndIndex)) {
          return mem.sourceEndIndex < rollbackIndex
        }
        if (Number.isFinite(mem.layer)) {
          return mem.layer < rollbackIndex
        }
        return false
      })
      removedCount = runtimeState.vectorMemory.length - nextVectorMemory.length
      if (removedCount !== 0) {
        runtimeState.vectorMemory = nextVectorMemory
      }
    }

    runtimeState.lastVectorExtractLayer = rollbackCursor
    runtimeState.vectorExtractCursorMode = 'extractable_count'

    return {
      success: true,
      removedCount,
      rollbackCursor,
      rollbackIndex
    }
  }

  // 获取向量提取状态的详细信息
  function getVectorExtractionStatus(messages) {
    if (!config.value.enabled || !config.value.vectorEnabled) {
      return { shouldRun: false, pending: 0, interval: 0, cursor: 0, total: 0, reason: 'disabled' }
    }

    const runtimeState = getRuntimeState({ createIfMissing: true })
    if (!runtimeState) {
      return { shouldRun: false, pending: 0, interval: 0, cursor: 0, total: 0, reason: 'no_runtime' }
    }

    const interval = normalizePositiveInt(config.value.vectorExtractInterval, defaultConfig.vectorExtractInterval)
    const { extractableEntries, cursor } = resolveVectorExtractCursor(messages, runtimeState)
    const pending = extractableEntries.length - cursor

    // 按"有效剧情层"而不是原始消息总数判断间隔
    const shouldRun = pending >= interval
    return {
      shouldRun,
      pending,
      interval,
      cursor,
      total: extractableEntries.length,
      reason: shouldRun ? 'ready' : 'below_interval'
    }
  }

  // Check if we need to run vector extraction (兼容布尔值接口)
  function shouldRunVectorExtraction(messages) {
    return getVectorExtractionStatus(messages).shouldRun
  }

  async function extractVectorMemoryRange(messages, range = {}, onPromptReady = null) {
    if (!config.value.enabled || !config.value.vectorEnabled) return { success: false, message: '向量系统未启用' }

    const runtimeState = getRuntimeState({ createIfMissing: true })
    if (!runtimeState) return { success: false, message: '无法获取运行时状态' }

    const extractableEntries = getVectorExtractableEntries(messages)
    const totalExtractable = extractableEntries.length
    if (!totalExtractable) {
      return { success: false, message: '暂无可提取的有效剧情层' }
    }

    const startLayer = Math.max(1, Math.floor(Number(range?.startLayer) || 0))
    const endLayer = Math.max(startLayer, Math.floor(Number(range?.endLayer) || 0))

    if (!Number.isFinite(startLayer) || !Number.isFinite(endLayer)) {
      return { success: false, message: '提取范围无效' }
    }

    const selectedEntries = extractableEntries.slice(startLayer - 1, endLayer)
    const sourceStartIndex = selectedEntries[0]?.index ?? -1
    const sourceEndIndex = selectedEntries[selectedEntries.length - 1]?.index ?? -1

    if (sourceStartIndex < 0 || sourceEndIndex < sourceStartIndex) {
      return { success: false, message: '所选范围内暂无可提取剧情层' }
    }

    if (Array.isArray(runtimeState.vectorMemory) && runtimeState.vectorMemory.length > 0) {
      const before = runtimeState.vectorMemory.length
      runtimeState.vectorMemory = runtimeState.vectorMemory.filter(mem => {
        if (!mem || typeof mem !== 'object') return true
        if (Number.isFinite(mem.sourceStartIndex) && Number.isFinite(mem.sourceEndIndex)) {
          return mem.sourceEndIndex < sourceStartIndex || mem.sourceStartIndex > sourceEndIndex
        }
        if (Number.isFinite(mem.layer)) {
          return mem.layer < sourceStartIndex || mem.layer > sourceEndIndex
        }
        return true
      })
      const removed = before - runtimeState.vectorMemory.length
      if (removed > 0) {
        console.log(`[向量提取] 手动范围提取：已清理 ${removed} 条旧区间记忆 [${sourceStartIndex}-${sourceEndIndex}]`)
      }
    }

    const promptReadySelectedEntries = buildPromptReadySelectedEntries(selectedEntries)
    let contentToExtract = ''
    for (let i = 0; i < promptReadySelectedEntries.length; i++) {
      const entry = promptReadySelectedEntries[i]
      const msg = entry.msg
      const originalMsg = selectedEntries[i]?.msg
      const extractLayerNumber = startLayer + i
      const layerTime = originalMsg?.gameTime || ''
      const timeTag = layerTime ? `[时间: ${layerTime}]` : '[时间: 未记录]'
      const roleLabel = msg.role === 'user' ? '玩家' : (msg.role === 'assistant' ? '剧情' : '系统')
      contentToExtract += `[第${extractLayerNumber}层]${timeTag}[${roleLabel}]: ${msg.content}\n`
    }

    if (!contentToExtract.trim()) {
      return { success: true, count: 0, message: '无有效内容需提取' }
    }

    let promptTemplate = String(
      config.value.narrativePromptTemplates?.vectorExtract ||
      createDefaultNarrativePromptTemplates().vectorExtract ||
      ''
    )

    let finalSysContent = replacePromptVariables(promptTemplate, contentToExtract)
    let finalUserContent = contentToExtract

    if (promptTemplate.includes('{{剧情原文}}')) {
      finalUserContent = '请开始提炼任务。'
    }

    const finalPrompt = [
      { role: 'system', content: finalSysContent },
      { role: 'user', content: finalUserContent }
    ]

    if (onPromptReady) {
      try {
        onPromptReady(finalPrompt)
      } catch (error) {
        console.warn('[向量提取] onPromptReady 回调执行失败:', error)
      }
    }

    try {
      const chatApiConfig = buildVectorChatApiConfig(config.value.vectorExtractApiPresetId || config.value.apiPresetId || null)
      const embedApiConfig = buildVectorEmbeddingApiConfig()
      const response = await callAI(chatApiConfig, finalPrompt, null, null)
      const rawText = response?.content || ''
      const parsedJson = parseJSON(rawText)

      const facts = resolveVectorFactArrayFromPayload(parsedJson)
      if (facts === null) {
        return {
          success: false,
          count: 0,
          parseFailed: true,
          rawResponse: rawText,
          promptMessages: finalPrompt,
          message: '向量提取 API 返回内容无法解析，请检查模型输出格式'
        }
      }

      const normalizedFacts = facts
        .map(item => normalizeVectorFact(item))
        .filter(Boolean)

      if (normalizedFacts.length === 0) {
        return {
          success: true,
          count: 0,
          rawResponse: rawText,
          promptMessages: finalPrompt,
          message: `第 ${startLayer} 到第 ${endLayer} 层未提取到新的记忆事实`
        }
      }

      const deduplicatedFacts = normalizedFacts.filter(item => {
        const existingMemories = runtimeState.vectorMemory || []
        for (const existingRaw of existingMemories) {
          const existing = normalizeVectorMemoryItem(existingRaw, 0)
          if (!existing || !existing.fact) continue
          if (existing.fact === item.fact) return false
        }
        return true
      })

      const factTexts = deduplicatedFacts.map(item => item.fact)
      let vectors
      try {
        vectors = await fetchEmbeddingBatch(factTexts, embedApiConfig)
      } catch (batchErr) {
        console.warn('[向量提取] 批量 Embedding 失败，跳过本批次:', batchErr)
        vectors = new Array(factTexts.length).fill(null)
      }

      let extractedCount = 0
      for (let fi = 0; fi < deduplicatedFacts.length; fi++) {
        const item = deduplicatedFacts[fi]
        const vector = vectors[fi]
        if (!vector || !Array.isArray(vector) || vector.length === 0) continue

        const newId = `vec_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}_${fi}`
        runtimeState.vectorMemory.push({
          id: newId,
          fact: item.fact,
          keywords: item.keywords,
          type: item.type,
          primaryType: item.primaryType,
          importance: item.importance,
          timestamp: Date.now(),
          sourceStartIndex,
          sourceEndIndex,
          sourceMessageIds: selectedEntries.map(entry => entry.msg?.id).filter(Boolean),
          sourcePreview: buildNarrativeSourcePreviewReferences(selectedEntries),
          sourceFloorStart: startLayer,
          sourceFloorEnd: endLayer,
          state: item.state,
          vector,
          layer: sourceEndIndex
        })
        extractedCount += 1
      }

      runtimeState.vectorMemory = [...(runtimeState.vectorMemory || [])]
      runtimeState.lastVectorExtractLayer = Math.max(
        Math.floor(Number(runtimeState.lastVectorExtractLayer) || 0),
        endLayer
      )
      runtimeState.vectorExtractCursorMode = 'extractable_count'
      store.saveGame()
      notifyMemoryRuntimeChanged()

      return {
        success: true,
        count: extractedCount,
        rawResponse: rawText,
        promptMessages: finalPrompt,
        message: extractedCount > 0
          ? `已按范围提取第 ${startLayer} 到第 ${endLayer} 层，共 ${extractedCount} 条记忆事实`
          : `第 ${startLayer} 到第 ${endLayer} 层未提取到新的记忆事实`
      }
    } catch (e) {
      console.error('[向量提取] 范围提取失败:', e)
      return { success: false, error: e, message: '范围提取执行出错: ' + e.message, promptMessages: finalPrompt }
    }
  }

  // Run Vector Extraction
  async function extractVectorMemory(messages, force = false, onPromptReady = null) {
    if (!config.value.enabled || !config.value.vectorEnabled) return { success: false, message: '向量系统未启用' }

    const runtimeState = getRuntimeState({ createIfMissing: true })
    if (!runtimeState) return { success: false, message: '无法获取运行时状态' }

    const interval = normalizePositiveInt(config.value.vectorExtractInterval, defaultConfig.vectorExtractInterval)
    const { extractableEntries, cursor: normalizedCursor } = resolveVectorExtractCursor(messages, runtimeState)
    const totalExtractable = extractableEntries.length
    let startEntryOffset = normalizedCursor

    if (!force && (totalExtractable - startEntryOffset) < interval) {
      return { success: false, message: '未达到提取阈值' }
    }

    const MAX_BATCH = 10

    // 强制提取时，如果没有新层，则强制回溯最近 interval 条有效剧情层来重新提取
    if (force && startEntryOffset >= totalExtractable) {
      startEntryOffset = Math.max(0, totalExtractable - interval)
    }

    const selectedEntries = extractableEntries.slice(startEntryOffset, startEntryOffset + MAX_BATCH)
    const sourceStartIndex = selectedEntries[0]?.index ?? -1
    const sourceEndIndex = selectedEntries[selectedEntries.length - 1]?.index ?? -1

    // Bug 2 修复：强制重发时，先清理提取窗口内的旧向量记忆
    if (force && sourceStartIndex >= 0 && sourceEndIndex >= sourceStartIndex && Array.isArray(runtimeState.vectorMemory) && runtimeState.vectorMemory.length > 0) {
      const before = runtimeState.vectorMemory.length
      runtimeState.vectorMemory = runtimeState.vectorMemory.filter(mem => {
        if (!mem || typeof mem !== 'object') return true
        if (Number.isFinite(mem.sourceStartIndex) && Number.isFinite(mem.sourceEndIndex)) {
          return mem.sourceEndIndex < sourceStartIndex || mem.sourceStartIndex > sourceEndIndex
        }
        if (Number.isFinite(mem.layer)) {
          return mem.layer < sourceStartIndex || mem.layer > sourceEndIndex
        }
        return true
      })
      const removed = before - runtimeState.vectorMemory.length
      if (removed > 0) {
        console.log(`[向量提取] 强制重发：已清理 ${removed} 条旧区间记忆 [${sourceStartIndex}-${sourceEndIndex}]`)
      }
    }

    if (sourceStartIndex < 0 || sourceEndIndex < sourceStartIndex) {
      runtimeState.lastVectorExtractLayer = Math.min(totalExtractable, startEntryOffset)
      store.saveGame()
      notifyMemoryRuntimeChanged()
      return { success: true, count: 0, message: '暂无有效剧情层需要提取' }
    }

    const promptReadySelectedEntries = buildPromptReadySelectedEntries(selectedEntries)
    let contentToExtract = ''
    for (let i = 0; i < promptReadySelectedEntries.length; i++) {
      const entry = promptReadySelectedEntries[i]
      const msg = entry.msg
      const originalMsg = selectedEntries[i]?.msg
      const extractLayerNumber = startEntryOffset + i + 1
      const layerTime = originalMsg?.gameTime || ''
      const timeTag = layerTime ? `[时间: ${layerTime}]` : '[时间: 未记录]'
      const roleLabel = msg.role === 'user' ? '玩家' : (msg.role === 'assistant' ? '剧情' : '系统')
      contentToExtract += `[第${extractLayerNumber}层]${timeTag}[${roleLabel}]: ${msg.content}\n`
    }

    if (!contentToExtract.trim()) {
      runtimeState.lastVectorExtractLayer = Math.min(totalExtractable, startEntryOffset + selectedEntries.length)
      store.saveGame()
      notifyMemoryRuntimeChanged()
      return { success: true, count: 0, message: '无有效内容需提取' }
    }

    let promptTemplate = String(
      config.value.narrativePromptTemplates?.vectorExtract ||
      createDefaultNarrativePromptTemplates().vectorExtract ||
      ''
    )

    let finalSysContent = replacePromptVariables(promptTemplate, contentToExtract)
    let finalUserContent = contentToExtract
    
    if (promptTemplate.includes('{{剧情原文}}')) {
      finalUserContent = '请开始提炼任务。'
    }

    const finalPrompt = [
      { role: 'system', content: finalSysContent },
      { role: 'user', content: finalUserContent }
    ]

    if (onPromptReady) {
      onPromptReady(finalPrompt)
    }

    let extractedCount = 0
    try {
      // 1. 构建聊天模型配置 (用于提取事实)
      const chatApiConfig = buildVectorChatApiConfig(config.value.vectorExtractApiPresetId || config.value.apiPresetId || null)

      // 2. 构建 Embedding 模型配置 (用于获取向量)
      const embedApiConfig = buildVectorEmbeddingApiConfig()

      const response = await callAI(chatApiConfig, finalPrompt, null, null)
      const rawContent = response?.content || String(response || '')
      const stats = response?.stats

      // 标记是否成功完成了 API 调用并获得了可解析的响应
      let apiCallSucceeded = false

      if (response && response.content) {
        // 解析 JSON
        const parsedJson = parseJSON(response.content)

        if (parsedJson) {
          const facts = resolveVectorFactArrayFromPayload(parsedJson)
          if (facts === null) {
            console.warn('[向量提取] AI 返回内容无法解析为有效 JSON，不推进游标以便下次重试。原始响应前200字符:', String(response.content).substring(0, 200))
          } else {
            apiCallSucceeded = true
            console.log('[向量提取] 成功解析事实:', facts)

            const normalizedFacts = facts
              .map(item => normalizeVectorFact(item))
              .filter(Boolean)

            if (normalizedFacts.length === 0) {
              console.log('[向量提取] 未发现有效事实条目')
            } else {
              // 优化 5：事实去重——与已有记忆做关键词+文本相似度比对
              const deduplicatedFacts = normalizedFacts.filter(item => {
                const existingMemories = runtimeState.vectorMemory || []
                for (const existingRaw of existingMemories) {
                  const existing = normalizeVectorMemoryItem(existingRaw)
                  if (!existing) continue
                  if (existing.fact === item.fact) return false

                  const existingTerms = new Set(
                    [...(existing.keywords || []), ...(existing.entities || [])]
                      .map(term => String(term).toLowerCase())
                      .filter(Boolean)
                  )
                  const nextTerms = new Set(
                    [...(item.keywords || []), ...(item.entities || [])]
                      .map(term => String(term).toLowerCase())
                      .filter(Boolean)
                  )
                  const overlap = [...nextTerms].filter(term => existingTerms.has(term)).length
                  const overlapRatio = overlap / Math.max(1, Math.min(existingTerms.size || 1, nextTerms.size || 1))
                  if (overlapRatio >= 0.6) {
                    const existLower = String(existing.fact).toLowerCase()
                    const newLower = String(item.fact).toLowerCase()
                    if (existLower.includes(newLower) || newLower.includes(existLower)) {
                      return false
                    }
                  }
                }
                return true
              })

              if (deduplicatedFacts.length < normalizedFacts.length) {
                console.log(`[向量提取] 去重：${normalizedFacts.length} → ${deduplicatedFacts.length} 条（过滤 ${normalizedFacts.length - deduplicatedFacts.length} 条重复）`)
              }

              if (deduplicatedFacts.length > 0) {
                // 优化 2：批量获取 Embedding 向量
                const factTexts = deduplicatedFacts.map(item => item.fact)
                let vectors
                try {
                  vectors = await fetchEmbeddingBatch(factTexts, embedApiConfig)
                } catch (batchErr) {
                  console.warn('[向量提取] 批量 Embedding 失败，跳过本批次:', batchErr)
                  vectors = new Array(factTexts.length).fill(null)
                }

                const now = Date.now()
                const batchId = `batch_${sourceStartIndex}_${sourceEndIndex}_${now}`

                for (let fi = 0; fi < deduplicatedFacts.length; fi++) {
                  const item = deduplicatedFacts[fi]
                  const vector = vectors[fi]

                  if (!vector || !Array.isArray(vector) || vector.length === 0) {
                    console.warn('[向量提取] Embedding 获取结果为空或格式不正确，跳过该条目:', item.fact)
                    continue
                  }

                  const newId = (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : `vec_${now}_${Math.random().toString(36).substring(2, 9)}`

                  runtimeState.vectorMemory.push({
                    id: newId,
                    keywords: item.keywords,
                    entities: item.entities,
                    fact: item.fact,
                    type: item.type,
                    primaryType: item.primaryType,
                    secondaryTypes: item.secondaryTypes,
                    characters: item.characters,
                    locations: item.locations,
                    factions: item.factions,
                    items: item.items,
                    abilities: item.abilities,
                    events: item.events,
                    rules: item.rules,
                    timeMarkers: item.timeMarkers,
                    importance: item.importance,
                    timeScope: item.timeScope,
                    state: item.state,
                    vector: vector,
                    layer: sourceEndIndex,
                    sourceStartIndex,
                    sourceEndIndex,
                    sourceBatchId: batchId,
                    timestamp: now
                  })
                  extractedCount++
                }

                // 优化 1：循环结束后只触发一次 Vue 响应式更新
                if (extractedCount > 0) {
                  runtimeState.vectorMemory = [...runtimeState.vectorMemory]
                }
              }
            }
          }
        } else {
          // parseJSON 返回 null，JSON 解析彻底失败
          console.warn('[向量提取] AI 返回内容无法解析为有效 JSON，不推进游标以便下次重试。原始响应前200字符:', String(response.content).substring(0, 200))
        }
      } else {
        // API 返回了空响应
        console.warn('[向量提取] API 返回空响应，不推进游标以便下次重试')
      }

      // 只有在成功获得可解析响应时才推进游标；解析失败则保留游标位置以便下次重试
      if (apiCallSucceeded) {
        runtimeState.lastVectorExtractLayer = Math.min(totalExtractable, startEntryOffset + selectedEntries.length)
        runtimeState.vectorExtractCursorMode = 'extractable_count'
        store.saveGame()
        notifyMemoryRuntimeChanged()
        return {
          success: true,
          count: extractedCount,
          message: `提取了 ${extractedCount} 条记忆事实`,
          rawResponse: rawContent,
          stats: stats
        }
      } else {
        // 解析失败：不推进游标，返回失败标记
        store.saveGame()
        notifyMemoryRuntimeChanged()
        return {
          success: false,
          count: 0,
          parseFailed: true,
          message: '向量提取 API 返回内容无法解析，将在下次自动重试',
          rawResponse: rawContent,
          stats: stats
        }
      }

    } catch (e) {
      console.error('[向量提取] 失败:', e)
      return { success: false, error: e, message: '提取执行出错: ' + e.message }
    }
  }

  function buildVectorRetrievalKeywords(queryPackage = {}, extraTerms = []) {
    return normalizeStringArray([
      ...(Array.isArray(extraTerms) ? extraTerms : []),
      queryPackage?.inputText || '',
      ...(Array.isArray(queryPackage?.entityTerms) ? queryPackage.entityTerms : []),
      ...(Array.isArray(queryPackage?.timeTerms) ? queryPackage.timeTerms : []),
      ...(Array.isArray(queryPackage?.locationTerms) ? queryPackage.locationTerms : []),
      ...(Array.isArray(queryPackage?.threadHints) ? queryPackage.threadHints : []),
      ...(Array.isArray(queryPackage?.stateHints) ? queryPackage.stateHints : [])
    ], { limit: Infinity })
  }

  function computeVectorKeywordCoverageInfo(memory, retrievalKeywords = []) {
    const safeRetrievalKeywords = normalizeStringArray(retrievalKeywords, { limit: Infinity })
    const memoryKeywords = normalizeStringArray(memory?.keywords, { limit: Infinity })
    if (safeRetrievalKeywords.length === 0 || memoryKeywords.length === 0) {
      return {
        retrievalKeywords: safeRetrievalKeywords,
        memoryKeywords,
        matchedKeywords: [],
        coverage: 0,
        strongHit: false
      }
    }

    const normalizedMemoryKeywords = memoryKeywords.map(term => normalizeNarrativeSearchText(term)).filter(Boolean)
    const matchedKeywords = safeRetrievalKeywords.filter((term) => {
      const normalizedTerm = normalizeNarrativeSearchText(term)
      return normalizedTerm && normalizedMemoryKeywords.includes(normalizedTerm)
    })

    const coverage = safeRetrievalKeywords.length > 0
      ? matchedKeywords.length / safeRetrievalKeywords.length
      : 0

    return {
      retrievalKeywords: safeRetrievalKeywords,
      memoryKeywords,
      matchedKeywords,
      coverage,
      strongHit: coverage > 0.8
    }
  }

  /**
   * 本地关键词补召回：在检索规划最终正文生成后，扫描候选记忆中尚未被选中的条目，
   * 如果其 keywords 与规划器返回的 retrievalKeywords 交集数量达到阈值，
   * 则将该记忆的标题和摘要追加到正文末尾的【补充记忆】段。
   */
  function buildKeywordRecallSupplementBlock({
    candidates = [],
    selectedIds = [],
    selectedTitles = [],
    selectedItems = [],
    plannerPayload = {},
    retrievalKeywords = [],
    existingContextMemory = ''
  } = {}) {
    const rawThreshold = Number(config.value.retrieval?.keywordRecallThreshold)
    if (Number.isFinite(rawThreshold) && rawThreshold <= 0) {
      return { count: 0, titles: [], block: '', entries: [] }
    }
    
    // 百分比，默认 50；0 表示关闭，1~100 均允许用户显式保存。
    let thresholdPercent = 50
    if (Number.isFinite(rawThreshold) && rawThreshold > 0 && rawThreshold <= 100) {
      thresholdPercent = Math.floor(rawThreshold)
    }

    const safeRetrievalKeywords = normalizeStringArray(retrievalKeywords, { limit: Infinity })
    if (safeRetrievalKeywords.length === 0) {
      return { count: 0, titles: [], block: '', entries: [] }
    }

    const normalizedRetrievalKeywords = safeRetrievalKeywords
      .map(term => normalizeNarrativeSearchText(term))
      .filter(Boolean)

    const plannerSelectedItems = Array.isArray(plannerPayload?.items) ? plannerPayload.items : []
    const plannerSummaryIds = Array.isArray(plannerPayload?.summaryIds) ? plannerPayload.summaryIds : []
    const plannerSupportingTitles = Array.isArray(plannerPayload?.supportingTitles) ? plannerPayload.supportingTitles : []
    const safeSelectedItems = (Array.isArray(selectedItems) ? selectedItems : [])
      .filter(item => item && typeof item === 'object')

    const selectedIdSet = new Set(
      [
        ...(Array.isArray(selectedIds) ? selectedIds : []),
        ...plannerSummaryIds,
        ...plannerSelectedItems.map(item => item?.id),
        ...safeSelectedItems.map(item => item?.id)
      ]
        .map(id => normalizeNarrativeSearchText(String(id || '')))
        .filter(Boolean)
    )
    const selectedTitleSet = new Set(
      [
        ...(Array.isArray(selectedTitles) ? selectedTitles : []),
        ...plannerSupportingTitles,
        ...plannerSelectedItems.map(item => item?.title),
        ...safeSelectedItems.map(item => item?.title)
      ]
        .map(title => normalizeNarrativeSearchText(String(title || '')))
        .filter(Boolean)
    )

    const normalizedExistingContext = normalizeNarrativeSearchText(String(existingContextMemory || ''))
    const safeCandidates = []
    const supplementItems = []
    const supplementTitleSet = new Set()
    const supplementContentSet = new Set()
    const candidateSeenSet = new Set()

    ;(Array.isArray(candidates) ? candidates : []).forEach((candidate) => {
      if (!candidate || typeof candidate !== 'object' || Array.isArray(candidate)) return
      const candidateKey = [
        normalizeNarrativeSearchText(candidate?.id || ''),
        normalizeNarrativeSearchText(candidate?.title || ''),
        normalizeNarrativeSearchText(resolveNarrativePlannerContent(candidate, 'summary') || candidate?.content || candidate?.summary || candidate?.excerpt || candidate?.fact || '')
      ].filter(Boolean).join('::')
      if (candidateKey && candidateSeenSet.has(candidateKey)) return
      if (candidateKey) candidateSeenSet.add(candidateKey)
      safeCandidates.push(candidate)
    })

    const keywordTermsMatch = (left = '', right = '') => {
      const leftText = normalizeNarrativeSearchText(left)
      const rightText = normalizeNarrativeSearchText(right)
      if (!leftText || !rightText) return false
      if (leftText === rightText) return true
      const minLength = Math.min(leftText.length, rightText.length)
      return minLength >= 2 && (leftText.includes(rightText) || rightText.includes(leftText))
    }

    safeCandidates.forEach((candidate) => {
      if (!candidate || typeof candidate !== 'object') return

      // 判断是否已被检索选中
      const rawCandidateTitle = String(candidate?.title || '').trim()
      const candidateId = normalizeNarrativeSearchText(String(candidate?.id || ''))
      const candidateTitle = normalizeNarrativeSearchText(rawCandidateTitle)
      if (candidateId && selectedIdSet.has(candidateId)) return
      if (candidateTitle && selectedTitleSet.has(candidateTitle)) return
      if (safeSelectedItems.some(item => isNarrativeRetrieveCandidateDuplicate(item, candidate))) return
      // 检查标题是否已出现在已构建的 contextMemory 正文中
      if (rawCandidateTitle && normalizedExistingContext.includes(normalizeNarrativeSearchText(rawCandidateTitle))) return

      // 关键词交集计算
      const memoryKeywords = normalizeStringArray(candidate?.keywords, { limit: Infinity })
      if (memoryKeywords.length === 0) return

      const normalizedMemoryKeywords = memoryKeywords
        .map(term => normalizeNarrativeSearchText(term))
        .filter(Boolean)
        
      if (normalizedMemoryKeywords.length === 0) return

      let matchCount = 0
      const matchedTerms = []
      const matchedMemoryKeywordSet = new Set()
      for (const rk of normalizedRetrievalKeywords) {
        const matchedMemoryKeyword = normalizedMemoryKeywords.find(mk => keywordTermsMatch(rk, mk))
        if (matchedMemoryKeyword && !matchedMemoryKeywordSet.has(matchedMemoryKeyword)) {
          matchCount += 1
          matchedMemoryKeywordSet.add(matchedMemoryKeyword)
          if (!matchedTerms.includes(rk)) matchedTerms.push(rk)
        }
      }

      const hitPercent = Math.floor((matchCount / normalizedMemoryKeywords.length) * 100)

      if (hitPercent >= thresholdPercent) {
        // 提取摘要时，过滤掉关键词行，只保留纯正文
        const rawSummary = String(candidate?.summary || candidate?.excerpt || candidate?.content || '').trim()
        const cleanSummary = rawSummary
          .split('\n')
          .filter(line => {
            const trimmed = line.trim()
            return !(/^关键词[：:]/.test(trimmed))
              && !(/^命中关键词[：:]/.test(trimmed))
              && !(/^检索关键词[：:]/.test(trimmed))
              && !(/^关键词覆盖率[：:]/.test(trimmed))
          })
          .join('\n')
          .trim()

        const summaryKey = normalizeNarrativeSearchText(cleanSummary)
        if (!rawCandidateTitle && !cleanSummary) return
        if (candidateTitle && supplementTitleSet.has(candidateTitle)) return
        if (summaryKey && supplementContentSet.has(summaryKey)) return

        supplementItems.push({
          title: rawCandidateTitle,
          summary: cleanSummary,
          sourceStartIndex: Number.isFinite(Number(candidate?.sourceStartIndex))
            ? Number(candidate.sourceStartIndex)
            : Infinity,
          sourceEndIndex: Number.isFinite(Number(candidate?.sourceEndIndex))
            ? Number(candidate.sourceEndIndex)
            : Infinity,
          hitPercent,
          matchCount,
          totalKeywordsCount: normalizedMemoryKeywords.length,
          matchedTerms,
          // 携带原始 candidate 引用，便于上游合并到 selectedItems 后统一排序与渲染
          __sourceCandidate: candidate
        })
        if (candidateTitle) supplementTitleSet.add(candidateTitle)
        if (summaryKey) supplementContentSet.add(summaryKey)
      }
    })

    if (supplementItems.length === 0) {
      return { count: 0, titles: [], block: '', entries: [], supplementCandidates: [] }
    }

    // 补召回只决定“是否追加”，最终注入顺序按剧情来源从远到近排列，避免时间线倒置。
    supplementItems.sort((a, b) => {
      if (a.sourceStartIndex !== b.sourceStartIndex) return a.sourceStartIndex - b.sourceStartIndex
      if (a.sourceEndIndex !== b.sourceEndIndex) return a.sourceEndIndex - b.sourceEndIndex
      if (b.hitPercent !== a.hitPercent) return b.hitPercent - a.hitPercent
      return b.matchCount - a.matchCount
    })

    const titles = supplementItems.map(item => item.title).filter(Boolean)
    const sections = supplementItems.map((item) => {
      if (item.title && item.summary) return `【${item.title}】\n${item.summary}`
      return item.title || item.summary
    }).filter(Boolean)

    // 兼容用：保留 block 字段供调试/统计展示，但不再写进最终上下文
    const block = `【补充记忆】\n\n${sections.join('\n\n')}`

    // 转换为可参与 selectedItems 排序与渲染的候选对象
    const supplementCandidates = supplementItems.map((item) => {
      const candidate = item.__sourceCandidate || {}
      return {
        ...candidate,
        title: item.title,
        summary: item.summary,
        content: item.summary || candidate?.content || candidate?.summary || '',
        sourceStartIndex: Number.isFinite(item.sourceStartIndex) && item.sourceStartIndex !== Infinity
          ? item.sourceStartIndex
          : (Number.isFinite(Number(candidate?.sourceStartIndex)) ? Number(candidate.sourceStartIndex) : null),
        sourceEndIndex: Number.isFinite(item.sourceEndIndex) && item.sourceEndIndex !== Infinity
          ? item.sourceEndIndex
          : (Number.isFinite(Number(candidate?.sourceEndIndex)) ? Number(candidate.sourceEndIndex) : null),
        kind: candidate?.kind || candidate?.type || 'supplement',
        plannerReason: '关键词覆盖率达到阈值，作为补充记忆并入',
        plannerPriority: 9,
        resolvedMode: 'summary',
        requestedMode: 'keyword_recall',
        __supplementSource: true,
        __supplementHitPercent: item.hitPercent,
        __supplementMatchCount: item.matchCount,
        __supplementTotalKeywordsCount: item.totalKeywordsCount,
        __supplementMatchedTerms: item.matchedTerms
      }
    })

    return {
      count: supplementItems.length,
      titles,
      block,
      entries: supplementItems.map(item => ({
        title: item.title,
        hitPercent: item.hitPercent,
        matchCount: item.matchCount,
        totalKeywordsCount: item.totalKeywordsCount,
        matchedTerms: item.matchedTerms
      })),
      supplementCandidates
    }
  }

  function extractNarrativeSummaryRecordKeywords(record = {}) {
    const flatKeywords = (arr) => (Array.isArray(arr) ? arr : [])
      .flatMap(item => Array.isArray(item?.keywords) ? item.keywords : [])
    return normalizeStringArray([
      ...(Array.isArray(record?.keywords) ? record.keywords : []),
      // 新三类
      ...flatKeywords(record?.payload?.otherCharacterMemories),
      ...flatKeywords(record?.payload?.playerMemories),
      ...flatKeywords(record?.payload?.itemMemories),
      // 旧三类兼容
      ...flatKeywords(record?.payload?.events),
      ...flatKeywords(record?.payload?.archives),
      ...flatKeywords(record?.payload?.vectorMemories)
    ], { limit: 12 })
  }

  async function retrieveVectorMemoryCore(queryPackage) {
    const inputText = queryPackage.inputText
    const mode = config.value.vectorRetrieveMode === 'retrieve_rerank'
      ? 'retrieve_rerank'
      : 'bi_encoder'
    const topK = normalizePositiveInt(config.value.vectorRetrieveTopK, 3)
    const candidateCount = Math.max(topK, normalizePositiveInt(config.value.vectorRetrieveCandidateCount, 24))
    const threshold = normalizeScoreThreshold(config.value.vectorScoreThreshold, 0.3)
    const minImportance = normalizeVectorFactImportance(config.value.vectorRetrieveMinImportance, 1)
    const duplicateWindow = Math.max(0, Math.floor(Number(config.value.vectorRetrieveDuplicateWindow) || 0))
    const routePlan = buildVectorQueryRoute(queryPackage)
    const retrievalKeywords = buildVectorRetrievalKeywords(queryPackage)

    const emptyMeta = createVectorRetrieveMeta({
      mode,
      candidateCountRequested: mode === 'retrieve_rerank' ? candidateCount : topK,
      threshold,
      queryPackagePreview: {
        inputText: normalizeVectorQueryText(inputText, 140),
        contextText: normalizeVectorQueryText(queryPackage.contextText, 220),
        recentSummary: normalizeVectorQueryText(queryPackage.recentSummary, 220),
        entityTerms: queryPackage.entityTerms.slice(0, 8),
        timeTerms: queryPackage.timeTerms.slice(0, 6),
        retrievalKeywords,
        queryIntent: queryPackage.queryIntent,
        queryIntentConfidence: queryPackage.queryIntentConfidence,
        contextWindow: queryPackage.contextWindow
      },
      routeTargetTypes: routePlan.targetPrimaryTypes,
      routeScores: routePlan.routeScores,
      routeEntityBuckets: routePlan.entityBuckets,
      routeFallback: routePlan.routeFallback
    })

    if (!config.value.enabled || !config.value.vectorEnabled || !inputText) {
      return { memories: [], meta: emptyMeta }
    }

    const runtimeState = getRuntimeState()
    if (!runtimeState || !Array.isArray(runtimeState.vectorMemory) || runtimeState.vectorMemory.length === 0) {
      return { memories: [], meta: emptyMeta }
    }

    const validMemories = runtimeState.vectorMemory
      .map((mem, index) => normalizeVectorMemoryItem(mem, index))
      .filter(mem => mem && typeof mem.fact === 'string' && Array.isArray(mem.vector) && mem.vector.length > 0)

    if (validMemories.length === 0) {
      return { memories: [], meta: { ...emptyMeta, validMemoryCount: 0 } }
    }

    try {
      const embedApiConfig = buildVectorEmbeddingApiConfig()
      const inputVector = await fetchEmbedding(inputText, embedApiConfig)

      let contextVector = null
      const contextQueryEnabled = config.value.vectorRetrieveUseContextQuery !== false && !!queryPackage.contextText
      if (contextQueryEnabled) {
        try {
          contextVector = await fetchEmbedding(queryPackage.contextText, embedApiConfig)
        } catch (e) {
          emptyMeta.errors.push(`context:${e.message}`)
        }
      }

      const roughRanked = validMemories
        .map(mem => {
          const inputVectorScore = cosineSimilarity(inputVector, mem.vector)
          const contextVectorScore = contextVector ? cosineSimilarity(contextVector, mem.vector) : 0
          const keywordInfo = config.value.vectorRetrieveUseEntityQuery !== false
            ? computeVectorKeywordScore(mem, queryPackage)
            : { score: 0, matchedTerms: [] }
          const keywordCoverageInfo = computeVectorKeywordCoverageInfo(mem, retrievalKeywords)
          const timeInfo = computeVectorTimeMarkerScore(mem, queryPackage)

          const inputMatched = inputVectorScore >= threshold
          const contextMatched = Boolean(contextVector) && contextVectorScore >= Math.max(0.2, threshold * 0.85)
          const entityMatched = keywordInfo.score >= 0.5
          const timeMatched = timeInfo.score >= 0.5
          const keywordStrongHit = keywordCoverageInfo.strongHit === true

          const matchChannels = []
          if (inputMatched) matchChannels.push('input_vector')
          if (contextMatched) matchChannels.push('context_vector')
          if (entityMatched) matchChannels.push('entity_keyword')
          if (timeMatched) matchChannels.push('time_marker')
          if (keywordStrongHit) matchChannels.push('keyword_threshold')

          const intentBoostByType = {
            task_query: { task: 0.08, clue: 0.05, rule: 0.04, item: 0.03 },
            relationship_query: { relationship: 0.08, character: 0.05 },
            character_query: { character: 0.08, relationship: 0.04 },
            location_query: { location: 0.08, clue: 0.04, event: 0.03 },
            item_query: { item: 0.08, rule: 0.04, status: 0.03 },
            rule_query: { rule: 0.08, task: 0.04, item: 0.03 },
            status_query: { status: 0.08, rule: 0.04, item: 0.03 },
            event_query: { event: 0.08, world: 0.04, faction: 0.03 },
            time_query: { event: 0.05, task: 0.04, rule: 0.03 }
          }
          const currentType = String(mem?.primaryType || mem?.type || 'other')
          const intentBoost = Number(intentBoostByType[queryPackage.queryIntent]?.[currentType] || 0)

          const vectorScore = Math.max(inputVectorScore, contextVectorScore)
          const roughScore = vectorScore
            + Math.min(0.12, keywordInfo.score * 0.12)
            + Math.min(0.12, timeInfo.score * 0.12)
            + Math.min(0.18, keywordCoverageInfo.coverage * 0.18)
            + intentBoost
            + Math.min(0.04, Math.max(0, normalizeVectorFactImportance(mem.importance, 3) - 3) * 0.02)
            + (keywordStrongHit ? 0.35 : 0)

          return {
            ...mem,
            inputVectorScore,
            contextVectorScore,
            entityScore: keywordInfo.score,
            timeMarkerScore: timeInfo.score,
            matchedTerms: keywordInfo.matchedTerms,
            matchedTimeTerms: timeInfo.matchedTimeTerms,
            retrievalKeywords,
            matchedKeywords: keywordCoverageInfo.matchedKeywords,
            keywordCoverage: keywordCoverageInfo.coverage,
            keywordStrongHit,
            intentBoost,
            matchChannels,
            score: roughScore,
            roughScore,
            finalScore: roughScore,
            rerankScore: null,
            rerankSource: 'bi_encoder'
          }
        })
        .filter(mem => mem.matchChannels.length > 0 && isMemoryMatchedByRoute(mem, routePlan))
        .sort((a, b) =>
          (Number(b.keywordStrongHit === true) - Number(a.keywordStrongHit === true)) ||
          (Number(b.keywordCoverage || 0) - Number(a.keywordCoverage || 0)) ||
          (b.roughScore - a.roughScore) ||
          (b.timestamp - a.timestamp)
        )

      const baseMeta = createVectorRetrieveMeta({
        ...emptyMeta,
        mode,
        candidateCountRequested: mode === 'retrieve_rerank' ? candidateCount : topK,
        threshold,
        validMemoryCount: validMemories.length,
        roughMatchCount: roughRanked.length,
        preFilterCount: roughRanked.length,
        retrievalKeywords,
        channelStats: {
          inputVectorHits: roughRanked.filter(item => item.matchChannels.includes('input_vector')).length,
          contextVectorHits: roughRanked.filter(item => item.matchChannels.includes('context_vector')).length,
          entityKeywordHits: roughRanked.filter(item => item.matchChannels.includes('entity_keyword')).length,
          timeMarkerHits: roughRanked.filter(item => item.matchChannels.includes('time_marker')).length,
          keywordStrongHits: roughRanked.filter(item => item.matchChannels.includes('keyword_threshold')).length
        }
      })

      if (roughRanked.length === 0) {
        return {
          memories: [],
          meta: {
            ...baseMeta,
            fallbackReason: '粗排阶段没有达到最低相关阈值的候选记忆'
          }
        }
      }

      const filterReasonStats = {}
      const filteredCandidates = roughRanked.filter(mem => {
        if (normalizeVectorFactImportance(mem.importance, 3) < minImportance) {
          appendVectorFilterReason(filterReasonStats, 'importance')
          return false
        }
        if (duplicateWindow > 0 && isMemoryCoveredByRecentContext(mem, queryPackage)) {
          appendVectorFilterReason(filterReasonStats, 'recent_context')
          return false
        }
        return true
      })

      const budgetedCandidatesResult = applyVectorCategoryBudget(filteredCandidates, candidateCount, queryPackage)
      const budgetedCandidates = budgetedCandidatesResult.candidates

      const filteredMeta = createVectorRetrieveMeta({
        ...baseMeta,
        filterReasonStats,
        filteredOutCount: roughRanked.length - filteredCandidates.length,
        postFilterCount: filteredCandidates.length,
        routeBudgetTrimmedCount: budgetedCandidatesResult.trimmedCount,
        routeBudgetCounts: budgetedCandidatesResult.keptCounts
      })

      if (filteredCandidates.length === 0) {
        return {
          memories: [],
          meta: {
            ...filteredMeta,
            fallbackReason: '候选事实在重要度或最近剧情重复过滤后全部被剔除'
          }
        }
      }

      if (mode !== 'retrieve_rerank') {
        const limitedResult = applyVectorTypeLimit(budgetedCandidates, topK)
        const finalMemories = limitedResult.finalMemories.map(item => ({
          ...item,
          score: item.roughScore,
          finalScore: item.roughScore,
          rerankScore: null,
          rerankSource: 'bi_encoder'
        }))

        return {
          memories: finalMemories,
          meta: {
            ...filteredMeta,
            retrievalKeywords,
            candidateCountUsed: budgetedCandidates.length,
            finalCount: finalMemories.length,
            rerankSource: 'bi_encoder',
            typeLimitedCount: limitedResult.skippedByTypeLimit,
            selectedTypeCounts: limitedResult.selectedTypeCounts
          }
        }
      }

      const candidates = budgetedCandidates.slice(0, candidateCount)
      const meta = createVectorRetrieveMeta({
        ...filteredMeta,
        rerankAttempted: true,
        candidateCountUsed: candidates.length
      })
      const rerankQueryText = buildVectorRerankQueryText(queryPackage)

      if (canUseDedicatedRerankApi()) {
        try {
          const rerankApiConfig = buildVectorRerankApiConfig()
          const apiRerankItems = await fetchRerank(
            rerankQueryText,
            candidates.map(item => buildVectorRerankDocumentText(item)),
            rerankApiConfig
          )
          const rerankedByApi = applyRerankScores(candidates, apiRerankItems, 'api')

          if (rerankedByApi.some(item => item.rerankMatched)) {
            const limitedResult = applyVectorTypeLimit(rerankedByApi, topK)
            return {
              memories: limitedResult.finalMemories,
              meta: {
                ...meta,
                rerankApplied: true,
                rerankSource: 'api',
                finalCount: limitedResult.finalMemories.length,
                typeLimitedCount: limitedResult.skippedByTypeLimit,
                selectedTypeCounts: limitedResult.selectedTypeCounts
              }
            }
          }

          meta.errors.push('api:独立 Rerank API 未返回可用排序结果')
          meta.fallbackReason = '独立 Rerank API 未返回可用排序结果'
        } catch (e) {
          meta.errors.push(`api:${e.message}`)
          meta.fallbackReason = `独立 Rerank API 失败: ${e.message}`
        }
      } else {
        meta.fallbackReason = '未配置独立 Rerank API'
      }

      if (config.value.vectorRerankUseLlmFallback) {
        try {
          const llmResult = await rerankMemoriesWithLlm(queryPackage, candidates)
          const rerankedByLlm = applyRerankScores(candidates, llmResult.items, 'llm')

          if (rerankedByLlm.some(item => item.rerankMatched)) {
            const limitedResult = applyVectorTypeLimit(rerankedByLlm, topK)
            return {
              memories: limitedResult.finalMemories,
              meta: {
                ...meta,
                rerankApplied: true,
                rerankSource: 'llm',
                finalCount: limitedResult.finalMemories.length,
                typeLimitedCount: limitedResult.skippedByTypeLimit,
                selectedTypeCounts: limitedResult.selectedTypeCounts
              }
            }
          }

          meta.errors.push('llm:LLM 重排未返回可用 JSON 排序结果')
          if (!meta.fallbackReason) {
            meta.fallbackReason = 'LLM 重排未返回可用 JSON 排序结果'
          }
        } catch (e) {
          meta.errors.push(`llm:${e.message}`)
          if (!meta.fallbackReason) {
            meta.fallbackReason = `LLM 重排失败: ${e.message}`
          }
        }
      }

      const limitedResult = applyVectorTypeLimit(
        candidates.map(item => ({
          ...item,
          score: item.roughScore,
          finalScore: item.roughScore,
          rerankScore: null,
          rerankSource: 'rough_fallback'
        })),
        topK
      )

      return {
        memories: limitedResult.finalMemories,
        meta: {
          ...meta,
          rerankApplied: false,
          rerankSource: 'rough_fallback',
          finalCount: limitedResult.finalMemories.length,
          typeLimitedCount: limitedResult.skippedByTypeLimit,
          selectedTypeCounts: limitedResult.selectedTypeCounts,
          fallbackReason: meta.fallbackReason || (config.value.vectorRerankUseLlmFallback ? '重排失败，已自动回退到粗排结果' : '已禁用 LLM 兜底重排，已回退到粗排结果')
        }
      }
    } catch (e) {
      console.error('[向量检索] 失败:', e)
      return {
        memories: [],
        meta: {
          ...emptyMeta,
          errors: [...(Array.isArray(emptyMeta.errors) ? emptyMeta.errors : []), e.message],
          fallbackReason: e.message
        }
      }
    }
  }

  // Retrieve Vector Memory based on input
  async function retrieveVectorMemory(queryInput) {
    const queryPackage = normalizeVectorRetrieveInput(queryInput)
    const semanticRetrieveEnabled =
      config.value.semanticRetrieveEnabled === true ||
      config.value.vectorRetrieveEnhanceEnabled === true

    const providedSemanticAnalysis = queryInput && typeof queryInput === 'object' && !Array.isArray(queryInput)
      ? normalizeEnhancedRewriteResult(queryInput.semanticAnalysis || queryInput.enhanceRewriteResult || {})
      : null
    const hasProvidedSemanticAnalysis = Boolean(
      providedSemanticAnalysis &&
      (
        providedSemanticAnalysis.semanticQuery ||
        (Array.isArray(providedSemanticAnalysis.entityFocus) && providedSemanticAnalysis.entityFocus.length > 0) ||
        (Array.isArray(providedSemanticAnalysis.timeFocus) && providedSemanticAnalysis.timeFocus.length > 0) ||
        (Array.isArray(providedSemanticAnalysis.locationFocus) && providedSemanticAnalysis.locationFocus.length > 0)
      )
    )

    if (semanticRetrieveEnabled !== true) {
      return retrieveVectorMemoryCore(queryPackage)
    }

    try {
      const rewriteResult = hasProvidedSemanticAnalysis
        ? {
            rewrite: providedSemanticAnalysis,
            rawContent: String(queryInput?.semanticAnalysisRaw || queryInput?.enhanceRewriteRaw || ''),
            stats: queryInput?.semanticAnalysisStats || null
          }
        : await rewriteVectorRetrieveQuery(queryPackage)

      const variants = buildEnhancedVectorQueryVariants(queryPackage, rewriteResult.rewrite)

      if (!variants.length) {
        const fallbackResult = await retrieveVectorMemoryCore(queryPackage)
        return {
          ...fallbackResult,
          meta: {
            ...(fallbackResult.meta || {}),
            enhanceRetrieveEnabled: true,
            enhanceRetrieveUsed: false,
            enhanceRetrieveFallback: true,
            enhanceRewriteRaw: rewriteResult.rawContent || '',
            enhanceRewriteResult: rewriteResult.rewrite || null,
            fallbackReason: '语义检索未生成有效查询，已回退普通检索'
          }
        }
      }

      const mergedMap = new Map()
      const variantSummaries = []

      for (const variant of variants) {
        const variantResult = await retrieveVectorMemoryCore(variant)
        const memories = Array.isArray(variantResult?.memories) ? variantResult.memories : []

        variantSummaries.push({
          source: variant.source,
          inputText: normalizeVectorQueryText(variant.inputText, 120),
          count: memories.length
        })

        memories.forEach((memory) => {
          const stableKey = String(memory?.id || memory?.fact || '').trim()
          if (!stableKey) return

          if (!mergedMap.has(stableKey)) {
            mergedMap.set(stableKey, {
              ...memory,
              retrievalSources: [variant.source]
            })
            return
          }

          const existing = mergedMap.get(stableKey)
          const mergedSources = Array.from(new Set([...(existing.retrievalSources || []), variant.source]))
          const nextScore = Number(memory?.finalScore || memory?.roughScore || 0)
          const prevScore = Number(existing?.finalScore || existing?.roughScore || 0)

          if (nextScore > prevScore) {
            mergedMap.set(stableKey, {
              ...existing,
              ...memory,
              retrievalSources: mergedSources
            })
          } else {
            existing.retrievalSources = mergedSources
          }
        })
      }

      const mergedMemories = Array.from(mergedMap.values())
        .sort((a, b) => (Number(b.finalScore || b.roughScore || 0) - Number(a.finalScore || a.roughScore || 0)) || (Number(b.timestamp) - Number(a.timestamp)))

      const finalMemories = mergedMemories.slice(0, Math.max(1, normalizePositiveInt(config.value.vectorRetrieveTopK, 3)))

      return {
        memories: finalMemories,
        meta: {
          ...createVectorRetrieveMeta(),
          mode: config.value.vectorRetrieveMode === 'retrieve_rerank' ? 'retrieve_rerank' : 'bi_encoder',
          candidateCountRequested: variants.length * Math.max(1, normalizePositiveInt(config.value.vectorRetrieveCandidateCount, 12)),
          candidateCountUsed: mergedMemories.length,
          finalCount: finalMemories.length,
          rerankSource: finalMemories.some(item => item?.rerankSource === 'api')
            ? 'api'
            : finalMemories.some(item => item?.rerankSource === 'llm')
              ? 'llm'
              : (finalMemories[0]?.rerankSource || 'bi_encoder'),
          enhanceRetrieveEnabled: true,
          enhanceRetrieveUsed: true,
          enhanceRetrieveFallback: false,
          enhanceRewriteRaw: rewriteResult.rawContent || '',
          enhanceRewriteResult: rewriteResult.rewrite || null,
          enhanceVariants: variantSummaries,
          retrievalKeywords: buildVectorRetrievalKeywords(queryPackage, rewriteResult?.rewrite?.entityFocus || []),
          queryPackagePreview: {
            inputText: normalizeVectorQueryText(queryPackage.inputText, 140),
            contextText: normalizeVectorQueryText(queryPackage.contextText, 220),
            recentSummary: normalizeVectorQueryText(queryPackage.recentSummary, 220),
            entityTerms: queryPackage.entityTerms.slice(0, 8),
            timeTerms: queryPackage.timeTerms.slice(0, 6),
            retrievalKeywords: buildVectorRetrievalKeywords(queryPackage, rewriteResult?.rewrite?.entityFocus || []),
            queryIntent: queryPackage.queryIntent,
            queryIntentConfidence: queryPackage.queryIntentConfidence,
            contextWindow: queryPackage.contextWindow
          }
        }
      }
    } catch (error) {
      console.warn('[语义检索] 失败，已回退普通向量检索:', error)
      const fallbackResult = await retrieveVectorMemoryCore(queryPackage)
      return {
        ...fallbackResult,
        meta: {
          ...(fallbackResult.meta || {}),
          enhanceRetrieveEnabled: true,
          enhanceRetrieveUsed: false,
          enhanceRetrieveFallback: true,
          fallbackReason: `语义检索失败，已回退普通检索: ${error.message}`
        }
      }
    }
  }

  function estimateTextTokens(text = '') {
    const safeText = typeof text === 'string' ? text : String(text ?? '')
    return Math.max(0, Math.ceil(safeText.length / 2))
  }

  function appendNarrativeDebugLog(kind, payload = {}) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!memoryRuntime) return null

    const debugLimit = Math.max(20, Math.floor(Number(config.value.debug?.maxLogs) || 200))
    const logEntry = {
      id: `memory_debug_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      kind,
      createdAt: Date.now(),
      ...payload
    }

    const targetField = kind === 'compile'
      ? 'compileDebugLogs'
      : (kind === 'retrieve' ? 'retrieveDebugLogs' : 'writeDebugLogs')

    const nextLogs = Array.isArray(memoryRuntime[targetField]) ? memoryRuntime[targetField].slice(-debugLimit + 1) : []
    nextLogs.push(logEntry)
    memoryRuntime[targetField] = nextLogs
    return logEntry
  }

  function createNarrativeSummarySaveRecord(record = {}) {
    const sourceStartIndex = Number.isFinite(Number(record?.sourceStartIndex)) ? Number(record.sourceStartIndex) : null
    const sourceEndIndex = Number.isFinite(Number(record?.sourceEndIndex)) ? Number(record.sourceEndIndex) : null
    const sourceMessageIds = normalizeNarrativeStorageReferenceIds(record?.sourceMessageIds, 12)

    return {
      id: typeof record?.id === 'string' && record.id.trim()
        ? record.id.trim()
        : `summary_save_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      savedAt: Math.max(0, Math.floor(Number(record?.savedAt) || Date.now())),
      sourceStartIndex,
      sourceEndIndex,
      sourceMessageIds,
      promptMessages: compactNarrativePromptMessagesForStorage(record?.promptMessages, {
        label: '摘要提示词引用',
        sourceStartIndex,
        sourceEndIndex,
        sourceMessageIds
      }),
      rawResponse: typeof record?.rawResponse === 'string' ? record.rawResponse : '',
      payload: record?.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
        ? { ...record.payload }
        : {},
      keywords: normalizeStringArray(
        Array.isArray(record?.keywords) && record.keywords.length > 0
          ? record.keywords
          : extractNarrativeSummaryRecordKeywords(record),
        { limit: 24 }
      ),
      applyResult: (() => {
        const raw = record?.applyResult && typeof record.applyResult === 'object' && !Array.isArray(record.applyResult)
          ? { ...record.applyResult }
          : {}
        return {
          otherCharacterCount: Number(raw.otherCharacterCount) || 0,
          playerCount: Number(raw.playerCount) || 0,
          itemCount: Number(raw.itemCount) || 0,
          eventCount: Number(raw.eventCount) || 0,
          archiveCount: Number(raw.archiveCount) || 0,
          vectorCount: Number(raw.vectorCount) || 0
        }
      })(),
      status: record?.status === 'error' ? 'error' : 'success',
      error: typeof record?.error === 'string' ? record.error : ''
    }
  }

  function getNarrativeSummaryRecordLookupKey(record) {
    if (!record || typeof record !== 'object') return ''
    if (typeof record.id === 'string' && record.id.trim()) return record.id.trim()
    return [
      Number(record.savedAt || 0),
      Number.isFinite(Number(record.sourceStartIndex)) ? Number(record.sourceStartIndex) : 'na',
      Number.isFinite(Number(record.sourceEndIndex)) ? Number(record.sourceEndIndex) : 'na',
      typeof record.status === 'string' ? record.status : 'success'
    ].join('_')
  }

  function hasNarrativeSummarySameSourceRange(left, right) {
    if (!left || typeof left !== 'object' || !right || typeof right !== 'object') return false
    const leftStart = Number(left.sourceStartIndex)
    const leftEnd = Number(left.sourceEndIndex)
    const rightStart = Number(right.sourceStartIndex)
    const rightEnd = Number(right.sourceEndIndex)
    return Number.isFinite(leftStart)
      && Number.isFinite(leftEnd)
      && Number.isFinite(rightStart)
      && Number.isFinite(rightEnd)
      && leftStart === rightStart
      && leftEnd === rightEnd
  }

  function getPendingNarrativeSummaryErrorRecords(history = []) {
    const safeHistory = Array.isArray(history)
      ? history.filter(item => item && typeof item === 'object' && !Array.isArray(item))
      : []

    return safeHistory.filter((record, currentIndex) => {
      if (record.status !== 'error') return false
      const recordSavedAt = Number(record.savedAt) || 0
      const recordId = typeof record.id === 'string' && record.id.trim() ? record.id.trim() : ''

      return !safeHistory.some((candidate, candidateIndex) => {
        if (candidateIndex === currentIndex || candidate.status === 'error') return false
        const candidateSavedAt = Number(candidate.savedAt) || 0
        if (candidateSavedAt < recordSavedAt) return false

        const candidateId = typeof candidate.id === 'string' && candidate.id.trim() ? candidate.id.trim() : ''
        if (recordId && candidateId && candidateId === recordId) return true

        return hasNarrativeSummarySameSourceRange(record, candidate)
      })
    })
  }

  function pushNarrativeSummarySaveHistory(memoryRuntime, record) {
    if (!memoryRuntime || !record || typeof record !== 'object') return null
    const summaryRecord = createNarrativeSummarySaveRecord(record)
    const nextHistory = Array.isArray(memoryRuntime.summarySaveHistory)
      ? memoryRuntime.summarySaveHistory
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
      : []

    const existingIndex = nextHistory.findIndex((item) => {
      if (!item || typeof item !== 'object') return false
      const sameId = summaryRecord.id && item.id && String(item.id).trim() === String(summaryRecord.id).trim()
      return sameId || hasNarrativeSummarySameSourceRange(item, summaryRecord)
    })

    if (existingIndex >= 0) {
      nextHistory[existingIndex] = summaryRecord
    } else {
      nextHistory.push(summaryRecord)
    }

    memoryRuntime.summarySaveHistory = nextHistory
    memoryRuntime.lastSummarySave = summaryRecord
    return summaryRecord
  }

  function markNarrativeIngestFailure(memoryRuntime, payload = {}) {
    if (!memoryRuntime || typeof memoryRuntime !== 'object') return null

    const failureRecord = {
      occurredAt: Date.now(),
      message: String(payload?.message || '未知错误'),
      sourceStartIndex: Number.isFinite(Number(payload?.sourceStartIndex))
        ? Math.floor(Number(payload.sourceStartIndex))
        : null,
      sourceEndIndex: Number.isFinite(Number(payload?.sourceEndIndex))
        ? Math.floor(Number(payload.sourceEndIndex))
        : null,
      cursor: Math.max(0, Math.floor(Number(payload?.cursor) || 0)),
      pendingCount: Math.max(0, Math.floor(Number(payload?.pendingCount) || 0)),
      attempt: Math.max(1, Math.floor(Number(payload?.attempt) || 1)),
      maxAttempts: Math.max(1, Math.floor(Number(payload?.maxAttempts) || 1)),
      source: typeof payload?.source === 'string' ? payload.source : '',
      status: 'active',
      resolvedAt: 0
    }

    memoryRuntime.lastIngestAttemptAt = failureRecord.occurredAt
    memoryRuntime.lastIngestFailure = failureRecord
    return failureRecord
  }

  function markNarrativeIngestSuccess(memoryRuntime, payload = {}) {
    if (!memoryRuntime || typeof memoryRuntime !== 'object') return null

    const resolvedAt = Date.now()
    memoryRuntime.lastIngestAttemptAt = resolvedAt
    memoryRuntime.lastIngestSuccessAt = resolvedAt
    if (Number.isFinite(Number(payload?.cursor)) && Number(payload.cursor) >= 0) {
      memoryRuntime.lastIngestCursor = Math.max(0, Math.floor(Number(payload.cursor)))
    }

    if (memoryRuntime.lastIngestFailure && typeof memoryRuntime.lastIngestFailure === 'object') {
      memoryRuntime.lastIngestFailure = {
        ...memoryRuntime.lastIngestFailure,
        status: 'resolved',
        resolvedAt
      }
    }

    return memoryRuntime.lastIngestFailure || null
  }

  function buildRecentHistoryWindow(messages, options = {}) {
    const safeMessages = Array.isArray(messages) ? messages.filter(Boolean) : []
    if (safeMessages.length === 0) return []

    const protocol = config.value.protocol || {}
    const minPairs = Math.max(1, Math.floor(Number(protocol.minRecentTurnPairs) || 2))
    const maxPairs = Math.max(minPairs, Math.floor(Number(protocol.maxRecentTurnPairs) || 5))
    const requestedPairs = Math.floor(Number(options.recentTurnPairs ?? protocol.recentTurnPairs) || 3)
    const recentTurnPairs = Math.min(maxPairs, Math.max(minPairs, requestedPairs))
    const maxMessages = Math.max(2, recentTurnPairs * 2)

    return safeMessages.slice(-maxMessages).map(message => ({ ...message }))
  }

  function buildUniqueContextText(parts = []) {
    const seen = new Set()
    return (Array.isArray(parts) ? parts : [parts])
      .map(part => String(part || '').trim())
      .filter((part) => {
        if (!part || seen.has(part)) return false
        seen.add(part)
        return true
      })
      .join('\n\n')
  }

  function resolveRecentHistoryWindowStartIndex(messages, options = {}) {
    const safeMessages = Array.isArray(messages) ? messages.filter(Boolean) : []
    if (safeMessages.length === 0) return 0

    const protocol = config.value.protocol || {}
    const minPairs = Math.max(1, Math.floor(Number(protocol.minRecentTurnPairs) || 2))
    const maxPairs = Math.max(minPairs, Math.floor(Number(protocol.maxRecentTurnPairs) || 5))
    const requestedPairs = Math.floor(Number(options.recentTurnPairs ?? protocol.recentTurnPairs) || 3)
    const recentTurnPairs = Math.min(maxPairs, Math.max(minPairs, requestedPairs))
    const maxMessages = Math.max(2, recentTurnPairs * 2)

    return Math.max(0, safeMessages.length - maxMessages)
  }

  function getNarrativeItemSourceBoundary(item = {}, mode = 'end') {
    const sourceStartIndex = Number.isFinite(Number(item?.sourceStartIndex))
      ? Math.floor(Number(item.sourceStartIndex))
      : null
    const sourceEndIndex = Number.isFinite(Number(item?.sourceEndIndex))
      ? Math.floor(Number(item.sourceEndIndex))
      : sourceStartIndex

    return mode === 'start'
      ? (sourceStartIndex ?? sourceEndIndex)
      : (sourceEndIndex ?? sourceStartIndex)
  }

  function isNarrativeItemBeforeRecentWindow(item = {}, recentWindowStartIndex = null) {
    if (!Number.isFinite(Number(recentWindowStartIndex))) return true
    const safeBoundary = Math.max(0, Math.floor(Number(recentWindowStartIndex)))
    if (safeBoundary <= 0) return false

    const itemEndIndex = getNarrativeItemSourceBoundary(item, 'end')
    return Number.isFinite(Number(itemEndIndex)) && Number(itemEndIndex) < safeBoundary
  }

  function buildSummaryHistoryTextBeforeRecentWindow(messages = [], options = {}) {
    const recentWindowStartIndex = Number.isFinite(Number(options?.recentWindowStartIndex))
      ? Math.max(0, Math.floor(Number(options.recentWindowStartIndex)))
      : resolveRecentHistoryWindowStartIndex(messages, options)

    if (recentWindowStartIndex <= 0) return ''

    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    const summaryItems = buildNarrativeSummaryHistoryReferenceItems(memoryRuntime)
      .filter(item => isNarrativeItemBeforeRecentWindow(item, recentWindowStartIndex))

    return buildUniqueContextText(
      summaryItems.map((item) => {
        const title = String(item?.title || item?.arcTitle || '').trim()
        const summary = normalizeNarrativeText(item?.summary || item?.excerpt || item?.fact || '', Number.POSITIVE_INFINITY)
        if (title && summary) return `【${title}】\n${summary}`
        return title || summary || ''
      })
    )
  }

  function formatSceneAnchorBlock(sceneAnchor) {
    if (!sceneAnchor || typeof sceneAnchor !== 'object') return ''
    const lines = []
    if (sceneAnchor.timeLabel) lines.push(`- 时间：${sceneAnchor.timeLabel}`)
    if (sceneAnchor.locationLabel) lines.push(`- 地点：${sceneAnchor.locationLabel}`)
    if (Array.isArray(sceneAnchor.presentEntities) && sceneAnchor.presentEntities.length > 0) {
      lines.push(`- 在场实体：${sceneAnchor.presentEntities.join('、')}`)
    }
    if (sceneAnchor.immediateGoal) lines.push(`- 当前目标：${sceneAnchor.immediateGoal}`)
    if (sceneAnchor.immediateRisk) lines.push(`- 当前风险：${sceneAnchor.immediateRisk}`)
    if (sceneAnchor.conversationFocus) lines.push(`- 对话焦点：${sceneAnchor.conversationFocus}`)
    if (sceneAnchor.recentChange) lines.push(`- 最近变化：${sceneAnchor.recentChange}`)
    return lines.length > 0 ? `【当前场景】\n${lines.join('\n')}` : ''
  }

  function formatListSection(title, items, formatter, limit = 4) {
    const safeItems = Array.isArray(items) ? items.filter(Boolean).slice(0, Math.max(0, limit)) : []
    const lines = safeItems
      .map((item, index) => formatter(item, index))
      .filter(Boolean)

    return lines.length > 0 ? `【${title}】\n${lines.join('\n')}` : ''
  }

  function normalizeNarrativeText(value, maxLength = 240) {
    const text = String(value ?? '').replace(/\s+/g, ' ').trim()
    if (!text) return ''
    if (!Number.isFinite(Number(maxLength)) || maxLength <= 0 || text.length <= maxLength) return text
    return text.slice(0, Math.max(1, Math.floor(maxLength))).trimEnd()
  }

  function normalizeNarrativeSearchText(value) {
    return String(value ?? '')
      .toLowerCase()
      .replace(/[\s\r\n\t,，.。!！?？;；:："“”'‘’`~\-_/\\|\(\)\[\]\{\}<>《》【】]/g, '')
      .trim()
  }

  function buildNarrativeStableId(prefix, ...parts) {
    const normalizedParts = parts
      .map((part) => String(part ?? '')
        .trim()
        .toLowerCase()
        .replace(/[^\w\u4e00-\u9fa5-]+/g, '_')
        .replace(/_+/g, '_')
        .replace(/^_+|_+$/g, '')
      )
      .filter(Boolean)
      .slice(0, 4)

    if (normalizedParts.length === 0) {
      return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
    }

    return `${prefix}_${normalizedParts.join('_')}`
  }

  function mergeStringArrays(...sources) {
    return normalizeStringArray(
      sources.flatMap(source => Array.isArray(source) ? source : (source ? [source] : [])),
      { limit: 24 }
    )
  }

  function clampNumber(value, { fallback = 0, min = 0, max = 1 } = {}) {
    const num = Number(value)
    if (!Number.isFinite(num)) return fallback
    return Math.min(max, Math.max(min, num))
  }

  function resolveNarrativeSourceRange(existing = {}, incoming = {}, fallback = {}) {
    const startCandidates = [
      existing?.sourceStartIndex,
      incoming?.sourceStartIndex,
      fallback?.sourceStartIndex
    ].filter(value => Number.isFinite(Number(value))).map(Number)

    const endCandidates = [
      existing?.sourceEndIndex,
      incoming?.sourceEndIndex,
      fallback?.sourceEndIndex
    ].filter(value => Number.isFinite(Number(value))).map(Number)

    return {
      sourceStartIndex: startCandidates.length > 0 ? Math.min(...startCandidates) : -1,
      sourceEndIndex: endCandidates.length > 0 ? Math.max(...endCandidates) : -1
    }
  }

  function normalizeNarrativeThreadCategory(value) {
    const raw = String(value || '').trim().toLowerCase()
    const categoryMap = {
      main: 'main',
      primary: 'main',
      主线: 'main',
      side: 'side',
      sub: 'side',
      支线: 'side',
      promise: 'promise',
      vow: 'promise',
      承诺: 'promise',
      threat: 'threat',
      risk: 'threat',
      威胁: 'threat',
      investigation: 'investigation',
      inquiry: 'investigation',
      调查: 'investigation',
      countdown: 'countdown',
      deadline: 'countdown',
      倒计时: 'countdown',
      relation: 'relation',
      relationship: 'relation',
      关系: 'relation',
      task: 'main',
      任务: 'main'
    }
    return categoryMap[raw] || 'side'
  }

  function normalizeNarrativeThreadStatus(value) {
    const raw = String(value || '').trim().toLowerCase()
    const statusMap = {
      open: 'open',
      active: 'open',
      ongoing: 'open',
      pending: 'open',
      进行中: 'open',
      blocked: 'blocked',
      阻塞: 'blocked',
      suspended: 'suspended',
      pause: 'suspended',
      搁置: 'suspended',
      resolved: 'resolved',
      completed: 'resolved',
      done: 'resolved',
      已完成: 'resolved',
      已解决: 'resolved',
      failed: 'failed',
      失败: 'failed',
      superseded: 'superseded',
      replaced: 'superseded',
      被替代: 'superseded'
    }
    return statusMap[raw] || 'open'
  }

  function normalizeNarrativeStateStatus(value) {
    const raw = String(value || '').trim().toLowerCase()
    const statusMap = {
      active: 'active',
      ongoing: 'active',
      生效中: 'active',
      resolved: 'resolved',
      已解决: 'resolved',
      expired: 'expired',
      invalid: 'expired',
      已失效: 'expired',
      superseded: 'superseded',
      replaced: 'superseded',
      被替代: 'superseded',
      uncertain: 'uncertain',
      unknown: 'uncertain',
      未知: 'uncertain'
    }
    return statusMap[raw] || 'active'
  }

  function normalizeNarrativeRelationStatus(value) {
    const raw = String(value || '').trim().toLowerCase()
    const statusMap = {
      active: 'active',
      open: 'active',
      生效中: 'active',
      changed: 'changed',
      updated: 'changed',
      已变化: 'changed',
      broken: 'broken',
      severed: 'broken',
      已断裂: 'broken',
      dormant: 'dormant',
      inactive: 'dormant',
      休眠: 'dormant'
    }
    return statusMap[raw] || 'active'
  }

  function normalizeNarrativeEventStatus(value) {
    const raw = String(value || '').trim().toLowerCase()
    const statusMap = {
      hot: 'hot',
      active: 'hot',
      热: 'hot',
      warm: 'warm',
      温: 'warm',
      cold: 'cold',
      冷: 'cold',
      archived: 'archived',
      archive: 'archived',
      归档: 'archived',
      invalid: 'invalid',
      失效: 'invalid'
    }
    return statusMap[raw] || 'hot'
  }

  function normalizeNarrativeEntityType(value) {
    const raw = String(value || '').trim().toLowerCase()
    const typeMap = {
      character: 'character',
      npc: 'character',
      person: 'character',
      角色: 'character',
      人物: 'character',
      location: 'location',
      place: 'location',
      地点: 'location',
      区域: 'location',
      faction: 'faction',
      organization: 'faction',
      势力: 'faction',
      组织: 'faction',
      item: 'item',
      object: 'item',
      物品: 'item',
      装备: 'item',
      rule: 'rule',
      condition: 'rule',
      规则: 'rule',
      条件: 'rule'
    }
    return typeMap[raw] || 'character'
  }

  function normalizeNarrativeSlotType(value) {
    const normalized = String(value || 'status')
      .trim()
      .toLowerCase()
      .replace(/[^\w\u4e00-\u9fa5-]+/g, '_')
      .replace(/_+/g, '_')
      .replace(/^_+|_+$/g, '')
    return normalized || 'status'
  }

  function normalizeNarrativeRelationType(value) {
    const raw = String(value || '').trim().toLowerCase()
    const relationMap = {
      trust: 'trust',
      信任: 'trust',
      hostility: 'hostility',
      enemy: 'hostility',
      敌对: 'hostility',
      alliance: 'alliance',
      ally: 'alliance',
      同盟: 'alliance',
      debt: 'debt',
      欠债: 'debt',
      command: 'command',
      从属: 'command',
      affection: 'affection',
      好感: 'affection',
      suspicion: 'suspicion',
      怀疑: 'suspicion',
      contract: 'contract',
      契约: 'contract'
    }
    return relationMap[raw] || 'relation'
  }

  function normalizeNarrativeScopeType(value) {
    const raw = String(value || '').trim().toLowerCase()
    const scopeMap = {
      player: 'player',
      玩家: 'player',
      npc: 'npc',
      character: 'npc',
      人物: 'npc',
      角色: 'npc',
      location: 'location',
      地点: 'location',
      faction: 'faction',
      势力: 'faction',
      world: 'world',
      世界: 'world'
    }
    return scopeMap[raw] || 'world'
  }

  function normalizeNarrativeScenePatch(patch, meta = {}, context = {}) {
    if (!patch || typeof patch !== 'object' || Array.isArray(patch)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(patch, meta)
    const namingContext = context?.namingContext || null
    const sceneReferenceContext = context?.sceneReferenceContext || null
    const rawPresentEntities = mergeStringArrays(patch.presentEntities, patch.entities, patch.characters)
    const normalizedTimeLabel = normalizeNarrativeText(patch.timeLabel || patch.time || '', 80)
    const normalizedLocationLabel = normalizeNarrativeText(patch.locationLabel || patch.location || '', 120)
    const normalizedPresentEntities = namingContext
      ? namingContext.canonicalizeArray(rawPresentEntities, { limit: 8 })
      : normalizeStringArray(rawPresentEntities, { limit: 8 })

    // 区分 AI 是"显式给出该字段（哪怕空串）"还是"完全没提"，
    // 这样后续 upsert 才能在 AI 显式给空时正确清空 immediateGoal / conversationFocus 等瞬时字段，
    // 而不会因为 AI 偶尔遗漏字段就误清旧值。
    const hasOwn = (key) => patch && Object.prototype.hasOwnProperty.call(patch, key)
    const hasImmediateGoalField = hasOwn('immediateGoal') || hasOwn('goal')
    const hasImmediateRiskField = hasOwn('immediateRisk') || hasOwn('risk')
    const hasConversationFocusField = hasOwn('conversationFocus') || hasOwn('focus')
    const hasRecentChangeField = hasOwn('recentChange') || hasOwn('change') || hasOwn('summary')

    const normalized = {
      id: 'scene_current',
      timeLabel: (
        normalizedTimeLabel && (
          hasNarrativeSourceTextSupport(normalizedTimeLabel, sourceMeta) ||
          hasNarrativeReferenceSupport(normalizedTimeLabel, sceneReferenceContext?.timeLabels)
        )
      ) ? normalizedTimeLabel : '',
      locationLabel: (
        normalizedLocationLabel && (
          hasNarrativeSourceTextSupport(normalizedLocationLabel, sourceMeta) ||
          hasNarrativeReferenceSupport(normalizedLocationLabel, sceneReferenceContext?.locationLabels)
        )
      ) ? normalizedLocationLabel : '',
      presentEntities: normalizedPresentEntities
        .filter((value) => (
          hasNarrativeSourceTextSupport(value, sourceMeta) ||
          hasNarrativeReferenceSupport(value, sceneReferenceContext?.presentEntities)
        ))
        .slice(0, 8),
      status: 'active',
      confidence: clampNumber(patch.confidence, { fallback: 0.7, min: 0, max: 1 }),
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      updatedAt: sourceMeta.updatedAt
    }

    if (hasImmediateGoalField) {
      normalized.immediateGoal = normalizeNarrativePlayerText(patch.immediateGoal || patch.goal || '', 120)
    }
    if (hasImmediateRiskField) {
      normalized.immediateRisk = normalizeNarrativePlayerText(patch.immediateRisk || patch.risk || '', 120)
    }
    if (hasConversationFocusField) {
      normalized.conversationFocus = normalizeNarrativePlayerText(patch.conversationFocus || patch.focus || '', 120)
    }
    if (hasRecentChangeField) {
      normalized.recentChange = normalizeNarrativePlayerText(patch.recentChange || patch.change || patch.summary || '', 180)
    }

    const hasValue = [
      normalized.timeLabel,
      normalized.locationLabel,
      normalized.presentEntities.length,
      hasImmediateGoalField,
      hasImmediateRiskField,
      hasConversationFocusField,
      hasRecentChangeField
    ].some(Boolean)

    return hasValue ? normalized : null
  }

  function normalizeNarrativeThreadReferenceValues(value, limit = 8) {
    return normalizeStringArray(value, { limit })
      .map(item => normalizeNarrativeSearchText(item))
      .filter(Boolean)
  }

  function normalizeNarrativeThreadMatchText(value = '') {
    return normalizeNarrativeSearchText(value)
      .replace(/(已经|已|正在|继续|需要|准备|尝试|开始|前往|前去|去往|去|将|把|并|且|后|之后|完成|已完成|解决|已解决|送达|送到|交付|交给|办妥|办完|处理|调查|寻找|归还|取得|获取|帮忙|帮助|替|为)/g, '')
      .trim()
  }

  function hasNarrativeThreadTextOverlap(left, right, minLength = 2) {
    const leftText = String(left || '').trim()
    const rightText = String(right || '').trim()
    if (!leftText || !rightText) return false

    const shorter = leftText.length <= rightText.length ? leftText : rightText
    const longer = leftText.length > rightText.length ? leftText : rightText

    if (shorter.length < minLength) return false
    if (longer.includes(shorter)) return true

    const maxLen = Math.min(shorter.length, 8)
    for (let len = maxLen; len >= minLength; len -= 1) {
      for (let index = 0; index <= shorter.length - len; index += 1) {
        const fragment = shorter.slice(index, index + len)
        if (fragment && longer.includes(fragment)) return true
      }
    }

    return false
  }

  function hasNarrativeThreadReferenceOverlap(left, right, limit = 8) {
    const leftSet = new Set(normalizeNarrativeThreadReferenceValues(left, limit))
    if (leftSet.size === 0) return false
    return normalizeNarrativeThreadReferenceValues(right, limit).some(value => leftSet.has(value))
  }

  function buildNarrativeThreadMatchKey(item = {}) {
    const category = normalizeNarrativeThreadCategory(item?.category || item?.type || 'side')
    const coreText = [
      item?.goal,
      item?.title,
      item?.summary
    ]
      .map(value => normalizeNarrativeThreadMatchText(value))
      .filter(Boolean)
      .sort((left, right) => right.length - left.length)[0] || ''

    const referenceParts = [
      ...normalizeNarrativeThreadReferenceValues(item?.relatedEntities, 2),
      ...normalizeNarrativeThreadReferenceValues(item?.relatedItems, 2),
      ...normalizeNarrativeThreadReferenceValues(item?.relatedLocations, 1)
    ]

    if (!coreText && referenceParts.length === 0) return ''
    return [category, referenceParts.join('|'), coreText].filter(Boolean).join('::')
  }

  function isNarrativeThreadLikelySameTask(left = {}, right = {}) {
    const leftId = normalizeNarrativeText(left?.id, 80)
    const rightId = normalizeNarrativeText(right?.id, 80)
    if (leftId && rightId && leftId === rightId) return true

    const leftTitle = normalizeNarrativeSearchText(left?.title || '')
    const rightTitle = normalizeNarrativeSearchText(right?.title || '')
    if (leftTitle && rightTitle && leftTitle === rightTitle) return true

    const leftMatchKey = buildNarrativeThreadMatchKey(left)
    const rightMatchKey = buildNarrativeThreadMatchKey(right)
    if (leftMatchKey && rightMatchKey && leftMatchKey === rightMatchKey) return true

    const leftCategory = normalizeNarrativeThreadCategory(left?.category || left?.type || 'side')
    const rightCategory = normalizeNarrativeThreadCategory(right?.category || right?.type || 'side')
    if (leftCategory !== rightCategory) return false

    const entityOverlap = hasNarrativeThreadReferenceOverlap(left?.relatedEntities, right?.relatedEntities, 12)
    const itemOverlap = hasNarrativeThreadReferenceOverlap(left?.relatedItems, right?.relatedItems, 8)
    const locationOverlap = hasNarrativeThreadReferenceOverlap(left?.relatedLocations, right?.relatedLocations, 8)

    const leftCore = [
      left?.goal,
      left?.title,
      left?.summary
    ]
      .map(value => normalizeNarrativeThreadMatchText(value))
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)[0] || ''
    const rightCore = [
      right?.goal,
      right?.title,
      right?.summary
    ]
      .map(value => normalizeNarrativeThreadMatchText(value))
      .filter(Boolean)
      .sort((a, b) => b.length - a.length)[0] || ''
    const textOverlap = hasNarrativeThreadTextOverlap(leftCore, rightCore, 2)

    if ((entityOverlap && itemOverlap) || (entityOverlap && textOverlap) || (itemOverlap && textOverlap)) {
      return true
    }

    if (locationOverlap && entityOverlap && textOverlap) return true
    return Boolean(textOverlap && Math.min(leftCore.length, rightCore.length) >= 4)
  }

  function reconcileNarrativeActiveThreads(memoryRuntime) {
    if (!memoryRuntime || !Array.isArray(memoryRuntime.activeThreads) || memoryRuntime.activeThreads.length < 2) {
      return {
        changed: false,
        repairedCount: 0,
        resolvedCount: 0,
        suppressedCount: 0
      }
    }

    const terminalStatuses = new Set(['resolved', 'failed', 'superseded'])
    const activeStatuses = new Set(['open', 'blocked', 'suspended'])
    const ranked = memoryRuntime.activeThreads
      .map((item, index) => ({ item, index }))
      .filter(({ item }) => item && typeof item === 'object' && !Array.isArray(item))
      .sort((left, right) => (
        (Number(right.item?.updatedAt || 0) - Number(left.item?.updatedAt || 0)) ||
        (Number(right.item?.sourceEndIndex || 0) - Number(left.item?.sourceEndIndex || 0)) ||
        (Number(right.item?.sourceStartIndex || 0) - Number(left.item?.sourceStartIndex || 0))
      ))

    if (ranked.length < 2) {
      return {
        changed: false,
        repairedCount: 0,
        resolvedCount: 0,
        suppressedCount: 0
      }
    }

    const nextList = memoryRuntime.activeThreads.map((item) => (
      item && typeof item === 'object' && !Array.isArray(item)
        ? { ...item }
        : item
    ))
    const now = Date.now()
    let resolvedCount = 0
    let suppressedCount = 0

    for (let i = 0; i < ranked.length; i += 1) {
      const newerIndex = ranked[i].index
      const newerItem = nextList[newerIndex]
      if (!newerItem || typeof newerItem !== 'object') continue
      const newerStatus = normalizeNarrativeThreadStatus(newerItem.status)

      for (let j = i + 1; j < ranked.length; j += 1) {
        const olderIndex = ranked[j].index
        const olderItem = nextList[olderIndex]
        if (!olderItem || typeof olderItem !== 'object') continue

        const olderStatus = normalizeNarrativeThreadStatus(olderItem.status)
        if (!isNarrativeThreadLikelySameTask(newerItem, olderItem)) continue
        if (!activeStatuses.has(olderStatus)) continue

        if (terminalStatuses.has(newerStatus)) {
          const replacementStatus = newerStatus === 'resolved'
            ? 'resolved'
            : (newerStatus === 'failed' ? 'failed' : 'superseded')
          if (olderItem.status !== replacementStatus) {
            nextList[olderIndex] = {
              ...olderItem,
              status: replacementStatus,
              updatedAt: now,
              blockingReason: olderItem.blockingReason || '已被较新的线程状态覆盖'
            }
            if (replacementStatus === 'resolved') {
              resolvedCount += 1
            } else {
              suppressedCount += 1
            }
          }
          continue
        }

        if (activeStatuses.has(newerStatus)) {
          nextList[olderIndex] = {
            ...olderItem,
            status: 'superseded',
            updatedAt: now,
            blockingReason: olderItem.blockingReason || '已被较新的同任务线程覆盖'
          }
          suppressedCount += 1
        }
      }
    }

    const repairedCount = resolvedCount + suppressedCount
    if (repairedCount > 0) {
      memoryRuntime.activeThreads = nextList
    }

    return {
      changed: repairedCount > 0,
      repairedCount,
      resolvedCount,
      suppressedCount
    }
  }

  function normalizeNarrativeThreadItem(item, meta = {}, context = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const namingContext = context?.namingContext || null
    const rawTitle = normalizeNarrativeText(item.title || item.name || item.goal || item.summary || '', 120)
    const rawSummary = normalizeNarrativeText(item.summary || item.description || rawTitle, 220)
    const rawGoal = normalizeNarrativeText(item.goal || rawTitle, 160)
    const title = normalizeNarrativePlayerText(rawTitle, 120)
    const summary = normalizeNarrativePlayerText(rawSummary, 220)
    const goal = normalizeNarrativePlayerText(rawGoal, 160)
    if (!title && !summary && !goal) return null

    const rawRelatedEntities = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.relatedEntities, item.entities, item.characters),
      sourceMeta,
      12
    )
    const relatedEntities = namingContext
      ? namingContext.canonicalizeArray(rawRelatedEntities, { limit: 12 })
      : rawRelatedEntities
    const relatedLocations = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.relatedLocations, item.locations),
      sourceMeta,
      8
    )
    const relatedItems = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.relatedItems, item.items),
      sourceMeta,
      8
    )
    const rawBlockingReason = normalizeNarrativeText(item.blockingReason || item.blockedBy || '', 160)
    const blockingReason = normalizeNarrativePlayerText(rawBlockingReason, 160)
    const grounded = !sourceMeta.normalizedSourceText || [
      rawTitle,
      rawSummary,
      rawGoal,
      rawBlockingReason,
      ...rawRelatedEntities,
      ...relatedLocations,
      ...relatedItems
    ].some(value => hasNarrativeSourceTextSupport(value, sourceMeta))

    if (!grounded) return null

    const matchKey = buildNarrativeThreadMatchKey({
      category: item.category || item.type,
      title,
      summary,
      goal,
      relatedEntities,
      relatedLocations,
      relatedItems
    })

    return {
      id: normalizeNarrativeText(item.id, 80) || buildNarrativeStableId('thread', item.category || item.type || 'side', matchKey || title || goal || summary),
      title: title || goal || summary,
      category: normalizeNarrativeThreadCategory(item.category || item.type),
      status: normalizeNarrativeThreadStatus(item.status),
      priority: Math.round(clampNumber(item.priority, { fallback: 3, min: 1, max: 5 })),
      summary,
      goal,
      blockingReason,
      deadline: normalizeNarrativeText(item.deadline || item.timeLabel || '', 80),
      relatedEntities,
      relatedLocations,
      relatedItems,
      matchKey,
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      createdAt: sourceMeta.updatedAt,
      updatedAt: sourceMeta.updatedAt,
      confidence: clampNumber(item.confidence, { fallback: 0.7, min: 0, max: 1 })
    }
  }

  function normalizeNarrativeStateSlotItem(item, meta = {}, context = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const namingContext = context?.namingContext || null
    const rawScopeId = normalizeNarrativeText(item.scopeId || item.subjectId || item.targetId || item.scope || item.target || '', 80)
    const rawValue = normalizeNarrativeText(item.value || item.summary || item.state || '', 180)
    const value = normalizeNarrativePlayerText(rawValue, 180)
    if (!rawScopeId && !value) return null

    const scopeType = normalizeNarrativeScopeType(item.scopeType || item.scope_type || item.scope)
    const slotType = normalizeNarrativeSlotType(item.slotType || item.slot || item.type || 'status')
    const scopeId = rawScopeId && namingContext && (scopeType === 'player' || scopeType === 'npc')
      ? namingContext.resolveCanonical(rawScopeId, { fallback: rawScopeId })
      : rawScopeId
    const rawSummary = normalizeNarrativeText(item.summary || rawValue, 180)
    const summary = normalizeNarrativePlayerText(rawSummary, 180)
    const grounded = !sourceMeta.normalizedSourceText || (
      rawScopeId === 'world' ||
      hasNarrativeSourceTextSupport(rawScopeId, sourceMeta) ||
      hasNarrativeSourceTextSupport(rawValue, sourceMeta) ||
      hasNarrativeSourceTextSupport(rawSummary, sourceMeta)
    )

    if (!grounded) return null

    return {
      id: normalizeNarrativeText(item.id, 120) || buildNarrativeStableId('slot', scopeType, scopeId || 'world', slotType),
      scopeType,
      scopeId: scopeId || 'world',
      slotType,
      value,
      status: normalizeNarrativeStateStatus(item.status || item.stateStatus || item.slotStatus),
      priority: Math.round(clampNumber(item.priority, { fallback: 3, min: 1, max: 5 })),
      summary,
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      updatedAt: sourceMeta.updatedAt,
      confidence: clampNumber(item.confidence, { fallback: 0.7, min: 0, max: 1 })
    }
  }

  function normalizeNarrativeRelationItem(item, meta = {}, context = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const namingContext = context?.namingContext || null
    const rawSourceEntityId = normalizeNarrativeText(item.sourceEntityId || item.source || item.subject || '', 80)
    const rawTargetEntityId = normalizeNarrativeText(item.targetEntityId || item.target || item.object || '', 80)
    if (!rawSourceEntityId || !rawTargetEntityId) return null

    const sourceEntityId = namingContext
      ? namingContext.resolveCanonical(rawSourceEntityId, { fallback: rawSourceEntityId })
      : rawSourceEntityId
    const targetEntityId = namingContext
      ? namingContext.resolveCanonical(rawTargetEntityId, { fallback: rawTargetEntityId })
      : rawTargetEntityId
    const relationType = normalizeNarrativeRelationType(item.relationType || item.type)
    const rawSummary = normalizeNarrativeText(item.summary || item.description || '', 180)
    const summary = normalizeNarrativePlayerText(rawSummary, 180)
    const rawStance = normalizeNarrativeText(item.stance || item.summary || relationType, 120)
    const stance = normalizeNarrativePlayerText(rawStance, 120)
    const grounded = !sourceMeta.normalizedSourceText || (
      hasNarrativeSourceTextSupport(rawSourceEntityId, sourceMeta) &&
      hasNarrativeSourceTextSupport(rawTargetEntityId, sourceMeta)
    )

    if (!grounded) return null

    return {
      id: normalizeNarrativeText(item.id, 120) || buildNarrativeStableId('relation', sourceEntityId, targetEntityId, relationType),
      sourceEntityId,
      targetEntityId,
      relationType,
      stance,
      strength: clampNumber(item.strength, { fallback: 0.6, min: 0, max: 1 }),
      status: normalizeNarrativeRelationStatus(item.status),
      summary,
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      updatedAt: sourceMeta.updatedAt,
      confidence: clampNumber(item.confidence, { fallback: 0.7, min: 0, max: 1 })
    }
  }

  function buildNarrativeRelationNetworkPairKey(itemOrSource = '', targetValue = '') {
    const sourceEntityId = typeof itemOrSource === 'object'
      ? normalizeNarrativeText(itemOrSource?.sourceEntityId || '', 80)
      : normalizeNarrativeText(itemOrSource || '', 80)
    const targetEntityId = typeof itemOrSource === 'object'
      ? normalizeNarrativeText(itemOrSource?.targetEntityId || '', 80)
      : normalizeNarrativeText(targetValue || '', 80)
    if (!sourceEntityId || !targetEntityId || sourceEntityId === targetEntityId) return ''
    return [sourceEntityId, targetEntityId].sort((left, right) => left.localeCompare(right)).join('::')
  }

  function normalizeNarrativeRelationNetworkItem(item, meta = {}, context = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const namingContext = context?.namingContext || null
    const rawSourceEntityId = normalizeNarrativeText(item.sourceEntityId || item.source || item.subject || '', 80)
    const rawTargetEntityId = normalizeNarrativeText(item.targetEntityId || item.target || item.object || '', 80)
    if (!rawSourceEntityId || !rawTargetEntityId) return null

    const sourceEntityId = namingContext
      ? namingContext.resolveCanonical(rawSourceEntityId, { fallback: rawSourceEntityId })
      : rawSourceEntityId
    const targetEntityId = namingContext
      ? namingContext.resolveCanonical(rawTargetEntityId, { fallback: rawTargetEntityId })
      : rawTargetEntityId
    if (!sourceEntityId || !targetEntityId || sourceEntityId === targetEntityId) return null

    const pairKey = buildNarrativeRelationNetworkPairKey(sourceEntityId, targetEntityId)
    if (!pairKey) return null
    const [pairSourceEntityId, pairTargetEntityId] = pairKey.split('::')
    const relationType = normalizeNarrativeRelationType(item.relationType || item.type)
    const rawSummary = normalizeNarrativeText(item.summary || item.description || item.stance || '', 180)
    const summary = normalizeNarrativePlayerText(rawSummary, 180)
    const grounded = !sourceMeta.normalizedSourceText || (
      hasNarrativeSourceTextSupport(rawSourceEntityId, sourceMeta) &&
      hasNarrativeSourceTextSupport(rawTargetEntityId, sourceMeta)
    )

    if (!grounded) return null

    return {
      id: normalizeNarrativeText(item.id, 120) || buildNarrativeStableId('relation_network', pairSourceEntityId, pairTargetEntityId, relationType),
      sourceEntityId: pairSourceEntityId,
      targetEntityId: pairTargetEntityId,
      relationType,
      summary,
      strength: clampNumber(item.strength, { fallback: 0.6, min: 0, max: 1 }),
      status: normalizeNarrativeRelationStatus(item.status),
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      updatedAt: sourceMeta.updatedAt,
      confidence: clampNumber(item.confidence, { fallback: 0.7, min: 0, max: 1 })
    }
  }

  function mergeNarrativeRelationNetworkItem(existing = {}, incoming = {}) {
    const pairKey = buildNarrativeRelationNetworkPairKey(existing) || buildNarrativeRelationNetworkPairKey(incoming)
    const [sourceEntityId = '', targetEntityId = ''] = pairKey ? pairKey.split('::') : [
      normalizeNarrativeText(existing?.sourceEntityId || incoming?.sourceEntityId || '', 80),
      normalizeNarrativeText(existing?.targetEntityId || incoming?.targetEntityId || '', 80)
    ]
    const relationType = normalizeNarrativeRelationType(incoming?.relationType || existing?.relationType)
    return {
      ...existing,
      ...incoming,
      id: normalizeNarrativeText(existing?.id || incoming?.id, 120) || buildNarrativeStableId('relation_network', sourceEntityId, targetEntityId, relationType),
      sourceEntityId,
      targetEntityId,
      relationType,
      summary: normalizeNarrativePlayerText(incoming?.summary || existing?.summary || '', 180),
      strength: clampNumber(
        Number.isFinite(Number(incoming?.strength))
          ? Number(incoming.strength)
          : Math.max(Number(existing?.strength) || 0.6, Number(incoming?.strength) || 0.6),
        { fallback: 0.6, min: 0, max: 1 }
      ),
      status: normalizeNarrativeRelationStatus(incoming?.status || existing?.status),
      sourceStartIndex: pickNarrativeNumericBoundary(existing?.sourceStartIndex, incoming?.sourceStartIndex, 'min'),
      sourceEndIndex: pickNarrativeNumericBoundary(existing?.sourceEndIndex, incoming?.sourceEndIndex, 'max'),
      updatedAt: Math.max(Number(existing?.updatedAt || 0), Number(incoming?.updatedAt || 0)) || Date.now(),
      confidence: clampNumber(
        Math.max(Number(existing?.confidence) || 0.7, Number(incoming?.confidence) || 0.7),
        { fallback: 0.7, min: 0, max: 1 }
      )
    }
  }

  function upsertNarrativeRelationNetworkItem(memoryRuntime, incoming) {
    if (!incoming || !memoryRuntime || typeof memoryRuntime !== 'object') {
      return { changed: false, action: 'skipped', item: null }
    }

    const list = Array.isArray(memoryRuntime.relationNetwork) ? memoryRuntime.relationNetwork.slice() : []
    const pairKey = buildNarrativeRelationNetworkPairKey(incoming)
    const index = list.findIndex(item => buildNarrativeRelationNetworkPairKey(item) === pairKey)

    if (index === -1) {
      list.push(incoming)
      memoryRuntime.relationNetwork = list
      return { changed: true, action: 'created', item: incoming }
    }

    const merged = mergeNarrativeRelationNetworkItem(list[index], incoming)
    const changed = JSON.stringify(list[index]) !== JSON.stringify(merged)
    list[index] = merged
    memoryRuntime.relationNetwork = list
    return { changed, action: changed ? 'updated' : 'unchanged', item: merged }
  }

  function mergeNarrativeRelationNetworkItems(primary = [], secondary = [], limit = 8) {
    const merged = []
    const seen = new Map()

    ;[...(Array.isArray(primary) ? primary : []), ...(Array.isArray(secondary) ? secondary : [])].forEach((item) => {
      if (!item || typeof item !== 'object' || Array.isArray(item)) return
      const pairKey = buildNarrativeRelationNetworkPairKey(item)
      if (!pairKey) return
      if (seen.has(pairKey)) {
        const index = seen.get(pairKey)
        merged[index] = mergeNarrativeRelationNetworkItem(merged[index], item)
        return
      }
      seen.set(pairKey, merged.length)
      merged.push(item)
    })

    return merged
      .sort((left, right) => (
        (Number(right?.updatedAt || 0) - Number(left?.updatedAt || 0)) ||
        (Number(right?.sourceEndIndex || 0) - Number(left?.sourceEndIndex || 0))
      ))
      .slice(0, Math.max(0, limit))
  }

  function selectNarrativeRelationNetworkItems(items = [], options = {}) {
    const limit = Math.max(1, Math.floor(Number(options.limit) || 8))
    const presentEntities = normalizeStringArray(options.presentEntities, { limit: 16 })
    const presentEntityKeySet = new Set(presentEntities.map(item => normalizeNarrativeSearchText(item)).filter(Boolean))
    const safeItems = (Array.isArray(items) ? items : [])
      .filter(item => item && typeof item === 'object' && !Array.isArray(item))
      .filter(item => !['superseded', 'expired'].includes(normalizeNarrativeRelationStatus(item?.status)))

    const getSceneScore = (item) => {
      const sourceKey = normalizeNarrativeSearchText(item?.sourceEntityId || '')
      const targetKey = normalizeNarrativeSearchText(item?.targetEntityId || '')
      let score = 0
      if (sourceKey && presentEntityKeySet.has(sourceKey)) score += 1
      if (targetKey && presentEntityKeySet.has(targetKey)) score += 1
      return score
    }

    const sortedItems = safeItems.sort((left, right) => {
      const sceneDiff = getSceneScore(right) - getSceneScore(left)
      if (sceneDiff !== 0) return sceneDiff
      const updatedDiff = Number(right?.updatedAt || 0) - Number(left?.updatedAt || 0)
      if (updatedDiff !== 0) return updatedDiff
      return Number(right?.sourceEndIndex || 0) - Number(left?.sourceEndIndex || 0)
    })

    if (presentEntityKeySet.size === 0) {
      return sortedItems.slice(0, limit)
    }

    const sceneItems = sortedItems.filter(item => getSceneScore(item) > 0)
    return (sceneItems.length > 0 ? sceneItems : sortedItems).slice(0, limit)
  }

  function formatNarrativeRelationNetworkLine(item = {}, options = {}) {
    const sourceEntityId = item?.sourceEntityId || '未知'
    const targetEntityId = item?.targetEntityId || '未知'
    const relationType = item?.relationType || '关系'
    const summary = options.includeSummary !== false && item?.summary ? `｜${item.summary}` : ''
    return `- ${sourceEntityId} ↔ ${targetEntityId}：${relationType}${summary}`
  }

  function normalizeNarrativeEventItem(item, meta = {}, context = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const namingContext = context?.namingContext || null
    const rawTitle = normalizeNarrativeText(item.title || item.name || item.summary || item.fact || '', 120)
    const rawSummary = normalizeNarrativeText(item.summary || item.fact || rawTitle, 240)
    const rawExcerpt = normalizeNarrativeText(item.excerpt || item.fact || rawSummary || rawTitle, 180)
    const title = normalizeNarrativePlayerText(rawTitle, 120)
    const summary = normalizeNarrativePlayerText(rawSummary, 240)
    const excerpt = normalizeNarrativePlayerText(rawExcerpt, 180)
    if (!title && !summary) return null

    const rawEntityRefs = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.entityRefs, item.entities, item.characters, item.factions, item.items),
      sourceMeta,
      12
    )
    const entityRefs = namingContext
      ? namingContext.canonicalizeArray(rawEntityRefs, { limit: 12 })
      : rawEntityRefs
    const locationRefs = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.locationRefs, item.locations),
      sourceMeta,
      8
    )
    const threadRefs = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.threadRefs, item.relatedThreads),
      sourceMeta,
      8
    )
    const stateRefs = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.stateRefs, item.relatedStates),
      sourceMeta,
      8
    )
    const timeLabels = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.timeLabels, item.timeMarkers, item.deadline),
      sourceMeta,
      8
    )
    const grounded = !sourceMeta.normalizedSourceText || [
      rawTitle,
      rawSummary,
      rawExcerpt,
      ...rawEntityRefs,
      ...locationRefs,
      ...threadRefs,
      ...stateRefs,
      ...timeLabels
    ].some(value => hasNarrativeSourceTextSupport(value, sourceMeta))

    if (!grounded) return null

    const importance = normalizeVectorFactImportance(item.importance || item.priority, 3)
    return {
      id: normalizeNarrativeText(item.id, 120) || buildNarrativeStableId('event', title || summary),
      title: title || summary,
      summary,
      excerpt: excerpt || summary || title,
      sendPriority: Math.round(clampNumber(item.sendPriority ?? importance, { fallback: importance, min: 1, max: 5 })),
      memoryVersion: String(item.memoryVersion || item.version || 'compiled_context_v2'),
      decisionValue: clampNumber(item.decisionValue, { fallback: Number((importance / 5).toFixed(2)), min: 0, max: 1 }),
      importance,
      status: normalizeNarrativeEventStatus(item.status),
      entityRefs,
      locationRefs,
      threadRefs,
      stateRefs,
      timeLabels,
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      createdAt: sourceMeta.updatedAt,
      updatedAt: sourceMeta.updatedAt
    }
  }

  function normalizeNarrativeEntityItem(item, meta = {}, context = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const namingContext = context?.namingContext || null
    const rawName = normalizeNarrativeText(item.name || item.label || item.id || '', 120)
    if (!rawName) return null

    const rawAliases = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.aliases, item.altNames).filter(alias => alias !== rawName),
      sourceMeta,
      8
    )
    const name = namingContext
      ? namingContext.choosePreferredName([rawName, ...rawAliases]) || rawName
      : rawName
    if (namingContext) {
      namingContext.registerCanonical(name, [rawName, ...rawAliases])
    }
    const aliases = namingContext
      ? namingContext.normalizeAliasList(name, [
          ...rawAliases,
          rawName && normalizeNarrativeSearchText(rawName) !== normalizeNarrativeSearchText(name) ? rawName : ''
        ], { limit: 8 })
      : rawAliases
    const rawStableFacts = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.stableFacts, item.facts),
      sourceMeta,
      8
    )
    const rawCurrentStatus = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.currentStatus, item.statusList, item.states),
      sourceMeta,
      8
    )
    const rawAffiliations = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.affiliations, item.factions),
      sourceMeta,
      8
    )
    const rawRelatedThreads = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.relatedThreads, item.threadRefs),
      sourceMeta,
      8
    )
    const rawRelatedEvents = filterNarrativeStringArrayBySource(
      mergeStringArrays(item.relatedEvents, item.eventRefs, item.events),
      sourceMeta,
      8
    )
    const rawCurrentStance = normalizeNarrativeText(item.currentStance || item.stance || '', 120)
    const currentStance = normalizeNarrativePlayerText(rawCurrentStance, 120)
    const grounded = !sourceMeta.normalizedSourceText || [
      rawName,
      rawCurrentStance,
      ...rawAliases,
      ...rawStableFacts,
      ...rawCurrentStatus,
      ...rawAffiliations,
      ...rawRelatedThreads,
      ...rawRelatedEvents
    ].some(value => hasNarrativeSourceTextSupport(value, sourceMeta))

    if (!grounded) return null

    return {
      id: normalizeNarrativeText(item.id, 120) || buildNarrativeStableId('entity', item.entityType || item.type || 'character', name),
      entityType: normalizeNarrativeEntityType(item.entityType || item.type),
      name,
      aliases,
      stableFacts: normalizeNarrativePlayerTextArray(rawStableFacts, { limit: 8, maxLength: 120 }),
      currentStatus: normalizeNarrativePlayerTextArray(rawCurrentStatus, { limit: 8, maxLength: 120 }),
      currentStance,
      affiliations: normalizeNarrativePlayerTextArray(rawAffiliations, { limit: 8, maxLength: 120 }),
      relatedThreads: normalizeNarrativePlayerTextArray(rawRelatedThreads, { limit: 8, maxLength: 140 }),
      relatedEvents: normalizeNarrativePlayerTextArray(rawRelatedEvents, { limit: 8, maxLength: 140 }),
      sourceStartIndex: sourceMeta.sourceStartIndex,
      sourceEndIndex: sourceMeta.sourceEndIndex,
      sourceRefs: mergeStringArrays(item.sourceRefs, `${sourceMeta.sourceStartIndex}-${sourceMeta.sourceEndIndex}`),
      updatedAt: sourceMeta.updatedAt
    }
  }

  function normalizeNarrativeArchiveHint(item, meta = {}) {
    if (typeof item === 'string') {
      const title = normalizeNarrativeText(item, 120)
      return title ? {
        id: '',
        title,
        summary: title,
        excerpt: title,
        sendPriority: 2,
        memoryVersion: 'compiled_context_v2',
        status: 'archived',
        timeSpan: '',
        ...meta
      } : null
    }
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null
    const title = normalizeNarrativeText(item.title || item.arcTitle || item.summary || '', 120)
    const summary = normalizeNarrativeText(item.summary || title, 240)
    const excerpt = normalizeNarrativeText(item.excerpt || summary || title, 180)
    const normalized = {
      id: normalizeNarrativeText(item.id, 120),
      title,
      summary,
      excerpt: excerpt || summary || title,
      sendPriority: Math.round(clampNumber(item.sendPriority ?? item.priority, { fallback: 2, min: 1, max: 5 })),
      memoryVersion: String(item.memoryVersion || item.version || 'compiled_context_v2'),
      status: normalizeNarrativeEventStatus(item.status || 'archived'),
      timeSpan: normalizeNarrativeText(item.timeSpan || '', 80),
      sourceStartIndex: meta.sourceStartIndex,
      sourceEndIndex: meta.sourceEndIndex,
      updatedAt: meta.updatedAt || Date.now()
    }
    return normalized.id || normalized.title ? normalized : null
  }

  function computeNarrativeSceneEntityChangeRatio(existingEntities = [], incomingEntities = []) {
    const existingKeys = Array.from(new Set(
      normalizeStringArray(existingEntities, { limit: 12 })
        .map(item => normalizeNarrativeSearchText(item))
        .filter(Boolean)
    ))
    const incomingKeys = Array.from(new Set(
      normalizeStringArray(incomingEntities, { limit: 12 })
        .map(item => normalizeNarrativeSearchText(item))
        .filter(Boolean)
    ))

    if (incomingKeys.length === 0) return 0
    if (existingKeys.length === 0) return 1

    const existingSet = new Set(existingKeys)
    const overlapCount = incomingKeys.filter(item => existingSet.has(item)).length
    return 1 - (overlapCount / Math.max(1, incomingKeys.length))
  }

  function hasNarrativeSceneAnchorCoreChange(existing, incoming) {
    if (!existing) return Boolean(incoming)
    if (!incoming) return false

    const locationChanged = Boolean(
      incoming.locationLabel &&
      normalizeNarrativeSearchText(incoming.locationLabel) !== normalizeNarrativeSearchText(existing.locationLabel || '')
    )
    const timeChanged = Boolean(
      incoming.timeLabel &&
      normalizeNarrativeSearchText(incoming.timeLabel) !== normalizeNarrativeSearchText(existing.timeLabel || '')
    )
    const goalChanged = Boolean(
      incoming.immediateGoal &&
      normalizeNarrativeSearchText(incoming.immediateGoal) !== normalizeNarrativeSearchText(existing.immediateGoal || '')
    )
    const entityChanged = Array.isArray(incoming.presentEntities) && incoming.presentEntities.length > 0 &&
      computeNarrativeSceneEntityChangeRatio(existing.presentEntities, incoming.presentEntities) > 0.45

    return locationChanged || timeChanged || goalChanged || entityChanged
  }

  function hasNarrativeSceneAnchorMeaningfulChange(existing, nextSceneAnchor) {
    if (!existing) return Boolean(nextSceneAnchor)
    if (!nextSceneAnchor) return false

    return (
      normalizeNarrativeSearchText(existing.timeLabel || '') !== normalizeNarrativeSearchText(nextSceneAnchor.timeLabel || '') ||
      normalizeNarrativeSearchText(existing.locationLabel || '') !== normalizeNarrativeSearchText(nextSceneAnchor.locationLabel || '') ||
      !areNarrativeStringArraysEquivalent(existing.presentEntities, nextSceneAnchor.presentEntities) ||
      normalizeNarrativeSearchText(existing.immediateGoal || '') !== normalizeNarrativeSearchText(nextSceneAnchor.immediateGoal || '') ||
      normalizeNarrativeSearchText(existing.immediateRisk || '') !== normalizeNarrativeSearchText(nextSceneAnchor.immediateRisk || '') ||
      normalizeNarrativeSearchText(existing.conversationFocus || '') !== normalizeNarrativeSearchText(nextSceneAnchor.conversationFocus || '') ||
      normalizeNarrativeSearchText(existing.recentChange || '') !== normalizeNarrativeSearchText(nextSceneAnchor.recentChange || '')
    )
  }

  function upsertNarrativeSceneAnchor(memoryRuntime, incoming) {
    if (!incoming) return { changed: false, action: 'skipped', item: null }

    const existing = memoryRuntime.sceneAnchor && typeof memoryRuntime.sceneAnchor === 'object'
      ? memoryRuntime.sceneAnchor
      : null
    const incomingConfidence = clampNumber(incoming.confidence, { fallback: 0.7, min: 0, max: 1 })

    if (!existing) {
      const created = {
        ...incoming,
        confidence: incomingConfidence
      }
      memoryRuntime.sceneAnchor = created
      return { changed: true, action: 'created', item: created }
    }

    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const hasCoreChange = hasNarrativeSceneAnchorCoreChange(existing, incoming)

    if (!hasCoreChange && incomingConfidence < 0.45) {
      return { changed: false, action: 'ignored_low_confidence', item: existing }
    }

    // 关键修复：immediateGoal / conversationFocus / immediateRisk / recentChange 是“瞬时”字段，
    // 旧实现使用 `incoming.x || existing.x || ''` 导致 AI 输出空串（表示"目标已完成 / 焦点已转移"）时
    // 旧值会被强行保留，造成"线程已经 resolved 但当前目标 / 对话焦点 还停留在旧任务"的脏状态。
    // 新实现的语义：只要 incoming 里"显式给出了"该字段（即便是空字符串），就完全覆盖旧值；
    // 只有 incoming 没有该字段（undefined/null）时，才沿用旧值。
    const hasIncomingField = (key) => {
      if (!incoming || typeof incoming !== 'object') return false
      if (!Object.prototype.hasOwnProperty.call(incoming, key)) return false
      const value = incoming[key]
      return value !== undefined && value !== null
    }
    const pickTransientField = (key) => (
      hasIncomingField(key) ? (typeof incoming[key] === 'string' ? incoming[key] : String(incoming[key] ?? '')) : (existing[key] || '')
    )
    const nextImmediateGoal = pickTransientField('immediateGoal')
    const nextImmediateRisk = pickTransientField('immediateRisk')
    const nextConversationFocus = pickTransientField('conversationFocus')
    const nextRecentChange = pickTransientField('recentChange')

    const nextSceneAnchor = hasCoreChange
      ? {
          ...existing,
          ...incoming,
          presentEntities: Array.isArray(incoming.presentEntities) && incoming.presentEntities.length > 0
            ? normalizeStringArray(incoming.presentEntities, { limit: 8 })
            : normalizeStringArray(existing.presentEntities, { limit: 8 }),
          immediateGoal: nextImmediateGoal,
          immediateRisk: nextImmediateRisk,
          conversationFocus: nextConversationFocus,
          recentChange: nextRecentChange,
          confidence: Math.max(Number(existing.confidence || 0), incomingConfidence),
          updatedAt: incoming.updatedAt || Date.now(),
          ...sourceRange
        }
      : {
          ...existing,
          ...incoming,
          presentEntities: mergeStringArrays(existing.presentEntities, incoming.presentEntities).slice(0, 8),
          immediateGoal: nextImmediateGoal,
          immediateRisk: nextImmediateRisk,
          conversationFocus: nextConversationFocus,
          recentChange: nextRecentChange,
          confidence: Math.max(Number(existing.confidence || 0), incomingConfidence),
          updatedAt: incoming.updatedAt || Date.now(),
          ...sourceRange
        }

    if (!hasNarrativeSceneAnchorMeaningfulChange(existing, nextSceneAnchor)) {
      return { changed: false, action: 'unchanged', item: existing }
    }

    memoryRuntime.sceneAnchor = nextSceneAnchor
    return {
      changed: true,
      action: hasCoreChange ? 'updated' : 'refined',
      item: nextSceneAnchor
    }
  }

  function upsertNarrativeThread(memoryRuntime, incoming) {
    if (!incoming) return { changed: false, action: 'skipped', item: null }
    const list = Array.isArray(memoryRuntime.activeThreads) ? memoryRuntime.activeThreads.slice() : []
    const index = list.findIndex(item => isNarrativeThreadLikelySameTask(item, incoming))

    if (index < 0) {
      list.push(incoming)
      memoryRuntime.activeThreads = list
      return { changed: true, action: 'created', item: incoming }
    }

    const existing = list[index]
    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const relatedEntities = mergeStringArrays(existing.relatedEntities, incoming.relatedEntities).slice(0, 12)
    const relatedLocations = mergeStringArrays(existing.relatedLocations, incoming.relatedLocations).slice(0, 8)
    const relatedItems = mergeStringArrays(existing.relatedItems, incoming.relatedItems).slice(0, 8)
    const merged = {
      ...existing,
      ...incoming,
      relatedEntities,
      relatedLocations,
      relatedItems,
      matchKey: incoming.matchKey || existing.matchKey || buildNarrativeThreadMatchKey({
        ...existing,
        ...incoming,
        relatedEntities,
        relatedLocations,
        relatedItems
      }),
      createdAt: existing.createdAt || incoming.createdAt || Date.now(),
      updatedAt: incoming.updatedAt || Date.now(),
      priority: Math.max(Number(existing.priority || 0), Number(incoming.priority || 0)),
      confidence: Math.max(Number(existing.confidence || 0), Number(incoming.confidence || 0)),
      ...sourceRange
    }
    list[index] = merged
    memoryRuntime.activeThreads = list
    return { changed: true, action: 'updated', item: merged }
  }

  function upsertNarrativeStateSlot(memoryRuntime, incoming) {
    if (!incoming) return { changed: false, action: 'skipped', item: null }
    const list = Array.isArray(memoryRuntime.stateSlots) ? memoryRuntime.stateSlots.slice() : []
    const index = list.findIndex(item =>
      item?.id === incoming.id ||
      (
        item?.scopeType === incoming.scopeType &&
        item?.scopeId === incoming.scopeId &&
        item?.slotType === incoming.slotType
      )
    )

    if (index < 0) {
      list.push(incoming)
      memoryRuntime.stateSlots = list
      return { changed: true, action: 'created', item: incoming }
    }

    const existing = list[index]
    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const merged = {
      ...existing,
      ...incoming,
      updatedAt: incoming.updatedAt || Date.now(),
      priority: Math.max(Number(existing.priority || 0), Number(incoming.priority || 0)),
      confidence: Math.max(Number(existing.confidence || 0), Number(incoming.confidence || 0)),
      ...sourceRange
    }
    list[index] = merged
    memoryRuntime.stateSlots = list
    return { changed: true, action: 'updated', item: merged }
  }

  function upsertNarrativeRelationEdge(memoryRuntime, incoming) {
    if (!incoming) return { changed: false, action: 'skipped', item: null }
    const list = Array.isArray(memoryRuntime.relationEdges) ? memoryRuntime.relationEdges.slice() : []
    const index = list.findIndex(item =>
      item?.id === incoming.id ||
      (
        item?.sourceEntityId === incoming.sourceEntityId &&
        item?.targetEntityId === incoming.targetEntityId &&
        item?.relationType === incoming.relationType
      )
    )

    if (index < 0) {
      list.push(incoming)
      memoryRuntime.relationEdges = list
      return { changed: true, action: 'created', item: incoming }
    }

    const existing = list[index]
    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const merged = {
      ...existing,
      ...incoming,
      strength: Math.max(Number(existing.strength || 0), Number(incoming.strength || 0)),
      confidence: Math.max(Number(existing.confidence || 0), Number(incoming.confidence || 0)),
      updatedAt: incoming.updatedAt || Date.now(),
      ...sourceRange
    }
    list[index] = merged
    memoryRuntime.relationEdges = list
    return { changed: true, action: 'updated', item: merged }
  }

  function upsertNarrativeEventCard(memoryRuntime, incoming) {
    if (!incoming) return { changed: false, action: 'skipped', item: null }
    const list = Array.isArray(memoryRuntime.eventCards) ? memoryRuntime.eventCards.slice() : []
    const index = list.findIndex(item =>
      item?.id === incoming.id ||
      (item?.title && incoming.title && item.title === incoming.title)
    )

    if (index < 0) {
      list.push(incoming)
      memoryRuntime.eventCards = list
      return { changed: true, action: 'created', item: incoming }
    }

    const existing = list[index]
    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const merged = {
      ...existing,
      ...incoming,
      excerpt: normalizeNarrativeText(incoming.excerpt || existing.excerpt || incoming.summary || existing.summary || incoming.title || existing.title || '', 180),
      sendPriority: Math.max(Number(existing.sendPriority || 0), Number(incoming.sendPriority || 0)),
      memoryVersion: String(incoming.memoryVersion || existing.memoryVersion || 'compiled_context_v2'),
      entityRefs: mergeStringArrays(existing.entityRefs, incoming.entityRefs).slice(0, 12),
      locationRefs: mergeStringArrays(existing.locationRefs, incoming.locationRefs).slice(0, 8),
      threadRefs: mergeStringArrays(existing.threadRefs, incoming.threadRefs).slice(0, 8),
      stateRefs: mergeStringArrays(existing.stateRefs, incoming.stateRefs).slice(0, 8),
      timeLabels: mergeStringArrays(existing.timeLabels, incoming.timeLabels).slice(0, 8),
      importance: Math.max(Number(existing.importance || 0), Number(incoming.importance || 0)),
      decisionValue: Math.max(Number(existing.decisionValue || 0), Number(incoming.decisionValue || 0)),
      createdAt: existing.createdAt || incoming.createdAt || Date.now(),
      updatedAt: incoming.updatedAt || Date.now(),
      ...sourceRange
    }
    list[index] = merged
    memoryRuntime.eventCards = list
    return { changed: true, action: 'updated', item: merged }
  }

  function upsertNarrativeEntityCard(memoryRuntime, incoming) {
    if (!incoming) return { changed: false, action: 'skipped', item: null }
    const list = Array.isArray(memoryRuntime.entityCards) ? memoryRuntime.entityCards.slice() : []
    const index = list.findIndex(item =>
      item?.id === incoming.id ||
      (item?.name && incoming.name && item.name === incoming.name)
    )

    if (index < 0) {
      list.push(incoming)
      memoryRuntime.entityCards = list
      return { changed: true, action: 'created', item: incoming }
    }

    const existing = list[index]
    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const merged = {
      ...existing,
      ...incoming,
      aliases: mergeStringArrays(existing.aliases, incoming.aliases).filter(alias => alias !== (incoming.name || existing.name)).slice(0, 8),
      stableFacts: mergeStringArrays(existing.stableFacts, incoming.stableFacts).slice(0, 8),
      currentStatus: mergeStringArrays(existing.currentStatus, incoming.currentStatus).slice(0, 8),
      affiliations: mergeStringArrays(existing.affiliations, incoming.affiliations).slice(0, 8),
      relatedThreads: mergeStringArrays(existing.relatedThreads, incoming.relatedThreads).slice(0, 8),
      relatedEvents: mergeStringArrays(existing.relatedEvents, incoming.relatedEvents).slice(0, 8),
      sourceRefs: mergeStringArrays(existing.sourceRefs, incoming.sourceRefs).slice(0, 12),
      updatedAt: incoming.updatedAt || Date.now(),
      ...sourceRange
    }
    list[index] = merged
    memoryRuntime.entityCards = list
    return { changed: true, action: 'updated', item: merged }
  }

  function normalizeNarrativeRuntimeEntityNames(memoryRuntime, options = {}) {
    if (!memoryRuntime || typeof memoryRuntime !== 'object' || Array.isArray(memoryRuntime)) {
      return { changed: false, entityCount: 0 }
    }

    if (options.force !== true && Number(memoryRuntime.entityCanonicalVersion || 0) >= 2) {
      return {
        changed: false,
        entityCount: Array.isArray(memoryRuntime.entityCards) ? memoryRuntime.entityCards.length : 0
      }
    }

    const namingContext = options.namingContext || createNarrativeEntityCanonicalContext(memoryRuntime)
    let changed = false

    const sourceEntityCards = Array.isArray(memoryRuntime.entityCards) ? memoryRuntime.entityCards.filter(Boolean) : []
    const mergedEntityCards = new Map()

    sourceEntityCards.forEach((entity) => {
      const rawName = normalizeNarrativeEntityLabel(entity?.name || entity?.id || '', 120)
      const rawAliases = normalizeStringArray(entity?.aliases, { limit: 12 })
      const canonicalName = namingContext.choosePreferredName([rawName, ...rawAliases]) || namingContext.resolveCanonical(rawName, { fallback: rawName })
      if (!canonicalName) return

      const normalizedAliases = namingContext.normalizeAliasList(canonicalName, [
        ...rawAliases,
        rawName && normalizeNarrativeSearchText(rawName) !== normalizeNarrativeSearchText(canonicalName) ? rawName : ''
      ], { limit: 8 })

      const normalizedEntity = {
        ...entity,
        id: buildNarrativeStableId('entity', entity?.entityType || entity?.type || 'character', canonicalName),
        entityType: normalizeNarrativeEntityType(entity?.entityType || entity?.type),
        name: canonicalName,
        aliases: normalizedAliases,
        currentStance: normalizeNarrativePlayerText(entity?.currentStance || '', 120),
        stableFacts: normalizeNarrativePlayerTextArray(entity?.stableFacts, { limit: 8, maxLength: 120 }),
        currentStatus: normalizeNarrativePlayerTextArray(entity?.currentStatus, { limit: 8, maxLength: 120 }),
        affiliations: normalizeNarrativePlayerTextArray(entity?.affiliations, { limit: 8, maxLength: 120 }),
        relatedThreads: normalizeNarrativePlayerTextArray(entity?.relatedThreads, { limit: 8, maxLength: 140 }),
        relatedEvents: normalizeNarrativePlayerTextArray(entity?.relatedEvents, { limit: 8, maxLength: 140 }),
        sourceRefs: normalizeStringArray(entity?.sourceRefs, { limit: 12 })
      }

      const existing = mergedEntityCards.get(canonicalName)
      if (!existing) {
        mergedEntityCards.set(canonicalName, normalizedEntity)
      } else {
        const sourceRange = resolveNarrativeSourceRange(existing, normalizedEntity)
        mergedEntityCards.set(canonicalName, {
          ...existing,
          ...normalizedEntity,
          aliases: namingContext.normalizeAliasList(canonicalName, mergeStringArrays(existing.aliases, normalizedEntity.aliases), { limit: 8 }),
          currentStance: normalizeNarrativePlayerText(normalizedEntity.currentStance || existing.currentStance || '', 120),
          stableFacts: normalizeNarrativePlayerTextArray(mergeStringArrays(existing.stableFacts, normalizedEntity.stableFacts), { limit: 8, maxLength: 120 }),
          currentStatus: normalizeNarrativePlayerTextArray(mergeStringArrays(existing.currentStatus, normalizedEntity.currentStatus), { limit: 8, maxLength: 120 }),
          affiliations: normalizeNarrativePlayerTextArray(mergeStringArrays(existing.affiliations, normalizedEntity.affiliations), { limit: 8, maxLength: 120 }),
          relatedThreads: normalizeNarrativePlayerTextArray(mergeStringArrays(existing.relatedThreads, normalizedEntity.relatedThreads), { limit: 8, maxLength: 140 }),
          relatedEvents: normalizeNarrativePlayerTextArray(mergeStringArrays(existing.relatedEvents, normalizedEntity.relatedEvents), { limit: 8, maxLength: 140 }),
          sourceRefs: mergeStringArrays(existing.sourceRefs, normalizedEntity.sourceRefs).slice(0, 12),
          updatedAt: Math.max(Number(existing.updatedAt || 0), Number(normalizedEntity.updatedAt || 0)),
          ...sourceRange
        })
      }

      if (
        normalizeNarrativeSearchText(rawName) !== normalizeNarrativeSearchText(canonicalName) ||
        !areNarrativeStringArraysEquivalent(rawAliases, normalizedAliases)
      ) {
        changed = true
      }
    })

    const nextEntityCards = [...mergedEntityCards.values()]
    if (nextEntityCards.length !== sourceEntityCards.length) {
      changed = true
    }
    memoryRuntime.entityCards = nextEntityCards

    if (memoryRuntime.sceneAnchor && typeof memoryRuntime.sceneAnchor === 'object' && !Array.isArray(memoryRuntime.sceneAnchor)) {
      const nextPresentEntities = namingContext.canonicalizeArray(memoryRuntime.sceneAnchor.presentEntities, { limit: 8 })
      const nextImmediateGoal = normalizeNarrativePlayerText(memoryRuntime.sceneAnchor.immediateGoal || '', 120)
      const nextImmediateRisk = normalizeNarrativePlayerText(memoryRuntime.sceneAnchor.immediateRisk || '', 120)
      const nextConversationFocus = normalizeNarrativePlayerText(memoryRuntime.sceneAnchor.conversationFocus || '', 120)
      const nextRecentChange = normalizeNarrativePlayerText(memoryRuntime.sceneAnchor.recentChange || '', 180)
      if (
        !areNarrativeStringArraysEquivalent(memoryRuntime.sceneAnchor.presentEntities, nextPresentEntities) ||
        normalizeNarrativeSearchText(memoryRuntime.sceneAnchor.immediateGoal || '') !== normalizeNarrativeSearchText(nextImmediateGoal) ||
        normalizeNarrativeSearchText(memoryRuntime.sceneAnchor.immediateRisk || '') !== normalizeNarrativeSearchText(nextImmediateRisk) ||
        normalizeNarrativeSearchText(memoryRuntime.sceneAnchor.conversationFocus || '') !== normalizeNarrativeSearchText(nextConversationFocus) ||
        normalizeNarrativeSearchText(memoryRuntime.sceneAnchor.recentChange || '') !== normalizeNarrativeSearchText(nextRecentChange)
      ) {
        changed = true
      }
      memoryRuntime.sceneAnchor = {
        ...memoryRuntime.sceneAnchor,
        presentEntities: nextPresentEntities,
        immediateGoal: nextImmediateGoal,
        immediateRisk: nextImmediateRisk,
        conversationFocus: nextConversationFocus,
        recentChange: nextRecentChange
      }
    }

    if (Array.isArray(memoryRuntime.activeThreads)) {
      memoryRuntime.activeThreads = memoryRuntime.activeThreads.map((item) => {
        const nextRelatedEntities = namingContext.canonicalizeArray(item?.relatedEntities, { limit: 12 })
        const nextTitle = normalizeNarrativePlayerText(item?.title || '', 120)
        const nextSummary = normalizeNarrativePlayerText(item?.summary || '', 220)
        const nextGoal = normalizeNarrativePlayerText(item?.goal || '', 160)
        const nextBlockingReason = normalizeNarrativePlayerText(item?.blockingReason || '', 160)
        if (
          !areNarrativeStringArraysEquivalent(item?.relatedEntities, nextRelatedEntities) ||
          normalizeNarrativeSearchText(item?.title || '') !== normalizeNarrativeSearchText(nextTitle) ||
          normalizeNarrativeSearchText(item?.summary || '') !== normalizeNarrativeSearchText(nextSummary) ||
          normalizeNarrativeSearchText(item?.goal || '') !== normalizeNarrativeSearchText(nextGoal) ||
          normalizeNarrativeSearchText(item?.blockingReason || '') !== normalizeNarrativeSearchText(nextBlockingReason)
        ) {
          changed = true
        }
        return {
          ...item,
          title: nextTitle,
          summary: nextSummary,
          goal: nextGoal,
          blockingReason: nextBlockingReason,
          relatedEntities: nextRelatedEntities
        }
      })
    }

    if (Array.isArray(memoryRuntime.stateSlots)) {
      const mergedStateSlots = new Map()
      memoryRuntime.stateSlots.forEach((item) => {
        const nextScopeType = normalizeNarrativeScopeType(item?.scopeType || item?.scope)
        const nextSlotType = normalizeNarrativeSlotType(item?.slotType || item?.type || 'status')
        const nextScopeId = (nextScopeType === 'player' || nextScopeType === 'npc')
          ? namingContext.resolveCanonical(item?.scopeId, { fallback: normalizeNarrativeText(item?.scopeId || '', 80) })
          : normalizeNarrativeText(item?.scopeId || '', 80)
        const nextId = buildNarrativeStableId('slot', nextScopeType, nextScopeId || 'world', nextSlotType)
        const nextValue = normalizeNarrativePlayerText(item?.value || '', 180)
        const nextSummary = normalizeNarrativePlayerText(item?.summary || '', 180)
        const normalizedItem = {
          ...item,
          id: nextId,
          scopeType: nextScopeType,
          scopeId: nextScopeId || 'world',
          slotType: nextSlotType,
          value: nextValue,
          summary: nextSummary
        }

        if (
          normalizeNarrativeSearchText(item?.scopeId || '') !== normalizeNarrativeSearchText(nextScopeId || '') ||
          String(item?.id || '') !== nextId ||
          normalizeNarrativeSearchText(item?.value || '') !== normalizeNarrativeSearchText(nextValue) ||
          normalizeNarrativeSearchText(item?.summary || '') !== normalizeNarrativeSearchText(nextSummary)
        ) {
          changed = true
        }

        const existing = mergedStateSlots.get(nextId)
        if (!existing) {
          mergedStateSlots.set(nextId, normalizedItem)
          return
        }

        changed = true
        const sourceRange = resolveNarrativeSourceRange(existing, normalizedItem)
        mergedStateSlots.set(nextId, {
          ...existing,
          ...normalizedItem,
          priority: Math.max(Number(existing.priority || 0), Number(normalizedItem.priority || 0)),
          confidence: Math.max(Number(existing.confidence || 0), Number(normalizedItem.confidence || 0)),
          updatedAt: Math.max(Number(existing.updatedAt || 0), Number(normalizedItem.updatedAt || 0)),
          ...sourceRange
        })
      })
      memoryRuntime.stateSlots = [...mergedStateSlots.values()]
    }

    if (Array.isArray(memoryRuntime.relationEdges)) {
      const mergedRelationEdges = new Map()
      memoryRuntime.relationEdges.forEach((item) => {
        const nextSource = namingContext.resolveCanonical(item?.sourceEntityId, { fallback: normalizeNarrativeText(item?.sourceEntityId || '', 80) })
        const nextTarget = namingContext.resolveCanonical(item?.targetEntityId, { fallback: normalizeNarrativeText(item?.targetEntityId || '', 80) })
        const nextRelationType = normalizeNarrativeRelationType(item?.relationType || item?.type)
        const nextId = buildNarrativeStableId('relation', nextSource, nextTarget, nextRelationType)
        const nextStance = normalizeNarrativePlayerText(item?.stance || '', 120)
        const nextSummary = normalizeNarrativePlayerText(item?.summary || '', 180)
        const normalizedItem = {
          ...item,
          id: nextId,
          sourceEntityId: nextSource,
          targetEntityId: nextTarget,
          relationType: nextRelationType,
          stance: nextStance,
          summary: nextSummary
        }

        if (
          normalizeNarrativeSearchText(item?.sourceEntityId || '') !== normalizeNarrativeSearchText(nextSource) ||
          normalizeNarrativeSearchText(item?.targetEntityId || '') !== normalizeNarrativeSearchText(nextTarget) ||
          String(item?.id || '') !== nextId ||
          normalizeNarrativeSearchText(item?.stance || '') !== normalizeNarrativeSearchText(nextStance) ||
          normalizeNarrativeSearchText(item?.summary || '') !== normalizeNarrativeSearchText(nextSummary)
        ) {
          changed = true
        }

        const existing = mergedRelationEdges.get(nextId)
        if (!existing) {
          mergedRelationEdges.set(nextId, normalizedItem)
          return
        }

        changed = true
        const sourceRange = resolveNarrativeSourceRange(existing, normalizedItem)
        mergedRelationEdges.set(nextId, {
          ...existing,
          ...normalizedItem,
          strength: Math.max(Number(existing.strength || 0), Number(normalizedItem.strength || 0)),
          confidence: Math.max(Number(existing.confidence || 0), Number(normalizedItem.confidence || 0)),
          updatedAt: Math.max(Number(existing.updatedAt || 0), Number(normalizedItem.updatedAt || 0)),
          ...sourceRange
        })
      })
      memoryRuntime.relationEdges = [...mergedRelationEdges.values()]
    }

    if (Array.isArray(memoryRuntime.eventCards)) {
      memoryRuntime.eventCards = memoryRuntime.eventCards.map((item) => {
        const nextEntityRefs = namingContext.canonicalizeArray(item?.entityRefs, { limit: 12 })
        const nextTitle = normalizeNarrativePlayerText(item?.title || '', 120)
        const nextSummary = normalizeNarrativePlayerText(item?.summary || '', 240)
        const nextExcerpt = normalizeNarrativePlayerText(item?.excerpt || '', 180)
        if (
          !areNarrativeStringArraysEquivalent(item?.entityRefs, nextEntityRefs) ||
          normalizeNarrativeSearchText(item?.title || '') !== normalizeNarrativeSearchText(nextTitle) ||
          normalizeNarrativeSearchText(item?.summary || '') !== normalizeNarrativeSearchText(nextSummary) ||
          normalizeNarrativeSearchText(item?.excerpt || '') !== normalizeNarrativeSearchText(nextExcerpt)
        ) {
          changed = true
        }
        return {
          ...item,
          title: nextTitle,
          summary: nextSummary,
          excerpt: nextExcerpt,
          entityRefs: nextEntityRefs
        }
      })
    }

    memoryRuntime.entityCanonicalVersion = 2
    if (changed) {
      memoryRuntime.lastCompiledContext = null
    }

    return {
      changed,
      entityCount: memoryRuntime.entityCards.length
    }
  }

  function buildNarrativeArchiveCardFromEvent(eventItem, overrides = {}) {
    if (!eventItem || typeof eventItem !== 'object') return null

    const arcTitle = normalizeNarrativeText(overrides.arcTitle || eventItem.title || eventItem.summary || '', 120)
    const title = normalizeNarrativeText(overrides.title || arcTitle || eventItem.title || '', 120)
    const summary = normalizeNarrativeText(overrides.summary || eventItem.summary || eventItem.excerpt || arcTitle, 240)
    const excerpt = normalizeNarrativeText(overrides.excerpt || eventItem.excerpt || summary || title, 180)

    if (!arcTitle && !title && !summary) return null

    return {
      id: normalizeNarrativeText(overrides.id || eventItem.id || buildNarrativeStableId('archive', arcTitle || title || summary), 120),
      arcTitle: arcTitle || title || summary,
      title: title || arcTitle || summary,
      summary,
      excerpt: excerpt || summary || title || arcTitle,
      sendPriority: Math.max(
        1,
        Math.round(clampNumber(
          overrides.sendPriority ?? eventItem.sendPriority,
          {
            fallback: normalizeVectorFactImportance(eventItem.importance, 3),
            min: 1,
            max: 5
          }
        ))
      ),
      memoryVersion: String(overrides.memoryVersion || eventItem.memoryVersion || 'compiled_context_v2'),
      keywords: mergeStringArrays(overrides.keywords, eventItem.entityRefs, eventItem.locationRefs, eventItem.timeLabels).slice(0, 12),
      entityRefs: mergeStringArrays(overrides.entityRefs, eventItem.entityRefs).slice(0, 12),
      timeSpan: normalizeNarrativeText(overrides.timeSpan || '', 80),
      sourceStartIndex: Number.isFinite(Number(overrides.sourceStartIndex))
        ? Number(overrides.sourceStartIndex)
        : eventItem.sourceStartIndex,
      sourceEndIndex: Number.isFinite(Number(overrides.sourceEndIndex))
        ? Number(overrides.sourceEndIndex)
        : eventItem.sourceEndIndex,
      updatedAt: overrides.updatedAt || Date.now(),
      status: 'archived'
    }
  }

  function upsertNarrativeArchiveCard(memoryRuntime, incoming) {
    if (!memoryRuntime || !incoming) return { changed: false, action: 'skipped', item: null }

    const list = Array.isArray(memoryRuntime.archiveCards) ? memoryRuntime.archiveCards.slice() : []
    const index = list.findIndex(item =>
      (incoming.id && item?.id === incoming.id) ||
      (incoming.arcTitle && item?.arcTitle === incoming.arcTitle) ||
      (incoming.title && item?.title === incoming.title)
    )

    if (index < 0) {
      list.push(incoming)
      memoryRuntime.archiveCards = list
      return { changed: true, action: 'created', item: incoming }
    }

    const existing = list[index]
    const sourceRange = resolveNarrativeSourceRange(existing, incoming)
    const merged = {
      ...existing,
      ...incoming,
      keywords: mergeStringArrays(existing.keywords, incoming.keywords).slice(0, 12),
      entityRefs: mergeStringArrays(existing.entityRefs, incoming.entityRefs).slice(0, 12),
      sendPriority: Math.max(Number(existing.sendPriority || 0), Number(incoming.sendPriority || 0), 1),
      updatedAt: incoming.updatedAt || Date.now(),
      ...sourceRange
    }
    list[index] = merged
    memoryRuntime.archiveCards = list
    return { changed: true, action: 'updated', item: merged }
  }

  function applyNarrativeArchiveHints(memoryRuntime, archiveHints = [], meta = {}) {
    const safeHints = Array.isArray(archiveHints) ? archiveHints : []
    let archiveCount = 0

    safeHints.forEach((hint) => {
      const normalized = normalizeNarrativeArchiveHint(hint, meta)
      if (!normalized) return

      const eventIndex = (memoryRuntime.eventCards || []).findIndex(item =>
        (normalized.id && item?.id === normalized.id) ||
        (normalized.title && item?.title === normalized.title)
      )

      if (eventIndex < 0) return

      const eventItem = {
        ...memoryRuntime.eventCards[eventIndex],
        status: normalized.status,
        updatedAt: normalized.updatedAt || Date.now()
      }
      memoryRuntime.eventCards[eventIndex] = eventItem

      if (normalized.status === 'archived') {
        const archiveCard = buildNarrativeArchiveCardFromEvent(eventItem, {
          id: eventItem.id,
          arcTitle: eventItem.title,
          title: normalized.title || eventItem.title,
          summary: normalized.summary || eventItem.summary,
          excerpt: normalized.excerpt || eventItem.excerpt || eventItem.summary,
          sendPriority: Math.max(Number(normalized.sendPriority || 0), Number(eventItem.sendPriority || 0), 1),
          memoryVersion: String(normalized.memoryVersion || eventItem.memoryVersion || 'compiled_context_v2'),
          timeSpan: normalized.timeSpan || '',
          updatedAt: normalized.updatedAt || Date.now()
        })
        if (archiveCard) {
          const archiveResult = upsertNarrativeArchiveCard(memoryRuntime, archiveCard)
          if (archiveResult.changed) {
            archiveCount += 1
          }
        }
      }
    })

    return archiveCount
  }

  function getNarrativeItemAgeByCursor(currentCursor = 0, item = null) {
    const safeCursor = Math.max(0, Math.floor(Number(currentCursor) || 0))
    const sourceEndIndex = Number.isFinite(Number(item?.sourceEndIndex))
      ? Math.floor(Number(item.sourceEndIndex))
      : (
          Number.isFinite(Number(item?.sourceStartIndex))
            ? Math.floor(Number(item.sourceStartIndex))
            : -1
        )

    if (sourceEndIndex < 0) return 0
    // cursor 和 sourceEndIndex 均基于原始消息数组索引（玩家+AI各占一条），
    // 除以 2 转换为实际对话轮次，避免老化速度翻倍
    const rawAge = Math.max(0, safeCursor - sourceEndIndex)
    return Math.max(0, Math.floor(rawAge / 2))
  }

  function performAutoColdification(memoryRuntime) {
    if (!memoryRuntime || typeof memoryRuntime !== 'object' || Array.isArray(memoryRuntime)) {
      return {
        changed: false,
        coldifiedEvents: 0,
        archivedEvents: 0,
        archivedThreads: 0,
        expiredStates: 0
      }
    }

    // 禁用所有老化与丢弃机制，保持状态全部常驻保留。
    const result = {
      changed: false,
      coldifiedEvents: 0,
      archivedEvents: 0,
      archivedThreads: 0,
      expiredStates: 0
    }

    return result
  }

  function cloneNarrativeSnapshotValue(value) {
    if (value === null || value === undefined) return value ?? null
    if (typeof value !== 'object') return value
    try {
      return stripProxiesAndClone(value)
    } catch (error) {
      if (Array.isArray(value)) {
        return value.map(item => (item && typeof item === 'object' ? { ...item } : item))
      }
      return { ...value }
    }
  }

  function countNarrativeRuntimeObjects(memoryRuntime) {
    const sceneCount = memoryRuntime?.sceneAnchor ? 1 : 0
    const threadCount = Array.isArray(memoryRuntime?.activeThreads) ? memoryRuntime.activeThreads.length : 0
    const stateCount = Array.isArray(memoryRuntime?.stateSlots) ? memoryRuntime.stateSlots.length : 0
    const relationCount = Array.isArray(memoryRuntime?.relationEdges) ? memoryRuntime.relationEdges.length : 0
    const relationNetworkCount = Array.isArray(memoryRuntime?.relationNetwork) ? memoryRuntime.relationNetwork.length : 0
    const eventCount = Array.isArray(memoryRuntime?.eventCards) ? memoryRuntime.eventCards.length : 0
    const entityCount = Array.isArray(memoryRuntime?.entityCards) ? memoryRuntime.entityCards.length : 0
    const archiveCount = Array.isArray(memoryRuntime?.archiveCards) ? memoryRuntime.archiveCards.length : 0

    return {
      sceneCount,
      threadCount,
      stateCount,
      relationCount,
      relationNetworkCount,
      eventCount,
      entityCount,
      archiveCount,
      totalCount: sceneCount + threadCount + stateCount + relationCount + relationNetworkCount + eventCount + entityCount + archiveCount
    }
  }

  function buildNarrativeCheckpointSnapshot(memoryRuntime, mutation = {}) {
    const counts = countNarrativeRuntimeObjects(memoryRuntime)
    return {
      id: `checkpoint_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      lastIngestCursor: Math.max(0, Math.floor(Number(memoryRuntime?.lastIngestCursor) || 0)),
      mutationCursor: Array.isArray(memoryRuntime?.mutationLog) ? memoryRuntime.mutationLog.length : 0,
      sceneAnchorId: memoryRuntime?.sceneAnchor?.id || '',
      sceneAnchor: memoryRuntime?.sceneAnchor ? cloneNarrativeSnapshotValue(memoryRuntime.sceneAnchor) : null,
      activeThreads: Array.isArray(memoryRuntime?.activeThreads) ? cloneNarrativeSnapshotValue(memoryRuntime.activeThreads) : [],
      stateSlots: Array.isArray(memoryRuntime?.stateSlots) ? cloneNarrativeSnapshotValue(memoryRuntime.stateSlots) : [],
      relationEdges: Array.isArray(memoryRuntime?.relationEdges) ? cloneNarrativeSnapshotValue(memoryRuntime.relationEdges) : [],
      relationNetwork: Array.isArray(memoryRuntime?.relationNetwork) ? cloneNarrativeSnapshotValue(memoryRuntime.relationNetwork) : [],
      eventCards: Array.isArray(memoryRuntime?.eventCards) ? cloneNarrativeSnapshotValue(memoryRuntime.eventCards) : [],
      entityCards: Array.isArray(memoryRuntime?.entityCards) ? cloneNarrativeSnapshotValue(memoryRuntime.entityCards) : [],
      archiveCards: Array.isArray(memoryRuntime?.archiveCards) ? cloneNarrativeSnapshotValue(memoryRuntime.archiveCards) : [],
      activeThreadCount: counts.threadCount,
      stateSlotCount: counts.stateCount,
      relationCount: counts.relationCount,
      relationNetworkCount: counts.relationNetworkCount,
      eventCount: counts.eventCount,
      entityCount: counts.entityCount,
      archiveCount: counts.archiveCount,
      sourceStartIndex: mutation.sourceStartIndex,
      sourceEndIndex: mutation.sourceEndIndex
    }
  }

  function restoreNarrativeCheckpointSnapshot(memoryRuntime, checkpoint = {}) {
    if (!memoryRuntime || !checkpoint || typeof checkpoint !== 'object') return false

    memoryRuntime.sceneAnchor = checkpoint.sceneAnchor ? cloneNarrativeSnapshotValue(checkpoint.sceneAnchor) : null
    memoryRuntime.activeThreads = Array.isArray(checkpoint.activeThreads) ? cloneNarrativeSnapshotValue(checkpoint.activeThreads) : []
    memoryRuntime.stateSlots = Array.isArray(checkpoint.stateSlots) ? cloneNarrativeSnapshotValue(checkpoint.stateSlots) : []
    memoryRuntime.relationEdges = Array.isArray(checkpoint.relationEdges) ? cloneNarrativeSnapshotValue(checkpoint.relationEdges) : []
    memoryRuntime.relationNetwork = Array.isArray(checkpoint.relationNetwork) ? cloneNarrativeSnapshotValue(checkpoint.relationNetwork) : []
    memoryRuntime.eventCards = Array.isArray(checkpoint.eventCards) ? cloneNarrativeSnapshotValue(checkpoint.eventCards) : []
    memoryRuntime.entityCards = Array.isArray(checkpoint.entityCards) ? cloneNarrativeSnapshotValue(checkpoint.entityCards) : []
    memoryRuntime.archiveCards = Array.isArray(checkpoint.archiveCards) ? cloneNarrativeSnapshotValue(checkpoint.archiveCards) : []
    memoryRuntime.lastIngestCursor = Math.max(0, Math.floor(Number(checkpoint.lastIngestCursor) || 0))

    return true
  }

  function appendNarrativeMutation(memoryRuntime, mutation = {}) {
    const nextMutations = Array.isArray(memoryRuntime.mutationLog) ? memoryRuntime.mutationLog.slice() : []
    const mutationRecord = {
      id: `mutation_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
      createdAt: Date.now(),
      ...mutation
    }

    nextMutations.push(mutationRecord)
    memoryRuntime.mutationLog = nextMutations

    const checkpointInterval = Math.max(1, Math.floor(Number(config.value.retention?.checkpointInterval) || 12))
    const shouldCreateCheckpoint = mutationRecord.type === 'ingest_batch' || (nextMutations.length % checkpointInterval === 0)
    if (shouldCreateCheckpoint) {
      const nextCheckpoints = Array.isArray(memoryRuntime.checkpoints) ? memoryRuntime.checkpoints.slice() : []
      nextCheckpoints.push(buildNarrativeCheckpointSnapshot(memoryRuntime, mutationRecord))
      memoryRuntime.checkpoints = nextCheckpoints
    }

    return mutationRecord
  }

  function parseNarrativeIngestPayload(rawContent = '') {
    const directParsed = parseJSON(rawContent)
    if (directParsed && typeof directParsed === 'object' && !Array.isArray(directParsed)) {
      return directParsed
    }

    const fenced = String(rawContent || '').match(/```(?:json)?\s*([\s\S]*?)```/i)
    if (fenced?.[1]) {
      const parsed = parseJSON(fenced[1])
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed
      }
    }

    const objectMatch = String(rawContent || '').match(/\{[\s\S]*\}/)
    if (objectMatch?.[0]) {
      const parsed = parseJSON(objectMatch[0])
      if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) {
        return parsed
      }
    }

    return {}
  }

  function parseNarrativeSummaryPayload(rawContent = '') {
    return parseNarrativeIngestPayload(rawContent)
  }

  function parseNarrativeSourceRangeText(sourceRange = '', fallbackMeta = {}) {
    const text = String(sourceRange || '').trim()
    const matched = text.match(/(\d+)\s*-\s*(\d+)/)
    if (matched) {
      return {
        sourceStartIndex: Math.max(0, Math.floor(Number(matched[1]) || 0)),
        sourceEndIndex: Math.max(0, Math.floor(Number(matched[2]) || 0))
      }
    }

    const single = text.match(/^(\d+)$/)
    if (single) {
      const index = Math.max(0, Math.floor(Number(single[1]) || 0))
      return {
        sourceStartIndex: index,
        sourceEndIndex: index
      }
    }

    return {
      sourceStartIndex: Number.isFinite(Number(fallbackMeta?.sourceStartIndex))
        ? Math.floor(Number(fallbackMeta.sourceStartIndex))
        : undefined,
      sourceEndIndex: Number.isFinite(Number(fallbackMeta?.sourceEndIndex))
        ? Math.floor(Number(fallbackMeta.sourceEndIndex))
        : undefined
    }
  }

  function buildNarrativeGroundingFragments(value = '', maxCount = 12) {
    const text = normalizeNarrativeSearchText(value).replace(/\s+/g, '')
    if (!text) return []
    if (text.length <= 6) return [text]

    const fragments = []
    for (let size = Math.min(6, text.length); size >= 2; size -= 1) {
      for (let index = 0; index <= text.length - size; index += 1) {
        const fragment = text.slice(index, index + size)
        if (!fragment || /^\d+$/.test(fragment)) continue
        fragments.push(fragment)
      }
    }

    return Array.from(new Set(fragments)).slice(0, maxCount)
  }

  function resolveNarrativeItemSourceMeta(item = {}, meta = {}) {
    const parsedRange = parseNarrativeSourceRangeText(item?.sourceRange, meta)
    const sourceText = String(meta?.sourceText || meta?.batchText || '')
    return {
      sourceStartIndex: parsedRange.sourceStartIndex,
      sourceEndIndex: parsedRange.sourceEndIndex,
      sourceText,
      normalizedSourceText: normalizeNarrativeSearchText(sourceText),
      updatedAt: meta.updatedAt || Date.now()
    }
  }

  function hasNarrativeSourceTextSupport(value, meta = {}) {
    const text = normalizeNarrativeSearchText(value)
    const sourceText = normalizeNarrativeSearchText(meta?.normalizedSourceText || meta?.sourceText || meta?.batchText || '')
    if (!text) return false
    if (!sourceText) return true
    if (sourceText.includes(text)) return true

    const fragments = buildNarrativeGroundingFragments(text)
    if (fragments.length === 0) return false

    const matchedCount = fragments.filter(fragment => sourceText.includes(fragment)).length
    return matchedCount >= (text.length >= 10 ? 2 : 1)
  }

  function filterNarrativeStringArrayBySource(values = [], meta = {}, limit = 8) {
    const list = normalizeStringArray(values, { limit: Math.max(limit * 2, limit) })
    if (!meta?.sourceText && !meta?.normalizedSourceText && !meta?.batchText) {
      return list.slice(0, limit)
    }
    return list.filter(value => hasNarrativeSourceTextSupport(value, meta)).slice(0, limit)
  }

  function normalizeNarrativeSummaryPatchItem(item, meta = {}) {
    if (!item || typeof item !== 'object' || Array.isArray(item)) return null

    const title = normalizeNarrativePlayerText(item.title || item.arcTitle || item.name || '', Number.POSITIVE_INFINITY)
    const summary = normalizeNarrativePlayerText(item.summary || item.fact || item.excerpt || title, Number.POSITIVE_INFINITY)
    const excerpt = normalizeNarrativePlayerText(item.excerpt || '', Number.POSITIVE_INFINITY)
    const parsedRange = parseNarrativeSourceRangeText(item.sourceRange, meta)
    const sourceMeta = resolveNarrativeItemSourceMeta(item, meta)
    const id = normalizeNarrativeText(item.id, Number.POSITIVE_INFINITY)
    const keywords = filterNarrativeStringArrayBySource(item?.keywords, sourceMeta, Infinity)

    if (!id && !title && !summary && !excerpt) return null

    return {
      id,
      title,
      summary: summary || excerpt || title || '',
      excerpt,
      keywords,
      sendPriority: Math.round(clampNumber(item.sendPriority ?? item.priority, { fallback: 3, min: 1, max: 5 })),
      memoryVersion: String(item.memoryVersion || item.version || 'compiled_context_v2'),
      sourceStartIndex: parsedRange.sourceStartIndex,
      sourceEndIndex: parsedRange.sourceEndIndex
    }
  }

  function normalizeNarrativeSummaryPayload(payload = {}, meta = {}) {
    const normalize = (arr) => (Array.isArray(arr) ? arr : [])
      .map(item => normalizeNarrativeSummaryPatchItem(item, meta))
      .filter(Boolean)
    return {
      otherCharacterMemories: normalize(payload?.otherCharacterMemories),
      playerMemories: normalize(payload?.playerMemories),
      itemMemories: normalize(payload?.itemMemories),
      // 旧协议兼容读取（仅用于旧存档历史记录容错）
      events: normalize(payload?.events),
      archives: normalize(payload?.archives),
      vectorMemories: normalize(payload?.vectorMemories)
    }
  }

  function isNarrativeSummaryPayloadEmpty(payload = {}) {
    const hasNew = (Array.isArray(payload?.otherCharacterMemories) && payload.otherCharacterMemories.length > 0)
      || (Array.isArray(payload?.playerMemories) && payload.playerMemories.length > 0)
      || (Array.isArray(payload?.itemMemories) && payload.itemMemories.length > 0)
    if (hasNew) return false
    // 旧协议兼容
    const hasOld = (Array.isArray(payload?.events) && payload.events.length > 0)
      || (Array.isArray(payload?.archives) && payload.archives.length > 0)
      || (Array.isArray(payload?.vectorMemories) && payload.vectorMemories.length > 0)
    return !hasOld
  }

  function isNarrativeSourceRangeOverlapping(left = {}, right = {}) {
    const leftStart = Number(left?.sourceStartIndex)
    const leftEnd = Number(left?.sourceEndIndex)
    const rightStart = Number(right?.sourceStartIndex)
    const rightEnd = Number(right?.sourceEndIndex)

    if (
      !Number.isFinite(leftStart) ||
      !Number.isFinite(leftEnd) ||
      !Number.isFinite(rightStart) ||
      !Number.isFinite(rightEnd)
    ) {
      return false
    }

    return !(leftEnd < rightStart || leftStart > rightEnd)
  }

  function findNarrativeSummaryPatchMatchIndex(list = [], patch = {}, options = {}) {
    const safeList = Array.isArray(list) ? list : []
    if (!patch || typeof patch !== 'object') return -1

    const getTitle = typeof options.getTitle === 'function'
      ? options.getTitle
      : (item => item?.title || item?.arcTitle || item?.fact || '')

    if (patch.id) {
      const idIndex = safeList.findIndex(item => String(item?.id || '') === patch.id)
      if (idIndex >= 0) return idIndex
    }

    const patchTitle = normalizeNarrativeSearchText(getTitle(patch))
    if (patchTitle) {
      const exactTitleIndex = safeList.findIndex(item => normalizeNarrativeSearchText(getTitle(item)) === patchTitle)
      if (exactTitleIndex >= 0) return exactTitleIndex

      const fuzzyMatches = safeList
        .map((item, index) => ({
          index,
          title: normalizeNarrativeSearchText(getTitle(item))
        }))
        .filter(({ title }) => title && (title.includes(patchTitle) || patchTitle.includes(title)))

      if (fuzzyMatches.length === 1) {
        return fuzzyMatches[0].index
      }
    }

    const rangeMatches = safeList
      .map((item, index) => ({ index, item }))
      .filter(({ item }) => isNarrativeSourceRangeOverlapping(item, patch))

    if (rangeMatches.length === 1) {
      return rangeMatches[0].index
    }

    if (rangeMatches.length > 1 && patchTitle) {
      const titledRangeMatches = rangeMatches.filter(({ item }) => {
        const itemTitle = normalizeNarrativeSearchText(getTitle(item))
        return itemTitle && (itemTitle.includes(patchTitle) || patchTitle.includes(itemTitle))
      })
      if (titledRangeMatches.length === 1) {
        return titledRangeMatches[0].index
      }
    }

    return -1
  }

  function createNarrativeEventCardFromSummaryPatch(patch, meta = {}) {
    const importance = normalizeVectorFactImportance(patch?.sendPriority, 3)
    const title = patch?.title || patch?.summary || patch?.excerpt || '未命名事件'
    const summary = patch?.summary || patch?.excerpt || title
    const excerpt = normalizeNarrativeText(patch?.excerpt || '', 180)

    return {
      id: patch?.id || buildNarrativeStableId('event', title),
      title,
      summary,
      excerpt,
      sendPriority: Math.round(clampNumber(patch?.sendPriority, { fallback: importance, min: 1, max: 5 })),
      memoryVersion: String(patch?.memoryVersion || 'compiled_context_v2'),
      decisionValue: Number((importance / 5).toFixed(2)),
      importance,
      status: 'hot',
      entityRefs: [],
      locationRefs: [],
      threadRefs: [],
      stateRefs: [],
      timeLabels: [],
      sourceStartIndex: patch?.sourceStartIndex ?? meta.sourceStartIndex,
      sourceEndIndex: patch?.sourceEndIndex ?? meta.sourceEndIndex,
      createdAt: meta.updatedAt || Date.now(),
      updatedAt: meta.updatedAt || Date.now()
    }
  }

  function isNarrativeItemWithinSourceBatch(item, meta = {}) {
    if (!item || typeof item !== 'object') return false
    const batchStart = Number(meta?.sourceStartIndex)
    const batchEnd = Number(meta?.sourceEndIndex)
    const itemStart = Number(item?.sourceStartIndex)
    const itemEnd = Number(item?.sourceEndIndex)

    if (!Number.isFinite(batchStart) || !Number.isFinite(batchEnd)) return false
    if (!Number.isFinite(itemStart) && !Number.isFinite(itemEnd)) return false

    const safeItemStart = Number.isFinite(itemStart) ? itemStart : itemEnd
    const safeItemEnd = Number.isFinite(itemEnd) ? itemEnd : itemStart
    return !(safeItemEnd < batchStart || safeItemStart > batchEnd)
  }

  function buildNarrativeSummaryMemoryItems(memoryRuntime, meta = {}) {
    const runtimeState = getRuntimeState()
    const eventItems = (Array.isArray(memoryRuntime?.eventCards) ? memoryRuntime.eventCards : [])
      .filter(item => isNarrativeItemWithinSourceBatch(item, meta))
      .map(item => ({
        id: item.id,
        title: item.title,
        summary: item.summary,
        excerpt: item.excerpt || '',
        status: item.status,
        importance: item.importance,
        sourceStartIndex: item.sourceStartIndex,
        sourceEndIndex: item.sourceEndIndex
      }))

    const archiveItems = (Array.isArray(memoryRuntime?.archiveCards) ? memoryRuntime.archiveCards : [])
      .filter(item => isNarrativeItemWithinSourceBatch(item, meta))
      .map(item => ({
        id: item.id,
        title: item.title || item.arcTitle,
        summary: item.summary,
        excerpt: item.excerpt || '',
        timeSpan: item.timeSpan || '',
        sourceStartIndex: item.sourceStartIndex,
        sourceEndIndex: item.sourceEndIndex
      }))

    const vectorItems = (Array.isArray(runtimeState?.vectorMemory) ? runtimeState.vectorMemory : [])
      .map((item, index) => normalizeVectorMemoryItem(item, index))
      .filter(Boolean)
      .filter(item => isNarrativeItemWithinSourceBatch(item, meta))
      .map(item => ({
        id: item.id,
        title: item.title,
        summary: item.summary,
        excerpt: item.excerpt || '',
        fact: item.fact,
        importance: item.importance,
        sourceStartIndex: item.sourceStartIndex,
        sourceEndIndex: item.sourceEndIndex
      }))

    return {
      events: eventItems,
      archives: archiveItems,
      vectorMemories: vectorItems
    }
  }

  function applyNarrativeSummaryPayload(memoryRuntime, payload = {}, meta = {}) {
    const result = {
      otherCharacterCount: 0,
      playerCount: 0,
      itemCount: 0,
      // 旧协议兼容计数
      eventCount: 0,
      archiveCount: 0,
      vectorCount: 0
    }

    const normalizedPayload = normalizeNarrativeSummaryPayload(payload, meta)

    // 新三类只计数，不回写到旧对象卡
    result.otherCharacterCount = normalizedPayload.otherCharacterMemories.length
    result.playerCount = normalizedPayload.playerMemories.length
    result.itemCount = normalizedPayload.itemMemories.length

    // 旧协议兼容：仍把旧三类条目回写到对象卡（仅用于旧历史存档重试场景）
    const eventCards = Array.isArray(memoryRuntime?.eventCards) ? memoryRuntime.eventCards.slice() : []
    const archiveCards = Array.isArray(memoryRuntime?.archiveCards) ? memoryRuntime.archiveCards.slice() : []
    const runtimeState = getRuntimeState()
    const vectorMemory = Array.isArray(runtimeState?.vectorMemory) ? runtimeState.vectorMemory.slice() : []

    const eventPatches = normalizedPayload.events

    eventPatches.forEach((patch) => {
      const index = findNarrativeSummaryPatchMatchIndex(eventCards, patch, {
        getTitle: item => item?.title || ''
      })
      if (index < 0) {
        eventCards.push(createNarrativeEventCardFromSummaryPatch(patch, meta))
        result.eventCount += 1
        return
      }
      const existing = eventCards[index]
      eventCards[index] = {
        ...existing,
        title: patch.title || existing.title,
        summary: patch.summary || existing.summary,
        excerpt: patch.excerpt || existing.excerpt || '',
        sendPriority: Math.max(Number(existing.sendPriority || 0), Number(patch.sendPriority || 0), 1),
        memoryVersion: patch.memoryVersion || existing.memoryVersion || 'compiled_context_v2',
        updatedAt: meta.updatedAt || Date.now()
      }
      result.eventCount += 1
    })

    const archivePatches = normalizedPayload.archives

    archivePatches.forEach((patch) => {
      const index = findNarrativeSummaryPatchMatchIndex(archiveCards, patch, {
        getTitle: item => item?.title || item?.arcTitle || ''
      })

      const archiveCard = {
        ...(index >= 0 ? archiveCards[index] : {}),
        id: patch.id || archiveCards[index]?.id || '',
        arcTitle: patch.title || archiveCards[index]?.arcTitle || archiveCards[index]?.title || '',
        title: patch.title || archiveCards[index]?.title || archiveCards[index]?.arcTitle || '',
        summary: patch.summary || archiveCards[index]?.summary || '',
        excerpt: patch.excerpt || archiveCards[index]?.excerpt || '',
        sendPriority: Math.max(Number(archiveCards[index]?.sendPriority || 0), Number(patch.sendPriority || 0), 1),
        memoryVersion: patch.memoryVersion || archiveCards[index]?.memoryVersion || 'compiled_context_v2',
        sourceStartIndex: patch.sourceStartIndex ?? archiveCards[index]?.sourceStartIndex ?? meta.sourceStartIndex,
        sourceEndIndex: patch.sourceEndIndex ?? archiveCards[index]?.sourceEndIndex ?? meta.sourceEndIndex,
        updatedAt: meta.updatedAt || Date.now()
      }

      if (index >= 0) {
        archiveCards[index] = archiveCard
      } else {
        archiveCards.push(archiveCard)
      }
      result.archiveCount += 1
    })

    const vectorPatches = normalizedPayload.vectorMemories

    vectorPatches.forEach((patch) => {
      const index = findNarrativeSummaryPatchMatchIndex(vectorMemory, patch, {
        getTitle: item => item?.title || item?.fact || ''
      })
      if (index < 0) return
      const existing = vectorMemory[index]
      vectorMemory[index] = {
        ...existing,
        title: patch.title || existing.title || normalizeNarrativeText(existing.fact || '', 120),
        summary: patch.summary || existing.summary || existing.fact || '',
        excerpt: patch.excerpt || existing.excerpt || '',
        sendPriority: Math.max(Number(existing.sendPriority || 0), Number(patch.sendPriority || 0), 1),
        memoryVersion: patch.memoryVersion || existing.memoryVersion || 'compiled_context_v2',
        sourceStartIndex: patch.sourceStartIndex ?? existing.sourceStartIndex,
        sourceEndIndex: patch.sourceEndIndex ?? existing.sourceEndIndex
      }
      result.vectorCount += 1
    })

    memoryRuntime.eventCards = eventCards
    memoryRuntime.archiveCards = archiveCards
    if (runtimeState && Array.isArray(runtimeState.vectorMemory)) {
      runtimeState.vectorMemory = vectorMemory
    }

    return result
  }

  function buildNarrativeBatchText(selectedEntries = []) {
    const promptReady = buildPromptReadySelectedEntries(selectedEntries)
    return promptReady
      .map(({ index, msg }, i) => {
        const roleLabel = msg?.role === 'user'
          ? '玩家输入'
          : (msg?.role === 'assistant' ? '剧情输出' : '消息')
        const originalMsg = selectedEntries[i]?.msg
        const layerTime = originalMsg?.gameTime || ''
        const timeTag = layerTime ? ` [时间: ${layerTime}]` : ''
        return `[${roleLabel}#${index + 1}]${timeTag}\n${String(msg?.content || '').trim()}`
      })
      .filter(Boolean)
      .join('\n\n')
  }

  function buildNarrativeIngestMessages(selectedEntries = []) {
    let promptTemplate = String(
      config.value.narrativePromptTemplates?.ingest ||
      createDefaultNarrativePromptTemplates().ingest ||
      ''
    )
    const batchText = buildNarrativeBatchText(selectedEntries)
    const ingestReferenceContext = buildNarrativeIngestReferenceContext(peekNarrativeRuntimeState())
    const ingestReferenceBlock = formatNarrativeIngestReferenceBlock(ingestReferenceContext)
    const scenePatchRulesBlock = buildNarrativeIngestScenePatchRulesBlock()

    if (promptTemplate.includes('{{叙事写入参考}}')) {
      promptTemplate = promptTemplate.replace(/\{\{叙事写入参考\}\}/g, ingestReferenceBlock || '无')
    } else if (ingestReferenceBlock) {
      promptTemplate = promptTemplate.includes('【剧情文本】')
        ? promptTemplate.replace('【剧情文本】', `${ingestReferenceBlock}\n\n【剧情文本】`)
        : `${promptTemplate}\n\n${ingestReferenceBlock}`
    }

    if (!/scenePatch 只记录|【scenePatch 写入约束】/.test(promptTemplate)) {
      promptTemplate = promptTemplate.includes('【剧情文本】')
        ? promptTemplate.replace('【剧情文本】', `${scenePatchRulesBlock}\n\n【剧情文本】`)
        : `${promptTemplate}\n\n${scenePatchRulesBlock}`
    }

    const systemContent = replacePromptVariables(promptTemplate, batchText)
    const userContent = promptTemplate.includes('{{剧情原文}}')
      ? '请输出对象化叙事记忆 JSON。'
      : batchText

    return [
      { role: 'system', content: systemContent },
      { role: 'user', content: userContent }
    ]
  }

  function buildNarrativeSummaryMessages({ batchText = '' } = {}) {
    const promptTemplate = getNarrativeSummaryPromptTemplate()
    const systemContent = replaceNarrativeSummaryPromptVariables(promptTemplate, {
      batchText
    })
    return [
      { role: 'system', content: systemContent },
      { role: 'user', content: '请输出历史摘要保存 JSON。' }
    ]
  }

  function buildNarrativeRetrievePlannerMessages({
    inputText = '',
    recentContext = '',
    compiledNarrativeContext = '',
    compiledNarrativeSections = {},
    semanticAnalysis = null,
    summaryHistory = [],
    memoryCandidates = [],
    _layeredSummaryHistoryText = ''
  } = {}) {
    const promptTemplate = getNarrativeRetrievePlannerPromptTemplate()
    const systemContent = replaceNarrativeRetrievePlannerPromptVariables(promptTemplate, {
      inputText,
      recentContext,
      compiledNarrativeContext,
      compiledNarrativeSections,
      semanticAnalysis,
      summaryHistory,
      memoryCandidates,
      _layeredSummaryHistoryText
    })
    return [
      { role: 'system', content: systemContent },
      { role: 'user', content: '请输出发送前上下文记忆整理 JSON。' }
    ]
  }

  function buildMultiRoundRetrievePlannerMessages({
    inputText = '',
    recentContext = '',
    compiledNarrativeContext = '',
    compiledNarrativeSections = {},
    semanticAnalysis = null,
    summaryHistory = [],
    memoryCandidates = [],
    previousResults = '',
    currentRound = 1,
    maxRounds = 3,
    isFinalRound = false,
    _layeredSummaryHistoryText = ''
  } = {}) {
    const promptTemplate = isFinalRound
      ? getMultiRoundRetrievePlannerFinalPromptTemplate()
      : getMultiRoundRetrievePlannerPromptTemplate()
    const systemContent = replaceNarrativeRetrievePlannerPromptVariables(promptTemplate, {
      inputText,
      recentContext,
      compiledNarrativeContext,
      compiledNarrativeSections,
      semanticAnalysis,
      summaryHistory,
      memoryCandidates,
      previousResults,
      currentRound,
      maxRounds,
      _layeredSummaryHistoryText
    })
    const userPrompt = isFinalRound
      ? '这是最后一轮检索，请整理输出完整的上下文记忆 JSON。'
      : `请输出第 ${currentRound} 轮多轮检索结果 JSON。`
    return [
      { role: 'system', content: systemContent },
      { role: 'user', content: userPrompt }
    ]
  }

  function normalizeNarrativeRetrievePlannerPayload(payload = {}) {
    const safeItems = Array.isArray(payload?.items) ? payload.items : []
    const rawStrategy = String(payload?.strategy || '').trim()
    const strategy = rawStrategy === 'title_to_excerpt'
      ? 'title_to_summary'
      : rawStrategy
    const rawContextMemory = String(
      payload?.contextMemory ||
      payload?.memoryText ||
      payload?.memory ||
      payload?.compiledContextMemory ||
      payload?.context ||
      ''
    ).replace(/\r/g, '').trim()

    const selectedLimit = Number.isFinite(Number(config.value.retrieval?.plannerSelectedLimit))
      ? Math.max(1, Math.floor(Number(config.value.retrieval?.plannerSelectedLimit)))
      : Infinity

    return {
      contextMemory: rawContextMemory,
      summaryIds: normalizeStringArray(
        payload?.summaryIds || payload?.selectedIds || payload?.memoryIds || payload?.ids,
        { limit: selectedLimit }
      ),
      supportingTitles: normalizeStringArray(
        payload?.supportingTitles || payload?.usedTitles || payload?.referenceTitles,
        { limit: selectedLimit }
      ),
      retrievalKeywords: normalizeStringArray(
        payload?.retrievalKeywords || payload?.keywords,
        { limit: Infinity }
      ),
      items: safeItems
        .map((item) => {
          if (!item || typeof item !== 'object' || Array.isArray(item)) return null
          const rawMode = String(item.mode || 'auto').trim().toLowerCase()
          const mode = rawMode === 'excerpt' ? 'summary' : rawMode
          // 当前主输出字段为 title（完整标题）；继续兼容旧字段 titleid / titleId 等
          const title = normalizeNarrativeText(
            item.title || item.name || item.titleid || item.titleId || item.titleID || item.idOrTitle || item.identifier || '',
            Number.POSITIVE_INFINITY
          )
          const titleid = normalizeNarrativeText(
            item.titleid || item.titleId || item.titleID || item.idOrTitle || item.identifier || '',
            Number.POSITIVE_INFINITY
          )
          return {
            titleid,
            id: normalizeNarrativeText(item.id || item.summaryId || item.memoryId || '', 160),
            title,
            mode: ['title', 'summary', 'auto', 'skip'].includes(mode) ? mode : 'auto',
            reason: normalizeNarrativeText(item.reason || '', 180),
            priority: Math.max(1, Math.min(9, Math.floor(Number(item.priority) || 1)))
          }
        })
        .filter(item => item && (item.id || item.title || item.titleid)),
      strategy: ['title_to_summary', 'auto'].includes(strategy)
        ? strategy
        : 'auto',
      notes: normalizeNarrativeText(payload?.notes || payload?.reason || '', 240)
    }
  }

  function buildNarrativeRetrieveCandidateFingerprint(item = {}) {
    return {
      title: normalizeNarrativeSearchText(item?.title || ''),
      summary: normalizeNarrativeSearchText(item?.summary || ''),
      excerpt: normalizeNarrativeSearchText(item?.excerpt || ''),
      sourceStartIndex: Number.isFinite(Number(item?.sourceStartIndex)) ? Math.floor(Number(item.sourceStartIndex)) : null,
      sourceEndIndex: Number.isFinite(Number(item?.sourceEndIndex)) ? Math.floor(Number(item.sourceEndIndex)) : null
    }
  }

  function isNarrativeRetrieveCandidateDuplicate(left = {}, right = {}) {
    const leftFinger = buildNarrativeRetrieveCandidateFingerprint(left)
    const rightFinger = buildNarrativeRetrieveCandidateFingerprint(right)

    const sameTitle = leftFinger.title && rightFinger.title && (
      leftFinger.title === rightFinger.title ||
      leftFinger.title.includes(rightFinger.title) ||
      rightFinger.title.includes(leftFinger.title)
    )

    const sameSummary = leftFinger.summary && rightFinger.summary && (
      leftFinger.summary === rightFinger.summary ||
      leftFinger.summary.includes(rightFinger.summary) ||
      rightFinger.summary.includes(leftFinger.summary)
    )

    const sameExcerpt = leftFinger.excerpt && rightFinger.excerpt && (
      leftFinger.excerpt === rightFinger.excerpt ||
      leftFinger.excerpt.includes(rightFinger.excerpt) ||
      rightFinger.excerpt.includes(leftFinger.excerpt)
    )

    const rangeOverlap = Number.isFinite(leftFinger.sourceStartIndex) &&
      Number.isFinite(leftFinger.sourceEndIndex) &&
      Number.isFinite(rightFinger.sourceStartIndex) &&
      Number.isFinite(rightFinger.sourceEndIndex) &&
      !(leftFinger.sourceEndIndex < rightFinger.sourceStartIndex || leftFinger.sourceStartIndex > rightFinger.sourceEndIndex)

    return sameTitle || sameSummary || sameExcerpt || (rangeOverlap && (sameTitle || sameSummary))
  }

  function getNarrativeRetrieveCandidateSourcePriority(item = {}) {
    const source = String(item?.source || '')
    if (source.startsWith('hot_compiled_')) return 500
    if (source.startsWith('compiled_')) return 430
    if (source.startsWith('summary_history_')) return 340
    if (source.startsWith('vector_memory')) return 260
    return 120
  }

  function choosePreferredNarrativeRetrieveCandidate(left = {}, right = {}) {
    const leftSourcePriority = getNarrativeRetrieveCandidateSourcePriority(left)
    const rightSourcePriority = getNarrativeRetrieveCandidateSourcePriority(right)
    if (rightSourcePriority !== leftSourcePriority) {
      return rightSourcePriority > leftSourcePriority ? right : left
    }

    if (Number(right?.sendPriority || 0) !== Number(left?.sendPriority || 0)) {
      return Number(right?.sendPriority || 0) > Number(left?.sendPriority || 0) ? right : left
    }

    if (Number(right?.score || 0) !== Number(left?.score || 0)) {
      return Number(right?.score || 0) > Number(left?.score || 0) ? right : left
    }

    const leftContentLength = String(left?.excerpt || left?.summary || left?.title || '').length
    const rightContentLength = String(right?.excerpt || right?.summary || right?.title || '').length
    return rightContentLength > leftContentLength ? right : left
  }

  function buildNarrativeRetrieveCandidates({
    compiledNarrativeContextResult = null,
    retrievedMemories = [],
    narrativeQueryPackage = {},
    recentContext = ''
  } = {}) {
    const candidates = []
    const sections = compiledNarrativeContextResult?.sections || {}
    const meta = compiledNarrativeContextResult?.meta || {}
    const hotThreadIds = new Set(Array.isArray(meta?.hotThreadIds) ? meta.hotThreadIds : [])
    const hotStateIds = new Set(Array.isArray(meta?.hotStateIds) ? meta.hotStateIds : [])
    const hotRelationIds = new Set(Array.isArray(meta?.hotRelationIds) ? meta.hotRelationIds : [])

    const buildCandidateSummary = (kind, item = {}, fallbackTitle = '') => {
      if (kind === 'state') {
        return normalizeNarrativeText(
          item?.summary || `${item?.scopeId || item?.scopeType || '对象'}｜${item?.slotType || '状态'}：${item?.value || ''}` || fallbackTitle,
          Number.POSITIVE_INFINITY
        )
      }
      if (kind === 'relation') {
        return normalizeNarrativeText(
          item?.summary || `${item?.sourceEntityId || '未知'} -> ${item?.targetEntityId || '未知'}：${item?.stance || item?.relationType || '关系'}`,
          Number.POSITIVE_INFINITY
        )
      }
      if (kind === 'entity') {
        const statusText = Array.isArray(item?.currentStatus) ? item.currentStatus.join('；') : ''
        return normalizeNarrativeText(
          item?.summary || statusText || item?.currentStance || fallbackTitle,
          Number.POSITIVE_INFINITY
        )
      }
      return normalizeNarrativeText(item?.summary || item?.fact || fallbackTitle, Number.POSITIVE_INFINITY)
    }

    const pushCandidate = (kind, title, item = {}, extra = {}) => {
      const safeTitle = normalizeNarrativeText(
        title || item?.title || item?.name || item?.arcTitle || item?.fact || '',
        Number.POSITIVE_INFINITY
      )
      if (!safeTitle) return

      const summary = buildCandidateSummary(kind, item, safeTitle)
      const fullSummary = buildNarrativeItemSearchText(item, kind) || summary || safeTitle
      const excerpt = normalizeNarrativeText(
        item?.excerpt || fullSummary || item?.fact || safeTitle,
        Number.POSITIVE_INFINITY
      )
      const isHot = extra.isHot === true
      const baseSource = String(extra.source || kind)
      const keywords = normalizeStringArray([
        ...(Array.isArray(item?.keywords) ? item.keywords : []),
        ...(Array.isArray(item?.matchedKeywords) ? item.matchedKeywords : []),
        ...(Array.isArray(item?.retrievalKeywords) ? item.retrievalKeywords : []),
        ...(Array.isArray(item?.entityRefs) ? item.entityRefs : []),
        ...(Array.isArray(item?.entities) ? item.entities : [])
      ], { limit: Infinity })
      const content = normalizeNarrativeText([
        fullSummary,
        keywords.length > 0 ? `关键词：${keywords.join('、')}` : '',
        Array.isArray(item?.matchedKeywords) && item.matchedKeywords.length > 0 ? `命中关键词：${item.matchedKeywords.join('、')}` : '',
        typeof item?.keywordCoverage === 'number' && item.keywordCoverage > 0 ? `关键词覆盖率：${Math.round(item.keywordCoverage * 100)}%` : ''
      ].filter(Boolean).join('\n'), Number.POSITIVE_INFINITY)

      candidates.push({
        kind,
        type: String(extra.type || item?.type || kind),
        id: String(item?.id || extra.id || safeTitle),
        title: safeTitle,
        summary,
        excerpt,
        content,
        keywords,
        retrievalKeywords: normalizeStringArray(item?.retrievalKeywords, { limit: Infinity }),
        matchedKeywords: normalizeStringArray(item?.matchedKeywords, { limit: Infinity }),
        keywordCoverage: clampNumber(item?.keywordCoverage, { fallback: 0, min: 0, max: 1 }),
        keywordStrongHit: item?.keywordStrongHit === true,
        sendPriority: Math.max(1, Math.min(5, Math.floor(Number(item?.sendPriority || item?.importance || extra.sendPriority || 3) || 3))),
        source: isHot ? `hot_${baseSource}` : baseSource,
        score: Number(extra.score || 0) + (isHot ? 0.35 : 0) + (item?.keywordStrongHit === true ? 1 : 0),
        sourceStartIndex: Number.isFinite(Number(item?.sourceStartIndex)) ? Math.floor(Number(item.sourceStartIndex)) : null,
        sourceEndIndex: Number.isFinite(Number(item?.sourceEndIndex)) ? Math.floor(Number(item.sourceEndIndex)) : null
      })
    }

    ;(Array.isArray(sections.events) ? sections.events : []).forEach((item) => {
      pushCandidate('event', item?.title, item, { source: 'compiled_event' })
    })
    ;(Array.isArray(sections.archives) ? sections.archives : []).forEach((item) => {
      pushCandidate('archive', item?.title || item?.arcTitle, item, { source: 'compiled_archive' })
    })
    ;(Array.isArray(sections.threads) ? sections.threads : []).forEach((item) => {
      pushCandidate('thread', item?.title, item, {
        source: 'compiled_thread',
        isHot: hotThreadIds.has(item?.id)
      })
    })
    ;(Array.isArray(sections.states) ? sections.states : []).forEach((item) => {
      pushCandidate('state', `${item?.scopeId || item?.scopeType || '状态'}-${item?.slotType || 'slot'}`, item, {
        source: 'compiled_state',
        isHot: hotStateIds.has(item?.id)
      })
    })
    ;(Array.isArray(sections.relations) ? sections.relations : []).forEach((item) => {
      pushCandidate('relation', `${item?.sourceEntityId || '未知'}-${item?.targetEntityId || '未知'}-${item?.relationType || '关系'}`, item, {
        source: 'compiled_relation',
        isHot: hotRelationIds.has(item?.id)
      })
    })
    ;(Array.isArray(sections.entities) ? sections.entities : []).forEach((item) => {
      pushCandidate('entity', item?.name || item?.title, item, { source: 'compiled_entity' })
    })
    ;(Array.isArray(retrievedMemories) ? retrievedMemories : []).forEach((item) => {
      pushCandidate('vector', item?.title || item?.fact, item, {
        source: 'vector_memory',
        score: Number(item?.finalScore || item?.roughScore || 0),
        sendPriority: item?.sendPriority || item?.importance || 3
      })
    })

    const deduped = []
    candidates.forEach((item) => {
      const existingIndex = deduped.findIndex(existing => isNarrativeRetrieveCandidateDuplicate(existing, item))
      if (existingIndex < 0) {
        deduped.push(item)
        return
      }
      deduped[existingIndex] = choosePreferredNarrativeRetrieveCandidate(deduped[existingIndex], item)
    })

    const rawPlannerCandidateLimit = Number(config.value.retrieval?.plannerCandidateLimit)
    const plannerCandidateLimit = (Number.isFinite(rawPlannerCandidateLimit) && rawPlannerCandidateLimit > 0)
      ? Math.floor(rawPlannerCandidateLimit)
      : 200
    const rawPlannerTitleOnlyLimit = Number(config.value.retrieval?.plannerTitleOnlyLimit)
    const plannerTitleOnlyUnlimited = !Number.isFinite(rawPlannerTitleOnlyLimit) || rawPlannerTitleOnlyLimit < 0
    const plannerTitleOnlyLimit = plannerTitleOnlyUnlimited
      ? Infinity
      : Math.max(0, Math.floor(rawPlannerTitleOnlyLimit))

    const sorted = deduped
      .sort((left, right) => {
        const rightSourcePriority = getNarrativeRetrieveCandidateSourcePriority(right)
        const leftSourcePriority = getNarrativeRetrieveCandidateSourcePriority(left)
        if (rightSourcePriority !== leftSourcePriority) {
          return rightSourcePriority - leftSourcePriority
        }
        if (Number(right.sendPriority) !== Number(left.sendPriority)) {
          return Number(right.sendPriority) - Number(left.sendPriority)
        }
        if (Number(right.score) !== Number(left.score)) {
          return Number(right.score) - Number(left.score)
        }
        return String(left.title).localeCompare(String(right.title), 'zh-CN')
      })

    const fullItems = sorted.slice(0, plannerCandidateLimit)
    const titleOnlyItems = sorted.slice(plannerCandidateLimit, plannerTitleOnlyUnlimited ? undefined : plannerCandidateLimit + plannerTitleOnlyLimit)
      .map((item) => {
        const titleOnlyItem = {
          ...item,
          summary: '',
          excerpt: '',
          titleOnly: true
        }
        Object.defineProperties(titleOnlyItem, {
          __localSummary: {
            value: String(item?.summary || ''),
            enumerable: false,
            configurable: true
          },
          __localExcerpt: {
            value: String(item?.excerpt || ''),
            enumerable: false,
            configurable: true
          }
        })
        return titleOnlyItem
      })

    return {
      query: normalizeNarrativeQueryPackage(narrativeQueryPackage),
      recentContext: normalizeNarrativeText(recentContext, 600),
      items: [...fullItems, ...titleOnlyItems]
    }
  }

  function resolveNarrativePlannerMode(candidate = {}, requestedMode = 'auto', configOptions = {}) {
    const defaultModeMap = {
      thread: 'summary',
      state: 'summary',
      relation: 'summary',
      entity: 'summary',
      event: 'summary',
      archive: 'summary',
      vector: 'summary'
    }

    let resolvedMode = requestedMode || 'auto'
    if (resolvedMode === 'excerpt') resolvedMode = 'summary'

    const rawStrategy = configOptions.titleReplacementStrategy || 'title_to_summary'
    const strategy = rawStrategy === 'title_to_excerpt' ? 'title_to_summary' : rawStrategy
    const autoReplaceEnabled = configOptions.autoReplaceEnabled !== false

    if (resolvedMode === 'skip') return 'skip'
    if (resolvedMode === 'auto') {
      resolvedMode = defaultModeMap[candidate?.kind] || (strategy === 'title_to_summary' ? 'summary' : 'summary')
    }

    if (resolvedMode === 'title' && autoReplaceEnabled) {
      resolvedMode = defaultModeMap[candidate?.kind] || (strategy === 'title_to_summary' ? 'summary' : 'summary')
    }

    if (resolvedMode === 'excerpt') {
      resolvedMode = 'summary'
    }

    return resolvedMode
  }

  function resolveNarrativePlannerContent(candidate = {}, resolvedMode = 'summary') {
    const localSummary = typeof candidate?.__localSummary === 'string'
      ? candidate.__localSummary
      : ''
    const localExcerpt = typeof candidate?.__localExcerpt === 'string'
      ? candidate.__localExcerpt
      : ''

    if (resolvedMode === 'title') {
      return candidate?.title || localSummary || localExcerpt || candidate?.summary || candidate?.excerpt || ''
    }
    return localSummary || localExcerpt || candidate?.summary || candidate?.excerpt || candidate?.title || ''
  }

  // 同层楼内的记忆排序：物品记忆 > 角色记忆 > 玩家记忆
  // 数字越小越靠上，未识别类别置最末
  function getNarrativeMemoryKindOrder(item = {}) {
    const kind = String(item?.kind || item?.type || '').toLowerCase()
    const source = String(item?.source || '').toLowerCase()
    // 物品类
    if (kind === 'item' || kind === 'compiled_item' || source.includes('item')) return 1
    // 角色类（包含 entity / character / relation / otherCharacter / state / thread 等围绕角色的记忆）
    if (
      kind === 'othercharacter' || kind === 'character' || kind === 'entity' ||
      kind === 'relation' || kind === 'state' || kind === 'thread' ||
      source.includes('entity') || source.includes('relation') || source.includes('thread') ||
      source.includes('state') || source.includes('character')
    ) return 2
    // 玩家本层摘要类（playerMemories / event / archive / vector / 其他无法归类的均落到玩家层）
    return 3
  }

  function sortNarrativeRetrieveItemsChronologically(items = []) {
    return [...(Array.isArray(items) ? items : [])]
      .filter(Boolean)
      .sort((left, right) => {
        // 一级：按楼层（sourceStartIndex 越小越靠前 / 越靠上）
        const leftStart = Number.isFinite(Number(left?.sourceStartIndex))
          ? Number(left.sourceStartIndex)
          : Number.POSITIVE_INFINITY
        const rightStart = Number.isFinite(Number(right?.sourceStartIndex))
          ? Number(right.sourceStartIndex)
          : Number.POSITIVE_INFINITY
        if (leftStart !== rightStart) {
          return leftStart - rightStart
        }

        const leftEnd = Number.isFinite(Number(left?.sourceEndIndex))
          ? Number(left.sourceEndIndex)
          : leftStart
        const rightEnd = Number.isFinite(Number(right?.sourceEndIndex))
          ? Number(right.sourceEndIndex)
          : rightStart
        if (leftEnd !== rightEnd) {
          return leftEnd - rightEnd
        }

        // 二级：同层内按 物品记忆 / 角色记忆 / 玩家记忆 顺序排序
        const leftKindOrder = getNarrativeMemoryKindOrder(left)
        const rightKindOrder = getNarrativeMemoryKindOrder(right)
        if (leftKindOrder !== rightKindOrder) {
          return leftKindOrder - rightKindOrder
        }

        if (Number(left?.plannerPriority || 0) !== Number(right?.plannerPriority || 0)) {
          return Number(left?.plannerPriority || 0) - Number(right?.plannerPriority || 0)
        }

        return String(left?.title || '').localeCompare(String(right?.title || ''), 'zh-CN')
      })
  }

  function applyNarrativeRetrievePlannerSelection(candidates = [], plannerPayload = {}, configOptions = {}) {
    const safeCandidates = Array.isArray(candidates) ? candidates : []
    const planner = normalizeNarrativeRetrievePlannerPayload(plannerPayload)
    const titleMap = new Map(
      safeCandidates.map(item => [String(item?.title || '').trim(), item]).filter(([title]) => title)
    )
    const idMap = new Map(
      safeCandidates
        .map(item => [normalizeNarrativeSearchText(item?.id || ''), item])
        .filter(([id]) => id)
    )

    const selectedItems = []
    const selectedTitleSet = new Set()
    const selectedIdSet = new Set()
    const selectedContentSet = new Set()
    const rawStrategy = planner.strategy || configOptions.titleReplacementStrategy || 'auto'
    const strategy = rawStrategy === 'title_to_excerpt' ? 'title_to_summary' : rawStrategy
    const maxSelectedItems = Number.isFinite(Number(configOptions.maxSelectedItems))
      ? Math.max(1, Math.floor(Number(configOptions.maxSelectedItems)))
      : Number.isFinite(Number(config.value.retrieval?.plannerSelectedLimit))
        ? Math.max(1, Math.floor(Number(config.value.retrieval?.plannerSelectedLimit)))
        : Infinity

    planner.items.forEach((item) => {
      if (selectedItems.length >= maxSelectedItems) return
      const titleid = String(item?.titleid || '').trim()
      const idQuery = item?.id || titleid
      const titleQuery = item?.title || titleid
      const matchedById = idQuery
        ? idMap.get(normalizeNarrativeSearchText(idQuery))
        : null
      const matchedByTitle = titleQuery
        ? titleMap.get(String(titleQuery || '').trim())
        : null
      const matched = matchedById || matchedByTitle
      if (!matched) return
      if (item.mode === 'skip') return
      if (selectedTitleSet.has(matched.title)) return
      if (matched?.id && selectedIdSet.has(String(matched.id))) return

      const resolvedMode = resolveNarrativePlannerMode(matched, item.mode || 'auto', configOptions)
      if (resolvedMode === 'skip') return

      const content = resolveNarrativePlannerContent(matched, resolvedMode)
      const contentKey = normalizeNarrativeSearchText(content)
      if (contentKey && selectedContentSet.has(contentKey)) return

      selectedItems.push({
        ...matched,
        requestedMode: item.mode || 'auto',
        resolvedMode,
        plannerReason: item.reason || '',
        plannerPriority: item.priority || 1,
        content
      })
      selectedTitleSet.add(matched.title)
      if (matched?.id) selectedIdSet.add(String(matched.id))
      if (contentKey) selectedContentSet.add(contentKey)
    })

    if (selectedItems.length === 0) {
      safeCandidates.slice(0, maxSelectedItems).forEach((item) => {
        if (selectedTitleSet.has(item.title)) return
        if (item?.id && selectedIdSet.has(String(item.id))) return

        const resolvedMode = resolveNarrativePlannerMode(item, 'auto', {
          ...configOptions,
          titleReplacementStrategy: strategy
        })
        const content = resolveNarrativePlannerContent(item, resolvedMode)
        const contentKey = normalizeNarrativeSearchText(content)
        if (contentKey && selectedContentSet.has(contentKey)) return

        selectedItems.push({
          ...item,
          requestedMode: 'fallback',
          resolvedMode,
          plannerReason: '规划器未命中，已按本地后备策略注入',
          plannerPriority: 9,
          content
        })
        selectedTitleSet.add(item.title)
        if (item?.id) selectedIdSet.add(String(item.id))
        if (contentKey) selectedContentSet.add(contentKey)
      })
    }

    return {
      strategy,
      items: sortNarrativeRetrieveItemsChronologically(selectedItems)
    }
  }

  function extractNarrativeSummaryHistoryItemsFromRecord(record = {}) {
    const payload = record?.payload && typeof record.payload === 'object' && !Array.isArray(record.payload)
      ? record.payload
      : {}
    const items = []

    const pushHistoryItem = (kind, item = {}) => {
      const title = normalizeNarrativeText(
        item?.title || item?.arcTitle || item?.name || item?.fact || item?.summary || '',
        Number.POSITIVE_INFINITY
      )
      const summary = normalizeNarrativeText(
        item?.summary || item?.excerpt || item?.fact || title,
        Number.POSITIVE_INFINITY
      )
      if (!title && !summary) return

      const explicitId = String(item?.id || '').trim()
      const fallbackId = buildNarrativeStableId(
        'summary_ref',
        kind,
        record?.id || `${record?.savedAt || 'history'}`,
        title || summary || 'item'
      )
      const keywords = normalizeStringArray([
        ...(Array.isArray(item?.keywords) ? item.keywords : []),
        ...(Array.isArray(record?.keywords) && record.keywords.length > 0
          ? record.keywords
          : extractNarrativeSummaryRecordKeywords(record))
      ], { limit: Infinity })
      const entityRefs = normalizeStringArray([
        ...(Array.isArray(item?.entityRefs) ? item.entityRefs : []),
        ...(Array.isArray(item?.entities) ? item.entities : [])
      ], { limit: Infinity })
      const content = normalizeNarrativeText([
        summary || title,
        keywords.length > 0 ? `关键词：${keywords.join('、')}` : ''
      ].filter(Boolean).join('\n'), Number.POSITIVE_INFINITY)

      items.push({
        kind,
        type: kind,
        id: explicitId || fallbackId,
        title: title || summary,
        summary: summary || title,
        excerpt: normalizeNarrativeText(item?.excerpt || summary || '', Number.POSITIVE_INFINITY),
        content,
        keywords,
        entityRefs,
        sendPriority: Math.round(clampNumber(item?.sendPriority ?? item?.priority, { fallback: 3, min: 1, max: 5 })),
        source: `summary_history_${kind}`,
        score: Number(record?.savedAt || 0),
        sourceStartIndex: Number.isFinite(Number(item?.sourceStartIndex))
          ? Math.floor(Number(item.sourceStartIndex))
          : (
              Number.isFinite(Number(record?.sourceStartIndex))
                ? Math.floor(Number(record.sourceStartIndex))
                : null
            ),
        sourceEndIndex: Number.isFinite(Number(item?.sourceEndIndex))
          ? Math.floor(Number(item.sourceEndIndex))
          : (
              Number.isFinite(Number(record?.sourceEndIndex))
                ? Math.floor(Number(record.sourceEndIndex))
                : null
            )
      })
    }

    // 新三类
    ;(Array.isArray(payload?.otherCharacterMemories) ? payload.otherCharacterMemories : []).forEach(item => pushHistoryItem('otherCharacter', item))
    ;(Array.isArray(payload?.playerMemories) ? payload.playerMemories : []).forEach(item => pushHistoryItem('player', item))
    ;(Array.isArray(payload?.itemMemories) ? payload.itemMemories : []).forEach(item => pushHistoryItem('item', item))
    // 旧三类兼容读取
    ;(Array.isArray(payload?.events) ? payload.events : []).forEach(item => pushHistoryItem('event', item))
    ;(Array.isArray(payload?.archives) ? payload.archives : []).forEach(item => pushHistoryItem('archive', item))
    ;(Array.isArray(payload?.vectorMemories) ? payload.vectorMemories : []).forEach(item => pushHistoryItem('vector', item))

    return items
  }


  function buildNarrativeSummaryHistoryReferenceItems(memoryRuntime) {
    const history = Array.isArray(memoryRuntime?.summarySaveHistory)
      ? memoryRuntime.summarySaveHistory
      : []

    return history
      .filter(record => record && typeof record === 'object' && !Array.isArray(record) && record.status !== 'error')
      .map(record => createNarrativeSummarySaveRecord(record))
      .sort((left, right) => {
        const leftEnd = Number.isFinite(Number(left?.sourceEndIndex)) ? Number(left.sourceEndIndex) : -1
        const rightEnd = Number.isFinite(Number(right?.sourceEndIndex)) ? Number(right.sourceEndIndex) : -1
        if (rightEnd !== leftEnd) return rightEnd - leftEnd
        return Number(right?.savedAt || 0) - Number(left?.savedAt || 0)
      })
      .flatMap(record => extractNarrativeSummaryHistoryItemsFromRecord(record))
      .filter(Boolean)
  }

  function resolveNarrativePlannerSummaryIds(summaryIds = [], candidateItems = [], summaryHistoryItems = []) {
    const selectedLimit = Number.isFinite(Number(config.value.retrieval?.plannerSelectedLimit))
      ? Math.max(1, Math.floor(Number(config.value.retrieval?.plannerSelectedLimit)))
      : Infinity
    const normalizedIds = normalizeStringArray(summaryIds, { limit: selectedLimit })
    if (normalizedIds.length === 0) return []

    const candidateIdMap = new Map(
      (Array.isArray(candidateItems) ? candidateItems : [])
        .map(item => [normalizeNarrativeSearchText(item?.id || ''), item])
        .filter(([id]) => id)
    )
    const summaryHistoryIdMap = new Map(
      (Array.isArray(summaryHistoryItems) ? summaryHistoryItems : [])
        .map(item => [normalizeNarrativeSearchText(item?.id || ''), item])
        .filter(([id]) => id)
    )

    const selectedItems = []
    const selectedIdSet = new Set()
    const selectedContentSet = new Set()

    normalizedIds.forEach((rawId) => {
      const normalizedId = normalizeNarrativeSearchText(rawId)
      if (!normalizedId) return

      const matched = candidateIdMap.get(normalizedId) || summaryHistoryIdMap.get(normalizedId)
      if (!matched) return

      const matchedId = String(matched?.id || '').trim()
      if (matchedId && selectedIdSet.has(matchedId)) return

      const content = resolveNarrativePlannerContent(matched, 'summary')
      const contentKey = normalizeNarrativeSearchText(content)
      if (contentKey && selectedContentSet.has(contentKey)) return

      selectedItems.push({
        ...matched,
        requestedMode: 'summary_id',
        resolvedMode: 'summary',
        plannerReason: '按摘要ID命中',
        plannerPriority: 1,
        content
      })
      if (matchedId) selectedIdSet.add(matchedId)
      if (contentKey) selectedContentSet.add(contentKey)
    })

    return selectedItems
  }

  async function planNarrativeRetrieveInjection({
    queryPackage = {},
    recentContext = '',
    compiledNarrativeContextResult = null,
    retrievedMemories = [],
    semanticAnalysis = null,
    recentWindowStartIndex = null
  } = {}) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    const normalizedQuery = normalizeNarrativeQueryPackage(queryPackage)
    const plannerEnabled = config.value.retrieval?.plannerEnabled !== false
    const normalizedRecentWindowStartIndex = Number.isFinite(Number(recentWindowStartIndex))
      ? Math.max(0, Math.floor(Number(recentWindowStartIndex)))
      : null
    const compiledNarrativeContext = String(compiledNarrativeContextResult?.compiledText || '').trim()
    const candidatePackage = buildNarrativeRetrieveCandidates({
      compiledNarrativeContextResult,
      retrievedMemories,
      narrativeQueryPackage: normalizedQuery,
      recentContext
    })
    const summaryHistoryItems = buildNarrativeSummaryHistoryReferenceItems(memoryRuntime)
    const availablePlannerCandidates = (() => {
      const merged = Array.isArray(candidatePackage.items) ? candidatePackage.items.slice() : []

      const rawPlannerCandidateLimit = Number(config.value.retrieval?.plannerCandidateLimit)
      const plannerCandidateLimit = (Number.isFinite(rawPlannerCandidateLimit) && rawPlannerCandidateLimit > 0)
        ? Math.floor(rawPlannerCandidateLimit)
        : 200
      const rawPlannerTitleOnlyLimit = Number(config.value.retrieval?.plannerTitleOnlyLimit)
      const plannerTitleOnlyUnlimited = !Number.isFinite(rawPlannerTitleOnlyLimit) || rawPlannerTitleOnlyLimit < 0
      if (plannerTitleOnlyUnlimited) return merged
      return merged.slice(0, plannerCandidateLimit + Math.max(0, Math.floor(rawPlannerTitleOnlyLimit)))
    })()

    const plannerSelectedLimit = Number.isFinite(Number(config.value.retrieval?.plannerSelectedLimit))
      ? Math.max(1, Math.floor(Number(config.value.retrieval?.plannerSelectedLimit)))
      : Infinity

    const stripKeywordLines = (text) => {
      return String(text || '').split('\n').filter(line => {
        const trimmed = line.trim()
        return !(/^关键词[：:]/.test(trimmed))
          && !(/^命中关键词[：:]/.test(trimmed))
          && !(/^检索关键词[：:]/.test(trimmed))
          && !(/^关键词覆盖率[：:]/.test(trimmed))
      }).join('\n').trim()
    }

    const buildLocalContextMemory = (selectedItems = []) => {
      const safeItems = sortNarrativeRetrieveItemsChronologically(
        Array.isArray(selectedItems) ? selectedItems : []
      ).slice(0, plannerSelectedLimit === Infinity ? undefined : plannerSelectedLimit)

      if (safeItems.length === 0) return ''

      const sections = safeItems
        .map((item) => {
          const title = String(item?.title || '').trim()
          const rawContent = String(item?.content || item?.summary || item?.excerpt || item?.fact || '').trim()
          const content = stripKeywordLines(rawContent)
          if (!title && !content) return ''
          if (title && content) return `【${title}】\n${content}`
          return title || content
        })
        .filter(Boolean)

      return sections.length > 0
        ? `[整理后的上下文记忆]\n\n${sections.join('\n\n')}`
        : ''
    }

    const resolveSelectedItems = (plannerPayload = {}) => {
      const bySummaryIds = resolveNarrativePlannerSummaryIds(
        plannerPayload.summaryIds,
        availablePlannerCandidates,
        summaryHistoryItems
      )
      if (bySummaryIds.length > 0) {
        return {
          strategy: 'summary_ids',
          items: sortNarrativeRetrieveItemsChronologically(bySummaryIds)
        }
      }

      const supportingTitleSet = new Set(
        (Array.isArray(plannerPayload.supportingTitles) ? plannerPayload.supportingTitles : [])
          .map(title => normalizeNarrativeSearchText(title))
          .filter(Boolean)
      )
      const plannerSelectableItems = [...availablePlannerCandidates, ...summaryHistoryItems]
      const bySupportingTitles = supportingTitleSet.size > 0
        ? plannerSelectableItems.filter(item => supportingTitleSet.has(normalizeNarrativeSearchText(item?.title || '')))
        : []

      if (bySupportingTitles.length > 0) {
        return {
          strategy: 'supporting_titles',
          items: sortNarrativeRetrieveItemsChronologically(bySupportingTitles)
        }
      }

      if (Array.isArray(plannerPayload.items) && plannerPayload.items.length > 0) {
        return applyNarrativeRetrievePlannerSelection(plannerSelectableItems, plannerPayload, {
          titleReplacementStrategy: config.value.protocol?.titleReplacementStrategy || 'title_to_summary',
          plannerReturnsTitlesOnly: config.value.retrieval?.plannerReturnsTitlesOnly !== false,
          autoReplaceEnabled: config.value.retrieval?.plannerAutoReplaceEnabled !== false
        })
      }

      return {
        strategy: 'local_context_memory',
        items: sortNarrativeRetrieveItemsChronologically(availablePlannerCandidates).slice(
          0,
          plannerSelectedLimit === Infinity ? undefined : plannerSelectedLimit
        )
      }
    }

    const buildCompiledNarrativeSectionsSnapshot = (result = null) => {
      const sections = result?.sections || {}
      const compiledMeta = result?.meta || {}
      const hotThreadIds = new Set(Array.isArray(compiledMeta?.hotThreadIds) ? compiledMeta.hotThreadIds : [])
      const hotStateIds = new Set(Array.isArray(compiledMeta?.hotStateIds) ? compiledMeta.hotStateIds : [])
      const hotRelationIds = new Set(Array.isArray(compiledMeta?.hotRelationIds) ? compiledMeta.hotRelationIds : [])

      return {
        scene: Array.isArray(sections.scene) && sections.scene[0]
          ? {
              timeLabel: sections.scene[0]?.timeLabel || '',
              locationLabel: sections.scene[0]?.locationLabel || '',
              presentEntities: normalizeStringArray(sections.scene[0]?.presentEntities, { limit: 8 }),
              immediateGoal: sections.scene[0]?.immediateGoal || '',
              immediateRisk: sections.scene[0]?.immediateRisk || ''
            }
          : null,
        hotThreads: (Array.isArray(sections.threads) ? sections.threads : [])
          .filter(item => hotThreadIds.has(item?.id))
          .map(item => item?.title || item?.summary || '')
          .filter(Boolean)
          .slice(0, 6),
        hotStates: (Array.isArray(sections.states) ? sections.states : [])
          .filter(item => hotStateIds.has(item?.id))
          .map(item => `${item?.scopeId || item?.scopeType || '对象'}｜${item?.slotType || '状态'}：${item?.value || item?.summary || ''}`)
          .filter(Boolean)
          .slice(0, 6),
        hotRelations: (Array.isArray(sections.relations) ? sections.relations : [])
          .filter(item => hotRelationIds.has(item?.id))
          .map(item => `${item?.sourceEntityId || '未知'} -> ${item?.targetEntityId || '未知'}：${item?.relationType || item?.stance || '关系'}`)
          .filter(Boolean)
          .slice(0, 6),
        focusedEvents: (Array.isArray(sections.events) ? sections.events : [])
          .map(item => item?.title || item?.summary || '')
          .filter(Boolean)
          .slice(0, 8),
        focusedEntities: (Array.isArray(sections.entities) ? sections.entities : [])
          .map(item => item?.name || item?.title || '')
          .filter(Boolean)
          .slice(0, 8),
        archives: (Array.isArray(sections.archives) ? sections.archives : [])
          .map(item => item?.title || item?.arcTitle || '')
          .filter(Boolean)
          .slice(0, 6)
      }
    }

    const compiledNarrativeSectionsSnapshot = buildCompiledNarrativeSectionsSnapshot(compiledNarrativeContextResult)
    const plannerSummaryHistory = summaryHistoryItems
    const candidateSourceCounts = availablePlannerCandidates.reduce((acc, item) => {
      const key = String(item?.source || 'unknown')
      acc[key] = Number(acc[key] || 0) + 1
      return acc
    }, {})

    if (!plannerEnabled) {
      const disabledResult = {
        used: false,
        promptMessages: [],
        rawContent: '',
        stats: null,
        candidates: availablePlannerCandidates,
        selectedItems: [],
        selectedIds: [],
        selectedTitles: [],
        selectedModes: [],
        strategy: 'disabled',
        notes: '发送前检索规划已关闭',
        plannerPayload: {},
        contextMemory: '',
        contextMemorySource: 'disabled',
        summaryHistoryCount: summaryHistoryItems.length,
        plannerSummaryHistoryCount: plannerSummaryHistory.length,
        candidateSourceCounts,
        compiledNarrativeSectionsSnapshot
      }
      if (memoryRuntime) {
        memoryRuntime.lastRetrievePlan = createStoredRetrievePlanSnapshot({
          plannedAt: Date.now(),
          ...disabledResult
        })
      }
      return disabledResult
    }

    if (!normalizedQuery.inputText || availablePlannerCandidates.length === 0) {
      const emptyResult = {
        used: false,
        promptMessages: [],
        rawContent: '',
        stats: null,
        candidates: availablePlannerCandidates,
        selectedItems: [],
        selectedIds: [],
        selectedTitles: [],
        selectedModes: [],
        strategy: 'full_context_memory',
        notes: '',
        plannerPayload: {},
        contextMemory: '',
        contextMemorySource: 'empty',
        summaryHistoryCount: summaryHistoryItems.length,
        plannerSummaryHistoryCount: plannerSummaryHistory.length,
        candidateSourceCounts,
        compiledNarrativeSectionsSnapshot
      }
      if (memoryRuntime) {
        memoryRuntime.lastRetrievePlan = createStoredRetrievePlanSnapshot({
          plannedAt: Date.now(),
          ...emptyResult
        })
      }
      return emptyResult
    }

    // ========== 多轮检索配置 ==========
    const multiRoundEnabled = config.value.retrieval?.multiRoundEnabled === true && plannerEnabled
    const rawMultiRoundMaxRounds = Number(config.value.retrieval?.multiRoundMaxRounds)
    const multiRoundMaxRounds = (Number.isFinite(rawMultiRoundMaxRounds) && rawMultiRoundMaxRounds >= 2)
      ? Math.floor(rawMultiRoundMaxRounds)
      : 3

    const layeredSummaryHistoryText = buildLayeredSummaryHistoryText(memoryRuntime)

    const commonMessagePayload = {
      inputText: normalizedQuery.inputText,
      recentContext,
      compiledNarrativeContext,
      compiledNarrativeSections: compiledNarrativeSectionsSnapshot,
      semanticAnalysis,
      summaryHistory: plannerSummaryHistory,
      memoryCandidates: availablePlannerCandidates,
      _layeredSummaryHistoryText: layeredSummaryHistoryText
    }

    const promptMessages = buildNarrativeRetrievePlannerMessages(commonMessagePayload)

    // ========== 单轮执行函数（原有逻辑提取） ==========
    const executeSingleRoundPlanner = async () => {
      const response = await callAI(
        buildNarrativeRetrievePlannerApiConfig(),
        promptMessages,
        null,
        null
      )
      const rawContent = typeof response?.content === 'string'
        ? response.content
        : (typeof response === 'string' ? response : '')
      const plannerPayload = normalizeNarrativeRetrievePlannerPayload(parseJSON(rawContent || '') || {})
      const applied = resolveSelectedItems(plannerPayload)
      let selectedItems = Array.isArray(applied.items) ? applied.items : []

      // ========== 本地关键词补召回 ==========
      // 关键改动：补充记忆与检索结果一并合入 selectedItems，再统一按楼层 + 类别排序，
      // 最终输出只剩单一的 [整理后的上下文记忆] 块，不再额外输出 【补充记忆】 段。
      const keywordRecallResult = buildKeywordRecallSupplementBlock({
        candidates: [...availablePlannerCandidates, ...summaryHistoryItems],
        selectedIds: selectedItems.map(item => item.id).filter(Boolean),
        selectedTitles: selectedItems.map(item => item.title).filter(Boolean),
        selectedItems,
        plannerPayload,
        retrievalKeywords: normalizeStringArray(plannerPayload.retrievalKeywords, { limit: Infinity }),
        existingContextMemory: ''
      })

      const supplementCandidates = Array.isArray(keywordRecallResult.supplementCandidates)
        ? keywordRecallResult.supplementCandidates
        : []
      if (supplementCandidates.length > 0) {
        selectedItems = sortNarrativeRetrieveItemsChronologically([
          ...selectedItems,
          ...supplementCandidates
        ])
      }

      // 当 LLM 直接返回了 contextMemory 时，仍然优先使用其内容；否则统一按合并后的 selectedItems 重新构建。
      const finalContextMemory = String(plannerPayload.contextMemory || '').trim()
        || buildLocalContextMemory(selectedItems)

      const plannerUsed = Boolean(
        String(plannerPayload.contextMemory || '').trim() ||
        (Array.isArray(plannerPayload.summaryIds) && plannerPayload.summaryIds.length > 0) ||
        (Array.isArray(plannerPayload.items) && plannerPayload.items.length > 0) ||
        (Array.isArray(plannerPayload.supportingTitles) && plannerPayload.supportingTitles.length > 0)
      )

      return {
        used: plannerUsed,
        promptMessages,
        rawContent,
        stats: response?.stats || null,
        candidates: availablePlannerCandidates,
        selectedItems,
        selectedIds: selectedItems.map(item => item.id).filter(Boolean),
        selectedTitles: selectedItems.map(item => item.title).filter(Boolean),
        selectedModes: selectedItems
          .map(item => `${item.title}:${item.resolvedMode || item.requestedMode || 'context'}`),
        strategy: plannerPayload.contextMemory ? 'full_context_memory' : applied.strategy,
        notes: plannerPayload.notes || '',
        plannerPayload,
        contextMemory: finalContextMemory,
        contextMemorySource: plannerPayload.contextMemory
          ? 'llm'
          : (applied.strategy === 'local_context_memory' ? 'fallback' : 'llm_refs'),
        summaryHistoryCount: summaryHistoryItems.length,
        plannerSummaryHistoryCount: plannerSummaryHistory.length,
        candidateSourceCounts,
        compiledNarrativeSectionsSnapshot,
        keywordRecallCount: keywordRecallResult.count,
        keywordRecallTitles: keywordRecallResult.titles,
        keywordRecallContent: keywordRecallResult.block,
        keywordRecallEntries: keywordRecallResult.entries
      }
    }

    // ========== 多轮执行函数 ==========
    const executeMultiRoundPlanner = async () => {
      const multiRoundRounds = [] // 每轮的摘要记录
      let accumulatedContextMemory = ''
      let accumulatedSelectedItems = []
      let accumulatedSelectedTitles = []
      let accumulatedSummaryIds = []
      let accumulatedRetrievalKeywords = []
      let multiRoundEndReason = 'max_rounds_reached'
      let lastPlannerPayload = {}
      let lastRawContent = ''
      let lastStats = null
      let lastPromptMessages = promptMessages

      for (let roundIndex = 0; roundIndex < multiRoundMaxRounds; roundIndex++) {
        const currentRound = roundIndex + 1
        const isFinalRound = currentRound === multiRoundMaxRounds

        // 构造前序检索结果摘要
        const previousResultsText = multiRoundRounds.length > 0
          ? multiRoundRounds.map((r, i) => {
              return `--- 第 ${i + 1} 轮检索结果 ---\n选中标题：${(r.selectedTitles || []).join('、') || '无'}\n上下文记忆：${r.contextMemoryPreview || '无'}\n原因：${r.reason || '无'}`
            }).join('\n\n')
          : '（无前序检索结果，这是首轮检索）'

        // 第一轮使用标准提示词（与单轮模式兼容），后续使用多轮提示词
        let roundMessages
        if (currentRound === 1) {
          roundMessages = buildNarrativeRetrievePlannerMessages(commonMessagePayload)
        } else {
          roundMessages = buildMultiRoundRetrievePlannerMessages({
            ...commonMessagePayload,
            previousResults: previousResultsText,
            currentRound,
            maxRounds: multiRoundMaxRounds,
            isFinalRound
          })
        }

        lastPromptMessages = roundMessages

        const response = await callAI(
          buildNarrativeRetrievePlannerApiConfig(),
          roundMessages,
          null,
          null
        )

        const rawContent = typeof response?.content === 'string'
          ? response.content
          : (typeof response === 'string' ? response : '')
        lastRawContent = rawContent
        lastStats = response?.stats || null

        const plannerPayload = normalizeNarrativeRetrievePlannerPayload(parseJSON(rawContent || '') || {})
        lastPlannerPayload = plannerPayload

        // 新版提示词不再要求 needMoreRetrieval；未提供时默认跑满多轮，旧自定义提示词仍可显式控制提前停止
        const parsedRaw = parseJSON(rawContent || '') || {}
        const needMoreRetrieval = Object.prototype.hasOwnProperty.call(parsedRaw, 'needMoreRetrieval')
          ? parsedRaw.needMoreRetrieval === true
          : !isFinalRound

        // 累积结果
        const roundContextMemory = String(plannerPayload.contextMemory || '').trim()
        if (roundContextMemory) {
          accumulatedContextMemory = isFinalRound
            ? roundContextMemory // 最后一轮的 contextMemory 作为最终整合结果
            : (accumulatedContextMemory ? `${accumulatedContextMemory}\n\n${roundContextMemory}` : roundContextMemory)
        }

        const applied = resolveSelectedItems(plannerPayload)
        const roundSelectedItems = Array.isArray(applied.items) ? applied.items : []
        const existingSelectedItemKeys = new Set(
          accumulatedSelectedItems.map(item => item?.id ? `id:${item.id}` : `title:${item?.title || ''}`)
        )
        roundSelectedItems.forEach((item) => {
          const itemKey = item?.id ? `id:${item.id}` : `title:${item?.title || ''}`
          if (!itemKey || existingSelectedItemKeys.has(itemKey)) return
          accumulatedSelectedItems.push(item)
          existingSelectedItemKeys.add(itemKey)
        })
        const roundSelectedTitles = roundSelectedItems.map(item => item.title).filter(Boolean)
        accumulatedSelectedTitles = [...new Set([...accumulatedSelectedTitles, ...roundSelectedTitles])]

        const roundSummaryIds = Array.isArray(plannerPayload.summaryIds) ? plannerPayload.summaryIds : []
        accumulatedSummaryIds = [...new Set([...accumulatedSummaryIds, ...roundSummaryIds])]
        const roundRetrievalKeywords = normalizeStringArray(plannerPayload.retrievalKeywords, { limit: Infinity })
        accumulatedRetrievalKeywords = [...new Set([...accumulatedRetrievalKeywords, ...roundRetrievalKeywords])]

        // 记录本轮摘要
        multiRoundRounds.push({
          round: currentRound,
          isFinalRound,
          rawContentPreview: String(rawContent || '').trim(),
          rawContent: rawContent,
          contextMemoryPreview: roundContextMemory,
          contextMemoryLength: roundContextMemory.length,
          selectedTitles: roundSelectedTitles,
          selectedCount: roundSelectedItems.length,
          needMoreRetrieval,
          reason: String(parsedRaw.reason || parsedRaw.notes || '').trim()
        })

        appendNarrativeDebugLog('retrieve', {
          mode: 'narrative_multi_round_retrieve',
          round: currentRound,
          maxRounds: multiRoundMaxRounds,
          isFinalRound,
          needMoreRetrieval,
          selectedCount: roundSelectedItems.length,
          contextMemoryLength: roundContextMemory.length,
          rawPreview: String(rawContent || '').trim()
        })

        // 判断是否提前终止
        if (isFinalRound) {
          multiRoundEndReason = 'max_rounds_reached'
          break
        }
        if (!needMoreRetrieval) {
          multiRoundEndReason = 'ai_decided_sufficient'
          break
        }
      }

      // 构建最终结果
      const applied = resolveSelectedItems(lastPlannerPayload)
      let selectedItems = accumulatedSelectedItems.length > 0
        ? sortNarrativeRetrieveItemsChronologically(accumulatedSelectedItems)
        : (Array.isArray(applied.items) ? applied.items : [])

      // 合并所有轮次选中的 id
      const allSelectedIds = new Set([
        ...selectedItems.map(item => item.id).filter(Boolean),
        ...(Array.isArray(accumulatedSummaryIds) ? accumulatedSummaryIds : [])
      ])

      // ========== 本地关键词补召回（多轮） ==========
      // 关键改动：补充记忆与检索结果一并合入 selectedItems，再统一按楼层 + 类别排序，
      // 最终输出只剩单一的 [整理后的上下文记忆] 块，不再额外输出 【补充记忆】 段。
      const multiRoundRetrievalKeywords = accumulatedRetrievalKeywords.length > 0
        ? accumulatedRetrievalKeywords
        : normalizeStringArray(lastPlannerPayload.retrievalKeywords, { limit: Infinity })
      const accumulatedSelectedTitlesForRecall = accumulatedSelectedTitles.length > 0
        ? accumulatedSelectedTitles
        : selectedItems.map(item => item.title).filter(Boolean)
      const keywordRecallResult = buildKeywordRecallSupplementBlock({
        candidates: [...availablePlannerCandidates, ...summaryHistoryItems],
        selectedIds: [...allSelectedIds],
        selectedTitles: accumulatedSelectedTitlesForRecall,
        selectedItems,
        plannerPayload: lastPlannerPayload,
        retrievalKeywords: multiRoundRetrievalKeywords,
        existingContextMemory: ''
      })

      const supplementCandidates = Array.isArray(keywordRecallResult.supplementCandidates)
        ? keywordRecallResult.supplementCandidates
        : []
      if (supplementCandidates.length > 0) {
        selectedItems = sortNarrativeRetrieveItemsChronologically([
          ...selectedItems,
          ...supplementCandidates
        ])
      }

      // 当 LLM 多轮中已经返回了完整 contextMemory 时优先使用，否则统一按合并后的 selectedItems 重新构建。
      const finalContextMemory = accumulatedContextMemory
        || buildLocalContextMemory(selectedItems)

      // 合并所有轮次选中的标题（含补充记忆）
      const allSelectedTitles = selectedItems.map(item => item.title).filter(Boolean)

      const plannerUsed = Boolean(
        accumulatedContextMemory.trim() ||
        accumulatedSelectedTitles.length > 0 ||
        accumulatedSummaryIds.length > 0
      )

      return {
        used: plannerUsed,
        promptMessages: lastPromptMessages,
        rawContent: lastRawContent,
        stats: lastStats,
        candidates: availablePlannerCandidates,
        selectedItems,
        selectedIds: selectedItems.map(item => item.id).filter(Boolean),
        selectedTitles: allSelectedTitles,
        selectedModes: selectedItems
          .map(item => `${item.title}:${item.resolvedMode || item.requestedMode || 'context'}`),
        strategy: accumulatedContextMemory ? 'full_context_memory' : (applied.strategy || 'local_context_memory'),
        notes: lastPlannerPayload.notes || '',
        plannerPayload: lastPlannerPayload,
        contextMemory: finalContextMemory,
        contextMemorySource: accumulatedContextMemory
          ? 'llm_multi_round'
          : (applied.strategy === 'local_context_memory' ? 'fallback' : 'llm_refs'),
        summaryHistoryCount: summaryHistoryItems.length,
        plannerSummaryHistoryCount: plannerSummaryHistory.length,
        candidateSourceCounts,
        compiledNarrativeSectionsSnapshot,
        // 多轮检索专属元数据
        multiRoundEnabled: true,
        multiRoundMaxRounds,
        multiRoundCount: multiRoundRounds.length,
        multiRoundEndReason,
        multiRoundRounds,
        keywordRecallCount: keywordRecallResult.count,
        keywordRecallTitles: keywordRecallResult.titles,
        keywordRecallContent: keywordRecallResult.block,
        keywordRecallEntries: keywordRecallResult.entries
      }
    }

    // ========== 执行入口 ==========
    try {
      const result = multiRoundEnabled
        ? await executeMultiRoundPlanner()
        : await executeSingleRoundPlanner()

      if (memoryRuntime) {
        memoryRuntime.lastRetrievePlan = createStoredRetrievePlanSnapshot({
          plannedAt: Date.now(),
          ...result
        })
      }

      appendNarrativeDebugLog('retrieve', {
        mode: multiRoundEnabled ? 'narrative_retrieve_plan_multi_round_done' : 'narrative_retrieve_plan',
        queryText: normalizedQuery.inputText,
        selectedCount: result.selectedItems.length,
        contextMemoryLength: String(result.contextMemory || '').length,
        rawPreview: String(result.rawContent || '').trim(),
        ...(multiRoundEnabled ? {
          multiRoundCount: result.multiRoundCount,
          multiRoundEndReason: result.multiRoundEndReason
        } : {})
      })

      return result
    } catch (error) {
      const fallback = {
        strategy: 'local_context_memory',
        items: availablePlannerCandidates.slice(
          0,
          Number.isFinite(Number(config.value.retrieval?.plannerSelectedLimit))
            ? Math.max(1, Math.floor(Number(config.value.retrieval?.plannerSelectedLimit)))
            : Infinity
        )
      }
      const contextMemory = buildLocalContextMemory(fallback.items)

      const result = {
        used: false,
        promptMessages,
        rawContent: '',
        stats: null,
        candidates: availablePlannerCandidates,
        selectedItems: fallback.items,
        selectedIds: fallback.items.map(item => item.id).filter(Boolean),
        selectedTitles: fallback.items.map(item => item.title).filter(Boolean),
        selectedModes: fallback.items.map(item => `${item.title}:context`),
        strategy: fallback.strategy,
        notes: '',
        plannerPayload: {},
        contextMemory,
        contextMemorySource: 'fallback',
        summaryHistoryCount: summaryHistoryItems.length,
        plannerSummaryHistoryCount: plannerSummaryHistory.length,
        candidateSourceCounts,
        compiledNarrativeSectionsSnapshot,
        error
      }

      if (memoryRuntime) {
        memoryRuntime.lastRetrievePlan = createStoredRetrievePlanSnapshot({
          plannedAt: Date.now(),
          ...result,
          error: String(error?.message || error || '未知错误')
        })
      }

      appendNarrativeDebugLog('retrieve', {
        mode: 'narrative_retrieve_plan_error',
        queryText: normalizedQuery.inputText,
        message: String(error?.message || error || '未知错误')
      })

      return result
    }
  }

  function isNarrativeIngestibleMessage(msg) {
    if (!msg || typeof msg !== 'object') return false
    const content = String(msg.content || '').trim()
    if (!content || content === '...' || content === '...retrieving...') return false
    if (msg.role === 'system' || msg.type === 'system' || msg.isInitial) return false
    return true
  }

  function getNarrativeStableIngestEndIndex(messages = []) {
    const safeMessages = Array.isArray(messages) ? messages : []
    for (let index = safeMessages.length - 1; index >= 0; index -= 1) {
      const msg = safeMessages[index]
      if (!isNarrativeIngestibleMessage(msg)) continue
      if (msg?.role === 'assistant') return index
    }
    return -1
  }

  function applyNarrativeIngestPayload(memoryRuntime, payload = {}, meta = {}) {
    const result = {
      sceneUpdated: false,
      threadCount: 0,
      stateCount: 0,
      relationCount: 0,
      relationNetworkCount: 0,
      eventCount: 0,
      entityCount: 0,
      archiveCount: 0,
      appliedCount: 0,
      dropReasons: normalizeStringArray(payload?.dropReasons, { limit: 12 })
    }

    const namingContext = createNarrativeEntityCanonicalContext(memoryRuntime, {
      batchEntities: Array.isArray(payload?.entityPatches) ? payload.entityPatches : []
    })
    const sceneReferenceContext = buildNarrativeIngestReferenceContext(memoryRuntime)

    const scenePatch = normalizeNarrativeScenePatch(payload?.scenePatch, meta, {
      namingContext,
      sceneReferenceContext
    })
    if (scenePatch) {
      const applied = upsertNarrativeSceneAnchor(memoryRuntime, scenePatch)
      result.sceneUpdated = applied.changed
      if (applied.changed) result.appliedCount += 1
    }

    const threadItems = (Array.isArray(payload?.threadUpserts) ? payload.threadUpserts : [])
      .map(item => normalizeNarrativeThreadItem(item, meta, { namingContext }))
      .filter(Boolean)
    threadItems.forEach((item) => {
      const applied = upsertNarrativeThread(memoryRuntime, item)
      if (applied.changed) {
        result.threadCount += 1
        result.appliedCount += 1
      }
    })

    const stateItems = (Array.isArray(payload?.stateSlotUpserts) ? payload.stateSlotUpserts : [])
      .map(item => normalizeNarrativeStateSlotItem(item, meta, { namingContext }))
      .filter(Boolean)
    stateItems.forEach((item) => {
      const applied = upsertNarrativeStateSlot(memoryRuntime, item)
      if (applied.changed) {
        result.stateCount += 1
        result.appliedCount += 1
      }
    })

    const relationItems = (Array.isArray(payload?.relationUpserts) ? payload.relationUpserts : [])
      .map(item => normalizeNarrativeRelationItem(item, meta, { namingContext }))
      .filter(Boolean)
    relationItems.forEach((item) => {
      const applied = upsertNarrativeRelationEdge(memoryRuntime, item)
      if (applied.changed) {
        result.relationCount += 1
        result.appliedCount += 1
      }
    })

    const relationNetworkItems = (Array.isArray(payload?.relationNetworkUpserts) ? payload.relationNetworkUpserts : [])
      .map(item => normalizeNarrativeRelationNetworkItem(item, meta, { namingContext }))
      .filter(Boolean)
    relationNetworkItems.forEach((item) => {
      const applied = upsertNarrativeRelationNetworkItem(memoryRuntime, item)
      if (applied.changed) {
        result.relationNetworkCount += 1
        result.appliedCount += 1
      }
    })

    const eventItems = (Array.isArray(payload?.eventCandidates) ? payload.eventCandidates : [])
      .map(item => normalizeNarrativeEventItem(item, meta, { namingContext }))
      .filter(Boolean)
    eventItems.forEach((item) => {
      const applied = upsertNarrativeEventCard(memoryRuntime, item)
      if (applied.changed) {
        result.eventCount += 1
        result.appliedCount += 1
      }
    })

    const entityItems = (Array.isArray(payload?.entityPatches) ? payload.entityPatches : [])
      .map(item => normalizeNarrativeEntityItem(item, meta, { namingContext }))
      .filter(Boolean)
    entityItems.forEach((item) => {
      const applied = upsertNarrativeEntityCard(memoryRuntime, item)
      if (applied.changed) {
        result.entityCount += 1
        result.appliedCount += 1
      }
    })

    result.archiveCount = applyNarrativeArchiveHints(memoryRuntime, payload?.archiveHints, meta)

    const runtimeCanonicalResult = normalizeNarrativeRuntimeEntityNames(memoryRuntime, {
      force: true,
      namingContext
    })
    if (runtimeCanonicalResult.changed) {
      result.runtimeCanonicalized = true
    }

    const threadReconcileResult = reconcileNarrativeActiveThreads(memoryRuntime)
    if (threadReconcileResult.changed) {
      result.threadRepairCount = threadReconcileResult.repairedCount
      result.threadResolvedCleanupCount = threadReconcileResult.resolvedCount
      result.threadSupersededCleanupCount = threadReconcileResult.suppressedCount
    }

    // 防御性同步：当本批次将某条线程标记为 resolved/failed/superseded 时，
    // 如果 sceneAnchor 的 immediateGoal / conversationFocus 仍然引用着这条线程的 title/goal/summary，
    // 就把它清空，避免界面上"任务已完结但当前目标还停留在旧任务"的脏状态。
    const closedThreadKeywords = []
    const terminalStatusSet = new Set(['resolved', 'failed', 'superseded'])
    threadItems.forEach((item) => {
      if (!item || !terminalStatusSet.has(String(item.status || ''))) return
      ;[item.title, item.goal, item.summary].forEach((text) => {
        const normalized = normalizeNarrativeSearchText(text || '')
        if (normalized && normalized.length >= 3) closedThreadKeywords.push(normalized)
      })
    })
    if (closedThreadKeywords.length > 0 && memoryRuntime.sceneAnchor && typeof memoryRuntime.sceneAnchor === 'object') {
      const anchor = memoryRuntime.sceneAnchor
      const goalNorm = normalizeNarrativeSearchText(anchor.immediateGoal || '')
      const focusNorm = normalizeNarrativeSearchText(anchor.conversationFocus || '')
      const matchesClosedThread = (text) => {
        if (!text) return false
        return closedThreadKeywords.some(keyword => text.includes(keyword) || keyword.includes(text))
      }
      let anchorChanged = false
      if (goalNorm && matchesClosedThread(goalNorm)) {
        anchor.immediateGoal = ''
        anchorChanged = true
      }
      if (focusNorm && matchesClosedThread(focusNorm)) {
        anchor.conversationFocus = ''
        anchorChanged = true
      }
      if (anchorChanged) {
        anchor.updatedAt = Date.now()
        result.sceneUpdated = true
      }
    }

    const maxHotEventCards = Math.max(20, Math.floor(Number(config.value.retention?.maxHotEventCards) || 200))
    if (Array.isArray(memoryRuntime.eventCards) && memoryRuntime.eventCards.length > maxHotEventCards) {
      memoryRuntime.eventCards = [...memoryRuntime.eventCards]
        .sort((left, right) =>
          (Number(right.importance || 0) - Number(left.importance || 0)) ||
          (Number(right.updatedAt || 0) - Number(left.updatedAt || 0))
        )
        .slice(0, maxHotEventCards)
    }

    return result
  }

  function normalizeNarrativeQueryPackage(queryPackage = {}) {
    return {
      inputText: normalizeNarrativeText(queryPackage?.inputText || queryPackage?.semanticQuery || '', Number.POSITIVE_INFINITY),
      queryIntent: String(queryPackage?.queryIntent || queryPackage?.intent || 'unknown').trim().toLowerCase() || 'unknown',
      queryIntentConfidence: clampNumber(queryPackage?.queryIntentConfidence, { fallback: 0, min: 0, max: 1 }),
      entityTerms: mergeStringArrays(queryPackage?.entityTerms, queryPackage?.entityFocus).slice(0, 12),
      timeTerms: mergeStringArrays(queryPackage?.timeTerms, queryPackage?.timeFocus).slice(0, 8),
      locationTerms: mergeStringArrays(queryPackage?.locationTerms, queryPackage?.locationFocus).slice(0, 8),
      threadHints: mergeStringArrays(queryPackage?.threadHints, queryPackage?.threadFocus).slice(0, 6),
      stateHints: mergeStringArrays(queryPackage?.stateHints, queryPackage?.stateFocus).slice(0, 6),
      contextText: normalizeNarrativeText(queryPackage?.contextText || queryPackage?.recentContext || '', Number.POSITIVE_INFINITY),
      recentSummary: normalizeNarrativeText(queryPackage?.recentSummary || '', Number.POSITIVE_INFINITY),
      lastAssistantText: normalizeNarrativeText(queryPackage?.lastAssistantText || '', Number.POSITIVE_INFINITY),
      hotContextText: normalizeNarrativeText(queryPackage?.hotContextText || queryPackage?.compiledNarrativeContext || '', Number.POSITIVE_INFINITY),
      hotEntityTerms: mergeStringArrays(queryPackage?.hotEntityTerms).slice(0, 16),
      hotEventTitles: mergeStringArrays(queryPackage?.hotEventTitles).slice(0, 12),
      needRecentConversation: queryPackage?.needRecentConversation !== false,
      needHistoricalCause: queryPackage?.needHistoricalCause === true,
      needRelationshipFocus: queryPackage?.needRelationshipFocus === true
    }
  }

  function createEmptyNarrativeQueryPackage() {
    return {
      inputText: '',
      queryIntent: 'unknown',
      queryIntentConfidence: 0,
      entityTerms: [],
      timeTerms: [],
      locationTerms: [],
      threadHints: [],
      stateHints: [],
      contextText: '',
      recentSummary: '',
      lastAssistantText: '',
      hotContextText: '',
      hotEntityTerms: [],
      hotEventTitles: [],
      needRecentConversation: true,
      needHistoricalCause: false,
      needRelationshipFocus: false
    }
  }

  function replaceNarrativeQueryRewritePromptVariables(template, queryPackage = {}) {
    const playerName = getCurrentMemoryPlayerName()
    const recentContext = buildUniqueContextText([
      queryPackage?.recentContext,
      queryPackage?.recentSummary
    ])

    return String(template || '')
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{inputText\}\}/g, String(queryPackage?.inputText || ''))
      .replace(/\{\{recentContext\}\}/g, String(recentContext || ''))
      .replace(/\{\{entityTerms\}\}/g, Array.isArray(queryPackage?.entityTerms) ? queryPackage.entityTerms.join('、') : '')
      .replace(/\{\{timeTerms\}\}/g, Array.isArray(queryPackage?.timeTerms) ? queryPackage.timeTerms.join('、') : '')
  }

  function buildNarrativeQueryRewriteMessages(queryPackage = {}) {
    const promptTemplate = String(
      config.value.narrativePromptTemplates?.queryRewrite ||
      createDefaultNarrativePromptTemplates().queryRewrite ||
      ''
    )
    const promptContent = replaceNarrativeQueryRewritePromptVariables(promptTemplate, queryPackage)
    return [
      { role: 'user', content: promptContent }
    ]
  }

  function normalizeNarrativeRewriteResult(payload = {}, fallbackQuery = {}) {
    const fallback = normalizeNarrativeQueryPackage(fallbackQuery)
    return normalizeNarrativeQueryPackage({
      inputText: payload?.semanticQuery || payload?.query || fallback.inputText,
      queryIntent: payload?.intent || payload?.queryIntent || fallback.queryIntent,
      queryIntentConfidence: payload?.queryIntentConfidence ?? fallback.queryIntentConfidence,
      entityTerms: mergeStringArrays(payload?.entityTerms, payload?.entityFocus, fallback.entityTerms),
      timeTerms: mergeStringArrays(payload?.timeTerms, payload?.timeFocus, fallback.timeTerms),
      locationTerms: mergeStringArrays(payload?.locationTerms, payload?.locationFocus, fallback.locationTerms),
      threadHints: mergeStringArrays(payload?.threadHints, payload?.threadFocus, fallback.threadHints),
      stateHints: mergeStringArrays(payload?.stateHints, payload?.stateFocus, fallback.stateHints),
      contextText: fallback.contextText,
      recentSummary: fallback.recentSummary,
      lastAssistantText: fallback.lastAssistantText,
      hotContextText: fallback.hotContextText,
      hotEntityTerms: fallback.hotEntityTerms,
      hotEventTitles: fallback.hotEventTitles,
      needRecentConversation: payload?.needRecentConversation ?? fallback.needRecentConversation,
      needHistoricalCause: payload?.needHistoricalCause ?? fallback.needHistoricalCause,
      needRelationshipFocus: payload?.needRelationshipFocus ?? fallback.needRelationshipFocus
    })
  }

  async function rewriteNarrativeQueryPackage(queryPackage = {}) {
    const normalizedQuery = normalizeNarrativeQueryPackage(queryPackage)
    if (!normalizedQuery.inputText || config.value.retrieval?.useQueryRewrite === false) {
      return {
        used: false,
        query: normalizedQuery,
        promptMessages: [],
        rawContent: '',
        stats: null
      }
    }

    const promptMessages = buildNarrativeQueryRewriteMessages({
      ...queryPackage,
      ...normalizedQuery
    })
    const chatApiConfig = buildVectorChatApiConfig(
      config.value.retrieval?.queryRewriteApiPresetId ||
      config.value.writePipeline?.apiPresetId ||
      config.value.apiPresetId ||
      null
    )

    try {
      const response = await callAI(chatApiConfig, promptMessages, null, null)
      const rawContent = typeof response?.content === 'string'
        ? response.content
        : (typeof response === 'string' ? response : '')
      const parsed = parseJSON(rawContent || '')
      const rewrittenQuery = normalizeNarrativeRewriteResult(parsed, normalizedQuery)

      appendNarrativeDebugLog('retrieve', {
        mode: 'narrative_query_rewrite',
        queryText: normalizedQuery.inputText,
        rawPreview: String(rawContent || '').trim()
      })

      return {
        used: true,
        query: rewrittenQuery,
        promptMessages,
        rawContent,
        stats: response?.stats || null
      }
    } catch (error) {
      appendNarrativeDebugLog('retrieve', {
        mode: 'narrative_query_rewrite_error',
        queryText: normalizedQuery.inputText,
        message: String(error?.message || error || '未知错误')
      })

      return {
        used: false,
        query: normalizedQuery,
        promptMessages,
        rawContent: '',
        stats: null,
        error
      }
    }
  }

  function buildNarrativeItemSearchText(item, kind) {
    switch (kind) {
      case 'scene':
        return [
          item?.timeLabel,
          item?.locationLabel,
          ...(Array.isArray(item?.presentEntities) ? item.presentEntities : []),
          item?.immediateGoal,
          item?.immediateRisk,
          item?.conversationFocus,
          item?.recentChange
        ].filter(Boolean).join('\n')
      case 'thread':
        return [
          item?.title,
          item?.summary,
          item?.goal,
          item?.blockingReason,
          item?.deadline,
          ...(Array.isArray(item?.relatedEntities) ? item.relatedEntities : []),
          ...(Array.isArray(item?.relatedLocations) ? item.relatedLocations : []),
          ...(Array.isArray(item?.relatedItems) ? item.relatedItems : [])
        ].filter(Boolean).join('\n')
      case 'state':
        return [
          item?.scopeType,
          item?.scopeId,
          item?.slotType,
          item?.value,
          item?.summary
        ].filter(Boolean).join('\n')
      case 'relation':
        return [
          item?.sourceEntityId,
          item?.targetEntityId,
          item?.relationType,
          item?.stance,
          item?.summary
        ].filter(Boolean).join('\n')
      case 'event':
        return [
          item?.title,
          item?.summary,
          ...(Array.isArray(item?.entityRefs) ? item.entityRefs : []),
          ...(Array.isArray(item?.locationRefs) ? item.locationRefs : []),
          ...(Array.isArray(item?.threadRefs) ? item.threadRefs : []),
          ...(Array.isArray(item?.timeLabels) ? item.timeLabels : [])
        ].filter(Boolean).join('\n')
      case 'entity':
        return [
          item?.name,
          ...(Array.isArray(item?.aliases) ? item.aliases : []),
          ...(Array.isArray(item?.stableFacts) ? item.stableFacts : []),
          ...(Array.isArray(item?.currentStatus) ? item.currentStatus : []),
          item?.currentStance,
          ...(Array.isArray(item?.affiliations) ? item.affiliations : []),
          ...(Array.isArray(item?.relatedThreads) ? item.relatedThreads : []),
          ...(Array.isArray(item?.relatedEvents) ? item.relatedEvents : [])
        ].filter(Boolean).join('\n')
      case 'archive':
        return [
          item?.arcTitle,
          item?.summary,
          ...(Array.isArray(item?.keywords) ? item.keywords : []),
          ...(Array.isArray(item?.entityRefs) ? item.entityRefs : []),
          item?.timeSpan
        ].filter(Boolean).join('\n')
      default:
        return ''
    }
  }

  function getNarrativeIntentBoost(queryIntent, kind) {
    const boostMap = {
      scene: { scene: 2.4, entity: 0.6 },
      thread: { thread: 2.4, state: 0.6 },
      task_query: { thread: 2.4, event: 0.8, state: 0.6 },
      status: { state: 2.4, thread: 0.6 },
      status_query: { state: 2.4, thread: 0.8 },
      relation: { relation: 2.4, entity: 0.8 },
      relationship_query: { relation: 2.4, entity: 0.8 },
      event: { event: 2.4, archive: 0.8 },
      event_query: { event: 2.4, archive: 0.8 },
      time_query: { event: 1.8, archive: 1.2 },
      entity: { entity: 2.4, relation: 0.6 },
      character_query: { entity: 2.2, relation: 0.8 },
      item_query: { entity: 2.2, state: 0.6 },
      location_query: { scene: 1.6, entity: 1.4, event: 0.6 },
      archive: { archive: 2.4, event: 0.6 }
    }
    return Number(boostMap[queryIntent]?.[kind] || 0)
  }

  function computeNarrativeItemScore(item, queryPackage, kind) {
    const normalizedQuery = normalizeNarrativeQueryPackage(queryPackage)
    const itemText = normalizeNarrativeSearchText(buildNarrativeItemSearchText(item, kind))
    const queryText = normalizeNarrativeSearchText(normalizedQuery.inputText)
    const entityTerms = normalizedQuery.entityTerms.map(normalizeNarrativeSearchText).filter(Boolean)
    const timeTerms = normalizedQuery.timeTerms.map(normalizeNarrativeSearchText).filter(Boolean)
    const locationTerms = normalizedQuery.locationTerms.map(normalizeNarrativeSearchText).filter(Boolean)
    const threadHints = normalizedQuery.threadHints.map(normalizeNarrativeSearchText).filter(Boolean)
    const stateHints = normalizedQuery.stateHints.map(normalizeNarrativeSearchText).filter(Boolean)

    let score = 0

    if (!queryText && entityTerms.length === 0 && timeTerms.length === 0) {
      score += 1
    } else {
      if (queryText && itemText.includes(queryText)) {
        score += 6
      } else if (queryText) {
        const queryTerms = normalizeStringArray(normalizedQuery.inputText, { limit: 12 }).map(normalizeNarrativeSearchText)
        const matchedQueryTerms = queryTerms.filter(term => term.length >= 2 && itemText.includes(term))
        score += matchedQueryTerms.length * 0.9
      }

      entityTerms.forEach((term) => {
        if (term && itemText.includes(term)) score += 2.2
      })
      timeTerms.forEach((term) => {
        if (term && itemText.includes(term)) score += 1.4
      })
      locationTerms.forEach((term) => {
        if (term && itemText.includes(term)) score += 1.6
      })
      threadHints.forEach((term) => {
        if (term && itemText.includes(term)) score += 1.3
      })
      stateHints.forEach((term) => {
        if (term && itemText.includes(term)) score += 1.1
      })
    }

    score += getNarrativeIntentBoost(normalizedQuery.queryIntent, kind)

    if (normalizedQuery.needHistoricalCause === true && kind === 'archive') {
      score += 1.2
    }
    if (normalizedQuery.needRelationshipFocus === true && (kind === 'relation' || kind === 'entity')) {
      score += 1.2
    }

    if (kind === 'thread') {
      if (item?.status === 'open' || item?.status === 'blocked') score += 1.6
      if (item?.status === 'suspended') score += 0.5
      score += Number(item?.priority || 0) * 0.35
    } else if (kind === 'state') {
      if (item?.status === 'active') score += 1.8
      score += Number(item?.priority || 0) * 0.3
    } else if (kind === 'relation') {
      if (item?.status === 'active') score += 1.2
      score += Number(item?.strength || 0) * 1.2
    } else if (kind === 'event') {
      score += Number(item?.importance || 0) * 0.45
      if (item?.status === 'hot') score += 1.2
      if (item?.status === 'warm') score += 0.7
    } else if (kind === 'entity') {
      score += Array.isArray(item?.currentStatus) ? Math.min(1, item.currentStatus.length * 0.2) : 0
    } else if (kind === 'archive') {
      score += 0.4
    }

    const updatedAt = Number(item?.updatedAt || item?.createdAt || 0)
    if (Number.isFinite(updatedAt) && updatedAt > 0) {
      const ageMs = Math.max(0, Date.now() - updatedAt)
      score += Math.max(0, 0.8 - ageMs / (1000 * 60 * 60 * 24 * 14))
    }

    return Number(score.toFixed(3))
  }

  function selectNarrativeSection(items, queryPackage, kind, limit = 4) {
    const safeItems = Array.isArray(items) ? items.filter(Boolean) : []
    const dedupeMap = new Map()

    safeItems.forEach((item) => {
      const key = String(item?.id || buildNarrativeItemSearchText(item, kind) || Math.random())
      const score = computeNarrativeItemScore(item, queryPackage, kind)
      const current = dedupeMap.get(key)
      if (!current || score > current.score) {
        dedupeMap.set(key, {
          item,
          score
        })
      }
    })

    return Array.from(dedupeMap.values())
      .sort((left, right) => {
        if (right.score !== left.score) return right.score - left.score
        return Number(right.item?.updatedAt || right.item?.createdAt || 0) - Number(left.item?.updatedAt || left.item?.createdAt || 0)
      })
      .slice(0, Math.max(0, limit))
      .map(entry => entry.item)
  }

  function buildNarrativeRerankQueryText(queryPackage = {}) {
    const normalizedQuery = normalizeNarrativeQueryPackage(queryPackage)
    const memoryRuntime = peekNarrativeRuntimeState()
    const currentPresentEntities = normalizeStringArray([
      ...(Array.isArray(memoryRuntime?.sceneAnchor?.presentEntities) ? memoryRuntime.sceneAnchor.presentEntities : []),
      ...getCurrentMemoryRuntimePresentEntities()
    ], { limit: 10 })
    const currentRelationNetwork = selectNarrativeRelationNetworkItems(
      Array.isArray(memoryRuntime?.relationNetwork) ? memoryRuntime.relationNetwork : [],
      {
        presentEntities: currentPresentEntities,
        limit: 6
      }
    )
    const lines = [`当前输入：${normalizedQuery.inputText || '无'}`]
    if (normalizedQuery.queryIntent && normalizedQuery.queryIntent !== 'unknown') {
      lines.push(`查询意图：${normalizedQuery.queryIntent}`)
    }
    if (normalizedQuery.entityTerms.length > 0) {
      lines.push(`实体焦点：${normalizedQuery.entityTerms.join('、')}`)
    }
    if (normalizedQuery.timeTerms.length > 0) {
      lines.push(`时间焦点：${normalizedQuery.timeTerms.join('、')}`)
    }
    if (currentPresentEntities.length > 0) {
      lines.push(`当前在场人物：${currentPresentEntities.join('、')}`)
    }
    if (currentRelationNetwork.length > 0) {
      lines.push(`已有关系网参考：${currentRelationNetwork.map(item => `${item?.sourceEntityId || '未知'}↔${item?.targetEntityId || '未知'}：${item?.relationType || '关系'}`).join('；')}`)
    }
    return lines.join('\n')
  }

  function buildNarrativeRerankMessages(queryPackage = {}, candidateEntries = []) {
    const promptTemplate = String(
      config.value.narrativePromptTemplates?.rerank ||
      createDefaultNarrativePromptTemplates().rerank ||
      ''
    )
    const kindLabelMap = {
      thread: '线程',
      state: '状态',
      relation: '关系',
      event: '事件',
      entity: '实体',
      archive: '归档'
    }
    const queryText = buildNarrativeRerankQueryText(queryPackage)
    const candidateText = candidateEntries
      .map((entry, index) => {
        const itemText = buildNarrativeItemSearchText(entry.item, entry.kind)
          || normalizeNarrativeText(JSON.stringify(entry.item), 260)
        return [
          `[候选${index}]`,
          `类型：${kindLabelMap[entry.kind] || entry.kind}`,
          itemText
        ].filter(Boolean).join('\n')
      })
      .join('\n\n')

    const playerName = getCurrentMemoryPlayerName()
    const userContent = promptTemplate
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{query\}\}/g, queryText)
      .replace(/\{\{candidates\}\}/g, candidateText)

    return [
      { role: 'user', content: userContent }
    ]
  }

  function formatNarrativePromptMessagesForDisplay(messages = []) {
    const safeMessages = Array.isArray(messages) ? messages : []
    if (safeMessages.length === 0) return ''

    return safeMessages.map((message, index) => {
      const role = String(message?.role || 'user').trim() || 'user'
      const content = typeof message?.content === 'string'
        ? message.content
        : (() => {
            try {
              return JSON.stringify(message?.content ?? '', null, 2)
            } catch (error) {
              return String(message?.content ?? '')
            }
          })()

      return [
        `[消息 ${index + 1}] role=${role}`,
        String(content || '').trim() || '—'
      ].join('\n')
    }).join('\n\n')
  }

  function buildNarrativeRerankDebugEntries(entries = []) {
    return (Array.isArray(entries) ? entries : []).map((entry, index) => ({
      index: Number.isFinite(Number(entry?.originalIndex))
        ? Number(entry.originalIndex)
        : index,
      kind: String(entry?.kind || '').trim(),
      baseScore: Number.isFinite(Number(entry?.baseScore))
        ? Number(entry.baseScore)
        : Number(entry?.score || 0),
      rerankScore: Number.isFinite(Number(entry?.rerankScore))
        ? Number(entry.rerankScore)
        : null,
      rerankMatched: entry?.rerankMatched === true,
      searchText: buildNarrativeItemSearchText(entry?.item, entry?.kind) || '',
      item: cloneRuntimeSnapshotValue(entry?.item, null)
    }))
  }

  function applyNarrativeRerankItems(candidateEntries = [], rerankItems = [], options = {}) {
    const totalLimit = Math.max(1, Math.floor(Number(options.totalLimit) || candidateEntries.length || 1))
    const perKindLimits = options.perKindLimits && typeof options.perKindLimits === 'object'
      ? options.perKindLimits
      : {}

    const rerankMap = new Map()
    ;(Array.isArray(rerankItems) ? rerankItems : []).forEach((item) => {
      const idx = Number(item?.index)
      if (!Number.isFinite(idx)) return
      const score = Number(item?.score)
      rerankMap.set(idx, Number.isFinite(score) ? score : 0)
    })

    const ranked = candidateEntries
      .map((entry, index) => ({
        ...entry,
        originalIndex: index,
        rerankMatched: rerankMap.has(index),
        rerankScore: rerankMap.has(index) ? rerankMap.get(index) : Number(entry.score || 0),
        baseScore: Number(entry.score || 0)
      }))
      .sort((left, right) => {
        if (Number(right.rerankScore) !== Number(left.rerankScore)) {
          return Number(right.rerankScore) - Number(left.rerankScore)
        }
        return Number(right.baseScore) - Number(left.baseScore)
      })

    const kindCounts = {}
    const selected = []

    ranked.forEach((entry) => {
      if (selected.length >= totalLimit) return
      const kindLimit = Math.max(0, Math.floor(Number(perKindLimits[entry.kind] ?? totalLimit)))
      if ((kindCounts[entry.kind] || 0) >= kindLimit) return
      kindCounts[entry.kind] = (kindCounts[entry.kind] || 0) + 1
      selected.push(entry)
    })

    const grouped = {
      threads: [],
      states: [],
      relations: [],
      events: [],
      entities: [],
      archives: []
    }
    const kindMap = {
      thread: 'threads',
      state: 'states',
      relation: 'relations',
      event: 'events',
      entity: 'entities',
      archive: 'archives'
    }

    selected.forEach((entry) => {
      const sectionKey = kindMap[entry.kind]
      if (!sectionKey) return
      grouped[sectionKey].push(entry.item)
    })

    return {
      ranked,
      selected,
      kindCounts,
      grouped
    }
  }

  function normalizeNarrativeMergeText(value = '') {
    return String(value || '')
      .toLowerCase()
      .replace(/[^a-z0-9\u4e00-\u9fa5]+/g, '')
  }

  function mergeNarrativeStringArrays(...sources) {
    const merged = []
    const seen = new Set()

    sources.forEach((source) => {
      ;(Array.isArray(source) ? source : []).forEach((value) => {
        const normalized = normalizeNarrativeMergeText(value)
        if (!normalized || seen.has(normalized)) return
        seen.add(normalized)
        merged.push(String(value).trim())
      })
    })

    return merged
  }

  function buildNarrativeEventComparableText(item = {}) {
    return normalizeNarrativeMergeText([
      item?.title || '',
      item?.summary || '',
      item?.excerpt || ''
    ].filter(Boolean).join('｜'))
  }

  function computeNarrativeBigramDice(leftText = '', rightText = '') {
    const left = normalizeNarrativeMergeText(leftText)
    const right = normalizeNarrativeMergeText(rightText)

    if (!left || !right) return 0
    if (left === right) return 1

    const buildBigrams = (text) => {
      if (text.length < 2) return new Set([text])
      const grams = new Set()
      for (let index = 0; index < text.length - 1; index += 1) {
        grams.add(text.slice(index, index + 2))
      }
      return grams
    }

    const leftBigrams = buildBigrams(left)
    const rightBigrams = buildBigrams(right)
    let intersection = 0

    leftBigrams.forEach((gram) => {
      if (rightBigrams.has(gram)) intersection += 1
    })

    return (intersection * 2) / (leftBigrams.size + rightBigrams.size)
  }

  function buildNarrativeEventStableKey(item = {}) {
    const title = normalizeNarrativeMergeText(item?.title || item?.summary || '')
    const summary = normalizeNarrativeMergeText(item?.summary || item?.excerpt || '')
    const refs = mergeNarrativeStringArrays(
      item?.entityRefs,
      item?.locationRefs,
      item?.threadRefs,
      item?.timeLabels
    )
      .map(value => normalizeNarrativeMergeText(value))
      .filter(Boolean)
      .sort()
      .join('|')

    return [
      title.slice(0, 48),
      summary.slice(0, 96),
      refs
    ].filter(Boolean).join('::')
  }

  function hasNarrativeSharedTerms(left = [], right = []) {
    const normalizedLeft = mergeNarrativeStringArrays(left).map(value => normalizeNarrativeMergeText(value))
    const normalizedRight = new Set(
      mergeNarrativeStringArrays(right).map(value => normalizeNarrativeMergeText(value))
    )

    return normalizedLeft.some(value => value && normalizedRight.has(value))
  }

  function isNarrativeEventNearDuplicate(existing = {}, incoming = {}) {
    if (!existing || !incoming) return false
    if (existing?.id && incoming?.id && String(existing.id) === String(incoming.id)) return true

    const existingKey = buildNarrativeEventStableKey(existing)
    const incomingKey = buildNarrativeEventStableKey(incoming)
    if (existingKey && incomingKey && existingKey === incomingKey) return true

    const existingText = buildNarrativeEventComparableText(existing)
    const incomingText = buildNarrativeEventComparableText(incoming)
    if (!existingText || !incomingText) return false

    const shorterText = existingText.length <= incomingText.length ? existingText : incomingText
    const longerText = shorterText === existingText ? incomingText : existingText
    if (shorterText.length >= 18 && longerText.includes(shorterText)) return true

    const fullTextSimilarity = computeNarrativeBigramDice(existingText, incomingText)
    if (fullTextSimilarity >= 0.86) return true

    const titleSimilarity = computeNarrativeBigramDice(
      existing?.title || existing?.summary || '',
      incoming?.title || incoming?.summary || ''
    )
    const summarySimilarity = computeNarrativeBigramDice(
      existing?.summary || existing?.excerpt || '',
      incoming?.summary || incoming?.excerpt || ''
    )
    const sharedRefs = hasNarrativeSharedTerms(
      [
        ...(existing?.entityRefs || []),
        ...(existing?.locationRefs || []),
        ...(existing?.threadRefs || []),
        ...(existing?.timeLabels || [])
      ],
      [
        ...(incoming?.entityRefs || []),
        ...(incoming?.locationRefs || []),
        ...(incoming?.threadRefs || []),
        ...(incoming?.timeLabels || [])
      ]
    )

    if (sharedRefs && (fullTextSimilarity >= 0.68 || titleSimilarity >= 0.72 || summarySimilarity >= 0.72)) {
      return true
    }

    const sameRange =
      Number.isFinite(Number(existing?.sourceStartIndex)) &&
      Number.isFinite(Number(existing?.sourceEndIndex)) &&
      Number.isFinite(Number(incoming?.sourceStartIndex)) &&
      Number.isFinite(Number(incoming?.sourceEndIndex)) &&
      Number(existing.sourceStartIndex) === Number(incoming.sourceStartIndex) &&
      Number(existing.sourceEndIndex) === Number(incoming.sourceEndIndex)

    return sameRange && (titleSimilarity >= 0.55 || summarySimilarity >= 0.55 || fullTextSimilarity >= 0.55)
  }

  function scoreNarrativeEventDetail(item = {}) {
    return (
      String(item?.title || '').trim().length * 2 +
      String(item?.summary || '').trim().length +
      Math.round(String(item?.excerpt || '').trim().length * 0.6) +
      (Array.isArray(item?.entityRefs) ? item.entityRefs.length : 0) * 10 +
      (Array.isArray(item?.locationRefs) ? item.locationRefs.length : 0) * 8 +
      (Array.isArray(item?.threadRefs) ? item.threadRefs.length : 0) * 8 +
      (Array.isArray(item?.timeLabels) ? item.timeLabels.length : 0) * 6 +
      Math.max(0, Number(item?.importance) || 0) * 8
    )
  }

  function pickNarrativeLongerText(primary = '', secondary = '') {
    const left = String(primary || '').trim()
    const right = String(secondary || '').trim()
    if (!left) return right
    if (!right) return left
    return right.length > left.length ? right : left
  }

  function pickNarrativeNumericBoundary(primary, secondary, mode = 'min') {
    const numericValues = [Number(primary), Number(secondary)].filter(Number.isFinite)
    if (numericValues.length === 0) return primary ?? secondary
    return mode === 'max' ? Math.max(...numericValues) : Math.min(...numericValues)
  }

  function mergeNarrativeDuplicateItem(existing = {}, incoming = {}, kind = 'item') {
    if (kind !== 'event') return existing

    const preferred = scoreNarrativeEventDetail(incoming) > scoreNarrativeEventDetail(existing) ? incoming : existing
    const fallback = preferred === existing ? incoming : existing

    return {
      ...fallback,
      ...preferred,
      title: pickNarrativeLongerText(existing?.title, incoming?.title),
      summary: pickNarrativeLongerText(existing?.summary, incoming?.summary),
      excerpt: pickNarrativeLongerText(existing?.excerpt, incoming?.excerpt),
      entityRefs: mergeNarrativeStringArrays(existing?.entityRefs, incoming?.entityRefs),
      locationRefs: mergeNarrativeStringArrays(existing?.locationRefs, incoming?.locationRefs),
      threadRefs: mergeNarrativeStringArrays(existing?.threadRefs, incoming?.threadRefs),
      timeLabels: mergeNarrativeStringArrays(existing?.timeLabels, incoming?.timeLabels),
      importance: Math.max(Number(existing?.importance) || 0, Number(incoming?.importance) || 0) || preferred?.importance || fallback?.importance,
      sourceStartIndex: pickNarrativeNumericBoundary(existing?.sourceStartIndex, incoming?.sourceStartIndex, 'min'),
      sourceEndIndex: pickNarrativeNumericBoundary(existing?.sourceEndIndex, incoming?.sourceEndIndex, 'max')
    }
  }

  function buildNarrativeMergeKey(item = {}, kind = 'item') {
    if (!item || typeof item !== 'object') return ''
    if (item?.id) return `id:${String(item.id)}`
    if (kind === 'event') {
      const eventKey = buildNarrativeEventStableKey(item)
      if (eventKey) return `event:${eventKey}`
    }
    const searchText = normalizeNarrativeMergeText(buildNarrativeItemSearchText(item, kind) || '')
    return searchText ? `${kind}:${searchText}` : ''
  }

  function mergeNarrativeSectionItems(primary = [], secondary = [], kind = 'item', limit = 6) {
    const merged = []
    const seen = new Map()

    ;[...(Array.isArray(primary) ? primary : []), ...(Array.isArray(secondary) ? secondary : [])].forEach((item) => {
      if (!item || typeof item !== 'object') return

      const key = buildNarrativeMergeKey(item, kind)
      if (key && seen.has(key)) {
        const existingIndex = seen.get(key)
        merged[existingIndex] = mergeNarrativeDuplicateItem(merged[existingIndex], item, kind)
        return
      }

      if (kind === 'event') {
        const duplicateIndex = merged.findIndex(existing => isNarrativeEventNearDuplicate(existing, item))
        if (duplicateIndex !== -1) {
          merged[duplicateIndex] = mergeNarrativeDuplicateItem(merged[duplicateIndex], item, kind)
          return
        }
      }

      if (key) seen.set(key, merged.length)
      merged.push(item)
    })

    return merged.slice(0, Math.max(0, limit))
  }

  function compileNarrativePromptContext(queryPackage = {}, options = {}) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!memoryRuntime) {
      return {
        compiledText: '',
        sections: {
          scene: [],
          threads: [],
          states: [],
          relations: [],
          events: [],
          entities: [],
          archives: []
        },
        tokenEstimate: 0,
        meta: {
          includedRecentTurns: 0,
          includedThreadIds: [],
          includedStateIds: [],
          includedEventIds: [],
          includedEntityIds: [],
          droppedReasons: ['memory_runtime_unavailable']
        }
      }
    }

    const retrievalConfig = config.value.retrieval || {}
    const compilerConfig = config.value.compiler || {}
    const normalizedQuery = normalizeNarrativeQueryPackage(queryPackage)
    const recentWindowStartIndex = Number.isFinite(Number(options.recentWindowStartIndex))
      ? Math.max(0, Math.floor(Number(options.recentWindowStartIndex)))
      : null
    const hotQuery = createEmptyNarrativeQueryPackage()
    const hasFocusedQuery = Boolean(
      normalizedQuery.inputText ||
      normalizedQuery.entityTerms.length > 0 ||
      normalizedQuery.timeTerms.length > 0
    )

    const filterQueryExpansionItems = (items = [], kind = 'item', hotItems = []) => {
      const hotKeys = new Set(
        (Array.isArray(hotItems) ? hotItems : [])
          .map(item => String(item?.id || normalizeNarrativeSearchText(buildNarrativeItemSearchText(item, kind) || '')))
          .filter(Boolean)
      )

      return (Array.isArray(items) ? items : []).filter((item) => {
        if (!item || typeof item !== 'object') return false
        const itemKey = String(item?.id || normalizeNarrativeSearchText(buildNarrativeItemSearchText(item, kind) || ''))
        if (itemKey && hotKeys.has(itemKey)) return false
        return isNarrativeItemBeforeRecentWindow(item, recentWindowStartIndex)
      })
    }

    const threadSource = (toRaw(memoryRuntime).activeThreads || []).filter(item => item?.status !== 'resolved' && item?.status !== 'failed' && item?.status !== 'superseded')
    const stateSource = (toRaw(memoryRuntime).stateSlots || []).filter(item => item?.status !== 'resolved' && item?.status !== 'expired' && item?.status !== 'superseded')
    const relationSource = (toRaw(memoryRuntime).relationEdges || []).filter(item => item?.status !== 'broken')
    const eventSource = (toRaw(memoryRuntime).eventCards || []).filter(item => item?.status !== 'invalid')
    const entitySource = toRaw(memoryRuntime).entityCards || []
    const archiveSource = (() => {
      const merged = []

      ;(Array.isArray(memoryRuntime.archiveCards) ? memoryRuntime.archiveCards : []).forEach((item) => {
        if (!item || typeof item !== 'object') return
        merged.push({
          ...item,
          arcTitle: item?.arcTitle || item?.title || '',
          source: item?.source || 'archive_card'
        })
      })

      ;(Array.isArray(options.retrievedMemories) ? options.retrievedMemories : []).forEach((item) => {
        if (!item || typeof item !== 'object') return
        merged.push({
          ...item,
          kind: 'archive',
          type: item?.type || 'vector_memory',
          arcTitle: item?.title || item?.fact || '',
          title: item?.title || item?.fact || '',
          summary: item?.summary || item?.fact || '',
          excerpt: item?.summary || item?.fact || '',
          content: [
            item?.summary || item?.fact || '',
            Array.isArray(item?.retrievalKeywords) && item.retrievalKeywords.length > 0 ? `检索关键词：${item.retrievalKeywords.join('、')}` : '',
            Array.isArray(item?.matchedKeywords) && item.matchedKeywords.length > 0 ? `命中关键词：${item.matchedKeywords.join('、')}` : '',
            typeof item?.keywordCoverage === 'number' && item.keywordCoverage > 0 ? `关键词覆盖率：${Math.round(item.keywordCoverage * 100)}%` : ''
          ].filter(Boolean).join('｜'),
          keywords: normalizeStringArray([
            ...(Array.isArray(item?.keywords) ? item.keywords : []),
            ...(Array.isArray(item?.matchedKeywords) ? item.matchedKeywords : []),
            ...(Array.isArray(item?.retrievalKeywords) ? item.retrievalKeywords : [])
          ], { limit: Infinity }),
          keywordStrongHit: item?.keywordStrongHit === true,
          updatedAt: Number(item?.timestamp || item?.updatedAt || 0) || Date.now(),
          createdAt: Number(item?.timestamp || item?.createdAt || 0) || Date.now(),
          source: 'vector_memory'
        })
      })

      const deduped = []
      merged.forEach((item) => {
        const existingIndex = deduped.findIndex(existing => isNarrativeRetrieveCandidateDuplicate(existing, item))
        if (existingIndex < 0) {
          deduped.push(item)
          return
        }
        deduped[existingIndex] = choosePreferredNarrativeRetrieveCandidate(deduped[existingIndex], item)
      })

      return deduped
    })()

    const sceneSection = memoryRuntime.sceneAnchor ? [memoryRuntime.sceneAnchor] : []

    const resolvedHotThreadLimit = Math.max(1, Math.floor(Number(options.hotThreadLimit) || compilerConfig.hotThreadLimit || 4))
    const resolvedHotStateLimit = Math.max(1, Math.floor(Number(options.hotStateLimit) || compilerConfig.hotStateLimit || 5))
    const resolvedHotRelationLimit = Math.max(1, Math.floor(Number(options.hotRelationLimit) || compilerConfig.hotRelationLimit || 3))
    const resolvedHotEventLimit = Math.max(1, Math.floor(Number(options.hotEventLimit) || compilerConfig.hotEventLimit || 3))
    const resolvedHotEntityLimit = Math.max(1, Math.floor(Number(options.hotEntityLimit) || compilerConfig.hotEntityLimit || 4))
    const resolvedThreadCandidateLimit = Math.max(1, Math.floor(Number(options.threadLimit) || compilerConfig.threadCandidateLimit || 10))
    const resolvedStateCandidateLimit = Math.max(1, Math.floor(Number(options.stateLimit) || compilerConfig.stateCandidateLimit || 14))
    const resolvedRelationCandidateLimit = Math.max(1, Math.floor(Number(options.relationLimit) || compilerConfig.relationCandidateLimit || 10))
    const resolvedEventCandidateLimit = Math.max(1, Math.floor(Number(options.eventLimit) || compilerConfig.eventCandidateLimit || retrievalConfig.eventTopK || 16))
    const resolvedEntityCandidateLimit = Math.max(1, Math.floor(Number(options.entityLimit) || compilerConfig.entityCandidateLimit || retrievalConfig.entityTopK || 10))
    const resolvedArchiveCandidateLimit = Math.max(1, Math.floor(Number(options.archiveLimit) || compilerConfig.archiveCandidateLimit || retrievalConfig.archiveTopK || 6))

    const hotThreadSection = selectNarrativeSection(
      threadSource,
      hotQuery,
      'thread',
      resolvedHotThreadLimit
    )
    const focusedThreadSection = hasFocusedQuery
      ? selectNarrativeSection(
          threadSource,
          normalizedQuery,
          'thread',
          resolvedThreadCandidateLimit
        )
      : []
    const threadSection = mergeNarrativeSectionItems(
      hotThreadSection,
      focusedThreadSection,
      'thread',
      Math.max(hotThreadSection.length, resolvedThreadCandidateLimit)
    )
    const queryExpandThreadSection = filterQueryExpansionItems(focusedThreadSection, 'thread', hotThreadSection)

    const hotStateSection = selectNarrativeSection(
      stateSource,
      hotQuery,
      'state',
      resolvedHotStateLimit
    )
    const focusedStateSection = hasFocusedQuery
      ? selectNarrativeSection(
          stateSource,
          normalizedQuery,
          'state',
          resolvedStateCandidateLimit
        )
      : []
    const stateSection = mergeNarrativeSectionItems(
      hotStateSection,
      focusedStateSection,
      'state',
      Math.max(hotStateSection.length, resolvedStateCandidateLimit)
    )
    const queryExpandStateSection = filterQueryExpansionItems(focusedStateSection, 'state', hotStateSection)

    const hotRelationSection = selectNarrativeSection(
      relationSource,
      hotQuery,
      'relation',
      resolvedHotRelationLimit
    )
    const focusedRelationSection = hasFocusedQuery
      ? selectNarrativeSection(
          relationSource,
          normalizedQuery,
          'relation',
          resolvedRelationCandidateLimit
        )
      : []
    const relationSection = mergeNarrativeSectionItems(
      hotRelationSection,
      focusedRelationSection,
      'relation',
      Math.max(hotRelationSection.length, resolvedRelationCandidateLimit)
    )
    const queryExpandRelationSection = filterQueryExpansionItems(focusedRelationSection, 'relation', hotRelationSection)

    const hotEventSection = selectNarrativeSection(
      eventSource,
      hotQuery,
      'event',
      resolvedHotEventLimit
    )
    const focusedEventSection = hasFocusedQuery
      ? selectNarrativeSection(
          eventSource,
          normalizedQuery,
          'event',
          resolvedEventCandidateLimit
        )
      : []
    const eventSection = mergeNarrativeSectionItems(
      hotEventSection,
      focusedEventSection,
      'event',
      Math.max(hotEventSection.length, resolvedEventCandidateLimit)
    )
    const queryExpandEventSection = filterQueryExpansionItems(eventSection, 'event')

    const hotEntitySection = selectNarrativeSection(
      entitySource,
      hotQuery,
      'entity',
      resolvedHotEntityLimit
    )
    const focusedEntitySection = hasFocusedQuery
      ? selectNarrativeSection(
          entitySource,
          normalizedQuery,
          'entity',
          resolvedEntityCandidateLimit
        )
      : []
    const entitySection = mergeNarrativeSectionItems(
      hotEntitySection,
      focusedEntitySection,
      'entity',
      Math.max(hotEntitySection.length, resolvedEntityCandidateLimit)
    )
    const queryExpandEntitySection = filterQueryExpansionItems(entitySection, 'entity')

    const archiveSection = selectNarrativeSection(
      archiveSource,
      hasFocusedQuery ? normalizedQuery : hotQuery,
      'archive',
      resolvedArchiveCandidateLimit
    )
    const queryExpandArchiveSection = filterQueryExpansionItems(archiveSection, 'archive')

    const relationNetworkPresentEntities = normalizeStringArray([
      ...(Array.isArray(sceneSection[0]?.presentEntities) ? sceneSection[0].presentEntities : []),
      ...getCurrentMemoryRuntimePresentEntities(),
      ...normalizedQuery.entityTerms
    ], { limit: 12 })
    const relationNetworkSource = Array.isArray(memoryRuntime?.relationNetwork) ? memoryRuntime.relationNetwork : []
    const hotRelationNetworkSection = selectNarrativeRelationNetworkItems(relationNetworkSource, {
      presentEntities: relationNetworkPresentEntities,
      limit: Math.max(4, resolvedHotRelationLimit)
    })

    const sections = {
      scene: sceneSection,
      threads: threadSection,
      states: stateSection,
      relations: relationSection,
      relationNetwork: hotRelationNetworkSection,
      events: eventSection,
      entities: entitySection,
      archives: archiveSection
    }

    const hotBlocks = [
      formatSceneAnchorBlock(sceneSection[0]),
      formatListSection('热态线程', hotThreadSection, (item) => {
        const title = item?.title || item?.summary || item?.goal || ''
        const status = item?.status ? `（${item.status}）` : ''
        const blocker = item?.blockingReason ? `｜阻塞：${item.blockingReason}` : ''
        return title ? `- ${title}${status}${blocker}` : ''
      }, hotThreadSection.length),
      formatListSection('热态状态', hotStateSection, (item) => {
        const scope = item?.scopeId || item?.scopeType || '未知对象'
        const slotType = item?.slotType || '状态'
        const value = item?.value || item?.summary || ''
        return value ? `- ${scope}｜${slotType}：${value}` : ''
      }, hotStateSection.length),
      formatListSection('热态关系', hotRelationSection, (item) => {
        const source = item?.sourceEntityId || '未知'
        const target = item?.targetEntityId || '未知'
        const relationType = item?.relationType || item?.stance || '关系'
        const summary = item?.summary ? `｜${item.summary}` : ''
        return `- ${source} -> ${target}：${relationType}${summary}`
      }, hotRelationSection.length),
      formatListSection('人物关系网', hotRelationNetworkSection, (item) => (
        formatNarrativeRelationNetworkLine(item, { includeSummary: true })
      ), hotRelationNetworkSection.length)
    ].filter(Boolean)

    const focusedBlocks = [
      formatListSection('远历史补充', queryExpandArchiveSection, (item) => {
        const content = item?.content || item?.excerpt || item?.summary || item?.arcTitle || item?.title || ''
        const timeSpan = item?.timeSpan ? `｜${item.timeSpan}` : ''
        return content ? `- ${content}${timeSpan}` : ''
      }, queryExpandArchiveSection.length),
      formatListSection('查询相关线程', queryExpandThreadSection, (item) => {
        const title = item?.title || item?.summary || item?.goal || ''
        const status = item?.status ? `（${item.status}）` : ''
        const blocker = item?.blockingReason ? `｜阻塞：${item.blockingReason}` : ''
        return title ? `- ${title}${status}${blocker}` : ''
      }, queryExpandThreadSection.length),
      formatListSection('查询相关状态', queryExpandStateSection, (item) => {
        const scope = item?.scopeId || item?.scopeType || '未知对象'
        const slotType = item?.slotType || '状态'
        const value = item?.value || item?.summary || ''
        return value ? `- ${scope}｜${slotType}：${value}` : ''
      }, queryExpandStateSection.length),
      formatListSection('查询相关关系', queryExpandRelationSection, (item) => {
        const source = item?.sourceEntityId || '未知'
        const target = item?.targetEntityId || '未知'
        const relationType = item?.relationType || item?.stance || '关系'
        const summary = item?.summary ? `｜${item.summary}` : ''
        return `- ${source} -> ${target}：${relationType}${summary}`
      }, queryExpandRelationSection.length),
      formatListSection('查询相关事件', queryExpandEventSection, (item) => {
        const title = item?.title || item?.summary || ''
        const summary = item?.summary && item?.summary !== title ? `｜${item.summary}` : ''
        return title ? `- ${title}${summary}` : ''
      }, queryExpandEventSection.length),
      formatListSection('查询相关实体', queryExpandEntitySection, (item) => {
        const name = item?.name || item?.id || ''
        const type = item?.entityType ? `（${item.entityType}）` : ''
        const statusText = Array.isArray(item?.currentStatus) && item.currentStatus.length > 0
          ? `｜${item.currentStatus.join('；')}`
          : ''
        return name ? `- ${name}${type}${statusText}` : ''
      }, queryExpandEntitySection.length)
    ].filter(Boolean)

    const compiledBlocks = [
      hotBlocks.length > 0 ? `【热态常驻层】\n${hotBlocks.join('\n\n')}` : '',
      focusedBlocks.length > 0 ? `【查询扩展层】\n${focusedBlocks.join('\n\n')}` : ''
    ].filter(Boolean)

    const compiledText = compiledBlocks.length > 0
      ? replaceNarrativePlayerReferences(`[叙事运行时上下文]\n\n${compiledBlocks.join('\n\n')}`)
      : ''

    const hotCoverageScore =
      sceneSection.length +
      threadSection.length +
      stateSection.length +
      relationSection.length

    const result = {
      compiledText,
      sections,
      tokenEstimate: estimateTextTokens(compiledText),
      meta: {
        queryText: normalizedQuery.inputText,
        includedRecentTurns: Math.max(0, Math.floor(Number(options.includedRecentTurns) || 0)),
        includedThreadIds: threadSection.map(item => item?.id).filter(Boolean),
        includedStateIds: stateSection.map(item => item?.id).filter(Boolean),
        includedEventIds: eventSection.map(item => item?.id).filter(Boolean),
        includedEntityIds: entitySection.map(item => item?.id).filter(Boolean),
        hotThreadIds: hotThreadSection.map(item => item?.id).filter(Boolean),
        hotStateIds: hotStateSection.map(item => item?.id).filter(Boolean),
        hotRelationIds: hotRelationSection.map(item => item?.id).filter(Boolean),
        hotCoverageScore,
        focusedCoverageScore: eventSection.length + entitySection.length + archiveSection.length,
        entityGap: normalizedQuery.entityTerms.length > 0 && entitySection.length === 0 && !(Array.isArray(sceneSection[0]?.presentEntities) && sceneSection[0].presentEntities.length > 0),
        timeGap: normalizedQuery.timeTerms.length > 0 && (eventSection.length + archiveSection.length) === 0 && !sceneSection[0]?.timeLabel,
        relationshipGap: normalizedQuery.needRelationshipFocus === true && relationSection.length === 0,
        historyGap: normalizedQuery.needHistoricalCause === true && archiveSection.length === 0,
        suggestedVectorRecall: Boolean(
          !compiledText ||
          hotCoverageScore <= 4 ||
          (normalizedQuery.entityTerms.length > 0 && entitySection.length === 0 && !(Array.isArray(sceneSection[0]?.presentEntities) && sceneSection[0].presentEntities.length > 0)) ||
          (normalizedQuery.timeTerms.length > 0 && (eventSection.length + archiveSection.length) === 0 && !sceneSection[0]?.timeLabel) ||
          (normalizedQuery.needRelationshipFocus === true && relationSection.length === 0) ||
          (normalizedQuery.needHistoricalCause === true && archiveSection.length === 0) ||
          ((eventSection.length + entitySection.length + archiveSection.length) === 0)
        ),
        droppedReasons: compiledBlocks.length > 0 ? [] : ['compiled_context_empty']
      }
    }

    memoryRuntime.lastCompiledContext = createStoredCompiledContextSnapshot({
      compiledAt: Date.now(),
      queryText: result.meta.queryText,
      compiledText: result.compiledText,
      tokenEstimate: result.tokenEstimate,
      meta: result.meta
    })
    appendNarrativeDebugLog('compile', {
      tokenEstimate: result.tokenEstimate,
      includedThreadIds: result.meta.includedThreadIds,
      includedStateIds: result.meta.includedStateIds,
      includedEventIds: result.meta.includedEventIds,
      includedEntityIds: result.meta.includedEntityIds,
      hotCoverageScore: result.meta.hotCoverageScore,
      suggestedVectorRecall: result.meta.suggestedVectorRecall
    })

    return result
  }

  function previewCompiledNarrativeContext(queryPackage = {}, options = {}) {
    return compileNarrativePromptContext(queryPackage, options)
  }

  async function compileNarrativePromptContextAdvanced(queryPackage = {}, options = {}) {
    const catchUpMessages = resolveNarrativeSourceMessages(options.messages)
    const normalizedRecentWindowStartIndex = Number.isFinite(Number(options.recentWindowStartIndex))
      ? Math.max(0, Math.floor(Number(options.recentWindowStartIndex)))
      : resolveRecentHistoryWindowStartIndex(catchUpMessages, {
          recentTurnPairs: options.recentTurnPairs
        })
    let ingestCatchUpResult = null
    let preCompileBacklog = null

    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    const normalizedQuery = normalizeNarrativeQueryPackage(queryPackage)

    if (options.skipCatchUp === true) {
      preCompileBacklog = getNarrativeIngestBacklog(catchUpMessages)
      const hasRetrievedVectorMemories = Array.isArray(options.retrievedMemories) && options.retrievedMemories.length > 0
      
      // 让出主线程，缓解大文本计算压力
      await new Promise(resolve => setTimeout(resolve, 10))

      // 秒回快路径：如果允许 skipCatchUp，且存在最近编译快照，
      // 检查当前输入焦点是否可以用上一次快照兜底（例如没有突增全新的实体）
      if (!hasRetrievedVectorMemories && memoryRuntime && memoryRuntime.lastCompiledContext) {
        const lastCompiled = memoryRuntime.lastCompiledContext
        const hasMajorQueryShift = normalizedQuery.entityTerms.length > 0 &&
          !normalizedQuery.entityTerms.every(term =>
            String(lastCompiled.queryText || '').includes(term) ||
            String(lastCompiled.compiledText || '').includes(term)
          )

        if (!hasMajorQueryShift) {
          appendNarrativeDebugLog('compile', {
            mode: 'fast_path_hit',
            message: '命中秒回快路径，直接复用最近一次热态编译结果'
          })
          return {
            compiledText: lastCompiled.compiledText,
            sections: lastCompiled.meta?.compileSelectedSections || lastCompiled.sections || {},
            tokenEstimate: lastCompiled.tokenEstimate,
            meta: {
              ...lastCompiled.meta,
              queryText: normalizedQuery.inputText,
              ingestCatchUpUsed: false,
              ingestCatchUpSkipped: true,
              ingestCatchUpNeeded: Boolean((preCompileBacklog?.pendingCount ?? 0) > 0),
              ingestCatchUpSuccess: true,
              ingestCatchUpPendingCountBefore: preCompileBacklog?.pendingCount ?? 0,
              ingestCatchUpPendingCountAfter: preCompileBacklog?.pendingCount ?? 0,
              ingestCatchUpPendingLayersBefore: preCompileBacklog?.pendingLayerCount ?? preCompileBacklog?.pendingCount ?? 0,
              ingestCatchUpPendingLayersAfter: preCompileBacklog?.pendingLayerCount ?? preCompileBacklog?.pendingCount ?? 0,
              fastPathHit: true
            }
          }
        }
      }
    } else {
      // 让出主线程，缓解大文本计算压力
      await new Promise(resolve => setTimeout(resolve, 10))
      
      ingestCatchUpResult = await ensureNarrativeRuntimeFresh(catchUpMessages, {
        recentTurnPairs: options.recentTurnPairs,
        retryCount: options.retryCount,
        retryDelayMs: options.retryDelayMs,
        maxPasses: options.maxCatchUpPasses,
        source: options.catchUpSource || 'compile_preflight'
      })
      preCompileBacklog = ingestCatchUpResult?.backlogBefore
    }

    if (ingestCatchUpResult && ingestCatchUpResult.success === false) {
      appendNarrativeDebugLog('compile', {
        mode: 'narrative_ingest_catchup_failed',
        pendingCount: ingestCatchUpResult?.backlogAfter?.pendingCount ?? preCompileBacklog?.pendingCount ?? 0,
        message: String(ingestCatchUpResult?.message || '叙事记忆追平失败')
      })
    }

    const threadRepairResult = reconcileNarrativeActiveThreads(memoryRuntime)
    if (threadRepairResult.changed) {
      appendNarrativeDebugLog('compile', {
        mode: 'active_thread_reconcile',
        repairedCount: threadRepairResult.repairedCount,
        resolvedCount: threadRepairResult.resolvedCount,
        suppressedCount: threadRepairResult.suppressedCount
      })
    }

    const baseResult = compileNarrativePromptContext(queryPackage, {
      ...options,
      recentWindowStartIndex: normalizedRecentWindowStartIndex
    })
    Object.assign(baseResult.meta, {
      ingestCatchUpUsed: Boolean(ingestCatchUpResult),
      ingestCatchUpSkipped: options.skipCatchUp === true || ingestCatchUpResult?.skipped === true,
      ingestCatchUpNeeded: Boolean((preCompileBacklog?.pendingCount ?? 0) > 0),
      ingestCatchUpSuccess: ingestCatchUpResult ? ingestCatchUpResult.success !== false : true,
      ingestCatchUpPendingCountBefore: preCompileBacklog?.pendingCount ?? 0,
      ingestCatchUpPendingCountAfter: ingestCatchUpResult?.backlogAfter?.pendingCount ?? (preCompileBacklog?.pendingCount ?? 0),
      ingestCatchUpPendingLayersBefore: preCompileBacklog?.pendingLayerCount ?? preCompileBacklog?.pendingCount ?? 0,
      ingestCatchUpPendingLayersAfter: ingestCatchUpResult?.backlogAfter?.pendingLayerCount ?? ingestCatchUpResult?.backlogAfter?.pendingCount ?? (preCompileBacklog?.pendingLayerCount ?? preCompileBacklog?.pendingCount ?? 0),
      ingestCatchUpProcessedBatches: ingestCatchUpResult?.processedBatches ?? 0,
      ingestCatchUpRetryCount: ingestCatchUpResult?.retryCountUsed ?? 0,
      ingestCatchUpFailure: (ingestCatchUpResult && ingestCatchUpResult.success === false)
        ? String(ingestCatchUpResult?.message || '叙事记忆追平失败')
        : '',
      threadRepairChanged: threadRepairResult.changed === true,
      threadRepairCount: threadRepairResult.repairedCount || 0,
      threadRepairResolvedCount: threadRepairResult.resolvedCount || 0,
      threadRepairSuppressedCount: threadRepairResult.suppressedCount || 0,
      fastPathHit: false
    })

    const hotThreadIds = new Set(baseResult.meta?.hotThreadIds || [])
    const hotStateIds = new Set(baseResult.meta?.hotStateIds || [])
    const hotRelationIds = new Set(baseResult.meta?.hotRelationIds || [])

    const hotThreadSection = (baseResult.sections?.threads || []).filter(item => hotThreadIds.has(item?.id))
    const hotStateSection = (baseResult.sections?.states || []).filter(item => hotStateIds.has(item?.id))
    const hotRelationSection = (baseResult.sections?.relations || []).filter(item => hotRelationIds.has(item?.id))

    // 精排候选池：直接从运行态全量对象取候选，不再依赖已截断的 baseResult.sections
    const compilerCfg = config.value.compiler || {}
    const rerankCandidateTotalLimit = Math.max(6, Math.floor(
      Number(options.rerankCandidateTotalLimit) || compilerCfg.rerankCandidateTotalLimit || 24
    ))

    const threadSourceForRerank = (memoryRuntime.activeThreads || [])
      .filter(item => item?.status !== 'resolved' && item?.status !== 'failed' && item?.status !== 'superseded')
    const stateSourceForRerank = (memoryRuntime.stateSlots || [])
      .filter(item => item?.status !== 'resolved' && item?.status !== 'expired' && item?.status !== 'superseded')
    const relationSourceForRerank = (memoryRuntime.relationEdges || [])
      .filter(item => item?.status !== 'broken')
    const eventSourceForRerank = (memoryRuntime.eventCards || [])
      .filter(item => item?.status !== 'invalid')
    const entitySourceForRerank = memoryRuntime.entityCards || []
    const archiveSourceForRerank = (() => {
      const merged = []
      ;(Array.isArray(memoryRuntime.archiveCards) ? memoryRuntime.archiveCards : []).forEach((item) => {
        if (!item || typeof item !== 'object') return
        merged.push({ ...item, arcTitle: item?.arcTitle || item?.title || '', source: item?.source || 'archive_card' })
      })
      ;(Array.isArray(options.retrievedMemories) ? options.retrievedMemories : []).forEach((item) => {
        if (!item || typeof item !== 'object') return
        merged.push({
          ...item,
          kind: 'archive',
          type: item?.type || 'vector_memory',
          arcTitle: item?.title || item?.fact || '',
          title: item?.title || item?.fact || '',
          summary: item?.summary || item?.fact || '',
          excerpt: item?.summary || item?.fact || '',
          content: [
            item?.summary || item?.fact || '',
            Array.isArray(item?.retrievalKeywords) && item.retrievalKeywords.length > 0 ? `检索关键词：${item.retrievalKeywords.join('、')}` : '',
            Array.isArray(item?.matchedKeywords) && item.matchedKeywords.length > 0 ? `命中关键词：${item.matchedKeywords.join('、')}` : '',
            typeof item?.keywordCoverage === 'number' && item.keywordCoverage > 0 ? `关键词覆盖率：${Math.round(item.keywordCoverage * 100)}%` : ''
          ].filter(Boolean).join('｜'),
          keywords: normalizeStringArray([
            ...(Array.isArray(item?.keywords) ? item.keywords : []),
            ...(Array.isArray(item?.matchedKeywords) ? item.matchedKeywords : []),
            ...(Array.isArray(item?.retrievalKeywords) ? item.retrievalKeywords : [])
          ], { limit: Infinity }),
          keywordStrongHit: item?.keywordStrongHit === true,
          updatedAt: Number(item?.timestamp || item?.updatedAt || 0) || Date.now(),
          score: Number(item?.finalScore || item?.roughScore || 0) + (item?.keywordStrongHit === true ? 2 : 0),
          source: 'vector_memory'
        })
      })
      const deduped = []
      merged.forEach((item) => {
        const existingIndex = deduped.findIndex(existing => isNarrativeRetrieveCandidateDuplicate(existing, item))
        if (existingIndex < 0) { deduped.push(item); return }
        deduped[existingIndex] = choosePreferredNarrativeRetrieveCandidate(deduped[existingIndex], item)
      })
      return deduped
    })()

    const buildRetrievedVectorMemoryDisplayMeta = (item = {}) => {
      const title = item?.title || item?.fact || item?.summary || ''
      const rawSummary = item?.summary || item?.fact || title
      const cleanSummary = rawSummary && rawSummary !== title ? rawSummary : ''
      const retrievalKeywordsText = Array.isArray(item?.retrievalKeywords) && item.retrievalKeywords.length > 0
        ? `检索关键词：${item.retrievalKeywords.join('、')}`
        : ''
      const matchedKeywordsText = Array.isArray(item?.matchedKeywords) && item.matchedKeywords.length > 0
        ? `命中关键词：${item.matchedKeywords.join('、')}`
        : ''
      const coverageText = typeof item?.keywordCoverage === 'number' && item.keywordCoverage > 0
        ? `关键词覆盖率：${Math.round(item.keywordCoverage * 100)}%`
        : ''
      return {
        title,
        rawSummary,
        cleanSummary,
        detailText: [
          cleanSummary,
          retrievalKeywordsText,
          matchedKeywordsText,
          coverageText
        ].filter(Boolean).join('｜'),
        archiveText: [
          rawSummary,
          retrievalKeywordsText,
          matchedKeywordsText,
          coverageText
        ].filter(Boolean).join('｜')
      }
    }

    const buildInjectedRetrievedVectorSection = (kind = 'archive') => {
      const merged = []
      ;(Array.isArray(options.retrievedMemories) ? options.retrievedMemories : []).forEach((item) => {
        if (!item || typeof item !== 'object') return
        const displayMeta = buildRetrievedVectorMemoryDisplayMeta(item)
        merged.push({
          ...item,
          kind,
          type: item?.type || 'vector_memory',
          arcTitle: displayMeta.title,
          title: displayMeta.title,
          summary: item?.summary || item?.fact || '',
          excerpt: displayMeta.rawSummary,
          content: displayMeta.rawSummary,
          keywords: normalizeStringArray([
            ...(Array.isArray(item?.keywords) ? item.keywords : []),
            ...(Array.isArray(item?.matchedKeywords) ? item.matchedKeywords : []),
            ...(Array.isArray(item?.retrievalKeywords) ? item.retrievalKeywords : [])
          ], { limit: Infinity }),
          keywordStrongHit: item?.keywordStrongHit === true,
          updatedAt: Number(item?.timestamp || item?.updatedAt || 0) || Date.now(),
          score: Number(item?.finalScore || item?.roughScore || 0) + (item?.keywordStrongHit === true ? 2 : 0),
          source: 'vector_memory',
          injectedByVectorRecall: true
        })
      })
      const deduped = []
      merged.forEach((item) => {
        const existingIndex = deduped.findIndex(existing => isNarrativeRetrieveCandidateDuplicate(existing, item))
        if (existingIndex < 0) { deduped.push(item); return }
        deduped[existingIndex] = choosePreferredNarrativeRetrieveCandidate(deduped[existingIndex], item)
      })
      return deduped
    }

    const injectedVectorArchiveSection = buildInjectedRetrievedVectorSection('archive')

    const prependRetrievedVectorMemoriesToArchives = (archiveItems = []) => {
      const merged = []
      injectedVectorArchiveSection.forEach(item => merged.push(item))
      ;(Array.isArray(archiveItems) ? archiveItems : []).forEach((item) => {
        if (!item || typeof item !== 'object') return
        merged.push(item)
      })
      const deduped = []
      merged.forEach((item) => {
        const existingIndex = deduped.findIndex(existing => isNarrativeRetrieveCandidateDuplicate(existing, item))
        if (existingIndex < 0) { deduped.push(item); return }
        deduped[existingIndex] = choosePreferredNarrativeRetrieveCandidate(deduped[existingIndex], item)
      })
      return deduped
    }

    const formatInjectedEventLine = (item) => {
      const title = item?.title || item?.summary || item?.fact || ''
      const summary = item?.summary && item?.summary !== title ? `｜${item.summary}` : ''
      return title ? `- ${title}${summary}` : ''
    }

    const formatInjectedArchiveLine = (item) => {
      const content = item?.content || item?.excerpt || item?.summary || item?.arcTitle || item?.title || ''
      if (!content) return ''
      const isInjectedVectorMemory = item?.source === 'vector_memory' || item?.injectedByVectorRecall === true
      if (isInjectedVectorMemory) {
        return `- ${content}`
      }
      const timeSpan = item?.timeSpan ? `｜${item.timeSpan}` : ''
      const keywords = Array.isArray(item?.keywords) && item.keywords.length > 0
        ? `｜关键词：${item.keywords.join('、')}`
        : ''
      return `- ${content}${timeSpan}${keywords}`
    }

    const injectEventSectionIntoCompiledText = (compiledText = '', eventItems = []) => {
      const safeEventItems = Array.isArray(eventItems) ? eventItems : []
      if (safeEventItems.length === 0) {
        return String(compiledText || '').trim()
      }

      const eventSectionText = formatListSection(
        '查询相关事件',
        safeEventItems,
        formatInjectedEventLine,
        safeEventItems.length
      )
      const rawText = String(compiledText || '').trim()

      if (!rawText) {
        return replaceNarrativePlayerReferences(`[叙事运行时上下文]\n\n【查询扩展层】\n\n${eventSectionText}`)
      }

      let nextText = rawText
      if (/【查询相关事件】[\s\S]*?(?=\n\n【查询相关实体】|\n\n【远历史补充】|$)/u.test(nextText)) {
        nextText = nextText.replace(
          /【查询相关事件】[\s\S]*?(?=\n\n【查询相关实体】|\n\n【远历史补充】|$)/u,
          eventSectionText
        )
      } else if (/【查询扩展层】/u.test(nextText)) {
        const insertPointMatch = nextText.match(/\n\n【查询相关实体】|\n\n【远历史补充】/u)
        if (insertPointMatch) {
          nextText = nextText.replace(insertPointMatch[0], `\n\n${eventSectionText}${insertPointMatch[0]}`)
        } else {
          nextText = nextText.replace(/(【查询扩展层】[\s\S]*)$/u, `$1\n\n${eventSectionText}`)
        }
      } else {
        nextText = `${nextText}\n\n【查询扩展层】\n\n${eventSectionText}`
      }

      return replaceNarrativePlayerReferences(nextText.trim())
    }

    const injectArchiveSectionIntoCompiledText = (compiledText = '', archiveItems = []) => {
      const safeArchiveItems = Array.isArray(archiveItems) ? archiveItems : []
      if (safeArchiveItems.length === 0) {
        return String(compiledText || '').trim()
      }

      const archiveSectionText = formatListSection(
        '远历史补充',
        safeArchiveItems,
        formatInjectedArchiveLine,
        safeArchiveItems.length
      )
      const rawText = String(compiledText || '').trim()

      if (!rawText) {
        return replaceNarrativePlayerReferences(`[叙事运行时上下文]\n\n【查询扩展层】\n\n${archiveSectionText}`)
      }

      let nextText = rawText
      const archiveSectionPattern = /【远历史补充】[\s\S]*?(?=\n\n【查询相关线程】|\n\n【查询相关状态】|\n\n【查询相关关系】|\n\n【查询相关事件】|\n\n【查询相关实体】|$)/u
      if (archiveSectionPattern.test(nextText)) {
        nextText = nextText.replace(archiveSectionPattern, archiveSectionText)
      } else if (/【查询扩展层】/u.test(nextText)) {
        nextText = nextText.replace(/【查询扩展层】/u, `【查询扩展层】\n\n${archiveSectionText}`)
      } else {
        nextText = `${nextText}\n\n【查询扩展层】\n\n${archiveSectionText}`
      }

      return replaceNarrativePlayerReferences(nextText.trim())
    }

    const allFocusedCandidates = [
      ...threadSourceForRerank
        .filter(item => !hotThreadIds.has(item?.id) && isNarrativeItemBeforeRecentWindow(item, normalizedRecentWindowStartIndex))
        .map(item => ({ kind: 'thread', item, score: computeNarrativeItemScore(item, normalizedQuery, 'thread') })),
      ...stateSourceForRerank
        .filter(item => !hotStateIds.has(item?.id) && isNarrativeItemBeforeRecentWindow(item, normalizedRecentWindowStartIndex))
        .map(item => ({ kind: 'state', item, score: computeNarrativeItemScore(item, normalizedQuery, 'state') })),
      ...relationSourceForRerank
        .filter(item => !hotRelationIds.has(item?.id) && isNarrativeItemBeforeRecentWindow(item, normalizedRecentWindowStartIndex))
        .map(item => ({ kind: 'relation', item, score: computeNarrativeItemScore(item, normalizedQuery, 'relation') })),
      ...eventSourceForRerank
        .filter(item => isNarrativeItemBeforeRecentWindow(item, normalizedRecentWindowStartIndex))
        .map(item => ({ kind: 'event', item, score: computeNarrativeItemScore(item, normalizedQuery, 'event') })),
      ...entitySourceForRerank
        .filter(item => isNarrativeItemBeforeRecentWindow(item, normalizedRecentWindowStartIndex))
        .map(item => ({ kind: 'entity', item, score: computeNarrativeItemScore(item, normalizedQuery, 'entity') })),
      ...archiveSourceForRerank
        .filter(item => isNarrativeItemBeforeRecentWindow(item, normalizedRecentWindowStartIndex))
        .map(item => ({ kind: 'archive', item, score: computeNarrativeItemScore(item, normalizedQuery, 'archive') }))
    ]

    // 按分数排序后截断到候选总上限
    const focusedCandidateEntries = allFocusedCandidates
      .sort((left, right) => {
        const leftStrongHit = left.kind === 'archive' && left.item?.source === 'vector_memory' && left.item?.keywordStrongHit === true
        const rightStrongHit = right.kind === 'archive' && right.item?.source === 'vector_memory' && right.item?.keywordStrongHit === true
        if (Number(rightStrongHit) !== Number(leftStrongHit)) return Number(rightStrongHit) - Number(leftStrongHit)
        if (Number(right.score) !== Number(left.score)) return Number(right.score) - Number(left.score)
        const leftTime = Number(left.item?.updatedAt || left.item?.createdAt || 0)
        const rightTime = Number(right.item?.updatedAt || right.item?.createdAt || 0)
        return rightTime - leftTime
      })
      .slice(0, rerankCandidateTotalLimit)

    const focusedTotalLimit = Math.max(6, Math.floor(
      Number(options.focusedTotalLimit) || compilerCfg.rerankSelectedTotalLimit || 16
    ))
    const perKindLimits = {
      thread: Math.max(0, Math.floor(Number(options.focusedThreadLimit) || compilerCfg.rerankSelectedThreadLimit || 4)),
      state: Math.max(0, Math.floor(Number(options.focusedStateLimit) || compilerCfg.rerankSelectedStateLimit || 4)),
      relation: Math.max(0, Math.floor(Number(options.focusedRelationLimit) || compilerCfg.rerankSelectedRelationLimit || 3)),
      event: Math.max(1, Math.floor(Number(options.eventLimit) || compilerCfg.rerankSelectedEventLimit || config.value.retrieval?.eventTopK || 8)),
      entity: Math.max(1, Math.floor(Number(options.entityLimit) || compilerCfg.rerankSelectedEntityLimit || config.value.retrieval?.entityTopK || 6)),
      archive: Math.max(0, Math.floor(Number(options.archiveLimit) || compilerCfg.rerankSelectedArchiveLimit || config.value.retrieval?.archiveTopK || 4))
    }
    const focusedCandidateDebugEntries = buildNarrativeRerankDebugEntries(focusedCandidateEntries)
    const baseSectionsDebugSnapshot = cloneRuntimeSnapshotValue(baseResult.sections, {
      scene: [],
      threads: [],
      states: [],
      relations: [],
      events: [],
      entities: [],
      archives: []
    })
    const basePromptInjectedSections = {
      ...(baseResult.sections || {}),
      events: Array.isArray(baseResult.sections?.events) ? baseResult.sections.events : [],
      archives: prependRetrievedVectorMemoriesToArchives(baseResult.sections?.archives || [])
    }
    const baseArchiveInjectedCompiledText = injectArchiveSectionIntoCompiledText(
      baseResult.compiledText,
      basePromptInjectedSections.archives || []
    )
    const basePromptInjectedSectionsSnapshot = cloneRuntimeSnapshotValue(
      basePromptInjectedSections,
      baseSectionsDebugSnapshot
    )

    if (focusedCandidateEntries.length <= 1 || config.value.retrieval?.useRerank === false) {
      return {
        ...baseResult,
        compiledText: baseArchiveInjectedCompiledText,
        sections: basePromptInjectedSections,
        tokenEstimate: estimateTextTokens(baseArchiveInjectedCompiledText),
        meta: {
          ...baseResult.meta,
          queryRerankUsed: false,
          queryRerankRaw: '',
          queryRerankPromptText: '',
          queryRerankPromptMessages: [],
          queryRerankCandidateEntries: focusedCandidateDebugEntries,
          queryRerankSelectedEntries: [],
          compileSelectedSections: basePromptInjectedSectionsSnapshot,
          queryRerankMatchedCount: 0,
          focusedCandidateCount: focusedCandidateEntries.length,
          focusedTotalLimit,
          focusedSelectedCounts: {},
          vectorInjectedArchiveCount: injectedVectorArchiveSection.length
        }
      }
    }

    const promptMessages = buildNarrativeRerankMessages(normalizedQuery, focusedCandidateEntries)
    const queryRerankPromptText = formatNarrativePromptMessagesForDisplay(promptMessages)
    const queryRerankPromptMessages = cloneRuntimeSnapshotValue(promptMessages, [])
    const llmApiConfig = buildVectorChatApiConfig(
      config.value.retrieval?.rerankLlmApiPresetId ||
      config.value.apiPresetId ||
      null
    )

    try {
      const response = await callAI(llmApiConfig, promptMessages, null, null)
      const rawContent = typeof response?.content === 'string'
        ? response.content
        : (typeof response === 'string' ? response : '')
      const parsed = parseJSON(rawContent || '')
      // 兼容旧格式（纯数组）和新格式（对象含 rankings + needVectorRecall）
      const rerankItems = normalizeLlmRerankItems(
        Array.isArray(parsed) ? parsed : (parsed?.rankings || parsed?.items || [])
      )
      const llmNeedVectorRecall = Array.isArray(parsed) ? undefined : parsed?.needVectorRecall
      const llmVectorRecallReason = Array.isArray(parsed) ? '' : String(parsed?.vectorRecallReason || '').trim()
      const relationNetworkNamingContext = createNarrativeEntityCanonicalContext(memoryRuntime)
      const currentSceneRelationNetwork = (Array.isArray(parsed?.currentSceneRelationNetwork) ? parsed.currentSceneRelationNetwork : [])
        .map(item => normalizeNarrativeRelationNetworkItem(item, {}, { namingContext: relationNetworkNamingContext }))
        .filter(Boolean)
      const rerankResult = applyNarrativeRerankItems(focusedCandidateEntries, rerankItems, {
        totalLimit: focusedTotalLimit,
        perKindLimits
      })
      const rerankSelectedDebugEntries = buildNarrativeRerankDebugEntries(rerankResult.selected)

      const focusedThreadSection = rerankResult.grouped.threads || []
      const focusedStateSection = rerankResult.grouped.states || []
      const focusedRelationSection = rerankResult.grouped.relations || []
      const focusedEventSection = rerankResult.grouped.events || []
      const focusedEntitySection = rerankResult.grouped.entities || []
      const focusedArchiveSection = rerankResult.grouped.archives || []
      const finalArchiveSection = prependRetrievedVectorMemoriesToArchives(focusedArchiveSection)
      const relationNetworkPresentEntities = normalizeStringArray([
        ...(Array.isArray(baseResult.sections?.scene?.[0]?.presentEntities) ? baseResult.sections.scene[0].presentEntities : []),
        ...getCurrentMemoryRuntimePresentEntities(),
        ...normalizedQuery.entityTerms
      ], { limit: 12 })
      const presentEntityKeySet = new Set(relationNetworkPresentEntities.map(item => normalizeNarrativeSearchText(item)).filter(Boolean))
      const filteredSceneRelationNetwork = currentSceneRelationNetwork.filter((item) => {
        if (presentEntityKeySet.size === 0) return true
        const sourceKey = normalizeNarrativeSearchText(item?.sourceEntityId || '')
        const targetKey = normalizeNarrativeSearchText(item?.targetEntityId || '')
        return Boolean(sourceKey && targetKey && presentEntityKeySet.has(sourceKey) && presentEntityKeySet.has(targetKey))
      })
      const persistentRelationNetworkSection = selectNarrativeRelationNetworkItems(
        Array.isArray(memoryRuntime?.relationNetwork) ? memoryRuntime.relationNetwork : [],
        {
          presentEntities: relationNetworkPresentEntities,
          limit: Math.max(6, hotRelationSection.length + focusedRelationSection.length)
        }
      )
      const mergedRelationNetworkSection = mergeNarrativeRelationNetworkItems(
        persistentRelationNetworkSection,
        filteredSceneRelationNetwork,
        Math.max(
          persistentRelationNetworkSection.length,
          filteredSceneRelationNetwork.length,
          6
        )
      )

      const sections = {
        scene: baseResult.sections?.scene || [],
        threads: mergeNarrativeSectionItems(
          hotThreadSection,
          focusedThreadSection,
          'thread',
          hotThreadSection.length + focusedThreadSection.length
        ),
        states: mergeNarrativeSectionItems(
          hotStateSection,
          focusedStateSection,
          'state',
          hotStateSection.length + focusedStateSection.length
        ),
        relations: mergeNarrativeSectionItems(
          hotRelationSection,
          focusedRelationSection,
          'relation',
          hotRelationSection.length + focusedRelationSection.length
        ),
        relationNetwork: mergedRelationNetworkSection,
        events: focusedEventSection,
        entities: focusedEntitySection,
        archives: finalArchiveSection
      }

      const hotBlocks = [
        formatSceneAnchorBlock((sections.scene || [])[0]),
        formatListSection('热态线程', hotThreadSection, (item) => {
          const title = item?.title || item?.summary || item?.goal || ''
          const status = item?.status ? `（${item.status}）` : ''
          const blocker = item?.blockingReason ? `｜阻塞：${item.blockingReason}` : ''
          return title ? `- ${title}${status}${blocker}` : ''
        }, hotThreadSection.length),
        formatListSection('热态状态', hotStateSection, (item) => {
          const scope = item?.scopeId || item?.scopeType || '未知对象'
          const slotType = item?.slotType || '状态'
          const value = item?.value || item?.summary || ''
          return value ? `- ${scope}｜${slotType}：${value}` : ''
        }, hotStateSection.length),
        formatListSection('热态关系', hotRelationSection, (item) => {
          const source = item?.sourceEntityId || '未知'
          const target = item?.targetEntityId || '未知'
          const relationType = item?.relationType || item?.stance || '关系'
          const summary = item?.summary ? `｜${item.summary}` : ''
          return `- ${source} -> ${target}：${relationType}${summary}`
        }, hotRelationSection.length),
        formatListSection('人物关系网', persistentRelationNetworkSection, (item) => (
          formatNarrativeRelationNetworkLine(item, { includeSummary: true })
        ), persistentRelationNetworkSection.length)
      ].filter(Boolean)

      const focusedBlocks = [
        formatListSection('远历史补充', finalArchiveSection, formatInjectedArchiveLine, finalArchiveSection.length),
        formatListSection('查询相关线程', focusedThreadSection, (item) => {
          const title = item?.title || item?.summary || item?.goal || ''
          const status = item?.status ? `（${item.status}）` : ''
          return title ? `- ${title}${status}` : ''
        }, focusedThreadSection.length),
        formatListSection('查询相关状态', focusedStateSection, (item) => {
          const scope = item?.scopeId || item?.scopeType || '未知对象'
          const slotType = item?.slotType || '状态'
          const value = item?.value || item?.summary || ''
          return value ? `- ${scope}｜${slotType}：${value}` : ''
        }, focusedStateSection.length),
        formatListSection('查询相关关系', focusedRelationSection, (item) => {
          const source = item?.sourceEntityId || '未知'
          const target = item?.targetEntityId || '未知'
          const relationType = item?.relationType || item?.stance || '关系'
          return `- ${source} -> ${target}：${relationType}`
        }, focusedRelationSection.length),
        formatListSection('当前剧情人物关系网补齐', filteredSceneRelationNetwork, (item) => (
          formatNarrativeRelationNetworkLine(item, { includeSummary: true })
        ), filteredSceneRelationNetwork.length),
        formatListSection('查询相关事件', focusedEventSection, (item) => {
          const title = item?.title || item?.summary || ''
          const summary = item?.summary && item?.summary !== title ? `｜${item.summary}` : ''
          return title ? `- ${title}${summary}` : ''
        }, focusedEventSection.length),
        formatListSection('查询相关实体', focusedEntitySection, (item) => {
          const name = item?.name || item?.id || ''
          const type = item?.entityType ? `（${item.entityType}）` : ''
          const statusText = Array.isArray(item?.currentStatus) && item.currentStatus.length > 0
            ? `｜${item.currentStatus.join('；')}`
            : ''
          return name ? `- ${name}${type}${statusText}` : ''
        }, focusedEntitySection.length)
      ].filter(Boolean)

      const compiledBlocks = [
        hotBlocks.length > 0 ? `【热态常驻层】\n${hotBlocks.join('\n\n')}` : '',
        focusedBlocks.length > 0 ? `【查询扩展层】\n${focusedBlocks.join('\n\n')}` : ''
      ].filter(Boolean)

      const compiledText = compiledBlocks.length > 0
        ? replaceNarrativePlayerReferences(`[叙事运行时上下文]\n\n${compiledBlocks.join('\n\n')}`)
        : ''
      const compiledSectionsDebugSnapshot = cloneRuntimeSnapshotValue(sections, baseSectionsDebugSnapshot)

      // 合并 LLM 精排的向量召回判断与本地兜底判断
      const mergedSuggestedVectorRecall = Boolean(
        llmNeedVectorRecall === true ||
        (llmNeedVectorRecall === undefined && baseResult.meta.suggestedVectorRecall)
      )

      const result = {
        compiledText,
        sections,
        tokenEstimate: estimateTextTokens(compiledText),
        meta: {
          ...baseResult.meta,
          suggestedVectorRecall: mergedSuggestedVectorRecall,
          llmNeedVectorRecall: llmNeedVectorRecall ?? null,
          llmVectorRecallReason: llmVectorRecallReason || '',
          includedThreadIds: sections.threads.map(item => item?.id).filter(Boolean),
          includedStateIds: sections.states.map(item => item?.id).filter(Boolean),
          includedEventIds: sections.events.map(item => item?.id).filter(Boolean),
          includedEntityIds: sections.entities.map(item => item?.id).filter(Boolean),
          focusedThreadIds: focusedThreadSection.map(item => item?.id).filter(Boolean),
          focusedStateIds: focusedStateSection.map(item => item?.id).filter(Boolean),
          focusedRelationIds: focusedRelationSection.map(item => item?.id).filter(Boolean),
          queryRerankUsed: true,
          queryRerankRaw: rawContent,
          queryRerankPromptText,
          queryRerankPromptMessages,
          queryRerankCandidateEntries: focusedCandidateDebugEntries,
          queryRerankSelectedEntries: rerankSelectedDebugEntries,
          compileSelectedSections: compiledSectionsDebugSnapshot,
          queryRerankMatchedCount: rerankItems.length,
          focusedCandidateCount: focusedCandidateEntries.length,
          focusedTotalLimit,
          focusedSelectedCounts: rerankResult.kindCounts,
          vectorInjectedArchiveCount: injectedVectorArchiveSection.length,
          droppedReasons: compiledBlocks.length > 0 ? [] : ['compiled_context_empty']
        }
      }

      if (memoryRuntime) {
        memoryRuntime.lastCompiledContext = createStoredCompiledContextSnapshot({
          compiledAt: Date.now(),
          queryText: result.meta.queryText,
          compiledText: result.compiledText,
          tokenEstimate: result.tokenEstimate,
          meta: result.meta
        })
      }

      appendNarrativeDebugLog('compile', {
        mode: 'narrative_query_rerank',
        tokenEstimate: result.tokenEstimate,
        queryText: result.meta.queryText,
        focusedCandidateCount: result.meta.focusedCandidateCount,
        queryRerankMatchedCount: result.meta.queryRerankMatchedCount,
        hotCoverageScore: result.meta.hotCoverageScore,
        suggestedVectorRecall: result.meta.suggestedVectorRecall,
        rawPreview: String(rawContent || '').trim()
      })

      return result
    } catch (error) {
      appendNarrativeDebugLog('compile', {
        mode: 'narrative_query_rerank_error',
        queryText: normalizedQuery.inputText,
        message: String(error?.message || error || '未知错误')
      })

      return {
        ...baseResult,
        compiledText: baseArchiveInjectedCompiledText,
        sections: basePromptInjectedSections,
        tokenEstimate: estimateTextTokens(baseArchiveInjectedCompiledText),
        meta: {
          ...baseResult.meta,
          queryRerankUsed: false,
          queryRerankRaw: '',
          queryRerankPromptText,
          queryRerankPromptMessages,
          queryRerankCandidateEntries: focusedCandidateDebugEntries,
          queryRerankSelectedEntries: [],
          compileSelectedSections: basePromptInjectedSectionsSnapshot,
          queryRerankError: String(error?.message || error || '未知错误'),
          queryRerankMatchedCount: 0,
          focusedCandidateCount: focusedCandidateEntries.length,
          focusedTotalLimit,
          focusedSelectedCounts: {},
          vectorInjectedArchiveCount: injectedVectorArchiveSection.length
        }
      }
    }
  }

  async function judgeNarrativeConflict(currentObject, incomingObject) {
    const apiConfig = buildNarrativeConflictJudgeApiConfig()
    
    if (!apiConfig || !apiConfig.key || !apiConfig.model) {
      return { action: 'keep_both', reason: 'Missing API config', confidence: 1 }
    }

    const promptTemplate = getNarrativeConflictJudgePromptTemplate()
    const playerName = getCurrentMemoryPlayerName()
    const promptMessage = promptTemplate
      .replace(/\{\{玩家名字\}\}/g, playerName)
      .replace(/\{\{currentObject\}\}/g, JSON.stringify(currentObject, null, 2))
      .replace(/\{\{incomingObject\}\}/g, JSON.stringify(incomingObject, null, 2))

    const promptMessages = [{ role: 'user', content: promptMessage }]

    try {
      const response = await callAI(apiConfig, promptMessages, null, null)
      const rawResponse = typeof response?.content === 'string'
        ? response.content
        : (typeof response === 'string' ? response : '')

      let result = null
      try {
        result = JSON.parse(rawResponse)
      } catch (e) {
        const match = rawResponse.match(/```json\s*([\s\S]*?)\s*```/)
        if (match) {
           result = JSON.parse(match[1])
        } else {
           const idx = rawResponse.indexOf('{')
           const end = rawResponse.lastIndexOf('}')
           if (idx !== -1 && end !== -1) {
             result = JSON.parse(rawResponse.substring(idx, end + 1))
           }
        }
      }
      
      if (result && result.action) {
        return {
           action: result.action,
           reason: result.reason || '',
           confidence: result.confidence || 0,
           rawResponse
        }
      } else {
        return { action: 'keep_both', reason: 'Invalid JSON response', confidence: 0, rawResponse }
      }
    } catch (e) {
      console.warn('[Memory] judgeNarrativeConflict failed:', e)
      return { action: 'keep_both', reason: e.message, confidence: 0 }
    }
  }

  async function ingestRecentNarrativeBatch(messages, options = {}) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!memoryRuntime) {
      return { success: false, message: '无法初始化新的记忆运行态' }
    }

    const safeMessages = resolveNarrativeSourceMessages(messages)
    const safeSource = typeof options.source === 'string' && options.source.trim()
      ? options.source.trim()
      : 'narrative_ingest'
    const retryCount = Math.max(0, Math.floor(Number(
      options.retryCount ?? config.value.writePipeline?.retryCount ?? 0
    ) || 0))
    const retryDelayMs = Math.max(0, Math.floor(Number(
      options.retryDelayMs ?? config.value.writePipeline?.retryDelayMs ?? 1200
    ) || 0))
    const forceIngest = options.force === true
    const disableLock = options.disableLock === true
    const maxAttempts = retryCount + 1

    const executeIngest = async () => {
      const recentWindow = buildRecentHistoryWindow(safeMessages, {
        recentTurnPairs: options.recentTurnPairs
      })
      let attemptIndex = 0

      while (attemptIndex < maxAttempts) {
        memoryRuntime.lastIngestAttemptAt = Date.now()

        const startCursor = Math.max(0, Math.floor(Number(memoryRuntime.lastIngestCursor) || 0))
        const minBatchTurns = Math.max(1, Math.floor(Number(config.value.writePipeline?.minBatchTurns) || 1))
        const rawMaxBatch = Number(config.value.writePipeline?.maxBatchTurns)
        const maxBatchTurns = rawMaxBatch === -1 ? Infinity : Math.max(minBatchTurns, Math.floor(rawMaxBatch) || 4)
        const maxBatchMessages = Math.max(2, maxBatchTurns * 2)
        const stableEndIndex = getNarrativeStableIngestEndIndex(safeMessages)
        const stableMessages = stableEndIndex >= 0
          ? safeMessages.slice(0, stableEndIndex + 1)
          : []

        const pendingEntries = stableMessages
          .slice(startCursor)
          .map((msg, offset) => ({ index: startCursor + offset, msg }))
          .filter(({ msg }) => isNarrativeIngestibleMessage(msg))

        let pendingEntriesForRun = pendingEntries
        if (forceIngest && pendingEntriesForRun.length === 0) {
          // 手动重试时，不应回溯整段历史（maxBatchTurns 可能为 -1 => Infinity）；
          // 只回放“最近一层”窗口，保持与正常正文后写入的语义一致。
          const fallbackEntries = stableMessages
            .map((msg, index) => ({ index, msg }))
            .filter(({ msg }) => isNarrativeIngestibleMessage(msg))
            .slice(-2)
          if (fallbackEntries.length > 0) {
            pendingEntriesForRun = fallbackEntries
          }
        }

        if (pendingEntriesForRun.length === 0) {
          memoryRuntime.lastIngestCursor = Math.max(0, stableEndIndex + 1)
          markNarrativeIngestSuccess(memoryRuntime, {
            cursor: memoryRuntime.lastIngestCursor
          })
          const autoColdifyResult = performAutoColdification(memoryRuntime)
          if (autoColdifyResult.changed) {
            appendNarrativeDebugLog('write', {
              mode: 'auto_coldification',
              source: safeSource,
              coldifiedEvents: autoColdifyResult.coldifiedEvents,
              archivedEvents: autoColdifyResult.archivedEvents,
              archivedThreads: autoColdifyResult.archivedThreads,
              expiredStates: autoColdifyResult.expiredStates
            })
          }
          store.saveGame()
          notifyMemoryRuntimeChanged()
          return {
            success: true,
            count: 0,
            message: '暂无新的剧情批次需要进入新记忆流水线',
            recentWindow,
            retryCountUsed: attemptIndex,
            attemptsUsed: attemptIndex + 1,
            source: safeSource,
            backlog: getNarrativeIngestBacklog(safeMessages),
            autoColdifyResult
          }
        }

        const selectedEntries = pendingEntriesForRun.slice(0, maxBatchMessages)
        if (!forceIngest && selectedEntries.length < minBatchTurns && pendingEntriesForRun.length < minBatchTurns) {
          return {
            success: true,
            count: 0,
            message: '新的剧情批次尚未达到写入阈值',
            recentWindow,
            retryCountUsed: attemptIndex,
            attemptsUsed: attemptIndex + 1,
            source: safeSource,
            backlog: getNarrativeIngestBacklog(safeMessages)
          }
        }

        const batchText = buildNarrativeBatchText(selectedEntries)
        const sourceMeta = {
          sourceStartIndex: selectedEntries[0]?.index ?? startCursor,
          sourceEndIndex: selectedEntries[selectedEntries.length - 1]?.index ?? startCursor,
          updatedAt: Date.now(),
          batchText,
          sourceText: batchText
        }

        const promptMessages = buildNarrativeIngestMessages(selectedEntries)
        const chatApiConfig = buildNarrativeChatApiConfig()

        try {
          const response = await callAI(chatApiConfig, promptMessages, null, null)
          const rawResponse = typeof response?.content === 'string'
            ? response.content
            : (typeof response === 'string' ? response : '')
          const parsedPayload = parseNarrativeIngestPayload(rawResponse)

          if (config.value.writePipeline?.conflictJudgeEnabled) {
            const conflictTasks = []
            const checkConflict = (incomingList, runtimeList, type) => {
              if (!Array.isArray(incomingList)) return
              for (let i = 0; i < incomingList.length; i++) {
                const incoming = incomingList[i]
                if (!incoming || !incoming.id) continue
                const existing = (runtimeList || []).find(x => x.id === incoming.id)
                if (existing) {
                  conflictTasks.push(async () => {
                    const result = await judgeNarrativeConflict(existing, incoming)
                    appendNarrativeDebugLog('ingest', {
                      mode: 'conflict_judge',
                      type,
                      id: incoming.id,
                      action: result.action,
                      reason: result.reason
                    })
                    if (result.action === 'reject_incoming') {
                      incomingList[i] = null
                    } else if (result.action === 'keep_both') {
                      incoming.id = `${incoming.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
                    } else if (result.action === 'mark_expired') {
                      existing.status = type === 'eventCandidates' ? 'archived' : (type === 'threadUpserts' ? 'resolved' : 'expired')
                      incoming.id = `${incoming.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`
                    }
                  })
                }
              }
            }

            checkConflict(parsedPayload.threadUpserts, memoryRuntime.activeThreads, 'threadUpserts')
            checkConflict(parsedPayload.stateSlotUpserts, memoryRuntime.stateSlots, 'stateSlotUpserts')
            checkConflict(parsedPayload.relationUpserts, memoryRuntime.relationEdges, 'relationUpserts')
            checkConflict(parsedPayload.eventCandidates, memoryRuntime.eventCards, 'eventCandidates')
            checkConflict(parsedPayload.entityPatches, memoryRuntime.entityCards, 'entityPatches')

            if (conflictTasks.length > 0) {
              await Promise.all(conflictTasks.map(t => t()))

              if (parsedPayload.threadUpserts) parsedPayload.threadUpserts = parsedPayload.threadUpserts.filter(Boolean)
              if (parsedPayload.stateSlotUpserts) parsedPayload.stateSlotUpserts = parsedPayload.stateSlotUpserts.filter(Boolean)
              if (parsedPayload.relationUpserts) parsedPayload.relationUpserts = parsedPayload.relationUpserts.filter(Boolean)
              if (parsedPayload.eventCandidates) parsedPayload.eventCandidates = parsedPayload.eventCandidates.filter(Boolean)
              if (parsedPayload.entityPatches) parsedPayload.entityPatches = parsedPayload.entityPatches.filter(Boolean)
            }
          }

          const nextIngestCursor = (selectedEntries[selectedEntries.length - 1]?.index ?? startCursor) + 1
          const applyResult = applyNarrativeIngestPayload(memoryRuntime, parsedPayload, sourceMeta)

          let summaryPromptMessages = []
          let summaryRawResponse = ''
          let summaryPayload = {}
          let summaryStats = null
          let summaryApplyResult = { otherCharacterCount: 0, playerCount: 0, itemCount: 0, eventCount: 0, archiveCount: 0, vectorCount: 0 }
          let summaryError = null
          let summaryUsed = false

          // 一键重建场景下传入 skipSummary：保留现有 summarySaveHistory，
          // 不再重新调用摘要 API，避免重复入库与额外开销。
          const summaryPipelineEnabled = (config.value.writePipeline?.saveSummaryAfterIngest !== false) && options.skipSummary !== true
          if (summaryPipelineEnabled) {
            summaryPromptMessages = buildNarrativeSummaryMessages({
              batchText
            })

            try {
              const summaryResponse = await callAI(
                buildNarrativeSummaryApiConfig(),
                summaryPromptMessages,
                null,
                null
              )
              summaryRawResponse = typeof summaryResponse?.content === 'string'
                ? summaryResponse.content
                : (typeof summaryResponse === 'string' ? summaryResponse : '')
              summaryPayload = normalizeNarrativeSummaryPayload(
                parseNarrativeSummaryPayload(summaryRawResponse),
                sourceMeta
              )
              if (!String(summaryRawResponse || '').trim()) {
                throw new Error('摘要请求已发起，但返回内容为空。')
              }
              if (isNarrativeSummaryPayloadEmpty(summaryPayload)) {
                throw new Error('摘要请求已发起，但未输出任何有效摘要内容。')
              }
              summaryStats = summaryResponse?.stats || null
              summaryApplyResult = applyNarrativeSummaryPayload(memoryRuntime, summaryPayload, sourceMeta)
              summaryUsed = true
              pushNarrativeSummarySaveHistory(memoryRuntime, {
                savedAt: Date.now(),
                sourceStartIndex: sourceMeta.sourceStartIndex,
                sourceEndIndex: sourceMeta.sourceEndIndex,
                promptMessages: summaryPromptMessages,
                rawResponse: summaryRawResponse,
                payload: summaryPayload,
                keywords: extractNarrativeSummaryRecordKeywords({ payload: summaryPayload }),
                applyResult: summaryApplyResult,
                status: 'success'
              })

              appendNarrativeDebugLog('write', {
                mode: 'llm_summary_save',
                sourceStartIndex: sourceMeta.sourceStartIndex,
                sourceEndIndex: sourceMeta.sourceEndIndex,
                eventCount: summaryApplyResult.eventCount,
                archiveCount: summaryApplyResult.archiveCount,
                vectorCount: summaryApplyResult.vectorCount,
                rawPreview: String(summaryRawResponse || '').trim()
              })
            } catch (error) {
              summaryError = error
              pushNarrativeSummarySaveHistory(memoryRuntime, {
                savedAt: Date.now(),
                sourceStartIndex: sourceMeta.sourceStartIndex,
                sourceEndIndex: sourceMeta.sourceEndIndex,
                promptMessages: summaryPromptMessages,
                rawResponse: '',
                payload: {},
                applyResult: summaryApplyResult,
                status: 'error',
                error: String(error?.message || error || '未知错误')
              })

              appendNarrativeDebugLog('write', {
                mode: 'llm_summary_save_error',
                sourceStartIndex: sourceMeta.sourceStartIndex,
                sourceEndIndex: sourceMeta.sourceEndIndex,
                message: String(error?.message || error || '未知错误')
              })
            }
          }

          memoryRuntime.lastIngestCursor = nextIngestCursor
          markNarrativeIngestSuccess(memoryRuntime, {
            cursor: nextIngestCursor
          })
          const autoColdifyResult = performAutoColdification(memoryRuntime)

          appendNarrativeMutation(memoryRuntime, {
            type: 'ingest_batch',
            sourceStartIndex: sourceMeta.sourceStartIndex,
            sourceEndIndex: sourceMeta.sourceEndIndex,
            sceneUpdated: applyResult.sceneUpdated,
            threadCount: applyResult.threadCount,
            stateCount: applyResult.stateCount,
            relationCount: applyResult.relationCount,
            eventCount: applyResult.eventCount,
            entityCount: applyResult.entityCount,
            archiveCount: applyResult.archiveCount,
            summaryOtherCharacterCount: summaryApplyResult.otherCharacterCount,
            summaryPlayerCount: summaryApplyResult.playerCount,
            summaryItemCount: summaryApplyResult.itemCount,
            autoColdifiedEventCount: autoColdifyResult.coldifiedEvents,
            autoArchivedEventCount: autoColdifyResult.archivedEvents,
            autoArchivedThreadCount: autoColdifyResult.archivedThreads,
            expiredStateCleanupCount: autoColdifyResult.expiredStates,
            appliedCount: applyResult.appliedCount,
            lastIngestCursor: nextIngestCursor
          })

          if (autoColdifyResult.changed) {
            appendNarrativeDebugLog('write', {
              mode: 'auto_coldification',
              sourceStartIndex: sourceMeta.sourceStartIndex,
              sourceEndIndex: sourceMeta.sourceEndIndex,
              coldifiedEvents: autoColdifyResult.coldifiedEvents,
              archivedEvents: autoColdifyResult.archivedEvents,
              archivedThreads: autoColdifyResult.archivedThreads,
              expiredStates: autoColdifyResult.expiredStates,
              source: safeSource
            })
          }

          appendNarrativeDebugLog('write', {
            mode: 'llm_ingest',
            sourceStartIndex: sourceMeta.sourceStartIndex,
            sourceEndIndex: sourceMeta.sourceEndIndex,
            selectedCount: selectedEntries.length,
            appliedCount: applyResult.appliedCount,
            sceneUpdated: applyResult.sceneUpdated,
            threadCount: applyResult.threadCount,
            stateCount: applyResult.stateCount,
            relationCount: applyResult.relationCount,
            eventCount: applyResult.eventCount,
            entityCount: applyResult.entityCount,
            archiveCount: applyResult.archiveCount,
            summaryUsed,
            summaryOtherCharacterCount: summaryApplyResult.otherCharacterCount,
            summaryPlayerCount: summaryApplyResult.playerCount,
            summaryItemCount: summaryApplyResult.itemCount,
            autoColdifiedEventCount: autoColdifyResult.coldifiedEvents,
            autoArchivedEventCount: autoColdifyResult.archivedEvents,
            autoArchivedThreadCount: autoColdifyResult.archivedThreads,
            expiredStateCleanupCount: autoColdifyResult.expiredStates,
            rawPreview: String(rawResponse || '').trim(),
            dropReasons: applyResult.dropReasons,
            retryCountUsed: attemptIndex,
            source: safeSource
          })

          store.saveGame()
          notifyMemoryRuntimeChanged()

          const successMessage = applyResult.appliedCount > 0
            ? `已完成本层叙事记忆写入：场景${applyResult.sceneUpdated ? '1' : '0'}，线程${applyResult.threadCount}，状态${applyResult.stateCount}，关系${applyResult.relationCount}，事件${applyResult.eventCount}，实体${applyResult.entityCount}`
            : '已分析本层剧情，但未发现值得写入的新叙事记忆'

          return {
            success: true,
            count: applyResult.appliedCount,
            message: attemptIndex > 0
              ? `${successMessage}（第 ${attemptIndex + 1} 次尝试成功）`
              : successMessage,
            recentWindow,
            startCursor: sourceMeta.sourceStartIndex,
            endCursor: memoryRuntime.lastIngestCursor,
            promptMessages,
            rawResponse,
            stats: response?.stats || null,
            payload: parsedPayload,
            applyResult,
            summaryPromptMessages,
            summaryRawResponse,
            summaryStats,
            summaryPayload,
            summaryApplyResult,
            summaryError,
            autoColdifyResult,
            retryCountUsed: attemptIndex,
            attemptsUsed: attemptIndex + 1,
            didRetry: attemptIndex > 0,
            source: safeSource,
            backlog: getNarrativeIngestBacklog(safeMessages)
          }
        } catch (error) {
          const failureMessage = String(error?.message || '未知错误')
          const backlog = getNarrativeIngestBacklog(safeMessages)
          const willRetry = attemptIndex < retryCount
          const failureRecord = markNarrativeIngestFailure(memoryRuntime, {
            message: failureMessage,
            sourceStartIndex: sourceMeta.sourceStartIndex,
            sourceEndIndex: sourceMeta.sourceEndIndex,
            cursor: backlog.lastIngestCursor,
            pendingCount: backlog.pendingCount,
            attempt: attemptIndex + 1,
            maxAttempts,
            source: safeSource
          })

          appendNarrativeDebugLog('write', {
            mode: 'llm_ingest_error',
            sourceStartIndex: sourceMeta.sourceStartIndex,
            sourceEndIndex: sourceMeta.sourceEndIndex,
            message: failureMessage,
            attempt: attemptIndex + 1,
            maxAttempts,
            willRetry,
            source: safeSource
          })

          if (willRetry && typeof options.onRetry === 'function') {
            try {
              await Promise.resolve(options.onRetry({
                attempt: attemptIndex + 1,
                nextAttempt: attemptIndex + 2,
                maxAttempts,
                delayMs: retryDelayMs,
                error,
                failureRecord,
                backlog,
                source: safeSource,
                sourceStartIndex: sourceMeta.sourceStartIndex,
                sourceEndIndex: sourceMeta.sourceEndIndex
              }))
            } catch (hookError) {
              console.warn('[Memory] narrative ingest retry hook failed:', hookError)
            }
          }

          if (willRetry) {
            attemptIndex += 1
            await waitForMemoryDelay(retryDelayMs)
            continue
          }

          store.saveGame()
          notifyMemoryRuntimeChanged()
          return {
            success: false,
            message: `叙事记忆写入失败${retryCount > 0 ? `（已重试${retryCount}次）` : ''}: ${failureMessage}`,
            promptMessages,
            error,
            recentWindow,
            retryCountUsed: retryCount,
            attemptsUsed: maxAttempts,
            source: safeSource,
            backlog,
            lastFailure: failureRecord
          }
        }
      }

      return {
        success: false,
        message: '叙事记忆写入失败：达到最大重试次数后仍未成功',
        recentWindow,
        retryCountUsed: retryCount,
        attemptsUsed: maxAttempts,
        source: safeSource,
        backlog: getNarrativeIngestBacklog(safeMessages)
      }
    }

    return disableLock
      ? executeIngest()
      : withNarrativeIngestLock(memoryRuntime.bankId || store.currentSaveId || '__default__', executeIngest, options)
  }

  async function ensureNarrativeRuntimeFresh(messages = null, options = {}) {
    const safeMessages = resolveNarrativeSourceMessages(messages)
    const backlogBefore = getNarrativeIngestBacklog(safeMessages)
    if (backlogBefore.pendingCount === 0) {
      return {
        success: true,
        skipped: true,
        caughtUp: true,
        processedBatches: 0,
        retryCountUsed: 0,
        backlogBefore,
        backlogAfter: backlogBefore,
        message: '热态记忆已与当前剧情保持同步'
      }
    }

    const maxPasses = Math.max(1, Math.floor(Number(options.maxPasses) || 12))
    let processedBatches = 0
    let retryCountUsed = 0
    let previousCursor = backlogBefore.lastIngestCursor
    let lastResult = null

    for (let passIndex = 0; passIndex < maxPasses; passIndex++) {
      const currentBacklog = getNarrativeIngestBacklog(safeMessages)
      if (currentBacklog.pendingCount === 0) {
        return {
          success: true,
          skipped: false,
          caughtUp: true,
          processedBatches,
          retryCountUsed,
          backlogBefore,
          backlogAfter: currentBacklog,
          message: `热态记忆已补齐 ${backlogBefore.pendingLayerCount ?? backlogBefore.pendingCount} 层`
        }
      }

      lastResult = await ingestRecentNarrativeBatch(safeMessages, {
        ...options,
        force: true,
        disableLock: options.disableLock === true,
        source: options.source || 'narrative_catchup'
      })

      retryCountUsed += Math.max(0, Math.floor(Number(lastResult?.retryCountUsed) || 0))

      if (!lastResult?.success) {
        const backlogAfterFailure = getNarrativeIngestBacklog(safeMessages)
        return {
          success: false,
          skipped: false,
          caughtUp: false,
          processedBatches,
          retryCountUsed,
          backlogBefore,
          backlogAfter: backlogAfterFailure,
          lastResult,
          message: lastResult?.message || '热态记忆追平失败'
        }
      }

      processedBatches += 1
      const backlogAfterPass = getNarrativeIngestBacklog(safeMessages)
      if (backlogAfterPass.pendingCount === 0) {
        return {
          success: true,
          skipped: false,
          caughtUp: true,
          processedBatches,
          retryCountUsed,
          backlogBefore,
          backlogAfter: backlogAfterPass,
          lastResult,
          message: `热态记忆已补齐 ${backlogBefore.pendingCount} 层`
        }
      }

      if (backlogAfterPass.lastIngestCursor <= previousCursor) {
        // 如果是因为达到了最大批次长度（比如新档没有 pending，强制按 -2 层重写时）或者本身已无需继续推进
        if (options.force === true && backlogAfterPass.pendingCount === 0) {
          return {
            success: true,
            skipped: false,
            caughtUp: true,
            processedBatches,
            retryCountUsed,
            backlogBefore,
            backlogAfter: backlogAfterPass,
            lastResult,
            message: '已完成强制重写补齐'
          }
        }
        return {
          success: false,
          skipped: false,
          caughtUp: false,
          processedBatches,
          retryCountUsed,
          backlogBefore,
          backlogAfter: backlogAfterPass,
          lastResult,
          message: '热态记忆追平未取得进展，已停止继续补写'
        }
      }

      previousCursor = backlogAfterPass.lastIngestCursor
    }

    const backlogAfter = getNarrativeIngestBacklog(safeMessages)
    return {
      success: false,
      skipped: false,
      caughtUp: false,
      processedBatches,
      retryCountUsed,
      backlogBefore,
      backlogAfter,
      lastResult,
      message: `热态记忆追平达到批次上限，仍有 ${backlogAfter.pendingCount} 层未写入`
    }
  }

  async function rebuildNarrativeMemoryFromMessages(messages = null, options = {}) {
    const runtimeState = getRuntimeState({ createIfMissing: true })
    const currentRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!runtimeState || !currentRuntime) {
      return { success: false, rebuilt: false, message: '无法初始化叙事记忆运行态' }
    }

    const safeMessages = resolveNarrativeSourceMessages(messages)
    const lockKey = currentRuntime.bankId || store.currentSaveId || '__default__'

    // 一键重建只重建"热态编译"部分（场景锚点 / 活跃线程 / 状态槽 / 关系网 / 事件卡 / 实体卡 / 归档卡），
    // 不应该清掉每层独立摘要写入（角色记忆 / 玩家记忆 / 物品记忆 等保存在 summarySaveHistory 的内容），
    // 否则用户已沉淀的分层叙事摘要将被整个抹掉，只剩本次重建涉及的少数层。
    const preservedSummaryHistory = Array.isArray(currentRuntime.summarySaveHistory)
      ? currentRuntime.summarySaveHistory
        .filter(item => item && typeof item === 'object' && !Array.isArray(item))
        .map(item => ({ ...item }))
      : []
    const preservedLastSummarySave = currentRuntime.lastSummarySave && typeof currentRuntime.lastSummarySave === 'object' && !Array.isArray(currentRuntime.lastSummarySave)
      ? { ...currentRuntime.lastSummarySave }
      : null
    const preservedLastVectorExtractLayer = Number.isFinite(Number(currentRuntime.lastVectorExtractLayer))
      ? Math.max(0, Math.floor(Number(currentRuntime.lastVectorExtractLayer)))
      : 0

    const executeRebuild = async (lockContext = {}) => {
      runtimeState.memoryRuntime = createDefaultNarrativeMemoryRuntime()
      runtimeState.memoryRuntime.bankId = currentRuntime.bankId || (typeof store.currentSaveId === 'string' ? store.currentSaveId : '')
      runtimeState.memoryRuntime.lastRebuildAt = Date.now()
      // 恢复摘要类记忆（角色记忆 / 玩家记忆 / 物品记忆 / 事件 / 归档 / 向量 等都通过 summarySaveHistory 重建上层视图）
      runtimeState.memoryRuntime.summarySaveHistory = preservedSummaryHistory
      runtimeState.memoryRuntime.lastSummarySave = preservedLastSummarySave
      if (preservedLastVectorExtractLayer > 0) {
        runtimeState.memoryRuntime.lastVectorExtractLayer = preservedLastVectorExtractLayer
      }
      store.saveGame()
      notifyMemoryRuntimeChanged()

      const ensureResult = await ensureNarrativeRuntimeFresh(safeMessages, {
        ...options,
        force: true,
        disableLock: true,
        // 重建只刷新热态结构，不要重新跑摘要请求 —— 否则会和保留下来的旧摘要重复入库，
        // 既污染分层摘要，又消耗大量 token。
        skipSummary: true,
        source: options.source || 'manual_rebuild'
      })

      const rebuiltRuntime = getNarrativeRuntimeState({ createIfMissing: true })
      if (rebuiltRuntime) {
        rebuiltRuntime.lastRebuildAt = Date.now()
        // 二次兜底：万一 ensure 期间某条路径触发了清理，也把保留下来的摘要写回去。
        if (Array.isArray(rebuiltRuntime.summarySaveHistory) && rebuiltRuntime.summarySaveHistory.length === 0 && preservedSummaryHistory.length > 0) {
          rebuiltRuntime.summarySaveHistory = preservedSummaryHistory.map(item => ({ ...item }))
          rebuiltRuntime.lastSummarySave = preservedLastSummarySave ? { ...preservedLastSummarySave } : null
        }
      }
      store.saveGame()
      notifyMemoryRuntimeChanged()

      if (!ensureResult?.success) {
        return {
          ...ensureResult,
          success: false,
          rebuilt: false,
          queued: Boolean(lockContext?.queued),
          waitedForPreviousJob: Boolean(lockContext?.hadPreviousJob),
          message: `重建叙事热态记忆失败：${ensureResult?.message || '未知错误'}`
        }
      }

      return {
        ...ensureResult,
        success: true,
        rebuilt: true,
        queued: Boolean(lockContext?.queued),
        waitedForPreviousJob: Boolean(lockContext?.hadPreviousJob),
        message: `${lockContext?.queued ? '已在当前热态任务完成后' : '已'}重建叙事热态记忆（已保留 ${preservedSummaryHistory.length} 条历史摘要），累计补齐 ${ensureResult?.backlogBefore?.pendingCount || 0} 层`
      }
    }

    return withNarrativeIngestLock(lockKey, executeRebuild, { enqueue: true })
  }

  async function retryNarrativeSummaryRecord(recordOrId = null, messages = null) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!memoryRuntime) return { success: false, message: '无法获取叙事记忆运行态' }

    const safeMessages = resolveNarrativeSourceMessages(messages)
    const history = Array.isArray(memoryRuntime.summarySaveHistory) ? memoryRuntime.summarySaveHistory : []
    const recordKey = typeof recordOrId === 'string'
      ? recordOrId
      : (
          typeof recordOrId?.id === 'string' && recordOrId.id.trim()
            ? recordOrId.id.trim()
            : ''
        )

    let targetIndex = history.findIndex((item) => {
      if (!item || typeof item !== 'object') return false
      if (recordKey) {
        const itemId = String(item.id || '').trim()
        return itemId === recordKey || getNarrativeSummaryRecordLookupKey(item) === recordKey
      }
      return item === recordOrId
    })

    let failedRecord = targetIndex >= 0 ? history[targetIndex] : null

    if (targetIndex < 0 && !recordKey && recordOrId && typeof recordOrId === 'object') {
      const manualRangeRecord = {
        id: typeof recordOrId.id === 'string' ? recordOrId.id : '',
        sourceStartIndex: Number(recordOrId.sourceStartIndex),
        sourceEndIndex: Number(recordOrId.sourceEndIndex)
      }

      for (let i = history.length - 1; i >= 0; i -= 1) {
        const item = history[i]
        if (!item || typeof item !== 'object') continue
        if (hasNarrativeSummarySameSourceRange(item, manualRangeRecord)) {
          targetIndex = i
          failedRecord = item
          break
        }
      }

      if (targetIndex < 0) {
        failedRecord = manualRangeRecord
      }
    }

    if (targetIndex < 0 && !recordKey && (recordOrId === null || recordOrId === undefined)) {
      for (let i = history.length - 1; i >= 0; i--) {
        const item = history[i]
        if (!item || typeof item !== 'object') continue
        if (String(item.status || '').trim() === 'error') {
          targetIndex = i
          failedRecord = item
          break
        }
      }
    }

    let sourceStart = Number(failedRecord?.sourceStartIndex)
    let sourceEnd = Number(failedRecord?.sourceEndIndex)

    if (targetIndex < 0 && (!Number.isFinite(sourceStart) || !Number.isFinite(sourceEnd))) {
      const ingestibleEntries = safeMessages
        .map((msg, index) => ({ index, msg }))
        .filter(({ msg }) => isNarrativeIngestibleMessage(msg))

      if (ingestibleEntries.length === 0) {
        return { success: false, message: '当前没有可用于摘要重试的剧情消息。' }
      }

      // 没有失败记录时，兜底按“最近一层”重试，避免误回放到第一层。
      const fallbackEntries = ingestibleEntries.slice(-2)

      sourceStart = Number(fallbackEntries[0]?.index)
      sourceEnd = Number(fallbackEntries[fallbackEntries.length - 1]?.index)
      failedRecord = {
        id: '',
        sourceStartIndex: sourceStart,
        sourceEndIndex: sourceEnd
      }
    }

    if (!Number.isFinite(sourceStart) || !Number.isFinite(sourceEnd) || sourceStart < 0 || sourceEnd < sourceStart) {
      return { success: false, message: '该摘要异常记录缺少有效的来源范围。' }
    }

    const selectedEntries = []
    for (let i = sourceStart; i <= sourceEnd && i < safeMessages.length; i++) {
      const msg = safeMessages[i]
      if (isNarrativeIngestibleMessage(msg)) {
        selectedEntries.push({ index: i, msg })
      }
    }

    if (selectedEntries.length === 0) {
      return { success: false, message: '该摘要异常记录对应的消息范围已不可用。' }
    }

    const batchText = buildNarrativeBatchText(selectedEntries)
    const sourceMeta = {
      sourceStartIndex: sourceStart,
      sourceEndIndex: sourceEnd,
      updatedAt: Date.now()
    }

    let summaryPromptMessages = []
    let summaryRawResponse = ''
    let summaryPayload = {}
    let summaryApplyResult = { otherCharacterCount: 0, playerCount: 0, itemCount: 0, eventCount: 0, archiveCount: 0, vectorCount: 0 }

    try {
      summaryPromptMessages = buildNarrativeSummaryMessages({ batchText })

      const summaryResponse = await callAI(buildNarrativeSummaryApiConfig(), summaryPromptMessages, null, null)
      summaryRawResponse = typeof summaryResponse?.content === 'string'
        ? summaryResponse.content
        : (typeof summaryResponse === 'string' ? summaryResponse : '')
      summaryPayload = normalizeNarrativeSummaryPayload(
        parseNarrativeSummaryPayload(summaryRawResponse),
        sourceMeta
      )

      if (!String(summaryRawResponse || '').trim()) {
        throw new Error('摘要请求已发起，但返回内容为空。')
      }
      if (isNarrativeSummaryPayloadEmpty(summaryPayload)) {
        throw new Error('摘要请求已发起，但未输出任何有效摘要内容。')
      }

      summaryApplyResult = applyNarrativeSummaryPayload(memoryRuntime, summaryPayload, sourceMeta)

      const successRecord = createNarrativeSummarySaveRecord({
        id: failedRecord?.id,
        savedAt: Date.now(),
        sourceStartIndex: sourceStart,
        sourceEndIndex: sourceEnd,
        promptMessages: summaryPromptMessages,
        rawResponse: summaryRawResponse,
        payload: summaryPayload,
        keywords: extractNarrativeSummaryRecordKeywords({ payload: summaryPayload }),
        applyResult: summaryApplyResult,
        status: 'success'
      })

      if (targetIndex >= 0) {
        memoryRuntime.summarySaveHistory[targetIndex] = successRecord
      } else {
        pushNarrativeSummarySaveHistory(memoryRuntime, successRecord)
      }

      const sorted = [...memoryRuntime.summarySaveHistory]
        .filter(item => item && typeof item === 'object')
        .sort((a, b) => (Number(b.savedAt) || 0) - (Number(a.savedAt) || 0))
      memoryRuntime.lastSummarySave = sorted[0] ? { ...sorted[0] } : null

      appendNarrativeDebugLog('write', {
        mode: 'summary_retry_success',
        sourceStartIndex: sourceStart,
        sourceEndIndex: sourceEnd,
        otherCharacterCount: summaryApplyResult.otherCharacterCount,
        playerCount: summaryApplyResult.playerCount,
        itemCount: summaryApplyResult.itemCount
      })

      await store.saveGame()
      notifyMemoryRuntimeChanged()

      return {
        success: true,
        message: '摘要重试成功，已写回并刷新运行态。',
        applyResult: summaryApplyResult,
        rawResponse: summaryRawResponse,
        promptMessages: summaryPromptMessages,
        payload: summaryPayload
      }
    } catch (error) {
      const errorRecord = createNarrativeSummarySaveRecord({
        id: failedRecord?.id,
        savedAt: Date.now(),
        sourceStartIndex: sourceStart,
        sourceEndIndex: sourceEnd,
        promptMessages: summaryPromptMessages,
        rawResponse: '',
        payload: {},
        applyResult: summaryApplyResult,
        status: 'error',
        error: String(error?.message || error || '重试失败')
      })

      if (targetIndex >= 0) {
        memoryRuntime.summarySaveHistory[targetIndex] = errorRecord
      } else {
        pushNarrativeSummarySaveHistory(memoryRuntime, errorRecord)
      }

      appendNarrativeDebugLog('write', {
        mode: 'summary_retry_error',
        sourceStartIndex: sourceStart,
        sourceEndIndex: sourceEnd,
        message: String(error?.message || error || '重试失败')
      })

      await store.saveGame()
      notifyMemoryRuntimeChanged()

      return {
        success: false,
        message: `摘要重试失败：${String(error?.message || error || '未知错误')}`
      }
    }
  }

  async function repairNarrativeSummaries(messages = null) {
    return retryNarrativeSummaryRecord(null, messages)
  }

  function rollbackNarrativeMemoryFromIndex(messageIndex = 0) {
    const memoryRuntime = getNarrativeRuntimeState({ createIfMissing: true })
    if (!memoryRuntime) {
      return { success: false, removedCount: 0, removedSummaryCount: 0, rollbackIndex: 0, restoredFromCheckpoint: false }
    }

    const rollbackIndex = Math.max(0, Math.floor(Number(messageIndex) || 0))
    const shouldKeepByIndex = (item) => {
      if (!item || typeof item !== 'object') return false
      // 优先用 sourceStartIndex 判断：只要记忆项是在回溯点之前创建的就保留，
      // 即使它在之后被更新过（sourceEndIndex >= rollbackIndex）。
      // 回溯后重新写入会自然覆盖更新，避免因 sourceEndIndex 过严导致全部清空。
      if (Number.isFinite(Number(item.sourceStartIndex))) {
        return Number(item.sourceStartIndex) < rollbackIndex
      }
      if (Number.isFinite(Number(item.sourceEndIndex))) {
        return Number(item.sourceEndIndex) < rollbackIndex
      }
      return rollbackIndex > 0
    }
    const shouldKeepSummaryRecordByIndex = (item) => {
      if (!item || typeof item !== 'object') return false
      // 摘要历史是按批次写入的：只要该批次尾部触达回溯点，就必须整批移除。
      // 否则在缺少消息级记忆快照时，会出现“正文已回退，但旧摘要批次仍残留”的情况。
      if (Number.isFinite(Number(item.sourceEndIndex))) {
        return Number(item.sourceEndIndex) < rollbackIndex
      }
      if (Number.isFinite(Number(item.sourceStartIndex))) {
        return Number(item.sourceStartIndex) < rollbackIndex
      }
      return rollbackIndex > 0
    }
    const filterByIndex = (items = []) => Array.isArray(items) ? items.filter(shouldKeepByIndex) : []
    const isPlainObjectRecord = (item) => item && typeof item === 'object' && !Array.isArray(item)
    const getSummaryRecordIdentity = (item) => {
      const id = typeof item?.id === 'string' ? item.id.trim() : ''
      const savedAt = Math.max(0, Math.floor(Number(item?.savedAt) || 0))
      return `${id}::${savedAt}`
    }
    const filterSummaryHistoryByIndex = (records = []) => {
      const keptRecords = Array.isArray(records)
        ? records.filter(isPlainObjectRecord).filter(shouldKeepSummaryRecordByIndex)
        : []
      const latestSummarySave = isPlainObjectRecord(memoryRuntime.lastSummarySave)
        ? createNarrativeSummarySaveRecord(memoryRuntime.lastSummarySave)
        : null

      if (latestSummarySave && shouldKeepSummaryRecordByIndex(latestSummarySave)) {
        const latestIdentity = getSummaryRecordIdentity(latestSummarySave)
        if (!keptRecords.some(item => getSummaryRecordIdentity(item) === latestIdentity)) {
          keptRecords.push(latestSummarySave)
        }
      }

      return keptRecords
        .sort((left, right) => {
          const leftSavedAt = Math.max(0, Math.floor(Number(left?.savedAt) || 0))
          const rightSavedAt = Math.max(0, Math.floor(Number(right?.savedAt) || 0))
          if (leftSavedAt !== rightSavedAt) {
            return leftSavedAt - rightSavedAt
          }
          return String(left?.id || '').localeCompare(String(right?.id || ''))
        })
    }

    const currentLastIngestCursor = Math.max(0, Math.floor(Number(memoryRuntime.lastIngestCursor) || 0))
    const beforeStats = countNarrativeRuntimeObjects(memoryRuntime)
    const beforeSummaryHistoryCount = Array.isArray(memoryRuntime.summarySaveHistory)
      ? memoryRuntime.summarySaveHistory.filter(isPlainObjectRecord).length
      : 0
    const availableCheckpoints = Array.isArray(memoryRuntime.checkpoints) ? memoryRuntime.checkpoints.slice() : []
    const restoredCheckpoint = availableCheckpoints
      .filter(item => item && typeof item === 'object' && Number(item.lastIngestCursor || 0) <= rollbackIndex)
      .sort((left, right) => Number(left.lastIngestCursor || 0) - Number(right.lastIngestCursor || 0))
      .pop() || null

    const cloneRuntimeRecord = (item) => isPlainObjectRecord(item) ? { ...item } : null
    const numberOrNull = (value) => Number.isFinite(Number(value)) ? Number(value) : null
    const getRuntimeRecordIdentity = (item, fallbackKey = 'record') => {
      const id = typeof item?.id === 'string' ? item.id.trim() : ''
      if (id) return `${fallbackKey}:${id}`

      const scopeId = typeof item?.scopeId === 'string' ? item.scopeId.trim() : ''
      const slotType = typeof item?.slotType === 'string' ? item.slotType.trim() : ''
      if (scopeId || slotType) return `${fallbackKey}:${scopeId}:${slotType}`

      const sourceEntityId = typeof item?.sourceEntityId === 'string' ? item.sourceEntityId.trim() : ''
      const targetEntityId = typeof item?.targetEntityId === 'string' ? item.targetEntityId.trim() : ''
      const relationType = typeof item?.relationType === 'string' ? item.relationType.trim() : ''
      if (sourceEntityId || targetEntityId || relationType) {
        return `${fallbackKey}:${sourceEntityId}:${targetEntityId}:${relationType}`
      }

      return `${fallbackKey}:${JSON.stringify([
        item?.title || '',
        item?.name || '',
        item?.sourceStartIndex ?? '',
        item?.sourceEndIndex ?? ''
      ])}`
    }
    const buildRollbackRecordSummary = (item, fallbackKey = 'record') => {
      const cloned = cloneRuntimeRecord(item)
      if (!cloned) return null
      const sourceStartIndex = numberOrNull(cloned?.sourceStartIndex)
      const sourceEndIndex = numberOrNull(cloned?.sourceEndIndex)
      return {
        identity: getRuntimeRecordIdentity(cloned, fallbackKey),
        sourceStartIndex,
        sourceEndIndex,
        crossRollback: sourceStartIndex !== null && sourceStartIndex < rollbackIndex && sourceEndIndex !== null && sourceEndIndex >= rollbackIndex
      }
    }
    const buildRollbackRetentionDiagnostics = (items = [], fallbackKey = 'record') => {
      if (!Array.isArray(items)) {
        return {
          keptCount: 0,
          crossRollbackCount: 0,
          crossRollbackSamples: []
        }
      }

      const keptItems = items
        .map(item => cloneRuntimeRecord(item))
        .filter(Boolean)
      const crossRollbackItems = keptItems
        .map(item => buildRollbackRecordSummary(item, fallbackKey))
        .filter(item => item?.crossRollback)

      return {
        keptCount: keptItems.length,
        crossRollbackCount: crossRollbackItems.length,
        crossRollbackSamples: crossRollbackItems.slice(0, 5)
      }
    }
    const buildRollbackOverrideDiagnostics = (baseItems = [], currentItems = [], fallbackKey = 'record') => {
      const baseMap = new Map()
      const currentMap = new Map()

      ;(Array.isArray(baseItems) ? baseItems : []).forEach((item) => {
        const cloned = cloneRuntimeRecord(item)
        if (!cloned) return
        baseMap.set(getRuntimeRecordIdentity(cloned, fallbackKey), cloned)
      })

      ;(Array.isArray(currentItems) ? currentItems : []).forEach((item) => {
        const cloned = cloneRuntimeRecord(item)
        if (!cloned) return
        currentMap.set(getRuntimeRecordIdentity(cloned, fallbackKey), cloned)
      })

      const overlapSamples = []
      let overlapCount = 0
      let currentCrossRollbackCount = 0

      currentMap.forEach((item, identity) => {
        const checkpointItem = baseMap.get(identity)
        if (!checkpointItem) return

        overlapCount += 1
        const currentSummary = buildRollbackRecordSummary(item, fallbackKey)
        const checkpointSummary = buildRollbackRecordSummary(checkpointItem, fallbackKey)
        if (currentSummary?.crossRollback) {
          currentCrossRollbackCount += 1
        }
        if (overlapSamples.length < 5) {
          overlapSamples.push({
            identity,
            currentStartIndex: currentSummary?.sourceStartIndex ?? null,
            currentEndIndex: currentSummary?.sourceEndIndex ?? null,
            checkpointStartIndex: checkpointSummary?.sourceStartIndex ?? null,
            checkpointEndIndex: checkpointSummary?.sourceEndIndex ?? null,
            currentCrossRollback: Boolean(currentSummary?.crossRollback)
          })
        }
      })

      return {
        overlapCount,
        currentCrossRollbackCount,
        overlapSamples
      }
    }
    const mergeRuntimeRecords = (baseItems = [], currentItems = [], fallbackKey = 'record') => {
      const mergedMap = new Map()

      ;[baseItems, currentItems].forEach((items) => {
        if (!Array.isArray(items)) return
        items.forEach((item) => {
          const cloned = cloneRuntimeRecord(item)
          if (!cloned) return
          mergedMap.set(getRuntimeRecordIdentity(cloned, fallbackKey), cloned)
        })
      })

      return Array.from(mergedMap.values())
    }

    const currentSceneAnchor = memoryRuntime.sceneAnchor && shouldKeepByIndex(memoryRuntime.sceneAnchor)
      ? cloneNarrativeSnapshotValue(memoryRuntime.sceneAnchor)
      : null
    const currentActiveThreads = filterByIndex(memoryRuntime.activeThreads)
    const currentStateSlots = filterByIndex(memoryRuntime.stateSlots)
    const currentRelationEdges = filterByIndex(memoryRuntime.relationEdges)
    const currentRelationNetwork = filterByIndex(memoryRuntime.relationNetwork)
    const currentEventCards = filterByIndex(memoryRuntime.eventCards)
    const currentEntityCards = filterByIndex(memoryRuntime.entityCards)
    const currentArchiveCards = filterByIndex(memoryRuntime.archiveCards)

    // 检查点已经通过 lastIngestCursor <= rollbackIndex 筛选，
    // 其内容代表回溯点之前的干净快照，不应再用 shouldKeepByIndex 重新过滤，
    // 否则当 rollbackIndex 恰好等于检查点 lastIngestCursor 时会把全部项清空。
    const checkpointSceneAnchor = restoredCheckpoint?.sceneAnchor
      ? cloneNarrativeSnapshotValue(restoredCheckpoint.sceneAnchor)
      : null
    const cloneCheckpointArray = (arr) => Array.isArray(arr) ? cloneNarrativeSnapshotValue(arr) : []
    const checkpointActiveThreads = cloneCheckpointArray(restoredCheckpoint?.activeThreads)
    const checkpointStateSlots = cloneCheckpointArray(restoredCheckpoint?.stateSlots)
    const checkpointRelationEdges = cloneCheckpointArray(restoredCheckpoint?.relationEdges)
    const checkpointRelationNetwork = cloneCheckpointArray(restoredCheckpoint?.relationNetwork)
    const checkpointEventCards = cloneCheckpointArray(restoredCheckpoint?.eventCards)
    const checkpointEntityCards = cloneCheckpointArray(restoredCheckpoint?.entityCards)
    const checkpointArchiveCards = cloneCheckpointArray(restoredCheckpoint?.archiveCards)
    const checkpointCursor = Math.max(0, Math.floor(Number(restoredCheckpoint?.lastIngestCursor) || 0))
    const hasExactCheckpoint = Boolean(restoredCheckpoint) && checkpointCursor === rollbackIndex

    const rollbackDiagnostics = {
      currentRetained: {
        sceneAnchor: buildRollbackRecordSummary(currentSceneAnchor, 'scene'),
        threads: buildRollbackRetentionDiagnostics(currentActiveThreads, 'thread'),
        states: buildRollbackRetentionDiagnostics(currentStateSlots, 'state'),
        relations: buildRollbackRetentionDiagnostics(currentRelationEdges, 'relation'),
        relationNetwork: buildRollbackRetentionDiagnostics(currentRelationNetwork, 'relation_network'),
        events: buildRollbackRetentionDiagnostics(currentEventCards, 'event'),
        entities: buildRollbackRetentionDiagnostics(currentEntityCards, 'entity'),
        archives: buildRollbackRetentionDiagnostics(currentArchiveCards, 'archive')
      },
      checkpointBase: {
        sceneAnchor: buildRollbackRecordSummary(checkpointSceneAnchor, 'scene'),
        threadCount: checkpointActiveThreads.length,
        stateCount: checkpointStateSlots.length,
        relationCount: checkpointRelationEdges.length,
        relationNetworkCount: checkpointRelationNetwork.length,
        eventCount: checkpointEventCards.length,
        entityCount: checkpointEntityCards.length,
        archiveCount: checkpointArchiveCards.length
      },
      mergeOverrides: {
        threads: buildRollbackOverrideDiagnostics(checkpointActiveThreads, currentActiveThreads, 'thread'),
        states: buildRollbackOverrideDiagnostics(checkpointStateSlots, currentStateSlots, 'state'),
        relations: buildRollbackOverrideDiagnostics(checkpointRelationEdges, currentRelationEdges, 'relation'),
        relationNetwork: buildRollbackOverrideDiagnostics(checkpointRelationNetwork, currentRelationNetwork, 'relation_network'),
        events: buildRollbackOverrideDiagnostics(checkpointEventCards, currentEventCards, 'event'),
        entities: buildRollbackOverrideDiagnostics(checkpointEntityCards, currentEntityCards, 'entity'),
        archives: buildRollbackOverrideDiagnostics(checkpointArchiveCards, currentArchiveCards, 'archive')
      }
    }

    appendNarrativeDebugLog('write', {
      action: 'rollback_premerge_diagnostics',
      rollbackIndex,
      restoredFromCheckpoint: Boolean(restoredCheckpoint),
      checkpointId: restoredCheckpoint?.id || '',
      checkpointCursor: Number(restoredCheckpoint?.lastIngestCursor || 0),
      diagnostics: rollbackDiagnostics
    })

    memoryRuntime.sceneAnchor = hasExactCheckpoint
      ? (checkpointSceneAnchor || null)
      : (currentSceneAnchor || checkpointSceneAnchor || null)
    memoryRuntime.activeThreads = hasExactCheckpoint
      ? checkpointActiveThreads
      : mergeRuntimeRecords(checkpointActiveThreads, currentActiveThreads, 'thread')
    memoryRuntime.stateSlots = hasExactCheckpoint
      ? checkpointStateSlots
      : mergeRuntimeRecords(checkpointStateSlots, currentStateSlots, 'state')
    memoryRuntime.relationEdges = hasExactCheckpoint
      ? checkpointRelationEdges
      : mergeRuntimeRecords(checkpointRelationEdges, currentRelationEdges, 'relation')
    memoryRuntime.relationNetwork = hasExactCheckpoint
      ? checkpointRelationNetwork
      : mergeRuntimeRecords(checkpointRelationNetwork, currentRelationNetwork, 'relation_network')
    memoryRuntime.eventCards = hasExactCheckpoint
      ? checkpointEventCards
      : mergeRuntimeRecords(checkpointEventCards, currentEventCards, 'event')
    memoryRuntime.entityCards = hasExactCheckpoint
      ? checkpointEntityCards
      : mergeRuntimeRecords(checkpointEntityCards, currentEntityCards, 'entity')
    memoryRuntime.archiveCards = hasExactCheckpoint
      ? checkpointArchiveCards
      : mergeRuntimeRecords(checkpointArchiveCards, currentArchiveCards, 'archive')
    memoryRuntime.mutationLog = filterByIndex(memoryRuntime.mutationLog)
    memoryRuntime.checkpoints = availableCheckpoints
      .filter(item => item && typeof item === 'object' && Number(item.lastIngestCursor || 0) <= rollbackIndex)
    memoryRuntime.summarySaveHistory = filterSummaryHistoryByIndex(memoryRuntime.summarySaveHistory)
    memoryRuntime.lastSummarySave = memoryRuntime.summarySaveHistory.length > 0
      ? { ...memoryRuntime.summarySaveHistory[memoryRuntime.summarySaveHistory.length - 1] }
      : null
    memoryRuntime.lastCompiledContext = null
    memoryRuntime.lastRuntimeFlow = null
    memoryRuntime.lastRetrievePlan = null
    memoryRuntime.lastIngestCursor = Math.min(
      rollbackIndex,
      Math.max(currentLastIngestCursor, checkpointCursor)
    )

    const afterStats = countNarrativeRuntimeObjects(memoryRuntime)
    const removedCount = Math.max(0, beforeStats.totalCount - afterStats.totalCount)
    const removedSummaryCount = Math.max(0, beforeSummaryHistoryCount - memoryRuntime.summarySaveHistory.length)
    appendNarrativeDebugLog('write', {
      action: 'rollback',
      rollbackIndex,
      removedCount,
      removedSummaryCount,
      restoredFromCheckpoint: Boolean(restoredCheckpoint),
      checkpointId: restoredCheckpoint?.id || '',
      checkpointCursor: Number(restoredCheckpoint?.lastIngestCursor || 0)
    })
    // 注意：此处不再自行触发 store.saveGame()，
    // 由调用方（如 resendStoryMessageByIndex）在完成所有回滚后统一调度延迟存档，
    // 避免在重发流程中产生阻塞式全量存档导致 UI 冻结。

    return {
      success: true,
      removedCount,
      removedSummaryCount,
      rollbackIndex,
      restoredFromCheckpoint: Boolean(restoredCheckpoint),
      checkpointId: restoredCheckpoint?.id || '',
      diagnostics: rollbackDiagnostics
    }
  }

  return {
    config,
    saveConfig,
    getNarrativeRuntimeState,
    getNarrativeIngestStatus,
    getNarrativeSummarySyncStatus,
    buildRecentHistoryWindow,
    buildSummaryHistoryTextBeforeRecentWindow,
    buildPromptReadyChatHistory,
    compileNarrativePromptContext,
    previewCompiledNarrativeContext,
    compileNarrativePromptContextAdvanced,
    createNarrativeRuntimeSnapshot,
    restoreNarrativeRuntimeSnapshot,
    rollbackStoryResendMemoryState,
    setLatestRuntimeFlowSnapshot,
    ingestRecentNarrativeBatch,
    ensureNarrativeRuntimeFresh,
    rebuildNarrativeMemoryFromMessages,
    repairNarrativeSummaries,
    retryNarrativeSummaryRecord,
    rollbackNarrativeMemoryFromIndex,
    getVectorExtractableEntries,
    extractVectorMemoryRange,
    getVectorExtractionStatus,
    shouldRunVectorExtraction,
    rollbackVectorMemoryFromMessageIndex,
    extractVectorMemory,
    retrieveVectorMemory,
    analyzeSemanticRetrieveQuery,
    rewriteNarrativeQueryPackage,
    planNarrativeRetrieveInjection
  }
}