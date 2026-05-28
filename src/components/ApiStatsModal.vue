<template>
  <Transition name="stats-modal">
    <div v-if="visible" class="stats-modal-overlay" @click.self="$emit('close')">
      <!-- 主要内容区域 (无背景框) -->
      <div class="stats-display-area">
        
        <!-- 核心视觉区：图标与连线属性 -->
        <div class="visual-core">
          <!-- 左侧属性组 -->
          <div class="props-group left">
            <div class="prop-item">
              <span class="prop-label">TYPE</span>
              <span class="prop-value">{{ typeLabel }}</span>
              <div class="prop-line"></div>
            </div>
            <div class="prop-item">
              <span class="prop-label">TIME</span>
              <span class="prop-value">{{ formatDuration(stats.duration) }}</span>
              <div class="prop-line"></div>
            </div>
          </div>

          <!-- 中心图标 -->
          <div class="center-icon-container">
            <div class="icon-frame">
              <i class="fas fa-plug"></i>
              <div class="icon-shine"></div>
            </div>
          </div>

          <!-- 右侧属性组 -->
          <div class="props-group right">
            <div class="prop-item">
              <span class="prop-label">TOKENS</span>
              <span class="prop-value">{{ formatNumber(stats.totalTokens) }}</span>
              <div class="prop-line"></div>
            </div>
          </div>
        </div>

        <!-- 标题区域 -->
        <div class="title-section">
          <h1 class="model-name">{{ stats.model || 'UNKNOWN MODEL' }}</h1>
          <div class="sub-info" v-if="stats.tokensPerSecond">
            <span>{{ stats.tokensPerSecond.toFixed(1) }} tokens/s</span>
            <span class="dot">•</span>
            <span>Context: {{ formatNumber(stats.contextSize) }}</span>
          </div>
        </div>

        <!-- Token 消耗详情 (极简条形) -->
        <div class="token-details">
          <div class="token-row">
            <span class="label">INPUT</span>
            <div class="mini-bar-track">
              <div class="mini-bar-fill input" :style="{ width: getBarWidth('input') + '%' }"></div>
            </div>
            <span class="value">{{ formatNumber(stats.promptTokens) }}</span>
          </div>
          <div class="token-row">
            <span class="label">OUTPUT</span>
            <div class="mini-bar-track">
              <div class="mini-bar-fill output" :style="{ width: getBarWidth('output') + '%' }"></div>
            </div>
            <span class="value">{{ formatNumber(stats.completionTokens) }}</span>
          </div>
        </div>

        <!-- 底部描述 -->
        <div class="footer-desc">
          <div class="divider"></div>
          <p>本次API调用的Token消耗统计。输入Token用于发送提示词，输出Token用于生成回复。</p>
        </div>

      </div>
    </div>
  </Transition>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  },
  stats: {
    type: Object,
    default: () => ({
      promptTokens: 0,
      completionTokens: 0,
      totalTokens: 0,
      model: '',
      duration: 0,
      tokensPerSecond: 0,
      contextSize: 0
    })
  },
  type: {
    type: String,
    default: 'main' // main, variable, world
  }
})

defineEmits(['close'])

const typeLabel = computed(() => {
  const labels = {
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
  return labels[props.type] || 'API调用'
})

function formatNumber(num) {
  if (!num && num !== 0) return '-'
  return num.toLocaleString()
}

function formatDuration(ms) {
  if (!ms) return '-'
  if (ms < 1000) return `${ms}ms`
  return `${(ms / 1000).toFixed(2)}s`
}

function getBarWidth(type) {
  const maxTokens = Math.max(
    props.stats.promptTokens || 0,
    props.stats.completionTokens || 0,
    props.stats.totalTokens || 0,
    1
  )
  
  switch (type) {
    case 'input':
      return ((props.stats.promptTokens || 0) / maxTokens) * 100
    case 'output':
      return ((props.stats.completionTokens || 0) / maxTokens) * 100
    case 'total':
      return 100
    default:
      return 0
  }
}
</script>

<style scoped>
@import url('https://fonts.googleapis.com/css2?family=Cinzel:wght@400;700&display=swap');
@import url('https://fonts.googleapis.com/css2?family=Noto+Serif+SC:wght@400;700&display=swap');

/* 全屏遮罩 */
.stats-modal-overlay {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.85);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 9999;
  backdrop-filter: blur(15px);
}

/* 主显示区域 */
.stats-display-area {
  position: relative;
  display: flex;
  flex-direction: column;
  align-items: center;
  width: 100%;
  max-width: 800px;
  padding: 0 20px;
}

/* ===== 核心视觉区 (图标+连线) ===== */
.visual-core {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  margin-bottom: 30px;
  position: relative;
}

/* 中心图标容器 */
.center-icon-container {
  position: relative;
  z-index: 2;
  margin: 0 40px;
}

.icon-frame {
  width: 120px;
  height: 120px;
  background: linear-gradient(135deg, #1a1a1a, #000);
  border: 2px solid rgba(255, 255, 255, 0.2);
  border-radius: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 48px;
  color: #fff;
  box-shadow: 
    0 10px 40px rgba(0, 0, 0, 0.8),
    0 0 0 4px rgba(0, 0, 0, 0.5), /* 外圈黑边 */
    0 0 20px rgba(255, 255, 255, 0.1); /* 发光 */
  position: relative;
  overflow: hidden;
}

.icon-shine {
  position: absolute;
  top: -50%;
  left: -50%;
  width: 200%;
  height: 200%;
  background: linear-gradient(45deg, transparent, rgba(255, 255, 255, 0.1), transparent);
  transform: rotate(45deg);
  animation: shine 3s infinite ease-in-out;
}

@keyframes shine {
  0% { transform: translateX(-100%) rotate(45deg); }
  100% { transform: translateX(100%) rotate(45deg); }
}

/* 属性组 (左右连线) */
.props-group {
  display: flex;
  flex-direction: column;
  gap: 30px;
  position: relative;
}

.props-group.left {
  align-items: flex-end;
  text-align: right;
}

.props-group.right {
  align-items: flex-start;
  text-align: left;
}

.prop-item {
  position: relative;
  display: flex;
  flex-direction: column;
  min-width: 100px;
}

/* 连线 */
.prop-line {
  position: absolute;
  height: 1px;
  background: linear-gradient(90deg, rgba(255,255,255,0.5), transparent);
  width: 60px;
  top: 50%;
}

.left .prop-line {
  right: -70px;
  background: linear-gradient(90deg, rgba(255,255,255,0.1), rgba(255,255,255,0.6));
}

.right .prop-line {
  left: -70px;
  background: linear-gradient(90deg, rgba(255,255,255,0.6), rgba(255,255,255,0.1));
}

.prop-label {
  font-family: 'Cinzel', serif;
  font-size: 10px;
  color: rgba(255, 255, 255, 0.5);
  letter-spacing: 1px;
  margin-bottom: 2px;
}

.prop-value {
  font-family: 'Noto Serif SC', serif;
  font-size: 18px;
  color: #fff;
  font-weight: 500;
  text-shadow: 0 2px 4px rgba(0,0,0,0.5);
}

/* ===== 标题区域 ===== */
.title-section {
  text-align: center;
  margin-bottom: 30px;
}

.model-name {
  font-family: 'Cinzel', serif;
  font-size: 36px;
  color: #fff;
  margin: 0 0 10px 0;
  font-weight: 400;
  letter-spacing: 2px;
  text-shadow: 0 2px 10px rgba(0,0,0,0.8);
}

.sub-info {
  font-size: 12px;
  color: rgba(255, 255, 255, 0.4);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.dot {
  font-size: 8px;
  opacity: 0.5;
}

/* ===== Token 详情条 ===== */
.token-details {
  width: 100%;
  max-width: 400px;
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 40px;
}

.token-row {
  display: flex;
  align-items: center;
  gap: 15px;
}

.token-row .label {
  font-size: 11px;
  color: rgba(255, 255, 255, 0.5);
  width: 50px;
  text-align: right;
}

.token-row .value {
  font-family: 'Consolas', monospace;
  font-size: 12px;
  color: rgba(255, 255, 255, 0.9);
  width: 50px;
}

.mini-bar-track {
  flex: 1;
  height: 4px;
  background: rgba(255, 255, 255, 0.1);
  border-radius: 2px;
  overflow: hidden;
}

.mini-bar-fill {
  height: 100%;
  border-radius: 2px;
}

.mini-bar-fill.input {
  background: #fff;
  box-shadow: 0 0 8px rgba(255, 255, 255, 0.5);
}

.mini-bar-fill.output {
  background: #d4af37;
  box-shadow: 0 0 8px rgba(212, 175, 55, 0.5);
}

/* ===== 底部描述 ===== */
.footer-desc {
  width: 100%;
  max-width: 600px;
  text-align: center;
}

.divider {
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, rgba(255,255,255,0.2), transparent);
  margin-bottom: 20px;
}

.footer-desc p {
  font-family: 'Noto Serif SC', serif;
  font-size: 13px;
  color: rgba(255, 255, 255, 0.6);
  font-style: italic;
  margin: 0;
  line-height: 1.6;
}

/* 响应式 */
@media (max-width: 900px) {
  .visual-core {
    margin-top: 60px;
  }
}

@media (max-width: 600px) {
  .visual-core {
    flex-direction: column;
    gap: 30px;
  }
  
  .props-group.left,
  .props-group.right {
    flex-direction: row;
    gap: 20px;
    text-align: center;
    align-items: center;
  }
  
  .prop-line {
    display: none;
  }
  
  .center-icon-container {
    order: -1;
  }
}

/* 进出动画 */
.stats-modal-enter-active,
.stats-modal-leave-active {
  transition: opacity 0.4s ease;
}

.stats-modal-enter-active .stats-display-area,
.stats-modal-leave-active .stats-display-area {
  transition: transform 0.4s cubic-bezier(0.19, 1, 0.22, 1), opacity 0.4s ease;
}

.stats-modal-enter-from,
.stats-modal-leave-to {
  opacity: 0;
}

.stats-modal-enter-from .stats-display-area,
.stats-modal-leave-to .stats-display-area {
  transform: scale(0.95);
  opacity: 0;
}
</style>
