<template>
  <div class="experience-mode-screen">
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-gradient"></div>
      <div class="bg-overlay"></div>
    </div>

    <div class="main-content">
      <div class="header-sign-wrapper">
        <div class="header-sign">命运分岔点</div>
      </div>
      <div class="header-section">
        <div class="header-deco-left"></div>
        <h2 class="page-title">选择经历方式</h2>
        <div class="header-deco-right"></div>
      </div>
      <p class="page-subtitle">CHOOSE HOW YOUR EARLY YEARS SHALL BE WRITTEN</p>

      <div class="mode-selection-form">
        <div class="form-border">
          <div class="corner corner-tl"></div>
          <div class="corner corner-tr"></div>
          <div class="corner corner-bl"></div>
          <div class="corner corner-br"></div>
        </div>
        
        <div class="form-scroll-container">
          <div class="profile-ribbon">
        <div class="ribbon-item">
          <span class="item-label">种族</span>
          <span class="item-value">{{ raceName }}</span>
        </div>
        <div class="ribbon-item">
          <span class="item-label">时代</span>
          <span class="item-value">{{ eraName }}</span>
        </div>
        <div class="ribbon-item">
          <span class="item-label">出生地</span>
          <span class="item-value">{{ birthplaceName }}</span>
        </div>
        <div class="ribbon-item">
          <span class="item-label">天赋</span>
          <span class="item-value">{{ talentsPreview }}</span>
        </div>
      </div>

      <div class="mode-grid">
        <button
          type="button"
          class="mode-card"
          :class="{ selected: selectedMode === 'personal' }"
          @click="selectMode('personal')"
          @mouseenter="soundManager.playHover()"
        >
          <div class="card-glow"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="card-crest">
            <div class="crest-ring">
              <i class="fas fa-dharmachakra"></i>
            </div>
          </div>

          <div class="card-body">
            <div class="card-kicker">命运之轮</div>
            <h3 class="card-title">亲身经历</h3>
            <p class="card-description">
              逐阶段进入命运之轮，在出生、童年、少年与成长节点中亲手作出选择，让人生由你一步步决定。
            </p>

            <div class="card-tags">
              <span class="card-tag">分阶段抉择</span>
              <span class="card-tag">即时反馈</span>
              <span class="card-tag">沉浸推进</span>
            </div>
          </div>

          <div class="card-footer">
            <span class="select-indicator">
              <i class="fas" :class="selectedMode === 'personal' ? 'fa-check-circle' : 'fa-circle'"></i>
              {{ selectedMode === 'personal' ? '已选择' : '点击选择' }}
            </span>
          </div>
        </button>

        <button
          type="button"
          class="mode-card"
          :class="{ selected: selectedMode === 'generated' }"
          @click="selectMode('generated')"
          @mouseenter="soundManager.playHover()"
        >
          <div class="card-glow violet"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="card-crest generated">
            <div class="crest-ring">
              <i class="fas fa-scroll"></i>
            </div>
          </div>

          <div class="card-body">
            <div class="card-kicker">人生长卷</div>
            <h3 class="card-title">生成经历</h3>
            <p class="card-description">
              根据你当前的种族、时代、出生地与天赋，自动编织一串从幼年至成年的成长经历，并支持后续手动修改润色。
            </p>

            <div class="card-tags">
              <span class="card-tag">自动生成</span>
              <span class="card-tag">可编辑润色</span>
              <span class="card-tag">快速开局</span>
            </div>
          </div>

          <div class="card-footer">
            <span class="select-indicator">
              <i class="fas" :class="selectedMode === 'generated' ? 'fa-check-circle' : 'fa-circle'"></i>
              {{ selectedMode === 'generated' ? '已选择' : '点击选择' }}
            </span>
          </div>
        </button>
      </div>
        </div>
      </div>

      <div class="action-bar">
        <button
          type="button"
          class="action-btn back-btn"
          @click="handleBack"
          @mouseenter="soundManager.playHover()"
        >
          <i class="fas fa-arrow-left"></i>
          <span>返回出生地</span>
        </button>

        <button
          type="button"
          class="action-btn confirm-btn"
          :class="{ 'disabled': !selectedMode }"
          @click="handleNext"
          @mouseenter="selectedMode && soundManager.playHover()"
        >
          <span>{{ selectedMode === 'generated' ? '进入生成经历' : '进入命运之轮' }}</span>
          <i class="fas fa-arrow-right"></i>
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { computed, ref } from 'vue'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  characterData: {
    type: Object,
    required: true
  },
  birthplaceData: {
    type: Object,
    required: true
  },
  initialData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['back', 'next'])

const selectedMode = ref(props.initialData?.mode || 'personal')

const raceName = computed(() => {
  return props.characterData?.race?.name || props.characterData?.race || '未知种族'
})

const eraName = computed(() => {
  return props.characterData?.era?.name || '未知时代'
})

const talentsPreview = computed(() => {
  const talents = Array.isArray(props.characterData?.talents) ? props.characterData.talents : []
  if (!talents.length) return '暂无'
  return talents.slice(0, 3).map(item => item?.name || '未知天赋').join('、')
})

const birthplaceName = computed(() => {
  const bp = props.birthplaceData?.birthplace
  const regionInfo = bp?.regionInfo
  return (
    regionInfo?.poi?.name ||
    regionInfo?.subRegion?.name ||
    regionInfo?.mainRegion?.name ||
    '未知之地'
  )
})

function selectMode(mode) {
  selectedMode.value = mode
  soundManager.playClick()
}

function handleBack() {
  soundManager.playClick()
  emit('back', {
    mode: selectedMode.value
  })
}

function handleNext() {
  if (!selectedMode.value) {
    soundManager.playError()
    return
  }

  soundManager.playConfirm()
  emit('next', {
    mode: selectedMode.value
  })
}

function getAgentState() {
  return {
    selectedMode: selectedMode.value,
    options: [
      { id: 'personal', label: 'personal' },
      { id: 'generated', label: 'generated' }
    ]
  }
}

function selectModeForAgent(mode) {
  const text = String(mode ?? '').trim().toLowerCase()
  if (!['personal', 'generated'].includes(text)) {
    return { success: false, message: '无效的人生经历模式。', state: getAgentState() }
  }

  selectedMode.value = text
  return { success: true, state: getAgentState() }
}

function submitForAgent() {
  if (!selectedMode.value) {
    return { success: false, message: '尚未选择经历模式。', state: getAgentState() }
  }

  handleNext()
  return { success: true, state: getAgentState() }
}

defineExpose({
  getAgentState,
  selectModeForAgent,
  submitForAgent
})
</script>

<style scoped>
.experience-mode-screen {
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  --violet-primary: #8f67d8;
  --violet-soft: rgba(143, 103, 216, 0.18);
  --bg-dark: #0f0f1a;
  --bg-secondary: #16162a;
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
  align-items: flex-start;
  z-index: 100;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', sans-serif;
  overflow-y: auto;
  overflow-x: hidden;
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
  filter: blur(6px);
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
  background: rgba(15, 15, 26, 0.75);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 900px;
  min-height: 100%;
  height: auto;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 40px 20px;
  flex-shrink: 0;
}

.header-sign-wrapper {
  margin-bottom: 12px;
  text-align: center;
}

.header-sign {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 6px 14px;
  border-radius: 999px;
  border: 1px solid rgba(212, 168, 83, 0.35);
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.14), rgba(255, 255, 255, 0.04));
  color: var(--gold-light);
  font-size: 11px;
  letter-spacing: 2px;
}

.header-section {
  display: flex;
  align-items: center;
  gap: 20px;
  margin-bottom: 8px;
}

.header-deco-left,
.header-deco-right {
  width: 60px;
  height: 2px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.header-deco-right {
  background: linear-gradient(90deg, var(--gold-primary), transparent);
}

.page-title {
  font-size: 32px;
  color: var(--text-primary);
  margin: 0;
  letter-spacing: 6px;
  font-weight: 300;
  text-shadow: 0 2px 10px rgba(0,0,0,0.5);
}

.page-subtitle {
  font-size: 12px;
  color: var(--gold-primary);
  letter-spacing: 4px;
  margin: 0 0 30px;
  opacity: 0.8;
}

.mode-selection-form {
  position: relative;
  width: 100%;
  background: var(--glass-bg);
  border-radius: 16px;
  padding: 40px;
  backdrop-filter: blur(10px);
  -webkit-backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
}

.form-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 16px;
  pointer-events: none;
}

.corner {
  position: absolute;
  width: 20px;
  height: 20px;
  border-color: var(--gold-primary);
  border-style: solid;
}

.corner-tl { top: -1px; left: -1px; border-width: 2px 0 0 2px; border-radius: 16px 0 0 0; }
.corner-tr { top: -1px; right: -1px; border-width: 2px 2px 0 0; border-radius: 0 16px 0 0; }
.corner-bl { bottom: -1px; left: -1px; border-width: 0 0 2px 2px; border-radius: 0 0 0 16px; }
.corner-br { bottom: -1px; right: -1px; border-width: 0 2px 2px 0; border-radius: 0 0 16px 0; }

.form-scroll-container {
  display: flex;
  flex-direction: column;
}

.profile-ribbon {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin-bottom: 26px;
}

.ribbon-item {
  position: relative;
  padding: 14px 16px 12px;
  border-radius: 18px;
  background:
    linear-gradient(135deg, rgba(248, 234, 210, 0.08), rgba(56, 37, 28, 0.3)),
    rgba(25, 19, 26, 0.42);
  border: 1px solid var(--border-soft);
  box-shadow:
    inset 0 1px 0 rgba(255, 255, 255, 0.06),
    0 10px 30px rgba(0, 0, 0, 0.12);
  backdrop-filter: blur(8px);
}

.item-label {
  display: block;
  margin-bottom: 8px;
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 2px;
}

.item-value {
  display: block;
  font-size: 15px;
  color: var(--text-primary);
  line-height: 1.5;
}

.mode-grid {
  flex: 1;
  min-height: 0;
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}

.mode-card {
  position: relative;
  display: flex;
  flex-direction: column;
  padding: 28px 26px 24px;
  border: 1px solid transparent;
  border-radius: 26px;
  text-align: left;
  cursor: pointer;
  overflow: hidden;
  background:
    linear-gradient(145deg, rgba(243, 228, 198, 0.05) 0%, rgba(45, 29, 23, 0.2) 45%, rgba(24, 18, 24, 0.4) 100%);
  backdrop-filter: blur(10px);
  transition: transform 0.28s ease, border-color 0.28s ease, box-shadow 0.28s ease, background 0.28s ease;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.3);
}

.mode-card:hover {
  transform: translateY(-6px);
  border-color: rgba(212, 168, 83, 0.3);
  background:
    linear-gradient(145deg, rgba(243, 228, 198, 0.1) 0%, rgba(45, 29, 23, 0.35) 45%, rgba(24, 18, 24, 0.52) 100%);
  box-shadow:
    0 22px 48px rgba(0, 0, 0, 0.4),
    0 0 20px rgba(212, 168, 83, 0.1);
}

.mode-card.selected {
  border-color: rgba(212, 168, 83, 0.75);
  background:
    linear-gradient(145deg, rgba(243, 228, 198, 0.15) 0%, rgba(45, 29, 23, 0.45) 45%, rgba(24, 18, 24, 0.6) 100%);
  box-shadow:
    0 26px 54px rgba(0, 0, 0, 0.5),
    0 0 40px rgba(212, 168, 83, 0.2),
    inset 0 1px 0 rgba(255, 255, 255, 0.1);
}

.card-glow {
  position: absolute;
  top: 0;
  left: 50%;
  transform: translateX(-50%);
  width: 180px;
  height: 180px;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.15), transparent 70%);
  pointer-events: none;
  opacity: 0.5;
  transition: opacity 0.3s ease, transform 0.3s ease;
}

.mode-card:hover .card-glow {
  opacity: 0.8;
  transform: translateX(-50%) scale(1.1);
}

.mode-card.selected .card-glow {
  opacity: 1;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.25), transparent 70%);
}

.card-glow.violet {
  background: radial-gradient(circle, rgba(143, 103, 216, 0.15), transparent 70%);
}

.mode-card.selected .card-glow.violet {
  background: radial-gradient(circle, rgba(143, 103, 216, 0.25), transparent 70%);
}

.card-frame {
  position: absolute;
  inset: 12px;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.mode-card.selected .card-frame {
  opacity: 1;
}

.frame-corner {
  position: absolute;
  width: 18px;
  height: 18px;
  opacity: 0.85;
}

.frame-corner::before,
.frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.corner-tl {
  top: 0;
  left: 0;
}
.corner-tl::before {
  width: 18px;
  height: 1px;
  top: 0;
  left: 0;
}
.corner-tl::after {
  width: 1px;
  height: 18px;
  top: 0;
  left: 0;
}

.corner-tr {
  top: 0;
  right: 0;
}
.corner-tr::before {
  width: 18px;
  height: 1px;
  top: 0;
  right: 0;
}
.corner-tr::after {
  width: 1px;
  height: 18px;
  top: 0;
  right: 0;
}

.corner-bl {
  bottom: 0;
  left: 0;
}
.corner-bl::before {
  width: 18px;
  height: 1px;
  bottom: 0;
  left: 0;
}
.corner-bl::after {
  width: 1px;
  height: 18px;
  bottom: 0;
  left: 0;
}

.corner-br {
  bottom: 0;
  right: 0;
}
.corner-br::before {
  width: 18px;
  height: 1px;
  bottom: 0;
  right: 0;
}
.corner-br::after {
  width: 1px;
  height: 18px;
  bottom: 0;
  right: 0;
}

.card-crest {
  display: flex;
  justify-content: center;
  margin-bottom: 22px;
}

.crest-ring {
  width: 86px;
  height: 86px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--gold-primary);
  font-size: 42px;
  filter: drop-shadow(0 4px 12px rgba(212, 168, 83, 0.4));
  transition: transform 0.3s ease, filter 0.3s ease, color 0.3s ease;
}

.mode-card:hover .crest-ring {
  transform: scale(1.1);
  color: var(--gold-light);
  filter: drop-shadow(0 6px 16px rgba(212, 168, 83, 0.6));
}

.mode-card.selected .crest-ring {
  color: var(--gold-light);
  filter: drop-shadow(0 0 20px rgba(212, 168, 83, 0.8));
}

.card-crest.generated .crest-ring {
  color: #a788e0;
  filter: drop-shadow(0 4px 12px rgba(143, 103, 216, 0.4));
}

.mode-card:hover .card-crest.generated .crest-ring {
  color: #c9b1ff;
  filter: drop-shadow(0 6px 16px rgba(143, 103, 216, 0.6));
}

.mode-card.selected .card-crest.generated .crest-ring {
  color: #d1bfff;
  filter: drop-shadow(0 0 20px rgba(143, 103, 216, 0.8));
}

.card-body {
  position: relative;
  z-index: 1;
  flex: 1;
}

.card-kicker {
  margin-bottom: 8px;
  font-size: 12px;
  color: var(--gold-primary);
  letter-spacing: 2px;
  text-transform: uppercase;
  font-weight: 500;
}

.card-title {
  margin: 0 0 14px;
  font-size: 26px;
  font-weight: 600;
  letter-spacing: 2px;
  color: #fff;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6);
}

.card-description {
  margin: 0;
  font-size: 15px;
  line-height: 1.85;
  color: var(--text-secondary);
}

.card-tags {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-top: 22px;
}

.card-tag {
  padding: 8px 12px;
  border-radius: 999px;
  background: linear-gradient(135deg, rgba(212, 168, 83, 0.12), rgba(255, 255, 255, 0.03));
  border: 1px solid rgba(212, 168, 83, 0.22);
  font-size: 12px;
  color: var(--gold-light);
  letter-spacing: 1px;
}

.card-footer {
  position: relative;
  z-index: 1;
  margin-top: 22px;
  padding-top: 16px;
  border-top: 1px solid rgba(212, 168, 83, 0.14);
}

.select-indicator {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
}

.select-indicator i {
  color: var(--gold-primary);
}

.action-bar {
  margin-top: 40px;
  display: flex;
  gap: 40px;
  align-items: center;
}

.action-btn {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 36px;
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

.confirm-btn {
  font-size: 18px;
  font-weight: 600;
  color: var(--gold-primary);
  letter-spacing: 2px;
}

.confirm-btn::after {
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

.confirm-btn:not(.disabled):hover::after {
  transform: scaleX(1);
  transform-origin: left;
}

.confirm-btn.disabled {
  opacity: 0.3;
  cursor: not-allowed;
  filter: grayscale(1);
}

.confirm-btn:not(.disabled):hover {
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(4px);
}

@media (max-width: 1024px) {
  .profile-ribbon {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

.background-layer {
  position: fixed;
}

@media (max-width: 768px) {
  .main-content {
    padding: 40px 16px;
    justify-content: flex-start;
  }

  .header-section {
    gap: 12px;
    flex-shrink: 0;
  }

  .header-deco-left,
  .header-deco-right {
    width: 30px;
  }

  .page-title {
    font-size: 22px;
    letter-spacing: 3px;
  }

  .page-subtitle {
    font-size: 10px;
    margin-bottom: 20px;
    flex-shrink: 0;
  }

  .mode-selection-form {
    padding: 24px 16px;
    flex-shrink: 0;
  }

  .profile-ribbon {
    gap: 10px;
    margin-bottom: 20px;
  }

  .ribbon-item {
    padding: 12px 14px 10px;
    border-radius: 14px;
  }

  .item-value {
    font-size: 13px;
  }

  .mode-grid {
    grid-template-columns: 1fr;
    gap: 16px;
  }

  .mode-card {
    padding: 22px 18px 20px;
    border-radius: 20px;
  }

  .crest-ring {
    width: 72px;
    height: 72px;
    font-size: 28px;
  }

  .card-title {
    font-size: 22px;
  }

  .card-description {
    font-size: 14px;
    line-height: 1.75;
  }

  .action-bar {
    margin-top: 24px;
    width: 100%;
    justify-content: space-between;
    gap: 16px;
    flex-shrink: 0;
  }

  .action-btn {
    padding: 10px 20px;
    font-size: 14px;
  }

  .confirm-btn {
    font-size: 16px;
  }
}

@media (max-width: 480px) {
  .profile-ribbon {
    grid-template-columns: 1fr;
  }

  .header-sign {
    font-size: 10px;
    padding: 4px 10px;
    letter-spacing: 1px;
  }

  .page-title {
    font-size: 18px;
    letter-spacing: 2px;
  }

  .card-kicker,
  .card-tag,
  .item-label {
    letter-spacing: 1px;
  }
}
</style>