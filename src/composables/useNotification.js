import { ref } from 'vue'

const MAX_NOTIFICATION_HISTORY = 50
const MAX_SYSTEM_LOGS = 400

export const SYSTEM_LOG_TASK_ORDER = [
  'variable',
  'world',
  'memory_ingest',
  'memory_summary',
  'vector_extract',
  'vector_retrieve',
  'memory_plan',
  'story_judgment',
  'story_expansion'
]

export const SYSTEM_LOG_TASK_META = {
  variable: { label: '变量' },
  world: { label: '演化' },
  memory_ingest: { label: '记忆写入' },
  memory_summary: { label: '摘要保存' },
  vector_extract: { label: '向量提取' },
  vector_retrieve: { label: '相关记忆' },
  memory_plan: { label: '上下文整理' },
  story_judgment: { label: '剧情判定' },
  story_generation: { label: '剧情扩充' },
  story_expansion: { label: '剧情扩充' }
}

const VALID_NOTIFICATION_TYPES = new Set(['success', 'error', 'warning', 'info'])
const VALID_TASK_STATUSES = new Set(['idle', 'pending', 'running', 'success', 'error', 'skipped', 'cancelled'])

const notifications = ref([])
const history = ref([])
const systemLogs = ref([])
let nextId = 1

// 优化（2026-04-24）：getSystemLogsSnapshot 现在改为浅拷贝顶层数组 + 二级浅拷贝，
// 不再做 JSON.parse(JSON.stringify) 全量深拷贝。系统日志条目内部对象一旦写入就视为不可变，
// 因此这种「数组 / 对象浅拷贝 + tasks 浅复制」对存档持久化和外部消费都已足够安全。
// 之前在 persistGameState 主链路上调用 cloneSimple 会对最多 400 条系统日志做完整 JSON 序列化，
// 单次发送可耗费数十至上百毫秒。
function cloneSimple(value) {
  if (Array.isArray(value)) {
    return value.map(cloneSimple)
  }
  if (value && typeof value === 'object') {
    if (value.kind === 'task_batch' && value.tasks && typeof value.tasks === 'object') {
      const tasks = {}
      for (const taskId in value.tasks) {
        const task = value.tasks[taskId]
        tasks[taskId] = task && typeof task === 'object' ? { ...task } : task
      }
      return { ...value, tasks }
    }
    return { ...value }
  }
  return value
}

function normalizeNotificationType(type) {
  return VALID_NOTIFICATION_TYPES.has(type) ? type : 'info'
}

function normalizeTaskStatus(status) {
  return VALID_TASK_STATUSES.has(status) ? status : 'idle'
}

function mapTaskBatchStatusToType(status) {
  if (status === 'error') return 'error'
  if (status === 'running' || status === 'pending') return 'warning'
  if (status === 'success') return 'success'
  return 'info'
}

function createNotificationEntry(message, type = 'info', duration = 3000, extra = {}) {
  return {
    id: nextId++,
    message: String(message ?? '').trim() || '（空消息）',
    type: normalizeNotificationType(type),
    duration,
    timestamp: Number(extra.timestamp) || Date.now(),
    category: extra.category || 'notification'
  }
}

function createMetric(metric = {}, fallback = {}) {
  const label = String(metric?.label ?? fallback.label ?? '').trim()
  const rawValue = metric?.value ?? fallback.value
  if (!label && rawValue === undefined) return null

  return {
    label: label || '数值',
    value: rawValue ?? 0,
    unit: String(metric?.unit ?? fallback.unit ?? '').trim(),
    tone: String(metric?.tone ?? fallback.tone ?? '').trim()
  }
}

function normalizeTaskMetrics(extra = {}) {
  if (Array.isArray(extra?.metrics) && extra.metrics.length > 0) {
    return extra.metrics
      .map(metric => createMetric(metric))
      .filter(Boolean)
  }

  const fallbackMetric = createMetric({}, {
    label: extra.metricLabel || '',
    value: extra.value,
    unit: extra.unit,
    tone: extra.metricTone
  })
  return fallbackMetric ? [fallbackMetric] : []
}

function createTaskBatchTaskState(taskId, extra = {}) {
  const meta = SYSTEM_LOG_TASK_META[taskId] || { label: taskId || '任务' }
  const timestamp = Number(extra.updatedAt) || Number(extra.timestamp) || Date.now()

  return {
    taskId,
    label: String(extra.label ?? meta.label ?? taskId).trim() || taskId || '任务',
    status: normalizeTaskStatus(extra.status),
    detail: String(extra.detail ?? '').trim(),
    error: String(extra.error ?? '').trim(),
    retryable: extra.retryable === true,
    metrics: normalizeTaskMetrics(extra),
    responseText: typeof extra.responseText === 'string'
      ? extra.responseText
      : (extra.responseText === null || extra.responseText === undefined ? '' : String(extra.responseText)),
    startedAt: Number(extra.startedAt) || 0,
    updatedAt: timestamp
  }
}

function resolveTaskBatchOrder(taskOrder = [], tasks = {}) {
  const preferred = Array.isArray(taskOrder)
    ? taskOrder.map(taskId => String(taskId ?? '').trim()).filter(Boolean)
    : []
  const taskKeys = tasks && typeof tasks === 'object'
    ? Object.keys(tasks).map(taskId => String(taskId ?? '').trim()).filter(Boolean)
    : []
  const merged = [...new Set([...preferred, ...taskKeys])]
  return merged.length ? merged : [...SYSTEM_LOG_TASK_ORDER]
}

function deriveTaskBatchStatus(tasks = {}, taskOrder = []) {
  const taskStates = resolveTaskBatchOrder(taskOrder, tasks)
    .map(taskId => normalizeTaskStatus(tasks?.[taskId]?.status))
    .filter(status => status !== 'idle')

  if (taskStates.length === 0) return 'idle'
  if (taskStates.includes('running') || taskStates.includes('pending')) return 'running'
  if (taskStates.includes('error')) return 'error'
  if (taskStates.includes('success')) return 'success'
  if (taskStates.every(status => status === 'skipped' || status === 'cancelled')) return 'skipped'
  return 'info'
}

function buildTaskBatchTitle(options = {}) {
  const explicitTitle = String(options.title ?? '').trim()
  if (explicitTitle) return explicitTitle

  const replyIndex = Number(options.replyIndex)
  if (Number.isFinite(replyIndex) && replyIndex > 0) {
    return `第 ${replyIndex} 条回复`
  }

  return '本次回复'
}

function createTaskBatchEntry(options = {}) {
  const timestamp = Number(options.timestamp) || Date.now()
  const batchId = String(options.batchId ?? '').trim() || `task_batch_${timestamp}_${nextId}`
  const taskOrder = resolveTaskBatchOrder(options.taskOrder, options.tasks)

  const tasks = {}
  taskOrder.forEach((taskId) => {
    tasks[taskId] = createTaskBatchTaskState(taskId, options?.tasks?.[taskId] || {})
  })

  const derivedStatus = deriveTaskBatchStatus(tasks, taskOrder)
  const normalizedStatus = normalizeTaskStatus(options.status) === 'idle'
    ? derivedStatus
    : normalizeTaskStatus(options.status)

  return {
    id: Number(options.id) || nextId++,
    kind: 'task_batch',
    message: String(options.message ?? options.summary ?? '').trim(),
    type: normalizeNotificationType(options.type || mapTaskBatchStatusToType(normalizedStatus)),
    timestamp,
    dayLabel: String(options.dayLabel ?? '').trim(),
    gameTimeLabel: String(options.gameTimeLabel ?? '').trim(),
    source: String(options.source ?? 'task_batch').trim() || 'task_batch',
    batchId,
    replyIndex: Number.isFinite(Number(options.replyIndex)) ? Number(options.replyIndex) : 0,
    assistantMessageId: options.assistantMessageId ?? '',
    title: buildTaskBatchTitle(options),
    summary: String(options.summary ?? '').trim(),
    status: normalizedStatus,
    completedAt: Number(options.completedAt) || 0,
    taskOrder,
    tasks
  }
}

function createPlainSystemLogEntry(message, options = {}) {
  const normalizedMessage = String(message ?? '').trim()
  if (!normalizedMessage) return null

  return {
    id: Number(options.id) || nextId++,
    kind: 'plain',
    message: normalizedMessage,
    type: normalizeNotificationType(options.type || 'success'),
    timestamp: Number(options.timestamp) || Date.now(),
    dayLabel: String(options.dayLabel ?? '').trim(),
    gameTimeLabel: String(options.gameTimeLabel ?? '').trim(),
    source: String(options.source ?? '').trim(),
    batchId: String(options.batchId ?? '').trim()
  }
}

function normalizeSystemLogEntry(input) {
  if (!input) return null

  if (typeof input === 'string') {
    return createPlainSystemLogEntry(input)
  }

  if (input?.kind === 'task_batch' || (input?.tasks && typeof input.tasks === 'object' && !Array.isArray(input.tasks))) {
    return createTaskBatchEntry(input)
  }

  return createPlainSystemLogEntry(input?.message, input || {})
}

function appendSystemLogEntry(entry) {
  if (!entry) return null

  systemLogs.value.unshift(entry)
  if (systemLogs.value.length > MAX_SYSTEM_LOGS) {
    systemLogs.value.splice(MAX_SYSTEM_LOGS)
  }

  return entry.id
}

function mergeTaskBatchEntry(existing, patch = {}) {
  const timestamp = Number(patch.timestamp) || Number(existing?.timestamp) || Date.now()
  const batchId = String(patch.batchId ?? existing?.batchId ?? '').trim() || `task_batch_${timestamp}_${nextId}`
  const taskOrder = resolveTaskBatchOrder(patch.taskOrder ?? existing?.taskOrder, {
    ...(existing?.tasks && typeof existing.tasks === 'object' ? existing.tasks : {}),
    ...(patch?.tasks && typeof patch.tasks === 'object' ? patch.tasks : {})
  })

  const tasks = {}
  taskOrder.forEach((taskId) => {
    tasks[taskId] = createTaskBatchTaskState(taskId, {
      ...(existing?.tasks?.[taskId] || {}),
      ...(patch?.tasks?.[taskId] || {}),
      updatedAt:
        patch?.tasks?.[taskId]?.updatedAt ||
        patch?.tasks?.[taskId]?.timestamp ||
        existing?.tasks?.[taskId]?.updatedAt ||
        timestamp
    })
  })

  const derivedStatus = deriveTaskBatchStatus(tasks, taskOrder)
  const requestedStatus = patch.status !== undefined ? normalizeTaskStatus(patch.status) : normalizeTaskStatus(existing?.status)
  const status = requestedStatus === 'idle' ? derivedStatus : requestedStatus

  return {
    id: Number(existing?.id) || Number(patch.id) || nextId++,
    kind: 'task_batch',
    message: String(patch.message ?? patch.summary ?? existing?.message ?? existing?.summary ?? '').trim(),
    type: normalizeNotificationType(patch.type || mapTaskBatchStatusToType(status)),
    timestamp,
    dayLabel: String(patch.dayLabel ?? existing?.dayLabel ?? '').trim(),
    gameTimeLabel: String(patch.gameTimeLabel ?? existing?.gameTimeLabel ?? '').trim(),
    source: String(patch.source ?? existing?.source ?? 'task_batch').trim() || 'task_batch',
    batchId,
    replyIndex: Number.isFinite(Number(patch.replyIndex))
      ? Number(patch.replyIndex)
      : (Number.isFinite(Number(existing?.replyIndex)) ? Number(existing.replyIndex) : 0),
    assistantMessageId: patch.assistantMessageId ?? existing?.assistantMessageId ?? '',
    title: buildTaskBatchTitle({
      title: patch.title ?? existing?.title ?? '',
      replyIndex: patch.replyIndex ?? existing?.replyIndex ?? 0
    }),
    summary: String(patch.summary ?? existing?.summary ?? '').trim(),
    status,
    completedAt: Number(patch.completedAt) || Number(existing?.completedAt) || 0,
    taskOrder,
    tasks
  }
}

function getTaskBatchIndex(batchId = '') {
  const normalizedBatchId = String(batchId ?? '').trim()
  if (!normalizedBatchId) return -1

  return systemLogs.value.findIndex(
    item => item?.kind === 'task_batch' && String(item?.batchId ?? '').trim() === normalizedBatchId
  )
}

function upsertTaskBatch(patch = {}) {
  const timestamp = Number(patch.timestamp) || Date.now()
  const batchId = String(patch.batchId ?? '').trim() || `task_batch_${timestamp}_${nextId}`
  const index = getTaskBatchIndex(batchId)

  if (index === -1) {
    const entry = createTaskBatchEntry({ ...patch, batchId, timestamp })
    appendSystemLogEntry(entry)
    return entry
  }

  const merged = mergeTaskBatchEntry(systemLogs.value[index], { ...patch, batchId, timestamp })
  systemLogs.value.splice(index, 1, merged)
  return merged
}

function updateTaskBatchTask(batchId, taskId, patch = {}, batchPatch = {}) {
  const normalizedBatchId = String(batchId ?? '').trim()
  const normalizedTaskId = String(taskId ?? '').trim()
  if (!normalizedBatchId || !normalizedTaskId) return null

  const entry = upsertTaskBatch({
    ...batchPatch,
    batchId: normalizedBatchId,
    tasks: {
      [normalizedTaskId]: patch
    }
  })

  return entry?.tasks?.[normalizedTaskId] || null
}

export function useNotification() {
  function show(message, type = 'info', duration = 3000, options = {}) {
    const notification = createNotificationEntry(message, type, duration)

    notifications.value.push(notification)

    history.value.unshift(notification)
    if (history.value.length > MAX_NOTIFICATION_HISTORY) {
      history.value.pop()
    }

    if (options?.systemLog) {
      const systemLogOptions = typeof options.systemLog === 'object' ? options.systemLog : {}
      appendSystemLogEntry(createPlainSystemLogEntry(notification.message, {
        ...systemLogOptions,
        type: systemLogOptions.type || type,
        timestamp: systemLogOptions.timestamp || notification.timestamp
      }))
    }

    if (duration > 0) {
      setTimeout(() => {
        remove(notification.id)
      }, duration)
    }

    return notification.id
  }

  function pushSystemLog(message, options = {}) {
    const entry = createPlainSystemLogEntry(message, options)
    if (!entry) return null

    appendSystemLogEntry(entry)

    const toastDuration = Number(options.duration)
    const notification = createNotificationEntry(
      entry.message,
      entry.type,
      Number.isFinite(toastDuration) ? toastDuration : 4200,
      {
        timestamp: entry.timestamp,
        category: 'system_log'
      }
    )

    notifications.value.push(notification)

    if (notification.duration > 0) {
      setTimeout(() => {
        remove(notification.id)
      }, notification.duration)
    }

    return entry.id
  }

  function startTaskBatch(options = {}) {
    return upsertTaskBatch(options).batchId
  }

  function updateTaskBatch(batchId, patch = {}) {
    return upsertTaskBatch({
      ...patch,
      batchId
    })
  }

  function updateTaskBatchTaskState(batchId, taskId, patch = {}, batchPatch = {}) {
    return updateTaskBatchTask(batchId, taskId, patch, batchPatch)
  }

  // 优化（2026-04-24）：批量更新单个任务批次内的多个任务状态。
  // 之前 createResponseTaskBatch 会循环 9 次调用 updateTaskBatchTaskState，
  // 每次都触发一次 systemLogs.value.splice(...) → GlobalNotification 内的 latestTaskBatch /
  // displayedSystemLogs computed 重建 → 完整 filter+sort 整个数组（最多 400 条）
  // → 渲染 9 次。这是单机发送主链上的核心同步阻塞之一。
  // 新接口在一次响应式更新内合并所有 task patch，9× → 1×。
  function updateTaskBatchTasksBulk(batchId, taskPatches = {}, batchPatch = {}) {
    const normalizedBatchId = String(batchId ?? '').trim()
    if (!normalizedBatchId) return null

    const tasks = {}
    if (taskPatches && typeof taskPatches === 'object') {
      for (const taskId in taskPatches) {
        const normalizedTaskId = String(taskId ?? '').trim()
        if (!normalizedTaskId) continue
        tasks[normalizedTaskId] = taskPatches[taskId] || {}
      }
    }

    return upsertTaskBatch({
      ...batchPatch,
      batchId: normalizedBatchId,
      tasks
    })
  }

  function replaceSystemLogs(logs = []) {
    notifications.value = notifications.value.filter(item => item?.category !== 'system_log')
    systemLogs.value = (Array.isArray(logs) ? logs : [])
      .map(item => normalizeSystemLogEntry(item))
      .filter(Boolean)
      .slice(0, MAX_SYSTEM_LOGS)
  }

  function getSystemLogsSnapshot() {
    return systemLogs.value.map(item => cloneSimple(item))
  }

  function remove(id) {
    const index = notifications.value.findIndex(n => n.id === id)
    if (index !== -1) {
      notifications.value.splice(index, 1)
    }
  }

  function success(message, duration = 3000, options = {}) {
    return show(message, 'success', duration, options)
  }

  function error(message, duration = 4000, options = {}) {
    return show(message, 'error', duration, options)
  }

  function info(message, duration = 3000, options = {}) {
    return show(message, 'info', duration, options)
  }

  function warning(message, duration = 3000, options = {}) {
    return show(message, 'warning', duration, options)
  }

  function clearHistory() {
    history.value = []
  }

  function clearSystemLogs() {
    systemLogs.value = systemLogs.value.filter((item) => {
      if (item?.kind === 'task_batch') return true
      return Boolean(item?.tasks && typeof item.tasks === 'object' && !Array.isArray(item.tasks))
    })
    notifications.value = notifications.value.filter(item => item?.category !== 'system_log')
  }

  return {
    notifications,
    history,
    systemLogs,
    show,
    pushSystemLog,
    startTaskBatch,
    updateTaskBatch,
    updateTaskBatchTaskState,
    updateTaskBatchTasksBulk,
    replaceSystemLogs,
    getSystemLogsSnapshot,
    remove,
    success,
    error,
    info,
    warning,
    clearHistory,
    clearSystemLogs
  }
}