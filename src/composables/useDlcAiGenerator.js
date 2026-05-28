import { ref, computed, shallowRef } from 'vue'
import { useAppStore } from '../stores/appStore'
import {
  GENERATION_STEPS,
  extractJsonFromResponse,
  getStepPromptBuilder
} from '../utils/dlc-ai-prompts'
import { resolveAgentApiConfig } from '../utils/agent-assistant'
import { nativeFetch } from '../utils/capacitor-http'

/**
 * DLC AI 一键生成 composable
 *
 * 按步骤调用 AI 生成 DLC 各个 section 的数据，
 * 每步生成后自检、修正、实时保存。
 */
export function useDlcAiGenerator() {
  const store = useAppStore()

  // ─── 状态 ──────────────────────────────────────────────
  const isGenerating = ref(false)
  const isPaused = ref(false)
  const currentStepIndex = ref(-1)
  const totalSteps = computed(() => GENERATION_STEPS.length)

  // 每步状态: 'pending' | 'generating' | 'checking' | 'saving' | 'done' | 'error' | 'skipped'
  const stepStatuses = ref(GENERATION_STEPS.map(() => 'pending'))
  // 每步结果摘要文本
  const stepSummaries = ref(GENERATION_STEPS.map(() => ''))
  // 每步错误信息
  const stepErrors = ref(GENERATION_STEPS.map(() => ''))

  // 流式输出
  const streamingText = ref('')
  const streamingPhase = ref('') // 'generating' | 'checking' | ''

  // 生成的 DLC ID
  const generatedPackId = ref(null)
  // 全局错误
  const globalError = ref('')

  // 累积上下文
  const generationContext = shallowRef({})

  // 取消控制
  let abortController = null

  // 跳步控制
  let skipDirection = 0 // 0=none, 1=next, -1=prev

  // AI 扩充状态
  const isExpanding = ref(false)
  const expandingSection = ref('')
  const expandStreamingText = ref('')

  // ─── 获取 API 配置 ───────────────────────────────────────
  function getApiConfig() {
    const config = resolveAgentApiConfig(store)
    return {
      ...config,
      skipPromptBuild: true,
      promptMessagesPreprocessed: true,
      stream: true,
      max_tokens: config.max_tokens && config.max_tokens > 2000 ? config.max_tokens : 4000,
      temperature: 0.7
    }
  }

  // ─── 直接调用 AI（绕过游戏 regex 管线）──────────────────
  async function callAiWithMessages(messages, signal) {
    const config = getApiConfig()
    streamingText.value = ''

    const baseUrl = config.useProxy ? config.proxyUrl : config.url
    const apiKey = (config.useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl || !apiKey) {
      throw new Error('API 未配置（URL 或密钥缺失），请先在设置中配置 API。')
    }

    const cleanUrl = baseUrl.replace(/\/$/, '')
    let endpoint
    if (cleanUrl.endsWith('/chat/completions')) {
      endpoint = cleanUrl
    } else if (cleanUrl.endsWith('/v1') || cleanUrl.endsWith('/openai')) {
      endpoint = cleanUrl + '/chat/completions'
    } else if (/\/v1beta\d*$/.test(cleanUrl)) {
      endpoint = cleanUrl + '/openai/chat/completions'
    } else {
      endpoint = cleanUrl + '/v1/chat/completions'
    }

    const body = {
      model: config.model,
      messages,
      stream: true,
      max_tokens: config.max_tokens || 4000,
      temperature: config.temperature ?? 0.7
    }

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': 'Bearer ' + apiKey
      },
      body: JSON.stringify(body),
      signal
    })

    if (!res.ok) {
      const errData = await res.json().catch(() => ({}))
      throw new Error(errData.error?.message || errData.message || `API 错误 HTTP ${res.status}`)
    }

    // 流式读取
    const reader = res.body?.getReader?.()
    if (!reader) {
      // 非流式回退
      const data = await res.json()
      const content = data?.choices?.[0]?.message?.content || data?.choices?.[0]?.text || ''
      streamingText.value = content
      return content
    }

    const decoder = new TextDecoder('utf-8')
    let fullContent = ''
    let buffer = ''

    while (true) {
      const { done, value } = await reader.read()
      if (done) break

      buffer += decoder.decode(value, { stream: true })
      const lines = buffer.split('\n')
      buffer = lines.pop() || ''

      for (const line of lines) {
        const trimmed = line.trim()
        if (!trimmed || trimmed.startsWith(':')) continue
        const payload = trimmed.replace(/^data:\s*/i, '')
        if (!payload || payload === '[DONE]') continue

        try {
          const parsed = JSON.parse(payload)
          const delta = parsed?.choices?.[0]?.delta?.content
            || parsed?.choices?.[0]?.text
            || parsed?.delta?.content
            || parsed?.delta?.text
            || ''
          if (delta) {
            fullContent += delta
            streamingText.value = fullContent
          }
        } catch {
          // 忽略解析失败的行
        }
      }
    }

    // 处理剩余 buffer
    buffer += decoder.decode()
    if (buffer.trim()) {
      const remaining = buffer.trim().replace(/^data:\s*/i, '')
      if (remaining && remaining !== '[DONE]') {
        try {
          const parsed = JSON.parse(remaining)
          const delta = parsed?.choices?.[0]?.delta?.content || parsed?.delta?.content || ''
          if (delta) {
            fullContent += delta
            streamingText.value = fullContent
          }
        } catch {
          // 忽略
        }
      }
    }

    if (!fullContent.trim()) {
      throw new Error('AI 返回内容为空，请检查 API 配置和模型是否正确。')
    }

    return fullContent
  }

  // ─── 执行单步生成 ────────────────────────────────────────
  async function executeStep(stepIndex, signal) {
    const step = GENERATION_STEPS[stepIndex]
    if (!step) throw new Error(`无效步骤索引: ${stepIndex}`)

    const builder = getStepPromptBuilder(step.id)
    if (!builder) throw new Error(`未找到步骤 ${step.id} 的 Prompt 构建器`)

    // ── 生成阶段 ──
    stepStatuses.value[stepIndex] = 'generating'
    streamingPhase.value = 'generating'
    streamingText.value = ''

    const generateMessages = builder.generate(generationContext.value)
    const generateResult = await callAiWithMessages(generateMessages, signal)
    const generated = extractJsonFromResponse(generateResult)

    if (!generated) {
      throw new Error(`AI 输出 JSON 解析失败。原始输出：\n${generateResult?.slice(0, 500) || '(空)'}`)
    }

    // ── 自检阶段 ──
    stepStatuses.value[stepIndex] = 'checking'
    streamingPhase.value = 'checking'
    streamingText.value = ''

    const checkMessages = builder.selfCheck(generated, generationContext.value)
    const checkResult = await callAiWithMessages(checkMessages, signal)
    const checked = extractJsonFromResponse(checkResult)

    // 自检成功用修正版，失败则用原版
    const finalData = checked || generated

    return finalData
  }

  // ─── 保存数据到 DLC Pack ─────────────────────────────────
  async function saveStepData(stepIndex, data) {
    const step = GENERATION_STEPS[stepIndex]

    if (stepIndex === 0) {
      // Step 1: 创建 DLC
      const draftName = data.name || '未命名 AI DLC'
      const draft = store.createDlcPackDraft(draftName)
      draft.name = data.name || draftName
      draft.title = data.title || draftName
      draft.subtitle = data.subtitle || 'AI GENERATED DLC'
      draft.description = data.description || ''
      draft.author = data.author || 'AI 生成'
      if (data.accentColor) {
        draft.cover = draft.cover || {}
        draft.cover.accent = data.accentColor
      }
      if (data.coverEmblem) {
        draft.cover = draft.cover || {}
        draft.cover.emblem = data.coverEmblem
      }

      const savedId = await store.saveDlcPack(draft)
      if (!savedId) throw new Error('创建 DLC 失败')
      generatedPackId.value = savedId

      // 更新上下文
      generationContext.value = {
        ...generationContext.value,
        meta: { name: draft.name, title: draft.title, subtitle: draft.subtitle, description: draft.description }
      }

      return `创建 DLC「${draft.name}」成功`
    }

    // 后续步骤：读取现有 Pack 并更新
    const packId = generatedPackId.value
    if (!packId) throw new Error('DLC ID 丢失，请重新开始')

    const pack = await store.getDlcPack(packId)
    if (!pack) throw new Error('DLC 不存在，请重新开始')

    let summary = ''

    switch (step.id) {
      case 'difficulty':
        pack.data.difficulties = Array.isArray(data) ? data : []
        generationContext.value = { ...generationContext.value, difficulties: data }
        summary = `生成 ${pack.data.difficulties.length} 个难度模式`
        break

      case 'era':
        pack.data.eras = Array.isArray(data) ? data.map(era => ({
          ...era,
          typePreset: era.type || 'mid-magic',
          customType: '',
          traitsText: Array.isArray(era.traits) ? era.traits.join('\n') : '',
          _collapsed: true
        })) : []
        generationContext.value = { ...generationContext.value, eras: data }
        summary = `生成 ${pack.data.eras.length} 个时代`
        break

      case 'race': {
        const statKeys = ['力量', '敏捷', '体质', '智力', '魅力', '法力']
        pack.data.races = Array.isArray(data) ? data.map(race => ({
          ...race,
          statBonuses: statKeys.reduce((acc, key) => {
            acc[key] = Number(race.statBonuses?.[key] || 0) || 0
            return acc
          }, {}),
          traitsText: Array.isArray(race.traits)
            ? race.traits.map(t => typeof t === 'string' ? t : `${t.name || ''}|${t.type || 'buff'}`).join('\n')
            : '',
          _collapsed: true
        })) : []
        generationContext.value = { ...generationContext.value, races: data }
        summary = `生成 ${pack.data.races.length} 个种族`
        break
      }

      case 'talent': {
        const statKeys = ['力量', '敏捷', '体质', '智力', '魅力', '法力']
        pack.data.talents = Array.isArray(data) ? data.map(talent => ({
          ...talent,
          statBonuses: statKeys.reduce((acc, key) => {
            acc[key] = Number(talent.statBonuses?.[key] || 0) || 0
            return acc
          }, {}),
          _collapsed: true
        })) : []
        generationContext.value = { ...generationContext.value, talents: data }
        summary = `生成 ${pack.data.talents.length} 个天赋`
        break
      }

      case 'map':
        pack.data.mapPack = {
          ...pack.data.mapPack,
          name: data.name || pack.data.mapPack?.name || '地图',
          description: data.description || ''
        }
        generationContext.value = { ...generationContext.value, mapPack: data }
        summary = `地图包「${data.name}」描述已生成`
        break

      case 'variable':
        if (Array.isArray(data) && Array.isArray(pack.data.variableDesign?.entries)) {
          data.forEach(update => {
            const existing = pack.data.variableDesign.entries.find(e => e.id === update.id)
            if (existing) {
              if (update.displayName) existing.displayName = update.displayName
              if (update.aliasPath) existing.aliasPath = update.aliasPath
              existing.enabled = true
            }
          })
        }
        generationContext.value = { ...generationContext.value, variableDesign: data }
        summary = `更新 ${Array.isArray(data) ? data.length : 0} 个变量别名`
        break

      case 'worldbook':
        if (data && typeof data === 'object') {
          const worldBookPack = {
            id: data.id || `dlc_worldbook_${Date.now().toString(36)}`,
            name: data.name || 'AI 生成世界书',
            description: data.description || '',
            entries: Array.isArray(data.entries)
              ? data.entries.map(entry => ({
                  uid: entry.uid || `entry_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
                  comment: entry.comment || '未命名',
                  content: entry.content || '',
                  key: Array.isArray(entry.key) ? entry.key : [],
                  keysecondary: Array.isArray(entry.keysecondary) ? entry.keysecondary : [],
                  exclude_key: [],
                  constant: entry.constant === true,
                  selective: entry.selective === true,
                  order: Number(entry.order || 100),
                  position: Number(entry.position || 0),
                  depth: Number(entry.depth || 4),
                  probability: Number(entry.probability || 100),
                  enabled: entry.enabled !== false,
                  excludeRecursion: false,
                  preventRecursion: false,
                  _collapsed: true
                }))
              : []
          }
          pack.data.worldBookPacks = [worldBookPack]
        }
        generationContext.value = { ...generationContext.value, worldBookPacks: data }
        summary = `生成世界书「${data?.name || ''}」含 ${data?.entries?.length || 0} 条`
        break

      case 'prompt':
        if (Array.isArray(data)) {
          if (!pack.data.variablePromptPreset) {
            pack.data.variablePromptPreset = {
              id: `dlc_variable_preset_${Date.now().toString(36)}`,
              name: `DLC · ${pack.name || '变量提示词'}`,
              promptTemplate: '',
              worldBooks: []
            }
          }
          pack.data.variablePromptPreset.worldBooks = data.map(book => ({
            id: book.id || `dlc_vprompt_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
            name: book.name || '未命名',
            role: book.role || 'system',
            triggerMode: book.triggerMode || 'blue',
            depth: Number(book.depth || 4),
            enabled: book.enabled !== false,
            keywords: Array.isArray(book.keywords) ? book.keywords : [],
            content: book.content || ''
          }))
        }
        summary = `生成 ${Array.isArray(data) ? data.length : 0} 个提示词条目`
        break

      default:
        summary = '步骤完成'
    }

    stepStatuses.value[stepIndex] = 'saving'
    await store.saveDlcPack(pack)
    return summary
  }

  // ─── 主流程：启动生成 ────────────────────────────────────
  async function startGeneration(userDescription, existingPackId = null) {
    if (isGenerating.value) return

    isGenerating.value = true
    isPaused.value = false
    globalError.value = ''
    abortController = new AbortController()

    // 初始化状态
    stepStatuses.value = GENERATION_STEPS.map(() => 'pending')
    stepSummaries.value = GENERATION_STEPS.map(() => '')
    stepErrors.value = GENERATION_STEPS.map(() => '')
    streamingText.value = ''
    streamingPhase.value = ''
    currentStepIndex.value = 0

    // 初始化上下文
    generationContext.value = {
      userDescription: userDescription || ''
    }

    // 如果有已有 Pack，跳过已完成步骤
    if (existingPackId) {
      generatedPackId.value = existingPackId
      try {
        const existingPack = await store.getDlcPack(existingPackId)
        if (existingPack) {
          // 恢复上下文
          generationContext.value.meta = {
            name: existingPack.name,
            title: existingPack.title,
            subtitle: existingPack.subtitle,
            description: existingPack.description
          }
          if (existingPack.data?.difficulties?.length) {
            generationContext.value.difficulties = existingPack.data.difficulties
          }
          if (existingPack.data?.eras?.length) {
            generationContext.value.eras = existingPack.data.eras
          }
          if (existingPack.data?.races?.length) {
            generationContext.value.races = existingPack.data.races
          }
          if (existingPack.data?.talents?.length) {
            generationContext.value.talents = existingPack.data.talents
          }
        }
      } catch (e) {
        console.warn('恢复已有 DLC 上下文失败:', e)
      }
    } else {
      generatedPackId.value = null
    }

    // 逐步执行
    let i = 0
    while (i < GENERATION_STEPS.length) {
      if (!isGenerating.value) break

      // 跳过已标记为 skipped 的步骤
      if (stepStatuses.value[i] === 'skipped') {
        i++
        continue
      }

      if (isPaused.value) {
        // 等待恢复
        await new Promise(resolve => {
          const interval = setInterval(() => {
            if (!isPaused.value || !isGenerating.value) {
              clearInterval(interval)
              resolve()
            }
          }, 200)
        })
        if (!isGenerating.value) break
      }

      currentStepIndex.value = i
      skipDirection = 0

      try {
        // 重新创建 AbortController（上一次跳步可能已 abort）
        if (abortController?.signal?.aborted) {
          abortController = new AbortController()
        }

        const stepData = await executeStep(i, abortController.signal)
        const summary = await saveStepData(i, stepData)
        stepStatuses.value[i] = 'done'
        stepSummaries.value[i] = summary
        streamingText.value = ''
        streamingPhase.value = ''
        i++
      } catch (err) {
        if (err?.name === 'AbortError') {
          // 检查是否是跳步触发的 abort
          if (skipDirection === 1) {
            // 跳到下一步
            stepStatuses.value[i] = 'skipped'
            stepSummaries.value[i] = '已跳过'
            streamingText.value = ''
            streamingPhase.value = ''
            skipDirection = 0
            abortController = new AbortController()
            i++
            continue
          } else if (skipDirection === -1) {
            // 跳到上一步
            stepStatuses.value[i] = 'pending'
            streamingText.value = ''
            streamingPhase.value = ''
            skipDirection = 0
            abortController = new AbortController()
            if (i > 0) {
              i--
              stepStatuses.value[i] = 'pending'
              stepSummaries.value[i] = ''
              stepErrors.value[i] = ''
            }
            continue
          }
          // 正常取消
          stepStatuses.value[i] = 'pending'
          break
        }

        console.error(`步骤 ${GENERATION_STEPS[i].label} 失败:`, err)
        stepStatuses.value[i] = 'error'
        stepErrors.value[i] = err?.message || '未知错误'

        // 尝试重试一次
        try {
          streamingText.value = ''
          stepStatuses.value[i] = 'generating'
          if (abortController?.signal?.aborted) {
            abortController = new AbortController()
          }
          const retryData = await executeStep(i, abortController.signal)
          const retrySummary = await saveStepData(i, retryData)
          stepStatuses.value[i] = 'done'
          stepSummaries.value[i] = retrySummary
          stepErrors.value[i] = ''
        } catch (retryErr) {
          if (retryErr?.name === 'AbortError') break
          stepStatuses.value[i] = 'error'
          stepErrors.value[i] = retryErr?.message || '重试仍失败'
          globalError.value = `步骤「${GENERATION_STEPS[i].label}」失败: ${retryErr?.message || '未知错误'}`
          // 继续下一步而不中断整个流程
        }
        i++
      }
    }

    isGenerating.value = false
    isPaused.value = false
    streamingText.value = ''
    streamingPhase.value = ''
    currentStepIndex.value = -1
  }

  function pauseGeneration() {
    isPaused.value = true
  }

  function resumeGeneration() {
    isPaused.value = false
  }

  function cancelGeneration() {
    isGenerating.value = false
    isPaused.value = false
    if (abortController) {
      abortController.abort()
      abortController = null
    }
  }

  // ─── 跳步控制 ────────────────────────────────────────────
  function skipToNext() {
    if (!isGenerating.value) return
    skipDirection = 1
    // 先暂停当前执行
    if (abortController) {
      abortController.abort()
    }
  }

  function skipToPrev() {
    if (!isGenerating.value) return
    if (currentStepIndex.value <= 0) return
    skipDirection = -1
    if (abortController) {
      abortController.abort()
    }
  }

  // ─── AI 扩充单个板块 ─────────────────────────────────────
  async function expandSection(sectionId, userPrompt) {
    if (isExpanding.value) return
    const packId = generatedPackId.value
    if (!packId) {
      globalError.value = '请先生成一个 DLC 再进行扩充'
      return
    }

    isExpanding.value = true
    expandingSection.value = sectionId
    expandStreamingText.value = ''
    globalError.value = ''

    const expandAbort = new AbortController()

    try {
      const pack = await store.getDlcPack(packId)
      if (!pack) throw new Error('DLC 不存在')

      // 构建扩充 prompt
      const builder = getStepPromptBuilder(sectionId)
      if (!builder) throw new Error(`未找到板块 ${sectionId} 的 Prompt 构建器`)

      const expandMessages = buildExpandMessages(sectionId, pack, userPrompt)
      const result = await callAiWithMessages(expandMessages, expandAbort.signal)
      const parsed = extractJsonFromResponse(result)

      if (!parsed) {
        throw new Error('AI 返回内容解析失败')
      }

      // 保存扩充结果（合并到现有数据）
      const stepIndex = GENERATION_STEPS.findIndex(s => s.id === sectionId)
      if (stepIndex >= 0) {
        await mergeExpandData(pack, sectionId, parsed)
        await store.saveDlcPack(pack)
        stepStatuses.value[stepIndex] = 'done'
        stepSummaries.value[stepIndex] = `已扩充 ${sectionId}`
      }
    } catch (err) {
      if (err?.name !== 'AbortError') {
        globalError.value = `扩充失败: ${err?.message || '未知错误'}`
      }
    }

    isExpanding.value = false
    expandingSection.value = ''
    expandStreamingText.value = ''
  }

  function buildExpandMessages(sectionId, pack, userPrompt) {
    const existingData = extractSectionData(pack, sectionId)
    const sectionLabel = GENERATION_STEPS.find(s => s.id === sectionId)?.label || sectionId

    return [
      {
        role: 'system',
        content: `你是一个专业的 RPG DLC 内容扩充师。用户想要对 DLC「${pack.name || ''}」的「${sectionLabel}」板块进行内容扩充或修改。

当前该板块已有的数据如下：
${JSON.stringify(existingData, null, 2)}

DLC 基本信息：
- 名称：${pack.name || ''}
- 标题：${pack.title || ''}
- 简介：${pack.description || ''}

用户的扩充要求如下，请根据要求在现有数据基础上进行扩充或修改。
输出格式必须与现有数据结构完全一致，输出完整的替换数据（包含原有 + 新增的完整数据）。
只输出 JSON，不要输出其他内容。`
      },
      {
        role: 'user',
        content: userPrompt || `请在现有基础上扩充更多 ${sectionLabel} 内容，增加丰富度和细节。`
      }
    ]
  }

  function extractSectionData(pack, sectionId) {
    if (!pack?.data) return null
    switch (sectionId) {
      case 'meta': return { name: pack.name, title: pack.title, subtitle: pack.subtitle, description: pack.description }
      case 'difficulty': return pack.data.difficulties || []
      case 'era': return pack.data.eras || []
      case 'race': return pack.data.races || []
      case 'talent': return pack.data.talents || []
      case 'map': return { name: pack.data.mapPack?.name, description: pack.data.mapPack?.description }
      case 'variable': return pack.data.variableDesign?.entries || []
      case 'worldbook': return pack.data.worldBookPacks || []
      case 'prompt': return pack.data.variablePromptPreset?.worldBooks || []
      default: return null
    }
  }

  async function mergeExpandData(pack, sectionId, data) {
    // 直接用扩充后的完整数据替换
    const stepIndex = GENERATION_STEPS.findIndex(s => s.id === sectionId)
    if (stepIndex >= 0) {
      await saveStepData(stepIndex, data)
    }
  }

  // ─── 计算属性 ────────────────────────────────────────────
  const completedSteps = computed(() => {
    return stepStatuses.value.filter(s => s === 'done').length
  })

  const progressPercent = computed(() => {
    if (totalSteps.value === 0) return 0
    return Math.round((completedSteps.value / totalSteps.value) * 100)
  })

  const currentStep = computed(() => {
    if (currentStepIndex.value < 0 || currentStepIndex.value >= GENERATION_STEPS.length) return null
    return GENERATION_STEPS[currentStepIndex.value]
  })

  const isComplete = computed(() => {
    return completedSteps.value === totalSteps.value
  })

  return {
    // 状态
    isGenerating,
    isPaused,
    currentStepIndex,
    currentStep,
    totalSteps,
    stepStatuses,
    stepSummaries,
    stepErrors,
    streamingText,
    streamingPhase,
    generatedPackId,
    globalError,
    completedSteps,
    progressPercent,
    isComplete,

    // 扩充状态
    isExpanding,
    expandingSection,
    expandStreamingText,

    // 方法
    startGeneration,
    pauseGeneration,
    resumeGeneration,
    cancelGeneration,
    skipToNext,
    skipToPrev,
    expandSection,

    // 常量
    GENERATION_STEPS
  }
}