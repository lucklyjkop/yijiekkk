<template>
  <!-- 联机大厅面板 (复用个人档案样式) -->
  <Transition name="settings">
    <div v-if="visible" class="account-settings-screen" :class="{ 'dark-mode': isDarkMode }">
      <!-- 背景层 -->
      <div class="background-layer">
        <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
        <div class="bg-gradient"></div>
        <div class="bg-overlay"></div>
      </div>

      <div class="main-content" v-show="!showScenarioEditor">
        <!-- 标题区域 -->
        <div class="header-section">
          <div class="header-icon" @mouseenter="playHover">
            <i class="fas fa-globe icon-pulse"></i>
            <div class="icon-ring ring-1"></div>
            <div class="icon-ring ring-2"></div>
          </div>
          <h2 class="page-title">
            <span class="title-text">联机模式</span>
          </h2>
          <p class="page-subtitle">
            <i class="fas fa-signal signal-icon"></i>
            MULTIPLAYER MODE
          </p>
          <div class="title-decoration active">
            <span class="deco-line left"></span>
            <span class="deco-diamond"></span>
            <span class="deco-line right"></span>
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
            <div class="account-tab-bar">
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'rooms' }"
                @click="switchTab('rooms')"
              >
                <i class="fas fa-search-location"></i>
                <span>寻找房间</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'create' }"
                @click="switchTab('create')"
              >
                <i class="fas fa-plus-circle"></i>
                <span>创建房间</span>
              </button>
              <button
                class="account-tab-btn"
                :class="{ active: currentTab === 'scenarios' }"
                @click="switchTab('scenarios')"
              >
                <i class="fas fa-book"></i>
                <span>我的剧本</span>
              </button>
            </div>

            <!-- 寻找房间 -->
            <div v-if="currentTab === 'rooms'" class="tab-content rooms-view">
              <div class="filter-bar">
                <!-- 搜索框 -->
                <div class="filter-item search-box">
                  <i class="fas fa-search"></i>
                  <input type="text" v-model="searchQuery" placeholder="搜索房间名或房间号..." class="glass-input" />
                </div>
                
                <div class="filter-controls">
                  <!-- 人数筛选 -->
                  <div class="filter-item select-box">
                    <i class="fas fa-users"></i>
                    <select v-model="filterPlayerCount" class="glass-select">
                      <option value="all">全部</option>
                      <option value="2">2 人</option>
                      <option value="3">3 人</option>
                      <option value="4">4 人</option>
                    </select>
                  </div>
                  
                  <!-- 密码筛选 -->
                  <div class="filter-item select-box">
                    <i class="fas fa-lock"></i>
                    <select v-model="filterPassword" class="glass-select">
                      <option value="all">不限</option>
                      <option value="no">无密码</option>
                      <option value="yes">有密码</option>
                    </select>
                  </div>

                  <button class="refresh-btn" @click="refreshRooms" @mouseenter="playHover">
                    <i class="fas fa-sync-alt" :class="{ 'fa-spin': isRefreshing }"></i>
                    刷新
                  </button>
                </div>
              </div>

              <div class="room-list">
                <div v-if="filteredRooms.length === 0" class="empty-state">
                  <i class="fas fa-ghost empty-icon"></i>
                  <div class="empty-title" v-if="rooms.length === 0">当前没有公开的房间</div>
                  <div class="empty-title" v-else>没有找到符合条件的房间</div>
                  <div class="empty-tip">你可以尝试更换搜索条件或自己创建一个</div>
                </div>

                <div v-else v-for="room in filteredRooms" :key="room.id" class="settings-card room-card">
                  <div class="room-card-left">
                    <div class="room-mode-badge" :class="room.playMode === 'immersive_roleplay' ? 'mode-immersive' : 'mode-trpg'">
                      <i :class="room.playMode === 'immersive_roleplay' ? 'fas fa-mask' : 'fas fa-dice-d20'"></i>
                      <span class="mode-text">{{ room.playMode === 'immersive_roleplay' ? '沉浸' : '跑团' }}</span>
                    </div>
                    <div class="room-info">
                      <h3 class="room-name">
                        {{ room.name }}
                        <i v-if="room.hasPassword" class="fas fa-lock lock-icon" title="需要密码"></i>
                      </h3>
                      <div class="room-meta">
                        <span class="meta-item"><i class="fas fa-users"></i> {{ room.playerCount }} / {{ room.maxPlayers }}</span>
                        <span class="meta-item"><i class="fas fa-book-open"></i> {{ getScenarioName(room.scenarioId) }}</span>
                      </div>
                    </div>
                  </div>
                  <button
                    class="join-btn"
                    @click="joinRoom(room)"
                    @mouseenter="playHover"
                    :disabled="room.playerCount >= room.maxPlayers || isJoinLoading"
                  >
                    {{ room.playerCount >= room.maxPlayers ? '房间已满' : (isJoinLoading && joinLoadingRoomId === room.id ? '正在载入...' : '加入') }}
                  </button>
                </div>
              </div>
            </div>

            <!-- 创建房间 -->
            <div v-if="currentTab === 'create'" class="tab-content create-view">
              <div class="inner-card">
                <div class="form-group">
                  <label>房间名称</label>
                  <input type="text" v-model="newRoom.name" class="text-input" placeholder="输入房间名称" />
                </div>
                <div class="form-group">
                  <label>选择跑团剧本</label>
                  <select v-model="newRoom.scenarioId" class="text-input select-input">
                    <option value="">(无预设剧本 - 自由跑团)</option>
                    <option v-for="s in myScenarios" :key="s.id" :value="s.id">
                      {{ s.isHistorical ? `【历史】${s.name}` : s.name }}
                    </option>
                  </select>
                </div>
                <div class="form-group">
                  <label>最大人数</label>
                  <select v-model.number="newRoom.maxPlayers" class="text-input select-input" :disabled="!!newRoom.scenarioId">
                    <option value="2">2 人</option>
                    <option value="3">3 人</option>
                    <option value="4">4 人</option>
                  </select>
                  <div style="font-size: 12px; color: rgba(255,255,255,0.5); margin-top: 5px;" v-if="newRoom.scenarioId">
                    已选择预设剧本，人数固定为剧本设定人数 ({{ newRoom.maxPlayers }} 人)
                  </div>
                </div>
                <div class="form-group">
                  <label>房间密码 (可选)</label>
                  <input type="text" v-model="newRoom.password" class="text-input" placeholder="留空则无密码" />
                </div>
                <div class="form-group checkbox-group">
                  <label class="checkbox-label">
                    <input type="checkbox" v-model="newRoom.isPrivate" />
                    <span class="checkbox-custom"></span>
                    设为私密房间 (不在列表中显示)
                  </label>
                </div>
                
                <div class="create-action">
                  <button
                    class="primary-btn create-btn"
                    @click="createRoom"
                    @mouseenter="playHover"
                    :disabled="isCreatingRoom"
                  >
                    <i :class="isCreatingRoom ? 'fas fa-spinner fa-spin' : 'fas fa-plus'"></i>
                    {{ isCreatingRoom ? '创建中...' : '创建房间' }}
                  </button>
                </div>
              </div>
            </div>

            <!-- 我的剧本 -->
            <div v-if="currentTab === 'scenarios'" class="tab-content scenarios-view">
              <div class="action-bar-small scenario-action-bar">
                <span>自定义跑团剧本，可以带入联机房间作为游玩模组</span>
                <div class="scenario-top-actions">
                  <button class="refresh-btn scenario-action-btn" @click="triggerScenarioImport" @mouseenter="playHover">
                    <i class="fas fa-file-import"></i> 导入剧本
                  </button>
                  <button class="refresh-btn scenario-action-btn" @click="createNewScenario" @mouseenter="playHover">
                    <i class="fas fa-plus"></i> 创建新剧本
                  </button>
                </div>
                <input
                  ref="scenarioImportInput"
                  type="file"
                  class="hidden-file-input"
                  accept=".json,application/json"
                  @change="handleScenarioFileChange"
                />
              </div>

              <div class="scenario-list">
                <div v-if="myScenarios.length === 0" class="empty-state">
                  <i class="fas fa-book empty-icon"></i>
                  <div class="empty-title">暂无自定义剧本</div>
                  <div class="empty-tip">你可以创建自己的跑团剧本，邀请朋友一起游玩</div>
                </div>

                <div
                  v-else
                  v-for="scenario in myScenarios"
                  :key="scenario.id"
                  class="settings-card scenario-card"
                  :class="{ 'history-scenario-card': scenario.isHistorical }"
                >
                  <div v-if="scenario.isHistorical" class="history-badge">历史剧本</div>
                  <div class="room-card-left">
                    <div class="room-mode-badge" :class="scenario.playMode === 'immersive_roleplay' ? 'mode-immersive' : 'mode-trpg'">
                      <i :class="scenario.playMode === 'immersive_roleplay' ? 'fas fa-mask' : 'fas fa-dice-d20'"></i>
                      <span class="mode-text">{{ scenario.playMode === 'immersive_roleplay' ? '沉浸' : '跑团' }}</span>
                    </div>
                    <div class="scenario-info">
                      <h3 class="scenario-name">{{ scenario.name }}</h3>
                      <div v-if="scenario.isHistorical && scenario.sourceScenarioName" class="history-source">
                        来源：{{ scenario.sourceScenarioName }}
                      </div>
                      <div class="scenario-meta">
                        <span class="meta-item"><i class="fas fa-dice"></i> {{ scenario.diceType === 0 ? '无骰子' : 'D' + (scenario.diceType || 20) }}规则</span>
                        <span class="meta-item"><i class="fas fa-users"></i> {{ scenario.pregenCharacters?.length || 0 }}个人物卡</span>
                        <span class="meta-item"><i class="fas fa-search"></i> {{ scenario.clues?.length || 0 }}条线索</span>
                      </div>
                    </div>
                  </div>
                  <div class="scenario-actions">
                    <button class="action-btn-small" @click="editScenario(scenario)" @mouseenter="playHover">
                      <i class="fas fa-edit"></i> 编辑
                    </button>
                    <button class="action-btn-small export" @click="exportScenario(scenario)" @mouseenter="playHover">
                      <i class="fas fa-file-export"></i> 导出
                    </button>
                    <button class="action-btn-small delete" @click="deleteScenario(scenario.id)" @mouseenter="playHover">
                      <i class="fas fa-trash"></i> 删除
                    </button>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <Transition name="fade">
          <div v-if="isJoinLoading" class="join-loading-notice">
            <div class="join-loading-head">
              <i class="fas fa-spinner fa-spin"></i>
              <span>正在载入房间「{{ joinLoadingRoomName || joinLoadingRoomId }}」...</span>
            </div>
            <button class="join-loading-cancel" @click="cancelJoinRequest" @mouseenter="playHover">
              <i class="fas fa-times-circle"></i> 点击取消中断
            </button>
          </div>
        </Transition>

        <!-- 底部操作栏 -->
        <div class="action-bar">
          <div class="left-actions"></div>
          <div class="right-actions">
            <button class="action-btn back-btn" @click="close" @mouseenter="playHover">
              <i class="fas fa-times"></i>
              <span>取消</span>
            </button>
          </div>
        </div>
      </div>

      <!-- 剧本编辑器 -->
      <ScenarioEditor
        v-if="showScenarioEditor"
        :scenario="editingScenario"
        @close="showScenarioEditor = false"
        @save="onScenarioSaved"
      />
    </div>
  </Transition>
</template>

<script setup>
import ScenarioEditor from './ScenarioEditor.vue'
import { db } from '../utils/db'
import startBg from '../assets/start_bg.jpg'
import { ref, onMounted, onUnmounted, watch, computed } from 'vue'
import { soundManager } from '../utils/sound'
import { useDialog } from '../composables/useDialog'
import { useAppStore } from '../stores/appStore'
import { useMultiplayerStore } from '../stores/multiplayerStore'

const props = defineProps({
  visible: Boolean
})

const emit = defineEmits(['close', 'enter-room'])

const dialog = useDialog()
const store = useAppStore()
const mpStore = useMultiplayerStore()

const isDarkMode = computed(() => store.globalConfig.theme?.adventureTheme === 'dark')

const currentTab = ref('rooms')
const isRefreshing = ref(false)
const myScenarios = ref([])
const showScenarioEditor = ref(false)
const editingScenario = ref(null)
const scenarioImportInput = ref(null)
const isCreatingRoom = ref(false)
const joinLoadingToken = ref(0)
const joinLoadingRoomId = ref('')
const joinLoadingRoomName = ref('')
const isJoinLoading = computed(() => joinLoadingToken.value !== 0)
const cancelledJoinTokens = new Set()
let joinTokenSeed = 0

// 寻找房间筛选状态
const searchQuery = ref('')
const filterPlayerCount = ref('all')
const filterPassword = ref('all')

// 创建房间表单
const newRoom = ref({
  name: '',
  maxPlayers: 4,
  scenarioId: '',
  password: '',
  isPrivate: false
})

const SCENARIO_PLAY_MODE_DEFAULT = 'default_trpg'
const SCENARIO_PLAY_MODE_IMMERSIVE = 'immersive_roleplay'

function normalizeScenarioPlayMode(playMode) {
  return playMode === SCENARIO_PLAY_MODE_IMMERSIVE
    ? SCENARIO_PLAY_MODE_IMMERSIVE
    : SCENARIO_PLAY_MODE_DEFAULT
}

function normalizeScenarioDmPrompts(dmPrompts, legacyDmPrompt = '') {
  const source = dmPrompts && typeof dmPrompts === 'object' ? dmPrompts : {}

  const defaultPromptRaw = typeof source.default === 'string' ? source.default : ''
  const immersivePromptRaw = typeof source.immersive === 'string' ? source.immersive : ''
  const legacyPrompt = typeof legacyDmPrompt === 'string' ? legacyDmPrompt : ''

  const defaultPromptSeed = defaultPromptRaw.trim() ? defaultPromptRaw : legacyPrompt
  const immersivePromptSeed = immersivePromptRaw.trim()

  return {
    default: defaultPromptSeed
      ? ensureImportedDmPromptContainsClues(defaultPromptSeed)
      : '',
    immersive: immersivePromptSeed
      ? ensureImportedDmPromptContainsClues(immersivePromptSeed)
      : ''
  }
}

function applyScenarioPlayerCount(scenarioId) {
  if (!scenarioId) return
  const scenario = myScenarios.value.find(s => s.id === scenarioId)
  if (scenario?.playerCount) {
    newRoom.value.maxPlayers = scenario.playerCount
  }
}

watch(() => newRoom.value.scenarioId, (newId) => {
  applyScenarioPlayerCount(newId)
})

watch(() => props.visible, (newVal) => {
  if (!newVal) {
    cancelJoinRequest()
    return
  }

  if (!mpStore.connected) {
    mpStore.connect()
  }
  loadScenarios()
  // 初始化默认房间名
  if (!newRoom.value.name) {
    const user = JSON.parse(localStorage.getItem('yishijie_user') || '{}')
    newRoom.value.name = `${user.username || '冒险者'}的房间`
  }
  refreshRooms()
}, { immediate: true })

// 使用 store 中的房间列表
const rooms = computed(() => mpStore.rooms)

const filteredRooms = computed(() => {
  let result = rooms.value

  // 1. 搜索词过滤 (支持房间名和房间号)
  if (searchQuery.value) {
    const q = searchQuery.value.toLowerCase()
    result = result.filter(r =>
      (r.name && r.name.toLowerCase().includes(q)) ||
      (r.id && r.id.toLowerCase().includes(q))
    )
  }

  // 2. 人数过滤
  if (filterPlayerCount.value !== 'all') {
    const targetCount = Number(filterPlayerCount.value)
    result = result.filter(r => r.maxPlayers === targetCount)
  }

  // 3. 密码过滤
  if (filterPassword.value !== 'all') {
    const wantsPassword = filterPassword.value === 'yes'
    result = result.filter(r => !!r.hasPassword === wantsPassword)
  }

  return result
})

function safeClone(data) {
  try {
    return JSON.parse(JSON.stringify(data))
  } catch (error) {
    console.warn('深拷贝失败，已回退为原始值', error)
    return data
  }
}

function sanitizeFileName(name) {
  return String(name || 'scenario')
    .replace(/[\\/:*?"<>|]/g, '_')
    .replace(/\s+/g, '_')
    .slice(0, 80)
}

function shouldStripMultiplayerScenarioPortrait(portraitValue = '') {
  const safePortrait = String(portraitValue || '').trim()
  if (!safePortrait) return false

  const normalizedPortrait = safePortrait.toLowerCase()
  if (normalizedPortrait.startsWith('blob:') || normalizedPortrait.startsWith('data:')) {
    return true
  }

  if (normalizedPortrait.includes('/uploads/multiplayer-avatars/')) {
    return true
  }

  return false
}

function parseRegexBool(value) {
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    if (['true', '1', 'yes', 'on'].includes(normalized)) return true
    if (['false', '0', 'no', 'off', ''].includes(normalized)) return false
  }
  return Boolean(value)
}

function parseRegexDepth(value) {
  if (value === undefined || value === null || value === '') return null
  const parsed = Number(value)
  if (!Number.isFinite(parsed)) return null
  return Math.max(0, Math.trunc(parsed))
}

function normalizeRegexPlacement(placement) {
  const source = Array.isArray(placement) ? placement : (placement == null ? [] : [placement])
  const normalized = source
    .map((item) => {
      const raw = typeof item === 'string' ? item.trim() : item
      if (raw === 0 || raw === '0' || raw === 1 || raw === '1' || raw === 'Input') return 1
      if (raw === 2 || raw === '2' || raw === 'Output') return 2
      if (raw === 3 || raw === '3' || raw === 'Slash') return 3
      return null
    })
    .filter((item) => item !== null)

  return normalized.length > 0 ? [...new Set(normalized)] : [2]
}

function normalizeScenarioRegexScript(script = {}, index = 0) {
  const source = script && typeof script === 'object' ? script : {}
  const scriptName = String(source.scriptName || source.name || `房间正则 ${index + 1}`).trim() || `房间正则 ${index + 1}`
  const findRegex = String(source.findRegex ?? source.regex ?? '').trim()
  const replaceString = String(source.replaceString ?? source.replacement ?? '')
  const hasAnyInput = !!scriptName || !!findRegex || replaceString.trim().length > 0
  if (!hasAnyInput || !findRegex) return null

  return {
    id: String(source.id || `room_regex_${Date.now()}_${index}`).trim(),
    scriptName,
    findRegex,
    replaceString,
    placement: normalizeRegexPlacement(source.placement),
    disabled: parseRegexBool(source.disabled),
    markdownOnly: parseRegexBool(source.markdownOnly),
    promptOnly: parseRegexBool(source.promptOnly),
    runOnEdit: parseRegexBool(source.runOnEdit),
    minDepth: parseRegexDepth(source.minDepth),
    maxDepth: parseRegexDepth(source.maxDepth)
  }
}

function normalizeScenarioRegexScripts(scripts = []) {
  if (!Array.isArray(scripts)) return []
  return scripts
    .map((script, index) => normalizeScenarioRegexScript(script, index))
    .filter(Boolean)
}

function sanitizeScenarioPayloadForMultiplayer(rawScenario = null) {
  if (!rawScenario || typeof rawScenario !== 'object') return null

  const scenario = safeClone(rawScenario)
  if (!scenario || typeof scenario !== 'object') return null

  scenario.playMode = normalizeScenarioPlayMode(scenario.playMode)
  scenario.dmPrompts = normalizeScenarioDmPrompts(scenario.dmPrompts, scenario.dmPrompt)
  scenario.dmPrompt = scenario.dmPrompts.default
  scenario.regex_scripts = normalizeScenarioRegexScripts(scenario.regex_scripts)

  const normalizedPlayerCount = Number(scenario.playerCount || 4) || 4
  scenario.playerCount = Math.min(4, Math.max(2, normalizedPlayerCount))

  if (!Array.isArray(scenario.pregenCharacters)) {
    return scenario
  }

  scenario.pregenCharacters = scenario.pregenCharacters.map((char) => {
    if (!char || typeof char !== 'object') return char
    const nextChar = { ...char }
    const portraitValue = String(nextChar.portrait || '').trim()
    nextChar.portrait = shouldStripMultiplayerScenarioPortrait(portraitValue) ? '' : portraitValue
    return nextChar
  })

  return scenario
}

function normalizeCharacterVariables(rawVariables) {
  const source = Array.isArray(rawVariables)
    ? rawVariables
    : (rawVariables && typeof rawVariables === 'object'
      ? Object.entries(rawVariables).map(([name, value]) => ({ name, value }))
      : [])

  const seen = new Set()
  const normalized = []

  source.forEach((item) => {
    const name = String(item?.name ?? item?.key ?? '').trim()
    if (!name || seen.has(name)) return
    seen.add(name)

    const rawValue = item?.value ?? ''
    const value = rawValue === null || rawValue === undefined ? '' : String(rawValue)
    normalized.push({ name, value })
  })

  return normalized
}

const IMPORT_DM_PROMPT_RULES_TOKEN = '特殊规则：{{scenarioRules}}'
const IMPORT_DM_PROMPT_CLUES_TOKEN = '关键线索：{{scenarioClues}}'

function ensureImportedDmPromptContainsClues(promptText) {
  const text = String(promptText ?? '')
  if (!text.trim()) return text
  if (text.includes('{{scenarioClues}}')) return text

  if (text.includes(IMPORT_DM_PROMPT_RULES_TOKEN)) {
    return text.replace(
      IMPORT_DM_PROMPT_RULES_TOKEN,
      `${IMPORT_DM_PROMPT_RULES_TOKEN}\n${IMPORT_DM_PROMPT_CLUES_TOKEN}`
    )
  }

  if (text.includes('{{scenarioRules}}')) {
    return text.replace('{{scenarioRules}}', `{{scenarioRules}}\n${IMPORT_DM_PROMPT_CLUES_TOKEN}`)
  }

  return `${text}\n${IMPORT_DM_PROMPT_CLUES_TOKEN}`
}

function normalizeImportedScenario(rawScenario) {
  if (!rawScenario || typeof rawScenario !== 'object') {
    throw new Error('文件内容不是有效的剧本对象')
  }

  const source = safeClone(rawScenario) || {}
  const now = Date.now()
  const parsedPlayerCount = Number(source.playerCount || 4) || 4
  const playerCount = Math.min(4, Math.max(2, parsedPlayerCount))
  const parsedDiceType = source.diceType !== undefined ? Number(source.diceType) : 20
  const diceType = [0, 6, 20, 100].includes(parsedDiceType) ? parsedDiceType : 20
  const name = String(source.name || '').trim()

  if (!name) {
    throw new Error('导入失败：剧本名称不能为空')
  }

  const clues = Array.isArray(source.clues) ? source.clues.map((clue, index) => ({
    id: clue?.id || `clue_${now}_${index}`,
    name: String(clue?.name || '').trim(),
    triggerCondition: String(clue?.triggerCondition ?? clue?.condition ?? clue?.trigger ?? '').trim(),
    content: String(clue?.content || '')
  })) : []

  const pregenCharacters = Array.isArray(source.pregenCharacters) ? source.pregenCharacters.map((char, index) => {
    const customStats = Array.isArray(char?.customStats) ? char.customStats.map((stat) => ({
      name: String(stat?.name || '').trim(),
      value: stat?.value === null || stat?.value === undefined ? '' : String(stat.value)
    })) : []

    const skills = Array.isArray(char?.skills) ? char.skills.map((skill) => ({
      name: String(skill?.name || ''),
      cost: String(skill?.cost || ''),
      condition: String(skill?.condition || ''),
      description: String(skill?.description || ''),
      effect: String(skill?.effect || '')
    })) : []

    const portrait = String(char?.portrait || '').trim()
    const portraitLocalId = String(char?.portraitLocalId || '').trim()

    // 针对从工坊直接下载并未经过本地恢复逻辑（或导入）的遗留或外部 json，若包含了 base64 的 portrait，则保留，
    // 不在此处执行存入 IndexedDB，因为 `MultiplayerHub` 此处是同步函数，无法执行 `await db.saveImage`。
    // 但是这里不能清除它，除非它是 blob，因为我们要依赖外部环境去做恢复。

    return {
      id: char?.id || `char_${now}_${index}`,
      name: String(char?.name || '').trim(),
      race: String(char?.race || ''),
      class: String(char?.class || ''),
      hp: Number(char?.hp ?? 10) || 10,
      maxHp: Number(char?.maxHp ?? 10) || 10,
      mp: Number(char?.mp ?? 10) || 10,
      maxMp: Number(char?.maxMp ?? 10) || 10,
      customStats,
      variables: normalizeCharacterVariables(char?.variables ?? char?.characterVariables),
      skills,
      portrait: portrait.startsWith('blob:') ? '' : portrait,
      portraitLocalId,
      portraitFileName: String(char?.portraitFileName || '').trim(),
      portraitMime: String(char?.portraitMime || '').trim().toLowerCase(),
      portraitSize: Number.isFinite(Number(char?.portraitSize)) ? Number(char.portraitSize) : 0,
      portraitUpdatedAt: Number.isFinite(Number(char?.portraitUpdatedAt)) ? Number(char.portraitUpdatedAt) : null,
      background: String(char?.background || ''),
      secret: String(char?.secret || '')
    }
  }) : []

  const runtimeSource = source.runtimeState && typeof source.runtimeState === 'object' ? source.runtimeState : {}
  const runtimeState = {
    storyMessages: Array.isArray(runtimeSource.storyMessages) ? runtimeSource.storyMessages : [],
    playerVariables: runtimeSource.playerVariables && typeof runtimeSource.playerVariables === 'object'
      ? runtimeSource.playerVariables
      : {},
    characterVariables: runtimeSource.characterVariables && typeof runtimeSource.characterVariables === 'object'
      ? runtimeSource.characterVariables
      : {},
    updatedAt: Number(runtimeSource.updatedAt || now) || now,
    lastRoomName: String(runtimeSource.lastRoomName || ''),
    lastRoomId: runtimeSource.lastRoomId ?? null
  }

  const playMode = normalizeScenarioPlayMode(source.playMode)
  const dmPrompts = normalizeScenarioDmPrompts(source.dmPrompts, source.dmPrompt)

  return {
    ...source,
    id: String(source.id || `scenario_${now}`),
    name,
    playerCount,
    diceType,
    diceRules: source.diceRules || `D${diceType}`,
    background: String(source.background || ''),
    specialRules: String(source.specialRules || ''),
    playMode,
    dmPrompts,
    dmPrompt: dmPrompts.default,
    clues,
    pregenCharacters,
    runtimeState,
    updatedAt: now
  }
}

function beginJoinRequest(roomId, roomName = '') {
  joinTokenSeed += 1
  const token = joinTokenSeed
  joinLoadingToken.value = token
  joinLoadingRoomId.value = String(roomId || '')
  joinLoadingRoomName.value = String(roomName || '').trim()
  return token
}

function finishJoinRequest(token) {
  if (joinLoadingToken.value !== token) return
  joinLoadingToken.value = 0
  joinLoadingRoomId.value = ''
  joinLoadingRoomName.value = ''
}

function cancelJoinRequest() {
  const token = joinLoadingToken.value
  if (!token) return
  cancelledJoinTokens.add(token)
  joinLoadingToken.value = 0
  joinLoadingRoomId.value = ''
  joinLoadingRoomName.value = ''
}

function switchTab(tab) {
  playClick()
  currentTab.value = tab
}

function refreshRooms() {
  if (!mpStore.connected) return
  isRefreshing.value = true
  mpStore.refreshRooms()
  setTimeout(() => {
    isRefreshing.value = false
  }, 500)
}

function getScenarioName(id) {
  if (!id) return '自由跑团'
  const s = myScenarios.value.find(s => s.id === id)
  if (s) return s.name
  if (String(id).startsWith('history_')) return '历史剧本'
  return '未知剧本'
}

function joinRoom(room) {
  if (isJoinLoading.value) return
  playClick()
  if (room.hasPassword) {
    // 这里需要实现一个带输入的对话框，暂时用 prompt 替代
    const pwd = window.prompt('请输入房间密码:')
    if (pwd === null) return // 取消
    doJoinRoom(room.id, pwd, room.name)
  } else {
    doJoinRoom(room.id, '', room.name)
  }
}

async function doJoinRoom(roomId, password, roomName = '') {
  if (!mpStore.connected || isJoinLoading.value) return

  const token = beginJoinRequest(roomId, roomName)

  try {
    const res = await mpStore.joinRoom(roomId, password, {
      shouldAccept: () => joinLoadingToken.value === token && !cancelledJoinTokens.has(token),
      timeoutMs: 15000
    })

    if (cancelledJoinTokens.has(token)) {
      cancelledJoinTokens.delete(token)
      return
    }

    if (joinLoadingToken.value !== token) return
    finishJoinRequest(token)

    if (res.success) {
      emit('enter-room', res.room)
    } else if (!res.cancelled) {
      dialog.alert(res.message || '加入房间失败')
    }
  } finally {
    if (joinLoadingToken.value === token) {
      finishJoinRequest(token)
    }
    cancelledJoinTokens.delete(token)
  }
}

async function loadScenarios() {
  try {
    const allScenarios = await db.getAllScenarios()
    myScenarios.value = allScenarios.sort((a, b) => {
      const aUpdated = Number(a?.updatedAt || 0)
      const bUpdated = Number(b?.updatedAt || 0)
      return bUpdated - aUpdated
    })
  } catch (err) {
    console.error('加载剧本失败', err)
  }
}

function createNewScenario() {
  playClick()
  editingScenario.value = null
  showScenarioEditor.value = true
}

function editScenario(scenario) {
  playClick()
  editingScenario.value = scenario
  showScenarioEditor.value = true
}

async function deleteScenario(id) {
  playClick()
  if (await dialog.confirm('确定要删除这个剧本吗？操作不可恢复。')) {
    try {
      await db.deleteScenario(id)
      await loadScenarios()
      // 如果当前创建房间表单选了这个剧本，清空
      if (newRoom.value.scenarioId === id) {
        newRoom.value.scenarioId = ''
      }
    } catch (err) {
      console.error('删除剧本失败', err)
      dialog.alert('删除剧本失败')
    }
  }
}

async function onScenarioSaved(scenarioData) {
  try {
    await db.saveScenario(scenarioData)
    await loadScenarios()
    showScenarioEditor.value = false
    dialog.alert('剧本保存成功！')
  } catch (err) {
    console.error('保存剧本失败', err)
    dialog.alert('保存剧本失败')
  }
}

function triggerScenarioImport() {
  playClick()
  scenarioImportInput.value?.click()
}

async function handleScenarioFileChange(event) {
  const input = event?.target
  const file = input?.files?.[0]
  if (!file) return

  try {
    const text = await file.text()
    const parsed = JSON.parse(text)
    const rawScenario = Array.isArray(parsed) ? parsed[0] : parsed
    const importedScenario = normalizeImportedScenario(rawScenario)

    const allScenarios = await db.getAllScenarios()
    const sameId = allScenarios.find(s => String(s?.id || '') === String(importedScenario.id))
    if (sameId) {
      importedScenario.id = sameId.id
    } else {
      const importedNameKey = importedScenario.name.toLowerCase()
      const sameName = allScenarios.find(s => String(s?.name || '').trim().toLowerCase() === importedNameKey)
      if (sameName) {
        importedScenario.id = sameName.id
      }
    }

    importedScenario.updatedAt = Date.now()
    await db.saveScenario(importedScenario)
    await loadScenarios()
    dialog.alert(`剧本导入成功：${importedScenario.name}`)
  } catch (error) {
    console.error('导入剧本失败', error)
    dialog.alert(`导入剧本失败：${error?.message || '文件格式错误'}`)
  } finally {
    if (input) input.value = ''
  }
}

function exportScenario(scenario) {
  try {
    const payload = safeClone(scenario)
    const jsonText = JSON.stringify(payload, null, 2)
    const blob = new Blob([jsonText], { type: 'application/json;charset=utf-8' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    const dateLabel = new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-')
    const fileName = `${sanitizeFileName(scenario?.name || scenario?.id || 'scenario')}_${dateLabel}.json`
    a.href = url
    a.download = fileName
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  } catch (error) {
    console.error('导出剧本失败', error)
    dialog.alert('导出剧本失败')
  }
}

async function createRoom() {
  if (isCreatingRoom.value) return

  playClick()
  const roomName = newRoom.value.name.trim()
  if (!roomName) {
    dialog.alert('请输入房间名称')
    return
  }

  if (!mpStore.connected) {
    dialog.alert('未连接到联机服务器，正在尝试重连...')
    mpStore.connect()
    return
  }

  const selectedScenario = newRoom.value.scenarioId
    ? myScenarios.value.find(s => s.id === newRoom.value.scenarioId) || null
    : null
  const requestedPlayerCount = Number(selectedScenario?.playerCount || newRoom.value.maxPlayers || 4) || 4

  if (requestedPlayerCount > 4) {
    dialog.alert('联机房间最多支持4人，请先将剧本联机人数调整到4人及以下。')
    return
  }

  // 仅沿用当前选择剧本（或自由模式），不在“创建房间”阶段预创建历史剧本
  const scenarioPayload = selectedScenario ? sanitizeScenarioPayloadForMultiplayer(selectedScenario) : null
  if (scenarioPayload) {
    scenarioPayload.playMode = normalizeScenarioPlayMode(scenarioPayload.playMode)
    scenarioPayload.dmPrompts = normalizeScenarioDmPrompts(scenarioPayload.dmPrompts, scenarioPayload.dmPrompt)
    scenarioPayload.dmPrompt = scenarioPayload.dmPrompts.default
  }
  const roomPlayMode = scenarioPayload?.playMode || SCENARIO_PLAY_MODE_DEFAULT
  const fixedPlayerCount = Math.min(4, Math.max(2, requestedPlayerCount))
  if (scenarioPayload) {
    scenarioPayload.playerCount = fixedPlayerCount
  }

  isCreatingRoom.value = true
  try {
    const res = await mpStore.createRoom({
      name: roomName,
      maxPlayers: fixedPlayerCount,
      playMode: roomPlayMode,
      scenarioId: scenarioPayload?.id || '',
      scenario: scenarioPayload,
      password: newRoom.value.password,
      isPrivate: newRoom.value.isPrivate
    })

    if (res.success) {
      newRoom.value.maxPlayers = fixedPlayerCount

      const createdRoomId = String(res.room?.id || '').trim()
      if (createdRoomId && scenarioPayload) {
        const enqueuePortraitUpload = typeof mpStore.enqueueRoomPortraitUpload === 'function'
          ? mpStore.enqueueRoomPortraitUpload.bind(mpStore)
          : (typeof mpStore.uploadRoomCharacterPortraits === 'function'
            ? mpStore.uploadRoomCharacterPortraits.bind(mpStore)
            : null)

        if (enqueuePortraitUpload) {
          enqueuePortraitUpload({
            roomId: createdRoomId,
            scenario: scenarioPayload
          }).then((uploadResult) => {
            if (!uploadResult || uploadResult.success) return
            console.warn('[MultiplayerHub] 房间人物形象批量上传存在失败项，已回退为无形象继续游玩:', uploadResult)
          }).catch((uploadError) => {
            console.warn('[MultiplayerHub] 房间人物形象批量上传失败，已回退为无形象继续游玩:', uploadError)
          })
        } else {
          console.warn('[MultiplayerHub] 当前 Store 未暴露人物形象上传方法，已跳过房间形象上传。')
        }
        
        const enqueueRegexUpload = typeof mpStore.enqueueRoomRegexUpload === 'function'
          ? mpStore.enqueueRoomRegexUpload.bind(mpStore)
          : null
          
        if (enqueueRegexUpload) {
          enqueueRegexUpload({
            roomId: createdRoomId,
            scenario: scenarioPayload
          }).catch((err) => {
            console.warn('[MultiplayerHub] 房间正则清单上传失败:', err)
          })
        }
      }

      emit('enter-room', res.room)
    } else {
      dialog.alert(res.message || '创建失败')
    }
  } finally {
    isCreatingRoom.value = false
  }
}

function playHover() {
  soundManager.playHover()
}

function playClick() {
  soundManager.playClick()
}

function close() {
  if (isJoinLoading.value) {
    cancelJoinRequest()
  }
  playClick()
  emit('close')
}
</script>

<style scoped>
/* ===== 完全复用账户档案的样式体系 ===== */
.account-settings-screen {
  --gold-primary: #20c997;
  --gold-light: #3abf9e;
  --gold-glow: rgba(32, 201, 151, 0.4);
  --bg-dark: #ecf2ee;
  --text-primary: #1f2e28;
  --text-secondary: #555;
  --text-dim: rgba(31, 46, 40, 0.6);
  --glass-bg: #fff;
  --glass-border: #1f2e28;
  
  position: fixed;
  inset: 0;
  display: flex;
  justify-content: center;
  align-items: center;
  z-index: 500;
  font-family: 'Helvetica Neue', Helvetica, Arial, 'Noto Sans SC', sans-serif;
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
  filter: blur(8px) brightness(0.8) grayscale(0.2);
  transform: scale(1.1);
}

.bg-overlay {
  position: absolute;
  inset: 0;
  background: rgba(236, 242, 238, 0.85);
  backdrop-filter: blur(10px);
}

.main-content {
  position: relative;
  z-index: 10;
  width: 100%;
  max-width: 600px;
  display: flex;
  flex-direction: column;
  padding: 20px;
  height: 90vh;
  max-height: 90vh;
}

.header-section {
  text-align: center;
  margin-bottom: 20px;
  flex-shrink: 0;
}

.header-icon {
  position: relative;
  width: 60px;
  height: 60px;
  margin: 0 auto 15px;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 28px;
  color: #fff;
  background: var(--gold-primary);
  border: 3px solid var(--glass-border);
  border-radius: 12px;
  box-shadow: 4px 4px 0 var(--glass-border);
  transition: transform 0.3s cubic-bezier(0.34, 1.56, 0.64, 1);
  z-index: 2;
}

.header-icon:hover {
  transform: translateY(-4px) scale(1.05);
}

.icon-pulse {
  animation: floatIcon 3s ease-in-out infinite;
}

@keyframes floatIcon {
  0%, 100% { transform: translateY(0); }
  50% { transform: translateY(-4px); }
}

.icon-ring {
  position: absolute;
  inset: -6px;
  border: 2px solid var(--gold-primary);
  border-radius: 16px;
  opacity: 0;
  pointer-events: none;
}

.ring-1 {
  animation: rippleOut 2.5s cubic-bezier(0.25, 1, 0.5, 1) infinite;
}

.ring-2 {
  animation: rippleOut 2.5s cubic-bezier(0.25, 1, 0.5, 1) infinite 1.25s;
}

@keyframes rippleOut {
  0% { transform: scale(0.8); opacity: 0.8; }
  100% { transform: scale(1.5); opacity: 0; }
}

.page-title {
  position: relative;
  font-size: 32px;
  color: var(--text-primary);
  margin: 0 0 8px;
  letter-spacing: 4px;
  font-weight: 900;
  text-transform: uppercase;
  display: inline-block;
  text-shadow: 2px 2px 0px rgba(255, 255, 255, 0.8);
}

.page-subtitle {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  font-size: 14px;
  color: var(--gold-primary);
  letter-spacing: 3px;
  margin-bottom: 15px;
  text-transform: uppercase;
  font-weight: 900;
}

.signal-icon {
  font-size: 12px;
  animation: blinkSignal 1.5s step-end infinite;
}

@keyframes blinkSignal {
  0%, 100% { opacity: 1; }
  50% { opacity: 0.4; }
}

.title-decoration.active {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 15px;
  margin-bottom: 20px;
}

.deco-line {
  width: 60px;
  height: 2px;
  background: var(--text-dim);
  opacity: 0.3;
  position: relative;
}

.deco-line::after {
  content: '';
  position: absolute;
  top: -2px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--text-dim);
}

.deco-line.left::after { right: 0; }
.deco-line.right::after { left: 0; }

.deco-diamond {
  width: 10px;
  height: 10px;
  background: var(--gold-primary);
  transform: rotate(45deg);
  box-shadow: 0 0 8px var(--gold-glow);
  animation: spinDiamond 4s linear infinite;
}

@keyframes spinDiamond {
  from { transform: rotate(45deg); }
  to { transform: rotate(405deg); }
}

.settings-card {
  position: relative;
  background: #f7f9f8;
  border-radius: 12px;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  flex: 1;
  min-height: 0;
  border: 3px solid var(--glass-border);
  box-shadow: 4px 4px 0 rgba(31, 46, 40, 0.1);
}

.card-border, .card-frame {
  display: none;
}

.panel-content {
  flex: 1;
  overflow-y: auto;
  padding: 24px;
}

/* 导航 Tab */
.account-tab-bar {
  display: flex;
  gap: 10px;
  margin-bottom: 16px;
  padding: 0;
  border-bottom: 3px solid var(--glass-border);
}

.account-tab-btn {
  flex: 1;
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  min-height: 40px;
  border: 3px solid transparent;
  border-bottom: none;
  border-radius: 8px 8px 0 0;
  background: transparent;
  color: var(--text-secondary);
  font-size: 14px;
  font-weight: 900;
  cursor: pointer;
  transition: all 0.25s ease;
}

.account-tab-btn i {
  color: inherit;
  font-size: 12px;
}

.account-tab-btn:hover {
  color: var(--text-primary);
  background: rgba(255,255,255,0.5);
}

.account-tab-btn.active {
  color: var(--text-primary);
  background: #fff;
  border-color: var(--glass-border);
  margin-bottom: -3px;
  border-bottom: 3px solid #fff;
}

.account-tab-btn.active i {
  color: var(--gold-primary);
}

/* 内部视图动画 */
.tab-content {
  animation: fadeIn 0.3s ease;
  padding-top: 15px;
}

@keyframes fadeIn {
  from { opacity: 0; transform: translateY(10px); }
  to { opacity: 1; transform: translateY(0); }
}

/* 底部操作栏 */
.action-bar {
  margin-top: 20px;
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.right-actions {
  display: flex;
  gap: 10px;
}

.action-btn {
  background: #fff;
  border: 2px solid var(--glass-border);
  padding: 10px 20px;
  font-size: 14px;
  font-weight: bold;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 12px;
  transition: all 0.3s;
  color: var(--text-primary);
  border-radius: 6px;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.action-btn:hover {
  background: var(--gold-primary);
  color: #fff;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
}

.back-btn {
  color: var(--text-primary);
}

/* 组件内特有样式 */
.rooms-view .action-bar {
  margin-top: 0;
  margin-bottom: 10px;
}

/* 筛选栏样式 */
.filter-bar {
  display: flex;
  flex-direction: column;
  gap: 12px;
  margin-bottom: 20px;
  padding: 12px;
  background: #fff;
  border-radius: 8px;
  border: 2px solid var(--glass-border);
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.filter-controls {
  display: flex;
  gap: 10px;
  align-items: center;
  flex-wrap: wrap;
}

.filter-item {
  position: relative;
  display: flex;
  align-items: center;
  background: #f7f9f8;
  border: 1px solid var(--glass-border);
  border-radius: 6px;
  padding: 0 12px;
  height: 36px;
  transition: all 0.3s ease;
}

.filter-item:hover, .filter-item:focus-within {
  border-color: var(--gold-primary);
  background: #fff;
}

.filter-item i {
  color: var(--text-primary);
  margin-right: 8px;
  font-size: 13px;
}

.search-box {
  width: 100%;
}

.select-box {
  flex: 1;
  min-width: 110px;
}

@media (min-width: 650px) {
  .filter-bar {
    flex-direction: row;
    flex-wrap: nowrap;
    align-items: center;
  }
  .search-box {
    flex: 1;
    width: auto;
  }
  .filter-controls {
    flex: 0 0 auto;
    flex-wrap: nowrap;
  }
  .select-box {
    flex: 0 0 auto;
    width: 120px;
  }
}

.glass-input, .glass-select {
  background: transparent;
  border: none;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: bold;
  outline: none;
  width: 100%;
  height: 100%;
}

.glass-input::placeholder {
  color: #999;
}

.glass-select option {
  background: #fff;
  color: var(--text-primary);
}

.refresh-btn {
  background: #fff;
  border: 2px solid var(--glass-border);
  color: var(--text-primary);
  padding: 0 16px;
  height: 36px;
  border-radius: 6px;
  cursor: pointer;
  font-size: 13px;
  font-weight: bold;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  transition: all 0.2s;
  margin-left: auto;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.refresh-btn:hover {
  background: var(--gold-primary);
  color: #fff;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
}

/* 内部卡片样式 (无底色) */
.inner-card {
  border: 2px solid var(--glass-border);
  background: #fff;
  border-radius: 8px;
  padding: 20px;
  margin-bottom: 15px;
  transition: all 0.3s ease;
}

.room-card {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border: 2px solid var(--glass-border);
  background: #fff;
  border-radius: 8px;
  margin-bottom: 10px;
  transition: all 0.3s ease;
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.room-card:hover {
  border-color: var(--gold-primary);
  box-shadow: 4px 4px 0 var(--gold-primary);
  transform: translateY(-2px);
}

.room-card-left {
  display: flex;
  align-items: center;
  gap: 15px;
  flex: 1;
  min-width: 0;
}

.room-info {
  flex: 1;
  min-width: 0;
}

.room-mode-badge {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  width: 50px;
  flex-shrink: 0;
  background: transparent;
}

.room-mode-badge i {
  font-size: 24px;
  margin-bottom: 6px;
}

.mode-text {
  font-size: 12px;
  font-weight: 900;
  letter-spacing: 1px;
}

.mode-trpg {
  color: var(--gold-primary);
}

.mode-immersive {
  color: #9b59b6;
}

.room-name {
  margin: 0 0 8px 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 900;
  display: flex;
  align-items: center;
  gap: 8px;
}

.lock-icon {
  color: #e74c3c;
  font-size: 12px;
}

.room-meta {
  display: flex;
  gap: 15px;
  color: #555;
  font-size: 12px;
  font-weight: bold;
}

.meta-item {
  display: flex;
  align-items: center;
  gap: 5px;
}

.join-btn {
  background: var(--gold-primary);
  border: 2px solid var(--glass-border);
  color: #fff;
  padding: 8px 24px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-weight: 900;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.join-btn:hover:not(:disabled) {
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
  background: #18b385;
}

.join-btn:disabled {
  background: #e0e0e0;
  border-color: #999;
  color: #888;
  cursor: not-allowed;
  box-shadow: none;
}

/* 剧本列表样式 */
.action-bar-small {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 15px;
  font-size: 13px;
  color: var(--text-secondary);
  font-weight: bold;
}

.scenario-top-actions {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
  justify-content: flex-end;
}

.hidden-file-input {
  display: none;
}

.scenario-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.scenario-card {
  position: relative;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px 20px;
  border: 2px solid var(--glass-border);
  background: #fff;
  border-radius: 8px;
  margin-bottom: 0;
  overflow: visible;
  box-shadow: 2px 2px 0 rgba(31, 46, 40, 0.1);
}

.scenario-card:hover {
  border-color: var(--gold-primary);
  box-shadow: 4px 4px 0 var(--gold-primary);
  transform: translateY(-2px);
}

.scenario-name {
  margin: 0 0 8px 0;
  color: var(--text-primary);
  font-size: 16px;
  font-weight: 900;
}

.history-scenario-card {
  border-color: #3498db;
}

.history-badge {
  position: absolute;
  top: -10px;
  left: 12px;
  padding: 2px 10px;
  font-size: 11px;
  letter-spacing: 1px;
  color: #fff;
  background: #3498db;
  border: 1px solid #1f2e28;
  border-radius: 4px;
  font-weight: bold;
}

.history-source {
  margin-bottom: 8px;
  font-size: 12px;
  color: #555;
  font-weight: bold;
}

.scenario-meta {
  display: flex;
  gap: 15px;
  color: #555;
  font-size: 12px;
  font-weight: bold;
}

.scenario-actions {
  display: flex;
  gap: 10px;
}

.action-btn-small {
  background: #fff;
  border: 2px solid var(--glass-border);
  color: var(--text-primary);
  padding: 6px 12px;
  border-radius: 6px;
  cursor: pointer;
  transition: all 0.2s;
  font-size: 13px;
  font-weight: 900;
  display: flex;
  align-items: center;
  gap: 6px;
  box-shadow: 2px 2px 0 var(--glass-border);
}

.action-btn-small:hover {
  background: var(--gold-primary);
  color: #fff;
  transform: translate(-1px, -1px);
  box-shadow: 3px 3px 0 var(--glass-border);
}

.action-btn-small.export:hover {
  background: #3498db;
  color: #fff;
}

.action-btn-small.delete:hover {
  background: #e74c3c;
  color: #fff;
}

.scenario-action-btn {
  white-space: nowrap;
}

.join-loading-notice {
  margin-top: 12px;
  padding: 12px 14px;
  border: 2px solid var(--gold-primary);
  border-radius: 8px;
  background: #eefaf6;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}

.join-loading-head {
  display: flex;
  align-items: center;
  gap: 10px;
  color: var(--text-primary);
  font-size: 13px;
  font-weight: bold;
}

.join-loading-cancel {
  border: 1px solid #e74c3c;
  background: #fff;
  color: #e74c3c;
  border-radius: 4px;
  height: 34px;
  padding: 0 12px;
  font-size: 12px;
  cursor: pointer;
  transition: all 0.2s ease;
  white-space: nowrap;
  font-weight: bold;
}

.join-loading-cancel:hover {
  background: #e74c3c;
  color: #fff;
}

/* 空状态 */
.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 60px 0;
}

.empty-icon {
  font-size: 48px;
  color: var(--gold-primary);
  margin-bottom: 20px;
}

.empty-title {
  color: var(--text-primary);
  font-size: 18px;
  margin-bottom: 8px;
  font-weight: 900;
}

.empty-tip {
  color: #888;
  font-size: 14px;
  font-weight: bold;
}

/* 表单样式复用 */
.form-group {
  margin-bottom: 20px;
}

.form-group label {
  display: block;
  margin-bottom: 8px;
  color: var(--text-primary);
  font-size: 14px;
  font-weight: 900;
}

.text-input {
  width: 100%;
  background: #fff;
  border: 2px solid var(--glass-border);
  color: var(--text-primary);
  padding: 12px 15px;
  border-radius: 6px;
  font-size: 14px;
  font-weight: bold;
  transition: all 0.3s ease;
}

.text-input:focus {
  outline: none;
  border-color: var(--gold-primary);
  box-shadow: 2px 2px 0 var(--glass-border);
}

.select-input option {
  background: #fff;
  color: var(--text-primary);
}

.checkbox-group {
  display: flex;
  align-items: center;
}

.checkbox-label {
  display: flex;
  align-items: center;
  cursor: pointer;
  color: var(--text-primary) !important;
  font-weight: bold;
  user-select: none;
}

.checkbox-label input {
  display: none;
}

.checkbox-custom {
  display: inline-block;
  width: 18px;
  height: 18px;
  border: 2px solid var(--glass-border);
  background: #fff;
  border-radius: 4px;
  margin-right: 10px;
  position: relative;
  transition: all 0.2s;
  flex-shrink: 0;
}

.checkbox-label input:checked + .checkbox-custom {
  background: var(--gold-primary);
}

.checkbox-label input:checked + .checkbox-custom::after {
  content: '✓';
  position: absolute;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  color: #fff;
  font-size: 12px;
  font-weight: bold;
}

.create-action {
  margin-top: 30px;
  display: flex;
  justify-content: center;
}

.primary-btn {
  background: var(--gold-primary);
  color: #fff;
  border: 2px solid var(--glass-border);
  padding: 12px 40px;
  border-radius: 8px;
  font-size: 18px;
  font-weight: 900;
  cursor: pointer;
  display: flex;
  align-items: center;
  gap: 10px;
  transition: all 0.3s ease;
  box-shadow: 4px 4px 0 var(--glass-border);
}

.primary-btn:hover {
  transform: translate(-2px, -2px);
  box-shadow: 6px 6px 0 var(--glass-border);
  background: #18b385;
}

.primary-btn:disabled {
  background: #e0e0e0;
  border-color: #999;
  color: #888;
  cursor: not-allowed;
  transform: none;
  box-shadow: none;
}

.primary-btn:disabled:hover {
  transform: none;
  box-shadow: none;
}

/* ===== 底部操作栏 ===== */
.panel-footer {
  padding: 20px 40px;
  background: rgba(15, 15, 26, 0.8);
  border-top: 1px solid rgba(212, 168, 83, 0.2);
  display: flex;
  justify-content: flex-end;
  z-index: 2;
}

.footer-btn {
  background: transparent;
  border: none;
  color: rgba(255, 255, 255, 0.6);
  font-size: 14px;
  cursor: pointer;
  padding: 8px 16px;
  transition: color 0.2s;
  display: flex;
  align-items: center;
  gap: 8px;
}

.footer-btn:hover {
  color: #fff;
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

.settings-enter-active .main-content,
.settings-leave-active .main-content {
  transition: transform 0.4s cubic-bezier(0.34, 1.56, 0.64, 1), opacity 0.4s ease;
}

.settings-enter-from .main-content,
.settings-leave-to .main-content {
  transform: scale(0.95) translateY(20px);
  opacity: 0;
}

/* 响应式 */
@media (max-width: 768px) {
  .account-settings-screen {
    padding-bottom: env(safe-area-inset-bottom, 0px);
  }

  .main-content {
    height: 100vh;
    height: 100dvh;
    max-height: 100dvh;
    padding: 0 0 calc(env(safe-area-inset-bottom, 0px) + 8px);
    max-width: 100%;
  }

  .settings-card {
    border-radius: 20px 20px 0 0;
    border-bottom: none;
    border-left: none;
    border-right: none;
  }
  
  .card-border {
    border-radius: 20px 20px 0 0;
    border-bottom: none;
    border-left: none;
    border-right: none;
  }

  .panel-content {
    padding: 18px 14px 12px;
  }

  .action-bar {
    margin-top: 10px;
    padding: 0 14px calc(env(safe-area-inset-bottom, 0px) + 4px);
    flex-shrink: 0;
  }

  .right-actions {
    width: 100%;
    justify-content: flex-end;
  }

  .scenario-action-bar {
    flex-direction: column;
    align-items: stretch;
    gap: 10px;
  }

  .scenario-action-bar > span {
    font-size: 12px;
    line-height: 1.5;
  }

  .scenario-top-actions {
    width: 100%;
    display: grid;
    grid-template-columns: repeat(2, minmax(0, 1fr));
    gap: 8px;
  }

  .scenario-action-btn {
    margin-left: 0 !important;
    width: 100%;
    min-width: 0;
    height: 40px;
    padding: 0 8px;
    font-size: 14px;
    white-space: nowrap;
  }
}

@media (max-width: 480px) {
  .account-tab-bar {
    flex-direction: column;
  }

  .scenario-top-actions {
    grid-template-columns: 1fr;
  }

  .scenario-action-btn {
    font-size: 13px;
  }
}

/* ===== 黑夜模式 ===== */
.account-settings-screen.dark-mode {
  --gold-primary: #2dd4a8;
  --gold-light: #5aecc8;
  --gold-glow: rgba(45, 212, 168, 0.35);
  --bg-dark: #0f1115;
  --text-primary: #e0e4e8;
  --text-secondary: rgba(224, 228, 232, 0.65);
  --text-dim: rgba(224, 228, 232, 0.4);
  --glass-bg: rgba(18, 22, 30, 0.95);
  --glass-border: rgba(255, 255, 255, 0.18);
}

.dark-mode .bg-overlay {
  background: rgba(12, 14, 20, 0.92);
}

.dark-mode .bg-image {
  filter: blur(8px) brightness(0.25) grayscale(0.4);
}

.dark-mode .page-title {
  color: var(--text-primary);
  text-shadow: none;
}

.dark-mode .settings-card {
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--glass-border);
  box-shadow: 0 8px 32px rgba(0, 0, 0, 0.5);
}

.dark-mode .panel-content {
  scrollbar-color: var(--gold-primary) rgba(255,255,255,0.05);
}

.dark-mode .account-tab-btn {
  color: var(--text-secondary);
}

.dark-mode .account-tab-btn:hover {
  color: var(--text-primary);
  background: rgba(255, 255, 255, 0.06);
}

.dark-mode .account-tab-btn.active {
  color: var(--text-primary);
  background: rgba(20, 24, 32, 0.95);
  border-color: var(--glass-border);
  border-bottom-color: rgba(20, 24, 32, 0.95);
}

.dark-mode .account-tab-bar {
  border-bottom-color: var(--glass-border);
}

.dark-mode .filter-bar {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  box-shadow: none;
}

.dark-mode .filter-item {
  background: rgba(40, 46, 58, 0.8);
  border-color: var(--glass-border);
}

.dark-mode .filter-item:hover,
.dark-mode .filter-item:focus-within {
  border-color: var(--gold-primary);
  background: rgba(50, 56, 68, 0.8);
}

.dark-mode .filter-item i {
  color: var(--text-secondary);
}

.dark-mode .glass-input {
  color: var(--text-primary);
}

.dark-mode .glass-input::placeholder {
  color: rgba(255, 255, 255, 0.35);
}

.dark-mode .glass-select {
  color: var(--text-primary);
}

.dark-mode .glass-select option {
  background: #1a1e28;
  color: var(--text-primary);
}

.dark-mode .refresh-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .refresh-btn:hover {
  background: var(--gold-primary);
  color: #0f1115;
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .inner-card {
  border-color: var(--glass-border);
  background: rgba(30, 35, 45, 0.7);
}

.dark-mode .room-card {
  border-color: var(--glass-border);
  background: rgba(25, 30, 40, 0.85);
  box-shadow: none;
}

.dark-mode .room-card:hover {
  border-color: var(--gold-primary);
  box-shadow: 0 0 16px var(--gold-glow);
  transform: translateY(-2px);
}

.dark-mode .mode-trpg {
  color: var(--gold-primary);
}

.dark-mode .mode-immersive {
  color: #af7ac5;
}

.dark-mode .room-name {
  color: var(--text-primary);
}

.dark-mode .room-meta {
  color: var(--text-secondary);
}

.dark-mode .join-btn {
  background: var(--gold-primary);
  border-color: var(--glass-border);
  color: #0f1115;
  box-shadow: none;
}

.dark-mode .join-btn:hover:not(:disabled) {
  background: var(--gold-light);
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .join-btn:disabled {
  background: rgba(60, 65, 75, 0.6);
  border-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.3);
}

.dark-mode .scenario-card {
  border-color: var(--glass-border);
  background: rgba(25, 30, 40, 0.85);
  box-shadow: none;
}

.dark-mode .scenario-card:hover {
  border-color: var(--gold-primary);
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .scenario-name {
  color: var(--text-primary);
}

.dark-mode .scenario-meta {
  color: var(--text-secondary);
}

.dark-mode .history-scenario-card {
  border-color: #2980b9;
}

.dark-mode .history-badge {
  background: #2980b9;
  border-color: rgba(255, 255, 255, 0.2);
}

.dark-mode .history-source {
  color: var(--text-secondary);
}

.dark-mode .action-btn {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .action-btn:hover {
  background: var(--gold-primary);
  color: #0f1115;
  box-shadow: 0 0 12px var(--gold-glow);
}

.dark-mode .action-btn-small {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
  box-shadow: none;
}

.dark-mode .action-btn-small:hover {
  background: var(--gold-primary);
  color: #0f1115;
  box-shadow: 0 0 8px var(--gold-glow);
}

.dark-mode .action-btn-small.delete:hover {
  background: #e74c3c;
  color: #fff;
}

.dark-mode .action-btn-small.export:hover {
  background: #3498db;
  color: #fff;
}

.dark-mode .join-loading-notice {
  background: rgba(45, 212, 168, 0.08);
  border-color: var(--gold-primary);
}

.dark-mode .join-loading-cancel {
  background: transparent;
  border-color: #e74c3c;
  color: #ff6b6b;
}

.dark-mode .join-loading-cancel:hover {
  background: #e74c3c;
  color: #fff;
}

.dark-mode .empty-state .empty-title {
  color: var(--text-primary);
}

.dark-mode .empty-state .empty-tip {
  color: var(--text-secondary);
}

.dark-mode .form-group label {
  color: var(--text-primary);
}

.dark-mode .text-input {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
  color: var(--text-primary);
}

.dark-mode .text-input:focus {
  border-color: var(--gold-primary);
  box-shadow: 0 0 8px var(--gold-glow);
}

.dark-mode .select-input option {
  background: #1a1e28;
  color: var(--text-primary);
}

.dark-mode .checkbox-label {
  color: var(--text-primary) !important;
}

.dark-mode .checkbox-custom {
  background: rgba(30, 35, 45, 0.9);
  border-color: var(--glass-border);
}

.dark-mode .primary-btn {
  background: var(--gold-primary);
  color: #0f1115;
  border-color: var(--glass-border);
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .primary-btn:hover {
  background: var(--gold-light);
  box-shadow: 0 0 24px var(--gold-glow);
}

.dark-mode .primary-btn:disabled {
  background: rgba(60, 65, 75, 0.6);
  border-color: rgba(255, 255, 255, 0.1);
  color: rgba(255, 255, 255, 0.3);
  box-shadow: none;
}

.dark-mode .action-bar-small {
  color: var(--text-secondary);
}

.dark-mode .header-icon {
  background: var(--gold-primary);
  border-color: var(--glass-border);
  box-shadow: 0 0 16px var(--gold-glow);
}

.dark-mode .deco-line {
  background: var(--text-dim);
}

.dark-mode .deco-line::after {
  background: var(--text-dim);
}
</style>