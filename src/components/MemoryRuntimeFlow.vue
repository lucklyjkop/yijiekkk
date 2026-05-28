<template>
  <section class="memory-runtime-flow" :class="{ 'is-empty': normalizedStages.length === 0 }">
    <div class="flow-stageboard">
      <div class="flow-stageboard-head">
        <div class="flow-title-group">
          <span class="flow-kicker">运行主链</span>
          <h3 class="flow-title">发送前记忆编排流程</h3>
          <p class="flow-subtitle">
            {{ sourceLabel || '基于最近一次发送链或当前编译预览生成' }}
            <template v-if="formattedSavedAt">｜{{ formattedSavedAt }}</template>
          </p>
        </div>

        <div class="flow-legend" v-if="normalizedStages.length > 0">
          <span class="legend-item is-success"><i></i> 已完成</span>
          <span class="legend-item is-fallback"><i></i> 本地回退</span>
          <span class="legend-item is-suggestion"><i></i> 建议触发</span>
          <span class="legend-item is-idle"><i></i> 未触发</span>
        </div>
      </div>

      <div v-if="normalizedStages.length > 0" class="flow-visual-shell">
        <div class="flow-canvas" ref="canvasWrapper">
          <div class="flow-canvas-scaler" :style="scalerStyle">
            <svg class="flow-links" viewBox="0 0 1000 560" preserveAspectRatio="none" aria-hidden="true">
            <defs>
              <linearGradient id="runtime-flow-line-gradient" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stop-color="rgba(105, 155, 255, 0.2)" />
                <stop offset="45%" stop-color="rgba(180, 126, 242, 0.55)" />
                <stop offset="100%" stop-color="rgba(228, 181, 98, 0.28)" />
              </linearGradient>
              <filter id="runtime-flow-glow" x="-40%" y="-40%" width="180%" height="180%">
                <feGaussianBlur stdDeviation="5" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
            </defs>

            <path
              v-for="link in activeLinks"
              :key="link.id"
              class="flow-link-base"
              :class="`is-${link.state}`"
              :d="link.d"
              :style="link.style"
            />
            <path
              v-for="link in branchLinks"
              :key="link.id"
              class="flow-link-branch"
              :class="`is-${link.state}`"
              :d="link.d"
              :style="link.style"
            />
            <path
              v-for="link in animatedLinks"
              :key="`${link.id}-animated`"
              class="flow-link-animated"
              :class="`is-${link.state}`"
              :d="link.d"
              :style="link.style"
              filter="url(#runtime-flow-glow)"
            />
            <path
              v-for="link in animatedBranchLinks"
              :key="`${link.id}-animated`"
              class="flow-link-branch-animated"
              :class="`is-${link.state}`"
              :d="link.d"
              :style="link.style"
              filter="url(#runtime-flow-glow)"
            />
          </svg>

          <div class="flow-aux-layer">
            <component
              v-for="node in auxiliaryNodes"
              :is="node.interactive ? 'button' : 'div'"
              :key="node.id"
              :type="node.interactive ? 'button' : undefined"
              class="flow-aux-node"
              :class="[
                `is-${node.status}`,
                {
                  'is-active': isAuxNodeActive(node.id),
                  'is-clickable': node.interactive
                }
              ]"
              :style="node.nodeStyle"
              :aria-label="node.interactive ? `查看${node.label}详情` : undefined"
              @click="handleAuxNodeClick(node.id)"
            >
              <span class="flow-aux-halo"></span>
              <span class="flow-aux-icon">
                <i :class="node.icon"></i>
              </span>
              <span class="flow-aux-label">{{ node.label }}</span>
            </component>
          </div>

          <div class="flow-node-layer">
            <button
              v-for="stage in normalizedStages"
              :key="stage.id"
              type="button"
              class="flow-node"
              :class="[`is-${stage.status}`, { 'is-active': stage.id === activeStageId }]"
              :style="stage.nodeStyle"
              @click="handleNodeClick(stage.id)"
            >
              <span
                v-if="stage.durationMs != null && stage.durationMs >= 0"
                class="flow-node-timing"
                :class="{ 'is-slow': stage.durationMs > 3000, 'is-medium': stage.durationMs > 1000 && stage.durationMs <= 3000 }"
              >
                <i class="fas fa-clock"></i>
                {{ formatDuration(stage.durationMs) }}
              </span>
              <span class="flow-node-halo"></span>
              <span class="flow-node-icon">
                <i :class="stage.icon"></i>
              </span>
              <span class="flow-node-copy">
                <span class="flow-node-label">{{ stage.label }}</span>
                <span class="flow-node-caption">{{ stage.caption || stage.statusLabel }}</span>
              </span>
            </button>
          </div>
          </div>
        </div>
      </div>

      <div v-else class="flow-empty-state">
        {{ emptyText || '暂无运行主链数据，可先执行一次发送或点击"刷新编译"。' }}
      </div>
    </div>

    <!-- 节点详情浮层 -->
    <Teleport to="body">
      <Transition name="flow-modal">
        <div v-if="detailOpen && selectedDetail" class="flow-detail-overlay" @click.self="closeDetail">
          <aside class="flow-detail-panel">
            <button type="button" class="flow-detail-close" @click="closeDetail" aria-label="关闭">
              <i class="fas fa-times"></i>
            </button>

            <div class="flow-detail-header">
              <div class="flow-detail-title-group">
                <span class="flow-detail-kicker">{{ selectedDetail.kicker || '运行节点' }}</span>
                <h4 class="flow-detail-title">{{ selectedDetail.label }}</h4>
                <p class="flow-detail-desc">{{ selectedDetail.description || selectedDetail.caption || '暂无详细说明。' }}</p>
              </div>
              <span class="flow-detail-status" :class="`is-${selectedDetail.status}`">{{ selectedDetail.statusLabel }}</span>
            </div>

            <div class="flow-detail-body">
              <div v-if="selectedDetail.chips && selectedDetail.chips.length" class="flow-chip-list">
                <span
                  v-for="chip in selectedDetail.chips"
                  :key="`${selectedDetail.id}-${chip}`"
                  class="flow-chip"
                >
                  {{ chip }}
                </span>
              </div>

              <div v-if="selectedDetail.metrics && selectedDetail.metrics.length" class="flow-metric-grid">
                <div
                  v-for="item in selectedDetail.metrics"
                  :key="`${selectedDetail.id}-${item.label}`"
                  class="flow-metric-card"
                >
                  <span>{{ item.label }}</span>
                  <strong>{{ item.value }}</strong>
                </div>
              </div>

              <div v-if="selectedDetail.summary" class="flow-detail-summary">
                {{ selectedDetail.summary }}
              </div>

              <template v-for="block in selectedDetail.blocks || []" :key="`${selectedDetail.id}-${block.label}`">
                <details
                  v-if="block.collapsible === true"
                  class="flow-detail-block is-collapsible"
                  :class="`tone-${block.tone || 'default'}`"
                  :open="block.defaultOpen === true"
                >
                  <summary class="flow-detail-block-toggle">
                    <span class="flow-detail-block-label">{{ block.label }}</span>
                    <span class="flow-detail-block-hint">{{ block.summary || '点击展开查看完整内容' }}</span>
                  </summary>
                  <pre class="flow-detail-block-content">{{ block.content || '—' }}</pre>
                </details>
                <div
                  v-else
                  class="flow-detail-block"
                  :class="`tone-${block.tone || 'default'}`"
                >
                  <div class="flow-detail-block-label">{{ block.label }}</div>
                  <pre class="flow-detail-block-content">{{ block.content || '—' }}</pre>
                </div>
              </template>
            </div>
          </aside>
        </div>
      </Transition>
    </Teleport>
  </section>
</template>

<script setup>
import { computed, ref, onMounted, onUnmounted } from 'vue'

const props = defineProps({
  stages: {
    type: Array,
    default: () => []
  },
  activeStageId: {
    type: String,
    default: ''
  },
  sourceLabel: {
    type: String,
    default: ''
  },
  savedAt: {
    type: [Number, String],
    default: 0
  },
  emptyText: {
    type: String,
    default: ''
  },
  auxiliaryDetails: {
    type: Object,
    default: () => ({})
  },
  simpleMode: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['select-stage'])

const detailOpen = ref(false)
const detailTarget = ref({ type: 'stage', id: '' })

function openDetail(type, id) {
  detailTarget.value = {
    type: String(type || 'stage'),
    id: String(id || '').trim()
  }
  detailOpen.value = true
}

function handleNodeClick(stageId) {
  emit('select-stage', stageId)
  openDetail('stage', stageId)
}

function handleAuxNodeClick(nodeId) {
  const target = auxiliaryNodes.value.find(node => node.id === nodeId)
  if (!target?.interactive) return
  openDetail('aux', nodeId)
}

function isAuxNodeActive(nodeId) {
  return detailOpen.value
    && detailTarget.value?.type === 'aux'
    && detailTarget.value?.id === nodeId
}

function closeDetail() {
  detailOpen.value = false
}

const canvasWrapper = ref(null)
const scale = ref(1)
let resizeObserver = null

function updateScale() {
  if (canvasWrapper.value) {
    const width = canvasWrapper.value.clientWidth
    scale.value = width / 1000
  }
}

onMounted(() => {
  updateScale()
  if (window.ResizeObserver && canvasWrapper.value) {
    resizeObserver = new ResizeObserver(updateScale)
    resizeObserver.observe(canvasWrapper.value)
  } else {
    window.addEventListener('resize', updateScale)
  }
})

onUnmounted(() => {
  if (resizeObserver) {
    if (canvasWrapper.value) {
      resizeObserver.unobserve(canvasWrapper.value)
    }
    resizeObserver.disconnect()
  } else {
    window.removeEventListener('resize', updateScale)
  }
})

const scalerStyle = computed(() => ({
  transform: `scale(${scale.value})`,
  transformOrigin: 'top left',
  width: '1000px',
  height: '560px'
}))

const DESKTOP_POSITIONS = {
  input: { x: 10.5, y: 56 },
  compile: { x: 27.5, y: 79 },
  rewrite: { x: 42, y: 24 },
  vector: { x: 60.5, y: 24 },
  planner: { x: 77.5, y: 58 },
  output: { x: 89.5, y: 79 }
}

const AUXILIARY_POSITIONS = {
  window: { x: 18.5, y: 66 },
  rerank: { x: 35, y: 58.5 },
  semantic: { x: 51, y: 15 },
  history: { x: 68.5, y: 42 },
  inject: { x: 84.5, y: 68.5 }
}

const NODE_THEME_MAP = {
  input: { rgb: '108,166,255' },
  window: { rgb: '129,170,255' },
  compile: { rgb: '78,221,241' },
  rerank: { rgb: '90,211,184' },
  rewrite: { rgb: '180,128,255' },
  semantic: { rgb: '132,152,255' },
  vector: { rgb: '244,183,98' },
  history: { rgb: '241,126,188' },
  planner: { rgb: '110,209,150' },
  inject: { rgb: '99,220,255' },
  output: { rgb: '133,225,118' }
}

const FULL_FLOW_PATH_SEQUENCE = ['input', 'window', 'compile', 'rerank', 'rewrite', 'semantic', 'vector', 'history', 'planner', 'inject', 'output']
const SIMPLE_FLOW_PATH_SEQUENCE = ['input', 'window', 'compile', 'history', 'planner', 'inject', 'output']

const DEFAULT_ICONS = {
  input: 'fas fa-comments',
  compile: 'fas fa-brain',
  rewrite: 'fas fa-wand-magic-sparkles',
  vector: 'fas fa-database',
  planner: 'fas fa-diagram-project',
  output: 'fas fa-scroll'
}

const STAGE_ORDER = ['input', 'compile', 'rewrite', 'vector', 'planner', 'output']
const SIMPLE_STAGE_ORDER = ['input', 'compile', 'planner', 'output']

function getStageMetricValue(stage, label) {
  if (!stage || !Array.isArray(stage.metrics)) return ''
  const target = String(label || '').trim()
  const match = stage.metrics.find(item => String(item?.label || '').trim() === target)
  return match?.value ?? ''
}

function hasStageChip(stage, keyword) {
  if (!stage || !Array.isArray(stage.chips)) return false
  return stage.chips.some(chip => String(chip || '').includes(keyword))
}

function parseNumericValue(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value
  const match = String(value ?? '').match(/-?\d+(?:\.\d+)?/)
  return match ? Number(match[0]) : 0
}

function getNodeThemeRgb(id) {
  return NODE_THEME_MAP[id]?.rgb || '145,150,170'
}

function buildNodeThemeVars(id, type = 'main') {
  const rgb = getNodeThemeRgb(id)
  return {
    '--node-rgb': rgb,
    '--node-size': type === 'aux' ? '42px' : '64px'
  }
}

function buildLinkStyle(fromId, toId) {
  return {
    '--link-rgb-from': getNodeThemeRgb(fromId),
    '--link-rgb-to': getNodeThemeRgb(toId),
    '--link-rgb': getNodeThemeRgb(toId)
  }
}

const AUXILIARY_NODE_TEMPLATES = [
  {
    id: 'window',
    before: 'input',
    after: 'compile',
    label: '近场窗口',
    icon: 'fas fa-window-maximize',
    resolveStatus(stageMap) {
      return stageMap.input?.status || 'idle'
    }
  },
  {
    id: 'rerank',
    before: 'compile',
    after: 'rewrite',
    label: '对象精排',
    icon: 'fas fa-layer-group',
    resolveStatus(stageMap) {
      const value = String(getStageMetricValue(stageMap.compile, '对象候选精排') || '')
      if (value.includes('已触发')) return 'success'
      if (value.includes('未触发')) return 'idle'
      return stageMap.compile?.status || 'idle'
    }
  },
  {
    id: 'semantic',
    before: 'rewrite',
    after: 'vector',
    label: '语义分析',
    icon: 'fas fa-wave-square',
    resolveStatus(stageMap) {
      if (hasStageChip(stageMap.rewrite, '语义检索分析')) return 'success'
      if (String(stageMap.rewrite?.status || '') === 'suggestion') return 'suggestion'
      return 'idle'
    }
  },
  {
    id: 'history',
    before: 'vector',
    after: 'planner',
    label: '历史候选',
    icon: 'fas fa-book-open',
    resolveStatus(stageMap) {
      const candidateCount = parseNumericValue(
        getStageMetricValue(stageMap.planner, '联合候选') ||
        getStageMetricValue(stageMap.planner, '候选数')
      )
      if (candidateCount > 0) return stageMap.planner?.status === 'idle' ? 'success' : (stageMap.planner?.status || 'success')
      if (stageMap.vector?.status === 'success') return 'suggestion'
      return stageMap.planner?.status || 'idle'
    }
  },
  {
    id: 'inject',
    before: 'planner',
    after: 'output',
    label: '主链注入',
    icon: 'fas fa-arrow-right',
    resolveStatus(stageMap) {
      return stageMap.output?.status || stageMap.planner?.status || 'idle'
    }
  }
]

const normalizedStages = computed(() => {
  const safeStages = Array.isArray(props.stages) ? props.stages : []
  const activeOrder = props.simpleMode ? SIMPLE_STAGE_ORDER : STAGE_ORDER
  return safeStages
    .filter(stage => stage && typeof stage === 'object' && typeof stage.id === 'string')
    .filter(stage => activeOrder.includes(stage.id))
    .sort((left, right) => {
      return activeOrder.indexOf(left.id) - activeOrder.indexOf(right.id)
    })
    .map((stage, index) => {
      const position = DESKTOP_POSITIONS[stage.id] || {
        x: 12 + index * 14,
        y: index % 2 === 0 ? 30 : 68
      }

      return {
        ...stage,
        icon: stage.icon || DEFAULT_ICONS[stage.id] || 'fas fa-circle',
        status: stage.status || 'idle',
        statusLabel: stage.statusLabel || '未触发',
        kicker: stage.kicker || '运行节点',
        chips: Array.isArray(stage.chips) ? stage.chips.filter(Boolean) : [],
        metrics: Array.isArray(stage.metrics) ? stage.metrics.filter(item => item && item.label) : [],
        blocks: Array.isArray(stage.blocks) ? stage.blocks.filter(item => item && item.label) : [],
        nodeStyle: {
          '--node-x': `${position.x}%`,
          '--node-y': `${position.y}%`,
          ...buildNodeThemeVars(stage.id, 'main')
        }
      }
    })
})

const stageMap = computed(() => {
  return normalizedStages.value.reduce((result, stage) => {
    result[stage.id] = stage
    return result
  }, {})
})

const auxiliaryNodes = computed(() => {
  const templates = props.simpleMode
    ? AUXILIARY_NODE_TEMPLATES.filter(node => ['window', 'history', 'inject'].includes(node.id))
    : AUXILIARY_NODE_TEMPLATES

  return templates.map((node) => {
    const position = AUXILIARY_POSITIONS[node.id] || { x: 50, y: 50 }
    const status = typeof node.resolveStatus === 'function'
      ? node.resolveStatus(stageMap.value)
      : 'idle'

    const detail = props.auxiliaryDetails?.[node.id]
    return {
      ...node,
      status,
      interactive: Boolean(detail && typeof detail === 'object'),
      nodeStyle: {
        '--aux-x': `${position.x}%`,
        '--aux-y': `${position.y}%`,
        ...buildNodeThemeVars(node.id, 'aux')
      }
    }
  })
})

const selectedStage = computed(() => {
  if (normalizedStages.value.length === 0) return null
  return normalizedStages.value.find(stage => stage.id === props.activeStageId) || normalizedStages.value[0]
})

function formatStatusLabel(status = 'idle') {
  const normalized = String(status || 'idle')
  if (normalized === 'success' || normalized === 'active') return '已完成'
  if (normalized === 'fallback') return '本地回退'
  if (normalized === 'suggestion') return '建议触发'
  if (normalized === 'error') return '异常'
  return '未触发'
}

function normalizeDetailEntry(entry, fallback = {}) {
  const safeEntry = entry && typeof entry === 'object' && !Array.isArray(entry)
    ? entry
    : null
  if (!safeEntry && !fallback) return null

  const merged = {
    ...(fallback && typeof fallback === 'object' ? fallback : {}),
    ...(safeEntry || {})
  }

  return {
    ...merged,
    id: String(merged.id || fallback?.id || ''),
    label: merged.label || fallback?.label || '未命名节点',
    status: merged.status || fallback?.status || 'idle',
    statusLabel: merged.statusLabel || fallback?.statusLabel || formatStatusLabel(merged.status || fallback?.status || 'idle'),
    kicker: merged.kicker || fallback?.kicker || '运行节点',
    chips: Array.isArray(merged.chips) ? merged.chips.filter(Boolean) : [],
    metrics: Array.isArray(merged.metrics) ? merged.metrics.filter(item => item && item.label) : [],
    blocks: Array.isArray(merged.blocks) ? merged.blocks.filter(item => item && item.label) : []
  }
}

const selectedDetail = computed(() => {
  const targetType = String(detailTarget.value?.type || 'stage')
  const targetId = String(detailTarget.value?.id || '').trim()

  if (targetType === 'aux' && targetId) {
    const detail = props.auxiliaryDetails?.[targetId]
    const auxNode = auxiliaryNodes.value.find(node => node.id === targetId)
    if (detail && typeof detail === 'object') {
      return normalizeDetailEntry(detail, {
        id: targetId,
        label: auxNode?.label || targetId,
        status: auxNode?.status || 'idle',
        kicker: '桥接子节点'
      })
    }
  }

  if (targetId) {
    const detailStage = normalizedStages.value.find(stage => stage.id === targetId)
    if (detailStage) return normalizeDetailEntry(detailStage)
  }

  return normalizeDetailEntry(selectedStage.value)
})

function formatDateTime(value) {
  const timestamp = Number(value)
  if (!Number.isFinite(timestamp) || timestamp <= 0) return ''
  return new Date(timestamp).toLocaleString('zh-CN', { hour12: false })
}

const formattedSavedAt = computed(() => formatDateTime(props.savedAt))

function formatDuration(ms) {
  if (ms == null || ms < 0) return ''
  if (ms < 1000) return `${Math.round(ms)}ms`
  if (ms < 10000) return `${(ms / 1000).toFixed(1)}s`
  return `${Math.round(ms / 1000)}s`
}

function resolveLinkState(stage) {
  const status = String(stage?.status || 'idle')
  if (status === 'success' || status === 'active') return 'success'
  if (status === 'fallback') return 'fallback'
  if (status === 'suggestion') return 'suggestion'
  if (status === 'error') return 'error'
  return 'idle'
}

function resolveFlowPosition(id) {
  return DESKTOP_POSITIONS[id] || AUXILIARY_POSITIONS[id] || null
}

function buildPath(from, to, curveFactor = 0.42) {
  const start = resolveFlowPosition(from)
  const end = resolveFlowPosition(to)
  if (!start || !end) return ''
  const startX = start.x * 10
  const startY = start.y * 5.6
  const endX = end.x * 10
  const endY = end.y * 5.6
  const deltaX = endX - startX
  const curve = Math.max(46, Math.abs(deltaX) * curveFactor)

  return `M ${startX} ${startY} C ${startX + curve} ${startY}, ${endX - curve} ${endY}, ${endX} ${endY}`
}

function resolveFlowNodeStatus(id) {
  if (stageMap.value[id]) {
    return resolveLinkState(stageMap.value[id])
  }
  const auxNode = auxiliaryNodes.value.find(node => node.id === id)
  return auxNode?.status || 'idle'
}

const activeLinks = computed(() => {
  const sequence = props.simpleMode ? SIMPLE_FLOW_PATH_SEQUENCE : FULL_FLOW_PATH_SEQUENCE
  return sequence.slice(1).map((toId, index) => {
    const fromId = sequence[index]
    const state = resolveFlowNodeStatus(toId)
    return {
      id: `${fromId}-${toId}`,
      d: buildPath(fromId, toId, 0.32),
      state,
      style: buildLinkStyle(fromId, toId)
    }
  })
})

const branchLinks = computed(() => [])

const animatedLinks = computed(() => {
  return activeLinks.value.filter(link => ['success', 'fallback', 'suggestion'].includes(link.state))
})

const animatedBranchLinks = computed(() => [])
</script>

<style scoped>
.memory-runtime-flow {
  min-width: 0;
}

.flow-stageboard {
  position: relative;
  border-radius: 22px;
  border: 1px solid rgba(212, 168, 83, 0.12);
  background:
    radial-gradient(circle at 14% 18%, rgba(93, 135, 235, 0.16), transparent 26%),
    radial-gradient(circle at 78% 18%, rgba(149, 98, 215, 0.14), transparent 24%),
    radial-gradient(circle at 86% 78%, rgba(77, 176, 142, 0.12), transparent 22%),
    linear-gradient(180deg, rgba(24, 23, 32, 0.96), rgba(13, 14, 22, 0.98));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.025),
    0 26px 56px rgba(0, 0, 0, 0.28);
  overflow: hidden;
}

.flow-stageboard::before {
  content: '';
  position: absolute;
  inset: 1px;
  border-radius: 21px;
  pointer-events: none;
  background:
    linear-gradient(135deg, rgba(255, 255, 255, 0.025), transparent 24%),
    linear-gradient(315deg, rgba(212, 168, 83, 0.04), transparent 38%);
}

.flow-stageboard-head {
  position: relative;
  z-index: 1;
  display: flex;
  justify-content: space-between;
  gap: 18px;
  align-items: flex-start;
  padding: 22px 24px 0;
}

.flow-title-group {
  min-width: 0;
}

.flow-kicker {
  display: inline-flex;
  align-items: center;
  padding: 5px 11px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.12);
  border: 1px solid rgba(212, 168, 83, 0.2);
  color: #f0d89a;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.8px;
}

.flow-title {
  margin: 12px 0 0;
  color: rgba(252, 248, 238, 0.96);
  font-size: clamp(22px, 2vw, 28px);
  line-height: 1.15;
  font-weight: 700;
  letter-spacing: 0.6px;
}

.flow-subtitle {
  margin: 10px 0 0;
  color: rgba(226, 219, 204, 0.65);
  font-size: 12px;
  line-height: 1.7;
}

.flow-legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 10px;
  justify-content: flex-end;
  max-width: 360px;
}

.legend-item {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  color: rgba(226, 219, 204, 0.7);
  font-size: 11px;
}

.legend-item i {
  width: 8px;
  height: 8px;
  border-radius: 50%;
  display: inline-block;
  box-shadow: 0 0 10px currentColor;
}

.legend-item.is-success i {
  color: #69a8ff;
  background: currentColor;
}

.legend-item.is-fallback i {
  color: #d9a85f;
  background: currentColor;
}

.legend-item.is-suggestion i {
  color: #bf8cff;
  background: currentColor;
}

.legend-item.is-idle i {
  color: rgba(226, 219, 204, 0.38);
  background: currentColor;
}

.flow-visual-shell {
  position: relative;
  z-index: 1;
  padding: 20px 24px 24px;
}

.flow-canvas {
  position: relative;
  width: 100%;
  aspect-ratio: 1000 / 560;
  border-radius: 20px;
  background:
    linear-gradient(180deg, rgba(255, 255, 255, 0.025), rgba(255, 255, 255, 0.012)),
    rgba(11, 12, 19, 0.48);
  border: 1px solid rgba(255, 255, 255, 0.05);
  overflow: hidden;
}

.flow-canvas-scaler {
  position: absolute;
  top: 0;
  left: 0;
  width: 1000px;
  height: 560px;
  transform-origin: top left;
}

.flow-canvas::before {
  content: '';
  position: absolute;
  inset: 0;
  background:
    linear-gradient(120deg, rgba(255, 255, 255, 0.018), transparent 24%),
    linear-gradient(180deg, rgba(212, 168, 83, 0.04), transparent 30%);
  pointer-events: none;
}

.flow-links {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
}

.flow-link-base,
.flow-link-animated,
.flow-link-branch,
.flow-link-branch-animated {
  fill: none;
  stroke-linecap: round;
  stroke-linejoin: round;
}

.flow-link-base {
  stroke-width: 4;
  stroke: rgba(var(--link-rgb), 0.28);
  opacity: 0.56;
}

.flow-link-base.is-idle {
  opacity: 0.12;
}

.flow-link-base.is-success {
  opacity: 0.62;
}

.flow-link-base.is-fallback {
  opacity: 0.5;
  stroke-dasharray: 4 12;
}

.flow-link-base.is-suggestion {
  opacity: 0.42;
}

.flow-link-base.is-error {
  opacity: 0.36;
  stroke: rgba(219, 126, 126, 0.58);
}

.flow-link-animated {
  stroke-width: 3.2;
  stroke: rgba(var(--link-rgb), 0.92);
  stroke-dasharray: 12 18;
  animation: runtime-flow-move 4.2s linear infinite;
  opacity: 0.96;
}

.flow-link-animated.is-fallback {
  opacity: 0.84;
}

.flow-link-animated.is-suggestion {
  opacity: 0.76;
}

.flow-link-animated.is-error {
  stroke: rgba(236, 127, 127, 0.92);
}

.flow-link-branch {
  stroke-width: 2.2;
  stroke: rgba(var(--link-rgb), 0.22);
  opacity: 0.18;
}

.flow-link-branch.is-success {
  opacity: 0.32;
}

.flow-link-branch.is-fallback {
  opacity: 0.28;
}

.flow-link-branch.is-suggestion {
  opacity: 0.24;
}

.flow-link-branch.is-error {
  opacity: 0.22;
  stroke: rgba(219, 126, 126, 0.4);
}

.flow-link-branch-animated {
  stroke-width: 1.8;
  stroke: rgba(var(--link-rgb), 0.74);
  stroke-dasharray: 7 12;
  animation: runtime-flow-move 5.4s linear infinite;
  opacity: 0.62;
}

.flow-aux-layer,
.flow-node-layer {
  position: absolute;
  inset: 0;
}

.flow-aux-layer {
  z-index: 3;
  pointer-events: none;
}

.flow-node-layer {
  z-index: 2;
}

.flow-aux-node {
  position: absolute;
  left: var(--aux-x);
  top: var(--aux-y);
  transform: translate(-50%, -50%);
  width: 82px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  border: none;
  background: transparent;
  padding: 0;
  font: inherit;
  cursor: default;
  pointer-events: none;
  transition: transform 0.28s ease, filter 0.28s ease;
}

.flow-aux-node.is-clickable {
  pointer-events: auto;
  cursor: pointer;
}

.flow-aux-node.is-clickable:hover,
.flow-aux-node.is-active {
  transform: translate(-50%, -53%);
  filter: brightness(1.14);
}

.flow-aux-node.is-clickable:focus-visible {
  outline: none;
}

.flow-aux-node.is-clickable:hover .flow-aux-icon,
.flow-aux-node.is-active .flow-aux-icon,
.flow-aux-node.is-clickable:focus-visible .flow-aux-icon {
  border-color: rgba(var(--node-rgb), 0.44);
  box-shadow:
    inset 0 0 0 1px rgba(var(--node-rgb), 0.12),
    0 0 20px rgba(var(--node-rgb), 0.18),
    0 10px 22px rgba(0, 0, 0, 0.28);
}

.flow-aux-halo {
  position: absolute;
  top: -5px;
  left: 50%;
  transform: translateX(-50%);
  width: 58px;
  height: 58px;
  border-radius: 16px;
  opacity: 0.38;
  filter: blur(16px);
}

.flow-aux-icon,
.flow-aux-label {
  position: relative;
  z-index: 1;
}

.flow-aux-icon {
  width: 42px;
  height: 42px;
  border-radius: 12px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  background: rgba(13, 15, 25, 0.8);
  border: 1px solid rgba(var(--node-rgb), 0.24);
  color: rgba(var(--node-rgb), 0.88);
  font-size: 14px;
  box-shadow:
    inset 0 0 0 1px rgba(var(--node-rgb), 0.08),
    0 0 16px rgba(var(--node-rgb), 0.12),
    0 8px 18px rgba(0, 0, 0, 0.24);
}

.flow-aux-label {
  margin-top: 8px;
  color: rgba(var(--node-rgb), 0.82);
  font-size: 10px;
  line-height: 1.35;
  letter-spacing: 0.3px;
}

.flow-node {
  position: absolute;
  left: var(--node-x);
  top: var(--node-y);
  transform: translate(-50%, -50%);
  width: 100px;
  display: flex;
  flex-direction: column;
  align-items: center;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  text-align: center;
  color: rgba(252, 248, 238, 0.96);
  transition: transform 0.28s ease, filter 0.28s ease;
}

.flow-node-timing {
  position: relative;
  z-index: 2;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  margin-bottom: 6px;
  border-radius: 999px;
  background: rgba(var(--node-rgb), 0.12);
  border: 1px solid rgba(var(--node-rgb), 0.22);
  color: rgba(var(--node-rgb), 0.92);
  font-size: 10px;
  font-weight: 600;
  letter-spacing: 0.3px;
  line-height: 1;
  white-space: nowrap;
  backdrop-filter: blur(6px);
  -webkit-backdrop-filter: blur(6px);
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.18);
  animation: flow-timing-fade-in 0.4s ease both;
}

.flow-node-timing i {
  font-size: 8px;
  opacity: 0.78;
}

.flow-node-timing.is-medium {
  background: rgba(244, 183, 98, 0.14);
  border-color: rgba(244, 183, 98, 0.28);
  color: rgba(244, 193, 118, 0.95);
}

.flow-node-timing.is-slow {
  background: rgba(219, 126, 126, 0.14);
  border-color: rgba(219, 126, 126, 0.28);
  color: rgba(240, 145, 145, 0.95);
}

@keyframes flow-timing-fade-in {
  from {
    opacity: 0;
    transform: translateY(4px) scale(0.92);
  }
  to {
    opacity: 1;
    transform: translateY(0) scale(1);
  }
}

.flow-node:hover,
.flow-node.is-active {
  transform: translate(-50%, -52%);
  filter: brightness(1.15);
}

.flow-node-halo {
  position: absolute;
  top: -8px;
  left: 50%;
  transform: translateX(-50%);
  width: 90px;
  height: 90px;
  border-radius: 20px;
  pointer-events: none;
  opacity: 0.6;
  filter: blur(20px);
  transition: opacity 0.28s ease, transform 0.28s ease;
}

.flow-node-icon,
.flow-node-copy {
  position: relative;
  z-index: 1;
}

.flow-node-icon {
  width: 64px;
  height: 64px;
  border-radius: 16px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  color: rgb(var(--node-rgb));
  background: rgba(15, 16, 25, 0.84);
  border: 1px solid rgba(var(--node-rgb), 0.34);
  font-size: 24px;
  box-shadow:
    inset 0 0 0 1px rgba(var(--node-rgb), 0.1),
    0 0 24px rgba(var(--node-rgb), 0.14),
    0 10px 24px rgba(0, 0, 0, 0.3);
  transition: border-color 0.28s, box-shadow 0.28s, color 0.28s;
}

.flow-node.is-active .flow-node-icon {
  border-color: rgba(var(--node-rgb), 0.58);
  box-shadow:
    inset 0 0 0 1px rgba(var(--node-rgb), 0.18),
    0 0 28px rgba(var(--node-rgb), 0.22),
    0 14px 32px rgba(0, 0, 0, 0.4);
}

.flow-node-copy {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin-top: 14px;
  align-items: center;
  width: 140px; /* 允许文字超出图标宽度 */
}

.flow-node-label {
  font-size: 15px;
  font-weight: 700;
  line-height: 1.2;
  letter-spacing: 0.5px;
  text-shadow: 0 0 18px rgba(var(--node-rgb), 0.18);
}

.flow-node-caption {
  color: rgba(var(--node-rgb), 0.78);
  font-size: 11px;
  line-height: 1.4;
}

/* 颜色状态映射 */
.flow-aux-node.is-success .flow-aux-halo,
.flow-node.is-success .flow-node-halo {
  background: radial-gradient(circle, rgba(var(--node-rgb), 0.6), transparent 70%);
  opacity: 0.74;
}

.flow-detail-status.is-success {
  background: rgba(88, 153, 255, 0.16);
  border-color: rgba(88, 153, 255, 0.24);
}

.flow-aux-node.is-fallback .flow-aux-halo,
.flow-node.is-fallback .flow-node-halo {
  background: radial-gradient(circle, rgba(var(--node-rgb), 0.48), transparent 70%);
  opacity: 0.56;
}

.flow-aux-node.is-fallback .flow-aux-icon,
.flow-node.is-fallback .flow-node-icon {
  filter: saturate(0.9) brightness(0.96);
}

.flow-detail-status.is-fallback {
  background: rgba(219, 165, 88, 0.16);
  border-color: rgba(219, 165, 88, 0.24);
}

.flow-aux-node.is-suggestion .flow-aux-halo,
.flow-node.is-suggestion .flow-node-halo {
  background: radial-gradient(circle, rgba(var(--node-rgb), 0.5), transparent 70%);
  opacity: 0.6;
}

.flow-aux-node.is-suggestion .flow-aux-icon,
.flow-node.is-suggestion .flow-node-icon {
  filter: saturate(1.08) brightness(1.04);
}

.flow-detail-status.is-suggestion {
  background: rgba(178, 124, 242, 0.16);
  border-color: rgba(178, 124, 242, 0.24);
}

.flow-aux-node.is-idle .flow-aux-halo,
.flow-node.is-idle .flow-node-halo {
  background: radial-gradient(circle, rgba(var(--node-rgb), 0.18), transparent 68%);
  opacity: 0.18;
}

.flow-aux-node.is-idle .flow-aux-icon,
.flow-node.is-idle .flow-node-icon {
  border-color: rgba(var(--node-rgb), 0.14);
  color: rgba(var(--node-rgb), 0.42);
  box-shadow:
    inset 0 0 0 1px rgba(var(--node-rgb), 0.04),
    0 8px 18px rgba(0, 0, 0, 0.18);
}

.flow-detail-status.is-idle {
  background: rgba(145, 150, 170, 0.12);
  border-color: rgba(145, 150, 170, 0.18);
}

.flow-aux-node.is-error .flow-aux-halo,
.flow-node.is-error .flow-node-halo {
  background: radial-gradient(circle, rgba(217, 108, 108, 0.5), transparent 70%);
  opacity: 0.66;
}

.flow-aux-node.is-error .flow-aux-icon,
.flow-node.is-error .flow-node-icon {
  border-color: rgba(217, 108, 108, 0.4);
  color: rgb(240, 137, 137);
  box-shadow:
    inset 0 0 0 1px rgba(217, 108, 108, 0.1),
    0 0 15px rgba(217, 108, 108, 0.2),
    0 10px 24px rgba(0, 0, 0, 0.3);
}

.flow-detail-status.is-error {
  background: rgba(217, 108, 108, 0.15);
  border-color: rgba(217, 108, 108, 0.24);
}

/* ── 详情浮层遮罩 ── */
.flow-detail-overlay {
  position: fixed;
  inset: 0;
  z-index: 9990;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  background: rgba(6, 6, 14, 0.55);
  backdrop-filter: blur(18px);
  -webkit-backdrop-filter: blur(18px);
}

.flow-detail-panel {
  position: relative;
  width: min(560px, 92vw);
  max-height: min(82vh, 780px);
  border-radius: 22px;
  border: 1px solid rgba(212, 168, 83, 0.14);
  background:
    radial-gradient(ellipse at 20% 10%, rgba(93, 135, 235, 0.08), transparent 50%),
    radial-gradient(ellipse at 80% 80%, rgba(149, 98, 215, 0.06), transparent 50%),
    linear-gradient(180deg, rgba(24, 23, 36, 0.97), rgba(13, 14, 22, 0.99));
  box-shadow:
    inset 0 0 0 1px rgba(255, 255, 255, 0.03),
    0 32px 72px rgba(0, 0, 0, 0.42),
    0 0 0 1px rgba(0, 0, 0, 0.18);
  overflow: hidden;
  display: flex;
  flex-direction: column;
}

.flow-detail-close {
  position: absolute;
  top: 16px;
  right: 16px;
  z-index: 2;
  width: 36px;
  height: 36px;
  border: 1px solid rgba(255, 255, 255, 0.08);
  border-radius: 50%;
  background: rgba(255, 255, 255, 0.05);
  color: rgba(252, 248, 238, 0.7);
  font-size: 14px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  transition: background 0.2s, color 0.2s, border-color 0.2s;
}

.flow-detail-close:hover {
  background: rgba(255, 255, 255, 0.1);
  border-color: rgba(255, 255, 255, 0.14);
  color: rgba(252, 248, 238, 0.95);
}

/* ── 浮层进出动画 ── */
.flow-modal-enter-active {
  transition: opacity 0.28s ease;
}
.flow-modal-enter-active .flow-detail-panel {
  transition: transform 0.32s cubic-bezier(0.22, 0.68, 0, 1.04), opacity 0.28s ease;
}
.flow-modal-leave-active {
  transition: opacity 0.22s ease;
}
.flow-modal-leave-active .flow-detail-panel {
  transition: transform 0.22s ease-in, opacity 0.2s ease;
}
.flow-modal-enter-from {
  opacity: 0;
}
.flow-modal-enter-from .flow-detail-panel {
  opacity: 0;
  transform: scale(0.92) translateY(18px);
}
.flow-modal-leave-to {
  opacity: 0;
}
.flow-modal-leave-to .flow-detail-panel {
  opacity: 0;
  transform: scale(0.95) translateY(8px);
}

.flow-detail-header {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  align-items: flex-start;
  padding: 20px 20px 18px;
  border-bottom: 1px solid rgba(255, 255, 255, 0.06);
}

.flow-detail-title-group {
  min-width: 0;
}

.flow-detail-kicker {
  display: inline-flex;
  align-items: center;
  color: rgba(240, 216, 154, 0.9);
  font-size: 11px;
  letter-spacing: 0.7px;
  font-weight: 700;
  text-transform: uppercase;
}

.flow-detail-title {
  margin: 10px 0 0;
  color: rgba(252, 248, 238, 0.96);
  font-size: 22px;
  line-height: 1.2;
}

.flow-detail-desc {
  margin: 10px 0 0;
  color: rgba(226, 219, 204, 0.66);
  font-size: 12px;
  line-height: 1.7;
}

.flow-detail-status {
  flex-shrink: 0;
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 7px 12px;
  border-radius: 999px;
  border: 1px solid transparent;
  color: rgba(252, 248, 238, 0.94);
  font-size: 11px;
  font-weight: 700;
}

.flow-detail-body {
  padding: 18px 22px 22px;
  display: flex;
  flex-direction: column;
  gap: 14px;
  min-width: 0;
  overflow-y: auto;
  scrollbar-width: none;
}

.flow-detail-body::-webkit-scrollbar {
  display: none;
}

.flow-chip-list {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.flow-chip {
  display: inline-flex;
  align-items: center;
  padding: 5px 10px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.18);
  color: rgba(240, 216, 154, 0.94);
  font-size: 11px;
}

.flow-metric-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.flow-metric-card {
  min-width: 0;
  padding: 12px 13px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.035);
  border: 1px solid rgba(255, 255, 255, 0.05);
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.flow-metric-card span {
  color: rgba(226, 219, 204, 0.58);
  font-size: 11px;
}

.flow-metric-card strong {
  color: rgba(252, 248, 238, 0.96);
  font-size: 14px;
  line-height: 1.5;
  word-break: break-word;
}

.flow-detail-summary {
  padding: 13px 14px;
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(255, 255, 255, 0.05);
  color: rgba(236, 229, 214, 0.78);
  font-size: 13px;
  line-height: 1.8;
}

.flow-detail-block {
  display: flex;
  flex-direction: column;
  gap: 10px;
  min-width: 0;
}

.flow-detail-block.is-collapsible {
  gap: 0;
  padding: 12px 14px;
  border-radius: 16px;
  border: 1px solid rgba(255, 255, 255, 0.055);
  background: rgba(255, 255, 255, 0.022);
}

.flow-detail-block-toggle {
  display: flex;
  flex-direction: column;
  gap: 6px;
  cursor: pointer;
  list-style: none;
}

.flow-detail-block-toggle::-webkit-details-marker {
  display: none;
}

.flow-detail-block-label {
  color: rgba(252, 248, 238, 0.9);
  font-size: 12px;
  font-weight: 700;
}

.flow-detail-block.is-collapsible .flow-detail-block-label {
  display: inline-flex;
  align-items: center;
  gap: 8px;
}

.flow-detail-block.is-collapsible .flow-detail-block-label::before {
  content: '▸';
  color: rgba(240, 216, 154, 0.92);
  font-size: 11px;
  line-height: 1;
}

.flow-detail-block.is-collapsible[open] .flow-detail-block-label::before {
  content: '▾';
}

.flow-detail-block-hint {
  color: rgba(226, 219, 204, 0.62);
  font-size: 11px;
  line-height: 1.65;
}

.flow-detail-block-content {
  margin: 0;
  min-height: 84px;
  max-height: 320px;
  overflow: auto;
  border-radius: 14px;
  border: 1px solid rgba(255, 255, 255, 0.06);
  background: rgba(4, 5, 10, 0.28);
  padding: 14px;
  color: rgba(242, 236, 223, 0.92);
  font-size: 12px;
  line-height: 1.72;
  white-space: pre-wrap;
  word-break: break-word;
  font-family: 'Consolas', 'SFMono-Regular', monospace;
}

.flow-detail-block.is-collapsible .flow-detail-block-content {
  margin-top: 12px;
}

.flow-detail-block.tone-subtle .flow-detail-block-content {
  color: rgba(226, 219, 204, 0.72);
}

.flow-detail-block.tone-strong .flow-detail-block-content {
  border-color: rgba(212, 168, 83, 0.16);
  background: rgba(212, 168, 83, 0.06);
}

.flow-empty-state {
  margin: 20px 24px 24px;
  padding: 20px 18px;
  border-radius: 16px;
  border: 1px dashed rgba(255, 255, 255, 0.08);
  background: rgba(255, 255, 255, 0.025);
  color: rgba(226, 219, 204, 0.62);
  font-size: 13px;
  line-height: 1.8;
  text-align: center;
}

@keyframes runtime-flow-move {
  from {
    stroke-dashoffset: 0;
  }
  to {
    stroke-dashoffset: -120;
  }
}

@media (max-width: 760px) {
  .flow-stageboard-head {
    flex-direction: column;
    padding: 18px 18px 0;
  }

  .flow-legend {
    justify-content: flex-start;
    max-width: none;
  }

  .flow-visual-shell {
    padding: 16px 18px 18px;
  }

  .flow-canvas {
    border-radius: 16px;
  }

  .flow-detail-overlay {
    padding: 16px;
  }

  .flow-detail-panel {
    width: 100%;
    max-height: 88vh;
  }

  .flow-metric-grid {
    grid-template-columns: 1fr;
  }

  .flow-detail-header {
    flex-direction: column;
  }
}

@media (prefers-reduced-motion: reduce) {
  .flow-link-animated,
  .flow-link-branch-animated {
    animation: none;
  }

  .flow-node,
  .flow-node-halo,
  .flow-aux-halo,
  .flow-node-icon,
  .flow-aux-icon {
    transition: none;
  }
}
</style>