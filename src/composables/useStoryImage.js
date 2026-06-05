import { ref, computed } from 'vue'
import { useAppStore } from '../stores/appStore'
import { imageDb } from '../utils/imageDb'
import JSZip from 'jszip'
import {
  applyRuntimeValuesToApiPrompt,
  convertStandardWorkflowToApiPrompt,
  validateAndRepairComfyApiPromptResources,
  formatComfyWorkflowResourceValidationError
} from '../utils/comfyui-workflow'
import { nativeFetch } from '../utils/capacitor-http'

const DEFAULT_IMAGE_PROXY_API_BASE_URL = 'https://api.yijzsl.online/api'

function getImageProxyApiBaseUrl() {
  const configured = String(
    import.meta.env?.VITE_IMAGE_PROXY_API_BASE_URL
    || import.meta.env?.VITE_API_BASE_URL
    || DEFAULT_IMAGE_PROXY_API_BASE_URL
  ).trim()
  return configured.replace(/\/+$/, '')
}

function isLikelyCorsFetchError(error) {
  const message = String(error?.message || error || '')
  return /CORS|Failed to fetch|NetworkError|Cross-Origin|Load failed|fetch/i.test(message)
}

// --- 默认负面提示词 ---
export const DEFAULT_NEGATIVE_PROMPT = 'lowres, bad anatomy, bad hands, text, error, missing fingers, extra digit, fewer digits, cropped, worst quality, low quality, normal quality, jpeg artifacts, signature, watermark, username, blurry'

// --- 可用模型 ---
export const NAI_MODELS = {
  'nai-diffusion-4-5-full': { label: 'NAI Diffusion V4.5 Full', recommended: true },
  'nai-diffusion-4-5-curated': { label: 'NAI Diffusion V4.5 Curated' },
  'nai-diffusion-4-full': { label: 'NAI Diffusion V4 Full' },
  'nai-diffusion-4-curated': { label: 'NAI Diffusion V4 Curated' },
  'nai-diffusion-3': { label: 'NAI Diffusion V3 (Anime)' }
}

// --- 可用采样器 ---
export const NAI_SAMPLERS = [
  'k_euler_ancestral',
  'k_euler',
  'k_dpmpp_2m',
  'k_dpmpp_2s_ancestral',
  'k_dpmpp_sde',
  'ddim_v3'
]

// --- 预设分辨率 ---
export const NAI_RESOLUTIONS = {
  portrait: { width: 832, height: 1216, label: '竖版 (832×1216)' },
  landscape: { width: 1216, height: 832, label: '横版 (1216×832)' },
  square: { width: 1024, height: 1024, label: '方形 (1024×1024)' },
  portrait_sm: { width: 512, height: 768, label: '竖版小 (512×768)' },
  landscape_sm: { width: 768, height: 512, label: '横版小 (768×512)' },
  square_sm: { width: 640, height: 640, label: '方形小 (640×640)' }
}

// --- UC Preset 选项 ---
export const UC_PRESETS = [
  { value: 0, label: 'Heavy' },
  { value: 1, label: 'Light' },
  { value: 2, label: 'Furry' },
  { value: 3, label: 'Human' },
  { value: 4, label: 'None' }
]

export const OPENAI_COMPATIBLE_IMAGE_PROVIDERS = {
  openai: {
    label: 'OpenAI',
    defaultApiUrl: 'https://api.openai.com/v1',
    modelPlaceholder: 'gpt-image-1'
  },
  grok: {
    label: 'Grok',
    defaultApiUrl: 'https://api.x.ai/v1',
    modelPlaceholder: 'grok-2-image-1212'
  },
  gemini: {
    label: 'Gemini',
    defaultApiUrl: 'https://generativelanguage.googleapis.com/v1beta',
    modelPlaceholder: 'imagen-3.0-generate-002'
  },
  custom: {
    label: '自定义兼容地址',
    defaultApiUrl: '',
    modelPlaceholder: 'your-image-model'
  }
}

/**
 * 解析提示词中的 link:* 指令，用于分流到不同生图引擎
 * 支持: link:NAI, link:NovelAI, link:com, link:comfyui, link:other
 * @param {string} prompt - 原始提示词
 * @returns {{ engine: string|null, cleanPrompt: string }}
 */
export function parseLinkDirective(prompt) {
  if (!prompt || typeof prompt !== 'string') return { engine: null, cleanPrompt: prompt || '' }

  const linkMatch = prompt.match(/\blink:(NAI|NovelAI|com|comfyui|other)\b/i)
  if (!linkMatch) return { engine: null, cleanPrompt: prompt }

  const directive = linkMatch[1].toLowerCase()
  const cleanPrompt = prompt.replace(linkMatch[0], '').replace(/,\s*,/g, ',').replace(/^\s*,\s*/, '').replace(/\s*,\s*$/, '').trim()

  const engineMap = {
    'nai': 'nai',
    'novelai': 'nai',
    'com': 'comfyui',
    'comfyui': 'comfyui',
    'other': 'openai_compatible'
  }

  return { engine: engineMap[directive] || null, cleanPrompt }
}

// 全局生图队列状态
const globalImageTaskQueue = ref([])
const isGlobalQueueRunning = ref(false)
const imageObjectUrlCache = new Map()

export function useStoryImage() {
  const store = useAppStore()

  const config = computed(() => store.globalConfig.storyImageConfig || {})
  const imageTasks = computed(() => store.storyImageTasks || [])

  function getTaskBlobKey(task) {
    if (!task || typeof task !== 'object') return null
    if (task.imageBlobKey) return String(task.imageBlobKey)

    const safeImageUrl = String(task.imageUrl || '').trim()
    if (task.id && (!safeImageUrl || safeImageUrl.startsWith('blob:'))) {
      return String(task.id)
    }

    return null
  }

  function getFallbackTaskImageUrl(task) {
    const safeImageUrl = String(task?.imageUrl || '').trim()
    if (!safeImageUrl || safeImageUrl.startsWith('blob:')) return null
    return safeImageUrl
  }

  function cleanupRuntimeInlineImageBindings(taskId) {
    if (!taskId || !Array.isArray(store.gameGlobalVars)) return 0

    const normalizedTaskId = String(taskId)
    let removedCount = 0

    const runtimeStateVar = store.gameGlobalVars.find(v => v.name === 'runtimeState')
    const history = Array.isArray(runtimeStateVar?.value?.storyHistory)
      ? runtimeStateVar.value.storyHistory
      : []

    history.forEach((message) => {
      if (!message || typeof message !== 'object') return

      const bindings = message.inlineImageBindings
      if (!bindings || typeof bindings !== 'object' || Array.isArray(bindings)) return

      Object.keys(bindings).forEach((key) => {
        const binding = bindings[key]
        if (!binding || String(binding.taskId || '') !== normalizedTaskId) return

        delete bindings[key]
        removedCount += 1
      })

      if (Object.keys(bindings).length === 0) {
        delete message.inlineImageBindings
      }
    })

    const mappingsVar = store.gameGlobalVars.find(v => v.name === 'inlineImageMappings')
    const mappings = mappingsVar?.value
    if (mappings && typeof mappings === 'object' && !Array.isArray(mappings)) {
      Object.keys(mappings).forEach((key) => {
        if (String(mappings[key]?.taskId || '') === normalizedTaskId) {
          delete mappings[key]
        }
      })
    }

    return removedCount
  }

  function emitStoryImageTaskDeleted(taskId) {
    if (!taskId || typeof window === 'undefined' || typeof window.dispatchEvent !== 'function') return

    window.dispatchEvent(new CustomEvent('story-image-task-deleted', {
      detail: { taskId }
    }))
  }

  // 全局队列处理函数
  function enqueueImageTask(taskFn, onStatusChange = null) {
    return new Promise((resolve, reject) => {
      globalImageTaskQueue.value.push({ taskFn, onStatusChange, resolve, reject })
      if (onStatusChange) onStatusChange('queued') // 通知状态为排队中
      processImageTaskQueue()
    })
  }

  async function processImageTaskQueue() {
    if (isGlobalQueueRunning.value || globalImageTaskQueue.value.length === 0) return
    isGlobalQueueRunning.value = true

    const task = globalImageTaskQueue.value.shift()
    if (task.onStatusChange) task.onStatusChange('generating') // 通知状态为生成中

    try {
      const result = await task.taskFn()
      task.resolve(result)
    } catch (e) {
      task.reject(e)
    } finally {
      isGlobalQueueRunning.value = false
      processImageTaskQueue() // 继续处理下一个
    }
  }

  const comfyUIData = ref({
    models: [],
    samplers: [],
    schedulers: [],
    vaes: [],
    loras: [],
    objectInfo: {}
  })

  async function fetchComfyUIData(apiUrl) {
    try {
      const baseUrl = apiUrl.replace(/\/$/, '')
      const res = await nativeFetch(`${baseUrl}/object_info`)
      if (!res.ok) throw new Error('无法连接到 ComfyUI')
      const data = await res.json()
      
      comfyUIData.value = {
        models: data.CheckpointLoaderSimple?.input?.required?.ckpt_name?.[0] || [],
        samplers: data.KSampler?.input?.required?.sampler_name?.[0] || [],
        schedulers: data.KSampler?.input?.required?.scheduler?.[0] || [],
        vaes: data.VAELoader?.input?.required?.vae_name?.[0] || [],
        loras: data.LoraLoader?.input?.required?.lora_name?.[0] || [],
        objectInfo: data
      }
      return comfyUIData.value
    } catch (e) {
      console.error('获取 ComfyUI 数据失败:', e)
      throw e
    }
  }

  const resolveComfyMergedPrompts = (prompt, options = {}, cfg = {}) => {
    const globalPositivePrompt = normalizePositivePrompt(cfg?.comfyPositivePrompt || '')
    const requestPositivePrompt = normalizePositivePrompt(prompt)
    const positivePrompt = mergePromptTags(globalPositivePrompt, requestPositivePrompt)

    const globalNegativePrompt = normalizeNegativePrompt(cfg?.comfyNegativePrompt || '')
    const requestNegativePrompt = normalizeNegativePrompt(options?.negativePrompt || '')
    const negativePrompt = mergePromptTags(globalNegativePrompt, requestNegativePrompt) || DEFAULT_NEGATIVE_PROMPT

    return { positivePrompt, negativePrompt }
  }

  function buildDefaultComfyExecutionPayload(prompt, options = {}, imageConfig = {}) {
    const { positivePrompt, negativePrompt } = resolveComfyMergedPrompts(prompt, options, imageConfig)
    const requestedSize = resolveRequestedImageSize(imageConfig, options)
    const width = options.width || requestedSize.width
    const height = options.height || requestedSize.height
    const seed = options.seed || imageConfig.seed || Math.floor(Math.random() * 4294967295)
    const steps = imageConfig.steps || 20
    const cfgScale = imageConfig.scale || 7
    const sampler_name = imageConfig.comfySampler || 'euler'
    const scheduler = imageConfig.comfyScheduler || 'normal'
    const model = imageConfig.comfyModel || ''
    const vae = imageConfig.comfyVae || ''

    if (!model) throw new Error('未选择 ComfyUI 模型')

    let workflow = {
      "3": {
        "class_type": "KSampler",
        "inputs": {
          "seed": seed,
          "steps": steps,
          "cfg": cfgScale,
          "sampler_name": sampler_name,
          "scheduler": scheduler,
          "denoise": 1,
          "model": ["4", 0],
          "positive": ["6", 0],
          "negative": ["7", 0],
          "latent_image": ["5", 0]
        }
      },
      "4": {
        "class_type": "CheckpointLoaderSimple",
        "inputs": { "ckpt_name": model }
      },
      "5": {
        "class_type": "EmptyLatentImage",
        "inputs": { "batch_size": 1, "width": width, "height": height }
      },
      "6": {
        "class_type": "CLIPTextEncode",
        "inputs": { "text": positivePrompt, "clip": ["4", 1] }
      },
      "7": {
        "class_type": "CLIPTextEncode",
        "inputs": { "text": negativePrompt, "clip": ["4", 1] }
      },
      "8": {
        "class_type": "VAEDecode",
        "inputs": { "samples": ["3", 0], "vae": ["4", 2] }
      },
      "9": {
        "class_type": "SaveImage",
        "inputs": { "filename_prefix": "StoryImage", "images": ["8", 0] }
      }
    }

    let currentModelId = "4"
    let currentClipId = ["4", 1]

    if (vae && vae !== 'baked') {
      workflow["10"] = {
        "class_type": "VAELoader",
        "inputs": { "vae_name": vae }
      }
      workflow["8"].inputs.vae = ["10", 0]
    }

    if (imageConfig.comfyLoras && imageConfig.comfyLoras.length > 0) {
      let loraId = 20
      imageConfig.comfyLoras.forEach(lora => {
        if (!lora.name) return
        workflow[loraId.toString()] = {
          "class_type": "LoraLoader",
          "inputs": {
            "lora_name": lora.name,
            "strength_model": lora.strength_model ?? 1.0,
            "strength_clip": lora.strength_clip ?? 1.0,
            "model": [currentModelId, 0],
            "clip": currentClipId
          }
        }
        currentModelId = loraId.toString()
        currentClipId = [loraId.toString(), 1]
        loraId += 1
      })
      workflow["3"].inputs.model = [currentModelId, 0]
      workflow["6"].inputs.clip = currentClipId
      workflow["7"].inputs.clip = currentClipId
    }

    return {
      promptPayload: workflow,
      positivePrompt,
      negativePrompt,
      width,
      height,
      seed,
      steps,
      cfgScale,
      sampler_name,
      scheduler,
      model,
      vae,
      resultModelLabel: 'ComfyUI: ' + model,
      resultSamplerLabel: sampler_name
    }
  }

  function buildComfyExecutionPayload(prompt, options = {}, imageConfig = {}) {
    const workflowState = imageConfig?.comfyWorkflow || {}

    if (workflowState.mode === 'workflow') {
      if (!workflowState.apiPrompt || typeof workflowState.apiPrompt !== 'object') {
        throw new Error('请先导入并应用 ComfyUI 工作流')
      }

      const { positivePrompt, negativePrompt } = resolveComfyMergedPrompts(prompt, options, imageConfig)
      const requestedSize = resolveRequestedImageSize(imageConfig, options)
      const width = options.width || requestedSize.width
      const height = options.height || requestedSize.height
      const seed = options.seed || imageConfig.seed || Math.floor(Math.random() * 4294967295)
      const steps = imageConfig.steps || 20
      const cfgScale = imageConfig.scale || 7
      const sampler_name = imageConfig.comfySampler || 'euler'
      const scheduler = imageConfig.comfyScheduler || 'normal'
      const model = imageConfig.comfyModel || ''
      const vae = imageConfig.comfyVae || ''
      const workflowMeta = workflowState.meta || {}
      const workflowName = workflowMeta.fileName || workflowMeta.formatLabel || '已导入工作流'

      return {
        promptPayload: applyRuntimeValuesToApiPrompt(workflowState.apiPrompt, {
          positivePrompt,
          negativePrompt,
          width,
          height,
          seed,
          steps,
          cfg: cfgScale,
          scale: cfgScale,
          sampler_name,
          scheduler,
          model,
          vae,
          denoise: 1
        }),
        positivePrompt,
        negativePrompt,
        width,
        height,
        seed,
        steps,
        cfgScale,
        sampler_name,
        scheduler,
        model,
        vae,
        workflowMeta,
        resultModelLabel: `ComfyUI 工作流: ${workflowName}`,
        resultSamplerLabel: sampler_name
      }
    }

    return buildDefaultComfyExecutionPayload(prompt, options, imageConfig)
  }

  async function generateComfyUIImage(prompt, options = {}, configOverride = null) {
    const c = configOverride || config.value
    const apiUrl = (c.comfyUrl || 'http://localhost:8188').replace(/\/$/, '')
    const execution = buildComfyExecutionPayload(prompt, options, c)
    const {
      promptPayload: workflow,
      positivePrompt,
      negativePrompt,
      width,
      height,
      seed,
      steps,
      cfgScale,
      sampler_name,
      scheduler,
      model,
      vae,
      workflowMeta,
      resultModelLabel,
      resultSamplerLabel
    } = execution

    let promptPayload = workflow
    const runtimeValues = {
      positivePrompt,
      negativePrompt,
      width,
      height,
      seed,
      steps,
      cfg: cfgScale,
      scale: cfgScale,
      sampler_name,
      scheduler,
      model,
      vae,
      denoise: 1
    }

    if (workflowMeta) {
      let objectInfo = comfyUIData.value.objectInfo
      if (!objectInfo || typeof objectInfo !== 'object' || Object.keys(objectInfo).length === 0) {
        const fetchedData = await fetchComfyUIData(apiUrl)
        objectInfo = fetchedData?.objectInfo || {}
      }

      if (c.comfyWorkflow?.uiWorkflow && objectInfo && typeof objectInfo === 'object' && Object.keys(objectInfo).length > 0) {
        try {
          const regeneratedApiPrompt = convertStandardWorkflowToApiPrompt(c.comfyWorkflow.uiWorkflow, objectInfo)
          promptPayload = applyRuntimeValuesToApiPrompt(regeneratedApiPrompt, runtimeValues)
        } catch (error) {
          console.warn('[ComfyUI] 无法根据标准工作流重建 API Prompt，将回退到已缓存 API Prompt:', error)
        }
      }

      const validation = validateAndRepairComfyApiPromptResources(promptPayload, objectInfo, runtimeValues)

      promptPayload = validation.prompt

      if (validation.unresolved.length > 0) {
        throw new Error(formatComfyWorkflowResourceValidationError(validation.unresolved))
      }
    }

    const res = await nativeFetch(`${apiUrl}/prompt`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ prompt: promptPayload })
    })

    if (!res.ok) {
      throw new Error(`ComfyUI 请求失败: ${res.statusText}`)
    }

    const { prompt_id } = await res.json()

    return new Promise((resolve, reject) => {
      let attempts = 0
      const poll = setInterval(async () => {
        try {
          attempts += 1
          if (attempts > 300) {
            clearInterval(poll)
            reject(new Error('生成超时'))
            return
          }

          const historyRes = await nativeFetch(`${apiUrl}/history/${prompt_id}`)
          const history = await historyRes.json()

          if (history[prompt_id]) {
            clearInterval(poll)
            const outputs = history[prompt_id].outputs

            for (const nodeId in outputs) {
              if (outputs[nodeId].images && outputs[nodeId].images.length > 0) {
                const image = outputs[nodeId].images[0]
                const imgRes = await nativeFetch(`${apiUrl}/view?filename=${encodeURIComponent(image.filename)}&subfolder=${encodeURIComponent(image.subfolder)}&type=${encodeURIComponent(image.type)}`)
                const blob = await imgRes.blob()
                resolve({
                  blob,
                  seed,
                  prompt: positivePrompt,
                  negativePrompt,
                  width,
                  height,
                  model: resultModelLabel,
                  sampler: resultSamplerLabel,
                  steps,
                  scale: cfgScale
                })
                return
              }
            }

            reject(new Error('未找到输出图片'))
          }
        } catch (e) {
          clearInterval(poll)
          reject(e)
        }
      }, 1000)
    })
  }

  const normalizePromptText = (text) => {
    const normalized = String(text ?? '').replace(/\r\n?/g, '\n')
    return normalized
      .split('\n')
      .map(s => s.trim())
      .filter(Boolean)
      .join(', ')
      .replace(/\s*,\s*/g, ', ')
      .replace(/\s{2,}/g, ' ')
      .trim()
  }

  const normalizePositivePrompt = (text) => {
    let normalized = normalizePromptText(text)
    normalized = normalized
      .replace(/^\s*(prompt|positive\s*prompt|正面提示词|提示词)\s*[:：]\s*/i, '')
      .trim()
    return normalized
  }

  const normalizeNegativePrompt = (text) => {
    let normalized = normalizePromptText(text)
    normalized = normalized
      .replace(/^\s*(negative\s*prompt|negative|neg\s*prompt|负面提示词)\s*[:：]\s*/i, '')
      .trim()
    return normalized
  }

  const mergePromptTags = (...texts) => {
    const merged = []
    const seen = new Set()

    texts.forEach((text) => {
      const normalized = normalizePromptText(text)
      if (!normalized) return

      normalized
        .split(',')
        .map(tag => tag.trim())
        .filter(Boolean)
        .forEach((tag) => {
          const key = tag.toLowerCase()
          if (seen.has(key)) return
          seen.add(key)
          merged.push(tag)
        })
    })

    return merged.join(', ')
  }

  const resolveMergedPrompts = (prompt, options = {}, cfg = {}) => {
    const globalPositivePrompt = normalizePositivePrompt(cfg?.positivePrompt || '')
    const requestPositivePrompt = normalizePositivePrompt(prompt)
    const positivePrompt = mergePromptTags(globalPositivePrompt, requestPositivePrompt)

    const globalNegativePrompt = normalizeNegativePrompt(cfg?.negativePrompt || '')
    const requestNegativePrompt = normalizeNegativePrompt(options?.negativePrompt || '')
    const negativePrompt = mergePromptTags(globalNegativePrompt, requestNegativePrompt) || DEFAULT_NEGATIVE_PROMPT

    return { positivePrompt, negativePrompt }
  }

  const getOpenAICompatibleProviderInfo = (provider) => {
    return OPENAI_COMPATIBLE_IMAGE_PROVIDERS[provider] || OPENAI_COMPATIBLE_IMAGE_PROVIDERS.custom
  }

  const resolveOpenAICompatibleMergedPrompts = (prompt, options = {}, cfg = {}) => {
    const globalPositivePrompt = normalizePositivePrompt(cfg?.openaiCompatiblePositivePrompt || '')
    const requestPositivePrompt = normalizePositivePrompt(prompt)
    const positivePrompt = mergePromptTags(globalPositivePrompt, requestPositivePrompt)

    const globalNegativePrompt = normalizeNegativePrompt(cfg?.openaiCompatibleNegativePrompt || '')
    const requestNegativePrompt = normalizeNegativePrompt(options?.negativePrompt || '')
    const negativePrompt = mergePromptTags(globalNegativePrompt, requestNegativePrompt)

    return { positivePrompt, negativePrompt }
  }

  const resolvePromptsForEngine = (prompt, options = {}, cfg = {}) => {
    if (cfg?.engine === 'comfyui') {
      return resolveComfyMergedPrompts(prompt, options, cfg)
    }
    if (cfg?.engine === 'openai_compatible') {
      return resolveOpenAICompatibleMergedPrompts(prompt, options, cfg)
    }
    return resolveMergedPrompts(prompt, options, cfg)
  }

  const normalizeOpenAICompatibleApiUrl = (apiUrl, provider = 'custom') => {
    const providerInfo = getOpenAICompatibleProviderInfo(provider)
    const safeUrl = String(apiUrl || providerInfo.defaultApiUrl || '').trim()
    if (!safeUrl) return ''

    if (/\/images\/generations\/?$/i.test(safeUrl)) {
      return safeUrl.replace(/\/+$/, '')
    }

    try {
      const parsedUrl = new URL(safeUrl)
      const pathname = parsedUrl.pathname.replace(/\/+$/, '')

      parsedUrl.search = ''
      parsedUrl.hash = ''

      if (/\/images\/generations$/i.test(pathname)) {
        parsedUrl.pathname = pathname
        return parsedUrl.toString().replace(/\/+$/, '')
      }

      if (!pathname || pathname === '/') {
        parsedUrl.pathname = parsedUrl.hostname.includes('generativelanguage.googleapis.com')
          ? '/v1beta/openai/images/generations'
          : '/v1/images/generations'
        return parsedUrl.toString().replace(/\/+$/, '')
      }

      parsedUrl.pathname = `${pathname}/images/generations`
      return parsedUrl.toString().replace(/\/+$/, '')
    } catch {
      const fallbackBase = safeUrl.replace(/\/+$/, '')
      return /\/images\/generations$/i.test(fallbackBase)
        ? fallbackBase
        : `${fallbackBase}/images/generations`
    }
  }

  const buildOpenAICompatibleRequestTarget = (endpoint, apiKey) => {
    return {
      requestUrl: endpoint,
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      }
    }
  }

  const fetchOpenAICompatibleViaProxy = async (endpoint, apiKey, requestBody) => {
    const proxyBaseUrl = getImageProxyApiBaseUrl()
    if (!proxyBaseUrl) throw new Error('未配置生图代理地址')

    const proxyResp = await nativeFetch(`${proxyBaseUrl}/image-proxy/openai-compatible`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        endpoint,
        apiKey,
        body: requestBody
      })
    })

    const rawText = await proxyResp.text()
    let proxyData = {}

    if (rawText) {
      try {
        proxyData = JSON.parse(rawText)
      } catch {
        throw new Error(rawText || '生图代理返回了无法解析的响应')
      }
    }

    if (!proxyResp.ok) {
      throw new Error(proxyData?.message || proxyData?.error?.message || rawText || `生图代理请求失败 (${proxyResp.status})`)
    }

    return new Response(new Blob([JSON.stringify(proxyData)], { type: 'application/json' }), {
      status: 200,
      headers: { 'Content-Type': 'application/json' }
    })
  }

  const createBlobFromBase64 = (base64Data, mimeType = 'image/png') => {
    const binary = atob(String(base64Data || ''))
    const bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i)
    }
    return new Blob([bytes], { type: mimeType })
  }

  const resolveRequestedImageSize = (cfg = {}, options = {}) => {
    let resW = 832
    let resH = 1216

    if (cfg.resolution === 'custom') {
      resW = cfg.customWidth || 832
      resH = cfg.customHeight || 1216
    } else if (cfg.resolution && typeof cfg.resolution === 'string') {
      const resEntry = NAI_RESOLUTIONS[cfg.resolution]
      if (resEntry) {
        resW = resEntry.width
        resH = resEntry.height
      } else if (cfg.resolution.includes('x') || cfg.resolution.includes('×')) {
        const parts = cfg.resolution.split(/[x×]/)
        resW = parseInt(parts[0], 10) || 832
        resH = parseInt(parts[1], 10) || 1216
      }
    }

    return {
      width: options.width || resW,
      height: options.height || resH
    }
  }

  const resolveOpenAICompatibleSize = (width, height) => {
    const safeWidth = Number(width) || 1024
    const safeHeight = Number(height) || 1024

    if (Math.abs(safeWidth - safeHeight) <= 64) {
      return { width: 1024, height: 1024, size: '1024x1024' }
    }

    if (safeWidth > safeHeight) {
      return { width: 1536, height: 1024, size: '1536x1024' }
    }

    return { width: 1024, height: 1536, size: '1024x1536' }
  }

  function getGenerationConfigError(configOverride = null) {
    const c = configOverride || config.value || {}

    if (c.engine === 'comfyui') {
      if (!c.comfyUrl) {
        return '请先在文生图设置中配置 ComfyUI 地址'
      }
      if (c.comfyWorkflow?.mode === 'workflow') {
        if (!c.comfyWorkflow?.apiPrompt) {
          return '请先导入并应用 ComfyUI 工作流'
        }
        return ''
      }
      if (!c.comfyModel) {
        return '请先在文生图设置中配置 ComfyUI 模型'
      }
      return ''
    }

    if (c.engine === 'openai_compatible') {
      if (!c.openaiCompatibleApiUrl) {
        return '请先在文生图设置中配置其他生图地址'
      }
      if (!c.openaiCompatibleApiKey) {
        return '请先在文生图设置中配置其他生图 API Key'
      }
      if (!c.openaiCompatibleModel) {
        return '请先在文生图设置中配置其他生图模型'
      }
      return ''
    }

    if (!c.apiKey) {
      return '请先在文生图设置中配置 NovelAI API Key'
    }

    return ''
  }

  async function generateOpenAICompatibleImage(prompt, options = {}, configOverride = null) {
    const c = configOverride || config.value
    const provider = c.openaiCompatibleProvider || 'openai'
    const endpoint = normalizeOpenAICompatibleApiUrl(c.openaiCompatibleApiUrl, provider)
    const apiKey = String(c.openaiCompatibleApiKey || '').trim()
    const model = String(c.openaiCompatibleModel || '').trim()
    const providerInfo = getOpenAICompatibleProviderInfo(provider)
    const { positivePrompt, negativePrompt } = resolveOpenAICompatibleMergedPrompts(prompt, options, c)

    if (!endpoint) throw new Error('未配置其他生图地址')
    if (!apiKey) throw new Error('未配置其他生图 API Key')
    if (!model) throw new Error('未配置其他生图模型')
    if (!positivePrompt) throw new Error('正面提示词不能为空')

    const requestedSize = resolveRequestedImageSize(c, options)
    const { width, height, size } = resolveOpenAICompatibleSize(requestedSize.width, requestedSize.height)

    const requestBody = {
      model,
      prompt: positivePrompt,
      n: 1,
      size,
      response_format: 'b64_json'
    }

    if (negativePrompt) {
      requestBody.negative_prompt = negativePrompt
    }

    const { requestUrl, headers } = buildOpenAICompatibleRequestTarget(endpoint, apiKey)
    let resp

    try {
      resp = await nativeFetch(requestUrl, {
        method: 'POST',
        headers,
        body: JSON.stringify(requestBody)
      })
    } catch (error) {
      if (!isLikelyCorsFetchError(error)) throw error
      resp = await fetchOpenAICompatibleViaProxy(endpoint, apiKey, requestBody)
    }

    const rawText = await resp.text()
    let responseData = {}

    if (rawText) {
      try {
        responseData = JSON.parse(rawText)
      } catch {
        if (!resp.ok) {
          throw new Error(`其他生图请求失败 (${resp.status}): ${rawText || resp.statusText}`)
        }
        throw new Error('其他生图返回了无法解析的响应')
      }
    }

    if (!resp.ok) {
      const errorMessage = responseData?.error?.message || responseData?.message || rawText || `其他生图请求失败 (${resp.status})`
      throw new Error(errorMessage)
    }

    const firstData = Array.isArray(responseData?.data)
      ? responseData.data[0]
      : Array.isArray(responseData?.images)
        ? responseData.images[0]
        : responseData?.data || responseData?.image || null

    let imageBlob = null

    if (firstData?.b64_json || responseData?.b64_json) {
      imageBlob = createBlobFromBase64(
        firstData?.b64_json || responseData?.b64_json,
        firstData?.mime_type || responseData?.mime_type || 'image/png'
      )
    } else {
      const imageUrl = firstData?.url || responseData?.url || (
        typeof firstData === 'string' && /^https?:\/\//i.test(firstData) ? firstData : ''
      )

      if (imageUrl) {
        const imageResp = await nativeFetch(imageUrl)
        if (!imageResp.ok) {
          throw new Error('其他生图返回的图片地址无法下载')
        }
        imageBlob = await imageResp.blob()
      }
    }

    if (!imageBlob) {
      throw new Error('其他生图未返回可用图片数据')
    }

    return {
      blob: imageBlob,
      seed: null,
      prompt: positivePrompt,
      negativePrompt,
      width,
      height,
      model: `${providerInfo.label}: ${model}`,
      sampler: 'OpenAI Compatible',
      steps: null,
      scale: null
    }
  }

  async function generateConfiguredImage(prompt, options = {}, configOverride = null) {
    const c = configOverride || config.value

    if (c.engine === 'comfyui') {
      return generateComfyUIImage(prompt, options, c)
    }

    if (c.engine === 'openai_compatible') {
      return generateOpenAICompatibleImage(prompt, options, c)
    }

    return generateImage(prompt, options, c)
  }

  /**
   * 调用 NovelAI 生成图片
   * @param {string} prompt - 正面提示词
   * @param {Object} options - 额外选项
   * @param {Object|null} configOverride - 配置覆盖
   * @returns {Object} 生成结果 { blob, seed, prompt }
   */
  async function generateImage(prompt, options = {}, configOverride = null) {
    const c = configOverride || config.value
    const apiKey = c.apiKey
    if (!apiKey) throw new Error('未配置 NovelAI API Key')

    const rawPromptText = String(prompt ?? '')
    const globalPositivePrompt = normalizePositivePrompt(c?.positivePrompt || '')
    const { positivePrompt, negativePrompt } = resolveMergedPrompts(prompt, options, c)
    if (!positivePrompt) throw new Error('正面提示词不能为空')
    const model = c.model || 'nai-diffusion-4-5-full'
    // 支持 key 查找、自定义宽高、或 "WxH" 格式
    let resW = 832, resH = 1216
    if (c.resolution === 'custom') {
      // 自定义分辨率：从 customWidth / customHeight 取值
      resW = c.customWidth || 832
      resH = c.customHeight || 1216
    } else if (c.resolution && typeof c.resolution === 'string') {
      const resEntry = NAI_RESOLUTIONS[c.resolution]
      if (resEntry) {
        resW = resEntry.width
        resH = resEntry.height
      } else if (c.resolution.includes('x') || c.resolution.includes('×')) {
        const parts = c.resolution.split(/[x×]/)
        resW = parseInt(parts[0]) || 832
        resH = parseInt(parts[1]) || 1216
      }
    }
    const width = options.width || resW
    const height = options.height || resH
    const scale = c.scale ?? 5
    const sampler = c.sampler || 'k_euler_ancestral'
    const steps = c.steps || 28
    const seed = options.seed || c.seed || Math.floor(Math.random() * 4294967295)
    const varietyPlus = c.varietyPlus !== false // 默认开启
    const cfgRescale = c.cfgRescale ?? 0
    const qualityToggle = c.qualityToggle !== false
    const rawUcPreset = c.ucPreset
    const ucPresetLabelMap = { heavy: 0, light: 1, furry: 2, human: 3, none: 4 }
    const parsedUcPreset = Number(rawUcPreset)
    const ucPreset = Number.isFinite(parsedUcPreset)
      ? Math.min(4, Math.max(0, Math.floor(parsedUcPreset)))
      : (ucPresetLabelMap[String(rawUcPreset ?? '').trim().toLowerCase()] ?? 4)

    const noiseSchedule = c.noiseSchedule || 'karras'

    const isV4Model = model.includes('v4') || model.includes('4-5') || model.includes('4-full') || model.includes('4-curated') || model.includes('nai-diffusion-4')
    const isV45Model = model.includes('4-5')

    const calculateSkipCfgAboveSigma = (w, h, isV45) => {
      const magicConstant = isV45 ? 58 : 19
      const referencePixelCount = 1011712 // 832 * 1216
      const pixelCount = w * h
      const ratio = pixelCount / referencePixelCount
      return Math.pow(ratio, 0.5) * magicConstant
    }

    const extractStructuredPromptSource = (text) => {
      const rawText = String(text ?? '')
      if (!rawText.trim()) return ''

      const promptBlockMatch = rawText.match(/<{2,3}\s*PROMPT\s*>{2,3}([\s\S]*?)<{2,3}\s*END\s*>{2,3}/i)
      if (promptBlockMatch?.[1]) {
        return promptBlockMatch[1]
      }

      const imageBlockMatch = rawText.match(/image###([\s\S]*?)(?:###|$)/i)
      if (imageBlockMatch?.[1]) {
        return imageBlockMatch[1]
      }

      return rawText
    }

    const parseStructuredPrompt = (text) => {
      const extractedText = extractStructuredPromptSource(text)
        .replace(/```(?:json|text)?/gi, '')
        .replace(/```/g, '')
        .replace(/\r\n?/g, '\n')
        .replace(/[ \t]+\n/g, '\n')
        .trim()

      if (!extractedText) return null

      const sectionRegex = /(scene(?:\s+composition)?|character\s*(\d+)\s*(prompt|uc)|uc|negative(?:\s*prompt)?)\s*[:：]/gi
      const sectionMatches = Array.from(extractedText.matchAll(sectionRegex))
      if (!sectionMatches.length) return null

      const result = { sceneComposition: '', characters: [], globalUC: '' }
      const charPrompts = {}

      const normalizeSectionContent = (content, { negative = false } = {}) => {
        if (!content) return ''
        const cleanedContent = String(content)
          .replace(/^[\s,;；]+/, '')
          .replace(/[;；]+\s*$/, '')
          .replace(/^```|```$/g, '')
          .trim()
        if (!cleanedContent) return ''
        return negative ? normalizeNegativePrompt(cleanedContent) : normalizePromptText(cleanedContent)
      }

      const ensureCharacter = (num) => {
        if (!charPrompts[num]) charPrompts[num] = { prompt: '', uc: '', position: null }
        return charPrompts[num]
      }

      const colMap = { 'a': 0.1, 'b': 0.3, 'c': 0.5, 'd': 0.7, 'e': 0.9, 'A': 0.1, 'B': 0.3, 'C': 0.5, 'D': 0.7, 'E': 0.9 }
      const rowMap = { '1': 0.1, '2': 0.3, '3': 0.5, '4': 0.7, '5': 0.9 }

      const extractCenters = (content) => {
        const match = content.match(/\|centers:\s*([A-Ea-e][1-5])/i)
        if (!match) return { content, pos: null }
        let cleanContent = content.replace(match[0], '').trim()
        cleanContent = cleanContent.replace(/;$/, '').trim()
        const coord = match[1]
        const x = colMap[coord[0]]
        const y = rowMap[coord[1]]
        const pos = (x !== undefined && y !== undefined) ? { x, y } : null
        return { content: cleanContent, pos }
      }

      const getSectionContent = (index, negative = false) => {
        const currentMatch = sectionMatches[index]
        const nextMatch = sectionMatches[index + 1]
        const contentStart = currentMatch.index + currentMatch[0].length
        const contentEnd = nextMatch ? nextMatch.index : extractedText.length
        return normalizeSectionContent(extractedText.slice(contentStart, contentEnd), { negative })
      }

      sectionMatches.forEach((match, index) => {
        const sectionLabel = String(match[1] || '').toLowerCase()
        const charNum = match[2] ? parseInt(match[2], 10) : 0
        const charSectionType = String(match[3] || '').toLowerCase()

        if (sectionLabel.startsWith('scene')) {
          const content = getSectionContent(index)
          if (content) {
            result.sceneComposition = mergePromptTags(result.sceneComposition, content)
          }
          return
        }

        if (sectionLabel.startsWith('character') && charNum) {
          const currentChar = ensureCharacter(charNum)
          if (charSectionType === 'prompt') {
            const { content, pos } = extractCenters(getSectionContent(index))
            currentChar.prompt = mergePromptTags(currentChar.prompt, content)
            if (pos) currentChar.position = pos
          } else if (charSectionType === 'uc') {
            currentChar.uc = mergePromptTags(currentChar.uc, getSectionContent(index, true))
          }
          return
        }

        if (/^(uc|negative(?:\s*prompt)?)$/i.test(sectionLabel)) {
          const content = getSectionContent(index, true)
          if (content) {
            result.globalUC = mergePromptTags(result.globalUC, content)
          }
        }
      })

      result.characters = Object.keys(charPrompts)
        .map(num => parseInt(num, 10))
        .filter(num => Number.isFinite(num))
        .sort((a, b) => a - b)
        .map(num => charPrompts[num])
        .filter(char => char.prompt)

      return (result.sceneComposition || result.characters.length || result.globalUC) ? result : null
    }

    const parsedPrompt = isV4Model ? parseStructuredPrompt(rawPromptText) : null
    if (parsedPrompt) {
      console.log('[StoryImage] 结构化提示词解析成功:', {
        sceneComposition: parsedPrompt.sceneComposition?.substring(0, 80),
        characterCount: parsedPrompt.characters.length,
        globalUC: parsedPrompt.globalUC?.substring(0, 80),
        characters: parsedPrompt.characters.map((c, i) => ({
          num: i + 1,
          prompt: c.prompt?.substring(0, 60),
          uc: c.uc?.substring(0, 40),
          position: c.position
        }))
      })
    } else if (isV4Model) {
      console.log('[StoryImage] 未检测到结构化提示词，使用普通模式。原始文本前200字符:', rawPromptText.substring(0, 200))
    }
    let finalInput = positivePrompt
    let finalNegativePrompt = negativePrompt
    let baseCaption = ''
    if (qualityToggle) {
      baseCaption = 'masterpiece, best quality, very aesthetic, absurdres'
    }

    const requestBody = {
      input: positivePrompt,
      model: model,
      action: 'generate',
      parameters: {
        params_version: 3,
        width,
        height,
        scale,
        sampler,
        steps,
        seed,
        n_samples: 1,
        skip_cfg_above_sigma: varietyPlus ? calculateSkipCfgAboveSigma(width, height, isV45Model) : null,
        cfg_rescale: cfgRescale,
        qualityToggle,
        ucPreset,
        sm: false,
        sm_dyn: false,
        dynamic_thresholding: false,
        controlnet_strength: 1,
        legacy: false,
        add_original_image: true,
        uncond_scale: 1,
        noise_schedule: noiseSchedule,
        negative_prompt: negativePrompt,
        deliberate_euler_ancestral_bug: false,
        prefer_brownian: true
      }
    }

    // V4/V4.5 模型添加结构化 prompt
    if (isV4Model) {
      if (parsedPrompt) {
        // 将全局正面词合并到场景层（不混入角色层）
        let sceneComp = mergePromptTags(globalPositivePrompt, parsedPrompt.sceneComposition)
        if (baseCaption) {
          sceneComp = mergePromptTags(baseCaption, sceneComp)
        }

        const globalUc = mergePromptTags(parsedPrompt.globalUC, negativePrompt) || negativePrompt
        finalInput = sceneComp || positivePrompt
        finalNegativePrompt = globalUc
        requestBody.input = finalInput
        requestBody.parameters.negative_prompt = finalNegativePrompt

        const charCaptions = []
        const negCharCaptions = []
        let useCoords = false

        const buildCharacterCenters = (position) => {
          if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) {
            return [{ x: position.x, y: position.y }]
          }
          return [{ x: 0.5, y: 0.5 }]
        }

        parsedPrompt.characters.forEach(char => {
          const centers = buildCharacterCenters(char.position)
          const charEntry = {
            char_caption: char.prompt,
            centers
          }
          const negEntry = {
            char_caption: char.uc || 'background characters',
            centers: centers.map((point) => ({ ...point }))
          }
          if (char.position) {
            useCoords = true
          }
          charCaptions.push(charEntry)
          negCharCaptions.push(negEntry)
        })

        requestBody.parameters.v4_prompt = {
          caption: {
            base_caption: sceneComp,
            char_captions: charCaptions
          },
          use_coords: useCoords,
          use_order: true
        }
        requestBody.parameters.v4_negative_prompt = {
          caption: {
            base_caption: globalUc,
            char_captions: negCharCaptions
          }
        }
      } else {
        // 非结构化模式：全局正面词 + 请求正面词合并到 base_caption
        let sceneComp = baseCaption ? mergePromptTags(baseCaption, positivePrompt) : positivePrompt
        finalInput = sceneComp
        finalNegativePrompt = negativePrompt
        requestBody.input = sceneComp
        requestBody.parameters.negative_prompt = negativePrompt
        requestBody.parameters.v4_prompt = {
          caption: {
            base_caption: sceneComp,
            char_captions: []
          },
          use_coords: false,
          use_order: true
        }
        requestBody.parameters.v4_negative_prompt = {
          caption: {
            base_caption: negativePrompt,
            char_captions: []
          }
        }
      }
      // 按参考文档要求添加 characterPrompts 空数组
      if (!requestBody.parameters.characterPrompts) {
        requestBody.parameters.characterPrompts = []
      }
    }

    const endpoint = 'https://image.novelai.net/ai/generate-image'
    
    const resp = await nativeFetch(endpoint, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify(requestBody),
      responseType: 'blob'
    })

    if (!resp.ok) {
      let errMsg = `NAI API Error (${resp.status})`
      try {
        const errData = await resp.json()
        errMsg = errData.message || errMsg
      } catch {
        errMsg += ': ' + (await resp.text().catch(() => resp.statusText))
      }
      throw new Error(errMsg)
    }

    // 响应是 ZIP 文件，需要解压
    const arrayBuffer = await resp.arrayBuffer()
    const zip = await JSZip.loadAsync(arrayBuffer)
    
    // 找到图片文件
    const imageFile = Object.values(zip.files).find(f => 
      !f.dir && (f.name.endsWith('.png') || f.name.endsWith('.jpg') || f.name.endsWith('.webp'))
    )

    if (!imageFile) {
      throw new Error('ZIP 中未找到图片文件')
    }

    const imageBlob = await imageFile.async('blob')
    
    return {
      blob: imageBlob,
      seed,
      prompt: finalInput,
      negativePrompt: finalNegativePrompt,
      width,
      height,
      model,
      sampler,
      steps,
      scale
    }
  }

  /**
   * 生成图片并保存到任务列表和 IndexedDB
   */
  async function generateAndSave(prompt, options = {}, configOverride = null, onStatusChange = null) {
    return enqueueImageTask(async () => {
      const taskId = 'si-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5)

      const effectiveConfig = configOverride || config.value
      const { positivePrompt, negativePrompt } = resolvePromptsForEngine(prompt, options, effectiveConfig)

      const taskRecord = {
        id: taskId,
        status: 'generating',
        prompt: positivePrompt || String(prompt ?? ''),
        negativePrompt,
        imageUrl: '',
        imageBlobKey: null,
        createdAt: Date.now(),
        updatedAt: Date.now(),
        params: {},
        errorMessage: '',
        // 分类字段: 'story' (正文图片，默认), 'character' (人物形象), 'player' (玩家形象)
        category: options.category || 'story',
        // 人物名字（仅 category 为 'character' 或 'player' 时有效）
        characterName: options.characterName || ''
      }

      // 添加到任务列表
      if (!store.storyImageTasks) {
        store.storyImageTasks = []
      }
      store.storyImageTasks.push(taskRecord)

      try {
        const result = await generateConfiguredImage(prompt, options, effectiveConfig)

        // 保存到 IndexedDB
        await imageDb.saveBlob(taskId, result.blob, 'image/png', result.blob.size)

        // 更新任务记录
        const idx = store.storyImageTasks.findIndex(t => t.id === taskId)
        if (idx !== -1) {
          store.storyImageTasks[idx].status = 'completed'
          store.storyImageTasks[idx].imageBlobKey = taskId
          store.storyImageTasks[idx].updatedAt = Date.now()
          store.storyImageTasks[idx].prompt = result.prompt || store.storyImageTasks[idx].prompt
          store.storyImageTasks[idx].negativePrompt = result.negativePrompt || store.storyImageTasks[idx].negativePrompt
          store.storyImageTasks[idx].params = {
            seed: result.seed,
            width: result.width,
            height: result.height,
            model: result.model,
            sampler: result.sampler,
            steps: result.steps,
            scale: result.scale
          }
        }

        // 保存到存档（storyImageTasks 是存档级数据）
        if (store.currentSaveId) {
          await store.saveGame()
        }

        return { ...taskRecord, ...result }
      } catch (e) {
        const idx = store.storyImageTasks.findIndex(t => t.id === taskId)
        if (idx !== -1) {
          store.storyImageTasks[idx].status = 'failed'
          store.storyImageTasks[idx].errorMessage = e.message
          store.storyImageTasks[idx].updatedAt = Date.now()
        }
        if (store.currentSaveId) {
          await store.saveGame()
        }
        throw e
      }
    }, onStatusChange)
  }

  function getImageUrlCacheKey(task) {
    if (!task || typeof task !== 'object') return null
    const blobKey = getTaskBlobKey(task)
    if (blobKey) return `blob:${blobKey}`
    return null
  }

  function releaseImageUrl(target) {
    let cacheKey = null

    if (typeof target === 'string') {
      cacheKey = imageObjectUrlCache.has(target)
        ? target
        : Array.from(imageObjectUrlCache.entries()).find(([, cachedUrl]) => cachedUrl === target)?.[0] || null
    } else if (target && typeof target === 'object') {
      cacheKey = getImageUrlCacheKey(target)
    }

    if (!cacheKey) return

    const cachedUrl = imageObjectUrlCache.get(cacheKey)
    if (cachedUrl && cachedUrl.startsWith('blob:')) {
      URL.revokeObjectURL(cachedUrl)
    }
    imageObjectUrlCache.delete(cacheKey)
  }

  /**
   * 获取图片 URL（从 IndexedDB 加载 Blob）
   */
  async function getImageUrl(task) {
    const cacheKey = getImageUrlCacheKey(task)
    if (cacheKey && imageObjectUrlCache.has(cacheKey)) {
      return imageObjectUrlCache.get(cacheKey)
    }

    const blobKey = getTaskBlobKey(task)
    if (blobKey) {
      const blobData = await imageDb.getBlob(blobKey)
      if (blobData && blobData.blob) {
        const objectUrl = URL.createObjectURL(blobData.blob)
        if (cacheKey) {
          imageObjectUrlCache.set(cacheKey, objectUrl)
        }
        if (task && typeof task === 'object' && !task.imageBlobKey) {
          task.imageBlobKey = blobKey
        }
        return objectUrl
      }
    }

    return getFallbackTaskImageUrl(task)
  }

  /**
   * 删除图片任务
   */
  async function deleteImageTask(taskId) {
    const task = store.storyImageTasks?.find(t => t.id === taskId)
    releaseImageUrl(task)
    const blobKey = getTaskBlobKey(task)
    if (blobKey) {
      await imageDb.deleteBlob(blobKey)
    }

    const idx = store.storyImageTasks?.findIndex(t => t.id === taskId)
    const removedInlineBindingCount = cleanupRuntimeInlineImageBindings(taskId)

    if (idx !== -1 && idx !== undefined) {
      store.storyImageTasks.splice(idx, 1)
    }

    if ((idx !== -1 && idx !== undefined) || removedInlineBindingCount > 0) {
      emitStoryImageTaskDeleted(taskId)
      if (store.currentSaveId) {
        await store.saveGame()
      }
    }
  }

  /**
   * 将外部图片（上传/URL/DataURL）保存到画廊
   * @param {string} dataUrl - 图片的 DataURL 或普通 URL
   * @param {Object} options - 额外选项
   * @param {string} options.category - 分类: 'story' | 'character' | 'player'
   * @param {string} options.characterName - 人物名字
   * @param {string} options.source - 来源描述: 'upload' | 'url' | 'ai_generate'
   * @param {string} options.prompt - 实际用于生成的正面提示词
   * @param {string} options.negativePrompt - 实际用于生成的负面提示词
   * @returns {Object} 任务记录
   */
  async function saveExternalImageToGallery(dataUrl, options = {}) {
    if (!dataUrl) return null

    const taskId = 'si-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5)
    const category = options.category || 'story'
    const characterName = options.characterName || ''
    const source = options.source || 'upload'
    const providedPrompt = String(options.prompt || '').trim()
    const providedNegativePrompt = String(options.negativePrompt || '').trim()

    // 将 DataURL 转换为 Blob
    let blob
    if (dataUrl.startsWith('data:')) {
      const parts = dataUrl.split(',')
      const mimeMatch = parts[0].match(/:(.*?);/)
      const mime = mimeMatch ? mimeMatch[1] : 'image/png'
      const binaryStr = atob(parts[1])
      const bytes = new Uint8Array(binaryStr.length)
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i)
      }
      blob = new Blob([bytes], { type: mime })
    } else {
      // 普通 URL，尝试 nativeFetch（APK 端绕过 CORS）
      try {
        const resp = await nativeFetch(dataUrl)
        blob = await resp.blob()
      } catch (e) {
        console.warn('[ImageGallery] 无法获取 URL 图片:', e)
        const safeUrl = String(dataUrl || '').trim()
        if (safeUrl.startsWith('blob:')) {
          console.warn('[ImageGallery] 跳过持久化临时 blob URL，避免刷新后裂图:', safeUrl)
          return null
        }
        // 如果无法 fetch，直接保存 URL 引用
        const taskRecord = {
          id: taskId,
          status: 'completed',
          prompt: `${characterName || '形象'} (${source === 'upload' ? '本地上传' : source === 'url' ? '网络链接' : 'AI生成'})`,
          negativePrompt: '',
          imageUrl: safeUrl,
          imageBlobKey: null,
          createdAt: Date.now(),
          updatedAt: Date.now(),
          params: {},
          errorMessage: '',
          category,
          characterName
        }
        if (!store.storyImageTasks) store.storyImageTasks = []
        store.storyImageTasks.push(taskRecord)
        if (store.currentSaveId) {
          await store.saveGame()
        }
        return taskRecord
      }
    }

    // 保存 Blob 到 IndexedDB
    await imageDb.saveBlob(taskId, blob, blob.type || 'image/png', blob.size)

    const sourceLabel = source === 'upload' ? '本地上传' : source === 'url' ? '网络链接' : source === 'ai_generate' ? 'AI生成' : source
    const taskRecord = {
      id: taskId,
      status: 'completed',
      prompt: `${characterName || '形象'} (${sourceLabel})`,
      negativePrompt: '',
      imageUrl: '',
      imageBlobKey: taskId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      params: {},
      errorMessage: '',
      category,
      characterName
    }

    if (!store.storyImageTasks) store.storyImageTasks = []
    store.storyImageTasks.push(taskRecord)
    if (store.currentSaveId) {
      await store.saveGame()
    }

    return taskRecord
  }

  /**
   * 下载图片到本地
   */
  async function downloadImage(task) {
    const url = await getImageUrl(task)
    if (!url) return

    const a = document.createElement('a')
    a.href = url
    a.download = `nai_${task.id}_${Date.now()}.png`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
  }

  /**
   * 导出指定分类的画廊图片为 ZIP
   * @param {string} category - 分类: 'all' | 'story' | 'character' | 'player'
   * @returns {Promise<void>}
   */
  async function exportGalleryImages(category = 'all') {
    const tasks = (store.storyImageTasks || []).filter(t => {
      if (t.status !== 'completed') return false
      if (category === 'all') return true
      return (t.category || 'story') === category
    })

    if (tasks.length === 0) {
      throw new Error('没有可导出的图片')
    }

    const zip = new JSZip()
    const imagesFolder = zip.folder('images')
    const manifest = {
      version: 1,
      category,
      exportedAt: Date.now(),
      images: []
    }

    for (const task of tasks) {
      const blobKey = getTaskBlobKey(task)
      if (!blobKey) continue

      const blobData = await imageDb.getBlob(blobKey)
      if (!blobData || !blobData.blob) continue

      const ext = (blobData.mimeType || 'image/png').includes('jpeg') ? 'jpg' : 'png'
      const fileName = `${task.id}.${ext}`

      imagesFolder.file(fileName, blobData.blob)
      manifest.images.push({
        id: task.id,
        category: task.category || 'story',
        characterName: task.characterName || '',
        prompt: task.prompt || '',
        negativePrompt: task.negativePrompt || '',
        params: task.params || {},
        createdAt: task.createdAt || 0,
        matchRules: task.matchRules || null,
        fileName
      })
    }

    if (manifest.images.length === 0) {
      throw new Error('没有可导出的图片数据')
    }

    zip.file('manifest.json', JSON.stringify(manifest, null, 2))

    const categoryLabel = category === 'all' ? 'all' : category
    const blob = await zip.generateAsync({ type: 'blob' })
    const a = document.createElement('a')
    a.href = URL.createObjectURL(blob)
    a.download = `gallery-${categoryLabel}-${Date.now()}.zip`
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(a.href)
  }

  /**
   * 从 ZIP 导入画廊图片
   * @param {File} file - ZIP 文件
   * @returns {Promise<{ imported: number, skipped: number, matched: Array<{characterName: string, taskId: string}> }>}
   */
  async function importGalleryImages(file) {
    const zip = await JSZip.loadAsync(file)

    const manifestFile = zip.file('manifest.json')
    if (!manifestFile) {
      throw new Error('ZIP 文件中未找到 manifest.json，不是有效的画廊导出文件')
    }

    const manifestText = await manifestFile.async('string')
    let manifest
    try {
      manifest = JSON.parse(manifestText)
    } catch {
      throw new Error('manifest.json 解析失败')
    }

    if (!manifest.images || !Array.isArray(manifest.images)) {
      throw new Error('manifest.json 格式不正确')
    }

    const existingIds = new Set((store.storyImageTasks || []).map(t => t.id))

    let imported = 0
    let skipped = 0
    const matched = [] // 记录成功导入的人物形象信息

    for (const imgMeta of manifest.images) {
      if (existingIds.has(imgMeta.id)) {
        skipped++
        continue
      }

      const imgFile = zip.file(`images/${imgMeta.fileName}`)
      if (!imgFile) {
        skipped++
        continue
      }

      const blob = await imgFile.async('blob')
      const taskId = imgMeta.id || ('si-import-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5))

      // 保存 Blob 到 IndexedDB
      await imageDb.saveBlob(taskId, blob, blob.type || 'image/png', blob.size)

      // 创建任务记录
      const taskRecord = {
        id: taskId,
        status: 'completed',
        prompt: imgMeta.prompt || '',
        negativePrompt: imgMeta.negativePrompt || '',
        imageUrl: '',
        imageBlobKey: taskId,
        createdAt: imgMeta.createdAt || Date.now(),
        updatedAt: Date.now(),
        params: imgMeta.params || {},
        errorMessage: '',
        category: imgMeta.category || 'story',
        characterName: imgMeta.characterName || '',
        matchRules: imgMeta.matchRules || null
      }

      if (!store.storyImageTasks) store.storyImageTasks = []
      store.storyImageTasks.push(taskRecord)
      imported++

      // 记录人物形象匹配信息
      if ((imgMeta.category === 'character' || imgMeta.category === 'player') && imgMeta.characterName) {
        matched.push({
          characterName: imgMeta.characterName,
          taskId,
          category: imgMeta.category,
          createdAt: imgMeta.createdAt || 0,
          blob
        })
      }
    }

    if (store.currentSaveId && imported > 0) {
      await store.saveGame()
    }

    return { imported, skipped, matched }
  }

  function normalizePortraitMatchRules(matchRules = {}) {
    const favorMin = matchRules.favorMin === '' || matchRules.favorMin == null
      ? null
      : Number(matchRules.favorMin)
    const favorMax = matchRules.favorMax === '' || matchRules.favorMax == null
      ? null
      : Number(matchRules.favorMax)

    return {
      name: String(matchRules.name || '').trim(),
      race: String(matchRules.race || '').trim(),
      gender: String(matchRules.gender || '').trim(),
      favorMin: Number.isFinite(favorMin) ? favorMin : null,
      favorMax: Number.isFinite(favorMax) ? favorMax : null,
      customRules: Array.isArray(matchRules.customRules)
        ? matchRules.customRules
            .map((r) => ({
              canonicalPath: String(r?.canonicalPath || '').trim(),
              field: String(r?.field || '').trim(),
              displayName: String(r?.displayName || '').trim(),
              expectedValue: String(r?.expectedValue ?? r?.value ?? '').trim()
            }))
            .filter((r) => (r.canonicalPath || r.field) && r.expectedValue)
        : []
    }
  }

  function buildCharacterPortraitDescriptionParts(matchRules = {}) {
    const descParts = []
    if (matchRules.name) descParts.push(`名:${matchRules.name}`)
    if (matchRules.race) descParts.push(`族:${matchRules.race}`)
    if (matchRules.gender) descParts.push(`性:${matchRules.gender}`)
    if (matchRules.favorMin != null || matchRules.favorMax != null) {
      descParts.push(`感:${matchRules.favorMin ?? '*'}~${matchRules.favorMax ?? '*'}`)
    }
    if (matchRules.customRules?.length > 0) {
      matchRules.customRules.forEach((r) => {
        const label = r.displayName || r.field || r.canonicalPath || ''
        const expectedValue = r.expectedValue ?? r.value
        if (label && expectedValue !== undefined && expectedValue !== '') {
          descParts.push(`${label}:${expectedValue}`)
        }
      })
    }
    return descParts
  }

  function buildCharacterPortraitTaskPrompt(matchRules = {}) {
    const descParts = buildCharacterPortraitDescriptionParts(matchRules)
    return `人物形象 (${descParts.join(', ') || '无条件'})`
  }

  async function convertImageSourceToBlob(imageSource) {
    const safeSource = String(imageSource || '').trim()
    if (!safeSource) return null

    if (safeSource.startsWith('data:')) {
      const parts = safeSource.split(',')
      const mimeMatch = parts[0].match(/:(.*?);/)
      const mime = mimeMatch ? mimeMatch[1] : 'image/png'
      const binaryStr = atob(parts[1])
      const bytes = new Uint8Array(binaryStr.length)
      for (let i = 0; i < binaryStr.length; i++) {
        bytes[i] = binaryStr.charCodeAt(i)
      }
      return new Blob([bytes], { type: mime })
    }

    try {
      const resp = safeSource.startsWith('blob:')
        ? await fetch(safeSource)
        : await nativeFetch(safeSource)
      return await resp.blob()
    } catch {
      return null
    }
  }

  /**
   * 创建带匹配规则的人物形象记录
   * @param {string} imageSource - 图片 DataURL / blob URL / http URL
   * @param {Object} matchRules - 匹配规则
   * @param {string} matchRules.name - 匹配姓名
   * @param {string} matchRules.race - 匹配种族
   * @param {string} matchRules.gender - 匹配性别
   * @param {number|null} matchRules.favorMin - 好感度最小值
   * @param {number|null} matchRules.favorMax - 好感度最大值
   * @param {Array} matchRules.customRules - 自定义变量匹配 [{field, value}]
   * @returns {Promise<Object>} 任务记录
   */
  async function createCharacterPortraitWithRules(imageSource, matchRules = {}) {
    if (!imageSource) return null

    const normalizedRules = normalizePortraitMatchRules(matchRules)
    const taskId = 'si-' + Date.now() + '-' + Math.random().toString(36).substr(2, 5)
    const characterName = normalizedRules.name || '匹配形象'
    const blob = await convertImageSourceToBlob(imageSource)
    if (!blob) return null

    await imageDb.saveBlob(taskId, blob, blob.type || 'image/png', blob.size)

    const taskRecord = {
      id: taskId,
      status: 'completed',
      prompt: buildCharacterPortraitTaskPrompt(normalizedRules),
      negativePrompt: '',
      imageUrl: '',
      imageBlobKey: taskId,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      params: {},
      errorMessage: '',
      category: 'character',
      characterName,
      matchRules: normalizedRules
    }

    if (!store.storyImageTasks) store.storyImageTasks = []
    store.storyImageTasks.push(taskRecord)

    if (store.currentSaveId) {
      await store.saveGame()
    }

    return taskRecord
  }

  /**
   * 更新已有人物形象记录及其匹配规则
   * @param {string} taskId - 任务 ID
   * @param {{ imageSource?: string, matchRules?: Object }} payload - 更新内容
   * @returns {Promise<Object|null>} 更新后的任务记录
   */
  async function updateCharacterPortraitWithRules(taskId, payload = {}) {
    const safeTaskId = String(taskId || '').trim()
    if (!safeTaskId) return null

    const tasks = Array.isArray(store.storyImageTasks) ? store.storyImageTasks : []
    const taskIndex = tasks.findIndex(task => String(task?.id || '') === safeTaskId)
    if (taskIndex < 0) return null

    const existingTask = tasks[taskIndex]
    const normalizedRules = normalizePortraitMatchRules(payload.matchRules || {})
    const blobKey = getTaskBlobKey(existingTask) || safeTaskId
    const imageSource = String(payload.imageSource || '').trim()

    if (imageSource) {
      const blob = await convertImageSourceToBlob(imageSource)
      if (!blob) return null

      await imageDb.saveBlob(blobKey, blob, blob.type || 'image/png', blob.size)

      const cachedUrl = imageObjectUrlCache.get(blobKey)
      if (cachedUrl) {
        try { URL.revokeObjectURL(cachedUrl) } catch {}
        imageObjectUrlCache.delete(blobKey)
      }
    }

    const updatedTask = {
      ...existingTask,
      imageBlobKey: blobKey,
      updatedAt: Date.now(),
      prompt: buildCharacterPortraitTaskPrompt(normalizedRules),
      category: existingTask.category || 'character',
      characterName: normalizedRules.name || '匹配形象',
      matchRules: normalizedRules
    }

    tasks.splice(taskIndex, 1, updatedTask)

    if (store.currentSaveId) {
      await store.saveGame()
    }

    return updatedTask
  }

  function readCharacterValueByCanonicalPath(character, canonicalPath = '') {
    if (!character || typeof character !== 'object') return undefined

    const segments = String(canonicalPath || '').split('/').filter(Boolean)
    if (segments.length === 0) return undefined

    if (segments[0] === 'player') {
      segments.shift()
    } else if (segments[0] === 'npcs' && segments[1] === '[NPC_ID]') {
      segments.splice(0, 2)
    }

    let current = character
    for (const segment of segments) {
      if (current == null || typeof current !== 'object') return undefined
      current = current[segment]
    }

    return current
  }

  /**
   * 根据匹配规则为角色查找最佳形象
   * @param {Object} character - 角色对象 (含 姓名/性别/种族/属性 等)
   * @returns {Object|null} 最佳匹配的 task 记录，无匹配返回 null
   */
  function resolveCharacterPortraitFromGallery(character) {
    if (!character || typeof character !== 'object') return null

    const expectedCategory = character.isPlayer ? 'player' : 'character'
    const tasks = (store.storyImageTasks || []).filter((t) =>
      t.status === 'completed' &&
      t.category === expectedCategory
    )

    if (tasks.length === 0) return null

    const charName = String(character.姓名 ?? character.name ?? '').trim()
    const charRace = String(character.种族 ?? character.race ?? '').trim()
    const charGender = String(character.性别 ?? character.gender ?? '').trim()
    const charFavor = Number(character.属性?.好感度 ?? character.attributes?.favor ?? character.favor ?? NaN)

    let bestMatch = null
    let bestScore = -1

    for (const task of tasks) {
      const rules = task.matchRules

      // 兼容旧数据：无规则但人物名相同，作为最低优先级回落
      if (!rules || typeof rules !== 'object') {
        const taskName = String(task.characterName || '').trim()
        if (taskName && charName && taskName === charName) {
          const score = 6
          if (
            score > bestScore ||
            (score === bestScore && (!bestMatch || (task.createdAt || 0) > (bestMatch.createdAt || 0)))
          ) {
            bestMatch = task
            bestScore = score
          }
        }
        continue
      }

      const hasNameRule = !!String(rules.name || '').trim()
      const hasRaceRule = !!String(rules.race || '').trim()
      const hasGenderRule = !!String(rules.gender || '').trim()

      // 名字/种族/性别 至少要有一个
      if (!hasNameRule && !hasRaceRule && !hasGenderRule) continue

      let score = 0
      let matched = true

      if (hasNameRule) {
        if (charName && charName === String(rules.name).trim()) {
          score += 12
        } else {
          matched = false
        }
      }

      if (hasRaceRule) {
        if (charRace && charRace === String(rules.race).trim()) {
          score += 6
        } else {
          matched = false
        }
      }

      if (hasGenderRule) {
        if (charGender && charGender === String(rules.gender).trim()) {
          score += 4
        } else {
          matched = false
        }
      }

      if (!matched) continue

      if (rules.favorMin != null || rules.favorMax != null) {
        if (!Number.isFinite(charFavor)) {
          matched = false
        } else {
          if (rules.favorMin != null && charFavor < Number(rules.favorMin)) matched = false
          if (rules.favorMax != null && charFavor > Number(rules.favorMax)) matched = false
        }
        if (!matched) continue
        score += 2
      }

      if (Array.isArray(rules.customRules) && rules.customRules.length > 0) {
        for (const rule of rules.customRules) {
          const canonicalPath = String(rule?.canonicalPath || '').trim()
          const legacyField = String(rule?.field || '').trim()
          const expectedValue = String(rule?.expectedValue ?? rule?.value ?? '').trim()

          if ((!canonicalPath && !legacyField) || !expectedValue) continue

          const rawValue = canonicalPath
            ? readCharacterValueByCanonicalPath(character, canonicalPath)
            : (character[legacyField] ?? character.属性?.[legacyField] ?? character.attributes?.[legacyField])

          const actualValue = String(rawValue ?? '').trim()
          if (!actualValue || actualValue !== expectedValue) {
            matched = false
            break
          }

          score += 1
        }

        if (!matched) continue
      }

      if (
        score > bestScore ||
        (score === bestScore && (!bestMatch || (task.createdAt || 0) > (bestMatch.createdAt || 0)))
      ) {
        bestMatch = task
        bestScore = score
      }
    }

    return bestMatch
  }

  return {
  config,
  imageTasks,
  generateImage,
  generateComfyUIImage,
  generateOpenAICompatibleImage,
  generateConfiguredImage,
  getGenerationConfigError,
  fetchComfyUIData,
  comfyUIData,
  generateAndSave,
  getImageUrl,
  releaseImageUrl,
  deleteImageTask,
  downloadImage,
  saveExternalImageToGallery,
  enqueueImageTask,
  globalImageTaskQueue,
  isGlobalQueueRunning,
  exportGalleryImages,
  importGalleryImages,
  createCharacterPortraitWithRules,
  updateCharacterPortraitWithRules,
  resolveCharacterPortraitFromGallery
}
}
