<template>
  <div id="app">
    <!-- DLC 视图：独立于 Transition，使用自己的 P5 波点动画 -->
    <DlcLibrary
      ref="dlcLibraryRef"
      v-if="currentView === 'dlc-library'"
      key="dlc-library"
      :skip-entrance-anim="skipDlcLibraryEntrance"
      @back="handleBackToStart"
      @edit="handleOpenDlcEditor"
    />

    <DlcEditor
      ref="dlcEditorRef"
      v-if="currentView === 'dlc-editor'"
      key="dlc-editor"
      :dlc-id="activeEditingDlcId"
      @back="handleBackToDlcLibrary"
      @open-era-manager="showEraPackManager = true"
      @open-race-manager="showRacePackManager = true"
      @open-map-manager="showMapPackManager = true"
      @open-talent-manager="handleOpenTalentManagerFromDlc"
    />

    <Transition name="fade" mode="out-in">
      <StartScreen
        ref="startScreenRef"
        v-if="currentView === 'start' || currentView === 'intro'"
        key="start"
        @start-game="handleStartGame"
        @continue-game="handleContinueGame"
        @open-dlc-library="handleOpenDlcLibrary"
      />

      <SaveSelection
        ref="saveSelectionRef"
        v-else-if="currentView === 'save-selection'"
        key="save-selection"
        @back="handleBackToStart"
        @load="handleLoadGame"
      />
      
      <DifficultySelection
        ref="difficultySelectionRef"
        v-else-if="currentView === 'difficulty-select'"
        key="difficulty"
        :initialDifficulty="tempState.selectedDifficulty"
        :difficulties="creationDifficultyOptions"
        @back="handleBackToStart"
        @next="handleDifficultySelected"
      />

      <CharacterRegistration
        ref="characterRegistrationRef"
        v-else-if="currentView === 'character-registration'"
        key="character"
        :difficulty="selectedDifficulty"
        :totalPoints="currentPoints.base"
        :initialData="tempState.characterFormData"
        :dlcVariableDesign="creationDlcVariableDesign"
        @back="handleBackFromCharacterRegistration"
        @confirm="handleCharacterConfirmed"
      />

      <SignificantOtherRegistration
        v-else-if="currentView === 'significant-other-registration'"
        key="significant-other"
        :initialData="tempState.significantOtherData"
        :dlcVariableDesign="creationDlcVariableDesign"
        @back="handleBackFromSignificantOther"
        @skip="handleSignificantOtherSkipped"
        @confirm="handleSignificantOtherConfirmed"
      />

      <EraSelection
        ref="eraSelectionRef"
        v-else-if="currentView === 'era-selection'"
        key="era"
        :totalPoints="currentPoints.afterAttributes"
        :characterData="characterData"
        :initialData="tempState.eraSelectionData"
        @back="handleBackFromEraSelection"
        @next="handleEraSelected"
      />

      <RaceSelection
        ref="raceSelectionRef"
        v-else-if="currentView === 'race-selection'"
        key="race"
        :totalPoints="currentPoints.afterAttributes"
        :characterData="characterData"
        :initialData="tempState.raceSelectionData"
        :dlcVariableDesign="creationDlcVariableDesign"
        @back="handleBackFromRaceSelection"
        @next="handleRaceSelected"
      />

      <TalentSelection
        ref="talentSelectionRef"
        v-else-if="currentView === 'talent-selection'"
        key="talent"
        :totalPoints="currentPoints.afterRace"
        :characterData="characterData"
        :raceData="raceData"
        :initialData="tempState.talentSelectionData"
        @back="handleBackToRaceSelection"
        @next="handleTalentSelected"
      />

      <BirthplaceSelection
        ref="birthplaceSelectionRef"
        v-else-if="currentView === 'birthplace-selection'"
        key="birthplace"
        :totalPoints="currentPoints.afterTalent"
        :characterData="characterData"
        :talentData="talentData"
        :initialData="tempState.birthplaceSelectionData"
        @back="handleBackToTalentSelection"
        @next="handleBirthplaceSelected"
      />

      <ExperienceModeSelection
        ref="experienceModeSelectionRef"
        v-else-if="currentView === 'experience-mode-selection'"
        key="experience-mode-selection"
        :characterData="characterData"
        :birthplaceData="birthplaceData"
        :initialData="tempState.experienceModeSelectionData"
        @back="handleBackFromExperienceModeSelection"
        @next="handleExperienceModeSelected"
      />

      <BirthInitialization
        ref="birthInitializationRef"
        v-else-if="currentView === 'birth-initialization'"
        key="birth-init"
        :totalPoints="currentPoints.afterBirthplace"
        :characterData="characterData"
        :birthplaceData="birthplaceData"
        :dlcVariableDesign="creationDlcVariableDesign"
        @back="handleBackFromBirthInitialization"
        @complete="handleBirthInitializationComplete"
      />

      <GeneratedExperienceEditor
        ref="generatedExperienceEditorRef"
        v-else-if="currentView === 'generated-experience-editor'"
        key="generated-experience-editor"
        :totalPoints="currentPoints.afterBirthplace"
        :characterData="characterData"
        :birthplaceData="birthplaceData"
        :initialData="tempState.generatedExperienceData"
        :dlcVariableDesign="creationDlcVariableDesign"
        @back="handleBackFromGeneratedExperienceEditor"
        @complete="handleBirthInitializationComplete"
      />

      <GameMain
        v-else-if="currentView === 'game-main'"
        ref="gameMainRef"
        key="game-main"
        :characterData="characterData"
        :birthplaceData="birthplaceData"
        :lifeData="lifeData"
        @save-game="handleSaveGame"
        @open-settings="handleOpenSettings"
        @go-home="handleGoHome"
        @open-variable-settings="showVariableSettings = true"
      />

      <MultiplayerBook
        v-else-if="currentView === 'multiplayer-game'"
        key="multiplayer-game"
        @go-home="handleGoHome"
        @open-settings="handleOpenSettings"
        @open-room-lobby="handleOpenMultiplayerRoomLobby"
      />
    </Transition>

    <IntroAnimation v-if="currentView === 'intro'" @finish="currentView = 'start'" />

    <!-- 全局设置面板 -->
    <SettingsPanel
      ref="settingsPanelRef"
      :visible="showSettings"
      @close="showSettings = false"
    />
    
    <!-- 全局对话框 -->
    <GlobalDialog />

    <!-- 全局通知 -->
    <GlobalNotification />

    <!-- 游戏内变量系统设置 -->
    <VariableSettings
      ref="variableSettingsRef"
      :visible="showVariableSettings"
      @close="showVariableSettings = false"
    />

    <!-- 全局时代表管理 -->
    <EraPackManager
      ref="eraPackManagerRef"
      :visible="showEraPackManager"
      @close="showEraPackManager = false"
    />

    <!-- 全局地图包管理 -->
    <MapPackManager
      ref="mapPackManagerRef"
      :visible="showMapPackManager"
      @close="showMapPackManager = false"
    />

    <!-- 全局种族包管理 -->
    <RacePackManager
      ref="racePackManagerRef"
      :visible="showRacePackManager"
      @close="showRacePackManager = false"
    />

    <!-- 游戏内 Agent 圣女浮层 -->
    <AgentAssistantOverlay :floating-visible="shouldShowAgentOverlay" />

    <!-- 全局 OTA 应用更新对话框（EXE / APK） -->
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

    <!-- 全局 OTA 后台下载悬浮球 -->
    <UpdateFloatingBall
      :visible="otaIsBackground && isOtaFloatingPhase"
      :progress="otaProgress"
      :phase="otaUiPhase"
      :download-count="otaActiveDownloadCount"
      @click="handleOtaBringToForeground"
    />
 
    <!-- 全局装扮商店 -->
    <CosmeticsShop
      ref="cosmeticsShopRef"
      :visible="showCosmeticsShop"
      :currentUser="currentUser"
      @close="showCosmeticsShop = false"
      @update-user="handleUpdateUser"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, onUnmounted, watch, nextTick } from 'vue'
import { useAppStore } from './stores/appStore'
import { soundManager } from './utils/sound'

import IntroAnimation from './components/IntroAnimation.vue'
import StartScreen from './components/StartScreen.vue'
import DlcLibrary from './components/DlcLibrary.vue'
import DlcEditor from './components/DlcEditor.vue'
import DifficultySelection from './components/DifficultySelection.vue'
import CharacterRegistration from './components/CharacterRegistration.vue'
import SignificantOtherRegistration from './components/SignificantOtherRegistration.vue'
import EraSelection from './components/EraSelection.vue'
import RaceSelection from './components/RaceSelection.vue'
import TalentSelection from './components/TalentSelection.vue'
import BirthplaceSelection from './components/BirthplaceSelection.vue'
import ExperienceModeSelection from './components/ExperienceModeSelection.vue'
import BirthInitialization from './components/BirthInitialization.vue'
import GeneratedExperienceEditor from './components/GeneratedExperienceEditor.vue'
import GameMain from './components/GameMain.vue'
import MultiplayerBook from './components/MultiplayerBook.vue'
import SettingsPanel from './components/SettingsPanel.vue'
import SaveSelection from './components/SaveSelection.vue'
import GlobalDialog from './components/GlobalDialog.vue'
import GlobalNotification from './components/GlobalNotification.vue'
import VariableSettings from './components/VariableSettings.vue'
import EraPackManager from './components/EraPackManager.vue'
import MapPackManager from './components/MapPackManager.vue'
import RacePackManager from './components/RacePackManager.vue'
import AgentAssistantOverlay from './components/AgentAssistantOverlay.vue'
import CosmeticsShop from './components/CosmeticsShop.vue'
import AppUpdateModal from './components/AppUpdateModal.vue'
import UpdateFloatingBall from './components/UpdateFloatingBall.vue'
import { useAppUpdate } from './composables/useAppUpdate'
import { useDialog } from './composables/useDialog'
import { useVariableSystem } from './composables/useVariableSystem'
import {
  AGENT_ACTION_CATEGORY_DEFINITIONS,
  getAgentActionCatalog,
  getAgentActionDefinition,
  normalizeAgentActionType
} from './utils/agent-assistant'
import {
  AGENT_NAVIGATION_TARGETS,
  findAgentNavigationTargetsByText,
  getAgentNavigationCatalogText,
  getAgentNavigationTarget
} from './utils/agent-navigation-targets'
import {
  AGENT_EXECUTE_ACTION_EVENT,
  AGENT_BRIDGE_OPEN_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_VARIABLE_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT,
  AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT,
  AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT,
  resolveAgentBridgeFailure,
  resolveAgentBridgeSuccess
} from './utils/agent-bridge'
import { buildResolvedDlcVariablePromptPreset } from './utils/dlc-variable-design'

// BGM文件路径 - 使用import.meta.env.BASE_URL获取正确的base路径
const BGM_PATH = `${import.meta.env.BASE_URL}audio/hajimete_no_mura.mp3`

const store = useAppStore()
const dialog = useDialog()
const variableSystem = useVariableSystem()
const AUTH_LOCAL_RESET_NOTICE_KEY = 'auth_local_reset_notice_pending'
const ONLINE_PRESENCE_API_BASE_URL = 'https://api.yijzsl.online/api'
const ONLINE_PRESENCE_SESSION_STORAGE_KEY = 'yishijie_online_session_id'
const ONLINE_PRESENCE_INTERVAL_MS = 30000

const currentView = ref('intro')
const previousView = ref('')
const bgmStarted = ref(false)
const selectedDifficulty = ref('')
const showSettings = ref(false)
const showCosmeticsShop = ref(false)
const currentUser = ref(null)
const showVariableSettings = ref(false)
const variableSettingsRef = ref(null)
const showEraPackManager = ref(false)
const showMapPackManager = ref(false)
const showRacePackManager = ref(false)
const eraPackManagerRef = ref(null)
const mapPackManagerRef = ref(null)
const racePackManagerRef = ref(null)
const startScreenRef = ref(null)
const dlcLibraryRef = ref(null)
const dlcEditorRef = ref(null)
const saveSelectionRef = ref(null)
const gameMainRef = ref(null)
const difficultySelectionRef = ref(null)
const characterRegistrationRef = ref(null)
const eraSelectionRef = ref(null)
const raceSelectionRef = ref(null)
const talentSelectionRef = ref(null)
const birthplaceSelectionRef = ref(null)
const experienceModeSelectionRef = ref(null)
const birthInitializationRef = ref(null)
const generatedExperienceEditorRef = ref(null)
const settingsPanelRef = ref(null)
const cosmeticsShopRef = ref(null)
const activeEditingDlcId = ref('')
const activeCreationDlcPack = ref(null)
const previousPackSelectionBeforeDlc = ref({
  eraPackId: 'default_era_pack',
  racePackId: 'default_race_pack',
  talentPackId: 'default_pack',
  mapPackId: 'default_map_pack',
  presetPackId: null,
  worldInfoPackIds: [],
  mainApiSnapshot: null
})
const DLC_RUNTIME_PACK_PREFIX = 'dlc_runtime'
const AGENT_OVERLAY_VIEWS = new Set([
  'start',
  'dlc-library',
  'dlc-editor',
  'save-selection',
  'difficulty-select',
  'character-registration',
  'era-selection',
  'race-selection',
  'talent-selection',
  'birthplace-selection',
  'experience-mode-selection',
  'birth-initialization',
  'generated-experience-editor',
  'game-main',
  'multiplayer-game'
])
const shouldShowAgentOverlay = computed(() => AGENT_OVERLAY_VIEWS.has(currentView.value))

const {
  hasUpdate: otaHasUpdate,
  updateInfo: otaUpdateInfo,
  downloadProgress: otaProgress,
  downloadSpeed: otaSpeed,
  downloadEta: otaEta,
  downloadedBytes: otaDownloadedBytes,
  activeDownloadCount: otaActiveDownloadCount,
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
  goBackgroundDownload: otaGoBackground,
  bringToForeground: otaBringToForeground
} = useAppUpdate()

const showOtaUpdateModal = ref(false)
const otaUiPhase = computed(() => {
  const p = otaPhase.value
  if (p === 'idle' || p === 'checking') return 'available'
  return p
})
const isOtaFloatingPhase = computed(() => (
  otaUiPhase.value === 'downloading' ||
  otaUiPhase.value === 'applying' ||
  otaUiPhase.value === 'done' ||
  otaUiPhase.value === 'error'
))

function handleOtaSkip() {
  otaSkipUpdate()
  showOtaUpdateModal.value = false
}

async function handleOtaApply() {
  showOtaUpdateModal.value = true
  const r = await otaApplyUpdate()
  if (r.ok && r.type === 'bundle' && otaIsElectron) {
    await new Promise(resolve => setTimeout(resolve, 1000))
    await otaRestartApp()
  }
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
  showOtaUpdateModal.value = true
}

async function runStartupOtaCheck() {
  if (!otaIsNativeShell) return
  if (otaPhase.value === 'downloading' || otaPhase.value === 'applying' || otaPhase.value === 'done') return
  try {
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

const AGENT_DEBUG_HANDLER_INSTANCE_ID = `agent_handler_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`
const AGENT_WINDOW_LISTENER_REGISTRY_KEY = '__yishijieAgentWindowListenerRegistry'
const AGENT_DIRECT_EXECUTOR_KEY = '__yishijieAgentExecuteActionBridge'

let onlinePresenceSessionId = ''
let onlinePresenceTimer = null
let onlinePresenceActive = false

function getAgentWindowListenerRegistry() {
  if (typeof window === 'undefined') return null
  const existing = window[AGENT_WINDOW_LISTENER_REGISTRY_KEY]
  if (existing && typeof existing === 'object') {
    return existing
  }
  window[AGENT_WINDOW_LISTENER_REGISTRY_KEY] = {}
  return window[AGENT_WINDOW_LISTENER_REGISTRY_KEY]
}

function registerAgentWindowListener(eventName, handler) {
  if (typeof window === 'undefined' || !eventName || typeof handler !== 'function') return
  const registry = getAgentWindowListenerRegistry()
  const previousHandler = registry?.[eventName]
  if (previousHandler && previousHandler !== handler) {
    window.removeEventListener(eventName, previousHandler)
  }
  window.addEventListener(eventName, handler)
  if (registry) {
    registry[eventName] = handler
  }
}

function unregisterAgentWindowListener(eventName, handler) {
  if (typeof window === 'undefined' || !eventName || typeof handler !== 'function') return
  window.removeEventListener(eventName, handler)
  const registry = getAgentWindowListenerRegistry()
  if (registry?.[eventName] === handler) {
    delete registry[eventName]
  }
}

// 默认难度元数据（原版）
const defaultDifficultyOptions = [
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

// 难度对应的属性点
const difficultyPoints = Object.fromEntries(defaultDifficultyOptions.map(diff => [diff.id, diff.points]))

// 难度对应的经验倍率乘数
const difficultyExpMultipliers = Object.fromEntries(defaultDifficultyOptions.map(diff => [diff.id, diff.expMultiplier]))

// 当前难度的经验倍率乘数
const difficultyExpMultiplier = ref(1.0)

// 属性点消耗追踪
const costs = ref({
  difficultyBase: 0,
  attributes: 0,
  race: 0,
  talent: 0,
  birthplace: 0,
  lifeEvents: 0
})

// 计算各阶段可用点数
const currentPoints = computed(() => {
  const base = costs.value.difficultyBase
  const afterAttributes = base - costs.value.attributes
  const afterRace = afterAttributes - costs.value.race
  const afterTalent = afterRace - costs.value.talent
  const afterBirthplace = afterTalent - costs.value.birthplace
  
  return {
    base,
    afterAttributes,
    afterRace,
    afterTalent,
    afterBirthplace,
    final: afterBirthplace - costs.value.lifeEvents
  }
})

// 兼容旧代码的 totalPoints (指向当前剩余总点数)
const totalPoints = computed(() => currentPoints.value.final)

function cloneDlcCreationData(value, fallback = null) {
  if (value === undefined) return fallback
  try {
    return JSON.parse(JSON.stringify(value))
  } catch (error) {
    console.warn('克隆 DLC 创建数据失败，将回退为原值:', error)
    return fallback ?? value
  }
}

function isDlcRuntimePackId(id = '') {
  return String(id || '').trim().startsWith(`${DLC_RUNTIME_PACK_PREFIX}_`)
}

function createDlcRuntimePackId(type, dlcId) {
  const safeId = String(dlcId || 'active').trim().replace(/[^a-zA-Z0-9_-]+/g, '_') || 'active'
  return `${DLC_RUNTIME_PACK_PREFIX}_${type}_${safeId}`
}

function createSafeDlcPersistentIdPart(value = '', fallback = 'item') {
  const safeText = String(value || '')
    .trim()
    .replace(/[^a-zA-Z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '')
  return safeText || fallback
}

function normalizeWorldBookMatchName(name = '') {
  return String(name || '')
    .trim()
    .replace(/^【(?:DLC|存档DLC)】.*?·/u, '')
    .trim()
    .toLowerCase()
}

function buildDlcWorldBookImportKey(dlcId = '', sourcePack = null, index = 0) {
  const ownerId = createSafeDlcPersistentIdPart(dlcId, 'active')
  const sourceId = createSafeDlcPersistentIdPart(sourcePack?.id, '')
  if (sourceId) {
    return `dlc_worldbook:${ownerId}:${sourceId}`
  }

  const sourceName = normalizeWorldBookMatchName(sourcePack?.name || sourcePack?.title || `世界书${index + 1}`)
  return sourceName
    ? `dlc_worldbook:${ownerId}:name:${sourceName}`
    : `dlc_worldbook:${ownerId}:index:${index + 1}`
}

function createDlcImportedWorldBookPackId(dlcId = '', sourcePack = null, index = 0) {
  const ownerId = createSafeDlcPersistentIdPart(dlcId, 'active')
  const sourceId = createSafeDlcPersistentIdPart(sourcePack?.id, '')
  const sourceName = createSafeDlcPersistentIdPart(sourcePack?.name || sourcePack?.title, `worldbook_${index + 1}`)
  return `dlc_worldbook_${ownerId}_${sourceId || sourceName}`
}

function buildVariableSystemConfigForDlcData(dlcData = null) {
  if (!variableSystem.getDefaultVariableSystemConfig) {
    return {
      enabled: true,
      presets: [],
      activePresetId: null,
      apiPresetId: null
    }
  }

  const dlcVariableDesign = dlcData?.variableDesign || null
  const baseConfig = variableSystem.getDefaultVariableSystemConfig()
  const fallbackPreset = Array.isArray(baseConfig.presets) ? baseConfig.presets[0] || null : null
  const resolvedPromptPreset = dlcData?.variablePromptPreset
    ? buildResolvedDlcVariablePromptPreset(dlcData.variablePromptPreset, dlcVariableDesign, fallbackPreset)
    : null

  return variableSystem.getDefaultVariableSystemConfig({
    dlcVariableDesign,
    dlcVariablePromptPreset: resolvedPromptPreset
  })
}

const creationDlcVariableDesign = computed(() => activeCreationDlcPack.value?.data?.variableDesign ?? null)

const creationDifficultyOptions = computed(() => {
  const packDifficulties = activeCreationDlcPack.value?.data?.difficulties
  const source = Array.isArray(packDifficulties) && packDifficulties.length
    ? packDifficulties
    : defaultDifficultyOptions

  return source
    .map((item) => {
      const diffId = String(item?.id || '').trim() || 'custom'
      const fallbackMeta = defaultDifficultyOptions.find(diff => diff.id === diffId) || {}
      return {
        id: diffId,
        name: String(item?.name || fallbackMeta.name || '未命名难度').trim(),
        nameEn: String(item?.nameEn || fallbackMeta.nameEn || diffId.toUpperCase()).trim(),
        icon: String(item?.icon || fallbackMeta.icon || 'fas fa-scroll').trim(),
        points: Number(item?.points ?? fallbackMeta.points ?? 70) || 0,
        expMultiplier: Number(item?.expMultiplier ?? fallbackMeta.expMultiplier ?? 1) || 1,
        description: String(item?.description || fallbackMeta.description || '').trim(),
        order: Number(item?.order ?? fallbackMeta.order ?? 0) || 0
      }
    })
    .sort((a, b) => a.order - b.order)
})

function getDifficultyOptionById(diffId = '') {
  const text = String(diffId || '').trim().toLowerCase()
  return creationDifficultyOptions.value.find(diff => String(diff.id || '').trim().toLowerCase() === text)
    || defaultDifficultyOptions.find(diff => String(diff.id || '').trim().toLowerCase() === text)
    || null
}

async function capturePackSelectionBeforeDlc() {
  const [eraPackId, racePackId, talentPackId, mapPackId, presetPackId] = await Promise.all([
    store.getCurrentEraPackId(),
    store.getCurrentRacePackId(),
    store.getCurrentTalentPackId(),
    store.getCurrentMapPackId(),
    store.getCurrentPresetPackId()
  ])

  previousPackSelectionBeforeDlc.value = {
    eraPackId: !isDlcRuntimePackId(eraPackId) ? (eraPackId || previousPackSelectionBeforeDlc.value.eraPackId || 'default_era_pack') : (previousPackSelectionBeforeDlc.value.eraPackId || 'default_era_pack'),
    racePackId: !isDlcRuntimePackId(racePackId) ? (racePackId || previousPackSelectionBeforeDlc.value.racePackId || 'default_race_pack') : (previousPackSelectionBeforeDlc.value.racePackId || 'default_race_pack'),
    talentPackId: !isDlcRuntimePackId(talentPackId) ? (talentPackId || previousPackSelectionBeforeDlc.value.talentPackId || 'default_talent_pack') : (previousPackSelectionBeforeDlc.value.talentPackId || 'default_talent_pack'),
    mapPackId: !isDlcRuntimePackId(mapPackId) ? (mapPackId || previousPackSelectionBeforeDlc.value.mapPackId || 'default_map_pack') : (previousPackSelectionBeforeDlc.value.mapPackId || 'default_map_pack'),
    presetPackId: !isDlcRuntimePackId(presetPackId) ? (presetPackId || previousPackSelectionBeforeDlc.value.presetPackId || null) : (previousPackSelectionBeforeDlc.value.presetPackId || null),
    worldInfoPackIds: Array.isArray(previousPackSelectionBeforeDlc.value.worldInfoPackIds) ? previousPackSelectionBeforeDlc.value.worldInfoPackIds : [],
    mainApiSnapshot: cloneDlcCreationData(store.globalConfig?.mainApi, previousPackSelectionBeforeDlc.value.mainApiSnapshot || null)
  }
}

async function restorePackSelectionAfterDlc() {
  // 仅在当前确实处于 DLC 运行上下文时才恢复进入 DLC 前的全局资源选择。
  // 普通存档、普通返回标题与普通刷新页面不应把玩家当前启用的预设清空。
  if (!activeCreationDlcPack.value) {
    return
  }

  activeCreationDlcPack.value = null

  if (previousPackSelectionBeforeDlc.value.mainApiSnapshot) {
    store.globalConfig.mainApi = cloneDlcCreationData(
      previousPackSelectionBeforeDlc.value.mainApiSnapshot,
      store.globalConfig?.mainApi || null
    )
  }

  await Promise.all([
    store.setCurrentEraPackId(previousPackSelectionBeforeDlc.value.eraPackId || 'default_era_pack'),
    store.setCurrentRacePackId(previousPackSelectionBeforeDlc.value.racePackId || 'default_race_pack'),
    store.setCurrentTalentPackId(previousPackSelectionBeforeDlc.value.talentPackId || 'default_talent_pack'),
    store.setCurrentMapPackId(previousPackSelectionBeforeDlc.value.mapPackId || 'default_map_pack'),
    store.setCurrentPresetPackId(previousPackSelectionBeforeDlc.value.presetPackId || null)
  ])

  await store.saveGlobalData()
}

async function applyDlcWorldBookPacksForRuntime(worldBookPacks = [], dlcSourceId = '', labelPrefix = '【DLC】') {
  const sourcePacks = Array.isArray(worldBookPacks)
    ? worldBookPacks.filter(pack => pack && typeof pack === 'object')
    : []

  if (!sourcePacks.length) {
    return
  }

  const existingPacks = await store.getWorldInfoPacks()
  const existingImportKeys = new Set(
    existingPacks
      .map(pack => normalizeWorldBookMatchName(pack?.dlcImportKey))
      .filter(Boolean)
  )
  const existingNames = new Set(
    existingPacks
      .map(pack => normalizeWorldBookMatchName(pack?.name))
      .filter(Boolean)
  )

  const packsToImport = []
  sourcePacks.forEach((sourcePack, index) => {
    const safeName = String(sourcePack?.name || sourcePack?.title || `世界书${index + 1}`).trim() || `世界书${index + 1}`
    const normalizedName = normalizeWorldBookMatchName(safeName)
    const importKey = buildDlcWorldBookImportKey(dlcSourceId, sourcePack, index)
    const normalizedImportKey = normalizeWorldBookMatchName(importKey)

    if (
      (normalizedImportKey && existingImportKeys.has(normalizedImportKey))
      || (normalizedName && existingNames.has(normalizedName))
    ) {
      return
    }

    if (normalizedImportKey) {
      existingImportKeys.add(normalizedImportKey)
    }
    if (normalizedName) {
      existingNames.add(normalizedName)
    }

    packsToImport.push({
      id: createDlcImportedWorldBookPackId(dlcSourceId, sourcePack, index),
      name: safeName,
      description: String(sourcePack?.description || '').trim() || `${labelPrefix}导入的 DLC 世界书包。`,
      createdAt: Date.now(),
      entries: cloneDlcCreationData(sourcePack?.entries, []),
      dlcImportKey: importKey,
      dlcImportName: safeName,
      dlcImportSourceId: String(dlcSourceId || '').trim()
    })
  })

  if (!packsToImport.length) {
    return
  }

  await Promise.all(packsToImport.map(pack => store.saveWorldInfoPack(pack)))
}

async function applyDlcPresetPackForRuntime(presetPack = null, dlcSourceId = '', labelPrefix = '【DLC】') {
  const sourcePack = presetPack && typeof presetPack === 'object' ? cloneDlcCreationData(presetPack, null) : null
  if (!sourcePack) {
    return
  }

  const runtimePresetPack = {
    ...sourcePack,
    id: createDlcRuntimePackId('preset', dlcSourceId || 'active'),
    name: `${labelPrefix}${String(sourcePack.name || '酒馆预设').trim() || '酒馆预设'}`,
    createdAt: Date.now(),
    updatedAt: Date.now(),
    dlcRuntime: true,
    dlcRuntimeType: 'preset',
    dlcRuntimeSourceDlcId: String(dlcSourceId || '').trim(),
    dlcRuntimeSourcePresetId: String(sourcePack.id || '').trim(),
    dlcRuntimeSourcePresetName: String(sourcePack.name || sourcePack.title || '').trim(),
    dlcRuntimeSourceUpdatedAt: Number(sourcePack.updatedAt || 0) || 0
  }

  const savedId = await store.savePresetPack(runtimePresetPack, { syncDlcSource: false })
  const targetPresetId = savedId || runtimePresetPack.id
  if (!targetPresetId) {
    return
  }

  await store.setCurrentPresetPackId(targetPresetId)

  const parameters = runtimePresetPack.parameters
  if (parameters && typeof parameters === 'object') {
    const nextMainApi = cloneDlcCreationData(store.globalConfig?.mainApi, {}) || {}
    const assignNumeric = (sourceKey, targetKey = sourceKey) => {
      const numeric = Number(parameters[sourceKey])
      if (Number.isFinite(numeric)) {
        nextMainApi[targetKey] = numeric
      }
    }

    assignNumeric('temperature')
    assignNumeric('top_p')
    assignNumeric('top_k')
    assignNumeric('top_a')
    assignNumeric('min_p')
    assignNumeric('max_tokens')
    assignNumeric('max_context', 'context_size')
    assignNumeric('frequency_penalty')
    assignNumeric('presence_penalty')
    assignNumeric('repetition_penalty')

    store.globalConfig.mainApi = nextMainApi
    await store.saveGlobalData()
  }
}

async function applyDlcPackToCreationResources(dlcPack) {
  if (!dlcPack || dlcPack.isBuiltin || dlcPack.data?.settings?.useOriginalFlow === true) {
    await restorePackSelectionAfterDlc()
    return
  }

  await capturePackSelectionBeforeDlc()
  activeCreationDlcPack.value = cloneDlcCreationData(dlcPack, dlcPack)

  const safeDlcId = String(dlcPack.id || 'active').trim() || 'active'
  const tasks = []

  if (Array.isArray(dlcPack.data?.eras) && dlcPack.data.eras.length > 0) {
    const runtimeEraPack = {
      id: createDlcRuntimePackId('era', safeDlcId),
      name: `【DLC】${dlcPack.name || dlcPack.title || '篇章'}时代表`,
      description: '由 DLC 创建流程自动生成的运行期时代表。',
      isDefault: false,
      createdAt: Date.now(),
      eras: cloneDlcCreationData(dlcPack.data.eras, [])
    }
    tasks.push(store.saveEraPack(runtimeEraPack).then(() => store.setCurrentEraPackId(runtimeEraPack.id)))
  } else {
    tasks.push(store.setCurrentEraPackId(previousPackSelectionBeforeDlc.value.eraPackId || 'default_era_pack'))
  }

  if (Array.isArray(dlcPack.data?.races) && dlcPack.data.races.length > 0) {
    const runtimeRacePack = {
      id: createDlcRuntimePackId('race', safeDlcId),
      name: `【DLC】${dlcPack.name || dlcPack.title || '篇章'}种族包`,
      description: '由 DLC 创建流程自动生成的运行期种族包。',
      isDefault: false,
      createdAt: Date.now(),
      races: cloneDlcCreationData(dlcPack.data.races, [])
    }
    tasks.push(store.saveRacePack(runtimeRacePack).then(() => store.setCurrentRacePackId(runtimeRacePack.id)))
  } else {
    tasks.push(store.setCurrentRacePackId(previousPackSelectionBeforeDlc.value.racePackId || 'default_race_pack'))
  }

  if (Array.isArray(dlcPack.data?.talents) && dlcPack.data.talents.length > 0) {
    const runtimeTalentPack = {
      id: createDlcRuntimePackId('talent', safeDlcId),
      name: `【DLC】${dlcPack.name || dlcPack.title || '篇章'}天赋包`,
      description: '由 DLC 创建流程自动生成的运行期天赋包。',
      isDefault: false,
      createdAt: Date.now(),
      talents: cloneDlcCreationData(dlcPack.data.talents, [])
    }
    tasks.push(store.saveTalentPack(runtimeTalentPack).then(() => store.setCurrentTalentPackId(runtimeTalentPack.id)))
  } else {
    tasks.push(store.setCurrentTalentPackId(previousPackSelectionBeforeDlc.value.talentPackId || 'default_talent_pack'))
  }

  if (dlcPack.data?.mapPack?.mapData) {
    const runtimeMapPack = {
      id: createDlcRuntimePackId('map', safeDlcId),
      name: `【DLC】${dlcPack.name || dlcPack.title || '篇章'}地图包`,
      description: dlcPack.data?.mapPack?.description || '由 DLC 创建流程自动生成的运行期地图包。',
      isDefault: false,
      createdAt: Date.now(),
      mapData: cloneDlcCreationData(dlcPack.data.mapPack.mapData, null)
    }
    tasks.push(store.saveMapPack(runtimeMapPack).then(() => store.setCurrentMapPackId(runtimeMapPack.id)))
  } else {
    tasks.push(store.setCurrentMapPackId(previousPackSelectionBeforeDlc.value.mapPackId || 'default_map_pack'))
  }

  tasks.push(applyDlcWorldBookPacksForRuntime(
    dlcPack.data?.worldBookPacks,
    safeDlcId,
    `【DLC】${dlcPack.name || dlcPack.title || '篇章'}·`
  ))
  tasks.push(applyDlcPresetPackForRuntime(
    dlcPack.data?.presetPack,
    safeDlcId,
    `【DLC】${dlcPack.name || dlcPack.title || '篇章'}·`
  ))

  await Promise.all(tasks)
}

function buildCreationDlcSnapshotPayload() {
  const sourcePack = activeCreationDlcPack.value
  if (!sourcePack || sourcePack.isBuiltin || sourcePack.data?.settings?.useOriginalFlow === true) {
    return null
  }

  return {
    id: String(sourcePack.id || '').trim(),
    name: String(sourcePack.name || sourcePack.title || '').trim(),
    title: String(sourcePack.title || sourcePack.name || '').trim(),
    version: String(sourcePack.version || '1.0.0').trim() || '1.0.0',
    appliedAt: Date.now(),
    data: cloneDlcCreationData(sourcePack.data, null)
  }
}

function getCreationDlcSnapshotFromVars(vars = []) {
  if (!Array.isArray(vars)) return null
  const snapshot = vars.find(item => item?.name === 'creationDlcSnapshot')?.value
  return snapshot && typeof snapshot === 'object' ? snapshot : null
}

async function applySaveBoundDlcResources(snapshot, saveId = '') {
  if (!snapshot || !snapshot.data) {
    await restorePackSelectionAfterDlc()
    return
  }

  await capturePackSelectionBeforeDlc()

  activeCreationDlcPack.value = cloneDlcCreationData({
    id: snapshot.id,
    name: snapshot.name,
    title: snapshot.title,
    version: snapshot.version,
    isBuiltin: false,
    data: snapshot.data
  }, null)

  const safeBaseId = String(saveId || store.currentSaveId?.value || snapshot.id || 'loaded').trim() || 'loaded'
  const tasks = []

  if (Array.isArray(snapshot.data.eras) && snapshot.data.eras.length > 0) {
    const runtimeEraPack = {
      id: createDlcRuntimePackId('save_era', safeBaseId),
      name: `【存档DLC】${snapshot.name || snapshot.title || '篇章'}时代表`,
      description: '根据存档内绑定的 DLC 快照恢复。',
      isDefault: false,
      createdAt: Date.now(),
      eras: cloneDlcCreationData(snapshot.data.eras, [])
    }
    tasks.push(store.saveEraPack(runtimeEraPack).then(() => store.setCurrentEraPackId(runtimeEraPack.id)))
  } else {
    tasks.push(store.setCurrentEraPackId(previousPackSelectionBeforeDlc.value.eraPackId || 'default_era_pack'))
  }

  if (Array.isArray(snapshot.data.races) && snapshot.data.races.length > 0) {
    const runtimeRacePack = {
      id: createDlcRuntimePackId('save_race', safeBaseId),
      name: `【存档DLC】${snapshot.name || snapshot.title || '篇章'}种族包`,
      description: '根据存档内绑定的 DLC 快照恢复。',
      isDefault: false,
      createdAt: Date.now(),
      races: cloneDlcCreationData(snapshot.data.races, [])
    }
    tasks.push(store.saveRacePack(runtimeRacePack).then(() => store.setCurrentRacePackId(runtimeRacePack.id)))
  } else {
    tasks.push(store.setCurrentRacePackId(previousPackSelectionBeforeDlc.value.racePackId || 'default_race_pack'))
  }

  if (Array.isArray(snapshot.data.talents) && snapshot.data.talents.length > 0) {
    const runtimeTalentPack = {
      id: createDlcRuntimePackId('save_talent', safeBaseId),
      name: `【存档DLC】${snapshot.name || snapshot.title || '篇章'}天赋包`,
      description: '根据存档内绑定的 DLC 快照恢复。',
      isDefault: false,
      createdAt: Date.now(),
      talents: cloneDlcCreationData(snapshot.data.talents, [])
    }
    tasks.push(store.saveTalentPack(runtimeTalentPack).then(() => store.setCurrentTalentPackId(runtimeTalentPack.id)))
  } else {
    tasks.push(store.setCurrentTalentPackId(previousPackSelectionBeforeDlc.value.talentPackId || 'default_talent_pack'))
  }

  if (snapshot.data.mapPack?.mapData) {
    const runtimeMapPack = {
      id: createDlcRuntimePackId('save_map', safeBaseId),
      name: `【存档DLC】${snapshot.name || snapshot.title || '篇章'}地图包`,
      description: snapshot.data.mapPack?.description || '根据存档内绑定的 DLC 快照恢复。',
      isDefault: false,
      createdAt: Date.now(),
      mapData: cloneDlcCreationData(snapshot.data.mapPack.mapData, null)
    }
    tasks.push(store.saveMapPack(runtimeMapPack).then(() => store.setCurrentMapPackId(runtimeMapPack.id)))
  } else {
    tasks.push(store.setCurrentMapPackId(previousPackSelectionBeforeDlc.value.mapPackId || 'default_map_pack'))
  }

  tasks.push(applyDlcWorldBookPacksForRuntime(
    snapshot.data?.worldBookPacks,
    snapshot.id || snapshot.name || safeBaseId,
    `【存档DLC】${snapshot.name || snapshot.title || '篇章'}·`
  ))
  tasks.push(applyDlcPresetPackForRuntime(
    snapshot.data?.presetPack,
    snapshot.id || snapshot.name || safeBaseId,
    `【存档DLC】${snapshot.name || snapshot.title || '篇章'}·`
  ))

  await Promise.all(tasks)
}

const characterData = ref({
  name: '',
  gender: '',
  age: 18,
  background: '',
  portraitId: '',
  difficulty: ''
})
const raceData = ref(null)
const talentData = ref(null)
const eraData = ref(null)
const birthplaceData = ref(null)
const lifeData = ref(null)

// 监听视图变化
watch(currentView, async (newView, oldView) => {
  // 游戏内视图时启动游玩时长计时器
  if (newView === 'game-main') {
    store.startPlayTimer()
    // 每次进入游戏主界面时进行一次封禁状态校验
    if (typeof store.verifyAccountStatus === 'function') {
      store.verifyAccountStatus()
    }
  } else if (oldView === 'game-main') {
    store.stopPlayTimer()
  }

  previousView.value = oldView
  
  // 当从intro进入start时，开始播放BGM
  if (oldView === 'intro' && newView === 'start') {
    await startBgm()
    // 触发公告显示事件
    window.dispatchEvent(new CustomEvent('show-announcement'))
  }
  // 当离开start页面时，淡出BGM
  else if (oldView === 'start' && newView !== 'intro') {
    soundManager.fadeOutBgm(500)
  }
  // 当回到start页面时，淡入BGM
  else if (newView === 'start' && oldView !== 'intro') {
    await resumeBgmWithFadeIn()
  }
})

// 启动BGM
async function startBgm() {
  if (bgmStarted.value) return
  
  try {
    // 检查BGM是否已加载
    if (!soundManager.bgmLoaded) {
      console.log('Loading BGM...')
      const loaded = await soundManager.loadBgm(BGM_PATH)
      if (!loaded) {
        console.warn('BGM加载失败，请确保音频文件存在于 public/audio/ 目录')
        return
      }
    }
    
    // 淡入播放BGM
    const success = await soundManager.fadeInBgm(2000)
    if (success) {
      bgmStarted.value = true
    }
  } catch (error) {
    console.warn('BGM启动失败:', error)
  }
}

// 恢复BGM并淡入
async function resumeBgmWithFadeIn() {
  if (!bgmStarted.value || !soundManager.bgmLoaded) return
  
  try {
    // 使用淡入效果恢复播放
    await soundManager.fadeInBgm(1000)
  } catch (error) {
    console.warn('BGM恢复失败:', error)
  }
}

// 用户交互后尝试播放BGM（浏览器政策要求用户交互后才能播放音频）
function tryStartBgmOnInteraction() {
  if (!bgmStarted.value && currentView.value === 'start') {
    startBgm()
  }
}

// 临时状态存储 - 用于在页面切换时保留用户输入
const tempState = ref({
  // 难度选择页面的临时数据
  selectedDifficulty: null,
  // 角色登记表的临时数据
  characterFormData: null,
  // 时代选择页面的临时数据
  eraSelectionData: null,
  // 种族选择页面的临时数据
  raceSelectionData: null,
  // 天赋选择页面的临时数据
  talentSelectionData: null,
  // 出生地选择页面的临时数据
  birthplaceSelectionData: null,
  // 经历模式选择页面的临时数据
  experienceModeSelectionData: null,
  // 生成人生经历页面的临时数据
  generatedExperienceData: null,
  // 出生初始化页面的临时数据
  birthInitializationData: null
})

// 重置所有临时状态（当退出创建流程时调用）
function resetTempState() {
  costs.value = {
    difficultyBase: 0,
    attributes: 0,
    race: 0,
    talent: 0,
    birthplace: 0,
    lifeEvents: 0
  }
  tempState.value = {
    selectedDifficulty: null,
    characterFormData: null,
    significantOtherData: null,
    eraSelectionData: null,
    raceSelectionData: null,
    talentSelectionData: null,
    birthplaceSelectionData: null,
    experienceModeSelectionData: null,
    generatedExperienceData: null,
    birthInitializationData: null
  }
}

function handleOpenDlcLibrary() {
  currentView.value = 'dlc-library'
}

async function handleStartGame() {
  const activeDlcPack = await store.getActiveDlcPack()
  await applyDlcPackToCreationResources(activeDlcPack)
  currentView.value = 'difficulty-select'
}

function handleContinueGame() {
  currentView.value = 'save-selection'
}

function handleOpenDlcEditor(dlcId) {
  activeEditingDlcId.value = String(dlcId || '').trim()
  currentView.value = 'dlc-editor'
}

const skipDlcLibraryEntrance = ref(false)

function handleBackToDlcLibrary() {
  activeEditingDlcId.value = ''
  skipDlcLibraryEntrance.value = true
  currentView.value = 'dlc-library'
  setTimeout(() => { skipDlcLibraryEntrance.value = false }, 100)
}

async function handleOpenTalentManagerFromDlc() {
  await dialog.alert('天赋包管理的全局编辑入口仍在接入中；当前可先使用 DLC 编辑页内的“导入当前天赋包 + 手动编辑”流程。', '提示')
}

function normalizeAgentWorkflowText(value) {
  return String(value ?? '').trim()
}

function normalizeAgentGenderValue(value) {
  const text = normalizeAgentWorkflowText(value).toLowerCase()
  if (['male', 'm', '男', '男性', '男生', 'man', 'boy'].includes(text)) return 'male'
  if (['female', 'f', '女', '女性', '女生', 'woman', 'girl'].includes(text)) return 'female'
  if (['other', '其他', '其它', '未知', 'unknown', 'nonbinary', 'nb'].includes(text)) return 'other'
  return ''
}

function getAgentCreationController(view = currentView.value) {
  switch (view) {
    case 'difficulty-select':
      return difficultySelectionRef.value
    case 'character-registration':
      return characterRegistrationRef.value
    case 'era-selection':
      return eraSelectionRef.value
    case 'race-selection':
      return raceSelectionRef.value
    case 'talent-selection':
      return talentSelectionRef.value
    case 'birthplace-selection':
      return birthplaceSelectionRef.value
    case 'experience-mode-selection':
      return experienceModeSelectionRef.value
    case 'birth-initialization':
      return birthInitializationRef.value
    case 'generated-experience-editor':
      return generatedExperienceEditorRef.value
    default:
      return null
  }
}

function delay(ms = 0) {
  return new Promise((resolve) => setTimeout(resolve, ms))
}

async function waitForAgentView(targetView, retries = 40, interval = 80) {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    if (currentView.value === targetView) return true
    await nextTick()
    await delay(interval)
  }
  return currentView.value === targetView
}

async function waitForAgentCreationController(view = currentView.value, retries = 20, interval = 60) {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    await nextTick()
    const controller = getAgentCreationController(view)
    if (controller) return controller
    await delay(interval)
  }
  return getAgentCreationController(view)
}

async function waitForAgentState(getState, validator = (state) => Boolean(state), retries = 20, interval = 80) {
  for (let attempt = 0; attempt < retries; attempt += 1) {
    const state = typeof getState === 'function' ? getState() : null
    if (validator(state)) return state
    await nextTick()
    await delay(interval)
  }
  return typeof getState === 'function' ? getState() : null
}

function buildDefaultAgentCharacterInput(payload = {}) {
  const characterPayload = payload.character && typeof payload.character === 'object' && !Array.isArray(payload.character)
    ? payload.character
    : {}
  const ageRaw = Number(characterPayload.age ?? payload.age)
  const attributes = characterPayload.attributes && typeof characterPayload.attributes === 'object'
    ? characterPayload.attributes
    : (payload.attributes && typeof payload.attributes === 'object' ? payload.attributes : undefined)

  return {
    name: normalizeAgentWorkflowText(characterPayload.name || payload.characterName || payload.name) || '异界旅人',
    gender: normalizeAgentGenderValue(characterPayload.gender || payload.gender) || 'other',
    age: Number.isFinite(ageRaw) ? ageRaw : 18,
    background: normalizeAgentWorkflowText(characterPayload.background || payload.background || payload.persona) || '一位初入异世界、谨慎而富有好奇心的冒险者。',
    attributes
  }
}

function resolveAgentRequestedEra(payload = {}) {
  const eraPayload = payload.era && typeof payload.era === 'object' && !Array.isArray(payload.era) ? payload.era : {}
  return normalizeAgentWorkflowText(eraPayload.id || eraPayload.name || payload.eraId || payload.eraName || (typeof payload.era === 'string' ? payload.era : ''))
}

function resolveAgentRequestedRace(payload = {}) {
  const racePayload = payload.race && typeof payload.race === 'object' && !Array.isArray(payload.race) ? payload.race : {}
  const identifier = normalizeAgentWorkflowText(racePayload.id || racePayload.name || payload.raceId || payload.raceName || (typeof payload.race === 'string' ? payload.race : ''))
  const mode = normalizeAgentWorkflowText(racePayload.mode || payload.raceMode).toLowerCase()
  return {
    identifier,
    random: racePayload.random === true || mode === 'random' || !identifier
  }
}

function resolveAgentRequestedTalents(payload = {}) {
  const rawTalents = payload.talents
  const talentsPayload = rawTalents && typeof rawTalents === 'object' && !Array.isArray(rawTalents) ? rawTalents : {}
  const singleItem = normalizeAgentWorkflowText(talentsPayload.id || talentsPayload.name || '')
  const items = Array.isArray(rawTalents)
    ? rawTalents.map(item => normalizeAgentWorkflowText(item)).filter(Boolean)
    : Array.isArray(talentsPayload.items)
      ? talentsPayload.items.map(item => normalizeAgentWorkflowText(item)).filter(Boolean)
      : Array.isArray(talentsPayload.names)
        ? talentsPayload.names.map(item => normalizeAgentWorkflowText(item)).filter(Boolean)
        : (singleItem ? [singleItem] : [])
  const mode = normalizeAgentWorkflowText(talentsPayload.mode || payload.talentMode).toLowerCase()

  return {
    items,
    mode,
    random: talentsPayload.random === true || mode === 'random',
    autoSelect: talentsPayload.autoSelect === true
  }
}

function resolveAgentRequestedBirthplace(payload = {}) {
  const birthplacePayload = payload.birthplace && typeof payload.birthplace === 'object' && !Array.isArray(payload.birthplace)
    ? payload.birthplace
    : {}
  const name = normalizeAgentWorkflowText(
    birthplacePayload.name ||
    birthplacePayload.poiName ||
    payload.birthplaceName ||
    payload.poiName ||
    (typeof payload.birthplace === 'string' ? payload.birthplace : '')
  )
  const mode = normalizeAgentWorkflowText(birthplacePayload.mode || payload.birthplaceMode).toLowerCase()

  return {
    name,
    point: birthplacePayload.point || null,
    regionInfo: birthplacePayload.regionInfo || null,
    randomTown: birthplacePayload.random === true || mode === 'random' || mode === 'random_town' || !name
  }
}

function resolveAgentRequestedSaveName(payload = {}, characterInput = null) {
  const preferred = normalizeAgentWorkflowText(payload.saveName || payload.save?.name || payload.fileName)
  if (preferred) return preferred
  return `${characterInput?.name || '新的冒险'}的冒险`
}

function normalizeAgentActionCategoryRequest(value = '') {
  const raw = normalizeAgentWorkflowText(value)
  const lower = raw.toLowerCase()
  const matched = AGENT_ACTION_CATEGORY_DEFINITIONS.find((item) => (
    item.key === lower ||
    item.label === raw ||
    item.label.toLowerCase() === lower ||
    item.label.includes(raw) ||
    item.description.includes(raw)
  ))
  return matched?.key || ''
}

function getSettingsPanelAgentState() {
  if (typeof window !== 'undefined' && typeof window.__yishijieSettingsPanelGetAgentState === 'function') {
    try { return window.__yishijieSettingsPanelGetAgentState() } catch (e) { return null }
  }
  return null
}

function getWorldBookAgentState() {
  if (typeof window !== 'undefined' && typeof window.__yishijieWorldBookGetAgentState === 'function') {
    try { return window.__yishijieWorldBookGetAgentState() } catch (e) { return null }
  }
  return null
}

function getGameMainAgentState() {
  if (typeof window !== 'undefined' && typeof window.__yishijieGameMainGetAgentState === 'function') {
    try { return window.__yishijieGameMainGetAgentState() } catch (e) { return null }
  }
  return null
}

function getVariableSettingsAgentState() {
  try {
    return typeof variableSettingsRef.value?.getAgentState === 'function'
      ? variableSettingsRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getStartScreenAgentState() {
  try {
    return typeof startScreenRef.value?.getAgentState === 'function'
      ? startScreenRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getSaveSelectionAgentState() {
  try {
    return typeof saveSelectionRef.value?.getAgentState === 'function'
      ? saveSelectionRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getDlcLibraryAgentState() {
  try {
    return typeof dlcLibraryRef.value?.getAgentState === 'function'
      ? dlcLibraryRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getDlcEditorAgentState() {
  try {
    return typeof dlcEditorRef.value?.getAgentState === 'function'
      ? dlcEditorRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getCosmeticsShopAgentState() {
  try {
    return typeof cosmeticsShopRef.value?.getAgentState === 'function'
      ? cosmeticsShopRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getEraPackManagerAgentState() {
  try {
    return typeof eraPackManagerRef.value?.getAgentState === 'function'
      ? eraPackManagerRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getMapPackManagerAgentState() {
  try {
    return typeof mapPackManagerRef.value?.getAgentState === 'function'
      ? mapPackManagerRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function getRacePackManagerAgentState() {
  try {
    return typeof racePackManagerRef.value?.getAgentState === 'function'
      ? racePackManagerRef.value.getAgentState()
      : null
  } catch (e) {
    return null
  }
}

function normalizeAgentGroupItems(items = []) {
  return (Array.isArray(items) ? items : []).map((item) => {
    if (typeof item === 'string') {
      return { name: item }
    }
    return {
      id: item?.id || '',
      name: item?.name || item?.label || item?.title || '',
      label: item?.label || '',
      description: item?.description || ''
    }
  })
}

function getAgentReadableScreenTitle() {
  if (showSettings.value) {
    const settingsState = getSettingsPanelAgentState()
    if (settingsState?.activeSubPanelLabel && settingsState.activeSubPanel !== 'settings_home') {
      return settingsState.activeSubPanelLabel
    }
    return '系统设置弹窗'
  }
  if (showVariableSettings.value) {
    const variableState = getVariableSettingsAgentState()
    return variableState?.activePanelLabel || '变量系统'
  }
  if (showEraPackManager.value) return getEraPackManagerAgentState()?.activePanelLabel || '时代表管理'
  if (showMapPackManager.value) return getMapPackManagerAgentState()?.activePanelLabel || '地图包管理'
  if (showRacePackManager.value) return getRacePackManagerAgentState()?.activePanelLabel || '种族包管理'

  const gameMainState = getGameMainAgentState()
  if (currentView.value === 'game-main' || currentView.value === 'multiplayer-game') {
    if (gameMainState?.showPromptViewer) return '提示词查看器'
    if (gameMainState?.showWorldMap) return gameMainState?.worldMapState?.activePanelLabel || '世界地图'
    if (gameMainState?.showMemoryViewer) return gameMainState?.memoryState?.activePanelLabel || '记忆系统'
  }

  const cosmeticsState = getCosmeticsShopAgentState()
  if (showCosmeticsShop.value && cosmeticsState?.activePanelLabel) {
    return cosmeticsState.activePanelLabel
  }

  const startState = getStartScreenAgentState()
  if ((currentView.value === 'start' || currentView.value === 'intro') && startState?.activePanelLabel) {
    return startState.activePanelLabel
  }

  const saveState = getSaveSelectionAgentState()
  if (currentView.value === 'save-selection' && saveState?.activePanelLabel) {
    return saveState.activePanelLabel
  }

  const dlcLibraryState = getDlcLibraryAgentState()
  if (currentView.value === 'dlc-library' && dlcLibraryState?.activePanelLabel) {
    return dlcLibraryState.activePanelLabel
  }

  const dlcEditorState = getDlcEditorAgentState()
  if (currentView.value === 'dlc-editor' && dlcEditorState?.activePanelLabel) {
    return dlcEditorState.activePanelLabel
  }

  const titleMap = {
    intro: '开场动画',
    start: '开始界面',
    'dlc-library': 'DLC 藏书阁',
    'dlc-editor': 'DLC 编辑工坊',
    'save-selection': '存档选择',
    'difficulty-select': '难度选择',
    'character-registration': '角色登记',
    'era-selection': '时代选择',
    'race-selection': '种族选择',
    'talent-selection': '天赋选择',
    'birthplace-selection': '出生地选择',
    'experience-mode-selection': '经历模式选择',
    'birth-initialization': '出生初始化',
    'generated-experience-editor': '生成经历编辑',
    'game-main': '主游戏界面',
    'multiplayer-game': '联机游戏界面'
  }

  return titleMap[currentView.value] || currentView.value
}

function summarizeAgentItemNames(items = [], limit = 10) {
  const names = (Array.isArray(items) ? items : [])
    .map((item) => {
      if (typeof item === 'string') return normalizeAgentWorkflowText(item)
      return normalizeAgentWorkflowText(item?.label || item?.name || item?.title || item?.id)
    })
    .filter(Boolean)

  if (names.length === 0) return ''
  const summary = names.slice(0, limit).join('、')
  return names.length > limit ? `${summary} 等${names.length}项` : summary
}

function trimAgentVisibleText(text, limit = 240) {
  const normalized = String(text ?? '').replace(/\s+/g, ' ').trim()
  if (!normalized) return ''
  return normalized.length > limit ? `${normalized.slice(0, limit)}…` : normalized
}

function extractAgentReadableGroups(state = null) {
  if (!state || typeof state !== 'object') return []

  const groups = []

  if (Array.isArray(state.options) && state.options.length) {
    groups.push({ label: '当前可选方案', items: state.options })
  }
  if (Array.isArray(state.eras) && state.eras.length) {
    groups.push({ label: '当前可见时代', items: state.eras })
  }
  if (Array.isArray(state.races) && state.races.length) {
    groups.push({ label: '当前可见种族', items: state.races.filter((item) => item?.selectable !== false) })
  }
  if (Array.isArray(state.talentPool) && state.talentPool.length) {
    groups.push({ label: '当前天赋池', items: state.talentPool })
  }
  if (Array.isArray(state.selectedTalents) && state.selectedTalents.length) {
    groups.push({ label: '已选天赋', items: state.selectedTalents })
  }
  if (Array.isArray(state.birthplaces) && state.birthplaces.length) {
    groups.push({ label: '当前可见出生地', items: state.birthplaces })
  }

  return groups.filter((group) => Array.isArray(group.items) && group.items.length > 0)
}

function getAgentCurrentScreenContent() {
  const view = currentView.value
  const screenTitle = getAgentReadableScreenTitle()

  if (showCosmeticsShop.value) {
    const cosmeticsState = getCosmeticsShopAgentState()
    const groups = (Array.isArray(cosmeticsState?.groups) ? cosmeticsState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [`- 当前界面：${screenTitle}（装扮商店）`]
    groups.slice(0, 3).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '装扮列表'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: cosmeticsState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  if (view === 'start' || view === 'intro') {
    const startState = getStartScreenAgentState()
    const groups = (Array.isArray(startState?.groups) ? startState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [
      `- 当前界面：${screenTitle}（${view}）`,
      `- 登录状态：${startState?.loginStatusLabel || '未知'}`,
      Number.isFinite(Number(startState?.onlineCount)) ? `- 在线人数：${Number(startState.onlineCount)}` : ''
    ].filter(Boolean)

    groups.slice(0, 5).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '当前入口'}：${text}`)
    })

    const root = typeof document !== 'undefined' ? (document.getElementById('app') || document.body) : null
    const visibleText = trimAgentVisibleText(root?.innerText || '')

    if (visibleText) {
      summaryLines.push(`- 屏幕文字摘录：${visibleText}`)
    }

    return {
      view,
      title: screenTitle,
      controllerState: startState,
      groups,
      visibleText,
      summaryText: summaryLines.join('\n')
    }
  }

  if (view === 'save-selection') {
    const saveState = getSaveSelectionAgentState()
    const groups = (Array.isArray(saveState?.groups) ? saveState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [
      `- 当前界面：${screenTitle}（${view}）`,
      saveState?.selectedSaveName ? `- 当前选中存档：${saveState.selectedSaveName}` : '',
      saveState?.isSyncing ? '- 当前状态：正在同步云存档' : ''
    ].filter(Boolean)
    const root = typeof document !== 'undefined' ? (document.getElementById('app') || document.body) : null
    const visibleText = trimAgentVisibleText(root?.innerText || '')

    groups.slice(0, 3).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '存档列表'}：${text}`)
    })

    if (visibleText) {
      summaryLines.push(`- 屏幕文字摘录：${visibleText}`)
    }

    return {
      view,
      title: screenTitle,
      controllerState: saveState,
      groups,
      visibleText,
      summaryText: summaryLines.join('\n')
    }
  }

  if (view === 'dlc-library') {
    const dlcLibraryState = getDlcLibraryAgentState()
    const groups = (Array.isArray(dlcLibraryState?.groups) ? dlcLibraryState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [
      `- 当前界面：${screenTitle}（DLC 藏书阁）`,
      dlcLibraryState?.currentActiveDlcName ? `- 当前已应用 DLC：${dlcLibraryState.currentActiveDlcName}` : '- 当前状态：未应用任何 DLC'
    ].filter(Boolean)
    groups.slice(0, 3).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '当前书架'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: dlcLibraryState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  if (view === 'dlc-editor') {
    const dlcEditorState = getDlcEditorAgentState()
    const groups = (Array.isArray(dlcEditorState?.groups) ? dlcEditorState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [
      `- 当前界面：${screenTitle}（DLC 编辑工坊）`,
      dlcEditorState?.dlcName ? `- 当前编辑 DLC：${dlcEditorState.dlcName}` : '',
      dlcEditorState?.currentSectionLabel ? `- 当前分段：${dlcEditorState.currentSectionLabel}` : '',
      dlcEditorState?.resourceSummary ? `- 资源概览：${dlcEditorState.resourceSummary}` : '',
      dlcEditorState?.isReadonly ? '- 当前模式：只读' : '- 当前模式：可编辑',
      dlcEditorState?.isDirty ? '- 当前状态：存在未保存修改' : ''
    ].filter(Boolean)
    groups.slice(0, 2).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '编辑分段'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: dlcEditorState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  if (showVariableSettings.value) {
    const variableState = getVariableSettingsAgentState()
    const groups = (Array.isArray(variableState?.groups) ? variableState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [`- 当前界面：${screenTitle}（变量系统）`]
    groups.slice(0, 4).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '变量系统'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: variableState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  if (showEraPackManager.value) {
    const eraState = getEraPackManagerAgentState()
    const groups = (Array.isArray(eraState?.groups) ? eraState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [`- 当前界面：${screenTitle}（时代表管理）`]
    groups.slice(0, 3).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '时代表'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: eraState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  if (showMapPackManager.value) {
    const mapState = getMapPackManagerAgentState()
    const groups = (Array.isArray(mapState?.groups) ? mapState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [`- 当前界面：${screenTitle}（地图包管理）`]
    groups.slice(0, 3).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '地图包'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: mapState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  if (showRacePackManager.value) {
    const raceState = getRacePackManagerAgentState()
    const groups = (Array.isArray(raceState?.groups) ? raceState.groups : []).map((group) => ({
      label: group?.label || '',
      items: normalizeAgentGroupItems(group?.items || [])
    }))
    const summaryLines = [`- 当前界面：${screenTitle}（种族包管理）`]
    groups.slice(0, 3).forEach((group) => {
      const text = summarizeAgentItemNames(group.items || [])
      if (text) summaryLines.push(`- ${group.label || '种族包'}：${text}`)
    })
    return {
      view,
      title: screenTitle,
      controllerState: raceState,
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  // 设置面板打开时，优先返回设置子面板的结构化数据
  if (showSettings.value) {
    const settingsState = getSettingsPanelAgentState()
    const worldBookState = getWorldBookAgentState()
    const summaryLines = [`- 当前界面：${screenTitle}（设置面板）`]
    const groups = []

    if (settingsState) {
      summaryLines.push(`- 当前设置子面板：${settingsState.activeSubPanelLabel}`)
      if (Array.isArray(settingsState.availableSubPanels)) {
        summaryLines.push(`- 可用设置页：${settingsState.availableSubPanels.join('、')}`)
      }
      if (settingsState.childState?.activePanelLabel && settingsState.childState.activePanelLabel !== settingsState.activeSubPanelLabel) {
        summaryLines.push(`- 当前子页细分：${settingsState.childState.activePanelLabel}`)
      }
      if (Array.isArray(settingsState.childState?.groups)) {
        settingsState.childState.groups.slice(0, 3).forEach((group) => {
          const text = summarizeAgentItemNames(group?.items || [])
          if (text) {
            summaryLines.push(`- ${group.label || '当前子页'}：${text}`)
          }
        })
      }
    }

    // 世界书子面板打开时的结构化数据
    if (settingsState?.activeSubPanel === 'worldbook_settings' && worldBookState) {
      summaryLines.push(`- 世界书视图：${worldBookState.modeLabel}`)
      if (worldBookState.mode === 'list') {
        summaryLines.push(`- 世界书包数量：${worldBookState.packCount}`)
        if (Array.isArray(worldBookState.packs)) {
          worldBookState.packs.forEach((pack) => {
            summaryLines.push(`  - 「${pack.name}」${pack.isActive ? '(已激活)' : '(未激活)'}：${pack.entryCount} 个条目`)
          })
          groups.push({
            label: '世界书包列表',
            items: worldBookState.packs.map((pack) => ({
              id: pack.id,
              name: pack.name,
              description: `${pack.entryCount} 条目${pack.isActive ? '，已激活' : ''}`
            }))
          })
        }
      } else if (worldBookState.mode === 'detail') {
        summaryLines.push(`- 当前编辑包：${worldBookState.currentPackName}（${worldBookState.entryCount} 个条目）`)
        if (Array.isArray(worldBookState.entries)) {
          worldBookState.entries.slice(0, 20).forEach((entry) => {
            const tags = []
            if (entry.constant) tags.push('常驻')
            if (entry.selective) tags.push('选择性')
            if (!entry.enabled) tags.push('已禁用')
            if (entry.excludeRecursion) tags.push('不可递归')
            const posLabel = entry.position === 0 ? 'Before Char' : entry.position === 1 ? 'After Char' : `@Depth ${entry.depth}`
            summaryLines.push(`  - [${entry.index}] 「${entry.comment}」关键词:${entry.keys || '(无/常驻)'} 位置:${posLabel} 概率:${entry.probability}% ${tags.length ? tags.join('/') : ''}`)
          })
          if (worldBookState.entries.length > 20) {
            summaryLines.push(`  - … 还有 ${worldBookState.entries.length - 20} 个条目`)
          }
          groups.push({
            label: `世界书「${worldBookState.currentPackName}」条目列表`,
            items: worldBookState.entries.map((entry) => ({
              id: entry.uid,
              name: entry.comment,
              description: `关键词:${entry.keys || '(常驻)'} 位置:${entry.position === 0 ? 'Before Char' : entry.position === 1 ? 'After Char' : '@Depth ' + entry.depth} 概率:${entry.probability}%`
            }))
          })
        }
      }
    }

    return {
      view,
      title: screenTitle,
      controllerState: { settingsState, worldBookState },
      groups,
      visibleText: '',
      summaryText: summaryLines.join('\n')
    }
  }

  const controller = getAgentCreationController(view)
  const state = controller && typeof controller.getAgentState === 'function'
    ? controller.getAgentState()
    : null
  const gameMainState = (view === 'game-main' || view === 'multiplayer-game')
    ? getGameMainAgentState()
    : null

  const groups = extractAgentReadableGroups(state)
  if (Array.isArray(gameMainState?.groups) && gameMainState.groups.length > 0) {
    groups.push(...gameMainState.groups)
  }
  if (Array.isArray(gameMainState?.promptTypes) && gameMainState.promptTypes.length > 0) {
    groups.push({
      label: gameMainState.showPromptViewer ? '当前提示词记录' : '最近提示词记录',
      items: gameMainState.promptTypes.map((name) => ({ name }))
    })
  }

  const root = typeof document !== 'undefined' ? (document.getElementById('app') || document.body) : null
  const preferredVisibleSource =
    (typeof gameMainState?.visibleText === 'string' && gameMainState.visibleText.trim())
      ? gameMainState.visibleText
      : (root?.innerText || '')
  const visibleText = trimAgentVisibleText(
    preferredVisibleSource,
    (typeof gameMainState?.visibleText === 'string' && gameMainState.visibleText.trim()) ? 420 : 240
  )

  const summaryLines = [`- 当前界面：${screenTitle}（${view}）`]
  if (state?.selectedDifficulty) summaryLines.push(`- 当前难度：${state.selectedDifficulty}`)
  if (state?.selectedEra) summaryLines.push(`- 当前时代：${state.selectedEra}`)
  if (state?.selectedRace) summaryLines.push(`- 当前种族：${state.selectedRace}`)
  if (state?.selectedMode) summaryLines.push(`- 当前经历模式：${state.selectedMode}`)
  if (state?.selectedLocation) summaryLines.push(`- 当前出生地：${state.selectedLocation}`)
  if (gameMainState?.activePanelLabel) summaryLines.push(`- 当前游戏面板：${gameMainState.activePanelLabel}`)
  if (gameMainState?.showPromptViewer) summaryLines.push('- 游戏内覆盖层：提示词查看器')
  if (gameMainState?.showWorldMap) summaryLines.push(`- 游戏内覆盖层：${gameMainState?.worldMapState?.activePanelLabel || '世界地图'}`)
  if (gameMainState?.showMemoryViewer) summaryLines.push(`- 游戏内覆盖层：${gameMainState?.memoryState?.activePanelLabel || '记忆系统'}`)
  if ((gameMainState?.promptCount || 0) > 0) summaryLines.push(`- 已缓存提示词记录：${gameMainState.promptCount} 项`)

  groups.slice(0, 4).forEach((group) => {
    const text = summarizeAgentItemNames(group.items)
    if (text) {
      summaryLines.push(`- ${group.label}：${text}`)
    }
  })

  if (visibleText) {
    summaryLines.push(`- 屏幕文字摘录：${visibleText}`)
  }

  return {
    view,
    title: screenTitle,
    controllerState: gameMainState ? { ...(state || {}), gameMainState } : state,
    groups: groups.map((group) => ({
      label: group.label,
      items: (Array.isArray(group.items) ? group.items : []).map((item) => {
        if (typeof item === 'string') {
          return { name: item }
        }
        return {
          id: item?.id || '',
          name: item?.name || item?.label || item?.title || '',
          label: item?.label || '',
          description: item?.description || ''
        }
      })
    })),
    visibleText,
    summaryText: summaryLines.join('\n')
  }
}

function getAgentActionCategoryCatalog(requestedCategory = '') {
  const normalizedCategory = normalizeAgentActionCategoryRequest(requestedCategory)
  const categories = AGENT_ACTION_CATEGORY_DEFINITIONS
    .filter((category) => !normalizedCategory || category.key === normalizedCategory)
    .map((category) => ({
      key: category.key,
      label: category.label,
      description: category.description,
      actions: getAgentActionCatalog(category.key).map((item) => ({
        type: item.type,
        mode: item.mode,
        label: item.label
      }))
    }))

  const summaryText = categories
    .map((category) => {
      const lines = category.actions.map((item) => `- ${item.type} | ${item.mode} | ${item.label}`).join('\n')
      return `【${category.label}】\n- 说明：${category.description}\n${lines}`
    })
    .join('\n\n')

  return {
    requestedCategory: normalizedCategory || null,
    categories,
    summaryText
  }
}

function getAgentNavigationCatalog(requestedCategory = '') {
  const raw = normalizeAgentWorkflowText(requestedCategory).toLowerCase()
  const targets = AGENT_NAVIGATION_TARGETS
    .filter((item) => {
      if (!raw) return true
      return (
        item.categoryKey === raw ||
        item.categoryLabel.toLowerCase() === raw ||
        item.categoryLabel.includes(requestedCategory) ||
        item.id.includes(raw)
      )
    })
    .map((item) => ({
      id: item.id,
      label: item.label,
      description: item.description,
      categoryKey: item.categoryKey,
      categoryLabel: item.categoryLabel,
      layer: item.layer,
      aliases: item.aliases || [],
      avoidTargets: item.avoidTargets || []
    }))

  return {
    requestedCategory: raw || null,
    targets,
    summaryText: getAgentNavigationCatalogText(raw ? { categoryKey: raw } : {})
  }
}

async function resolveAgentBridgeByRef(getRef, methodName = '', retries = 18, interval = 80) {
  const method = String(methodName ?? '').trim()
  if (!method) return null

  for (let attempt = 0; attempt < retries; attempt += 1) {
    await nextTick()
    const instance = typeof getRef === 'function' ? getRef() : null
    if (instance && typeof instance[method] === 'function') {
      return instance
    }
    await delay(interval)
  }

  const fallback = typeof getRef === 'function' ? getRef() : null
  return fallback && typeof fallback[method] === 'function' ? fallback : null
}

async function resolveStartScreenAgentBridge(methodName = '') {
  return resolveAgentBridgeByRef(() => startScreenRef.value, methodName)
}

async function resolveSaveSelectionAgentBridge(methodName = '') {
  return resolveAgentBridgeByRef(() => saveSelectionRef.value, methodName)
}

async function resolveDlcLibraryAgentBridge(methodName = '') {
  return resolveAgentBridgeByRef(() => dlcLibraryRef.value, methodName)
}

async function resolveDlcEditorAgentBridge(methodName = '') {
  return resolveAgentBridgeByRef(() => dlcEditorRef.value, methodName)
}

async function resolveCosmeticsShopAgentBridge(methodName = '') {
  return resolveAgentBridgeByRef(() => cosmeticsShopRef.value, methodName)
}

async function resolveGameMainAgentBridge(methodName = '') {
  return resolveAgentBridgeByRef(() => gameMainRef.value, methodName)
}

async function ensureDlcLibraryAgentBridge(methodName = 'getAgentState') {
  currentView.value = 'dlc-library'
  if (!(await waitForAgentView('dlc-library'))) {
    throw new Error('未能进入 DLC 藏书阁。')
  }
  const instance = await resolveDlcLibraryAgentBridge(methodName)
  if (!instance) {
    throw new Error('DLC 藏书阁尚未准备完成。')
  }
  return instance
}

async function ensureDlcEditorAgentBridge(methodName = 'getAgentState', payload = {}) {
  const hasExplicitTarget = Boolean(
    payload?.dlcId ||
    payload?.id ||
    payload?.dlcName ||
    payload?.name ||
    payload?.title
  )

  if (currentView.value !== 'dlc-editor' || hasExplicitTarget) {
    const library = await ensureDlcLibraryAgentBridge('openEditorForAgent')
    const result = library.openEditorForAgent?.(payload)
    if (!result?.success) {
      throw new Error(result?.message || '未能打开目标 DLC 编辑工坊。')
    }
  }

  if (!(await waitForAgentView('dlc-editor'))) {
    throw new Error('未能进入 DLC 编辑工坊。')
  }

  const instance = await resolveDlcEditorAgentBridge(methodName)
  if (!instance) {
    throw new Error('DLC 编辑工坊尚未准备完成。')
  }
  return instance
}

function buildDlcPackSummaryForAgent(pack = {}, activeId = '') {
  const targetId = String(pack?.id || '').trim()
  return {
    id: targetId,
    name: String(pack?.name || '').trim(),
    title: String(pack?.title || pack?.name || '').trim(),
    version: String(pack?.version || '').trim(),
    description: String(pack?.description || '').trim(),
    isBuiltin: pack?.isBuiltin === true,
    editable: pack?.editable !== false,
    active: targetId !== '' && targetId === String(activeId || '').trim()
  }
}

async function buildDlcPackCatalogForAgent() {
  const packs = await store.getDlcPacks()
  const activeId = await store.getActiveDlcId()
  const normalizedPacks = (Array.isArray(packs) ? packs : []).map(pack => buildDlcPackSummaryForAgent(pack, activeId))
  const activePack = normalizedPacks.find(pack => pack.active) || null
  return {
    activeDlcId: activeId || null,
    activeDlcName: activePack?.name || '',
    packCount: normalizedPacks.length,
    packs: normalizedPacks,
    summaryText: normalizedPacks.length
      ? `共 ${normalizedPacks.length} 个 DLC；当前已应用：${activePack?.name || '无'}`
      : '当前没有可用 DLC。'
  }
}

function isStoryEditorAlreadyVisible() {
  const screenContent = getAgentCurrentScreenContent()
  const summary = normalizeAgentWorkflowText(screenContent?.summaryText).toLowerCase()
  const visibleText = normalizeAgentWorkflowText(screenContent?.visibleText).toLowerCase()
  return (
    summary.includes('正文编辑') ||
    visibleText.includes('正文编辑') ||
    summary.includes('修改消息') ||
    visibleText.includes('修改消息')
  )
}

function isGameMainAgentContextAvailable() {
  return (
    currentView.value === 'game-main' ||
    Boolean(gameMainRef.value) ||
    showVariableSettings.value === true ||
    isStoryEditorAlreadyVisible()
  )
}

async function executeOpenNavigationTarget(payload = {}) {
  const targetId = normalizeAgentPayloadText(payload?.targetId || payload?.target)
  const target = getAgentNavigationTarget(targetId)

  if (!target) {
    throw new Error('未找到对应的导航目标。')
  }

  if (targetId === 'save.selection') {
    currentView.value = 'save-selection'
    if (!(await waitForAgentView('save-selection'))) {
      throw new Error('未能进入存档选择页。')
    }
    const instance = await resolveSaveSelectionAgentBridge('getAgentState')
    if (!instance) {
      throw new Error('存档选择页尚未准备完成。')
    }
    if (payload?.saveId || payload?.saveName || payload?.name || payload?.targetSaveName) {
      const result = instance.selectSaveForAgent?.({
        saveId: payload?.saveId,
        saveName: payload?.saveName || payload?.name || payload?.targetSaveName
      })
      if (!result?.success) {
        throw new Error(result?.message || '未找到对应存档。')
      }
      if (payload?.autoLoad === true) {
        const loadResult = instance.loadSelectedSaveForAgent?.()
        if (!loadResult?.success) {
          throw new Error(loadResult?.message || '读取存档失败。')
        }
        return `已打开存档选择页，并读取存档「${result?.save?.name || result?.state?.selectedSaveName || '未命名存档'}」。`
      }
      return `已打开存档选择页，并选中存档「${result?.save?.name || result?.state?.selectedSaveName || '未命名存档'}」。`
    }
    return '已打开存档选择页。'
  }

  if (targetId === 'start.dlc.library') {
    await ensureDlcLibraryAgentBridge('getAgentState')
    return '已打开 DLC 藏书阁。'
  }

  if (targetId === 'start.dlc.editor') {
    const library = await ensureDlcLibraryAgentBridge('openEditorForAgent')
    const result = library.openEditorForAgent?.(payload)
    if (!result?.success) {
      throw new Error(result?.message || '打开 DLC 编辑工坊失败。')
    }
    if (!(await waitForAgentView('dlc-editor'))) {
      throw new Error('未能进入 DLC 编辑工坊。')
    }
    const editor = await resolveDlcEditorAgentBridge('getAgentState')
    if (!editor) {
      throw new Error('DLC 编辑工坊尚未准备完成。')
    }
    return result.message || '已打开 DLC 编辑工坊。'
  }

  if (targetId === 'game.prompt_viewer') {
    const instance = await resolveGameMainAgentBridge('openPromptViewerForAgent')
    if (!instance) {
      throw new Error('提示词查看器尚未准备完成。')
    }
    return instance.openPromptViewerForAgent(payload)
  }

  if (targetId === 'game.world_map') {
    const instance = await resolveGameMainAgentBridge('openWorldMapForAgent')
    if (!instance) {
      throw new Error('世界地图尚未准备完成。')
    }
    return instance.openWorldMapForAgent(payload)
  }

  if (targetId === 'game.memory') {
    const instance = await resolveGameMainAgentBridge('openMemorySettingsForAgent')
    if (!instance) {
      throw new Error('记忆系统尚未准备完成。')
    }
    return instance.openMemorySettingsForAgent(payload)
  }

  if (targetId === 'game.variable') {
    showVariableSettings.value = true
    await nextTick()
    const variablePanel = variableSettingsRef.value
    if (!variablePanel?.switchTabForAgent) {
      throw new Error('变量系统面板尚未准备完成。')
    }
    return variablePanel.switchTabForAgent(payload?.tab || 'variables')
  }

  if (targetId === 'game.adventure_book') {
    const instance = await resolveGameMainAgentBridge('openAdventureBookForAgent')
    if (!instance) {
      throw new Error('冒险纪行尚未准备完成。')
    }
    return instance.openAdventureBookForAgent(payload)
  }

  if (targetId.startsWith('game.player_sheet.')) {
    const instance = await resolveGameMainAgentBridge('openPlayerSheetForAgent')
    if (!instance) {
      throw new Error('玩家面板尚未准备完成。')
    }

    const tabMap = {
      'game.player_sheet.attributes': 'attributes',
      'game.player_sheet.inventory': 'inventory',
      'game.player_sheet.talents': 'talents',
      'game.player_sheet.equipment': 'equipment',
      'game.player_sheet.settings': 'settings'
    }

    return instance.openPlayerSheetForAgent({
      ...payload,
      tab: tabMap[targetId] || payload?.tab || 'attributes'
    })
  }

  if (targetId.startsWith('game.character_detail.')) {
    const instance = await resolveGameMainAgentBridge('openCharacterDetailForAgent')
    if (!instance) {
      throw new Error('人物详情尚未准备完成。')
    }

    const tabMap = {
      'game.character_detail.attributes': 'attributes',
      'game.character_detail.inventory': 'inventory',
      'game.character_detail.talents': 'talents',
      'game.character_detail.equipment': 'equipment',
      'game.character_detail.secrets': 'secrets',
      'game.character_detail.settings': 'settings'
    }

    return instance.openCharacterDetailForAgent({
      ...payload,
      tab: tabMap[targetId] || payload?.tab || 'attributes'
    })
  }

  if (targetId.startsWith('game.npc_interaction')) {
    const instance = await resolveGameMainAgentBridge('openCharacterDetailForAgent')
    if (!instance) {
      throw new Error('人物互动尚未准备完成。')
    }

    const interactionTabMap = {
      'game.npc_interaction.prompts': 'prompts',
      'game.npc_interaction.logs': 'logs'
    }

    return instance.openCharacterDetailForAgent({
      ...payload,
      targetId,
      openInteraction: true,
      interaction: true,
      interactionTab: interactionTabMap[targetId] || payload?.interactionTab || '',
      openChronicleRange: targetId === 'game.npc_interaction.chronicle_range' || payload?.openChronicleRange === true
    })
  }

  if (targetId === 'game.story_editor') {
    const instance = await resolveGameMainAgentBridge('openStoryEditorForAgent')
    if (!instance) {
      throw new Error('正文编辑器尚未准备完成。')
    }
    return instance.openStoryEditorForAgent(payload)
  }

  if (targetId === 'settings.memory.prompt_vars') {
    const instance = await resolveGameMainAgentBridge('openMemoryPromptVarsForAgent')
    if (!instance) {
      throw new Error('记忆系统面板尚未准备完成。')
    }
    return instance.openMemoryPromptVarsForAgent(payload)
  }

  if (targetId === 'settings.memory.manual_merge') {
    const instance = await resolveGameMainAgentBridge('openMemoryManualMergeForAgent')
    if (!instance) {
      throw new Error('记忆系统面板尚未准备完成。')
    }
    return instance.openMemoryManualMergeForAgent(payload)
  }

  if (targetId === 'settings.world_map.view') {
    const instance = await resolveGameMainAgentBridge('openWorldMapViewForAgent')
    if (!instance) {
      throw new Error('世界地图弹窗尚未准备完成。')
    }
    return instance.openWorldMapViewForAgent(payload)
  }

  if (targetId === 'settings.world_map.evolution') {
    const instance = await resolveGameMainAgentBridge('openWorldMapEvolutionForAgent')
    if (!instance) {
      throw new Error('世界地图弹窗尚未准备完成。')
    }
    return instance.openWorldMapEvolutionForAgent(payload)
  }

  if (targetId.startsWith('settings.variable.')) {
    showVariableSettings.value = true
    await nextTick()
    const variablePanel = variableSettingsRef.value
    if (!variablePanel?.switchTabForAgent) {
      throw new Error('变量系统面板尚未准备完成。')
    }

    const tabMap = {
      'settings.variable.variables': 'variables',
      'settings.variable.prompts': 'prompts',
      'settings.variable.characters': 'characters',
      'settings.variable.character_detail': 'character_detail'
    }
    return variablePanel.switchTabForAgent(tabMap[targetId] || 'variables')
  }

  if (targetId.startsWith('settings.')) {
    showSettings.value = true
    await nextTick()
    const settingsPanel = settingsPanelRef.value
    if (!settingsPanel?.openNavigationTargetForAgent) {
      throw new Error('系统设置面板尚未准备完成。')
    }
    return settingsPanel.openNavigationTargetForAgent(targetId)
  }

  if (targetId.startsWith('manager.era.')) {
    showEraPackManager.value = true
    await nextTick()
    const manager = eraPackManagerRef.value
    if (!manager?.openNavigationTargetForAgent) {
      throw new Error('时代表管理器尚未准备完成。')
    }
    return manager.openNavigationTargetForAgent(targetId)
  }

  if (targetId.startsWith('manager.map.')) {
    showMapPackManager.value = true
    await nextTick()
    const manager = mapPackManagerRef.value
    if (!manager?.openNavigationTargetForAgent) {
      throw new Error('地图包管理器尚未准备完成。')
    }
    return manager.openNavigationTargetForAgent(targetId)
  }

  if (targetId.startsWith('manager.race.')) {
    showRacePackManager.value = true
    await nextTick()
    const manager = racePackManagerRef.value
    if (!manager?.openNavigationTargetForAgent) {
      throw new Error('种族包管理器尚未准备完成。')
    }
    return manager.openNavigationTargetForAgent(targetId)
  }

  if (targetId.startsWith('manager.era.')) {
    showEraPackManager.value = true
    await nextTick()
    const manager = eraPackManagerRef.value
    if (!manager?.openNavigationTargetForAgent) {
      throw new Error('时代表管理器尚未准备完成。')
    }
    return manager.openNavigationTargetForAgent(targetId)
  }

  if (targetId.startsWith('manager.map.')) {
    showMapPackManager.value = true
    await nextTick()
    const manager = mapPackManagerRef.value
    if (!manager?.openNavigationTargetForAgent) {
      throw new Error('地图包管理器尚未准备完成。')
    }
    return manager.openNavigationTargetForAgent(targetId)
  }

  if (targetId.startsWith('manager.race.')) {
    showRacePackManager.value = true
    await nextTick()
    const manager = racePackManagerRef.value
    if (!manager?.openNavigationTargetForAgent) {
      throw new Error('种族包管理器尚未准备完成。')
    }
    return manager.openNavigationTargetForAgent(targetId)
  }

  const createViewMap = {
    'create.difficulty': 'difficulty-select',
    'create.character': 'character-registration',
    'create.era': 'era-selection',
    'create.race': 'race-selection',
    'create.talent': 'talent-selection',
    'create.birthplace': 'birthplace-selection',
    'create.experience_mode': 'experience-mode-selection',
    'create.birth_init': 'birth-initialization',
    'create.generated_experience': 'generated-experience-editor'
  }

  if (Object.prototype.hasOwnProperty.call(createViewMap, targetId)) {
    const targetView = createViewMap[targetId]
    currentView.value = targetView
    if (!(await waitForAgentView(targetView))) {
      throw new Error(`未能进入${target.label}。`)
    }
    const controller = await waitForAgentCreationController(targetView)
    if (!controller) {
      throw new Error(`${target.label}尚未准备完成。`)
    }
    return `已打开${target.label}。`
  }

  const createNestedTargetMap = {
    'create.era.pack_manager': {
      view: 'era-selection',
      method: 'openPackManagerForAgent',
      fallbackMessage: '已打开时代选择页的时代表管理弹窗。'
    },
    'create.race.pack_manager': {
      view: 'race-selection',
      method: 'openPackManagerForAgent',
      fallbackMessage: '已打开种族选择页的种族包管理弹窗。'
    },
    'create.race.pack_editor': {
      view: 'race-selection',
      method: 'openPackEditorForAgent',
      fallbackMessage: '已打开种族选择页的种族包编辑器。'
    },
    'create.talent.pack_manager': {
      view: 'talent-selection',
      method: 'openPackManagerForAgent',
      fallbackMessage: '已打开天赋选择页的天赋包管理弹窗。'
    },
    'create.talent.pack_editor': {
      view: 'talent-selection',
      method: 'openPackEditorForAgent',
      fallbackMessage: '已打开天赋选择页的天赋包编辑器。'
    },
    'create.birthplace.map_manager': {
      view: 'birthplace-selection',
      method: 'openMapPackManagerForAgent',
      fallbackMessage: '已打开出生地选择页的地图包管理弹窗。'
    }
  }

  if (Object.prototype.hasOwnProperty.call(createNestedTargetMap, targetId)) {
    const entry = createNestedTargetMap[targetId]
    currentView.value = entry.view
    if (!(await waitForAgentView(entry.view))) {
      throw new Error(`未能进入${target.label}所在页面。`)
    }
    const controller = await waitForAgentCreationController(entry.view)
    if (!controller || typeof controller[entry.method] !== 'function') {
      throw new Error(`当前页面尚未准备完成，暂时无法打开${target.label}。`)
    }
    return (await controller[entry.method](payload)) || entry.fallbackMessage
  }

  if (targetId.startsWith('start.cosmetics.')) {
    if (!currentUser.value) {
      throw new Error('当前未登录，无法打开装扮商店。')
    }
    showCosmeticsShop.value = true
    const shop = await resolveCosmeticsShopAgentBridge('switchTabForAgent')
    if (!shop) {
      throw new Error('装扮商店尚未准备完成。')
    }
    const tabMap = {
      'start.cosmetics.avatar_frame': 'avatar_frame',
      'start.cosmetics.avatar': 'avatar',
      'start.cosmetics.chat_bubble': 'chat_bubble',
      'start.cosmetics.my_cosmetics': 'my_cosmetics'
    }
    return shop.switchTabForAgent(tabMap[targetId] || 'avatar_frame')
  }

  if (targetId.startsWith('start.')) {
    currentView.value = 'start'
    if (!(await waitForAgentView('start'))) {
      throw new Error('未能进入开始界面。')
    }
    const instance = await resolveStartScreenAgentBridge('getAgentState')
    if (!instance) {
      throw new Error('开始界面尚未准备完成。')
    }

    switch (targetId) {
      case 'start.home':
        return '已切到开始界面。'
      case 'start.settings':
        return instance.openSettingsForAgent?.(payload) || '已打开开始页系统设置。'
      case 'start.contact':
        return instance.openContactForAgent?.(payload) || '已打开联系我们。'
      case 'start.announcement.menu':
        return instance.openAnnouncementPanelForAgent?.({ view: 'menu' }) || '已打开公告中心。'
      case 'start.announcement.updates':
        return instance.openAnnouncementPanelForAgent?.({ view: 'announcement' }) || '已打开最新公告。'
      case 'start.announcement.agent_settings':
        return instance.openAnnouncementPanelForAgent?.({ view: 'agent' }) || '已打开 Agent 助手设置。'
      case 'start.login':
        return instance.openLoginPanelForAgent?.({ mode: 'login' }) || '已打开登录弹窗。'
      case 'start.login.register':
        return instance.openLoginPanelForAgent?.({ mode: 'register' }) || '已打开注册页。'
      case 'start.login.forgot_password':
        return instance.openLoginPanelForAgent?.({ mode: 'forgot' }) || '已打开忘记密码页。'
      case 'start.login.privacy':
        return instance.openLoginPanelForAgent?.({ mode: 'register', openPrivacy: true }) || '已打开隐私协议弹窗。'
      case 'start.account.profile':
        return instance.openAccountPanelForAgent?.({ tab: 'profile' }) || '已打开账户档案。'
      case 'start.account.friends.hub':
        return instance.openAccountPanelForAgent?.({ tab: 'friends', friendView: 'hub' }) || '已打开好友中心。'
      case 'start.account.friends.search':
        return instance.openAccountPanelForAgent?.({ tab: 'friends', friendView: 'search' }) || '已打开好友搜索。'
      case 'start.account.friends.incoming':
        return instance.openAccountPanelForAgent?.({ tab: 'friends', friendView: 'incoming' }) || '已打开收到的好友申请。'
      case 'start.account.friends.outgoing':
        return instance.openAccountPanelForAgent?.({ tab: 'friends', friendView: 'outgoing' }) || '已打开发出的好友申请。'
      case 'start.account.friends.list':
        return instance.openAccountPanelForAgent?.({ tab: 'friends', friendView: 'friends' }) || '已打开好友列表。'
      case 'start.account.friends.chat':
        return instance.openAccountPanelForAgent?.({
          tab: 'friends',
          friendView: 'chat',
          chatTarget: payload?.chatTarget || payload?.target || payload?.name,
          userId: payload?.userId,
          username: payload?.username
        }) || '已打开好友聊天。'
      case 'start.workshop.market':
        return instance.openWorkshopForAgent?.({ tab: 'market', targetId }) || '已打开创意工坊。'
      case 'start.workshop.my_items':
        return instance.openWorkshopForAgent?.({ tab: 'my_items', targetId }) || '已打开我的作品。'
      case 'start.workshop.upload':
        return instance.openWorkshopForAgent?.({ tab: 'my_items', ...payload, targetId }) || '已打开上传作品弹窗。'
      case 'start.workshop.preview':
        return instance.openWorkshopForAgent?.({ tab: payload?.tab || 'market', ...payload, targetId }) || '已打开作品预览。'
      default:
        throw new Error(`导航目标「${target.label}」暂未接入通用执行器。`)
    }
  }

  throw new Error(`导航目标「${target.label}」暂未接入通用执行器。`)
}

async function executeAgentCreateNewGameSave(payload = {}) {
  const preferredDifficulty = normalizeAgentWorkflowText(payload.difficulty || payload.difficultyId || payload.level) || 'normal'
  const characterInput = buildDefaultAgentCharacterInput(payload)
  const preferredEra = resolveAgentRequestedEra(payload)
  const raceRequest = resolveAgentRequestedRace(payload)
  const talentRequest = resolveAgentRequestedTalents(payload)
  const birthplaceRequest = resolveAgentRequestedBirthplace(payload)
  const preferredMode = normalizeAgentWorkflowText(payload.experienceMode || payload.mode).toLowerCase() === 'personal'
    ? 'personal'
    : 'generated'
  const preferredSaveName = resolveAgentRequestedSaveName(payload, characterInput)

  resetTempState()
  showSettings.value = false
  showVariableSettings.value = false
  selectedDifficulty.value = ''
  difficultyExpMultiplier.value = 1.0
  characterData.value = {
    name: '',
    gender: '',
    age: 18,
    background: '',
    portraitId: '',
    difficulty: ''
  }
  raceData.value = null
  talentData.value = null
  eraData.value = null
  birthplaceData.value = null
  lifeData.value = null
  const activeDlcPack = await store.getActiveDlcPack()
  await applyDlcPackToCreationResources(activeDlcPack)
  currentView.value = 'difficulty-select'

  if (!(await waitForAgentView('difficulty-select'))) {
    throw new Error('未能进入难度选择页。')
  }

  const difficultyController = await waitForAgentCreationController('difficulty-select')
  if (!difficultyController) {
    throw new Error('难度选择页尚未准备完成。')
  }

  let difficultyResult = difficultyController.selectDifficultyForAgent(preferredDifficulty)
  if (!difficultyResult?.success) {
    difficultyResult = difficultyController.selectDifficultyForAgent('normal')
  }
  if (!difficultyResult?.success) {
    throw new Error(difficultyResult?.message || '难度选择失败。')
  }

  const difficultySubmit = difficultyController.submitForAgent()
  if (!difficultySubmit?.success) {
    throw new Error(difficultySubmit?.message || '难度提交失败。')
  }

  if (!(await waitForAgentView('character-registration'))) {
    throw new Error('未能进入角色登记页。')
  }

  const characterController = await waitForAgentCreationController('character-registration')
  if (!characterController) {
    throw new Error('角色登记页尚未准备完成。')
  }

  characterController.setFormDataForAgent(characterInput)
  const characterSubmit = characterController.submitForAgent()
  if (!characterSubmit?.success) {
    throw new Error(characterSubmit?.message || '角色登记提交失败。')
  }

  if (!(await waitForAgentView('era-selection'))) {
    throw new Error('未能进入时代选择页。')
  }

  const eraController = await waitForAgentCreationController('era-selection')
  if (!eraController) {
    throw new Error('时代选择页尚未准备完成。')
  }

  const eraState = await waitForAgentState(
    () => eraController.getAgentState?.(),
    (state) => Array.isArray(state?.eras) && state.eras.length > 0
  )
  const fallbackEraId = eraState?.eras?.[0]?.id || ''
  const eraResult = eraController.selectEraForAgent(preferredEra || fallbackEraId)
  if (!eraResult?.success) {
    throw new Error(eraResult?.message || '时代选择失败。')
  }

  const eraSubmit = eraController.submitForAgent()
  if (!eraSubmit?.success) {
    throw new Error(eraSubmit?.message || '时代选择提交失败。')
  }

  if (!(await waitForAgentView('race-selection'))) {
    throw new Error('未能进入种族选择页。')
  }

  const raceController = await waitForAgentCreationController('race-selection')
  if (!raceController) {
    throw new Error('种族选择页尚未准备完成。')
  }

  await waitForAgentState(
    () => raceController.getAgentState?.(),
    (state) => Array.isArray(state?.races) && state.races.length > 0
  )

  const raceResult = raceRequest.random
    ? raceController.randomRaceForAgent()
    : raceController.selectRaceForAgent(raceRequest.identifier)

  if (!raceResult?.success) {
    throw new Error(raceResult?.message || '种族选择失败。')
  }

  const raceSubmit = raceController.submitForAgent()
  if (!raceSubmit?.success) {
    throw new Error(raceSubmit?.message || '种族选择提交失败。')
  }

  if (!(await waitForAgentView('talent-selection'))) {
    throw new Error('未能进入天赋选择页。')
  }

  const talentController = await waitForAgentCreationController('talent-selection')
  if (!talentController) {
    throw new Error('天赋选择页尚未准备完成。')
  }

  if (talentRequest.random) {
    await talentController.randomTalentsForAgent()
    if (talentRequest.items.length > 0 || talentRequest.autoSelect) {
      talentController.selectTalentsForAgent(talentRequest.items, { clearExisting: true })
    }
  } else if (talentRequest.items.length > 0) {
    const talentState = talentController.getAgentState?.() || {}
    if ((!Array.isArray(talentState.talentPool) || talentState.talentPool.length === 0) && typeof talentController.randomTalentsForAgent === 'function') {
      await talentController.randomTalentsForAgent()
    }
    talentController.selectTalentsForAgent(talentRequest.items, { clearExisting: true })
  }

  const talentSubmit = talentController.submitForAgent()
  if (!talentSubmit?.success) {
    throw new Error(talentSubmit?.message || '天赋选择提交失败。')
  }

  if (!(await waitForAgentView('birthplace-selection'))) {
    throw new Error('未能进入出生地选择页。')
  }

  const birthplaceController = await waitForAgentCreationController('birthplace-selection')
  if (!birthplaceController) {
    throw new Error('出生地选择页尚未准备完成。')
  }

  let birthplaceResult = null
  if (birthplaceRequest.name && typeof birthplaceController.selectBirthplaceByNameForAgent === 'function') {
    birthplaceResult = birthplaceController.selectBirthplaceByNameForAgent(birthplaceRequest.name)
  } else if (birthplaceRequest.point && typeof birthplaceController.setSelectedBirthplaceForAgent === 'function') {
    birthplaceResult = birthplaceController.setSelectedBirthplaceForAgent({
      point: birthplaceRequest.point,
      regionInfo: birthplaceRequest.regionInfo
    })
  } else if (typeof birthplaceController.selectRandomTownForAgent === 'function') {
    birthplaceResult = birthplaceController.selectRandomTownForAgent()
  }

  if (!birthplaceResult?.success) {
    throw new Error(birthplaceResult?.message || '出生地选择失败。')
  }

  const birthplaceSubmit = birthplaceController.submitForAgent()
  if (!birthplaceSubmit?.success) {
    throw new Error(birthplaceSubmit?.message || '出生地提交失败。')
  }

  if (!(await waitForAgentView('experience-mode-selection'))) {
    throw new Error('未能进入经历模式选择页。')
  }

  const experienceModeController = await waitForAgentCreationController('experience-mode-selection')
  if (!experienceModeController) {
    throw new Error('经历模式页尚未准备完成。')
  }

  const modeResult = experienceModeController.selectModeForAgent(preferredMode)
  if (!modeResult?.success) {
    throw new Error(modeResult?.message || '经历模式选择失败。')
  }

  const modeSubmit = experienceModeController.submitForAgent()
  if (!modeSubmit?.success) {
    throw new Error(modeSubmit?.message || '经历模式提交失败。')
  }

  const targetFinalView = preferredMode === 'generated' ? 'generated-experience-editor' : 'birth-initialization'
  if (!(await waitForAgentView(targetFinalView, 60, 100))) {
    throw new Error('未能进入最终经历页面。')
  }

  if (preferredMode === 'generated') {
    const generatedController = await waitForAgentCreationController('generated-experience-editor')
    if (!generatedController) {
      throw new Error('生成经历页尚未准备完成。')
    }

    const generatedState = generatedController.getAgentState?.() || {}
    if ((payload.regenerateLife === true || !generatedState.storyCount) && typeof generatedController.generateExperienceForAgent === 'function') {
      await generatedController.generateExperienceForAgent(false)
    }

    const confirmResult = generatedController.confirmStartLifeForAgent(preferredSaveName)
    if (!confirmResult?.success) {
      throw new Error(confirmResult?.error || '生成经历页创建存档失败。')
    }

    if (!(await waitForAgentView('game-main', 80, 100))) {
      throw new Error('存档创建已提交，但未能进入主游戏页面。')
    }

    return {
      message: `已完成新存档创建：${confirmResult.saveName || preferredSaveName}`,
      data: {
        saveName: confirmResult.saveName || preferredSaveName,
        difficulty: difficultyResult?.difficulty?.id || preferredDifficulty,
        raceName: raceResult?.race?.name || raceResult?.race?.id || '',
        birthplace: birthplaceResult?.state?.selectedLocation || ''
      }
    }
  }

  const birthInitializationController = await waitForAgentCreationController('birth-initialization')
  if (!birthInitializationController) {
    throw new Error('出生初始化页尚未准备完成。')
  }

  const birthState = birthInitializationController.getAgentState?.() || {}
  if (!birthState.isSummary) {
    throw new Error('个人经历模式当前仍需逐阶段选择，自动创建建议使用 generated 模式。')
  }

  const confirmResult = birthInitializationController.confirmStartLifeForAgent(preferredSaveName)
  if (!confirmResult?.success) {
    throw new Error(confirmResult?.error || '出生初始化页创建存档失败。')
  }

  if (!(await waitForAgentView('game-main', 80, 100))) {
    throw new Error('存档创建已提交，但未能进入主游戏页面。')
  }

  return {
    message: `已完成新存档创建：${confirmResult.saveName || preferredSaveName}`,
    data: {
      saveName: confirmResult.saveName || preferredSaveName,
      difficulty: difficultyResult?.difficulty?.id || preferredDifficulty,
      raceName: raceResult?.race?.name || raceResult?.race?.id || '',
      birthplace: birthplaceResult?.state?.selectedLocation || ''
    }
  }
}

async function handleLoadGame(saveId) {
  const success = await store.loadGame(saveId)
  if (success) {
    // 恢复全局状态
    const save = store.saves.find(s => s.id === saveId)
    
    // 尝试从全局变量中恢复 characterData, lifeData, birthplaceData
    if (store.gameGlobalVars) {
      const charVar = store.gameGlobalVars.find(v => v.name === 'characterData')
      if (charVar) characterData.value = charVar.value
      
      const lifeVar = store.gameGlobalVars.find(v => v.name === 'lifeData')
      if (lifeVar) lifeData.value = lifeVar.value
      
      const bpVar = store.gameGlobalVars.find(v => v.name === 'birthplaceData')
      if (bpVar) birthplaceData.value = bpVar.value
    }

    await applySaveBoundDlcResources(getCreationDlcSnapshotFromVars(store.gameGlobalVars), saveId)
    
    currentView.value = 'game-main'
  }
}

async function handleGoHome() {
  resetTempState()
  await restorePackSelectionAfterDlc()
  currentView.value = 'start'
}

async function handleBackToStart() {
  // 返回开始页面时重置所有临时状态
  resetTempState()
  await restorePackSelectionAfterDlc()
  currentView.value = 'start'
}

function handleDifficultySelected(difficultyData) {
  // 兼容旧格式（字符串）和新格式（对象）
  const diffId = typeof difficultyData === 'string' ? difficultyData : difficultyData.id
  const resolvedDifficulty = getDifficultyOptionById(diffId)
  const expMult = typeof difficultyData === 'object'
    ? difficultyData.expMultiplier
    : (resolvedDifficulty?.expMultiplier ?? difficultyExpMultipliers[diffId] ?? 1.0)
  
  selectedDifficulty.value = diffId
  difficultyExpMultiplier.value = expMult
  
  // 保存到临时状态
  tempState.value.selectedDifficulty = diffId
  tempState.value.difficultyExpMultiplier = expMult
  
  // 设置基础点数（保留 0，避免 honor 被回退为 70）
  costs.value.difficultyBase = resolvedDifficulty?.points ?? difficultyPoints[diffId] ?? 70
  // 重置其他消耗
  costs.value.attributes = 0
  costs.value.race = 0
  costs.value.talent = 0
  costs.value.birthplace = 0
  costs.value.lifeEvents = 0
  
  currentView.value = 'character-registration'
}

function handleBackFromCharacterRegistration(data) {
  // 保存角色表单数据到临时状态
  if (data) {
    // 更新属性点消耗
    if (data.attributes) {
      costs.value.attributes = Object.values(data.attributes).reduce((sum, val) => sum + val, 0)
    }
    
    tempState.value.characterFormData = {
      name: data.name,
      age: data.age,
      gender: data.gender,
      background: data.background,
      portraitId: data.portraitId || '',
      portraitData: data.portraitData || '',
      attributes: data.attributes || null
    }
  }
  currentView.value = 'difficulty-select'
}

function handleBackFromRaceSelection(data) {
  // 保存种族选择数据到临时状态
  if (data) {
    // 更新种族消耗
    if (data.pointsCost !== undefined) {
      costs.value.race = data.pointsCost
    }
    
    tempState.value.raceSelectionData = {
      selectedRace: data.selectedRace,
      hasUsedRandom: data.hasUsedRandom,
      randomRace: data.randomRace
    }
  }
  currentView.value = 'era-selection'
}

function handleCharacterConfirmed(data) {
  // 更新属性点消耗
  if (data.attributes) {
    costs.value.attributes = Object.values(data.attributes).reduce((sum, val) => sum + val, 0)
  }

  // 保存角色数据，包括肖像ID和属性
  characterData.value = {
    name: data.name,
    age: data.age,
    gender: data.gender,
    background: data.background,
    portraitId: data.portraitId || '',
    difficulty: data.difficulty,
    attributes: data.attributes || {}
  }
  // 保存到临时状态（用于返回时恢复）
  tempState.value.characterFormData = {
    name: data.name,
    age: data.age,
    gender: data.gender,
    background: data.background,
    portraitId: data.portraitId || '',
    portraitData: data.portraitData || '',
    attributes: data.attributes || null
  }
  
  console.log('角色数据已保存:', characterData.value)
  console.log('属性消耗:', costs.value.attributes)
  console.log('剩余属性点:', totalPoints.value)
  // 进入重要之人登记
  currentView.value = 'significant-other-registration'
}

function handleBackFromSignificantOther(data) {
  if (data) {
    tempState.value.significantOtherData = data
  }
  currentView.value = 'character-registration'
}

function handleSignificantOtherSkipped() {
  characterData.value.significantOther = null
  currentView.value = 'era-selection'
}

function handleSignificantOtherConfirmed(data) {
  characterData.value.significantOther = data
  tempState.value.significantOtherData = data
  currentView.value = 'era-selection'
}

function handleBackFromEraSelection(data) {
  // 保存时代选择数据到临时状态
  if (data) {
    tempState.value.eraSelectionData = {
      selectedEra: data.selectedEra
    }
  }
  currentView.value = 'significant-other-registration'
}

function handleEraSelected(data) {
  console.log('时代已选择:', data)
  // 保存时代数据
  eraData.value = data
  // 保存到临时状态（用于返回时恢复）
  tempState.value.eraSelectionData = {
    selectedEra: data.era?.id || null
  }
  // 时代选择不消耗点数
  
  // 合并角色创建数据
  characterData.value = {
    ...characterData.value,
    era: data.era
  }
  
  console.log('角色数据已更新:', characterData.value)
  // 进入种族选择
  currentView.value = 'race-selection'
}

function handleRaceSelected(data) {
  console.log('种族已选择:', data)
  // 更新种族消耗
  if (data.pointsCost !== undefined) {
    costs.value.race = data.pointsCost
  }

  // 保存种族数据
  raceData.value = data
  // 保存到临时状态（用于返回时恢复）
  tempState.value.raceSelectionData = {
    selectedRace: data.race?.id || null,
    hasUsedRandom: data.isRandom || false,
    randomRace: data.isRandom ? data.race : null
  }
  
  // 合并角色创建数据
  characterData.value = {
    ...characterData.value,
    race: data.race,
    racePointsCost: data.pointsCost,
    isRandomRace: data.isRandom
  }
  
  console.log('角色数据已更新:', characterData.value)
  console.log('种族消耗:', costs.value.race)
  console.log('剩余属性点:', totalPoints.value)
  // 进入天赋选择
  currentView.value = 'talent-selection'
}

function handleBackToRaceSelection(data) {
  // 保存天赋选择数据到临时状态
  if (data) {
    // 更新天赋消耗
    if (data.pointsCost !== undefined) {
      costs.value.talent = data.pointsCost
    } else if (data.spentPoints !== undefined) {
      costs.value.talent = data.spentPoints
    }

    tempState.value.talentSelectionData = {
      talentPool: data.talentPool || [],
      selectedTalents: data.selectedTalents || [],
      spentPoints: costs.value.talent // 保存消耗点数
    }
  }
  
  currentView.value = 'race-selection'
}

function handleTalentSelected(data) {
  console.log('天赋已选择:', data)
  // 更新天赋消耗
  if (data.pointsCost !== undefined) {
    costs.value.talent = data.pointsCost
  } else if (data.spentPoints !== undefined) {
    costs.value.talent = data.spentPoints
  }

  // 保存天赋数据
  talentData.value = data
  // 保存到临时状态（用于返回时恢复）
  tempState.value.talentSelectionData = {
    talentPool: data.talentPool || [],
    selectedTalents: data.talents || [],
    spentPoints: costs.value.talent // 保存消耗点数
  }
  
  // 合并所有角色创建数据
  characterData.value = {
    ...characterData.value,
    talents: data.talents,
    remainingPoints: totalPoints.value
  }
  
  console.log('角色数据已更新:', characterData.value)
  console.log('天赋消耗:', costs.value.talent)
  console.log('剩余属性点:', totalPoints.value)
  // 进入出生地选择
  currentView.value = 'birthplace-selection'
}

function handleBackToTalentSelection(data) {
  // 保存出生地选择数据到临时状态
  if (data) {
    tempState.value.birthplaceSelectionData = {
      selectedPoint: data.selectedPoint,
      regionInfo: data.regionInfo
    }
  }
  tempState.value.experienceModeSelectionData = null
  tempState.value.generatedExperienceData = null
  currentView.value = 'talent-selection'
}

function handleBirthplaceSelected(data) {
  console.log('出生地已选择:', data)
  // 保存到临时状态
  tempState.value.birthplaceSelectionData = {
    selectedPoint: data.birthplace?.point,
    regionInfo: data.birthplace?.regionInfo
  }
  
  // 保存出生地数据
  birthplaceData.value = data
  
  // 合并所有角色创建数据
  characterData.value = {
    ...characterData.value,
    birthplace: data.birthplace,
    remainingPoints: totalPoints.value
  }
  
  console.log('完整角色数据:', characterData.value)
  tempState.value.experienceModeSelectionData = tempState.value.experienceModeSelectionData || { mode: 'personal' }
  // 进入经历方式选择页面
  currentView.value = 'experience-mode-selection'
}

function handleBackFromExperienceModeSelection(data) {
  if (data) {
    tempState.value.experienceModeSelectionData = {
      mode: data.mode || tempState.value.experienceModeSelectionData?.mode || 'personal'
    }
  }
  currentView.value = 'birthplace-selection'
}

function handleExperienceModeSelected(data) {
  const mode = data?.mode || 'personal'
  tempState.value.experienceModeSelectionData = { mode }

  if (mode === 'generated') {
    currentView.value = 'generated-experience-editor'
    return
  }

  currentView.value = 'birth-initialization'
}

function handleBackFromGeneratedExperienceEditor(data) {
  if (data) {
    tempState.value.generatedExperienceData = data
  }
  tempState.value.experienceModeSelectionData = { mode: 'generated' }
  currentView.value = 'experience-mode-selection'
}

function handleBackFromBirthInitialization() {
  tempState.value.experienceModeSelectionData = { mode: 'personal' }
  currentView.value = 'experience-mode-selection'
}

// 获取出生地名称
function getBirthplaceName() {
  const bp = birthplaceData.value?.birthplace
  if (!bp) return '未知'
  
  const regionInfo = bp.regionInfo
  if (regionInfo?.mainRegion?.name) {
    if (regionInfo.poi?.name) {
      return `${regionInfo.mainRegion.name}/${regionInfo.poi.name}`
    }
    if (regionInfo.subRegion?.name) {
      return `${regionInfo.mainRegion.name}/${regionInfo.subRegion.name}`
    }
    return regionInfo.mainRegion.name
  }
  return '未知之地'
}

async function handleBirthInitializationComplete(data) {
  console.log('出生初始化完成:', data)
  
  // 保存人生经历数据
  lifeData.value = {
    lifeStory: data.lifeStory,
    summary: data.summary,
    finalAttributes: data.finalAttributes,
    attributeChanges: data.attributeChanges
  }
  
  // 合并人生经历数据到角色数据
  // 获取出生地名称
  const birthplaceName = getBirthplaceName()
  
  characterData.value = {
    ...characterData.value,
    lifeStory: data.lifeStory,
    lifeSummary: data.summary,
    finalAttributes: data.finalAttributes,
    lifeAttributeChanges: data.attributeChanges,
    birthplace: birthplaceName
  }
  
  console.log('最终角色数据:', characterData.value)
  
  // 创建新存档
  if (data.saveName) {
    try {
      const initialConfig = {
        theme: 'fantasy',
        rules: 'standard',
        endCond: 'none'
      }
      
      // 将难度经验倍率添加到角色数据
      const characterDataWithDifficulty = {
        ...characterData.value,
        difficultyExpMultiplier: difficultyExpMultiplier.value,
        difficulty: selectedDifficulty.value
      }
      
      // 构造初始全局变量
      const variableState = variableSystem.createInitialState(characterDataWithDifficulty, birthplaceData.value)
      const creationDlcSnapshot = buildCreationDlcSnapshotPayload()
      initialConfig.variableSystem = buildVariableSystemConfigForDlcData(creationDlcSnapshot?.data)
      
      const initialGlobalVars = [
        { name: 'characterData', value: characterDataWithDifficulty },
        { name: 'lifeData', value: lifeData.value },
        { name: 'birthplaceData', value: birthplaceData.value },
        { name: 'variableSystemState', value: variableState },
        { name: 'initialSnapshot', value: variableSystem.createAliasedSnapshot
          ? variableSystem.createAliasedSnapshot(variableState, creationDlcSnapshot?.data?.variableDesign || null)
          : JSON.parse(JSON.stringify(variableState)) }, // 初始快照，不可删除
        { name: 'initialSnapshotTime', value: Date.now() },
        { name: 'difficultySettings', value: {
          id: selectedDifficulty.value,
          expMultiplier: difficultyExpMultiplier.value,
          basePoints: costs.value.difficultyBase
        }}
      ]

      if (creationDlcSnapshot) {
        initialGlobalVars.push(
          {
            name: 'creationDlcMeta',
            value: {
              id: creationDlcSnapshot.id,
              name: creationDlcSnapshot.name,
              title: creationDlcSnapshot.title,
              version: creationDlcSnapshot.version,
              appliedAt: creationDlcSnapshot.appliedAt
            }
          },
          {
            name: 'creationDlcSnapshot',
            value: creationDlcSnapshot
          }
        )
      }
      
      await store.createNewGame(data.saveName, initialConfig, initialGlobalVars)
      console.log('新游戏存档已创建:', data.saveName)
    } catch (error) {
      console.error('创建存档失败:', error)
      // 即使存档失败，也允许进入游戏，只是可能没保存成功
    }
  }
  
  // 进入游戏主界面
  currentView.value = 'game-main'
}

function handleSaveGame() {
  console.log('保存游戏')
  // TODO: 实现保存游戏功能
}

function handleOpenSettings() {
  console.log('打开设置')
  showSettings.value = true
}

function dispatchSettingsBridgeEvent(eventName, action, payload = {}) {
  if (typeof window === 'undefined' || !eventName) return
  const detail = { action, payload }

  window.dispatchEvent(new CustomEvent(eventName, { detail }))
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }))
  }, 60)
  setTimeout(() => {
    window.dispatchEvent(new CustomEvent(eventName, { detail }))
  }, 220)
}

function handleAgentBridgeOpenVariableSettings() {
  if (currentView.value === 'game-main') {
    showVariableSettings.value = true
  }
}

function normalizeAgentPayloadText(value, fallback = '') {
  if (value === undefined || value === null) return fallback
  const text = String(value).trim()
  return text || fallback
}

function normalizeAgentListValue(value) {
  if (Array.isArray(value)) {
    return value.map(item => String(item ?? '').trim()).filter(Boolean)
  }
  if (typeof value === 'string') {
    return value.split(/[,，]/).map(item => item.trim()).filter(Boolean)
  }
  return []
}

function cloneAgentData(value) {
  return JSON.parse(JSON.stringify(value))
}

function collectAgentPayloadTexts(value, bucket = [], depth = 0) {
  if (depth > 4 || value == null) return bucket

  if (typeof value === 'string') {
    const text = normalizeAgentPayloadText(value)
    if (text) bucket.push(text)
    return bucket
  }

  if (Array.isArray(value)) {
    value.forEach(item => collectAgentPayloadTexts(item, bucket, depth + 1))
    return bucket
  }

  if (typeof value === 'object') {
    Object.entries(value).forEach(([key, item]) => {
      if (['content', 'description', 'confirmMessage'].includes(key)) return
      collectAgentPayloadTexts(item, bucket, depth + 1)
    })
  }

  return bucket
}

function uniqueWorldBookCandidates(candidates = []) {
  const map = new Map()
  candidates.forEach((item) => {
    const index = Number(item?.index)
    if (!Number.isInteger(index) || index < 0 || !item?.entry) return
    if (!map.has(index)) {
      map.set(index, { index, entry: item.entry })
    }
  })
  return [...map.values()]
}

function matchWorldBookEntriesByName(entries = [], rawName = '') {
  const name = normalizeAgentPayloadText(rawName)
  if (!name) return []

  const lowerName = name.toLowerCase()
  const results = []

  entries.forEach((entry, index) => {
    const comment = normalizeAgentPayloadText(entry?.comment)
    if (!comment) return
    const lowerComment = comment.toLowerCase()
    if (
      comment === name ||
      lowerComment === lowerName ||
      lowerComment.includes(lowerName) ||
      lowerName.includes(lowerComment)
    ) {
      results.push({ index, entry })
    }
  })

  return uniqueWorldBookCandidates(results)
}

function extractWorldBookCandidatesFromText(entries = [], rawText = '') {
  const text = normalizeAgentPayloadText(rawText)
  if (!text) return []

  const candidates = []

  const bracketRegex = /\[(\d+)\]\s*([^\n|，。；;]+)/g
  let bracketMatch = null
  while ((bracketMatch = bracketRegex.exec(text))) {
    const index = Number(bracketMatch[1])
    if (Number.isInteger(index) && index >= 0 && index < entries.length) {
      candidates.push({ index, entry: entries[index] })
    }
    const maybeName = normalizeAgentPayloadText(bracketMatch[2])
    if (maybeName) {
      matchWorldBookEntriesByName(entries, maybeName).forEach(item => candidates.push(item))
    }
  }

  const namedRegex = /(?:条目|词条|名字|名称)[^。\n]{0,12}?(?:叫|名为|是|为|：|:)\s*[“"'']?([^“”"'']+?)[”"'']?(?:[，。,；;]|$)/g
  let namedMatch = null
  while ((namedMatch = namedRegex.exec(text))) {
    matchWorldBookEntriesByName(entries, namedMatch[1]).forEach(item => candidates.push(item))
  }

  if (candidates.length === 0 && text.length <= 40) {
    matchWorldBookEntriesByName(entries, text).forEach(item => candidates.push(item))
  }

  return uniqueWorldBookCandidates(candidates)
}

function resolveWorldBookEntryCandidates(entries = [], payload = null) {
  const source = payload && typeof payload === 'object' ? payload : {}
  const candidates = []

  const explicitIndex = Number.isInteger(source?.entryIndex) ? source.entryIndex : -1
  if (explicitIndex >= 0 && explicitIndex < entries.length) {
    candidates.push({ index: explicitIndex, entry: entries[explicitIndex] })
  }

  const explicitUid = normalizeAgentPayloadText(source?.entryUid)
  if (explicitUid) {
    const uidIndex = entries.findIndex(entry => entry?.uid === explicitUid)
    if (uidIndex >= 0) {
      candidates.push({ index: uidIndex, entry: entries[uidIndex] })
    }
  }

  const explicitName = normalizeAgentPayloadText(source?.entryName ?? source?.name ?? source?.title ?? source?.comment)
  if (explicitName) {
    matchWorldBookEntriesByName(entries, explicitName).forEach(item => candidates.push(item))
  }

  collectAgentPayloadTexts(source).forEach((text) => {
    extractWorldBookCandidatesFromText(entries, text).forEach(item => candidates.push(item))
  })

  return uniqueWorldBookCandidates(candidates)
}

function uniquePresetPromptCandidates(candidates = []) {
  const map = new Map()
  candidates.forEach((item) => {
    const index = Number(item?.index)
    if (!Number.isInteger(index) || index < 0 || !item?.prompt) return
    if (!map.has(index)) {
      map.set(index, { index, prompt: item.prompt })
    }
  })
  return [...map.values()]
}

function matchPresetPromptsByName(prompts = [], rawName = '') {
  const name = normalizeAgentPayloadText(rawName)
  if (!name) return []

  const lowerName = name.toLowerCase()
  const results = []

  prompts.forEach((prompt, index) => {
    const promptName = normalizeAgentPayloadText(prompt?.name)
    if (!promptName) return
    const lowerPromptName = promptName.toLowerCase()
    if (
      promptName === name ||
      lowerPromptName === lowerName ||
      lowerPromptName.includes(lowerName) ||
      lowerName.includes(lowerPromptName)
    ) {
      results.push({ index, prompt })
    }
  })

  return uniquePresetPromptCandidates(results)
}

function extractPresetPromptCandidatesFromText(prompts = [], rawText = '') {
  const text = normalizeAgentPayloadText(rawText)
  if (!text) return []

  const candidates = []

  const bracketRegex = /\[(\d+)\]\s*([^\n|，。；;]+)/g
  let bracketMatch = null
  while ((bracketMatch = bracketRegex.exec(text))) {
    const index = Number(bracketMatch[1])
    if (Number.isInteger(index) && index >= 0 && index < prompts.length) {
      candidates.push({ index, prompt: prompts[index] })
    }
    const maybeName = normalizeAgentPayloadText(bracketMatch[2])
    if (maybeName) {
      matchPresetPromptsByName(prompts, maybeName).forEach(item => candidates.push(item))
    }
  }

  const namedRegex = /(?:提示词|预设|条目|名字|名称)[^。\n]{0,12}?(?:叫|名为|是|为|：|:)\s*[“"'']?([^“”"'']+?)[”"'']?(?:[，。,；;]|$)/g
  let namedMatch = null
  while ((namedMatch = namedRegex.exec(text))) {
    matchPresetPromptsByName(prompts, namedMatch[1]).forEach(item => candidates.push(item))
  }

  if (candidates.length === 0 && text.length <= 40) {
    matchPresetPromptsByName(prompts, text).forEach(item => candidates.push(item))
  }

  return uniquePresetPromptCandidates(candidates)
}

function resolvePresetPromptCandidates(prompts = [], payload = null) {
  const source = payload && typeof payload === 'object' ? payload : {}
  const candidates = []

  const explicitIndex = Number.isInteger(source?.entryIndex) ? source.entryIndex : -1
  if (explicitIndex >= 0 && explicitIndex < prompts.length) {
    candidates.push({ index: explicitIndex, prompt: prompts[explicitIndex] })
  }

  const explicitName = normalizeAgentPayloadText(source?.entryName ?? source?.name ?? source?.title ?? source?.comment)
  if (explicitName) {
    matchPresetPromptsByName(prompts, explicitName).forEach(item => candidates.push(item))
  }

  collectAgentPayloadTexts(source).forEach((text) => {
    extractPresetPromptCandidatesFromText(prompts, text).forEach(item => candidates.push(item))
  })

  return uniquePresetPromptCandidates(candidates)
}

async function resolveWorldBookPackForAction(payload = {}, createIfMissing = false) {
  const packs = await store.getWorldInfoPacks()
  const packId = normalizeAgentPayloadText(payload.packId)
  const packName = normalizeAgentPayloadText(payload.packName)

  let pack = null
  if (packId) pack = packs.find(item => item.id === packId)
  if (!pack && packName) pack = packs.find(item => item.name === packName)
  if (!pack && packs.length > 0) pack = packs[0]

  if (!pack && createIfMissing) {
    const createdPack = {
      id: store.generateId(),
      name: packName || 'Agent世界书',
      description: normalizeAgentPayloadText(payload.packDescription, '由 Agent 创建'),
      entries: []
    }
    await store.saveWorldInfoPack(createdPack)
    return createdPack
  }

  return pack ? cloneAgentData(pack) : null
}

async function resolvePresetPackForAction(payload = {}, createIfMissing = false) {
  const packs = await store.getPresetPacks()
  const packId = normalizeAgentPayloadText(payload.packId)
  const packName = normalizeAgentPayloadText(payload.packName)

  let pack = null
  if (packId) pack = packs.find(item => item.id === packId)
  if (!pack && packName) pack = packs.find(item => item.name === packName)
  if (!pack && packs.length > 0) pack = packs[0]

  if (!pack && createIfMissing) {
    const createdPack = {
      id: store.generateId(),
      name: packName || 'Agent预设',
      description: normalizeAgentPayloadText(payload.packDescription, '由 Agent 创建'),
      prompts: [],
      regex_scripts: []
    }
    await store.savePresetPack(createdPack)
    return createdPack
  }

  return pack ? cloneAgentData(pack) : null
}

async function resolveEraPackForAction(payload = {}, createIfMissing = false) {
  const packs = await store.getEraPacks()
  const packId = normalizeAgentPayloadText(payload.packId)
  const packName = normalizeAgentPayloadText(payload.packName)

  let pack = null
  if (packId) pack = packs.find(item => item.id === packId)
  if (!pack && packName) pack = packs.find(item => item.name === packName)
  if (!pack && packs.length > 0) pack = packs[0]

  if (!pack && createIfMissing) {
    const createdPack = {
      id: store.generateId(),
      name: packName || 'Agent时代表',
      description: normalizeAgentPayloadText(payload.packDescription, '由 Agent 创建'),
      isDefault: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      eras: []
    }
    await store.saveEraPack(createdPack)
    return createdPack
  }

  return pack ? cloneAgentData(pack) : null
}

async function resolveRacePackForAction(payload = {}, createIfMissing = false) {
  const packs = await store.getRacePacks()
  const packId = normalizeAgentPayloadText(payload.packId)
  const packName = normalizeAgentPayloadText(payload.packName)

  let pack = null
  if (packId) pack = packs.find(item => item.id === packId)
  if (!pack && packName) pack = packs.find(item => item.name === packName)
  if (!pack && packs.length > 0) pack = packs[0]

  if (!pack && createIfMissing) {
    const createdPack = {
      id: store.generateId(),
      name: packName || 'Agent种族包',
      description: normalizeAgentPayloadText(payload.packDescription, '由 Agent 创建'),
      isDefault: false,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      races: []
    }
    await store.saveRacePack(createdPack)
    return createdPack
  }

  return pack ? cloneAgentData(pack) : null
}

async function handleAgentExecuteAction(event) {
  const detail = event?.detail
  const sourceAction = detail?.action
  const normalizedActionType = normalizeAgentActionType(sourceAction?.type)
  const actionDefinition = getAgentActionDefinition(normalizedActionType)
  const action = sourceAction && typeof sourceAction === 'object'
    ? {
        ...sourceAction,
        type: normalizedActionType || sourceAction?.type || '',
        mode: sourceAction?.mode || actionDefinition?.mode || sourceAction?.mode,
        label: sourceAction?.label || actionDefinition?.label || normalizedActionType || sourceAction?.type || ''
      }
    : null
  const payload = detail?.payload || action?.payload || sourceAction?.payload || {}

  console.info('[AgentDebug][handleAgentExecuteAction]', {
    handlerInstanceId: AGENT_DEBUG_HANDLER_INSTANCE_ID,
    sourceActionType: sourceAction?.type || '',
    normalizedActionType,
    actionLabel: action?.label || '',
    currentView: currentView.value,
    hasGameMainRef: Boolean(gameMainRef.value),
    showVariableSettings: showVariableSettings.value === true,
    storyEditorVisible: isStoryEditorAlreadyVisible(),
    payload
  })

  if (!normalizedActionType) {
    resolveAgentBridgeFailure(detail, '缺少动作类型，无法执行。')
    return
  }

  const resolveWithMessage = (message, data = null) => resolveAgentBridgeSuccess(detail, message, data)
  const rejectWithMessage = (message, data = null) => resolveAgentBridgeFailure(detail, message, data)

  switch (normalizedActionType) {
    case 'read_action_categories': {
      const catalog = getAgentActionCategoryCatalog()
      const navigationCatalog = getAgentNavigationCatalog()
      resolveWithMessage('已整理当前可操作内容分类。', {
        categories: catalog.categories.map((category) => ({
          key: category.key,
          label: category.label,
          description: category.description,
          actionCount: Array.isArray(category.actions) ? category.actions.length : 0
        })),
        navigationCategories: [...new Set(navigationCatalog.targets.map((item) => item.categoryLabel))],
        summaryText: [
          catalog.summaryText,
          navigationCatalog.summaryText ? `【导航目标】\n${navigationCatalog.summaryText}` : ''
        ].filter(Boolean).join('\n\n')
      })
      return
    }
    case 'read_actions_by_category': {
      const catalog = getAgentActionCategoryCatalog(payload?.category)
      const navigationCatalog = getAgentNavigationCatalog(payload?.category)
      if ((!Array.isArray(catalog.categories) || catalog.categories.length === 0) && (!Array.isArray(navigationCatalog.targets) || navigationCatalog.targets.length === 0)) {
        rejectWithMessage('未找到对应的可操作分类。')
        return
      }
      resolveWithMessage('已按分类整理可用接口。', {
        ...catalog,
        navigationTargets: navigationCatalog.targets,
        summaryText: [
          catalog.summaryText,
          navigationCatalog.summaryText ? `【导航目标】\n${navigationCatalog.summaryText}` : ''
        ].filter(Boolean).join('\n\n')
      })
      return
    }
    case 'read_current_screen_content': {
      const screenContent = getAgentCurrentScreenContent()
      resolveWithMessage('已读取当前屏幕内容。', screenContent)
      return
    }
    case 'open_navigation_target': {
      try {
        const message = await executeOpenNavigationTarget(payload)
        resolveWithMessage(message || '已完成页面导航。', {
          targetId: normalizeAgentPayloadText(payload?.targetId || payload?.target),
          targetLabel: normalizeAgentPayloadText(payload?.targetLabel)
        })
      } catch (error) {
        rejectWithMessage(error?.message || '通用导航执行失败。')
      }
      return
    }
    case 'open_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开系统设置。')
        return
      }
      showSettings.value = true
      resolveWithMessage('已打开系统设置。')
      return
    case 'open_api_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开主 API 设置。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_API_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开主 API 设置。')
      return
    case 'open_sound_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开音效设置。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_SOUND_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开音效设置。')
      return
    case 'open_theme_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开主题设置。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_THEME_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开主题设置。')
      return
    case 'open_image_gen_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开文生图设置。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_IMAGE_GEN_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开文生图设置。')
      return
    case 'open_new_game_creation':
      resetTempState()
      showSettings.value = false
      currentView.value = 'difficulty-select'
      resolveWithMessage('已进入新游戏创建流程。')
      return
    case 'create_new_game_save': {
      try {
        const result = await executeAgentCreateNewGameSave(payload)
        resolveWithMessage(result?.message || '已完成新存档创建。', result?.data || null)
      } catch (error) {
        rejectWithMessage(error?.message || '自动创建新存档失败。')
      }
      return
    }
    case 'read_dlc_packs': {
      try {
        const data = await buildDlcPackCatalogForAgent()
        resolveWithMessage('已读取 DLC 列表。', data)
      } catch (error) {
        rejectWithMessage(error?.message || '读取 DLC 列表失败。')
      }
      return
    }
    case 'create_dlc_pack': {
      try {
        const library = await ensureDlcLibraryAgentBridge('createDlcForAgent')
        const result = await library.createDlcForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '创建 DLC 失败。')
        }
        resolveWithMessage(result.message || '已创建 DLC。', {
          pack: result.pack || null,
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '创建 DLC 失败。')
      }
      return
    }
    case 'delete_dlc_pack': {
      try {
        const library = await ensureDlcLibraryAgentBridge('deleteDlcForAgent')
        const result = await library.deleteDlcForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '删除 DLC 失败。')
        }
        resolveWithMessage(result.message || '已删除 DLC。', {
          pack: result.pack || null,
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '删除 DLC 失败。')
      }
      return
    }
    case 'import_dlc_pack': {
      try {
        const library = await ensureDlcLibraryAgentBridge('importDlcForAgent')
        const result = await library.importDlcForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '导入 DLC 失败。')
        }
        resolveWithMessage(result.message || '已导入 DLC。', {
          pack: result.pack || null,
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '导入 DLC 失败。')
      }
      return
    }
    case 'export_dlc_pack': {
      try {
        const library = await ensureDlcLibraryAgentBridge('exportDlcForAgent')
        const result = await library.exportDlcForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '导出 DLC 失败。')
        }
        resolveWithMessage(result.message || '已导出 DLC。', {
          pack: result.pack || null,
          exported: result.exported || null,
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '导出 DLC 失败。')
      }
      return
    }
    case 'apply_dlc_pack': {
      try {
        const library = await ensureDlcLibraryAgentBridge('applyDlcForAgent')
        const result = await library.applyDlcForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '应用 DLC 失败。')
        }
        resolveWithMessage(result.message || '已应用 DLC。', {
          pack: result.pack || null,
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '应用 DLC 失败。')
      }
      return
    }
    case 'deactivate_dlc_pack': {
      try {
        const library = await ensureDlcLibraryAgentBridge('deactivateDlcForAgent')
        const result = await library.deactivateDlcForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '取消应用 DLC 失败。')
        }
        resolveWithMessage(result.message || '已取消应用当前 DLC。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '取消应用 DLC 失败。')
      }
      return
    }
    case 'read_dlc_editor_state': {
      try {
        const editor = await ensureDlcEditorAgentBridge('getAgentState', payload)
        resolveWithMessage('已读取 DLC 编辑器状态。', editor.getAgentState())
      } catch (error) {
        rejectWithMessage(error?.message || '读取 DLC 编辑器状态失败。')
      }
      return
    }
    case 'open_dlc_editor_section': {
      try {
        const editor = await ensureDlcEditorAgentBridge('switchSectionForAgent', payload)
        const result = editor.switchSectionForAgent(payload?.section || payload?.targetSection || payload?.tab || payload?.panel)
        if (!result?.success) {
          throw new Error(result?.message || '切换 DLC 编辑器分段失败。')
        }
        resolveWithMessage(result.message || '已切换 DLC 编辑器分段。', {
          state: result.state || null,
          sectionId: result.sectionId || ''
        })
      } catch (error) {
        rejectWithMessage(error?.message || '切换 DLC 编辑器分段失败。')
      }
      return
    }
    case 'update_dlc_editor_meta': {
      try {
        const editor = await ensureDlcEditorAgentBridge('updateMetaForAgent', payload)
        const result = editor.updateMetaForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '更新 DLC 元数据失败。')
        }
        resolveWithMessage(result.message || '已更新 DLC 元数据。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '更新 DLC 元数据失败。')
      }
      return
    }
    case 'create_dlc_editor_item': {
      try {
        const editor = await ensureDlcEditorAgentBridge('createItemForAgent', payload)
        const result = editor.createItemForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '新增 DLC 编辑器条目失败。')
        }
        resolveWithMessage(result.message || '已新增 DLC 编辑器条目。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '新增 DLC 编辑器条目失败。')
      }
      return
    }
    case 'update_dlc_editor_item': {
      try {
        const editor = await ensureDlcEditorAgentBridge('updateItemForAgent', payload)
        const result = editor.updateItemForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '更新 DLC 编辑器条目失败。')
        }
        resolveWithMessage(result.message || '已更新 DLC 编辑器条目。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '更新 DLC 编辑器条目失败。')
      }
      return
    }
    case 'delete_dlc_editor_item': {
      try {
        const editor = await ensureDlcEditorAgentBridge('deleteItemForAgent', payload)
        const result = editor.deleteItemForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '删除 DLC 编辑器条目失败。')
        }
        resolveWithMessage(result.message || '已删除 DLC 编辑器条目。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '删除 DLC 编辑器条目失败。')
      }
      return
    }
    case 'import_dlc_editor_section': {
      try {
        const editor = await ensureDlcEditorAgentBridge('importSectionForAgent', payload)
        const result = await editor.importSectionForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '导入 DLC 编辑器分段失败。')
        }
        resolveWithMessage(result.message || '已导入 DLC 编辑器分段资源。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '导入 DLC 编辑器分段失败。')
      }
      return
    }
    case 'reset_dlc_editor_section': {
      try {
        const editor = await ensureDlcEditorAgentBridge('resetSectionForAgent', payload)
        const result = editor.resetSectionForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '重置 DLC 编辑器分段失败。')
        }
        resolveWithMessage(result.message || '已重置 DLC 编辑器分段。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '重置 DLC 编辑器分段失败。')
      }
      return
    }
    case 'toggle_dlc_editor_collapse': {
      try {
        const editor = await ensureDlcEditorAgentBridge('toggleCollapseForAgent', payload)
        const result = editor.toggleCollapseForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '切换 DLC 编辑器折叠状态失败。')
        }
        resolveWithMessage(result.message || '已切换 DLC 编辑器折叠状态。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '切换 DLC 编辑器折叠状态失败。')
      }
      return
    }
    case 'save_dlc_editor': {
      try {
        const editor = await ensureDlcEditorAgentBridge('saveForAgent', payload)
        const result = await editor.saveForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '保存 DLC 编辑器内容失败。')
        }
        resolveWithMessage(result.message || '已保存 DLC 编辑器内容。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '保存 DLC 编辑器内容失败。')
      }
      return
    }
    case 'apply_dlc_editor': {
      try {
        const editor = await ensureDlcEditorAgentBridge('applyForAgent', payload)
        const result = await editor.applyForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '保存并应用 DLC 编辑器内容失败。')
        }
        resolveWithMessage(result.message || '已保存并应用 DLC 编辑器内容。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '保存并应用 DLC 编辑器内容失败。')
      }
      return
    }
    case 'back_dlc_editor': {
      try {
        const editor = await ensureDlcEditorAgentBridge('backForAgent', payload)
        const result = editor.backForAgent(payload)
        if (!result?.success) {
          throw new Error(result?.message || '从 DLC 编辑器返回失败。')
        }
        resolveWithMessage(result.message || '已返回 DLC 藏书阁。', {
          state: result.state || null
        })
      } catch (error) {
        rejectWithMessage(error?.message || '从 DLC 编辑器返回失败。')
      }
      return
    }
    case 'open_variable_settings': {
      if (!isGameMainAgentContextAvailable()) {
        rejectWithMessage('未找到可用的变量系统入口，请先回到主游戏正文界面后再试。')
        return
      }
      const alreadyVisible = showVariableSettings.value === true
      showVariableSettings.value = true
      resolveWithMessage(alreadyVisible ? '变量系统已处于打开状态。' : '已打开变量系统。')
      return
    }
    case 'read_variable_snapshot_layers': {
      if (!showVariableSettings.value) {
        showVariableSettings.value = true
      }
      await nextTick()
      const variablePanel = variableSettingsRef.value
      if (!variablePanel?.getSnapshotLayersForAgent) {
        rejectWithMessage('当前变量系统未暴露快照读取接口。')
        return
      }
      const data = variablePanel.getSnapshotLayersForAgent()
      resolveWithMessage('已读取变量快照层列表。', data)
      return
    }
    case 'read_variable_snapshot_layer': {
      if (!showVariableSettings.value) {
        showVariableSettings.value = true
      }
      await nextTick()
      const variablePanel = variableSettingsRef.value
      if (!variablePanel?.readSnapshotLayerForAgent) {
        rejectWithMessage('当前变量系统未暴露单层快照读取接口。')
        return
      }
      try {
        const data = await variablePanel.readSnapshotLayerForAgent(payload)
        resolveWithMessage('已读取变量快照详情。', data)
      } catch (error) {
        rejectWithMessage(error?.message || '读取变量快照详情失败。', error?.data || null)
      }
      return
    }
    case 'update_variable_snapshot_layer': {
      if (!showVariableSettings.value) {
        showVariableSettings.value = true
      }
      await nextTick()
      const variablePanel = variableSettingsRef.value
      if (!variablePanel?.updateSnapshotLayerForAgent) {
        rejectWithMessage('当前变量系统未暴露整层快照更新接口。')
        return
      }
      try {
        const data = await variablePanel.updateSnapshotLayerForAgent(payload)
        resolveWithMessage(data?.message || '已整层更新变量快照。', data)
      } catch (error) {
        rejectWithMessage(error?.message || '整层更新变量快照失败。', error?.data || null)
      }
      return
    }
    case 'patch_variable_snapshot_layer': {
      if (!showVariableSettings.value) {
        showVariableSettings.value = true
      }
      await nextTick()
      const variablePanel = variableSettingsRef.value
      if (!variablePanel?.patchSnapshotLayerForAgent) {
        rejectWithMessage('当前变量系统未暴露路径级快照修改接口。')
        return
      }
      try {
        const data = await variablePanel.patchSnapshotLayerForAgent(payload)
        resolveWithMessage(data?.message || '已按路径修改变量快照。', data)
      } catch (error) {
        rejectWithMessage(error?.message || '按路径修改变量快照失败。', error?.data || null)
      }
      return
    }
    case 'apply_latest_variable_snapshot_layer': {
      if (!showVariableSettings.value) {
        showVariableSettings.value = true
      }
      await nextTick()
      const variablePanel = variableSettingsRef.value
      if (!variablePanel?.applyLatestSnapshotLayerForAgent) {
        rejectWithMessage('当前变量系统未暴露最新层快照应用接口。')
        return
      }
      try {
        const data = await variablePanel.applyLatestSnapshotLayerForAgent(payload)
        resolveWithMessage(data?.message || '已修改最新层快照并加载到当前状态。', data)
      } catch (error) {
        rejectWithMessage(error?.message || '修改最新层快照并加载失败。', error?.data || null)
      }
      return
    }
    case 'open_memory_settings': {
      if (!isGameMainAgentContextAvailable()) {
        rejectWithMessage('未找到可用的记忆系统入口，请先回到主游戏正文界面后再试。')
        return
      }
      const instance = await resolveGameMainAgentBridge('openMemorySettingsForAgent')
      if (!instance) {
        rejectWithMessage('未找到可用的记忆系统入口，请先回到主游戏正文界面后再试。')
        return
      }
      try {
        const message = await instance.openMemorySettingsForAgent(payload)
        resolveWithMessage(message || '已打开记忆系统。')
      } catch (error) {
        rejectWithMessage(error?.message || '打开记忆系统失败。')
      }
      return
    }
    case 'open_prompt_viewer': {
      if (!isGameMainAgentContextAvailable()) {
        rejectWithMessage('未找到可用的提示词查看器入口，请先回到主游戏正文界面后再试。')
        return
      }
      const instance = await resolveGameMainAgentBridge('openPromptViewerForAgent')
      if (!instance) {
        rejectWithMessage('未找到可用的提示词查看器入口，请先回到主游戏正文界面后再试。')
        return
      }
      try {
        const message = await instance.openPromptViewerForAgent(payload)
        resolveWithMessage(message || '已打开提示词查看器。')
      } catch (error) {
        rejectWithMessage(error?.message || '打开提示词查看器失败。')
      }
      return
    }
    case 'open_world_map': {
      if (!isGameMainAgentContextAvailable()) {
        rejectWithMessage('未找到可用的世界地图入口，请先回到主游戏正文界面后再试。')
        return
      }
      const instance = await resolveGameMainAgentBridge('openWorldMapForAgent')
      if (!instance) {
        rejectWithMessage('未找到可用的世界地图入口，请先回到主游戏正文界面后再试。')
        return
      }
      try {
        const message = await instance.openWorldMapForAgent(payload)
        resolveWithMessage(message || '已打开世界地图。')
      } catch (error) {
        rejectWithMessage(error?.message || '打开世界地图失败。')
      }
      return
    }
    case 'open_task_order':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开任务编排。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_TASK_ORDER_EVENT, action, payload)
      resolveWithMessage('已请求打开任务编排页面。')
      return
    case 'open_task_run_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开任务调度。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_TASK_RUN_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开任务调度页面。')
      return
    case 'open_worldbook_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开世界书设置。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_WORLDBOOK_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开世界书设置。')
      return
    case 'open_preset_settings':
      if (!AGENT_OVERLAY_VIEWS.has(currentView.value)) {
        rejectWithMessage('当前阶段未显示圣女助手，无法打开预设设置。')
        return
      }
      showSettings.value = true
      dispatchSettingsBridgeEvent(AGENT_BRIDGE_OPEN_PRESET_SETTINGS_EVENT, action, payload)
      resolveWithMessage('已请求打开预设设置。')
      return
    case 'open_era_manager':
      showEraPackManager.value = true
      resolveWithMessage('已打开时代表管理。')
      return
    case 'open_map_manager':
      showMapPackManager.value = true
      resolveWithMessage('已打开地图包管理。')
      return
    case 'open_race_manager':
      showRacePackManager.value = true
      resolveWithMessage('已打开种族包管理。')
      return
    case 'open_story_editor': {
      const instance = await resolveGameMainAgentBridge('openStoryEditorForAgent')
      if (!instance) {
        if (isStoryEditorAlreadyVisible()) {
          resolveWithMessage('正文编辑器已处于打开状态。')
          return
        }
        rejectWithMessage('未找到可用的正文编辑器实例，请先回到主游戏正文界面后再试。')
        return
      }
      try {
        const message = await instance.openStoryEditorForAgent(payload)
        resolveWithMessage(message || '已打开正文编辑器。')
      } catch (error) {
        rejectWithMessage(error?.message || '打开正文编辑器失败。')
      }
      return
    }
    case 'edit_story_message': {
      const instance = await resolveGameMainAgentBridge('editStoryMessageForAgent')
      if (!instance) {
        rejectWithMessage('未找到可用的正文编辑能力，请先回到主游戏正文界面后再试。')
        return
      }
      try {
        const message = await instance.editStoryMessageForAgent(payload)
        resolveWithMessage(message || '已完成正文修改。')
      } catch (error) {
        rejectWithMessage(error?.message || '正文修改失败。')
      }
      return
    }
    case 'resend_story_message': {
      const instance = await resolveGameMainAgentBridge('resendStoryMessageForAgent')
      if (!instance) {
        rejectWithMessage('未找到可用的正文重发能力，请先回到主游戏正文界面后再试。')
        return
      }
      try {
        const message = await instance.resendStoryMessageForAgent(payload)
        resolveWithMessage(message || '已触发正文重发。')
      } catch (error) {
        rejectWithMessage(error?.message || '正文重发失败。')
      }
      return
    }
    case 'toggle_variable_system': {
      if (currentView.value !== 'multiplayer-game' && !isGameMainAgentContextAvailable()) {
        rejectWithMessage('未找到可用的变量系统上下文，请先回到主游戏正文界面后再试。')
        return
      }

      const nextEnabled = payload?.enabled !== undefined
        ? payload.enabled === true
        : !(store.config?.variableSystem?.enabled === true)

      if (!store.config.variableSystem) {
        store.config.variableSystem = {}
      }

      store.config.variableSystem.enabled = nextEnabled

      if (!Array.isArray(store.globalConfig.enabledTasks)) {
        store.globalConfig.enabledTasks = ['main']
      }

      if (nextEnabled) {
        if (!store.globalConfig.enabledTasks.includes('variable')) {
          store.globalConfig.enabledTasks.push('variable')
        }

        if (!Array.isArray(store.globalConfig.executionOrder) || store.globalConfig.executionOrder.length === 0) {
          store.globalConfig.executionOrder = [['main'], ['variable']]
        } else if (!store.globalConfig.executionOrder.flat().includes('variable')) {
          if (store.globalConfig.executionOrder.length > 1) {
            store.globalConfig.executionOrder[1].push('variable')
          } else {
            store.globalConfig.executionOrder.push(['variable'])
          }
        }
      } else {
        store.globalConfig.enabledTasks = store.globalConfig.enabledTasks.filter(task => task !== 'variable')
        if (Array.isArray(store.globalConfig.executionOrder)) {
          const nextOrder = store.globalConfig.executionOrder
            .map(step => (Array.isArray(step) ? step.filter(task => task !== 'variable') : []))
            .filter(step => step.length > 0)
          store.globalConfig.executionOrder = nextOrder.length > 0 ? nextOrder : [['main']]
        }
      }

      await store.saveGame()
      await store.saveGlobalData()

      resolveWithMessage(nextEnabled ? '已启用变量系统，并同步加入当前任务链。' : '已关闭变量系统，并从当前任务链中移除。', {
        enabled: nextEnabled
      })
      return
    }
    case 'update_task_order': {
      const rawOrder = Array.isArray(payload?.executionOrder) ? payload.executionOrder : null
      if (!rawOrder) {
        rejectWithMessage('缺少新的任务编排 executionOrder，无法更新。')
        return
      }

      const normalizedOrder = rawOrder
        .map(step => Array.isArray(step) ? step.map(task => String(task ?? '').trim()).filter(Boolean) : [])
        .filter(step => step.length > 0)

      store.globalConfig.executionOrder = normalizedOrder.length > 0 ? normalizedOrder : [['main']]

      if (Array.isArray(payload?.enabledTasks)) {
        const nextEnabledTasks = payload.enabledTasks.map(task => String(task ?? '').trim()).filter(Boolean)
        store.globalConfig.enabledTasks = nextEnabledTasks
        if (store.config?.variableSystem) {
          store.config.variableSystem.enabled = nextEnabledTasks.includes('variable')
        }
      }

      await store.saveGame()
      await store.saveGlobalData()

      resolveWithMessage('已更新任务编排。', {
        executionOrder: store.globalConfig.executionOrder
      })
      return
    }
    case 'read_worldbook_entries': {
      const packs = await store.getWorldInfoPacks()
      const currentPackIds = await store.getCurrentWorldInfoPackIds()
      const packId = normalizeAgentPayloadText(payload?.packId)
      const packName = normalizeAgentPayloadText(payload?.packName)
      const entryName = normalizeAgentPayloadText(payload?.entryName)
      const entryUid = normalizeAgentPayloadText(payload?.entryUid)

      // 如果指定了某个 pack
      let targetPacks = packs
      if (packId) targetPacks = packs.filter(p => p.id === packId)
      else if (packName) targetPacks = packs.filter(p => p.name === packName)

      // 如果指定了条目名或 uid，返回单个条目详情
      if (entryName || entryUid || Number.isInteger(payload?.entryIndex)) {
        for (const pack of targetPacks) {
          if (!Array.isArray(pack.entries)) continue
          const candidates = resolveWorldBookEntryCandidates(pack.entries, payload)
          if (candidates.length === 1) {
            const target = candidates[0]
            const entry = target.entry
            resolveWithMessage(`已找到世界书条目「${entry.comment || '未命名'}」的完整信息。`, {
              packId: pack.id,
              packName: pack.name,
              entry: {
                index: target.index,
                uid: entry.uid || '',
                comment: entry.comment || '',
                content: entry.content || '',
                enabled: entry.enabled !== false,
                keys: entry.key || entry.keys || entry.keywords || entry.keysStr || '',
                secondaryKeys: entry.keysecondary || entry.secondary_keys || entry.secondaryKeys || entry.secondaryKeysStr || '',
                excludeKeys: entry.exclude_key || entry.excludeKeys || entry.exclude_keys || entry.excludeKeysStr || '',
                constant: entry.constant === true,
                selective: entry.selective === true,
                order: entry.order ?? 100,
                position: entry.position ?? 0,
                depth: entry.depth ?? 4,
                probability: entry.probability ?? 100,
                excludeRecursion: entry.excludeRecursion === true,
                preventRecursion: entry.preventRecursion === true
              },
              summaryText: `条目 [${target.index}]「${entry.comment || '未命名'}」，关键词：${entry.key || entry.keys || entry.keywords || entry.keysStr || '(无/常驻)'}，位置：${entry.position === 0 ? 'Before Char' : entry.position === 1 ? 'After Char' : '@Depth ' + (entry.depth ?? 4)}，概率：${entry.probability ?? 100}%，${entry.constant ? '强制常驻' : '非常驻'}，${entry.enabled !== false ? '已启用' : '已禁用'}`
            })
            return
          }
          if (candidates.length > 1) {
            rejectWithMessage(`当前世界书读取目标不唯一，匹配到了多个条目：${candidates.slice(0, 12).map(item => `[${item.index}] ${item.entry?.comment || '未命名条目'}`).join('、')}。请优先使用 entryIndex 精确定位。`)
            return
          }
        }
        rejectWithMessage(`未找到名为「${entryName || entryUid || payload?.entryIndex || '?'}」的世界书条目。`)
        return
      }

      // 返回所有包及其条目摘要
      const packSummaries = targetPacks.map(pack => {
        const entries = Array.isArray(pack.entries) ? pack.entries : []
        const isActive = currentPackIds.includes(pack.id)
        return {
          packId: pack.id,
          packName: pack.name,
          isActive,
          entryCount: entries.length,
          entries: entries.map((entry, idx) => ({
            index: idx,
            uid: entry.uid || '',
            comment: entry.comment || `未命名条目${idx + 1}`,
            enabled: entry.enabled !== false,
            keys: entry.key || entry.keys || entry.keywords || entry.keysStr || '',
            secondaryKeys: entry.keysecondary || entry.secondary_keys || entry.secondaryKeys || entry.secondaryKeysStr || '',
            excludeKeys: entry.exclude_key || entry.excludeKeys || entry.exclude_keys || entry.excludeKeysStr || '',
            constant: entry.constant === true,
            selective: entry.selective === true,
            order: entry.order ?? 100,
            position: entry.position ?? 0,
            depth: entry.depth ?? 4,
            probability: entry.probability ?? 100,
            excludeRecursion: entry.excludeRecursion === true,
            preventRecursion: entry.preventRecursion === true,
            contentPreview: (entry.content || '').slice(0, 100) + ((entry.content || '').length > 100 ? '…' : '')
          }))
        }
      })

      const totalEntries = packSummaries.reduce((sum, p) => sum + p.entryCount, 0)
      const summaryLines = packSummaries.flatMap((packSummary) => {
        const header = `世界书「${packSummary.packName}」${packSummary.isActive ? '(已激活)' : '(未激活)'}：${packSummary.entryCount} 个条目`
        const entryLines = (Array.isArray(packSummary.entries) ? packSummary.entries : [])
          .slice(0, 30)
          .map((entry) => `  - [${entry.index}] ${entry.comment} | 关键词:${entry.keys || '(无/常驻)'}`)
        if ((packSummary.entries?.length || 0) > 30) {
          entryLines.push(`  - … 还有 ${packSummary.entries.length - 30} 个条目`)
        }
        return [header, ...entryLines]
      })

      resolveWithMessage(`已读取 ${packSummaries.length} 个世界书包，共 ${totalEntries} 个条目。`, {
        packs: packSummaries,
        summaryText: summaryLines.join('\n'),
        operationHint: '修改单个条目时，请使用 update_worldbook_entry，并优先在 payload 中带 entryIndex 或 entryName，例如：{"packName":"异界转生录v1.0","entryIndex":13,"newEntryName":"新的名字"}。批量修改多个条目时，请使用 update_worldbook_entries，并在 payload.entries 数组中逐条提供 entryIndex 或 entryName，例如：{"packName":"异界转生录v1.0","entries":[{"entryIndex":13,"newEntryName":"新的名字1"},{"entryIndex":14,"newEntryName":"新的名字2"}]}。如果没有明确字段，也可以在 payload 文本里直接写类似 “[13] 新条目14、[14] 新条目16”“名字叫新条目的条目”“就是这几个：[13]...” 这样的目标提示，系统会按编号/名称做正则与模糊匹配。'
      })
      return
    }
    case 'create_worldbook_entries': {
      const pack = await resolveWorldBookPackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的世界书包。')
        return
      }

      const entries = Array.isArray(payload?.entries)
        ? payload.entries.filter(item => item && typeof item === 'object')
        : []

      if (entries.length === 0) {
        rejectWithMessage('缺少可批量创建的世界书条目 entries。')
        return
      }

      if (!Array.isArray(pack.entries)) {
        pack.entries = []
      }

      const createdNames = []

      entries.forEach((item, index) => {
        const entryName = normalizeAgentPayloadText(
          item.entryName ?? item.comment ?? item.title,
          `新条目${pack.entries.length + index + 1}`
        )

        pack.entries.push({
          uid: `entry_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
          key: normalizeAgentListValue(item.keys ?? item.keywords),
          keysecondary: normalizeAgentListValue(item.secondaryKeys),
          exclude_key: normalizeAgentListValue(item.excludeKeys),
          content: normalizeAgentPayloadText(item.content, ''),
          comment: entryName,
          enabled: item.enabled !== false,
          constant: item.constant === true,
          selective: item.selective === true,
          order: Number.isFinite(Number(item.order)) ? Number(item.order) : 100,
          position: Number.isFinite(Number(item.position)) ? Number(item.position) : 0,
          depth: Number.isFinite(Number(item.depth)) ? Number(item.depth) : 4,
          probability: Number.isFinite(Number(item.probability)) ? Number(item.probability) : 100,
          excludeRecursion: item.excludeRecursion === true,
          preventRecursion: item.preventRecursion === true
        })

        createdNames.push(entryName)
      })

      await store.saveWorldInfoPack(pack)

      const currentPackIds = await store.getCurrentWorldInfoPackIds()
      if (!currentPackIds.includes(pack.id)) {
        await store.setCurrentWorldInfoPackIds([...currentPackIds, pack.id])
      }

      resolveWithMessage(`已在世界书「${pack.name}」中新建 ${createdNames.length} 个条目。`, {
        packId: pack.id,
        entryNames: createdNames
      })
      return
    }
    case 'create_worldbook_entry': {
      const pack = await resolveWorldBookPackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的世界书包。')
        return
      }

      if (!Array.isArray(pack.entries)) {
        pack.entries = []
      }

      const entryName = normalizeAgentPayloadText(payload.entryName, '新条目')
      pack.entries.push({
        uid: `entry_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`,
        key: normalizeAgentListValue(payload.keys),
        keysecondary: normalizeAgentListValue(payload.secondaryKeys),
        exclude_key: normalizeAgentListValue(payload.excludeKeys),
        content: normalizeAgentPayloadText(payload.content, ''),
        comment: entryName,
        enabled: payload.enabled !== false,
        constant: payload.constant === true,
        selective: payload.selective === true,
        order: Number.isFinite(Number(payload.order)) ? Number(payload.order) : 100,
        position: Number.isFinite(Number(payload.position)) ? Number(payload.position) : 0,
        depth: Number.isFinite(Number(payload.depth)) ? Number(payload.depth) : 4,
        probability: Number.isFinite(Number(payload.probability)) ? Number(payload.probability) : 100,
        excludeRecursion: payload.excludeRecursion === true,
        preventRecursion: payload.preventRecursion === true
      })

      await store.saveWorldInfoPack(pack)

      const currentPackIds = await store.getCurrentWorldInfoPackIds()
      if (!currentPackIds.includes(pack.id)) {
        await store.setCurrentWorldInfoPackIds([...currentPackIds, pack.id])
      }

      resolveWithMessage(`已在世界书「${pack.name}」中新建条目「${entryName}」。`, {
        packId: pack.id,
        entryName
      })
      return
    }
    case 'update_worldbook_entry': {
      const pack = await resolveWorldBookPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.entries)) {
        rejectWithMessage('未找到可编辑的世界书包。')
        return
      }

      const locatorCandidates = resolveWorldBookEntryCandidates(pack.entries, payload)
      const targetCandidate = locatorCandidates.length === 1 ? locatorCandidates[0] : null
      const targetEntry = targetCandidate?.entry || null
      const entryUid = normalizeAgentPayloadText(payload?.entryUid)
      const entryName = normalizeAgentPayloadText(payload?.entryName ?? payload?.name ?? payload?.title ?? payload?.comment)

      if (!targetEntry) {
        const availableNames = pack.entries
          .slice(0, 20)
          .map((entry, idx) => `[${idx}] ${entry?.comment || '未命名条目'}`)
          .join('、')

        if (locatorCandidates.length > 1) {
          const candidateSummary = locatorCandidates
            .slice(0, 12)
            .map((item) => `[${item.index}] ${item.entry?.comment || '未命名条目'}`)
            .join('、')
          rejectWithMessage(`当前修改目标不唯一，匹配到了多个世界书条目：${candidateSummary}。请优先使用 entryIndex 精确定位。`)
          return
        }

        rejectWithMessage(`未找到要修改的世界书条目「${entryName || entryUid || '?'}」。当前世界书「${pack.name}」中的条目：${availableNames || '(无条目)'}`)
        return
      }

      const updatedFields = []

      if (payload.newEntryName !== undefined) {
        targetEntry.comment = normalizeAgentPayloadText(payload.newEntryName, targetEntry.comment)
        updatedFields.push('条目名称')
      }
      if (payload.content !== undefined) {
        targetEntry.content = String(payload.content ?? '')
        updatedFields.push('内容')
      }
      if (payload.keys !== undefined) {
        targetEntry.key = normalizeAgentListValue(payload.keys)
        targetEntry.keys = undefined
        targetEntry.keywords = undefined
        updatedFields.push('主要关键字')
      }
      if (payload.secondaryKeys !== undefined) {
        targetEntry.keysecondary = normalizeAgentListValue(payload.secondaryKeys)
        targetEntry.secondary_keys = undefined
        targetEntry.secondaryKeys = undefined
        updatedFields.push('逻辑关键字(且/And)')
      }
      if (payload.excludeKeys !== undefined) {
        targetEntry.exclude_key = normalizeAgentListValue(payload.excludeKeys)
        targetEntry.excludeKeys = undefined
        targetEntry.exclude_keys = undefined
        updatedFields.push('排除关键字(非/Not)')
      }
      if (payload.enabled !== undefined) {
        targetEntry.enabled = payload.enabled === true
        updatedFields.push('启用状态')
      }
      if (payload.constant !== undefined) {
        targetEntry.constant = payload.constant === true
        updatedFields.push('强制常驻(Constant)')
      }
      if (payload.selective !== undefined) {
        targetEntry.selective = payload.selective === true
        updatedFields.push('选择性(Selective)')
      }
      if (payload.order !== undefined && Number.isFinite(Number(payload.order))) {
        targetEntry.order = Number(payload.order)
        updatedFields.push('插入顺序(Order)')
      }
      if (payload.position !== undefined && Number.isFinite(Number(payload.position))) {
        targetEntry.position = Number(payload.position)
        updatedFields.push('位置(Position)')
      }
      if (payload.depth !== undefined && Number.isFinite(Number(payload.depth))) {
        targetEntry.depth = Number(payload.depth)
        updatedFields.push('深度(Depth)')
      }
      if (payload.probability !== undefined && Number.isFinite(Number(payload.probability))) {
        targetEntry.probability = Math.max(0, Math.min(100, Number(payload.probability)))
        updatedFields.push('概率(%)')
      }
      if (payload.excludeRecursion !== undefined) {
        targetEntry.excludeRecursion = payload.excludeRecursion === true
        updatedFields.push('不可递归(Non-Recursable)')
      }
      if (payload.preventRecursion !== undefined) {
        targetEntry.preventRecursion = payload.preventRecursion === true
        updatedFields.push('防止进一步递归(Prevent Recursion)')
      }

      await store.saveWorldInfoPack(pack)

      const fieldSummary = updatedFields.length > 0 ? `已更新字段：${updatedFields.join('、')}` : '未检测到字段变化'
      resolveWithMessage(`已更新世界书「${pack.name}」中的条目「${targetEntry.comment || entryName || '未命名条目'}」。${fieldSummary}`, {
        packId: pack.id,
        updatedFields
      })
      return
    }
    case 'update_worldbook_entries': {
      const pack = await resolveWorldBookPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.entries)) {
        rejectWithMessage('未找到可编辑的世界书包。')
        return
      }

      let updates = Array.isArray(payload?.entries)
        ? payload.entries.filter(item => item && typeof item === 'object')
        : []

      if (updates.length === 0) {
        const inferredTargets = resolveWorldBookEntryCandidates(pack.entries, payload)
        const sharedUpdate = payload && typeof payload === 'object' ? payload : {}
        if (inferredTargets.length > 0) {
          updates = inferredTargets.map((item) => ({
            entryIndex: item.index,
            entryName: item.entry?.comment || '',
            newEntryName: sharedUpdate.newEntryName,
            content: sharedUpdate.content,
            keys: sharedUpdate.keys,
            secondaryKeys: sharedUpdate.secondaryKeys,
            excludeKeys: sharedUpdate.excludeKeys,
            enabled: sharedUpdate.enabled,
            constant: sharedUpdate.constant,
            selective: sharedUpdate.selective,
            order: sharedUpdate.order,
            position: sharedUpdate.position,
            depth: sharedUpdate.depth,
            probability: sharedUpdate.probability,
            excludeRecursion: sharedUpdate.excludeRecursion,
            preventRecursion: sharedUpdate.preventRecursion
          }))
        }
      }

      if (updates.length === 0) {
        rejectWithMessage('缺少可批量修改的世界书条目 entries 数组，且未能从 payload 文本中用正则/模糊匹配提取到目标条目。请提供 entryIndex、entryName，或像 “[13] 新条目14、[14] 新条目16” 这样的目标列表。')
        return
      }

      const results = []

      for (const updateItem of updates) {
        const itemName = normalizeAgentPayloadText(updateItem.entryName ?? updateItem.name ?? updateItem.title ?? updateItem.comment)
        const locatorCandidates = resolveWorldBookEntryCandidates(pack.entries, updateItem)
        const targetCandidate = locatorCandidates.length === 1 ? locatorCandidates[0] : null
        const targetEntry = targetCandidate?.entry || null

        if (!targetEntry) {
          if (locatorCandidates.length > 1) {
            results.push({
              entryName: itemName || '?',
              success: false,
              reason: `匹配到多个候选：${locatorCandidates.slice(0, 8).map(item => `[${item.index}] ${item.entry?.comment || '未命名条目'}`).join('、')}`
            })
          } else {
            results.push({ entryName: itemName || '?', success: false, reason: '未找到' })
          }
          continue
        }

        const fields = []
        if (updateItem.newEntryName !== undefined) { targetEntry.comment = normalizeAgentPayloadText(updateItem.newEntryName, targetEntry.comment); fields.push('名称') }
        if (updateItem.content !== undefined) { targetEntry.content = String(updateItem.content ?? ''); fields.push('内容') }
        if (updateItem.keys !== undefined) { targetEntry.key = normalizeAgentListValue(updateItem.keys); targetEntry.keys = undefined; targetEntry.keywords = undefined; fields.push('关键字') }
        if (updateItem.secondaryKeys !== undefined) { targetEntry.keysecondary = normalizeAgentListValue(updateItem.secondaryKeys); targetEntry.secondary_keys = undefined; targetEntry.secondaryKeys = undefined; fields.push('逻辑关键字') }
        if (updateItem.excludeKeys !== undefined) { targetEntry.exclude_key = normalizeAgentListValue(updateItem.excludeKeys); targetEntry.excludeKeys = undefined; targetEntry.exclude_keys = undefined; fields.push('排除关键字') }
        if (updateItem.enabled !== undefined) { targetEntry.enabled = updateItem.enabled === true; fields.push('启用') }
        if (updateItem.constant !== undefined) { targetEntry.constant = updateItem.constant === true; fields.push('常驻') }
        if (updateItem.selective !== undefined) { targetEntry.selective = updateItem.selective === true; fields.push('选择性') }
        if (updateItem.order !== undefined && Number.isFinite(Number(updateItem.order))) { targetEntry.order = Number(updateItem.order); fields.push('顺序') }
        if (updateItem.position !== undefined && Number.isFinite(Number(updateItem.position))) { targetEntry.position = Number(updateItem.position); fields.push('位置') }
        if (updateItem.depth !== undefined && Number.isFinite(Number(updateItem.depth))) { targetEntry.depth = Number(updateItem.depth); fields.push('深度') }
        if (updateItem.probability !== undefined && Number.isFinite(Number(updateItem.probability))) { targetEntry.probability = Math.max(0, Math.min(100, Number(updateItem.probability))); fields.push('概率') }
        if (updateItem.excludeRecursion !== undefined) { targetEntry.excludeRecursion = updateItem.excludeRecursion === true; fields.push('不可递归') }
        if (updateItem.preventRecursion !== undefined) { targetEntry.preventRecursion = updateItem.preventRecursion === true; fields.push('防递归') }

        results.push({ entryName: targetEntry.comment || itemName, success: true, updatedFields: fields })
      }

      await store.saveWorldInfoPack(pack)

      const successCount = results.filter(r => r.success).length
      const failCount = results.filter(r => !r.success).length
      const summaryParts = results.map(r => r.success
        ? `✓「${r.entryName}」更新了${r.updatedFields.join('、')}`
        : `✗「${r.entryName}」${r.reason}`
      )

      resolveWithMessage(`批量修改完成：${successCount} 成功，${failCount} 失败。\n${summaryParts.join('\n')}`, {
        packId: pack.id,
        results
      })
      return
    }
    case 'delete_worldbook_entry': {
      const pack = await resolveWorldBookPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.entries)) {
        rejectWithMessage('未找到可编辑的世界书包。')
        return
      }

      const entryUid = normalizeAgentPayloadText(payload?.entryUid)
      const entryName = normalizeAgentPayloadText(payload?.entryName ?? payload?.name ?? payload?.title ?? payload?.comment)
      const locatorCandidates = resolveWorldBookEntryCandidates(pack.entries, payload)
      const targetCandidate = locatorCandidates.length === 1 ? locatorCandidates[0] : null
      const targetIndex = Number.isInteger(targetCandidate?.index) ? targetCandidate.index : -1

      if (targetIndex < 0) {
        const availableNames = pack.entries
          .slice(0, 20)
          .map((entry, idx) => `[${idx}] ${entry?.comment || '未命名条目'}`)
          .join('、')

        if (locatorCandidates.length > 1) {
          const candidateSummary = locatorCandidates
            .slice(0, 12)
            .map((item) => `[${item.index}] ${item.entry?.comment || '未命名条目'}`)
            .join('、')
          rejectWithMessage(`当前删除目标不唯一，匹配到了多个世界书条目：${candidateSummary}。请优先使用 entryIndex 精确定位。`)
          return
        }

        rejectWithMessage(`未找到要删除的世界书条目「${entryName || entryUid || '?'}」。当前世界书「${pack.name}」中的条目：${availableNames || '(无条目)'}`)
        return
      }

      const deletedEntry = pack.entries[targetIndex]
      const deletedName = deletedEntry?.comment || entryName || '未命名条目'
      pack.entries.splice(targetIndex, 1)

      await store.saveWorldInfoPack(pack)

      resolveWithMessage(`已从世界书「${pack.name}」中删除条目「${deletedName}」。`, {
        packId: pack.id,
        deletedEntryName: deletedName
      })
      return
    }
    case 'create_preset_entries': {
      const pack = await resolvePresetPackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的预设包。')
        return
      }

      const entries = Array.isArray(payload?.entries)
        ? payload.entries.filter(item => item && typeof item === 'object')
        : []

      if (entries.length === 0) {
        rejectWithMessage('缺少可批量创建的预设条目 entries。')
        return
      }

      if (!Array.isArray(pack.prompts)) {
        pack.prompts = []
      }

      const createdNames = []

      entries.forEach((item, index) => {
        const entryName = normalizeAgentPayloadText(
          item.entryName ?? item.name ?? item.title,
          `新提示词${pack.prompts.length + index + 1}`
        )

        pack.prompts.push({
          name: entryName,
          role: normalizeAgentPayloadText(item.role, 'system'),
          content: normalizeAgentPayloadText(item.content, ''),
          injection_position: Number.isFinite(Number(item.injectionPosition)) ? Number(item.injectionPosition) : 0,
          injection_depth: Number.isFinite(Number(item.injectionDepth)) ? Number(item.injectionDepth) : 0,
          enabled: item.enabled !== false
        })

        createdNames.push(entryName)
      })

      await store.savePresetPack(pack)

      resolveWithMessage(`已在预设「${pack.name}」中新建 ${createdNames.length} 个提示词。`, {
        packId: pack.id,
        entryNames: createdNames
      })
      return
    }
    case 'create_preset_entry': {
      const pack = await resolvePresetPackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的预设包。')
        return
      }

      if (!Array.isArray(pack.prompts)) {
        pack.prompts = []
      }

      const entryName = normalizeAgentPayloadText(payload.entryName, '新提示词')
      pack.prompts.push({
        name: entryName,
        role: normalizeAgentPayloadText(payload.role, 'system'),
        content: normalizeAgentPayloadText(payload.content, ''),
        injection_position: Number.isFinite(Number(payload.injectionPosition)) ? Number(payload.injectionPosition) : 0,
        injection_depth: Number.isFinite(Number(payload.injectionDepth)) ? Number(payload.injectionDepth) : 0,
        enabled: payload.enabled !== false
      })

      await store.savePresetPack(pack)

      resolveWithMessage(`已在预设「${pack.name}」中新建提示词「${entryName}」。`, {
        packId: pack.id,
        entryName
      })
      return
    }
    case 'read_preset_entries': {
      const packs = await store.getPresetPacks()
      const packId = normalizeAgentPayloadText(payload?.packId)
      const packName = normalizeAgentPayloadText(payload?.packName)
      const entryName = normalizeAgentPayloadText(payload?.entryName ?? payload?.name ?? payload?.title ?? payload?.comment)

      let targetPacks = packs
      if (packId) targetPacks = packs.filter(p => p.id === packId)
      else if (packName) targetPacks = packs.filter(p => p.name === packName)

      if (entryName || Number.isInteger(payload?.entryIndex)) {
        for (const pack of targetPacks) {
          if (!Array.isArray(pack.prompts)) continue
          const candidates = resolvePresetPromptCandidates(pack.prompts, payload)
          if (candidates.length === 1) {
            const target = candidates[0]
            const prompt = target.prompt
            resolveWithMessage(`已找到预设提示词「${prompt.name || '未命名'}」的完整信息。`, {
              packId: pack.id,
              packName: pack.name,
              entry: {
                index: target.index,
                name: prompt.name || '',
                role: prompt.role || 'system',
                content: prompt.content || '',
                injectionPosition: prompt.injection_position ?? 0,
                injectionDepth: prompt.injection_depth ?? 0,
                enabled: prompt.enabled !== false
              },
              summaryText: `预设「${pack.name}」中的提示词 [${target.index}] ${prompt.name || '未命名'} | role:${prompt.role || 'system'} | depth:${prompt.injection_depth ?? 0} | ${prompt.enabled !== false ? '已启用' : '已禁用'}`,
              operationHint: '修改单个预设提示词时，请使用 update_preset_entry，并优先在 payload 中带 entryIndex 或 entryName，例如：{"packName":"预设包名","entryIndex":3,"newEntryName":"新的提示词名"}。如果没有明确字段，也可以在 payload 文本里直接写类似 “[3] 提示词名称”“第3条提示词”“名字叫某某的提示词”，系统会按编号/名称做正则与模糊匹配；当读取结果里已有 [3] 提示词名称 这种格式时，优先直接使用 entryIndex。'
            })
            return
          }
          if (candidates.length > 1) {
            rejectWithMessage(`当前预设读取目标不唯一，匹配到了多个提示词：${candidates.slice(0, 12).map(item => `[${item.index}] ${item.prompt?.name || '未命名提示词'}`).join('、')}。请优先使用 entryIndex 精确定位。`)
            return
          }
        }
        rejectWithMessage(`未找到名为「${entryName || payload?.entryIndex || '?'}」的预设提示词。`)
        return
      }

      const packSummaries = targetPacks.map(pack => {
        const prompts = Array.isArray(pack.prompts) ? pack.prompts : []
        return {
          packId: pack.id,
          packName: pack.name,
          entryCount: prompts.length,
          entries: prompts.map((prompt, idx) => ({
            index: idx,
            name: prompt.name || `未命名提示词${idx + 1}`,
            role: prompt.role || 'system',
            injectionPosition: prompt.injection_position ?? 0,
            injectionDepth: prompt.injection_depth ?? 0,
            enabled: prompt.enabled !== false,
            contentPreview: (prompt.content || '').slice(0, 100) + ((prompt.content || '').length > 100 ? '…' : '')
          }))
        }
      })

      const totalEntries = packSummaries.reduce((sum, p) => sum + p.entryCount, 0)
      const summaryLines = packSummaries.flatMap((packSummary) => {
        const header = `预设「${packSummary.packName}」：${packSummary.entryCount} 个提示词`
        const entryLines = (Array.isArray(packSummary.entries) ? packSummary.entries : [])
          .slice(0, 30)
          .map((entry) => `  - [${entry.index}] ${entry.name} | role:${entry.role} | depth:${entry.injectionDepth}`)
        if ((packSummary.entries?.length || 0) > 30) {
          entryLines.push(`  - … 还有 ${packSummary.entries.length - 30} 个提示词`)
        }
        return [header, ...entryLines]
      })

      resolveWithMessage(`已读取 ${packSummaries.length} 个预设包，共 ${totalEntries} 个提示词。`, {
        packs: packSummaries,
        summaryText: summaryLines.join('\n'),
        operationHint: '修改单个预设提示词时，请使用 update_preset_entry，并在 payload 中带 entryIndex 或 entryName，例如：{"packName":"预设包名","entryIndex":3,"newEntryName":"新的提示词名"}。当读取结果中已经给出 [3] 提示词名称 这种格式时，优先直接使用 entryIndex，而不是只写模糊名称。'
      })
      return
    }
    case 'update_preset_entry': {
      const pack = await resolvePresetPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.prompts)) {
        rejectWithMessage('未找到可编辑的预设包。')
        return
      }

      const locatorCandidates = resolvePresetPromptCandidates(pack.prompts, payload)
      const targetCandidate = locatorCandidates.length === 1 ? locatorCandidates[0] : null
      const targetPrompt = targetCandidate?.prompt || null
      const entryName = normalizeAgentPayloadText(payload?.entryName ?? payload?.name ?? payload?.title ?? payload?.comment)

      if (!targetPrompt) {
        const availableNames = pack.prompts
          .slice(0, 20)
          .map((prompt, idx) => `[${idx}] ${prompt?.name || '未命名提示词'}`)
          .join('、')

        if (locatorCandidates.length > 1) {
          const candidateSummary = locatorCandidates
            .slice(0, 12)
            .map((item) => `[${item.index}] ${item.prompt?.name || '未命名提示词'}`)
            .join('、')
          rejectWithMessage(`当前预设修改目标不唯一，匹配到了多个提示词：${candidateSummary}。请优先使用 entryIndex 精确定位。`)
          return
        }

        rejectWithMessage(`未找到要修改的预设提示词「${entryName || '?'}」。当前预设「${pack.name}」中的提示词：${availableNames || '(无条目)'}`)
        return
      }

      const updatedFields = []
      if (payload.newEntryName !== undefined) {
        targetPrompt.name = normalizeAgentPayloadText(payload.newEntryName, targetPrompt.name)
        updatedFields.push('名称')
      }
      if (payload.role !== undefined) {
        targetPrompt.role = normalizeAgentPayloadText(payload.role, targetPrompt.role || 'system')
        updatedFields.push('角色')
      }
      if (payload.content !== undefined) {
        targetPrompt.content = String(payload.content ?? '')
        updatedFields.push('内容')
      }
      if (payload.enabled !== undefined) {
        targetPrompt.enabled = payload.enabled === true
        updatedFields.push('启用状态')
      }

      await store.savePresetPack(pack)

      const fieldSummary = updatedFields.length > 0 ? `已更新字段：${updatedFields.join('、')}` : '未检测到字段变化'
      resolveWithMessage(`已更新预设「${pack.name}」中的提示词「${targetPrompt.name}」。${fieldSummary}`, {
        packId: pack.id,
        updatedFields
      })
      return
    }
    case 'delete_preset_entry': {
      const pack = await resolvePresetPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.prompts)) {
        rejectWithMessage('未找到可编辑的预设包。')
        return
      }

      const locatorCandidates = resolvePresetPromptCandidates(pack.prompts, payload)
      const targetCandidate = locatorCandidates.length === 1 ? locatorCandidates[0] : null
      const entryName = normalizeAgentPayloadText(payload?.entryName ?? payload?.name ?? payload?.title ?? payload?.comment)

      if (!targetCandidate) {
        const availableNames = pack.prompts
          .slice(0, 20)
          .map((prompt, idx) => `[${idx}] ${prompt?.name || '未命名提示词'}`)
          .join('、')

        if (locatorCandidates.length > 1) {
          const candidateSummary = locatorCandidates
            .slice(0, 12)
            .map((item) => `[${item.index}] ${item.prompt?.name || '未命名提示词'}`)
            .join('、')
          rejectWithMessage(`当前预设删除目标不唯一，匹配到了多个提示词：${candidateSummary}。请优先使用 entryIndex 精确定位。`)
          return
        }

        rejectWithMessage(`未找到要删除的预设提示词「${entryName || '?'}」。当前预设「${pack.name}」中的提示词：${availableNames || '(无条目)'}`)
        return
      }

      const deletedPrompt = pack.prompts[targetCandidate.index]
      const deletedName = deletedPrompt?.name || entryName || '未命名提示词'
      pack.prompts.splice(targetCandidate.index, 1)

      await store.savePresetPack(pack)

      resolveWithMessage(`已从预设「${pack.name}」中删除提示词「${deletedName}」。`, {
        packId: pack.id,
        deletedEntryName: deletedName
      })
      return
    }
    case 'read_preset_regex_entries': {
      const packs = await store.getPresetPacks()
      const packId = normalizeAgentPayloadText(payload?.packId)
      const packName = normalizeAgentPayloadText(payload?.packName)

      let targetPacks = packs
      if (packId) targetPacks = packs.filter(p => p.id === packId)
      else if (packName) targetPacks = packs.filter(p => p.name === packName)

      const regexIndex = Number.isInteger(Number(payload?.regexIndex)) ? Number(payload.regexIndex) : -1
      const scriptName = normalizeAgentPayloadText(payload?.scriptName)

      // 如果指定了具体正则，返回单条详情
      if (scriptName || regexIndex >= 0) {
        for (const pack of targetPacks) {
          const scripts = Array.isArray(pack.regex_scripts) ? pack.regex_scripts : []
          if (scripts.length === 0) continue

          let target = null
          let targetIdx = -1
          if (regexIndex >= 0 && regexIndex < scripts.length) {
            target = scripts[regexIndex]
            targetIdx = regexIndex
          } else if (scriptName) {
            const lowerName = scriptName.toLowerCase()
            targetIdx = scripts.findIndex(s => (s.scriptName || '').toLowerCase() === lowerName)
            if (targetIdx >= 0) target = scripts[targetIdx]
          }

          if (target) {
            resolveWithMessage(`已找到预设「${pack.name}」中的正则脚本 [${targetIdx}]「${target.scriptName || '未命名'}」的完整信息。`, {
              packId: pack.id,
              packName: pack.name,
              regexEntry: {
                index: targetIdx,
                scriptName: target.scriptName || '',
                findRegex: target.findRegex || '',
                replaceString: target.replaceString || '',
                placement: target.placement || [2],
                disabled: target.disabled === true,
                markdownOnly: target.markdownOnly === true,
                promptOnly: target.promptOnly === true,
                runOnEdit: target.runOnEdit === true,
                minDepth: target.minDepth ?? null,
                maxDepth: target.maxDepth ?? null
              },
              summaryText: `预设「${pack.name}」中的正则 [${targetIdx}] ${target.scriptName || '未命名'} | 匹配:${(target.findRegex || '').slice(0, 30)} | ${target.disabled ? '已禁用' : '已启用'}`,
              operationHint: '修改正则脚本时，请使用 update_preset_regex_entry，并在 payload 中带 regexIndex 或 scriptName。'
            })
            return
          }
        }
        rejectWithMessage(`未找到名为「${scriptName || regexIndex}」的正则脚本。`)
        return
      }

      // 返回正则列表概览
      const packSummaries = targetPacks.map(pack => {
        const scripts = Array.isArray(pack.regex_scripts) ? pack.regex_scripts : []
        return {
          packId: pack.id,
          packName: pack.name,
          regexCount: scripts.length,
          regexEntries: scripts.map((script, idx) => ({
            index: idx,
            scriptName: script.scriptName || `Regex ${idx + 1}`,
            findRegex: (script.findRegex || '').slice(0, 60) + ((script.findRegex || '').length > 60 ? '…' : ''),
            replaceString: (script.replaceString || '').slice(0, 60) + ((script.replaceString || '').length > 60 ? '…' : ''),
            placement: script.placement || [2],
            disabled: script.disabled === true,
            promptOnly: script.promptOnly === true,
            markdownOnly: script.markdownOnly === true
          }))
        }
      })

      const totalRegex = packSummaries.reduce((sum, p) => sum + p.regexCount, 0)
      const summaryLines = packSummaries.flatMap((packSummary) => {
        const header = `预设「${packSummary.packName}」：${packSummary.regexCount} 个正则脚本`
        const entryLines = (Array.isArray(packSummary.regexEntries) ? packSummary.regexEntries : [])
          .slice(0, 30)
          .map((entry) => `  - [${entry.index}] ${entry.scriptName} | /${entry.findRegex}/ | ${entry.disabled ? '禁用' : '启用'}${entry.promptOnly ? ' | 仅Prompt' : ''}${entry.markdownOnly ? ' | 仅MD' : ''}`)
        if ((packSummary.regexEntries?.length || 0) > 30) {
          entryLines.push(`  - … 还有 ${packSummary.regexEntries.length - 30} 个正则`)
        }
        return [header, ...entryLines]
      })

      resolveWithMessage(`已读取 ${packSummaries.length} 个预设包，共 ${totalRegex} 个正则脚本。`, {
        packs: packSummaries,
        summaryText: summaryLines.join('\n'),
        operationHint: '修改正则脚本时，请使用 update_preset_regex_entry，并在 payload 中带 regexIndex 或 scriptName。新建正则使用 create_preset_regex_entry，删除使用 delete_preset_regex_entry。'
      })
      return
    }
    case 'create_preset_regex_entry': {
      const pack = await resolvePresetPackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的预设包。')
        return
      }

      if (!Array.isArray(pack.regex_scripts)) {
        pack.regex_scripts = []
      }

      const scriptName = normalizeAgentPayloadText(payload.scriptName, `Regex ${pack.regex_scripts.length + 1}`)
      const findRegex = normalizeAgentPayloadText(payload.findRegex, '')
      const replaceString = String(payload.replaceString ?? '')

      const rawPlacement = Array.isArray(payload.placement)
        ? payload.placement.map(v => Number(v)).filter(v => Number.isFinite(v))
        : [2]
      const placement = rawPlacement.length > 0 ? [...new Set(rawPlacement)] : [2]

      pack.regex_scripts.push({
        id: store.generateId(),
        scriptName,
        findRegex,
        replaceString,
        trimStrings: Array.isArray(payload.trimStrings) ? payload.trimStrings : [],
        placement,
        disabled: payload.disabled === true,
        markdownOnly: payload.markdownOnly === true,
        promptOnly: payload.promptOnly === true,
        runOnEdit: payload.runOnEdit === true,
        substituteRegex: 0,
        minDepth: payload.minDepth ?? null,
        maxDepth: payload.maxDepth ?? null
      })

      await store.savePresetPack(pack)

      resolveWithMessage(`已在预设「${pack.name}」中新建正则脚本「${scriptName}」。`, {
        packId: pack.id,
        scriptName,
        regexIndex: pack.regex_scripts.length - 1
      })
      return
    }
    case 'update_preset_regex_entry': {
      const pack = await resolvePresetPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.regex_scripts)) {
        rejectWithMessage('未找到可编辑的预设包。')
        return
      }

      const scripts = pack.regex_scripts
      const regexIndex = Number.isInteger(Number(payload?.regexIndex)) ? Number(payload.regexIndex) : -1
      const scriptName = normalizeAgentPayloadText(payload?.scriptName)

      let target = null
      let targetIdx = -1

      if (regexIndex >= 0 && regexIndex < scripts.length) {
        target = scripts[regexIndex]
        targetIdx = regexIndex
      } else if (scriptName) {
        const lowerName = scriptName.toLowerCase()
        targetIdx = scripts.findIndex(s => (s.scriptName || '').toLowerCase() === lowerName)
        if (targetIdx >= 0) target = scripts[targetIdx]
      }

      if (!target) {
        const availableNames = scripts
          .slice(0, 20)
          .map((s, idx) => `[${idx}] ${s.scriptName || '未命名正则'}`)
          .join('、')
        rejectWithMessage(`未找到要修改的正则脚本「${scriptName || regexIndex}」。当前预设「${pack.name}」中的正则：${availableNames || '(无正则)'}`)
        return
      }

      const updatedFields = []
      if (payload.newScriptName !== undefined) {
        target.scriptName = normalizeAgentPayloadText(payload.newScriptName, target.scriptName)
        updatedFields.push('名称')
      }
      if (payload.findRegex !== undefined) {
        target.findRegex = String(payload.findRegex ?? '')
        updatedFields.push('匹配规则')
      }
      if (payload.replaceString !== undefined) {
        target.replaceString = String(payload.replaceString ?? '')
        updatedFields.push('替换内容')
      }
      if (payload.placement !== undefined && Array.isArray(payload.placement)) {
        const rawPlacement = payload.placement.map(v => Number(v)).filter(v => Number.isFinite(v))
        target.placement = rawPlacement.length > 0 ? [...new Set(rawPlacement)] : target.placement
        updatedFields.push('位置')
      }
      if (payload.disabled !== undefined) {
        target.disabled = payload.disabled === true
        updatedFields.push('禁用状态')
      }
      if (payload.enabled !== undefined) {
        target.disabled = payload.enabled === false
        updatedFields.push('启用状态')
      }
      if (payload.markdownOnly !== undefined) {
        target.markdownOnly = payload.markdownOnly === true
        updatedFields.push('仅Markdown')
      }
      if (payload.promptOnly !== undefined) {
        target.promptOnly = payload.promptOnly === true
        updatedFields.push('仅Prompt')
      }
      if (payload.runOnEdit !== undefined) {
        target.runOnEdit = payload.runOnEdit === true
        updatedFields.push('编辑时运行')
      }
      if (payload.minDepth !== undefined) {
        target.minDepth = payload.minDepth
        updatedFields.push('最小深度')
      }
      if (payload.maxDepth !== undefined) {
        target.maxDepth = payload.maxDepth
        updatedFields.push('最大深度')
      }

      await store.savePresetPack(pack)

      const fieldSummary = updatedFields.length > 0 ? `已更新字段：${updatedFields.join('、')}` : '未检测到字段变化'
      resolveWithMessage(`已更新预设「${pack.name}」中的正则脚本「${target.scriptName}」。${fieldSummary}`, {
        packId: pack.id,
        regexIndex: targetIdx,
        updatedFields
      })
      return
    }
    case 'delete_preset_regex_entry': {
      const pack = await resolvePresetPackForAction(payload, false)
      if (!pack || !Array.isArray(pack.regex_scripts)) {
        rejectWithMessage('未找到可编辑的预设包。')
        return
      }

      const scripts = pack.regex_scripts
      const regexIndex = Number.isInteger(Number(payload?.regexIndex)) ? Number(payload.regexIndex) : -1
      const scriptName = normalizeAgentPayloadText(payload?.scriptName)

      let targetIdx = -1

      if (regexIndex >= 0 && regexIndex < scripts.length) {
        targetIdx = regexIndex
      } else if (scriptName) {
        const lowerName = scriptName.toLowerCase()
        targetIdx = scripts.findIndex(s => (s.scriptName || '').toLowerCase() === lowerName)
      }

      if (targetIdx < 0) {
        const availableNames = scripts
          .slice(0, 20)
          .map((s, idx) => `[${idx}] ${s.scriptName || '未命名正则'}`)
          .join('、')
        rejectWithMessage(`未找到要删除的正则脚本「${scriptName || regexIndex}」。当前预设「${pack.name}」中的正则：${availableNames || '(无正则)'}`)
        return
      }

      const deletedScript = scripts[targetIdx]
      const deletedName = deletedScript?.scriptName || scriptName || '未命名正则'
      scripts.splice(targetIdx, 1)

      await store.savePresetPack(pack)

      resolveWithMessage(`已从预设「${pack.name}」中删除正则脚本「${deletedName}」。`, {
        packId: pack.id,
        deletedScriptName: deletedName
      })
      return
    }
    case 'create_era_entry': {
      const pack = await resolveEraPackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的时代表。')
        return
      }

      if (!Array.isArray(pack.eras)) {
        pack.eras = []
      }

      const eraName = normalizeAgentPayloadText(payload.eraName, '新时代')
      pack.eras.push({
        id: store.generateId(),
        name: eraName,
        nameEn: normalizeAgentPayloadText(payload.nameEn, eraName.toUpperCase()),
        icon: normalizeAgentPayloadText(payload.icon, 'fas fa-clock'),
        type: normalizeAgentPayloadText(payload.type, '自定义'),
        typeColor: normalizeAgentPayloadText(payload.typeColor, '#d4a853'),
        brief: normalizeAgentPayloadText(payload.brief, '由 Agent 创建的时代条目'),
        description: normalizeAgentPayloadText(payload.description, ''),
        effect: normalizeAgentPayloadText(payload.effect, ''),
        traitsText: normalizeAgentPayloadText(payload.traitsText, '')
      })

      await store.saveEraPack(pack)

      resolveWithMessage(`已在时代表「${pack.name}」中新建时代「${eraName}」。`, {
        packId: pack.id,
        eraName
      })
      return
    }
    case 'create_race_entry': {
      const pack = await resolveRacePackForAction(payload, true)
      if (!pack) {
        rejectWithMessage('未找到可写入的种族包。')
        return
      }

      if (!Array.isArray(pack.races)) {
        pack.races = []
      }

      const raceName = normalizeAgentPayloadText(payload.raceName, '新种族')
      const statBonuses = payload.statBonuses && typeof payload.statBonuses === 'object'
        ? payload.statBonuses
        : {
            力量: 0,
            敏捷: 0,
            体质: 0,
            智力: 0,
            魅力: 0,
            法力: 0
          }

      const traits = Array.isArray(payload.traits)
        ? payload.traits.map(item => {
            if (typeof item === 'string') {
              return { name: item, type: 'buff' }
            }
            return item
          })
        : []

      pack.races.push({
        id: store.generateId(),
        name: raceName,
        nameEn: normalizeAgentPayloadText(payload.nameEn, raceName.toUpperCase()),
        icon: normalizeAgentPayloadText(payload.icon, 'fas fa-user'),
        cost: Number.isFinite(Number(payload.cost)) ? Number(payload.cost) : 0,
        description: normalizeAgentPayloadText(payload.description, ''),
        effect: normalizeAgentPayloadText(payload.effect, ''),
        traits,
        statBonuses,
        expMultiplier: Number.isFinite(Number(payload.expMultiplier)) ? Number(payload.expMultiplier) : 100,
        baseHp: Number.isFinite(Number(payload.baseHp)) ? Number(payload.baseHp) : 60,
        baseMp: Number.isFinite(Number(payload.baseMp)) ? Number(payload.baseMp) : 30
      })

      await store.saveRacePack(pack)

      resolveWithMessage(`已在种族包「${pack.name}」中新建种族「${raceName}」。`, {
        packId: pack.id,
        raceName
      })
      return
    }
    case 'read_text_colorization_presets': {
      const { normalizeTextColorizationSettings } = await import('./utils/text-colorization')
      const theme = store.globalConfig.theme || {}
      const settings = normalizeTextColorizationSettings(theme)

      const presetSummaries = settings.textColorizationPresets.map(preset => ({
        presetId: preset.id,
        presetName: preset.name,
        ruleCount: Array.isArray(preset.rules) ? preset.rules.length : 0,
        rules: (Array.isArray(preset.rules) ? preset.rules : []).map((rule, idx) => ({
          index: idx,
          name: rule.name || `规则 ${idx + 1}`,
          startMarker: rule.startMarker,
          endMarker: rule.endMarker,
          color: rule.color,
          enabled: rule.enabled !== false
        }))
      }))

      const summaryLines = presetSummaries.map(p => {
        const header = `方案「${p.presetName}」${p.presetId === settings.activeTextColorizationPresetId ? '（当前活动）' : ''}：${p.ruleCount} 条规则`
        const ruleLines = p.rules.map(r =>
          `  - [${r.index}] ${r.name} | ${r.startMarker}...${r.endMarker} | 颜色:${r.color} | ${r.enabled ? '启用' : '停用'}`
        )
        return [header, ...ruleLines].join('\n')
      })

      resolveWithMessage(`已读取 ${presetSummaries.length} 个染色方案，总开关：${settings.textColorizationEnabled ? '开启' : '关闭'}。`, {
        textColorizationEnabled: settings.textColorizationEnabled,
        activePresetId: settings.activeTextColorizationPresetId,
        presets: presetSummaries,
        summaryText: summaryLines.join('\n'),
        operationHint: '创建方案用 create_text_colorization_preset；修改规则用 update_text_colorization_rule（payload 需含 presetName + action:add/update/delete）；删除方案用 delete_text_colorization_preset；开关或切换方案用 toggle_text_colorization。'
      })
      return
    }
    case 'create_text_colorization_preset': {
      const { normalizeTextColorizationSettings, createTextColorizationPresetDraft, createTextColorizationRuleDraft, sanitizeHexColor } = await import('./utils/text-colorization')
      const theme = store.globalConfig.theme || {}
      const settings = normalizeTextColorizationSettings(theme)

      const presetName = normalizeAgentPayloadText(payload?.presetName ?? payload?.name, '新染色方案')
      const inputRules = Array.isArray(payload?.rules) ? payload.rules : []

      const rules = inputRules.map((r, idx) => createTextColorizationRuleDraft({
        name: normalizeAgentPayloadText(r?.name ?? r?.ruleName, `规则 ${idx + 1}`),
        startMarker: String(r?.startMarker ?? ''),
        endMarker: String(r?.endMarker ?? ''),
        color: sanitizeHexColor(r?.color),
        enabled: r?.enabled !== false
      })).filter(r => r.startMarker && r.endMarker)

      const newPreset = createTextColorizationPresetDraft({
        name: presetName,
        rules: rules.length > 0 ? rules : undefined
      })

      settings.textColorizationPresets.push(newPreset)
      store.globalConfig.theme = { ...theme, ...settings }
      await store.saveGlobalData()

      resolveWithMessage(`已创建染色方案「${presetName}」，包含 ${newPreset.rules.length} 条规则。`, {
        presetId: newPreset.id,
        presetName: newPreset.name,
        ruleCount: newPreset.rules.length
      })
      return
    }
    case 'update_text_colorization_rule': {
      const { normalizeTextColorizationSettings, createTextColorizationRuleDraft, sanitizeHexColor } = await import('./utils/text-colorization')
      const theme = store.globalConfig.theme || {}
      const settings = normalizeTextColorizationSettings(theme)

      const presetName = normalizeAgentPayloadText(payload?.presetName ?? payload?.presetId)
      const targetPreset = presetName
        ? settings.textColorizationPresets.find(p => p.name === presetName || p.id === presetName)
        : settings.textColorizationPresets.find(p => p.id === settings.activeTextColorizationPresetId)

      if (!targetPreset) {
        rejectWithMessage(`未找到染色方案「${presetName || '活动方案'}」。`)
        return
      }

      const ruleAction = normalizeAgentPayloadText(payload?.action ?? payload?.ruleAction, 'add').toLowerCase()
      const ruleIndex = Number.isFinite(Number(payload?.ruleIndex)) ? Number(payload.ruleIndex) : -1
      const ruleName = normalizeAgentPayloadText(payload?.ruleName ?? payload?.name)

      if (ruleAction === 'add') {
        const newRule = createTextColorizationRuleDraft({
          name: ruleName || `规则 ${targetPreset.rules.length + 1}`,
          startMarker: String(payload?.startMarker ?? ''),
          endMarker: String(payload?.endMarker ?? ''),
          color: sanitizeHexColor(payload?.color),
          enabled: payload?.enabled !== false
        })
        if (!newRule.startMarker || !newRule.endMarker) {
          rejectWithMessage('新增规则需要同时提供 startMarker 和 endMarker。')
          return
        }
        targetPreset.rules.push(newRule)
        store.globalConfig.theme = { ...theme, ...settings }
        await store.saveGlobalData()
        resolveWithMessage(`已在方案「${targetPreset.name}」中新增规则「${newRule.name}」。`)
        return
      }

      if (ruleAction === 'update') {
        let targetRule = null
        if (ruleIndex >= 0 && ruleIndex < targetPreset.rules.length) {
          targetRule = targetPreset.rules[ruleIndex]
        } else if (ruleName) {
          targetRule = targetPreset.rules.find(r => r.name === ruleName)
        }
        if (!targetRule) {
          rejectWithMessage(`未找到目标规则（index:${ruleIndex}, name:${ruleName || '?'}）。`)
          return
        }
        if (payload?.newName != null) targetRule.name = String(payload.newName)
        if (payload?.startMarker != null) targetRule.startMarker = String(payload.startMarker)
        if (payload?.endMarker != null) targetRule.endMarker = String(payload.endMarker)
        if (payload?.color != null) targetRule.color = sanitizeHexColor(payload.color)
        if (payload?.enabled != null) targetRule.enabled = payload.enabled !== false
        store.globalConfig.theme = { ...theme, ...settings }
        await store.saveGlobalData()
        resolveWithMessage(`已修改方案「${targetPreset.name}」中的规则「${targetRule.name}」。`)
        return
      }

      if (ruleAction === 'delete') {
        let deleteIndex = -1
        if (ruleIndex >= 0 && ruleIndex < targetPreset.rules.length) {
          deleteIndex = ruleIndex
        } else if (ruleName) {
          deleteIndex = targetPreset.rules.findIndex(r => r.name === ruleName)
        }
        if (deleteIndex < 0) {
          rejectWithMessage(`未找到要删除的规则（index:${ruleIndex}, name:${ruleName || '?'}）。`)
          return
        }
        const deletedName = targetPreset.rules[deleteIndex].name
        targetPreset.rules.splice(deleteIndex, 1)
        store.globalConfig.theme = { ...theme, ...settings }
        await store.saveGlobalData()
        resolveWithMessage(`已从方案「${targetPreset.name}」中删除规则「${deletedName}」。`)
        return
      }

      rejectWithMessage(`不支持的规则操作：${ruleAction}，请使用 add/update/delete。`)
      return
    }
    case 'delete_text_colorization_preset': {
      const { normalizeTextColorizationSettings } = await import('./utils/text-colorization')
      const theme = store.globalConfig.theme || {}
      const settings = normalizeTextColorizationSettings(theme)

      if (settings.textColorizationPresets.length <= 1) {
        rejectWithMessage('至少需要保留一个染色方案，无法删除。')
        return
      }

      const presetName = normalizeAgentPayloadText(payload?.presetName ?? payload?.presetId ?? payload?.name)
      const deleteIndex = presetName
        ? settings.textColorizationPresets.findIndex(p => p.name === presetName || p.id === presetName)
        : -1

      if (deleteIndex < 0) {
        rejectWithMessage(`未找到染色方案「${presetName || '?'}」。`)
        return
      }

      const deletedName = settings.textColorizationPresets[deleteIndex].name
      const deletedId = settings.textColorizationPresets[deleteIndex].id
      settings.textColorizationPresets.splice(deleteIndex, 1)

      if (settings.activeTextColorizationPresetId === deletedId) {
        settings.activeTextColorizationPresetId = settings.textColorizationPresets[0].id
      }

      store.globalConfig.theme = { ...theme, ...settings }
      await store.saveGlobalData()
      resolveWithMessage(`已删除染色方案「${deletedName}」。`)
      return
    }
    case 'toggle_text_colorization': {
      const { normalizeTextColorizationSettings } = await import('./utils/text-colorization')
      const theme = store.globalConfig.theme || {}
      const settings = normalizeTextColorizationSettings(theme)

      if (payload?.enabled != null) {
        settings.textColorizationEnabled = payload.enabled !== false
      }

      const activePresetName = normalizeAgentPayloadText(payload?.activePresetName ?? payload?.presetName)
      if (activePresetName) {
        const targetPreset = settings.textColorizationPresets.find(p => p.name === activePresetName || p.id === activePresetName)
        if (targetPreset) {
          settings.activeTextColorizationPresetId = targetPreset.id
        } else {
          rejectWithMessage(`未找到染色方案「${activePresetName}」。`)
          return
        }
      }

      store.globalConfig.theme = { ...theme, ...settings }
      await store.saveGlobalData()

      const activePreset = settings.textColorizationPresets.find(p => p.id === settings.activeTextColorizationPresetId)
      resolveWithMessage(`文本染色已${settings.textColorizationEnabled ? '开启' : '关闭'}，活动方案：「${activePreset?.name || '?'}」。`)
      return
    }
    default:
      rejectWithMessage(`动作 ${action.type} 暂未接入根层桥接。`)
  }
}

function handleUpdateUser(user) {
  currentUser.value = user
}

async function handleOpenMultiplayerRoomLobby() {
  if (typeof window !== 'undefined') {
    window.__pendingRoomLobby = true
  }
  currentView.value = 'start'
  
  await nextTick()
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('open-room-lobby'))
    
    // 兜底：如果 StartScreen 由于动画延迟较晚挂载，导致未监听到事件，则通过定时器重试
    setTimeout(() => {
      if (window.__pendingRoomLobby) {
        window.__pendingRoomLobby = false
        window.dispatchEvent(new CustomEvent('open-room-lobby'))
      }
    }, 600)
  }
}

function handleMultiplayerForcedExit(event) {
  if (currentView.value !== 'multiplayer-game') return
  const message = event?.detail || '你已离开当前联机房间'
  currentView.value = 'start'

  if (event?.type === 'kicked-from-room') {
    dialog.alert(message, {
      title: '房间已关闭',
      subtitle: '房主已结束当前联机会话',
      variant: 'room-closed'
    })
    return
  }

  dialog.alert(message)
}

function createOnlinePresenceSessionId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID().replace(/-/g, '')
  }
  return `online_${Date.now()}_${Math.random().toString(36).slice(2, 12)}`
}

function getOrCreateOnlinePresenceSessionId() {
  if (onlinePresenceSessionId) return onlinePresenceSessionId

  try {
    const existing = sessionStorage.getItem(ONLINE_PRESENCE_SESSION_STORAGE_KEY)
    if (existing) {
      onlinePresenceSessionId = existing
      return existing
    }

    const created = createOnlinePresenceSessionId()
    sessionStorage.setItem(ONLINE_PRESENCE_SESSION_STORAGE_KEY, created)
    onlinePresenceSessionId = created
    return created
  } catch {
    onlinePresenceSessionId = createOnlinePresenceSessionId()
    return onlinePresenceSessionId
  }
}

function getOnlinePresenceUserId() {
  const directUserId = String(currentUser.value?.id ?? '').trim()
  if (directUserId) return directUserId

  try {
    const localUser = JSON.parse(localStorage.getItem('yishijie_user') || '{}')
    return String(localUser?.id ?? '').trim()
  } catch {
    return ''
  }
}

async function reportOnlinePresence() {
  const sessionId = getOrCreateOnlinePresenceSessionId()
  if (!sessionId) return

  try {
    await fetch(`${ONLINE_PRESENCE_API_BASE_URL}/online/presence`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        sessionId,
        view: currentView.value,
        userId: getOnlinePresenceUserId()
      })
    })
  } catch {
    // 在线人数统计失败不影响本地游玩。
  }
}

function sendOnlinePresenceLeave(sessionId = onlinePresenceSessionId) {
  if (!sessionId || typeof window === 'undefined') return

  const payload = JSON.stringify({ sessionId })
  const url = `${ONLINE_PRESENCE_API_BASE_URL}/online/presence/leave`

  try {
    if (typeof navigator !== 'undefined' && typeof navigator.sendBeacon === 'function') {
      const blob = new Blob([payload], { type: 'application/json' })
      if (navigator.sendBeacon(url, blob)) return
    }
  } catch {
    // 继续走 fetch 兜底。
  }

  fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: payload,
    keepalive: true
  }).catch(() => {})
}

function startOnlinePresenceTracking() {
  getOrCreateOnlinePresenceSessionId()
  onlinePresenceActive = true
  reportOnlinePresence()

  if (onlinePresenceTimer) clearInterval(onlinePresenceTimer)
  onlinePresenceTimer = setInterval(reportOnlinePresence, ONLINE_PRESENCE_INTERVAL_MS)
}

function stopOnlinePresenceTracking(options = {}) {
  const shouldNotifyServer = options.notifyServer !== false

  if (onlinePresenceTimer) {
    clearInterval(onlinePresenceTimer)
    onlinePresenceTimer = null
  }

  if (onlinePresenceActive && shouldNotifyServer) {
    sendOnlinePresenceLeave()
  }
  onlinePresenceActive = false
}

function syncOnlinePresenceTracking() {
  startOnlinePresenceTracking()
}

watch(currentView, () => {
  syncOnlinePresenceTracking()
  runStartupOtaCheck()
})

onMounted(async () => {
  await store.loadGlobalData()

  try {
    if (localStorage.getItem(AUTH_LOCAL_RESET_NOTICE_KEY) === '1') {
      localStorage.removeItem(AUTH_LOCAL_RESET_NOTICE_KEY)
      await dialog.alert('检测到账号体系已重置，本地登录记录已清除，请重新登录。')
    }
  } catch (error) {
    console.warn('[AuthReset] 登录重置提示读取失败:', error)
  }
  
  // 应用保存的主题设置
  applyThemeSettings()
  
  // 应用保存的音效设置
  applySoundSettings()
  
  // 添加全局点击事件监听器作为BGM备用触发方案
  document.addEventListener('click', tryStartBgmOnInteraction, { once: true })
  document.addEventListener('keydown', tryStartBgmOnInteraction, { once: true })

  window.__yishijieAgentGetActionCategoryCatalog = getAgentActionCategoryCatalog
  window.__yishijieAgentGetCurrentScreenContent = getAgentCurrentScreenContent
  window[AGENT_DIRECT_EXECUTOR_KEY] = handleAgentExecuteAction

  // 监听进入联机游戏事件
  window.addEventListener('multiplayer-game-started', () => {
    currentView.value = 'multiplayer-game'
  })

  // 联机被动退出兜底（房主踢出、房间超时回收）
  window.addEventListener('kicked-from-room', handleMultiplayerForcedExit)
  window.addEventListener('room-inactive-closed', handleMultiplayerForcedExit)

  // Agent 全局导航桥接
  registerAgentWindowListener(AGENT_EXECUTE_ACTION_EVENT, handleAgentExecuteAction)
  registerAgentWindowListener(AGENT_BRIDGE_OPEN_SETTINGS_EVENT, handleOpenSettings)
  registerAgentWindowListener(AGENT_BRIDGE_OPEN_VARIABLE_SETTINGS_EVENT, handleAgentBridgeOpenVariableSettings)

  // 监听打开装扮商店事件
  window.addEventListener('open-cosmetics-shop', (e) => {
    if (e.detail?.user) {
      currentUser.value = e.detail.user
    }
    showCosmeticsShop.value = true
  })

  // 监听封禁等强制登出事件
  window.addEventListener('force-logout', async (e) => {
    store.token = ''
    localStorage.removeItem('yishijie_token')
    localStorage.removeItem('yishijie_user')
    resetTempState()
    currentView.value = 'start'
    await dialog.alert(e.detail?.message || '您的账号已被封禁或登录已过期，已强制登出。', '系统提示')
  })

  syncOnlinePresenceTracking()
})

onUnmounted(() => {
  stopOnlinePresenceTracking()
  delete window.__yishijieAgentGetActionCategoryCatalog
  delete window.__yishijieAgentGetCurrentScreenContent
  if (window[AGENT_DIRECT_EXECUTOR_KEY] === handleAgentExecuteAction) {
    delete window[AGENT_DIRECT_EXECUTOR_KEY]
  }
  window.removeEventListener('kicked-from-room', handleMultiplayerForcedExit)
  window.removeEventListener('room-inactive-closed', handleMultiplayerForcedExit)
  unregisterAgentWindowListener(AGENT_EXECUTE_ACTION_EVENT, handleAgentExecuteAction)
  unregisterAgentWindowListener(AGENT_BRIDGE_OPEN_SETTINGS_EVENT, handleOpenSettings)
  unregisterAgentWindowListener(AGENT_BRIDGE_OPEN_VARIABLE_SETTINGS_EVENT, handleAgentBridgeOpenVariableSettings)
})

function applyThemeSettings() {
  const theme = store.globalConfig.theme || {}
  const root = document.documentElement
  
  // 应用日间/夜间模式
  if (theme.mode === 'light') {
    root.classList.add('light-mode')
  } else {
    root.classList.remove('light-mode')
  }
  
  // 应用字体
  if (theme.fontFamily) {
    root.style.setProperty('--font-main', theme.fontFamily)
  }
  
  // 应用UI缩放
  const scale = (theme.uiScale || 100) / 100
  root.style.setProperty('--ui-scale', scale.toString())
  root.style.fontSize = (16 * scale) + 'px'
}

function applySoundSettings() {
  const sound = store.globalConfig.sound || {}
  soundManager.setEnabled(sound.enabled !== false)
  soundManager.setVolume(sound.volume ?? 50)
  soundManager.setBgmEnabled(sound.bgmEnabled !== false)
  soundManager.setBgmVolume(sound.bgmVolume ?? 10)
}
</script>

<style>
/* ===== 基础淡入淡出 ===== */
.fade-enter-active,
.fade-leave-active {
  transition: opacity 0.5s ease;
}

.fade-enter-from,
.fade-leave-to {
  opacity: 0;
}


/* ===== 全局样式重置和基础设置 ===== */
* {
  margin: 0;
  padding: 0;
  box-sizing: border-box;
}

html, body {
  width: 100%;
  height: 100%;
  overflow: hidden;
  background: #0f0f1a;
}

#app {
  width: 100%;
  height: 100%;
  position: relative;
  overflow: hidden;
}

/* ===== 禁用移动端触摸高亮 ===== */
* {
  -webkit-tap-highlight-color: transparent;
  -webkit-touch-callout: none;
}

/* ===== 滚动条美化 ===== */
::-webkit-scrollbar {
  width: 6px;
  height: 6px;
}

::-webkit-scrollbar-track {
  background: rgba(255, 255, 255, 0.03);
  border-radius: 3px;
}

::-webkit-scrollbar-thumb {
  background: rgba(212, 168, 83, 0.3);
  border-radius: 3px;
  transition: background 0.2s ease;
}

::-webkit-scrollbar-thumb:hover {
  background: rgba(212, 168, 83, 0.5);
}

/* Firefox 滚动条 */
* {
  scrollbar-width: thin;
  scrollbar-color: rgba(212, 168, 83, 0.3) rgba(255, 255, 255, 0.03);
}

/* ===== 字体加载优化 ===== */
@font-face {
  font-family: 'Noto Sans SC';
  font-display: swap;
}

@font-face {
  font-family: 'Noto Serif SC';
  font-display: swap;
}

/* ===== 减少动画偏好 ===== */
@media (prefers-reduced-motion: reduce) {
  .fade-enter-active,
  .fade-leave-active {
    transition: opacity 0.2s ease;
  }
}
</style>
