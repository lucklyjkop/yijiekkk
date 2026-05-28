<template>
  <Transition name="settings">
    <div v-if="visible" class="sound-settings-screen">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content">
        <!-- 标题区域 -->
        <div class="header-section">
          <div class="header-icon">
            <i class="fas fa-volume-up"></i>
          </div>
          <h2 class="page-title">音效设置</h2>
          <p class="page-subtitle">SOUND SETTINGS</p>
          <div class="title-decoration">
            <span class="deco-line"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line"></span>
          </div>
        </div>

        <!-- 设置面板 -->
        <div class="settings-card">
          <div class="card-border"></div>
          <div class="card-frame">
            <div class="frame-corner corner-tl"></div>
            <div class="frame-corner corner-tr"></div>
            <div class="frame-corner corner-bl"></div>
            <div class="frame-corner corner-br"></div>
          </div>

          <div class="panel-content">
            <!-- 背景音乐区块 -->
            <div class="config-section">
              <div class="section-header">
                <div class="section-icon"><i class="fas fa-compact-disc"></i></div>
                <span class="section-title">背景音乐</span>
              </div>

              <!-- BGM开关 -->
              <div class="config-item toggle-item">
                <div class="item-left">
                  <div class="item-icon"><i class="fas fa-music"></i></div>
                  <div class="item-content">
                    <span class="item-title">启用背景音乐</span>
                    <span class="item-desc">开启后将播放背景音乐</span>
                  </div>
                </div>
                <button
                  class="toggle-btn"
                  :class="{ active: localConfig.bgmEnabled }"
                  @click="toggleBgmEnabled"
                >
                  <span class="toggle-thumb"></span>
                </button>
              </div>

              <!-- BGM音量 -->
              <div class="volume-control" :class="{ disabled: !localConfig.bgmEnabled }">
                <div class="volume-header">
                  <span class="volume-label">音乐音量</span>
                  <span class="volume-value">{{ localConfig.bgmVolume }}%</span>
                </div>
                <div class="slider-wrapper">
                  <i class="fas fa-volume-off slider-icon"></i>
                  <input
                    type="range"
                    class="gold-slider"
                    v-model.number="localConfig.bgmVolume"
                    min="0"
                    max="100"
                    step="1"
                    :disabled="!localConfig.bgmEnabled"
                    @input="handleBgmVolumeChange"
                  />
                  <i class="fas fa-volume-up slider-icon"></i>
                </div>
              </div>
            </div>

            <div class="divider"></div>

            <!-- 界面音效区块 -->
            <div class="config-section">
              <div class="section-header">
                <div class="section-icon"><i class="fas fa-bell"></i></div>
                <span class="section-title">界面音效</span>
              </div>

              <!-- 音效开关 -->
              <div class="config-item toggle-item">
                <div class="item-left">
                  <div class="item-icon"><i class="fas fa-hand-pointer"></i></div>
                  <div class="item-content">
                    <span class="item-title">启用界面音效</span>
                    <span class="item-desc">开启后将播放界面交互音效</span>
                  </div>
                </div>
                <button
                  class="toggle-btn"
                  :class="{ active: localConfig.enabled }"
                  @click="toggleEnabled"
                >
                  <span class="toggle-thumb"></span>
                </button>
              </div>

              <!-- 音效音量 -->
              <div class="volume-control" :class="{ disabled: !localConfig.enabled }">
                <div class="volume-header">
                  <span class="volume-label">音效音量</span>
                  <span class="volume-value">{{ localConfig.volume }}%</span>
                </div>
                <div class="slider-wrapper">
                  <i class="fas fa-volume-off slider-icon"></i>
                  <input
                    type="range"
                    class="gold-slider"
                    v-model.number="localConfig.volume"
                    min="0"
                    max="100"
                    step="1"
                    :disabled="!localConfig.enabled"
                    @input="handleVolumeChange"
                  />
                  <i class="fas fa-volume-up slider-icon"></i>
                </div>
              </div>

              <!-- 试听音效 -->
              <div class="test-section" :class="{ disabled: !localConfig.enabled }">
                <div class="test-header">
                  <i class="fas fa-headphones"></i>
                  <span>试听音效</span>
                </div>
                <div class="test-grid">
                  <button class="test-btn" @click="testClick" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-mouse-pointer"></i> <span>点击</span>
                  </button>
                  <button class="test-btn" @click="testConfirm" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-check"></i> <span>确认</span>
                  </button>
                  <button class="test-btn success" @click="testSuccess" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-star"></i> <span>成功</span>
                  </button>
                  <button class="test-btn error" @click="testError" @mouseenter="soundManager.playHover()">
                    <i class="fas fa-exclamation-triangle"></i> <span>错误</span>
                  </button>
                </div>
              </div>
            </div>
          </div>

          <!-- 面板底部装饰 -->
          <div class="panel-footer">
            <span class="footer-hint">
              <i class="fas fa-info-circle"></i>
              调整后点击保存以应用设置
            </span>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="action-bar">
          <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
          <button class="action-btn next-btn" @click="handleSave" @mouseenter="soundManager.playHover()">
            <span>保存设置</span>
            <i class="fas fa-check"></i>
          </button>
        </div>
      </div>
    </div>
  </Transition>
</template>

<script setup>
import { ref, reactive, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close', 'save'])
const store = useAppStore()

const localConfig = reactive({
  enabled: true,
  volume: 50,
  bgmEnabled: true,
  bgmVolume: 30
})

watch(() => props.visible, (newVal) => {
  if (newVal) {
    localConfig.enabled = store.globalConfig.sound.enabled
    localConfig.volume = store.globalConfig.sound.volume
    localConfig.bgmEnabled = store.globalConfig.sound.bgmEnabled ?? true
    localConfig.bgmVolume = store.globalConfig.sound.bgmVolume ?? 30
  }
})

function toggleBgmEnabled() {
  localConfig.bgmEnabled = !localConfig.bgmEnabled
  soundManager.setBgmEnabled(localConfig.bgmEnabled)
}

function handleBgmVolumeChange() {
  soundManager.setBgmVolume(localConfig.bgmVolume)
}

function toggleEnabled() {
  localConfig.enabled = !localConfig.enabled
  soundManager.setEnabled(localConfig.enabled)
  if (localConfig.enabled) soundManager.playClick()
}

function handleVolumeChange() {
  soundManager.setVolume(localConfig.volume)
}

function testClick() { soundManager.playClick() }
function testConfirm() { soundManager.playConfirm() }
function testSuccess() { soundManager.playSuccess() }
function testError() { soundManager.playError() }

function handleClose() {
  soundManager.setEnabled(store.globalConfig.sound.enabled)
  soundManager.setVolume(store.globalConfig.sound.volume)
  soundManager.setBgmEnabled(store.globalConfig.sound.bgmEnabled ?? true)
  soundManager.setBgmVolume(store.globalConfig.sound.bgmVolume ?? 30)
  soundManager.playClick()
  emit('close')
}

async function handleSave() {
  store.globalConfig.sound.enabled = localConfig.enabled
  store.globalConfig.sound.volume = localConfig.volume
  store.globalConfig.sound.bgmEnabled = localConfig.bgmEnabled
  store.globalConfig.sound.bgmVolume = localConfig.bgmVolume
  
  soundManager.setEnabled(localConfig.enabled)
  soundManager.setVolume(localConfig.volume)
  soundManager.setBgmEnabled(localConfig.bgmEnabled)
  soundManager.setBgmVolume(localConfig.bgmVolume)
  
  await store.saveGlobalData()
  soundManager.playConfirm()
  emit('save')
  emit('close')
}
</script>

<style scoped>
.sound-settings-screen {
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
  z-index: 200;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif;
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
  filter: blur(8px) brightness(0.4);
  transform: scale(1.1);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(15, 15, 26, 0.85);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 600px;
  height: 90vh;
  display: flex;
  flex-direction: column;
  padding: 20px 20px 10px;
}

/* 标题 - 紧凑版 */
.header-section {
  text-align: center;
  margin-bottom: 15px;
  flex-shrink: 0;
}

.header-icon {
  width: 40px;
  height: 40px;
  margin: 0 auto 8px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 20px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border: 1px solid rgba(212, 168, 83, 0.3);
  border-radius: 50%;
  box-shadow: 0 0 10px var(--gold-glow);
}

.page-title {
  font-size: 24px;
  color: var(--text-primary);
  margin: 0 0 4px;
  letter-spacing: 2px;
}

.page-subtitle {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 3px;
  margin-bottom: 8px;
}

.title-decoration {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
}

.deco-line {
  width: 40px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.deco-line:last-child { background: linear-gradient(90deg, var(--gold-primary), transparent); }

.deco-diamond {
  width: 6px;
  height: 6px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
}

/* 卡片 */
.settings-card {
  position: relative;
  background: var(--glass-bg);
  border-radius: 12px;
  backdrop-filter: blur(10px);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  pointer-events: none;
}

.card-frame {
  position: absolute;
  inset: 6px;
  pointer-events: none;
  opacity: 0.3;
}

.frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
}
.frame-corner::before, .frame-corner::after { content: ''; position: absolute; background: var(--gold-primary); }
.corner-tl { top: 0; left: 0; }
.corner-tl::before { width: 10px; height: 1px; top: 0; left: 0; }
.corner-tl::after { width: 1px; height: 10px; top: 0; left: 0; }
.corner-tr { top: 0; right: 0; }
.corner-tr::before { width: 10px; height: 1px; top: 0; right: 0; }
.corner-tr::after { width: 1px; height: 10px; top: 0; right: 0; }
.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { width: 10px; height: 1px; bottom: 0; left: 0; }
.corner-bl::after { width: 1px; height: 10px; bottom: 0; left: 0; }
.corner-br { bottom: 0; right: 0; }
.corner-br::before { width: 10px; height: 1px; bottom: 0; right: 0; }
.corner-br::after { width: 1px; height: 10px; bottom: 0; right: 0; }

.panel-content {
  padding: 24px;
  flex: 1;
  overflow-y: auto;
}

.config-section {
  margin-bottom: 20px;
}

.divider {
  height: 1px;
  background: rgba(255,255,255,0.05);
  margin: 24px 0;
}

.section-header {
  display: flex;
  align-items: center;
  gap: 10px;
  margin-bottom: 16px;
}

.section-icon {
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(212, 168, 83, 0.1);
  border-radius: 6px;
  color: var(--gold-primary);
  font-size: 13px;
}

.section-title {
  font-size: 15px;
  color: var(--text-primary);
  font-weight: 500;
}

/* 切换项 */
.config-item.toggle-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 16px;
  background: rgba(212, 168, 83, 0.03);
  border: 1px solid rgba(212, 168, 83, 0.1);
  border-radius: 10px;
  margin-bottom: 12px;
}

.item-left {
  display: flex;
  align-items: center;
  gap: 12px;
}

.item-icon {
  width: 36px;
  height: 36px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 14px;
  color: var(--gold-primary);
  background: rgba(212, 168, 83, 0.1);
  border-radius: 8px;
}

.item-content {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.item-title {
  font-size: 14px;
  color: var(--text-primary);
}

.item-desc {
  font-size: 11px;
  color: var(--text-dim);
}

.toggle-btn {
  width: 44px;
  height: 24px;
  background: rgba(255,255,255,0.1);
  border-radius: 12px;
  position: relative;
  cursor: pointer;
  border: none;
  transition: all 0.3s;
}

.toggle-btn.active {
  background: var(--gold-primary);
}

.toggle-thumb {
  width: 18px;
  height: 18px;
  background: #fff;
  border-radius: 50%;
  position: absolute;
  top: 3px;
  left: 3px;
  transition: all 0.3s;
  box-shadow: 0 2px 4px rgba(0,0,0,0.2);
}

.toggle-btn.active .toggle-thumb {
  left: 23px;
}

/* 音量控制 */
.volume-control {
  padding: 16px;
  background: rgba(212, 168, 83, 0.03);
  border: 1px solid rgba(212, 168, 83, 0.1);
  border-radius: 10px;
  transition: opacity 0.3s;
}

.volume-control.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.volume-header {
  display: flex;
  justify-content: space-between;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.volume-value {
  color: var(--gold-primary);
  font-weight: bold;
}

.slider-wrapper {
  display: flex;
  align-items: center;
  gap: 12px;
}

.slider-icon {
  font-size: 12px;
  color: var(--text-dim);
}

.gold-slider {
  flex: 1;
  width: 100%;
  accent-color: var(--gold-primary);
  height: 4px;
  background: rgba(255,255,255,0.1);
  border-radius: 2px;
  cursor: pointer;
}

/* 试听按钮 */
.test-section {
  margin-top: 20px;
  padding: 16px;
  background: rgba(0,0,0,0.2);
  border-radius: 10px;
  border: 1px solid rgba(255,255,255,0.05);
  transition: opacity 0.3s;
}

.test-section.disabled {
  opacity: 0.5;
  pointer-events: none;
}

.test-header {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 13px;
  color: var(--text-secondary);
  margin-bottom: 12px;
}

.test-header i {
  color: var(--gold-primary);
}

.test-grid {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
}

.test-btn {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 10px;
  background: rgba(255,255,255,0.05);
  border: 1px solid rgba(255,255,255,0.1);
  border-radius: 8px;
  color: var(--text-secondary);
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s;
}

.test-btn:hover {
  background: rgba(212, 168, 83, 0.1);
  color: var(--text-primary);
  border-color: rgba(212, 168, 83, 0.2);
}

.test-btn.success:hover {
  color: #4ade80;
  border-color: #4ade80;
  background: rgba(74, 222, 128, 0.1);
}

.test-btn.error:hover {
  color: #f87171;
  border-color: #f87171;
  background: rgba(248, 113, 113, 0.1);
}

.panel-footer {
  padding: 14px;
  text-align: center;
  border-top: 1px solid rgba(212, 168, 83, 0.15);
  background: rgba(212, 168, 83, 0.02);
}

.footer-hint {
  font-size: 12px;
  color: var(--text-dim);
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
}

.footer-hint i {
  color: var(--gold-primary);
}

/* 操作栏 - 极简文字风格 */
.action-bar {
  margin-top: 30px;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 0 20px;
}

.action-btn {
  background: transparent;
  border: none;
  padding: 10px 20px;
  font-size: 16px;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
  color: var(--text-secondary);
  opacity: 0.8;
}

.action-btn:hover {
  opacity: 1;
  color: var(--text-primary);
  text-shadow: 0 0 10px rgba(255,255,255,0.3);
}

.back-btn:hover {
  transform: translateX(-5px);
}

.next-btn {
  color: var(--gold-primary);
  font-weight: 500;
}

.next-btn:hover {
  color: var(--gold-light);
  text-shadow: 0 0 10px var(--gold-glow);
  transform: translateX(5px);
}

@media (max-width: 768px) {
  .main-content {
    padding: 20px 16px;
  }
  
  .test-grid {
    grid-template-columns: repeat(2, 1fr);
  }
}
</style>