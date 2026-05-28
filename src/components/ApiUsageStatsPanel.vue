<template>
  <div class="api-usage-panel">
    <div v-if="!hasData" class="usage-empty-state">
      <div class="empty-emblem">
        <i class="fas fa-chart-pie"></i>
      </div>
      <h3 class="empty-title">当前存档还没有 API 调用记录</h3>
      <p class="empty-desc">
        当正文、变量、世界演化、记忆等任务完成调用后，这里会按模型累计展示调用次数。
      </p>
    </div>

    <div v-else class="usage-content">
      <div class="usage-summary-grid">
        <article class="summary-card">
          <span class="summary-label">累计调用</span>
          <strong class="summary-value">{{ formatNumber(summary.totalCalls) }}</strong>
          <span class="summary-meta">覆盖 {{ formatNumber(summary.modelCount) }} 个模型</span>
        </article>

        <article class="summary-card">
          <span class="summary-label">累计 Tokens</span>
          <strong class="summary-value">{{ formatNumber(summary.totalTokens) }}</strong>
          <span class="summary-meta">
            输入 {{ formatNumber(summary.totalPromptTokens) }} / 输出 {{ formatNumber(summary.totalCompletionTokens) }}
          </span>
        </article>

        <article class="summary-card">
          <span class="summary-label">最近使用模型</span>
          <strong class="summary-value compact" :title="summary.lastCalledModel || '暂无'">
            {{ summary.lastCalledModel || '暂无' }}
          </strong>
          <span class="summary-meta">随当前存档持久化累计</span>
        </article>

        <article class="summary-card">
          <span class="summary-label">累计耗时</span>
          <strong class="summary-value">{{ formatDuration(summary.totalDuration) }}</strong>
          <span class="summary-meta">按所有已接入统计链路聚合</span>
        </article>
      </div>

      <section class="chart-shell">
        <div class="chart-header">
          <div class="chart-title-group">
            <h3 class="chart-title">模型调用占比统计</h3>
          </div>
          <div class="chart-peak-badge">总计 {{ formatNumber(summary.totalCalls) }}</div>
        </div>

        <div class="donut-chart-container">
          <div class="donut-chart-wrapper">
            <svg
              class="usage-donut-svg"
              viewBox="0 0 320 320"
              width="320"
              height="320"
              xmlns="http://www.w3.org/2000/svg"
              role="img"
              aria-label="模型调用次数环形图"
            >
              <!-- 环形背景 -->
              <circle cx="160" cy="160" r="110" fill="none" stroke="rgba(255,255,255,0.05)" stroke-width="40" />
              
              <!-- 扇形区域 -->
              <g v-for="arc in chartArcs" :key="`arc-${arc.model}`">
                <path
                  :d="arc.path"
                  :fill="arc.color"
                  stroke="#1a1612"
                  stroke-width="2"
                  class="donut-arc"
                  @mouseenter="hoveredModel = arc.model"
                  @mouseleave="hoveredModel = null"
                  :class="{ 'dimmed': hoveredModel && hoveredModel !== arc.model }"
                />
              </g>

              <!-- 内部中心文本 -->
              <text x="160" y="150" text-anchor="middle" class="donut-center-title">总调用次数</text>
              <text x="160" y="185" text-anchor="middle" class="donut-center-value">{{ formatNumber(summary.totalCalls) }}</text>
            </svg>

            <!-- 悬浮提示框 (Tooltip) -->
            <div v-if="hoveredArc" class="donut-tooltip" :style="tooltipStyle">
              <div class="tooltip-header">
                <span class="tooltip-dot" :style="{ backgroundColor: hoveredArc.color }"></span>
                <span class="tooltip-model">{{ hoveredArc.model }}</span>
              </div>
              <div class="tooltip-value">
                <span>调用次数:</span> <strong>{{ formatNumber(hoveredArc.calls) }}</strong>
                <span class="tooltip-percent">({{ hoveredArc.percent }}%)</span>
              </div>
            </div>
          </div>

          <div class="donut-legend-scroller">
            <div class="donut-legend">
              <div
                v-for="arc in chartArcs"
                :key="`legend-${arc.model}`"
                class="legend-item"
                @mouseenter="hoveredModel = arc.model"
                @mouseleave="hoveredModel = null"
                :class="{ 'active': hoveredModel === arc.model }"
              >
                <div class="legend-color-box" :style="{ backgroundColor: arc.color }"></div>
                <div class="legend-info">
                  <div class="legend-model" :title="arc.model">{{ arc.model }}</div>
                  <div class="legend-stats">
                    <span class="legend-calls">{{ formatNumber(arc.calls) }}</span>
                    <span class="legend-percent">{{ arc.percent }}%</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section class="usage-list-section">
        <div class="section-header">
          <h3 class="section-title">模型明细</h3>
        </div>

        <div class="usage-list">
          <article
            v-for="entry in modelEntries"
            :key="entry.model"
            class="usage-list-item"
          >
            <div class="usage-list-main">
              <div class="model-line">
                <span class="model-name" :title="entry.model">{{ entry.model }}</span>
                <span class="model-last-time">{{ formatDateTime(entry.lastCalledAt) }}</span>
              </div>

              <div class="task-badge-row">
                <span
                  v-for="badge in getTaskBadges(entry.tasks)"
                  :key="`${entry.model}-${badge.key}`"
                  class="task-badge"
                >
                  {{ badge.label }} × {{ formatNumber(badge.calls) }}
                </span>
              </div>
            </div>

            <div class="usage-list-side">
              <span class="side-stat">调用 {{ formatNumber(entry.calls) }}</span>
              <span class="side-stat">Tokens {{ formatNumber(entry.totalTokens) }}</span>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted } from 'vue'

const TASK_LABELS = {
  main: '正文回复',
  variable: '变量系统',
  world: '世界演化',
  text_optimization: '正文优化',
  memory_ingest: '叙事记忆写入',
  memory_summary: '记忆摘要保存',
  memory_query_rewrite: '对象查询改写',
  memory_compile: '叙事上下文编译',
  memory_plan: '发送前检索规划',
  vector_extract: '记忆事实提取',
  vector_retrieve: '相关记忆检索'
}

const props = defineProps({
  stats: {
    type: Object,
    default: () => ({})
  }
})

const summary = computed(() => {
  const raw = props.stats && typeof props.stats === 'object' ? props.stats : {}
  const rawModels = raw.models && typeof raw.models === 'object' ? raw.models : {}

  const models = Object.entries(rawModels)
    .map(([modelKey, rawEntry]) => {
      const safeEntry = rawEntry && typeof rawEntry === 'object' ? rawEntry : {}
      const rawTasks = safeEntry.tasks && typeof safeEntry.tasks === 'object' ? safeEntry.tasks : {}
      const tasks = Object.fromEntries(
        Object.entries(rawTasks)
          .map(([taskKey, taskValue]) => {
            const safeTaskValue = taskValue && typeof taskValue === 'object' ? taskValue : {}
            return [
              String(taskKey || '').trim() || 'unknown',
              {
                calls: toPositiveInt(safeTaskValue.calls),
                totalTokens: toPositiveInt(safeTaskValue.totalTokens)
              }
            ]
          })
          .filter(([, taskValue]) => taskValue.calls > 0 || taskValue.totalTokens > 0)
      )

      return {
        model: String(safeEntry.model || modelKey || '').trim() || '未知模型',
        calls: toPositiveInt(safeEntry.calls),
        promptTokens: toPositiveInt(safeEntry.promptTokens),
        completionTokens: toPositiveInt(safeEntry.completionTokens),
        totalTokens: toPositiveInt(safeEntry.totalTokens),
        totalDuration: toPositiveInt(safeEntry.totalDuration),
        lastCalledAt: toPositiveInt(safeEntry.lastCalledAt),
        tasks
      }
    })
    .filter((entry) => entry.calls > 0 || entry.totalTokens > 0)
    .sort((a, b) => {
      if (b.calls !== a.calls) return b.calls - a.calls
      if (b.totalTokens !== a.totalTokens) return b.totalTokens - a.totalTokens
      return b.lastCalledAt - a.lastCalledAt
    })

  const totalCalls = models.reduce((sum, entry) => sum + entry.calls, 0)
  const totalPromptTokens = models.reduce((sum, entry) => sum + entry.promptTokens, 0)
  const totalCompletionTokens = models.reduce((sum, entry) => sum + entry.completionTokens, 0)
  const totalTokens = models.reduce((sum, entry) => sum + entry.totalTokens, 0)
  const totalDuration = models.reduce((sum, entry) => sum + entry.totalDuration, 0)
  const lastCalledModel = models
    .slice()
    .sort((a, b) => b.lastCalledAt - a.lastCalledAt)[0]?.model || ''

  return {
    totalCalls,
    totalPromptTokens,
    totalCompletionTokens,
    totalTokens,
    totalDuration,
    modelCount: models.length,
    lastCalledModel,
    models
  }
})

const hasData = computed(() => summary.value.totalCalls > 0 && summary.value.modelCount > 0)
const modelEntries = computed(() => summary.value.models)

// 明亮且区分度高的颜色数组（参考图表常用配色，适配深色主题）
const CHART_COLORS = [
  '#4facfe', '#36cfc9', '#b37feb', '#ff7a45',
  '#fadb14', '#5cdbd3', '#ff85c0', '#ffd666',
  '#ffc069', '#95de64', '#d3adf7', '#ff9c6e',
  '#69c0ff', '#5caf00', '#ff4d4f', '#9254de'
]

const hoveredModel = ref(null)

const chartArcs = computed(() => {
  const total = summary.value.totalCalls || 1
  let currentAngle = -Math.PI / 2 // 从 12 点钟方向开始 (Top)
  
  const cx = 160
  const cy = 160
  const R = 130 // 外半径
  const r = 90  // 内半径
  
  return modelEntries.value.map((entry, index) => {
    const fraction = entry.calls / total
    // 留一点点极小的间隔，如果只有一个模型则不留间隔
    const angleSpan = modelEntries.value.length > 1 
      ? Math.max(fraction * Math.PI * 2 - 0.02, 0.01) 
      : Math.PI * 2 * 0.9999
      
    const startAngle = currentAngle
    const endAngle = currentAngle + angleSpan
    
    // 下一个扇区起点 (加上间隔)
    currentAngle += fraction * Math.PI * 2
    
    const startX_R = cx + R * Math.cos(startAngle)
    const startY_R = cy + R * Math.sin(startAngle)
    const endX_R = cx + R * Math.cos(endAngle)
    const endY_R = cy + R * Math.sin(endAngle)
    
    const startX_r = cx + r * Math.cos(startAngle)
    const startY_r = cy + r * Math.sin(startAngle)
    const endX_r = cx + r * Math.cos(endAngle)
    const endY_r = cy + r * Math.sin(endAngle)
    
    const largeArcFlag = angleSpan > Math.PI ? 1 : 0
    
    const path = [
      'M', startX_R, startY_R,
      'A', R, R, 0, largeArcFlag, 1, endX_R, endY_R,
      'L', endX_r, endY_r,
      'A', r, r, 0, largeArcFlag, 0, startX_r, startY_r,
      'Z'
    ].join(' ')
    
    return {
      ...entry,
      color: CHART_COLORS[index % CHART_COLORS.length],
      percent: (fraction * 100).toFixed(1),
      path
    }
  })
})

const hoveredArc = computed(() => {
  if (!hoveredModel.value) return null
  return chartArcs.value.find(arc => arc.model === hoveredModel.value) || null
})

// 简单的鼠标位置跟踪，用于 Tooltip
const mousePos = ref({ x: 0, y: 0 })
const handleMouseMove = (e) => {
  mousePos.value = { x: e.clientX, y: e.clientY }
}

onMounted(() => {
  window.addEventListener('mousemove', handleMouseMove)
})

onUnmounted(() => {
  window.removeEventListener('mousemove', handleMouseMove)
})

const tooltipStyle = computed(() => {
  // 简化的固定在图表中心附近
  if (!hoveredArc.value) return {}
  return {
    left: '50%',
    top: '50%',
    transform: 'translate(-50%, -50%)',
    pointerEvents: 'none'
  }
})

const maxCalls = computed(() => {
  if (!modelEntries.value.length) return 0
  return Math.max(...modelEntries.value.map(entry => entry.calls), 0)
})

function toPositiveInt(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric) || numeric <= 0) return 0
  return Math.round(numeric)
}

function truncateText(text, length = 18) {
  const normalized = String(text || '')
  if (normalized.length <= length) return normalized
  return `${normalized.slice(0, Math.max(length - 1, 1))}…`
}

function formatNumber(value) {
  const numeric = Number(value)
  if (!Number.isFinite(numeric)) return '-'
  return numeric.toLocaleString('zh-CN')
}

function formatDuration(ms) {
  const duration = Number(ms)
  if (!Number.isFinite(duration) || duration <= 0) return '0ms'
  if (duration < 1000) return `${Math.round(duration)}ms`
  if (duration < 60000) return `${(duration / 1000).toFixed(1)}s`
  return `${(duration / 60000).toFixed(1)} 分钟`
}

function formatDateTime(timestamp) {
  const time = Number(timestamp)
  if (!Number.isFinite(time) || time <= 0) return '暂无记录'

  const date = new Date(time)
  return [
    `${date.getMonth() + 1}`.padStart(2, '0'),
    `${date.getDate()}`.padStart(2, '0')
  ].join('/') + ' ' + [
    `${date.getHours()}`.padStart(2, '0'),
    `${date.getMinutes()}`.padStart(2, '0')
  ].join(':')
}

function getTaskBadges(taskMap) {
  const safeTaskMap = taskMap && typeof taskMap === 'object' ? taskMap : {}
  return Object.entries(safeTaskMap)
    .map(([taskKey, taskValue]) => ({
      key: taskKey,
      label: TASK_LABELS[taskKey] || taskKey,
      calls: toPositiveInt(taskValue?.calls)
    }))
    .filter(item => item.calls > 0)
    .sort((a, b) => b.calls - a.calls)
    .slice(0, 3)
}

function escapeXml(value) {
  const escapeMap = {
    '&': `${String.fromCharCode(38)}amp;`,
    '<': `${String.fromCharCode(38)}lt;`,
    '>': `${String.fromCharCode(38)}gt;`,
    '"': `${String.fromCharCode(38)}quot;`,
    "'": `${String.fromCharCode(38)}#39;`
  }

  return String(value ?? '').replace(/[&<>"']/g, (char) => escapeMap[char] || char)
}

function buildExportSvgMarkup() {
  const arcs = chartArcs.value
  const itemCount = Math.max(arcs.length, 1)
  
  // 调整画布尺寸，减小外侧留白，适应环形图 + 图例，不再画额外的废弃列表
  const width = 1100
  const height = Math.max(760, 460 + itemCount * 42)
  const exportTime = formatDateTime(Date.now())

  const summaryCards = [
    {
      label: '累计调用',
      value: formatNumber(summary.value.totalCalls),
      meta: `覆盖 ${formatNumber(summary.value.modelCount)} 个模型`
    },
    {
      label: '累计 Tokens',
      value: formatNumber(summary.value.totalTokens),
      meta: `输入 ${formatNumber(summary.value.totalPromptTokens)} / 输出 ${formatNumber(summary.value.totalCompletionTokens)}`
    },
    {
      label: '最近模型',
      value: truncateText(summary.value.lastCalledModel || '暂无', 16),
      meta: '按当前存档持续累计'
    },
    {
      label: '累计耗时',
      value: formatDuration(summary.value.totalDuration),
      meta: '所有已接入任务链路'
    }
  ]

  const cardGap = 20
  const cardWidth = (width - 80 - (cardGap * 3)) / 4
  const cardY = 110

  const summarySvg = summaryCards.map((card, index) => {
    const x = 40 + (index * (cardWidth + cardGap))
    return `
      <g>
        <rect x="${x}" y="${cardY}" width="${cardWidth}" height="110" rx="16" fill="rgba(255, 255, 255, 0.03)" stroke="rgba(255, 255, 255, 0.08)" />
        <text x="${x + 20}" y="${cardY + 32}" fill="rgba(255, 255, 255, 0.5)" font-size="14" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">${escapeXml(card.label)}</text>
        <text x="${x + 20}" y="${cardY + 68}" fill="#ffffff" font-size="26" font-weight="700" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">
          <tspan>${escapeXml(card.value)}</tspan>
        </text>
        <text x="${x + 20}" y="${cardY + 92}" fill="rgba(255,255,255,0.4)" font-size="12" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">${escapeXml(card.meta)}</text>
      </g>
    `
  }).join('')

  // 绘制环形图 (放大一些以适应画布，居左)
  const cx = 320
  const cy = 480
  const scale = 1.6
  
  const donutPaths = arcs.map(arc => {
    return `
      <g transform="translate(${cx - 160*scale}, ${cy - 160*scale}) scale(${scale})">
        <path d="${arc.path}" fill="${arc.color}" stroke="#1f1b24" stroke-width="3" />
      </g>
    `
  }).join('')

  const donutSvg = `
    <g>
      <circle cx="${cx}" cy="${cy}" r="${110*scale}" fill="none" stroke="rgba(255,255,255,0.03)" stroke-width="${40*scale}" />
      ${donutPaths}
      <text x="${cx}" y="${cy - 10}" fill="rgba(255,255,255,0.4)" font-size="20" text-anchor="middle" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">总调用次数</text>
      <text x="${cx}" y="${cy + 35}" fill="#ffffff" font-size="48" font-weight="700" text-anchor="middle" font-family="Consolas, monospace">${formatNumber(summary.value.totalCalls)}</text>
    </g>
  `

  // 绘制图例 (居右)
  const legendX = 720
  // 图例整体垂直居中计算
  const legendHeight = itemCount * 42
  const legendStartY = cy - (legendHeight / 2) + 20
  
  const legendSvg = arcs.map((arc, index) => {
    const y = legendStartY + index * 42
    return `
      <g>
        <rect x="${legendX}" y="${y - 12}" width="16" height="16" rx="4" fill="${arc.color}" />
        <text x="${legendX + 28}" y="${y}" fill="rgba(255,255,255,0.85)" font-size="16" font-family="Consolas, monospace">${escapeXml(truncateText(arc.model, 20))}</text>
        <text x="${legendX + 230}" y="${y}" fill="#ffffff" font-size="16" font-weight="bold" font-family="Consolas, monospace">${formatNumber(arc.calls)}</text>
        <text x="${legendX + 300}" y="${y}" fill="rgba(255,255,255,0.4)" font-size="14" font-family="Consolas, monospace">${arc.percent}%</text>
      </g>
    `
  }).join('')

  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" viewBox="0 0 ${width} ${height}">
  <defs>
    <linearGradient id="exportBackground" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0%" stop-color="#1f1b24" />
      <stop offset="100%" stop-color="#141218" />
    </linearGradient>
  </defs>

  <rect width="${width}" height="${height}" rx="24" fill="url(#exportBackground)" />

  <text x="40" y="56" fill="#ffffff" font-size="32" font-weight="700" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">正文 API 调用统计</text>
  <text x="40" y="80" fill="rgba(255, 255, 255, 0.4)" font-size="14" font-family="Consolas, monospace">CURRENT SAVE · MODEL CALL DISTRIBUTION</text>

  ${summarySvg}

  <rect x="40" y="240" width="${width - 80}" height="${height - 280}" rx="20" fill="rgba(255, 255, 255, 0.02)" stroke="rgba(255, 255, 255, 0.05)" />
  <text x="64" y="280" fill="#ffffff" font-size="20" font-weight="700" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">模型调用占比统计</text>
  <text x="64" y="302" fill="rgba(255,255,255,0.4)" font-size="14" font-family="Microsoft YaHei, Noto Sans SC, sans-serif">按当前存档累计统计，读档后继续叠加</text>

  ${donutSvg}
  ${legendSvg}

  <text x="${width - 40}" y="${height - 20}" fill="rgba(255,255,255,0.3)" font-size="12" text-anchor="end" font-family="Consolas, monospace">导出时间 ${escapeXml(exportTime)}</text>
</svg>`
}

function downloadBlob(blob, fileName) {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = fileName
  anchor.click()
  setTimeout(() => URL.revokeObjectURL(url), 1200)
}

function buildExportFileName(extension) {
  const now = new Date()
  const stamp = [
    now.getFullYear(),
    `${now.getMonth() + 1}`.padStart(2, '0'),
    `${now.getDate()}`.padStart(2, '0'),
    '_',
    `${now.getHours()}`.padStart(2, '0'),
    `${now.getMinutes()}`.padStart(2, '0'),
    `${now.getSeconds()}`.padStart(2, '0')
  ].join('')
  return `api-usage-stats_${stamp}.${extension}`
}

async function exportAsImage() {
  if (!hasData.value) return false

  const svgMarkup = buildExportSvgMarkup()
  const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' })
  const svgUrl = URL.createObjectURL(svgBlob)

  try {
    const image = await new Promise((resolve, reject) => {
      const img = new Image()
      img.decoding = 'async'
      img.onload = () => resolve(img)
      img.onerror = reject
      img.src = svgUrl
    })

    const canvas = document.createElement('canvas')
    const arcs = chartArcs.value
    const itemCount = Math.max(arcs.length, 1)
    canvas.width = image.width || 1100
    canvas.height = image.height || Math.max(760, 460 + itemCount * 42)

    const context = canvas.getContext('2d')
    if (!context) {
      downloadBlob(svgBlob, buildExportFileName('svg'))
      return true
    }

    context.drawImage(image, 0, 0, canvas.width, canvas.height)

    const pngBlob = await new Promise((resolve) => {
      canvas.toBlob((blob) => resolve(blob), 'image/png', 1)
    })

    if (pngBlob) {
      downloadBlob(pngBlob, buildExportFileName('png'))
      return true
    }

    downloadBlob(svgBlob, buildExportFileName('svg'))
    return true
  } catch (error) {
    console.warn('导出 PNG 失败，已回退导出 SVG:', error)
    downloadBlob(svgBlob, buildExportFileName('svg'))
    return true
  } finally {
    URL.revokeObjectURL(svgUrl)
  }
}

defineExpose({
  exportAsImage
})
</script>

<style scoped>
.api-usage-panel {
  display: flex;
  flex: 1;
  min-height: 0;
  flex-direction: column;
  gap: 18px;
  color: var(--text-secondary);
}

.usage-empty-state {
  flex: 1;
  min-height: 360px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 32px 24px;
  border-radius: 24px;
  background:
    radial-gradient(circle at top, rgba(212, 168, 83, 0.14), transparent 60%),
    linear-gradient(180deg, rgba(255, 244, 214, 0.04), rgba(21, 17, 13, 0.62));
  border: 1px solid rgba(212, 168, 83, 0.14);
  box-shadow: inset 0 1px 0 rgba(255,255,255,0.06);
}

.empty-emblem {
  width: 74px;
  height: 74px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 18px;
  border-radius: 50%;
  background: rgba(255, 244, 214, 0.06);
  color: #d4a853;
  font-size: 28px;
  box-shadow:
    0 0 22px rgba(212, 168, 83, 0.16),
    inset 0 1px 0 rgba(255,255,255,0.08);
}

.empty-title {
  margin: 0 0 10px;
  font-size: 20px;
  color: var(--text-primary);
}

.empty-desc {
  margin: 0;
  max-width: 520px;
  line-height: 1.8;
  color: var(--text-dim);
  font-size: 14px;
}

.usage-content {
  display: flex;
  flex-direction: column;
  gap: 18px;
  min-height: 0;
}

.usage-summary-grid {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 16px;
}

.summary-card {
  position: relative;
  overflow: hidden;
  display: flex;
  min-height: 118px;
  flex-direction: column;
  justify-content: space-between;
  padding: 18px 18px 16px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid transparent;
  transition: all 0.3s ease;
}

.summary-card:hover {
  background: rgba(255, 255, 255, 0.04);
  border-color: rgba(212, 168, 83, 0.15);
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.2);
}

.summary-label {
  font-size: 12px;
  letter-spacing: 2px;
  color: rgba(231, 214, 175, 0.7);
}

.summary-value {
  display: block;
  margin-top: 8px;
  color: #f8efcf;
  font-size: 28px;
  line-height: 1.25;
  font-weight: 700;
  word-break: break-word;
}

.summary-value.compact {
  font-size: 20px;
  overflow-wrap: anywhere;
}

.summary-meta {
  margin-top: 12px;
  font-size: 12px;
  line-height: 1.7;
  color: rgba(255, 255, 255, 0.55);
}

.chart-shell,
.usage-list-section {
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid transparent;
  transition: all 0.3s ease;
}

.chart-shell:hover,
.usage-list-section:hover {
  background: rgba(255, 255, 255, 0.03);
  border-color: rgba(212, 168, 83, 0.1);
  box-shadow: 0 4px 20px rgba(0, 0, 0, 0.15);
}

.chart-shell {
  padding: 18px;
}

.chart-header,
.section-header {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
}

.chart-title {
  margin: 0 0 6px;
  font-size: 18px;
  color: #f8efcf;
}

.chart-desc,
.section-subtitle {
  margin: 0;
  font-size: 13px;
  line-height: 1.7;
  color: rgba(255,255,255,0.55);
}

.chart-peak-badge {
  flex-shrink: 0;
  padding: 10px 14px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.16);
  background: rgba(212, 168, 83, 0.08);
  color: #f4d57d;
  font-size: 12px;
  letter-spacing: 1px;
}

.donut-chart-container {
  display: flex;
  align-items: center;
  gap: 32px;
  margin-top: 24px;
  padding: 0 16px;
}

.donut-chart-wrapper {
  position: relative;
  flex-shrink: 0;
  width: 320px;
  height: 320px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.usage-donut-svg {
  display: block;
  overflow: visible;
}

.donut-arc {
  transition: opacity 0.3s ease, transform 0.3s ease;
  transform-origin: center;
  cursor: pointer;
}

.donut-arc:hover {
  transform: scale(1.02);
  opacity: 1;
}

.donut-arc.dimmed {
  opacity: 0.3;
}

.donut-center-title {
  fill: rgba(255, 255, 255, 0.5);
  font-size: 14px;
  font-family: 'Microsoft YaHei', 'Noto Sans SC', sans-serif;
}

.donut-center-value {
  fill: #ffffff;
  font-size: 32px;
  font-weight: 700;
  font-family: 'Consolas', monospace;
}

/* Tooltip */
.donut-tooltip {
  position: absolute;
  background: #ffffff;
  box-shadow: 0 4px 16px rgba(0, 0, 0, 0.15);
  padding: 8px 12px;
  border-radius: 4px;
  min-width: 160px;
  z-index: 10;
  pointer-events: none;
}

.tooltip-header {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-bottom: 6px;
}

.tooltip-dot {
  width: 8px;
  height: 8px;
  border-radius: 50%;
}

.tooltip-model {
  color: #333333;
  font-weight: 600;
  font-size: 13px;
  word-break: break-all;
}

.tooltip-value {
  display: flex;
  align-items: center;
  gap: 6px;
  color: #666666;
  font-size: 13px;
  padding-left: 14px;
}

.tooltip-value strong {
  color: #333333;
  font-size: 14px;
  font-family: 'Consolas', monospace;
}

.tooltip-percent {
  color: #999999;
  font-family: 'Consolas', monospace;
  margin-left: auto;
}

/* 图例列表 */
.donut-legend-scroller {
  flex: 1;
  min-width: 0;
  max-height: 320px;
  overflow-y: auto;
  padding-right: 8px;
  scrollbar-width: thin;
  scrollbar-color: rgba(212, 168, 83, 0.34) transparent;
}

.donut-legend-scroller::-webkit-scrollbar {
  width: 6px;
}

.donut-legend-scroller::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 4px;
}

.donut-legend {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.legend-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.02);
  border: 1px solid transparent;
  transition: all 0.2s;
  cursor: pointer;
}

.legend-item:hover, .legend-item.active {
  background: rgba(255, 255, 255, 0.06);
  border-color: rgba(212, 168, 83, 0.2);
}

.legend-color-box {
  width: 12px;
  height: 12px;
  border-radius: 3px;
  flex-shrink: 0;
}

.legend-info {
  flex: 1;
  min-width: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.legend-model {
  color: rgba(255, 255, 255, 0.85);
  font-size: 14px;
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.legend-stats {
  display: flex;
  align-items: baseline;
  gap: 12px;
  flex-shrink: 0;
  font-family: 'Consolas', monospace;
}

.legend-calls {
  color: #fadb14;
  font-weight: bold;
  font-size: 14px;
  min-width: 40px;
  text-align: right;
}

.legend-percent {
  color: rgba(255, 255, 255, 0.4);
  font-size: 12px;
  min-width: 40px;
  text-align: right;
}

.usage-list-section {
  padding: 18px;
}

.section-title {
  margin: 0 0 6px;
  font-size: 18px;
  color: #f8efcf;
}

.usage-list {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-top: 18px;
}

.usage-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 14px 16px;
  border-radius: 18px;
  border: 1px solid rgba(212, 168, 83, 0.12);
  background: rgba(255, 255, 255, 0.028);
}

.usage-list-main {
  min-width: 0;
  flex: 1;
}

.model-line {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
}

.model-name {
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 600;
}

.model-last-time {
  flex-shrink: 0;
  color: rgba(255,255,255,0.42);
  font-size: 12px;
}

.task-badge-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 12px;
}

.task-badge {
  display: inline-flex;
  align-items: center;
  padding: 6px 10px;
  border-radius: 999px;
  background: rgba(212, 168, 83, 0.08);
  border: 1px solid rgba(212, 168, 83, 0.12);
  color: #e7d6af;
  font-size: 12px;
  line-height: 1.3;
}

.usage-list-side {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  flex-shrink: 0;
}

.side-stat {
  color: rgba(255,255,255,0.68);
  font-size: 13px;
  white-space: nowrap;
}

@media (max-width: 980px) {
  .usage-summary-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 640px) {
  .usage-summary-grid {
    grid-template-columns: 1fr;
  }

  .chart-header,
  .section-header,
  .usage-list-item,
  .model-line {
    flex-direction: column;
    align-items: flex-start;
  }

  .usage-list-side {
    width: 100%;
    align-items: flex-start;
  }

  .model-name,
  .summary-value.compact {
    white-space: normal;
    overflow: visible;
    text-overflow: clip;
    word-break: break-word;
    overflow-wrap: anywhere;
  }

  .chart-shell,
  .usage-list-section {
    padding: 14px;
  }

  .donut-chart-container {
    flex-direction: column;
    gap: 24px;
    padding: 0;
  }

  .donut-chart-wrapper {
    width: 260px;
    height: 260px;
  }

  .usage-donut-svg {
    width: 260px;
    height: 260px;
  }

  .donut-legend-scroller {
    width: 100%;
    max-height: 240px;
  }
}
</style>