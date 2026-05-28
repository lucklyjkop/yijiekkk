<template>
  <div class="main-game-screen">
    <!-- ===== 背景层 ===== -->
    <div class="background-layer">
      <div class="bg-image" :style="{ backgroundImage: `url(${startBg})` }"></div>
      <div class="bg-vignette"></div>
      <div class="bg-overlay"></div>
      
      <!-- 飘动光点 -->
      <div class="floating-lights">
        <div
          v-for="i in 30"
          :key="i"
          class="light-particle"
          :style="getParticleStyle(i)"
        ></div>
      </div>
      
      <!-- 魔法光线 -->
      <div class="magic-rays">
        <div class="ray ray-1"></div>
        <div class="ray ray-2"></div>
        <div class="ray ray-3"></div>
      </div>
    </div>

    <!-- ===== 左上角提示词查看器 ===== -->
    <div class="prompt-viewer-trigger" @click="togglePromptViewer" @mouseenter="soundManager.playHover()">
      <div class="letter-3d">
        <div class="letter-front">
          <i class="fas fa-scroll"></i>
        </div>
        <div class="letter-back"></div>
        <div class="letter-shadow"></div>
      </div>
      <span class="prompt-label">提示词</span>
      <div class="prompt-indicator" v-if="isGenerating">
        <div class="pulse-dot"></div>
      </div>
    </div>

    <!-- ===== 左侧记忆系统入口 ===== -->
    <div class="memory-viewer-trigger" @click="toggleMemoryViewer" @mouseenter="soundManager.playHover()">
      <div class="memory-circle">
        <i class="fas fa-brain"></i>
      </div>
      <span class="memory-label">记忆</span>
    </div>

    <!-- ===== 左侧向量系统入口 (占位) ===== -->
    <div class="vector-viewer-trigger" @click="toggleMemoryViewer" @mouseenter="soundManager.playHover()">
      <div class="vector-circle">
        <i class="fas fa-database"></i>
      </div>
      <span class="vector-label">向量</span>
    </div>

    <!-- 提示词查看弹窗 -->
    <Transition name="prompt-modal">
      <div v-if="showPromptViewer" class="prompt-viewer-overlay" @click.self="showPromptViewer = false">
        <div class="prompt-viewer-modal">
          <div class="prompt-modal-header">
            <div class="header-decoration left"></div>
            <h3>
              <i class="fas fa-scroll"></i>
              <span>当前提示词</span>
            </h3>
            <div class="header-decoration right"></div>
            <button class="close-btn" @click="showPromptViewer = false">
              <i class="fas fa-times"></i>
            </button>
          </div>
          <div class="prompt-modal-body">
            <div v-if="currentPromptMessages && currentPromptMessages.length > 0" class="prompt-content">
              <div v-for="(msg, idx) in currentPromptMessages" :key="idx" class="prompt-section">
                <div class="section-header">
                  <i :class="getRoleIcon(msg.role)"></i>
                  <span>{{ msg.role.toUpperCase() }}</span>
                </div>
                <pre class="section-content">{{ msg.content }}</pre>
              </div>
            </div>
            <div v-else class="no-prompt">
              <i class="fas fa-feather-alt"></i>
              <p>暂无提示词记录</p>
              <span>发送消息后将显示最新的提示词</span>
            </div>
          </div>
          <div class="prompt-modal-footer">
            <button class="copy-btn" @click="copyPrompt" :disabled="!currentPromptMessages">
              <i class="fas fa-copy"></i>
              <span>{{ copySuccess ? '已复制!' : '复制提示词' }}</span>
            </button>
          </div>
        </div>
      </div>
    </Transition>

    <!-- 记忆系统设置弹窗 -->
    <MemorySettings
      :visible="showMemoryViewer"
      @close="showMemoryViewer = false"
    />

    <!-- ===== 顶部信息条 ===== -->
    <header class="top-bar">
      <!-- 左侧：位置信息 -->
      <div class="location-section">
        <div class="location-card">
          <div class="location-icon">
            <i class="fas fa-map-marker-alt"></i>
          </div>
          <div class="location-info">
            <span class="location-label">当前位置</span>
            <span class="location-name">{{ currentLocation }}</span>
          </div>
        </div>
        
        <div class="era-badge" v-if="characterData?.era">
          <i class="fas fa-hourglass-half"></i>
          <span>{{ characterData.era.name }}</span>
        </div>
      </div>

      <!-- 中央：时间天气 -->
      <div class="time-weather-section">
        <div class="time-weather-card">
          <div class="weather-icon">
            <i :class="weatherIcon"></i>
          </div>
          <div class="time-info">
            <span class="time-period">{{ displayTimePeriod }}</span>
            <span class="game-day" v-if="fullDateDisplay">{{ fullDateDisplay }}</span>
            <span class="game-day" v-else>第 {{ gameDay }} 天</span>
          </div>
        </div>
      </div>

      <!-- 右侧：设置菜单 -->
      <div class="menu-section">
        <button class="menu-btn" @click="openSettings" @mouseenter="soundManager.playHover()">
          <i class="fas fa-cog"></i>
        </button>
        <button class="menu-btn" @click="toggleMenu" @mouseenter="soundManager.playHover()">
          <i class="fas fa-bars"></i>
        </button>
      </div>
    </header>

    <!-- ===== 主内容区 ===== -->
    <main class="main-content">
      <!-- 左下角角色面板 -->
      <aside class="character-panel">
        <!-- 头像区域 -->
        <div class="avatar-section">
          <div class="avatar-frame">
            <div class="avatar-glow"></div>
            <img
              v-if="characterData?.portraitId"
              :src="portraitUrl"
              alt="角色头像"
              class="avatar-image"
            />
            <div v-else class="avatar-placeholder">
              <i class="fas fa-user"></i>
            </div>
            <div class="level-badge">
              <span>{{ displayLevel }}</span>
            </div>
          </div>
          <div class="character-name-section">
            <span class="character-name">{{ characterData?.name || '旅者' }}</span>
            <span class="race-icon" v-if="characterData?.race">
              <i :class="getRaceIconData(characterData.race)"></i>
            </span>
          </div>
        </div>

        <!-- 状态条区域 -->
        <div class="status-bars">
          <!-- HP条 -->
          <div class="status-bar hp-bar">
            <div class="bar-icon">
              <i class="fas fa-heart"></i>
            </div>
            <div class="bar-track">
              <div class="bar-fill" :style="{ width: hpPercent + '%' }"></div>
              <div class="bar-glow"></div>
            </div>
            <div class="bar-text">
              <span class="bar-current">{{ currentHp }}</span>
              <span class="bar-separator">/</span>
              <span class="bar-max">{{ maxHp }}</span>
            </div>
          </div>

          <!-- MP条 -->
          <div class="status-bar mp-bar">
            <div class="bar-icon">
              <i class="fas fa-star"></i>
            </div>
            <div class="bar-track">
              <div class="bar-fill" :style="{ width: mpPercent + '%' }"></div>
              <div class="bar-glow"></div>
            </div>
            <div class="bar-text">
              <span class="bar-current">{{ currentMp }}</span>
              <span class="bar-separator">/</span>
              <span class="bar-max">{{ maxMp }}</span>
            </div>
          </div>
        </div>

        <!-- 快捷属性展示 -->
        <div class="quick-stats">
          <div
            v-for="stat in quickStats"
            :key="stat.key"
            class="stat-gem"
            :style="{ '--stat-color': stat.color }"
            :title="`${stat.name}: ${stat.value}`"
          >
            <i :class="stat.icon"></i>
            <span class="stat-value">{{ stat.value }}</span>
          </div>
        </div>

        <!-- 天赋预览 -->
        <div class="talents-preview" v-if="characterData?.talents?.length">
          <div
            v-for="talent in displayTalents"
            :key="talent.id"
            class="talent-icon"
            :class="getTalentRarityClass(talent)"
            :title="talent.name"
          >
            <i :class="talent.icon || 'fas fa-gem'"></i>
          </div>
          <div v-if="characterData.talents.length > 4" class="talent-more">
            +{{ characterData.talents.length - 4 }}
          </div>
        </div>
      </aside>

      <!-- 中央故事区域 -->
      <section class="story-section">
        <div class="story-container" ref="storyContainer">
          <!-- 消息列表 -->
          <div
            v-for="(msg, index) in messages"
            :key="index"
            class="message-item"
            :class="`message-${msg.type}`"
          >
            <!-- 删除按钮 -->
            <button class="delete-msg-btn" @click="deleteMessage(index)" title="删除消息">
              <i class="fas fa-times"></i>
            </button>
            <!-- 叙述消息 -->
            <template v-if="msg.type === 'narration'">
              <div class="narration-content">
                <MessageRenderer :content="msg.content" :is-streaming="isGenerating && index === messages.length - 1" />
              </div>
              <div class="narration-divider">
                <div class="divider-line"></div>
                <i class="fas fa-feather-alt"></i>
                <div class="divider-line"></div>
              </div>
            </template>

            <!-- 对话消息 -->
            <template v-else-if="msg.type === 'dialogue'">
              <div class="dialogue-wrapper">
                <div class="speaker-badge" :style="{ '--speaker-color': msg.color || '#d4a853' }">
                  {{ msg.speaker }}
                </div>
                <div class="dialogue-bubble">
                  <MessageRenderer :content="msg.content" class="dialogue-text" :is-streaming="isGenerating && index === messages.length - 1" />
                  <div class="bubble-tail"></div>
                </div>
              </div>
            </template>

            <!-- 行动消息 -->
            <template v-else-if="msg.type === 'action'">
              <div class="action-wrapper">
                <div class="action-icon">
                  <i class="fas fa-angle-double-right"></i>
                </div>
                <div class="action-content">
                  <MessageRenderer :content="msg.content" class="action-text" :is-streaming="isGenerating && index === messages.length - 1" />
                </div>
              </div>
            </template>

            <!-- 系统消息 -->
            <template v-else-if="msg.type === 'system'">
              <div class="system-wrapper">
                <i class="fas fa-info-circle"></i>
                <MessageRenderer :content="msg.content" class="system-text" :is-streaming="isGenerating && index === messages.length - 1" />
              </div>
            </template>
          </div>

          <!-- 生成中动画 -->
          <div v-if="isGenerating" class="generating-indicator">
            <div class="quill-animation">
              <i class="fas fa-feather-alt"></i>
            </div>
            <span class="generating-text">命运之笔正在书写...</span>
          </div>
        </div>

        <!-- 滚动到底部按钮 -->
        <button
          v-if="showScrollButton"
          class="scroll-bottom-btn"
          @click="scrollToBottom"
        >
          <i class="fas fa-chevron-down"></i>
        </button>
      </section>
    </main>

    <!-- ===== 底部操作栏 ===== -->
    <footer class="bottom-bar">
      <!-- 左侧快捷操作 -->
      <div class="quick-actions">
        <button
          v-for="action in quickActions"
          :key="action.id"
          class="quick-action-btn"
          @click="handleQuickAction(action.id)"
          @mouseenter="soundManager.playHover()"
          :title="action.name"
        >
          <i :class="action.icon"></i>
          <span class="action-label">{{ action.name }}</span>
        </button>
      </div>

      <!-- 中央输入区 -->
      <div class="input-section">
        <div class="input-wrapper">
          <div class="input-decor left"></div>
          <textarea
            v-model="inputText"
            class="story-input"
            placeholder="输入你的行动..."
            rows="1"
            @keydown="handleInputKeydown"
            ref="inputRef"
          ></textarea>
          <div class="input-decor right"></div>
          <button
            class="send-btn"
            @click="isGenerating ? cancelGeneration() : sendMessage()"
            :disabled="!isGenerating && !inputText.trim()"
            @mouseenter="soundManager.playHover()"
            :class="{ 'is-generating': isGenerating }"
          >
            <i :class="isGenerating ? 'fas fa-stop' : 'fas fa-paper-plane'"></i>
          </button>
        </div>
        <div class="input-hint">
          <span>电脑端 Enter发送 · Shift+Enter换行 ｜ 手机端 Enter换行</span>
        </div>
      </div>

      <!-- 右侧快捷栏 -->
      <div class="side-shortcuts">
        <button
          v-for="shortcut in sideShortcuts"
          :key="shortcut.id"
          class="shortcut-btn"
          @click="handleShortcut(shortcut.id)"
          @mouseenter="soundManager.playHover()"
          :title="shortcut.name"
        >
          <i :class="shortcut.icon"></i>
          <span v-if="shortcut.badge" class="shortcut-badge">{{ shortcut.badge }}</span>
        </button>
      </div>
    </footer>

    <!-- ===== 右下角装饰书签 ===== -->
    <div class="corner-bookmarks">
      <div 
        v-for="i in 3" 
        :key="i" 
        class="bookmark-item"
        :class="`bookmark-${i}`"
        @click="handleBookmarkClick(i)"
        @mouseenter="soundManager.playHover()"
      >
        <div class="bookmark-diamond"></div>
      </div>
    </div>

    <!-- ===== 菜单弹窗 ===== -->
    <Transition name="fade">
      <div v-if="showMenu" class="menu-overlay" @click.self="showMenu = false">
        <div class="menu-card">
          <div class="menu-header">
            <i class="fas fa-feather-alt"></i>
            <h3>游戏菜单</h3>
            <i class="fas fa-feather-alt"></i>
          </div>
          <div class="menu-options">
            <button class="menu-option" @click="saveGame" @mouseenter="soundManager.playHover()">
              <i class="fas fa-save"></i>
              <span>保存进度</span>
            </button>
            <button class="menu-option" @click="loadGame" @mouseenter="soundManager.playHover()">
              <i class="fas fa-folder-open"></i>
              <span>读取存档</span>
            </button>
            <button class="menu-option" @click="openSettings" @mouseenter="soundManager.playHover()">
              <i class="fas fa-cog"></i>
              <span>系统设置</span>
            </button>
            <button class="menu-option" @click="showHelp" @mouseenter="soundManager.playHover()">
              <i class="fas fa-question-circle"></i>
              <span>帮助指南</span>
            </button>
            <button class="menu-option return-btn" @click="returnToTitle" @mouseenter="soundManager.playHover()">
              <i class="fas fa-home"></i>
              <span>返回标题</span>
            </button>
          </div>
          <button class="menu-close" @click="showMenu = false">
            <i class="fas fa-times"></i>
          </button>
        </div>
      </div>
    </Transition>

    <!-- Video Player -->
    <StoryVideoPlayer
      :visible="showVideoPlayer"
      :videoUrl="currentVideoUrl"
      :title="currentVideoTitle"
      :prompt="currentVideoPrompt"
      @close="showVideoPlayer = false"
    />
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick, watch } from 'vue'
import { useAppStore } from '../stores/appStore'
import { soundManager } from '../utils/sound'
import { db } from '../utils/db'
import { useApi } from '../composables/useApi'
import { useVariableSystem } from '../composables/useVariableSystem'
import { buildChatMessages, MacroEngine } from '../utils/prompt-utils'
import { useMemorySystem } from '../composables/useMemorySystem'
import { useStoryVideo } from '../composables/useStoryVideo'
import MemorySettings from './MemorySettings.vue'
import StoryVideoPlayer from './StoryVideoPlayer.vue'
import MessageRenderer from './MessageRenderer.vue'
import startBg from '../assets/start_bg.jpg'

const props = defineProps({
  characterData: {
    type: Object,
    required: true
  },
  lifeData: {
    type: Object,
    default: null
  }
})

const emit = defineEmits(['back', 'save'])

const store = useAppStore()
const { callAI } = useApi()
const memorySystem = useMemorySystem()
const variableSystem = useVariableSystem()

// Refs
const storyContainer = ref(null)
const inputRef = ref(null)

// 状态
const showMenu = ref(false)
const isGenerating = ref(false)
const abortController = ref(null)
const inputText = ref('')
const messages = ref([])
const showScrollButton = ref(false)
const portraitUrl = ref('')
const showPromptViewer = ref(false)
const currentPromptMessages = ref([])
const copySuccess = ref(false)

const showMemoryViewer = ref(false)

// Video System
const { generateVideoForLayer, resumePolling, getPlaybackUrl } = useStoryVideo()
const showVideoPlayer = ref(false)
const currentVideoUrl = ref('')
const currentVideoTitle = ref('')
const currentVideoPrompt = ref('')
const pendingVideoTaskIds = ref(new Set())

async function openVideoPlayer(task) {
  const url = await getPlaybackUrl(task)
  if (url) {
    currentVideoUrl.value = url
    currentVideoTitle.value = `第 ${task.logIndex + 1} 层`
    currentVideoPrompt.value = task.prompt
    showVideoPlayer.value = true
  }
}

// 游戏状态
const gameDay = ref(1)
const timePeriod = ref('清晨')

// 从变量系统获取完整时间字符串 (支持中英文键名)
const fullDateDisplay = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const timeFromState = varSystemState?.time || varSystemState?.时间
  const timeFromPlayer = varSystemState?.player?.时间 || varSystemState?.player?.time
  const fullTime = timeFromState || timeFromPlayer
  if (fullTime && String(fullTime).trim()) {
    return String(fullTime).trim()
  }
  return ''
})

// 从完整时间字符串中解析时段
const dynamicTimePeriod = computed(() => {
  const ft = fullDateDisplay.value
  if (!ft) return ''
  // 尝试从时间字符串中提取小时来判断时段
  const hourMatch = ft.match(/(\d{1,2})[:：时]/)
  if (hourMatch) {
    const hour = parseInt(hourMatch[1], 10)
    if (hour >= 5 && hour < 8) return '清晨'
    if (hour >= 8 && hour < 11) return '上午'
    if (hour >= 11 && hour < 13) return '中午'
    if (hour >= 13 && hour < 17) return '下午'
    if (hour >= 17 && hour < 19) return '傍晚'
    return '夜晚'
  }
  return ''
})

// 显示用的时段 (优先使用动态解析)
const displayTimePeriod = computed(() => dynamicTimePeriod.value || timePeriod.value)

// 解析HP/MP格式 (支持 "100/100" 或 100)
const parseStatValue = (val) => {
  if (typeof val === 'string' && val.includes('/')) {
    const [curr, max] = val.split('/').map(v => parseInt(v, 10))
    return { current: curr || 0, max: max || 0 }
  }
  const num = parseInt(val, 10) || 0
  return { current: num, max: num }
}

// 从变量系统获取血量和魔力
const hpStats = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const player = varSystemState?.player || {}
  const playerAttrs = {
    ...(player.attributes || {}),
    ...(player.属性 || {})
  }

  // 优先检查 HP 变量 (可能包含 "current/max" 格式)
  if (playerAttrs['HP'] !== undefined) return parseStatValue(playerAttrs['HP'])
  if (playerAttrs['hp'] !== undefined) return parseStatValue(playerAttrs['hp'])
  if (playerAttrs['血量'] !== undefined) return parseStatValue(playerAttrs['血量'])
  // 回退到基础属性计算
  const attrs = props.lifeData?.finalAttributes || props.characterData?.attributes || {}
  const vitality = attrs.vitality || attrs.体质 || 10
  const max = 50 + vitality * 5
  return { current: max, max }
})

const mpStats = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const player = varSystemState?.player || {}
  const playerAttrs = {
    ...(player.attributes || {}),
    ...(player.属性 || {})
  }
  // 优先检查 MP 变量
  if (playerAttrs['MP'] !== undefined) return parseStatValue(playerAttrs['MP'])
  if (playerAttrs['mp'] !== undefined) return parseStatValue(playerAttrs['mp'])
  if (playerAttrs['魔力'] !== undefined) return parseStatValue(playerAttrs['魔力'])
  
  // 回退到基础属性计算
  const attrs = props.lifeData?.finalAttributes || props.characterData?.attributes || {}
  const mana = attrs.mana || attrs.法力 || 5
  const max = 20 + mana * 3
  return { current: max, max }
})

const maxHp = computed(() => hpStats.value.max)
const currentHp = computed(() => Math.min(Math.max(0, hpStats.value.current), maxHp.value))

const maxMp = computed(() => mpStats.value.max)
const currentMp = computed(() => Math.min(Math.max(0, mpStats.value.current), maxMp.value))

// 计算属性
const currentLocation = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const dynamicLocation = varSystemState?.location || varSystemState?.player?.地点 || varSystemState?.player?.location
  if (dynamicLocation) return dynamicLocation

  const bp = props.characterData?.birthplace
  if (bp?.regionInfo?.poi?.name) {
    return bp.regionInfo.poi.name
  }
  if (bp?.regionInfo?.subRegion?.name) {
    return bp.regionInfo.subRegion.name
  }
  if (bp?.regionInfo?.mainRegion?.name) {
    return bp.regionInfo.mainRegion.name
  }
  return '未知之地'
})

const weatherIcon = computed(() => {
  const period = displayTimePeriod.value
  if (period === '清晨' || period === '上午') return 'fas fa-sun'
  if (period === '中午') return 'fas fa-cloud-sun'
  if (period === '下午') return 'fas fa-cloud'
  if (period === '傍晚') return 'fas fa-cloud-sun'
  if (period === '夜晚') return 'fas fa-moon'
  return 'fas fa-sun'
})

const hpPercent = computed(() => {
  if (maxHp.value <= 0) return 0
  return Math.max(0, Math.min(100, (currentHp.value / maxHp.value) * 100))
})

const mpPercent = computed(() => {
  if (maxMp.value <= 0) return 0
  return Math.max(0, Math.min(100, (currentMp.value / maxMp.value) * 100))
})

const quickStats = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const varSystemState = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value
  const player = varSystemState?.player || {}
  const dynamicAttrs = {
    ...(player.attributes || {}),
    ...(player.属性 || {})
  }
  const attrs = Object.keys(dynamicAttrs).length > 0
    ? dynamicAttrs
    : (props.lifeData?.finalAttributes || props.characterData?.attributes || {})

  return [
    { key: '力量', name: '力量', icon: 'fas fa-fist-raised', color: '#ef4444', value: attrs['力量'] || 0 },
    { key: '敏捷', name: '敏捷', icon: 'fas fa-wind', color: '#22c55e', value: attrs['敏捷'] || 0 },
    { key: '智力', name: '智力', icon: 'fas fa-brain', color: '#3b82f6', value: attrs['智力'] || 0 },
    { key: '法力', name: '法力', icon: 'fas fa-hat-wizard', color: '#a855f7', value: attrs['法力'] || 0 }
  ]
})

const displayLevel = computed(() => {
  void (store.runtimeStoryHistoryVersion)
  const player = store.gameGlobalVars.find(v => v.name === 'variableSystemState')?.value?.player || {}
  return Number(player.等级 ?? player.level ?? props.characterData?.level ?? 1)
})

const displayTalents = computed(() => {
  if (!props.characterData?.talents) return []
  return props.characterData.talents.slice(0, 4)
})

// 快捷操作
const quickActions = [
  { id: 'observe', name: '观察', icon: 'fas fa-eye' },
  { id: 'talk', name: '交谈', icon: 'fas fa-comments' },
  { id: 'explore', name: '探索', icon: 'fas fa-walking' },
  { id: 'rest', name: '休息', icon: 'fas fa-campground' }
]

// 侧边快捷栏
const sideShortcuts = [
  { id: 'inventory', name: '背包', icon: 'fas fa-suitcase' },
  { id: 'skills', name: '技能', icon: 'fas fa-magic' },
  { id: 'quests', name: '任务', icon: 'fas fa-scroll', badge: '!' },
  { id: 'map', name: '地图', icon: 'fas fa-map' }
]

// 方法
function getParticleStyle(index) {
  const size = 2 + Math.random() * 4
  const left = Math.random() * 100
  const delay = Math.random() * 10
  const duration = 15 + Math.random() * 10
  const opacity = 0.3 + Math.random() * 0.4
  
  return {
    width: `${size}px`,
    height: `${size}px`,
    left: `${left}%`,
    animationDelay: `${delay}s`,
    animationDuration: `${duration}s`,
    opacity: opacity
  }
}

function getRaceIconData(race) {
  const iconMap = {
    human: 'fas fa-user',
    elf: 'fas fa-leaf',
    dwarf: 'fas fa-hammer',
    orc: 'fas fa-skull',
    demon: 'fas fa-fire',
    angel: 'fas fa-dove',
    dragonborn: 'fas fa-dragon',
    beastkin: 'fas fa-paw'
  }
  return iconMap[race?.id] || 'fas fa-user'
}

function getRoleIcon(role) {
  switch(role) {
    case 'user': return 'fas fa-user';
    case 'assistant': return 'fas fa-feather-alt';
    case 'system': return 'fas fa-cog';
    default: return 'fas fa-comment';
  }
}

function getTalentRarityClass(talent) {
  const rarity = talent?.rarity || 'common'
  return `rarity-${rarity}`
}

function toggleMenu() {
  soundManager.playClick()
  showMenu.value = !showMenu.value
}

function togglePromptViewer() {
  soundManager.playClick()
  showPromptViewer.value = !showPromptViewer.value
}

function toggleMemoryViewer() {
  soundManager.playClick()
  showMemoryViewer.value = !showMemoryViewer.value
}

async function copyPrompt() {
  if (!currentPromptMessages.value) return
  
  try {
    const text = currentPromptMessages.value.map(m => `[${m.role}]\n${m.content}`).join('\n\n')
    await navigator.clipboard.writeText(text)
    copySuccess.value = true
    soundManager.playClick()
    setTimeout(() => {
      copySuccess.value = false
    }, 2000)
  } catch (error) {
    console.error('复制失败:', error)
  }
}

function openSettings() {
  soundManager.playClick()
  // TODO: 打开设置面板
}

function saveGame() {
  soundManager.playClick()
  showMenu.value = false
  emit('save', {
    messages: messages.value,
    gameDay: gameDay.value,
    timePeriod: timePeriod.value,
    hp: { current: currentHp.value, max: maxHp.value },
    mp: { current: currentMp.value, max: maxMp.value },
    level: characterLevel.value
  })
}

function loadGame() {
  soundManager.playClick()
  showMenu.value = false
  // TODO: 打开存档选择
}

function showHelp() {
  soundManager.playClick()
  showMenu.value = false
  // TODO: 显示帮助
}

function returnToTitle() {
  soundManager.playClick()
  showMenu.value = false
  emit('back')
}

function handleQuickAction(actionId) {
  soundManager.playClick()
  
  const actionTexts = {
    observe: '我仔细观察周围的环境...',
    talk: '我尝试与附近的人交谈...',
    explore: '我决定四处探索一下...',
    rest: '我找了个安全的地方休息...'
  }
  
  inputText.value = actionTexts[actionId] || ''
  nextTick(() => {
    inputRef.value?.focus()
  })
}

function handleShortcut(shortcutId) {
  soundManager.playClick()
  // TODO: 处理快捷栏操作
  console.log('Shortcut:', shortcutId)
}

function handleBookmarkClick(index) {
  soundManager.playClick()
  console.log('点击了书签:', index)
  // 这里可以添加额外功能，比如切换主题或显示隐藏信息
}

function isMobileInputMode() {
  if (typeof window === 'undefined') return false
  return window.innerWidth <= 900
}

function handleInputKeydown(e) {
  if (e.key !== 'Enter') return

  // 移动端：回车保持换行
  if (isMobileInputMode()) return

  // 桌面端：Shift+Enter 换行，Enter 发送
  if (e.shiftKey) return

  e.preventDefault()
  if (isGenerating.value) {
    return // 生成中不处理回车发送，需手动点击停止
  }
  sendMessage()
}

async function sendMessage() {
  if (!inputText.value.trim() || isGenerating.value) return
  
  soundManager.playClick()
  
  // 添加玩家行动
  messages.value.push({
    type: 'action',
    content: inputText.value.trim()
  })
  
  const playerInput = inputText.value.trim()
  inputText.value = ''
  
  await nextTick()
  scrollToBottom()
  
  // 生成AI响应
  await generateResponse(playerInput)
}

async function generateResponse(playerInput) {
  isGenerating.value = true
  abortController.value = new AbortController()
  
  // 通用 API 配置获取函数
  function getTaskApiConfig(presetId) {
    let apiConfig = { ...store.currentApiConfig }
    
    if (presetId) {
      const preset = store.globalConfig.apiPresets?.find(p => p.id === presetId)
      if (preset && preset.data) {
        const pData = preset.data
        
        // 我们只保留预设中的提供商特定配置以及生成参数
        apiConfig = {
          ...apiConfig,
          provider: pData.provider || apiConfig.provider,
          stream: pData.stream !== undefined ? pData.stream : apiConfig.stream,
          web_search: pData.web_search !== undefined ? pData.web_search : apiConfig.web_search,
          context_size: pData.context_size !== undefined ? Number(pData.context_size) : apiConfig.context_size,
          max_tokens: pData.max_tokens !== undefined ? Number(pData.max_tokens) : apiConfig.max_tokens,
          temperature: pData.temperature !== undefined ? Number(pData.temperature) : apiConfig.temperature,
          top_p: pData.top_p !== undefined ? Number(pData.top_p) : apiConfig.top_p,
          top_k: pData.top_k !== undefined ? Number(pData.top_k) : apiConfig.top_k,
          frequency_penalty: pData.frequency_penalty !== undefined ? Number(pData.frequency_penalty) : apiConfig.frequency_penalty,
          presence_penalty: pData.presence_penalty !== undefined ? Number(pData.presence_penalty) : apiConfig.presence_penalty,
          reasoning_effort: pData.reasoning_effort !== undefined ? pData.reasoning_effort : apiConfig.reasoning_effort,
          // 深拷贝预设的 provider 配置覆盖现有的
          providers: JSON.parse(JSON.stringify(pData.providers || apiConfig.providers))
        }
        
        // 确保使用正确的 url, key 和 model 根据切换的 provider
        if (apiConfig.provider && apiConfig.providers[apiConfig.provider]) {
           apiConfig.url = apiConfig.providers[apiConfig.provider].url || ''
           apiConfig.key = apiConfig.providers[apiConfig.provider].key || ''
           apiConfig.model = apiConfig.providers[apiConfig.provider].model || ''
           apiConfig.useProxy = apiConfig.providers[apiConfig.provider].useProxy || false
           apiConfig.proxyUrl = apiConfig.providers[apiConfig.provider].proxyUrl || ''
           apiConfig.proxyPassword = apiConfig.providers[apiConfig.provider].proxyPassword || ''
        }
      }
    }
    return apiConfig
  }

  try {
    const apiConfig = store.currentApiConfig
    
    if (apiConfig?.key && apiConfig?.model) {
      // 获取执行顺序配置 (自动注入 memory)
      // Deep copy to avoid mutating store state
      let executionOrder = JSON.parse(JSON.stringify(store.globalConfig.executionOrder || [['main'], ['variable', 'world', 'memory']]))
      
      // 预处理上下文 (Main Task needs this)
      
      // 确保 memory 任务存在 (如果开启了记忆系统)
      const isMemoryEnabled = memorySystem.config.value.enabled
      const isVariableEnabled = store.config.variableSystem?.enabled
      const isWorldEnabled = store.config.worldEvolution?.enabled

      // 1. Filter out disabled tasks from execution order
      executionOrder = executionOrder.map(step => {
        return step.filter(taskId => {
          if (taskId === 'variable' && !isVariableEnabled) return false
          if (taskId === 'world' && !isWorldEnabled) return false
          if (taskId === 'memory' && !isMemoryEnabled) return false
          return true
        })
      }).filter(step => step.length > 0)

      // 2. Inject memory if enabled but missing (and add to parallel step if possible)
      if (isMemoryEnabled && !executionOrder.flat().includes('memory')) {
         // Try to find the "parallel" step (usually the one after main, or the second one)
         if (executionOrder.length > 1) {
           executionOrder[1].push('memory')
         } else {
           executionOrder.push(['memory'])
         }
      }
      
      const prepareContext = async () => {
        // 新记忆链：只保留近场原文窗口，远历史交给编译式上下文与上下文记忆整理器
        const recentHistory = memorySystem.buildRecentHistoryWindow(messages.value)
        const recentHistoryStartIndex = Math.max(0, messages.value.length - recentHistory.length)
        const chatHistory = recentHistory.map(m => {
            let role = 'user';
            let content = m.content;
            if (m.type === 'narration' || m.type === 'dialogue') role = 'assistant';
            else if (m.type === 'system') role = 'system';
            if (m.type === 'dialogue' && m.speaker) content = `[${m.speaker}]: ${content}`;
            return { role, content };
        });
        const promptReadyChatHistory = memorySystem.buildPromptReadyChatHistory(chatHistory)

        const recentPromptReadyHistoryText = promptReadyChatHistory
          .map(item => `[${item.role === 'assistant' ? '剧情' : (item.role === 'user' ? '玩家' : '系统')}]\n${item.content}`)
          .join('\n\n')
        const preRecentSummaryContextText = memorySystem.buildSummaryHistoryTextBeforeRecentWindow(messages.value, {
          recentWindowStartIndex: recentHistoryStartIndex
        })

        const lastUserLikeMessage = [...messages.value].reverse().find(m =>
          m && m.type !== 'system' && m.type !== 'narration' && m.type !== 'dialogue'
        )

        const baseNarrativeQueryPackage = {
          inputText: typeof lastUserLikeMessage?.content === 'string' ? lastUserLikeMessage.content : '',
          recentContext: recentPromptReadyHistoryText,
          contextText: recentPromptReadyHistoryText,
          recentSummary: recentPromptReadyHistoryText
        }

        const preCompileIngestStatus = memorySystem.getNarrativeIngestStatus(messages.value)
        const preCompilePendingCount = Math.max(0, Math.floor(Number(preCompileIngestStatus?.pendingCount) || 0))
        const preCompilePendingLayers = Math.max(
          0,
          Math.floor(Number(preCompileIngestStatus?.pendingLayerCount) || 0)
        )
        const shouldSkipMemoryCompileCatchUp = false
        if (preCompilePendingLayers > 0) {
          console.info(`[memory] 检测到热态落后 ${preCompilePendingLayers} 层，发送前将先执行热编译追平`)
        }

        const context = await store.getPromptContext()
        let compiledNarrativeContextResult = await memorySystem.compileNarrativePromptContextAdvanced(
          baseNarrativeQueryPackage,
          {
            includedRecentTurns: chatHistory.length,
            messages: messages.value,
            recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
            catchUpSource: 'main_game_compile',
            skipCatchUp: shouldSkipMemoryCompileCatchUp
          }
        )

        if (compiledNarrativeContextResult?.meta?.ingestCatchUpNeeded) {
          const catchUpLayers = Math.max(
            0,
            Math.floor(Number(
              compiledNarrativeContextResult?.meta?.ingestCatchUpPendingLayersBefore ||
              compiledNarrativeContextResult?.meta?.ingestCatchUpPendingCountBefore
            ) || 0)
          )
          if (compiledNarrativeContextResult?.meta?.ingestCatchUpSuccess === false) {
            console.warn('[memory] 编译前热态追平失败:', compiledNarrativeContextResult?.meta?.ingestCatchUpFailure || '未知错误')
          } else {
            console.info(`[memory] 已在发送前追平热态 ${catchUpLayers} 层，再继续编译叙事记忆上下文`)
          }
        } else if (compiledNarrativeContextResult?.meta?.ingestCatchUpSuccess === false) {
          console.warn('[memory] 编译前热态追平失败:', compiledNarrativeContextResult?.meta?.ingestCatchUpFailure || '未知错误')
        }

        let semanticRetrieveResult = null
        let retrievedMemories = []
        let retrievalPlanResult = null

        const vectorFallbackEnabled =
          memorySystem.config.value.retrieval?.vectorFallbackEnabled === true ||
          memorySystem.config.value.vectorEnabled === true
        const compiledNarrativeCoverage =
          (compiledNarrativeContextResult?.sections?.scene?.length || 0) +
          (compiledNarrativeContextResult?.sections?.threads?.length || 0) +
          (compiledNarrativeContextResult?.sections?.states?.length || 0) +
          (compiledNarrativeContextResult?.sections?.relations?.length || 0) +
          (compiledNarrativeContextResult?.sections?.events?.length || 0) +
          (compiledNarrativeContextResult?.sections?.entities?.length || 0) +
          (compiledNarrativeContextResult?.sections?.archives?.length || 0)

        const vectorRecallQueryPackage = {
          ...baseNarrativeQueryPackage,
          hotContextText: compiledNarrativeContextResult?.compiledText || '',
          hotEntityTerms: Array.isArray(compiledNarrativeContextResult?.sections?.entities)
            ? compiledNarrativeContextResult.sections.entities.map(item => item?.name || item?.id).filter(Boolean)
            : [],
          hotEventTitles: Array.isArray(compiledNarrativeContextResult?.sections?.events)
            ? compiledNarrativeContextResult.sections.events.map(item => item?.title || item?.summary).filter(Boolean)
            : []
        }

        const shouldRunVectorFallback = Boolean(
          vectorFallbackEnabled &&
          baseNarrativeQueryPackage.inputText &&
          (
            compiledNarrativeContextResult?.meta?.suggestedVectorRecall === true ||
            !compiledNarrativeContextResult?.compiledText ||
            compiledNarrativeCoverage <= 5
          )
        )

        if (
          shouldRunVectorFallback &&
          (
            memorySystem.config.value.semanticRetrieveEnabled === true ||
            memorySystem.config.value.vectorRetrieveEnhanceEnabled === true
          )
        ) {
          semanticRetrieveResult = await memorySystem.analyzeSemanticRetrieveQuery(vectorRecallQueryPackage)
        }

        if (shouldRunVectorFallback) {
          const retrievalResult = await memorySystem.retrieveVectorMemory({
            ...vectorRecallQueryPackage,
            semanticAnalysis: semanticRetrieveResult?.semanticAnalysis || null,
            semanticAnalysisRaw: semanticRetrieveResult?.rawContent || '',
            semanticAnalysisStats: semanticRetrieveResult?.stats || null
          })
          retrievedMemories = Array.isArray(retrievalResult?.memories) ? retrievalResult.memories : []
        }

        if (baseNarrativeQueryPackage.inputText && retrievedMemories.length > 0) {
          try {
            compiledNarrativeContextResult = await memorySystem.compileNarrativePromptContextAdvanced(
              baseNarrativeQueryPackage,
              {
                includedRecentTurns: chatHistory.length,
                messages: messages.value,
                recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
                catchUpSource: 'main_game_compile_vector_merge',
                skipCatchUp: true,
                retrievedMemories
              }
            )
          } catch (vectorMergeCompileError) {
            console.warn('[memory] 当前轮向量召回合并回热编译失败，将沿用首轮编译结果:', vectorMergeCompileError)
          }
        }

        const plannerEnabled = memorySystem.config.value.retrieval?.plannerEnabled !== false
        if (plannerEnabled) {
          retrievalPlanResult = await memorySystem.planNarrativeRetrieveInjection({
            queryPackage: baseNarrativeQueryPackage,
            recentContext: recentPromptReadyHistoryText,
            compiledNarrativeContextResult,
            retrievedMemories,
            semanticAnalysis: semanticRetrieveResult?.semanticAnalysis || null,
            recentWindowStartIndex: recentHistoryStartIndex
          })
        } else {
          retrievalPlanResult = {
            used: false,
            rawContent: '',
            contextMemory: '',
            contextMemorySource: 'disabled'
          }
        }

        context.organizedContextMemory = retrievalPlanResult?.contextMemory || ''
        context.keywordStrongHitMemories = retrievedMemories.filter(item => item && item.keywordStrongHit === true)
        context.retrievedMemories = context.organizedContextMemory ? [] : retrievedMemories
        context.compiledNarrativeContext = compiledNarrativeContextResult.compiledText
        context.compiledNarrativeMeta = {
          ...compiledNarrativeContextResult.meta,
          queryRewriteUsed: false,
          queryRewriteRaw: '',
          queryRewriteQuery: baseNarrativeQueryPackage,
          semanticRetrieveUsed: semanticRetrieveResult?.used === true,
          semanticRetrieveRaw: semanticRetrieveResult?.rawContent || '',
          semanticRetrieveResult: semanticRetrieveResult?.semanticAnalysis || null,
          vectorRecallTriggered: shouldRunVectorFallback,
          retrievePlannerUsed: retrievalPlanResult?.used === true,
          retrievePlannerRaw: retrievalPlanResult?.rawContent || '',
          retrievePlannerCandidates: retrievalPlanResult?.candidates || [],
          retrievePlannerSelectedTitles: retrievalPlanResult?.selectedTitles || [],
          retrievePlannerSelectedModes: retrievalPlanResult?.selectedModes || [],
          retrievePlannerStrategy: retrievalPlanResult?.strategy || '',
          retrievePlannerCandidateCount: retrievalPlanResult?.candidates?.length || 0,
          retrievePlannerSummaryHistoryCount: retrievalPlanResult?.plannerSummaryHistoryCount || 0,
          retrievePlannerTotalReferenceCount: (retrievalPlanResult?.candidates?.length || 0) + (retrievalPlanResult?.plannerSummaryHistoryCount || 0),
          retrievePlannerContextMemory: retrievalPlanResult?.contextMemory || '',
          retrievePlannerContextSource: retrievalPlanResult?.contextMemorySource || '',
          retrievePlannerSupplementCount: retrievalPlanResult?.keywordRecallCount || 0,
          retrievePlannerSupplementTitles: retrievalPlanResult?.keywordRecallTitles || [],
          retrievePlannerSupplementMemory: retrievalPlanResult?.keywordRecallContent || '',
          retrievePlannerSupplementEntries: retrievalPlanResult?.keywordRecallEntries || [],
          retrievePlannerFallback: Boolean(
            retrievalPlanResult &&
            retrievalPlanResult.used !== true &&
            retrievalPlanResult?.contextMemorySource !== 'disabled'
          ),
          retrievePlannerMultiRoundEnabled: retrievalPlanResult?.multiRoundEnabled === true,
          retrievePlannerMultiRoundCount: retrievalPlanResult?.multiRoundCount || 0,
          retrievePlannerMultiRoundMaxRounds: retrievalPlanResult?.multiRoundMaxRounds || 0,
          retrievePlannerMultiRoundEndReason: retrievalPlanResult?.multiRoundEndReason || '',
          retrievePlannerMultiRoundRounds: retrievalPlanResult?.multiRoundRounds || []
        }

        memorySystem.setLatestRuntimeFlowSnapshot({
          source: 'game_main_send',
          savedAt: Date.now(),
          queryText: context.compiledNarrativeMeta.queryText || baseNarrativeQueryPackage?.inputText || '',
          recentTurnCount: context.compiledNarrativeMeta.includedRecentTurns || 0,
          compiledText: compiledNarrativeContextResult.compiledText || '',
          tokenEstimate: compiledNarrativeContextResult.tokenEstimate || 0,
          organizedContextMemory: context.organizedContextMemory || '',
          retrievedMemories,
          meta: context.compiledNarrativeMeta
        })

        const fullMessages = buildChatMessages(chatHistory, context)
        currentPromptMessages.value = fullMessages; // Update UI
        return fullMessages
      }

      // 定义任务处理器
      const taskHandlers = {
        main: async () => {
          const fullMessages = await prepareContext()
          const response = await callAI(apiConfig, fullMessages, null, abortController.value.signal)
          if (response) {
            messages.value.push({ type: 'narration', content: response })
            await nextTick()
            scrollToBottom()
          }
          return !!response
        },
        variable: async () => {
          if (store.config.variableSystem?.enabled) {
            await updateVariables()
          }
          return true
        },
        world: async () => {
          if (store.config.worldEvolution?.enabled) {
            await updateWorldEvolution()
          }
          return true
        },
        text_optimization: async () => {
          // 检查是否有可优化的内容
          const len = messages.value.length
          if (len === 0) return false
          
          const lastMsg = messages.value[len - 1]
          // 仅优化旁白或助手回复
          if (lastMsg.type !== 'narration' && lastMsg.type !== 'dialogue' && lastMsg.role !== 'assistant') return false
          
          const originalText = lastMsg.content
          if (!originalText) return false

          // 准备上下文数据
          const promptHistoryMsgs = messages.value
            .filter(m =>
              m.type === 'narration' ||
              m.type === 'dialogue' ||
              m.type === 'action' ||
              m.role === 'assistant' ||
              m.role === 'user'
            )
          const lastUserMsg = promptHistoryMsgs
            .slice(0, -1)
            .reverse()
            .find(m => m.role === 'user' || m.type === 'action')
          const nuserinput = lastUserMsg ? lastUserMsg.content : ''

          // 构建系统提示词 (支持多条目和宏)
          let sysPromptContent = ''
          if (store.globalConfig.textOptimizationPrompts && store.globalConfig.textOptimizationPrompts.length > 0) {
             sysPromptContent = store.globalConfig.textOptimizationPrompts
                .filter(p => p.enabled)
                .map(p => p.content)
                .join('\n')
          } else if (store.globalConfig.textOptimizationPrompt) {
             sysPromptContent = store.globalConfig.textOptimizationPrompt
          } else {
             sysPromptContent = '你是一位资深小说编辑。请结合提示词中显式插入的最近剧情进行润色。保持原意，不要增加新剧情。直接输出润色后的文本。\n\n【最近剧情（含当前待润色正文）】\n{{content3}}'
          }

          // 处理宏变量
          const context = await store.getPromptContext()
          const macroEngine = new MacroEngine({
             'user': context.userName,
             'char': context.charName,
             'input': originalText,
             'nuserinput': nuserinput
          }, promptHistoryMsgs, [])
          sysPromptContent = macroEngine.process(sysPromptContent)

          const optimizePrompt = [
            { role: 'system', content: sysPromptContent }
          ]

          // 流式更新最后一条消息的内容
          const optApiConfig = getTaskApiConfig(store.globalConfig.textOptimizationApiPresetId)
          
          const optimizationConfig = { ...optApiConfig, skipPromptBuild: true }
          await callAI(optimizationConfig, optimizePrompt, (text) => {
            lastMsg.content = text
          }, abortController.value ? abortController.value.signal : null)
          
          return true
        },
        text_to_video: async () => {
          const len = messages.value.length
          if (len === 0) return false
          
          // 查找最近的 AI 回复消息 (narration/dialogue)
          // 如果 text_to_video 与 main 在同一步骤并行执行，lastMsg 可能还是 action 类型
          // 因此向前搜索最近的 narration/dialogue 消息
          let targetMsg = null
          let targetIndex = -1
          for (let i = len - 1; i >= 0; i--) {
            const msg = messages.value[i]
            if (msg.type === 'narration' || msg.type === 'dialogue') {
              targetMsg = msg
              targetIndex = i
              break
            }
          }
          
          if (!targetMsg) {
            console.warn('[text_to_video] 未找到可用于视频生成的剧情消息')
            return false
          }
          
          // 1. Prepare Content for LLM using Video Presets
          let videoPromptInstruction = ''
          if (store.globalConfig.videoPrompts && store.globalConfig.videoPrompts.length > 0) {
             videoPromptInstruction = store.globalConfig.videoPrompts.filter(p => p.enabled).map(p => p.content).join('\n')
          } else {
             videoPromptInstruction = '【最近剧情】\n{{content3}}\n\n请根据以上剧情，生成一段详细的视频画面描述提示词。'
          }
          
          // 2. Resolve Macros
          const context = await store.getPromptContext()
          const historyMsgs = messages.value.slice(0, len).filter(m => m.type === 'narration' || m.type === 'dialogue' || m.type === 'action')
          const lastUserMsg = [...historyMsgs].reverse().find(m => m.role === 'user' || m.type === 'action')
          
          const macroEngine = new MacroEngine({
             'user': context.userName,
             'char': context.charName,
             'input': targetMsg.content,
             'content1': targetMsg.content,
             'nuserinput': lastUserMsg ? lastUserMsg.content : ''
          }, historyMsgs, [])
          
          const resolvedPrompt = macroEngine.process(videoPromptInstruction)
          
          // 3. Call LLM to get Visual Description
          let visualDescription = ''
          try {
             const vidApiConfig = getTaskApiConfig(store.globalConfig.videoApiPresetId)
             
             const llmConfig = { ...vidApiConfig, stream: false, skipPromptBuild: true }
             const llmMessages = [{ role: 'user', content: resolvedPrompt }]
             const result = await callAI(llmConfig, llmMessages, null, null)
             if (result && result.content) {
                visualDescription = result.content
             }
          } catch (e) {
             console.error('[text_to_video] LLM 视频提示词生成失败:', e)
             // 回退：直接使用目标消息内容
             visualDescription = targetMsg.content
          }
          
          if (!visualDescription) {
            console.warn('[text_to_video] 无法获取视频描述内容')
            return false
          }
          
          // 4. Generate Video
          // 使用 skipPromptConversion 标记跳过 generateVideoForLayer 内部的提示词转换
          // 因为我们已经通过 LLM 完成了提示词生成
          const currentConfig = store.globalConfig.storyVideoConfig || {}
          
          try {
            const task = await generateVideoForLayer(
              targetIndex,
              null,
              visualDescription,
              currentConfig,
              { skipPromptConversion: true }
            )
            if (task) {
               if (task.status === 'succeeded' || task.status === 'cached') {
                  openVideoPlayer(task)
               } else if (task.status !== 'failed') {
                  pendingVideoTaskIds.value.add(task.id)
               }
            }
          } catch (e) {
            console.error('[text_to_video] 视频生成任务创建失败:', e)
          }
          return true
        },
        memory: async () => {
          if (memorySystem.config.value.enabled) {
            try {
              const ingestResult = await memorySystem.ingestRecentNarrativeBatch(messages.value, {
                recentTurnPairs: memorySystem.config.value.protocol?.recentTurnPairs,
                source: 'main_game_background_memory',
                onRetry: ({ attempt, nextAttempt, maxAttempts, error }) => {
                  console.warn(`[memory] 叙事记忆基础写入第 ${attempt} 次失败，准备重试 (${nextAttempt}/${maxAttempts}):`, error)
                }
              })
              if (!ingestResult?.success) {
                console.warn('[memory] 叙事记忆基础写入未成功:', ingestResult?.message)
              } else if (ingestResult?.didRetry) {
                console.info('[memory] 叙事记忆基础写入已自动重试并成功:', ingestResult)
              }
            } catch (e) {
              console.error('[memory] 叙事记忆基础写入失败:', e)
            }
          }
          return true
        }
      }

      // 按顺序执行步骤
      let mainTaskExecuted = false
      
      let mainStepDone = false
      for (const step of executionOrder) {
        // 并行执行该步骤内的所有任务
        const stepPromises = step.map(async (taskId) => {
          const handler = taskHandlers[taskId]
          if (handler) {
            try {
              const result = await handler()
              if (taskId === 'main' && result) mainTaskExecuted = true
              return result
            } catch (e) {
              console.error(`Task ${taskId} failed:`, e)
            }
          }
        })
        
        await Promise.all(stepPromises)

        // 如果当前步骤包含 main 任务，执行完毕后立即关闭生成状态
        // 这样发送按钮只在正文生成期间显示为停止状态，后续的变量/记忆等任务不影响按钮
        if (!mainStepDone && step.includes('main')) {
          mainStepDone = true
          isGenerating.value = false
        }
      }

      // Fallback if main task wasn't in the order or failed
      if (!mainTaskExecuted) {
         addDefaultResponse()
      }
    } else {
      addDefaultResponse()
    }
  } catch (error) {
    if (error.name === 'AbortError' || error.message === 'The user aborted a request.') {
      console.log('用户取消了生成')
    } else {
      console.error('生成响应失败:', error)
      addDefaultResponse()
    }
  } finally {
    isGenerating.value = false
    abortController.value = null
    await nextTick()
    scrollToBottom()
  }
}

function cancelGeneration() {
  if (abortController.value) {
    abortController.value.abort()
    abortController.value = null
  }
  isGenerating.value = false
}

function deleteMessage(index) {
  // 如果在生成过程中删除消息，取消生成
  if (isGenerating.value) {
    cancelGeneration()
  }
  
  messages.value.splice(index, 1)
  soundManager.playClick()
}

function addDefaultResponse() {
  const responses = [
    '你环顾四周，空气中弥漫着神秘的气息。远处似乎传来了什么声音...',
    '你的行动引起了一些变化，周围的环境似乎在回应你的存在。',
    '时间在这片土地上缓缓流逝，你感受到命运的丝线在悄然缠绕。',
    '在这个充满魔法与危险的世界里，每一个选择都可能改变你的命运。'
  ]
  
  messages.value.push({
    type: 'narration',
    content: responses[Math.floor(Math.random() * responses.length)]
  })
}

async function updateVariables() {
  // 稍微延迟一下，避免与主请求过于并发导致某些本地代理卡顿
  await new Promise(r => setTimeout(r, 500))
  
  try {
    const charDataVar = store.gameGlobalVars.find(v => v.name === 'characterData')
    if (!charDataVar || !charDataVar.value) return
    
    const currentAttributes = charDataVar.value.attributes || {}
    // 内部已经是中文，直接使用
    
    const playerName = charDataVar.value.name || '玩家'
    const systemPrompt = `你是一个TRPG游戏的数据管理员。\n` +
      `当前角色: ${playerName}\n` +
      `当前属性: ${JSON.stringify(currentAttributes)}\n\n` +
      `请根据剧情判断属性、物品或状态是否变化。\n` +
      `如果变化，请使用 <variables> 标签输出 RFC 6902 JSON Patch 数组。\n` +
      `格式示例: <variables>[ { "op": "replace", "path": "/player/属性/HP", "value": 90 } ]</variables>\n` +
      `如果没有变化，请不要输出任何内容。`

    // 使用预设的 API 配置，或者默认配置
    let apiConfig = getTaskApiConfig(store.config.variableSystem?.apiPresetId)

    const msgs = [{ role: 'system', content: systemPrompt }]
    
    // 使用非流式调用以简化处理，或者复用 callAI 但不做流式处理
    // 这里我们简单复用 callAI，它支持流式，我们把流式关掉或者忽略过程
    // 为了不干扰主界面生成状态，我们这里不设置 isGenerating
    // 注意：callAI 默认会读取 store 中的配置，我们可能需要临时覆盖 stream 参数
    
    const updateConfig = { ...apiConfig, stream: false, skipPromptBuild: true, temperature: 0.1 } // 变量提取通常需要较低的温度
    
    // 这里的 abortController 不应该与主对话共享，否则会被取消
    const updateController = new AbortController()
    
    const result = await callAI(updateConfig, msgs, null, updateController.signal)
    
    if (result) {
      try {
        // 使用 VariableSystem 处理指令更新
        const { processVariablePatch } = await import('../composables/useVariableSystem').then(m => m.useVariableSystem())
        
        // 处理 JSON Patch
        let { hasUpdates } = processVariablePatch(result)
        
        if (hasUpdates) {
           // 保存
           await store.saveGame()
           soundManager.playMagic() // 播放音效提示变量更新
        }
      } catch (e) {
        console.error('处理变量更新失败:', e)
      }
    }
  } catch (error) {
    console.error('变量自动更新失败:', error)
  }
}

async function updateWorldEvolution() {
  // 世界演化逻辑
  await new Promise(r => setTimeout(r, 1000)) // 错峰请求
  
  try {
    // 1. 获取当前世界状态 (如果有)
    // 目前世界状态可能存储在 gameGlobalVars 中的 worldState 或者直接通过事件日志体现
    // 暂时假设我们只是生成“世界事件”通知
    
    const depth = 5 // 演化通常需要更长的上下文
    const recentMessages = messages.value.slice(-depth).map(m => {
      const role = m.type === 'action' ? 'Player' : 'GM'
      return `${role}: ${m.content}`
    }).join('\n')
    
    const systemPrompt = `你是一个异世界演化模拟器。\n` +
      `请根据最近的剧情发展，推演世界其他地方可能发生的大事，或者当前事件对世界的深远影响。\n` +
      `剧情:\n${recentMessages}\n\n` +
      `如果发生了值得记录的世界事件（如战争爆发、神迹降临、重大政治变动等），请输出简短的事件描述（50字以内）。\n` +
      `如果没有特别的事件，输出"NO_EVENT"。\n` +
      `只输出事件描述或NO_EVENT，不要包含其他内容。`

    // 使用预设的 API 配置，或者默认配置
    let apiConfig = getTaskApiConfig(store.config.worldEvolution?.apiPresetId)
    
    const msgs = [{ role: 'user', content: systemPrompt }]
    const updateConfig = { ...apiConfig, stream: false, max_tokens: 100 }
    const updateController = new AbortController()
    
    const result = await callAI(updateConfig, msgs, null, updateController.signal)
    
    if (result && !result.includes('NO_EVENT')) {
      // 发生了世界事件
      const eventText = result.trim()
      if (eventText.length > 0) {
        // 以系统消息形式插入，或者弹窗提示
        messages.value.push({
          type: 'system',
          content: `【世界演化】${eventText}`
        })
        soundManager.playNotification()
      }
    }
  } catch (error) {
    console.error('世界演化推演失败:', error)
  }
}

let _mainScrollToBottomTimer = null
let _mainScrollToBottomRAF = null

function scrollToBottom(immediate = false) {
  if (_mainScrollToBottomTimer) { clearTimeout(_mainScrollToBottomTimer); _mainScrollToBottomTimer = null }
  if (_mainScrollToBottomRAF) {
    typeof window !== 'undefined' && typeof window.cancelAnimationFrame === 'function'
      ? window.cancelAnimationFrame(_mainScrollToBottomRAF)
      : clearTimeout(_mainScrollToBottomRAF)
    _mainScrollToBottomRAF = null
  }

  const doScroll = () => {
    const executeScroll = () => {
      _mainScrollToBottomRAF = null
      if (storyContainer.value) {
        storyContainer.value.scrollTop = storyContainer.value.scrollHeight
      }
    }
    if (typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function') {
      _mainScrollToBottomRAF = window.requestAnimationFrame(executeScroll)
    } else {
      executeScroll()
    }
  }

  if (immediate) {
    doScroll()
  } else {
    _mainScrollToBottomTimer = setTimeout(doScroll, 50)
  }
}

function checkScrollPosition() {
  if (storyContainer.value) {
    const { scrollTop, scrollHeight, clientHeight } = storyContainer.value
    showScrollButton.value = scrollHeight - scrollTop - clientHeight > 100
  }
}

async function loadPortrait() {
  if (props.characterData?.portraitId) {
    try {
      const imageData = await db.getImage(props.characterData.portraitId)
      if (imageData?.data) {
        portraitUrl.value = imageData.data
      }
    } catch (error) {
      console.error('加载头像失败:', error)
    }
  }
}

function initializeGame() {
  // 添加开场白
  if (props.lifeData?.summary) {
    messages.value.push({
      type: 'narration',
      content: props.lifeData.summary
    })
  } else {
    const name = props.characterData?.name || '旅者'
    const location = currentLocation.value
    const era = props.characterData?.era?.name || '这个时代'
    
    messages.value.push({
      type: 'narration',
      content: `在${era}的${location}，${name}的冒险故事正式开始了。阳光透过树叶的缝隙洒落，新的一天充满了无限可能...`
    })
  }
}

// 生命周期
onMounted(async () => {
  await loadPortrait()
  initializeGame()
  
  // 监听滚动
  if (storyContainer.value) {
    storyContainer.value.addEventListener('scroll', checkScrollPosition)
  }
  
  resumePolling()
})

</script>
