<template>
  <Transition name="settings">
    <div v-if="visible" class="settings-screen">
      <!-- 背景层 (复用 StartScreen 风格) -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <button
        class="fullscreen-toggle"
        type="button"
        :title="isFullscreen ? '退出全屏' : '进入全屏'"
        :aria-label="isFullscreen ? '退出全屏' : '进入全屏'"
        @click="toggleFullscreen"
        @mouseenter="soundManager.playHover()"
      >
        <i :class="isFullscreen ? 'fas fa-compress' : 'fas fa-expand'"></i>
      </button>

      <div class="main-content">
        <!-- 标题区域 -->
        <div class="header-section">
          <h2 class="page-title">系统设置</h2>
          <div class="title-decoration"></div>
        </div>

        <!-- 设置选项卡片容器（带左右装饰线） -->
        <div class="settings-scroll-wrapper" :style="scrollStyles">
          <div class="scroll-decoration scroll-decoration-left">
            <div class="deco-arrow"></div>
            <div class="deco-arrow"></div>
          </div>
          
          <div class="settings-container" ref="settingsContainerRef" @wheel="handleWheel" @scroll="handleScroll">
            <!-- 主API设置 -->
          <div 
            class="setting-card"
            @click="openApiSettings"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <!-- 装饰边框 -->
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>
            
            <div class="card-content">
              <div class="setting-icon">
                <i class="fas fa-server"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">主API设置</h3>
                <span class="setting-name-en">API SETUP</span>
              </div>
              <div class="setting-desc">
                <p>配置AI模型接口、密钥和参数，这是游戏运行的核心。</p>
              </div>
              <div class="setting-status active">
                <i class="fas fa-check-circle"></i> 已就绪
              </div>
            </div>
          </div>

          <!-- 音效设置 -->
          <div 
            class="setting-card"
            @click="openSoundSettings"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>
            
            <div class="card-content">
              <div class="setting-icon">
                <i class="fas fa-volume-up"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">音效设置</h3>
                <span class="setting-name-en">AUDIO</span>
              </div>
              <div class="setting-desc">
                <p>调整背景音乐、环境音效和界面提示音的音量。</p>
              </div>
              <div class="setting-status active">
                <i class="fas fa-sliders-h"></i> 可调节
              </div>
            </div>
          </div>

          <!-- 世界书设置 -->
          <div 
            class="setting-card" 
            @click="openWorldBookSettings"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>

            <div class="card-content">
              <div class="setting-icon">
                <i class="fas fa-book-atlas"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">世界书设置</h3>
                <span class="setting-name-en">LORE BOOK</span>
              </div>
              <div class="setting-desc">
                <p>导入酒馆格式的 JSON 世界书，扩展游戏背景。</p>
              </div>
              <div class="setting-status active">
                <i class="fas fa-file-import"></i> 可配置
              </div>
            </div>
          </div>

          <!-- 预设设置 -->
          <div 
            class="setting-card"
            @click="openPresetSettings"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>

            <div class="card-content">
              <div class="setting-icon">
                <i class="fas fa-clipboard-list"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">预设设置</h3>
                <span class="setting-name-en">PRESETS</span>
              </div>
              <div class="setting-desc">
                <p>导入酒馆预设，管理提示词模板和生成参数。</p>
              </div>
              <div class="setting-status active">
                <i class="fas fa-sliders-h"></i> 可配置
              </div>
            </div>
          </div>



          <!-- 主题设置 -->
          <div 
            class="setting-card"
            @click="openThemeSettings"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>

            <div class="card-content">
              <div class="setting-icon">
                <i class="fas fa-palette"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">主题设置</h3>
                <span class="setting-name-en">THEME</span>
              </div>
              <div class="setting-desc">
                <p>自定义游戏界面风格、字体大小和配色方案。</p>
              </div>
              <div class="setting-status active">
                <i class="fas fa-paint-brush"></i> 可定制
              </div>
            </div>
          </div>

          <!-- 文生图设置 -->
          <div
            class="setting-card"
            @click="openImageGenSettings"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>
            
            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>

            <div class="card-content">
              <div class="setting-icon">
                <i class="fas fa-image"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">文生图设置</h3>
                <span class="setting-name-en">IMAGE GEN</span>
              </div>
              <div class="setting-desc">
                <p>配置 NovelAI 图片生成参数，创建游戏插图。</p>
              </div>
              <div class="setting-status active">
                <i class="fas fa-wand-magic-sparkles"></i> 可生成
              </div>
            </div>
          </div>

          <!-- 应用更新（仅原生壳：EXE/APK） -->
          <div
            v-if="otaIsNativeShell"
            class="setting-card"
            :class="{ 'is-checking': isOtaChecking }"
            @click="handleManualOtaCheck"
            @mouseenter="soundManager.playHover()"
          >
            <div class="card-glow"></div>
            <div class="card-border"></div>

            <div class="card-frame">
              <div class="frame-corner corner-tl"></div>
              <div class="frame-corner corner-tr"></div>
              <div class="frame-corner corner-bl"></div>
              <div class="frame-corner corner-br"></div>
              <div class="frame-line frame-line-top"></div>
              <div class="frame-line frame-line-bottom"></div>
            </div>

            <div class="card-content">
              <div class="setting-icon">
                <i :class="isOtaChecking ? 'fas fa-circle-notch fa-spin' : 'fas fa-cloud-download-alt'"></i>
              </div>
              <div class="setting-info">
                <h3 class="setting-name">应用更新</h3>
                <span class="setting-name-en">CHECK FOR UPDATE</span>
              </div>
              <div class="setting-desc">
                <p>{{ otaStatusDesc }}</p>
              </div>
              <div class="setting-status" :class="otaStatusClass">
                <i :class="otaStatusIcon"></i> {{ otaStatusLabel }}
              </div>
            </div>
          </div>

          </div>
          
          <div class="scroll-decoration scroll-decoration-right">
            <div class="deco-arrow"></div>
            <div class="deco-arrow"></div>
          </div>
        </div>

        <!-- 底部操作栏 -->
        <div class="action-bar">
          <button class="action-btn back-btn" @click="handleClose" @mouseenter="soundManager.playHover()">
            <i class="fas fa-arrow-left"></i>
            <span>返回</span>
          </button>
        </div>
      </div>
    </div>
  </Transition>

  <!-- 主API设置弹窗 -->
  <ApiSettings
    ref="apiSettingsRef"
    :visible="showApiSettings"
    @close="showApiSettings = false"
    @save="handleApiSettingsSaved"
  />

  <!-- 音效设置弹窗 -->
  <SoundSettings
    :visible="showSoundSettings"
    @close="showSoundSettings = false"
    @save="handleSoundSettingsSaved"
  />

  <!-- 世界书设置弹窗 -->
  <WorldBookSettings
    ref="worldBookSettingsRef"
    :visible="showWorldBookSettings"
    @close="showWorldBookSettings = false"
  />

  <!-- 预设设置弹窗 -->
  <PresetSettings
    ref="presetSettingsRef"
    :visible="showPresetSettings"
    @close="showPresetSettings = false"
  />



  <!-- 主题设置弹窗 -->
  <ThemeSettings
    :visible="showThemeSettings"
    @close="showThemeSettings = false"
    @save="handleThemeSettingsSaved"
  />

  <!-- 文生图设置弹窗 -->
  <ImageGenSettings
    ref="imageGenSettingsRef"
    :visible="showImageGenSettings"
    @close="showImageGenSettings = false"
    @save="handleImageGenSettingsSaved"
  />

  <!-- OTA 应用更新对话框（手动通道：从设置面板触发） -->
  <AppUpdateModal
    :visible="showOtaUpdateModal && !otaIsBackground"
    :phase="otaUiPhase"
    :info="otaUpdateInfo"
    :progress="otaProgress"
    :speed="otaSpeed"
    :eta="otaEta"
    :downloaded-size="otaDownloadedBytes"
    :last-error="otaLastError"
    :is-electron="otaIsElectron"
    :is-capacitor-app="otaIsCapacitorApp"
    @skip="handleOtaSkip"
    @apply="handleOtaApply"
    @restart="handleOtaRestart"
    @later="handleOtaLater"
    @background="otaGoBackground()"
  />
</template>

<script setup>
import { ref, computed, watch, nextTick, onMounted, onUnmounted } from 'vue'
import { soundManager } from '../utils/sound'
import ApiSettings from './ApiSettings.vue'
import SoundSettings from './SoundSettings.vue'
import WorldBookSettings from './WorldBookSettings.vue'
import PresetSettings from './PresetSettings.vue'
import ThemeSettings from './ThemeSettings.vue'
import ImageGenSettings from './ImageGenSettings.vue'
import AppUpdateModal from './AppUpdateModal.vue'
import { useAppUpdate } from '../composables/useAppUpdate'
import startBg from '../assets/start_bg.jpg'
import {
  AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT,
  AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT
} from '../utils/agent-bridge'

const props = defineProps({
  visible: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['close'])

// 设置容器引用，用于鼠标滚轮横向滚动
const settingsContainerRef = ref(null)
const apiSettingsRef = ref(null)
const worldBookSettingsRef = ref(null)
const presetSettingsRef = ref(null)
const imageGenSettingsRef = ref(null)

const isFullscreen = ref(false)
const scrollState = ref({ progress: 0, maxScroll: 0 })

// ===== 应用更新（手动检查通道：永远 silent:false 绕过节流）=====
const {
  hasUpdate: otaHasUpdate,
  updateInfo: otaUpdateInfo,
  isChecking: otaIsCheckingRef,
  downloadProgress: otaProgress,
  downloadSpeed: otaSpeed,
  downloadEta: otaEta,
  downloadedBytes: otaDownloadedBytes,
  isApplied: otaIsApplied,
  lastError: otaLastError,
  phase: otaPhase,
  isElectron: otaIsElectron,
  isCapacitorApp: otaIsCapacitorApp,
  isNativeShell: otaIsNativeShell,
  isBackgroundDownload: otaIsBackground,
  checkForUpdate: otaCheckForUpdate,
  applyUpdate: otaApplyUpdate,
  restartApp: otaRestartApp,
  skipUpdate: otaSkipUpdate,
  dismissUpdate: otaDismissUpdate,
  clearError: otaClearError,
  goBackgroundDownload: otaGoBackground
} = useAppUpdate()

const showOtaUpdateModal = ref(false)
const otaCheckResult = ref('')   // 'idle' | 'no-update' | 'error'

const isOtaChecking = computed(() => otaIsCheckingRef.value)
const otaUiPhase = computed(() => {
  const p = otaPhase.value
  if (p === 'idle' || p === 'checking') return 'available'
  return p // 现在 useAppUpdate 已经正确返回 'error'
})

const otaStatusDesc = computed(() => {
  if (isOtaChecking.value) return '正在向服务器查询最新版本…'
  if (otaCheckResult.value === 'no-update') return '当前已是最新版本，无需更新。'
  if (otaCheckResult.value === 'error') return otaLastError.value || '检查失败，请稍后重试。'
  return '点击立即向服务器查询最新版本，并直接在应用内下载更新。'
})

const otaStatusLabel = computed(() => {
  if (isOtaChecking.value) return '检查中'
  if (otaCheckResult.value === 'no-update') return '已是最新'
  if (otaCheckResult.value === 'error') return '检查失败'
  return '可手动检查'
})

const otaStatusIcon = computed(() => {
  if (isOtaChecking.value) return 'fas fa-sync fa-spin'
  if (otaCheckResult.value === 'no-update') return 'fas fa-check-circle'
  if (otaCheckResult.value === 'error') return 'fas fa-exclamation-triangle'
  return 'fas fa-cloud-download-alt'
})

const otaStatusClass = computed(() => {
  if (otaCheckResult.value === 'error') return 'warn'
  return 'active'
})

async function handleManualOtaCheck() {
  if (isOtaChecking.value) return
  soundManager.playClick()
  otaCheckResult.value = ''
  // silent:false → 强制绕过 24h 节流
  const info = await otaCheckForUpdate({ silent: false })
  if (info && otaHasUpdate.value) {
    showOtaUpdateModal.value = true
    return
  }
  if (otaLastError.value) {
    otaCheckResult.value = 'error'
  } else {
    otaCheckResult.value = 'no-update'
    // 5s 后自动恢复
    setTimeout(() => {
      if (otaCheckResult.value === 'no-update') otaCheckResult.value = ''
    }, 5000)
  }
}

function handleOtaSkip() {
  otaSkipUpdate()
  showOtaUpdateModal.value = false
}

async function handleOtaApply() {
  await otaApplyUpdate()
}

async function handleOtaRestart() {
  await otaRestartApp()
}

function handleOtaLater() {
  otaDismissUpdate()
  showOtaUpdateModal.value = false
}

function getFullscreenElement() {
  return document.fullscreenElement || document.webkitFullscreenElement || document.msFullscreenElement || null
}

function syncFullscreenState() {
  isFullscreen.value = !!getFullscreenElement()
}

async function enterFullscreen() {
  const el = document.documentElement
  const request = el.requestFullscreen || el.webkitRequestFullscreen || el.msRequestFullscreen
  if (request) {
    await request.call(el)
  }
}

async function exitFullscreen() {
  const exit = document.exitFullscreen || document.webkitExitFullscreen || document.msExitFullscreen
  if (exit) {
    await exit.call(document)
  }
}

async function toggleFullscreen() {
  soundManager.playClick()
  try {
    if (getFullscreenElement()) {
      await exitFullscreen()
    } else {
      await enterFullscreen()
    }
  } catch (error) {
    console.warn('全屏切换失败:', error)
  } finally {
    syncFullscreenState()
  }
}

function handleScroll() {
  const container = settingsContainerRef.value
  if (!container) return
  const max = container.scrollWidth - container.clientWidth
  if (max <= 0) {
    scrollState.value = { progress: 0, maxScroll: 0 }
  } else {
    scrollState.value = {
      progress: Math.max(0, Math.min(1, container.scrollLeft / max)),
      maxScroll: max
    }
  }
}

watch(() => props.visible, async (newVal) => {
  if (newVal) {
    syncFullscreenState()
    await nextTick()
    setTimeout(handleScroll, 50)
    window.addEventListener('resize', handleScroll)
  } else {
    window.removeEventListener('resize', handleScroll)
  }
})

const scrollStyles = computed(() => {
  if (scrollState.value.maxScroll <= 0) {
    return {
      '--left-opacity': 0.2,
      '--right-opacity': 0.2
    }
  }
  // 基础主题色为主(金黄色系), 不可滑动时透明度变低
  const leftOpacity = scrollState.value.progress > 0 ? 0.8 : 0.2
  const rightOpacity = scrollState.value.progress < 1 ? 0.8 : 0.2
  
  return {
    '--left-opacity': leftOpacity,
    '--right-opacity': rightOpacity
  }
})

function handleWheel(e) {
  const container = settingsContainerRef.value
  if (!container) return
  // 移动端（纵向滚动模式）不拦截，让浏览器自然处理
  if (window.innerWidth <= 768) return
  // 桌面端：将垂直滚轮转为水平滚动
  e.preventDefault()
  container.scrollLeft += e.deltaY
}

const showApiSettings = ref(false)
const showSoundSettings = ref(false)
const showWorldBookSettings = ref(false)
const showPresetSettings = ref(false)
const showThemeSettings = ref(false)
const showImageGenSettings = ref(false)

function closeSettingSubPanels() {
  showApiSettings.value = false
  showSoundSettings.value = false
  showWorldBookSettings.value = false
  showPresetSettings.value = false
  showThemeSettings.value = false
  showImageGenSettings.value = false
}

function handleClose() {
  soundManager.playClick()
  emit('close')
}

function openApiSettings() {
  soundManager.playClick()
  showApiSettings.value = true
}

function handleApiSettingsSaved() {
  soundManager.playSuccess()
}

function openSoundSettings() {
  soundManager.playClick()
  showSoundSettings.value = true
}

function handleSoundSettingsSaved() {
  soundManager.playSuccess()
}

function openWorldBookSettings() {
  soundManager.playClick()
  showWorldBookSettings.value = true
}

function openPresetSettings() {
  soundManager.playClick()
  showPresetSettings.value = true
}

function openThemeSettings() {
  soundManager.playClick()
  showThemeSettings.value = true
}

function handleThemeSettingsSaved() {
  soundManager.playSuccess()
}

function openImageGenSettings() {
  soundManager.playClick()
  showImageGenSettings.value = true
}

function handleImageGenSettingsSaved() {
  soundManager.playSuccess()
}

function handleAgentBridgeOpenApiSettings() {
  closeSettingSubPanels()
  showApiSettings.value = true
}

function handleAgentBridgeOpenSoundSettings() {
  closeSettingSubPanels()
  showSoundSettings.value = true
}

function handleAgentBridgeOpenThemeSettings() {
  closeSettingSubPanels()
  showThemeSettings.value = true
}

function handleAgentBridgeOpenImageGenSettings() {
  closeSettingSubPanels()
  showImageGenSettings.value = true
}

function handleAgentBridgeOpenTaskOrder() {
  closeSettingSubPanels()
  showApiSettings.value = true
}

function handleAgentBridgeOpenTaskRunSettings() {
  closeSettingSubPanels()
  showApiSettings.value = true
}

function handleAgentBridgeOpenWorldBookSettings() {
  closeSettingSubPanels()
  showWorldBookSettings.value = true
}

function handleAgentBridgeOpenPresetSettings() {
  closeSettingSubPanels()
  showPresetSettings.value = true
}

async function openNavigationTargetForAgent(targetId = '') {
  const id = String(targetId || '').trim()

  if (!id || id === 'settings.home') {
    closeSettingSubPanels()
    return '已切回设置大厅。'
  }

  if (id === 'settings.api.provider') {
    closeSettingSubPanels()
    showApiSettings.value = true
    return apiSettingsRef.value?.switchAgentViewForAgent?.('provider') || '已打开主 API 设置。'
  }

  if (id === 'settings.api.task_order') {
    closeSettingSubPanels()
    showApiSettings.value = true
    return apiSettingsRef.value?.switchAgentViewForAgent?.('order') || '已切换到任务编排。'
  }

  if (id === 'settings.api.task_run') {
    closeSettingSubPanels()
    showApiSettings.value = true
    return apiSettingsRef.value?.switchAgentViewForAgent?.('task_run_settings') || '已切换到任务调度。'
  }

  if (id === 'settings.worldbook.list' || id === 'settings.worldbook.detail') {
    closeSettingSubPanels()
    showWorldBookSettings.value = true
    return '已打开世界书设置。'
  }

  if (id === 'settings.preset.prompts') {
    closeSettingSubPanels()
    showPresetSettings.value = true
    return presetSettingsRef.value?.switchTabForAgent?.('prompts') || '已打开预设设置。'
  }

  if (id === 'settings.preset.regex') {
    closeSettingSubPanels()
    showPresetSettings.value = true
    return presetSettingsRef.value?.switchTabForAgent?.('regex') || '已切换到预设 Regex 页。'
  }

  if (id === 'settings.sound') {
    closeSettingSubPanels()
    showSoundSettings.value = true
    return '已打开音效设置。'
  }

  if (id === 'settings.theme') {
    closeSettingSubPanels()
    showThemeSettings.value = true
    return '已打开主题设置。'
  }

  if (id === 'settings.image_gen') {
    closeSettingSubPanels()
    showImageGenSettings.value = true
    return '已打开文生图设置。'
  }

  if (id === 'settings.image_gen.gallery') {
    closeSettingSubPanels()
    showImageGenSettings.value = true
    await nextTick()
    return imageGenSettingsRef.value?.openGalleryForAgent?.() || '已打开图片画廊。'
  }

  if (id === 'settings.image_gen.preview') {
    closeSettingSubPanels()
    showImageGenSettings.value = true
    await nextTick()
    if (!imageGenSettingsRef.value?.openPreviewForAgent) {
      throw new Error('文生图设置尚未准备完成。')
    }
    return imageGenSettingsRef.value.openPreviewForAgent()
  }

  return '当前目标暂未接入系统设置子页导航，已停留在设置大厅。'
}

function getAgentState() {
  let activeSubPanel = 'settings_home'
  let activeSubPanelLabel = '设置大厅'
  let childState = null

  if (showApiSettings.value) {
    activeSubPanel = 'api_settings'
    childState = apiSettingsRef.value?.getAgentState?.() || null
    activeSubPanelLabel = childState?.activePanelLabel || '主 API 设置'
  } else if (showSoundSettings.value) {
    activeSubPanel = 'sound_settings'
    activeSubPanelLabel = '音效设置'
  } else if (showWorldBookSettings.value) {
    activeSubPanel = 'worldbook_settings'
    childState = worldBookSettingsRef.value?.getAgentState?.() || null
    activeSubPanelLabel = childState?.activePanelLabel || '世界书设置'
  } else if (showPresetSettings.value) {
    activeSubPanel = 'preset_settings'
    childState = presetSettingsRef.value?.getAgentState?.() || null
    activeSubPanelLabel = childState?.activePanelLabel || '预设设置'
  } else if (showThemeSettings.value) {
    activeSubPanel = 'theme_settings'
    activeSubPanelLabel = '主题设置'
  } else if (showImageGenSettings.value) {
    activeSubPanel = 'image_gen_settings'
    childState = imageGenSettingsRef.value?.getAgentState?.() || null
    activeSubPanelLabel = childState?.activePanelLabel || '文生图设置'
  }

  return {
    activeSubPanel,
    activeSubPanelLabel,
    childState,
    availableSubPanels: ['主 API 设置', '音效设置', '世界书设置', '预设设置', '主题设置', '文生图设置']
  }
}

defineExpose({ getAgentState, openNavigationTargetForAgent })

onMounted(() => {
  window.__yishijieSettingsPanelGetAgentState = getAgentState
  window.addEventListener(AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT, handleAgentBridgeOpenApiSettings)
  window.addEventListener(AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT, handleAgentBridgeOpenSoundSettings)
  window.addEventListener(AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT, handleAgentBridgeOpenThemeSettings)
  window.addEventListener(AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT, handleAgentBridgeOpenImageGenSettings)
  window.addEventListener(AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT, handleAgentBridgeOpenTaskOrder)
  window.addEventListener(AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT, handleAgentBridgeOpenTaskRunSettings)
  window.addEventListener(AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT, handleAgentBridgeOpenWorldBookSettings)
  window.addEventListener(AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT, handleAgentBridgeOpenPresetSettings)
  document.addEventListener('fullscreenchange', syncFullscreenState)
  document.addEventListener('webkitfullscreenchange', syncFullscreenState)
  document.addEventListener('msfullscreenchange', syncFullscreenState)
  syncFullscreenState()
})

onUnmounted(() => {
  window.removeEventListener(AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT, handleAgentBridgeOpenApiSettings)
  window.removeEventListener(AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT, handleAgentBridgeOpenSoundSettings)
  window.removeEventListener(AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT, handleAgentBridgeOpenThemeSettings)
  window.removeEventListener(AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT, handleAgentBridgeOpenImageGenSettings)
  window.removeEventListener(AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT, handleAgentBridgeOpenTaskOrder)
  window.removeEventListener(AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT, handleAgentBridgeOpenTaskRunSettings)
  window.removeEventListener(AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT, handleAgentBridgeOpenWorldBookSettings)
  window.removeEventListener(AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT, handleAgentBridgeOpenPresetSettings)
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  document.removeEventListener('webkitfullscreenchange', syncFullscreenState)
  document.removeEventListener('msfullscreenchange', syncFullscreenState)
  if (window.__yishijieSettingsPanelGetAgentState === getAgentState) {
    delete window.__yishijieSettingsPanelGetAgentState
  }
})
</script>

<style scoped>
.settings-screen {
  /* 复用 DifficultySelection 风格变量 */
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
  background: rgba(15, 15, 26, 0.85); /* 比难度选择稍微深一点，以便阅读设置 */
}

.fullscreen-toggle {
  position: fixed;
  top: 12px;
  right: 12px;
  width: 28px;
  height: 28px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  z-index: 130;
  color: rgba(255, 255, 255, 0.68);
  transition: color 0.2s ease, transform 0.2s ease;
}

.fullscreen-toggle i {
  font-size: 14px;
  filter: drop-shadow(0 0 6px rgba(0, 0, 0, 0.45));
}

.fullscreen-toggle:hover {
  color: rgba(255, 255, 255, 0.95);
  transform: scale(1.08);
}

.fullscreen-toggle:active {
  transform: scale(0.94);
}

.fullscreen-toggle:focus-visible {
  outline: 1px solid rgba(255, 255, 255, 0.45);
  outline-offset: 2px;
  border-radius: 4px;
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
  margin-bottom: 50px;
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

/* 包含装饰线和滚动容器的外层包裹器 */
.settings-scroll-wrapper {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 100%;
  position: relative;
}

/* 左右滚动装饰线 */
.scroll-decoration {
  display: flex;
  align-items: center;
  gap: -5px; /* 让双箭头贴合一点 */
  padding: 0 15px;
  opacity: 0.85;
  transition: all 0.3s ease;
}

.scroll-decoration-left {
  margin-right: 5px;
}

.scroll-decoration-left .deco-arrow {
  border-color: rgba(212, 168, 83, var(--left-opacity));
  box-shadow: -2px -2px 8px rgba(212, 168, 83, calc(var(--left-opacity) * 0.5));
  transform: rotate(-45deg);
}

.scroll-decoration-right {
  margin-left: 5px;
}

.scroll-decoration-right .deco-arrow {
  border-color: rgba(212, 168, 83, var(--right-opacity));
  box-shadow: 2px 2px 8px rgba(212, 168, 83, calc(var(--right-opacity) * 0.5));
  transform: rotate(135deg);
}

.deco-arrow {
  width: 32px;
  height: 32px;
  border-top: 4px solid;
  border-left: 4px solid;
  border-radius: 2px;
  transition: border-color 0.1s ease, box-shadow 0.1s ease;
  background: transparent;
  margin: 0 -8px; /* 通过负边距让两个箭头部分重叠，形成双箭头效果 */
}

@media (max-width: 768px) {
  .scroll-decoration {
    display: none;
  }
}

/* 设置卡片容器 */
.settings-container {
  display: flex;
  justify-content: flex-start;
  gap: 20px;
  width: 100%;
  perspective: 1000px;
  flex-wrap: nowrap;
  overflow-x: auto;
  overflow-y: hidden;
  padding: 10px 20px;
  -webkit-overflow-scrolling: touch;
  /* 隐藏滚动条 */
  scrollbar-width: none; /* Firefox */
  -ms-overflow-style: none; /* IE/Edge */
  scroll-behavior: smooth;
}

/* 隐藏 Webkit 滚动条 */
.settings-container::-webkit-scrollbar {
  display: none;
}

.setting-card {
  position: relative;
  width: 200px;
  min-width: 200px;
  height: 320px;
  background: var(--glass-bg);
  border-radius: 12px;
  cursor: pointer;
  transition: all 0.4s cubic-bezier(0.25, 0.46, 0.45, 0.94);
  overflow: hidden;
  backdrop-filter: blur(10px);
  flex-shrink: 0;
}

.setting-card:not(.disabled):hover {
  transform: translateY(-10px);
  background: rgba(255, 255, 255, 0.08);
  box-shadow: 0 15px 30px rgba(0,0,0,0.3);
}

.setting-card.disabled {
  opacity: 0.6;
  cursor: not-allowed;
  filter: grayscale(0.8);
}

.card-border {
  position: absolute;
  inset: 0;
  border: 1px solid var(--glass-border);
  border-radius: 12px;
  transition: all 0.3s ease;
}

.setting-card:not(.disabled):hover .card-border {
  border-color: rgba(212, 168, 83, 0.5);
  box-shadow: inset 0 0 20px rgba(212, 168, 83, 0.1);
}

/* ===== 装饰边框 ===== */
.card-frame {
  position: absolute;
  inset: 8px;
  pointer-events: none;
  z-index: 1;
  opacity: 0.3;
  transition: opacity 0.3s;
}

.setting-card:not(.disabled):hover .card-frame {
  opacity: 0.8;
}

.frame-corner {
  position: absolute;
  width: 10px;
  height: 10px;
}

.frame-corner::before, .frame-corner::after {
  content: '';
  position: absolute;
  background: var(--gold-primary);
}

.corner-tl { top: 0; left: 0; }
.corner-tl::before { top: 0; left: 0; width: 10px; height: 1px; }
.corner-tl::after { top: 0; left: 0; width: 1px; height: 10px; }

.corner-tr { top: 0; right: 0; }
.corner-tr::before { top: 0; right: 0; width: 10px; height: 1px; }
.corner-tr::after { top: 0; right: 0; width: 1px; height: 10px; }

.corner-bl { bottom: 0; left: 0; }
.corner-bl::before { bottom: 0; left: 0; width: 10px; height: 1px; }
.corner-bl::after { bottom: 0; left: 0; width: 1px; height: 10px; }

.corner-br { bottom: 0; right: 0; }
.corner-br::before { bottom: 0; right: 0; width: 10px; height: 1px; }
.corner-br::after { bottom: 0; right: 0; width: 1px; height: 10px; }

.frame-line {
  position: absolute;
  left: 50%;
  transform: translateX(-50%);
  width: 40%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  opacity: 0.5;
}

.frame-line-top { top: 0; }
.frame-line-bottom { bottom: 0; }

/* 内容区域 */
.card-content {
  position: relative;
  z-index: 2;
  height: 100%;
  padding: 30px 20px;
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
}

.setting-icon {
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

.setting-card:not(.disabled):hover .setting-icon {
  color: var(--gold-primary);
  transform: scale(1.1);
  text-shadow: 0 0 15px var(--gold-glow);
}

.setting-info {
  margin-bottom: 20px;
}

.setting-name {
  font-size: 20px;
  color: var(--text-secondary);
  margin: 0 0 4px;
  font-weight: 500;
  transition: color 0.3s ease;
}

.setting-card:not(.disabled):hover .setting-name {
  color: var(--text-primary);
}

.setting-name-en {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 2px;
  text-transform: uppercase;
}

.setting-desc {
  flex: 1;
  font-size: 12px;
  color: var(--text-dim);
  line-height: 1.6;
  opacity: 0.7;
  margin-bottom: 15px;
}

.setting-card:not(.disabled):hover .setting-desc {
  opacity: 1;
  color: var(--text-secondary);
}

.setting-status {
  font-size: 12px;
  padding: 4px 12px;
  border-radius: 20px;
  border: 1px solid transparent;
}

.setting-status.active {
  color: var(--gold-light);
  border-color: rgba(212, 168, 83, 0.3);
  background: rgba(212, 168, 83, 0.1);
}

.setting-status.pending {
  color: var(--text-dim);
  border-color: rgba(255, 255, 255, 0.1);
}

/* 底部操作栏 */
.action-bar {
  margin-top: 60px;
  display: flex;
  justify-content: center;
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

/* 动画 */
.settings-enter-active,
.settings-leave-active {
  transition: opacity 0.4s ease;
}

.settings-enter-from,
.settings-leave-to {
  opacity: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .settings-container {
    flex-direction: column;
    align-items: center;
    height: 65vh;
    overflow-y: auto;
    overflow-x: hidden;
    padding-bottom: 20px;
    flex-wrap: nowrap;
    justify-content: flex-start;
    /* 隐藏滚动条 */
    scrollbar-width: none; /* Firefox */
    -ms-overflow-style: none; /* IE/Edge */
    -webkit-overflow-scrolling: touch;
    /* 允许纵向触摸滚动 */
    touch-action: pan-y;
  }

  .settings-container::-webkit-scrollbar {
    display: none; /* Chrome/Safari/Edge */
  }

  .setting-card {
    width: 100%;
    max-width: 340px;
    height: 100px;
    flex-direction: row;
    padding: 0;
    flex-shrink: 0;
  }

  .card-content {
    flex-direction: row;
    align-items: center;
    text-align: left;
    gap: 15px;
    padding: 0 20px;
    width: 100%;
  }

  .setting-icon {
    margin: 0;
    width: 40px;
    height: 40px;
    font-size: 20px;
  }

  .setting-info {
    flex: 1;
    margin: 0;
  }

  .setting-name {
    font-size: 16px;
  }

  .setting-desc {
    display: none;
  }

  .setting-status {
    font-size: 10px;
    padding: 2px 8px;
  }

  .action-bar {
    margin-top: 30px;
  }
}
</style>