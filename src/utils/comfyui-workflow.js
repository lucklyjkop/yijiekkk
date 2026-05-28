function isPlainObject(value) {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value)
}

function cloneSerializable(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('克隆 ComfyUI 工作流数据失败，将回退到原值:', error)
    return fallback ?? value
  }
}

function safeTrim(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function parseJsonString(text, label = 'JSON') {
  const normalized = safeTrim(text)
  if (!normalized) {
    throw new Error(`${label} 内容为空`)
  }
  try {
    return JSON.parse(normalized)
  } catch (error) {
    throw new Error(`${label} 解析失败: ${error.message}`)
  }
}

function normalizeNodeId(value) {
  return safeTrim(value)
}

function normalizeNumber(value, fallback = null) {
  const numeric = Number(value)
  return Number.isFinite(numeric) ? numeric : fallback
}

function isConnectionValue(value) {
  return Array.isArray(value) && value.length >= 2 && normalizeNodeId(value[0])
}

function isApiPromptNode(value) {
  return isPlainObject(value)
    && typeof value.class_type === 'string'
    && isPlainObject(value.inputs)
}

function getWorkflowNodeClassType(node) {
  return safeTrim(
    node?.type
      || node?.class_type
      || node?.properties?.['Node name for S&R']
      || node?.properties?.['Node name']
      || ''
  )
}

function getWorkflowNodeSchema(objectInfo = {}, classType = '') {
  const info = isPlainObject(objectInfo) ? objectInfo : {}
  const schema = info[classType]?.input
  return isPlainObject(schema) ? schema : {}
}

function getSchemaEntry(schema = {}, key = '') {
  if (!isPlainObject(schema)) return null
  if (isPlainObject(schema.required) && key in schema.required) return schema.required[key]
  if (isPlainObject(schema.optional) && key in schema.optional) return schema.optional[key]
  if (isPlainObject(schema.hidden) && key in schema.hidden) return schema.hidden[key]
  return null
}

function getOrderedSchemaInputKeys(schema = {}) {
  const keys = []
  if (isPlainObject(schema.required)) {
    keys.push(...Object.keys(schema.required))
  }
  if (isPlainObject(schema.optional)) {
    keys.push(...Object.keys(schema.optional))
  }
  return keys
}

function isLikelyWidgetOnlyValue(value) {
  return typeof value === 'string'
    && /^(fixed|increment|decrement|randomize|keep|enable|disable)$/i.test(value.trim())
}

function isWidgetValueCompatible(value, schemaEntry, inputName = '') {
  if (value === undefined) return false
  if (schemaEntry == null) return true

  const mainType = Array.isArray(schemaEntry) ? schemaEntry[0] : schemaEntry

  if (Array.isArray(mainType)) {
    if (mainType.length === 0) return true
    if (mainType.includes(value)) return true
    const sample = mainType.find(item => item !== undefined && item !== null)
    if (sample === undefined) return true
    return typeof value === typeof sample
  }

  const normalizedType = safeTrim(mainType).toUpperCase()

  if (!normalizedType) return true

  if (['MODEL', 'CLIP', 'CONDITIONING', 'LATENT', 'VAE', 'IMAGE', 'MASK', 'SAMPLER', 'SIGMAS', 'GUIDER', 'NOISE'].includes(normalizedType)) {
    return false
  }

  if (normalizedType === 'INT') {
    return typeof value === 'number' && Number.isFinite(value)
  }

  if (normalizedType === 'FLOAT' || normalizedType === 'NUMBER') {
    return typeof value === 'number' && Number.isFinite(value)
  }

  if (normalizedType === 'BOOLEAN') {
    return typeof value === 'boolean'
  }

  if (normalizedType === 'STRING' || normalizedType === 'TEXT') {
    return typeof value === 'string'
  }

  if (inputName === 'seed' && isLikelyWidgetOnlyValue(value)) {
    return false
  }

  return true
}

function buildWorkflowLinkMap(links = []) {
  const map = new Map()

  if (!Array.isArray(links)) return map

  links.forEach((entry) => {
    if (Array.isArray(entry) && entry.length >= 5) {
      const linkId = normalizeNumber(entry[0], null)
      if (linkId == null) return
      map.set(linkId, {
        id: linkId,
        originId: normalizeNodeId(entry[1]),
        originSlot: normalizeNumber(entry[2], 0) ?? 0,
        targetId: normalizeNodeId(entry[3]),
        targetSlot: normalizeNumber(entry[4], 0) ?? 0,
        type: entry[5]
      })
      return
    }

    if (isPlainObject(entry)) {
      const linkId = normalizeNumber(entry.id, null)
      if (linkId == null) return
      map.set(linkId, {
        id: linkId,
        originId: normalizeNodeId(entry.origin_id ?? entry.originId ?? entry.from_node),
        originSlot: normalizeNumber(entry.origin_slot ?? entry.originSlot ?? entry.from_slot, 0) ?? 0,
        targetId: normalizeNodeId(entry.target_id ?? entry.targetId ?? entry.to_node),
        targetSlot: normalizeNumber(entry.target_slot ?? entry.targetSlot ?? entry.to_slot, 0) ?? 0,
        type: entry.type
      })
    }
  })

  return map
}

function mapWidgetValuesToInputs(node, classType, objectInfo, linkedInputNames = new Set()) {
  const schema = getWorkflowNodeSchema(objectInfo, classType)
  const orderedKeys = getOrderedSchemaInputKeys(schema)
    .filter(key => !linkedInputNames.has(key))

  if (!orderedKeys.length) {
    return {}
  }

  const widgetsValues = node?.widgets_values

  if (isPlainObject(widgetsValues)) {
    const mapped = {}
    Object.entries(widgetsValues).forEach(([key, value]) => {
      if (!linkedInputNames.has(key)) {
        mapped[key] = cloneSerializable(value, value)
      }
    })
    return mapped
  }

  if (!Array.isArray(widgetsValues) || widgetsValues.length === 0) {
    return {}
  }

  const mapped = {}
  let valueIndex = 0

  orderedKeys.forEach((key) => {
    const schemaEntry = getSchemaEntry(schema, key)

    while (valueIndex < widgetsValues.length) {
      const currentValue = widgetsValues[valueIndex]
      if (isWidgetValueCompatible(currentValue, schemaEntry, key)) {
        mapped[key] = cloneSerializable(currentValue, currentValue)
        valueIndex += 1
        return
      }
      valueIndex += 1
    }
  })

  return mapped
}

function replaceTemplateTokens(text, context = {}) {
  return String(text).replace(/\{\{\s*([a-zA-Z0-9_]+)\s*\}\}/g, (match, key) => {
    if (!(key in context)) return match
    const value = context[key]
    if (value === undefined || value === null) return ''
    return String(value)
  })
}

function replaceTemplateDeep(value, context = {}) {
  if (typeof value === 'string') {
    return replaceTemplateTokens(value, context)
  }

  if (Array.isArray(value)) {
    return value.map(item => replaceTemplateDeep(item, context))
  }

  if (isPlainObject(value)) {
    return Object.fromEntries(
      Object.entries(value).map(([key, item]) => [key, replaceTemplateDeep(item, context)])
    )
  }

  return value
}

function walkPromptGraph(apiPrompt, startNodeId, visitor, visited = new Set(), depth = 0) {
  const normalizedId = normalizeNodeId(startNodeId)
  if (!normalizedId || visited.has(normalizedId) || depth > 24) return

  const node = apiPrompt?.[normalizedId]
  if (!isPlainObject(node)) return

  visited.add(normalizedId)
  visitor(node, normalizedId, depth)

  const nodeInputs = isPlainObject(node.inputs) ? node.inputs : {}
  Object.values(nodeInputs).forEach((inputValue) => {
    if (!isConnectionValue(inputValue)) return
    walkPromptGraph(apiPrompt, inputValue[0], visitor, visited, depth + 1)
  })
}

const PROMPT_INPUT_SKIP_KEY_RE = /(?:filename|prefix|suffix|path|folder|directory|ext|extension|mode|type|format|device|ckpt|checkpoint|vae|lora|sampler|scheduler|seed|steps|cfg|denoise|width|height|batch|image|model|clip|latent|conditioning|strength|weight|ratio|resolution|quality|style|preset)$/i
const GENERIC_PROMPT_INPUT_KEY_RE = /(?:^|_)(?:text|prompt|main_prompt|input_prompt|prompt_text|prompt_input|tags|tag|tag_label|caption)(?:$|_)/i
const POSITIVE_PROMPT_INPUT_KEY_RE = /(?:^|_)(?:positive|pos|positive_prompt|positive_tags|positive_text)(?:$|_)/i
const NEGATIVE_PROMPT_INPUT_KEY_RE = /(?:^|_)(?:negative|neg|uc|uncond|forbidden|exclude|bad_tags|negative_prompt|negative_tags|negative_text)(?:$|_)/i
const PROMPT_PLACEHOLDER_RE = /\{\{\s*(?:prompt|positivePrompt|negativePrompt|negative)\s*\}\}/i

function collectEditablePromptInputs(nodeInputs = {}) {
  return Object.entries(nodeInputs).filter(([key, value]) => {
    if (typeof value !== 'string') return false
    if (PROMPT_PLACEHOLDER_RE.test(value)) return true
    return !PROMPT_INPUT_SKIP_KEY_RE.test(String(key || ''))
  })
}

function isLikelyPromptCarrierNode(node) {
  const classType = safeTrim(node?.class_type)
  return /textencode|prompt|conditioning/i.test(classType)
}

function collectExplicitPromptTargets(nodeInputs, mode = 'positive', options = {}) {
  const editableInputs = collectEditablePromptInputs(nodeInputs)
  if (!editableInputs.length) return []

  const allowGeneric = options.allowGeneric !== false
  const matcher = mode === 'negative'
    ? NEGATIVE_PROMPT_INPUT_KEY_RE
    : POSITIVE_PROMPT_INPUT_KEY_RE

  return editableInputs.filter(([key, value]) => {
    const inputKey = String(key || '')
    if (PROMPT_PLACEHOLDER_RE.test(value)) return true
    if (matcher.test(inputKey)) return true
    if (allowGeneric && !NEGATIVE_PROMPT_INPUT_KEY_RE.test(inputKey) && GENERIC_PROMPT_INPUT_KEY_RE.test(inputKey)) {
      return true
    }
    return false
  })
}

function updateBranchPromptInputs(node, promptText, mode = 'positive') {
  const nodeInputs = isPlainObject(node?.inputs) ? node.inputs : null
  if (!nodeInputs) return false

  let targets = collectExplicitPromptTargets(nodeInputs, mode, { allowGeneric: true })

  if (!targets.length && isLikelyPromptCarrierNode(node)) {
    targets = collectEditablePromptInputs(nodeInputs)
  }

  if (!targets.length) return false

  targets.forEach(([key]) => {
    nodeInputs[key] = promptText
  })
  return true
}

function updateTextInputsInBranch(apiPrompt, startNodeId, textValue, mode = 'positive') {
  const safeText = safeTrim(textValue)
  if (!safeText) return

  walkPromptGraph(apiPrompt, startNodeId, (node) => {
    if (!isPlainObject(node.inputs)) return
    updateBranchPromptInputs(node, safeText, mode)
  })
}

function applyDirectPromptInputs(apiPrompt, runtime = {}) {
  const positivePrompt = safeTrim(runtime.positivePrompt)
  const negativePrompt = safeTrim(runtime.negativePrompt)

  Object.values(apiPrompt).forEach((node) => {
    if (!isApiPromptNode(node) || !isPlainObject(node.inputs)) return

    if (positivePrompt) {
      const positiveTargets = collectExplicitPromptTargets(node.inputs, 'positive', { allowGeneric: false })
      positiveTargets.forEach(([key]) => {
        node.inputs[key] = positivePrompt
      })
    }

    if (negativePrompt) {
      const negativeTargets = collectExplicitPromptTargets(node.inputs, 'negative', { allowGeneric: false })
      negativeTargets.forEach(([key]) => {
        node.inputs[key] = negativePrompt
      })
    }
  })
}

function applyConnectedPromptInputs(apiPrompt, runtime = {}) {
  const positivePrompt = safeTrim(runtime.positivePrompt)
  const negativePrompt = safeTrim(runtime.negativePrompt)

  Object.values(apiPrompt).forEach((node) => {
    if (!isApiPromptNode(node) || !isPlainObject(node.inputs)) return

    Object.entries(node.inputs).forEach(([key, value]) => {
      if (!isConnectionValue(value)) return
      const inputKey = String(key || '')

      if (positivePrompt && POSITIVE_PROMPT_INPUT_KEY_RE.test(inputKey) && !NEGATIVE_PROMPT_INPUT_KEY_RE.test(inputKey)) {
        updateTextInputsInBranch(apiPrompt, value[0], positivePrompt, 'positive')
      }

      if (negativePrompt && NEGATIVE_PROMPT_INPUT_KEY_RE.test(inputKey)) {
        updateTextInputsInBranch(apiPrompt, value[0], negativePrompt, 'negative')
      }
    })
  })
}

function collectReachableBranchNodeIds(apiPrompt, mode = 'positive') {
  const branchNodeIds = new Set()
  const matcher = mode === 'negative'
    ? NEGATIVE_PROMPT_INPUT_KEY_RE
    : POSITIVE_PROMPT_INPUT_KEY_RE

  Object.values(apiPrompt).forEach((node) => {
    if (!isApiPromptNode(node) || !isPlainObject(node.inputs)) return

    Object.entries(node.inputs).forEach(([key, value]) => {
      if (!isConnectionValue(value)) return
      const inputKey = String(key || '')
      if (!matcher.test(inputKey)) return
      if (mode === 'positive' && NEGATIVE_PROMPT_INPUT_KEY_RE.test(inputKey)) return

      walkPromptGraph(apiPrompt, value[0], (_, nodeId) => {
        branchNodeIds.add(nodeId)
      })
    })
  })

  return branchNodeIds
}

function applyReachablePromptFallbacks(apiPrompt, runtime = {}) {
  const positivePrompt = safeTrim(runtime.positivePrompt)
  const negativePrompt = safeTrim(runtime.negativePrompt)

  if (positivePrompt) {
    collectReachableBranchNodeIds(apiPrompt, 'positive').forEach((nodeId) => {
      const node = apiPrompt?.[nodeId]
      if (!isApiPromptNode(node) || !isLikelyPromptCarrierNode(node)) return
      if (typeof node.inputs?.text === 'string') {
        node.inputs.text = positivePrompt
        return
      }
      updateBranchPromptInputs(node, positivePrompt, 'positive')
    })
  }

  if (negativePrompt) {
    collectReachableBranchNodeIds(apiPrompt, 'negative').forEach((nodeId) => {
      const node = apiPrompt?.[nodeId]
      if (!isApiPromptNode(node) || !isLikelyPromptCarrierNode(node)) return
      if (typeof node.inputs?.text === 'string') {
        node.inputs.text = negativePrompt
        return
      }
      updateBranchPromptInputs(node, negativePrompt, 'negative')
    })
  }
}

function updateSizeInputsInBranch(apiPrompt, startNodeId, width, height) {
  if (!Number.isFinite(Number(width)) || !Number.isFinite(Number(height))) return

  walkPromptGraph(apiPrompt, startNodeId, (node) => {
    if (!isPlainObject(node.inputs)) return
    if (typeof node.inputs.width === 'number' || typeof node.inputs.width === 'string') {
      node.inputs.width = Number(width)
    }
    if (typeof node.inputs.height === 'number' || typeof node.inputs.height === 'string') {
      node.inputs.height = Number(height)
    }
  })
}

function updateSamplerRuntimeInputs(node, runtime = {}) {
  if (!isPlainObject(node.inputs)) return

  if ('seed' in node.inputs && Number.isFinite(Number(runtime.seed))) {
    node.inputs.seed = Number(runtime.seed)
  }
  if ('steps' in node.inputs && Number.isFinite(Number(runtime.steps))) {
    node.inputs.steps = Number(runtime.steps)
  }
  if ('cfg' in node.inputs && Number.isFinite(Number(runtime.cfg))) {
    node.inputs.cfg = Number(runtime.cfg)
  }
  if ('sampler_name' in node.inputs && safeTrim(runtime.sampler_name)) {
    node.inputs.sampler_name = safeTrim(runtime.sampler_name)
  }
  if ('scheduler' in node.inputs && safeTrim(runtime.scheduler)) {
    node.inputs.scheduler = safeTrim(runtime.scheduler)
  }
  if ('denoise' in node.inputs && Number.isFinite(Number(runtime.denoise))) {
    node.inputs.denoise = Number(runtime.denoise)
  }
}

function countNodeClasses(apiPrompt = {}) {
  const counter = new Map()
  Object.values(apiPrompt).forEach((node) => {
    if (!isApiPromptNode(node)) return
    const classType = safeTrim(node.class_type, '未知节点')
    counter.set(classType, (counter.get(classType) || 0) + 1)
  })
  return Array.from(counter.entries()).sort((a, b) => b[1] - a[1])
}

function sanitizeFileBaseName(fileName = '', fallback = 'comfyui_workflow') {
  const base = safeTrim(fileName, fallback).replace(/\.[^.]+$/, '')
  return base.replace(/[\\/:*?"<>|]/g, '_') || fallback
}

function getSchemaValueOptions(schemaEntry = null) {
  if (!Array.isArray(schemaEntry) || schemaEntry.length === 0) return null
  const mainType = schemaEntry[0]
  if (!Array.isArray(mainType) || mainType.length === 0) return null
  return mainType.every(item => typeof item === 'string') ? mainType : null
}

function getWorkflowAssetLabel(inputName = '') {
  const key = safeTrim(inputName)
  if (key === 'ckpt_name') return 'Checkpoint 模型'
  if (key === 'vae_name') return 'VAE'
  if (key === 'control_net_name') return 'ControlNet'
  if (key === 'lora_name') return 'Lora'
  if (key === 'sampler_name') return '采样器'
  if (key === 'scheduler') return '调度器'
  if (key === 'model_name') return '模型资源'
  return key || '资源'
}

function resolveWorkflowEnumFallback(inputName = '', options = [], runtime = {}) {
  const safeOptions = Array.isArray(options) ? options : []
  if (!safeOptions.length) return ''

  let candidate = ''

  if (inputName === 'ckpt_name') {
    candidate = safeTrim(runtime.model)
  } else if (inputName === 'vae_name') {
    candidate = runtime.vae === 'baked' ? '' : safeTrim(runtime.vae)
  } else if (inputName === 'sampler_name') {
    candidate = safeTrim(runtime.sampler_name)
  } else if (inputName === 'scheduler') {
    candidate = safeTrim(runtime.scheduler)
  }

  if (candidate && safeOptions.includes(candidate)) {
    return candidate
  }

  if (!candidate && safeOptions.length === 1 && ['ckpt_name', 'vae_name', 'sampler_name', 'scheduler'].includes(inputName)) {
    return safeOptions[0]
  }

  return ''
}

export function validateAndRepairComfyApiPromptResources(apiPrompt, objectInfo = {}, runtime = {}) {
  const nextPrompt = cloneSerializable(apiPrompt, apiPrompt)

  if (!isApiPromptWorkflow(nextPrompt)) {
    throw new Error('API Prompt 格式无效，无法校验工作流资源')
  }

  if (!isPlainObject(objectInfo) || Object.keys(objectInfo).length === 0) {
    return {
      prompt: nextPrompt,
      repaired: [],
      unresolved: []
    }
  }

  const repaired = []
  const unresolved = []

  Object.entries(nextPrompt).forEach(([nodeId, node]) => {
    if (!isApiPromptNode(node) || !isPlainObject(node.inputs)) return

    const classType = safeTrim(node.class_type, '未知节点')
    const schema = getWorkflowNodeSchema(objectInfo, classType)

    Object.entries(node.inputs).forEach(([inputName, inputValue]) => {
      if (typeof inputValue !== 'string') return

      const schemaEntry = getSchemaEntry(schema, inputName)
      const options = getSchemaValueOptions(schemaEntry)
      if (!Array.isArray(options)) return
      if (options.includes(inputValue)) return

      const fallbackValue = resolveWorkflowEnumFallback(inputName, options, runtime)
      if (fallbackValue) {
        node.inputs[inputName] = fallbackValue
        repaired.push({
          nodeId,
          classType,
          inputName,
          from: inputValue,
          to: fallbackValue
        })
        return
      }

      unresolved.push({
        nodeId,
        classType,
        inputName,
        assetLabel: getWorkflowAssetLabel(inputName),
        currentValue: inputValue,
        options
      })
    })
  })

  return {
    prompt: nextPrompt,
    repaired,
    unresolved
  }
}

export function formatComfyWorkflowResourceValidationError(unresolved = []) {
  if (!Array.isArray(unresolved) || unresolved.length === 0) {
    return ''
  }

  const lines = unresolved.map((item) => {
    const optionsText = Array.isArray(item.options)
      ? (item.options.length
        ? `当前可用：${item.options.slice(0, 6).join('、')}${item.options.length > 6 ? ' 等' : ''}`
        : '当前节点没有任何可用项')
      : '当前实例未返回可用列表'

    return `- 节点 ${item.nodeId}（${item.classType}）的 ${item.assetLabel} 当前值“${item.currentValue}”不可用；${optionsText}`
  })

  return `当前导入工作流引用了本机 ComfyUI 中不存在或不可用的资源：\n${lines.join('\n')}\n请在 ComfyUI 中安装对应资源，或在工作流编辑器里切换为当前实例可用的模型、VAE、ControlNet、放大模型后再应用。`
}

export function parseComfyWorkflowJson(text, label = 'ComfyUI 工作流 JSON') {
  return parseJsonString(text, label)
}

export function isApiPromptWorkflow(value) {
  if (!isPlainObject(value)) return false
  const nodeIds = Object.keys(value)
  if (!nodeIds.length) return false
  return nodeIds.every(nodeId => isApiPromptNode(value[nodeId]))
}

export function isStandardWorkflow(value) {
  return isPlainObject(value) && Array.isArray(value.nodes)
}

export function detectComfyWorkflowPayload(rawValue) {
  const value = typeof rawValue === 'string' ? parseJsonString(rawValue, 'ComfyUI 工作流 JSON') : rawValue

  if (!isPlainObject(value)) {
    throw new Error('导入内容不是有效的 ComfyUI 工作流对象')
  }

  const promptCandidate = value.prompt
  const workflowCandidate = value.workflow

  const apiPrompt = isApiPromptWorkflow(promptCandidate)
    ? cloneSerializable(promptCandidate, promptCandidate)
    : (isApiPromptWorkflow(value) ? cloneSerializable(value, value) : null)

  const uiWorkflow = isStandardWorkflow(workflowCandidate)
    ? cloneSerializable(workflowCandidate, workflowCandidate)
    : (isStandardWorkflow(value) ? cloneSerializable(value, value) : null)

  if (!apiPrompt && !uiWorkflow) {
    throw new Error('未识别到可用的 ComfyUI API Prompt 或标准工作流 JSON')
  }

  return {
    format: uiWorkflow ? 'standard_workflow' : 'api_prompt',
    apiPrompt,
    workflow: uiWorkflow
  }
}

export function convertStandardWorkflowToApiPrompt(workflow, objectInfo = {}) {
  if (!isStandardWorkflow(workflow)) {
    throw new Error('标准工作流格式无效')
  }

  const nodes = Array.isArray(workflow.nodes) ? workflow.nodes : []
  if (!nodes.length) {
    throw new Error('标准工作流中没有可转换的节点')
  }

  const linkMap = buildWorkflowLinkMap(workflow.links || [])
  const prompt = {}

  nodes.forEach((node) => {
    const nodeId = normalizeNodeId(node?.id)
    const classType = getWorkflowNodeClassType(node)

    if (!nodeId || !classType) {
      return
    }

    const inputs = {}
    const linkedInputNames = new Set()

    if (Array.isArray(node.inputs)) {
      node.inputs.forEach((input) => {
        const inputName = safeTrim(input?.name)
        const linkId = normalizeNumber(input?.link, null)
        if (!inputName || linkId == null) return
        const linkInfo = linkMap.get(linkId)
        if (!linkInfo || !linkInfo.originId) return
        inputs[inputName] = [linkInfo.originId, linkInfo.originSlot ?? 0]
        linkedInputNames.add(inputName)
      })
    }

    const widgetMappedInputs = mapWidgetValuesToInputs(node, classType, objectInfo, linkedInputNames)
    Object.entries(widgetMappedInputs).forEach(([key, value]) => {
      if (!(key in inputs)) {
        inputs[key] = value
      }
    })

    prompt[nodeId] = {
      class_type: classType,
      inputs
    }
  })

  if (!isApiPromptWorkflow(prompt)) {
    throw new Error('标准工作流转换失败，未生成有效的 API Prompt')
  }

  return prompt
}

export function applyRuntimeValuesToApiPrompt(apiPrompt, runtime = {}) {
  if (!isApiPromptWorkflow(apiPrompt)) {
    throw new Error('API Prompt 格式无效，无法执行运行时注入')
  }

  const templateContext = {
    prompt: runtime.positivePrompt ?? '',
    positivePrompt: runtime.positivePrompt ?? '',
    negativePrompt: runtime.negativePrompt ?? '',
    width: runtime.width ?? '',
    height: runtime.height ?? '',
    seed: runtime.seed ?? '',
    steps: runtime.steps ?? '',
    cfg: runtime.cfg ?? '',
    scale: runtime.cfg ?? '',
    sampler: runtime.sampler_name ?? '',
    sampler_name: runtime.sampler_name ?? '',
    scheduler: runtime.scheduler ?? '',
    model: runtime.model ?? '',
    vae: runtime.vae ?? ''
  }

  const nextPrompt = replaceTemplateDeep(cloneSerializable(apiPrompt, apiPrompt), templateContext)

  Object.values(nextPrompt).forEach((node) => {
    if (!isApiPromptNode(node)) return
    updateSamplerRuntimeInputs(node, runtime)

    if (isPlainObject(node.inputs)) {
      if (typeof node.inputs.width === 'string' && /^\d+$/.test(node.inputs.width)) {
        node.inputs.width = Number(node.inputs.width)
      }
      if (typeof node.inputs.height === 'string' && /^\d+$/.test(node.inputs.height)) {
        node.inputs.height = Number(node.inputs.height)
      }
      if (typeof node.inputs.seed === 'string' && /^\d+$/.test(node.inputs.seed)) {
        node.inputs.seed = Number(node.inputs.seed)
      }
      if (typeof node.inputs.steps === 'string' && /^\d+$/.test(node.inputs.steps)) {
        node.inputs.steps = Number(node.inputs.steps)
      }
      if (typeof node.inputs.cfg === 'string' && Number.isFinite(Number(node.inputs.cfg))) {
        node.inputs.cfg = Number(node.inputs.cfg)
      }
    }
  })

  applyConnectedPromptInputs(nextPrompt, runtime)
  applyDirectPromptInputs(nextPrompt, runtime)
  applyReachablePromptFallbacks(nextPrompt, runtime)

  Object.values(nextPrompt).forEach((node) => {
    if (!isApiPromptNode(node)) return
    const inputs = isPlainObject(node.inputs) ? node.inputs : {}

    if (isConnectionValue(inputs.latent_image) && Number.isFinite(Number(runtime.width)) && Number.isFinite(Number(runtime.height))) {
      updateSizeInputsInBranch(nextPrompt, inputs.latent_image[0], runtime.width, runtime.height)
    }
  })

  return nextPrompt
}

export function summarizeComfyWorkflow(workflowLike) {
  let detected = null

  try {
    detected = detectComfyWorkflowPayload(workflowLike)
  } catch {
    if (isApiPromptWorkflow(workflowLike)) {
      detected = {
        format: 'api_prompt',
        apiPrompt: workflowLike,
        workflow: null
      }
    } else if (isStandardWorkflow(workflowLike)) {
      detected = {
        format: 'standard_workflow',
        apiPrompt: null,
        workflow: workflowLike
      }
    } else {
      return {
        format: 'unknown',
        formatLabel: '未知格式',
        nodeCount: 0,
        samplerCount: 0,
        topClassTypes: [],
        summaryItems: []
      }
    }
  }

  const nodeCount = detected.workflow?.nodes?.length ?? Object.keys(detected.apiPrompt || {}).length
  const classCounter = countNodeClasses(detected.apiPrompt || {})
  const samplerCount = classCounter
    .filter(([classType]) => /sampler/i.test(classType))
    .reduce((sum, [, count]) => sum + count, 0)

  const formatLabel = detected.format === 'standard_workflow'
    ? '标准工作流 JSON'
    : 'API Prompt JSON'

  const topClassTypes = classCounter.slice(0, 6)
  const summaryItems = [
    { label: '格式', value: formatLabel },
    { label: '节点数', value: String(nodeCount) },
    { label: '采样节点', value: String(samplerCount) }
  ]

  if (topClassTypes.length) {
    summaryItems.push({
      label: '主要节点',
      value: topClassTypes.map(([classType, count]) => `${classType} ×${count}`).join('，')
    })
  }

  return {
    format: detected.format,
    formatLabel,
    nodeCount,
    samplerCount,
    topClassTypes,
    summaryItems
  }
}

export function createImportedComfyWorkflowRecord(rawValue, options = {}) {
  const { objectInfo = {}, fileName = '', source = 'json' } = options
  const detected = detectComfyWorkflowPayload(rawValue)

  let apiPrompt = detected.apiPrompt ? cloneSerializable(detected.apiPrompt, detected.apiPrompt) : null
  const uiWorkflow = detected.workflow ? cloneSerializable(detected.workflow, detected.workflow) : null

  if (!apiPrompt && uiWorkflow) {
    if (!isPlainObject(objectInfo) || Object.keys(objectInfo).length === 0) {
      throw new Error('导入标准工作流前，请先连接 ComfyUI 读取节点定义')
    }
    apiPrompt = convertStandardWorkflowToApiPrompt(uiWorkflow, objectInfo)
  }

  if (!apiPrompt || !isApiPromptWorkflow(apiPrompt)) {
    throw new Error('未生成可执行的 ComfyUI API Prompt')
  }

  const primaryFormat = uiWorkflow ? 'standard_workflow' : 'api_prompt'
  const primaryData = uiWorkflow || apiPrompt
  const summary = summarizeComfyWorkflow({
    workflow: uiWorkflow,
    prompt: apiPrompt
  })

  return {
    primaryFormat,
    primaryData,
    apiPrompt,
    uiWorkflow,
    summaryItems: summary.summaryItems,
    meta: {
      source: safeTrim(source, 'json'),
      fileName: safeTrim(fileName),
      fileBaseName: sanitizeFileBaseName(fileName, 'comfyui_workflow'),
      updatedAt: Date.now(),
      nodeCount: summary.nodeCount,
      samplerCount: summary.samplerCount,
      formatLabel: summary.formatLabel
    }
  }
}

export function getComfyWorkflowExportFileName(name = 'comfyui_workflow', extension = 'json') {
  const baseName = sanitizeFileBaseName(name, 'comfyui_workflow')
  const safeExtension = safeTrim(extension, 'json').replace(/^\./, '')
  return `${baseName}.${safeExtension}`
}