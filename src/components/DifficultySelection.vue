<template>
  <div class="difficulty-screen">
    <!-- 背景层 (复用 StartScreen 风格) -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <!-- 降低背景亮度以突出内容 -->
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <!-- 标题 -->
      <div class="header-section">
        <h2 class="page-title">选择难度</h2>
        <div class="title-decoration"></div>
      </div>

      <!-- 难度选项卡片容器 -->
      <div class="difficulty-container">
        <div
          v-for="diff in difficulties"
          :key="diff.id"
          class="difficulty-card"
          :class="{ 
            'selected': selectedDifficulty === diff.id,
            'selecting': isSelecting && selectingId === diff.id,
            'not-selected': selectedDifficulty && selectedDifficulty !== diff.id,
            [`diff-${diff.id}`]: true
          }"
          @click="selectDifficulty(diff.id)"
          @mouseenter="soundManager.playHover()"
          @mousemove="handleMouseMove($event, diff.id)"
          @mouseleave="handleMouseLeave(diff.id)"
          :style="cardStyles[diff.id]"
        >
          <div class="card-glow" :style="glowStyles[diff.id]"></div>
          <div class="card-border"></div>
          
          <!-- 装饰边框 -->
          <div class="card-frame">
            <!-- 四角装饰 -->
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
            <!-- 上下装饰线 -->
            <div class="frame-line frame-line-top"></div>
            <div class="frame-line frame-line-bottom"></div>
          </div>
          
          <div class="card-content">
            <div class="diff-icon" :style="{ transform: 'translateZ(30px)' }">
              <i :class="diff.icon"></i>
            </div>
            <div class="diff-info" :style="{ transform: 'translateZ(20px)' }">
              <h3 class="diff-name">{{ diff.name }}</h3>
              <span class="diff-name-en">{{ diff.nameEn }}</span>
            </div>
            
            <div class="diff-points" :style="{ transform: 'translateZ(25px)' }">
              <span class="points-label">初始属性点</span>
              <span class="points-value">{{ diff.points }}</span>
            </div>

            <div class="diff-desc" :style="{ transform: 'translateZ(15px)' }">
              <p>{{ diff.description }}</p>
            </div>
          </div>
        </div>
      </div>

      <!-- 底部操作栏 -->
      <div class="action-bar">
        <button class="action-btn back-btn" @click="handleBack" @mouseenter="soundManager.playHover()">
          <i class="fas fa-arrow-left"></i>
          <span>返回</span>
        </button>

        <button 
          class="action-btn next-btn" 
          :class="{ 'disabled': !selectedDifficulty }"
          @click="handleNext"
          @mouseenter="!selectedDifficulty ? null : soundManager.playHover()"
        >
          <span>下一步</span>
          <i class="fas fa-arrow-right"></i>
          <div class="btn-glow"></div>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref, reactive, computed, watch } from 'vue'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  initialDifficulty: {
    type: String,
    default: null
  },
  difficulties: {
    type: Array,
    default: null
  }
})

const emit = defineEmits(['back', 'next'])

// 使用初始值恢复之前的选择
const selectedDifficulty = ref(props.initialDifficulty)

const defaultDifficulties = [
  {
    id: 'easy',
    name: '简单',
    nameEn: 'EASY',
    icon: 'fas fa-seedling',
    points: 100,
    expMultiplier: 0.5,
    description: '适合初学者，资源丰富，敌人较弱，轻松体验剧情。',
    order: 10
  },
  {
    id: 'normal',
    name: '普通',
    nameEn: 'NORMAL',
    icon: 'fas fa-scroll',
    points: 70,
    expMultiplier: 1.0,
    description: '标准的异世界体验，平衡的挑战与回报。',
    order: 20
  },
  {
    id: 'hard',
    name: '困难',
    nameEn: 'HARD',
    icon: 'fas fa-skull-crossbones',
    points: 40,
    expMultiplier: 1.5,
    description: '资源匮乏，强敌环伺，需要精打细算才能生存。',
    order: 30
  },
  {
    id: 'master',
    name: '大师',
    nameEn: 'MASTER',
    icon: 'fas fa-dragon',
    points: 10,
    expMultiplier: 2.0,
    description: '极高难度的挑战，只有真正的勇者才能通关。',
    order: 40
  },
  {
    id: 'honor',
    name: '荣誉',
    nameEn: 'HONOR',
    icon: 'fas fa-chess-king',
    points: 0,
    expMultiplier: 10.0,
    description: '只有一条命。死亡即结束，铭刻你的传奇。',
    order: 50
  }
]

const defaultDifficultyMeta = Object.fromEntries(defaultDifficulties.map(diff => [diff.id, diff]))

function normalizeDifficultyOption(diff = {}) {
  const safeId = String(diff?.id || '').trim()
  const fallbackMeta = defaultDifficultyMeta[safeId] || {}
  return {
    id: safeId || 'custom',
    name: String(diff?.name || fallbackMeta.name || '未命名难度').trim(),
    nameEn: String(diff?.nameEn || fallbackMeta.nameEn || safeId.toUpperCase() || 'CUSTOM').trim(),
    icon: String(diff?.icon || fallbackMeta.icon || 'fas fa-scroll').trim(),
    points: Number(diff?.points ?? fallbackMeta.points ?? 70) || 0,
    expMultiplier: Number(diff?.expMultiplier ?? fallbackMeta.expMultiplier ?? 1) || 1,
    description: String(diff?.description || fallbackMeta.description || '').trim(),
    order: Number(diff?.order ?? fallbackMeta.order ?? 0) || 0
  }
}

const difficulties = computed(() => {
  const source = Array.isArray(props.difficulties) && props.difficulties.length
    ? props.difficulties
    : defaultDifficulties
  return source
    .map(item => normalizeDifficultyOption(item))
    .sort((a, b) => a.order - b.order)
})

// 选中动画状态
const isSelecting = ref(false)
const selectingId = ref(null)

// 3D Tilt Effect Logic
const cardStyles = reactive({})
const glowStyles = reactive({})

// Initialize styles for each card
watch(difficulties, (list) => {
  list.forEach(diff => {
    if (!cardStyles[diff.id]) {
      cardStyles[diff.id] = { transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)' }
    }
    if (!glowStyles[diff.id]) {
      glowStyles[diff.id] = { opacity: 0 }
    }
  })

  if (selectedDifficulty.value && !list.some(diff => diff.id === selectedDifficulty.value)) {
    selectedDifficulty.value = list[0]?.id || null
  }
}, { immediate: true })

function handleMouseMove(e, id) {
  // Don't apply 3D effect on mobile
  if (window.innerWidth <= 768) return

  const card = e.currentTarget
  const rect = card.getBoundingClientRect()
  const x = e.clientX - rect.left
  const y = e.clientY - rect.top
  const centerX = rect.width / 2
  const centerY = rect.height / 2
  
  // Calculate rotation based on mouse position
  // Limit max rotation to 10 degrees
  const rotateX = ((y - centerY) / centerY) * -10
  const rotateY = ((x - centerX) / centerX) * 10
  
  // Apply transform with a slight scale up
  cardStyles[id] = {
    transform: `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) scale3d(1.05, 1.05, 1.05)`,
    transition: 'transform 0.1s ease-out'
  }
  
  // Adjust glow effect based on angle
  glowStyles[id] = {
    opacity: 1,
    background: `radial-gradient(circle at ${x}px ${y}px, rgba(255, 255, 255, 0.2), transparent 80%)`
  }
}

function handleMouseLeave(id) {
  // Reset position
  cardStyles[id] = {
    transform: 'perspective(1000px) rotateX(0deg) rotateY(0deg) scale3d(1, 1, 1)',
    transition: 'transform 0.5s ease-out'
  }
  
  // Reset glow
  glowStyles[id] = {
    opacity: 0,
    transition: 'opacity 0.5s ease-out'
  }
}

function selectDifficulty(id) {
  if (selectedDifficulty.value !== id) {
    // 触发选择动画
    isSelecting.value = true
    selectingId.value = id
    
    // 播放音效
    soundManager.playDifficultySelect()
    
    // 延迟设置选中状态，让动画有时间播放
    setTimeout(() => {
      selectedDifficulty.value = id
      // 动画结束后重置状态
      setTimeout(() => {
        isSelecting.value = false
        selectingId.value = null
      }, 300)
    }, 150)
  }
}

function handleBack() {
  soundManager.playClick()
  emit('back')
}

function handleNext() {
  if (selectedDifficulty.value) {
    soundManager.playClick()
    // 获取选中难度的完整数据
    const selectedDiff = difficulties.value.find(d => d.id === selectedDifficulty.value)
    emit('next', {
      id: selectedDifficulty.value,
      expMultiplier: selectedDiff?.expMultiplier || 1.0,
      points: selectedDiff?.points || 70
    })
  }
}

function getAgentState() {
  return {
    selectedDifficulty: selectedDifficulty.value,
    options: difficulties.value.map(diff => ({
      id: diff.id,
      name: diff.name,
      nameEn: diff.nameEn,
      points: diff.points,
      expMultiplier: diff.expMultiplier
    }))
  }
}

function selectDifficultyForAgent(identifier) {
  const text = String(identifier ?? '').trim().toLowerCase()
  const target = difficulties.value.find(diff => (
    diff.id === text ||
    String(diff.name || '').trim().toLowerCase() === text ||
    String(diff.nameEn || '').trim().toLowerCase() === text
  ))

  if (!target) {
    return { success: false, message: '未找到对应的难度选项。', state: getAgentState() }
  }

  selectedDifficulty.value = target.id
  isSelecting.value = false
  selectingId.value = null

  return { success: true, difficulty: target, state: getAgentState() }
}

function submitForAgent() {
  if (!selectedDifficulty.value) {
    return { success: false, message: '尚未选择难度。', state: getAgentState() }
  }

  handleNext()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  selectDifficultyForAgent,
  submitForAgent
})
</script>

<style scoped>
.difficulty-screen {
  /* 复用 StartScreen 的变量 */
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --bg-dark: #0f0f1a;
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  --glass-bg: rgba(255, 255, 255, 0.05);
  --glass-border: rgba(255, 255, 255, 0.1);
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 100;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
  overflow: hidden;
}

.background-layer {
  position: absolute;
  inset: 0;
  z-index: 0;
}

.bg-image {
  position: absolute;
  inset: 0;
  background-size: cover;
  background-position: center;
  filter: blur(4px);
  transform: scale(1.1);
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: radial-gradient(circle at center, transparent 0%, var(--bg-dark) 100%);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.7);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 1200px;
  height: 100%;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px;
}

/* 标题区域 */
.header-section {
  text-align: center;
  margin-bottom: 60px;
}

.page-title {
  font-size: 36px;
  color: var(--text-primary);
  margin: 0 0 16px;
  letter-spacing: 4px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.title-decoration {
  width: 60px;
  height: 3px;
  background: var(--gold-primary);
  margin: 0 auto;
  box-shadow: 0 0 10px var(--gold-glow);
}

/* 难度卡片容器 */
.difficulty-container {
  display: flex;
  justify-content: center;
  gap: 20px;
  width: 100%;
  /* perspective is now handled on individual cards for better control */
  flex-wrap: wrap;
}

.difficulty-card {
  position: relative;
  width: 200px;
  height: 320px;
  background: var(--glass-bg);
  border-radius: 12px;
  cursor: pointer;
  /* Removed default transition for transform to allow JS control */
  /* transition: all 0.4s ... */
  transform-style: preserve-3d;
  backdrop-filter: blur(10px);
  box-shadow: 0 10px 30px rgba(0,0,0,0.3);
}

.difficulty-card:hover {
  /* transform is handled by JS */
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 20px 40px rgba(0,0,0,0.5);
}

.difficulty-card.selected {
  /* transform is handled by JS mixed with selection state if needed, but JS scale overrides this */
  /* We will rely on border and background to show selection */
  background: linear-gradient(180deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.05) 100%);
  box-shadow: 0 0 30px rgba(212, 168, 83, 0.2), 0 20px 40px rgba(0,0,0,0.5);
  border-color: var(--gold-primary);
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  transition: all 0.3s ease;
  pointer-events: none;
}

.difficulty-card:hover .card-border {
  border-color: rgba(212, 168, 83, 0.3);
}

.difficulty-card.selected .card-border {
  border-color: var(--gold-primary);
  box-shadow: inset 0 0 20px rgba(212, 168, 83, 0.1);
}

/* ===== 装饰边框 ===== */
.card-frame {
  position: absolute;
  inset: 8px;
  pointer-events: none;
  z-index: 1;
}

/* 四角装饰 - L形 */
.frame-corner {
  position: absolute;
  width: 16px;
  height: 16px;
  opacity: 0.4;
  transition: all 0.4s ease;
}

.frame-corner::before,
.frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
  transition: all 0.4s ease;
}

/* 左上角 */
.corner-tl {
  top: 0;
  left: 0;
}
.corner-tl::before {
  top: 0;
  left: 0;
  width: 16px;
  height: 1px;
}
.corner-tl::after {
  top: 0;
  left: 0;
  width: 1px;
  height: 16px;
}

/* 右上角 */
.corner-tr {
  top: 0;
  right: 0;
}
.corner-tr::before {
  top: 0;
  right: 0;
  width: 16px;
  height: 1px;
}
.corner-tr::after {
  top: 0;
  right: 0;
  width: 1px;
  height: 16px;
}

/* 左下角 */
.corner-bl {
  bottom: 0;
  left: 0;
}
.corner-bl::before {
  bottom: 0;
  left: 0;
  width: 16px;
  height: 1px;
}
.corner-bl::after {
  bottom: 0;
  left: 0;
  width: 1px;
  height: 16px;
}

/* 右下角 */
.corner-br {
  bottom: 0;
  right: 0;
}
.corner-br::before {
  bottom: 0;
  right: 0;
  width: 16px;
  height: 1px;
}
.corner-br::after {
  bottom: 0;
  right: 0;
  width: 1px;
  height: 16px;
}

/* 上下装饰线 */
.frame-line {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 40%;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    var(--gold-primary) 50%,
    transparent 100%
  );
  opacity: 0.3;
  transition: all 0.4s ease;
}

.frame-line-top {
  top: 0;
}

.frame-line-bottom {
  bottom: 0;
}

/* Hover 效果 */
.difficulty-card:hover .frame-corner {
  opacity: 0.7;
}

.difficulty-card:hover .frame-corner::before,
.difficulty-card:hover .frame-corner::after {
  box-shadow: 0 0 6px rgba(212, 168, 83, 0.4);
}

.difficulty-card:hover .corner-tl::before,
.difficulty-card:hover .corner-tr::before {
  width: 20px;
}

.difficulty-card:hover .corner-tl::after,
.difficulty-card:hover .corner-tr::after,
.difficulty-card:hover .corner-bl::after,
.difficulty-card:hover .corner-br::after {
  height: 20px;
}

.difficulty-card:hover .corner-bl::before,
.difficulty-card:hover .corner-br::before {
  width: 20px;
}

.difficulty-card:hover .frame-line {
  width: 50%;
  opacity: 0.5;
}

/* 选中效果 */
.difficulty-card.selected .frame-corner {
  opacity: 1;
}

.difficulty-card.selected .frame-corner::before,
.difficulty-card.selected .frame-corner::after {
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.6);
}

.difficulty-card.selected .corner-tl::before,
.difficulty-card.selected .corner-tr::before,
.difficulty-card.selected .corner-bl::before,
.difficulty-card.selected .corner-br::before {
  width: 24px;
}

.difficulty-card.selected .corner-tl::after,
.difficulty-card.selected .corner-tr::after,
.difficulty-card.selected .corner-bl::after,
.difficulty-card.selected .corner-br::after {
  height: 24px;
}

.difficulty-card.selected .frame-line {
  width: 60%;
  opacity: 0.8;
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.4);
}

.card-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  transform-style: preserve-3d;
}

.diff-icon {
  width: 60px;
  height: 60px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: var(--text-dim);
  margin-bottom: 24px;
  transition: all 0.3s ease;
}

.difficulty-card:hover .diff-icon,
.difficulty-card.selected .diff-icon {
  color: var(--gold-primary);
  transform: scale(1.1);
  text-shadow: 0 0 15px var(--gold-glow);
}

.diff-info {
  margin-bottom: 20px;
}

.diff-name {
  font-size: 24px;
  color: var(--text-secondary);
  margin: 0 0 4px;
  font-weight: 500;
  transition: color 0.3s ease;
}

.difficulty-card.selected .diff-name {
  color: var(--text-primary);
}

.diff-name-en {
  font-size: 12px;
  color: var(--text-dim);
  letter-spacing: 2px;
  text-transform: uppercase;
}

.diff-points {
  margin: 15px 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.points-label {
  font-size: 12px;
  color: var(--text-dim);
  letter-spacing: 1px;
}

.points-value {
  font-size: 24px;
  font-weight: 700;
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
  font-family: 'Roboto', sans-serif;
}

.difficulty-card.selected .points-value {
  color: var(--gold-primary);
  transform: scale(1.1);
  display: inline-block;
  transition: all 0.3s ease;
}

/* 经验倍率显示 */
.diff-exp-multiplier {
  display: flex;
  align-items: center;
  justify-content: center;
  margin-top: 4px;
  margin-bottom: 8px;
}

.exp-value {
  font-size: 14px;
  font-weight: 700;
  font-family: 'Roboto', monospace;
  transition: all 0.3s ease;
  padding: 4px 10px;
  border-radius: 20px;
  background: rgba(0, 0, 0, 0.3);
  display: flex;
  align-items: center;
  letter-spacing: 0.5px;
  color: var(--text-secondary);
}

.exp-value.exp-easy { color: #4ade80; }
.exp-value.exp-normal { color: #fbbf24; }
.exp-value.exp-hard { color: #f97316; }
.exp-value.exp-master { color: #ef4444; }
.exp-value.exp-honor { color: #dc2626; text-shadow: 0 0 10px rgba(220, 38, 38, 0.4); }

/* 选中状态下经验倍率无需特殊高亮，保持整洁 */
.difficulty-card.selected .exp-value {
  background: rgba(0, 0, 0, 0.4);
}

/* 通用选择动画基础 */
.difficulty-card.selecting {
  animation-duration: 0.5s;
  animation-timing-function: cubic-bezier(0.175, 0.885, 0.32, 1.275);
  animation-fill-mode: forwards;
}

/* 简单模式 - 轻柔生长 */
.difficulty-card.diff-easy.selecting {
  animation-name: anim-easy-select;
}
@keyframes anim-easy-select {
  0% { transform: scale(1); }
  50% { transform: scale(1.05) translateY(-5px); box-shadow: 0 0 30px rgba(74, 222, 128, 0.4); }
  100% { transform: scale(1.02); border-color: #4ade80; }
}
.difficulty-card.diff-easy.selected::before {
  background: linear-gradient(45deg, #4ade80 0%, transparent 50%, #4ade80 100%);
}

/* 普通模式 - 稳重展开 (保留金色) */
.difficulty-card.diff-normal.selecting {
  animation-name: anim-normal-select;
}
@keyframes anim-normal-select {
  0% { transform: scale(1); }
  50% { transform: scale(1.05); box-shadow: 0 0 30px rgba(251, 191, 36, 0.4); }
  100% { transform: scale(1.02); border-color: #fbbf24; }
}

/* 困难模式 - 震动警示 */
.difficulty-card.diff-hard.selecting {
  animation-name: anim-hard-select;
}
@keyframes anim-hard-select {
  0% { transform: scale(1); }
  20% { transform: scale(1.05) rotate(-2deg); }
  40% { transform: scale(1.05) rotate(2deg); }
  60% { transform: scale(1.05) rotate(-1deg); box-shadow: 0 0 40px rgba(249, 115, 22, 0.5); }
  80% { transform: scale(1.05) rotate(1deg); }
  100% { transform: scale(1.02) rotate(0); border-color: #f97316; }
}
.difficulty-card.diff-hard.selected::before {
  background: linear-gradient(45deg, #f97316 0%, transparent 50%, #f97316 100%);
}

/* 大师模式 - 强力脉冲 */
.difficulty-card.diff-master.selecting {
  animation-name: anim-master-select;
}
@keyframes anim-master-select {
  0% { transform: scale(1); }
  40% { transform: scale(1.1); filter: brightness(1.2); box-shadow: 0 0 50px rgba(239, 68, 68, 0.6); }
  100% { transform: scale(1.02); border-color: #ef4444; }
}
.difficulty-card.diff-master.selected::before {
  background: linear-gradient(45deg, #ef4444 0%, transparent 50%, #ef4444 100%);
}

/* 荣誉模式 - 神圣爆发 */
.difficulty-card.diff-honor.selecting {
  animation-name: anim-honor-select;
}
@keyframes anim-honor-select {
  0% { transform: scale(1); opacity: 1; }
  50% { transform: scale(1.15); box-shadow: 0 0 60px rgba(255, 255, 255, 0.8), 0 0 100px rgba(220, 38, 38, 0.5); filter: brightness(1.5); }
  100% { transform: scale(1.02); border-color: #dc2626; }
}
.difficulty-card.diff-honor.selected::before {
  background: linear-gradient(45deg, #dc2626 0%, #ffffff 50%, #dc2626 100%);
  opacity: 0.8;
}

/* 选中时其他卡片淡化 */
.difficulty-card.not-selected {
  opacity: 0.6;
  filter: grayscale(0.3);
  transform: scale(0.98);
  transition: all 0.4s ease;
}

.difficulty-card.not-selected:hover {
  opacity: 0.9;
  filter: grayscale(0);
  transform: scale(1);
}

/* 选中卡片的发光效果增强 - 简化为无背景，仅依赖动画 */
.difficulty-card.selected::before {
  display: none;
}

/* 选中时的光芒脉冲 */
.difficulty-card.selected .diff-icon {
  animation: icon-pulse 0.5s ease-out;
}

@keyframes icon-pulse {
  0% {
    transform: scale(1);
    filter: brightness(1);
  }
  50% {
    transform: scale(1.3);
    filter: brightness(1.5);
  }
  100% {
    transform: scale(1.1);
    filter: brightness(1);
  }
}

/* 选中时的粒子效果（使用伪元素模拟） */
.difficulty-card.selecting::after {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  width: 100%;
  height: 100%;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.4) 0%, transparent 70%);
  transform: translate(-50%, -50%) scale(0);
  animation: select-burst 0.5s ease-out forwards;
  pointer-events: none;
  border-radius: 12px;
}

@keyframes select-burst {
  0% {
    transform: translate(-50%, -50%) scale(0);
    opacity: 1;
  }
  100% {
    transform: translate(-50%, -50%) scale(2);
    opacity: 0;
  }
}

.diff-desc {
  font-size: 13px;
  color: var(--text-dim);
  line-height: 1.6;
  opacity: 0;
  transform: translateY(10px) translateZ(15px);
  transition: opacity 0.4s ease, transform 0.4s ease;
}

.difficulty-card:hover .diff-desc,
.difficulty-card.selected .diff-desc {
  opacity: 1;
  transform: translateY(0) translateZ(15px);
}

/* 底部操作栏 */
.action-bar {
  margin-top: 60px;
  display: flex;
  gap: 40px;
  align-items: center;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 32px;
  background: transparent;
  border: none;
  font-size: 16px;
  color: var(--text-secondary);
  cursor: pointer;
  transition: all 0.3s ease;
  overflow: hidden;
  border-radius: 4px;
}

.back-btn:hover {
  color: var(--text-primary);
  transform: translateX(-4px);
}

.next-btn {
  font-size: 18px;
  font-weight: 600;
  color: var(--gold-primary);
  letter-spacing: 2px;
}

.next-btn::after {
  content: '';
  position: absolute;
  bottom: 0;
  left: 0;
  width: 100%;
  height: 2px;
  background: var(--gold-primary);
  transform: scaleX(0);
  transform-origin: right;
  transition: transform 0.3s ease;
}

.next-btn:not(.disabled):hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.next-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(1);
}

.next-btn:not(.disabled):hover {
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(4px);
}

/* 适配移动端 */
@media (max-width: 768px) {
  .difficulty-container {
    flex-direction: column;
    align-items: center;
    gap: 12px;
    height: 60vh;
    overflow-y: auto;
    padding-bottom: 20px;
    justify-content: flex-start;
  }

  .difficulty-card {
    width: 100%;
    max-width: 340px;
    height: 80px;
    flex-direction: row;
    padding: 0 20px;
  }

  .card-content {
    flex-direction: row;
    align-items: center;
    padding: 0;
    width: 100%;
    text-align: left;
    gap: 20px;
  }

  .diff-icon {
    margin: 0;
    width: 40px;
    height: 40px;
    font-size: 20px;
  }

  .diff-info {
    margin: 0;
    flex: 1;
    display: flex;
    align-items: baseline;
    gap: 10px;
  }

  .diff-name {
    font-size: 18px;
    margin: 0;
  }

  .diff-desc {
    display: none;
  }
  
  .diff-exp-multiplier {
    flex-direction: row;
    padding: 4px 8px;
    margin-top: 0;
    margin-left: auto;
  }
  
  .exp-label {
    display: none;
  }
  
  .exp-value {
    font-size: 14px;
  }
  
  .diff-points {
    margin: 0;
    flex-direction: row;
    gap: 6px;
    align-items: baseline;
  }
  
  .points-label {
    font-size: 10px;
  }
  
  .points-value {
    font-size: 18px;
  }

  .difficulty-card:hover {
    transform: none;
  }

  .difficulty-card.selected {
    transform: scale(1.02);
  }
  
  /* 移动端简化装饰边框 */
  .card-frame {
    inset: 4px;
  }
  
  .frame-corner {
    width: 12px;
    height: 12px;
  }
  
  .corner-tl::before,
  .corner-tr::before,
  .corner-bl::before,
  .corner-br::before {
    width: 12px !important;
  }
  
  .corner-tl::after,
  .corner-tr::after,
  .corner-bl::after,
  .corner-br::after {
    height: 12px !important;
  }
  
  .frame-line {
    display: none;
  }

  .header-section {
    margin-bottom: 30px;
  }

  .page-title {
    font-size: 24px;
  }

  .action-bar {
    margin-top: 30px;
    width: 100%;
    justify-content: space-between;
    padding: 0 20px;
  }
}
</style>