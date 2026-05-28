<template>
  <div class="notification-system" v-if="store.isBookOpen && !store.isOverlayOpen">
    <div class="notification-container" aria-live="polite">
      <TransitionGroup name="scroll-log">
        <div
          v-for="notification in notifications"
          :key="notification.id"
          class="log-message"
          :class="notification.type"
        >
          <span class="log-sigil" aria-hidden="true"></span>
          <span class="log-text">{{ notification.message }}</span>
        </div>
      </TransitionGroup>
    </div>

    <button
      v-if="shouldShowHistoryToggle"
      class="history-toggle-btn"
      :class="`tone-${systemAttentionSummary.tone}`"
      :aria-expanded="showHistory ? 'true' : 'false'"
      :title="historyToggleTitle"
      @click="showHistory = !showHistory"
    >
      <span class="toggle-crest" aria-hidden="true">
        <i class="fas fa-globe-americas"></i>
      </span>
      <span class="toggle-badge" v-if="historyToggleBadge">{{ historyToggleBadge }}</span>
      <span v-if="socialChatStore.mentionNotifyCount > 0" class="toggle-mention-dot" title="有人@了你或引用了你的消息">
        {{ socialChatStore.mentionNotifyCount > 9 ? '9+' : socialChatStore.mentionNotifyCount }}
      </span>
    </button>

    <Transition name="paper-float">
      <section
        v-if="showHistory"
        class="history-panel"
        role="dialog"
        aria-modal="false"
        aria-label="系统日志面板"
      >
        <div class="paper-texture"></div>

        <div class="history-content">
          <header class="history-header">
            <div class="history-heading">
              <div class="history-title-row">
                <h3>{{ panelViewMode === 'chat' ? '世界频道' : '系统日志' }}</h3>
                <button
                  v-if="panelViewMode === 'chat'"
                  type="button"
                  class="chat-settings-gear-btn"
                  @click.stop.prevent="onChatSettingsClick"
                  @touchend.stop.prevent="onChatSettingsTouchEnd"
                  title="频道设置"
                >
                  <i class="fas fa-cog"></i>
                </button>
                <span v-if="panelViewMode === 'log'" class="history-state-pill" :class="`tone-${systemAttentionSummary.tone}`">
                  {{ historyHeaderStateText }}
                </span>
              </div>
            </div>

            <div class="history-actions">
              <button
                class="chat-toggle-icon-btn"
                :class="{ active: panelViewMode === 'chat' }"
                @click="togglePanelView"
                :title="panelViewMode === 'chat' ? '切换到系统日志' : '切换到世界频道'"
              >
                <i :class="panelViewMode === 'chat' ? 'fas fa-scroll' : 'fas fa-comments'"></i>
                <span v-if="panelViewMode === 'log' && socialChatStore.unreadCount > 0" class="chat-unread-dot">
                  {{ socialChatStore.unreadCount > 99 ? '99+' : socialChatStore.unreadCount }}
                </span>
              </button>
              <button v-if="panelViewMode === 'log'" class="clear-icon-btn" @click="clearSystemLogs" title="清空状态日志（保留任务调用）">
                <i class="fas fa-trash-alt"></i>
              </button>
              <button class="close-btn" @click="showHistory = false" title="关闭面板">
                <i class="fas fa-times"></i>
              </button>
            </div>
          </header>

          <!-- 聊天视图 -->
          <SocialChatPanel v-if="panelViewMode === 'chat'" ref="chatPanelRef" />

          <!-- 日志视图 -->
          <div v-else class="history-list">
            <div v-if="groupedSystemLogs.length === 0" class="empty-history">
              <div class="empty-crest">
                <i class="fas fa-feather-alt"></i>
              </div>
              <div class="empty-title">暂无系统日志</div>
              <p class="empty-copy">
                下一次回复完成后，这里会显示最新一轮变量、世界演化与记忆链路的状态矩阵。
              </p>
            </div>

            <section
              v-for="group in groupedSystemLogs"
              :key="group.dayLabel"
              class="history-day-group"
            >
              <div class="history-day-title">{{ group.dayLabel }}</div>

              <template v-for="item in group.items" :key="item.id">
                <article
                  v-if="isTaskBatch(item)"
                  class="batch-card"
                  :class="[
                    `status-${normalizeStatus(item.status)}`,
                    { latest: isMostRecentLog(item) }
                  ]"
                >
                  <div class="batch-ribbon">
                    <span class="batch-time">{{ formatTime(item.timestamp) }}</span>
                    <span v-if="formatGameTimeMeta(item)" class="batch-game-time">
                      {{ formatGameTimeMeta(item) }}
                    </span>
                    <span v-if="isMostRecentLog(item)" class="batch-latest-mark">最新一轮</span>
                  </div>

                  <div class="batch-head">
                    <div class="batch-head-main">
                      <span class="batch-kicker">本次回复监测</span>
                      <div class="batch-title-row">
                        <h4 class="batch-title">{{ item.title || '本次回复' }}</h4>
                        <span class="batch-status-badge" :class="`status-${normalizeStatus(item.status)}`">
                          {{ getBatchStatusLabel(item.status) }}
                        </span>
                      </div>
                      <p class="batch-summary">
                        {{ item.summary || buildBatchAutoSummary(item) }}
                      </p>
                    </div>

                    <div class="batch-count-strip">
                      <span class="count-chip tone-success">成功 {{ getBatchCounts(item).success }}</span>
                      <span class="count-chip tone-error">异常 {{ getBatchCounts(item).error }}</span>
                      <span class="count-chip tone-warning">进行中 {{ getBatchCounts(item).running }}</span>
                      <span class="count-chip tone-muted">跳过 {{ getBatchCounts(item).skipped }}</span>
                    </div>
                  </div>

                  <div class="task-matrix-shell">
                    <div class="task-matrix">
                      <div class="task-matrix-header" :style="buildTaskMatrixStyle(item)">
                        <div
                          v-for="taskId in getItemTaskOrder(item)"
                          :key="`header-${item.batchId}-${taskId}`"
                          class="matrix-header-cell"
                        >
                          {{ item.tasks?.[taskId]?.label || taskMeta[taskId]?.label || taskId }}
                        </div>
                      </div>

                      <div class="task-matrix-row" :style="buildTaskMatrixStyle(item)">
                        <div
                          v-for="taskId in getItemTaskOrder(item)"
                          :key="`${item.batchId}-${taskId}`"
                          class="task-cell"
                          :class="[
                            `status-${normalizeStatus(item.tasks?.[taskId]?.status)}`,
                            {
                              retryable: isRetryableTask(item, item.tasks?.[taskId]),
                              retrying: isRetryingTask(item.batchId, item.tasks?.[taskId]?.taskId),
                              inspectable: canInspectTask(item.tasks?.[taskId])
                            }
                          ]"
                          :role="isTaskCellInteractive(item, item.tasks?.[taskId]) ? 'button' : 'group'"
                          :tabindex="isTaskCellInteractive(item, item.tasks?.[taskId]) ? 0 : -1"
                          :aria-label="getTaskCellAriaLabel(item, item.tasks?.[taskId])"
                          :title="formatTaskTooltip(item.tasks?.[taskId])"
                          @click="handleTaskCellClick(item, item.tasks?.[taskId])"
                          @keydown.enter.prevent="handleTaskCellClick(item, item.tasks?.[taskId])"
                          @keydown.space.prevent="handleTaskCellClick(item, item.tasks?.[taskId])"
                        >
                          <div class="task-cell-top">
                            <span class="task-state-mark" aria-hidden="true"></span>
                            <span class="task-status-label">
                              {{ getTaskStatusLabel(item.tasks?.[taskId]?.status) }}
                            </span>

                            <button
                              v-if="isRetryableTask(item, item.tasks?.[taskId])"
                              class="task-retry-btn"
                              :disabled="isRetryingTask(item.batchId, item.tasks?.[taskId]?.taskId)"
                              @click.stop="retryTask(item, item.tasks?.[taskId])"
                            >
                              <i class="fas fa-rotate-right"></i>
                              <span>
                                {{
                                  isRetryingTask(item.batchId, item.tasks?.[taskId]?.taskId)
                                    ? '重试中'
                                    : '重试'
                                }}
                              </span>
                            </button>
                          </div>

                          <div class="task-primary">
                            <span class="task-primary-label">
                              {{ getPrimaryMetricLabel(item.tasks?.[taskId]) }}
                            </span>
                            <strong
                              class="task-primary-value"
                              :class="`tone-${getPrimaryMetricTone(item.tasks?.[taskId])}`"
                            >
                              {{ getPrimaryMetricDisplay(item.tasks?.[taskId]) }}
                            </strong>
                          </div>

                          <div
                            v-if="getSecondaryMetrics(item.tasks?.[taskId]).length"
                            class="task-metric-list"
                          >
                            <span
                              v-for="metric in getSecondaryMetrics(item.tasks?.[taskId])"
                              :key="`${item.batchId}-${taskId}-${metric.label}`"
                              class="task-metric-chip"
                              :class="`tone-${metric.tone || 'muted'}`"
                            >
                              {{ formatMetricChip(metric) }}
                            </span>
                          </div>

                          <div v-else class="task-metric-list task-metric-list--placeholder">
                            <span class="task-metric-chip tone-muted">
                              {{ item.tasks?.[taskId]?.startedAt ? '已记录' : '等待写入' }}
                            </span>
                          </div>

                          <p class="task-detail">
                            {{ getTaskDetail(item.tasks?.[taskId]) }}
                          </p>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>

                <article
                  v-else
                  class="plain-log"
                  :class="`type-${item.type}`"
                >
                  <span class="plain-log-time">{{ formatTime(item.timestamp) }}</span>
                  <div class="plain-log-main">
                    <span class="plain-log-message">{{ item.message }}</span>
                    <span v-if="formatGameTimeMeta(item)" class="plain-log-meta">
                      {{ formatGameTimeMeta(item) }}
                    </span>
                  </div>
                </article>
              </template>
            </section>
          </div>
        </div>
      </section>
    </Transition>

    <Transition name="paper-float">
      <div
        v-if="selectedTaskDetail"
        class="task-inspect-overlay"
        @click.self="closeTaskDetail"
      >
        <section
          class="task-inspect-panel"
          role="dialog"
          aria-modal="true"
          :aria-label="selectedTaskDetail.title"
        >
          <div class="task-inspect-inner">
            <header class="task-inspect-header">
              <div class="task-inspect-heading">
                <span class="history-kicker">任务原始回复</span>
                <div class="task-inspect-title-row">
                  <h4 class="task-inspect-title">{{ selectedTaskDetail.taskLabel }}</h4>
                  <span class="batch-status-badge" :class="`status-${selectedTaskDetail.status}`">
                    {{ selectedTaskDetail.statusLabel }}
                  </span>
                </div>
                <p class="task-inspect-subtitle">{{ selectedTaskDetail.batchTitle }}</p>
                <div class="task-inspect-meta">
                  <span v-if="selectedTaskDetail.replyIndex">回复序号：第 {{ selectedTaskDetail.replyIndex }} 条</span>
                  <span v-if="selectedTaskDetail.timeText">记录时间：{{ selectedTaskDetail.timeText }}</span>
                  <span v-if="selectedTaskDetail.gameTimeMeta">{{ selectedTaskDetail.gameTimeMeta }}</span>
                </div>
              </div>

              <button class="close-btn task-inspect-close" @click="closeTaskDetail" title="关闭详情">
                <i class="fas fa-times"></i>
              </button>
            </header>

            <div class="task-inspect-body">
              <div v-if="selectedTaskDetail.detail" class="task-inspect-summary">
                {{ selectedTaskDetail.detail }}
              </div>

              <div v-if="selectedTaskDetail.metrics.length" class="task-inspect-metrics">
                <span
                  v-for="metric in selectedTaskDetail.metrics"
                  :key="`${selectedTaskDetail.taskId}-${metric.label}`"
                  class="task-metric-chip"
                  :class="`tone-${metric.tone || 'muted'}`"
                >
                  {{ formatMetricChip(metric) }}
                </span>
              </div>

              <div class="task-inspect-block">
                <div class="task-inspect-label">{{ selectedTaskDetail.responseLabel }}</div>
                <pre class="task-inspect-content">{{ selectedTaskDetail.responseText || '本项尚未写入可查看的原始回复。' }}</pre>
              </div>
            </div>
          </div>
        </section>
      </div>
    </Transition>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch } from 'vue'
import {
  useNotification,
  SYSTEM_LOG_TASK_ORDER,
  SYSTEM_LOG_TASK_META
} from '../composables/useNotification'
import { useAppStore } from '../stores/appStore'
import { useSocialChatStore } from '../stores/socialChatStore'
import SocialChatPanel from './SocialChatPanel.vue'

const {
  notifications,
  systemLogs,
  clearSystemLogs: clearSystemLogsAction,
  warning: notifyWarning,
  success: notifySuccess,
  error: notifyError
} = useNotification()

const store = useAppStore()
const socialChatStore = useSocialChatStore()
const showHistory = ref(false)
const panelViewMode = ref('log') // 'log' | 'chat'
const chatPanelRef = ref(null)
let chatSettingsTouchHandled = false
const isMobileView = ref(false)
const retryingTaskMap = ref({})
const selectedTaskDetail = ref(null)

function toggleChatSettingsPanel() {
  if (chatPanelRef.value?.toggleSettings) {
    chatPanelRef.value.toggleSettings()
    return
  }

  // 某些移动端首帧里 ref 可能晚一拍挂载，做一次兜底重试
  requestAnimationFrame(() => {
    if (chatPanelRef.value?.toggleSettings) {
      chatPanelRef.value.toggleSettings()
    }
  })
}

function onChatSettingsTouchEnd() {
  chatSettingsTouchHandled = true
  toggleChatSettingsPanel()
  setTimeout(() => {
    chatSettingsTouchHandled = false
  }, 400)
}

function onChatSettingsClick() {
  if (chatSettingsTouchHandled) return
  toggleChatSettingsPanel()
}

function togglePanelView() {
  panelViewMode.value = panelViewMode.value === 'chat' ? 'log' : 'chat'
  if (panelViewMode.value === 'chat') {
    socialChatStore.setChatViewActive(true)
    // 如果还未加入频道，自动加入
    if (!socialChatStore.joined && !socialChatStore.loading) {
      socialChatStore.joinChannel('global')
    }
  } else {
    socialChatStore.setChatViewActive(false)
  }
}

// 面板关闭时重置聊天视图状态
watch(showHistory, (val) => {
  if (!val) {
    socialChatStore.setChatViewActive(false)
  } else if (panelViewMode.value === 'chat') {
    socialChatStore.setChatViewActive(true)
  }
})

const defaultTaskOrder = SYSTEM_LOG_TASK_ORDER
const taskMeta = SYSTEM_LOG_TASK_META

function getItemTaskOrder(item = {}) {
  const explicitOrder = Array.isArray(item?.taskOrder)
    ? item.taskOrder.map(taskId => String(taskId ?? '').trim()).filter(Boolean)
    : []
  if (explicitOrder.length) return explicitOrder

  const taskKeys = item?.tasks && typeof item.tasks === 'object'
    ? Object.keys(item.tasks).map(taskId => String(taskId ?? '').trim()).filter(Boolean)
    : []
  return taskKeys.length ? taskKeys : defaultTaskOrder
}

function buildTaskMatrixStyle(item = {}) {
  const columnCount = Math.max(getItemTaskOrder(item).length, 1)
  return {
    gridTemplateColumns: `repeat(${columnCount}, minmax(132px, 1fr))`
  }
}

function updateViewportState() {
  if (typeof window === 'undefined') return
  isMobileView.value = window.innerWidth <= 900
}

function handleWindowKeydown(event) {
  if (event?.key === 'Escape' && selectedTaskDetail.value) {
    closeTaskDetail()
  }
}

onMounted(() => {
  updateViewportState()
  window.addEventListener('resize', updateViewportState)
  window.addEventListener('keydown', handleWindowKeydown)
})

onUnmounted(() => {
  if (typeof window !== 'undefined') {
    window.removeEventListener('resize', updateViewportState)
    window.removeEventListener('keydown', handleWindowKeydown)
  }
})

const shouldShowHistoryToggle = computed(() => {
  if (!store.isBookOpen || store.isOverlayOpen) return false
  if (!isMobileView.value) return true
  return store.mobileLeftPanelOpen
})

const latestTaskBatch = computed(() => {
  const logs = Array.isArray(systemLogs.value) ? systemLogs.value : []
  const taskBatches = logs.filter(item => isTaskBatch(item))
  if (!taskBatches.length) return null

  return taskBatches.reduce((latest, current) => {
    const latestTime = Number(latest?.completedAt || latest?.timestamp || 0)
    const currentTime = Number(current?.completedAt || current?.timestamp || 0)
    return currentTime >= latestTime ? current : latest
  }, taskBatches[0])
})

const latestTaskBatchId = computed(() => latestTaskBatch.value?.id ?? null)

const displayedSystemLogs = computed(() => {
  const logs = Array.isArray(systemLogs.value) ? systemLogs.value : []
  const latestBatchId = String(latestTaskBatch.value?.batchId ?? '').trim()
  if (!latestBatchId) {
    return [...logs].sort((left, right) => Number(right?.timestamp || 0) - Number(left?.timestamp || 0))
  }

  const latestBatch = logs.find(item => isTaskBatch(item) && String(item?.batchId ?? '').trim() === latestBatchId) || null
  const plainLogs = logs
    .filter(item => !isTaskBatch(item))
    .sort((left, right) => Number(right?.timestamp || 0) - Number(left?.timestamp || 0))

  return [
    ...(latestBatch ? [latestBatch] : []),
    ...plainLogs
  ]
})

const systemAttentionSummary = computed(() => {
  let errorCount = 0
  let runningCount = 0
  let batchCount = 0

  ;(displayedSystemLogs.value || []).forEach((item) => {
    if (!isTaskBatch(item)) return
    batchCount += 1

    getItemTaskOrder(item).forEach((taskId) => {
      const status = normalizeStatus(item?.tasks?.[taskId]?.status)
      if (status === 'error' || status === 'cancelled') errorCount += 1
      if (status === 'running' || status === 'pending') runningCount += 1
    })
  })

  const tone = errorCount > 0
    ? 'error'
    : (runningCount > 0 ? 'warning' : (batchCount > 0 ? 'success' : 'idle'))

  const badgeValue = errorCount > 0
    ? errorCount
    : (runningCount > 0 ? runningCount : batchCount)

  return {
    errorCount,
    runningCount,
    batchCount,
    tone,
    badgeValue
  }
})

const historyToggleBadge = computed(() => {
  const value = Number(systemAttentionSummary.value.badgeValue) || 0
  if (value <= 0) return ''
  return value > 99 ? '99+' : String(value)
})

const historyToggleTitle = computed(() => {
  if (systemAttentionSummary.value.errorCount > 0) {
    return `查看系统日志（当前有 ${systemAttentionSummary.value.errorCount} 项异常待处理）`
  }
  if (systemAttentionSummary.value.runningCount > 0) {
    return `查看系统日志（当前有 ${systemAttentionSummary.value.runningCount} 项仍在执行中）`
  }
  return '查看系统日志'
})

const historyHeaderStateText = computed(() => {
  if (systemAttentionSummary.value.errorCount > 0) {
    return `异常 ${systemAttentionSummary.value.errorCount}`
  }
  if (systemAttentionSummary.value.runningCount > 0) {
    return `处理中 ${systemAttentionSummary.value.runningCount}`
  }
  if (systemAttentionSummary.value.batchCount > 0) {
    return `已记录 ${systemAttentionSummary.value.batchCount}`
  }
  return '暂无记录'
})

const groupedSystemLogs = computed(() => {
  const groups = []

  ;(displayedSystemLogs.value || []).forEach((item) => {
    const dayLabel = formatDayLabel(item)
    let targetGroup = groups.find(group => group.dayLabel === dayLabel)

    if (!targetGroup) {
      targetGroup = {
        dayLabel,
        items: []
      }
      groups.push(targetGroup)
    }

    targetGroup.items.push(item)
  })

  return groups.map((group) => ({
    ...group,
    items: [...group.items].sort((left, right) => {
      const leftPriority = isTaskBatch(left) ? 0 : 1
      const rightPriority = isTaskBatch(right) ? 0 : 1
      if (leftPriority !== rightPriority) {
        return leftPriority - rightPriority
      }
      return Number(right?.timestamp || 0) - Number(left?.timestamp || 0)
    })
  }))
})

function isTaskBatch(item) {
  return item?.kind === 'task_batch'
}

function normalizeStatus(status = '') {
  const normalized = String(status ?? '').trim()
  return normalized || 'idle'
}

function getBatchCounts(item = {}) {
  const counts = {
    success: 0,
    error: 0,
    running: 0,
    skipped: 0,
    idle: 0
  }

  getItemTaskOrder(item).forEach((taskId) => {
    const status = normalizeStatus(item?.tasks?.[taskId]?.status)
    if (status === 'success') {
      counts.success += 1
    } else if (status === 'error' || status === 'cancelled') {
      counts.error += 1
    } else if (status === 'running' || status === 'pending') {
      counts.running += 1
    } else if (status === 'skipped') {
      counts.skipped += 1
    } else {
      counts.idle += 1
    }
  })

  return counts
}

function getBatchStatusLabel(status = '') {
  switch (normalizeStatus(status)) {
    case 'success':
      return '诸项已到位'
    case 'error':
    case 'cancelled':
      return '有环节失步'
    case 'running':
      return '等待执行'
    case 'pending':
      return '等待执行'
    case 'skipped':
      return '本轮多项跳过'
    case 'info':
      return '待观察'
    default:
      return '尚未记录'
  }
}

function buildBatchAutoSummary(item = {}) {
  const counts = getBatchCounts(item)

  if (counts.error > 0) {
    return `发现 ${counts.error} 个后台环节未完成，可直接点红色格重试。`
  }

  if (counts.running > 0) {
    return `仍有 ${counts.running} 个后台环节正在执行中，状态会继续实时刷新。`
  }

  if (counts.success > 0) {
    return `本轮变量、演化与记忆链路已记录入册，可在矩阵中快速检查每个子任务的结果。`
  }

  if (counts.skipped > 0) {
    return `本轮有 ${counts.skipped} 个环节因配置或条件未满足而跳过。`
  }

  return '本轮后台任务尚未写入详细结果。'
}

function getTaskStatusLabel(status = '') {
  switch (normalizeStatus(status)) {
    case 'success':
      return '成功'
    case 'error':
      return '失败'
    case 'cancelled':
      return '中断'
    case 'running':
      return '进行中'
    case 'pending':
      return '待执行'
    case 'skipped':
      return '跳过'
    case 'info':
      return '待观察'
    default:
      return '未开始'
  }
}

function getStatusTone(status = '') {
  switch (normalizeStatus(status)) {
    case 'success':
      return 'success'
    case 'error':
    case 'cancelled':
      return 'error'
    case 'running':
    case 'pending':
      return 'warning'
    case 'skipped':
      return 'muted'
    case 'info':
      return 'info'
    default:
      return 'muted'
  }
}

function getTaskMetrics(task = {}) {
  return Array.isArray(task?.metrics)
    ? task.metrics.filter(Boolean).slice(0, 4)
    : []
}

function getPrimaryMetric(task = {}) {
  return getTaskMetrics(task)[0] || null
}

function getSecondaryMetrics(task = {}) {
  return getTaskMetrics(task).slice(1)
}

function formatMetricValue(value, unit = '') {
  const normalizedUnit = String(unit ?? '').trim()
  const numericValue = Number(value)

  if (value === null || value === undefined || value === '') {
    return normalizedUnit ? `0${normalizedUnit}` : '0'
  }

  if (Number.isFinite(numericValue)) {
    const formatted = Number.isInteger(numericValue)
      ? numericValue.toLocaleString('zh-CN')
      : numericValue.toLocaleString('zh-CN', { maximumFractionDigits: 2 })
    return `${formatted}${normalizedUnit}`
  }

  return `${String(value)}${normalizedUnit}`
}

function getPrimaryMetricLabel(task = {}) {
  return getPrimaryMetric(task)?.label || '状态'
}

function getPrimaryMetricDisplay(task = {}) {
  const primaryMetric = getPrimaryMetric(task)
  if (primaryMetric) {
    return formatMetricValue(primaryMetric.value, primaryMetric.unit)
  }

  const status = normalizeStatus(task?.status)
  if (status === 'success') return '完成'
  if (status === 'error' || status === 'cancelled') return '异常'
  if (status === 'running') return '执行中'
  if (status === 'pending') return '等待'
  if (status === 'skipped') return '跳过'
  return '—'
}

function getPrimaryMetricTone(task = {}) {
  return String(getPrimaryMetric(task)?.tone || getStatusTone(task?.status)).trim() || 'muted'
}

function formatMetricChip(metric = {}) {
  const label = String(metric?.label ?? '').trim()
  const display = formatMetricValue(metric?.value, metric?.unit)
  return label ? `${label} ${display}` : display
}

function getTaskDetail(task = {}) {
  const errorText = String(task?.error ?? '').trim()
  if (errorText) return errorText

  const detailText = String(task?.detail ?? '').trim()
  if (detailText) return detailText

  const status = normalizeStatus(task?.status)
  if (status === 'success') return '本项执行完成'
  if (status === 'running') return '后台任务正在处理中'
  if (status === 'pending') return '已纳入本轮执行顺序'
  if (status === 'skipped') return '本轮条件不满足，未执行'
  if (status === 'error' || status === 'cancelled') return '执行异常，可尝试重试'
  return '等待写入本项结果'
}

function formatTaskTooltip(task = {}) {
  if (!task) return ''

  const lines = [
    `${task?.label || '任务'}：${getTaskStatusLabel(task?.status)}`
  ]

  getTaskMetrics(task).forEach((metric) => {
    lines.push(formatMetricChip(metric))
  })

  const detailText = String(task?.detail ?? '').trim()
  if (detailText) lines.push(detailText)

  const errorText = String(task?.error ?? '').trim()
  if (errorText) lines.push(`错误：${errorText}`)

  if (canInspectTask(task)) {
    lines.push('点击查看原始回复')
  }

  return lines.join('\n')
}

function getTaskResponseText(task = {}) {
  return typeof task?.responseText === 'string'
    ? task.responseText
    : String(task?.responseText ?? '')
}

function canInspectTask(task = {}) {
  const responseText = getTaskResponseText(task).trim()
  const errorText = String(task?.error ?? '').trim()
  return Boolean(responseText || errorText)
}

function isTaskCellInteractive(item = {}, task = {}) {
  return canInspectTask(task) || isRetryableTask(item, task)
}

function getTaskCellAriaLabel(item = {}, task = {}) {
  if (canInspectTask(task)) {
    return `查看${task?.label || '任务'}原始回复`
  }
  if (isRetryableTask(item, task)) {
    return `重试${task?.label || '任务'}`
  }
  return undefined
}

function formatJsonString(text) {
  if (!text) return text;
  try {
    const obj = JSON.parse(text);
    return JSON.stringify(obj, null, 2);
  } catch (e) {
    // If JSON.parse fails, it might have trailing markdown like "```json\n...\n```"
    try {
        const cleanedText = text.replace(/^```json\n/, '').replace(/\n```$/, '');
        const obj = JSON.parse(cleanedText);
        return JSON.stringify(obj, null, 2);
    } catch (e2) {
        return text;
    }
  }
}

function extractRawJsonContent(text) {
  if (!text) return text;
  // If the text contains both Summary and raw JSON, try to extract just the JSON
  // Sometimes AI adds text before or after the JSON block
  const jsonMatch = text.match(/\{[\s\S]*\}/);
  if (jsonMatch) {
    return formatJsonString(jsonMatch[0]);
  }
  return formatJsonString(text);
}

function openTaskDetail(item = {}, task = {}) {
  if (!canInspectTask(task)) return

  const responseText = getTaskResponseText(task)
  const errorText = String(task?.error ?? '').trim()

  selectedTaskDetail.value = {
    taskId: String(task?.taskId ?? '').trim(),
    title: `${item?.title || '本次回复'} · ${task?.label || '任务'}`,
    batchTitle: item?.title || '本次回复',
    taskLabel: task?.label || '任务',
    status: normalizeStatus(task?.status),
    statusLabel: getTaskStatusLabel(task?.status),
    detail: getTaskDetail(task),
    responseLabel: responseText.trim() ? '原始回复' : '错误回显',
    responseText: responseText.trim() ? extractRawJsonContent(responseText) : errorText,
    metrics: getTaskMetrics(task),
    replyIndex: Number(item?.replyIndex) || 0,
    timeText: formatTime(task?.updatedAt || item?.timestamp),
    gameTimeMeta: formatGameTimeMeta(item)
  }
}

function closeTaskDetail() {
  selectedTaskDetail.value = null
}

function getRetryTaskKey(batchId = '', taskId = '') {
  return `${String(batchId ?? '').trim()}::${String(taskId ?? '').trim()}`
}

function isRetryingTask(batchId = '', taskId = '') {
  return retryingTaskMap.value[getRetryTaskKey(batchId, taskId)] === true
}

function isRetryableTask(item = {}, task = {}) {
  const status = normalizeStatus(task?.status)
  return Boolean(
    item?.batchId &&
    task?.taskId &&
    task?.retryable === true &&
    (status === 'error' || status === 'cancelled')
  )
}

async function retryTask(item = {}, task = {}) {
  if (!isRetryableTask(item, task)) return

  const retryHandler = typeof window !== 'undefined'
    ? (window.__yishijieRetrySystemLogTask || window.__yishijieAdventureRetrySystemLogTask)
    : null

  if (typeof retryHandler !== 'function') {
    notifyWarning('当前未找到系统日志重试入口。', 2200)
    return
  }

  const taskKey = getRetryTaskKey(item.batchId, task.taskId)
  if (retryingTaskMap.value[taskKey]) return

  retryingTaskMap.value = {
    ...retryingTaskMap.value,
    [taskKey]: true
  }

  try {
    await retryHandler({
      batchId: item.batchId,
      taskId: task.taskId
    })
    notifySuccess(`${task.label || '任务'} 已发起重试。`, 1800)
  } catch (err) {
    console.warn('[GlobalNotification] 重试失败:', err)
    notifyError(
      err?.message
        ? `${task.label || '任务'} 重试失败：${err.message}`
        : `${task.label || '任务'} 重试失败。`,
      3000
    )
  } finally {
    const nextRetryingMap = { ...retryingTaskMap.value }
    delete nextRetryingMap[taskKey]
    retryingTaskMap.value = nextRetryingMap
  }
}

function handleTaskCellClick(item = {}, task = {}) {
  if (canInspectTask(task)) {
    openTaskDetail(item, task)
    return
  }

  if (!isRetryableTask(item, task)) return
  if (isRetryingTask(item?.batchId, task?.taskId)) return
  retryTask(item, task)
}

function isMostRecentLog(item = {}) {
  return item?.id === latestTaskBatchId.value
}

function formatDayLabel(item) {
  const directDayLabel = String(item?.dayLabel ?? '').trim()
  if (directDayLabel) return directDayLabel

  const gameTimeLabel = String(item?.gameTimeLabel ?? '').trim()
  const dateMatch = gameTimeLabel.match(/^(.*?\d+日)/)
  if (dateMatch?.[1]) return dateMatch[1].trim()

  const dayMatch = gameTimeLabel.match(/第\s*\d+\s*天/)
  if (dayMatch?.[0]) return dayMatch[0].trim()

  return '未记录日期'
}

function formatGameTimeMeta(item) {
  const fullLabel = String(item?.gameTimeLabel ?? '').trim()
  if (!fullLabel) return ''

  const dayLabel = formatDayLabel(item)
  if (fullLabel === dayLabel) return ''

  if (fullLabel.startsWith(dayLabel)) {
    return fullLabel.slice(dayLabel.length).trim()
  }

  return fullLabel
}

function formatTime(date) {
  if (!date) return ''
  return new Date(date).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit'
  })
}

function clearSystemLogs() {
  clearSystemLogsAction()

  const runtimeStateEntry = store.gameGlobalVars.find(v => v.name === 'runtimeState')
  if (
    runtimeStateEntry?.value &&
    typeof runtimeStateEntry.value === 'object' &&
    !Array.isArray(runtimeStateEntry.value)
  ) {
    runtimeStateEntry.value.systemLogs = []
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;600;700&family=Noto+Serif+SC:wght@400;500;700&display=swap');

.notification-system {
  position: fixed;
  left: 20px;
  bottom: 18px;
  z-index: 9999;
  width: min(420px, calc(100vw - 28px));
  max-width: calc(100vw - 28px);
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  pointer-events: none;
  font-family: "Noto Serif SC", serif;
  
  /* 原神/异世界 风格色彩变量 */
  --gs-gold: #d4a853;
  --gs-gold-light: #f2d89a;
  --gs-gold-dark: #a87f2e;
  --gs-bg-paper: #f4f1ea;
  --gs-bg-card: #fdfbf7;
  --gs-border: #e0d8c8;
  --gs-border-dark: #c6af7e;
  --gs-text-main: #3b4354;
  --gs-text-sub: #7a8290;
  
  --tone-success: #67a672;
  --tone-success-bg: rgba(103, 166, 114, 0.08);
  --tone-error: #cc665a;
  --tone-error-bg: rgba(204, 102, 90, 0.08);
  --tone-warning: #c9933e;
  --tone-warning-bg: rgba(201, 147, 62, 0.08);
  --tone-info: #6a82a3;
  --tone-info-bg: rgba(106, 130, 163, 0.08);
  --tone-muted: #a39887;
  --tone-muted-bg: rgba(163, 152, 135, 0.08);
}

.notification-container {
  width: 100%;
  display: flex;
  flex-direction: column;
  gap: 8px;
  margin-bottom: 76px;
  align-items: flex-start;
}

.log-message {
  width: min(100%, 360px);
  display: flex;
  align-items: flex-start;
  gap: 10px;
  padding: 12px 16px;
  color: rgba(255, 255, 255, 0.9);
  background: transparent;
  border: none;
  border-radius: 4px;
  box-shadow: none;
  text-shadow: 0 1px 4px rgba(0, 0, 0, 0.8), 0 0 2px rgba(0, 0, 0, 0.8);
  pointer-events: auto;
  line-height: 1.5;
  overflow: hidden;
  position: relative;
}
/* 添加左侧状态装饰图标或标识（如果需要可以改成图标，这里暂时隐藏掉左侧装饰线以符合纯文字透明要求） */
.log-message::before {
  display: none;
}

.log-sigil {
  display: none;
}

.log-text {
  min-width: 0;
  overflow-wrap: anywhere;
  font-size: 15px;
  font-weight: 500;
  letter-spacing: 0.5px;
}

/* 缩小历史按钮，去除背景色 */
.history-toggle-btn {
  position: absolute;
  left: 0;
  bottom: 0;
  width: 58px;
  height: 58px;
  border: none !important;
  border-radius: 50%;
  pointer-events: auto;
  cursor: pointer;
  background: transparent !important;
  color: #6d4d2e;
  box-shadow: none !important;
  transition: transform 0.28s ease, text-shadow 0.28s ease, color 0.28s ease;
}

.history-toggle-btn:hover {
  transform: translateY(-2px) rotate(-8deg);
  box-shadow: none !important;
  text-shadow: 0 4px 12px rgba(74, 50, 25, 0.3);
}

.history-toggle-btn:focus-visible {
  outline: 2px solid rgba(139, 104, 56, 0.45);
  outline-offset: 3px;
}

.toggle-crest {
  font-size: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.2));
}

.toggle-badge {
  position: absolute;
  top: 0px;
  right: 0px;
  min-width: 20px;
  height: 20px;
  padding: 0 6px;
  border-radius: 10px;
  background: var(--tone-error);
  border: 1px solid #fff;
  color: #fff;
  font-family: sans-serif;
  font-size: 11px;
  font-weight: bold;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.toggle-mention-dot {
  position: absolute;
  bottom: -2px;
  right: -2px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--gs-gold, #d4a853);
  border: 1px solid #fff;
  color: #fff;
  font-family: sans-serif;
  font-size: 9px;
  font-weight: bold;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-shadow: 0 1px 4px rgba(212, 168, 83, 0.4);
  animation: mention-pulse 2s ease-in-out infinite;
}

@keyframes mention-pulse {
  0%, 100% { box-shadow: 0 1px 4px rgba(212, 168, 83, 0.4); }
  50% { box-shadow: 0 1px 8px rgba(212, 168, 83, 0.8); }
}

.history-toggle-btn.tone-error .toggle-crest { color: var(--tone-error); }
.history-toggle-btn.tone-warning .toggle-crest { color: var(--tone-warning); }
.history-toggle-btn.tone-success .toggle-crest { color: var(--tone-success); }

/* 主面板 异世界纸质风格 */
.history-panel {
  position: fixed;
  left: clamp(14px, 2vw, 32px);
  bottom: 84px;
  width: min(980px, calc(100vw - 32px));
  max-width: calc(100vw - 32px);
  height: min(680px, calc(100vh - 116px));
  max-height: calc(100vh - 116px);
  pointer-events: auto;
  overflow: hidden;
  border-radius: 4px;
  background: #eae5d9;
  border: 1px solid rgba(198, 175, 126, 0.5);
  box-shadow: 0 24px 48px rgba(0, 0, 0, 0.4), inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  transform-origin: left bottom;
}

/* 四角装饰 */
.history-panel::before {
  content: "";
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(198, 175, 126, 0.3);
  pointer-events: none;
  z-index: 10;
}

.paper-texture {
  position: absolute;
  inset: 0;
  background: #f4f1ea;
  border: 1px solid rgba(255,255,255,0.8);
  margin: 6px;
  pointer-events: none;
  z-index: 0;
}

.history-content {
  position: relative;
  z-index: 1;
  height: calc(100% - 12px);
  margin: 6px;
  display: flex;
  flex-direction: column;
  color: var(--gs-text-main);
}

.history-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 18px;
  padding: 24px 32px 16px;
  position: relative;
}

/* 标题底部装饰线 */
.history-header::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 32px;
  right: 32px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gs-gold), transparent);
}

.history-heading {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.history-kicker,
.batch-kicker {
  font-family: "Cinzel", "Noto Serif SC", serif;
  font-size: 11px;
  letter-spacing: 0.18em;
  color: var(--gs-gold-dark);
}

.history-title-row,
.batch-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.history-title-row h3 {
  margin: 0;
  font-size: clamp(20px, 2vw, 24px);
  color: var(--gs-text-main);
  font-family: "Cinzel", "Noto Serif SC", serif;
  font-weight: bold;
}

.chat-settings-gear-btn {
  width: 42px;
  height: 42px;
  min-width: 42px;
  min-height: 42px;
  border-radius: 10px;
  border: 1px solid rgba(198, 175, 126, 0.5);
  background: rgba(253, 251, 247, 0.92);
  color: var(--gs-gold-dark, #a87f2e);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: all 0.2s ease;
  pointer-events: auto;
  touch-action: manipulation;
  -webkit-tap-highlight-color: transparent;
  position: relative;
  z-index: 2;
  flex-shrink: 0;
}

.chat-settings-gear-btn i {
  font-size: 16px;
  pointer-events: none;
}

.chat-settings-gear-btn:hover,
.chat-settings-gear-btn:active {
  background: rgba(212, 168, 83, 0.14);
  border-color: rgba(212, 168, 83, 0.65);
  color: var(--gs-gold, #d4a853);
  transform: rotate(18deg) scale(1.04);
}

.history-state-pill,
.batch-status-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 10px;
  border-radius: 2px;
  font-size: 12px;
  font-weight: bold;
  border: 1px solid transparent;
}

.history-subtitle {
  margin: 0;
  max-width: 74ch;
  color: var(--gs-text-sub);
  line-height: 1.6;
  font-size: 13px;
}

.history-actions {
  display: flex;
  align-items: flex-start;
  gap: 8px;
}

.clear-icon-btn,
.close-btn {
  width: 32px;
  height: 32px;
  border-radius: 4px;
  border: 1px solid var(--gs-border);
  background: var(--gs-bg-card);
  color: var(--gs-text-sub);
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}

.clear-icon-btn:hover,
.close-btn:hover {
  background: #eadecd;
  color: var(--gs-text-main);
  border-color: var(--gs-gold);
}

.chat-toggle-icon-btn {
  position: relative;
  width: 32px;
  height: 32px;
  border-radius: 4px;
  border: 1px solid var(--gs-border);
  background: var(--gs-bg-card);
  color: var(--gs-text-sub);
  cursor: pointer;
  transition: all 0.2s;
  display: flex;
  align-items: center;
  justify-content: center;
}
.chat-toggle-icon-btn:hover {
  background: #eadecd;
  color: var(--gs-text-main);
  border-color: var(--gs-gold);
}
.chat-toggle-icon-btn.active {
  background: var(--gs-gold);
  color: #fff;
  border-color: var(--gs-gold-dark);
}
.chat-toggle-icon-btn.active:hover {
  background: var(--gs-gold-dark);
}
.chat-unread-dot {
  position: absolute;
  top: -6px;
  right: -6px;
  min-width: 16px;
  height: 16px;
  padding: 0 4px;
  border-radius: 8px;
  background: var(--tone-error, #cc665a);
  color: #fff;
  font-size: 10px;
  font-weight: 700;
  line-height: 16px;
  text-align: center;
  pointer-events: none;
}

.history-list {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overflow-x: hidden;
  display: flex;
  flex-direction: column;
  gap: 24px;
  padding: 16px 32px 32px;
  overscroll-behavior: contain;
}

/* 滚动条美化 */
.history-list::-webkit-scrollbar,
.task-matrix-shell::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}
.history-list::-webkit-scrollbar-track,
.task-matrix-shell::-webkit-scrollbar-track {
  background: transparent;
}
.history-list::-webkit-scrollbar-thumb,
.task-matrix-shell::-webkit-scrollbar-thumb {
  background: rgba(198, 175, 126, 0.4);
  border-radius: 3px;
}
.history-list::-webkit-scrollbar-thumb:hover,
.task-matrix-shell::-webkit-scrollbar-thumb:hover {
  background: rgba(198, 175, 126, 0.8);
}

.history-day-group {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

/* 修复日期和日志重叠的问题，取消 sticky */
.history-day-title {
  display: flex;
  align-items: center;
  gap: 16px;
  color: var(--gs-gold-dark);
  font-size: 14px;
  font-weight: bold;
  letter-spacing: 0.05em;
  margin: 8px 0;
}
.history-day-title::before,
.history-day-title::after {
  content: "";
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gs-gold-light), transparent);
}

.batch-card {
  position: relative;
  background: var(--gs-bg-card);
  border: 1px solid var(--gs-border);
  border-radius: 4px;
  padding: 20px;
  box-shadow: 0 2px 8px rgba(0,0,0,0.04);
}

.batch-card.latest {
  border-color: var(--gs-gold-light);
  box-shadow: 0 4px 12px rgba(212, 168, 83, 0.1);
}

.batch-ribbon {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
  color: var(--gs-text-sub);
  font-size: 12px;
}

.batch-time {
  font-weight: bold;
  color: var(--gs-text-main);
}

.batch-game-time {
  color: var(--gs-gold-dark);
}

.batch-latest-mark {
  background: rgba(212, 168, 83, 0.1);
  color: var(--gs-gold-dark);
  padding: 2px 8px;
  border-radius: 2px;
  border: 1px solid var(--gs-gold-light);
  font-size: 11px;
}

.batch-head {
  display: flex;
  justify-content: space-between;
  gap: 24px;
  margin-bottom: 20px;
}

.batch-head-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.batch-title {
  margin: 0;
  font-size: 16px;
  color: var(--gs-text-main);
  font-weight: bold;
}

.batch-summary {
  margin: 0;
  color: var(--gs-text-sub);
  line-height: 1.6;
  font-size: 13px;
}

.batch-count-strip {
  display: flex;
  flex-wrap: wrap;
  justify-content: flex-end;
  gap: 8px;
  align-self: flex-start;
}

.count-chip,
.task-metric-chip {
  display: inline-flex;
  align-items: center;
  height: 22px;
  padding: 0 8px;
  border-radius: 2px;
  font-size: 11px;
  border: 1px solid transparent;
}

.task-matrix-shell {
  overflow-x: auto;
  padding-bottom: 8px;
}

.task-matrix {
  min-width: 900px;
  display: grid;
  gap: 12px;
}

.task-matrix-header,
.task-matrix-row {
  display: grid;
  gap: 12px;
}

.matrix-header-cell {
  color: var(--gs-text-sub);
  font-size: 12px;
  font-weight: bold;
  padding: 0 4px;
}

.task-cell {
  min-height: 140px;
  display: flex;
  flex-direction: column;
  gap: 8px;
  padding: 12px;
  border-radius: 4px;
  border: 1px solid var(--gs-border);
  background: var(--gs-bg-paper);
  position: relative;
  transition: all 0.2s ease;
}

.task-cell::before {
  content: '';
  position: absolute;
  top: -1px;
  left: -1px;
  right: -1px;
  height: 3px;
  border-radius: 4px 4px 0 0;
}

.task-cell.status-success::before { background: var(--tone-success); }
.task-cell.status-error::before, .task-cell.status-cancelled::before { background: var(--tone-error); }
.task-cell.status-running::before, .task-cell.status-pending::before { background: var(--tone-warning); }
.task-cell.status-skipped::before { background: var(--tone-muted); }

.task-cell.retryable,
.task-cell.inspectable {
  cursor: pointer;
}
.task-cell.retryable:hover,
.task-cell.inspectable:hover {
  transform: translateY(-2px);
  box-shadow: 0 4px 12px rgba(0,0,0,0.08);
  border-color: var(--gs-gold-light);
}
.task-cell.retryable:focus-visible,
.task-cell.inspectable:focus-visible {
  outline: 2px solid rgba(168, 127, 46, 0.42);
  outline-offset: 2px;
}

.task-cell-top {
  display: flex;
  align-items: center;
  gap: 8px;
}

.task-state-mark {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  background: var(--tone-muted);
}
.task-cell.status-success .task-state-mark { background: var(--tone-success); }
.task-cell.status-error .task-state-mark, .task-cell.status-cancelled .task-state-mark { background: var(--tone-error); }
.task-cell.status-running .task-state-mark, .task-cell.status-pending .task-state-mark { background: var(--tone-warning); }

.task-status-label {
  font-size: 12px;
  font-weight: bold;
  color: var(--gs-text-main);
}

.task-retry-btn {
  margin-left: auto;
  height: 24px;
  padding: 0 8px;
  border-radius: 2px;
  border: 1px solid rgba(204, 102, 90, 0.3);
  background: var(--tone-error-bg);
  color: var(--tone-error);
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  cursor: pointer;
  transition: all 0.2s;
}
.task-retry-btn:hover:not(:disabled) {
  background: rgba(204, 102, 90, 0.15);
}

.task-primary {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 4px;
}

.task-primary-label {
  color: var(--gs-text-sub);
  font-size: 11px;
}

.task-primary-value {
  font-size: 24px;
  font-family: "Cinzel", "Noto Serif SC", serif;
  font-weight: bold;
  line-height: 1;
}

.task-metric-list {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
  margin-top: 4px;
}

.task-metric-list--placeholder {
  opacity: 0.6;
}

.task-detail {
  margin: 0;
  margin-top: auto;
  color: var(--gs-text-sub);
  font-size: 11px;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.task-inspect-overlay {
  position: fixed;
  inset: 0;
  z-index: 10010;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  background: rgba(104, 84, 42, 0.14);
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  pointer-events: auto;
}

.task-inspect-panel {
  width: min(760px, calc(100vw - 36px));
  max-width: calc(100vw - 36px);
  max-height: min(86vh, calc(100vh - 36px));
  border-radius: 4px;
  background: #f4f1ea;
  border: 1px solid rgba(198, 175, 126, 0.58);
  box-shadow:
    0 24px 48px rgba(0, 0, 0, 0.24),
    inset 0 0 0 1px rgba(255, 255, 255, 0.72);
  overflow: hidden;
  position: relative;
}

.task-inspect-panel::before {
  content: '';
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(198, 175, 126, 0.3);
  pointer-events: none;
}

.task-inspect-inner {
  position: relative;
  z-index: 1;
  margin: 6px;
  height: calc(100% - 12px);
  max-height: calc(min(86vh, calc(100vh - 36px)) - 12px);
  display: flex;
  flex-direction: column;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.74), rgba(255, 255, 255, 0.48)),
    #f4f1ea;
  color: var(--gs-text-main);
}

.task-inspect-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  padding: 22px 24px 16px;
  border-bottom: 1px solid rgba(198, 175, 126, 0.28);
}

.task-inspect-heading {
  min-width: 0;
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.task-inspect-title-row {
  display: flex;
  align-items: center;
  gap: 12px;
  flex-wrap: wrap;
}

.task-inspect-title {
  margin: 0;
  font-size: 22px;
  font-family: "Cinzel", "Noto Serif SC", serif;
  font-weight: bold;
  color: var(--gs-text-main);
}

.task-inspect-subtitle {
  margin: 0;
  color: var(--gs-text-sub);
  font-size: 13px;
  line-height: 1.6;
}

.task-inspect-meta {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 14px;
  color: var(--gs-text-sub);
  font-size: 12px;
  line-height: 1.5;
}

.task-inspect-close {
  flex-shrink: 0;
}

.task-inspect-body {
  padding: 18px 24px 24px;
  overflow: auto;
  display: flex;
  flex-direction: column;
  gap: 14px;
}

.task-inspect-summary {
  padding: 12px 14px;
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.56);
  border: 1px solid rgba(198, 175, 126, 0.22);
  color: var(--gs-text-main);
  font-size: 13px;
  line-height: 1.7;
}

.task-inspect-metrics {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.task-inspect-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
}

.task-inspect-label {
  color: var(--gs-gold-dark);
  font-size: 12px;
  font-weight: bold;
  letter-spacing: 0.04em;
}

.task-inspect-content {
  margin: 0;
  padding: 14px 16px;
  border-radius: 4px;
  border: 1px solid rgba(198, 175, 126, 0.24);
  background: rgba(255, 255, 255, 0.62);
  color: var(--gs-text-main);
  font-size: 12px;
  line-height: 1.72;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: "Consolas", "SFMono-Regular", monospace;
  max-height: min(48vh, 460px);
  overflow: auto;
}

/* 独立日志条目 */
.plain-log {
  display: flex;
  align-items: flex-start;
  gap: 16px;
  padding: 12px 16px;
  background: var(--gs-bg-card);
  border: 1px solid var(--gs-border);
  border-radius: 4px;
}

.plain-log-time {
  color: var(--gs-gold-dark);
  font-size: 12px;
  font-weight: bold;
}

.plain-log-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.plain-log-message {
  font-size: 13px;
  color: var(--gs-text-main);
  line-height: 1.5;
}

.plain-log-meta {
  color: var(--gs-text-sub);
  font-size: 11px;
}

.plain-log.type-success .plain-log-message { color: var(--tone-success); }
.plain-log.type-error .plain-log-message { color: var(--tone-error); }
.plain-log.type-warning .plain-log-message { color: var(--tone-warning); }

/* 空状态 */
.empty-history {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 64px 20px;
  border: 1px dashed var(--gs-border-dark);
  border-radius: 4px;
  background: rgba(255, 255, 255, 0.4);
}

.empty-crest {
  width: 48px;
  height: 48px;
  margin-bottom: 16px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: var(--gs-bg-paper);
  border: 1px solid var(--gs-border-dark);
  color: var(--gs-gold-dark);
  font-size: 20px;
}

.empty-title {
  font-size: 16px;
  font-weight: bold;
  color: var(--gs-text-main);
  margin-bottom: 8px;
}

.empty-copy {
  margin: 0;
  color: var(--gs-text-sub);
  font-size: 13px;
  max-width: 280px;
}

/* 状态色体系应用 */
.tone-success { color: var(--tone-success); background: var(--tone-success-bg); border-color: rgba(103, 166, 114, 0.3); }
.tone-error { color: var(--tone-error); background: var(--tone-error-bg); border-color: rgba(204, 102, 90, 0.3); }
.tone-warning { color: var(--tone-warning); background: var(--tone-warning-bg); border-color: rgba(201, 147, 62, 0.3); }
.tone-info { color: var(--tone-info); background: var(--tone-info-bg); border-color: rgba(106, 130, 163, 0.3); }
.tone-muted { color: var(--tone-muted); background: var(--tone-muted-bg); border-color: rgba(163, 152, 135, 0.3); }

.batch-status-badge.status-success, .history-state-pill.tone-success { color: var(--tone-success); background: var(--tone-success-bg); border-color: rgba(103, 166, 114, 0.3); }
.batch-status-badge.status-error, .batch-status-badge.status-cancelled, .history-state-pill.tone-error { color: var(--tone-error); background: var(--tone-error-bg); border-color: rgba(204, 102, 90, 0.3); }
.batch-status-badge.status-running, .batch-status-badge.status-pending, .history-state-pill.tone-warning { color: var(--tone-warning); background: var(--tone-warning-bg); border-color: rgba(201, 147, 62, 0.3); }
.batch-status-badge.status-skipped, .history-state-pill.tone-idle { color: var(--tone-muted); background: var(--tone-muted-bg); border-color: rgba(163, 152, 135, 0.3); }
.batch-status-badge.status-info, .history-state-pill.tone-info { color: var(--tone-info); background: var(--tone-info-bg); border-color: rgba(106, 130, 163, 0.3); }

/* 过渡动画 */
.scroll-log-enter-active, .scroll-log-leave-active { transition: all 0.3s ease; }
.scroll-log-enter-from { opacity: 0; transform: translateX(-16px); }
.scroll-log-leave-to { opacity: 0; transform: translateX(16px); }

.paper-float-enter-active { animation: paper-in 0.3s cubic-bezier(0.2, 0.8, 0.2, 1); }
.paper-float-leave-active { animation: paper-out 0.2s cubic-bezier(0.4, 0, 1, 1); }

@keyframes paper-in {
  0% { opacity: 0; transform: translateY(20px) scale(0.98); }
  100% { opacity: 1; transform: translateY(0) scale(1); }
}
@keyframes paper-out {
  0% { opacity: 1; transform: translateY(0) scale(1); }
  100% { opacity: 0; transform: translateY(10px) scale(0.98); }
}

@media (max-width: 960px) {
  .notification-system { left: 12px; bottom: 12px; width: calc(100vw - 24px); max-width: calc(100vw - 24px); }
  .history-panel { left: 12px; bottom: 74px; width: calc(100vw - 24px); max-width: calc(100vw - 24px); height: min(72vh, calc(100vh - 100px)); max-height: calc(100vh - 100px); }
  .history-header { flex-direction: column; gap: 12px; padding: 20px 20px 12px; }
  .history-header::after { left: 20px; right: 20px; }
  .history-actions { width: 100%; justify-content: flex-end; position: absolute; top: 20px; right: 20px; }
  .history-list { padding: 16px 20px 20px; }
  .batch-head { flex-direction: column; gap: 12px; }
  .batch-count-strip { justify-content: flex-start; }
}

@media (max-width: 640px) {
  .notification-container { margin-bottom: 70px; }
  .log-message { width: 100%; font-size: 13px; }
  .task-matrix { min-width: 800px; }
}
</style>