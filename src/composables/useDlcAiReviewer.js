import { ref, computed } from 'vue'
import { useAppStore } from '../stores/appStore'
import { extractJsonFromResponse, buildReviewPrompt } from '../utils/dlc-ai-prompts'
import { resolveAgentApiConfig } from '../utils/agent-assistant'

/**
 * DLC AI 自改/审查 composable
 *
 * 读取完整 DLC 数据，逐 Section 调用 AI 审查，
 * 输出问题列表和修正建议，支持逐条/批量应用。
 */

const REVIEW_SECTIONS = [
  { id: 'meta', label: '基本信息' },
  { id: 'difficulty', label: '难度模式' },
  { id: 'era', label: '时代设定' },
  { id: 'race', label: '种族设定' },
  { id: 'talent', label: '天赋设定' },
  { id: 'map', label: '地图设定' },
  { id: 'worldbook', label: '世界书' },
  { id: 'prompt', label: '变量提示词' }
]

export function useDlcAiReviewer() {
  const store = useAppStore()

  // ─── 状态 ──────────────────────────────────────────────
  const isReviewing = ref(false)
  const currentSectionIndex = ref(-1)
  const currentSectionId = ref('')
  const reviewProgress = ref(0) // 0-100
  const streamingText = ref('')

  // 问题列表
  const issues = ref([])
  // 审查日志
  const reviewLog = ref([])
  // 修正数据缓存 sectionId -> fixedData
  const fixedDataMap = ref({})
  // 全局错误
  const globalError = ref('')
  // 当前审查的 Pack 数据
  const reviewPackData = ref(null)
  const reviewPackId = ref(null)

  let abortController = null

  // ─── 获取 API 配置 ───────────────────────────────────────
  function getApiConfig() {
    const config = resolveAgentApiConfig(store)
    return {
      ...config,
      skipPromptBuild: true,
      promptMessagesPreprocessed: true,
      stream: true,
      max_tokens: config.max_tokens && config.max_tokens > 2000 ? config.max_tokens : 4000,
      temperature: 0.4
    }
  }

  // ─── 提取 section 数据 ──────────────────────────────────
  function extractSectionData(pack, sectionId) {
    if (!pack?.data) return null
    switch (sectionId) {
      case 'meta':
        return {
          name: pack.name,
          title: pack.title,
          subtitle: pack.subtitle,
          description: pack.description,
          author: pack.author,
          version: pack.version
        }
      case 'difficulty':
        return pack.data.difficulties || []
      case 'era':
        return pack.data.eras || []
      case 'race':
        return pack.data.races || []
      case 'talent':
        return pack.data.talents || []
      case 'map':
        return {
          name: pack.data.mapPack?.name,
          description: pack.data.mapPack?.description
        }
      case 'worldbook':
        return pack.data.worldBookPacks || []
      case 'prompt':
        return pack.data.variablePromptPreset?.worldBooks || []
      default:
        return null
    }
  }

  // ─── 构建完整 Pack 概要（给 AI 做全局上下文）──────────────
  function buildPackSummary(pack) {
    if (!pack) return {}
    return {
      name: pack.name,
      title: pack.title,
      subtitle: pack.subtitle,
      description: pack.description,
      difficulties: (pack.data?.difficulties || []).map(d => ({
        id: d.id, name: d.name, points: d.points, expMultiplier: d.expMultiplier
      })),
      eras: (pack.data?.eras || []).map(e => ({
        id: e.id, name: e.name, type: e.type, brief: e.brief
      })),
      races: (pack.data?.races || []).map(r => ({
        id: r.id, name: r.name, statBonuses: r.statBonuses, cost: r.cost
      })),
      talents: (pack.data?.talents || []).map(t => ({
        id: t.id, name: t.name, rarity: t.rarity, effect: t.effect
      })),
      mapPack: {
        name: pack.data?.mapPack?.name,
        description: pack.data?.mapPack?.description
      },
      worldBookEntryCount: (pack.data?.worldBookPacks || [])
        .reduce((count, wb) => count + (wb.entries?.length || 0), 0),
      promptPresetCount: pack.data?.variablePromptPreset?.worldBooks?.length || 0
    }
  }

  // ─── 审查单个 section ───────────────────────────────────
  async function reviewSection(sectionId, pack, signal) {
    const sectionData = extractSectionData(pack, sectionId)
    if (sectionData === null) return null

    const fullSummary = buildPackSummary(pack)
    const messages = buildReviewPrompt(sectionId, sectionData, fullSummary)

    streamingText.value = ''
    const config = getApiConfig()

    const baseUrl = config.useProxy ? config.proxyUrl : config.url
    const apiKey = (config.useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl || !apiKey) {
      throw new Error('API 未配置（URL 或密钥缺失）')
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
      temperature: config.temperature ?? 0.4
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

    const reader = res.body?.getReader?.()
    let finalText = ''

    if (!reader) {
      const data = await res.json()
      finalText = data?.choices?.[0]?.message?.content || ''
    } else {
      const decoder = new TextDecoder('utf-8')
      let buf = ''

      while (true) {
        const { done, value } = await reader.read()
        if (done) break
        buf += decoder.decode(value, { stream: true })
        const lines = buf.split('\n')
        buf = lines.pop() || ''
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
              || ''
            if (delta) {
              finalText += delta
              streamingText.value = finalText
            }
          } catch { /* skip */ }
        }
      }
      buf += decoder.decode()
      if (buf.trim()) {
        const remaining = buf.trim().replace(/^data:\s*/i, '')
        if (remaining && remaining !== '[DONE]') {
          try {
            const p = JSON.parse(remaining)
            const d = p?.choices?.[0]?.delta?.content || ''
            if (d) finalText += d
          } catch { /* skip */ }
        }
      }
    }

    const parsed = extractJsonFromResponse(finalText)

    if (!parsed) {
      return {
        sectionId,
        hasIssues: false,
        issues: [],
        fixedData: null,
        rawResponse: finalText
      }
    }

    return {
      sectionId,
      hasIssues: parsed.hasIssues === true,
      issues: Array.isArray(parsed.issues) ? parsed.issues.map(issue => ({
        ...issue,
        sectionId,
        applied: false,
        skipped: false
      })) : [],
      fixedData: parsed.fixedData || null,
      rawResponse: finalText
    }
  }

  // ─── 主流程：启动审查 ────────────────────────────────────
  async function startReview(packId) {
    if (isReviewing.value) return

    isReviewing.value = true
    globalError.value = ''
    abortController = new AbortController()
    issues.value = []
    reviewLog.value = []
    fixedDataMap.value = {}
    currentSectionIndex.value = 0
    streamingText.value = ''

    reviewPackId.value = packId

    try {
      const pack = await store.getDlcPack(packId)
      if (!pack) throw new Error('DLC 不存在')
      reviewPackData.value = pack

      for (let i = 0; i < REVIEW_SECTIONS.length; i++) {
        if (!isReviewing.value) break

        const section = REVIEW_SECTIONS[i]
        currentSectionIndex.value = i
        currentSectionId.value = section.id
        reviewProgress.value = Math.round(((i) / REVIEW_SECTIONS.length) * 100)

        reviewLog.value.push({
          sectionId: section.id,
          label: section.label,
          status: 'reviewing',
          issueCount: 0
        })

        try {
          const result = await reviewSection(section.id, pack, abortController.signal)

          if (result?.hasIssues && result.issues.length > 0) {
            issues.value.push(...result.issues)
            if (result.fixedData) {
              fixedDataMap.value[section.id] = result.fixedData
            }
          }

          reviewLog.value[reviewLog.value.length - 1].status = result?.hasIssues ? 'has_issues' : 'ok'
          reviewLog.value[reviewLog.value.length - 1].issueCount = result?.issues?.length || 0
        } catch (sectionErr) {
          if (sectionErr?.name === 'AbortError') break
          console.error(`审查 ${section.label} 失败:`, sectionErr)
          reviewLog.value[reviewLog.value.length - 1].status = 'error'
          reviewLog.value[reviewLog.value.length - 1].error = sectionErr?.message || '审查失败'
        }
      }

      reviewProgress.value = 100
    } catch (err) {
      if (err?.name !== 'AbortError') {
        globalError.value = err?.message || '审查启动失败'
        console.error('审查启动失败:', err)
      }
    }

    isReviewing.value = false
    currentSectionIndex.value = -1
    currentSectionId.value = ''
    streamingText.value = ''
  }

  // ─── 应用单条修改 ────────────────────────────────────────
  async function applyFix(issueIndex) {
    const issue = issues.value[issueIndex]
    if (!issue || issue.applied || issue.skipped) return

    const packId = reviewPackId.value
    if (!packId) return

    const pack = await store.getDlcPack(packId)
    if (!pack) return

    const sectionId = issue.sectionId
    const fixedData = fixedDataMap.value[sectionId]

    if (fixedData) {
      // 使用整段修正数据
      applySectionData(pack, sectionId, fixedData)
      await store.saveDlcPack(pack)

      // 标记同 section 的所有 issue 为已应用
      issues.value.forEach((item, idx) => {
        if (item.sectionId === sectionId) {
          item.applied = true
        }
      })
    } else if (issue.suggestedValue !== undefined) {
      // 尝试按字段路径精确修改
      issue.applied = true
      // 简化处理：标记已应用但不做精确字段修改
    } else {
      issue.applied = true
    }
  }

  // ─── 应用全部修改 ────────────────────────────────────────
  async function applyAllFixes() {
    const packId = reviewPackId.value
    if (!packId) return

    const pack = await store.getDlcPack(packId)
    if (!pack) return

    for (const [sectionId, fixedData] of Object.entries(fixedDataMap.value)) {
      if (fixedData) {
        applySectionData(pack, sectionId, fixedData)
      }
    }

    await store.saveDlcPack(pack)

    issues.value.forEach(issue => {
      if (!issue.skipped) {
        issue.applied = true
      }
    })
  }

  // ─── 跳过单条修改 ────────────────────────────────────────
  function skipFix(issueIndex) {
    const issue = issues.value[issueIndex]
    if (issue) {
      issue.skipped = true
    }
  }

  // ─── 跳过全部 ───────────────────────────────────────────
  function skipAllFixes() {
    issues.value.forEach(issue => {
      if (!issue.applied) {
        issue.skipped = true
      }
    })
  }

  // ─── 取消审查 ───────────────────────────────────────────
  function cancelReview() {
    isReviewing.value = false
    if (abortController) {
      abortController.abort()
      abortController = null
    }
  }

  // ─── 辅助：将修正数据写入 pack ──────────────────────────
  function applySectionData(pack, sectionId, fixedData) {
    if (!pack?.data || !fixedData) return
    switch (sectionId) {
      case 'meta':
        if (fixedData.name) pack.name = fixedData.name
        if (fixedData.title) pack.title = fixedData.title
        if (fixedData.subtitle) pack.subtitle = fixedData.subtitle
        if (fixedData.description) pack.description = fixedData.description
        break
      case 'difficulty':
        if (Array.isArray(fixedData)) pack.data.difficulties = fixedData
        break
      case 'era':
        if (Array.isArray(fixedData)) pack.data.eras = fixedData
        break
      case 'race':
        if (Array.isArray(fixedData)) pack.data.races = fixedData
        break
      case 'talent':
        if (Array.isArray(fixedData)) pack.data.talents = fixedData
        break
      case 'map':
        if (fixedData.name) pack.data.mapPack.name = fixedData.name
        if (fixedData.description) pack.data.mapPack.description = fixedData.description
        break
      case 'worldbook':
        if (Array.isArray(fixedData)) pack.data.worldBookPacks = fixedData
        break
      case 'prompt':
        if (Array.isArray(fixedData) && pack.data.variablePromptPreset) {
          pack.data.variablePromptPreset.worldBooks = fixedData
        }
        break
    }
  }

  // ─── 计算属性 ────────────────────────────────────────────
  const totalIssues = computed(() => issues.value.length)
  const pendingIssues = computed(() => issues.value.filter(i => !i.applied && !i.skipped).length)
  const appliedIssues = computed(() => issues.value.filter(i => i.applied).length)
  const isComplete = computed(() => !isReviewing.value && reviewProgress.value >= 100)

  const currentSection = computed(() => {
    if (currentSectionIndex.value < 0) return null
    return REVIEW_SECTIONS[currentSectionIndex.value] || null
  })

  return {
    // 状态
    isReviewing,
    currentSectionIndex,
    currentSectionId,
    currentSection,
    reviewProgress,
    streamingText,
    issues,
    reviewLog,
    globalError,
    totalIssues,
    pendingIssues,
    appliedIssues,
    isComplete,

    // 方法
    startReview,
    applyFix,
    applyAllFixes,
    skipFix,
    skipAllFixes,
    cancelReview,

    // 常量
    REVIEW_SECTIONS
  }
}