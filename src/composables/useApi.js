import { ref } from 'vue'
import { buildChatMessages, normalizeChatMessageSequence, processRegexScripts, resolvePromptRegexScripts, normalizePresetStyleRegex } from '../utils/prompt-utils'
import { useAppStore } from '../stores/appStore'
import { nativeFetch } from '../utils/capacitor-http'

const RATE_LIMIT_WINDOW_MS = 60 * 1000
const sharedRateLimitState = ref({
  enabled: false,
  limitPerMinute: -1,
  waiting: false,
  remainingMs: 0,
  waitUntil: 0,
  queueSize: 0
})
let rateLimitReservationChain = Promise.resolve()
let rateLimitTimestamps = []
let rateLimitCountdownTimer = null

function normalizeRateLimitPerMinute(value) {
  const num = Number(value)
  if (!Number.isFinite(num)) return -1
  const intVal = Math.floor(num)
  return intVal > 0 ? intVal : -1
}

function pruneRateLimitTimestamps(now = Date.now()) {
  rateLimitTimestamps = rateLimitTimestamps.filter((timestamp) => now - timestamp < RATE_LIMIT_WINDOW_MS)
}

function stopRateLimitCountdown() {
  if (rateLimitCountdownTimer !== null) {
    clearInterval(rateLimitCountdownTimer)
    rateLimitCountdownTimer = null
  }
}

function syncRateLimitWaitState(waitUntil = 0, limitPerMinute = -1) {
  stopRateLimitCountdown()
  const remainingMs = Math.max(0, Number(waitUntil) - Date.now())

  sharedRateLimitState.value = {
    ...sharedRateLimitState.value,
    enabled: limitPerMinute > 0,
    limitPerMinute,
    waiting: remainingMs > 0,
    remainingMs,
    waitUntil: remainingMs > 0 ? Number(waitUntil) : 0
  }

  if (remainingMs <= 0) return

  rateLimitCountdownTimer = setInterval(() => {
    const nextRemainingMs = Math.max(0, Number(waitUntil) - Date.now())
    sharedRateLimitState.value = {
      ...sharedRateLimitState.value,
      enabled: limitPerMinute > 0,
      limitPerMinute,
      waiting: nextRemainingMs > 0,
      remainingMs: nextRemainingMs,
      waitUntil: nextRemainingMs > 0 ? Number(waitUntil) : 0
    }

    if (nextRemainingMs <= 0) {
      stopRateLimitCountdown()
    }
  }, 200)
}

function createAbortError() {
  const error = new Error('The user aborted a request.')
  error.name = 'AbortError'
  return error
}

function waitForRateLimitDelay(ms, signal) {
  const delay = Math.max(0, Number(ms) || 0)
  if (delay <= 0) return Promise.resolve()

  return new Promise((resolve, reject) => {
    let settled = false
    let timer = null

    const cleanup = () => {
      if (timer !== null) {
        clearTimeout(timer)
        timer = null
      }
      if (signal) {
        signal.removeEventListener('abort', handleAbort)
      }
    }

    const finishResolve = () => {
      if (settled) return
      settled = true
      cleanup()
      resolve()
    }

    const handleAbort = () => {
      if (settled) return
      settled = true
      cleanup()
      reject(createAbortError())
    }

    if (signal?.aborted) {
      handleAbort()
      return
    }

    timer = setTimeout(finishResolve, delay)

    if (signal) {
      signal.addEventListener('abort', handleAbort, { once: true })
    }
  })
}

async function reserveRateLimitSlot(limitPerMinute, signal) {
  const normalizedLimit = normalizeRateLimitPerMinute(limitPerMinute)

  sharedRateLimitState.value = {
    ...sharedRateLimitState.value,
    enabled: normalizedLimit > 0,
    limitPerMinute: normalizedLimit
  }

  if (normalizedLimit <= 0) {
    pruneRateLimitTimestamps()
    syncRateLimitWaitState(0, normalizedLimit)
    return
  }

  sharedRateLimitState.value = {
    ...sharedRateLimitState.value,
    enabled: true,
    limitPerMinute: normalizedLimit,
    queueSize: sharedRateLimitState.value.queueSize + 1
  }

  const reservationTask = rateLimitReservationChain.then(async () => {
    while (true) {
      if (signal?.aborted) {
        throw createAbortError()
      }

      const now = Date.now()
      pruneRateLimitTimestamps(now)

      if (rateLimitTimestamps.length < normalizedLimit) {
        rateLimitTimestamps.push(now)
        syncRateLimitWaitState(0, normalizedLimit)
        return
      }

      const oldestTimestamp = rateLimitTimestamps[0]
      const waitMs = Math.max(0, RATE_LIMIT_WINDOW_MS - (now - oldestTimestamp))
      syncRateLimitWaitState(now + waitMs, normalizedLimit)
      await waitForRateLimitDelay(waitMs, signal)
    }
  })

  rateLimitReservationChain = reservationTask.catch(() => undefined)

  try {
    await reservationTask
  } finally {
    sharedRateLimitState.value = {
      ...sharedRateLimitState.value,
      enabled: normalizedLimit > 0,
      limitPerMinute: normalizedLimit,
      queueSize: Math.max(0, sharedRateLimitState.value.queueSize - 1)
    }

    if (sharedRateLimitState.value.queueSize === 0 && sharedRateLimitState.value.remainingMs <= 0) {
      syncRateLimitWaitState(0, normalizedLimit)
    }
  }
}

function parseRegexBool(value) {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'off', ''].includes(normalized)) return false
  }
  return Boolean(value)
}

function normalizeRegexPlacement(placement) {
  const source = Array.isArray(placement) ? placement : (placement == null ? [] : [placement])
  return source
    .map(item => {
      const raw = typeof item === 'string' ? item.trim() : item
      if (raw === 0 || raw === '0' || raw === 1 || raw === '1' || raw === 'Input') return 'Input'
      if (raw === 2 || raw === '2' || raw === 'Output') return 'Output'
      if (raw === 3 || raw === '3' || raw === 'Slash') return 'Slash'
      return null
    })
    .filter(Boolean)
}

function normalizeUsage(usage) {
  if (!usage || typeof usage !== 'object') return null

  const promptTokens =
    usage.prompt_tokens ??
    usage.promptTokenCount ??
    usage.input_tokens ??
    usage.inputTokenCount ??
    usage.promptTokens ??
    null

  const completionTokens =
    usage.completion_tokens ??
    usage.candidatesTokenCount ??
    usage.output_tokens ??
    usage.outputTokenCount ??
    usage.completionTokens ??
    null

  const totalTokens =
    usage.total_tokens ??
    usage.totalTokenCount ??
    usage.totalTokens ??
    null

  const normalized = {}

  if (promptTokens !== null && Number.isFinite(Number(promptTokens))) {
    normalized.prompt_tokens = Number(promptTokens)
  }
  if (completionTokens !== null && Number.isFinite(Number(completionTokens))) {
    normalized.completion_tokens = Number(completionTokens)
  }
  if (totalTokens !== null && Number.isFinite(Number(totalTokens))) {
    normalized.total_tokens = Number(totalTokens)
  }

  return Object.keys(normalized).length > 0 ? normalized : null
}

function flattenStreamText(value) {
  if (value == null) return ''
  if (typeof value === 'string') return value
  if (typeof value === 'number' || typeof value === 'boolean') return String(value)

  if (Array.isArray(value)) {
    return value.map((item) => flattenStreamText(item)).join('')
  }

  if (typeof value === 'object') {
    if (typeof value.text === 'string') return value.text
    if (typeof value.output_text === 'string') return value.output_text
    if (typeof value.outputText === 'string') return value.outputText
    if (typeof value.textDelta === 'string') return value.textDelta
    if (typeof value.content === 'string') return value.content
    if (Array.isArray(value.content)) return flattenStreamText(value.content)
    if (Array.isArray(value.contents)) return flattenStreamText(value.contents)
    if (Array.isArray(value.parts)) return flattenStreamText(value.parts)
    if (typeof value.value === 'string') return value.value
    if (typeof value.delta === 'string') return value.delta
    if (typeof value.delta?.text === 'string') return value.delta.text
    if (typeof value.delta?.content === 'string') return value.delta.content
    if (Array.isArray(value.delta?.content)) return flattenStreamText(value.delta.content)
    if (typeof value.message?.content === 'string') return value.message.content
    if (Array.isArray(value.message?.content)) return flattenStreamText(value.message.content)
    if (typeof value.token === 'string') return value.token
    if (typeof value.token?.text === 'string') return value.token.text
    if (Array.isArray(value.output)) return flattenStreamText(value.output)
    if (Array.isArray(value.response?.output)) return flattenStreamText(value.response.output)
  }

  return ''
}

function extractStreamContent(parsed) {
  if (!parsed || typeof parsed !== 'object') return ''

  const choice = parsed?.choices?.[0] || {}
  const candidates = [
    choice?.delta,
    choice?.delta?.content,
    choice?.message?.content,
    choice?.delta?.text,
    choice?.text,
    parsed?.delta,
    parsed?.delta?.content,
    parsed?.delta?.text,
    parsed?.message?.content,
    parsed?.content,
    parsed?.text,
    parsed?.output_text,
    parsed?.output,
    parsed?.data?.delta,
    parsed?.data?.content,
    parsed?.data?.message?.content,
    parsed?.data?.text,
    parsed?.data?.output_text,
    parsed?.data?.output,
    parsed?.data?.candidates?.[0]?.content?.parts,
    parsed?.data?.candidates?.[0]?.content,
    parsed?.data?.response?.output,
    parsed?.data?.response?.output_text,
    parsed?.candidates?.[0]?.content?.parts,
    parsed?.candidates?.[0]?.content,
    parsed?.response?.candidates?.[0]?.content?.parts,
    parsed?.response?.candidates?.[0]?.content,
    parsed?.response?.output,
    parsed?.response?.output_text
  ]

  for (const candidate of candidates) {
    const text = flattenStreamText(candidate)
    if (text) return text
  }

  return ''
}

function mergeStreamContent(previous, incoming) {
  const prev = String(previous ?? '')
  const next = String(incoming ?? '')

  if (!next) return prev
  if (!prev) return next
  if (next === prev) return prev

  // 兼容“累计全文流”（每个 chunk 都返回完整前缀）
  if (next.startsWith(prev)) return next
  if (prev.startsWith(next)) return prev

  // 兼容重复 chunk
  if (prev.endsWith(next)) return prev

  // 默认按增量拼接
  return prev + next
}

function flattenMessagesForStrictConversation(messageList = []) {
  const safeList = Array.isArray(messageList) ? messageList : []
  let leadingSystemContent = ''
  const flattenedParts = []
  let encounteredConversation = false

  safeList.forEach((item, index) => {
    const role = typeof item?.role === 'string' ? item.role : ''
    const content = String(item?.content ?? '').trim()
    if (!content) return

    if (role === 'system' && !encounteredConversation) {
      leadingSystemContent = leadingSystemContent
        ? `${leadingSystemContent}\n\n${content}`.trim()
        : content
      return
    }

    encounteredConversation = true

    let title = '系统补充'
    if (role === 'assistant') {
      title = '历史助手回复'
    } else if (role === 'user') {
      title = index === safeList.length - 1 ? '当前用户输入' : '历史用户输入'
    }

    flattenedParts.push(`【${title}】\n${content}`)
  })

  const flattenedUserContent = flattenedParts.join('\n\n').trim()
  const result = []

  if (leadingSystemContent) {
    result.push({ role: 'system', content: leadingSystemContent })
  }

  if (flattenedUserContent) {
    result.push({ role: 'user', content: flattenedUserContent })
  } else if (result.length === 0) {
    result.push({ role: 'user', content: '请根据上述内容继续。' })
  }

  return result
}

function buildApiRequestTarget(url, apiKey) {
  return {
    requestUrl: url,
    authHeaders: { Authorization: 'Bearer ' + apiKey }
  }
}

export function useApi() {
  const store = useAppStore()
  const loading = ref(false)
  const error = ref(null)
  const lastApiStats = ref(null) // 保存最近一次API调用的统计信息

  async function callAI(config, prompt, onProgress = null, signal = null) {
    loading.value = true
    error.value = null
    const startTime = Date.now() // 记录开始时间
    
    const useProxy = config.useProxy
    const baseUrl = useProxy ? config.proxyUrl : config.url
    const apiKey = (useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl || !apiKey) {
      throw new Error('API未配置 (URL或密钥缺失)')
    }
    
    const cleanUrl = baseUrl.replace(/\/$/, '')
    // 智能拼接 API 端点，避免重复路径
    let endpoint
    // 检测是否为 Google AI 端点 (用于后续过滤不兼容参数)
    const isGoogleAI = config.provider === 'google' || /generativelanguage\.googleapis\.com/.test(cleanUrl)
    if (cleanUrl.endsWith('/chat/completions')) {
      // 用户已提供完整端点
      endpoint = cleanUrl
    } else if (cleanUrl.endsWith('/v1') || cleanUrl.endsWith('/openai')) {
      // 已有 /v1 或 /openai 基路径
      endpoint = cleanUrl + '/chat/completions'
    } else if (/\/v1beta\d*$/.test(cleanUrl)) {
      // Google AI 的 v1beta 路径，需通过 /openai 兼容端点
      endpoint = cleanUrl + '/openai/chat/completions'
    } else {
      endpoint = cleanUrl + '/v1/chat/completions'
    }

    // 准备构建参数
    // config.max_tokens 通常指生成的最大长度 (Response Tokens)
    // 我们需要定义 Context Window (Context Size)。如果没有配置，默认为 8192 (较为安全的默认值)
    const maxResponse = parseInt(config.max_tokens, 10) || 500;
    const maxContext = config.context_size || 8192;

    // 构建消息数组
    let messages = []

    // prompt 链路统一使用当前活动预设 + 全局脚本，再由各调用侧按 promptOnly / 非 promptOnly 分流
    const legacyRegexScripts = store.globalConfig.regexScripts || [];          // 旧字段："正则脚本设置"
    const userGlobalRegexScripts = store.globalConfig.globalRegexScripts || []; // 新字段："全局正则（始终生效）"
    const promptRegexScripts = resolvePromptRegexScripts({
      presetPack: store.currentPreset
    });

    // 输出链路（API 返回后处理）= 旧"正则脚本设置" + 新"全局正则"（独立于预设、用户自定义、始终生效）
    // 两者都过滤掉 markdownOnly / promptOnly 与 disabled；预设 regex_scripts 的显示逻辑仍在前端渲染层处理，
    // 避免把显示态改写进本地聊天记录。
    const isOutputEligible = (s) => {
      if (!s) return false;
      if (parseRegexBool(s.disabled)) return false;
      if (parseRegexBool(s.markdownOnly)) return false;
      if (parseRegexBool(s.promptOnly)) return false;
      return true;
    };
    const legacyOutputScripts = legacyRegexScripts.filter(isOutputEligible);
    const userGlobalOutputScripts = userGlobalRegexScripts
      .filter(isOutputEligible)
      .map(normalizePresetStyleRegex);  // 归一化成 processRegexScripts 期望的 regex/replacement 格式
    const outputRegexScripts = [...legacyOutputScripts, ...userGlobalOutputScripts];

    const promptMessagesPreprocessed = config.promptMessagesPreprocessed === true

    if (config.skipPromptBuild) {
        // 如果指定跳过构建，直接使用传入的 prompt
        // 但在 messages 链路下，仍需补跑一次 Prompt 正则，确保 chatHistory 入模前生效
        if (Array.isArray(prompt)) {
          const baseMessages = prompt.map((msg) => {
            if (msg && typeof msg === 'object' && !Array.isArray(msg)) {
              return { ...msg }
            }
            return {
              role: 'user',
              content: msg == null ? '' : String(msg)
            }
          })

          // We removed applyPromptRegexToMessageList previously and reverted to original skipPromptBuild logic
          // But now we need to put it back since we removed it in a failed diff
          // Actually, let's just implement the logic inline here to avoid reference error
          messages = baseMessages.map(msg => ({...msg}))
          
          const targetItems = messages.map((msg, index) => ({ msg, index })).filter(({ msg }) => {
            if (!msg || typeof msg !== 'object') return false
            if (msg.role !== 'user' && msg.role !== 'assistant') return false
            const type = typeof msg.content
            return type === 'string' || type === 'number' || type === 'boolean'
          })

          let regexChangedCount = 0
          const regexChangedSamples = []

          if (!promptMessagesPreprocessed) {
            targetItems.forEach((item, position) => {
              const idx = item.index
              const current = messages[idx]
              const role = current.role === 'assistant' ? 'assistant' : 'user'
              const placement = role === 'assistant' ? 2 : 1
              const depth = targetItems.length - 1 - position

              const before = String(current.content ?? '')
              const after = processRegexScripts(before, promptRegexScripts, placement, depth)

              if (after !== before) {
                regexChangedCount += 1
                if (regexChangedSamples.length < 3) {
                  regexChangedSamples.push({
                    index: idx,
                    role,
                    depth,
                    before: before.slice(0, 120),
                    after: String(after).slice(0, 120)
                  })
                }
              }

              current.content = after
            })
          }

        } else {
          const rawPrompt = prompt == null ? '' : String(prompt)
          const processedPrompt = promptMessagesPreprocessed
            ? rawPrompt
            : processRegexScripts(rawPrompt, promptRegexScripts, 'Input', 0)
          messages = [{ role: 'user', content: processedPrompt }]

        }
    } else {
        // 处理 Input 正则
        let processedPrompt = prompt;
        if (typeof prompt === 'string') {
            processedPrompt = processRegexScripts(prompt, promptRegexScripts, 'Input');
        }

        // 尝试获取上下文信息进行 Prompt 组装
        const context = await store.getPromptContext()
        // 将 regexScripts 注入上下文，以便在 buildChatMessages 中使用
        context.regexScripts = promptRegexScripts;
        let chatHistory = []
        if (Array.isArray(prompt)) {
            chatHistory = prompt
        } else {
            // 如果是单条 Prompt，构造一个临时的聊天记录
            chatHistory = [{ role: 'user', content: processedPrompt }]
        }

        // 使用新的 buildChatMessages 构建最终 Prompt
        messages = buildChatMessages(chatHistory, context, {
            maxContext,
            maxResponse
        })
    }

    if (isGoogleAI) {
      const normalizedMessages = (Array.isArray(messages) ? messages : [])
        .map((msg) => {
          const role = typeof msg?.role === 'string' ? msg.role : 'user'
          const content = msg?.content == null ? '' : String(msg.content)
          return { role, content }
        })

      const hasUserMessage = normalizedMessages.some((msg) => msg.role === 'user')
      if (!hasUserMessage) {
        normalizedMessages.push({
          role: 'user',
          content: '请根据上述系统指令执行任务，并只输出最终结果。'
        })
      }

      messages = normalizedMessages
    }

    const normalizedSequenceResult = normalizeChatMessageSequence(messages, {
      source: config.skipPromptBuild ? 'callAI.skipPromptBuild' : 'callAI.buildChatMessages',
      enforceAlternating: true
    })
    if (normalizedSequenceResult.changed) {
      console.warn('[callAI] 检测到异常消息序列，已在发送前自动归一化。', {
        ...normalizedSequenceResult.stats,
        provider: config.provider || 'unknown',
        model: config.model || 'unknown'
      })
    }
    messages = normalizedSequenceResult.messages

    const strictConversationMessages = []
    let leadingSystemContent = ''

    const appendSystemSupplementToLatestUser = (extraContent) => {
      const normalizedExtra = String(extraContent ?? '').trim()
      if (!normalizedExtra) return false

      for (let i = strictConversationMessages.length - 1; i >= 0; i -= 1) {
        if (strictConversationMessages[i]?.role === 'user') {
          strictConversationMessages[i].content = `${strictConversationMessages[i].content}\n\n【系统补充】\n${normalizedExtra}`.trim()
          return true
        }
      }

      return false
    }

    for (const item of messages) {
      const role = item?.role
      const content = String(item?.content ?? '').trim()
      if (!content) continue

      if (role === 'system') {
        if (strictConversationMessages.length === 0) {
          leadingSystemContent = leadingSystemContent
            ? `${leadingSystemContent}\n\n${content}`.trim()
            : content
        } else if (!appendSystemSupplementToLatestUser(content)) {
          leadingSystemContent = leadingSystemContent
            ? `${leadingSystemContent}\n\n${content}`.trim()
            : content
        }
        continue
      }

      const previous = strictConversationMessages[strictConversationMessages.length - 1]
      if (previous && previous.role === role) {
        previous.content = `${previous.content}\n\n${content}`.trim()
        continue
      }

      strictConversationMessages.push({ role, content })
    }

    if (strictConversationMessages[0]?.role === 'assistant') {
      strictConversationMessages.unshift({
        role: 'user',
        content: '请继续当前剧情。'
      })
    }

    if (!strictConversationMessages.some((item) => item.role === 'user')) {
      strictConversationMessages.push({
        role: 'user',
        content: '请根据上述内容继续。'
      })
    }

    const isDeepSeekProvider = config.provider === 'deepseek' || /api\.deepseek\.com/i.test(cleanUrl)
    if (isDeepSeekProvider && strictConversationMessages.length > 1) {
      const flattenedConversation = strictConversationMessages
        .map((item, index) => {
          const title = item.role === 'assistant'
            ? '历史助手回复'
            : index === strictConversationMessages.length - 1
              ? '当前用户输入'
              : '历史用户输入'
          return `【${title}】\n${item.content}`
        })
        .join('\n\n')
        .trim()

      messages = leadingSystemContent
        ? [
            { role: 'system', content: leadingSystemContent },
            { role: 'user', content: flattenedConversation }
          ]
        : [{ role: 'user', content: flattenedConversation }]

      console.warn('[callAI] DeepSeek 历史对话已折叠为单条 user 消息，以避免其对多轮 assistant 历史的严格校验。', {
        provider: config.provider || 'unknown',
        originalConversationCount: strictConversationMessages.length
      })
    } else {
      messages = leadingSystemContent
        ? [{ role: 'system', content: leadingSystemContent }, ...strictConversationMessages]
        : strictConversationMessages
    }

    const invalidConversationIndex = messages.findIndex((item, index, list) => {
      if (index === 0) return false
      const previous = list[index - 1]
      if (!previous) return false
      return (item.role === 'assistant' || item.role === 'user') && previous.role === item.role
    })

    if (invalidConversationIndex >= 0) {
      console.error('[callAI] 最终消息序列仍然非法。', messages.map((item, index) => ({
        index,
        role: item?.role,
        preview: String(item?.content ?? '').slice(0, 80)
      })))
      throw new Error(`发送前校验失败：消息序列仍存在连续 ${messages[invalidConversationIndex].role}，索引 ${invalidConversationIndex}`)
    }

    if (messages.length === 0) {
      throw new Error('消息序列为空，无法发送请求')
    }

    const body = {
      model: config.model,
      messages: messages,
      stream: config.stream || false,
      max_tokens: maxResponse,
      temperature: config.temperature !== undefined ? config.temperature : 0.7,
      top_p: config.top_p !== undefined ? config.top_p : 1.0,
      // Google AI 的 OpenAI 兼容端点不支持 frequency_penalty / presence_penalty 等参数
      ...(isGoogleAI ? {} : {
        frequency_penalty: config.frequency_penalty || 0,
        presence_penalty: config.presence_penalty || 0
      }),
      // 高级参数 (如果存在则传递，Google AI 不支持的参数会被过滤)
      ...(config.top_k !== undefined && !isGoogleAI && { top_k: config.top_k }),
      ...(config.reasoning_effort && !isGoogleAI && { reasoning_effort: config.reasoning_effort }),
      ...(config.web_search === true && !isGoogleAI && { web_search: true }),
      ...(config.top_a !== undefined && !isGoogleAI && { top_a: config.top_a }),
      ...(config.min_p !== undefined && !isGoogleAI && { min_p: config.min_p }),
      ...(config.repetition_penalty !== undefined && !isGoogleAI && { repetition_penalty: config.repetition_penalty })
    }

    const rateLimitPerMinute = normalizeRateLimitPerMinute(
      config?.rateLimitPerMinute ?? store.globalConfig?.mainApi?.rateLimitPerMinute
    )

    const performChatCompletionFetch = async () => {
      await reserveRateLimitSlot(rateLimitPerMinute, signal)
      const { requestUrl, authHeaders } = buildApiRequestTarget(endpoint, apiKey)
      return fetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify(body),
        signal
      })
    }

    try {
      let res = await performChatCompletionFetch()

      if (!res.ok) {
        let errorData = await res.json().catch(() => ({}))
        let errorMessage = errorData.error?.message || errorData.message || `HTTP ${res.status}: ${res.statusText}`

        if (
          res.status === 400 &&
          /Invalid consecutive (assistant|user) message/i.test(errorMessage) &&
          Array.isArray(body.messages) &&
          body.messages.length > 2
        ) {
          const flattenedMessages = flattenMessagesForStrictConversation(body.messages)
          const originalPayload = JSON.stringify(body.messages)
          const flattenedPayload = JSON.stringify(flattenedMessages)

          if (flattenedMessages.length > 0 && flattenedPayload !== originalPayload) {
            console.warn('[callAI] 服务端仍判定为连续消息，已自动折叠 chat history 后重试。', {
              beforeCount: body.messages.length,
              afterCount: flattenedMessages.length,
              provider: config.provider || 'unknown',
              model: config.model || 'unknown'
            })

            body.messages = flattenedMessages

            res = await performChatCompletionFetch()

            if (!res.ok) {
              errorData = await res.json().catch(() => ({}))
              errorMessage = errorData.error?.message || errorData.message || `HTTP ${res.status}: ${res.statusText}`
            }
          }
        }

        // 检查是否是被封禁的错误信息
        if (res.status === 403 && (errorData.isBanned || errorData.message?.includes('BANNED') || errorData.message?.includes('封禁'))) {
            // 触发全局强制登出事件
            window.dispatchEvent(new CustomEvent('force-logout', { detail: { message: errorData.detail || errorData.message || '您的账号已被管理员封禁。' } }))
            throw new Error('您的账号已被管理员封禁。')
        }
        if (!res.ok) {
          throw new Error(errorMessage)
        }
      }

      if (config.stream) {
        const reader = res.body?.getReader?.()
        if (!reader) {
          throw new Error('当前环境不支持流式响应读取')
        }

        const decoder = new TextDecoder('utf-8')
        let finalContent = ''
        let buffer = ''
        let streamUsage = null // 用于存储流式响应中的 usage 信息
        let progressTimer = null
        let progressVersion = 0
        let emittedVersion = 0
        let parsedEventCount = 0
        let contentEventCount = 0
        const rawPayloadSamples = []

        const emitProgress = (force = false) => {
          if (!onProgress) return
          if (!force && progressVersion === emittedVersion) return

          try {
            const displayedContent = processRegexScripts(finalContent, outputRegexScripts, 'Output')
            emittedVersion = progressVersion
            onProgress(displayedContent)
          } catch (e) {
            console.warn('onProgress dispatch failed:', e)
          }
        }

        const scheduleProgress = () => {
          if (!onProgress) return
          progressVersion += 1

          if (progressTimer !== null) return
          progressTimer = setTimeout(() => {
            progressTimer = null
            emitProgress(false)

            if (progressVersion !== emittedVersion) {
              scheduleProgress()
            }
          }, 33)
        }

        const handleParsedPayload = (payload) => {
          if (!payload) return

          try {
            const parsed = JSON.parse(payload)
            parsedEventCount += 1

            // 兼容 usage / usage_metadata / data.* 等统计字段
            const usage = normalizeUsage(
              parsed?.usage ||
              parsed?.usage_metadata ||
              parsed?.meta?.usage ||
              parsed?.data?.usage ||
              parsed?.data?.usage_metadata ||
              parsed?.data?.meta?.usage
            )
            if (usage) {
              streamUsage = usage
            }

            // 兼容不同流式响应结构（OpenAI/Responses API/部分中转站变体）
            const content = extractStreamContent(parsed)
            if (!content) {
              if (rawPayloadSamples.length < 5) {
                rawPayloadSamples.push(payload.slice(0, 240))
              }
              return
            }

            contentEventCount += 1
            finalContent = mergeStreamContent(finalContent, content)
            scheduleProgress()
          } catch (e) {
            if (rawPayloadSamples.length < 5) {
              rawPayloadSamples.push(payload.slice(0, 240))
            }
          }
        }

        const handleSseLine = (line) => {
          const trimmed = line.trim()
          if (!trimmed || trimmed.startsWith(':') || /^(event|id|retry):/i.test(trimmed)) return

          const payload = trimmed.replace(/^data:\s*/i, '')
          if (!payload || payload === '[DONE]') return

          handleParsedPayload(payload)
        }

        const flushBuffer = (force = false) => {
          const lines = buffer.split('\n')
          if (!force) {
            // 保留最后一段不完整行，等待下一个 chunk
            buffer = lines.pop() || ''
          } else {
            buffer = ''
          }
          lines.forEach(handleSseLine)
        }

        while (true) {
          const { done, value } = await reader.read()
          if (done) break

          const chunk = decoder.decode(value, { stream: true })
          buffer += chunk
          flushBuffer(false)
        }

        // 处理 decoder 剩余字符与末尾缓冲区（无换行结尾场景）
        buffer += decoder.decode()
        flushBuffer(true)

        // 刷新最后一帧，保证结束态与实时态一致
        if (progressTimer !== null) {
          clearTimeout(progressTimer)
          progressTimer = null
        }
        emitProgress(true)

        // 流式请求结束后，如果仍然没有解析到任何有效正文，视为失败而不是成功空返回
        const processedContent = processRegexScripts(finalContent, outputRegexScripts, 'Output')
        if (!processedContent || !processedContent.trim()) {
          console.warn('[callAI] Empty stream response detected', {
            endpoint,
            provider: config.provider || 'unknown',
            model: config.model || 'unknown',
            parsedEventCount,
            contentEventCount,
            streamUsage,
            rawPayloadSamples
          })
          console.warn('[callAI] 流式响应为空，自动回退为非流式重试。', {
            endpoint,
            provider: config.provider || 'unknown',
            model: config.model || 'unknown'
          })
          return await callAI(
            { ...config, stream: false },
            prompt,
            null,
            signal
          )
        }

        // 计算统计信息
        const duration = Date.now() - startTime
        const estimatedPromptTokens = streamUsage?.prompt_tokens || Math.ceil(JSON.stringify(body.messages).length / 4)
        const estimatedCompletionTokens = Number(streamUsage?.completion_tokens) > 0
          ? Number(streamUsage?.completion_tokens)
          : Math.ceil(finalContent.length / 4)
        const totalTokens = Number(streamUsage?.total_tokens) > 0
          ? Number(streamUsage?.total_tokens)
          : (estimatedPromptTokens + estimatedCompletionTokens)

        lastApiStats.value = {
          promptTokens: estimatedPromptTokens,
          completionTokens: estimatedCompletionTokens,
          totalTokens,
          model: config.model || '未知',
          duration,
          tokensPerSecond: duration > 0 ? (estimatedCompletionTokens / (duration / 1000)) : 0,
          contextSize: config.context_size || 8192,
          isEstimated: !streamUsage || !(Number(streamUsage?.completion_tokens) > 0) || !(Number(streamUsage?.total_tokens) > 0)
        }

        return { content: processedContent, stats: lastApiStats.value }
      } else {
        const data = await res.json()
        const content = extractStreamContent(data)

        if (!content || !String(content).trim()) {
          const rawPreview = JSON.stringify(data).slice(0, 300)
          const topKeys = Object.keys(data || {}).join(', ')
          throw new Error(
            `API 返回内容为空（模型: ${config.model || '未知'}, HTTP 200）。` +
            `响应顶层字段: [${topKeys}]，原始响应前300字符: ${rawPreview}`
          )
        }

        const finalContent = String(content)

        // 计算统计信息 (非流式通常有 usage)
        const duration = Date.now() - startTime
        const usage = normalizeUsage(
          data?.usage ||
          data?.usage_metadata ||
          data?.meta?.usage ||
          data?.data?.usage ||
          data?.data?.usage_metadata ||
          data?.data?.meta?.usage
        ) || {}
        const promptTokens = usage.prompt_tokens || Math.ceil(JSON.stringify(body.messages).length / 4)
        const completionTokens = usage.completion_tokens || Math.ceil(finalContent.length / 4)

        lastApiStats.value = {
          promptTokens,
          completionTokens,
          totalTokens: usage.total_tokens || (promptTokens + completionTokens),
          model: data.model || config.model || '未知',
          duration,
          tokensPerSecond: duration > 0 ? (completionTokens / (duration / 1000)) : 0,
          contextSize: config.context_size || 8192,
          isEstimated: Object.keys(usage).length === 0
        }

        // 非流式也应用 Output 正则
        const processedContent = processRegexScripts(finalContent, outputRegexScripts, 'Output')
        return { content: processedContent, stats: lastApiStats.value }
      }
    } catch (e) {
      if (e.name === 'TypeError' && e.message.includes('fetch')) {
        throw new Error('网络请求失败，请检查 API 地址是否正确')
      }
      error.value = e.message
      throw e
    } finally {
      loading.value = false
    }
  }

  async function fetchModels(url, key) {
    if (!url || !key) {
      throw new Error('请先填写 API 地址和 Key')
    }
    
    const cleanUrl = url.replace(/\/$/, '')
    let base = cleanUrl
    if (base.endsWith('/chat/completions')) {
      base = base.replace(/\/chat\/completions$/, '')
    }
    if (base.endsWith('/embeddings')) {
      base = base.replace(/\/embeddings$/, '')
    }
    // 智能拼接模型列表端点，避免重复路径
    let fetchUrl
    if (base.endsWith('/models')) {
      fetchUrl = base
    } else if (base.endsWith('/v1') || base.endsWith('/openai')) {
      fetchUrl = base + '/models'
    } else if (/\/v1beta\d*$/.test(base)) {
      fetchUrl = base + '/openai/models'
    } else {
      fetchUrl = base + '/v1/models'
    }
    
    // 设置30秒超时，避免请求无响应时按钮永远转圈
    const controller = new AbortController()
    const timeoutId = setTimeout(() => controller.abort(), 30000)

    try {
      const { requestUrl, authHeaders } = buildApiRequestTarget(fetchUrl, key)
      // 模型列表请求是非流式的，使用 nativeFetch 在 APK 端绕过 CORS
      const res = await nativeFetch(requestUrl, {
        headers: authHeaders,
        signal: controller.signal
      })
      
      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error?.message || `HTTP ${res.status}: ${res.statusText}`)
      }
      
      const data = await res.json()
      
      if (!data.data || !Array.isArray(data.data)) {
        const topKeys = Object.keys(data || {}).join(', ')
        const rawPreview = JSON.stringify(data).slice(0, 300)
        throw new Error(
          `获取模型列表失败：响应缺少 data 数组。` +
          `实际返回的顶层字段: [${topKeys}]，原始响应前300字符: ${rawPreview}`
        )
      }
      
      return data.data.map(m => m.id)
    } catch (e) {
      if (e.name === 'AbortError') {
        throw new Error('请求超时(30秒)，请检查网络连接或 API 地址是否正确')
      }
      if (e.name === 'TypeError' && e.message.includes('fetch')) {
        throw new Error('网络请求失败，请检查 API 地址是否正确')
      }
      throw e
    } finally {
      clearTimeout(timeoutId)
    }
  }

  function normalizeRerankResults(data, documents = []) {
    const rawItems = Array.isArray(data)
      ? data
      : Array.isArray(data?.results)
        ? data.results
        : Array.isArray(data?.data)
          ? data.data
          : Array.isArray(data?.rankings)
            ? data.rankings
            : []

    return rawItems
      .map((item, index) => {
        const docIndex = Number(
          item?.index ??
          item?.document_index ??
          item?.documentIndex ??
          item?.input_index ??
          index
        )
        const score = Number(
          item?.relevance_score ??
          item?.relevanceScore ??
          item?.score ??
          item?.similarity ??
          item?.rank_score ??
          0
        )

        return {
          index: docIndex,
          score: Number.isFinite(score) ? score : 0,
          document:
            item?.document?.text ??
            item?.document ??
            item?.text ??
            documents[docIndex] ??
            ''
        }
      })
      .filter(item => Number.isInteger(item.index) && item.index >= 0)
  }

  async function fetchRerank(query, documents, config) {
    const useProxy = config.useProxy
    const baseUrl = useProxy ? config.proxyUrl : config.url
    const apiKey = (useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl || !apiKey) {
      throw new Error('Rerank API未配置 (URL或密钥缺失)')
    }

    if (!config.model) {
      throw new Error('Rerank 模型未配置')
    }

    if (!Array.isArray(documents) || documents.length === 0) return []

    const cleanUrl = baseUrl.replace(/\/$/, '')
    let base = cleanUrl
    if (base.endsWith('/chat/completions')) {
      base = base.replace(/\/chat\/completions$/, '')
    }

    let endpoint
    if (/\/rerank$/i.test(base)) {
      endpoint = base
    } else if (base.endsWith('/v2')) {
      endpoint = base + '/rerank'
    } else if (base.endsWith('/v1') || base.endsWith('/openai')) {
      endpoint = base + '/rerank'
    } else if (/\/v1beta\d*$/.test(base)) {
      endpoint = base + '/openai/rerank'
    } else {
      endpoint = base + '/v1/rerank'
    }

    const body = {
      model: config.model,
      query,
      documents,
      top_n: documents.length,
      return_documents: true
    }

    try {
      const { requestUrl, authHeaders } = buildApiRequestTarget(endpoint, apiKey)
      const res = await nativeFetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify(body)
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error?.message || errorData.message || `HTTP ${res.status}: ${res.statusText}`)
      }

      const data = await res.json()
      const normalized = normalizeRerankResults(data, documents)
      if (!normalized.length) {
        const topKeys = Object.keys(data || {}).join(', ')
        const rawPreview = JSON.stringify(data).slice(0, 300)
        throw new Error(
          `Rerank API 返回格式无法识别，未找到 results/data/rankings 数组。` +
          `实际返回的顶层字段: [${topKeys}]，原始响应前300字符: ${rawPreview}`
        )
      }

      return normalized
    } catch (e) {
      console.error('Fetch rerank failed:', e)
      throw e
    }
  }

  function buildEmbeddingEndpoint(config) {
    const useProxy = config.useProxy
    const baseUrl = useProxy ? config.proxyUrl : config.url
    const apiKey = (useProxy && config.proxyPassword) ? config.proxyPassword : config.key

    if (!baseUrl || !apiKey) {
      throw new Error('API未配置 (URL或密钥缺失)')
    }

    const cleanUrl = baseUrl.replace(/\/$/, '')
    let base = cleanUrl
    if (base.endsWith('/chat/completions')) {
      base = base.replace(/\/chat\/completions$/, '')
    }
    let endpoint
    if (base.endsWith('/embeddings')) {
      endpoint = base
    } else if (base.endsWith('/v1') || base.endsWith('/openai')) {
      endpoint = base + '/embeddings'
    } else if (/\/v1beta\d*$/.test(base)) {
      endpoint = base + '/openai/embeddings'
    } else {
      endpoint = base + '/v1/embeddings'
    }

    return { endpoint, apiKey }
  }

  function extractEmbeddingVector(data, index = 0) {
    // 兼容多种 Embedding 响应格式
    // 格式1: { data: [{ embedding: [...] }] } (OpenAI 标准)
    if (data?.data && Array.isArray(data.data) && data.data[index]?.embedding) {
      return data.data[index].embedding
    }
    // 格式2: { data: [{ values: [...] }] } (部分供应商如 Voyage)
    if (data?.data && Array.isArray(data.data) && Array.isArray(data.data[index]?.values)) {
      return data.data[index].values
    }
    // 格式3: { embedding: [...] } (简化格式)
    if (Array.isArray(data?.embedding) && index === 0) {
      return data.embedding
    }
    // 格式4: { embeddings: [[...]] } (Cohere 等)
    if (Array.isArray(data?.embeddings) && Array.isArray(data.embeddings[index])) {
      return data.embeddings[index]
    }
    // 格式5: 直接返回数组 [[...]]
    if (Array.isArray(data) && Array.isArray(data[index])) {
      return data[index]
    }
    return null
  }

  async function fetchEmbedding(input, config) {
    const { endpoint, apiKey } = buildEmbeddingEndpoint(config)

    const body = {
      model: config.model,
      input: input
    }

    try {
      const { requestUrl, authHeaders } = buildApiRequestTarget(endpoint, apiKey)
      const res = await nativeFetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify(body)
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error?.message || errorData.message || `HTTP ${res.status}: ${res.statusText}`)
      }

      const data = await res.json()
      const vector = extractEmbeddingVector(data, 0)
      if (!vector || !Array.isArray(vector) || vector.length === 0) {
        const topKeys = Object.keys(data || {}).join(', ')
        const dataItemKeys = data?.data?.[0] ? Object.keys(data.data[0]).join(', ') : '无'
        const rawPreview = JSON.stringify(data).slice(0, 300)
        throw new Error(
          `Embedding API 返回格式无法识别，未找到向量数据。` +
          `实际返回的顶层字段: [${topKeys}]，data[0] 的字段: [${dataItemKeys}]，` +
          `原始响应前300字符: ${rawPreview}`
        )
      }

      return vector
    } catch (e) {
      console.error('Fetch embedding failed:', e)
      throw e
    }
  }

  async function fetchEmbeddingBatch(inputs, config) {
    if (!Array.isArray(inputs) || inputs.length === 0) return []
    if (inputs.length === 1) {
      const vec = await fetchEmbedding(inputs[0], config)
      return [vec]
    }

    const { endpoint, apiKey } = buildEmbeddingEndpoint(config)

    const body = {
      model: config.model,
      input: inputs
    }

    try {
      const { requestUrl, authHeaders } = buildApiRequestTarget(endpoint, apiKey)
      const res = await nativeFetch(requestUrl, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...authHeaders
        },
        body: JSON.stringify(body)
      })

      if (!res.ok) {
        const errorData = await res.json().catch(() => ({}))
        throw new Error(errorData.error?.message || errorData.message || `HTTP ${res.status}: ${res.statusText}`)
      }

      const data = await res.json()

      const results = []
      for (let i = 0; i < inputs.length; i++) {
        const vec = extractEmbeddingVector(data, i)
        results.push(vec && Array.isArray(vec) && vec.length > 0 ? vec : null)
      }

      return results
    } catch (e) {
      console.error('Fetch embedding batch failed, falling back to sequential:', e)
      // 批量失败时降级为逐条请求
      const results = []
      for (const input of inputs) {
        try {
          const vec = await fetchEmbedding(input, config)
          results.push(vec)
        } catch (err) {
          console.warn('[Embedding 降级] 单条获取失败:', err)
          results.push(null)
        }
      }
      return results
    }
  }

  function parseJSON(text) {
    if (!text) return null

    const sourceText = String(text).trim()
    if (!sourceText) return null

    const tryParse = (value) => {
      try {
        return JSON.parse(value)
      } catch (error) {
        return null
      }
    }

    try {
      const directParsed = tryParse(sourceText)
      if (directParsed !== null) {
        return directParsed
      }

      // 尝试匹配 markdown 代码块中的 JSON
      const codeBlockMatch = sourceText.match(/```(?:json)?\s*([\s\S]*?)\s*```/i)
      if (codeBlockMatch) {
        const codeBlockParsed = tryParse(codeBlockMatch[1].trim())
        if (codeBlockParsed !== null) {
          return codeBlockParsed
        }
      }

      // 先尝试匹配对象，避免返回 {"keywords":[...],"content":"..."} 时被内部数组截断
      const objStartIdx = sourceText.indexOf('{')
      const objEndIdx = sourceText.lastIndexOf('}')
      if (objStartIdx !== -1 && objEndIdx !== -1 && objEndIdx > objStartIdx) {
        const objectParsed = tryParse(sourceText.substring(objStartIdx, objEndIdx + 1))
        if (objectParsed !== null) {
          return objectParsed
        }
      }

      // 对象失败后再尝试数组
      const startIdx = sourceText.indexOf('[')
      const endIdx = sourceText.lastIndexOf(']')
      if (startIdx !== -1 && endIdx !== -1 && endIdx > startIdx) {
        const arrayParsed = tryParse(sourceText.substring(startIdx, endIdx + 1))
        if (arrayParsed !== null) {
          return arrayParsed
        }
      }
    } catch (e) {
      console.error('JSON 解析失败:', e)
    }

    return null
  }

  return {
    loading,
    error,
    lastApiStats,
    rateLimitState: sharedRateLimitState,
    callAI,
    fetchModels,
    fetchEmbedding,
    fetchEmbeddingBatch,
    fetchRerank,
    parseJSON
  }
}
