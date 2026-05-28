<template>
  <div class="start-screen">
    <!-- 动态背景 - 原神风格 -->
    <div class="background-layer">
      <!-- 背景图片 -->
      <div class="bg-image" :style="{ backgroundImage: `url(${currentStartBg})` }"></div>
      <!-- 背景渐变 -->
      <div class="bg-gradient"></div>
      <!-- 光晕效果 -->
      <div class="bg-glow glow-1"></div>
      <div class="bg-glow glow-2"></div>
      <div class="bg-glow glow-3"></div>
      <!-- 星尘粒子 -->
      <div class="bg-particles">
        <div v-for="i in 30" :key="i" class="particle" :style="getParticleStyle(i)"></div>
      </div>
      <!-- 飘落的光点 -->
      <div class="floating-lights">
        <div v-for="i in 15" :key="'light-'+i" class="floating-light" :style="getFloatingLightStyle(i)"></div>
      </div>
    </div>

    <!-- 装饰元素 -->
    <div class="deco-elements">
      <!-- 顶部装饰线 -->
      <div class="deco-line-top"></div>
      <!-- 角落装饰 -->
      <div class="corner-deco corner-tl"></div>
      <div class="corner-deco corner-tr"></div>
      <div class="corner-deco corner-bl"></div>
      <div class="corner-deco corner-br"></div>
    </div>

    <!-- 左上角公告按钮 -->
    <button
      class="announcement-toggle"
      :class="{ 'is-returning': isReturning }"
      type="button"
      title="查看公告"
      :style="{ left: avatarPos.x + 'px', top: avatarPos.y + 'px' }"
      @mousedown.prevent="startDrag"
      @touchstart="startDrag"
      @click="handleAvatarClick"
      @mouseenter="soundManager.playHover()"
    >
      <!-- 翅膀 -->
      <div class="avatar-wings" :class="{ 'is-flying': isDragging || isReturning }">
        <svg class="wing left" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M 95,45 Q 50,0 5,20 Q 20,30 40,25 Q 20,40 10,50 Q 30,55 45,45 Q 30,70 25,80 Q 70,80 95,45 Z" fill="rgba(255,255,255,0.9)" stroke="#d4a853" stroke-width="3" stroke-linejoin="round"/>
        </svg>
        <svg class="wing right" viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
          <path d="M 95,45 Q 50,0 5,20 Q 20,30 40,25 Q 20,40 10,50 Q 30,55 45,45 Q 30,70 25,80 Q 70,80 95,45 Z" fill="rgba(255,255,255,0.9)" stroke="#d4a853" stroke-width="3" stroke-linejoin="round"/>
        </svg>
      </div>

      <img :src="maidenAvatar" alt="公告" class="maiden-avatar" />
      
      <!-- 拖拽提示气泡 -->
      <Transition name="popup-fade">
        <div v-if="showPopup" class="avatar-popup">
          {{ popupText }}
        </div>
      </Transition>
    </button>

    <!-- 右上角全屏按钮（仅开始页面显示） -->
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

    <!-- 右上角 DLC 入口 -->
    <button
      v-if="!showSettingsPanel && !showContactPanel && !showAnnouncementPanel && !showLoginPanel && !showAccountPanel && !showMultiplayerHub && !showRoomLobby"
      class="dlc-library-toggle"
      type="button"
      title="打开 DLC"
      aria-label="打开 DLC"
      @click="handleOpenDlcLibrary"
      @mouseenter="soundManager.playHover()"
    >
      <div class="dlc-info-group">
        <span class="dlc-main-text">DLC</span>
        <span class="dlc-sub-text">{{ activeDlcIndicator }}</span>
        <div class="dlc-deco-line"></div>
      </div>
      <div class="dlc-icon-wrapper">
        <div class="icon-ring"></div>
        <i class="fas fa-book"></i>
      </div>
    </button>

    <!-- 主内容区 - 标题居中 -->
    <div class="main-content">
      <!-- 标题区域 -->
      <div class="title-section">
        <div class="title-glow"></div>
        <div class="title-wrapper">

          <div class="logo-container">
            <img :src="titleLogo" alt="异界转生录" class="main-logo" />
          </div>

        </div>
      </div>
    </div>

    <!-- 菜单区域 - PC端左下角 -->
    <div class="menu-section">
      <div class="menu-container">
        <button
          class="menu-btn"
          :class="{ 'disabled-btn': !isLoggedIn || hasNewVersionUpdate }"
          @click="hasNewVersionUpdate ? handleRefreshForUpdate() : handleNewGame()"
          @mouseenter="soundManager.playHover()"
        >
          <div class="btn-bg"></div>
          <div class="btn-frame">
            <div class="frame-left">
              <span class="frame-dot"></span>
              <span class="frame-line-h"></span>
            </div>
            <div class="frame-right">
              <span class="frame-line-h"></span>
              <span class="frame-dot"></span>
            </div>
            <div class="frame-top"></div>
            <div class="frame-bottom"></div>
          </div>
          <div class="btn-content">
            <div class="btn-icon">
              <i :class="hasNewVersionUpdate ? 'fas fa-sync-alt' : 'fas fa-play'"></i>
            </div>
            <div class="btn-text">
              <span class="btn-label-cn">{{ hasNewVersionUpdate ? '请刷新更新' : '开始新游戏' }}</span>
              <span class="btn-label-en">{{ hasNewVersionUpdate ? 'REFRESH TO UPDATE' : 'NEW GAME' }}</span>
            </div>
          </div>
        </button>

        <button
          class="menu-btn"
          :class="{ 'disabled-btn': !isLoggedIn || hasNewVersionUpdate }"
          @click="hasNewVersionUpdate ? handleRefreshForUpdate() : handleContinue()"
          @mouseenter="soundManager.playHover()"
        >
          <div class="btn-bg"></div>
          <div class="btn-frame">
            <div class="frame-left">
              <span class="frame-dot"></span>
              <span class="frame-line-h"></span>
            </div>
            <div class="frame-right">
              <span class="frame-line-h"></span>
              <span class="frame-dot"></span>
            </div>
            <div class="frame-top"></div>
            <div class="frame-bottom"></div>
          </div>
          <div class="btn-content">
            <div class="btn-icon">
              <i :class="hasNewVersionUpdate ? 'fas fa-sync-alt' : 'fas fa-book-open'"></i>
            </div>
            <div class="btn-text">
              <span class="btn-label-cn">{{ hasNewVersionUpdate ? '请刷新更新' : '继续游戏' }}</span>
              <span class="btn-label-en">{{ hasNewVersionUpdate ? 'REFRESH TO UPDATE' : 'CONTINUE' }}</span>
            </div>
          </div>
        </button>

        <button
          class="menu-btn"
          :class="{ 'disabled-btn': !isLoggedIn || hasNewVersionUpdate }"
          @click="hasNewVersionUpdate ? handleRefreshForUpdate() : handleMultiplayer()"
          @mouseenter="soundManager.playHover()"
        >
          <div class="btn-bg"></div>
          <div class="btn-frame">
            <div class="frame-left">
              <span class="frame-dot"></span>
              <span class="frame-line-h"></span>
            </div>
            <div class="frame-right">
              <span class="frame-line-h"></span>
              <span class="frame-dot"></span>
            </div>
            <div class="frame-top"></div>
            <div class="frame-bottom"></div>
          </div>
          <div class="btn-content">
            <div class="btn-icon">
              <i :class="hasNewVersionUpdate ? 'fas fa-sync-alt' : 'fas fa-globe'"></i>
            </div>
            <div class="btn-text">
              <span class="btn-label-cn">{{ hasNewVersionUpdate ? '请刷新更新' : '联机模式' }}</span>
              <span class="btn-label-en">{{ hasNewVersionUpdate ? 'REFRESH TO UPDATE' : 'MULTIPLAYER' }}</span>
            </div>
          </div>
        </button>

        <button
          class="menu-btn"
          @click="handleSettings"
          @mouseenter="soundManager.playHover()"
        >
          <div class="btn-bg"></div>
          <div class="btn-frame">
            <!-- 左侧装饰 -->
            <div class="frame-left">
              <span class="frame-dot"></span>
              <span class="frame-line-h"></span>
            </div>
            <!-- 右侧装饰 -->
            <div class="frame-right">
              <span class="frame-line-h"></span>
              <span class="frame-dot"></span>
            </div>
            <!-- 上边框 -->
            <div class="frame-top"></div>
            <!-- 下边框 -->
            <div class="frame-bottom"></div>
          </div>
          <div class="btn-content">
            <div class="btn-icon">
              <i class="fas fa-cog"></i>
            </div>
            <div class="btn-text">
              <span class="btn-label-cn">系统设置</span>
              <span class="btn-label-en">SETTINGS</span>
            </div>
          </div>
        </button>
      </div>
    </div>

    <!-- 联系我们 & 账号系统 -->
    <div class="social-area">
      <button v-if="!isLoggedIn" class="social-link login-link" @click="handleLogin" @mouseenter="soundManager.playHover()">
        <div class="btn-bg"></div>
        <i class="fas fa-user-circle"></i>
        <div class="social-text">
          <span class="social-main">账号登录</span>
          <span class="social-sub">云端存档 / 创意工坊</span>
        </div>
      </button>
      
      <button v-else class="social-link user-profile-link" @click="handleAccount" @mouseenter="soundManager.playHover()" title="点击管理档案">
        <div class="btn-bg"></div>
        <i class="fas fa-user-check" style="color: #4ade80;"></i>
        <div class="social-text">
          <span class="social-main">{{ currentUser.username || '已登录' }}</span>
          <span class="social-sub" style="color: #81c784;">管理档案</span>
        </div>
      </button>

      <button class="social-link contact-link" @click="handleContact" @mouseenter="soundManager.playHover()">
        <div class="btn-bg"></div>
        <i class="fas fa-address-book"></i>
        <div class="social-text">
          <span class="social-main">联系我们</span>
          <span class="social-sub">DC群聊 / 支持一下</span>
        </div>
      </button>
    </div>

    <!-- 在线人数显示 -->
    <div class="online-count">
      <i class="fas fa-users"></i>
      <span class="online-text">在线人数: {{ onlineCount }}</span>
    </div>

    <!-- 底部状态提示 -->
    <div class="footer-info">
      <span v-if="hasNewVersionUpdate" class="footer-text warning-text" style="cursor: pointer;" @click="handleRefreshForUpdate">
        检测到新版本，请刷新页面进行更新<br>
        <span style="font-size: 10px; letter-spacing: 2px; opacity: 0.7;">NEW VERSION DETECTED — PLEASE REFRESH TO UPDATE</span>
      </span>
      <span v-else class="footer-text" :class="{ 'warning-text': !isLoggedIn }">
        {{ isLoggedIn ? 'PRESS ANY KEY TO START' : 'PLEASE LOGIN TO START YOUR ADVENTURE' }}
      </span>
    </div>

    <!-- 添加到桌面提示 -->
    <Transition name="install-guide-fade">
      <div v-if="showPWAInstallPrompt" class="install-guide-mask">
        <div class="gs-prompt">
          <div class="gs-prompt-border">
            <div class="gs-corner-tl"></div>
            <div class="gs-corner-tr"></div>
            <div class="gs-corner-bl"></div>
            <div class="gs-corner-br"></div>
          </div>
          
          <div class="gs-prompt-inner">
            <div class="gs-prompt-header">
              <div class="gs-prompt-avatar-wrapper">
                <div class="gs-avatar-ring"></div>
                <img :src="maidenAvatar" alt="圣女引导" class="gs-prompt-avatar" />
              </div>
              <div class="gs-prompt-title-group">
                <span class="gs-prompt-subtitle">HOLY MAIDEN NOTICE</span>
                <h3 class="gs-prompt-title">要将《异界转生录》添加到桌面吗？</h3>
                <div class="gs-prompt-divider">
                  <span class="gs-div-line"></span>
                  <span class="gs-div-diamond"></span>
                  <span class="gs-div-line"></span>
                </div>
              </div>
            </div>

            <div class="gs-prompt-body">
              <p class="gs-prompt-desc">
                圣女建议你把入口留在桌面上。<br>下次想进入异世界时，只需轻轻一点，就能更快启程。
              </p>

              <div class="gs-prompt-status is-ready">
                <i class="fas fa-check-circle"></i>
                <span>
                  点击“安装”后，浏览器将唤起应用安装面板；完成后即可从桌面更快进入异世界。
                </span>
              </div>
            </div>

            <div class="gs-prompt-actions">
              <button type="button" class="gs-btn gs-btn-deny" @click="handleSkipInstallPrompt">
                <span class="gs-btn-text">否，直接开始</span>
              </button>
              <button
                type="button"
                class="gs-btn gs-btn-accept"
                @click="handleConfirmInstallPrompt"
              >
                <i class="fas fa-download"></i>
                <span class="gs-btn-text">安装</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </Transition>

    <!-- OTA 应用更新对话框（仅原生壳启动时弹） -->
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
      @background="handleOtaBackground"
    />

    <!-- OTA 后台下载悬浮球 -->
    <UpdateFloatingBall
      :visible="otaIsBackground && (otaUiPhase === 'downloading' || otaUiPhase === 'applying' || otaUiPhase === 'done' || otaUiPhase === 'error')"
      :progress="otaProgress"
      :phase="otaUiPhase"
      @click="handleOtaBringToForeground"
    />

    <!-- 设置面板 -->
    <SettingsPanel
      ref="settingsPanelRef"
      :visible="showSettingsPanel"
      @close="showSettingsPanel = false"
    />

    <ContactPanel
      ref="contactPanelRef"
      :visible="showContactPanel"
      @close="showContactPanel = false"
    />

    <!-- 公告弹窗 -->
    <AnnouncementPanel
      ref="announcementPanelRef"
      :visible="showAnnouncementPanel"
      :auto-open-announcement="announcementAutoOpen"
      @close="showAnnouncementPanel = false; announcementAutoOpen = false"
    />

    <!-- 登录弹窗 -->
    <LoginPanel
      ref="loginPanelRef"
      :visible="showLoginPanel"
      @close="showLoginPanel = false"
      @login-success="onLoginSuccess"
    />

    <!-- 账户管理弹窗 -->
    <AccountPanel
      ref="accountPanelRef"
      :visible="showAccountPanel"
      :currentUser="currentUser"
      @close="showAccountPanel = false"
      @update-user="onUserUpdate"
      @logout="performLogout"
      @open-shop="handleOpenShop"
    />

    <!-- 联机大厅面板 -->
    <MultiplayerHub
      v-if="showMultiplayerHub"
      :visible="showMultiplayerHub"
      @close="handleCloseMultiplayerHub"
      @enter-room="onEnterRoom"
    />

    <!-- 联机模式全屏过渡动画 -->
    <div class="multiplayer-transition-overlay" :class="[transitionState, { 'dark-mode': isDarkMode }]">
      <div class="transition-content" v-show="!isClosingTransition">
        <div class="icon-container">
          <div class="transition-particle" style="--tx: -120px; --ty: -80px; animation-delay: 0.05s"></div>
          <div class="transition-particle" style="--tx: 100px; --ty: -100px; animation-delay: 0.15s"></div>
          <div class="transition-particle" style="--tx: -90px; --ty: 110px; animation-delay: 0.1s"></div>
          <div class="transition-particle" style="--tx: 110px; --ty: 90px; animation-delay: 0.2s"></div>
          <div class="transition-particle" style="--tx: 0px; --ty: -130px; animation-delay: 0.0s"></div>
          <div class="transition-particle" style="--tx: 0px; --ty: 130px; animation-delay: 0.25s"></div>
          <i class="fas fa-globe"></i>
        </div>
        <div class="text-container">
          <span style="--i:1">M</span>
          <span style="--i:2">U</span>
          <span style="--i:3">L</span>
          <span style="--i:4">T</span>
          <span style="--i:5">I</span>
          <span style="--i:6">P</span>
          <span style="--i:7">L</span>
          <span style="--i:8">A</span>
          <span style="--i:9">Y</span>
          <span style="--i:10">E</span>
          <span style="--i:11">R</span>
        </div>
      </div>

      <div class="transition-content closing-content" v-show="isClosingTransition">
        <div class="icon-container">
          <i class="fas fa-door-open"></i>
        </div>
        <div class="text-container">
          <span style="--i:1">R</span>
          <span style="--i:2">E</span>
          <span style="--i:3">T</span>
          <span style="--i:4">U</span>
          <span style="--i:5">R</span>
          <span style="--i:6">N</span>
        </div>
      </div>
    </div>

    <!-- 房间准备室 -->
    <RoomLobby
      v-if="showRoomLobby"
      :visible="showRoomLobby"
      @leave="onLeaveRoom"
      @game-start="onGameStart"
    />
  </div>
</template>

<script setup>
import { ref, onMounted, onUnmounted, computed, watch } from 'vue'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useAppStore } from '../stores/appStore'
import { useMultiplayerStore } from '../stores/multiplayerStore'
import SettingsPanel from './SettingsPanel.vue'
import ContactPanel from './ContactPanel.vue'
import AnnouncementPanel from './AnnouncementPanel.vue'
import LoginPanel from './LoginPanel.vue'
import AccountPanel from './AccountPanel.vue'
import MultiplayerHub from './MultiplayerHub.vue'
import RoomLobby from './RoomLobby.vue'
import AppUpdateModal from './AppUpdateModal.vue'
import UpdateFloatingBall from './UpdateFloatingBall.vue'
import { useAppUpdate } from '../composables/useAppUpdate'
import startBg from '../assets/start_bg.jpg'
import mobileStartBg from '../../dtfy5d.jpg'
import defaultTitleLogo from '../assets/title_logo.png'
import maidenAvatar from '../assets/holy_maiden_chibi_transparent.png'

// 应用版本号——每次发布新版本时更新此值即可触发"检测到新版本"提示与公告弹出
const APP_VERSION = '4.4.0'
const APP_VERSION_STORAGE_KEY = 'yishijie_last_seen_version'

const emit = defineEmits(['start-game', 'continue-game', 'open-settings', 'open-dlc-library'])
const dialog = useDialog()
const showPWAInstallPrompt = ref(false)
const canInstallToDesktop = ref(false)
const pendingGameEntryAction = ref('start-game')
const INSTALL_AVAILABLE_EVENT = 'yishijie:install-available'
const INSTALL_CLEARED_EVENT = 'yishijie:install-cleared'
const GLOBAL_INSTALL_PROMPT_KEY = '__yishijieDeferredPrompt'
const PWA_INSTALLED_STORAGE_KEY = 'yishijie_pwa_installed'
let deferredPrompt = null
const appStore = useAppStore()
const mpStore = useMultiplayerStore()

// DLC 背景自定义
const dlcBgDesign = ref(null)

const isDarkMode = computed(() => appStore.globalConfig.theme?.adventureTheme === 'dark')
const activeDlcIndicator = computed(() => appStore.activeDlcId ? '已应用篇章' : '尚未应用')
const isMobileViewport = ref(typeof window !== 'undefined' && window.innerWidth <= 768)

const currentStartBg = computed(() => {
  const bg = dlcBgDesign.value?.startScreen
  if (isMobileViewport.value) {
    // 手机端：优先用手机端背景 → 回退到电脑端背景 → 默认
    return bg?.mobileBg || bg?.desktopBg || mobileStartBg
  }
  // 电脑端：优先用电脑端背景 → 默认
  return bg?.desktopBg || startBg
})

const titleLogo = computed(() => {
  const custom = dlcBgDesign.value?.startScreen?.titleImage
  return custom || defaultTitleLogo
})

const showSettingsPanel = ref(false)
const showContactPanel = ref(false)
const showAnnouncementPanel = ref(false)
const announcementAutoOpen = ref(false)
const hasNewVersionUpdate = ref(false)
const showLoginPanel = ref(false)
const showAccountPanel = ref(false)
const showMultiplayerHub = ref(false)
const showRoomLobby = ref(false)
const onlineCount = ref(0)
const isFullscreen = ref(false)
const transitionState = ref('idle')

const isClosingTransition = computed(() => transitionState.value.startsWith('closing'))

// ===== OTA 应用更新（仅原生壳：EXE / APK） =====
const {
  hasUpdate: otaHasUpdate,
  updateInfo: otaUpdateInfo,
  downloadProgress: otaProgress,
  downloadSpeed: otaSpeed,
  downloadEta: otaEta,
  downloadedBytes: otaDownloadedBytes,
  isApplied: otaIsApplied,
  lastError: otaLastError,
  phase: otaPhase,
  isElectron: otaIsElectron,
  isCapacitorApp: otaIsCapacitorApp,
  isBackgroundDownload: otaIsBackground,
  checkForUpdate: otaCheckForUpdate,
  applyUpdate: otaApplyUpdate,
  restartApp: otaRestartApp,
  skipUpdate: otaSkipUpdate,
  dismissUpdate: otaDismissUpdate,
  clearError: otaClearError,
  goBackgroundDownload: otaGoBackground,
  bringToForeground: otaBringToForeground
} = useAppUpdate()

const showOtaUpdateModal = ref(false)
// 把 phase 'idle'/'checking' 折叠成 'available'：弹窗只接受 available/downloading/applying/done/error
const otaUiPhase = computed(() => {
  const p = otaPhase.value
  if (p === 'idle' || p === 'checking') return 'available'
  return p // 现在 useAppUpdate 已经正确返回 'error'
})

function handleOtaSkip() {
  otaSkipUpdate()
  showOtaUpdateModal.value = false
}

async function handleOtaApply() {
  // 状态会被 useAppUpdate 内部驱动，弹窗保持打开
  const r = await otaApplyUpdate()
  if (r.ok && r.type === 'bundle') {
    // 安装成功，Electron 上自动重启
    if (otaIsElectron) {
      // 稍等 1 秒让用户看到"完成"状态
      await new Promise(resolve => setTimeout(resolve, 1000))
      await otaRestartApp()
    }
    // APK / 其他平台：弹窗停留在 done 状态，等用户手动操作
  }
  // 如果 !r.ok，lastError 已被设置，弹窗会切到 error phase
}

async function handleOtaRestart() {
  const r = await otaRestartApp()
  if (!r.ok) {
    console.warn('[OTA] 重启失败：', r.message)
  }
}

function handleOtaLater() {
  otaDismissUpdate()
  showOtaUpdateModal.value = false
}

function handleOtaBackground() {
  otaGoBackground()
}

function handleOtaBringToForeground() {
  otaBringToForeground()
}

async function runStartupOtaCheck() {
  if (!isNativeShell()) return
  // 如果已经在下载/安装/已完成状态，不重复检查
  if (otaPhase.value === 'downloading' || otaPhase.value === 'applying' || otaPhase.value === 'done') return
  try {
    // 启动随机延迟 0.8~4.5s，平滑高峰期突发流量并让首屏先渲染
    const jitter = Math.floor(800 + Math.random() * 3700)
    await new Promise((r) => setTimeout(r, jitter))

    const info = await otaCheckForUpdate({ silent: true })
    if (info && otaHasUpdate.value) {
      showOtaUpdateModal.value = true
    }
  } catch (e) {
    console.warn('[OTA] 启动检查失败:', e)
  }
}

const ONLINE_API_BASE_URL = 'https://api.yijzsl.online/api'
const ONLINE_COUNT_REFRESH_INTERVAL_MS = 15000

let onlineCountTimer = null

// 账号登录状态
const currentUser = ref(null)
const isLoggedIn = computed(() => !!currentUser.value)
const settingsPanelRef = ref(null)
const contactPanelRef = ref(null)
const announcementPanelRef = ref(null)
const loginPanelRef = ref(null)
const accountPanelRef = ref(null)

// 头像拖拽逻辑
const avatarPos = ref({ x: 20, y: 20 }) // 初始值，onMounted 中根据屏幕宽度调整
const isDragging = ref(false)
const isReturning = ref(false)
const popupText = ref('')
const showPopup = ref(false)
let dragTimeout = null
let dragStartTimer = null

const dragTexts = [
  "你干嘛拖我！",
  "别拽了，头饰要掉了！",
  "呜呜，放开我...",
  "再拖我要生气了哦！",
  "神明在看着你呢！"
]

function startDrag(e) {
  if (isReturning.value) return
  
  // 如果是鼠标右键点击，则不触发
  if (e.button === 2) return
  
  let startX = e.clientX || (e.touches ? e.touches[0].clientX : 0)
  let startY = e.clientY || (e.touches ? e.touches[0].clientY : 0)
  let initialX = avatarPos.value.x
  let initialY = avatarPos.value.y

  isDragging.value = false
  let isLongPress = false

  dragStartTimer = setTimeout(() => {
    isLongPress = true
  }, 300)

  function onMove(ev) {
    if (!isLongPress) return
    isDragging.value = true
    const currentX = ev.clientX || (ev.touches ? ev.touches[0].clientX : startX)
    const currentY = ev.clientY || (ev.touches ? ev.touches[0].clientY : startY)
    
    avatarPos.value.x = initialX + (currentX - startX)
    avatarPos.value.y = initialY + (currentY - startY)

    if (!showPopup.value && (Math.abs(currentX - startX) > 5 || Math.abs(currentY - startY) > 5)) {
      popupText.value = dragTexts[Math.floor(Math.random() * dragTexts.length)]
      showPopup.value = true
      if (dragTimeout) clearTimeout(dragTimeout)
      dragTimeout = setTimeout(() => {
        showPopup.value = false
      }, 2000)
    }
  }

  function onEnd() {
    clearTimeout(dragStartTimer)
    dragStartTimer = null
    document.removeEventListener('mousemove', onMove)
    document.removeEventListener('mouseup', onEnd)
    document.removeEventListener('touchmove', onMove)
    document.removeEventListener('touchend', onEnd)

    if (isDragging.value) {
      isReturning.value = true
      isDragging.value = false
      
      popupText.value = "我飞回来啦~"
      showPopup.value = true
      if (dragTimeout) clearTimeout(dragTimeout)

      // 飞回原位
      avatarPos.value = getInitialAvatarPos()

      setTimeout(() => {
        isReturning.value = false
        showPopup.value = false
      }, 1500)
    }
  }

  document.addEventListener('mousemove', onMove)
  document.addEventListener('mouseup', onEnd)
  document.addEventListener('touchmove', onMove, { passive: true })
  document.addEventListener('touchend', onEnd)
}

function handleAvatarClick() {
  if (!isDragging.value && !isReturning.value) {
    soundManager.playClick()
    showAnnouncementPanel.value = true
  }
  setTimeout(() => {
    isDragging.value = false
  }, 50)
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

function getInitialAvatarPos() {
  if (window.innerWidth <= 768) {
    // 移动端：右下角角标中心，避免遮挡顶部社交按钮
    const avatarSize = 80
    const cornerInset = 20
    const cornerSize = 40
    const cornerCenterOffset = cornerInset + cornerSize / 2

    return {
      x: Math.max(0, window.innerWidth - cornerCenterOffset - avatarSize / 2),
      y: Math.max(0, window.innerHeight - cornerCenterOffset - avatarSize / 2)
    }
  }
  // PC 端：左上角
  return { x: 20, y: 20 }
}

function syncViewportLayout() {
  if (typeof window === 'undefined') return
  isMobileViewport.value = window.innerWidth <= 768
  if (!isDragging.value && !isReturning.value) {
    avatarPos.value = getInitialAvatarPos()
  }
}

async function refreshOnlineCount() {
  try {
    const response = await fetch(`${ONLINE_API_BASE_URL}/online/count`)
    if (!response.ok) return

    const data = await response.json().catch(() => null)
    const nextCount = Number(data?.onlineCount)
    if (Number.isFinite(nextCount) && nextCount >= 0) {
      onlineCount.value = nextCount
    }
  } catch {
    // 在线人数统计失败不应影响主流程
  }
}

function startOnlineCountTracking() {
  refreshOnlineCount()

  if (onlineCountTimer) clearInterval(onlineCountTimer)

  onlineCountTimer = setInterval(refreshOnlineCount, ONLINE_COUNT_REFRESH_INTERVAL_MS)
}

function stopOnlineCountTracking() {
  if (onlineCountTimer) {
    clearInterval(onlineCountTimer)
    onlineCountTimer = null
  }
}

function syncInstallPromptStateFromWindow() {
  if (typeof window === 'undefined') {
    deferredPrompt = null
    canInstallToDesktop.value = false
    return
  }

  deferredPrompt = window[GLOBAL_INSTALL_PROMPT_KEY] || null
  canInstallToDesktop.value = !!deferredPrompt
}

function handleInstallAvailableEvent(event) {
  deferredPrompt = event?.detail?.promptEvent || window[GLOBAL_INSTALL_PROMPT_KEY] || null
  canInstallToDesktop.value = !!deferredPrompt
}

function handleInstallClearedEvent() {
  if (typeof window !== 'undefined') {
    window[GLOBAL_INSTALL_PROMPT_KEY] = null
  }

  deferredPrompt = null
  canInstallToDesktop.value = false
}

function hasStoredInstalledPwa() {
  if (typeof localStorage === 'undefined') return false

  try {
    return localStorage.getItem(PWA_INSTALLED_STORAGE_KEY) === '1'
  } catch {
    return false
  }
}

function rememberInstalledPwa() {
  if (typeof localStorage === 'undefined') return

  try {
    localStorage.setItem(PWA_INSTALLED_STORAGE_KEY, '1')
  } catch {
    // 忽略本地存储失败，避免影响主流程
  }
}

function shouldSkipInstallPrompt() {
  // 在 Electron 桌面端或 Capacitor 移动端原生壳内，本身已经是"安装好的应用"，
  // 不应该再显示 PWA "添加到桌面" 提示
  if (isNativeShell()) {
    rememberInstalledPwa()
    return true
  }

  if (isRunningAsInstalledApp()) {
    rememberInstalledPwa()
    return true
  }

  return hasStoredInstalledPwa()
}

/**
 * 是否运行在 Electron / Capacitor 等原生壳内。
 * 三重判断（任意一条满足即可），保证最大可靠性：
 *   1. 构建期注入的 BUILD_TARGET 标志（最可靠）
 *   2. Electron preload 暴露的 window.yishijieNative
 *   3. Capacitor 注入的 window.Capacitor
 *   4. UA 字符串包含 "Electron"
 */
function isNativeShell() {
  try {
    const buildTarget = import.meta.env?.BUILD_TARGET
    if (buildTarget === 'electron' || buildTarget === 'capacitor') return true

    if (typeof window !== 'undefined') {
      if (window.yishijieNative?.platform) return true
      if (window.Capacitor?.isNativePlatform?.()) return true
      const ua = navigator?.userAgent || ''
      if (/Electron/i.test(ua)) return true
    }
  } catch {
    // 忽略环境探测错误，默认认为不是原生壳
  }
  return false
}

function waitForInstallPromptAvailability(timeoutMs = 4500) {
  syncInstallPromptStateFromWindow()

  if (deferredPrompt) {
    return Promise.resolve(true)
  }

  if (typeof window === 'undefined') {
    return Promise.resolve(false)
  }

  return new Promise((resolve) => {
    let settled = false

    const cleanup = () => {
      window.removeEventListener(INSTALL_AVAILABLE_EVENT, onAvailable)
      window.clearTimeout(timer)
    }

    const finish = (value) => {
      if (settled) return
      settled = true
      cleanup()
      resolve(value)
    }

    const onAvailable = (event) => {
      handleInstallAvailableEvent(event)
      finish(!!deferredPrompt)
    }

    const timer = window.setTimeout(() => {
      syncInstallPromptStateFromWindow()
      finish(!!deferredPrompt)
    }, timeoutMs)

    window.addEventListener(INSTALL_AVAILABLE_EVENT, onAvailable)
  })
}

// 加载 DLC 背景自定义配置
async function loadDlcBackgroundDesign() {
  try {
    const pack = await appStore.getActiveDlcPack()
    if (pack?.data?.backgroundDesign) {
      dlcBgDesign.value = pack.data.backgroundDesign
    } else {
      dlcBgDesign.value = null
    }
  } catch (e) {
    console.warn('加载 DLC 背景配置失败:', e)
    dlcBgDesign.value = null
  }
}

// 当 activeDlcId 变化时重新加载背景配置
watch(() => appStore.activeDlcId, () => {
  loadDlcBackgroundDesign()
})

onMounted(() => {
  // 加载 DLC 背景自定义
  loadDlcBackgroundDesign()

  // 刷新在线人数显示；在线会话上报由 App 根组件统一处理，避免切换页面时漏计。
  startOnlineCountTracking()

  // 监听全屏状态变化（如 ESC 退出）
  document.addEventListener('fullscreenchange', syncFullscreenState)
  document.addEventListener('webkitfullscreenchange', syncFullscreenState)
  document.addEventListener('msfullscreenchange', syncFullscreenState)
  syncFullscreenState()

  // 版本更新检测：对比当前版本与上次运行版本
  checkVersionUpdate()

  // 初始化视口状态与头像位置
  syncViewportLayout()
  window.addEventListener('resize', syncViewportLayout)

  // 检查本地登录状态
  checkLoginStatus()

  if (isRunningAsInstalledApp()) {
    rememberInstalledPwa()
  }

  // 同步全局 PWA 安装状态
  syncInstallPromptStateFromWindow()
  window.addEventListener(INSTALL_AVAILABLE_EVENT, handleInstallAvailableEvent)
  window.addEventListener(INSTALL_CLEARED_EVENT, handleInstallClearedEvent)

  // 联机房间被动退出（被踢/超时回收）提示
  window.addEventListener('kicked-from-room', handleKickedFromRoomEvent)
  window.addEventListener('room-inactive-closed', handleRoomInactiveClosedEvent)
  window.addEventListener('open-room-lobby', handleOpenRoomLobbyEvent)
  window.addEventListener('yishijie:sw-update-available', handleSwUpdateAvailable)

  if (typeof window !== 'undefined' && window.__pendingRoomLobby) {
    window.__pendingRoomLobby = false
    handleOpenRoomLobbyEvent()
  }

  // OTA：仅原生壳（EXE/APK）启动时检查更新（每次重新进入若有更新都弹）
  runStartupOtaCheck()
})

function checkLoginStatus() {
  const token = localStorage.getItem('yishijie_token')
  const userStr = localStorage.getItem('yishijie_user')
  if (token && userStr) {
    try {
      const user = JSON.parse(userStr)
      currentUser.value = user
      if (user.play_time !== undefined) {
        const store = useAppStore()
        if (user.play_time > store.playTimeStats.totalSeconds) {
          store.playTimeStats.totalSeconds = user.play_time
          store.playTimeStats.lastRecordTime = Date.now()
        }
      }
    } catch (e) {
      console.error('解析用户信息失败', e)
    }
  }
}

onUnmounted(() => {
  stopOnlineCountTracking()
  document.removeEventListener('fullscreenchange', syncFullscreenState)
  document.removeEventListener('webkitfullscreenchange', syncFullscreenState)
  document.removeEventListener('msfullscreenchange', syncFullscreenState)
  window.removeEventListener('resize', syncViewportLayout)
  window.removeEventListener(INSTALL_AVAILABLE_EVENT, handleInstallAvailableEvent)
  window.removeEventListener(INSTALL_CLEARED_EVENT, handleInstallClearedEvent)
  window.removeEventListener('kicked-from-room', handleKickedFromRoomEvent)
  window.removeEventListener('room-inactive-closed', handleRoomInactiveClosedEvent)
  window.removeEventListener('open-room-lobby', handleOpenRoomLobbyEvent)
  window.removeEventListener('yishijie:sw-update-available', handleSwUpdateAvailable)
})

function getParticleStyle(i) {
  const size = Math.random() * 3 + 1
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${Math.random() * 100}%`,
    top: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 8}s`,
    animationDuration: `${Math.random() * 15 + 10}s`
  }
}

function getFloatingLightStyle(i) {
  const size = Math.random() * 6 + 3
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${Math.random() * 100}%`,
    animationDelay: `${Math.random() * 10}s`,
    animationDuration: `${Math.random() * 20 + 15}s`
  }
}

function handleNewGame() {
  soundManager.playClick()
  if (!isLoggedIn.value) {
    showLoginPrompt()
    return
  }

  pendingGameEntryAction.value = 'start-game'

  if (shouldSkipInstallPrompt()) {
    proceedWithPendingGameEntry()
    return
  }

  showPWAInstallPrompt.value = true
}

function proceedWithPendingGameEntry() {
  emit(pendingGameEntryAction.value === 'continue-game' ? 'continue-game' : 'start-game')
}

function isRunningAsInstalledApp() {
  if (typeof window === 'undefined') return false
  const isStandalone = typeof window.matchMedia === 'function'
    && window.matchMedia('(display-mode: standalone)').matches
  const isIosStandalone = typeof navigator !== 'undefined' && navigator.standalone === true
  return Boolean(isStandalone || isIosStandalone)
}

function getManualInstallGuideMessage() {
  if (typeof navigator === 'undefined') {
    return '安装面板暂未就绪，请刷新页面后再次点击“安装”。若浏览器仍未直接弹出安装面板，请使用最新版 Edge 或 Chrome。'
  }

  const ua = navigator.userAgent || ''
  const isEdge = /Edg\//i.test(ua)
  const isChrome = /Chrome\//i.test(ua) && !isEdge

  if (isEdge) {
    return '安装面板暂未自动弹出，请先刷新页面再试一次；若仍未弹出，可点击 Edge 地址栏右侧的安装图标，或打开右上角“⋯”菜单，选择“应用”→“将此站点安装为应用”。'
  }

  if (isChrome) {
    return '安装面板暂未自动弹出，请先刷新页面再试一次；若仍未弹出，可点击 Chrome 地址栏中的安装图标，或打开右上角“⋮”菜单，选择“投放、保存和共享”→“安装页面为应用”。'
  }

  return '安装面板暂未就绪，请刷新页面后再次点击“安装”。若浏览器仍未直接弹出安装面板，建议使用最新版 Edge 或 Chrome。'
}

async function handleConfirmInstallPrompt() {
  soundManager.playClick()
  showPWAInstallPrompt.value = false

  if (typeof navigator !== 'undefined' && 'serviceWorker' in navigator) {
    try {
      await Promise.race([
        navigator.serviceWorker.ready,
        new Promise((resolve) => setTimeout(resolve, 2500))
      ])
    } catch {
      // 忽略 ready 等待异常，继续尝试安装提示
    }
  }

  const isPromptReady = await waitForInstallPromptAvailability()

  if (!isPromptReady || !deferredPrompt) {
    if (isRunningAsInstalledApp()) {
      rememberInstalledPwa()
      proceedWithPendingGameEntry()
      return
    }

    await dialog.alert(getManualInstallGuideMessage(), {
      title: '安装面板暂未弹出'
    })

    proceedWithPendingGameEntry()
    return
  }

  try {
    await deferredPrompt.prompt()
    const choiceResult = await deferredPrompt.userChoice
    console.log('[PWA] 用户安装选择:', choiceResult?.outcome)
  } catch (error) {
    console.warn('[PWA] 调起安装弹窗失败:', error)
    await dialog.alert(getManualInstallGuideMessage(), {
      title: '安装面板暂未弹出'
    })
  } finally {
    handleInstallClearedEvent()
  }

  proceedWithPendingGameEntry()
}

function handleSkipInstallPrompt() {
  soundManager.playClick()
  showPWAInstallPrompt.value = false
  proceedWithPendingGameEntry()
}

function handleContinue() {
  soundManager.playClick()
  if (!isLoggedIn.value) {
    showLoginPrompt()
    return
  }

  pendingGameEntryAction.value = 'continue-game'

  if (shouldSkipInstallPrompt()) {
    proceedWithPendingGameEntry()
    return
  }

  showPWAInstallPrompt.value = true
}

function showLoginPrompt() {
  dialog.confirm('为了保障您的云端存档和游戏体验，请先在右下角进行账号登录。是否去登录？').then(res => {
    if (res) {
      showLoginPanel.value = true
    }
  })
}

function handleSettings() {
  soundManager.playClick()
  showSettingsPanel.value = true
}

function checkVersionUpdate() {
  try {
    const lastSeenVersion = localStorage.getItem(APP_VERSION_STORAGE_KEY) || ''
    if (lastSeenVersion !== APP_VERSION) {
      // 新版本首次进入
      hasNewVersionUpdate.value = false // 当前已经是最新代码，不需要刷新
      announcementAutoOpen.value = true
      showAnnouncementPanel.value = true
      localStorage.setItem(APP_VERSION_STORAGE_KEY, APP_VERSION)
    }
  } catch (e) {
    // localStorage 不可用时静默忽略
  }
}

function handleRefreshForUpdate() {
  window.location.reload()
}

function handleSwUpdateAvailable() {
  hasNewVersionUpdate.value = true
}

function handleOpenDlcLibrary() {
  soundManager.playClick()
  emit('open-dlc-library')
}

function handleContact() {
  soundManager.playClick()
  showContactPanel.value = true
}

function handleLogin() {
  soundManager.playClick()
  showLoginPanel.value = true
}

function handleAccount() {
  soundManager.playClick()
  showAccountPanel.value = true
}

function handleMultiplayer() {
  soundManager.playHologramOpen()
  if (!isLoggedIn.value) {
    showLoginPrompt()
    return
  }
  
  transitionState.value = 'entering'
  
  setTimeout(() => {
    showMultiplayerHub.value = true
    
    setTimeout(() => {
      transitionState.value = 'leaving'
      
      setTimeout(() => {
        transitionState.value = 'idle'
      }, 600)
    }, 500)
  }, 700)
}

function handleCloseMultiplayerHub() {
  soundManager.playHologramClose()
  transitionState.value = 'closing-entering'
  
  setTimeout(() => {
    showMultiplayerHub.value = false
    
    setTimeout(() => {
      transitionState.value = 'closing-leaving'
      
      setTimeout(() => {
        transitionState.value = 'idle'
      }, 700)
    }, 400)
  }, 600)
}

function onEnterRoom(room) {
  showMultiplayerHub.value = false
  showRoomLobby.value = true
}

function onLeaveRoom() {
  showRoomLobby.value = false
  showMultiplayerHub.value = true
}

function handleOpenRoomLobbyEvent() {
  if (!isLoggedIn.value) return
  if (!mpStore.currentRoom) {
    showRoomLobby.value = false
    showMultiplayerHub.value = true
    return
  }
  showMultiplayerHub.value = false
  showRoomLobby.value = true
}

function handleMultiplayerForcedExit(rawMessage, fallbackMessage, alertOptions = null) {
  if (!showRoomLobby.value && !showMultiplayerHub.value) return
  showRoomLobby.value = false
  showMultiplayerHub.value = isLoggedIn.value
  const message = String(rawMessage || fallbackMessage || '你已离开当前联机房间')
  dialog.alert(message, alertOptions)
}

function handleKickedFromRoomEvent(event) {
  handleMultiplayerForcedExit(event?.detail, '你已被房主移出房间', {
    title: '房间已关闭',
    subtitle: '房主已结束当前联机会话',
    variant: 'room-closed'
  })
}

function handleRoomInactiveClosedEvent(event) {
  handleMultiplayerForcedExit(event?.detail, '房间长时间无活动，已自动回收。')
}

function onGameStart() {
  showRoomLobby.value = false
  // 通知 App.vue 进入跑团主界面
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('multiplayer-game-started'))
  }
}

function performLogout() {
  localStorage.removeItem('yishijie_token')
  localStorage.removeItem('yishijie_user')
  currentUser.value = null
}

function onLoginSuccess(user) {
  currentUser.value = user
  // 同步云端游玩时长到本地
  if (user.play_time !== undefined) {
    const store = useAppStore()
    if (user.play_time > store.playTimeStats.totalSeconds) {
      store.playTimeStats.totalSeconds = user.play_time
      store.playTimeStats.lastRecordTime = Date.now()
      store.saveGlobalData()
    }
  }
}

function onUserUpdate(updatedUser) {
  currentUser.value = updatedUser
}

function normalizeAgentPanelView(value, fallback = '') {
  const text = String(value || '').trim().toLowerCase()
  return text || fallback
}

function dispatchEmbeddedSettingsBridgeEvent(eventName, detail = {}) {
  if (typeof window === 'undefined' || !eventName) return
  window.dispatchEvent(new CustomEvent(eventName, { detail }))
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }))
  }, 60)
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }))
  }, 220)
}

function resolveStartSettingsTargetId(subPanel = '') {
  const panel = normalizeAgentPanelView(subPanel)
  const targetMap = {
    settings_home: 'start.settings',
    api_settings: 'settings.api.provider',
    sound_settings: 'settings.sound',
    worldbook_settings: 'settings.worldbook.list',
    preset_settings: 'settings.preset.prompts',
    theme_settings: 'settings.theme',
    image_gen_settings: 'settings.image_gen'
  }
  return targetMap[panel] || 'start.settings'
}

function getStartHomeGroups() {
  return [
    {
      label: '开始页主入口',
      items: [
        { name: '开始新游戏', description: '进入新建流程' },
        { name: '继续游戏', description: '进入存档选择页' },
        { name: 'DLC', description: '管理和应用自定义 DLC 篇章' },
        { name: '系统设置', description: '打开开始页设置弹窗' },
        { name: '联系我们', description: '查看社群与支持链接' }
      ]
    },
    {
      label: '账号与扩展入口',
      items: [
        { name: isLoggedIn.value ? '账户档案' : '账号登录', description: isLoggedIn.value ? '管理个人档案与好友系统' : '登录后可同步云档与访问工坊' },
        { name: '公告中心', description: '查看公告、工坊与 Agent 设置' }
      ]
    }
  ]
}

function getAgentState() {
  const settingsState = settingsPanelRef.value?.getAgentState?.() || null
  const announcementState = announcementPanelRef.value?.getAgentState?.() || null
  const loginState = loginPanelRef.value?.getAgentState?.() || null
  const accountState = accountPanelRef.value?.getAgentState?.() || null

  let activePanelId = 'start.home'
  let activePanelLabel = '开始界面'
  let groups = getStartHomeGroups()

  if (showPWAInstallPrompt.value) {
    activePanelId = 'start.install_prompt'
    activePanelLabel = '安装提示'
    groups = [{
      label: '安装提示操作',
      items: [
        { name: '安装', description: '尝试将《异界转生录》添加到桌面' },
        { name: '否，直接开始', description: '跳过安装并继续进入游戏' }
      ]
    }]
  } else if (showAccountPanel.value && accountState?.activePanelId) {
    activePanelId = accountState.activePanelId
    activePanelLabel = accountState.activePanelLabel || '账户档案'
    groups = Array.isArray(accountState.groups) ? accountState.groups : []
  } else if (showLoginPanel.value && loginState?.activePanelId) {
    activePanelId = loginState.activePanelId
    activePanelLabel = loginState.activePanelLabel || '登录弹窗'
    groups = Array.isArray(loginState.groups) ? loginState.groups : []
  } else if (showAnnouncementPanel.value && announcementState?.activePanelId) {
    activePanelId = announcementState.activePanelId
    activePanelLabel = announcementState.activePanelLabel || '公告中心'
    groups = Array.isArray(announcementState.groups) ? announcementState.groups : []
  } else if (showContactPanel.value) {
    activePanelId = 'start.contact'
    activePanelLabel = '联系我们'
    groups = [{
      label: '联系我们',
      items: [
        { name: 'DC群聊', description: '加入 Discord 社区' },
        { name: '支持一下', description: '查看项目支持方式' }
      ]
    }]
  } else if (showSettingsPanel.value) {
    activePanelId = resolveStartSettingsTargetId(settingsState?.activeSubPanel)
    activePanelLabel = settingsState?.activeSubPanelLabel || '开始页系统设置'
    groups = [{
      label: '开始页设置入口',
      items: (Array.isArray(settingsState?.availableSubPanels) ? settingsState.availableSubPanels : []).map((name) => ({ name }))
    }]
  }

  return {
    activePanelId,
    activePanelLabel,
    isLoggedIn: isLoggedIn.value,
    loginStatusLabel: isLoggedIn.value ? '已登录' : '未登录',
    onlineCount: Number(onlineCount.value) || 0,
    pendingGameEntryAction: pendingGameEntryAction.value,
    groups,
    settingsState,
    announcementState,
    loginState,
    accountState
  }
}

async function openSettingsForAgent(payload = {}) {
  showSettingsPanel.value = true
  const eventName = String(payload?.eventName || '').trim()
  if (eventName) {
    dispatchEmbeddedSettingsBridgeEvent(eventName, {
      action: payload?.action || null,
      payload: payload?.payload || payload || {}
    })
  }
  const settingsState = settingsPanelRef.value?.getAgentState?.() || null
  const label = settingsState?.activeSubPanelLabel && settingsState.activeSubPanel !== 'settings_home'
    ? settingsState.activeSubPanelLabel
    : '开始页系统设置'
  return `已打开${label}。`
}

async function openContactForAgent() {
  showContactPanel.value = true
  return '已打开联系我们。'
}

async function openAnnouncementPanelForAgent(payload = {}) {
  const requestedView = normalizeAgentPanelView(
    typeof payload === 'string' ? payload : (payload?.view || payload?.target || 'menu'),
    'menu'
  )
  showAnnouncementPanel.value = true
  if (announcementPanelRef.value?.switchViewForAgent) {
    return announcementPanelRef.value.switchViewForAgent(requestedView)
  }
  return '已打开公告中心。'
}

async function openLoginPanelForAgent(payload = {}) {
  showLoginPanel.value = true
  const requestedMode = normalizeAgentPanelView(payload?.mode || payload?.view || '', '')
  if (requestedMode && loginPanelRef.value?.switchModeForAgent) {
    await loginPanelRef.value.switchModeForAgent(requestedMode)
  }
  if (payload?.openPrivacy === true && loginPanelRef.value?.openPrivacyAgreementForAgent) {
    return loginPanelRef.value.openPrivacyAgreementForAgent()
  }
  return '已打开登录弹窗。'
}

async function openAccountPanelForAgent(payload = {}) {
  if (!isLoggedIn.value) {
    throw new Error('当前未登录，无法打开账户档案。')
  }
  showAccountPanel.value = true

  if (payload?.chatTarget && accountPanelRef.value?.openFriendChatForAgent) {
    return accountPanelRef.value.openFriendChatForAgent({
      target: payload.chatTarget,
      userId: payload.userId,
      username: payload.username
    })
  }

  if (payload?.friendView && accountPanelRef.value?.openFriendViewForAgent) {
    return accountPanelRef.value.openFriendViewForAgent(payload.friendView)
  }

  if (payload?.tab && accountPanelRef.value?.switchAccountTabForAgent) {
    return accountPanelRef.value.switchAccountTabForAgent(payload.tab)
  }

  return '已打开账户档案。'
}

async function openWorkshopForAgent(payload = {}) {
  if (!isLoggedIn.value) {
    throw new Error('当前未登录，无法打开创意工坊。')
  }
  showAnnouncementPanel.value = true
  if (announcementPanelRef.value?.openWorkshopForAgent) {
    return announcementPanelRef.value.openWorkshopForAgent(payload)
  }
  return '已打开创意工坊。'
}

async function openCosmeticsShopForAgent() {
  if (!isLoggedIn.value) {
    throw new Error('当前未登录，无法打开装扮商店。')
  }
  handleOpenShop()
  return '已打开装扮商店。'
}

function handleOpenShop() {
  showAccountPanel.value = false
  window.dispatchEvent(new CustomEvent('open-cosmetics-shop', {
    detail: { user: currentUser.value }
  }))
}

defineExpose({
  getAgentState,
  openSettingsForAgent,
  openContactForAgent,
  openAnnouncementPanelForAgent,
  openLoginPanelForAgent,
  openAccountPanelForAgent,
  openWorkshopForAgent,
  openCosmeticsShopForAgent
})
</script>

<style scoped>
/* ===== 原神+iOS 风格变量 ===== */
.start-screen {
  /* 原神金色系 */
  --gold-primary: #d4a853;
  --gold-light: #f0d89a;
  --gold-dark: #9a7a3a;
  --gold-glow: rgba(212, 168, 83, 0.4);
  
  /* 背景色 */
  --bg-primary: #1a1a2e;
  --bg-secondary: #16162a;
  --bg-dark: #0f0f1a;
  
  /* 文字色 */
  --text-primary: #ffffff;
  --text-secondary: rgba(255, 255, 255, 0.7);
  --text-dim: rgba(255, 255, 255, 0.4);
  
  /* iOS毛玻璃 */
  --glass-bg: rgba(255, 255, 255, 0.08);
  --glass-border: rgba(255, 255, 255, 0.15);
  
  position: fixed;
  inset: 0;
  background: var(--bg-dark);
  display: flex;
  flex-direction: column;
  justify-content: center;
  align-items: center;
  z-index: 100;
  overflow: hidden;
  font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', 'PingFang SC', 'Microsoft YaHei', sans-serif;
}

/* ===== 背景层 ===== */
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
  transition: transform 10s ease-in-out;
  animation: bgPan 30s ease-in-out infinite alternate;
}

@keyframes bgPan {
  0% { transform: scale(1.1); }
  100% { transform: scale(1.2); }
}

.bg-gradient {
  position: absolute;
  inset: 0;
  background: 
    radial-gradient(ellipse at 30% 20%, rgba(212, 168, 83, 0.08) 0%, transparent 50%),
    radial-gradient(ellipse at 70% 80%, rgba(138, 100, 200, 0.06) 0%, transparent 50%),
    linear-gradient(180deg, rgba(26, 26, 46, 0.4) 0%, rgba(15, 15, 26, 0.7) 100%);
}

.bg-glow {
  position: absolute;
  border-radius: 50%;
  filter: blur(80px);
  opacity: 0.4;
  animation: glowPulse 8s ease-in-out infinite;
}

.glow-1 {
  width: 600px;
  height: 600px;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.3) 0%, transparent 70%);
  top: -200px;
  left: -100px;
  animation-delay: 0s;
}

.glow-2 {
  width: 500px;
  height: 500px;
  background: radial-gradient(circle, rgba(138, 100, 200, 0.2) 0%, transparent 70%);
  bottom: -150px;
  right: -100px;
  animation-delay: 3s;
}

.glow-3 {
  width: 400px;
  height: 400px;
  background: radial-gradient(circle, rgba(212, 168, 83, 0.15) 0%, transparent 70%);
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  animation-delay: 5s;
}

@keyframes glowPulse {
  0%, 100% { opacity: 0.3; transform: scale(1); }
  50% { opacity: 0.5; transform: scale(1.1); }
}

/* 星尘粒子 */
.bg-particles {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.particle {
  position: absolute;
  background: var(--gold-light);
  border-radius: 50%;
  opacity: 0;
  animation: particleTwinkle linear infinite;
  box-shadow: 0 0 6px var(--gold-glow);
}

@keyframes particleTwinkle {
  0%, 100% { 
    opacity: 0;
    transform: translateY(0) scale(0.5);
  }
  10%, 90% {
    opacity: 0.6;
  }
  50% { 
    opacity: 1;
    transform: translateY(-50px) scale(1);
  }
}

/* 飘落光点 */
.floating-lights {
  position: absolute;
  inset: 0;
  overflow: hidden;
}

.floating-light {
  position: absolute;
  top: -20px;
  background: radial-gradient(circle, rgba(255, 255, 255, 0.8) 0%, transparent 70%);
  border-radius: 50%;
  animation: floatDown linear infinite;
}

@keyframes floatDown {
  0% {
    transform: translateY(-20px) translateX(0);
    opacity: 0;
  }
  10% {
    opacity: 0.6;
  }
  90% {
    opacity: 0.3;
  }
  100% {
    transform: translateY(100vh) translateX(50px);
    opacity: 0;
  }
}

/* ===== 装饰元素 ===== */
.deco-elements {
  position: absolute;
  inset: 0;
  z-index: 1;
  pointer-events: none;
}

.deco-line-top {
  position: absolute;
  top: 80px;
  left: 50%;
  transform: translateX(-50%);
  width: 200px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary), transparent);
  opacity: 0.5;
}

.corner-deco {
  position: absolute;
  width: 60px;
  height: 60px;
  border-color: var(--gold-primary);
  border-style: solid;
  opacity: 0.3;
}

.corner-tl {
  top: 40px;
  left: 40px;
  border-width: 2px 0 0 2px;
}

.corner-tr {
  top: 40px;
  right: 40px;
  border-width: 2px 2px 0 0;
}

.corner-bl {
  bottom: 40px;
  left: 40px;
  border-width: 0 0 2px 2px;
}

.corner-br {
  bottom: 40px;
  right: 40px;
  border-width: 0 2px 2px 0;
}

/* ===== 左上角公告按钮 ===== */
.announcement-toggle {
  position: fixed;
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
  border: none;
  background: transparent;
  padding: 0;
  cursor: grab;
  z-index: 120;
  transition: transform 0.2s ease, filter 0.2s ease;
}

.announcement-toggle.is-returning {
  transition: left 1.5s cubic-bezier(0.34, 1.56, 0.64, 1), top 1.5s cubic-bezier(0.34, 1.56, 0.64, 1), transform 0.2s ease, filter 0.2s ease;
}

.announcement-toggle:active {
  cursor: grabbing;
}

.avatar-popup {
  position: absolute;
  bottom: -40px;
  left: 50%;
  transform: translateX(-50%);
  background: rgba(255, 255, 255, 0.95);
  color: #333;
  padding: 6px 12px;
  border-radius: 8px;
  font-size: 12px;
  font-weight: bold;
  white-space: nowrap;
  pointer-events: none;
  box-shadow: 0 4px 12px rgba(0, 0, 0, 0.2);
  border: 1px solid var(--gold-primary);
}

.avatar-popup::before {
  content: '';
  position: absolute;
  top: -5px;
  left: 50%;
  transform: translateX(-50%);
  border-left: 6px solid transparent;
  border-right: 6px solid transparent;
  border-bottom: 6px solid rgba(255, 255, 255, 0.95);
}

/* 翅膀特效 */
.avatar-wings {
  position: absolute;
  top: 50%;
  left: 50%;
  width: 140px;
  height: 60px;
  transform: translate(-50%, -50%);
  z-index: -1;
  display: flex;
  justify-content: space-between;
  align-items: center;
  pointer-events: none;
  opacity: 0;
  transition: opacity 0.3s ease;
}

.avatar-wings.is-flying {
  opacity: 1;
}

.wing {
  width: 50px;
  height: 50px;
  transform-origin: 90% 45%;
}

.wing.left {
  animation: flapIdleLeft 3s infinite alternate ease-in-out;
}

.wing.right {
  animation: flapIdleRight 3s infinite alternate ease-in-out;
}

.is-flying .wing.left {
  animation: flapFastLeft 0.15s infinite alternate ease-in-out;
}

.is-flying .wing.right {
  animation: flapFastRight 0.15s infinite alternate ease-in-out;
}

@keyframes flapIdleLeft { 0% { transform: rotate(5deg) rotateY(0deg); } 100% { transform: rotate(-15deg) rotateY(40deg); } }
@keyframes flapIdleRight { 0% { transform: scaleX(-1) rotate(5deg) rotateY(0deg); } 100% { transform: scaleX(-1) rotate(-15deg) rotateY(40deg); } }
@keyframes flapFastLeft { 0% { transform: rotate(20deg) rotateY(0deg); } 100% { transform: rotate(-30deg) rotateY(60deg); } }
@keyframes flapFastRight { 0% { transform: scaleX(-1) rotate(20deg) rotateY(0deg); } 100% { transform: scaleX(-1) rotate(-30deg) rotateY(60deg); } }

.maiden-avatar {
  width: 100%;
  height: 100%;
  object-fit: contain;
  filter: drop-shadow(0 2px 4px rgba(0, 0, 0, 0.3));
  pointer-events: none; /* 防止图片本身被拖拽 */
}

.announcement-toggle:hover {
  transform: scale(1.1);
  filter: drop-shadow(0 0 10px rgba(255, 255, 255, 0.3));
}

.popup-fade-enter-active,
.popup-fade-leave-active {
  transition: opacity 0.3s ease, transform 0.3s ease;
}
.popup-fade-enter-from,
.popup-fade-leave-to {
  opacity: 0;
  transform: translate(-50%, 10px);
}

/* ===== 右上角全屏按钮（仅开始页） ===== */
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
  z-index: 120;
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

.dlc-library-toggle {
  position: fixed;
  top: 40px;
  right: 60px;
  border: none;
  background: transparent;
  padding: 0;
  cursor: pointer;
  z-index: 121;
  display: flex;
  align-items: center;
  gap: 16px;
  transition: all 0.3s ease;
}

.dlc-library-toggle:hover {
  transform: translateX(-5px);
}

.dlc-library-toggle:active {
  transform: translateX(-5px) scale(0.98);
}

.dlc-info-group {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 4px;
  position: relative;
}

.dlc-main-text {
  font-size: 16px;
  font-weight: 600;
  color: var(--text-primary);
  letter-spacing: 2px;
  text-shadow: 0 2px 4px rgba(0, 0, 0, 0.6);
  transition: color 0.3s ease, text-shadow 0.3s ease;
}

.dlc-library-toggle:hover .dlc-main-text {
  color: var(--gold-light);
  text-shadow: 0 0 10px rgba(212, 168, 83, 0.5);
}

.dlc-sub-text {
  font-size: 11px;
  color: var(--gold-primary);
  letter-spacing: 1px;
  opacity: 0.8;
}

.dlc-deco-line {
  position: absolute;
  bottom: -6px;
  right: 0;
  width: 100%;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
  opacity: 0.5;
  transition: all 0.4s ease;
}

.dlc-library-toggle:hover .dlc-deco-line {
  opacity: 1;
  width: 130%;
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.8);
}

.dlc-icon-wrapper {
  position: relative;
  width: 48px;
  height: 48px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: transparent;
  transition: all 0.3s ease;
}

.icon-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 1px dashed var(--gold-primary);
  opacity: 0;
  transform: scale(0.8);
  transition: all 0.4s ease;
}

.dlc-library-toggle:hover .dlc-icon-wrapper {
  transform: scale(1.05);
}

.dlc-library-toggle:hover .icon-ring {
  opacity: 0.4;
  transform: scale(1);
  animation: spinRing 10s linear infinite;
}

@keyframes spinRing {
  from { transform: scale(1) rotate(0deg); }
  to { transform: scale(1) rotate(360deg); }
}

.dlc-icon-wrapper i {
  font-size: 20px;
  color: var(--gold-primary);
  filter: drop-shadow(0 0 4px rgba(212, 168, 83, 0.5));
  transition: all 0.3s ease;
}

.dlc-library-toggle:hover .dlc-icon-wrapper i {
  color: var(--gold-light);
  transform: scale(1.1);
  filter: drop-shadow(0 0 8px rgba(212, 168, 83, 0.8));
}

@media (max-width: 768px) {
  .dlc-library-toggle {
    top: 40px;
    right: 36px;
    gap: 12px;
  }

  .dlc-main-text {
    font-size: 14px;
  }

  .dlc-sub-text {
    font-size: 10px;
  }

  .dlc-icon-wrapper {
    width: 40px;
    height: 40px;
  }

  .dlc-icon-wrapper i {
    font-size: 16px;
  }
}

/* ===== 游戏化弹窗提示 ===== */
.install-guide-fade-enter-active,
.install-guide-fade-leave-active {
  transition: opacity 0.3s ease;
}
.install-guide-fade-enter-from,
.install-guide-fade-leave-to {
  opacity: 0;
}

.install-guide-mask {
  position: fixed;
  inset: 0;
  z-index: 220;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 24px;
  background: rgba(20, 22, 28, 0.7);
  backdrop-filter: blur(8px);
}

.gs-prompt {
  position: relative;
  width: min(540px, 92vw);
  background: #eae5d9;
  border-radius: 4px;
  box-shadow:
    0 24px 48px rgba(0, 0, 0, 0.4),
    inset 0 0 0 1px rgba(255, 255, 255, 0.6);
  padding: 6px;
  animation: gsPromptPop 0.4s cubic-bezier(0.2, 0.8, 0.2, 1);
}

.gs-prompt-border {
  position: absolute;
  inset: 6px;
  border: 1px solid rgba(198, 175, 126, 0.5);
  pointer-events: none;
  z-index: 10;
}

.gs-corner-tl, .gs-corner-tr, .gs-corner-bl, .gs-corner-br {
  position: absolute;
  width: 12px;
  height: 12px;
  border: 2px solid #c6af7e;
}
.gs-corner-tl { top: -2px; left: -2px; border-right: none; border-bottom: none; }
.gs-corner-tr { top: -2px; right: -2px; border-left: none; border-bottom: none; }
.gs-corner-bl { bottom: -2px; left: -2px; border-right: none; border-top: none; }
.gs-corner-br { bottom: -2px; right: -2px; border-left: none; border-top: none; }

.gs-prompt-inner {
  background: #f4f1ea;
  border: 1px solid rgba(255,255,255,0.8);
  height: 100%;
  padding: 0 0 24px;
  display: flex;
  flex-direction: column;
  position: relative;
}

.gs-prompt-header {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: -46px;
  margin-bottom: 16px;
}

.gs-prompt-avatar-wrapper {
  position: relative;
  width: 92px;
  height: 92px;
  border-radius: 50%;
  padding: 4px;
  background: #f4f1ea;
  box-shadow: 0 4px 16px rgba(0,0,0,0.12);
  z-index: 2;
  display: flex;
  align-items: center;
  justify-content: center;
}

.gs-avatar-ring {
  position: absolute;
  inset: 0;
  border-radius: 50%;
  border: 2px solid #d4a853;
  border-top-color: #f2d89a;
  border-bottom-color: #a87f2e;
}

.gs-prompt-avatar {
  width: 100%;
  height: 100%;
  border-radius: 50%;
  object-fit: cover;
  background: #ebdcc3;
  border: 2px solid #f4f1ea;
}

.gs-prompt-title-group {
  display: flex;
  flex-direction: column;
  align-items: center;
  margin-top: 12px;
}

.gs-prompt-subtitle {
  font-size: 12px;
  color: #a89f8b;
  letter-spacing: 4px;
  margin-bottom: 6px;
}

.gs-prompt-title {
  margin: 0;
  font-size: 24px;
  color: #3b4354;
  font-weight: bold;
  letter-spacing: 1px;
}

.gs-prompt-divider {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 12px;
  width: 180px;
}
.gs-div-line {
  flex: 1;
  height: 1px;
  background: linear-gradient(90deg, transparent, #d4a853, transparent);
}
.gs-div-diamond {
  width: 6px;
  height: 6px;
  background: #d4a853;
  transform: rotate(45deg);
}

.gs-prompt-body {
  padding: 0 32px;
}

.gs-prompt-desc {
  font-size: 15px;
  color: #5c6473;
  line-height: 1.7;
  text-align: center;
  margin: 0 0 20px;
}

.gs-prompt-status {
  padding: 12px 16px;
  background: rgba(220, 214, 202, 0.4);
  border-radius: 4px;
  font-size: 13px;
  color: #7a8290;
  display: flex;
  gap: 12px;
  align-items: flex-start;
  margin-bottom: 24px;
}

.gs-prompt-status.is-ready {
  background: rgba(123, 193, 134, 0.08);
}

.gs-prompt-status i {
  margin-top: 2px;
  font-size: 16px;
  color: #bba681;
}
.gs-prompt-status.is-ready i {
  color: #7bc186;
}

.gs-prompt-actions {
  display: flex;
  gap: 16px;
  padding: 0 32px;
}

.gs-btn {
  flex: 1;
  height: 48px;
  border-radius: 4px;
  font-size: 16px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  transition: all 0.2s;
  border: none;
  position: relative;
  overflow: hidden;
}

.gs-btn::after {
  content: '';
  position: absolute;
  inset: 0;
  border: 1px solid rgba(255,255,255,0.2);
  pointer-events: none;
}

.gs-btn:active {
  transform: scale(0.97);
}

.gs-btn-deny {
  background: #d4cfc5;
  color: #5c6473;
  box-shadow: 0 4px 0 #b8b3aa;
}
.gs-btn-deny:hover {
  background: #ded9d0;
}
.gs-btn-deny:active {
  box-shadow: 0 0 0 #b8b3aa;
  transform: translateY(4px);
}

.gs-btn-accept {
  background: #dca84f;
  color: #ffffff;
  text-shadow: 0 1px 2px rgba(0,0,0,0.3);
  box-shadow: 0 4px 0 #b88734;
}
.gs-btn-accept:hover {
  background: #e6b868;
}
.gs-btn-accept:active {
  box-shadow: 0 0 0 #b88734;
  transform: translateY(4px);
}

.gs-btn-accept.is-guide {
  background: #c8b18b;
  box-shadow: 0 4px 0 #a1825c;
}
.gs-btn-accept.is-guide:hover {
  background: #d3bd99;
}
.gs-btn-accept.is-guide:active {
  box-shadow: 0 0 0 #a1825c;
  transform: translateY(4px);
}

@keyframes gsPromptPop {
  0% {
    opacity: 0;
    transform: scale(0.95) translateY(10px);
  }
  100% {
    opacity: 1;
    transform: scale(1) translateY(0);
  }
}

@keyframes installAuraDrift {
  0% {
    transform: rotate(0deg);
  }
  100% {
    transform: rotate(360deg);
  }
}

@media (max-width: 640px) {
  .install-guide-panel {
    padding: 24px 20px 20px;
    border-radius: 24px;
  }

  .install-guide-header {
    align-items: flex-start;
  }

  .install-guide-badge {
    width: 72px;
    height: 72px;
  }

  .install-guide-actions {
    flex-direction: column-reverse;
  }

  .install-action-btn {
    width: 100%;
  }
}

/* ===== 主内容区 ===== */
.main-content {
  position: relative;
  z-index: 10;
  display: flex;
  flex-direction: column;
  align-items: center;
  transform: translateY(-80px);
}

/* ===== 标题区域 ===== */
.title-section {
  position: relative;
  text-align: center;
}

.title-glow {
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 400px;
  height: 200px;
  background: radial-gradient(ellipse, var(--gold-glow) 0%, transparent 70%);
  filter: blur(40px);
  z-index: -1;
  animation: titleGlow 4s ease-in-out infinite;
}

@keyframes titleGlow {
  0%, 100% { opacity: 0.5; }
  50% { opacity: 0.8; }
}

.title-wrapper {
  position: relative;
}

.subtitle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
}

.subtitle-line {
  width: 40px;
  height: 1px;
  background: linear-gradient(90deg, transparent, var(--gold-primary));
}

.subtitle-line:last-child {
  background: linear-gradient(90deg, var(--gold-primary), transparent);
}

.subtitle-text {
  font-size: 14px;
  letter-spacing: 6px;
  color: var(--gold-primary);
  font-weight: 500;
  text-transform: uppercase;
}

.logo-container {
  display: flex;
  justify-content: center;
  margin: 10px 0;
  perspective: 1000px;
}

.main-logo {
  max-width: 500px;
  height: auto;
  filter: drop-shadow(0 0 30px rgba(212, 168, 83, 0.3));
  animation: logoFloat 6s ease-in-out infinite;
}

@keyframes logoFloat {
  0%, 100% { transform: translateY(0) rotateX(0); }
  50% { transform: translateY(-10px) rotateX(2deg); }
}


/* ===== 菜单区域 - PC端左下角 ===== */
.menu-section {
  position: fixed;
  bottom: 80px;
  left: 80px;
  z-index: 20;
}

.menu-container {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.menu-btn {
  position: relative;
  width: 300px;
  height: 60px;
  background: transparent;
  border: none;
  cursor: pointer;
  display: flex;
  align-items: center;
  padding: 0 24px;
  overflow: hidden;
  transition: all 0.3s cubic-bezier(0.25, 0.1, 0.25, 1);
}

/* 背景渐变层 */
.btn-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(212, 168, 83, 0) 0%, rgba(212, 168, 83, 0) 100%);
  opacity: 0;
  transition: all 0.3s ease;
}

.menu-btn:hover .btn-bg {
  opacity: 1;
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.06) 0%, rgba(212, 168, 83, 0.02) 100%);
}

/* ===== 优雅边框装饰框架 ===== */
.btn-frame {
  position: absolute;
  inset: 4px;
  pointer-events: none;
}

/* 上边框线 */
.frame-top {
  position: absolute;
  top: 0;
  left: 40px;
  right: 40px;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(212, 168, 83, 0.3) 10%,
    var(--gold-primary) 50%,
    rgba(212, 168, 83, 0.3) 90%,
    transparent 100%
  );
  opacity: 0.6;
  transition: all 0.4s ease;
}

/* 下边框线 */
.frame-bottom {
  position: absolute;
  bottom: 0;
  left: 40px;
  right: 40px;
  height: 1px;
  background: linear-gradient(90deg,
    transparent 0%,
    rgba(212, 168, 83, 0.3) 10%,
    var(--gold-primary) 50%,
    rgba(212, 168, 83, 0.3) 90%,
    transparent 100%
  );
  opacity: 0.6;
  transition: all 0.4s ease;
}

/* 左侧装饰组 */
.frame-left {
  position: absolute;
  left: 0;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 右侧装饰组 */
.frame-right {
  position: absolute;
  right: 0;
  top: 50%;
  transform: translateY(-50%);
  display: flex;
  align-items: center;
  gap: 6px;
}

/* 装饰点 - 菱形 */
.frame-dot {
  width: 6px;
  height: 6px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  opacity: 0.7;
  transition: all 0.3s ease;
  box-shadow: 0 0 4px rgba(212, 168, 83, 0.3);
}

/* 装饰横线 */
.frame-line-h {
  width: 24px;
  height: 1px;
  background: linear-gradient(90deg, var(--gold-primary), rgba(212, 168, 83, 0.2));
  opacity: 0.7;
  transition: all 0.3s ease;
}

.frame-right .frame-line-h {
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.2), var(--gold-primary));
}

/* Hover 效果 */
.menu-btn:hover .frame-top,
.menu-btn:hover .frame-bottom {
  left: 30px;
  right: 30px;
  opacity: 0.9;
  box-shadow: 0 0 10px rgba(212, 168, 83, 0.3);
}

.menu-btn:hover .frame-dot {
  opacity: 1;
  box-shadow: 0 0 8px rgba(212, 168, 83, 0.6);
  transform: rotate(45deg) scale(1.2);
}

.menu-btn:hover .frame-line-h {
  width: 32px;
  opacity: 1;
}

.menu-btn:active:not(.disabled-btn) {
  transform: scale(0.98);
}

/* 禁用状态样式 */
.menu-btn.disabled-btn {
  cursor: not-allowed;
  opacity: 0.6;
}

.menu-btn.disabled-btn .btn-icon {
  color: rgba(255, 255, 255, 0.2);
}

.menu-btn.disabled-btn .btn-label-cn,
.menu-btn.disabled-btn .btn-label-en {
  color: rgba(255, 255, 255, 0.3);
}

.menu-btn.disabled-btn:hover .btn-bg {
  opacity: 0;
}

.menu-btn.disabled-btn:hover .frame-top,
.menu-btn.disabled-btn:hover .frame-bottom,
.menu-btn.disabled-btn:hover .frame-dot,
.menu-btn.disabled-btn:hover .frame-line-h {
  transform: none;
  box-shadow: none;
  opacity: 0.7;
}

.menu-btn.disabled-btn:hover .btn-icon {
  transform: none;
  text-shadow: none;
}

.menu-btn.disabled-btn:hover .btn-text {
  transform: none;
}

.btn-content {
  position: relative;
  z-index: 2;
  display: flex;
  align-items: center;
  gap: 16px;
  width: 100%;
}

.btn-icon {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--text-dim);
  font-size: 16px;
  transition: all 0.3s ease;
}

.menu-btn:hover .btn-icon {
  color: var(--gold-primary);
  transform: scale(1.1);
  text-shadow: 0 0 10px rgba(212, 168, 83, 0.6);
}

.btn-text {
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: 2px;
  transition: transform 0.3s ease;
}

.menu-btn:hover .btn-text {
  transform: translateX(4px);
}

.btn-label-cn {
  font-size: 18px;
  font-weight: 600;
  color: var(--text-secondary);
  letter-spacing: 2px;
  transition: color 0.3s ease;
}

.menu-btn:hover .btn-label-cn {
  color: var(--text-primary);
  text-shadow: 0 0 8px rgba(255, 255, 255, 0.3);
}

.btn-label-en {
  font-size: 10px;
  color: var(--text-dim);
  letter-spacing: 1px;
  font-weight: 500;
  text-transform: uppercase;
  transition: color 0.3s ease;
}

.menu-btn:hover .btn-label-en {
  color: var(--gold-primary);
}

/* ===== 社交链接区域 ===== */
.social-area {
  position: fixed;
  bottom: 40px;
  right: 40px;
  z-index: 50;
  display: flex;
  flex-direction: column;
  gap: 12px;
}

.social-link {
  position: relative;
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 24px;
  background: transparent;
  text-decoration: none;
  transition: all 0.3s ease;
  overflow: hidden;
  border-radius: 8px;
}

.contact-link, .login-link, .user-profile-link {
  border: none;
  cursor: pointer;
  color: inherit;
  font: inherit;
  text-align: left;
}

.user-profile-link:hover .social-sub {
  color: #f87171 !important;
}

.social-link .btn-bg {
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, rgba(212, 168, 83, 0.05) 0%, rgba(212, 168, 83, 0.16) 100%);
  opacity: 0;
  transition: opacity 0.3s ease;
  transform: skewX(-10deg) scale(1.2);
}

.social-link:hover .btn-bg {
  opacity: 1;
}

.social-link:hover {
  transform: translateX(-5px);
}

.social-link i {
  position: relative;
  z-index: 2;
  font-size: 24px;
  color: rgba(212, 168, 83, 0.75);
  transition: all 0.3s ease;
}

.social-link:hover i {
  color: var(--gold-light);
  transform: scale(1.1);
  filter: drop-shadow(0 0 8px rgba(212, 168, 83, 0.5));
}

.social-text {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.social-main {
  font-size: 14px;
  font-weight: 600;
  color: var(--text-secondary);
  transition: color 0.3s ease;
}

.social-link:hover .social-main {
  color: var(--text-primary);
}

.social-sub {
  font-size: 12px;
  color: var(--text-dim);
}

.social-text {
  display: flex;
  flex-direction: column;
  gap: 2px;
}

.social-main {
  font-size: 14px;
  font-weight: 500;
  color: var(--text-primary);
}

.social-sub {
  font-size: 12px;
  color: var(--text-dim);
}

/* ===== 在线人数显示 ===== */
.online-count {
  position: fixed;
  bottom: 45px;
  left: 45px;
  z-index: 50;
  display: flex;
  align-items: center;
  gap: 5px;
}

.online-count i {
  color: #4ade80;
  font-size: 10px;
  animation: onlinePulse 2s ease-in-out infinite;
}

@keyframes onlinePulse {
  0%, 100% { opacity: 0.6; }
  50% { opacity: 1; }
}

.online-text {
  font-size: 11px;
  color: var(--text-dim);
  letter-spacing: 0.5px;
}

/* ===== 底部信息 ===== */
.footer-info {
  position: fixed;
  bottom: 40px;
  left: 50%;
  transform: translateX(-50%);
  z-index: 10;
}

.footer-text {
  font-size: 12px;
  letter-spacing: 4px;
  color: var(--text-dim);
  animation: footerPulse 2s ease-in-out infinite;
  transition: color 0.3s ease;
}

.footer-text.warning-text {
  color: rgba(248, 113, 113, 0.6); /* 淡淡的红色提醒 */
  letter-spacing: 2px;
}

@keyframes footerPulse {
  0%, 100% { opacity: 0.4; }
  50% { opacity: 0.8; }
}

/* ===== 移动端适配 ===== */
@media (max-width: 768px) {
  .announcement-toggle {
    width: 80px;
    height: 80px;
  }

  /* 标题适配 */
  .main-logo {
    max-width: 320px;
  }
  
  .subtitle-text {
    font-size: 11px;
    letter-spacing: 3px;
  }
  
  .subtitle-line {
    width: 24px;
  }
  
  /* 菜单移到底部中央 */
  .menu-section {
    position: fixed;
    bottom: 100px;
    left: 50%;
    transform: translateX(-50%);
  }
  
  .menu-container {
    gap: 12px;
    align-items: center;
  }
  
  .menu-btn {
    width: 260px;
    height: 58px;
  }
  
  .btn-icon {
    width: 28px;
    height: 28px;
    font-size: 14px;
  }
  
  .btn-label-cn {
    font-size: 16px;
  }
  
  /* 隐藏hover效果，添加触摸反馈 */
  .menu-btn:hover {
    transform: none;
  }
  
  .menu-btn:active {
    transform: scale(0.98);
  }

  .menu-btn:active .btn-bg {
    opacity: 1;
    background: linear-gradient(90deg, rgba(212, 168, 83, 0.15) 0%, rgba(212, 168, 83, 0.02) 100%);
  }
  
  .menu-btn:active .frame-top,
  .menu-btn:active .frame-bottom {
    left: 30px;
    right: 30px;
    opacity: 0.9;
  }
  
  .menu-btn:active .frame-dot {
    opacity: 1;
    transform: rotate(45deg) scale(1.2);
  }
  
  .menu-btn:active .frame-line-h {
    width: 32px;
    opacity: 1;
  }
  
  /* 在线人数适配 */
  .online-count {
    bottom: auto;
    top: 70px;
    left: 20px;
  }
  
  .online-count i {
    font-size: 9px;
  }
  
  .online-text {
    font-size: 10px;
  }
  
  /* 社交链接适配 */
  .social-area {
    position: fixed;
    bottom: auto;
    top: 20px;
    left: 20px;
    right: auto;
    flex-direction: row;
  }
  
  .social-link {
    padding: 10px 14px;
  }
  
  .social-link i {
    font-size: 20px;
  }
  
  .social-main {
    font-size: 12px;
  }
  
  .social-sub {
    display: none;
  }
  
  /* 底部文字 */
  .footer-info {
    bottom: 30px;
  }
  
  .footer-text {
    font-size: 10px;
    letter-spacing: 2px;
  }
  
  /* 装饰元素简化 */
  .corner-deco {
    width: 40px;
    height: 40px;
  }
  
  .corner-tl { top: 20px; left: 20px; }
  .corner-tr { top: 20px; right: 20px; }
  .corner-bl { bottom: 20px; left: 20px; }
  .corner-br { bottom: 20px; right: 20px; }
  
  .deco-line-top {
    top: 60px;
    width: 120px;
  }
}

/* 超小屏幕适配 */
@media (max-width: 375px) {
  .main-logo {
    max-width: 260px;
  }
  
  .menu-btn {
    width: 240px;
    height: 54px;
  }
  
}

/* 平板横屏适配 */
@media (min-width: 769px) and (max-width: 1024px) {
  .menu-section {
    bottom: 60px;
    left: 40px;
  }
  
  .menu-btn {
    width: 260px;
    height: 58px;
  }
}

/* 大屏适配 */
@media (min-width: 1440px) {
.main-logo {
  max-width: 700px;
}

.menu-btn {
  width: 360px;
  height: 72px;
}

.btn-icon {
  width: 40px;
  height: 40px;
  font-size: 20px;
}

.btn-label-cn {
  font-size: 20px;
}
}
/* ===== 联机模式过渡动画 ===== */
.multiplayer-transition-overlay {
  position: fixed;
  inset: 0;
  background: radial-gradient(circle at center, #f7f9f8 0%, #e8f0eb 100%);
  z-index: 600;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  pointer-events: none;
  clip-path: circle(0% at 50% 50%);
  opacity: 0;
  transition: clip-path 0.7s cubic-bezier(0.64, 0, 0.1, 1), opacity 0.5s ease;
}

.multiplayer-transition-overlay.idle {
  clip-path: circle(0% at 50% 50%);
  opacity: 0;
  transition: none;
}

.multiplayer-transition-overlay.entering {
  clip-path: circle(150% at 50% 50%);
  opacity: 1;
  pointer-events: auto;
}

.multiplayer-transition-overlay.leaving {
  clip-path: circle(150% at 50% 50%);
  opacity: 0;
  pointer-events: auto;
  transition: opacity 0.6s ease;
}

/* 关闭页面的过渡效果：圆圈收缩效果 */
.multiplayer-transition-overlay.closing-entering {
  clip-path: circle(150% at 50% 50%);
  opacity: 1;
  pointer-events: auto;
  animation: smoothCircleEnter 0.6s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  transition: none;
}

.multiplayer-transition-overlay.closing-leaving {
  clip-path: circle(150% at 50% 50%);
  opacity: 1;
  pointer-events: auto;
  animation: smoothCircleLeave 0.7s cubic-bezier(0.64, 0, 0.1, 1) forwards;
  transition: none;
}

@keyframes smoothCircleEnter {
  0% { clip-path: circle(0% at 50% 50%); opacity: 0; }
  100% { clip-path: circle(150% at 50% 50%); opacity: 1; }
}

@keyframes smoothCircleLeave {
  0% { clip-path: circle(150% at 50% 50%); opacity: 1; }
  100% { clip-path: circle(0% at 50% 50%); opacity: 0; }
}

/* 关闭页面的图标和文字颜色 */
.closing-content .icon-container i {
  color: #e2a652;
  filter: drop-shadow(0 10px 15px rgba(226, 166, 82, 0.3));
}

.multiplayer-transition-overlay.closing-entering .icon-container i {
  opacity: 0;
  transform: scale(0.5);
  animation: popInIcon 0.5s cubic-bezier(0.34, 1.56, 0.64, 1) 0.1s forwards;
}

@keyframes popInIcon {
  to { opacity: 1; transform: scale(1); }
}

.multiplayer-transition-overlay.closing-leaving .icon-container i {
  opacity: 0;
  transform: scale(0.5);
  transition: all 0.4s cubic-bezier(0.64, 0, 0.1, 1);
}

.multiplayer-transition-overlay.closing-entering .text-container span {
  opacity: 0;
  transform: translateY(20px) scale(0.8);
  animation: fadeUpText 0.4s cubic-bezier(0.34, 1.56, 0.64, 1) forwards;
  animation-delay: calc(0.1s + var(--i) * 0.03s);
}

@keyframes fadeUpText {
  to { opacity: 1; transform: translateY(0) scale(1); }
}

.multiplayer-transition-overlay.closing-leaving .text-container span {
  opacity: 0;
  transform: scale(0.8);
  transition: all 0.3s cubic-bezier(0.64, 0, 0.1, 1);
  transition-delay: calc(var(--i) * 0.015s);
}

.transition-content {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 30px;
}

.icon-container {
  position: relative;
  width: 100px;
  height: 100px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.icon-container i {
  font-size: 72px;
  color: #20c997;
  opacity: 0;
  transform: scale(0.2) rotate(-90deg);
  transition: all 0.7s cubic-bezier(0.34, 1.56, 0.64, 1);
  filter: drop-shadow(0 10px 15px rgba(32, 201, 151, 0.3));
}

.multiplayer-transition-overlay.entering .icon-container i {
  opacity: 1;
  transform: scale(1) rotate(0);
  transition-delay: 0.3s;
}

.multiplayer-transition-overlay.leaving .icon-container i {
  opacity: 0;
  transform: scale(1.5) rotate(45deg);
  transition-duration: 0.4s;
}

/* 动态粒子汇聚效果 */
.transition-particle {
  position: absolute;
  width: 16px;
  height: 16px;
  background: linear-gradient(135deg, #20c997, #128a66);
  border-radius: 4px;
  transform: rotate(45deg);
  opacity: 0;
  box-shadow: 0 0 10px rgba(32, 201, 151, 0.5);
}

.multiplayer-transition-overlay.entering .transition-particle {
  animation: particleConverge 0.8s cubic-bezier(0.25, 1, 0.5, 1) forwards;
}

@keyframes particleConverge {
  0% { transform: translate(var(--tx), var(--ty)) scale(0) rotate(0deg); opacity: 0; }
  30% { opacity: 1; }
  100% { transform: translate(0, 0) scale(0.5) rotate(180deg); opacity: 0; }
}

/* 动态跳动文字效果 */
.text-container {
  display: flex;
  gap: 6px;
}

.text-container span {
  color: #1f2e28;
  font-size: 28px;
  font-weight: 900;
  letter-spacing: 2px;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
  opacity: 0;
  transform: translateY(40px) scale(0.5);
  transition: all 0.5s cubic-bezier(0.34, 1.56, 0.64, 1);
  text-shadow: 0 4px 8px rgba(0, 0, 0, 0.1);
}

.multiplayer-transition-overlay.entering .text-container span {
  opacity: 1;
  transform: translateY(0) scale(1);
  transition-delay: calc(0.3s + var(--i) * 0.05s);
}

.multiplayer-transition-overlay.leaving .text-container span {
  opacity: 0;
  transform: translateY(-20px) scale(1.1);
  transition-duration: 0.4s;
  transition-delay: calc(var(--i) * 0.02s);
}

/* ===== 联机过渡动画 - 黑夜模式 ===== */
.multiplayer-transition-overlay.dark-mode {
  background: radial-gradient(circle at center, #0f1115 0%, #181c24 100%);
}

.multiplayer-transition-overlay.dark-mode .icon-container i {
  color: #2dd4a8;
  filter: drop-shadow(0 10px 20px rgba(45, 212, 168, 0.4));
}

.multiplayer-transition-overlay.dark-mode .transition-particle {
  background: linear-gradient(135deg, #2dd4a8, #1a9d7a);
  box-shadow: 0 0 14px rgba(45, 212, 168, 0.6);
}

.multiplayer-transition-overlay.dark-mode .text-container span {
  color: #e0e4e8;
  text-shadow: 0 4px 12px rgba(0, 0, 0, 0.4), 0 0 20px rgba(45, 212, 168, 0.15);
}

.multiplayer-transition-overlay.dark-mode .closing-content .icon-container i {
  color: #d4a853;
  filter: drop-shadow(0 10px 20px rgba(212, 168, 83, 0.4));
}
</style>
